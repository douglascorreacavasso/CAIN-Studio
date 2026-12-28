"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks");
const R18=require("../R18/engine/contract"),OldMeta=require("../R19/engine/contract-pre-evidence-router"),NewMeta=require("../R19/engine/contract");
const seed=Number(process.argv[2]||891307),r=(function(s){return n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(n*s/4294967296)}})(seed>>>0);
const all=[0,1,2,3,4,5,6,7],table=fn=>all.reduce((m,i)=>fn(!!(i&1),!!(i&2),!!(i&4))?m|(1<<i):m,0);
const observe=(m,rows)=>rows.map(row=>({row,value:(m>>row)&1}));
const hash=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
function scalar(a,v){if(a.op==="const")return !!a.v;if(a.op==="var")return v[a.i];assert.equal(a.op,"nand");return !(scalar(a.a,v)&&scalar(a.b,v))}
function astMask(a){return table((...v)=>scalar(a,v))}
function transform(source,p,inv){return table((...v)=>{let k=0;for(let i=0;i<3;i++)if(v[p[i]]!==Boolean(inv&(1<<i)))k|=1<<i;return !!(source&(1<<k))})}
function shuffle(){let a=[0,1,2];for(let i=2;i>0;i--){let j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const train=[table((a,b,c)=>a&&b),table((a,b,c)=>b!==c),table((a,b,c)=>a||c)],teacher=R18.create();
for(let i=0;i<train.length;i++){
 const m=train[i],q=teacher.request({version:2,id:"fresh-train-"+i,goal:"operador",context:{n:3,examples:observe(m,all)},constraints:{budget:100000,maxNodes:31}}),a=q.alternatives.find(x=>x.ast&&astMask(x.ast)===m);
 assert(a);teacher.feedback(q.ticket,[{id:a.id,ok:true,receipt:hash({m,all:8}),proof:{domain:"finite_boolean",rows:observe(m,all)}}])
}
const mem=teacher.memory(),newAgent=NewMeta.create(mem),oldAgent=OldMeta.create(mem),analogBaseline=R18.create();
const m=R18.budgetMeter(100000),t=performance.now(),dictionary=R18.library(3,31,m),buildMs=performance.now()-t;
function warm(q){const obs=q.context.examples;let used=0;const cs=[];
 for(const x of dictionary.best.values()){used+=obs.length;if(obs.every(e=>((x.mask>>e.row)&1)===e.value))cs.push(x)}
 const seen=new Set(obs.map(x=>x.row));let question=null,score=0;
 for(const i of all.filter(i=>!seen.has(i))){used+=cs.length;const on=cs.reduce((v,x)=>v+((x.mask>>i)&1),0),z=Math.min(on,cs.length-on);if(z>score){score=z;question={row:i}}}
 return {status:cs.length===1?"proposed":cs.length?"ambiguous":"unsupported",alternatives:cs.slice(0,8),hypotheses:cs.length,question,used}
}
// Three structural functions not trained, and not the earlier MUX/majority/exactly-two families.
const families=[
 ["implication_gate",table((a,b,c)=>(!a||b)&&c)],
 ["guarded_parity",table((a,b,c)=>a&&(b!==c))],
 ["conditional_or_xor",table((a,b,c)=>a?(b!==c):(b||c))]
];
assert(families.every(([_,x])=>!train.includes(x)&&[0,1,2].every(k=>all.some(i=>((x>>i)&1)!==((x>>(i^(1<<k)))&1)))));
function evaluate(mode,prior,source,target,initial,id,maxQueries=2){
 const rows=[...initial];let used=0,ms=0,res,queries=0,build=0,cacheHits=0;const strategies=[];
 for(let j=0;j<=maxQueries;j++){
  const context={n:3,examples:observe(target,rows),...(prior?{sourceTruth:source,sourceRoles:["signal","condition","safety"],targetRoles:["inventory","gate","review"]}:{})};
  const q={version:2,id:id+"-"+mode+"-"+j,goal:"metacriar",context,constraints:{budget:100000,maxNodes:31}};
  const now=performance.now();
  if(mode==="router")res=newAgent.request(q);
  else if(mode==="old_meta")res=oldAgent.request({...q,context:{n:3,examples:context.examples}});
  else if(prior)res=analogBaseline.request({...q,goal:"analogia"});
  else res=warm(q);
  ms+=performance.now()-now;used+=res.used;build+=res.cache_build_work||0;cacheHits+=+!!res.cache_hit;strategies.push(res.evidence_route||res.method||"warm_baseline");
  if(res.status==="proposed"&&res.alternatives.length===1)break;
  if(j===maxQueries||!res.question||rows.includes(res.question.row))break;
  rows.push(res.question.row);queries++;
 }
 let success=false,wrong=false;
 if(res.status==="proposed"&&res.alternatives.length===1){
  const x=res.alternatives[0];success=x.mask===target;
  if(x.ast)success=success&&astMask(x.ast)===target;
  if(x.role_map)success=success&&transform(source,x.role_map,x.invert)===target;
  wrong=!success
 }
 return {used,ms,queries,observations:rows.length,status:res.status,success,abstained:!success&&!wrong,wrong,build,cacheHits,strategies}
}
let cases=[];
for(const [family,source] of families)for(let i=0;i<4;i++){
 const target=transform(source,shuffle(),r(8));assert(!train.includes(target));const prior=i%2===0;
 const a=r(8);let b=r(8);while(b===a)b=r(8);const initial=[a,b],id=family+"-"+i;
 // Same exact context and query budget for routed strategy and matched baseline.
 const router=evaluate("router",prior,source,target,initial,id);
 const baseline=evaluate("baseline",prior,source,target,initial,id);
 const old=prior?null:evaluate("old_meta",false,source,target,initial,id);
 cases.push({family,i,prior,target,initial,router,baseline,old})
}
const summarize=(xs,key)=>({solved:xs.filter(x=>x[key].success).length,abstained:xs.filter(x=>x[key].abstained).length,wrong:xs.filter(x=>x[key].wrong).length,used:xs.reduce((s,x)=>s+x[key].used,0),queries:xs.reduce((s,x)=>s+x[key].queries,0),cacheHits:xs.reduce((s,x)=>s+x[key].cacheHits,0),build:xs.reduce((s,x)=>s+x[key].build,0)});
const pri=cases.filter(x=>x.prior),iso=cases.filter(x=>!x.prior);
const low=newAgent.request({version:2,id:"guard-tiny",goal:"metacriar",context:{n:3,examples:[{row:0,value:0}]},constraints:{budget:1,maxNodes:31}});
assert(low.used<=1&&low.status!=="proposed");
const out={schema:"cain-r19-evidence-router-holdout/1",seed,families:families.map(x=>x[0]),trainMasks:train,initialSamples:2,additionalQueriesMax:2,priorCases:pri.length,targetOnlyCases:iso.length,warmBaselineBuildUnits:m.used,warmBaselineBuildMs:buildMs,summary:{prior:{router:summarize(pri,"router"),samePriorBaseline:summarize(pri,"baseline")},isolated:{router:summarize(iso,"router"),warmBaseline:summarize(iso,"baseline"),oldMeta:summarize(iso,"old")}},tinyBudget:{status:low.status,used:low.used},cases,scope:"new frozen seed/families; same prior and query budget; semantic cache is operational algorithm memory, not new learned weights"};
fs.writeFileSync(path.resolve(__dirname,"../proofs","PROOF-ROUTER-"+seed+".json"),JSON.stringify(out,null,2));console.log(JSON.stringify({seed,families:out.families,summary:out.summary,warmBaselineBuildUnits:m.used,tinyBudget:out.tinyBudget},null,2));
assert(cases.every(x=>!x.router.wrong&&!x.baseline.wrong&&(!x.old||!x.old.wrong)));
