/* PetPolicyCheck · shared Canada/Mexico pet-travel map engine (Option B).
   Expects window.PPC_MAP = { geo, airports, data, accent, idRoot }
   Loaded after *-map-geo.js and *-map-data.js. English by default. */
(function(){
const CFG = window.PPC_MAP; if(!CFG) return;
const GEO = CFG.geo, AIRPORTS = CFG.airports || [], DATA = CFG.data, ACCENT = CFG.accent || 'maple';
const ROOT = CFG.idRoot || 'country-map';
const SITE = '..';
const $ = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const enc = encodeURIComponent;
const ABBRS = Object.keys(GEO).sort((a,b)=>GEO[a].name.localeCompare(GEO[b].name));
const PLANE = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5z';
const TAG = {aff:'Affiliate',off:'Official',srch:'Search',stub:'Coming soon'};
function mapTags(){
  if(mapLang()==='fr') return {aff:'Affilié',off:'Officiel',srch:'Recherche',stub:'Bientôt'};
  if(mapLang()==='de') return {aff:'Partnerlink',off:'Offiziell',srch:'Suche',stub:'Demnächst'};
  if(mapLang()==='ja') return {aff:'アフィリエイト',off:'公式',srch:'検索',stub:'近日公開'};
  if(mapLang()==='ko') return {aff:'제휴',off:'공식',srch:'검색',stub:'준비 중'};
  return TAG;
}
function lk(ic,title,sub,href,tag){
  const T=mapTags();
  if(!href) return `<span class="lk soon"><span class="ic" aria-hidden="true">${ic}</span><span class="t">${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="tag soon">${T.stub}</span></span>`;
  return `<a class="lk" href="${esc(href)}" target="_blank" rel="${tag==='aff'?'sponsored nofollow noopener':'noopener'}"><span class="ic" aria-hidden="true">${ic}</span><span class="t">${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="tag ${tag}">${T[tag]||T.off}</span></a>`;
}
function honest(v, fallback){
  if(v==null || v==='' || v===false) return fallback || (mapLang()==='fr'?'Non publié sur la page officielle — confirmez directement':mapLang()==='de'?'Nicht auf der offiziellen Seite veröffentlicht — bitte direkt bestätigen':mapLang()==='ja'?'公式ページに記載なし — 直接ご確認ください':mapLang()==='ko'?'공식 페이지에 게시되지 않음 — 직접 확인하십시오':'Not published on official page — confirm directly');
  return v;
}
function el(tag, attrs){
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for(const k in attrs){ if(attrs[k]!=null) n.setAttribute(k, attrs[k]); }
  return n;
}

/* ---------- map switcher accent tabs ---------- */
function buildSwitcher(){
  const host = document.getElementById('map-switch');
  if(!host) return;
  /* US-tourist popularity order (Marc 2026-11-12); only maps that exist in the page language.
     Dominican Republic (after France), Portugal and Greece (after Germany) join once their pages exist. */
  const path=(location.pathname||'');
  const es = path.indexOf('/es/')===0;
  const it = path.indexOf('/it/')===0;
  const fr = path.indexOf('/fr/')===0;
  const de = path.indexOf('/de/')===0;
  const ja = path.indexOf('/ja/')===0;
  const ko = path.indexOf('/ko/')===0;
  const ORDER = ['usa','ca','mx','uk','it','fr','es','jp','de','kr','au'];
  const ACC = {usa:'usa',ca:'maple',mx:'mxgreen',uk:'unionjack',it:'italy',fr:'tricolore',es:'rojigualda',jp:'hinomaru',de:'schwarzrotgold',kr:'taegeuk',au:'ausflag'};
  const FILE = {usa:'usa',ca:'canada',mx:'mexico',uk:'uk',it:'italy',fr:'france',es:'spain',jp:'japan',de:'germany',kr:'south-korea',au:'australia'};
  const LBL = es ? {usa:'Mapa de EE. UU.',ca:'Mapa de Canadá',mx:'Mapa de México',uk:'Mapa del Reino Unido',it:'Mapa Italia',fr:'Mapa de Francia',es:'Mapa de España',jp:'Mapa de Japón',de:'Mapa de Alemania',kr:'Mapa de Corea',au:'Mapa de Australia'}
    : it ? {usa:'Mappa USA',ca:'Mappa del Canada',mx:'Mappa del Messico',uk:'Mappa del Regno Unito',it:'Mappa dell\u2019Italia',fr:'Mappa della Francia',es:'Mappa della Spagna',jp:'Mappa del Giappone',de:'Mappa della Germania',kr:'Mappa della Corea',au:'Mappa dell\u2019Australia'}
    : ja ? {usa:'米国の地図',ca:'カナダの地図',mx:'メキシコの地図',uk:'英国の地図',it:'イタリアの地図',fr:'フランスの地図',es:'スペインの地図',jp:'日本の地図',de:'ドイツの地図',kr:'韓国の地図',au:'オーストラリアの地図'}
    : de ? {usa:'Karte USA',ca:'Karte Kanada',mx:'Karte Mexiko',uk:'Karte UK',it:'Karte Italien',fr:'Karte Frankreich',es:'Karte Spanien',jp:'Karte Japan',de:'Karte Deutschland',kr:'Karte Korea',au:'Karte Australien'}
    : fr ? {usa:'Carte États-Unis',ca:'Carte Canada',mx:'Carte Mexique',uk:'Carte Royaume-Uni',it:'Carte Italie',fr:'Carte France',es:'Carte Espagne',jp:'Carte Japon',de:'Carte Allemagne',kr:'Carte Corée',au:'Carte Australie'}
    : ko ? {usa:'미국 지도',ca:'캐나다 지도',mx:'멕시코 지도',uk:'영국 지도',it:'이탈리아 지도',fr:'프랑스 지도',es:'스페인 지도',jp:'일본 지도',de:'독일 지도',kr:'한국 지도',au:'호주 지도'}
    : {usa:'USA Map',ca:'Canada Map',mx:'Mexico Map',uk:'UK Map',it:'Italy Map',fr:'France Map',es:'Spain Map',jp:'Japan Map',de:'Germany Map',kr:'Korea Map',au:'Australia Map'};
  /* 20261202es1: UK and Germany /es/ map pages exist — no EN fallback. */
  const pre = es ? '/es/countries/' : it ? '/it/countries/' : fr ? '/fr/countries/' : de ? '/de/countries/' : ja ? '/ja/countries/' : ko ? '/ko/countries/' : '';
  const tabs = ORDER.filter(id => LBL[id]).map(id => {
    const file = FILE[id] + '-map.html';
    const href = pre + file;
    return {id, href, label: LBL[id], accent: ACC[id]};
  });
  const cur = ({CA:'ca',MX:'mx',UK:'uk',FR:'fr',DE:'de',KR:'kr',JP:'jp',IT:'it',ES:'es',AU:'au'}[DATA.country]) || 'usa';
  const backHref = es ? '/es/?view=map' : it ? '/it/?view=map' : fr ? '/fr/?view=map' : de ? '/de/?view=map' : ja ? '/ja/?view=map' : ko ? '/ko/?view=map' : '../?view=map';
  const backLabel = es ? '\u2190 Mapa mundial' : it ? '\u2190 Mappa del mondo' : fr ? '\u2190 Carte du monde' : de ? '\u2190 Weltkarte' : ja ? '\u2190 世界地図' : ko ? '\u2190 세계 지도' : '\u2190 World Map';
  const back = `<a class="msw-tab world-back" href="${backHref}" style="touch-action:manipulation;position:relative;z-index:5"><i aria-hidden="true"></i><span>${backLabel}</span></a>`;
  host.innerHTML = back + tabs.map(t =>
    `<a class="msw-tab accent-${t.accent}${t.id===cur?' is-current':''}" href="${t.href}"${t.id===cur?' aria-current="page"':''} style="touch-action:manipulation;position:relative;z-index:5"><i aria-hidden="true"></i><span>${t.label}</span></a>`
  ).join('');
}

/* ---------- draw ---------- */

function mountCamxLabelLegend(){
  const root=document.getElementById('country-map');
  if(!root) return;
  const accent=(root.className||'')+' '+(document.documentElement.className||'');
  if(!/accent-maple|accent-mxgreen/.test(accent)) return;
  const host=root.querySelector('.mapcard')||root;
  let box=host.querySelector('.lbl-legend');
  if(!box){
    box=document.createElement('div');
    box.className='lbl-legend';
    box.setAttribute('role','note');
    const map=host.querySelector('svg#map');
    if(map&&map.parentNode) map.parentNode.insertBefore(box, map.nextSibling);
    else host.appendChild(box);
  }
  const lang=((document.documentElement.lang||'')+' '+(location.pathname||'')).toLowerCase();
  const loc=mapLang();
  const isMx=/accent-mxgreen/.test(accent);
  const L=loc==='es'
    ? {r:isMx?'Estados':'Provincias', c:'Ciudades', k:'Capital', a:'Aeropuertos', aria:'Leyenda de etiquetas'}
    : loc==='it'
    ? {r:isMx?'Stati':'Province', c:'Città', k:'Capitale', a:'Aeroporti', aria:'Legenda etichette'}
    : loc==='fr'
    ? {r:isMx?'États':'Provinces', c:'Villes', k:'Capitale', a:'Aéroports', aria:'Légende des libellés'}
    : loc==='de'
    ? {r:isMx?'Bundesstaaten':'Provinzen', c:'Städte', k:'Hauptstadt', a:'Flughäfen', aria:'Legende der Beschriftungen'}
    : loc==='ja'
    ? {r:isMx?'州':'州・準州', c:'都市', k:'首都', a:'空港', aria:'ラベルの凡例'}
    : loc==='ko'
    ? {r:isMx?'주':'주·준주', c:'도시', k:'수도', a:'공항', aria:'라벨 범례'}
    : {r:isMx?'States':'Provinces', c:'Cities', k:'Capital', a:'Airports', aria:'Label colour legend'};
  const sm=isMx?{r:'JAL',c:'Guadalajara',k:'CDMX',a:'MEX'}:{r:'ON',c:'Vancouver',k:'Ottawa',a:'YYZ'};
  box.setAttribute('aria-label', L.aria);
  box.innerHTML =
    '<span class="ll-r"><i aria-hidden="true">'+sm.r+'</i>'+L.r+'</span>'+
    '<span class="ll-c"><i aria-hidden="true">'+sm.c+'</i>'+L.c+'</span>'+
    '<span class="ll-k"><i aria-hidden="true">'+sm.k+'</i>'+L.k+'</span>'+
    '<span class="ll-a"><b aria-hidden="true">'+sm.a+'</b>'+L.a+'</span>';
}

function buildMap(){
  const gs = $('#g-st'), gl = $('#g-lb'), gc = $('#g-ct');
  if(!gs) return;
  gs.innerHTML = gl.innerHTML = gc.innerHTML = '';
  const hubCodes = new Set();
  if(DATA.provHub) Object.values(DATA.provHub).forEach(c => hubCodes.add(c));
  if(DATA.stateHub) Object.values(DATA.stateHub).forEach(c => hubCodes.add(c));
  const hubRegions = new Set();
  AIRPORTS.forEach(a => hubRegions.add(a.province || a.state));
  const alertSet = new Set(DATA.alertStates || []);
  const specialSet = new Set(Object.keys(DATA.special || {}));

  for(const a of ABBRS){
    const g = GEO[a];
    const cls = ['st'];
    if(specialSet.has(a) || alertSet.has(a)) cls.push('rule');
    if(hubRegions.has(a)) cls.push('hub');
    if(DATA.tones && DATA.tones[a]) cls.push(DATA.tones[a]);
    const p = el('path', {id:'s-'+a, class:cls.join(' '), d:g.d, role:'button', tabindex:'0', 'aria-label':g.name, 'data-a':a});
    p.addEventListener('click', e => { e.stopPropagation(); selectRegion(a); if(e.detail){ try{p.blur()}catch(_){ } } });
    p.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){ e.preventDefault(); selectRegion(a); }});
    gs.appendChild(p);
    /* KR/JP: English names (USA uses 2-letter codes). Tiny regions get
       USA-style leader lines when geo[a].callout is set by the geo pack. */
    const useNames = !!(DATA && /^(KR|JP|UK|FR|DE|IT|ES|AU|PH)$/.test(DATA.country||''));
    const sameNameCity = /^(JP|KR|PH)$/.test((DATA&&DATA.country)||'') && (g.cities||[]).some(c => c.n===g.name || c.n===g.name+' City' || g.name===(c.n||'').replace(/ City$/,''));
    if(sameNameCity){
      /* City marker already carries this name (Tokyo, Seoul, Osaka…). */
    } else if(g.callout && g.lx!=null && g.ly!=null){
      const ln = el('line', {class:'lbl-lead'+(g.labelZoom?' lbl-zoom':''), x1:g.c[0], y1:g.c[1], x2:g.lx, y2:g.ly, 'data-a':a});
      gl.appendChild(ln);
      const t = el('text', {id:'l-'+a, class:'lbl lbl-callout'+(g.labelZoom?' lbl-zoom':''), x:g.lx, y:g.ly, 'text-anchor': (g.lx < g.c[0] ? 'end' : 'start')});
      t.textContent = useNames ? g.name : a; gl.appendChild(t);
    } else if(g.c){
      const t = el('text', {id:'l-'+a, class:'lbl'+(g.labelZoom?' lbl-zoom':''), x:g.lx||g.c[0], y:g.ly||g.c[1]});
      t.textContent = useNames ? g.name : a; gl.appendChild(t);
    }
  }
  if(DATA && /^(JP|PH)$/.test(DATA.country||'') && Array.isArray(DATA.regionGroups)){
    for(const rg of DATA.regionGroups){
      const t=el('text',{id:'lg-'+(rg.id||rg.name),class:'lbl lbl-group','data-group':rg.name,x:rg.x,y:rg.y,'data-x0':rg.x,'data-y0':rg.y,'text-anchor':rg.anchor||'middle'});
      t.textContent=rg.name;
      gl.appendChild(t);
    }
  }
  for(const a of ABBRS){
    for(const c of (GEO[a].cities||[])){
      const g = el('g', {class:'ct'+(c.cap?' cap':'')+(c.major?' major':'')+(c.sample?' sample':''), role:'button', tabindex:'0', 'data-s':a, 'data-k':a+'|'+c.n, 'aria-label':c.n+', '+GEO[a].name});
      const ctt = el('title',{}); ctt.textContent = c.n+', '+GEO[a].name;
      g.appendChild(el('circle', {cx:c.x, cy:c.y, r:c.cap?3.2:c.sample?5:2.6}));
      if(c.cap) g.appendChild(el('circle', {class:'ring', cx:c.x, cy:c.y, r:6}));
      else if(c.sample) g.appendChild(el('circle', {class:'ring', cx:c.x, cy:c.y, r:8.5}));
      const place = c.place || '';
      const right = c.x < 880;
      const anchor = c.anchor || (place==='above' ? 'middle' : (right?'start':'end'));
      let lx, ly;
      if(c.lx!=null && c.ly!=null){ lx=c.lx; ly=c.ly; }
      else if(place==='above'){ lx=c.x; ly=c.y; }
      else { lx=c.x+(anchor==='end'?-8:anchor==='middle'?0:8); ly=c.y+3.5; }
      const tx = el('text', {x:lx, y:ly, 'text-anchor':anchor});
      const lines = (c.lines && c.lines.length) ? c.lines : [c.n];
      if(lines.length===1 && place!=='above'){ tx.textContent = lines[0]; }
      else {
        lines.forEach((line,i)=>{
          const sp=el('tspan',{x:lx});
          /* Font-relative so the stack stays clear of the city mark at 1280 and 390. */
          if(place==='above') sp.setAttribute('dy', i===0 ? '-1.85em' : '1.15em');
          else sp.setAttribute('dy', i===0 ? '0' : '1.15em');
          sp.textContent=line; tx.appendChild(sp);
        });
      }
      if(c.pinLabel) tx.setAttribute('data-pin','1');
      g.appendChild(tx); g.appendChild(ctt);
      g.addEventListener('click', e => { e.stopPropagation(); selectCity(a, c.n); if(e.detail){ try{g.blur()}catch(_){ } } });
      g.addEventListener('keydown', e => { if(e.key==='Enter'){ selectCity(a, c.n); }});
      gc.appendChild(g);
    }
  }
  buildAirports();
  mountLabelLegend();
  const pick = $('#pick');
  if(pick){
    pick.innerHTML = `<option value="">${mapChoosePlaceholder()}</option>` +
      ABBRS.map(a => `<option value="${a}">${esc(GEO[a].name)} (${a})</option>`).join('');
    pick.onchange = () => { if(pick.value) selectRegion(pick.value); };

  /* Custom mineral-night region picker */
  (function mountCountryPicker(){
    if(!pick || pick.dataset.spMounted) return;
    pick.dataset.spMounted = '1';
    const wrap = document.createElement('div');
    wrap.className = 'state-picker';
    pick.parentNode.insertBefore(wrap, pick);
    wrap.appendChild(pick);
    const unit = (DATA && DATA.unit) ? DATA.unit : 'region';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'state-picker-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const ph = mapChoosePlaceholder();
    btn.innerHTML = '<span class="sp-label">' + ph + '</span><svg class="sp-chev" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.4 9.5 12 14.1l4.6-4.6 1.4 1.4-6 6-6-6z"/></svg>';
    const menu = document.createElement('ul');
    menu.className = 'state-picker-menu';
    menu.setAttribute('role', 'listbox');
    const HEADS = {
      en: {CA:'Provinces & territories', MX:'States', UK:'Regions', FR:'Regions', DE:'Länder', IT:'Regions', ES:'Communities', JP:'Prefectures', KR:'Provinces & cities', PH:'Regions', AU:'States & territories'},
      fr: {CA:'Provinces, territoires', MX:'États', UK:'Régions', FR:'Régions', DE:'Länder', IT:'Régions', ES:'Communautés autonomes', JP:'Préfectures', KR:'Régions'},
      es: {CA:'Provincias + territorios', MX:'Estados', UK:'Regiones', FR:'Regiones', DE:'Länder', IT:'Regiones', ES:'Comunidades autónomas', JP:'Prefecturas', KR:'Regiones'},
      de: {CA:'Provinzen & Territorien', MX:'Bundesstaaten', UK:'Regionen', FR:'Regionen', DE:'Länder', IT:'Regionen', ES:'Autonome Gemeinschaften', JP:'Präfekturen', KR:'Verwaltungseinheiten'},
      it: {CA:'Province e territori', MX:'Stati', UK:'Regioni', FR:'Regioni', DE:'Länder', IT:'Regioni', ES:'Comunità autonome', JP:'Prefetture', KR:'Regioni'},
      ja: {CA:'州・準州', MX:'州', UK:'地域', FR:'地域', DE:'州', IT:'地域', ES:'自治州', JP:'都道府県', KR:'行政区域'},
      ko: {CA:'주 및 준주', MX:'주', UK:'지역', FR:'지역', DE:'주', IT:'지역', ES:'자치지방', JP:'도도부현', KR:'도 및 광역시', PH:'지역', AU:'주 및 준주'}
    };
    const head = ((HEADS[mapLang()] || HEADS.en)[DATA && DATA.country]) || ((HEADS[mapLang()] || HEADS.en).UK);
    menu.innerHTML = '<li class="sp-head" aria-hidden="true">' + head + '</li>' +
      ABBRS.map(a => `<li role="option" data-a="${a}" aria-selected="false"><span class="sp-name">${esc(GEO[a].name)}</span><span class="sp-code">${a}</span></li>`).join('');
    wrap.append(btn, menu);
    const label = btn.querySelector('.sp-label');
    function setOpen(o){ wrap.classList.toggle('open', o); btn.setAttribute('aria-expanded', o?'true':'false'); }
    function syncFromPick(){
      const v = pick.value;
      [...menu.querySelectorAll('[role="option"]')].forEach(li => li.setAttribute('aria-selected', String(li.dataset.a === v)));
      label.textContent = v && GEO[v] ? GEO[v].name : ph;
    }
    window.syncCountryStatePicker = syncFromPick;
    btn.addEventListener('click', e => { e.stopPropagation(); setOpen(!wrap.classList.contains('open')); });
    menu.addEventListener('click', e => {
      const li = e.target.closest('[role="option"]'); if(!li) return;
      pick.value = li.dataset.a; selectRegion(li.dataset.a); syncFromPick(); setOpen(false);
    });
    document.addEventListener('click', e => { if(!wrap.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', e => { if(e.key === 'Escape') setOpen(false); });
    const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if(proto && proto.set){
      Object.defineProperty(pick, 'value', {
        configurable: true,
        get(){ return proto.get.call(this); },
        set(v){ proto.set.call(this, v); syncFromPick(); }
      });
    }
    syncFromPick();
  })();

  }
  buildPortalGrid();
}

function buildAirports(){
  let ga = $('#g-ap'); if(!ga){ ga = el('g',{id:'g-ap'}); $('#map').appendChild(ga); }
  ga.innerHTML = '';
  let glink = $('#g-ap-link');
  if(!glink){
    glink = el('g',{id:'g-ap-link'});
    const gc = $('#g-ct');
    if(gc && gc.parentNode) gc.parentNode.insertBefore(glink, gc);
    else if(ga.parentNode) ga.parentNode.insertBefore(glink, ga);
    else $('#map').appendChild(glink);
  }
  glink.innerHTML = '';
  function findCityByName(name){
    if(!name) return null;
    for(const key of Object.keys(GEO||{})){
      const hit = (GEO[key].cities||[]).find(c => c.n === name);
      if(hit) return hit;
    }
    return null;
  }
  for(const ap of AIRPORTS){
    const region = ap.province || ap.state;
    const linkName = ap.linkCity || ap.city;
    const city = findCityByName(linkName) || (GEO[region]&&GEO[region].cities||[]).find(c => c.n === ap.city) || (GEO[region]&&GEO[region].cities||[])[0];
    if(city){
      glink.appendChild(el('line', {class:'ap-link'+(ap.zoomOnly?' ap-zoomonly':''), x1:city.x, y1:city.y, x2:ap.x, y2:ap.y, 'data-region':region, 'data-citykey':region+'|'+(linkName||ap.city), 'data-code':ap.code, 'data-city':linkName||ap.city}));
    }
    const g = el('g', {class:'ap'+(ap.zoomOnly?' ap-zoomonly':'')+(ap.major?' ap-major':''), role:'button', tabindex:ap.zoomOnly?'-1':'0', 'data-code':ap.code, 'data-region':region, 'data-citykey':region+'|'+ap.city, 'aria-label':ap.code+', '+ap.city});
    const mark=el('g',{class:'ap-mark'});
    const rootAp=document.getElementById('country-map');
    const compactAp=!!(document.documentElement.classList.contains('accent-unionjack')||document.documentElement.classList.contains('accent-italy')||document.documentElement.classList.contains('accent-tricolore')||document.documentElement.classList.contains('accent-rojigualda')||document.documentElement.classList.contains('accent-hinomaru')||document.documentElement.classList.contains('accent-taegeuk')||document.documentElement.classList.contains('accent-ausflag')||document.documentElement.classList.contains('accent-phflag')||(rootAp&&(rootAp.classList.contains('accent-unionjack')||rootAp.classList.contains('accent-italy')||rootAp.classList.contains('accent-tricolore')||rootAp.classList.contains('accent-rojigualda')||rootAp.classList.contains('accent-hinomaru')||rootAp.classList.contains('accent-taegeuk')||rootAp.classList.contains('accent-ausflag')||rootAp.classList.contains('accent-phflag'))));
    const aps=compactAp?0.62:1;
    mark.appendChild(el('rect', {class:'pad', x:(-8*aps).toFixed(2), y:(-8*aps).toFixed(2), width:(16*aps).toFixed(2), height:(16*aps).toFixed(2), rx:(2*aps).toFixed(2), transform:'rotate(45)'}));
    mark.appendChild(el('path', {class:'glyph', d:PLANE, transform:`translate(${(-6.2*aps).toFixed(3)},${(-6.2*aps).toFixed(3)}) scale(${(0.52*aps).toFixed(4)})`}));
    g.appendChild(mark);
    g.setAttribute('transform', `translate(${ap.x} ${ap.y})`);
    const ax=ap.ldx||0, ay=ap.ldy==null?16:ap.ldy, ta=ap.anchor||'middle';
    const tx = el('text', {x:ax, y:ay, 'text-anchor':ta, class:ap.mapLabel?'map-label':'map-label'});
    tx.textContent = ap.mapLabel||ap.code;
    if(ap.pinLabel) tx.setAttribute('data-pin','1');
    g.appendChild(tx);
    if(ap.mapName){ const t2=el('text',{x:ax,y:ay+14,'text-anchor':ta,class:'map-name'}); t2.textContent=ap.mapName; g.appendChild(t2); }
    const tt = el('title',{}); tt.textContent = `${ap.code} — ${ap.name||ap.city}`; g.appendChild(tt);
    g.setAttribute('aria-label', `${ap.code}, ${ap.name||''}, ${ap.city}`);
    g.addEventListener('click', e => { e.stopPropagation(); selectAirport(ap.code); if(e.detail){ try{g.blur()}catch(_){ } } });
    g.addEventListener('keydown', e => { if(e.key==='Enter'||e.key===' '){ e.preventDefault(); selectAirport(ap.code); }});
    ga.appendChild(g);
  }
}




/* KO (2026-12-24): legacy detail panel strings for /ko/ pages. Other languages unchanged. */
const KO_UI = {
  'Coming soon':'준비 중',
  'Policy details coming soon':'세부 규정 준비 중',
  'Vet:':'수의사:',
  'Official source':'공식 출처',
  'Clinic':'동물병원',
  'Breed rules':'품종 규정',
  'Return to the US':'미국 귀국',
  'Ground transport':'지상 교통',
  'Plane':'항공편',
  'Airports':'공항',
  'Hotel':'호텔',
  'Hotel chains':'호텔 체인',
  'Grooming':'미용',
  'Grooming directory':'미용실 안내',
  'Train':'기차',
  'Bus / coach':'버스',
  'Rides':'이동 수단',
  'Road / rail':'도로 / 철도',
  'Vet + laws':'수의 + 규정',
  'Official bus pet rules':'공식 버스 반려동물 규정',
  'Official train pet rules':'공식 기차 반려동물 규정',
  'Pet relief areas':'반려동물 배변 구역',
  'Mobile / hotel-friendly':'출장 / 호텔 방문 가능',
  'Cats accepted':'고양이 가능',
  'Vaccine docs:':'예방접종 서류:'
};
function K(s){ return (mapLang()==='ko' && Object.prototype.hasOwnProperty.call(KO_UI, s)) ? KO_UI[s] : s; }
function koLang(){ return mapLang()==='ko'; }
function mapLang(){
  const path=location.pathname||'';
  if(path==='/de'||path.indexOf('/de/')===0) return 'de';
  if(path==='/ja'||path.indexOf('/ja/')===0) return 'ja';
  if(path==='/ko'||path.indexOf('/ko/')===0) return 'ko';
  if(path==='/fr'||path.indexOf('/fr/')===0) return 'fr';
  if(path==='/es'||path.indexOf('/es/')===0) return 'es';
  if(path==='/it'||path.indexOf('/it/')===0) return 'it';
  const blob=((document.documentElement.lang||'')+' '+(document.documentElement.getAttribute('data-lang')||'')+' '+(document.documentElement.getAttribute('data-ppc-locale')||'')).toLowerCase();
  /* Page language follows the URL tree, not a stored ?lang= preference. */
  let stored='';
  if(/\bja\b/.test(blob)) return 'ja';
  if(/\bko\b/.test(blob)) return 'ko';
  if(/\bde\b/.test(blob) || false) return 'de';
  if(/\bfr\b/.test(blob) || false) return 'fr';
  if(/\bit\b/.test(blob) || false) return 'it';
  if(/\bes\b/.test(blob) || false) return 'es';
  return 'en';
}
function mapChoosePlaceholder(){
  const lang=mapLang();
  const unit=(DATA && DATA.unit) || 'region';
  if(lang==='es') return unit==='community' ? 'Elija una comunidad autónoma…' : 'Elija una región…';
  if(lang==='it') return unit==='community' ? 'Scelga una comunità autonoma…' : 'Scelga una regione…';
  if(lang==='ja') return (unit||'地域')+'を選択してください…';
  if(lang==='ko') return (unit||'지역')+' 선택…';
  if(lang==='de'){
    const u=(unit||'').toLowerCase();
    if(u==='community'||u.indexOf('gemeinschaft')>=0) return 'Wählen Sie eine autonome Gemeinschaft…';
    if(u==='state'||u==='bundesstaat') return 'Wählen Sie einen Bundesstaat…';
    if(u==='province'||u==='provinz') return 'Wählen Sie eine Provinz…';
    if(u==='prefecture'||u==='präfektur') return 'Wählen Sie eine Präfektur…';
    if(u==='land') return 'Wählen Sie ein Bundesland…';
    if(u==='division'||u==='verwaltungseinheit') return 'Wählen Sie eine Verwaltungseinheit…';
    if(u==='state or territory'||u==='bundesstaat oder territorium') return 'Wählen Sie einen Bundesstaat oder ein Territorium…';
    return 'Wählen Sie eine Region…';
  }
  if(lang==='fr'){
    const u=(unit||'').toLowerCase();
    if(u==='community'||u.indexOf('communaut')>=0) return 'Choisissez une communauté autonome…';
    if(u==='nation') return 'Choisissez une nation…';
    if(u==='state'||u==='état'||u==='etat') return 'Choisissez un État…';
    if(u==='province') return 'Choisissez une province…';
    if(u==='prefecture'||u==='préfecture') return 'Choisissez une préfecture…';
    if(u==='territory'||u==='territoire') return 'Choisissez un territoire…';
    if(u==='state or territory'||u==='état ou territoire'||u==='etat ou territoire') return 'Choisissez un État ou un territoire…';
    return 'Choisissez une région…';
  }
  return 'Choose a ' + unit + '…';
}
function mapPickTitle(){
  const lang=mapLang();
  const unit=(DATA && DATA.unit) || 'region';
  if(lang==='es') return unit==='community' ? 'Seleccione una comunidad autónoma o ciudad' : 'Seleccione una región o ciudad';
  if(lang==='it') return unit==='community' ? 'Selezioni una comunità autonoma o una città' : 'Selezioni una regione o una città';
  if(lang==='fr') return unit==='community' ? 'Choisissez une communauté autonome ou une ville' : 'Choisissez une région ou une ville';
  if(lang==='ja') return (unit||'地域')+'または都市を選択してください';
  if(lang==='ko') return (unit||'지역')+' 또는 도시 선택';
  if(lang==='de') return 'Wählen Sie eine '+(/gemeinschaft/i.test(unit)?'autonome Gemeinschaft':'Region')+' oder eine Stadt';
  return 'Pick a ' + unit + ' or city';
}
function mapClickLead(){
  const lang=mapLang();
  const unit=(DATA && DATA.unit) || 'region';
  if(lang==='es') return 'Haga clic en cualquier región del mapa (or use the list) to open its panel. Plane marks are the airport hubs:';
  if(lang==='it') return 'Faccia clic su una regione qualsiasi della mappa (or use the list) to open its panel. Plane marks are the airport hubs:';
  if(lang==='ja') return '地図上の地域をクリック（または一覧を使用）すると、そのパネルが開きます。飛行機のアイコンは空港のハブを示しています：';
  if(lang==='ko') return '지도에서 지역을 클릭하시면(또는 목록 이용) 해당 패널이 열립니다. 비행기 아이콘은 공항 거점을 나타냅니다:';
  if(lang==='de') return 'Klicken Sie auf eine Region der Karte (oder nutzen Sie die Liste), um ihr Panel zu öffnen. Die Flugzeugsymbole markieren die Flughafen-Drehkreuze:';
  if(lang==='fr') return 'Cliquez sur une région de la carte (ou utilisez la liste) pour ouvrir son panneau. Les pictogrammes d’avion indiquent les aéroports :';
  return 'Click any ' + unit + ' on the map (or use the list) to open its panel. Plane marks are the airport hubs:';
}
function mapJourneyOrder(){
  const lang=mapLang();
  if(lang==='es') return 'Orden del viaje: 1 veterinario + normativa → 2 carretera/tren → 3 avión → 4 hotel → 5 peluquería.';
  if(lang==='it') return 'Ordine del viaggio: 1 veterinario + normative → 2 strada/treno → 3 aereo → 4 hotel → 5 toelettatura.';
  if(lang==='ja') return '旅の順序：1 獣医＋法規 → 2 道路・鉄道 → 3 フライト → 4 ホテル → 5 グルーミング。';
  if(lang==='ko') return '여행 순서: 1 수의 + 규정 → 2 도로·철도 → 3 항공편 → 4 호텔 → 5 미용.';
  if(lang==='de') return 'Reihenfolge der Reise: 1 Tierarzt + Gesetze → 2 Straße/Bahn → 3 Flug → 4 Hotel → 5 Pflege.';
  if(lang==='fr') return 'Ordre du voyage : 1 vétérinaire + réglementation → 2 route/train → 3 avion → 4 hôtel → 5 toilettage.';
  return 'Journey order: 1 vet + laws → 2 road/rail → 3 plane → 4 hotel → 5 grooming.';
}
function mapPanelVetLaws(){
  const lang=mapLang();
  if(lang==='es') return 'Veterinario + normativa';
  if(lang==='it') return 'Veterinario + normative';
  if(lang==='fr') return 'Vétérinaire + réglementation';
  if(lang==='de') return 'Tierarzt + Gesetze';
  if(lang==='ja') return '獣医＋法規';
  if(lang==='ko') return '수의 + 규정';
  return 'Vet + laws';
}
function mapPanelAuthority(){
  const lang=mapLang();
  if(lang==='es') return 'AUTORIDAD';
  if(lang==='it') return 'AUTORITÀ';
  if(lang==='fr') return 'Autorité';
  if(lang==='de') return 'Behörde';
  if(lang==='ja') return '所管当局';
  if(lang==='ko') return '관할 기관';
  return 'Authority';
}
function mapPanelMainCities(){
  const lang=mapLang();
  if(lang==='es') return 'CIUDADES PRINCIPALES';
  if(lang==='it') return 'CITTÀ PRINCIPALI';
  if(lang==='fr') return 'Villes principales';
  if(lang==='de') return 'Wichtigste Städte';
  if(lang==='ja') return '主要都市';
  if(lang==='ko') return '주요 도시';
  return 'Main cities';
}

function mountLabelLegend(){
  const root = $('#country-map') || document.getElementById('country-map');
  const host = root && root.querySelector('.mapcard');
  if(!host || host.querySelector('.lbl-legend')) return;
  const lang = ((document.documentElement.lang||'') + ' ' + (document.documentElement.getAttribute('data-lang')||'')).toLowerCase();
  const loc = mapLang();
  const L = loc==='es'
    ? {r:'Regiones', c:'Ciudades', k:'Capital', a:'Aeropuertos internacionales', aria:'Leyenda de etiquetas'}
    : loc==='it'
    ? {r:'Regioni', c:'Città', k:'Capitale', a:'Aeroporti internazionali', aria:'Legenda etichette'}
    : loc==='fr'
    ? {r:'Régions', c:'Villes', k:'Capitale', a:'Aéroports internationaux', aria:'Légende des libellés'}
    : loc==='de'
    ? {r:'Regionen', c:'Städte', k:'Hauptstadt', a:'Internationale Flughäfen', aria:'Legende der Beschriftungen'}
    : loc==='ja'
    ? {r:'地域', c:'都市', k:'首都', a:'国際空港', aria:'ラベルの凡例'}
    : loc==='ko'
    ? {r:'지역', c:'도시', k:'수도', a:'국제공항', aria:'라벨 범례'}
    : {r:'Regions', c:'Cities', k:'Capital', a:'International airports', aria:'Label colour legend'};
  const box = document.createElement('div');
  box.className = 'lbl-legend';
  box.setAttribute('role','note');
  box.setAttribute('aria-label', L.aria);
  box.innerHTML =
    '<span class="ll-r"><i aria-hidden="true"></i>'+L.r+'</span>'+
    '<span class="ll-c"><i aria-hidden="true"></i>'+L.c+'</span>'+
    '<span class="ll-k"><i aria-hidden="true"></i>'+L.k+'</span>'+
    '<span class="ll-a"><b aria-hidden="true">✈</b>'+L.a+'</span>';
  host.appendChild(box);
}

function buildPortalGrid(){
  const grid = $('#grid'); if(!grid) return;
  grid.innerHTML = ABBRS.map(a => {
    const special = DATA.special && DATA.special[a];
    const hub = (DATA.provHub&&DATA.provHub[a]) || (DATA.stateHub&&DATA.stateHub[a]);
    return `<button type="button" data-a="${a}" class="${special?'rule':''}${hub?' hub':''}"><b>${a}</b><span>${esc(GEO[a].name)}</span>${special?'<em>'+(mapLang()==='fr'?'Alerte':mapLang()==='de'?'Warnung':mapLang()==='ja'?'注意':mapLang()==='ko'?'주의':'Alert')+'</em>':''}${hub?`<em class="hub">${hub}</em>`:''}</button>`;
  }).join('');
  grid.querySelectorAll('button').forEach(b => b.onclick = () => { selectRegion(b.dataset.a); $('#panel').scrollIntoView({behavior:'smooth',block:'nearest'}); });
}

/* ---------- panel content ---------- */
let step = 1, cur = null;
function header(a, title, sub){
  const P = window.PPC_PST ? PPC_PST('map','pst-ph') : '';
  return `<div class="ph theme-map accent-head"><div class="mark">${esc(a)}</div><div><div class="ph-eye">${P}<span>${mapLang()==='fr'?esc('Carte '+DATA.name+' · panneau '+DATA.unit):mapLang()==='de'?esc('Karte '+DATA.name+' · Panel '+DATA.unit):mapLang()==='ja'?esc(DATA.name+'の地図 · '+DATA.unit+'のパネル'):mapLang()==='ko'?esc(DATA.name+' 지도 · '+DATA.unit+' 패널'):esc(DATA.name)+' map · '+esc(DATA.unit)+' panel'}</span></div><h2>${esc(title)}</h2><div class="sub">${sub}</div></div></div>`;
}
function dogsCatsBlock(){
  const d = DATA.dogs||{}, c = DATA.cats||{};
  return `<dl class="kv">
    <dt>${koLang()?'개 — 광견병':'Dogs — rabies'}</dt><dd>${esc(honest(d.rabies_vaccine))}</dd>
    <dt>${koLang()?'개 — 건강증명서 / CVI':'Dogs — health cert / CVI'}</dt><dd>${esc(honest(d.health_certificate_cvi))}</dd>
    <dt>${koLang()?'개 — 마이크로칩':'Dogs — microchip'}</dt><dd>${esc(honest(d.microchip))}</dd>
    <dt>${koLang()?'개 — 허가 / 서류':'Dogs — permit / form'}</dt><dd>${esc(honest(d.import_permit_or_form))}</dd>
    <dt>${koLang()?'고양이 — 광견병':'Cats — rabies'}</dt><dd>${esc(honest(c.rabies_vaccine))}</dd>
    <dt>${koLang()?'고양이 — 건강증명서':'Cats — health cert'}</dt><dd>${esc(honest(c.health_certificate_cvi))}</dd>
  </dl>` +
  ((d.special_notes||[]).map(n=>`<p class="note">${esc(n)}</p>`).join('')) +
  ((c.special_notes||[]).map(n=>`<p class="note">${esc(n)}</p>`).join(''));
}
function breedBlock(a){
  /* EU data uses `breed`; CA/MX use `breeds`. Never claim a US-style "no federal ban". */
  const b = DATA.breed || DATA.breeds || {};
  const eu = /^(UK|FR|DE|IT|ES)$/.test(DATA.country||'');
  const national = eu
    ? (b.national && String(b.national).trim() ? b.national : K('Policy details coming soon'))
    : honest(b.national, K('Policy details coming soon'));
  let s = `<h4>${K('Breed rules')}</h4><p>${esc(national)}</p>`;
  if(eu) return s; /* no inherited US/CA subnational breed claims on EU maps */
  const sub = (b.subnational||[]).filter(x => !a || (x.jurisdiction||'').toLowerCase().includes((GEO[a]?GEO[a].name:'').toLowerCase().split(' ')[0]) || (a==='ON'&&/ontario/i.test(x.jurisdiction)) || (a==='MB'&&/winnipeg/i.test(x.jurisdiction)));
  const list = a ? sub : (b.subnational||[]);
  if(list.length){
    s += list.map(x => `<div class="stubbox alert"><b>${esc(x.jurisdiction)}</b><p>${esc(x.rule)}</p>${x.source?lk('📜',K('Official source'),'',x.source,'off'):''}</div>`).join('');
  } else if(DATA.special && DATA.special[a]){
    const sp = DATA.special[a];
    s += `<div class="stubbox alert"><b>${esc(sp.title)}</b><p>${esc(sp.rule)}</p>${lk('📜',K('Official source'),'',sp.src,'off')}</div>`;
  }
  return s;
}
function hubForRegion(a){
  const code = (DATA.provHub&&DATA.provHub[a]) || (DATA.stateHub&&DATA.stateHub[a]);
  const hubs = [];
  if(code && DATA.hubs[code]) hubs.push(DATA.hubs[code]);
  // Jalisco also has PVR
  if(a==='JAL' && DATA.hubs.PVR) hubs.push(DATA.hubs.PVR);
  return hubs;
}
function vetCard(hub){
  const v = hub && hub.vet;
  if(!v || !v.name) return `<div class="stubbox"><b>${K('Vet:')}</b> Not published on official page — confirm directly. ${hub&&hub.city?esc(hub.city):''}</div>`;
  return `<div class="links">${lk('🩺', v.name, honest(v.note, v.city||''), v.url, v.url?'off':'stub')}</div>`;
}
function lawSection(a){
  const nm = GEO[a]?GEO[a].name:a;
  let s = `<section class="sec" data-sec="1"><h3><span class="n">1</span>${esc(mapPanelVetLaws())}</h3>`;
  if(DATA.entry_note) s += `<p class="disc">${esc(DATA.entry_note)}</p>`;
  /* Authority is body copy (muted), never a gold uppercase h4 — gold is for map selection + short section labels. */
  s += `<h4>${esc(mapPanelAuthority())}</h4>`;
  if(DATA.authority && DATA.authority !== 'Coming soon'){
    s += `<p class="disc">${esc(DATA.authority)}</p>`;
  } else {
    s += `<p class="disc">${K('Coming soon')}</p>`;
  }
  if(DATA.officialUrl){
    const checked = DATA.lastChecked ? (koLang()?DATA.lastChecked+' 확인':'Checked '+DATA.lastChecked) : '';
    s += `<div class="links">${lk('🏛', DATA.name+' official pet-entry page', checked, DATA.officialUrl, 'off')}</div>`;
  }
  s += dogsCatsBlock();
  s += breedBlock(a);
  s += `<h4>${K('Return to the US')}</h4><p>${esc(DATA.returnToUs)}</p>`;
  const hubs = hubForRegion(a);
  if(hubs.length){
    s += `<h4>${koLang()?'인근에서 확인된 동물병원: '+esc(nm):'Verified clinic near '+esc(nm)}</h4>` + hubs.map(vetCard).join('');
  } else {
    s += `<h4>${K('Clinic')}</h4><div class="stubbox">${koLang()?'이 '+DATA.unit+'에 대해 확인된 동물병원이 아직 없습니다 — 현지 면허 수의사에게 확인하십시오.':'No verified clinic listed for this '+DATA.unit+' yet — confirm with a local licensed vet.'}</div>`;
  }
  s += `<p class="disc">${koLang()?'전체 안내: ':'Full reference: '}<a href="${DATA.guideUrl}">${koLang()?esc(DATA.name)+' 반려동물 여행 가이드':esc(DATA.name)+' pet-travel guide'}</a>${koLang()?'. 법률 또는 수의학적 조언이 아닙니다.':'. Not legal or veterinary advice.'}</p></section>`;
  return s;
}
function roadSection(a){
  let s = `<section class="sec" data-sec="2"><h3><span class="n">2</span>${K('Road / rail')}</h3>`;
  if(DATA.rail && DATA.rail.via_rail){
    s += `<h4>VIA Rail</h4><p>${esc(DATA.rail.via_rail.rule)}</p><div class="links">${lk('🚆',koLang()?'VIA Rail: 반려동물 동반 여행':'VIA Rail: travelling with pets','',DATA.rail.via_rail.url,'off')}</div>`;
  }
  if(DATA.rail && DATA.rail.train){
    s += `<h4>${K('Train')}</h4><p>${esc(DATA.rail.train.rule)}</p>`;
    if(DATA.rail.train.url) s += `<div class="links">${lk('🚆',K('Official train pet rules'),'',DATA.rail.train.url,'off')}</div>`;
  }
  if(DATA.rail && DATA.rail.bus){
    s += `<h4>${K('Bus / coach')}</h4><p>${esc(DATA.rail.bus.rule)}</p>`;
    if(DATA.rail.bus.url) s += `<div class="links">${lk('🚌',K('Official bus pet rules'),'',DATA.rail.bus.url,'off')}</div>`;
  }
  if(DATA.rail && DATA.rail.uber_pet){
    s += `<h4>${K('Rides')}</h4><div class="links">${lk('🚗','Uber Pet','',DATA.rail.uber_pet.url,'off')}</div><p>${esc(DATA.rail.uber_pet.rule)}</p>`;
  }
  if(DATA.country==='MX'){
    s += `<h4>${K('Ground transport')}</h4><p>${koLang()?'SENASICA OISA 검사는 공항을 떠나기 전 도착 시 이루어집니다. 차량 호출 서비스의 반려동물 허용 여부는 기사마다 다르므로 앱에서 확인하십시오. 호텔 구역 택시: 예약 시 반려동물 동반 가능 여부를 확인하십시오.':'SENASICA OISA inspection happens on arrival before you leave the airport. Rideshare pet acceptance varies by driver — confirm in the app. Hotel-zone taxis: confirm pets when you book.'}</p>`;
  }
  const hubs = hubForRegion(a);
  hubs.forEach(h => {
    if(h.transit) s += `<h4>${esc(h.city)}${koLang()?' 현지 교통':' local transit'}</h4><p>${esc(h.transit)}</p>`;
  });
  if(!hubs.length) s += `<div class="stubbox">${koLang()?'이 '+DATA.unit+'의 현지 교통 반려동물 규정은 이 지도에 아직 게시되지 않았습니다 — 직접 확인하십시오.':'Local transit pet rules for this '+DATA.unit+' are not published on this map yet — confirm directly.'}</div>`;
  return s + `</section>`;
}
function planeSection(a, apCode){
  let s = `<section class="sec" data-sec="3"><h3><span class="n">3</span>${K('Plane')}</h3>`;
  s += `<p>${koLang()?'반려동물의 기내 또는 화물칸 자리는 항공사에 직접 예약하십시오. 항공편별 반려동물 자리는 제한되어 있습니다.':'Book your pet&rsquo;s in-cabin or cargo spot directly with the airline. Pet space per flight is limited.'}</p>`;
  const hubs = apCode ? [DATA.hubs[apCode]].filter(Boolean) : hubForRegion(a);
  const list = apCode ? AIRPORTS.filter(x=>x.code===apCode) : AIRPORTS.filter(x => (x.province||x.state)===a);
  if(list.length){
    s += `<h4>${K('Airports')}</h4><div class="citylist">${list.map(ap=>`<button type="button" class="apbtn" data-ap="${esc(ap.code)}">${esc(ap.code)} — ${esc(ap.city)}</button>`).join('')}</div>`;
  }
  hubs.forEach(h => {
    s += `<h4>${esc(h.iata)} · ${esc(h.name)}</h4><div class="links">${lk('🛫', h.name+(koLang()?' 공식 사이트':' official site'),'',h.site,'off')}`;
    if(h.relief_url) s += lk('🐾',K('Pet relief areas'), honest(h.relief_note,''), h.relief_url, 'off');
    s += `</div>`;
    if(!h.relief_url && h.relief_note) s += `<div class="stubbox">${esc(h.relief_note)}</div>`;
  });
  if(!hubs.length) s += `<div class="stubbox">${koLang()?'이 '+DATA.unit+'에 대해 확인된 공항 거점이 이 지도에 아직 없습니다.':'No verified airport hub for this '+DATA.unit+' on this map yet.'}</div>`;
  s += `<div class="links">${lk('🧳',koLang()?'항공사 반려동물 규정':'Airline pet policies',koLang()?'기내, 요금, 화물칸':'Cabin, fees, hold','../#compare','off').replace('Official','Site').replace(' target="_blank"','')}</div></section>`;
  return s;
}
function hotelSection(a, qCity){
  let s = `<section class="sec" data-sec="4"><h3><span class="n">4</span>${K('Hotel')}</h3>`;
  if(DATA.hotels && DATA.hotels.chains){
    s += `<h4>${K('Hotel chains')}</h4><div class="links">` +
      DATA.hotels.chains.map(c => lk('🏨', c.chain, c.policy, c.url, 'off')).join('') + `</div>`;
  }
  s += `<p class="disc">${koLang()?'숙박 전에 해당 호텔의 반려동물 요금과 무게 제한을 호텔에 확인하십시오.':'Confirm the property&rsquo;s pet fee and weight limit with the hotel before you stay.'}</p></section>`;
  return s;
}
function groomSection(a){
  let s = `<section class="sec" data-sec="5"><h3><span class="n">5</span>${K('Grooming')}</h3>`;
  if(DATA.groomingNote){
    s += `<p>${esc(DATA.groomingNote.culture_note||'')}</p>`;
    if(DATA.groomingNote.international_docs_warning) s += `<div class="stubbox alert"><b>${K('Vaccine docs:')}</b> ${esc(DATA.groomingNote.international_docs_warning)}</div>`;
  }
  const hubs = hubForRegion(a);
  let any = false;
  hubs.forEach(h => {
    (h.grooming||[]).forEach(g => {
      any = true;
      const bits = [];
      if(g.mobile_hotel) bits.push(K('Mobile / hotel-friendly'));
      if(g.cats) bits.push(K('Cats accepted'));
      if(g.vaccines && g.vaccines.length) bits.push((koLang()?'예방접종: ':'Vaccines: ')+g.vaccines.join('; '));
      if(g.note) bits.push(g.note);
      s += `<div class="links">${lk('✂️', g.name, (bits.join(' · ')||g.city||''), g.url, g.url?'off':'stub')}</div>`;
    });
    if(!(h.grooming||[]).length && h.grooming_q){
      s += `<div class="stubbox">${koLang()?esc(h.city)+'에 대해 확인된 미용실이 아직 없습니다. 검색: ':'No verified salon listed for '+esc(h.city)+' yet. Search: '}<em>${esc(h.grooming_q)}</em>${koLang()?' — 예방접종 서류에 대해서는 미리 전화로 확인하십시오.':' — and call ahead about vaccine papers.'}</div>`;
    }
  });
  if(!hubs.length && !any) s += `<div class="stubbox">${koLang()?'이 '+DATA.unit+'에 대해 확인된 미용실이 이 지도에 아직 없습니다.':'No verified salon for this '+DATA.unit+' on this map yet.'}</div>`;
  s += `<p class="disc">${koLang()?'다음도 참고하십시오: ':'Also see the '}<a href="../grooming/">${K('Grooming directory')}</a>.</p></section>`;
  return s;
}

/* Same steps as usa-map.js hilite(a,key,apCode): city key lights only that city's airports. */
function hilite(a, key, apCode){
  document.querySelectorAll('.st.sel,.lbl.sel,.ct.sel,.ap.sel').forEach(e=>e.classList.remove('sel'));
  document.querySelectorAll('#grid button.sel').forEach(e=>e.classList.remove('sel'));
  if(a){ $('#s-'+a)?.classList.add('sel'); $('#l-'+a)?.classList.add('sel'); document.querySelector(`#grid button[data-a="${a}"]`)?.classList.add('sel'); }
  if(key) document.querySelector(`.ct[data-k="${CSS.escape(key)}"]`)?.classList.add('sel');
  document.querySelectorAll('.ap,.ap-link').forEach(el=>{
    const mine = !a || el.dataset.region===a;
    el.classList.toggle('dim', !!a && !mine);
    const cityHot = !!(key && el.dataset.citykey===key);
    const stateHot = !!a && !key && mine;
    el.classList.toggle('hot', cityHot || stateHot);
  });
  if(apCode) document.querySelector(`.ap[data-code="${CSS.escape(apCode)}"]`)?.classList.add('sel');
  const pick = $('#pick'); if(pick) pick.value = a||'';
  const reset = $('#reset'); if(reset) reset.hidden = !a;
  zoomTo(a);
}

/* ---------- view box: zoomTo (region select on phones) + free zoom/pan (mirrors usa-map.js) ---------- */
const FULL=(CFG.view&&CFG.view.length===4)?CFG.view.slice():[0,0,975,610];
const MAP_W=FULL[2],MAP_H=FULL[3],MAP_X=FULL[0],MAP_Y=FULL[1];
const MAXZ=8,MINW=MAP_W/MAXZ;let vb=FULL.slice(),animId=0;
function clampVB(v){const w=Math.min(MAP_W,Math.max(MINW,v[2])),h=w*MAP_H/MAP_W;
 const cx=v[0]+v[2]/2,cy=v[1]+v[3]/2;let x=cx-w/2,y=cy-h/2;
 x=Math.max(MAP_X,Math.min(MAP_X+MAP_W-w,x));y=Math.max(MAP_Y,Math.min(MAP_Y+MAP_H-h,y));return [x,y,w,h]}

function syncLabelScale(){
  const m=$('#map'); if(!m) return;
  const w=m.getBoundingClientRect().width||MAP_W;
  m.style.setProperty('--map-w-px', Math.max(1,w).toFixed(1));
}
function _box(el){
  const b=el.getBoundingClientRect();
  if(b.width<2||b.height<2||b.bottom<=0||b.right<=0) return null;
  return b;
}
function _overlap(a,b,pad){
  return !(a.right+pad<b.left || a.left-pad>b.right || a.bottom+pad<b.top || a.top-pad>b.bottom);
}
/* Hide secondary labels that collide. Priority (kept first): major airports,
   capitals, large region names, then minor cities, then small region names.
   Secondaries are allowed back when zoom gives them room. */
function _userPerPx(){
  const m=$('#map'); if(!m) return 1;
  const w=m.getBoundingClientRect().width||MAP_W;
  const vb=(m.viewBox&&m.viewBox.baseVal&&m.viewBox.baseVal.width)||MAP_W;
  return vb/w;
}
function _rememberPos(el){
  if(el.dataset.ox==null){
    el.dataset.ox=el.getAttribute('x')||'0';
    el.dataset.oy=el.getAttribute('y')||'0';
    el.dataset.ota=el.getAttribute('text-anchor')||'';
  }
}
function _restorePos(el){
  _rememberPos(el);
  el.setAttribute('x', el.dataset.ox);
  el.setAttribute('y', el.dataset.oy);
  if(el.dataset.ota) el.setAttribute('text-anchor', el.dataset.ota);
  else el.removeAttribute('text-anchor');
}
function _applyPos(el, s){
  el.setAttribute('x', (+s.x).toFixed(1));
  el.setAttribute('y', (+s.y).toFixed(1));
  if(s.anchor) el.setAttribute('text-anchor', s.anchor);
}
function _slotRing(x, y, anchors, maxPx){
  const u=_userPerPx();
  const out=[{x,y,anchor:anchors||null}];
  [16,28,42,58,76].filter(px=>maxPx==null||px<=maxPx).forEach(px=>{
    const d=px*u;
    [[d,0,'start'],[-d,0,'end'],[0,d,anchors],[0,-d,anchors],
     [d,d,'start'],[-d,d,'end'],[d,-d,'start'],[-d,-d,'end']].forEach(p=>{
      out.push({x:x+p[0], y:y+p[1], anchor:p[2]||anchors||null});
    });
  });
  return out;
}
function _overlapArea(a,b,pad){
  const x=Math.max(0, Math.min(a.right,b.right)-Math.max(a.left,b.left)+2*pad);
  const y=Math.max(0, Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+2*pad);
  return (x>0 && y>0) ? x*y : 0;
}
function _scoreSlot(box, placed, pad, it){
  let n=0, area=0;
  for(const p of placed){
    if(it && p.kind==='ap-icon' && p.code && p.code===it.code) continue;
    const a=_overlapArea(box,p.box,pad);
    if(a){ n++; area+=a; }
  }
  return {n, area};
}
function _airportRank(code){
  const R={ATL:0,LAX:1,ORD:2,DFW:3,DEN:4,JFK:5,SFO:6,LAS:7,SEA:8,MIA:9,CLT:10,PHX:11,EWR:12,MCO:13,IAH:14,BOS:15,MSP:16,DTW:17,FLL:18,PHL:19,LGA:20,BWI:21,DCA:22,IAD:23,SLC:24,SAN:25,TPA:26,PDX:27,HNL:28,
    LHR:0,LGW:1,MAN:2,STN:3,LTN:4,BHX:5,EDI:6,BRS:7,
    CDG:0,ORY:1,NCE:2,MRS:3,LYS:4,BSL:5,TLS:6,NTE:7,BVA:8,BOD:9,
    FRA:0,MUC:1,BER:2,DUS:3,HAM:4,CGN:5,STR:6,
    ICN:0,GMP:1,PUS:2,CJU:3,
    HND:0,NRT:1,KIX:2,ITM:3,FUK:4,CTS:5,NGO:6,OKA:7,
    FCO:0,MXP:1,BGY:2,VCE:3,NAP:4,CTA:5,BLQ:6,LIN:7,CIA:8,PMO:9,
    MAD:0,BCN:1,PMI:2,AGP:3,ALC:4,LPA:5,TFS:6,VLC:7,SVQ:8,BIO:9};
  const n=R[(code||'').toUpperCase()];
  return (n==null)?25:n;
}
function resolveLabelOverlaps(){
  if(window.PPC_LABEL_PLAN) return;
  const m=$('#map'); if(!m) return;
  const _cc0=(typeof DATA!=='undefined' && DATA.country)||'';
  if(/^(FR|UK|DE|IT|ES|JP|KR|PH)$/.test(_cc0)){
    m.querySelectorAll('#g-lb text.lbl').forEach(t=>{
      const ts=t.querySelectorAll('tspan');
      if(!ts.length) return;
      t.textContent=[...ts].map(s=>(s.textContent||'').trim()).filter(Boolean).join(' ');
    });
  }
  m.querySelectorAll('#g-lb line.lbl-lead[data-temp="1"]').forEach(n=>n.remove());
  m.querySelectorAll('.lbl-crowd,.ct-crowd,.ct-label-crowd,.ap-crowd,.ap-name-crowd,.ap-code-crowd').forEach(n=>n.classList.remove('lbl-crowd','ct-crowd','ct-label-crowd','ap-crowd','ap-name-crowd','ap-code-crowd'));
  const vis=el=>{
    const cs=getComputedStyle(el);
    if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return null;
    const b=el.getBoundingClientRect();
    return (b.width>2 && b.height>2) ? b : null;
  };
  const mapBox=m.getBoundingClientRect();
  const inMap=box=>!(box.right<mapBox.left+4 || box.left>mapBox.right-4 || box.bottom<mapBox.top+4 || box.top>mapBox.bottom-4);
  const inMapFull=box=>box.left>=mapBox.left+1 && box.right<=mapBox.right-1 && box.top>=mapBox.top+1 && box.bottom<=mapBox.bottom-1;
  const screenToSvg=(x,y)=>{
    const v=(typeof vb!=='undefined' && vb && vb.length===4)?vb:[0,0,975,610];
    return [v[0]+(x-mapBox.left)*v[2]/mapBox.width, v[1]+(y-mapBox.top)*v[3]/mapBox.height];
  };
  const insetBoxes=()=>{
    const boxes=[];
    if(typeof GEO==='undefined'||!GEO) return boxes;
    const keys=(typeof ABBRS!=='undefined'&&ABBRS)?ABBRS:Object.keys(GEO);
    for(const a of keys){
      const g=GEO[a]; if(!g||!g.inset) continue;
      if(g.insetBox&&g.insetBox.length===4){ boxes.push(g.insetBox); continue; }
      const p=document.getElementById('s-'+a);
      if(p&&p.getBBox){ try{ const b=p.getBBox(); boxes.push([b.x,b.y,b.width,b.height]); }catch(_){ } }
    }
    return boxes;
  };
  const underInset=box=>{
    const insets=insetBoxes(); if(!insets.length) return false;
    const p1=screenToSvg(box.left,box.top), p2=screenToSvg(box.right,box.bottom);
    for(const [x,y,w,h] of insets){
      if(p1[1]>=y+h-2 && !(p2[0]<x-8 || p1[0]>x+w+8)) return true;
    }
    return false;
  };
  const full=(typeof isFull==='function')?isFull():true;
  const nCap=m.querySelectorAll('#g-ct .ct.cap').length;
  const nMaj=m.querySelectorAll('#g-ap .ap.ap-major').length;
  const nAp=[...m.querySelectorAll('#g-ap .ap')].filter(g=>getComputedStyle(g).display!=='none').length;
  const cc=(typeof DATA!=='undefined' && DATA.country)||(document.getElementById('usa-map')&&'US')||'';
  /* Marc 09:03 KST: at 390, crowded maps keep capitals + major airports; region names wait for zoom. */
  const crowdedMobile=full && mapBox.width<500 && (/^(FR|UK|DE|US|IT|ES|JP|KR|PH)$/.test(cc));
  const items=[];
  m.querySelectorAll('#g-lb text.lbl').forEach(t=>{
    _restorePos(t);
    const id=(t.id||'').replace(/^l-/,'');
    const path=document.getElementById('s-'+id);
    let area=0;
    if(path && path.getBBox){ try{ const bb=path.getBBox(); area=bb.width*bb.height; }catch(_){ } }
    const lead=m.querySelector('#g-lb line.lbl-lead[data-a="'+id+'"]');
    if(lead && lead.dataset.ox2==null){ lead.dataset.ox2=lead.getAttribute('x2')||''; lead.dataset.oy2=lead.getAttribute('y2')||''; lead.dataset.ox1=lead.getAttribute('x1')||''; lead.dataset.oy1=lead.getAttribute('y1')||''; }
    if(lead && lead.dataset.ox2!=null){ lead.setAttribute('x2', lead.dataset.ox2); lead.setAttribute('y2', lead.dataset.oy2); }
    const c=(typeof GEO!=='undefined' && GEO[id] && GEO[id].c) ? GEO[id].c : null;
    const group=t.classList.contains('lbl-group');
    items.push({el:t, pri: group?(crowdedMobile?36:26): area>12000?34: area>5000?40:48, kind:'region', hide:'lbl-crowd', id, path, lead, keep:false, c,
      defer:crowdedMobile && !group,
      orig:{x:+(t.dataset.ox), y:+(t.dataset.oy), anchor:t.dataset.ota||t.getAttribute('text-anchor')||'middle'}});
  });
  const tight=/^(IT|ES)$/.test(cc);
  const compact=/^(FR|UK|DE|IT|ES|JP|KR|PH)$/.test(cc);
  const jpkr=/^(JP|KR|PH)$/.test(cc);
  function pushCity(t,g){
    if(!t) return;
    _restorePos(t);
    const cap=t.classList.contains('is-cap') || !!(g && g.classList.contains('cap'));
    const major=t.classList.contains('is-major') || !!(g && g.classList.contains('major'));
    const pin=t.getAttribute('data-pin')==='1';
    items.push({el:t, pri: pin?5: cap?(tight?8:20): major?24:54, kind: cap?'cap':'city', hide: (tight||compact)?'ct-label-crowd':'ct-crowd', hideEl: (tight||compact)?t:g, keep:false, pin, labelOnlyHide:tight||compact, defer:crowdedMobile && !cap && !major && !pin,
      orig:{x:+(t.dataset.ox), y:+(t.dataset.oy), anchor:t.dataset.ota||t.getAttribute('text-anchor')||'start'}});
  }
  m.querySelectorAll('#g-ct .ct').forEach(g=>pushCity(g.querySelector('text'), g));
  m.querySelectorAll('#g-lb text.ct-label').forEach(t=>{
    const key=t.dataset.owner||'';
    const g=key?m.querySelector('#g-ct .ct[data-k="'+key.replace(/"/g,'')+'"]'):null;
    pushCity(t,g);
  });
  function pushAirportText(codeEl, name, g, code, major){
    if(codeEl){
      _restorePos(codeEl);
      const apPin=codeEl.getAttribute('data-pin')==='1';
      items.push({el:codeEl, pri: apPin?5: 10+_airportRank(code)*0.4, kind: major?'ap-major':'ap-code', hide:'ap-code-crowd', keep:false, pin:apPin, code,
        orig:{x:+(codeEl.dataset.ox), y:+(codeEl.dataset.oy), anchor:codeEl.dataset.ota||codeEl.getAttribute('text-anchor')||'middle'}});
    }
    if(name){
      _restorePos(name);
      items.push({el:name, pri:90, kind:'ap-name', hide:'ap-name-crowd', keep:false, nameOnly:true, code,
        orig:{x:+(name.dataset.ox), y:+(name.dataset.oy), anchor:name.dataset.ota||name.getAttribute('text-anchor')||'middle'}});
    }
  }
  m.querySelectorAll('#g-ap .ap').forEach(g=>{
    if(getComputedStyle(g).display==='none') return;
    const major=g.classList.contains('ap-major') || !!document.getElementById('usa-map');
    const codeEl=g.querySelector('text.map-label, text:not(.map-name)');
    const name=g.querySelector('text.map-name');
    const code=(g.getAttribute('data-code')||(codeEl&&codeEl.textContent)||'').trim();
    pushAirportText(codeEl, name, g, code, major);
  });
  const grouped={};
  m.querySelectorAll('#g-lb text.ap-label').forEach(t=>{
    const code=(t.dataset.owner||(t.textContent||'').trim());
    const g=code?m.querySelector('#g-ap .ap[data-code="'+code.replace(/"/g,'')+'"]'):null;
    if(g && getComputedStyle(g).display==='none') return;
    if(!grouped[code]) grouped[code]={g, code, major: !!(g && (g.classList.contains('ap-major') || document.getElementById('usa-map')))};
    if(t.classList.contains('map-name')) grouped[code].name=t;
    else grouped[code].codeEl=t;
  });
  Object.values(grouped).forEach(o=>pushAirportText(o.codeEl, o.name, o.g, o.code, o.major));
  function hideItem(it){
    it._hidden=true;
    _applyPos(it.el, it.orig);
    if(it.lead){
      if(it.lead.dataset.ox2!=null){ it.lead.setAttribute('x2', it.lead.dataset.ox2); it.lead.setAttribute('y2', it.lead.dataset.oy2); }
      it.lead.classList.add('lbl-crowd');
    }
    if((it.kind==='cap'||it.kind==='city') && !it.labelOnlyHide){
      const g=it.hideEl||it.el.closest&&it.el.closest('.ct')||it.el;
      g.classList.add('ct-crowd');
    } else {
      (it.hideEl||it.el).classList.add(it.hide||'lbl-crowd');
    }
  }
  function tryPlace(it, slots, placed, opts){
    opts=opts||{};
    let best=null;
    for(const s of slots){
      _applyPos(it.el, {x:s.x, y:s.y, anchor:s.anchor||it.orig.anchor});
      const box=vis(it.el);
      if(!box) continue;
      if(opts.requireInMap && !inMap(box)) continue;
      if(opts.requireInMapFull && !inMapFull(box)) continue;
      if(opts.noUnderInset && underInset(box)) continue;
      if(it.kind==='region'){
        const isOrig=Math.abs(s.x-it.orig.x)<0.2 && Math.abs(s.y-it.orig.y)<0.2;
        if(!isOrig){
          const c=it.c||[it.orig.x,it.orig.y];
          const maxU=(tight?96:52)*_userPerPx();
          const dx=s.x-c[0], dy=s.y-c[1];
          if(dx*dx+dy*dy>maxU*maxU) continue;
        }
      }
      if(opts.requireInPath && it.path && it.path.isPointInFill){
        try{
          const svg=it.path.ownerSVGElement;
          const p=svg.createSVGPoint(); p.x=s.x; p.y=s.y;
          if(!it.path.isPointInFill(p) && (s.x!==it.orig.x || s.y!==it.orig.y)) continue;
        }catch(_){ }
      }
      const sc=_scoreSlot(box, placed, 4, it);
      if(sc.n===0){ return {s, box, sc}; }
      if(!best || sc.n<best.sc.n || (sc.n===best.sc.n && sc.area<best.sc.area)){
        best={s, box, sc};
      }
    }
    return best;
  }
  const placed=[];
  m.querySelectorAll('#g-ap .ap').forEach(g=>{
    if(getComputedStyle(g).display==='none') return;
    const mark=g.querySelector('.ap-mark')||g.querySelector('.pad');
    if(!mark) return;
    const box=vis(mark);
    if(!box) return;
    const pad=jpkr?4:(compact?2:0);
    const ib=pad?{left:box.left-pad,right:box.right+pad,top:box.top-pad,bottom:box.bottom+pad}:box;
    placed.push({box:ib, pri:-5, keep:true, kind:'ap-icon', code:(g.getAttribute('data-code')||'').trim()});
  });
  if(compact){
    m.querySelectorAll('#g-ct .ct').forEach(g=>{
      if(getComputedStyle(g).display==='none' || g.classList.contains('ct-crowd')) return;
      const mark=g.querySelector('circle.ring')||g.querySelector('circle');
      if(!mark) return;
      const box=vis(mark);
      if(!box) return;
      const pad=jpkr?4:2;
      placed.push({box:{left:box.left-pad,right:box.right+pad,top:box.top-pad,bottom:box.bottom+pad}, pri:-6, keep:true, kind:'ct-mark'});
    });
  }
  items.sort((a,b)=>a.pri-b.pri);
  for(const it of items){
    if(it.defer){ hideItem(it); continue; }
    if(it.kind==='ap-name'){
      const code=it.el.parentNode && it.el.parentNode.querySelector('text.map-label, text:not(.map-name)');
      if(code){
        const u=_userPerPx();
        it.orig={x:+(code.getAttribute('x')||it.orig.x), y:+(code.getAttribute('y')||it.orig.y)+14*u, anchor:code.getAttribute('text-anchor')||it.orig.anchor};
      }
      /* Subtitle only in its natural place under the code, otherwise just the IATA. */
      _applyPos(it.el, it.orig);
      const box=vis(it.el);
      const sc=box?_scoreSlot(box, placed, 4, it):{n:1,area:1};
      if(box && ((compact||tight)?(inMapFull(box)&&!underInset(box)):inMap(box)) && sc.n===0){ it.box=box; placed.push(it); }
      else hideItem(it);
      continue;
    }
    if(it.pin){
      _applyPos(it.el, it.orig);
      const box=vis(it.el);
      const fully=box && inMapFull(box) && !underInset(box);
      const sc=box?_scoreSlot(box, placed, 4, it):{n:1,area:1};
      if(box && fully && sc.n===0){ it.box=box; placed.push(it); continue; }
    }
    const maxPx = (tight||compact)
      ? (it.kind==='region'?76 : it.kind==='cap'?48 : (it.kind==='city'||it.kind==='ap-major'||it.kind==='ap-code')?36 : 24)
      : (it.kind==='region'?48:76);
    const slots=_slotRing(it.orig.x, it.orig.y, it.orig.anchor, maxPx);
    const requireInPath=(it.kind==='region' && it.path && (!it.lead || tight));
    const found=tryPlace(it, slots, placed, {requireInPath, requireInMap:true, requireInMapFull:compact||!!it.pin, noUnderInset:compact||!!it.pin});
    if(found && found.sc.n===0){
      _applyPos(it.el, {x:found.s.x, y:found.s.y, anchor:found.s.anchor||it.orig.anchor});
      if(it.lead){ it.lead.setAttribute('x2', (+found.s.x).toFixed(1)); it.lead.setAttribute('y2', (+found.s.y).toFixed(1)); }
      it.box=found.box;
      placed.push(it);
    } else {
      hideItem(it);
    }
  }
  /* Rescue hidden region names on zoom (or on a desktop full view) with a short nearby leader. */
  if(!crowdedMobile){
    items.filter(it=>it.kind==='region' && it._hidden).forEach(it=>{
      const stayInside=tight||compact;
      const slots=_slotRing(it.orig.x, it.orig.y, it.orig.anchor, stayInside?24:48);
      const found=tryPlace(it, slots, placed, {requireInMap:true, requireInMapFull:stayInside, noUnderInset:stayInside, requireInPath:stayInside});
      if(found && found.sc.n===0){
        it.el.classList.remove('lbl-crowd');
        it._hidden=false;
        _applyPos(it.el, {x:found.s.x, y:found.s.y, anchor:found.s.anchor||it.orig.anchor});
        let lead=it.lead;
        const c=it.c||[it.orig.x, it.orig.y];
        if(stayInside){
          /* IT/ES: region names stay inside the shape or remain hidden. */
        } else if(!lead){
          lead=el('line',{class:'lbl-lead', x1:c[0], y1:c[1], x2:found.s.x, y2:found.s.y, 'data-a':it.id, 'data-temp':'1'});
          const gl=$('#g-lb'); if(gl) gl.insertBefore(lead, it.el);
          it.lead=lead;
        } else {
          lead.classList.remove('lbl-crowd');
          lead.setAttribute('x2', (+found.s.x).toFixed(1));
          lead.setAttribute('y2', (+found.s.y).toFixed(1));
        }
        it.box=found.box;
        placed.push(it);
      }
    });
  }
  /* Final sweep: no on-map overlaps. Drop the more disposable of each colliding pair. */
  const pad=4;
  let changed=true;
  while(changed){
    changed=false;
    const live=placed.filter(p=>p.box && !p._hidden);
    for(let i=0;i<live.length;i++){
      for(let j=i+1;j<live.length;j++){
        const a=live[i], b=live[j];
        if(!inMap(a.box) || !inMap(b.box)) continue;
        if(a.kind==='ap-icon' && b.kind==='ap-icon') continue;
        if((a.kind==='ap-icon' && a.code && a.code===b.code) || (b.kind==='ap-icon' && b.code && b.code===a.code)) continue;
        if(!_overlap(a.box,b.box,pad)) continue;
        const drop=(a.keep&&!b.keep)?b:(b.keep&&!a.keep)?a:(a.pri>=b.pri?a:b);
        if(!drop || drop.keep || drop.kind==='ap-icon' || !drop.el) continue;
        hideItem(drop);
        const ix=placed.indexOf(drop);
        if(ix>=0) placed.splice(ix,1);
        changed=true;
        break;
      }
      if(changed) break;
    }
  }
}
/* FR/ES/IT/JP/KR: paint every label in one top layer (g-lb moved after land,
   markers and borders) so type is never hidden by a later region's fill. */
function hoistMapLabels(){
  const cc=(typeof DATA!=='undefined' && DATA.country)||'';
  if(!/^(JP|KR|IT|ES|FR|CA|MX|PH)$/.test(cc)) return;
  const svg=$('#map'); if(!svg) return;
  const top=$('#g-lb'); if(!top) return;
  svg.appendChild(top);
  const gc=$('#g-ct');
  if(gc){
    gc.querySelectorAll('.ct text').forEach(t=>{
      const g=t.closest('.ct');
      t.dataset.kind=(g && g.classList.contains('cap'))?'capital':'city';
      t.classList.add('ct-label');
      if(g){
        if(g.classList.contains('cap')) t.classList.add('is-cap');
        if(g.classList.contains('major')) t.classList.add('is-major');
        t.dataset.owner=g.getAttribute('data-k')||'';
        if(!t.dataset.clickBound){
          t.dataset.clickBound='1';
          t.addEventListener('click', ev=>{ ev.stopPropagation(); g.dispatchEvent(new MouseEvent('click',{bubbles:true})); });
        }
      }
      top.appendChild(t);
    });
  }
  const ga=$('#g-ap');
  if(ga){
    ga.querySelectorAll('.ap text').forEach(t=>{
      const g=t.closest('.ap');
      if(!t.dataset.hoisted){
        let ox=0, oy=0;
        if(g){
          const tr=g.getAttribute('transform')||'';
          const m=/translate\(\s*([-+\d.eE]+)\s*[,\s]\s*([-+\d.eE]+)/.exec(tr);
          if(m){ ox=+m[1]; oy=+m[2]; }
        }
        const nx=+(t.getAttribute('x')||0)+ox;
        const ny=+(t.getAttribute('y')||0)+oy;
        t.setAttribute('x', nx);
        t.setAttribute('y', ny);
        t.querySelectorAll('tspan').forEach(ts=>ts.setAttribute('x', nx));
        if(t.dataset.ox!=null){
          t.dataset.ox=String(+t.dataset.ox+ox);
          t.dataset.oy=String(+t.dataset.oy+oy);
        }
        t.dataset.hoisted='1';
      }
      t.dataset.kind='airport';
      t.classList.add('ap-label');
      if(g && g.classList.contains('ap-zoomonly')) t.classList.add('ap-zoomonly');
      if(g){
        t.dataset.owner=g.getAttribute('data-code')||'';
        if(!t.dataset.clickBound){
          t.dataset.clickBound='1';
          t.addEventListener('click', ev=>{ ev.stopPropagation(); g.dispatchEvent(new MouseEvent('click',{bubbles:true})); });
        }
      }
      top.appendChild(t);
    });
  }
}
let _lblRaf=0;
function refreshLabels(){
  syncLabelScale();
  if(_lblRaf) cancelAnimationFrame(_lblRaf);
  _lblRaf=requestAnimationFrame(function(){
    _lblRaf=requestAnimationFrame(function(){
      _lblRaf=0;
      syncLabelScale();
      hoistMapLabels();
      resolveLabelOverlaps();
      if(typeof CFG.afterLabels==='function') CFG.afterLabels();
    });
  });
}

function applyViewBox(v){vb=v.slice();const m=$('#map');if(!m)return;
 const k=vb[2]/MAP_W;m.setAttribute('viewBox',vb.map(n=>+n.toFixed(2)).join(' '));m.style.setProperty('--k',k.toFixed(3));m.style.setProperty('--kt',Math.sqrt(k).toFixed(3));
 m.querySelectorAll('#g-ap .ap .ap-mark').forEach(g=>{g.setAttribute('transform',k>0.999?'':'scale('+k.toFixed(4)+')');});
 syncZoomUI()}
function isFull(){return vb[2]>=MAP_W-0.5}
function syncZoomUI(){const m=$('#map');if(!m)return;const full=isFull();m.classList.toggle('is-zoomed',!full);
 m.querySelectorAll('#g-ap .ap.ap-zoomonly').forEach(g=>g.setAttribute('tabindex', full?'-1':'0'));
 const zi=$('#zin'),zo=$('#zout'),zr=$('#zreset');
 if(zi)zi.disabled=vb[2]<=MINW+0.5;if(zo)zo.disabled=full;if(zr)zr.disabled=full;
 refreshLabels()}
function stopAnim(){if(animId){cancelAnimationFrame(animId);animId=0}}
function animateTo(t,ms){stopAnim();t=clampVB(t);const f=vb.slice(),t0=performance.now();ms=ms||350;
 (function an(n){const k=Math.min(1,(n-t0)/ms),e=k*(2-k);applyViewBox(f.map((v,i)=>v+(t[i]-v)*e));animId=k<1?requestAnimationFrame(an):0})(t0)}
/* Phones (<=900): zoom into the selected region. Desktop keeps free-zoom unless clearing selection. */
function zoomTo(a){let t=null;
 if(a&&innerWidth<=900){const node=$('#s-'+a);if(node){const b=node.getBBox();const w=Math.max(b.width*1.5,220),h=Math.max(b.height*1.5,150);const sc=Math.max(w/MAP_W,h/MAP_H);const W=MAP_W*sc,H=MAP_H*sc;t=[b.x+b.width/2-W/2,b.y+b.height/2-H/2,W,H];}}
 else if(!cur)t=FULL;
 if(t)animateTo(t,350)}
function zoomAt(px,py,f,ms){const w=Math.min(MAP_W,Math.max(MINW,vb[2]/f)),s=w/vb[2];
 const t=[px-(px-vb[0])*s,py-(py-vb[1])*s,w,w*MAP_H/MAP_W];if(ms)animateTo(t,ms);else{stopAnim();applyViewBox(clampVB(t))}}

function render(html){
  const p=$('#panel'); p.innerHTML=html; p.scrollTop=0; applyStep(false);
  p.querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>selectCity(b.dataset.s,b.dataset.city));
  p.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>selectRegion(b.dataset.state));
  p.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>selectAirport(b.dataset.ap));
  if(innerWidth<=900&&cur)p.scrollIntoView({behavior:'smooth',block:'start'});
}
function applyStep(scroll){
  document.querySelectorAll('#steps button').forEach(b=>b.setAttribute('aria-pressed', String(+b.dataset.step===step)));
  const secs=document.querySelectorAll('#panel .sec');
  secs.forEach(s=>{
    s.classList.toggle('focus', +s.dataset.sec===step);
    s.classList.toggle('active', +s.dataset.sec===step);
  });
  if(scroll){
    const t=document.querySelector(`#panel .sec[data-sec="${step}"]`);
    if(t){
      const p=$('#panel');
      if(innerWidth>900 && p){
        p.scrollTo({top:p.scrollTop+t.getBoundingClientRect().top-p.getBoundingClientRect().top-6,behavior:'smooth'});
      } else {
        t.scrollIntoView({behavior:'smooth',block:'start'});
      }
    }
  }
}
/* ---------- selections: same flow as usa-map.js (state → city → airport, hash, crumbs) ---------- */
function setHash(a,n){
  const h=n?a+'/'+encodeURIComponent(n):a;
  if(decodeURIComponent(location.hash.replace(/^#/,''))!==(n?a+'/'+n:a)) history.replaceState(null,'','#'+h);
}
function airportsFor(a, city){ return AIRPORTS.filter(ap => (ap.province||ap.state)===a && (!city || ap.city===city)); }
function airportChips(list, heading){
  if(!list.length) return '';
  return `<h4 class="hd">${esc(heading)}</h4><div class="citylist">${list.map(ap=>`<button type="button" class="apbtn" data-ap="${esc(ap.code)}" aria-label="${esc(ap.code)}, ${esc(ap.city)}">${esc(ap.code)} — ${esc(ap.city)}</button>`).join('')}</div>`;
}
function cityButtons(a){
  const list = GEO[a].cities||[];
  if(!list.length) return '';
  return `<h4 class="hd">${esc(mapPanelMainCities())}</h4><div class="citylist">${list.map(c=>`<button type="button" data-s="${a}" data-city="${esc(c.n)}" class="${c.sample?'sample':''}">${esc(c.n)}${c.cap?' (capital)':''}</button>`).join('')}</div>`;
}
function selectRegion(a){
    document.querySelectorAll('#g-st path.st:focus, #g-st path.st:focus-visible').forEach(function(el){ try{el.blur()}catch(_){ } });
cur={a}; hilite(a); setHash(a);
  const s=GEO[a];
  const hubs=hubForRegion(a);
  const hubNote = hubs.length ? ` · hub ${hubs.map(h=>h.iata).join(', ')}` : '';
  render(header(a, s.name, `${a} · ${DATA.unit}${hubNote}`) + cityButtons(a) +
    lawSection(a)+roadSection(a)+planeSection(a)+hotelSection(a)+groomSection(a));
}
function selectCity(a, n){
  const st=GEO[a]; if(!st) return;
  const key=a+'|'+n; cur={a,n}; hilite(a,key); setHash(a,n);
  const crumbs=`<p class="crumbs"><button type="button" data-state="${a}">← ${esc(st.name)}</button> · ${esc(n)}</p>`;
  const aps=airportsFor(a,n);
  const hub=aps.map(ap=>DATA.hubs[ap.code]).find(h=>h&&h.hotel_q);
  render(crumbs+header(a, n, `${esc(st.name)} · ${koLang()?'도시':'city'}`)+airportChips(aps, (koLang()?n+' 운항 공항':'Airports serving '+n))+
    lawSection(a)+roadSection(a)+planeSection(a)+hotelSection(a, hub?hub.hotel_q:n+', '+st.name)+groomSection(a));
}
function airHead(ap){
  const a=ap.province||ap.state;
  const title=ap.name?`${esc(ap.code)} — ${esc(ap.name)}`:`${esc(ap.code)} — ${esc(ap.city)}`;
  const page=ap.page?`<div class="links" style="margin-top:6px">${lk('🛫', ap.code+' airport page', ap.name||ap.city, ap.page, 'off').replace('Official','Site')}</div>`:'';
  return `<div class="ph"><div class="ap-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path fill="#d9b765" d="${PLANE}"/></svg><b>${esc(ap.code)}</b></div><div><h2>${title}</h2><div class="sub">${esc(ap.city)} · ${esc(GEO[a]?GEO[a].name:a)}</div>${page}</div></div>`;
}
function selectAirport(code){
  const ap = AIRPORTS.find(x=>x.code===code); if(!ap) return;
  const a = ap.province || ap.state;
  step=3;
  cur={a,n:ap.city,ap:code}; hilite(a, a+'|'+ap.city, code); setHash(a, code);
  const st=GEO[a];
  const crumbs=`<p class="crumbs"><button type="button" data-state="${a}">← ${esc(st.name)}</button> · <button type="button" data-s="${a}" data-city="${esc(ap.city)}">${esc(ap.city)}</button> · ${esc(code)}</p>`;
  const hub=DATA.hubs[code];
  render(crumbs+airHead(ap)+
    `<div class="btnrow" style="margin:0 0 4px"><button type="button" class="btn" data-s="${a}" data-city="${esc(ap.city)}">City panel: ${esc(ap.city)}</button></div>`+
    lawSection(a)+roadSection(a)+planeSection(a, code)+hotelSection(a, hub&&hub.hotel_q)+groomSection(a));
  applyStep(true);
}
/* USA showAllStates(): clear selection, zoom, hash and panel. */
function resetAll(){
  cur=null; hilite(null);
  if(location.hash) try{ history.replaceState(null,'',location.pathname+location.search) }catch(_){ location.hash='' }
  empty(); const r=$('#reset'); if(r) r.hidden=true; const pk=$('#pick'); if(pk) pk.value='';
}
/* USA empty(): "Pick a state or city" + city and airport shortcuts. */
function empty(){
  const cities=[]; for(const a of ABBRS) for(const c of (GEO[a].cities||[])) if(c.sample) cities.push([a,c.n]);
  $('#panel').innerHTML=`<div class="empty"><div class="big">${esc(mapPickTitle())}</div><p>${esc(mapClickLead())}</p>`+
    (cities.length?`<div class="citylist">${cities.map(([a,n])=>`<button type="button" class="sample" data-s="${a}" data-city="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:'')+
    `<div class="citylist">${AIRPORTS.map(ap=>`<button type="button" class="apbtn" data-ap="${esc(ap.code)}">${esc(ap.code)} — ${esc(ap.city)}</button>`).join('')}</div><p class="disc">${esc(mapJourneyOrder())}</p></div>`;
  $('#panel').querySelectorAll('[data-city]').forEach(b=>b.onclick=()=>selectCity(b.dataset.s,b.dataset.city));
  $('#panel').querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>selectAirport(b.dataset.ap));
}

/* Default hub region when a journey step is pressed with nothing selected (mirrors USA → NYC). */
function defaultRegion(){
  if(DATA.country==='KR' && GEO['11']) return '11'; /* Seoul */
  if(DATA.country==='JP' && GEO['13']) return '13'; /* Tokyo */
  if(DATA.country==='PH' && GEO['NCR']) return 'NCR'; /* Manila, MNL */
  if(DATA.country==='AU' && GEO['VIC']) return 'VIC'; /* Melbourne PEQ arrival */

  if(DATA.country==='CA') return 'ON';
  if(DATA.country==='MX') return 'CMX';
  if(DATA.country==='UK') return 'ENG';
  if(DATA.country==='FR') return 'IDF';
  if(DATA.country==='DE') return 'BY';
  if(DATA.country==='IT') return 'LAZ';
  if(DATA.country==='ES') return 'MD';
  const hubs = DATA.provHub || DATA.stateHub || {};
  return Object.keys(hubs)[0] || ABBRS[0];
}

/* ---------- steps + free zoom/pan + init ---------- */
function initSteps(){
  document.querySelectorAll('#steps button').forEach(b=>{
    b.addEventListener('click',()=>{
      step=+b.dataset.step;
      /* Same as USA (auto-selects NYC): with nothing selected, open the default hub city, then scroll to the step. */
      if(!cur){ const r=defaultRegion(); const c=(GEO[r].cities||[])[0]; c?selectCity(r,c.n):selectRegion(r); }
      applyStep(true);
    });
  });
  const reset=$('#reset'); if(reset){ reset.classList.remove('ghost'); reset.classList.add('reset-all'); reset.onclick=resetAll; }
  /* USA: Escape clears the selection (capture phase, an open site menu keeps Escape) */
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!cur||e.defaultPrevented) return;
    const sm=document.getElementById('site-menu'); if(sm&&sm.classList.contains('open')) return;
    resetAll();
  },true);
}

/* Free zoom & pan — same UX as usa-map.js (wheel, drag, pinch, sideways pan, +/−/reset). */
function initFreeZoom(){const m=$('#map');if(!m)return;
 let wrap=m.parentNode;if(!wrap.classList.contains('mapwrap')){wrap=document.createElement('div');wrap.className='mapwrap';m.parentNode.insertBefore(wrap,m);wrap.appendChild(m)}
 /* Country-specific empty-space placement: CA Pacific SW, MX Pacific SW (desktop). Mobile: under map. */
 wrap.classList.add('zoom-pos-'+({MX:'mx',CA:'ca',UK:'uk',FR:'fr',DE:'de',KR:'kr',JP:'jp',IT:'it',ES:'es'}[DATA.country]||'ca'));
 if(!$('#zin')){const z=document.createElement('div');z.className='zoom';z.setAttribute('role','group');const _ml=mapLang();const _za=_ml==='fr'?{g:'Zoom de la carte',i:'Zoom avant',o:'Zoom arrière',r:'Réinitialiser la vue'}:_ml==='de'?{g:'Kartenzoom',i:'Vergrößern',o:'Verkleinern',r:'Kartenansicht zurücksetzen'}:_ml==='ja'?{g:'地図のズーム',i:'拡大',o:'縮小',r:'表示をリセット'}:_ml==='ko'?{g:'지도 확대·축소',i:'확대',o:'축소',r:'지도 보기 초기화'}:{g:'Map zoom',i:'Zoom in',o:'Zoom out',r:'Reset map view'};z.setAttribute('aria-label',_za.g);
  z.innerHTML='<button type="button" id="zin" aria-label="'+_za.i+'" title="'+_za.i+'">+</button><button type="button" id="zout" aria-label="'+_za.o+'" title="'+_za.o+'">&minus;</button><button type="button" id="zreset" aria-label="'+_za.r+'" title="'+_za.r+'">&#8634;</button>';
  wrap.appendChild(z)}
 const ctr=()=>[vb[0]+vb[2]/2,vb[1]+vb[3]/2];
 $('#zin').onclick=()=>{const c=ctr();zoomAt(c[0],c[1],1.6,250)};
 $('#zout').onclick=()=>{const c=ctr();zoomAt(c[0],c[1],1/1.6,250)};
 $('#zreset').onclick=()=>animateTo(FULL,300);
 const note=document.querySelector('#country-map .mapnote');
 if(note&&!note.querySelector('.mhint')){note.insertAdjacentHTML('afterbegin', mapLang()==='ko'?'<span class="mhint">두 손가락으로 오므리거나 벌려 확대·축소하고, 옆으로 밀어 지도를 이동합니다.</span><span class="dhint">지도 위에서 스크롤하여 확대·축소하고, 드래그하여 이동합니다.</span>':mapLang()==='ja'?'<span class="mhint">2本の指でピンチしてズーム、横にスワイプして地図を移動します。</span><span class="dhint">地図上でスクロールしてズーム、ドラッグして移動します。</span>':mapLang()==='de'?'<span class="mhint">Mit zwei Fingern zoomen, seitlich wischen, um die Karte zu verschieben. </span><span class="dhint">Über der Karte scrollen zum Zoomen, ziehen zum Verschieben. </span>':mapLang()==='fr'?'<span class="mhint">Pincez avec deux doigts pour zoomer, glissez latéralement pour déplacer la carte. </span><span class="dhint">Faites défiler la carte pour zoomer, faites glisser pour la déplacer. </span>':'<span class="mhint">Pinch with two fingers to zoom, swipe sideways to move the map. </span><span class="dhint">Scroll over the map to zoom, drag to move. </span>')}
 syncZoomUI();
 const toSVG=(cx,cy)=>{const r=m.getBoundingClientRect();return [vb[0]+(cx-r.left)*vb[2]/r.width,vb[1]+(cy-r.top)*vb[3]/r.height]};
 const perPx=()=>vb[2]/(m.getBoundingClientRect().width||MAP_W);
 let eatClick=false;
 m.addEventListener('click',e=>{if(eatClick){eatClick=false;e.stopPropagation();e.preventDefault()}},true);
 const armEat=()=>{eatClick=true;setTimeout(()=>{eatClick=false},350)};
 m.addEventListener('wheel',e=>{if(e.deltaY>0&&isFull()&&!(e.ctrlKey||e.metaKey))return;e.preventDefault();
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);const p=toSVG(e.clientX,e.clientY);
  zoomAt(p[0],p[1],Math.exp(-Math.max(-300,Math.min(300,dy))*0.0025))},{passive:false});
 let drag=null;const TH=6;
 m.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.button)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,v:vb.slice(),k:perPx(),on:false}});
 m.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.on){if(Math.hypot(dx,dy)<TH)return;drag.on=true;stopAnim();m.classList.add('is-panning');try{m.setPointerCapture(e.pointerId)}catch(_){}}
  applyViewBox(clampVB([drag.v[0]-dx*drag.k,drag.v[1]-dy*drag.k,drag.v[2],drag.v[3]]))});
 const endDrag=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.on){armEat();m.classList.remove('is-panning');try{m.releasePointerCapture(e.pointerId)}catch(_){}}drag=null};
 m.addEventListener('pointerup',endDrag);m.addEventListener('pointercancel',endDrag);
 let mode=null,T0,c0,P0;
 const mid=(a,b)=>[(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2],dist=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1;
 function pinch(e){const a=e.touches[0],b=e.touches[1],c=mid(a,b);T0=vb.slice();P0={d:dist(a,b),w:toSVG(c[0],c[1])};mode='pinch';stopAnim()}
 function pan(t){T0=vb.slice();c0=[t.clientX,t.clientY];P0={k:perPx()};mode='pan';stopAnim()}
 m.addEventListener('touchstart',e=>{const n=e.touches.length;if(n>=2)pinch(e);else if(n===1){mode='maybe';c0=[e.touches[0].clientX,e.touches[0].clientY]}},{passive:true});
 m.addEventListener('touchmove',e=>{
  if(mode==='pinch'&&e.touches.length>=2){if(!e.cancelable)return;e.preventDefault();
   const a=e.touches[0],b=e.touches[1],c=mid(a,b),r=m.getBoundingClientRect();
   const w=Math.min(MAP_W,Math.max(MINW,T0[2]*P0.d/dist(a,b))),h=w*MAP_H/MAP_W;
   applyViewBox(clampVB([P0.w[0]-(c[0]-r.left)*w/r.width,P0.w[1]-(c[1]-r.top)*h/r.height,w,h]));return}
  if(mode==='maybe'){const t=e.touches[0],dx=t.clientX-c0[0],dy=t.clientY-c0[1];
   if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
   if(Math.abs(dx)>Math.abs(dy)&&e.cancelable)pan(t);else{mode='scroll';return}}
  if(mode==='pan'){if(!e.cancelable)return;e.preventDefault();const t=e.touches[0];
   applyViewBox(clampVB([T0[0]-(t.clientX-c0[0])*P0.k,T0[1]-(t.clientY-c0[1])*P0.k,T0[2],T0[3]]))}},{passive:false});
 const tend=e=>{const n=e.touches.length;if(mode==='pan'||mode==='pinch')armEat();if(n===0)mode=null;else if(n===1&&mode==='pinch')pan(e.touches[0])};
 m.addEventListener('touchend',tend);m.addEventListener('touchcancel',tend);
 /* Click empty SVG chrome → clear selection (same as USA). */
 m.addEventListener('click',e=>{if(cur&&e.target===e.currentTarget)resetAll()});
}

document.documentElement.classList.add('accent-'+ACCENT);
buildSwitcher(); buildMap(); mountCamxLabelLegend(); initSteps(); initFreeZoom(); applyViewBox(FULL); empty();
 window.PPC_mapView={zoomAt:typeof zoomAt==='function'?zoomAt:null, applyViewBox, refreshLabels, isFull};
 (function(){const m=$('#map'); if(!m||typeof ResizeObserver==='undefined'){window.addEventListener('resize',refreshLabels);return;}
  const ro=new ResizeObserver(()=>refreshLabels()); ro.observe(m);})();

// deep links (USA rules): #ON · #ON/Toronto · #QC/YUL · #YYZ
{
  const raw=decodeURIComponent((location.hash||'').replace(/^#/,'').replace(/\+/g,' '));
  const slash=raw.indexOf('/');
  const isAp=c=>AIRPORTS.some(x=>x.code===c);
  if(slash>0){ const a=raw.slice(0,slash), n=raw.slice(slash+1);
    if(isAp(n)) selectAirport(n);
    else if(GEO[a]&&(GEO[a].cities||[]).some(c=>c.n===n)) selectCity(a,n);
    else if(GEO[a]) selectRegion(a);
  } else if(isAp(raw)) selectAirport(raw);
  else if(GEO[raw]) selectRegion(raw);
}
})();
