/* Bunyan — the real streets under a route
   A tracked run on its own map (owner, 26 Dec: "Does these runs actually map to the map?").
   The streets, parks, water and buildings are OpenStreetMap's, fetched as map tiles from
   OpenFreeMap (free, no key, no account; its terms ask for the credit drawn on the map),
   read by js/engine/tiles.js and drawn here as SVG in the theme's own tones, so the map
   belongs to every theme and nothing is a picture of another app.

   What leaves the phone: which tiles are asked for, squares about 2 km wide round the
   route, as any map does. Never the route, the time, or who is asking. Switched off in
   Workout settings, nothing is asked for.

   No internet: the route is drawn alone, as before. Tiles seen once are kept on the phone
   (the cache "bunyan-map", the newest KEEP), so a usual route has its map offline. */
import {readTile, tileLatLon, tilesFor} from "../engine/tiles.js";
import {routeFit} from "../engine/run.js";
import {esc} from "../util.js";
import {S} from "../state.js";

var HOME="https://tiles.openfreemap.org/planet",KEEP=80,M=111195;
var LAYERS=["water","waterway","landcover","landuse","park","building","transportation","transportation_name","place"];
var url=null,mem={},order=[],built={};

/* The tiles' address carries their date; it is read once a day at most and kept. */
function address(){
  if(url)return url;
  url=caches.open("bunyan-map").then(function(c){return c.match(HOME).then(function(hit){
    var old=hit&&Date.now()-(+hit.headers.get("x-at")||0)<864e5;
    if(old)return hit.json();
    return fetch(HOME,{referrerPolicy:"no-referrer"}).then(function(r){if(!r.ok)throw new Error("map "+r.status);return r.json();}).then(function(j){
      c.put(HOME,new Response(JSON.stringify({tiles:j.tiles}),{headers:{"x-at":String(Date.now())}}));return j;})
      .catch(function(e){if(hit)return hit.json();throw e;});});}).then(function(j){return j.tiles[0];});
  url.catch(function(){url=null;});
  return url;}
function tile(z,x,y){
  var k=z+"/"+x+"/"+y;
  if(mem[k])return mem[k];
  mem[k]=address().then(function(u){
    var a=u.replace("{z}",z).replace("{x}",x).replace("{y}",y);
    return caches.open("bunyan-map").then(function(c){return c.match("/map/"+k).then(function(hit){
      if(hit)return hit.arrayBuffer();
      return fetch(a,{referrerPolicy:"no-referrer"}).then(function(r){
        if(!r.ok)throw new Error("tile "+r.status);
        return r.arrayBuffer();}).then(function(b){
          c.put("/map/"+k,new Response(b.slice(0))).then(function(){return c.keys();}).then(function(ks){
            ks=ks.filter(function(q){return q.url.indexOf("/map/")>0;});ks.slice(0,Math.max(0,ks.length-KEEP)).forEach(function(q){c.delete(q);});}).catch(function(){});
          return b;});});});}).then(function(b){return readTile(b,LAYERS);});
  mem[k].catch(function(){delete mem[k];});
  order.push(k);if(order.length>24)delete mem[order.shift()];
  return mem[k];}

/* What each thing is drawn as; anything else is left out. */
var ROAD={motorway:1,trunk:1,primary:1,secondary:2,tertiary:2,minor:3,service:4,path:5,track:5,pedestrian:5,rail:6,transit:6};
function kindOf(layer,f){
  var c=f.p.class;
  if(layer==="water")return "sm-water";
  if(layer==="waterway")return c==="river"?null:"sm-river";   /* a river is a shape of its own */
  if(layer==="landcover")return c==="grass"||c==="wood"||c==="farmland"?"sm-park":null;
  if(layer==="landuse")return c==="pitch"||c==="cemetery"||c==="stadium"?"sm-park":null;
  if(layer==="park")return f.type===3?"sm-park":null;
  if(layer==="building")return "sm-bld";
  if(layer==="transportation")return f.type===2&&ROAD[c]&&f.p.brunnel!=="tunnel"?DRAW[ROAD[c]===6?9:9-ROAD[c]]:null;
  return null;}
var DRAW=["sm-park","sm-water","sm-river","sm-bld","sm-r5","sm-r4","sm-r3","sm-r2","sm-r1","sm-r6"];

/* The tiles as paths, in metres east and south of (lat0, lon0) with the route's own flat
   projection, and the names with the longest straight stretch each can stand on. */
function build(tiles,list,lat0,lon0,k){
  var d={},names=[];
  tiles.forEach(function(t,i){
    if(!t)return;
    var z=list[i][0],a=tileLatLon(list[i][1],list[i][2],z),b=tileLatLon(list[i][1]+1,list[i][2]+1,z);
    var X=function(u){return (a[1]+(b[1]-a[1])*u-lon0)*k*M;},Y=function(v){return (lat0-(a[0]+(b[0]-a[0])*v))*M;};
    for(var L in t)t[L].forEach(function(f){
      if(L==="transportation_name"){if(f.type===2&&f.p.name)names.push(road(f,X,Y));return;}
      if(L==="place"){if(f.type===1&&f.p.name&&/suburb|neighbourhood|quarter|town|village/.test(f.p.class))names.push({p:f.p,x:X(f.parts[0][0]),y:Y(f.parts[0][1]),area:1});return;}
      var q=kindOf(L,f);if(!q)return;
      var s="";f.parts.forEach(function(p){
        if(p.length<4)return;
        s+="M"+Math.round(X(p[0]))+" "+Math.round(Y(p[1]));
        var px=null,py=null;
        for(var j=2;j<p.length;j+=2){var x=Math.round(X(p[j])),y=Math.round(Y(p[j+1]));if(x===px&&y===py)continue;s+="L"+x+" "+y;px=x;py=y;}
        if(f.type===3)s+="Z";});
      d[q]=(d[q]||"")+s;});});
  return {svg:DRAW.map(function(q){return d[q]?'<path class="'+q+'" d="'+d[q]+'"/>':"";}).join(""),names:names.filter(Boolean)};}
function road(f,X,Y){
  var best=null;
  f.parts.forEach(function(p){for(var j=0;j+3<p.length;j+=2){
    /* a stretch that keeps its direction within a few degrees */
    var x0=X(p[j]),y0=Y(p[j+1]),e=j+2,dir=null;
    for(;e<p.length;e+=2){var g=Math.atan2(Y(p[e+1])-Y(p[e-1]),X(p[e])-X(p[e-2]));if(dir==null)dir=g;else if(Math.abs(Math.atan2(Math.sin(g-dir),Math.cos(g-dir)))>.22)break;}
    var x1=X(p[e-2]),y1=Y(p[e-1]),len=Math.hypot(x1-x0,y1-y0);
    if(!best||len>best.len)best={len:len,x:(x0+x1)/2,y:(y0+y1)/2,a:Math.atan2(y1-y0,x1-x0)*180/Math.PI};}});
  if(!best)return null;
  best.p=f.p;best.r=ROAD[f.p.class]||9;return best;}
function nameOf(p){
  var ar=S.prefs&&S.prefs.lang==="ar";
  return ar?(p["name:ar"]||p.name):(p["name:latin"]||p.name_en||p["name:en"]||p.name);}
/* The names that fit where they stand, the biggest roads first, none over another. */
function namesSvg(names,f,o,box,line){
  var put=[],seen={},out="";
  names.slice().sort(function(a,b){return (a.area?1.5:a.r)-(b.area?1.5:b.r)||b.len-a.len;}).forEach(function(n){
    if(put.length>=9||(!n.area&&n.r>3))return;
    var t=String(nameOf(n.p)||""),sz=n.area?10.5:9,w=t.length*sz*.54,x=o[0]+n.x*f.m,y=o[1]+n.y*f.m;
    if(!t||t.length>30||seen[t]||(!n.area&&n.len*f.m<w+6))return;
    var a=n.area?0:n.a;if(a>90)a-=180;if(a<-90)a+=180;
    var c=Math.abs(Math.cos(a*Math.PI/180)),s=Math.abs(Math.sin(a*Math.PI/180)),hw=(w*c+sz*s)/2+7,hh=(w*s+sz*c)/2+7;
    if(x-hw<box[0]||x+hw>box[2]||y-hh<box[1]||y+hh>box[3])return;
    /* never under the route itself */
    if(line.some(function(q){return Math.abs(q[0]-x)<hw+4&&Math.abs(q[1]-y)<hh+4;}))return;
    if(put.some(function(q){return Math.abs(q[0]-x)<q[2]+hw&&Math.abs(q[1]-y)<q[3]+hh;}))return;
    put.push([x,y,hw,hh]);seen[t]=1;
    out+='<text class="'+(n.area?"sm-a":"sm-n")+'" transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+a.toFixed(1)+')" dy=".35em">'+esc(n.area&&!/[\u0600-\u06FF]/.test(t)?t.toUpperCase():t)+'</text>';});
  return out;}

/* What of the box's surroundings is on the screen, clear of the fade above and below. */
function inView(g,w,h){
  var r=g.ownerSVGElement.getBoundingClientRect(),k=Math.min(r.width/w,r.height/h)||1,x=r.width/k,y=r.height/k*.8;
  return [(w-x)/2+6,(h-y)/2,(w+x)/2-6,(h+y)/2];}
/* The route as dots no further apart than a name is wide. */
function routeDots(pts,f){
  var out=[],a=null;
  pts.forEach(function(p){var q=f.at(p[0],p[1]);
    if(a){var n=Math.floor(Math.hypot(q[0]-a[0],q[1]-a[1])/8);for(var i=1;i<=n;i++)out.push([a[0]+(q[0]-a[0])*i/(n+1),a[1]+(q[1]-a[1])*i/(n+1)]);}
    out.push(q);a=q;});
  return out;}
/* The streets under a route, into <g class="sm"> of its SVG: at once where they are already
   known, otherwise when they arrive. The map is drawn once for the tiles it needs and then
   only moved and scaled as the route grows. over: how far past the box it shows, each side.
   Resolves true when there is a map. */
function streets(g,pts,w,h,pad,over,bare){
  if(!g||!pts||!pts.length)return Promise.resolve(false);
  var f=routeFit(pts,w,h,pad),ox=w*(over||0),oy=h*(over||0),a=f.back(-ox,-oy),b=f.back(w+ox,h+oy);
  var list=tilesFor({n:a[0],w:a[1],s:b[0],e:b[1]},bare?2:6);
  if(!list.length)return Promise.resolve(false);
  var p0=pts[0],key=list.join(";")+"|"+p0[0]+","+p0[1];
  var place=function(m){
    if(!g.isConnected)return false;
    if(g._map!==m||!g.firstChild){g._map=m;g._from=p0.join();g.innerHTML='<g class="sm-m">'+m.svg+'</g>'+(bare?'':'<g class="sm-t"></g>');}
    var at=f.at(p0[0],p0[1]);
    g.firstChild.setAttribute("transform","translate("+at[0].toFixed(2)+" "+at[1].toFixed(2)+") scale("+f.m.toPrecision(5)+")");
    g.setAttribute("data-far",f.m<.09?"1":"0");
    if(!bare)g.lastChild.innerHTML=namesSvg(m.names,f,at,inView(g,w,h),routeDots(pts,f));
    return true;};
  g._want=key;
  if(built[key])return Promise.resolve(place(built[key]));
  /* The wider map is on its way: the one on the screen keeps pace with the route until then. */
  if(g._map&&g.firstChild&&g._from===p0.join())place(g._map);
  return Promise.all(list.map(function(x){return tile(x[0],x[1],x[2]).catch(function(){return null;});})).then(function(ts){
    if(!ts.some(Boolean))return false;
    var m=build(ts,list,p0[0],p0[1],f.k);
    if(ts.every(Boolean)){var ks=Object.keys(built);if(ks.length>5)delete built[ks[0]];built[key]=m;}
    return g._want===key?place(m):false;}).catch(function(){return false;});}

export {streets};
