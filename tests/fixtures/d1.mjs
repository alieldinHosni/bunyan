/* The database is the one a server of one's own uses (server/sqlite.mjs), in memory. */
import {open} from "../../server/sqlite.mjs";
export function d1(){return open();}
/* The Worker behind a local HTTP port, as wrangler dev would serve it. */
export async function serve(worker,env,port){
  const http=await import("node:http");
  const srv=http.createServer(async(req,res)=>{
    const chunks=[];for await(const c of req)chunks.push(c);
    const body=chunks.length?Buffer.concat(chunks):undefined;
    const r=await worker.fetch(new Request("http://localhost:"+port+req.url,{method:req.method,headers:req.headers,body:req.method==="GET"||req.method==="HEAD"||req.method==="OPTIONS"?undefined:body}),env);
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));});
  await new Promise(ok=>srv.listen(port,ok));
  return srv;}
