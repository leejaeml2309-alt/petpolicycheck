/* Public Pet Desk Pro passport verification (/verify/?v=…). Reads ONLY the minimum public record:
   pet name, species, corridor, date of issue, agency, status. No session, no cookie, nothing stored. */
(function(){
'use strict';
var LOCAL=/^(127\.0\.0\.1|localhost)$/.test(location.hostname);
var API=LOCAL?'/fn/petdesk/':'https://uouccgyeujtmbeeneuwq.supabase.co/functions/v1/petdesk/';
var PUBKEY='sb_publishable_J3NaUoRdx7d5FBDfsFqGFQ__GY9uwYo';
function $(s){return document.querySelector(s);}
function show(id){['#vf-wait','#vf-ok','#vf-missing','#vf-bad','#vf-error'].forEach(function(x){$(x).hidden=(x!==id);});}
var SPECIES={dog:'Dog',cat:'Cat',other:'Other'};
function fmt(d){try{var x=new Date(d+'T12:00:00Z');return x.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});}catch(e){return d;}}
var v=(new URLSearchParams(location.search).get('v')||'').trim().toLowerCase();
if(!/^[a-z2-7]{20}$/.test(v)){show('#vf-bad');return;}
var h={};if(!LOCAL){h.apikey=PUBKEY;h.authorization='Bearer '+PUBKEY;}
fetch(API+'verify?v='+encodeURIComponent(v),{headers:h,cache:'no-store'}).then(function(r){
  if(r.status===404){show('#vf-missing');return null;}
  if(r.status===400){show('#vf-bad');return null;}
  if(!r.ok)throw new Error(String(r.status));return r.json();
}).then(function(j){
  if(!j)return;
  $('#vf-pet').textContent=j.pet_name;$('#vf-species').textContent=SPECIES[j.species]||j.species;
  $('#vf-corridor').textContent=j.corridor;$('#vf-date').textContent=fmt(j.date);$('#vf-agency').textContent=j.agency;
  var valid=j.status==='valid',st=$('#vf-status');
  st.textContent=valid?'Valid':'Revoked by the agency';st.className='vf-status '+(valid?'ok':'bad');
  $('#vf-ok').classList.toggle('revoked',!valid);
  show('#vf-ok');
}).catch(function(){show('#vf-error');});
})();
