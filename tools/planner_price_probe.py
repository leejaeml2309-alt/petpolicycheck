#!/usr/bin/env python3
"""Planner price probe (01/01/2027).

Runs planner searches and records, for each search: cards shown, cards with a real price,
cards showing « See live price » / « Price shown live on Aviasales », honest route-status
messages (no-cabin-on-route / no-flights-on-route), time to first price (p50, p90, <5s, <15s),
total time until the cards stop changing, backend calls (seen-fare / live-fare) and a cause
when no card has a real price.

  python3 tools/planner_price_probe.py --base https://petpolicycheck.com --out before --label before
  python3 tools/planner_price_probe.py --base http://localhost:8811 --out after --label after
  --quick : 20 routes x 1 date (pre-merge / Monday check)      default: 100 routes x 3 dates
  --seed 20270103 --no-anchors --exclude-file excluded.json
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
  if (!b) return {cards: [], text: '', route_status: ''};
  const rsEl = b.querySelector('[data-pcc-route-status]');
  const route_status = rsEl ? rsEl.getAttribute('data-pcc-route-status') : '';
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
  const unk = document.querySelector('[data-pcc-unknown-airport]');
  return {unknown_airport: unk ? unk.getAttribute('data-pcc-unknown-airport') : '', cards, route_status, text: b.innerText.replace(/\s+/g, ' ').slice(0, 300), loading: /Loading|Chargement|Searching for flights/i.test(b.innerText) && !cards.length};
}"""

def idx_countries(airports):
    return sorted(set(a['country'] for a in airports))

def build_routes(n, seed, airports, exclude=None, include_anchors=True):
    rnd = random.Random(seed)
    ex = set(exclude or [])
    by_cont = collections.defaultdict(list)
    for a in airports:
        by_cont[CONTINENT.get(a['country'], 'OT')].append(a)
    routes, seen = [], set()
    idx = {a['iata']: a for a in airports}
    if include_anchors:
        anchors = [('SAN', 'DTW'), ('LHR', 'DTW'), ('DTW', 'LHR'), ('LAX', 'JFK'), ('ORD', 'MIA'), ('JFK', 'CDG'), ('LAX', 'NRT'), ('LHR', 'JFK'), ('CDG', 'ORD'), ('FRA', 'SFO')]
        for f, t in anchors:
            if f in idx and t in idx and f'{f}-{t}' not in ex:
                routes.append((f, t)); seen.add((f, t))
    conts = sorted(by_cont)
    dom_target = max(2, n // 5)
    dom_countries = [c for c in idx_countries(airports) if len([a for a in airports if a['country'] == c]) >= 2]
    tries = 0
    while sum(1 for f, t in routes if idx[f]['country'] == idx[t]['country']) < dom_target and tries < 10000:
        tries += 1
        c = rnd.choice(dom_countries)
        a, b = rnd.sample([x for x in airports if x['country'] == c], 2)
        pair = f"{a['iata']}-{b['iata']}"
        if (a['iata'], b['iata']) not in seen and pair not in ex:
            routes.append((a['iata'], b['iata'])); seen.add((a['iata'], b['iata']))
    i = 0
    while len(routes) < n and i < 50000:
        i += 1
        c1 = conts[i % len(conts)]
        a = rnd.choice(by_cont[c1]); b = rnd.choice(airports)
        pair = f"{a['iata']}-{b['iata']}"
        if a['country'] == b['country'] or (a['iata'], b['iata']) in seen or pair in ex:
            continue
        routes.append((a['iata'], b['iata'])); seen.add((a['iata'], b['iata']))
    return routes[:n]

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
    final = {'cards': [], 'text': '', 'route_status': ''}
    while time.time() - t0 < timeout_s:
        try:
            cur = pg.evaluate(CARD_JS)
        except Exception:
            cur = {'cards': [], 'text': '', 'route_status': ''}
        sig = json.dumps({'c': cur['cards'], 'rs': cur.get('route_status', '')}, sort_keys=True)
        if sig != prev:
            prev = sig; stable_since = time.time(); last_change = time.time() - t0
        if first_price is None and any(c['priced'] for c in cur['cards']):
            first_price = time.time() - t0
        final = cur
        if cur['cards'] and stable_since and time.time() - stable_since > 2.5 and len(calls) >= len(starts):
            break
        if not cur['cards'] and cur.get('route_status') and stable_since and time.time() - stable_since > 1.5 and len(calls) >= len(starts):
            break
        if not cur['cards'] and cur.get('text') and not cur.get('loading') and stable_since and time.time() - stable_since > 3.5 and len(calls) >= len(starts):
            break
        time.sleep(0.2)
    res['total_s'] = round(last_change or (time.time() - t0), 2)
    res['first_price_s'] = round(first_price, 2) if first_price is not None else None
    res['cards'] = final['cards']
    res['route_status'] = final.get('route_status', '')
    res['unknown_airport'] = final.get('unknown_airport', '')
    res['text'] = final.get('text', '')
    res['calls'] = [{k: (round(v, 2) if isinstance(v, float) else v) for k, v in c.items()} for c in calls]
    res['ignav_probable'] = sum(1 for c in calls if c['action'] == 'live-fare' and c['dur'] > ignav_threshold)
    pg.close()
    return res

def pg_unknown(res):
    return bool(res.get('unknown_airport'))

def classify(res, idx):
    cards = res['cards']
    n = len(cards); p = sum(1 for c in cards if c['priced'])
    live = [c for c in res['calls'] if c['action'] == 'live-fare']
    rs = res.get('route_status', '')
    cause = ''
    if res.get('error'):
        cause = 'page error'
    elif rs == 'no-cabin-on-route':
        cause = 'no card: no cabin airline on route'
    elif rs == 'no-domestic-cabin-on-route':
        cause = 'no card: no domestic cabin airline on route'
    elif rs == 'no-flights-on-route':
        cause = 'no card: no flights on route'
    elif n == 0:
        txt = res.get('text', '')
        cause = 'no card: airport not in planner' if pg_unknown(res) else ('no card: cargo country rule' if 'cargo' in txt.lower() else ('no card: ' + txt[:80] if txt else 'no card'))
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

def pct(vals, q):
    if not vals: return None
    s = sorted(vals)
    k = min(len(s) - 1, max(0, int(round((len(s) - 1) * q))))
    return round(s[k], 2)

def summarize(rows, ignav):
    non_cargo = [r for r in rows if not r['cause'].startswith('no card: cargo')]
    inelig_causes = {'no card: no cabin airline on route', 'no card: no flights on route', 'no card: no domestic cabin airline on route', 'no card: airport not in planner'}
    eligible = [r for r in non_cargo if r['cause'] not in inelig_causes]
    ok_nc = [r for r in non_cargo if r['priced'] >= 1]
    ok_el = [r for r in eligible if r['priced'] >= 1]
    fp_el = [r['first_price_s'] for r in ok_el if r['first_price_s'] is not None]
    under5 = [x for x in fp_el if x < 5.0]
    under15 = [x for x in fp_el if x < 15.0]
    causes = collections.Counter(r['cause'] for r in rows if r['cause'])
    return {
        'searches': len(rows),
        'cargo_excluded': len(rows) - len(non_cargo),
        'non_cargo': len(non_cargo),
        'ineligible_no_cabin_or_flights': len(non_cargo) - len(eligible),
        'eligible': len(eligible),
        'priced_ge1': len(ok_el),
        'priced_pct_non_cargo': round(100.0 * len(ok_nc) / max(1, len(non_cargo)), 1),
        'priced_pct_eligible': round(100.0 * len(ok_el) / max(1, len(eligible)), 1),
        'first_price_median_s': pct(fp_el, 0.5),
        'first_price_p90_s': pct(fp_el, 0.9),
        'first_price_under5': len(under5),
        'first_price_under5_pct_eligible': round(100.0 * len(under5) / max(1, len(eligible)), 1),
        'first_price_under15_pct_eligible': round(100.0 * len(under15) / max(1, len(eligible)), 1),
        'ignav_probable_total': ignav,
        'causes': dict(causes),
    }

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
    ap.add_argument('--max-ignav', type=int, default=350)
    ap.add_argument('--routes-file', default='')
    ap.add_argument('--exclude-file', default='')
    ap.add_argument('--no-anchors', action='store_true')
    ap.add_argument('--format', default='desktop', choices=['desktop', 'tablet', 'mobile'])
    ap.add_argument('--coherence', action='store_true', help='run only the reference-route coherence check')
    ap.add_argument('--no-coherence', action='store_true', help='skip the coherence check that --quick runs by default')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    if a.coherence:
        sys.path.insert(0, HERE)
        from planner_coherence import run_coherence
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True)
            res, summ = run_coherence(b, a.base)
            b.close()
        json.dump({'results': res, 'summary': summ}, open(os.path.join(a.out, f'{a.label}-coherence.json'), 'w'), indent=1, ensure_ascii=False)
        sys.exit(0 if summ['ok'] else 2)
    airports = json.load(open(os.path.join(ROOT, 'site/assets/data/pcc-airports.json')))['airports']
    # Restrict to selectable airports (those with a valid country in CONTINENT and not missing guide country)
    dests = set(json.load(open(os.path.join(ROOT, 'site/assets/data/pcc-fees-rules.json'))).get('routes', {}).keys())
    selectable = [x for x in airports if x.get('country') in CONTINENT and (x.get('country') in dests or x.get('country') in ('US', 'CA', 'FR', 'DE', 'ES', 'IT', 'GB', 'JP', 'KR', 'AU', 'NZ', 'MX', 'BR', 'CO', 'AE', 'IN', 'TH', 'TW', 'PH', 'HK', 'SG', 'MA', 'ZA', 'IE', 'NL', 'BE', 'AT', 'CH', 'GR', 'PT', 'TR', 'CR'))]
    idx = {x['iata']: x for x in airports}
    nroutes = 20 if a.quick else a.routes
    dates = DATES[:1] if a.quick else DATES
    ex = json.load(open(a.exclude_file)) if a.exclude_file else []
    if a.routes_file:
        routes = [tuple(x) for x in json.load(open(a.routes_file))['routes']]
    else:
        routes = build_routes(nroutes, a.seed, selectable, exclude=ex, include_anchors=(not a.no_anchors))
    json.dump({'seed': a.seed, 'routes': routes}, open(os.path.join(a.out, f'routes-{a.label}.json'), 'w'), indent=1)
    vp = {'desktop': (1440, 900), 'tablet': (820, 1180), 'mobile': (390, 844)}[a.format]
    rows = []; ignav = 0
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True)
        ctx = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, locale='en-US', is_mobile=(a.format == 'mobile'), has_touch=(a.format != 'desktop'))
        for f, t in routes:
            for dep, ret in dates:
                r = run_search(ctx, a.base, f, t, dep, ret, a.timeout, a.ignav_threshold)
                n, pc, sl, av, cause = classify(r, idx)
                ignav += r['ignav_probable']
                fc = idx.get(f, {}).get('country', ''); tc = idx.get(t, {}).get('country', '')
                row = {'route': f'{f}-{t}', 'from_country': fc, 'to_country': tc, 'kind': 'domestic' if fc == tc else 'international',
                       'dep_continent': CONTINENT.get(fc, 'OT'), 'depart': dep, 'return': ret, 'cards': n, 'priced': pc, 'see_live': sl, 'aviasales': av,
                       'route_status': r.get('route_status', ''),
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
    if a.quick and not a.no_coherence:
        sys.path.insert(0, HERE)
        from planner_coherence import run_coherence
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True)
            res, csumm = run_coherence(b, a.base)
            b.close()
        json.dump({'results': res, 'summary': csumm}, open(os.path.join(a.out, f'{a.label}-coherence.json'), 'w'), indent=1, ensure_ascii=False)
        if not csumm['ok']:
            sys.exit(2)

if __name__ == '__main__':
    main()
