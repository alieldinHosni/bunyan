/* Bunyan on a server of one's own: the app and its server together, one command, nothing to install but Node 22+.
     PUBLIC_URL=https://bunyan.example DATA=/var/lib/bunyan/bunyan.db node server/host.mjs
   PORT (8080), HOST (127.0.0.1). It speaks plain HTTP on that port: something in front of it (Caddy, nginx, the host's
   own proxy) gives it the https address, which phones need for the app to install and to be told anything.
   The app served here knows by itself that its server is there: js/data/cloud.js is answered with this address, so
   nothing in the app is edited. Only the app's own files are served: not server/, tests/, tools/ or the notes. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import worker from "./worker.js";
import {open} from "./sqlite.mjs";
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const TYPES={html:"text/html; charset=utf-8",js:"text/javascript; charset=utf-8",json:"application/json; charset=utf-8",webmanifest:"application/manifest+json",webp:"image/webp",png:"image/png",jpg:"image/jpeg",svg:"image/svg+xml",woff2:"font/woff2",wasm:"application/wasm",gz:"application/gzip",txt:"text/plain; charset=utf-8"};
const TOP=/^(index\.html|sw\.js|[\w-]+\.(png|jpg|webp|json|webmanifest))$/,DIRS=/^(js|img|icons|fonts)\//;
export function start(o={}){
  const site=new URL(o.url||process.env.PUBLIC_URL||"http://localhost:8080"),file=o.data===undefined?process.env.DATA||path.join(ROOT,"server","bunyan.db"):o.data;
  const env=Object.assign({DB:open(file),RP_ID:site.hostname,RP_NAME:"Bunyan",ORIGINS:[site.origin].concat(process.env.ORIGINS||[]).join()},o.env||{}),base=site.pathname.replace(/\/+$/,"");
  const srv=http.createServer(async(req,res)=>{
    const out=(st,h,b)=>{res.writeHead(st,Object.assign({"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"},h));res.end(req.method==="HEAD"?undefined:b);};
    try{
      const u=new URL(req.url,site.origin);let p=decodeURIComponent(u.pathname);
      if(base&&(p===base||p.startsWith(base+"/")))p=p.slice(base.length)||"/";
      if(p.startsWith("/api/")){
        const parts=[];let n=0;for await(const c of req){n+=c.length;if(n>9e6){out(413,{},"");req.destroy();return;}parts.push(c);}
        /* Who asks: as the proxy in front says, when one is on this machine; never as the asker says. */
        const h={...req.headers},near=/^(::ffff:)?127\.|^::1$/.test(req.socket.remoteAddress||"");delete h["cf-connecting-ip"];
        h["x-bunyan-from"]=near&&String(h["x-forwarded-for"]||"").split(",").pop().trim()||req.socket.remoteAddress||"";
        const r=await worker.fetch(new Request(site.origin+p+u.search,{method:req.method,headers:h,body:/^(GET|HEAD|OPTIONS)$/.test(req.method)||!n?undefined:Buffer.concat(parts)}),env);
        out(r.status,Object.fromEntries(r.headers),Buffer.from(await r.arrayBuffer()));return;}
      if(!/^(GET|HEAD)$/.test(req.method)){out(405,{},"");return;}
      if(p==="/")p="/index.html";
      const f=p.slice(1);
      if(f==="js/data/cloud.js"){out(200,{"Content-Type":TYPES.js,"Cache-Control":"no-cache"},"var CLOUD={url:"+JSON.stringify(site.origin+base+"/api")+",board:false};export {CLOUD};\n");return;}
      const full=path.join(ROOT,f);
      if(f.includes("\0")||f.split(/[\\/]/).some(x=>x.startsWith("."))||!TOP.test(f)&&!DIRS.test(f)||/(^|\/)test\//.test(f)||!full.startsWith(ROOT+path.sep)){out(404,{},"");return;}
      const st=await fs.promises.stat(full).catch(()=>null);if(!st||!st.isFile()){out(404,{},"");return;}
      const tag='"'+st.size.toString(36)+"-"+Math.round(st.mtimeMs).toString(36)+'"',h={"Content-Type":TYPES[f.split(".").pop()]||"application/octet-stream","Cache-Control":"no-cache",ETag:tag};
      if(req.headers["if-none-match"]===tag){out(304,h);return;}
      out(200,h,req.method==="HEAD"?undefined:await fs.promises.readFile(full));
    }catch(e){if(!res.headersSent)out(e instanceof URIError?400:500,{},"");}});
  return new Promise(ok=>srv.listen(o.port===undefined?+process.env.PORT||8080:o.port,o.host||process.env.HOST||"127.0.0.1",()=>ok({srv,env,site})));}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))start().then(x=>console.log("Bunyan is on port "+x.srv.address().port+" for "+x.site.href));
