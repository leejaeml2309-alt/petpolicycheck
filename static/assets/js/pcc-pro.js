/* PetPolicyCheck Pro (/pro/): billing toggle + Gumroad buttons (2026-12-05).
   ============================== EDIT HERE ==============================
   ENTERPRISE_GUMROAD_URL: PLACEHOLDER — empty until Marc creates the Gumroad product
     "PetPolicyCheck Pro · Enterprise · Agency" (suggested permalink: petdesk-enterprise →
     https://petpolicycheck.gumroad.com/l/petdesk-enterprise). While empty, every Enterprise button keeps
     the « on request by email » mailto (the HTML default, also what visitors without JS get).
   STARTER_GUMROAD_URL + STARTER_BUY_ENABLED: the « Start your free month » button stays hidden until
     Marc switches the flag on.
   ======================================================================= */
(function(){
'use strict';
var ENTERPRISE_GUMROAD_URL='https://petpolicycheck.gumroad.com/l/petdesk-enterprise';
var STARTER_GUMROAD_URL='https://petpolicycheck.gumroad.com/l/petdesk-starter';
var STARTER_BUY_ENABLED=false;
/* Local preview only (127.0.0.1 / localhost): ?ent_url=…|none and ?starter_buy=1 switch the states for captures. */
try{if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)){var q=new URLSearchParams(location.search);
  if(q.get('ent_url'))ENTERPRISE_GUMROAD_URL=q.get('ent_url')==='none'?'':q.get('ent_url');if(q.get('starter_buy')==='1')STARTER_BUY_ENABLED=true;}}catch(e){}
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
  [].forEach.call(document.querySelectorAll('a.pe-start-buy'),function(a){a.hidden=!(STARTER_BUY_ENABLED&&STARTER_GUMROAD_URL);if(!a.hidden)a.href=gum(STARTER_GUMROAD_URL,yr);});
  document.documentElement.setAttribute('data-ent-checkout',ENTERPRISE_GUMROAD_URL?'gumroad':'mailto');
}
[].forEach.call(document.querySelectorAll('.pe-bill button'),function(b){b.addEventListener('click',function(){bill=b.getAttribute('data-bill');apply();});});
apply();
})();
