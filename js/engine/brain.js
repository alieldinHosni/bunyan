/* Bunyan — the chat's trained reader (27 Dec): what a message is most likely asking,
   with a probability for each meaning.

   A small text classifier that runs on the phone, offline. It was trained on sentences
   written for it in English, Egyptian and standard Arabic (tools/brain/*.jsonl, and the
   answer bank's own questions, js/data/faq.js) by tools/brain/train.mjs, which also
   measures it on sentences it never saw. No message ever leaves the phone.

   How it reads: the message, normalised (js/coach/understand.js normalize), is cut into
   its words, its pairs of words and the letter runs inside each word, so a typo or an
   ending it never saw still shares most of its pieces with a word it knows. Each piece
   has a short learned vector; their average is compared with every meaning.

   It never answers by itself and never decides anything about safety, a change to the
   plan or something logged: it only says which of the coach's written answers the words
   point to (js/ui/answers/route-ask.js). */
import {ideas} from "./concepts.js";

var B=1,D=1,C=[],E=null,W=null,V=null,ES=1,WS=1,T=1,ready=false;

function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>15;return h>>>0;}
/* The pieces of a normalised message, as bucket numbers. */
function pieces(f,n){
  var w=String(f||"").toLowerCase().replace(/\d+(?:[.,]\d+)?/g,"0").replace(/[^0-9a-z\u0621-\u064a ]+/g," ").trim().split(/\s+/).filter(Boolean).slice(0,40),o=[],i,j;
  for(i=0;i<w.length;i++){
    o.push(hash("w"+w[i])%n);
    o.push(hash("b"+(i?w[i-1]:"^")+" "+w[i])%n);
    if(i>1)o.push(hash("s"+w[i-2]+" "+w[i])%n);
    if(w[i].length>2){var x="<"+w[i]+">";
      for(var k=3;k<=4;k++)for(j=0;j+k<=x.length;j++)o.push(hash("c"+x.slice(j,j+k))%n);}}
  /* The ideas, each and in pairs: what a sentence joins says more than any one word. */
  var ks=[];w.forEach(function(x){ideas(x).forEach(function(c){if(ks.indexOf(c)<0)ks.push(c);});});ks.sort();
  for(i=0;i<ks.length;i++){o.push(hash("k"+ks[i])%n);o.push(hash("K"+ks[i])%n);for(j=i+1;j<ks.length&&ks.length<14;j++)o.push(hash("k"+ks[i]+"+"+ks[j])%n);}
  if(w.length)o.push(hash("e"+w[w.length-1])%n);
  return o;}
function bytes(b64){var s=atob(b64),a=new Int8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i)<<24>>24;return a;}
/* The weights (js/data/brain.js). */
function load(M){
  B=M.buckets;D=M.dim;C=M.labels;ES=M.es;WS=M.ws;T=M.temp||1;
  E=bytes(M.e);W=bytes(M.w);V=M.bias;ready=true;}
function isLoaded(){return ready;}
function vec(ps){var h=new Float32Array(D),i,j,k;for(i=0;i<ps.length;i++){k=ps[i]*D;for(j=0;j<D;j++)h[j]+=E[k+j];}return h;}
/* How alike two messages are, 0 to 1, by what the reader learned rather than by letters. */
function near(f,g){
  if(!ready)return 0;var a=vec(pieces(f,B)),b=vec(pieces(g,B)),x=0,y=0,z=0;
  for(var j=0;j<D;j++){x+=a[j]*b[j];y+=a[j]*a[j];z+=b[j]*b[j];}return y&&z?x/Math.sqrt(y*z):0;}
/* [{l, p}], likeliest first. */
function guess(f,top){
  if(!ready)return [];
  var ps=pieces(f,B);if(!ps.length)return [];
  var h=vec(ps),q;
  var nm=ES/Math.sqrt(ps.length);
  var z=C.map(function(_,c){var s=V[c];for(q=0;q<D;q++)s+=W[c*D+q]*WS*h[q]*nm;return s/T;});
  var m=Math.max.apply(null,z),sum=0;z=z.map(function(x){var e=Math.exp(x-m);sum+=e;return e;});
  return z.map(function(x,c){return {l:C[c],p:x/sum};}).sort(function(a,b){return b.p-a.p;}).slice(0,top||5);}

export {guess, hash, isLoaded, load, near, pieces};
