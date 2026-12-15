#!/usr/bin/env python3
"""Merge lot7 airline-zones.json + airline-zones-part2.json by id into site/static assets/data/airline-zones.json.
Spirit (removed: true) is dropped. --check only verifies."""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = '/workspace/pcc-data-20261215-patch/lot7-desk'
check = '--check' in sys.argv
merged = {}
for fn in ('airline-zones.json', 'airline-zones-part2.json'):
    d = json.load(open(os.path.join(SRC, fn), encoding='utf-8'))
    for a in d['airlines']:
        if a.get('removed'): continue
        if a['id'] in merged: print('WARN duplicate id', a['id'], fn)
        merged[a['id']] = a
# fees-fix-5.json replaces matching fee entries (same airline, service, zones, status)
fix = json.load(open(os.path.join(SRC, 'fees-fix-5.json'), encoding='utf-8'))
for rep in fix['replacements']:
    a = merged[rep['airline_id']]
    rp = rep['replaces']
    idx = [i for i, f in enumerate(a.get('fees', [])) if f.get('service') == rp['service'] and f.get('zones') == rp['zones'] and f.get('status') == rp['status']]
    if len(idx) != 1:
        # already replaced?
        if any(f.get('_fix5') for f in a.get('fees', [])): continue
        print('FIX5 no match', rep['airline_id'], idx); sys.exit(2)
    new = []
    for f in rep['fees']:
        g = dict(f); g['zones'] = [g.pop('zone')]; g['_fix5'] = True; new.append(g)
    a['fees'][idx[0]:idx[0] + 1] = new
# turkish-fees.json: verified cabin fares per typical trip + Business +50% (generic class multiplier)
tk = json.load(open(os.path.join(SRC, 'turkish-fees.json'), encoding='utf-8'))
T = merged['turkish']
keep = [f for f in T.get('fees', []) if 'interline' in str(f.get('service'))]
new = []
for f in tk['cabin_fees']:
    g = {k: v for k, v in f.items() if k not in ('airline',)}
    g['service'] = 'cabin'; g['zones'] = [g.pop('zone')]; g['_turkish_fees'] = True
    if 'via Istanbul' in g['zones'][0]: g['from'] = True
    new.append(g)
T['fees'] = new + keep
bs = tk['business_class_surcharge']
T['class_fee_multiplier'] = {'business': 1.5, 'status': bs['status'], 'public_note': bs.get('public_note'), 'source_url': bs.get('source_url'), 'read_at': bs.get('read_at')}
T['public_note'] = tk.get('public_note')
T['fee_calculator_url'] = 'https://www.turkishairlines.com/en-int/any-questions/traveling-with-pets/pet-fee-calculator/'
# virgin-atlantic-acceptance.json: generic pet_acceptance.status (e.g. suspended)
va = json.load(open('/workspace/pcc-data-20261215-patch/lot6-classes/virgin-atlantic-acceptance.json', encoding='utf-8'))
merged[va['airline']]['pet_acceptance'] = va['pet_acceptance']
out = {'_about': 'PCC Manager lot7 airline zones and fees by zone, merged by id from airline-zones.json + airline-zones-part2.json, fees-fix-5.json applied. TAP id = tap.', 'airlines': merged}
txt = json.dumps(out, ensure_ascii=False, indent=1) + '\n'
bad = 0
for base in ('site', 'static'):
    p = os.path.join(ROOT, base, 'assets/data/airline-zones.json')
    cur = open(p, encoding='utf-8').read() if os.path.exists(p) else None
    if cur != txt:
        if check: print('DIFF', p); bad += 1
        else: open(p, 'w', encoding='utf-8').write(txt)
print(('CHECK ' if check else '') + ('OK' if not bad else 'KO'), 'airlines', len(merged), 'tap' in merged, 'spirit' in merged)
sys.exit(1 if bad else 0)
