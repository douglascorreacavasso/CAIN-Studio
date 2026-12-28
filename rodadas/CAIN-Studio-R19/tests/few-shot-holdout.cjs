"use strict";
// Separate few-shot protocol. Uses frozen R18/R19; no model adjustment after blind seed.
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks");
const R18=require("../R18/engine/contract"),R19=require("../R19/engine/contract");
const seed=Number(process.argv[2]||730941),rand=(function(s){return n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(n*s/4294967296)}})(seed>>>0),n=3;
const truth=f=>{let m=0;for(let r=0;r<8;r++)if(f(Boolean(r&1),Boolean(r&2),Boolean(r&4)))m|=1<<r;return m};
const obs=(m,rows)=>rows.map(row=>({row,value:(m>>row)&1})),all=[0,1,2,3,4,5,6,7];
const digest=x=>crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex");
function evalScalar(ast,v){if(ast.op==="const")return !!ast.v;if(ast.op==="var")return v[ast.i];assert.equal(ast.op,"nand");return !(evalScalar(ast.a,v)&&evalScalar(ast.b,v))}
function independentMask(ast){return truth((...v)=>evalScalar(ast,v))}
function permutation(){const p=[0,1,2];for(let i=2;i>0;i--){const j=rand(i+1);[p[i],p[j]]=[p[j],p[i]]}return p}
function mapTarget(source,p,inv){return truth((...x)=>{let k=0;for(let i=0;i<3;i++)if(x[p[i]]!==Boolean(inv&(1<<i)))k|=1<<i;return Boolean(source&(1<<k))})}
function sensitiveAll(m){return [0,1,2].every(k=>all.some(r=>((m>>r)&1)!==((m>>(r^(1<<k)))&1)))}
const teacher=R18.create(),trainTables=[truth((a,b,c)=>a&&b),truth((a,b,c)=>b!==c),truth((a,b,c)=>a||c)];
for(let i=0;i<3;i++){
 const m=trainTables[i],q={version:2,id:"few-teach-"+i,goal:"operador",context:{n,examples:obs(m,all)},constraints:{budget:100000,maxNodes:31}},r=teacher.request(q);
 const a=r.alternatives.find(x=>x.ast&&independentMask(x.ast)===m);assert(a);teacher.feedback(r.ticket,[{id:a.id,ok:true,receipt:digest({q,m,verified:true}),proof:{domain:"finite_boolean",rows:obs(m,all)}}]);
}
const mem=teacher.memory();
const families=[["multiplexer",truth((a,b,c)=>a?b:c)],["majority",truth((a,b,c)=>Number(a)+Number(b)+Number(c)>=2)],["exactly_two",truth((a,b,c)=>Number(a)+Number(b)+Number(c)===2)]];
assert(families.every(([name,m])=>sensitiveAll(m)&&!trainTables.includes(m)));
const wm=R18.budgetMeter(100000),start=performance.now(),warm=R18.library(3,31,wm),buildMs=performance.now()-start;
function warmAsk(rows,target){
 const examples=obs(target,rows);let used=0,cs=[];
 for(const x of warm.best.values()){used+=examples.length;if(examples.every(e=>((x.mask>>e.row)&1)===e.value))cs.push(x.mask)}
 let question=null,score=-1;
 for(const q of all.filter(r=>!rows.includes(r))){
  used+=cs.length;let on=cs.reduce((s,m)=>s+((m>>q)&1),0),split=Math.min(on,cs.length-on);
  if(split>score&&split>0){score=split;question={row:q}}
 }
 return {status:cs.length===1?"proposed":cs.length?"ambiguous":"unsupported",alternatives:cs.slice(0,8).map(mask=>({mask})),question,used,hypotheses:cs.length}
}
function trial(kind,source,m,initial,caseId){
 const agent=kind==="meta"?R19.create(mem):R18.create(),rows=[...initial];let used=0,result=null,queries=0,ms=0;
 for(let i=0;i<=2;i++){
  const t=performance.now();
  if(kind==="warm")result=warmAsk(rows,m);
  else{
   const goal=kind==="analog"?"analogia":kind==="meta"?"metacriar":"operador";
   const context={n,examples:obs(m,rows),...(kind==="analog"?{sourceTruth:source,sourceRoles:["input-A","input-B","input-C"],targetRoles:["stock","safety","review"]}:{})};
   result=agent.request({version:2,id:caseId+"-"+kind+"-"+i,goal,context,constraints:{budget:100000,maxNodes:31}});
   assert(result.used<=100000);
  }
  ms+=performance.now()-t;used+=result.used;
  if(result.status==="proposed"&&result.alternatives.length===1)break;
  if(i===2||!result.question||rows.includes(result.question.row))break;
  rows.push(result.question.row);queries++;
 }
 let success=false,incorrectProposal=false;
 if(result.status==="proposed"&&result.alternatives.length===1){
  const a=result.alternatives[0];success=a.mask===m;
  if(kind==="analog")success=success&&mapTarget(source,a.role_map,a.invert)===m;
  if(kind==="meta"||kind==="cold")success=success&&!!a.ast&&independentMask(a.ast)===m;
  incorrectProposal=!success;
 }
 const abstained=!success&&!incorrectProposal;
 return {status:result.status,queries,observations:rows.length,used,ms,success,incorrectProposal,abstained,hypotheses:result.hypotheses??null}
}
const results=[];
for(const [family,source] of families)for(let i=0;i<4;i++){
 const expected=mapTarget(source,permutation(),rand(8));assert(sensitiveAll(expected)&&!trainTables.includes(expected));
 const r1=rand(8);let r2=rand(8);while(r2===r1)r2=rand(8);const initial=[r1,r2],id=family+"-"+i;
 results.push({family,case:i,initial,expected,analog:trial("analog",source,expected,initial,id),cold:trial("cold",source,expected,initial,id),warm:trial("warm",source,expected,initial,id),meta:trial("meta",source,expected,initial,id)});
}
function summary(kind){return {solved:results.filter(r=>r[kind].success).length,abstained:results.filter(r=>r[kind].abstained).length,incorrectProposal:results.filter(r=>r[kind].incorrectProposal).length,work:results.reduce((s,r)=>s+r[kind].used,0),queries:results.reduce((s,r)=>s+r[kind].queries,0),ms:results.reduce((s,r)=>s+r[kind].ms,0)}}
const out={seed,trainFamilies:["two_input_and","two_input_xor","two_input_or"],heldoutStructuralFamilies:families.map(x=>x[0]),targetSamplesInitially:2,additionalQueriesMax:2,allTargetsDependOn3Bits:true,warmBaseline:{buildWork:wm.used,buildMs,semanticPrograms:warm.best.size},results,summary:Object.fromEntries(["analog","cold","warm","meta"].map(k=>[k,summary(k)])),scope:"bounded few-example oracle protocol, source analogy has extra structural prior; target-only methods do not; no model tuning from holdout"};
const B=path.resolve(__dirname,"../proofs"),p=path.join(B,"PROOF-FEW-SHOT-"+seed+".json");fs.writeFileSync(p,JSON.stringify(out,null,2));console.log(JSON.stringify({seed,trainFamilies:out.trainFamilies,heldout:out.heldoutStructuralFamilies,warmBaseline:out.warmBaseline,summary:out.summary},null,2));
assert(results.every(r=>["analog","cold","warm","meta"].every(k=>r[k].success||r[k].abstained||r[k].incorrectProposal)));
if(Object.values(out.summary).some(x=>x.incorrectProposal))process.exitCode=2;
