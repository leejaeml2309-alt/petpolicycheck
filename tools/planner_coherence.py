
# 01/01/2027 16:36 (Marc): automated coherence check of the planner results on fixed reference routes.
# Imported by tools/planner_price_probe.py (always run with --quick; --coherence runs it alone).
import json, re

REFERENCE_ROUTES = [
    ('AUS', 'ORD', 'US domestic'),
    ('JFK', 'LAX', 'US domestic'),
    ('PUS', 'GMP', 'KR domestic'),
    ('ATL', 'HNL', 'Hawaii'),
    ('HAM', 'CDG', 'intra-EU'),
    ('FCO', 'CDG', 'intra-EU'),
    ('SFO', 'MNL', 'US->MNL intercontinental'),
    ('ICN', 'CDG', 'ICN->CDG intercontinental'),
]
ZERO_FORMALITY = {'US domestic', 'KR domestic', 'Hawaii', 'intra-EU'}

COH_JS = r"""() => {
  const b = document.querySelector('#pl2-budget');
  if (!b) return {cards: [], status: ''};
  const rs = b.querySelector('[data-pcc-route-status]');
  const txt = e => e ? e.innerText.replace(/\s+/g, ' ') : '';
  let rows = Array.from(b.querySelectorAll('tbody tr')).filter(tr => tr.offsetParent !== null);
  const isCard = rows.length === 0;
  if (isCard) rows = Array.from(b.querySelectorAll('article.pcmp-card')).filter(a => a.offsetParent !== null);
  const cards = rows.map(tr => {
    const tds = Array.from(tr.children);
    const t = tr.innerText.replace(/\s+/g, ' ');
    const tk = isCard ? txt(tr.querySelector('.pcmp-tk2')) : (tds[2] ? tds[2].innerText.replace(/\s+/g, ' ') : '');
    const fee = isCard ? txt(tr.querySelector('.pcmp-fee')) : (tds[3] ? tds[3].innerText.replace(/\s+/g, ' ') : '');
    const fees = isCard ? txt(tr.querySelector('.pcmp-card-fees')) : (tds[4] ? tds[4].innerText.replace(/\s+/g, ' ') : '');
    const head = isCard ? txt(tr.querySelector('.pcmp-card-h')) : (tds[0] ? tds[0].innerText : '');
    const nameEl = tr.querySelector('.pcmp-name');
    const chips = Array.from(tr.querySelectorAll('.pcmp-mode span, .pcmp-mode .pcmp-mb')).filter(e => e.offsetParent !== null).map(e => ({
      text: e.innerText.trim().slice(0, 60), over: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2,
      radius: getComputedStyle(e).borderTopLeftRadius, w: e.clientWidth, sw: e.scrollWidth}));
    const pm = tk.match(/\$\s?([\d,]+)/);
    return {
      airline: nameEl ? nameEl.innerText.trim() : head.split('\n')[0].trim(),
      route_label: head,
      // A mixed round trip (« Outbound: direct flight · Return: 2 stops ... ») is a connecting itinerary.
      direct: /Direct flight/i.test(head) && !/\d+ stops?\b/i.test(head),
      stops: /stop/i.test(head),
      unconfirmed: /Unconfirmed route/i.test(t),
      see_live: /See live price/i.test(t),
      price: pm ? Number(pm[1].replace(/,/g, '')) : null,
      ticket: tk.slice(0, 80), fee: fee.slice(0, 120), fees: fees.slice(0, 260), chips,
      total: txt(tr.querySelector('.pcmp-tot')),
      fee_parts: Array.from(tr.querySelectorAll('.pcmp-fees2 .pcmp-f2')).map(e => txt(e)),
      has_formality: !!tr.querySelector('.pcmp-fees2 .pcmp-form')
    };
  });
  return {cards, status: rs ? rs.getAttribute('data-pcc-route-status') : ''};
}"""

def _fare_oneway(kind, v, retdate):
    tt = str(v.get('trip_type') or v.get('tripType') or '').lower()
    if v.get('one_way') is True or tt in ('one_way', 'oneway', 'one-way'):
        return True
    if kind == 'live-fare':
        return not v.get('inbound') and not v.get('return_at')
    return not v.get('return_at')

def check_route(kind, cards, responses, retdate):
    fails = []
    priced_direct_seen = False
    for i, c in enumerate(cards):
        a = c['airline']
        if c['unconfirmed'] and (c['see_live'] or c['price'] is None):
            fails.append(f'{a}: unconfirmed without real price')
        if kind in ZERO_FORMALITY:
            if re.search(r'\$325|325\s?\$|Vet est\. \(departure|Véto estim', c['fees']) and not re.search(r'None required|No export|Aucun|필요 없음|不要', c['fees']):
                fails.append(f'{a}: international vet/export estimate on {kind}')
            vet_parts = (c.get('fee_parts') or [])
            if any(re.search(r'Vet cost.*not verified|Vet est\.\s*Not verified', x, re.I) for x in vet_parts):
                fails.append(f'{a}: international vet estimate treated as unknown on {kind}')
            if c.get('has_formality') or re.search(r'Formalities|Formalités|Formalitäten|Formalità|手続き|절차|Trámites', ' '.join(c.get('fee_parts') or [c['fees']]), re.I):
                fails.append(f'{a}: official formalities shown on zero-formality pair ({kind})')
        if kind in ('intra-EU', 'US domestic', 'KR domestic'):
            fr = c['fee']
            m = re.search(r'(\d[\d.,]*)\s*[–-]\s*(\d[\d.,]*)\s*(EUR|USD|€|\$)', fr)
            if m and ('70' in m.group(1)) and ('500' in m.group(2)):
                fails.append(f'{a}: global pet fee range {m.group(0)} on short-haul')
            elif m:
                lo = float(m.group(1).replace(',', '.')); hi = float(m.group(2).replace(',', '.'))
                if hi >= 3 * lo:
                    fails.append(f'{a}: wide pet fee range {m.group(0)} on short-haul')
        # All displayed fee components known => the total must not claim that some fee is unverified.
        parts = c.get('fee_parts') or []
        unknown_rx = r'not verified|unverified|not published|unknown'
        def component_known(x):
            if re.search(unknown_rx, x, re.I):
                return False
            return bool(re.search(r'\$\s?\d|\d[\d,.]*\s?(?:USD|EUR|KRW)|\bFree\b|None required|No export certificate', x, re.I))
        if 'total' in c:
            if not c.get('total') or not parts:
                fails.append(f'{a}: fee breakdown or total could not be read')
            elif (c['price'] is not None and not re.search(unknown_rx, c['fee'], re.I)
                  and re.search(r'\d|\bFree\b', c['fee'], re.I)
                  and all(component_known(x) for x in parts)):
                if re.search(r'unverif|not verified|not published', c['total'], re.I):
                    fails.append(f"{a}: all fees are known but total says « {c['total']} »")
        for ch in c['chips']:
            if ch['over']:
                fails.append(f"{a}: text overflows frame « {ch['text']} » ({ch['sw']}>{ch['w']})")
        if c['direct'] and c['price'] is not None:
            priced_direct_seen = True
        if c['stops'] and priced_direct_seen is False and any(x['direct'] and x['price'] is not None for x in cards[i+1:]):
            fails.append(f'{a}: 1-stop ranked above a priced direct')
    oneway = []
    for k, j in responses:
        if not isinstance(j, dict):
            continue
        for key in ('merged', 'per_airline'):
            pa = j.get(key) or {}
            if isinstance(pa, dict):
                for s, v in pa.items():
                    if isinstance(v, dict) and v.get('price') and _fare_oneway(k, v, retdate):
                        oneway.append(f'{k}:{s}')
    for o in sorted(set(oneway)):
        fails.append(f'one-way fare in response {o}')
    return fails, len(oneway)

def run_coherence(browser, base, dep='2027-01-31', ret='2027-02-07', formats=('desktop', 'tablet', 'mobile')):
    vp = {'desktop': (1440, 900), 'tablet': (820, 1180), 'mobile': (390, 844)}
    results = []
    for fmt in formats:
        ctx = browser.new_context(viewport={'width': vp[fmt][0], 'height': vp[fmt][1]}, locale='en-US', is_mobile=(fmt != 'desktop'), has_touch=(fmt != 'desktop'))
        pg = ctx.new_page()
        for f, t, kind in REFERENCE_ROUTES:
            responses = []
            def onresp(r, responses=responses):
                if 'live-fare' in r.url or 'seen-fare' in r.url:
                    try:
                        responses.append(('live-fare' if 'live-fare' in r.url else 'seen-fare', r.json()))
                    except Exception:
                        pass
            pg.on('response', onresp)
            errs = []
            h = lambda e: errs.append(str(e))
            pg.on('pageerror', h)
            try:
                pg.goto(f'{base}/planner/?from={f}&arr={t}&species=dog&weight=6&mode=cabin&date={dep}&retdate={ret}&class=economy', wait_until='load', timeout=60000)
                pg.wait_for_timeout(19000)
                d = pg.evaluate(COH_JS)
            except Exception as e:
                d = {'cards': [], 'status': '', 'error': str(e)[:120]}
            pg.remove_listener('response', onresp)
            pg.remove_listener('pageerror', h)
            fails, now = check_route(kind, d['cards'], responses, ret)
            if errs:
                fails.append('JS error: ' + errs[0][:100])
            for c in d.get('cards', []):
                if str(c.get('airline', '')).startswith('KLM') and f == 'HAM' and t == 'CDG':
                    if 'to check' not in c.get('fee', '').lower() or 'not verified' in c.get('fee', '').lower():
                        fails.append("KLM: cabin fee should say 'To check'")
            if not d['cards'] and not d.get('status'):
                fails.append('no result card read' + (' (' + d['error'] + ')' if d.get('error') else ''))
            results.append({'route': f'{f}-{t}', 'kind': kind, 'format': fmt, 'cards': [f"{c['airline']}{'' if c['price'] is None else ' $' + str(c['price'])}{' UNCONF' if c['unconfirmed'] else ''}" for c in d['cards']],
                            'status': d.get('status', ''), 'fails': fails,
                            'details': [{'airline': c['airline'], 'fee': c['fee'], 'fees': c['fees'], 'total': c.get('total', '')} for c in d['cards']], 'oneway_in_responses': now})
            print('COHERENCE', json.dumps({k: v for k, v in results[-1].items() if k != 'details'}, ensure_ascii=False), flush=True)
        # 02/01/2027: Singapore cargo screen must show quarantine, including when an airline is present.
        sg_fails = []
        sg = {}
        try:
            pg.goto(f'{base}/planner/?from=JFK&arr=SIN&species=dog&weight=6&mode=cabin&date={dep}&retdate={ret}&class=economy', wait_until='load', timeout=60000)
            sg_js = r"""() => {
              const e = [...document.querySelectorAll('#pl2-budget .pcmp-safe-fees')].find(x => x.offsetParent !== null);
              if (!e) return {text:'', quarantine:false};
              const q = [...e.querySelectorAll('.pcmp-sgq')].find(x => x.offsetParent !== null);
              return {text:e.innerText, q:q ? q.innerText : '', quarantine:!!q,
                      bg:q ? getComputedStyle(q).backgroundColor : '',
                      overflow:!!q && q.scrollWidth > q.clientWidth + 2,
                      source:q ? [...q.querySelectorAll('a')].map(a => a.href).join(' ') : ''};
            }"""
            for _ in range(40):
                sg = pg.evaluate(sg_js)
                if sg.get('text'):
                    break
                pg.wait_for_timeout(500)
            # Let live fare responses finish, since the screen can switch paths after loading.
            pg.wait_for_timeout(4000)
            sg = pg.evaluate(sg_js)
            qt = sg.get('q') or ''
            if not sg.get('quarantine'):
                sg_fails.append('JFK-SIN: Singapore quarantine is not displayed')
            else:
                for label, rx in [
                    ('AQC 30-day quarantine', r'30[- ]day'),
                    ('ventilated rate', r'S\$36/day'),
                    ('air-conditioned rate', r'S\$44/day'),
                    ('transport', r'S\$75'),
                    ('AQC', r'\bAQC\b'),
                ]:
                    if not re.search(rx, qt, re.I):
                        sg_fails.append('JFK-SIN: missing quarantine information: ' + label)
                if 'avs.nparks.gov.sg' not in (sg.get('source') or ''):
                    sg_fails.append('JFK-SIN: missing official AVS quarantine source')
                if sg.get('bg') != 'rgb(246, 239, 225)':
                    sg_fails.append('JFK-SIN: quarantine block is not sand #f6efe1')
                if sg.get('overflow'):
                    sg_fails.append('JFK-SIN: quarantine text overflows its frame')
        except Exception as e:
            sg_fails.append('JFK-SIN: could not read quarantine: ' + str(e)[:120])
        rec = {'route':'JFK-SIN', 'kind':'Singapore cargo quarantine', 'format':fmt,
               'cards':[], 'status':'cargo', 'fails':sg_fails,
               'details':[{'quarantine':sg.get('q','')}], 'oneway_in_responses':0}
        results.append(rec)
        print('COHERENCE', json.dumps({k:v for k,v in rec.items() if k != 'details'}, ensure_ascii=False), flush=True)
        ctx.close()
    total_fail = sum(len(r['fails']) for r in results)
    summary = {'checks': len(results), 'failed_checks': sum(1 for r in results if r['fails']), 'failures': total_fail,
               'oneway_in_responses': sum(r['oneway_in_responses'] for r in results), 'ok': total_fail == 0}
    print('COHERENCE_SUMMARY', json.dumps(summary), flush=True)
    return results, summary
