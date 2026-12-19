import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
import {board} from "./worker/duet.ts";
import {createPager,olderCursor} from "./app/pager.ts";

const sql=new DatabaseSync(":memory:");
for(const f of readdirSync("drizzle").filter(x=>x.endsWith(".sql")).sort())
  sql.exec(readFileSync("drizzle/"+f,"utf8"));
const db={prepare(q){
  const s=sql.prepare(q);
  let args=[];
  return {bind(...a){args=a;return this},first(){return s.get(...args)},all(){return {results:s.all(...args)}}};
}};
const add=sql.prepare("INSERT INTO ideas(id,sha,topic,proposal,created) VALUES(?, 'test', ?, 'example', 'now')");
let count=0;
for(const n of [0,29,30,31,60,61,65]){
  while(count<n) add.run(++count,String(count));
  let before=0,total=0;
  for(;;){
    const result=await board(db,before);
    assert.equal(result.rows.length,Math.min(n-total,30));
    total+=result.rows.length;
    assert.equal(result.hasOlder,total<n);
    if(!result.hasOlder) break;
    before=result.rows.at(-1).id;
  }
  assert.equal(total,n);
}
for(const invalid of [-1,0,0.5,NaN,Infinity])
  assert.equal((await board(db,invalid)).rows[0].id,65);

let state,override,signal,calls=0;
const pager=createPager(s=>state=s,async(url,options)=>{
  calls++;
  signal=options.signal;
  return override ? override() : Response.json(await board(db,Number(url.split("=")[1])));
});
const check=(first,last,index)=>{
  assert.equal(state.index,index);
  assert.deepEqual(state.data.rows.map(r=>r.id),Array.from({length:first-last+1},(_,i)=>first-i));
};
await pager.load();check(65,36,0);
await pager.load("older");check(35,6,1);
await pager.load("older");check(5,1,2);
assert.equal(olderCursor(state),null);
const stack=state.stack;
await pager.load("newer");check(35,6,1);
await pager.load("older");check(5,1,2);
assert.equal(state.stack,stack);
await pager.load("newer");
add.run(66,"66");
await pager.load();check(35,6,1);
assert.equal(state.stack,stack);
await pager.load("newer");check(66,37,0);
await pager.load("older");check(36,7,1);
assert.deepEqual(state.stack,[0,37]);
for(const bad of [()=>new Response("",{status:503}),()=>new Response("{"),()=>Response.json({})]){
  const old=state;
  override=bad;
  await pager.load("older");
  assert.equal(state.error,true);
  assert.equal(state.data,old.data);
  assert.equal(state.stack,old.stack);
  check(36,7,1);
}
override=null;
await pager.load("latest");check(66,37,0);
let resolve;
override=()=>new Promise(r=>resolve=r);
const previous=calls;
const flight=pager.load("older");
await pager.load("older");await pager.load();
assert.equal(calls,previous+1);
assert.ok(state.loading);
const last=state;
pager.dispose();
assert.ok(signal.aborted);
resolve(Response.json(await board(db,37)));
await flight;
assert.equal(state,last);
console.log("Pagination tests passed");
