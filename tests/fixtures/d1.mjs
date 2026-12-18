/* D1, as far as server/worker.js uses it, on SQLite (node:sqlite) with the real schema:
   prepare(sql).bind(...).first() / .all() / .run(), and batch([...]) in one transaction. */
import {DatabaseSync} from "node:sqlite";
import fs from "fs";
export function d1(){
  const db=new DatabaseSync(":memory:");
  db.exec(fs.readFileSync(new URL("../../server/schema.sql",import.meta.url),"utf8"));
  const stmt=(sql,args=[])=>({
    bind:(...a)=>stmt(sql,a),
    first:async()=>{const r=db.prepare(sql).get(...args);return r?{...r}:null;},
    all:async()=>({results:db.prepare(sql).all(...args).map(r=>({...r}))}),
    run:async()=>{db.prepare(sql).run(...args);return {success:true};}});
  return {prepare:sql=>stmt(sql),batch:async l=>{db.exec("BEGIN");try{for(const s of l)await s.run();db.exec("COMMIT");}catch(e){db.exec("ROLLBACK");throw e;}},raw:db};}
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
