/* PetPolicyCheck Pro (/pro/): billing toggle + Gumroad buttons (2026-12-05).
   ============================== EDIT HERE ==============================
   ENTERPRISE_GUMROAD_URL: PLACEHOLDER — empty until Marc creates the Gumroad product
     "PetPolicyCheck Pro · Enterprise · Agency" (suggested permalink: petdesk-enterprise →
     https://petpolicycheck.gumroad.com/l/petdesk-enterprise). While empty, every Enterprise button keeps
     the « on request by email » mailto (the HTML default, also what visitors without JS get).
   Single plan since 5/12 11:10 (no Starter offer, no Starter button).
   ======================================================================= */
(function(){
'use strict';
var ENTERPRISE_GUMROAD_URL='https://petpolicycheck.gumroad.com/l/petdesk-enterprise';
/* Local preview only (127.0.0.1 / localhost): ?ent_url=…|none switches the state for captures. */
try{if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){var q=new URLSearchParams(location.search);
  if(q.get('ent_url'))ENTERPRISE_GUMROAD_URL=q.get('ent_url')==='none'?'':q.get('ent_url');}}catch(e){}
var bill='mo';
function gum(base,yr){if(!base)return '';var u=base+(base.indexOf('?')<0?'?':'&')+'wanted=true';return yr?u+'&yearly=true':u;}
function apply(){
  var yr=bill==='yr';
  [].forEach.call(document.querySelectorAll('.pe-bill button'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-bill')===bill?'true':'false');});
  [].forEach.call(document.querySelectorAll('.pe-amt'),function(el){el.textContent=el.getAttribute('data-'+bill);});
  [].forEach.call(document.querySelectorAll('.pe-save'),function(el){el.hidden=!yr;});
  if(ENTERPRISE_GUMROAD_URL){
    [].forEach.call(document.querySelectorAll('a.pe-ent-buy'),function(a){a.href=gum(ENTERPRISE_GUMROAD_URL,yr);a.setAttribute('data-gumroad','1');});
    [].forEach.call(document.querySelectorAll('.pe-ent-mail'),function(el){el.hidden=true;});
    [].forEach.call(document.querySelectorAll('.pe-access'),function(el){el.hidden=false;});
  }else{
    [].forEach.call(document.querySelectorAll('.pe-access'),function(el){el.hidden=true;});
  }
  document.documentElement.setAttribute('data-ent-checkout',ENTERPRISE_GUMROAD_URL?'gumroad':'mailto');
}
[].forEach.call(document.querySelectorAll('.pe-bill button'),function(b){b.addEventListener('click',function(){bill=b.getAttribute('data-bill');apply();});});
apply();
})();
document.addEventListener('click',function(e){
  var a=e.target.closest('[data-pe-lb]'),d=document.getElementById('pe-lb');
  if(!a||!d)return;
  e.preventDefault();
  var img=d.querySelector('img'),src=a.getAttribute('href'),th=a.querySelector('img');
  img.src=src;img.alt=th?th.getAttribute('alt')||'':'';
  if(d.showModal)d.showModal();else d.setAttribute('open','');
});
(function(){var d=document.getElementById('pe-lb');if(!d)return;
  d.addEventListener('click',function(e){if(e.target===d||e.target.classList.contains('pe-lb-x')){if(d.close)d.close();else d.removeAttribute('open');}});
})();
