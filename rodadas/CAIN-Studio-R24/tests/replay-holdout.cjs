"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const U=path.resolve(__dirname,".."),P=path.join(U,"native/planning"),F=require("./r24-fixtures"),W=require("./receiver"),R=require(path.join(P,"R24/engine/planner")),mem=JSON.parse(fs.readFileSync(path.join(P,"calibration.json"),"utf8"));
const proof=JSON.parse(fs.readFileSync(path.join(U,"proofs/R24-HOLDOUT-PROOF.json"),"utf8"));
let count=0;
for(const row of proof.rows){const q=F.generate(row.family,row.seed,row.budget);assert.equal(W.hash(q),row.inputHash);const oracle=W.exact(q);assert.deepEqual(oracle,row.oracle);
 const outputs={a:R.accountBase(q,W.astar),b:R.accountBase(q),r:R.create(mem).request(q),e:R.create({}).request(q)};
 for(const [k,v] of Object.entries(outputs)){
  const valid=v.alternatives.map(x=>W.inspect(q,x));assert(valid.every(x=>x.ok));assert.equal(v.used,row[k].used);assert.equal(valid.length,row[k].valid);assert.equal(v.status,row[k].status);assert.equal(valid.length>0,row[k].solved);assert.equal(v.route??null,row[k].route);count++;
 }
}
console.log("PASS reproducible frozen holdout, "+count+" solver outputs; no tuning");
