#!/usr/bin/env python3
"""Planner price probe (01/01/2027).

Runs planner searches and records, for each search: cards shown, cards with a real price,
cards showing « See live price » / « Price shown live on Aviasales », time to first price,
total time until the cards stop changing, backend calls (seen-fare / live-fare) and a cause
when no card has a real price.

  python3 tools/planner_price_probe.py --base https://petpolicycheck.com --out before --label before
  python3 tools/planner_price_probe.py --base http://localhost:8797 --out after --label after
  --quick : 20 routes x 1 date (pre-merge / Monday check)      default: 100 routes x 3 dates
  --seed 20270101 (fixed, reproducible route list written to <out>/routes.json)

Ignav budget: every live-fare call on a route/dates not cached calls Ignav (1 request).
The script counts live-fare calls slower than --ignav-threshold seconds as probable Ignav calls
and stops when --max-ignav is reached.
"""
import argparse, json, os, random, time, csv, sys, collections
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

CONTINENT = {
    'US': 'NA', 'CA': 'NA', 'MX': 'NA', 'CR': 'NA',
    'BR': 'SA', 'CO': 'SA',
    'ES': 'EU', 'IT': 'EU', 'DE': 'EU', 'GB': 'EU', 'FR': 'EU', 'AT': 'EU', 'BE': 'EU', 'CH': 'EU', 'GR': 'EU', 'IE': 'EU', 'NL': 'EU', 'PT': 'EU',
    'TR': 'EU', 'MA': 'AF', 'ZA': 'AF',
    'AE': 'AS', 'IN': 'AS', 'JP': 'AS', 'KR': 'AS', 'TH': 'AS', 'TW': 'AS', 'PH': 'AS', 'HK': 'AS', 'SG': 'AS',
    'AU': 'OC', 'NZ': 'OC',
}
DATES = [('2027-01-31', '2027-02-07'), ('2027-03-02', '2027-03-09'), ('2027-05-01', '2027-05-08')]

CARD_JS = r"""() => {
  const b = document.querySelector('#pl2-budget');
  if (!b) return {cards: [], text: ''};
  const rows = Array.from(b.querySelectorAll('tbody tr')).filter(tr => tr.offsetParent !== null);
  const cards = rows.map(tr => {
    const t = tr.innerText.replace(/\s+/g, ' ').trim();
    const m = t.match(/ECONOMY (.{0,45})/);
    const tk = m ? m[1] : '';
    const price = /\$\s?\d[\d,]*|^\d[\d,.]*\s?(USD|EUR|GBP)/.test(tk) && !/each way/.test(tk.split('From')[0]);
    const live = /See live price|Voir le prix en direct/i.test(t);
    const avi = /Price shown live on Aviasales|live on Aviasales/i.test(t);
    return {name: t.slice(0, 48), ticket: tk, priced: !!price && !live && !avi, see_live: live, aviasales: avi};
  });
  return {cards, text: b.innerText.replace(/\s+/g, ' ').slice(0, 300), loading: /Loading|Chargement/i.test(b.innerText) && !cards.length};
}"""

def build_routes(n, seed, airports):
    rnd = random.Random(seed)
    by_cont = collections.defaultdict(list)
    for a in airports:
        by_cont[CONTINENT.get(a['country'], 'OT')].append(a)
    routes, seen = [], set()
    # fixed anchor routes first (reported by Marc)
    anchors = [('SAN', 'DTW'), ('LHR', 'DTW'), ('DTW', 'LHR'), ('LAX', 'JFK'), ('ORD', 'MIA'), ('JFK', 'CDG'), ('LAX', 'NRT'), ('LHR', 'JFK'), ('CDG', 'ORD'), ('FRA', 'SFO')]
    idx = {a['iata']: a for a in airports}
    for f, t in anchors:
        if f in idx and t in idx:
            routes.append((f, t)); seen.add((f, t))
    conts = sorted(by_cont)
    # domestic routes (same country), spread over countries
    dom_target = max(2, n // 5)
    tries = 0
    while sum(1 for f, t in routes if idx[f]['country'] == idx[t]['country']) < dom_target and tries < 5000:
        tries += 1
        c = rnd.choice([c for c in idx_countries(airports) if len([a for a in airports if a['country'] == c]) >= 2])
        a, b = rnd.sample([x for x in airports if x['country'] == c], 2)
        if (a['iata'], b['iata']) not in seen:
            routes.append((a['iata'], b['iata'])); seen.add((a['iata'], b['iata']))
    # international, round robin over departure continents
    i = 0
    while len(routes) < n and i < 20000:
        i += 1
        c1 = conts[i % len(conts)]
        a = rnd.choice(by_cont[c1]); b = rnd.choice(airports)
        if a['country'] == b['country'] or (a['iata'], b['iata']) in seen:
            continue
        routes.append((a['iata'], b['iata'])); seen.add((a['iata'], b['iata']))
    return routes[:n]

def idx_countries(airports):
    return sorted(set(a['country'] for a in airports))

def run_search(ctx, base, f, t, dep, ret, timeout_s, ignav_threshold):
    pg = ctx.new_page()
    calls = []
    starts = {}
    def onreq(r):
        if 'petdesk/' in r.url:
            starts[r] = time.time()
    def onfin(r):
        if 'petdesk/' in r.url and r in starts:
            try:
                resp = r.response()
                st = resp.status if resp else None
            except Exception:
                st = None
            calls.append({'action': r.url.split('petdesk/')[-1].split('?')[0], 'start': starts[r] - t0, 'dur': time.time() - starts[r], 'status': st, 'body': (r.post_data or '')[:300]})
    pg.on('request', onreq); pg.on('requestfinished', onfin)
    url = f"{base.rstrip('/')}/planner/?from={f}&arr={t}&species=dog&mode=cabin&date={dep}&retdate={ret}"
    t0 = time.time()
    res = {'url': url}
    try:
        pg.goto(url, wait_until='load', timeout=60000)
    except Exception as e:
        res['error'] = str(e)[:200]
    first_price = None; last_change = None; prev = None; stable_since = None
    final = {'cards': [], 'text': ''}
    while time.time() - t0 < timeout_s:
        try:
            cur = pg.evaluate(CARD_JS)
        except Exception:
            cur = {'cards': [], 'text': ''}
        sig = json.dumps(cur['cards'], sort_keys=True)
        if sig != prev:
            prev = sig; stable_since = time.time(); last_change = time.time() - t0
        if first_price is None and any(c['priced'] for c in cur['cards']):
            first_price = time.time() - t0
        final = cur
        pending = [r for r in starts if r not in []]
        # stop when cards exist and nothing changed for 3 s and no backend call is pending
        if cur['cards'] and stable_since and time.time() - stable_since > 3.0 and len(calls) >= len(starts):
            break
        if not cur['cards'] and cur.get('text') and stable_since and time.time() - stable_since > 4.0 and len(calls) >= len(starts):
            break
        time.sleep(0.2)
    res['total_s'] = round(last_change or (time.time() - t0), 2)
    res['first_price_s'] = round(first_price, 2) if first_price is not None else None
    res['cards'] = final['cards']
    res['text'] = final.get('text', '')
    res['calls'] = [{k: (round(v, 2) if isinstance(v, float) else v) for k, v in c.items()} for c in calls]
    res['ignav_probable'] = sum(1 for c in calls if c['action'] == 'live-fare' and c['dur'] > ignav_threshold)
    pg.close()
    return res

def classify(res, idx):
    cards = res['cards']
    n = len(cards); p = sum(1 for c in cards if c['priced'])
    live = [c for c in res['calls'] if c['action'] == 'live-fare']
    seen = [c for c in res['calls'] if c['action'] == 'seen-fare']
    cause = ''
    if res.get('error'):
        cause = 'page error'
    elif n == 0:
        txt = res.get('text', '')
        cause = 'no card: cargo country rule' if 'cargo' in txt.lower() else ('no card: ' + txt[:80] if txt else 'no card')
    elif p == 0:
        if not live:
            cause = 'live-fare not called'
        elif any(c['aviasales'] for c in cards):
            cause = 'prices hidden (Price shown live on Aviasales)'
        else:
            cause = 'no priced card although live-fare answered'
    elif p < n:
        cause = 'partial: some cards without price'
    return n, p, sum(1 for c in cards if c['see_live']), sum(1 for c in cards if c['aviasales']), cause

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='https://petpolicycheck.com')
    ap.add_argument('--out', required=True)
    ap.add_argument('--label', default='run')
    ap.add_argument('--routes', type=int, default=100)
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--seed', type=int, default=20270101)
    ap.add_argument('--timeout', type=float, default=25)
    ap.add_argument('--ignav-threshold', type=float, default=6.0)
    ap.add_argument('--max-ignav', type=int, default=280)
    ap.add_argument('--routes-file', default='')
    ap.add_argument('--format', default='desktop', choices=['desktop', 'tablet', 'mobile'])
    ap.add_argument('--4g', dest='g4', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    airports = json.load(open(os.path.join(ROOT, 'site/assets/data/pcc-airports.json')))['airports']
    idx = {x['iata']: x for x in airports}
    nroutes = 20 if a.quick else a.routes
    dates = DATES[:1] if a.quick else DATES
    if a.routes_file:
        routes = [tuple(x) for x in json.load(open(a.routes_file))['routes']]
    else:
        routes = build_routes(nroutes, a.seed, airports)
    json.dump({'seed': a.seed, 'routes': routes}, open(os.path.join(a.out, f'routes-{a.label}.json'), 'w'), indent=1)
    vp = {'desktop': (1440, 900), 'tablet': (820, 1180), 'mobile': (390, 844)}[a.format]
    rows = []; ignav = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True)
        ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, locale='en-US', is_mobile=(a.format == 'mobile'), has_touch=(a.format != 'desktop'))
        for f, t in routes:
            for dep, ret in dates:
                if a.g4:
                    pass
                r = run_search(ctx, a.base, f, t, dep, ret, a.timeout, a.ignav_threshold)
                n, pc, sl, av, cause = classify(r, idx)
                ignav += r['ignav_probable']
                fc = idx.get(f, {}).get('country', ''); tc = idx.get(t, {}).get('country', '')
                row = {'route': f'{f}-{t}', 'from_country': fc, 'to_country': tc, 'kind': 'domestic' if fc == tc else 'international',
                       'dep_continent': CONTINENT.get(fc, 'OT'), 'depart': dep, 'return': ret, 'cards': n, 'priced': pc, 'see_live': sl, 'aviasales': av,
                       'first_price_s': r['first_price_s'], 'total_s': r['total_s'], 'ignav_probable': r['ignav_probable'],
                       'live_fare_s': max([c['dur'] for c in r['calls'] if c['action'] == 'live-fare'] or [None]) if any(c['action'] == 'live-fare' for c in r['calls']) else None,
                       'seen_fare_s': max([c['dur'] for c in r['calls'] if c['action'] == 'seen-fare'] or [0]) if any(c['action'] == 'seen-fare' for c in r['calls']) else None,
                       'cause': cause, 'cards_detail': ' | '.join(f"{c['name'].split(' ')[0]}:{'P' if c['priced'] else ('SL' if c['see_live'] else ('AV' if c['aviasales'] else '-'))}" for c in r['cards'])}
                rows.append(row)
                print(json.dumps(row, ensure_ascii=False), flush=True)
                if ignav >= a.max_ignav:
                    print('STOP: Ignav budget reached', ignav, flush=True); break
            else:
                continue
            break
        b.close()
    with open(os.path.join(a.out, f'{a.label}.csv'), 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    json.dump(rows, open(os.path.join(a.out, f'{a.label}.json'), 'w'), indent=1, ensure_ascii=False)
    summ = summarize(rows, ignav)
    json.dump(summ, open(os.path.join(a.out, f'{a.label}-summary.json'), 'w'), indent=1, ensure_ascii=False)
    print('SUMMARY', json.dumps(summ, ensure_ascii=False))

def summarize(rows, ignav):
    elig = [r for r in rows if not r['cause'].startswith('no card: cargo')]
    ok = [r for r in elig if r['priced'] >= 1]
    fp = sorted(r['first_price_s'] for r in rows if r['first_price_s'] is not None)
    under5 = [r for r in elig if r['first_price_s'] is not None and r['first_price_s'] < 5]
    causes = collections.Counter(r['cause'] for r in rows if r['cause'])
    return {'searches': len(rows), 'eligible': len(elig), 'with_price': len(ok), 'pct_with_price': round(100 * len(ok) / max(1, len(elig)), 1),
            'all4_no_price': sum(1 for r in elig if r['cards'] > 0 and r['priced'] == 0),
            'cards_total': sum(r['cards'] for r in rows), 'cards_priced': sum(r['priced'] for r in rows),
            'first_price_under_5s': len(under5), 'pct_first_price_under_5s': round(100 * len(under5) / max(1, len(elig)), 1),
            'first_price_median_s': fp[len(fp) // 2] if fp else None, 'ignav_probable_calls': ignav, 'causes': dict(causes)}

if __name__ == '__main__':
    main()
