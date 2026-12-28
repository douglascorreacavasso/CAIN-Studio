"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const P=path.resolve(__dirname,"../native/planning"),R=require(path.join(P,"R24/engine/planner")),L=require(path.join(P,"R19/engine/contract")),mem=JSON.parse(fs.readFileSync(path.join(P,"calibration.json"),"utf8"));
const manifest=JSON.parse(fs.readFileSync(path.join(P,"MANIFEST.json"),"utf8"));
for(const [name,digest] of Object.entries(manifest))assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(P,name))).digest("hex"),digest);
const eq=(i,v)=>[i,v,v],act=(id,role,requires,assign)=>({id,role,requires,delta:[],assign});
const q={version:3,id:"ci-smoke",goal:"plan",context:{domain:"workflow",initial:[0,0,0,0],limits:[2,2,1,1],target:[eq(3,1)],horizon:6,actions:[act("prepare-a","prepare",[],[[0,1]]),act("prepare-b","prepare",[],[[0,2]]),act("route","route",[eq(0,2)],[[1,2]]),act("combine","combine",[eq(1,2)],[[2,1]]),act("verify","verify",[eq(2,1)],[[3,1]])]},constraints:{budget:120,alternatives:1}};
for(const memory of [mem,{}]){
 const r=R.create(memory).request(q);assert.equal(r.status,"proposed");assert(r.used<=120);assert.equal(r.alternatives.length,1);assert.deepEqual(r.alternatives[0].state,[2,2,1,1]);
 // Independently parse permitted state actions and check goal.
 let v=q.context.initial.slice();for(const id of r.alternatives[0].path){const a=q.context.actions.find(x=>x.id===id);assert(a&&a.requires.every(([i,l,h])=>v[i]>=l&&v[i]<=h));for(const [i,z] of a.assign)v[i]=z}assert.deepEqual(v,[2,2,1,1]);
}
const impossible=JSON.parse(JSON.stringify(q));impossible.context.actions.at(-1).requires.push(eq(0,0));assert(R.create(mem).request(impossible).status.startsWith("abstain"));
const malformed=JSON.parse(JSON.stringify(q));malformed.context.actions[0].delta=[[99,1]];assert.throws(()=>R.create(mem).request(malformed));
const old={version:2,id:"legacy-ci",goal:"metacriar",context:{n:2,examples:[{row:0,value:0},{row:1,value:0},{row:2,value:0},{row:3,value:1}]},constraints:{budget:10000,maxNodes:31}};
assert.deepEqual(R.create(mem).request(old),L.create().request(old));
console.log("PASS manifest, adaptive/base, independent replay, abstention, malformed, legacy");
