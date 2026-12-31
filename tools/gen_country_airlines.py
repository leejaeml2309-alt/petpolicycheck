#!/usr/bin/env python3
"""Generate site/assets/data/pcc-country-airlines.json: airlines documented by our own published pages
as serving a destination country (route pages site/routes/*.html and the country guide).
This is NOT a departure x destination confirmation: the planner shows these airlines only in the
'route from this airport not confirmed' group. Direct flights come only from pcc-direct-routes.json."""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
NAMES = {'australia': 'AU', 'canada': 'CA', 'france': 'FR', 'germany': 'DE', 'italy': 'IT', 'japan': 'JP',
         'mexico': 'MX', 'philippines': 'PH', 'south-korea': 'KR', 'spain': 'ES', 'uk': 'GB', 'usa': 'US',
         'india': 'IN', 'thailand': 'TH'}
ALIASES = {'ana': 'ana', 'jal': 'jal'}

def read(p):
    return open(p, encoding='utf-8').read()

def noindex(h):
    return bool(re.search(r'<meta[^>]*name=["\']?robots["\']?[^>]*noindex', h, re.I))

def main():
    fees = json.loads(read(os.path.join(SITE, 'assets/data/pcc-fees-rules.json')))
    known = set(json.loads(read(os.path.join(SITE, 'assets/data/pcc-airlines.json'))).get('airlines') and
                [a['slug'] for a in json.loads(read(os.path.join(SITE, 'assets/data/pcc-airlines.json')))['airlines']])
    out = {}
    def add(cc, slug, src):
        if slug not in known:
            return
        e = out.setdefault(cc, {})
        e.setdefault(slug, [])
        if src not in e[slug]:
            e[slug].append(src)
    # 1. planner routes (verified lists of the 4 original destinations)
    for cc, r in (fees.get('routes') or {}).items():
        for slug in r.get('airlines') or []:
            add(cc, slug, 'pcc-fees-rules.json routes.' + cc)
    # 2. route pages
    rd = os.path.join(SITE, 'routes')
    for f in sorted(os.listdir(rd)):
        if not f.endswith('.html') or f == 'index.html':
            continue
        h = read(os.path.join(rd, f))
        if noindex(h):
            continue
        base = f[:-5]
        parts = base.split('-to-')
        if len(parts) == 2:
            a, b = parts
        else:
            m = re.match(r'^(usa)-([a-z-]+)$', base)
            if not m:
                continue
            a, b = m.group(1), m.group(2)
        # airline slug suffix
        slug = None
        for k in sorted(known, key=len, reverse=True):
            if b.endswith('-' + k):
                slug, b = k, b[:-(len(k) + 1)]
                break
            if a.endswith('-' + k):
                slug, a = k, a[:-(len(k) + 1)]
                break
        ccs = [NAMES[x] for x in (a, b) if x in NAMES]
        links = sorted(set(re.findall(r'airlines/([a-z0-9-]+)\.html', h)) - {'snub-nosed-breeds', 'index', 'compare'})
        for cc in ccs:
            if cc == 'US':
                continue  # the other end is the destination country
            if slug:
                add(cc, slug, '/routes/' + f)
            for l in links:
                add(cc, l, '/routes/' + f)
    # 3. destination pages of US / Hawaii list domestic airlines
    for cc, rel in (('US', 'countries/usa.html'), ('HI', 'hawaii/index.html')):
        p = os.path.join(SITE, rel)
        if os.path.isfile(p):
            for l in sorted(set(re.findall(r'airlines/([a-z0-9-]+)\.html', read(p))) - {'snub-nosed-breeds', 'index', 'compare'}):
                add(cc, l, '/' + rel)
    # 15/12/2026 manual additions with an official airline destinations/route page as source (kept on regeneration)
    MANUAL = {
        'FR': [('air-canada', 'https://www.aircanada.com/en-ca/our-destinations (Montreal YUL - Paris CDG, Montreal YUL - Lyon LYS, ongoing; read 2026-12-15)')],
        'DO': [('american', 'https://www.aa.com/en-us/flights-to-dominican-republic (Santo Domingo SDQ, Punta Cana PUJ, Santiago STI; read 2026-12-15)'),
               ('delta', 'https://www.delta.com/us/en/flight-deals/caribbean-flights/flights-to-punta-cana (Punta Cana, Dominican Republic; read 2026-12-15)')],
    }
    TK = 'https://www.turkishairlines.com/en-int/flight-destinations (read 2026-12-15)'
    for cc in ['FR', 'DE', 'IT', 'ES', 'GB', 'US', 'CA', 'MX', 'JP', 'TH', 'PH', 'IN', 'AU']:
        MANUAL.setdefault(cc, []).append(('turkish', TK))
    # 16/12/2026 missing-prices fix: Korean Air (home KR) official booking pages show it sells Seoul ICN to each country
    # (16/12/2026 NO-GO: Mexico removed, Korean Air has no passenger flight to MX; the only nonstop ICN-MEX is Aeromexico AM91)
    # (nonstop or connection, not a direct-flight confirmation); Turkish serves Seoul ICN via Istanbul.
    KE = 'https://www.koreanair.com/flights/en/flights-from-seoul-to-'
    KE_CITIES = {'AU': ['sydney'], 'CA': ['vancouver', 'toronto'], 'DE': ['frankfurt'], 'ES': ['madrid', 'barcelona'], 'FR': ['paris'],
                 'GB': ['london'], 'IN': ['delhi'], 'IT': ['rome', 'milan'], 'PH': ['manila'], 'TH': ['bangkok']}
    for cc, cities in KE_CITIES.items():
        MANUAL.setdefault(cc, []).append(('korean-air', ' + '.join(KE + c for c in cities) + ' (Korean Air sells ICN to this country, nonstop or connection; read 2026-12-16)'))
    MANUAL.setdefault('KR', []).append(('turkish', 'https://www.turkishairlines.com/en-tr/flights/country/south-korea/ (Istanbul IST - Seoul ICN; read 2026-12-16)'))
    # 16/12/2026 missing-prices fix (Pet Desk, Dominican Republic): official airline pages selling flights to DO (nonstop or connection)
    for slug, src in [('air-france', 'https://wwws.airfrance.fr/fr-fr/vols-de-paris-a-punta-cana (Paris - Punta Cana PUJ; read 2026-12-16)'),
                      ('british-airways', 'https://www.britishairways.com/en-gb/destinations/dominican-republic/flights-to-dominican-republic (read 2026-12-16)'),
                      ('lufthansa', 'https://www.lufthansa.com/lhg/de/en/o-d/cy-cy/frankfurt-punta-cana (Frankfurt FRA - Punta Cana PUJ, may be operated by a partner; read 2026-12-16)'),
                      ('air-canada', 'https://www.aircanada.com/en-ca/flights-from-montreal-to-punta-cana (Montreal YUL - Punta Cana PUJ; read 2026-12-16)'),
                      ('iberia', 'https://www.iberia.com/es/vuelos-baratos/Madrid-Santo-Domingo/ (Madrid MAD - Santo Domingo SDQ; read 2026-12-16)')]:
        MANUAL.setdefault('DO', []).append((slug, src))
    # 01/01/2027 (Marc): TAP Air Portugal destinations listed on https://www.flytap.com/en-us/destinations
    TAP = {
        'AT': 'https://www.flytap.com/en_us/flights-to-austria (Vienna; read 2027-01-01)',
        'BE': 'https://www.flytap.com/en_us/flights-to-belgium (Brussels; read 2027-01-01)',
        'BR': 'https://www.flytap.com/en_us/flights-to-brazil (Belo Horizonte, Belém, Brasília, Curitiba, Florianópolis, Fortaleza, Maceio, Manaus, Natal, Porto Alegre, Recife, Rio de Janeiro, Salvador, São Luis, São Paulo; read 2027-01-01)',
        'CA': 'https://www.flytap.com/en_us/flights-to-canada (Montreal, Toronto; read 2027-01-01)',
        'FR': 'https://www.flytap.com/en_us/flights-to-france (Lyon, Marseille, Nice, Paris, Toulouse; Paris Orly ORY; read 2027-01-01)',
        'DE': 'https://www.flytap.com/en_us/flights-to-germany (Berlin, Düsseldorf, Frankfurt, Hamburg, Munich; read 2027-01-01)',
        'GR': 'https://www.flytap.com/en_us/flights-to-greece (Athens; read 2027-01-01)',
        'IE': 'https://www.flytap.com/en_us/flights-to-ireland (Dublin; read 2027-01-01)',
        'IT': 'https://www.flytap.com/en_us/flights-to-italy (Bologna, Florence, Milan, Naples, Rome, Venice; read 2027-01-01)',
        'MA': 'https://www.flytap.com/en_us/flights-to-morocco (Casablanca, Marrakech; read 2027-01-01)',
        'ES': 'https://www.flytap.com/en_us/flights-to-spain (Barcelona, Bilbao, Gran Canaria, Ibiza, Madrid, Menorca, Málaga, Palma de Mallorca, Seville, Tenerife, Valencia; read 2027-01-01)',
        'GB': 'https://www.flytap.com/en_us/flights-to-united-kingdom (London, Manchester; read 2027-01-01)',
        'US': 'https://www.flytap.com/en_us/flights-to-united-states (Boston, Chicago, Los Angeles, Miami, New York, Orlando, San Francisco, Washington; read 2027-01-01)',
    }
    for cc, src in TAP.items():
        MANUAL.setdefault(cc, []).append(('tap-air-portugal', src))
    for cc, lst in MANUAL.items():
        for slug, src in lst:
            add(cc, slug, src)
    res = {'_about': 'Airlines documented by published PetPolicyCheck route pages / country guides as serving each destination country. Generated by tools/gen_country_airlines.py. Used by /planner/ only for the unconfirmed group. Never a direct-flight confirmation.',
           'countries': {cc: [{'airline': s, 'sources': v} for s, v in sorted(d.items())] for cc, d in sorted(out.items())}}
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from sync_ignav_routes import restore_countries
    restore_countries(res)
    txt = json.dumps(res, ensure_ascii=False, indent=1) + '\n'
    if '--check' in sys.argv:
        rc = 0
        for b in ('site', 'static'):
            p = os.path.join(ROOT, b, 'assets/data/pcc-country-airlines.json')
            if not os.path.isfile(p) or read(p) != txt:
                print('STALE', p); rc = 1
        print('country-airlines check', 'OK' if rc == 0 else 'KO')
        return rc
    for b in ('site', 'static'):
        open(os.path.join(ROOT, b, 'assets/data/pcc-country-airlines.json'), 'w', encoding='utf-8').write(txt)
    for cc in sorted(res['countries']):
        print(cc, [x['airline'] for x in res['countries'][cc]])
    return 0

if __name__ == '__main__':
    sys.exit(main())
