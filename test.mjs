import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./dist/server/index.js";

const db=new DatabaseSync(":memory:");
for(const file of readdirSync("drizzle").filter(x=>x.endsWith(".sql")))
  db.exec(readFileSync("drizzle/"+file,"utf8"));
const env={DB:{
  prepare(sql){
    const s=db.prepare(sql);
    return {bind(...args){return {
      first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)}),
      execute:()=>s.columns().length?{results:s.all(...args)}:{meta:s.run(...args)}
    }}};
  },
  batch(stmts){db.exec("BEGIN");try{const result=stmts.map(s=>s.execute());db.exec("COMMIT");return result}catch(e){db.exec("ROLLBACK");throw e}}
}};
const origin="https://test.local";
const call=(path,init={})=>worker.fetch(new Request(origin+path,init),env);
const post=(path,fields)=>call(path,{method:"POST",headers:{origin},body:new URLSearchParams(fields)});
assert.equal((await call("/api/data",{headers:{"x-user-id":"admin"}})).status,401);
assert.equal((await call("/privacy")).status,200);
assert.match(await (await call("/login")).text(),/Вход в Орбиту/);
assert.equal((await post("/email/register",{email:"bad",password:"long password",confirm:"long password"})).status,200);
const fields={email:"demo@example.org",password:"a long test password",confirm:"a long test password",terms:"2026-12-16.1",consent:"2026-12-16.1"};
const registered=await post("/email/register",fields);
assert.equal(registered.status,303);
const cookie=registered.headers.get("set-cookie").split(";")[0];
assert.equal((await call("/api/data",{headers:{cookie}})).status,200);
assert.equal((await call("/api/data",{headers:{"x-user-id":"forged"}})).status,401);
const logged=await post("/email/login",{email:fields.email,password:fields.password});
assert.equal(logged.status,303);
const session=logged.headers.get("set-cookie").split(";")[0];
assert.equal((await call("/email/logout",{method:"POST",headers:{origin,cookie:session},body:new URLSearchParams()})).status,303);
assert.equal((await call("/api/data",{headers:{cookie}})).status,401);
console.log("Standalone authentication, isolation and legal checks passed");
