/* Simple country map: capital + main international airports only (no regions).
   Visual code follows the PCC country maps: coral capital dot, diamond airport pad with plane glyph,
   white-halo labels in one colour per label type, dashed leader lines for offset markers.
   Markers and labels are laid out in screen pixels, so label size never changes with zoom. */
(function(){
  "use strict";
  var NS="http://www.w3.org/2000/svg",PLANE="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";
  var DATA=window.PPC_CC_MAPS||{};
  function el(t,a){var n=document.createElementNS(NS,t);for(var k in a)n.setAttribute(k,a[k]);return n}
  function Map(fig){
    var key=fig.getAttribute("data-ccm"),D=DATA[key];if(!D)return;
    var self=this;this.fig=fig;this.D=D;this.z=1;this.cx=null;this.cy=null;
    this.box=fig.querySelector(".ccm__box");
    this.svg=el("svg",{"class":"ccm__svg",role:"group","aria-label":D.name+": capital and main international airports","data-nolang":"1"});
    this.gLand=el("g",{"class":"ccm__land"});this.gLink=el("g",{"class":"ccm__links"});this.gMk=el("g",{"class":"ccm__markers"});this.gLb=el("g",{"class":"ccm__labels"});
    [this.gLand,this.gLink,this.gMk,this.gLb].forEach(function(g){self.svg.appendChild(g)});
    this.box.insertBefore(this.svg,this.box.firstChild);
    // projection (equirectangular, cos of mid latitude)
    var minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9,lat0=0,n=0;
    D.land.forEach(function(r){r.forEach(function(p){lat0+=p[1];n++})});lat0=lat0/n;this.c=Math.cos(lat0*Math.PI/180);
    D.land.forEach(function(r){r.forEach(function(p){var x=p[0]*self.c,y=-p[1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)})});
    this.bb={x0:minX,x1:maxX,y0:minY,y1:maxY};
    this.items=[{k:"cap",code:null,label:D.cap.n,name:D.cap.n+" (capital)",lon:D.cap.lon,lat:D.cap.lat}].concat(D.ap.map(function(a){return{k:"ap",code:a.c,label:a.c,name:a.c+" "+a.n+", "+a.city,lon:a.lon,lat:a.lat}}));
    this.items.forEach(function(it){
      var g=el("g",{"class":"ccm__mk ccm__mk--"+it.k,"data-k":it.k,"data-code":it.code||"cap",tabindex:"0",role:"img","aria-label":it.name});
      var tt=el("title",{});tt.textContent=it.name;g.appendChild(tt);
      if(it.k==="cap"){g.appendChild(el("circle",{"class":"ring",r:8,cx:0,cy:0}));g.appendChild(el("circle",{"class":"dot",r:5,cx:0,cy:0}))}
      else{g.appendChild(el("rect",{"class":"pad",x:-6.5,y:-6.5,width:13,height:13,rx:2,transform:"rotate(45)"}));g.appendChild(el("path",{"class":"glyph",d:PLANE,transform:"translate(-5.2,-5.2) scale(.43)"}))}
      var lead=el("line",{"class":"ccm__lead"});var dot=el("circle",{"class":"ccm__true",r:2});
      var tx=el("text",{"class":"ccm__lbl ccm__lbl--"+it.k,"data-code":it.code||"cap"});tx.textContent=it.label;
      it.g=g;it.lead=lead;it.dot=dot;it.tx=tx;self.gLink.appendChild(lead);self.gLink.appendChild(dot);self.gMk.appendChild(g);self.gLb.appendChild(tx);
    });
    this.land=el("path",{"class":"ccm__shape"});this.gLand.appendChild(this.land);
    this.locs=[];
    if(D.loc){D.loc.forEach(function(){var p=el("path",{"class":"ccm__loc"});self.gLand.appendChild(p);self.locs.push(p)})}
    this.bindUI();
    var ro=window.ResizeObserver?new ResizeObserver(function(){self.render()}):null;if(ro)ro.observe(this.box);else window.addEventListener("resize",function(){self.render()});
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){self.measured=false;self.render()});
    this.render();
  }
  Map.prototype.sx=function(X){return this.W/2+(X-this.cx)*this.s}
  Map.prototype.sy=function(Y){return this.H/2+(Y-this.cy)*this.s}
  Map.prototype.render=function(){
    var W=this.box.clientWidth,H=this.box.clientHeight;if(!W||!H)return;this.W=W;this.H=H;
    var bb=this.bb,pad=20,bw=bb.x1-bb.x0,bh=bb.y1-bb.y0;
    this.s0=Math.min((W-2*pad)/bw,(H-2*pad)/bh);this.s=this.s0*this.z;
    if(this.cx===null){this.cx=(bb.x0+bb.x1)/2;this.cy=(bb.y0+bb.y1)/2}
    this.clamp();
    this.svg.setAttribute("viewBox","0 0 "+W+" "+H);this.svg.setAttribute("width",W);this.svg.setAttribute("height",H);
    var self=this,d="";
    this.D.land.forEach(function(r){r.forEach(function(p,i){d+=(i?"L":"M")+self.sx(p[0]*self.c).toFixed(1)+","+self.sy(-p[1]).toFixed(1)});d+="Z"});
    this.land.setAttribute("d",d);
    if(this.D.loc){this.D.loc.forEach(function(r,i){var ld="";r.forEach(function(p,j){ld+=(j?"L":"M")+self.sx(p[0]*self.c).toFixed(1)+","+self.sy(-p[1]).toFixed(1)});self.locs[i].setAttribute("d",ld)})}
    this.fig.classList.toggle("is-zoomed",this.z>1.001);
    this.layout();
  };
  Map.prototype.clamp=function(){
    var bb=this.bb,mx=(bb.x1-bb.x0)*.08,my=(bb.y1-bb.y0)*.08;
    this.cx=Math.max(bb.x0-mx,Math.min(bb.x1+mx,this.cx));this.cy=Math.max(bb.y0-my,Math.min(bb.y1+my,this.cy));
    if(this.z<=1.001){this.cx=(bb.x0+bb.x1)/2;this.cy=(bb.y0+bb.y1)/2}
  };
  Map.prototype.layout=function(){
    var self=this,W=this.W,H=this.H,items=this.items;
    items.forEach(function(it){it.tx_=self.sx(it.lon*self.c);it.ty_=self.sy(-it.lat);it.px=it.tx_;it.py=it.ty_;it.on=it.tx_>-30&&it.tx_<W+30&&it.ty_>-30&&it.ty_<H+30});
    // keep markers fully inside; those outside the viewport are hidden
    var ZR={x0:W-52,x1:W,y0:0,y1:124};this.ZR=ZR;
    items.forEach(function(it){it.vis=it.tx_>=10&&it.tx_<=W-10&&it.ty_>=10&&it.ty_<=H-10&&!(it.tx_>ZR.x0-8&&it.ty_<ZR.y1+8)});
    // declutter markers (airports move away from the capital and from each other)
    var D=24,vis=items.filter(function(i){return i.vis});
    for(var iter=0;iter<80;iter++){var moved=false;
      for(var a=0;a<vis.length;a++)for(var b=a+1;b<vis.length;b++){
        var p=vis[a],q=vis[b],dx=q.px-p.px,dy=q.py-p.py,dd=Math.sqrt(dx*dx+dy*dy);
        if(dd<D){moved=true;if(dd<.01){dx=Math.cos(a*2.1+b);dy=Math.sin(a*2.1+b);dd=1}
          var ux=dx/dd,uy=dy/dd,push=(D-dd),wp=p.k==="cap"?0:1,wq=q.k==="cap"?0:1,t=wp+wq;
          if(!t)continue;p.px-=ux*push*wp/t;p.py-=uy*push*wp/t;q.px+=ux*push*wq/t;q.py+=uy*push*wq/t}}
      if(!moved)break}
    // paint markers + leaders
    items.forEach(function(it){
      it.g.style.display=it.vis?"":"none";it.lead.style.display=it.dot.style.display="none";it.tx.style.display="none";
      if(!it.vis)return;
      it.g.setAttribute("transform","translate("+it.px.toFixed(1)+" "+it.py.toFixed(1)+")");
      var off=Math.hypot(it.px-it.tx_,it.py-it.ty_);
      if(off>3){it.lead.setAttribute("x1",it.tx_.toFixed(1));it.lead.setAttribute("y1",it.ty_.toFixed(1));it.lead.setAttribute("x2",it.px.toFixed(1));it.lead.setAttribute("y2",it.py.toFixed(1));it.dot.setAttribute("cx",it.tx_.toFixed(1));it.dot.setAttribute("cy",it.ty_.toFixed(1));it.lead.style.display=it.dot.style.display=""}
    });
    // measure labels
    items.forEach(function(it){if(it.vis){it.tx.style.display="";var b=it.tx.getBBox();it.w=b.width;it.h=Math.max(b.height,13)}});
    // place labels: greedy, capital first
    var placed=[],R=function(it){return it.k==="cap"?10:11},order=vis.slice().sort(function(a,b){return(a.k==="cap"?0:1)-(b.k==="cap"?0:1)});
    function hit(r,s){return !(r.x1<=s.x0||r.x0>=s.x1||r.y1<=s.y0||r.y0>=s.y1)}
    function ok(r,it){
      if(r.x0<3||r.x1>W-3||r.y0<3||r.y1>H-3)return false;
      if(hit(r,{x0:W-52-2,x1:W,y0:0,y1:126}))return false;
      for(var i=0;i<placed.length;i++)if(hit(r,{x0:placed[i].x0-2,x1:placed[i].x1+2,y0:placed[i].y0-2,y1:placed[i].y1+2}))return false;
      for(var j=0;j<vis.length;j++){var m=vis[j],rr=R(m)+2;if(hit(r,{x0:m.px-rr,x1:m.px+rr,y0:m.py-rr,y1:m.py+rr}))return false}
      return true}
    order.forEach(function(it){
      var w=it.w,h=it.h,r0=R(it)+4,cands=[],ring;
      for(ring=0;ring<3;ring++){var r=r0+ring*10,dg=r*.72;
        var side=it.px>W/2?-1:1;
        cands.push(
          {x:it.px+side*r,y:it.py,a:side>0?"start":"end"},
          {x:it.px-side*r,y:it.py,a:side>0?"end":"start"},
          {x:it.px,y:it.py-r-h/2+1,a:"middle"},{x:it.px,y:it.py+r+h/2-1,a:"middle"},
          {x:it.px+side*dg,y:it.py-dg-h/2+4,a:side>0?"start":"end"},{x:it.px+side*dg,y:it.py+dg+h/2-4,a:side>0?"start":"end"},
          {x:it.px-side*dg,y:it.py-dg-h/2+4,a:side>0?"end":"start"},{x:it.px-side*dg,y:it.py+dg+h/2-4,a:side>0?"end":"start"})}
      var done=false;
      for(var c=0;c<cands.length&&!done;c++){var k=cands[c],x0=k.a==="start"?k.x:k.a==="end"?k.x-w:k.x-w/2,rect={x0:x0,x1:x0+w,y0:k.y-h/2,y1:k.y+h/2};
        if(ok(rect,it)){placed.push(rect);it.tx.setAttribute("x",k.x.toFixed(1));it.tx.setAttribute("y",k.y.toFixed(1));it.tx.setAttribute("text-anchor",k.a);it.tx.setAttribute("data-placed","1");it.tx.removeAttribute("data-hidden");done=true}}
      if(!done){it.tx.style.display="none";it.tx.setAttribute("data-hidden","1");it.tx.removeAttribute("data-placed")}
    });
  };
  Map.prototype.zoomAt=function(f,px,py){
    var nz=Math.max(1,Math.min(10,this.z*f));if(nz===this.z)return;
    if(px==null){px=this.W/2;py=this.H/2}
    var X=this.cx+(px-this.W/2)/this.s,Y=this.cy+(py-this.H/2)/this.s;
    this.z=nz;this.s=this.s0*nz;this.cx=X-(px-this.W/2)/this.s;this.cy=Y-(py-this.H/2)/this.s;this.render();this.sync();
  };
  Map.prototype.reset=function(){this.z=1;this.cx=null;this.render();this.sync()};
  Map.prototype.sync=function(){var f=this.fig;f.querySelector("[data-z=in]").disabled=this.z>=9.99;f.querySelector("[data-z=out]").disabled=this.z<=1.001;f.querySelector("[data-z=reset]").disabled=this.z<=1.001;f.setAttribute("data-zoom",this.z.toFixed(2))};
  Map.prototype.bindUI=function(){
    var self=this,f=this.fig;
    f.querySelector("[data-z=in]").addEventListener("click",function(){self.zoomAt(1.8)});
    f.querySelector("[data-z=out]").addEventListener("click",function(){self.zoomAt(1/1.8)});
    f.querySelector("[data-z=reset]").addEventListener("click",function(){self.reset()});
    this.box.addEventListener("wheel",function(e){if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();var r=self.box.getBoundingClientRect();self.zoomAt(Math.exp(-e.deltaY*.0025),e.clientX-r.left,e.clientY-r.top)},{passive:false});
    var drag=null;
    this.svg.addEventListener("pointerdown",function(e){if(self.z<=1.001)return;drag={x:e.clientX,y:e.clientY,cx:self.cx,cy:self.cy,id:e.pointerId};try{self.svg.setPointerCapture(e.pointerId)}catch(_){}});
    this.svg.addEventListener("pointermove",function(e){if(!drag)return;self.cx=drag.cx-(e.clientX-drag.x)/self.s;self.cy=drag.cy-(e.clientY-drag.y)/self.s;self.render()});
    var up=function(){drag=null};this.svg.addEventListener("pointerup",up);this.svg.addEventListener("pointercancel",up);
    this.sync();
  };
  function init(){window.PPC_CCM=window.PPC_CCM||{};[].forEach.call(document.querySelectorAll("figure.ccm[data-ccm]"),function(f){if(f.__ccm)return;f.__ccm=new Map(f);window.PPC_CCM[f.getAttribute("data-ccm")]=f.__ccm})}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
