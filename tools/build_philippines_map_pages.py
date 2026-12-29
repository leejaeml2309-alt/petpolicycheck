#!/usr/bin/env python3
"""Generate /countries/philippines-map.html (EN) and /es/countries/philippines-map.html (ES)
from the live Japan map pages (Cockpit template) + Philippines data files. Writes site/ and static/."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
V = "20261212ph1"
geo_txt = (ROOT/'site/assets/js/philippines-map-geo.js').read_text()
GEO = json.loads(re.search(r'window\.PH_GEO=(\{.*?\});\n', geo_txt).group(1))
TONES = {"NCR":"st-t3","CAR":"st-t1","I":"st-t3","II":"st-t2","III":"st-t1","IV-A":"st-t3","IV-B":"st-t1","V":"st-t1","VI":"st-t3","NIR":"st-t1","VII":"st-t3","VIII":"st-t1","IX":"st-t3","X":"st-t1","XI":"st-t3","XII":"st-t2","XIII":"st-t2","BARMM":"st-t3"}
QN = {"NCR":"Metro Manila","CAR":"Cordillera Administrative Region","I":"Ilocos Region","II":"Cagayan Valley","III":"Central Luzon","IV-A":"Calabarzon","IV-B":"Mimaropa","V":"Bicol Region","VI":"Western Visayas","NIR":"Negros Island Region","VII":"Central Visayas","VIII":"Eastern Visayas","IX":"Zamboanga Peninsula","X":"Northern Mindanao","XI":"Davao Region","XII":"Soccsksargen","XIII":"Caraga","BARMM":"Bangsamoro"}
assert sorted(TONES)==sorted(GEO)==sorted(QN)

def hub(code, name, city, region, lat, lon):
    return {"iata":code,"name":name,"city":city,"region":region,"lat":lat,"lon":lon,"site":None,"relief_url":None,"relief_note":None,"transit":None,"vet":{"name":None,"city":city,"url":None,"note":None},"hotel_q":None,"grooming":[],"grooming_q":None}

def data(name):
    return {"country":"PH","name":name,"unit":"region","unitPlural":"regions","accent":"phflag","tones":TONES,
      "guideUrl":"philippines.html","authority":None,"officialUrl":None,"supportingUrls":[],"lastChecked":None,
      "dogs":{"microchip":None,"rabies_vaccine":None,"titer_test_required":None,"health_certificate_cvi":None,"import_permit_or_form":None,"age_minimum":None,"special_notes":[]},
      "cats":{"microchip":None,"rabies_vaccine":None,"health_certificate_cvi":None,"special_notes":[]},
      "breeds":{"national":None,"subnational":[]},"returnToUs":None,"special":{},"alertStates":[],
      "provHub":{"NCR":"MNL","VII":"CEB","III":"CRK"},"stateHub":{"NCR":"MNL","VII":"CEB","III":"CRK"},
      "hubs":{"MNL":hub("MNL","Ninoy Aquino International Airport","Pasay","NCR",14.5086,121.02),
              "CEB":hub("CEB","Mactan-Cebu International Airport","Lapu-Lapu","VII",10.3093,123.9797),
              "CRK":hub("CRK","Clark International Airport","Mabalacat","III",15.186,120.56)},
      "rail":{},"hotels":{"chains":[]},"groomingNote":{"culture_note":None,"vaccine_norms":None,"international_docs_warning":None},
      # Three island groups at full view (Japan pattern: groups at rest, region names on zoom)
      "regionGroups":[{"id":"luzon","name":"Luzon","x":490.0,"y":150.0,"anchor":"middle","members":["NCR","CAR","I","II","III","IV-A","IV-B","V"]},
                      {"id":"visayas","name":"Visayas","x":600.0,"y":330.0,"anchor":"middle","members":["VI","NIR","VII","VIII"]},
                      {"id":"mindanao","name":"Mindanao","x":610.0,"y":480.0,"anchor":"middle","members":["IX","X","XI","XII","XIII","BARMM"]}]}

for d in ('site','static'):
    js = ROOT/d/'assets/js'
    (js/'philippines-map-data.js').write_text('window.PH_MAP_DATA='+json.dumps(data("Philippines"),ensure_ascii=False,separators=(',',':'))+';\n')
    (js/'philippines-map-data.es.js').write_text('window.PH_MAP_DATA='+json.dumps(data("Filipinas"),ensure_ascii=False,separators=(',',':'))+';\n')

CFG = {
 'en': {"lang":"en","name":"Philippines","eyebrow":"Philippines map · live panel","q":"Philippines","unit":"region","guide":"/countries/philippines.html","planner":"/planner/","natTitle":"National rules (every region)",
   "rules":[["Import permit:","an approved SPSIC from BAI before travel; apply online through the DA Trade System (InterCommerce) and allow 11 working days."],
            ["Now:","microchip; vaccinations, including rabies, at least 14 days before you apply; at least 4 months old at application; no RNATT until 31 December 2026."],
            ["From 1 Jan 2027:","Microchip before the RNATT blood draw; RNATT ≥0.5 IU/ml (FAVN or RFFIT) for SPSIC applications from any country; blood drawn at least 30 days after the initial rabies vaccination; at least 18 weeks old at application; SPSIC valid 60 days for one shipment. Exception: SPSIC approved on or before 31 December 2026 remains usable within its 60-day validity without RNATT. Our precaution (not an official rule): if you applied for an SPSIC before 1 January 2027 and it had not yet been approved on 31 December 2026, plan for a titer as a precaution. A microchip is required. Our advice: use an ISO microchip; BAI does not specify the type."],
            ["Health certificate:","IVHC within 10 days before export; a government veterinary officer inspects the animals at the port of entry."]],
   "src":"Bureau of Animal Industry (BAI), Department of Agriculture · checked 30 Dec 2026",
   "pickHint":"Click a region on the map or in the list below: rules, airports and Google Maps searches update here.","stateRules":False,"qnames":QN},
 'es': {"lang":"es","name":"Filipinas","eyebrow":"Mapa de Filipinas · panel en vivo","q":"Philippines","unit":"region","guide":"/es/countries/philippines.html","planner":"/es/planner/","natTitle":"Normas nacionales (todas las regiones)",
   "rules":[["Permiso de importación:","un SPSIC aprobado por la BAI antes del viaje; solicítelo en línea en el DA Trade System (InterCommerce) y cuente 11 días hábiles."],
            ["Ahora:","microchip; vacunas, incluida la antirrábica, al menos 14 días antes de solicitar; al menos 4 meses de edad al solicitar; sin RNATT hasta el 31 de diciembre de 2026."],
            ["Desde el 1 ene 2027:","Microchip antes de la extracción de sangre para el RNATT; RNATT ≥0,5 UI/ml (FAVN o RFFIT) para solicitudes de SPSIC desde cualquier país; sangre extraída al menos 30 días después de la primera vacuna antirrábica; al menos 18 semanas al solicitar; SPSIC válido 60 días para un solo envío. Excepción: un SPSIC aprobado el 31 de diciembre de 2026 o antes sigue siendo válido durante sus 60 días sin RNATT. Nuestra precaución (no es una norma oficial): si solicitó un SPSIC antes del 1 de enero de 2027 y aún no estaba aprobado el 31 de diciembre de 2026, prevea una titulación por precaución. El microchip es obligatorio. Nuestro consejo: use un microchip ISO; la BAI no especifica el tipo."],
            ["Certificado sanitario:","IVHC en los 10 días previos a la exportación; un veterinario oficial inspecciona a los animales en el puerto de entrada."]],
   "src":"Oficina de Industria Animal (BAI), Departamento de Agricultura · comprobado el 30 dic. 2026",
   "pickHint":"Haz clic en una región en el mapa o en la lista de abajo: las reglas, los aeropuertos y las búsquedas de Google Maps aparecen aquí.","stateRules":False,"qnames":QN},
}
NT = '<span translate="no">'
T = {
 'en': dict(title="Philippines pet-travel map | PetPolicyCheck",
   desc="Interactive Philippines pet-travel map: click a region for BAI entry rules (SPSIC), the MNL, CEB and CRK airports and Google Maps searches for vets and pet-friendly hotels.",
   url="https://petpolicycheck.com/countries/philippines-map.html", crumb="Philippines pet-travel map",
   h1="Travel the Philippines with your pet", subt="Click a region for the Philippines’ entry rules, airports and 3 instant Google Maps searches.",
   strip_aria="Philippines key facts",
   facts=[("Chip + rabies","Chip · rabies ≥14 d before "+NT+"SPSIC</span>","Chip · rabies ≥14 d before SPSIC"),
          ("Lead time",NT+"SPSIC</span> 11 working days · "+NT+"IVHC</span> ≤10 d","SPSIC 11 working days · IVHC ≤10 d"),
          ("From 1 Jan 2027",NT+"RNATT</span> ≥0.5 IU/ml","RNATT ≥0.5 IU/ml")],
   plan="Plan this trip", guide_btn="Full country guide", planner="/planner/", guide="/countries/philippines.html",
   card_aria="Philippine regions", unit_lbl="Region", choose="Choose a region…",
   legend='<span><i class="lg-sel" aria-hidden="true"></i>Selected</span><span><i class="lg-cap" aria-hidden="true"></i>Capital</span><span><i class="lg-city" aria-hidden="true"></i>City</span><span><b class="lg-ap">✈</b>Airport</span>',
   lbl_legend=('Label colour legend','Regions','Cities','Capital','International airports'),
   reset="Show all", note="Metro Manila is the small region around the capital, Manila. Gold marks the selection.",
   list="All 18 regions", tab="Philippines Map", data_js="../assets/js/philippines-map-data.js", pre="../assets/"),
 'es': dict(title="Mapa de viaje con mascotas de Filipinas | PetPolicyCheck",
   desc="Mapa interactivo de Filipinas para viajar con mascota: haz clic en una región para ver las reglas de entrada de la BAI (SPSIC), los aeropuertos MNL, CEB y CRK y búsquedas en Google Maps de veterinarios y hoteles que admiten mascotas.",
   url="https://petpolicycheck.com/es/countries/philippines-map.html", crumb="Mapa de viaje con mascotas de Filipinas",
   h1="Viaje a Filipinas con su mascota", subt="Haz clic en una región: reglas de entrada a Filipinas, aeropuertos y 3 búsquedas instantáneas en Google Maps.",
   strip_aria="Datos clave de Filipinas",
   facts=[("Chip + rabia","Chip · rabia ≥14 d antes del "+NT+"SPSIC</span>","Chip · rabia ≥14 d antes del SPSIC"),
          ("Plazo",NT+"SPSIC</span> 11 días hábiles · "+NT+"IVHC</span> ≤10 d","SPSIC 11 días hábiles · IVHC ≤10 d"),
          ("Desde el 1 ene 2027",NT+"RNATT</span> ≥0,5 UI/ml","RNATT ≥0,5 UI/ml")],
   plan="Planificar este viaje", guide_btn="Guía completa del país", planner="/es/planner/", guide="/es/countries/philippines.html",
   card_aria="Regiones de Filipinas", unit_lbl="Región", choose="Elija una región…",
   legend='<span><i class="lg-sel" aria-hidden="true"></i>Selección</span><span><i class="lg-cap" aria-hidden="true"></i>Capital</span><span><i class="lg-city" aria-hidden="true"></i>Ciudad</span><span><b class="lg-ap">✈</b>Aeropuerto</span>',
   lbl_legend=('Leyenda de etiquetas','Regiones','Ciudades','Capital','Aeropuertos internacionales'),
   reset="Mostrar todas", note="Metro Manila es la pequeña región alrededor de la capital, Manila. El oro marca la selección.",
   list="Las 18 regiones", tab="Mapa de Filipinas", data_js="/assets/js/philippines-map-data.es.js", pre="/assets/"),
}
EN_URL="https://petpolicycheck.com/countries/philippines-map.html"; ES_URL="https://petpolicycheck.com/es/countries/philippines-map.html"
HREFLANG=('<link rel="alternate" hreflang="en" href="%s"/>\n<link rel="alternate" hreflang="es" href="%s"/>\n<link rel="alternate" hreflang="x-default" href="%s"/>\n' % (EN_URL, ES_URL, EN_URL))

def sub1(pat, rep, s, flags=re.S):
    n = len(re.findall(pat, s, flags))
    assert n >= 1, pat
    return re.sub(pat, lambda m: rep, s, flags=flags)

def build(lang, src):
    t = (ROOT/'site'/src).read_text()
    L = T[lang]
    t = t.replace('accent-hinomaru', 'accent-phflag')
    t = sub1(r'<title>.*?</title>', '<title>%s</title>' % L['title'], t)
    # description / og / twitter (both attribute orders)
    t = sub1(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")', None, t) if False else t
    for key in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
        t = re.sub(r'<meta %s content="[^"]*">' % re.escape(key), '<meta %s content="%s">' % (key, L['desc']), t)
        t = re.sub(r'<meta content="[^"]*" %s/>' % re.escape(key), '<meta content="%s" %s/>' % (L['desc'], key), t)
    for key in ('property="og:title"', 'name="twitter:title"'):
        t = re.sub(r'<meta %s content="[^"]*">' % re.escape(key), '<meta %s content="%s">' % (key, L['title']), t)
        t = re.sub(r'<meta content="[^"]*" %s/>' % re.escape(key), '<meta content="%s" %s/>' % (L['title'], key), t)
    for key in ('property="og:url"',):
        t = re.sub(r'<meta %s content="[^"]*">' % re.escape(key), '<meta %s content="%s">' % (key, L['url']), t)
        t = re.sub(r'<meta content="[^"]*" %s/>' % re.escape(key), '<meta content="%s" %s/>' % (L['url'], key), t)
    t = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % L['url'], t)
    t = re.sub(r'<link href="[^"]*" rel="canonical"/>', '<link href="%s" rel="canonical"/>' % L['url'], t)
    t = re.sub(r'(?:<link (?:rel="alternate" hreflang="[^"]+" href="[^"]+"|href="[^"]+" hreflang="[^"]+" rel="alternate")/?>\s*)+', HREFLANG, t, count=1)
    assert t.count('hreflang=') == 3, t.count('hreflang=')
    t = re.sub(r'("position": 2, "name": ")[^"]*(", "item": ")[^"]*(")', r'\g<1>%s\g<2>%s\g<3>' % (L['crumb'], L['url']), t)
    t = sub1(r'<script type="application/json" id="pcm-config">.*?</script>', '<script type="application/json" id="pcm-config">'+json.dumps(CFG[lang], ensure_ascii=False)+'</script>', t)
    # main block
    i = t.find('<main'); j = t.find('</main>') + len('</main>')
    main = t[i:j]
    nav = re.search(r'<nav[^>]*id="map-switch".*?</nav>', main, re.S).group(0)
    nav2 = nav.replace(' is-current', '').replace(' aria-current="page"', '').replace('aria-current="page" ', '')
    tab_style = 'style="touch-action:manipulation;position:relative;z-index:5"'
    extra = ''
    if 'australia-map.html' not in nav2:
        extra += '<a class="msw-tab accent-ausflag" href="australia-map.html" %s><i aria-hidden="true"></i><span>Australia Map</span></a>' % tab_style
    extra += '<a class="msw-tab accent-phflag is-current" href="philippines-map.html" aria-current="page" %s><i aria-hidden="true"></i><span>%s</span></a>' % (tab_style, L['tab'])
    nav2 = nav2.replace('</nav>', extra + '</nav>')
    p = L['pre']
    facts = ''.join('<li><span class="k">%s</span><span class="v" title="%s">%s</span></li>' % (k, ttl, v) for k, v, ttl in L['facts'])
    ll = L['lbl_legend']
    new_main = f'''<main class="wrap" id="main">
<link rel="stylesheet" href="{p}css/country-map.css?v=20261120map1">
<link rel="stylesheet" href="{p}css/map-lbl-sm.css?v=20261114au1">
<link rel="stylesheet" href="{p}css/philippines-map.css?v={V}">
<div id="country-map" class="map-lbl-sm accent-phflag pcm-root">
<section class="pcm-hero">
 <h1>{L['h1']}</h1>
 <p class="pcm-subt">{L['subt']}</p>
</section>
<div class="pcm-strip" role="region" aria-label="{L['strip_aria']}"><ul class="pcm-facts">{facts}</ul><div class="pcm-cta"><a class="pcm-btn" href="{L['planner']}">{L['plan']}</a><a class="pcm-btn alt" href="{L['guide']}">{L['guide_btn']}</a></div></div>
{nav2}
<div class="app pcm-cockpit">
 <section class="card mapcard" aria-label="{L['card_aria']}">
  <div class="maptools">
   <label for="pick">{L['unit_lbl']}</label>
   <select id="pick"><option value="">{L['choose']}</option></select>
   <div class="legend">{L['legend']}</div>
  </div>
  <button class="btn ghost" type="button" id="reset" hidden>{L['reset']}</button>
  <svg id="map" viewBox="0 0 975 610" role="group" aria-label="{L['card_aria']}"><g id="g-st"></g><g id="g-lb"></g><g id="g-ct"></g><g id="g-ap"></g></svg>
  <div class="lbl-legend" role="note" aria-label="{ll[0]}"><span class="ll-r"><i aria-hidden="true" translate="no">Bicol</i>{ll[1]}</span><span class="ll-c"><i aria-hidden="true" translate="no">Cebu City</i>{ll[2]}</span><span class="ll-k"><i aria-hidden="true" translate="no">Manila</i>{ll[3]}</span><span class="ll-a"><b aria-hidden="true" translate="no">MNL</b>{ll[4]}</span></div>
  <!-- Map geometry: Natural Earth 10m admin-1 (public domain), 18 regions (NIR per RA 12000; Sulu in Region IX per EO 91 s. 2025) --><p class="mapnote">{L['note']}</p>
 </section>
 <div class="pcm-side"><aside class="pcm-panel" id="pcm-panel" aria-live="polite" aria-labelledby="pcm-h"></aside><aside class="card panel" id="panel" hidden></aside></div>
</div>
<section aria-labelledby="portal-h" class="portal pcm-list"><details open><summary><h2 id="portal-h">{L['list']}</h2></summary><div class="grid" id="grid" translate="no"></div></details></section>
</div>
<script src="{p}js/philippines-map-geo.js?v={V}"></script>
<script src="{L['data_js']}?v={V}"></script>
<script>window.PPC_MAP={{geo:window.PH_GEO,airports:window.PH_GEO_AIRPORTS,data:window.PH_MAP_DATA,accent:"phflag",idRoot:"country-map"}};</script>
<script src="{p}js/philippines-map-labels.js?v={V}"></script>
<script src="{p}js/country-map.js?v={V}"></script><script src="{p}js/map-fixed-markers.js?v=20261124mz1"></script>
<script src="{p}js/map-lbl-static.js?v=20261114au1"></script></main>'''
    t = t[:i] + new_main + t[j:]
    assert 'japan' not in t.lower().replace('japan-map.html','').replace('japan map','').replace('mapa de japón',''), [m.start() for m in re.finditer('japan', t.lower())][:5]
    return t

for lang, src, dst in (('en','countries/japan-map.html','countries/philippines-map.html'), ('es','es/countries/japan-map.html','es/countries/philippines-map.html')):
    html = build(lang, src)
    for d in ('site','static'):
        (ROOT/d/dst).write_text(html)
    print('wrote', dst, len(html))
