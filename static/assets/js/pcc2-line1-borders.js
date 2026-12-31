/* Line 1 charter: visible borders on buttons; padding compensates to preserve size. */
(function(){
 "use strict";
 const cv=document.createElement('canvas');cv.width=cv.height=1;
 const cx=cv.getContext('2d',{willReadFrequently:true});
 const pc=new Map();
 const parse=s=>{
   if(!s)return null;
   if(pc.has(s))return pc.get(s);
   let v=null;
   if(/^rgba?\(/.test(s)){const m=s.match(/[\d.]+/g);v=[+m[0],+m[1],+m[2],s.startsWith('rgba')?+m[3]:(s.includes('/')?+m[3]:1)];}
   else if(s.startsWith('color(srgb')){const m=s.match(/[\d.]+(?:e[-+]?\d+)?/gi);v=[m[0]*255,m[1]*255,m[2]*255,s.includes('/')?+m[3]:1];}
   else {cx.clearRect(0,0,1,1);cx.fillStyle=s;cx.fillRect(0,0,1,1);const d=cx.getImageData(0,0,1,1).data;v=[d[0],d[1],d[2],d[3]/255];}
   pc.set(s,v);return v;
 };
 const grad=s=>(!s||s==='none')?[]:(s.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g)||[]).map(parse).filter(Boolean);
 const blend=(a,b)=>[0,1,2].map(k=>a[k]*a[3]+b[k]*(1-a[3])).concat([1]);
 const hex=c=>'#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 const desc=e=>e?e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+((typeof e.className==='string'&&e.className.trim())?'.'+e.className.trim().split(/\s+/).join('.'):''):'';
 const cache=new Map();
 function layers(e, cs){
   const arr=[];
   const bg=parse(cs.backgroundColor), g=grad(cs.backgroundImage);
   if(bg&&bg[3]>0)arr.push([bg]);
   if(g.length)arr.push(g);
   for(const ps of ['::before','::after']){
     const p=getComputedStyle(e,ps);
     if(p.content==='none'||p.content==='normal'||p.display==='none'||p.visibility==='hidden'||+p.opacity===0)continue;
     if(p.position!=='absolute'&&p.position!=='fixed')continue;
     const pw=parseFloat(p.width),ph=parseFloat(p.height);
     const r=e.getBoundingClientRect();
     if(pw<r.width*.5||ph<r.height*.5)continue;
     const pb=parse(p.backgroundColor),pg=grad(p.backgroundImage);
     if(pb&&pb[3]>0)arr.push([pb]);
     if(pg.length)arr.push(pg);
   }
   return arr;
 }
 function effective(e){
   if(!e)return [[6,28,61,1]];
   if(cache.has(e))return cache.get(e);
   const cs=getComputedStyle(e);
   let ls=layers(e,cs);
   let last=-1;
   ls.forEach((l,i)=>{if(l.every(c=>c[3]>=.99))last=i;});
   let res;
   if(last>=0){res=ls[last].map(c=>c.slice());ls=ls.slice(last+1);}
   else res=effective(e.parentElement).map(c=>c.slice());
   for(const l of ls){
     const next=[];
     for(const b of res)for(const c of l)next.push(blend(c,b));
     res=next.filter((c,i,a)=>a.findIndex(d=>hex(d)===hex(c))===i).slice(0,12);
   }
   cache.set(e,res);return res;
 }

 const lum=c=>{const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);};
 const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const lab=c=>{
   const f=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
   const r=f(c[0]),g=f(c[1]),b=f(c[2]);
   const zq=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
   const x=zq((.4124564*r+.3575761*g+.1804375*b)/.95047);
   const y=zq(.2126729*r+.7151522*g+.072175*b);
   const z=zq((.0193339*r+.119192*g+.9503041*b)/1.08883);
   return [116*y-16,500*(x-y),200*(y-z)];
 };
 const de=(a,b)=>Math.hypot(...lab(a).map((v,i)=>v-lab(b)[i]));
 const comp=(c,b)=>c?[0,1,2].map(k=>c[k]*c[3]+b[k]*(1-c[3])):[0,0,0];
 const sides=['Top','Right','Bottom','Left'];
 let processed=new Map();
 const selector='a,button,summary,[role="button"],[role="tab"],input[type="submit"],input[type="button"]';


 function clippedOverlay(el,mode,cs){
   const clip=cs.clipPath;
   if(!clip||!clip.startsWith('polygon('))return null;
   const rect=el.getBoundingClientRect();
   const w=rect.width,h=rect.height;
   return {clip,position:cs.position};
 }
 function addClippedOverlay(el,info,mode){
   const ns='http://www.w3.org/2000/svg';
   const rect=el.getBoundingClientRect();
   const w=rect.width,h=rect.height;
   if(!w||!h)return;
   const raw=info.clip.slice(8,-1).split(',');
   // Resolve lengths through a hidden SVG is unnecessary for the site's rectangular cut-corner polygons.
   function length(tok,total){
     tok=tok.trim();
     if(tok==='0'||tok==='0px')return 0;
     let m=tok.match(/^calc\(\s*([\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)$/);
     if(m)return total*(+m[1]/100)+(m[2]==='+'?1:-1)*(+m[3]);
     if(tok.endsWith('px'))return parseFloat(tok);
     if(tok.endsWith('%'))return total*parseFloat(tok)/100;
     return NaN;
   }
   const pts=raw.map(p=>{
     const t=p.trim();
     // Split the two coordinates while preserving calc() expressions.
     const parts=t.match(/calc\([^)]*\)|[^\s]+/g)||[];
     return [length(parts[0]||'',w),length(parts[1]||'',h)];
   });
   if(pts.some(p=>p.some(v=>!Number.isFinite(v))))return;
   if(info.position==='static'){
     el.setAttribute('data-l1-clip-relative','');
   }
   const cs=getComputedStyle(el);
   const svg=document.createElementNS(ns,'svg');
   svg.setAttribute('data-l1-border-overlay','');
   svg.setAttribute('aria-hidden','true');
   svg.setAttribute('focusable','false');
   svg.setAttribute('viewBox','0 0 '+w+' '+h);
   svg.setAttribute('preserveAspectRatio','none');
   const bw=mode.startsWith('inset-')?0:2;
   svg.style.cssText='position:absolute!important;display:block!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;background:none!important;max-width:none!important;max-height:none!important;z-index:1!important;overflow:hidden!important;'+
     'top:'+(-bw)+'px!important;left:'+(-bw)+'px!important;width:'+w+'px!important;height:'+h+'px!important;'+
     'clip-path:'+info.clip+'!important;';
   const poly=document.createElementNS(ns,'polygon');
   poly.setAttribute('points',pts.map(p=>p.join(',')).join(' '));
   poly.setAttribute('fill','none');
   poly.setAttribute('stroke',mode.endsWith('gold')?'#e8c468':'#0b2447');
   // A 4px stroke, half clipped away, leaves a 2px inner border.
   poly.setAttribute('stroke-width','4');
   poly.setAttribute('stroke-linejoin','miter');
   poly.style.cssText='fill:none!important;stroke:'+(mode.endsWith('gold')?'#e8c468':'#0b2447')+'!important;stroke-width:4!important;';
   svg.appendChild(poly);
   el.appendChild(svg);
 }

 function clear(){
   for(const [el,saved] of processed){
     el.removeAttribute('data-l1-border');
     el.removeAttribute('data-l1-clip-relative');
     for(const child of [...el.children]){
       if(child.hasAttribute('data-l1-border-overlay'))child.remove();
     }
     for(const side of sides){
       const p='--l1-pad-'+side.toLowerCase();
       if(saved.values[p])el.style.setProperty(p,saved.values[p],saved.priority[p]);
       else el.style.removeProperty(p);
     }
     if(!saved.hadStyle && el.getAttribute('style')==='')el.removeAttribute('style');
   }
   processed=new Map();
   cache.clear();
 }
 function run(){
   if(!document.body || !document.body.matches('body.pcc2-l1,body.pcc2-worldmap'))return;
   clear();
   const changes=[];
   for(const el of document.querySelectorAll(selector)){
     if(el.namespaceURI!=='http://www.w3.org/1999/xhtml')continue;
     const inMain=!!el.closest('main');
     const metroCue=el.matches('#ppc-metro .ppc-al__cue');
     if(!inMain&&!metroCue)continue;
     const r=el.getBoundingClientRect();
     if(r.width<2||r.height<2)continue;
     // Include temporarily hidden content so borders are ready when the page is revealed.
     const cs=getComputedStyle(el);
     const own=layers(el,cs);
     const cls=typeof el.className==='string'?el.className:'';
     const named=el.matches('button,[role="button"],[role="tab"],input[type="submit"],input[type="button"]') ||
       /(^|[\s_-])(btn|button|cta|pill|chip|tab)([\s_-]|$)|bp-cta-btn|pcm-btn|pcg-go|pcg-map|pcg-rt|plink--/i.test(cls);
     const padded=parseFloat(cs.paddingLeft)>=4&&parseFloat(cs.paddingRight)>=4&&parseFloat(cs.paddingTop)>=2;
     const borders=sides.map(side=>({w:parseFloat(cs['border'+side+'Width'])||0,style:cs['border'+side+'Style'],color:parse(cs['border'+side+'Color'])}));
     const hasBorder=borders.some(b=>b.w>0&&b.style!=='none'&&b.style!=='hidden');
     const radius=parseFloat(cs.borderTopLeftRadius)||0;
     const pill=el.matches('a,summary')&&padded&&radius>=3&&(own.length||hasBorder||cs.boxShadow!=='none');
     const filled=el.matches('a,summary')&&own.length&&padded;
     if(!named&&!pill&&!filled)continue;
     const fill=effective(el),bg=effective(el.parentElement);
     const line1=inMain&&fill.length===1&&hex(fill[0])==='#b8902a';
     const similar=fill.some(a=>bg.some(b=>cr(a,b)<1.5||de(a,b)<12));
     if(!own.length&&!pill&&!hasBorder)continue;

     let visible=borders.every(b=>b.w>=1&&b.style!=='none'&&b.style!=='hidden'&&bg.every(c=>cr(comp(b.color,c),c)>=3));
     if(!visible&&cs.boxShadow!=='none'){
       const re=/(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/g;
       let m;
       while((m=re.exec(cs.boxShadow))){
         if(+m[2]===0&&+m[3]===0&&+m[4]===0&&+(m[5]||0)>=1){
           const c=parse(m[1]);
           if(bg.every(b=>cr(comp(c,b),b)>=3))visible=true;
         }
       }
     }
     if(!visible&&parseFloat(cs.outlineWidth)>=1&&cs.outlineStyle!=='none'&&cs.outlineStyle!=='hidden'){
       const c=parse(cs.outlineColor);
       if(bg.every(b=>cr(comp(c,b),b)>=3))visible=true;
     }
     if(!line1&&(!similar||visible))continue;
     let mode='navy';
     if(!line1&&bg.some(b=>cr([11,36,71],b)<3))mode='gold';

     const pads={};
     let canCompensate=true;
     sides.forEach((side,i)=>{
       const pad=parseFloat(cs['padding'+side])||0;
       const next=pad+borders[i].w-2;
       if(next<-.01)canCompensate=false;
       pads[side]=Math.max(0,next);
     });
     if(!canCompensate)mode='inset-'+mode;
     const saved={hadStyle:el.hasAttribute('style'),values:{},priority:{}};
     for(const side of sides){
       const p='--l1-pad-'+side.toLowerCase();
       saved.values[p]=el.style.getPropertyValue(p);
       saved.priority[p]=el.style.getPropertyPriority(p);
     }
     changes.push({el,mode,pads,saved,clipped:clippedOverlay(el,mode,cs)});
   }
   for(const {el,mode,pads,saved} of changes){
     processed.set(el,saved);
     if(!mode.startsWith('inset-')){
       for(const side of sides)el.style.setProperty('--l1-pad-'+side.toLowerCase(),pads[side]+'px');
     }
     el.setAttribute('data-l1-border',mode);
   }
   for(const {el,mode,clipped} of changes){
     if(clipped)addClippedOverlay(el,clipped,mode);
   }
   cache.clear();
 }
 let timer=null;
 function schedule(){
   if(timer)clearTimeout(timer);
   timer=setTimeout(()=>{timer=null;run();},80);
 }

 function keepFixLast(){
   const host=document.body||document.head||document.documentElement;
   let lk=document.getElementById('pcc2-line1-fix');
   if(!lk){
     lk=document.createElement('link');
     lk.id='pcc2-line1-fix';
     lk.rel='stylesheet';
     lk.href='/assets/css/pcc2-line1-fix.css?v=20261231l1fix3';
   }
   if(host.lastElementChild!==lk) host.appendChild(lk);
 }

 function init(){
   keepFixLast();
   const ho=new MutationObserver(keepFixLast);
   ho.observe(document.head||document.documentElement,{childList:true});
   run();
   window.addEventListener('load',schedule);
   window.addEventListener('resize',schedule);
   if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
   window.addEventListener('pageshow',schedule);
   document.addEventListener('toggle',schedule,true);
   const mo=new MutationObserver(records=>{
     if(records.some(r=>{
       if(r.type==='childList'){
         const nodes=[...r.addedNodes,...r.removedNodes];
         return nodes.some(n=>!(n.nodeType===1&&n.hasAttribute('data-l1-border-overlay')));
       }
       return !(r.attributeName==='style'||r.attributeName==='data-l1-border');
     }))schedule();
   });
   const main=document.querySelector('main');
   if(main)mo.observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden','open','aria-current','aria-selected']});
   // The site reveals its content after boot by changing html/body classes.
   const boot=new MutationObserver(schedule);
   boot.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
   boot.observe(document.body,{attributes:true,attributeFilter:['class']});
   document.addEventListener('animationend',schedule,true);
   const metro=document.getElementById('ppc-metro');
   if(metro)mo.observe(metro,{subtree:true,childList:true,attributes:true,attributeFilter:['class','hidden']});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
 else init();
})();
