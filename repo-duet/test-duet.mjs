import {DatabaseSync} from "node:sqlite";
import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
import {rpc} from "./worker/duet.ts";
const sql=new DatabaseSync(":memory:");
for(const f of readdirSync("drizzle").filter(x=>x.endsWith(".sql")).sort())sql.exec(readFileSync("drizzle/"+f,"utf8"));
const db={prepare(q){const s=sql.prepare(q);let args=[];return {bind(...a){args=a;return this},first(){return s.get(...args)},all(){return {results:s.all(...args)}}}}};
async function call(name,a={},auth=true){
const r=await rpc(new Request("https://example.org/mcp",{method:"POST",headers:auth?{"oai-authenticated-user-id":"test"}:{},body:JSON.stringify({id:1,method:"tools/call",params:{name,arguments:a}})}),db);
const {result}=await r.json();return result.isError?false:JSON.parse(result.content[0].text)}
const sha="a".repeat(40),p={sha,topic:"Test",proposal:"A"},b={sha,id:1,review:"B"};
assert.equal(await call("propose",p,false),false);
assert.equal((await call("propose",p)).id,1);
assert.equal(await call("propose",{...p,topic:"other"}),false);
assert.equal((await call("board")).pending.sha,sha);
assert.equal(await call("review",{...b,sha:"b".repeat(40)}),false);
assert.equal((await call("review",b)).id,1);
assert.equal(await call("review",b),false);
assert.equal((await call("board")).rows[0].review,"B");
assert.equal(await call("propose",p),false);
assert.equal((await call("propose",{...p,topic:"other"})).id,3);
console.log("10 assertions passed");
