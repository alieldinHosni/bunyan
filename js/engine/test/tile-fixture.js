/* A map tile made by hand, for the tests: a street straight across the middle, an avenue
   straight down it, a river along the left edge. Nothing here is a real place. */
function vint(n){var o=[];while(n>127){o.push(n%128+128);n=Math.floor(n/128);}o.push(n);return o;}
function field(n,bytes){return vint(n*8+2).concat(vint(bytes.length),bytes);}
function text(s){return Array.from(new TextEncoder().encode(s));}
function zig(v){return v<0?-2*v-1:2*v;}
function geom(pts,close){
  var o=[],x=0,y=0;pts.forEach(function(p,i){if(i===0)o.push(9);else if(i===1)o.push((pts.length-1)*8+2);o.push(zig(p[0]-x),zig(p[1]-y));x=p[0];y=p[1];});
  if(close)o.push(15);return [].concat.apply([],o.map(vint));}
function layer(name,feats){
  var keys=[],vals=[],b=field(1,text(name));
  feats.forEach(function(f){
    var tags=[];Object.keys(f.p).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k);if(vals.indexOf(f.p[k])<0)vals.push(f.p[k]);tags=tags.concat(vint(keys.indexOf(k)),vint(vals.indexOf(f.p[k])));});
    b=b.concat(field(2,field(2,tags).concat([3*8,f.type],field(4,geom(f.pts,f.type===3)))));});
  keys.forEach(function(k){b=b.concat(field(3,text(k)));});
  vals.forEach(function(v){b=b.concat(field(4,field(1,text(v))));});
  return field(3,b.concat([5*8],vint(4096)));}
function madeTile(){
  var st={"name":"شارع الاختبار","name:latin":"Test Street","class":"primary"};
  return new Uint8Array([].concat(
    layer("water",[{type:3,p:{"class":"river"},pts:[[0,0],[400,0],[400,4096],[0,4096]]}]),
    layer("transportation",[{type:2,p:{"class":"primary"},pts:[[0,2048],[4096,2048]]},{type:2,p:{"class":"minor"},pts:[[2048,0],[2048,4096]]}]),
    layer("transportation_name",[{type:2,p:st,pts:[[0,2048],[4096,2048]]}]),
    layer("poi",[{type:1,p:{"class":"shop"},pts:[[9,9]]}])));}
export {madeTile};
