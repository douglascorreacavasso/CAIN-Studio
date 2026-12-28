"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {ReceiverNeural,digest}=require("./receiver-neural-v2.cjs");
const lab=require(process.argv[2]);
const dest=process.argv[3],features=Array.from({length:8},(_,i)=>"fixture-feature-"+i);
const ledger=new Map(), verify=e=>ledger.get(e.receipt)===digest({receiver:e.receiver,project:e.project,schema:e.schema,cycle:e.cycle,x:e.x,y:e.y});
const a=new ReceiverNeural(lab,{receiver:"a",project:"fixture",features,verify}),b=new ReceiverNeural(lab,{receiver:"b",project:"fixture",features,verify});
assert.equal(a.initial_sha,b.initial_sha);assert.notEqual(a.schema,b.schema);assert.equal(a.train().status,"cold_start");assert.equal(a.score(Array(8).fill(.4)).status,"cold_start");
let seed=1868;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const truth=x=>x[0]+.7*x[1]-.9*x[2]>.35?1:0;
function sample(cycle,op,reverse=false){
 const x=Array.from({length:8},rand),y=reverse?1-truth(x):truth(x),e={receiver:op.receiver,project:op.project,schema:op.schema,cycle,x,y};
 e.receipt=digest(e);ledger.set(e.receipt,e.receipt);return e;
}
let first;
for(let c=0;c<10;c++)for(let i=0;i<30;i++){const e=sample(c,a);if(!first)first=e;assert(a.observe(e));}
assert.equal(a.observe(first),false);assert.throws(()=>b.observe(first));assert.throws(()=>a.observe({...first,receipt:"0".repeat(64)}));
const report=a.train();assert.equal(report.status,"candidate_validation");assert(report.accepted);
const reserved=a.export().state.functionalGuard.reserved,validation=digest(a.export().state.functionalGuard.validation);
assert.equal(a.score(Array(8).fill(.4)).status,"consultative");assert.equal(b.score(Array(8).fill(.4)).status,"cold_start");
const holdout=Array.from({length:200},()=>{const x=Array.from({length:8},rand);return{x,y:truth(x)}});
const baseline=lab.functionalBCELoss(a.initial,holdout),trained=lab.functionalBCELoss(a.w.functionalGuard.net,holdout);
assert(trained<baseline);
let reject=null;
for(let c=10;c<18;c++){for(let i=0;i<60;i++)a.observe(sample(c,a,true));const before=digest(a.w.functionalGuard.net),r=a.train();assert.equal(digest(a.w.functionalGuard.validation),validation);if(!r.accepted){assert.equal(digest(a.w.functionalGuard.net),before);reject=r;break;}}
assert(reject,"expected contradictory training rejection");
const saved=JSON.parse(JSON.stringify(a.export()));const restored=new ReceiverNeural(lab,{receiver:"a",project:"fixture",features,verify,saved});
assert.equal(restored.export().sha,saved.sha);assert.throws(()=>new ReceiverNeural(lab,{receiver:"b",project:"fixture",features,verify,saved}));assert.throws(()=>new ReceiverNeural(lab,{receiver:"a",project:"fixture",features,verify,saved:{...saved,sha:"broken"}}));
const order=x=>Array.isArray(x)?x.map(order):x!==null&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,order(x[k])])):x;
const reordered=order(saved);
const fromSorted=new ReceiverNeural(lab,{receiver:"a",project:"fixture",features,verify,saved:reordered});
assert.equal(fromSorted.export().sha,saved.sha);
const {snapshot_format,sha,...legacy}=saved;legacy.sha=digest(legacy);
const migrated=new ReceiverNeural(lab,{receiver:"a",project:"fixture",features,verify,saved:legacy});
assert.equal(migrated.export().sha,saved.sha);
const out={cross_language_sorted_restore:true,legacy_migration:true,status:"PASS_NATIVE_CAIN_MLP_RECEIVER_FIXTURE",native_topology:"8-8-1",initial_sha:a.initial_sha,baseline_bce:baseline,independent_test_bce:trained,validation_cycles:reserved,first_accepted:report,contradictory_training_rejection:reject,independent_profile_samples:b.receipts.length,provenance:"deterministic synthetic classification, not domain results",no_host_promotion:true};
fs.writeFileSync(path.join(dest,"PROOF.json"),JSON.stringify(out,null,2));fs.writeFileSync(path.join(dest,"fixture-state.json"),JSON.stringify(saved));console.log(JSON.stringify(out));
