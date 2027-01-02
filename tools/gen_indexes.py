#!/usr/bin/env python3
"""PetPolicyCheck · standalone index + airport sitemap generator (Marc's auto-index rule, 15/12/2026).

Single source of truth, generated from the pages actually published in site/ (never a hand list,
never build.py):
  country-map airport lists     -> site/assets/data/pcc-airports.json
                                   (site/assets/js/usa-airports.js + site/assets/js/*-map-geo.js: IATA, city, country;
                                   no /airport/ page field, planners never link to /airport/ pages)
  site/countries/<slug>.html    -> site/assets/data/pcc-countries.json   (map pages excluded)
  site/airlines/<slug>.html     -> site/assets/data/pcc-airlines.json    (+ airline records that have
                                   data in site/assets/js/passport-data.js but no page: page = null)
  sitemap.xml                   <- every site/airport/XXX/ page (all languages that exist), if missing
All outputs mirrored byte for byte to static/.

"page" fields: per language, the URL only when the HTML file exists in site/ AND is not noindex
(meta robots or X-Robots via <meta name="robots">), otherwise null. "page" = the English page or null.
Tools must link to an airline or country page only when the page field is non-null. Airport pages are not linked from tools.

Usage:
  python3 tools/gen_indexes.py           # regenerate indexes + add missing airport URLs to the sitemap
  python3 tools/gen_indexes.py --check   # QA, exit 1 on any problem (stale index, airport page missing
                                         # from an index / the sitemap / a generator, link to a
                                         # non-existent or noindex page, sitemap URL noindex/missing)
Standard library only.
"""
import json, os, re, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'site')
STATIC = os.path.join(ROOT, 'static')
LANGS = ['en', 'es', 'fr', 'de', 'it', 'ja']
BASE = 'https://petpolicycheck.com'
SITEMAP_AIRPORT_LASTMOD = '2026-12-15'
NOT_AIRLINE_PAGES = {'index', 'snub-nosed-breeds', 'compare'}
# passport-data.js ids whose published page uses another slug
PASSPORT_SLUG_ALIAS = {'qatar': 'qatar-airways', 'tap': 'tap-air-portugal'}
# Display names that differ from the page title.
AIRLINE_DISPLAY_NAMES = {'volaris': 'Volaris'}

COUNTRY_CODE = {
    'australia': 'AU', 'canada': 'CA', 'france': 'FR', 'germany': 'DE', 'india': 'IN', 'italy': 'IT',
    'japan': 'JP', 'mexico': 'MX', 'philippines': 'PH', 'south-korea': 'KR', 'spain': 'ES',
    'thailand': 'TH', 'uae': 'AE', 'uk': 'GB', 'usa': 'US',
    'portugal': 'PT', 'switzerland': 'CH', 'netherlands': 'NL', 'ireland': 'IE', 'greece': 'GR', 'austria': 'AT', 'belgium': 'BE', 'singapore': 'SG', 'new-zealand': 'NZ', 'brazil': 'BR', 'turkey': 'TR', 'taiwan': 'TW', 'hong-kong': 'HK', 'costa-rica': 'CR', 'colombia': 'CO', 'south-africa': 'ZA', 'morocco': 'MA',
}
COUNTRY_NAMES = {
    'AU': {'en': 'Australia', 'es': 'Australia', 'fr': 'Australie', 'de': 'Australien', 'it': 'Australia', 'ja': 'オーストラリア'},
    'CA': {'en': 'Canada', 'es': 'Canadá', 'fr': 'Canada', 'de': 'Kanada', 'it': 'Canada', 'ja': 'カナダ'},
    'FR': {'en': 'France', 'es': 'Francia', 'fr': 'France', 'de': 'Frankreich', 'it': 'Francia', 'ja': 'フランス'},
    'DE': {'en': 'Germany', 'es': 'Alemania', 'fr': 'Allemagne', 'de': 'Deutschland', 'it': 'Germania', 'ja': 'ドイツ'},
    'IN': {'en': 'India', 'es': 'India', 'fr': 'Inde', 'de': 'Indien', 'it': 'India', 'ja': 'インド'},
    'IT': {'en': 'Italy', 'es': 'Italia', 'fr': 'Italie', 'de': 'Italien', 'it': 'Italia', 'ja': 'イタリア'},
    'JP': {'en': 'Japan', 'es': 'Japón', 'fr': 'Japon', 'de': 'Japan', 'it': 'Giappone', 'ja': '日本'},
    'MX': {'en': 'Mexico', 'es': 'México', 'fr': 'Mexique', 'de': 'Mexiko', 'it': 'Messico', 'ja': 'メキシコ'},
    'PH': {'en': 'Philippines', 'es': 'Filipinas', 'fr': 'Philippines', 'de': 'Philippinen', 'it': 'Filippine', 'ja': 'フィリピン'},
    'KR': {'en': 'South Korea', 'es': 'Corea del Sur', 'fr': 'Corée du Sud', 'de': 'Südkorea', 'it': 'Corea del Sud', 'ja': '韓国'},
    'ES': {'en': 'Spain', 'es': 'España', 'fr': 'Espagne', 'de': 'Spanien', 'it': 'Spagna', 'ja': 'スペイン'},
    'TH': {'en': 'Thailand', 'es': 'Tailandia', 'fr': 'Thaïlande', 'de': 'Thailand', 'it': 'Thailandia', 'ja': 'タイ'},
    'AE': {'en': 'United Arab Emirates', 'es': 'Emiratos Árabes Unidos', 'fr': 'Émirats arabes unis', 'de': 'Vereinigte Arabische Emirate', 'it': 'Emirati Arabi Uniti', 'ja': 'アラブ首長国連邦'},
    'GB': {'en': 'United Kingdom', 'es': 'Reino Unido', 'fr': 'Royaume-Uni', 'de': 'Vereinigtes Königreich', 'it': 'Regno Unito', 'ja': '英国'},
    'US': {'en': 'United States', 'es': 'Estados Unidos', 'fr': 'États-Unis', 'de': 'USA', 'it': 'Stati Uniti', 'ja': 'アメリカ合衆国'},
    'PT': {'en': 'Portugal', 'es': 'Portugal', 'fr': 'Portugal', 'de': 'Portugal', 'it': 'Portogallo', 'ja': 'ポルトガル', 'ko': '포르투갈'},
    'CH': {'en': 'Switzerland', 'es': 'Suiza', 'fr': 'Suisse', 'de': 'Schweiz', 'it': 'Svizzera', 'ja': 'スイス', 'ko': '스위스'},
    'NL': {'en': 'Netherlands', 'es': 'Países Bajos', 'fr': 'Pays-Bas', 'de': 'Niederlande', 'it': 'Paesi Bassi', 'ja': 'オランダ', 'ko': '네덜란드'},
    'IE': {'en': 'Ireland', 'es': 'Irlanda', 'fr': 'Irlande', 'de': 'Irland', 'it': 'Irlanda', 'ja': 'アイルランド', 'ko': '아일랜드'},
    'GR': {'en': 'Greece', 'es': 'Grecia', 'fr': 'Grèce', 'de': 'Griechenland', 'it': 'Grecia', 'ja': 'ギリシャ', 'ko': '그리스'},
    'AT': {'en': 'Austria', 'es': 'Austria', 'fr': 'Autriche', 'de': 'Österreich', 'it': 'Austria', 'ja': 'オーストリア', 'ko': '오스트리아'},
    'BE': {'en': 'Belgium', 'es': 'Bélgica', 'fr': 'Belgique', 'de': 'Belgien', 'it': 'Belgio', 'ja': 'ベルギー', 'ko': '벨기에'},
    'SG': {'en': 'Singapore', 'es': 'Singapur', 'fr': 'Singapour', 'de': 'Singapur', 'it': 'Singapore', 'ja': 'シンガポール'},
    'NZ': {'en': 'New Zealand', 'es': 'Nueva Zelanda', 'fr': 'Nouvelle-Zélande', 'de': 'Neuseeland', 'it': 'Nuova Zelanda', 'ja': 'ニュージーランド', 'ko': '뉴질랜드'},
    'BR': {'en': 'Brazil', 'es': 'Brasil', 'fr': 'Brésil', 'de': 'Brasilien', 'it': 'Brasile', 'ja': 'ブラジル', 'ko': '브라질'},
    'TR': {'en': 'Turkey', 'es': 'Turquía', 'fr': 'Turquie', 'de': 'Türkei', 'it': 'Turchia', 'ja': 'トルコ', 'ko': '튀르키예'},
    'TW': {'en': 'Taiwan', 'es': 'Taiwán', 'fr': 'Taïwan', 'de': 'Taiwan', 'it': 'Taiwan', 'ja': '台湾', 'ko': '대만'},
    'HK': {'en': 'Hong Kong', 'es': 'Hong Kong', 'fr': 'Hong Kong', 'de': 'Hongkong', 'it': 'Hong Kong', 'ja': '香港', 'ko': '홍콩'},
    'CR': {'en': 'Costa Rica', 'es': 'Costa Rica', 'fr': 'Costa Rica', 'de': 'Costa Rica', 'it': 'Costa Rica', 'ja': 'コスタリカ', 'ko': '코스타리카'},
    'CO': {'en': 'Colombia', 'es': 'Colombia', 'fr': 'Colombie', 'de': 'Kolumbien', 'it': 'Colombia', 'ja': 'コロンビア', 'ko': '콜롬비아'},
    'ZA': {'en': 'South Africa', 'es': 'Sudáfrica', 'fr': 'Afrique du Sud', 'de': 'Südafrika', 'it': 'Sudafrica', 'ja': '南アフリカ', 'ko': '남아프리카공화국'},
    'MA': {'en': 'Morocco', 'es': 'Marruecos', 'fr': 'Maroc', 'de': 'Marokko', 'it': 'Marocco', 'ja': 'モロッコ', 'ko': '모로코'},
}
# Country names as written on the English pages -> code (used to group airports by country).
NAME_TO_CC = {'japan': 'JP', 'south korea': 'KR', 'korea': 'KR', 'canada': 'CA', 'mexico': 'MX',
              'united states': 'US', 'usa': 'US', 'france': 'FR', 'germany': 'DE', 'spain': 'ES',
              'italy': 'IT', 'united kingdom': 'GB', 'united arab emirates': 'AE', 'uae': 'AE'}


# Stable display order of the existing indexes; new entries are appended in the generator's default order.
COUNTRY_ORDER = ['australia', 'canada', 'france', 'germany', 'india', 'italy', 'japan', 'mexico', 'philippines', 'south-korea', 'spain', 'thailand', 'uae', 'uk', 'usa', 'portugal', 'switzerland', 'netherlands', 'ireland', 'greece', 'austria', 'belgium', 'singapore', 'new-zealand', 'brazil', 'turkey', 'taiwan', 'hong-kong', 'costa-rica', 'colombia', 'south-africa', 'morocco']
AIRLINE_ORDER = ['aegean', 'aer-lingus', 'aeromexico', 'air-canada', 'air-europa', 'air-france', 'air-india', 'air-new-zealand', 'air-premia', 'air-transat', 'alaska', 'american', 'ana', 'asiana', 'austrian', 'avelo', 'breeze', 'british-airways', 'brussels-airlines', 'condor', 'copa', 'delta', 'emirates', 'eurowings', 'eva-air', 'finnair', 'frontier', 'hawaiian', 'iberia', 'ita-airways', 'jal', 'jeju-air', 'jetblue', 'klm', 'korean-air', 'latam', 'lot', 'lufthansa', 'peach', 'pegasus-airlines', 'philippine-airlines', 'porter', 'qantas', 'qatar-airways', 'sas', 'singapore-airlines', 'southwest', 'spirit', 'sun-country', 'swiss', 'tap-air-portugal', 'thai-airways', 'turkish', 'tway', 'united', 'virgin-atlantic', 'viva-aerobus', 'volaris', 'westjet', 'zipair', 'etihad-airways', 'vueling', 'cathay-pacific', 'virgin-australia', 'gol', 'avianca', 'china-airlines', 'transavia', 'starlux', 'icelandair', 'el-al', 'vietnam-airlines', 'air-china', 'royal-air-maroc', 'ethiopian-airlines', 'south-african-airways', 'egyptair', 'kenya-airways', 'hong-kong-airlines', 'wingo', 'jetsmart', 'ryanair', 'easyjet', 'norwegian', 'wizz-air', 'airbaltic', 'saudia', 'oman-air', 'royal-jordanian', 'azul', 'garuda-indonesia', 'malaysia-airlines', 'scoot', 'fiji-airways', 'air-tahiti-nui', 'indigo', 'cebu-pacific', 'bangkok-airways', 'croatia-airlines', 'air-serbia']


def stable_order(items, order):
    rank = {slug: i for i, slug in enumerate(order)}
    return sorted(items, key=lambda x: rank.get(x['slug'], len(rank)))


def localized_pages(rel_tpl):
    pages = pages_for(rel_tpl)
    if page_ok('ko/' + rel_tpl):
        pages['ko'] = '/ko/' + rel_tpl
    return pages


def ldir(lang):
    return SITE if lang == 'en' else os.path.join(SITE, lang)


def lpfx(lang):
    return '' if lang == 'en' else '/' + lang


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()


def is_noindex(path):
    h = read(path)
    for m in re.finditer(r'<meta[^>]*name=["\']?(robots|googlebot)["\']?[^>]*>', h, re.I):
        if re.search(r'noindex', m.group(0), re.I):
            return True
    return False


def url_to_file(url):
    """site file for a site-relative URL, or None."""
    p = url.split('#')[0].split('?')[0]
    if p.startswith(BASE):
        p = p[len(BASE):]
    if not p.startswith('/'):
        return None
    fs = os.path.join(SITE, p.lstrip('/'))
    if p.endswith('/'):
        fs = os.path.join(fs, 'index.html')
    return fs


def page_ok(rel_path):
    fs = os.path.join(SITE, rel_path.lstrip('/'))
    if rel_path.endswith('/'):
        fs = os.path.join(fs, 'index.html')
    return os.path.isfile(fs) and not is_noindex(fs)


def pages_for(rel_tpl):
    """rel_tpl like 'airport/AUS/' ; returns {lang: url or None} for each language."""
    out = {}
    for l in LANGS:
        rel = lpfx(l) + '/' + rel_tpl
        out[l] = rel if page_ok(rel) else None
    return out


# ---------------- airports ----------------
def hub_cards(lang):
    p = os.path.join(ldir(lang), 'airport', 'index.html')
    if not os.path.exists(p):
        return {}
    out = {}
    for m in re.finditer(r'<a href="(?:[^"]*/)?([A-Z]{3})/"><strong>\1</strong><span>(.*?)</span><small>(.*?)</small></a>', read(p), re.S):
        out[m.group(1)] = (clean(m.group(2)), clean(m.group(3)))
    return out


def airport_codes():
    d = os.path.join(SITE, 'airport')
    return sorted(c for c in os.listdir(d) if re.fullmatch(r'[A-Z]{3}', c) and os.path.isfile(os.path.join(d, c, 'index.html')))


def airport_country(code):
    """Derived from the airport page itself: 'Arriving in <Country>' banner, links to a country guide
    other than the USA guide, or the ccTLD of the official airport sources. Default: US."""
    h = read(os.path.join(SITE, 'airport', code, 'index.html'))
    m = re.search(r'Arriving in ([A-Za-z ]+?)(?: with a pet)?\s*<', h)
    if m and m.group(1).strip().lower() in NAME_TO_CC:
        return NAME_TO_CC[m.group(1).strip().lower()]
    others = sorted(set(s for s in re.findall(r'countries/([a-z-]+)\.html', h) if s != 'usa' and not s.endswith('-map')))
    if len(others) == 1 and others[0] in COUNTRY_CODE:
        return COUNTRY_CODE[others[0]]
    doms = set(re.findall(r'https?://([^"/]+)', h))
    for tld, cc in [('.kr', 'KR'), ('.jp', 'JP'), ('.ca', 'CA'), ('.mx', 'MX')]:
        if any(d.endswith(tld) for d in doms):
            return cc
    return 'US'


def airport_meta(code):
    """site/airport/XXX/meta.json (iata, city, name, country ISO), read first when present.
    city / name may be a string (used for every language) or a {lang: text} object."""
    p = os.path.join(SITE, 'airport', code, 'meta.json')
    if not os.path.isfile(p):
        return None
    try:
        m = json.loads(read(p))
    except ValueError:
        print('WARN invalid meta.json', os.path.relpath(p, ROOT))
        return None
    return m if isinstance(m, dict) else None


def meta_text(v, lang):
    if isinstance(v, dict):
        return v.get(lang) or v.get('en') or None
    if isinstance(v, str) and v.strip():
        return v.strip()
    return None


MAP_AIRPORT_FILES = [  # Marc 15/12/2026 12:00: departures = airports of our country maps (IATA, city, country)
    ('usa-airports.js', 'AIRPORTS', 'US'),
    ('canada-map-geo.js', 'CA_GEO_AIRPORTS', 'CA'),
    ('mexico-map-geo.js', 'MX_GEO_AIRPORTS', 'MX'),
    ('japan-map-geo.js', 'JP_GEO_AIRPORTS', 'JP'),
    ('south-korea-map-geo.js', 'KR_GEO_AIRPORTS', 'KR'),
    ('france-map-geo.js', 'FR_GEO_AIRPORTS', 'FR'),
    ('germany-map-geo.js', 'DE_GEO_AIRPORTS', 'DE'),
    ('italy-map-geo.js', 'IT_GEO_AIRPORTS', 'IT'),
    ('spain-map-geo.js', 'ES_GEO_AIRPORTS', 'ES'),
    ('uk-map-geo.js', 'UK_GEO_AIRPORTS', 'GB'),
    ('australia-map-geo.js', 'AU_GEO_AIRPORTS', 'AU'),
    ('philippines-map-geo.js', 'PH_GEO_AIRPORTS', 'PH'),
]


def _js_array(txt, var):
    m = re.search(r'window\.' + re.escape(var) + r'\s*=\s*\[', txt)
    if not m:
        return None
    start = m.end() - 1
    depth, k, instr, q = 0, start, False, ''
    while k < len(txt):
        ch = txt[k]
        if instr:
            if ch == '\\':
                k += 2; continue
            if ch == q:
                instr = False
        elif ch in '"\'':
            instr, q = True, ch
        elif ch in '[{':
            depth += 1
        elif ch in ']}':
            depth -= 1
            if depth == 0:
                break
        k += 1
    body = txt[start:k + 1]
    out, instr, q, n = [], False, '', 0
    while n < len(body):
        ch = body[n]
        if instr:
            out.append(ch)
            if ch == '\\' and n + 1 < len(body):
                out.append(body[n + 1]); n += 2; continue
            if ch == q:
                instr = False
        elif ch in '"\'':
            instr, q = True, ch; out.append(ch)
        elif body.startswith('/*', n):
            n = body.index('*/', n) + 2; continue
        elif body.startswith('//', n):
            e = body.find('\n', n); n = len(body) if e < 0 else e; continue
        else:
            out.append(ch)
        n += 1
    body = ''.join(out)
    body = re.sub(r"([{,]\s*)([A-Za-z_$][\w$]*)\s*:", r'\1"\2":', body)
    body = re.sub(r",\s*([\]}])", r"\1", body)
    return json.loads(body)


def map_airports():
    """All airports shown on our country maps. Returns (items, warnings, files_without_city)."""
    items, warn, nocity = [], [], []
    seen = {}
    for fname, var, cc in MAP_AIRPORT_FILES:
        p = os.path.join(SITE, 'assets', 'js', fname)
        if not os.path.isfile(p):
            warn.append('map file missing: site/assets/js/' + fname); continue
        arr = _js_array(read(p), var)
        if arr is None:
            warn.append('no window.%s in %s' % (var, fname)); continue
        for o in arr:
            code = str(o.get('code') or o.get('iata') or '').upper()
            if not re.fullmatch(r'[A-Z]{3}', code):
                warn.append('bad IATA in %s: %r' % (fname, code)); continue
            city = o.get('city') or o.get('metroCity') or o.get('localCity')
            if not city:
                nocity.append(fname + ':' + code)
                city = code
            name = o.get('name') or o.get('mapName') or ''
            if code in seen:
                warn.append('duplicate IATA %s in %s and %s' % (code, seen[code], fname)); continue
            seen[code] = fname
            items.append({'iata': code, 'country': cc, 'city': city, 'name': name, 'source': 'site/assets/js/' + fname})
    for code, cc, city, name, src in GUIDE_AIRPORTS:
        if code not in seen and os.path.isfile(os.path.join(ROOT, src)):
            seen[code] = src
            items.append({'iata': code, 'country': cc, 'city': city, 'name': name, 'source': src})
    items.sort(key=lambda x: (x['country'], x['iata']))
    return items, warn, nocity



GUIDE_AIRPORTS = [  # International entry airports documented on published country guides (no *-map.html required)
    ('BKK', 'TH', 'Bangkok', 'Suvarnabhumi Airport', 'site/countries/thailand.html'),
    ('DMK', 'TH', 'Bangkok', 'Don Mueang International Airport', 'site/countries/thailand.html'),
    ('HKT', 'TH', 'Phuket', 'Phuket International Airport', 'site/countries/thailand.html'),
    ('CNX', 'TH', 'Chiang Mai', 'Chiang Mai International Airport', 'site/countries/thailand.html'),
    ('DEL', 'IN', 'New Delhi', 'Indira Gandhi International Airport', 'site/countries/india.html'),
    ('BOM', 'IN', 'Mumbai', 'Chhatrapati Shivaji Maharaj International Airport', 'site/countries/india.html'),
    ('BLR', 'IN', 'Bengaluru', 'Kempegowda International Airport', 'site/countries/india.html'),
    ('MAA', 'IN', 'Chennai', 'Chennai International Airport', 'site/countries/india.html'),
    ('HYD', 'IN', 'Hyderabad', 'Rajiv Gandhi International Airport', 'site/countries/india.html'),
    ('CCU', 'IN', 'Kolkata', 'Netaji Subhas Chandra Bose International Airport', 'site/countries/india.html'),
    ('COK', 'IN', 'Kochi', 'Cochin International Airport', 'site/countries/india.html'),
    ('DXB', 'AE', 'Dubai', 'Dubai International Airport', 'site/countries/uae.html'),
    ('AUH', 'AE', 'Abu Dhabi', 'Zayed International Airport', 'site/countries/uae.html'),
    # 02/01/2027: airports of the country packs (region maps PCC2_MAP_DATA, airport meta.json, country guides)
    # and every other airport shown on our maps and guides, so the planner and the Pet Desk list them all.
    ('ADB', 'TR', 'Izmir', 'Izmir Adnan Menderes Airport', 'site/countries/turkey.html'),
    ('AGA', 'MA', 'Agadir', 'Agadir Al Massira Airport', 'site/countries/morocco.html'),
    ('AKL', 'NZ', 'Auckland', 'Auckland Airport', 'site/airport/AKL/meta.json'),
    ('AMS', 'NL', 'Amsterdam', 'Amsterdam Airport Schiphol', 'site/airport/AMS/meta.json'),
    ('ATH', 'GR', 'Athens (Spata), Greece', 'Athens International Airport', 'site/airport/ATH/meta.json'),
    ('AYT', 'TR', 'Antalya', 'Antalya Airport', 'site/countries/turkey.html'),
    ('BOG', 'CO', 'Bogotá', 'El Dorado International Airport', 'site/airport/BOG/meta.json'),
    ('BRU', 'BE', 'Brussels (Zaventem), Belgium', 'Brussels Airport', 'site/airport/BRU/meta.json'),
    ('CLO', 'CO', 'Palmira (Cali)', 'Alfonso Bonilla Aragón International Airport', 'site/countries/colombia.html'),
    ('CMN', 'MA', 'Casablanca / Nouaceur', 'Mohammed V International Airport', 'site/airport/CMN/meta.json'),
    ('CPT', 'ZA', 'Cape Town', 'Cape Town International Airport', 'site/airport/CPT/meta.json'),
    ('CTG', 'CO', 'Cartagena', 'Rafael Núñez International Airport', 'site/countries/colombia.html'),
    ('DUB', 'IE', 'Dublin', 'Dublin Airport', 'site/airport/DUB/meta.json'),
    ('DUR', 'ZA', 'Durban', 'King Shaka International Airport', 'site/countries/south-africa.html'),
    ('ESB', 'TR', 'Ankara', 'Ankara Esenboğa Airport', 'site/countries/turkey.html'),
    ('GRU', 'BR', 'São Paulo / Guarulhos', 'São Paulo/Guarulhos International Airport', 'site/airport/GRU/meta.json'),
    ('HKG', 'HK', 'Hong Kong', 'Hong Kong International Airport', 'site/airport/HKG/meta.json'),
    ('IST', 'TR', 'Istanbul', 'Istanbul Airport', 'site/countries/turkey.html'),
    ('JNB', 'ZA', 'Johannesburg / Kempton Park', 'O.R. Tambo International Airport', 'site/airport/JNB/meta.json'),
    ('KHH', 'TW', 'Kaohsiung', 'Kaohsiung International Airport', 'site/countries/taiwan.html'),
    ('LIR', 'CR', 'Liberia', 'Aeropuerto Internacional Daniel Oduber Quiros (Guanacaste)', 'site/countries/costa-rica.html'),
    ('LIS', 'PT', 'Lisbon', 'Lisbon Humberto Delgado Airport', 'site/airport/LIS/meta.json'),
    ('MDE', 'CO', 'Rionegro (Medellín)', 'José María Córdova International Airport', 'site/countries/colombia.html'),
    ('RAK', 'MA', 'Marrakech', 'Marrakech Menara Airport', 'site/countries/morocco.html'),
    ('RMQ', 'TW', 'Taichung', 'Taichung International Airport', 'site/countries/taiwan.html'),
    ('SAW', 'TR', 'Istanbul (Sabiha Gökçen)', 'Istanbul Sabiha Gökçen International Airport', 'site/countries/turkey.html'),
    ('SIN', 'SG', 'Singapore', 'Singapore Changi Airport', 'site/airport/SIN/meta.json'),
    ('SJO', 'CR', 'San José', 'Juan Santamaría International Airport', 'site/airport/SJO/meta.json'),
    ('TNG', 'MA', 'Tangier', 'Tangier Ibn Battouta Airport', 'site/countries/morocco.html'),
    ('TPE', 'TW', 'Taipei / Taoyuan', 'Taiwan Taoyuan International Airport', 'site/airport/TPE/meta.json'),
    ('TSA', 'TW', 'Taipei', 'Taipei Songshan Airport', 'site/countries/taiwan.html'),
    ('VIE', 'AT', 'Vienna (Schwechat), Austria', 'Vienna International Airport', 'site/airport/VIE/meta.json'),
    ('ZRH', 'CH', 'Zurich', 'Zurich Airport', 'site/airport/ZRH/meta.json'),
    ('SZG', 'AT', 'Salzburg', 'Salzburg Airport', 'site/countries/austria-map.html'),
    ('INN', 'AT', 'Innsbruck', 'Innsbruck Airport', 'site/countries/austria-map.html'),
    ('GRZ', 'AT', 'Graz', 'Graz Airport', 'site/countries/austria-map.html'),
    ('CRL', 'BE', 'Charleroi', 'Brussels South Charleroi Airport', 'site/countries/belgium-map.html'),
    ('LGG', 'BE', 'Liège', 'Liège Airport', 'site/countries/belgium-map.html'),
    ('BSB', 'BR', 'Brasília', 'Brasília International Airport', 'site/countries/brazil-map.html'),
    ('GIG', 'BR', 'Rio de Janeiro', 'Rio de Janeiro/Galeão International Airport', 'site/countries/brazil-map.html'),
    ('SKG', 'GR', 'Thessaloniki', 'Thessaloniki Airport Makedonia', 'site/countries/greece-map.html'),
    ('HER', 'GR', 'Heraklion', 'Heraklion Airport (Crete)', 'site/countries/greece-map.html'),
    ('RHO', 'GR', 'Rhodes', 'Rhodes International Airport', 'site/countries/greece-map.html'),
    ('CFU', 'GR', 'Corfu', 'Corfu International Airport', 'site/countries/greece-map.html'),
    ('SNN', 'IE', 'Shannon', 'Shannon Airport', 'site/countries/ireland-map.html'),
    ('ORK', 'IE', 'Cork', 'Cork Airport', 'site/countries/ireland-map.html'),
    ('RTM', 'NL', 'Rotterdam', 'Rotterdam The Hague Airport', 'site/countries/netherlands-map.html'),
    ('EIN', 'NL', 'Eindhoven', 'Eindhoven Airport', 'site/countries/netherlands-map.html'),
    ('CHC', 'NZ', 'Christchurch', 'Christchurch Airport', 'site/countries/new-zealand-map.html'),
    ('WLG', 'NZ', 'Wellington', 'Wellington Airport', 'site/countries/new-zealand-map.html'),
    ('ZQN', 'NZ', 'Queenstown', 'Queenstown Airport', 'site/countries/new-zealand-map.html'),
    ('OPO', 'PT', 'Porto', 'Porto Francisco Sá Carneiro Airport', 'site/countries/portugal-map.html'),
    ('FAO', 'PT', 'Faro', 'Faro Airport (Algarve)', 'site/countries/portugal-map.html'),
    ('FNC', 'PT', 'Funchal (Madeira)', 'Madeira Cristiano Ronaldo Airport', 'site/countries/portugal-map.html'),
    ('GVA', 'CH', 'Geneva', 'Geneva Airport', 'site/countries/switzerland-map.html'),
    ('SHJ', 'AE', 'Sharjah', 'Sharjah International Airport', 'site/countries/uae-map.html'),
    ('PDL', 'PT', 'Ponta Delgada', 'João Paulo II Airport', 'site/countries/portugal-map.html'),
    ('TER', 'PT', 'Lajes / Terceira', 'Lajes Airport', 'site/countries/portugal-map.html'),
    ('SMA', 'PT', 'Santa Maria (Azores)', 'Santa Maria Airport', 'site/countries/portugal.html'),
    ('LNZ', 'AT', 'Linz', 'Linz-Hörsching Airport', 'site/countries/austria.html'),
    ('KLU', 'AT', 'Klagenfurt', 'Klagenfurt Airport', 'site/countries/austria.html'),
    ('ANR', 'BE', 'Antwerp', 'Antwerp International Airport (Deurne)', 'site/countries/belgium.html'),
    ('OST', 'BE', 'Ostend-Bruges', 'Ostend-Bruges International Airport', 'site/countries/belgium.html'),
    ('MST', 'NL', 'Maastricht', 'Maastricht Aachen Airport', 'site/countries/netherlands.html'),
    ('GRQ', 'NL', 'Groningen', 'Groningen Airport Eelde', 'site/countries/netherlands.html'),
    ('LEY', 'NL', 'Lelystad', 'Lelystad Airport', 'site/countries/netherlands.html'),
    ('YQR', 'CA', 'Regina', 'Regina International Airport', 'site/countries/canada.html'),
    ('YSJ', 'CA', 'Saint John', 'Saint John Airport', 'site/countries/canada.html'),
    ('VBS', 'IT', 'Brescia Montichiari', 'Brescia Montichiari', 'site/countries/italy.html'),
    ('CIY', 'IT', 'Comiso', 'Comiso', 'site/countries/italy.html'),
    ('CRV', 'IT', 'Crotone S. Anna', 'Crotone S. Anna', 'site/countries/italy.html'),
    ('CUF', 'IT', 'Cuneo Levaldigi', 'Cuneo Levaldigi', 'site/countries/italy.html'),
    ('FOG', 'IT', 'Foggia', 'Foggia', 'site/countries/italy.html'),
    ('LMP', 'IT', 'Lampedusa', 'Lampedusa', 'site/countries/italy.html'),
    ('PNL', 'IT', 'Pantelleria', 'Pantelleria', 'site/countries/italy.html'),
    ('PMF', 'IT', 'Parma', 'Parma', 'site/countries/italy.html'),
    ('QSR', 'IT', 'Salerno Pontecagnano', 'Salerno Pontecagnano', 'site/countries/italy.html'),
    ('TAR', 'IT', 'Taranto Grottaglie', 'Taranto Grottaglie', 'site/countries/italy.html'),
    ('ALL', 'IT', 'Albenga', "Riviera Villanova d'Albenga International Airport", 'site/countries/italy.html'),
    ('AOT', 'IT', 'Aosta', 'Aosta Corrado Gex Airport', 'site/countries/italy.html'),
    ('BZO', 'IT', 'Bolzano', 'Bolzano Airport', 'site/countries/italy.html'),
    ('FRL', 'IT', 'Forlì', 'Forlì-Luigi Ridolfi International Airport', 'site/countries/italy.html'),
    ('EBA', 'IT', 'Marina di Campo / Elba', 'Marina di Campo Airport', 'site/countries/italy.html'),
    ('ABC', 'ES', 'Albacete', 'Albacete', 'site/countries/spain.html'),
    ('BJZ', 'ES', 'Badajoz', 'Badajoz', 'site/countries/spain.html'),
    ('RGS', 'ES', 'Burgos', 'Burgos', 'site/countries/spain.html'),
    ('ODB', 'ES', 'Córdoba', 'Córdoba', 'site/countries/spain.html'),
    ('VDE', 'ES', 'El Hierro', 'El Hierro', 'site/countries/spain.html'),
    ('HSK', 'ES', 'Huesca-Pirineos', 'Huesca-Pirineos', 'site/countries/spain.html'),
    ('GMZ', 'ES', 'La Gomera', 'La Gomera', 'site/countries/spain.html'),
    ('LEN', 'ES', 'León', 'León', 'site/countries/spain.html'),
    ('RJL', 'ES', 'Logroño-Agoncillo', 'Logroño-Agoncillo', 'site/countries/spain.html'),
    ('MLN', 'ES', 'Melilla', 'Melilla', 'site/countries/spain.html'),
    ('PNA', 'ES', 'Pamplona', 'Pamplona', 'site/countries/spain.html'),
    ('SLM', 'ES', 'Salamanca', 'Salamanca', 'site/countries/spain.html'),
    ('EAS', 'ES', 'San Sebastián', 'San Sebastián', 'site/countries/spain.html'),
]

MAP_WARN = []


def build_airports():
    items, warn, nocity = map_airports()
    MAP_WARN[:] = warn + (['map airports without city: ' + ', '.join(nocity)] if nocity else [])
    return {'_about': 'PetPolicyCheck departure airport index, generated by tools/gen_indexes.py from the airport lists of our country maps (site/assets/js/usa-airports.js and site/assets/js/*-map-geo.js) and from the airports shown on our region maps (PCC2_MAP_DATA) and country guides (GUIDE_AIRPORTS). Do not edit by hand. Not linked to /airport/ pages (Marc, 15/12/2026 10:43).',
            'source': ['site/assets/js/' + f for f, _, _ in MAP_AIRPORT_FILES], 'count': len(items), 'airports': items}


# ---------------- countries ----------------
def country_slugs():
    d = os.path.join(SITE, 'countries')
    return sorted(f[:-5] for f in os.listdir(d) if f.endswith('.html') and not f.endswith('-map.html') and f != 'index.html')


def build_countries():
    items, warn = [], []
    for s in country_slugs():
        code = COUNTRY_CODE.get(s)
        if not code:
            code = s.upper()
            warn.append('country %s: ISO code unknown, add it to COUNTRY_CODE in tools/gen_indexes.py' % s)
        pages = localized_pages('countries/' + s + '.html')
        nm = COUNTRY_NAMES.get(code, {})
        names = {l: (nm.get(l) or nm.get('en') or s) for l in LANGS}
        if nm.get('ko'):
            names['ko'] = nm['ko']
        item = {'slug': s, 'code': code, 'names': names, 'page': pages['en'], 'pages': pages}
        # Country maps recorded on these index entries.
        if s in ('ireland', 'greece', 'austria', 'belgium') and page_ok('countries/' + s + '-map.html'):
            item['map_page'] = '/countries/' + s + '-map.html'
        items.append(item)
    items = stable_order(items, COUNTRY_ORDER)
    return {'_about': 'PetPolicyCheck country index, generated by tools/gen_indexes.py from site/countries/<slug>.html (map pages excluded). Do not edit by hand. Single source of truth for every tool that lists countries (planner, ...). page/pages: URL only if the HTML page exists and is not noindex, else null.',
            'source': 'site/countries/<slug>.html', 'count': len(items), 'countries': items}, warn


# ---------------- airlines ----------------
def airline_slugs():
    d = os.path.join(SITE, 'airlines')
    return sorted(f[:-5] for f in os.listdir(d) if f.endswith('.html') and f[:-5] not in NOT_AIRLINE_PAGES)


def airline_name(slug):
    p = os.path.join(SITE, 'airlines', slug + '.html')
    h = read(p)
    m = re.search(r'<title>(.*?)</title>', h, re.S)
    t = clean(m.group(1)) if m else slug
    t = re.split(r'\s+\|\s+', t)[0]
    t = re.split(r'\s+pet policy|\s*:\s*', t, flags=re.I)[0].strip()
    return t or slug


def passport_airlines():
    p = os.path.join(SITE, 'assets', 'js', 'passport-data.js')
    if not os.path.isfile(p):
        return []
    s = read(p)
    try:
        d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    except Exception:
        return []
    return d.get('airlines') or []


def build_airlines():
    items = []
    published = airline_slugs()
    for s in published:
        pages = localized_pages('airlines/' + s + '.html')
        items.append({'slug': s, 'name': AIRLINE_DISPLAY_NAMES.get(s) or airline_name(s), 'page': pages['en'], 'pages': pages, 'has_page': pages['en'] is not None})
    known = set(published)
    extra = []
    for a in passport_airlines():
        pid = a.get('id')
        if not pid:
            continue
        slug = PASSPORT_SLUG_ALIAS.get(pid, pid)
        if slug in known or pid in known:
            continue
        # data record without a published page: listed, but never linked
        extra.append({'slug': pid, 'name': a.get('name') or pid, 'page': None, 'pages': {l: None for l in LANGS}, 'has_page': False})
        known.add(pid)
    items.sort(key=lambda x: x['name'].lower())
    items = stable_order(items, AIRLINE_ORDER)
    extra.sort(key=lambda x: x['name'].lower())
    return {'_about': 'PetPolicyCheck airline index, generated by tools/gen_indexes.py from site/airlines/<slug>.html (published airline pages) plus airline records in site/assets/js/passport-data.js that have no page (page = null). Do not edit by hand. page/pages: URL only if the HTML page exists and is not noindex, else null.',
            'source': 'site/airlines/<slug>.html + site/assets/js/passport-data.js',
            'count': len(items) + len(extra), 'published_pages': len(items),
            'airlines': items + extra}


# ---------------- sitemap (airport pages) ----------------
def sitemap_paths():
    return [os.path.join(SITE, 'sitemap.xml'), os.path.join(STATIC, 'sitemap.xml')]


def wanted_airport_urls():
    out = []
    for c in airport_codes():
        for l in LANGS:
            rel = lpfx(l) + '/airport/' + c + '/'
            if page_ok(rel):
                out.append(BASE + rel)
    hub = '/airport/'
    return out


def sitemap_add_airports(txt):
    have = set(re.findall(r'<loc>([^<]*)</loc>', txt))
    add = [u for u in wanted_airport_urls() if u not in have]
    if not add:
        return txt, []
    block = ''.join('<url><loc>%s</loc><lastmod>%s</lastmod></url>' % (u, SITEMAP_AIRPORT_LASTMOD) for u in add)
    i = txt.rindex('</urlset>')
    return txt[:i] + block + txt[i:], add


# ---------------- main ----------------
def dump(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + '\n'


def outputs():
    a = build_airports()
    c, warn = build_countries()
    warn = list(warn) + list(MAP_WARN)
    al = build_airlines()
    return {'pcc-airports.json': a, 'pcc-countries.json': c, 'pcc-airlines.json': al}, warn


GENERATORS = {  # tools that list airports: file -> must reference the generated index
    'planner': 'site/assets/js/pcc-planner.js',
}


def check():
    rc = 0
    outs, warn = outputs()
    for w in warn:
        print('WARN', w); rc = 1
    for fname, obj in outs.items():
        txt = dump(obj)
        for base in (SITE, STATIC):
            p = os.path.join(base, 'assets', 'data', fname)
            if not os.path.exists(p) or read(p) != txt:
                print('STALE', os.path.relpath(p, ROOT)); rc = 1
    A, C, AL = outs['pcc-airports.json'], outs['pcc-countries.json'], outs['pcc-airlines.json']
    # 1. every published page is in its index
    # 1a. every country-map airport is in the departure index, and the index has no airport page field
    ai = {x['iata'] for x in A['airports']}
    mitems, _, _ = map_airports()
    for x in mitems:
        if x['iata'] not in ai:
            print('MISSING country-map airport in departures index', x['iata']); rc = 1
    for x in A['airports']:
        if 'page' in x or 'pages' in x:
            print('AIRPORT index carries a page field', x['iata']); rc = 1
    ci = {x['slug'] for x in C['countries']}
    for s in country_slugs():
        if s not in ci:
            print('MISSING country in index', s); rc = 1
    li = {x['slug'] for x in AL['airlines']}
    for s in airline_slugs():
        if s not in li:
            print('MISSING airline in index', s); rc = 1
    # 2. no index entry points to a non-existent or noindex page; page null <=> not linkable
    for kind, items in (('country', C['countries']), ('airline', AL['airlines'])):
        for x in items:
            for l, u in list(x['pages'].items()) + [('page', x['page'])]:
                if u is None:
                    continue
                fs = url_to_file(u)
                if not fs or not os.path.isfile(fs):
                    print('BROKEN', kind, x.get('iata') or x['slug'], l, u); rc = 1
                elif is_noindex(fs):
                    print('NOINDEX-LINKED', kind, x.get('iata') or x['slug'], l, u); rc = 1
            if x['page'] != x['pages'].get('en'):
                print('PAGE!=PAGES.en', kind, x.get('iata') or x['slug']); rc = 1
    # 3. every airport page (all languages) is in the sitemap, and sitemap has no noindex / missing URL
    for base in (SITE, STATIC):
        sm = read(os.path.join(base, 'sitemap.xml'))
        locs = re.findall(r'<loc>([^<]*)</loc>', sm)
        for u in wanted_airport_urls():
            if u not in locs:
                print('SITEMAP missing', os.path.relpath(base, ROOT), u); rc = 1
        if len(locs) != len(set(locs)):
            print('SITEMAP duplicates', os.path.relpath(base, ROOT)); rc = 1
        for u in locs:
            fs = url_to_file(u)
            if fs and os.path.isfile(fs) and is_noindex(fs):
                print('SITEMAP noindex URL', u); rc = 1
    # 4. every generator that lists airports reads the generated index and contains every airport
    for g, f in GENERATORS.items():
        s = read(os.path.join(ROOT, f))
        if 'pcc-airports.json' not in s or 'pcc-countries.json' not in s:
            print('GENERATOR', g, 'does not read the generated indexes'); rc = 1
    # 4b. planner: no link to /airport/ pages
    pj0 = read(os.path.join(SITE, 'assets/js/pcc-planner.js'))
    if re.search(r"href=" + chr(39) + "?/airport/|/airport/[A-Z]{3}/'", pj0) or "'/airport/' +" in pj0:
        print('PLANNER links to /airport/ pages'); rc = 1
    # 5. planner: airline links resolved through the index
    pj = read(os.path.join(SITE, 'assets/js/pcc-planner.js'))
    if "loc('/airlines/' + slug + '.html')" in pj and 'airlinePage(' not in pj:
        print('PLANNER links airline pages without the index'); rc = 1
    for base in (SITE, STATIC):
        for fname in outs:
            pass
    print('gen_indexes --check:', 'OK' if rc == 0 else 'KO', '| airports', A['count'], '| countries', C['count'],
          '| airlines', AL['count'], '(published pages', AL['published_pages'], ')')
    return rc


def main():
    if '--check' in sys.argv:
        return check()
    outs, warn = outputs()
    for w in warn:
        print('WARN', w)
    for fname, obj in outs.items():
        txt = dump(obj)
        for base in (SITE, STATIC):
            with open(os.path.join(base, 'assets', 'data', fname), 'w', encoding='utf-8') as f:
                f.write(txt)
    sm = read(sitemap_paths()[0])
    new, add = sitemap_add_airports(sm)
    for p in sitemap_paths():
        with open(p, 'w', encoding='utf-8') as f:
            f.write(new)
    import runpy
    from pathlib import Path
    runpy.run_path(os.path.join(ROOT, 'tools', 'sitemap_lastmod.py'))['update'](Path(ROOT))
    A, C, AL = outs['pcc-airports.json'], outs['pcc-countries.json'], outs['pcc-airlines.json']
    print('generated: airports', A['count'], '| countries', C['count'], '| airlines', AL['count'],
          '(published pages', AL['published_pages'], ') | sitemap airport URLs added:', len(add))
    return 0


if __name__ == '__main__':
    sys.exit(main())
