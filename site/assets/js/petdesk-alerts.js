/* Pet Desk Enterprise · rule-change alerts panel. Shown only to Enterprise (Pro) accounts, and only when the
   server answers `rule-alerts` (until then the existing Desk is left exactly as it is). Reuses the Desk classes. */
(function(){
'use strict';
/* TEMPORARILY HIDDEN (2026-12-07): the panel stays out of the Desk until the journal feed (updates.json) and the validated labels are wired.
   The Desk keeps the existing watch card (validated texts, journal source). To show the panel again set PANEL_HIDDEN=false and bump ?v=. */
var PANEL_HIDDEN=true;
if(PANEL_HIDDEN)return;
var LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
var API=LOCAL?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/';
var PUBKEY='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
var L=document.documentElement.getAttribute('data-desk-lang')||'en';
var I={
en:{h:"Rule-change alerts",lead:"For rules you follow, daily changes appear here: date, what changed, official source.",lead_full:"Choose the airline pet policies and country entry rules you follow. Every day we compare them with the version we saw the day before. When something changes, it appears here with the date, what changed and the official source.",
count:"{n} rules followed",count_new:"{n} new",latest:"Latest changes",none:"No change for the rules you follow yet.",pick:"Choose the rules to follow below.",
air:"Airline pet policies",ctry:"Country entry rules",now:"Now",before:"Before",empty:"not stated",source:"Official source",page:"Our rule page",checked:"checked against the official source on {date}",
newtag:"New",seen:"Mark all as read",save:"Save my rules",saved:"Saved.",err:"Alerts could not be loaded. Please try again later.",
email:"Also email me when a rule I follow changes",email_note:"Sent to the email address of your Enterprise purchase.",email_owner:"Only the license holder can change email alerts.",
start:"A newly chosen rule is compared from the next daily check.",quoted:"Rule wording is quoted as recorded on our English rule pages."},
fr:{h:"Alertes de changement de règles",lead:"Les changements du jour apparaissent ici : date, détail, source officielle.",lead_full:"Choisissez les règles des compagnies pour les animaux et les règles d'entrée des pays que vous suivez. Chaque jour, nous les comparons à la version vue la veille. Quand quelque chose change, le changement s'affiche ici avec la date, ce qui a changé et la source officielle.",
count:"{n} règles suivies",count_new:"{n} à lire",latest:"Derniers changements",none:"Aucun changement pour les règles que vous suivez pour l'instant.",pick:"Choisissez ci-dessous les règles à suivre.",
air:"Règles des compagnies pour les animaux",ctry:"Règles d'entrée des pays",now:"Maintenant",before:"Avant",empty:"non précisé",source:"Source officielle",page:"Notre page sur la règle",checked:"vérifié auprès de la source officielle le {date}",
newtag:"Nouveau",seen:"Tout marquer comme lu",save:"Enregistrer mes règles",saved:"Enregistré.",err:"Impossible de charger les alertes. Réessayez plus tard.",
email:"M'envoyer aussi un e-mail quand une règle suivie change",email_note:"Envoyé à l'adresse e-mail de votre achat Enterprise.",email_owner:"Seul le titulaire de la licence peut modifier les alertes par e-mail.",
start:"Une règle choisie aujourd'hui est comparée dès la prochaine vérification quotidienne.",quoted:"Le texte des règles est cité tel qu'il figure sur nos pages de règles en anglais."},
es:{h:"Alertas de cambios de normas",lead:"Los cambios diarios aparecen aquí, con la fecha, qué cambió y la fuente oficial.",lead_full:"Elija las políticas de mascotas de las aerolíneas y las normas de entrada de los países que sigue. Cada día las comparamos con la versión del día anterior. Cuando algo cambia, aparece aquí con la fecha, qué cambió y la fuente oficial.",
count:"{n} normas seguidas",count_new:"{n} sin leer",latest:"Últimos cambios",none:"Aún no hay cambios en las normas que sigue.",pick:"Elija abajo las normas que quiere seguir.",
air:"Políticas de mascotas de las aerolíneas",ctry:"Normas de entrada de los países",now:"Ahora",before:"Antes",empty:"no indicado",source:"Fuente oficial",page:"Nuestra página de la norma",checked:"comprobado con la fuente oficial el {date}",
newtag:"Nuevo",seen:"Marcar todo como leído",save:"Guardar mis normas",saved:"Guardado.",err:"No se pudieron cargar las alertas. Inténtelo más tarde.",
email:"Enviarme también un correo cuando cambie una norma que sigo",email_note:"Se envía al correo de su compra Enterprise.",email_owner:"Solo el titular de la licencia puede cambiar las alertas por correo.",
start:"Una norma elegida hoy se compara desde la próxima revisión diaria.",quoted:"El texto de las normas se cita tal como figura en nuestras páginas de normas en inglés."},
de:{h:"Benachrichtigungen bei Regeländerungen",lead:"Die Änderungen des Tages erscheinen hier: Datum, Änderung, offizielle Quelle.",lead_full:"Wählen Sie die Haustierregeln der Airlines und die Einreiseregeln der Länder, denen Sie folgen. Jeden Tag vergleichen wir sie mit der Fassung vom Vortag. Wenn sich etwas ändert, erscheint es hier mit Datum, Änderung und offizieller Quelle.",
count:"{n} Regeln gefolgt",count_new:"{n} neu",latest:"Letzte Änderungen",none:"Noch keine Änderung bei den Regeln, denen Sie folgen.",pick:"Wählen Sie unten die Regeln, denen Sie folgen möchten.",
air:"Haustierregeln der Airlines",ctry:"Einreiseregeln der Länder",now:"Jetzt",before:"Vorher",empty:"nicht angegeben",source:"Offizielle Quelle",page:"Unsere Seite zur Regel",checked:"am {date} mit der offiziellen Quelle abgeglichen",
newtag:"Neu",seen:"Alle als gelesen markieren",save:"Meine Regeln speichern",saved:"Gespeichert.",err:"Die Benachrichtigungen konnten nicht geladen werden. Bitte versuchen Sie es später erneut.",
email:"Mir auch eine E-Mail senden, wenn sich eine gefolgte Regel ändert",email_note:"Wird an die E-Mail-Adresse Ihres Enterprise-Kaufs gesendet.",email_owner:"Nur der Lizenzinhaber kann E-Mail-Benachrichtigungen ändern.",
start:"Eine heute gewählte Regel wird ab der nächsten täglichen Prüfung verglichen.",quoted:"Der Wortlaut der Regeln wird so zitiert, wie er auf unseren englischen Regelseiten steht."},
it:{h:"Avvisi di cambio regole",lead:"I cambiamenti del giorno compaiono qui, con la data, il dettaglio e la fonte ufficiale.",lead_full:"Scegli le regole delle compagnie aeree per gli animali e le regole di ingresso dei paesi che segui. Ogni giorno le confrontiamo con la versione del giorno prima. Quando qualcosa cambia, compare qui con la data, cosa è cambiato e la fonte ufficiale.",
count:"{n} regole seguite",count_new:"{n} da leggere",latest:"Ultimi cambiamenti",none:"Ancora nessun cambiamento per le regole che segui.",pick:"Scegli qui sotto le regole da seguire.",
air:"Regole delle compagnie per gli animali",ctry:"Regole di ingresso dei paesi",now:"Ora",before:"Prima",empty:"non indicato",source:"Fonte ufficiale",page:"La nostra pagina sulla regola",checked:"verificato con la fonte ufficiale il {date}",
newtag:"Nuovo",seen:"Segna tutto come letto",save:"Salva le mie regole",saved:"Salvato.",err:"Impossibile caricare gli avvisi. Riprova più tardi.",
email:"Inviami anche un'e-mail quando cambia una regola che seguo",email_note:"Inviata all'indirizzo e-mail del tuo acquisto Enterprise.",email_owner:"Solo il titolare della licenza può modificare gli avvisi via e-mail.",
start:"Una regola scelta oggi viene confrontata dal prossimo controllo giornaliero.",quoted:"Il testo delle regole è citato come compare nelle nostre pagine delle regole in inglese."},
ja:{h:"ルール変更アラート",lead:"ペット規定と入国ルールを選び、毎日の変更を日付・内容・公式情報源で表示します。",lead_full:"フォローする航空会社のペット規定と各国の入国ルールを選んでください。毎日、前日の内容と比較します。変更があると、日付、変更内容、公式情報源とともにここに表示されます。",
count:"{n}件のルールをフォロー中",count_new:"新着{n}件",latest:"最近の変更",none:"フォロー中のルールに変更はまだありません。",pick:"フォローするルールを下から選んでください。",
air:"航空会社のペット規定",ctry:"各国の入国ルール",now:"変更後",before:"変更前",empty:"記載なし",source:"公式情報源",page:"当サイトのルールページ",checked:"{date}に公式情報源で確認",
newtag:"新着",seen:"すべて既読にする",save:"ルールを保存",saved:"保存しました。",err:"アラートを読み込めませんでした。しばらくしてからもう一度お試しください。",
email:"フォロー中のルールが変わったらメールでも知らせる",email_note:"Enterprise 購入時のメールアドレスに送信されます。",email_owner:"メールアラートを変更できるのはライセンス所有者のみです。",
start:"今日選んだルールは、次回の毎日のチェックから比較されます。",quoted:"ルールの文言は、当サイトの英語版ルールページの記載をそのまま引用しています。"},
ko:{h:"규정 변경 알림",lead:"팔로우할 항공사 반려동물 규정과 국가별 입국 규정을 선택하십시오. 매일 전날 확인한 내용과 비교합니다. 변경이 있으면 날짜, 변경 내용, 공식 출처와 함께 여기에 표시됩니다.",
count:"규정 {n}개 팔로우 중",count_new:"새 변경 {n}건",latest:"최근 변경",none:"팔로우 중인 규정에 아직 변경이 없습니다.",pick:"아래에서 팔로우할 규정을 선택하십시오.",
air:"항공사 반려동물 규정",ctry:"국가별 입국 규정",now:"변경 후",before:"변경 전",empty:"명시되지 않음",source:"공식 출처",page:"규정 안내 페이지",checked:"{date} 공식 출처에서 확인",
newtag:"새 변경",seen:"모두 읽음으로 표시",save:"내 규정 저장",saved:"저장되었습니다.",err:"알림을 불러오지 못했습니다. 잠시 후 다시 시도하십시오.",
email:"팔로우 중인 규정이 바뀌면 이메일로도 알려 주십시오",email_note:"Enterprise 구매 시 사용한 이메일 주소로 보냅니다.",email_owner:"이메일 알림은 라이선스 소유자만 변경할 수 있습니다.",
start:"오늘 선택한 규정은 다음 일일 확인부터 비교됩니다.",quoted:"규정 문구는 영어 규정 페이지에 기록된 그대로 인용합니다."}
};
var T=I[L]||I.en;
function t(k,v){var s=T[k]||I.en[k]||k;if(v)Object.keys(v).forEach(function(x){s=s.split('{'+x+'}').join(v[x]);});return s;}
function moreLbl(){return {en:"More details",es:"Más detalles",fr:"Plus de détails",de:"Mehr Details",it:"Altri dettagli",ja:"詳細を表示"}[L]||"More details";}
function leadBlock(){var h='<p class="pd-lead">'+esc(t('lead'))+'</p>';if(T.lead_full)h+='<details class="pd-more"><summary>'+esc(moreLbl())+'</summary><p>'+esc(T.lead_full)+'</p></details>';return h;}
function $(s,r){return (r||document).querySelector(s);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmtDate(iso){try{return new Date(iso+(iso.length===10?'T12:00:00Z':'')).toLocaleDateString(L==='en'?'en-US':L,{year:'numeric',month:'long',day:'numeric'});}catch(e){return iso;}}
function sess(){try{return JSON.parse(localStorage.getItem('petdesk')||'null')||{};}catch(e){return {};}}
function call(action,body){
  var s=sess();body=body||{};body.token=s.token;if(s.key)body.license_key=s.key;body.lang=L;
  var h={'content-type':'application/json'};if(!LOCAL){h.apikey=PUBKEY;h.authorization='Bearer '+PUBKEY;}
  return fetch(API+action,{method:'POST',headers:h,body:JSON.stringify(body)}).then(function(r){return r.json().catch(function(){return {};}).then(function(j){j._status=r.status;return j;});})
    .catch(function(){return {_status:0};});
}
var ROOT=document.documentElement.getAttribute('data-site-root')||'/';
var CAT=null;
function catalog(){
  if(CAT)return Promise.resolve(CAT);
  var g=function(f){return fetch(ROOT+'assets/data/planner/'+f+'.json').then(function(r){return r.json();}).catch(function(){return [];});};
  return Promise.all([g('airlines'),g('countries')]).then(function(x){CAT={air:x[0].map(function(a){return [a.id,a.name];}),ctry:x[1].map(function(c){return [c.id,c.name];})};return CAT;});
}
var card=null,oldCard=null,state=null;
function build(){
  var s=document.createElement('section');s.className='pd-card';s.id='pd-rules-card';s.setAttribute('aria-labelledby','pd-rules-h');
  s.innerHTML='<h2 class="pd-h2" id="pd-rules-h">'+esc(t('h'))+'</h2>'+leadBlock()+
    '<p class="pd-quota" id="pd-rules-count"></p><h3 class="pd-h3">'+esc(t('latest'))+'</h3>'+
    '<ul class="pd-list pd-hits" id="pd-rules-hits"></ul><p class="fine" id="pd-rules-none" hidden></p>'+
    '<p id="pd-rules-seen-row" hidden><button class="btn-pro ghost" type="button" id="pd-rules-seen">'+esc(t('seen'))+'</button></p>'+
    '<h3 class="pd-h3">'+esc(t('air'))+'</h3><div class="pd-chks" id="pd-rules-air"></div>'+
    '<h3 class="pd-h3">'+esc(t('ctry'))+'</h3><div class="pd-chks" id="pd-rules-ctry"></div>'+
    '<div id="pd-rules-email" hidden><label class="pd-chk"><input type="checkbox" id="pd-rules-email-on"> '+esc(t('email'))+'</label><p class="fine" id="pd-rules-email-note"></p></div>'+
    '<p><button class="btn-pro pri" type="button" id="pd-rules-save">'+esc(t('save'))+'</button> <span class="pd-msg ok" id="pd-rules-msg" hidden></span></p>'+
    '<p class="fine">'+esc(t('start'))+(L!=='en'?' '+esc(t('quoted')):'')+'</p>';
  return s;
}
function chks(box,kind,list,tracked){
  box.innerHTML='';list.forEach(function(x){var on=tracked.indexOf(kind+':'+x[0])>=0;var lab=document.createElement('label');lab.className='pd-chk';
    lab.innerHTML='<input type="checkbox" data-kind="'+kind+'" value="'+esc(x[0])+'"'+(on?' checked':'')+'> '+esc(x[1]);box.appendChild(lab);});
}
function item(u){
  var li=document.createElement('li');
  var f=u.fields.map(function(x){return '<div style="margin:.35rem 0 0 .2rem"><b>'+esc(x.label)+'</b><br>'+esc(t('now'))+': '+esc(x.after||t('empty'))+
    '<br><span class="fine" style="display:inline;margin:0">'+esc(t('before'))+': '+esc(x.before||t('empty'))+'</span></div>';}).join('');
  var links=[u.source_url?'<a href="'+esc(u.source_url)+'" rel="noopener" target="_blank">'+esc(t('source'))+'</a>':'',u.page_url?'<a href="'+esc(u.page_url)+'" rel="noopener" target="_blank">'+esc(t('page'))+'</a>':''].filter(Boolean).join(' · ');
  li.innerHTML=(u.new?'<span class="pd-newtag">'+esc(t('newtag'))+'</span>':'')+'<time datetime="'+esc(u.date)+'">'+esc(fmtDate(u.date))+'</time> <b>'+esc(u.name)+'</b>'+f+
    '<div class="fine" style="margin:.35rem 0 0 .2rem">'+links+(u.verified_date?' · '+esc(t('checked',{date:fmtDate(u.verified_date)})):'')+'</div>';
  return li;
}
function paint(j){
  state=j;var tracked=(j.tracks||[]).map(function(x){return x.kind+':'+x.slug;});
  var names=j.names||{};
  $('#pd-rules-count').textContent=t('count',{n:tracked.length})+(j.new_count?' · '+t('count_new',{n:j.new_count}):'');
  var ul=$('#pd-rules-hits');ul.innerHTML='';(j.items||[]).forEach(function(u){ul.appendChild(item(u));});
  var none=$('#pd-rules-none');none.textContent=tracked.length?t('none'):t('pick');none.hidden=!!(j.items||[]).length;
  $('#pd-rules-seen-row').hidden=!j.new_count;
  return catalog().then(function(c){
    chks($('#pd-rules-air'),'airline',c.air,tracked);
    chks($('#pd-rules-ctry'),'country',c.ctry.map(function(x){return [x[0],names[x[0]]||x[1]];}),tracked);
    var em=j.email||{},box=$('#pd-rules-email');box.hidden=!em.available;
    if(em.available){var cb=$('#pd-rules-email-on');cb.checked=!!em.on;cb.disabled=!em.can_edit;$('#pd-rules-email-note').textContent=em.can_edit?t('email_note'):t('email_owner');}
  });
}
function load(mark){return call('rule-alerts',mark?{mark_seen:true}:{});}
function save(){
  var tracks=[].slice.call(card.querySelectorAll('input[data-kind]:checked')).map(function(i){return {kind:i.getAttribute('data-kind'),slug:i.value};});
  var m=$('#pd-rules-msg');m.hidden=true;
  var em=state&&state.email||{},jobs=[call('rule-track',{tracks:tracks})];
  if(em.available&&em.can_edit&&$('#pd-rules-email-on').checked!==!!em.on)jobs.push(call('rule-email',{on:$('#pd-rules-email-on').checked}));
  Promise.all(jobs).then(function(r){var ok=r.every(function(x){return x._status===200;});m.className='pd-msg '+(ok?'ok':'err');m.textContent=ok?t('saved'):t('err');m.hidden=false;
    if(ok)load().then(function(j){if(j._status===200)paint(j);});});
}
function start(){
  if(card)return;
  load().then(function(j){
    if(j._status!==200||card)return; /* server without rule alerts yet: leave the Desk exactly as it is */
    oldCard=$('#pd-watch-h');oldCard=oldCard&&oldCard.closest('section');
    card=build();if(oldCard){oldCard.parentNode.insertBefore(card,oldCard);oldCard.hidden=true;}else $('#pd-app').appendChild(card);
    $('#pd-rules-save').addEventListener('click',save);
    $('#pd-rules-seen').addEventListener('click',function(){load(true).then(function(){load().then(function(k){if(k._status===200)paint(k);});});});
    paint(j);
  });
}
function stop(){if(card){card.remove();card=null;}if(oldCard){oldCard.hidden=false;oldCard=null;}state=null;}
function check(){
  var app=$('#pd-app'),pro=$('#pd-seats-card');if(!app||!pro)return;
  if(!app.hidden&&!pro.hidden)start();else if(app.hidden)stop();
}
function init(){
  var app=$('#pd-app'),pro=$('#pd-seats-card');if(!app||!pro)return;
  var mo=new MutationObserver(check);mo.observe(app,{attributes:true,attributeFilter:['hidden']});mo.observe(pro,{attributes:true,attributeFilter:['hidden']});check();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
