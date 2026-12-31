#!/usr/bin/env python3
"""Offline test of Ignav route synchronization with the 2027-01-01 export, including JFK-CPH.

  python3 tools/test_sync_ignav_routes.py
All writes happen in a temporary copy of the required repository files.
"""
import copy, glob, json, os, shutil, subprocess, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXTURE = os.path.join(ROOT, 'tools', 'fixtures', 'ignav-export-2027-01-01.json')
ROUTES = 'site/assets/data/pcc-ignav-routes.json'
COUNTRY = 'site/assets/data/pcc-country-airlines.json'

class SyncIgnavRoutesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='test-ignav-')
        self.addCleanup(self.tmp.cleanup)
        self.root = self.tmp.name
        files = ['tools/sync_ignav_routes.py', 'petdesk/supabase/functions/petdesk/seen_fares.ts',
                 'site/assets/data/pcc-airlines.json', 'site/assets/data/pcc-airports.json',
                 'site/assets/data/pcc-dest-aliases.json', 'site/assets/data/pcc-countries.json',
                 'site/airlines/data/compare-airlines.json', ROUTES, COUNTRY,
                 'site/assets/js/pcc-planner.js', 'reports/ignav-uncovered-airlines.json',
                 'reports/ignav-uncovered-airlines.md']
        files += [os.path.relpath(p, ROOT) for pattern in
                  ('site/airport/*/meta.json', 'site/planner/index.html', 'site/*/planner/index.html')
                  for p in glob.glob(os.path.join(ROOT, pattern))]
        files += ['static/' + p[len('site/'):] for p in list(files) if p.startswith('site/') and
                  '/airport/' not in p]
        for p in files:
            src = os.path.join(ROOT, p)
            if os.path.isfile(src):
                dst = os.path.join(self.root, p)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(src, dst)
        for a in self.get('site/assets/data/pcc-airlines.json')['airlines']:
            page = a.get('page')
            if a.get('has_page') and page and os.path.isfile(os.path.join(ROOT, 'site', page.lstrip('/'))):
                dst = os.path.join(self.root, 'site', page.lstrip('/'))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if not os.path.exists(dst):
                    open(dst, 'w').close()
        with open(FIXTURE, encoding='utf-8') as f:
            self.rows = json.load(f)

        # Start without CPH so the test remains meaningful after the fixture has been merged.
        for prefix in ('site/', 'static/'):
            rel = prefix + 'assets/data/pcc-ignav-routes.json'
            d = self.get(rel)
            d['routes'] = [r for r in d['routes'] if r['destination'] != 'CPH']
            self.put(rel, d)
        d = self.get('site/assets/data/pcc-airports.json')
        d['airports'] = [a for a in d['airports'] if a.get('iata') != 'CPH']
        self.put('site/assets/data/pcc-airports.json', d)
        self.put('reports/ignav-uncovered-airlines.json', {'airlines': {}, 'coverage': {}})

    def get(self, rel):
        with open(os.path.join(self.root, rel), encoding='utf-8') as f:
            return json.load(f)

    def put(self, rel, data):
        p = os.path.join(self.root, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.write('\n')

    def run_sync(self, rows=None, extra=True):
        args = ['python3', os.path.join(self.root, 'tools/sync_ignav_routes.py'), '--root', self.root]
        if extra:
            self.put('input.json', self.rows if rows is None else rows)
            args.append(os.path.join(self.root, 'input.json'))
        r = subprocess.run(args, cwd=self.root, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        return r

    def cph(self):
        return [r for r in self.get(ROUTES)['routes'] if r['origin'] == 'JFK' and r['destination'] == 'CPH']

    def snapshot(self):
        out = {}
        for base in ('site/assets', 'static', 'reports', 'site/planner'):
            for dp, _, names in os.walk(os.path.join(self.root, base)):
                for n in names:
                    p = os.path.join(dp, n)
                    with open(p, 'rb') as f:
                        out[os.path.relpath(p, self.root)] = f.read()
        return out

    def assert_mirror(self):
        for rel in (ROUTES, COUNTRY, 'site/assets/js/pcc-planner.js'):
            with open(os.path.join(self.root, rel), 'rb') as a, \
                 open(os.path.join(self.root, 'static/' + rel[len('site/'):]), 'rb') as b:
                self.assertEqual(a.read(), b.read(), rel)

    def make_unknown(self):
        for prefix in ('site/',):
            p = os.path.join(self.root, prefix, 'airport')
            for meta in glob.glob(os.path.join(p, '*', 'meta.json')):
                with open(meta, encoding='utf-8') as f:
                    d = json.load(f)
                if d.get('iata') == 'CPH':
                    os.remove(meta)
        aliases = self.get('site/assets/data/pcc-dest-aliases.json')
        for v in aliases.get('countries', {}).values():
            if 'iata' in v:
                v['iata'] = [x for x in v['iata'] if x != 'CPH']
        self.put('site/assets/data/pcc-dest-aliases.json', aliases)

    def test_current_export(self):
        self.assertTrue(any(r['origin'] == 'JFK' and r['destination'] == 'CPH' for r in self.rows))
        r = self.run_sync()
        expected = {f['airline_slug'] for row in self.rows if row['destination'] == 'CPH'
                    for f in row['fares'] if f['airline_slug'] != 'virgin-atlantic'}
        self.assertEqual({x['airline'] for x in self.cph()}, expected)
        unknown = [x for x in self.cph() if not x.get('destination_country')]
        if unknown:
            self.assertIn('CPH', r.stderr)
            self.assertIn('Warning:', r.stderr)
        elif not self.cph():
            self.fail('No JFK-CPH route recorded')
        self.assertNotIn('null', self.get(COUNTRY)['countries'])
        self.assert_mirror()
        self.run_sync()
        before = self.snapshot()
        final = self.run_sync()
        self.assertEqual(before, self.snapshot())
        self.assertIn('0 file(s) changed', final.stdout)

    def test_unknown_airport_records_routes_and_uncovered_airlines(self):
        self.make_unknown()
        rows = copy.deepcopy(self.rows)
        for row in rows:
            if row['destination'] == 'CPH':
                u = copy.deepcopy(row['fares'][0])
                u.update(airline_iata='ZZ', airline_slug='', airline_name='Test Airline')
                row['uncovered'] = [u]
            elif row['origin'] == 'JFK' and row['destination'] == 'CDG':
                f = copy.deepcopy(row['fares'][0])
                f['outbound']['to'] = 'ZQX'
                row['fares'].append(f)
        before = self.get(COUNTRY)
        r = self.run_sync(rows)
        warnings = [line for line in r.stderr.splitlines() if line.startswith('Warning:')]
        self.assertEqual(len(warnings), 1, r.stderr)
        unknown_codes = {x['destination'] for x in self.get(ROUTES)['routes'] if not x.get('destination_country')}
        self.assertIn('ZQX', warnings[0])
        self.assertTrue(unknown_codes)
        for code in unknown_codes:
            self.assertIn(code, warnings[0])

        routes = self.get(ROUTES)['routes']
        self.assertTrue(self.cph())
        self.assertTrue(any(x['destination'] == 'ZQX' and x['destination_country'] is None for x in routes))
        hist = self.get('reports/ignav-uncovered-airlines.json')
        obs = list(hist['airlines']['ZZ']['observations'].values())
        self.assertEqual([(o['origin'], o['destination']) for o in obs], [('JFK', 'CPH')])
        countries = self.get(COUNTRY)['countries']
        for cc in countries:
            self.assertRegex(cc, r'^[A-Z]{2}$')
        cph_unknown = all(not x.get('destination_country') for x in self.cph())
        if cph_unknown:
            self.assertIn('CPH', warnings[0])
            self.assertEqual(countries.get('DK'), before['countries'].get('DK'))
        text = json.dumps(countries)
        self.assertNotIn('ZQX', text)
        self.assertNotIn('Test Airline', text)
        self.assert_mirror()

    def test_saved_ignav_airports_resolve_previous_routes(self):
        self.make_unknown()
        self.run_sync()
        if any(x.get('destination_country') for x in self.cph()):
            self.skipTest('CPH is already known from another repository source')
        self.put('reports/ignav-airports.json', [
            {'code': 'CPH', 'name': 'Copenhagen Airport', 'city': 'Copenhagen', 'country': 'DK'},
            {'code': 'CDG', 'name': 'Paris', 'city': 'Paris', 'country': 'US'},
        ])
        r = self.run_sync(extra=False)
        self.assertNotIn('CPH', r.stderr)
        self.assertTrue(self.cph())
        self.assertTrue(all(x['destination_country'] == 'DK' for x in self.cph()))
        dk = json.dumps(self.get(COUNTRY)['countries'].get('DK', []))
        self.assertIn('JFK-CPH', dk)
        self.assertTrue(all(x['destination_country'] == 'FR' for x in self.get(ROUTES)['routes']
                            if x['destination'] == 'CDG'))
        self.assert_mirror()

    def test_repo_airport_data_keeps_priority(self):
        self.make_unknown()
        d = self.get('site/assets/data/pcc-airports.json')
        d['airports'].append({'iata': 'CPH', 'country': 'DK'})
        self.put('site/assets/data/pcc-airports.json', d)
        self.put('reports/ignav-airports/response.json', [
            {'code': 'CPH', 'name': 'Copenhagen Airport', 'city': 'Copenhagen', 'country': 'SE'}])
        r = self.run_sync()
        self.assertNotIn('CPH', r.stderr)
        self.assertTrue(all(x['destination_country'] == 'DK' for x in self.cph()))
        self.assertIn('JFK-CPH', json.dumps(self.get(COUNTRY)['countries'].get('DK', [])))

    def test_unreadable_saved_airports_do_not_stop_run(self):
        self.make_unknown()
        p = os.path.join(self.root, 'reports/ignav-airports.json')
        with open(p, 'w', encoding='utf-8') as f:
            f.write('{broken')
        r = self.run_sync()
        self.assertIn('unreadable saved Ignav airport data', r.stderr)
        self.assertTrue(self.cph())

if __name__ == '__main__':
    unittest.main(verbosity=2)
