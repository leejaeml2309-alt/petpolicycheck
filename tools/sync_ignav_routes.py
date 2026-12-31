#!/usr/bin/env python3
"""Merge a JSON export of public.petdesk_ignav_fares into the planner route data.

  python3 tools/sync_ignav_routes.py export.json
  python3 tools/sync_ignav_routes.py            # reapply previously recorded Ignav routes
Export: SELECT * FROM public.petdesk_ignav_fares;
The export is a JSON array, or an object containing rows / data. No network access.
Dates are KST (Asia/Seoul), from observed_at, falling back to fetched_at.
Each distinct cached Ignav response counts once per airline; rerunning the same export changes nothing.
Optional saved Ignav /api/airports responses: reports/ignav-airports.json or reports/ignav-airports/*.json.
Routes to airports whose country is still unknown are recorded with destination_country null,
excluded from country data, and listed in a warning.
"""
import argparse, glob, hashlib, json, os, re, sys
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KST = timezone(timedelta(hours=9))
ROUTES = 'site/assets/data/pcc-ignav-routes.json'
COUNTRY = 'site/assets/data/pcc-country-airlines.json'
HISTORY = 'reports/ignav-uncovered-airlines.json'
REPORT = 'reports/ignav-uncovered-airlines.md'
IGNAV_AIRPORTS = ('reports/ignav-airports.json', 'reports/ignav-airports/*.json')
ALIAS = {'tap': 'tap-air-portugal', 'LATAM Airlines': 'latam', 'GOL Linhas Aéreas': 'gol'}

def path(rel, root=None):
    return os.path.join(root or ROOT, rel)

def load(rel, default=None):
    p = path(rel)
    if not os.path.isfile(p):
        if default is not None: return default
        raise FileNotFoundError(p)
    with open(p, encoding='utf-8') as f:
        return json.load(f)

def dumps(d):
    return json.dumps(d, ensure_ascii=False, indent=2) + '\n'

def serialize(rel, d):
    p = path(rel)
    if os.path.isfile(p):
        with open(p, encoding='utf-8') as f:
            old = f.read()
        try:
            orig = json.loads(old)
        except ValueError:
            orig = None
        if orig is not None:
            for indent in (1, 2, 4, None):
                for asc in (False, True):
                    for end in ('\n', ''):
                        if json.dumps(orig, ensure_ascii=asc, indent=indent) + end == old:
                            return json.dumps(d, ensure_ascii=asc, indent=indent) + end
    return dumps(d)

def published():
    out = {}
    for a in load('site/assets/data/pcc-airlines.json')['airlines']:
        pg = a.get('page')
        if a.get('has_page') and pg and os.path.isfile(path('site/' + pg.lstrip('/'))):
            out[a['slug']] = a
    return out

def iata_map(pub):
    with open(path('petdesk/supabase/functions/petdesk/seen_fares.ts'), encoding='utf-8') as f:
        s = f.read()
    start = s.index('export const SLUG_IATA')
    blk = s[start:s.index('};', start)]
    m = {}
    # Same precedence as the backend: later mappings win, except the old "tap" alias.
    for slug, code in re.findall(r'"([a-z0-9-]+)":\s*"([A-Z0-9]{2})"', blk):
        if slug != 'tap':
            m[code] = slug
    for a in load('site/airlines/data/compare-airlines.json')['airlines']:
        code = a.get('iata')
        if code and a['slug'] in pub and m.get(code) not in pub:
            m[code] = a['slug']
    return {k: v for k, v in m.items() if v in pub}

def resolve(f, pub, mapping):
    slug = f.get('airline_slug')
    slug = ALIAS.get(slug, slug)
    code = str(f.get('airline_iata') or '').upper()
    if slug == 'virgin-atlantic' or code == 'VS':
        return 'virgin-atlantic' if 'virgin-atlantic' in pub else 'virgin-atlantic'
    if slug in pub:
        return slug
    return mapping.get(code)

def airports():
    m = {}
    for p in sorted(glob.glob(path('site/airport/*/meta.json'))):
        try:
            with open(p, encoding='utf-8') as f: d = json.load(f)
            if d.get('iata') and d.get('country'): m[d['iata']] = d['country']
        except (OSError, ValueError, AttributeError):
            pass
    with open(path('petdesk/supabase/functions/petdesk/seen_fares.ts'), encoding='utf-8') as f:
        s = f.read()
    blk = s[s.index('export const DEST_AIRPORTS'):]
    blk = blk[:blk.index('};')]
    hawaii = set()
    for cc, arr in re.findall(r'([A-Z]{2}):\s*\[([^\]]*)\]', blk):
        for code in re.findall(r'"([A-Z]{3})"', arr):
            m.setdefault(code, cc)
            if cc == 'HI': hawaii.add(code)
    for cc, v in load('site/assets/data/pcc-dest-aliases.json', {}).get('countries', {}).items():
        for code in v.get('iata', []):
            m.setdefault(code, cc)
    for a in load('site/assets/data/pcc-airports.json')['airports']:
        m[a['iata']] = a['country']
    for code in hawaii:
        m[code] = 'HI'
    return {k: ('GB' if v == 'UK' else v) for k, v in m.items()}

def country_lookup():
    """Accept ISO alpha-2 codes and country names available in the repository."""
    names = {}
    data = load('site/assets/data/pcc-countries.json', {})
    for c in data.get('countries', []):
        if isinstance(c, dict) and c.get('code'):
            for n in (c.get('names') or {}).values():
                if isinstance(n, str): names[n.casefold()] = c['code']
    for cc, v in load('site/assets/data/pcc-dest-aliases.json', {}).get('countries', {}).items():
        for n in v.get('names', []):
            if isinstance(n, str): names.setdefault(n.casefold(), cc)
    try:
        import pycountry
        for c in pycountry.countries:
            names.setdefault(c.name.casefold(), c.alpha_2)
            if getattr(c, 'official_name', None): names.setdefault(c.official_name.casefold(), c.alpha_2)
            if getattr(c, 'common_name', None): names.setdefault(c.common_name.casefold(), c.alpha_2)
    except ImportError:
        pass

    def resolve_country(code, value):
        if code in ('HNL', 'OGG', 'KOA', 'LIH', 'ITO', 'JHM'):
            return 'HI'
        if not isinstance(value, str): return None
        v = value.strip()
        cc = v.upper() if re.fullmatch(r'[A-Za-z]{2}', v) else names.get(v.casefold())
        return 'GB' if cc == 'UK' else cc
    return resolve_country

def add_stored_ignav_airports(m):
    """Use only previously saved Ignav responses. Repository airport data keeps priority."""
    files = []
    for pattern in IGNAV_AIRPORTS:
        files += sorted(glob.glob(path(pattern)))
    if not files: return
    resolve_country = country_lookup()
    found = {}
    for filename in files:
        try:
            with open(filename, encoding='utf-8') as f:
                d = json.load(f)
        except (OSError, ValueError) as e:
            print('Warning: unreadable saved Ignav airport data ' + os.path.relpath(filename, ROOT) + ': ' + str(e), file=sys.stderr)
            continue
        if isinstance(d, dict):
            d = d.get('airports', d.get('data', [d] if ('code' in d or 'iata' in d) else []))
        if not isinstance(d, list):
            print('Warning: unexpected saved Ignav airport data ' + os.path.relpath(filename, ROOT), file=sys.stderr)
            continue
        for a in d:
            if isinstance(a, list):  # several saved responses concatenated
                entries = a
            else:
                entries = [a]
            for item in entries:
                if not isinstance(item, dict): continue
                code = str(item.get('code') or item.get('iata') or '').strip().upper()
                if not re.fullmatch(r'[A-Z]{3}', code): continue
                cc = resolve_country(code, item.get('country_code') or item.get('country'))
                if cc: found.setdefault(code, set()).add(cc)
    for code, countries in sorted(found.items()):
        if m.get(code): continue
        if len(countries) == 1:
            m[code] = next(iter(countries))
        else:
            print('Warning: conflicting saved Ignav countries for airport ' + code, file=sys.stderr)

def parse_time(v):
    if not v: raise ValueError('missing observation timestamp')
    s = str(v).strip().replace(' ', 'T', 1)
    if s.endswith('Z'): s = s[:-1] + '+00:00'
    if re.search(r'[+-]\d{2}$', s): s += ':00'
    # Accept Postgres fractional seconds of any length.
    s = re.sub(r'\.(\d+)', lambda m: '.' + (m.group(1) + '000000')[:6], s, count=1)
    d = datetime.fromisoformat(s)
    if d.tzinfo is None: d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)

def times(row):
    fetched = row.get('fetched_at')
    observed = parse_time(row.get('observed_at') or fetched)
    base = parse_time(fetched or row.get('observed_at'))
    return observed.isoformat(), base.isoformat(), observed.astimezone(KST).date().isoformat()

def rows_of(d):
    if isinstance(d, list): rows = d
    elif isinstance(d, dict):
        rows = d.get('rows', d.get('data'))
        if not isinstance(rows, list): raise ValueError('Expected a JSON array of petdesk_ignav_fares rows')
    else:
        raise ValueError('Expected a JSON array of petdesk_ignav_fares rows')
    if any(not isinstance(r, dict) or not r.get('origin') or not r.get('destination') for r in rows):
        raise ValueError('Invalid petdesk_ignav_fares row')
    return rows

def array(v):
    if v is None: return []
    if isinstance(v, str): v = json.loads(v)
    if not isinstance(v, list): raise ValueError('Expected a JSON array in fares or uncovered')
    return v

def leg_info(f, row):
    o = f.get('outbound') or {}
    stops = o.get('stops')
    if stops is None:
        if o.get('nonstop') is True: stops = 0
        else: return None
    if not isinstance(stops, int) or isinstance(stops, bool) or stops < 0: return None
    return {
        'origin': str(o.get('from') or row['origin']).upper(),
        'destination': str(o.get('to') or row['destination']).upper(),
        'status': 'direct' if stops == 0 else 'stops',
        'stops': stops,
        'via': list(o.get('via') or []),
    }

def newer(a, b):
    """Prefer the latest observation; deterministic tie-breaking."""
    def k(x):
        return (x.get('observed_at', ''), -int(x.get('stops') or 0), json.dumps(x, sort_keys=True, ensure_ascii=False))
    return k(a) > k(b)

def source(r):
    desc = 'direct' if r['status'] == 'direct' else str(r['stops']) + (' stop' if r['stops'] == 1 else ' stops')
    if r.get('via'): desc += ' via ' + ', '.join(r['via'])
    return r['source'] + ' (' + r['origin'] + '-' + r['destination'] + ', ' + desc + ')'

def entry_slugs(e):
    if isinstance(e, str): return {ALIAS.get(e, e)}
    if not isinstance(e, dict): return set()
    s = e.get('airline') or e.get('id')
    out = {ALIAS.get(s, s)} if s else set()
    if isinstance(e.get('value'), list):
        for v in e['value']: out |= entry_slugs(v)
    return out

def merge_country(data, routes, pub=None):
    countries = data.setdefault('countries', {})
    added = []
    for r in routes:
        slug, cc = r['airline'], r.get('destination_country')
        if not cc: continue
        if slug == 'virgin-atlantic' or (pub is not None and slug not in pub): continue
        lst = countries.setdefault(cc, [])
        hit = next((e for e in lst if isinstance(e, dict) and ALIAS.get(e.get('airline') or e.get('id'), e.get('airline') or e.get('id')) == slug), None)
        if hit is None:
            nested = next((e for e in lst if slug in entry_slugs(e)), None)
            if nested is not None and isinstance(nested, dict) and isinstance(nested.get('value'), list):
                hit = next((v for v in nested['value'] if isinstance(v, dict) and slug in entry_slugs(v)), None)
        if hit is None:
            hit = {'airline': slug, 'sources': []}
            lst.append(hit)
            added.append((cc, slug))
        if not isinstance(hit.get('sources'), list):
            hit['sources'] = [hit['source']] if isinstance(hit.get('source'), str) else []
        pat = re.compile(r'^Ignav \d{4}-\d{2}-\d{2} \(' + re.escape(r['origin'] + '-' + r['destination']) + r', (direct|\d+ stops?)( via [^)]*)?\)$')
        new = source(r)
        idx = next((i for i, s in enumerate(hit['sources']) if isinstance(s, str) and pat.match(s)), None)
        if idx is None:
            hit['sources'].append(new)
        else:
            hit['sources'] = [s for i, s in enumerate(hit['sources']) if i == idx or not (isinstance(s, str) and pat.match(s))]
            hit['sources'][idx] = new
    return added

def restore_countries(data):
    """Used by the country generator so regeneration keeps recorded Ignav routes."""
    routes = load(ROUTES, {}).get('routes', [])
    if routes: merge_country(data, routes, published())
    return data

def clean(s):
    return str(s or '').replace('|', '/').replace('\n', ' ').replace('\r', ' ').strip()

def report(hist, pub, mapping):
    lines = [
        '# Ignav : compagnies à couvrir',
        '',
        'Compagnies renvoyées par Ignav sans page PCC. Elles ne sont pas affichées dans le planner. La liste est cumulative.',
        'Nombre = nombre de réponses Ignav distinctes (dates en heure de Séoul, KST).',
        '',
        '| Compagnie | Code IATA | Routes observées | Dernière observation | Nombre |',
        '|---|---|---|---|---:|',
    ]
    items = []
    for code, a in hist.get('airlines', {}).items():
        if code in mapping or code == 'VS' or not a.get('observations'): continue
        obs = list(a['observations'].values())
        routes = sorted({o['origin'] + '-' + o['destination'] for o in obs})
        last = max(o['date'] for o in obs)
        items.append((-len(obs), code, a.get('name') or code, routes, last))
    for neg, code, name, routes, last in sorted(items):
        lines.append('| ' + ' | '.join([clean(name), clean(code), ', '.join(routes), last, str(-neg)]) + ' |')
    missing = sum(1 for c in hist.get('coverage', {}).values() if not c.get('recorded'))
    recorded = sum(1 for c in hist.get('coverage', {}).values() if c.get('recorded'))
    if not items:
        lines += ['', 'Aucune compagnie à couvrir enregistrée.' if not missing else 'Liste indisponible : aucune des données Ignav enregistrées ne contient encore les compagnies sans page PCC.' if not recorded else 'Aucune compagnie à couvrir dans les données disponibles.']
    if missing:
        lines += ['', 'Attention : ' + str(missing) + ' trajet(s) en cache ont été enregistrés par une version de petdesk qui filtrait les compagnies sans page PCC avant stockage. Cette liste peut donc être incomplète.']
    return '\n'.join(lines) + '\n'

def main():
    global ROOT
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('export', nargs='*', help='JSON export(s) of petdesk_ignav_fares')
    ap.add_argument('--root', default=ROOT, help=argparse.SUPPRESS)
    ap.add_argument('--dry-run', action='store_true', help='show changes without writing')
    args = ap.parse_args()
    ROOT = os.path.abspath(args.root)
    pub = published()
    mapping = iata_map(pub)
    apmap = airports()
    add_stored_ignav_airports(apmap)
    store = load(ROUTES, {'_about': 'Routes confirmed by Ignav observations, direct or with stops. Updated by tools/sync_ignav_routes.py. Cumulative; dates in KST.', 'routes': []})
    routes = {(r['airline'], r['origin'], r['destination']): r for r in store['routes']}
    hist = load(HISTORY, {'airlines': {}, 'coverage': {}})
    unknown = set()

    def put_route(slug, info, obs, date):
        if slug == 'virgin-atlantic': return
        dc = apmap.get(info['destination']) or None
        r = dict(airline=slug, **info)
        r.update(origin_country=apmap.get(info['origin']), destination_country=dc, source='Ignav ' + date, observed_at=obs)
        k = (slug, r['origin'], r['destination'])
        if k not in routes or newer(r, routes[k]): routes[k] = r

    for filename in args.export:
        with open(filename, encoding='utf-8') as f:
            rows = rows_of(json.load(f))
        for row in rows:
            if row.get('status') == 'error': continue
            obs, fetched, date = times(row)
            key = str(row.get('key') or '|'.join(str(row.get(k, '')) for k in ('origin', 'destination', 'depart_date', 'return_date', 'cabin_class')))
            recorded = isinstance(row.get('uncovered'), list) or (isinstance(row.get('uncovered'), str) and row.get('uncovered') != '')
            cov = {'fetched_at': fetched, 'recorded': recorded}
            prev = hist['coverage'].get(key)
            if not prev or fetched >= prev['fetched_at']: hist['coverage'][key] = cov
            for f in array(row.get('fares')) + array(row.get('suspended')) + array(row.get('uncovered')):
                if not isinstance(f, dict): continue
                info = leg_info(f, row)
                slug = resolve(f, pub, mapping)
                if slug == 'virgin-atlantic': continue
                if slug and slug in pub:
                    if info is None: raise ValueError('Ignav fare without outbound stops: ' + key + ' ' + slug)
                    put_route(slug, info, obs, date)
                    continue
                code = str(f.get('airline_iata') or '').upper()
                if not code: code = str(f.get('airline_slug') or '??').upper()
                a = hist['airlines'].setdefault(code, {'name': code, 'observations': {}})
                ident = hashlib.sha256((key + '|' + fetched + '|' + code).encode()).hexdigest()[:24]
                o = dict(origin=row['origin'], destination=row['destination'], date=date, observed_at=obs,
                         name=str(f.get('airline_name') or code), leg=info)
                a['observations'][ident] = o

    # Promote airlines whose PCC page was created since they were observed.
    for code in sorted(hist['airlines']):
        a = hist['airlines'][code]
        if a['observations']:
            last = max(a['observations'].values(), key=lambda o: (o['observed_at'], o['name']))
            a['name'] = last['name']
        if code in mapping:
            for o in a['observations'].values():
                if o.get('leg'): put_route(mapping[code], o['leg'], o['observed_at'], o['date'])
    for code in list(hist['airlines']):
        if code in mapping: del hist['airlines'][code]

    # Resolve previously recorded routes if airport data has become available since.
    for r in routes.values():
        origin = apmap.get(r.get('origin')) or r.get('origin_country') or None
        dest = apmap.get(r.get('destination')) or r.get('destination_country') or None
        if r.get('origin_country') != origin: r['origin_country'] = origin
        if r.get('destination_country') != dest: r['destination_country'] = dest
        for field, value in (('origin', origin), ('destination', dest)):
            if not value and r.get(field): unknown.add(r[field])
    for a in hist['airlines'].values():
        for o in a['observations'].values():
            leg = o.get('leg') or {}
            for field in ('origin', 'destination'):
                code = leg.get(field) or o.get(field)
                if code and not apmap.get(code): unknown.add(code)


    store['routes'] = sorted(routes.values(), key=lambda r: (r['origin'], r['destination'], r['airline']))
    country = load(COUNTRY)
    added = merge_country(country, store['routes'], pub)
    writes = {}
    def stage(rel, text):
        p = path(rel)
        old = None
        if os.path.isfile(p):
            with open(p, encoding='utf-8', newline='') as f: old = f.read()
        if old != text: writes[rel] = text
    def stage_data(rel, text):
        stage(rel, text)
        stage('static/' + rel[len('site/'):], text)

    stage_data(ROUTES, serialize(ROUTES, store) if os.path.exists(path(ROUTES)) else dumps(store))
    stage_data(COUNTRY, serialize(COUNTRY, country))
    hist['airlines'] = dict(sorted(hist['airlines'].items()))
    hist['coverage'] = dict(sorted(hist['coverage'].items()))
    for a in hist['airlines'].values():
        a['observations'] = dict(sorted(a['observations'].items()))
    stage(HISTORY, dumps(hist))
    stage(REPORT, report(hist, pub, mapping))

    def read_stage(rel):
        if rel in writes: return writes[rel]
        with open(path(rel), encoding='utf-8', newline='') as f: return f.read()

    # Content-based cache versions, updated automatically for weekly runs.
    jsrel = 'site/assets/js/pcc-planner.js'
    js = read_stage(jsrel)
    for name in ('pcc-country-airlines.json', 'pcc-ignav-routes.json'):
        h = hashlib.sha256(read_stage('site/assets/data/' + name).encode()).hexdigest()[:10]
        pat = r'(/assets/data/' + re.escape(name) + r'\?v=)[^\'"&]+'
        js, n = re.subn(pat, lambda m: m.group(1) + 'ig' + h, js)
        if not n: raise SystemExit('Planner does not load ' + name)
    stage_data(jsrel, js)
    h = hashlib.sha256(js.encode()).hexdigest()[:10]
    for p in sorted(glob.glob(path('site/planner/index.html')) + glob.glob(path('site/*/planner/index.html'))):
        rel = os.path.relpath(p, ROOT)
        html = read_stage(rel)
        html = re.sub(r'(/assets/js/pcc-planner\.js\?v=)[^\'"&]+', lambda m: m.group(1) + 'ig' + h, html)
        stage_data(rel, html)

    if unknown:
        print('Warning: unknown airport country, routes and uncovered airlines recorded; '
              'country-data merge skipped for unknown destinations: ' + ', '.join(sorted(unknown)), file=sys.stderr)

    for cc in sorted({c for c, _ in added}):
        print(cc + ': ' + ', '.join(s for c, s in added if c == cc))
    print(str(len(store['routes'])) + ' Ignav routes; ' + str(len(writes)) + ' file(s) ' + ('would change' if args.dry_run else 'changed'))
    if not args.dry_run:
        for rel, text in writes.items():
            p = path(rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'w', encoding='utf-8', newline='') as f: f.write(text)
    return 0

if __name__ == '__main__':
    sys.exit(main())
