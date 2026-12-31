import json,re,os,sys
SITE='site'
C=json.load(open(SITE+'/assets/data/pcc-country-airlines.json'))['countries']
NAMES={'australia':'AU','canada':'CA','france':'FR','germany':'DE','italy':'IT','japan':'JP','mexico':'MX','philippines':'PH','south-korea':'KR','spain':'ES','uk':'GB','usa':'US','india':'IN','thailand':'TH'}
AP={a['iata']:a['country'] for a in json.load(open(SITE+'/assets/data/pcc-airports.json'))['airports']}
out={}
def add(slug,cc,src,to='*'):
    if cc=='HI': cc='US'
    if to=='HI': to='US'
    d=out.setdefault(slug,{}).setdefault(cc,{})
    if src not in d.setdefault(to,[]): d[to].append(src)
HOME={'FR':['countries/france.html'],'DE':['countries/germany.html'],'JP':['countries/japan.html'],'KR':['countries/south-korea.html'],'GB':['countries/uk.html'],'US':['countries/usa.html']}
for cc,rels in HOME.items():
    for rel in rels:
        for l in sorted(set(re.findall(r'airlines/([a-z0-9-]+)\.html',open(SITE+'/'+rel).read()))-{'snub-nosed-breeds','index','compare'}):
            add(l,cc,'/'+rel+' (airline of this country)')
# confirmed direct routes: the airline departs that airport's country, toward that destination country
for fn in ['assets/data/direct-routes/direct-routes.json','assets/data/direct-routes/direct-routes-part2.json']:
    d=json.load(open(SITE+'/'+fn))
    for dep,tos in d.items():
        if dep.startswith('_') or not isinstance(tos,dict): continue
        for to,arr in tos.items():
            if not isinstance(arr,list): continue
            for x in arr:
                if x.get('airline') and AP.get(dep): add(x['airline'],AP[dep],'pcc-direct-routes '+dep+'>'+to+' ('+x.get('source','')+')',to)
slugs=sorted({x['airline'] for v in C.values() for x in v}, key=len, reverse=True)
for f in sorted(os.listdir(SITE+'/routes')):
    if not f.endswith('.html') or f=='index.html': continue
    h=open(SITE+'/routes/'+f,encoding='utf-8').read()
    if re.search(r'<meta[^>]*name=["\']?robots["\']?[^>]*noindex',h,re.I): continue
    b=f[:-5]; parts=b.split('-to-')
    if len(parts)==2: a,bb=parts
    else:
        m=re.match(r'^(usa)-([a-z-]+)$',b)
        if not m: continue
        a,bb=m.group(1),m.group(2)
    slug=None
    for k in slugs:
        if bb.endswith('-'+k): slug,bb=k,bb[:-(len(k)+1)]; break
        if a.endswith('-'+k): slug,a=k,a[:-(len(k)+1)]; break
    if not slug or a not in NAMES or bb not in NAMES: continue
    add(slug,NAMES[a],'/routes/'+f,NAMES[bb]); add(slug,NAMES[bb],'/routes/'+f,NAMES[a])
AC='https://www.aircanada.com/en-ca/our-destinations (read 2026-12-15)'
add('air-canada','CA',AC+' origins Montreal/Toronto/Vancouver/Calgary/Ottawa')
add('air-canada','CA',AC+' Montreal YUL - Paris CDG, Montreal YUL - Lyon LYS, ongoing','FR')
add('air-canada','FR',AC+' Montreal YUL - Paris CDG, Montreal YUL - Lyon LYS: return flights depart Paris/Lyon','CA')
TKD='https://www.turkishairlines.com/en-int/flight-destinations (read 2026-12-15): Turkish hub Istanbul, destination in this country (connection via IST)'
for cc in ['FR','DE','IT','ES','GB','US','CA','MX','JP','TH','PH','IN','AU']: add('turkish',cc,TKD)
TKC='https://www.turkishairlines.com/en-int/any-questions/traveling-with-pets/pet-fee-calculator/ JFK-CDG, JFK-IST (PCC Manager captures 2026-12-15)'
add('turkish','US',TKC,'FR'); add('turkish','US',TKC)
TKKR='https://www.turkishairlines.com/en-tr/flights/country/south-korea/ (read 2026-12-16): Istanbul IST - Seoul ICN, destination in this country (connection via IST)'
add('turkish','KR',TKKR)
# 16/12/2026 missing-prices fix: Korean Air official booking pages ICN <-> each country (route served both ways, nonstop or connection)
# 16/12/2026 NO-GO: Mexico removed (Korean Air has no passenger flight to MX; only nonstop ICN-MEX = Aeromexico AM91)
KE='https://www.koreanair.com/flights/en/flights-from-seoul-to-'
for cc,cities in {'AU':['sydney'],'CA':['vancouver','toronto'],'DE':['frankfurt'],'ES':['madrid','barcelona'],'FR':['paris'],'GB':['london'],'IN':['delhi'],'IT':['rome','milan'],'PH':['manila'],'TH':['bangkok']}.items():
    add('korean-air',cc,' + '.join(KE+c for c in cities)+' (read 2026-12-16): Korean Air Seoul ICN route, return flights to Seoul','KR')
add('iberia','ES','https://www.iberia.com/es/vuelos-baratos/Madrid-Santo-Domingo/ (read 2026-12-16): Iberia Madrid MAD - Santo Domingo SDQ','DO')
# Ignav observations remain available when departure data is regenerated.
if os.path.isfile(SITE+'/assets/data/pcc-ignav-routes.json'):
    for r in json.load(open(SITE+'/assets/data/pcc-ignav-routes.json',encoding='utf-8')).get('routes',[]):
        if r.get('origin_country') and r.get('destination_country') and r.get('airline') != 'virgin-atlantic':
            add(r['airline'],r['origin_country'],r['source']+' ('+r['origin']+'-'+r['destination']+', '+r['status']+')',r['destination_country'])
res={'_about':'For each airline: countries it is documented to fly FROM, and for each, the destination countries of documented routes from there ("*" = home country or hub carrier, any destination). Used by planner and Pet Desk to keep, in the unconfirmed group, only airlines that serve the departure country. Never a direct-flight confirmation. Generated by tools/gen_departure_countries.py.',
     'airlines':{s:{cc:{to:sorted(v) for to,v in sorted(t.items())} for cc,t in sorted(d.items())} for s,d in sorted(out.items())}}
txt=json.dumps(res,ensure_ascii=False,indent=1)+'\n'
if '--check' in sys.argv:
    rc=0
    for b in ('site','static'):
        p=b+'/assets/data/pcc-departure-countries.json'
        if not os.path.isfile(p) or open(p,encoding='utf-8').read()!=txt: print('STALE',p); rc=1
    print('departure-countries check','OK' if rc==0 else 'KO'); sys.exit(rc)
for b in ('site','static'): open(b+'/assets/data/pcc-departure-countries.json','w',encoding='utf-8').write(txt)
for s,d in res['airlines'].items(): print(s.ljust(18), {cc:sorted(t) for cc,t in d.items()})
