/* PetPolicyCheck Pro (/pro/): billing toggle + Gumroad buttons (PCC 2.0 Lot 2 — 2026-12-23).
   Solo: $49/mo · $468/yr -> https://petpolicycheck.gumroad.com/l/petdesk-starter
   Agency · Team: $129/mo · $1,290/yr -> https://petpolicycheck.gumroad.com/l/petdesk-enterprise */
(function(){
'use strict';
var SOLO_GUMROAD_URL='https://petpolicycheck.gumroad.com/l/petdesk-starter';
var AGENCY_GUMROAD_URL='https://petpolicycheck.gumroad.com/l/petdesk-enterprise';
var bill='mo';
function gum(base,yr){if(!base)return '';var u=base+(base.indexOf('?')<0?'?':'&')+'wanted=true';return yr?u+'&yearly=true':u;}
function apply(){
  var yr=bill==='yr';
  [].forEach.call(document.querySelectorAll('.pe-bill button'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-bill')===bill?'true':'false');});
  [].forEach.call(document.querySelectorAll('.pe-amt'),function(el){el.textContent=el.getAttribute('data-'+bill);});
  [].forEach.call(document.querySelectorAll('.pe-save'),function(el){el.hidden=!yr;});
  [].forEach.call(document.querySelectorAll('a.pe-solo-buy'),function(a){a.href=gum(SOLO_GUMROAD_URL,yr);a.setAttribute('data-gumroad','1');});
  [].forEach.call(document.querySelectorAll('a.pe-ent-buy'),function(a){a.href=gum(AGENCY_GUMROAD_URL,yr);a.setAttribute('data-gumroad','1');});
  [].forEach.call(document.querySelectorAll('.pe-ent-mail'),function(el){el.hidden=true;});
  [].forEach.call(document.querySelectorAll('.pe-access'),function(el){el.hidden=false;});
  document.documentElement.setAttribute('data-ent-checkout','gumroad');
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
