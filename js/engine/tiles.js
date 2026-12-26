/* Bunyan — real streets, read from map tiles
   A vector map tile (the Mapbox Vector Tile format, z14 and up from OpenStreetMap's data)
   read into lines and shapes, in metres east and south of a place. No library: the format
   is small, and only the few layers a run needs are read (js/ui/streetmap.js draws them).
   Pure: bytes in, numbers out. */

/* A protobuf message, field by field: f(number, value, reader) with the value a number or,
   for the length-prefixed ones, a [start, end] in the same bytes. */
function fields(b,at,end,f){
  var p=at;
  var vint=function(){var r=0,m=1,c;do{c=b[p++];r+=(c&127)*m;m*=128;}while(c>127&&p<=end);return r;};
  while(p<end){
    var k=vint(),w=k&7,n=k>>>3;
    if(w===0)f(n,vint());
    else if(w===2){var l=vint();f(n,[p,p+l]);p+=l;}
    else if(w===1){f(n,[p,p+8]);p+=8;}
    else if(w===5){f(n,[p,p+4]);p+=4;}
    else throw new Error("tile: wire "+w);}}
function packed(b,r){var out=[],p=r[0];while(p<r[1]){var v=0,m=1,c;do{c=b[p++];v+=(c&127)*m;m*=128;}while(c>127);out.push(v);}return out;}
var TD=typeof TextDecoder!=="undefined"?new TextDecoder():null;
function str(b,r){return TD.decode(b.subarray(r[0],r[1]));}
function value(b,r){var v=null;fields(b,r[0],r[1],function(n,x){
  if(n===1)v=str(b,x);else if(n===7)v=!!x;else if(n===4||n===5)v=x;else if(n===6)v=x%2?-(x+1)/2:x/2;
  else if(n===3||n===2){var d=new DataView(b.buffer,b.byteOffset+x[0],x[1]-x[0]);v=n===2?d.getFloat32(0,true):d.getFloat64(0,true);}});return v;}

/* A tile's wanted layers: {name: [{type (1 point, 2 line, 3 shape), p: {…}, parts: [[x, y, …]]}]},
   the coordinates 0 to 1 across the tile. */
function readTile(buf,want){
  var b=buf instanceof Uint8Array?buf:new Uint8Array(buf),out={};
  fields(b,0,b.length,function(n,r){if(n===3)layer(r);});
  return out;
  function layer(r){
    var name="",keys=[],vals=[],feats=[],ext=4096;
    fields(b,r[0],r[1],function(n,x){
      if(n===1)name=str(b,x);else if(n===2)feats.push(x);else if(n===3)keys.push(x);else if(n===4)vals.push(x);else if(n===5)ext=x;});
    if(want&&want.indexOf(name)<0)return;
    keys=keys.map(function(x){return str(b,x);});vals=vals.map(function(x){return value(b,x);});
    out[name]=feats.map(function(x){
      var tags=[],type=0,geo=[];
      fields(b,x[0],x[1],function(n,v){if(n===2)tags=packed(b,v);else if(n===3)type=v;else if(n===4)geo=packed(b,v);});
      var p={};for(var i=0;i+1<tags.length;i+=2)p[keys[tags[i]]]=vals[tags[i+1]];
      return {type:type,p:p,parts:shape(geo,ext)};});}
  function shape(g,ext){
    var parts=[],cur=null,x=0,y=0,i=0,z=function(v){return v%2?-(v+1)/2:v/2;};
    while(i<g.length){
      var c=g[i++],id=c&7,k=c>>>3;
      if(id===7){if(cur&&cur.length)cur.push(cur[0],cur[1]);continue;}
      for(;k>0;k--){x+=z(g[i++]);y+=z(g[i++]);
        if(id===1){cur=[];parts.push(cur);}
        cur.push(x/ext,y/ext);}}
    return parts;}}

/* The web map's tile grid: a place in tile units at a zoom, and back. */
function tileXY(lat,lon,z){
  var n=Math.pow(2,z),s=Math.sin(lat*Math.PI/180);
  return [(lon+180)/360*n,(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n];}
function tileLatLon(x,y,z){
  var n=Math.pow(2,z);
  return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,x/n*360-180];}
/* The tiles that cover a box {s, w, n, e}: at the closest zoom (14 at most) that needs no
   more than max of them. */
function tilesFor(box,max){
  for(var z=14;z>=6;z--){
    var a=tileXY(box.n,box.w,z).map(Math.floor),c=tileXY(box.s,box.e,z).map(Math.floor);
    if((c[0]-a[0]+1)*(c[1]-a[1]+1)>max)continue;
    var out=[];for(var y=a[1];y<=c[1];y++)for(var x=a[0];x<=c[0];x++)out.push([z,x,y]);
    return out;}
  return [];}

export {readTile, tileLatLon, tileXY, tilesFor};
