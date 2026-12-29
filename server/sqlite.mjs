/* Bunyan server — D1, as far as worker.js uses it, on SQLite (node:sqlite, Node 22 or newer) with the real schema:
   prepare(sql).bind(...).first() / .all() / .run(), and batch([...]) in one transaction. For a server of one's own
   (host.mjs) and for the tests. */
import {DatabaseSync} from "node:sqlite";
import fs from "node:fs";
export function open(file){
  const db=new DatabaseSync(file||":memory:");
  if(file)db.exec("PRAGMA journal_mode=WAL;PRAGMA busy_timeout=4000;");
  db.exec(fs.readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
  const stmt=(sql,args=[])=>({
    bind:(...a)=>stmt(sql,a),
    first:async()=>{const r=db.prepare(sql).get(...args);return r?{...r}:null;},
    all:async()=>({results:db.prepare(sql).all(...args).map(r=>({...r}))}),
    run:async()=>{const r=db.prepare(sql).run(...args);return {success:true,meta:{changes:Number(r.changes)}};},
    now:()=>db.prepare(sql).run(...args)});
  return {prepare:sql=>stmt(sql),batch:async l=>{db.exec("BEGIN");try{for(const s of l)s.now();db.exec("COMMIT");}catch(e){db.exec("ROLLBACK");throw e;}},raw:db};}
