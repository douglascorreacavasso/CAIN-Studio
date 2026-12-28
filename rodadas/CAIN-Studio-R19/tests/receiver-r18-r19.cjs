"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),fs=require("node:fs"),path=require("node:path"),{performance}=require("node:perf_hooks");
const R18=require("../R18/engine/contract"),R19=require("../R19/engine/contract"),Old=require("../R17/engine/contract");
const B=path.resolve(__dirname,"../proofs"),seed=Number(process.argv[2]||839201),rng=(function(s){return n=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return Math.floor(n*s/4294967296)}})(seed>>>0);
const tests=[],traces=[],cases=[];
function gate(name,fn){try{const value=fn();tests.push({name,ok:true,detail:value??null});return value}catch(e){tests.push({name,ok:false,error:e.message});return null}}
function table(n,fn){let m=0;for(let row=0;row<2**n;row++){const bits=Array.from({length:n},(_,j)=>Boolean(row&(1<<j)));if(fn(...bits))m|=1<<row}return m}
function observations(n,m,rows=Array.from({length:2**n},(_,i)=>i)){return rows.map(row=>({row,value:(m>>row)&1}))}
// Independently authored receiver: scalar Boolean evaluation, not engine bitmask implementations.
function evaluate(ast,inputs,depth=0){
 if(!ast||depth>31)throw Error("malformed AST");
 if(ast.op==="var"){assert(Number.isInteger(ast.i)&&ast.i>=0&&ast.i<inputs.length);return Boolean(inputs[ast.i])}
 if(ast.op==="const"){assert(ast.v===0||ast.v===1);return Boolean(ast.v)}
 assert.equal(ast.op,"nand");return !(evaluate(ast.a,inputs,depth+1)&&evaluate(ast.b,inputs,depth+1))
}
function receiveOperator(n,alt,target){if(!alt.ast)return false;const m=table(n,(...v)=>evaluate(alt.ast,v));return m===target&&alt.mask===target}
function digest(x){return crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex")}
function ask(agent,id,goal,context,budget=100000,maxNodes=31){
 const q={version:2,id,goal,context,constraints:{budget,maxNodes}};
 const t=performance.now(),r=agent.request(JSON.parse(JSON.stringify(q))),ms=performance.now()-t;
 assert(Number.isInteger(r.used)&&r.used>=0&&r.used<=budget,"budget invariant");return {r,ms}
}
function teach(agent,id,n,target){
 const {r}=ask(agent,id,"operador",{n,examples:observations(n,target)});
 const alt=r.alternatives.find(a=>receiveOperator(n,a,target));assert(alt,"did not synthesize teacher fixture");
 const receipt=digest({id,n,target,scalarReceiver:true,allRows:2**n,alt});
 agent.feedback(r.ticket,[{id:alt.id,ok:true,receipt,proof:{domain:"finite_boolean",rows:observations(n,target)}}]);return {mask:target,receipt,ast:alt.ast,used:r.used};
}
const training=R18.create(),train=[];
const family=[
 ["and",table(3,(a,b,c)=>a&&b)],["parity2",table(3,(a,b,c)=>b!==c)],["or2",table(3,(a,b,c)=>a||c)],
];
gate("R18 training: receptor verifies full truth table, feedback persisted",()=>{
 for(const [name,target] of family)train.push(teach(training,"train-"+name,3,target));
 assert.equal(training.memory().accepted.length,3);const reload=R18.create(JSON.parse(JSON.stringify(training.memory())));assert.deepEqual(reload.memory().accepted,training.memory().accepted);return train.map(x=>({mask:x.mask,used:x.used}));
});
gate("R18 contradictory examples abstain",()=>{const {r}=ask(R18.create(),"contradict","operador",{n:2,examples:[{row:1,value:0},{row:1,value:1}]});assert.equal(r.status,"contradiction");assert.equal(r.alternatives.length,0);return r.status});
gate("R18 sparse examples request information, no fake certain success",()=>{const {r}=ask(R18.create(),"sparse","operador",{n:3,examples:[{row:0,value:0}]});assert(r.hypotheses>1);assert.equal(r.status,"ambiguous");assert(r.question&&r.question.row!==0);return {hypotheses:r.hypotheses,question:r.question}});
gate("R18 small work budget never claims complete sparse proof",()=>{const {r}=ask(R18.create(),"small","operador",{n:3,examples:[{row:0,value:0}]},1);assert(r.status!=="proposed");return {status:r.status,used:r.used}});
gate("R18 unsupported goal remains unsupported",()=>{const {r}=ask(R18.create(),"unknown","unregistered",{});assert.equal(r.status,"unsupported");assert.equal(r.alternatives.length,0);return r.status});
gate("R18 receiver rejects wrong or replayed tickets",()=>{const a=R18.create(),{r}=ask(a,"feedback","operador",{n:2,examples:observations(2,8)});assert(r.alternatives.length);assert.throws(()=>a.feedback(r.ticket,[{id:r.alternatives[0].id,ok:true,receipt:"not-digest"}]));const z={id:r.alternatives[0].id,ok:false,receipt:digest("negative")};a.feedback(r.ticket,[z]);assert.throws(()=>a.feedback(r.ticket,[z]));assert.equal(a.memory().accepted.length,0);return a.memory().stats});
function independentMap(source,n,p,inv){return table(n,(...target)=>{let index=0;for(let i=0;i<n;i++)if(target[p[i]]!==Boolean(inv&(1<<i)))index|=1<<i;return Boolean(source&(1<<index))})}
function solveQueries(agent,name,goal,n,target,source,c0){
 const rows=[rng(1<<n)];let queries=0,used=0,last;
 for(let t=0;t<=1<<n;t++){
  const context=goal==="analogia"?{...c0,n,sourceTruth:source,examples:observations(n,target,rows)}:{n,examples:observations(n,target,rows)};
  const {r}=ask(agent,name+"-"+t,goal,context);last=r;used+=r.used;
  if(r.status==="proposed"&&r.alternatives.length===1&&r.alternatives[0].mask===target)break;
  const next=r.question?.row;
  if(next===undefined||rows.includes(next))break;
  rows.push(next);queries++;
 }
 const a=last.alternatives.find(z=>z.mask===target);
 const success=last.status==="proposed"&&last.alternatives.length===1&&!!a&&rows.length<=1<<n;
 // For analogies verify the mapping directly using the receiver independent map routine.
 const mappingValid=goal!=="analogia"||!!a&&independentMap(source,n,a.role_map,a.invert)===target;
 const astValid=goal==="analogia"||!!a&&receiveOperator(n,a,target);
 return {success:success&&mappingValid&&astValid,queries,observations:rows.length,used,lastStatus:last.status};
}
function shuffled(n){const p=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=rng(i+1);[p[i],p[j]]=[p[j],p[i]]}return p}
gate("R18 cross-domain analogy independent roles and unseen examples",()=>{
 const source=table(3,(a,b,c)=>a?b:!c),results=[];
 for(let i=0;i<8;i++){
  const target=independentMap(source,3,shuffled(3),rng(8)),roles={sourceRoles:["contact","power","gate"],targetRoles:["review","stock","approve"]};
  const a=solveQueries(R18.create(),"analog-"+i,"analogia",3,target,source,roles);
  const b=solveQueries(R18.create(),"baseline-"+i,"operador",3,target,0,{});
  results.push({seed,i,target,analogy:a,strong_target_only:b});
 }
 traces.push({kind:"analogy",results});assert(results.every(x=>x.analogy.success),"analogy receiver failed");return {solved:results.filter(x=>x.analogy.success).length,total:results.length,queries:results.reduce((s,x)=>s+x.analogy.queries,0),baselineQueries:results.reduce((s,x)=>s+x.strong_target_only.queries,0),baselineSolved:results.filter(x=>x.strong_target_only.success).length}
});
function receiveEffect(alt,target){
 const rate=alt.sample_rate,x=alt.pcm.map(v=>v/32767);
 const section=(lo,hi)=>x.slice(Math.floor(x.length*lo),Math.floor(x.length*hi));
 function stats(v){let changes=0;for(let i=1;i<v.length;i++)if((v[i]>=0)!==(v[i-1]>=0))changes++;return {rms:Math.sqrt(v.reduce((s,y)=>s+y*y,0)/v.length),hz:changes*rate/(2*(v.length-1))}}
 const early=stats(section(.15,.35)),late=stats(section(.65,.85));
 const good=alt.pcm.every(v=>Number.isInteger(v)&&v>=-32767&&v<=32767)&&x.length===Math.round(target.duration_ms*rate/1000)&&Math.abs(early.hz-target.start_hz)<=Math.max(15,target.start_hz*.08)&&Math.abs(late.hz-target.end_hz)<=Math.max(15,target.end_hz*.08)&&Math.abs(early.rms-target.early_rms)<=Math.max(.008,.1*target.early_rms)&&Math.abs(late.rms-target.late_rms)<=Math.max(.008,.1*target.late_rms);
 return {good,early,late,samples:x.length,duration_ms:x.length*1000/rate,peak:Math.max(...x.map(Math.abs))}
}
gate("R18 confirmed analogical evidence persists and transfers",()=>{
 const source=table(3,(a,b,c)=>a?b:!c),target=independentMap(source,3,[2,0,1],3),roles={sourceRoles:["sensor","enable","flag"],targetRoles:["stock","go","review"]},a=R18.create();
 const q={...roles,n:3,sourceTruth:source,examples:observations(3,target)};
 const x=ask(a,"relation-full","analogia",q).r,alt=x.alternatives.find(y=>y.mask===target&&independentMap(source,3,y.role_map,y.invert)===target);
 assert(alt);a.feedback(x.ticket,[{id:alt.id,ok:true,receipt:digest({target,mapping:alt.role_map}),proof:{domain:"finite_boolean",rows:observations(3,target)}}]);
 const b=R18.create(a.memory()),y=ask(b,"relation-reuse","analogia",q).r;
 assert.equal(y.method,"verified_relation_reuse");assert.equal(y.alternatives[0].mask,target);assert(y.used<x.used);return {coldUsed:x.used,reusedUsed:y.used,stored:a.memory().relations.length}
});
gate("R18 original procedural effects measured independently",()=>{
 const targets=[
  {duration_ms:150,start_hz:300,end_hz:450,early_rms:.12,late_rms:.07},
  {duration_ms:260,start_hz:650,end_hz:430,early_rms:.06,late_rms:.17},
  {duration_ms:440,start_hz:200,end_hz:200,early_rms:.18,late_rms:.04},
  {duration_ms:300,start_hz:500,end_hz:700,early_rms:.09,late_rms:.09}
 ];
 const a=R18.create(),results=targets.map((target,i)=>{const {r,ms}=ask(a,"effect-"+i,"expressivo",target);assert(r.alternatives.length===1);const m=receiveEffect(r.alternatives[0],target);assert(m.good);a.feedback(r.ticket,[{id:r.alternatives[0].id,ok:true,receipt:digest({target,measured:m}),proof:{domain:"effect_descriptors",samples:m.samples,start_hz:m.early.hz,end_hz:m.late.hz,early_rms:m.early.rms,late_rms:m.late.rms}}]);return {target,...m,used:r.used,ms}});assert.equal(R18.create(a.memory()).memory().effectProfiles.length,targets.length);
 traces.push({kind:"effects",results});assert(results.every(x=>x.good),"effect descriptor mismatch");return {passed:results.filter(x=>x.good).length,total:results.length,noMusic:true}
});
gate("R18 incompatible chirp range refuses without audio",()=>{const {r}=ask(R18.create(),"bad-effect","expressivo",{duration_ms:100,start_hz:120,end_hz:1800,early_rms:.05,late_rms:.05});assert.equal(r.status,"unsupported");assert.equal(r.alternatives.length,0);return r.status});
gate("R18 legacy route and feedback preserve old entry contract",()=>{
 const b=Old.setup(seed),a=R18.create(),q={version:1,id:"legacy",goal:"rota",context:{board:b},constraints:{budget:9000,fuel:80}},r=a.request(q);
 function validPath(p){if(!Array.isArray(p)||p[0]!==b.start*8||p.at(-1)!==b.exit*8+b.target||p.length>81)return false;for(let i=1;i<p.length;i++){const u=p[i-1]>>3,v=p[i]>>3;if(Math.abs(u%b.n-v%b.n)+Math.abs(Math.floor(u/b.n)-Math.floor(v/b.n))!==1||b.walls.includes(v)||((p[i-1]&7)^(b.effects[b.pads.indexOf(v)]||0))!==(p[i]&7))return false;}return true}
 assert(r.alternatives.length&&r.alternatives.every(x=>validPath(x.path)));a.feedback(r.ticket,r.alternatives.map(x=>({method:x.method.id,ok:true})));assert(Object.keys(a.memory().legacy).length>0);return {routes:r.alternatives.length}
});
const teacherMemory=training.memory(),trainedMasks=new Set(train.map(a=>a.mask));
gate("R19 genuinely new AST structures and independent held-out task",()=>{
 assert(train.length===3,"teacher gate failed");
 const seedDefs=[
  ["negative_conjunction",table(3,(a,b,c)=>!(a&&b&&!c))],
  ["conditional_select",table(3,(a,b,c)=>a?b:c)],
  ["majority",table(3,(a,b,c)=>Number(a)+Number(b)+Number(c)>=2)],
  ["parity3",table(3,(a,b,c)=>a!==b!==c)],
  ["exactly_one",table(3,(a,b,c)=>Number(a)+Number(b)+Number(c)===1)],
  ["all_equal",table(3,(a,b,c)=>a===b&&b===c)]
 ];
 const results=[];let novel=0,composed=0;const warmMeter=R18.budgetMeter(100000),warmStart=performance.now(),warmLib=R18.library(3,31,warmMeter),warmBuildMs=performance.now()-warmStart;
 // Strong baseline R18 exact synthesis on the identical task and budget.
 // Each target is a distinct semantic table not in source training; role permutations test seed robustness.
 for(let i=0;i<seedDefs.length;i++){
  const [family0,target0]=seedDefs[i],target=independentMap(target0,3,shuffled(3),rng(8));
  assert(!trainedMasks.has(target),"held-out collision");
  const ctx={n:3,examples:observations(3,target)},base=ask(R18.create(),"cold-"+i,"operador",ctx),meta=ask(R19.create(teacherMemory),"meta-"+i,"metacriar",ctx);
  const b=base.r.alternatives.find(x=>receiveOperator(3,x,target)),m=meta.r.alternatives.find(x=>receiveOperator(3,x,target));const warm=warmLib.best.get(target),warmValid=warm?receiveOperator(3,warm,target):false;
  if(m){novel++;if(m.parents?.some(p=>/^[a-f0-9]{64}$/.test(p))&&meta.r.method_program?.some(t=>t.node==="join_nand"&&t.attempted_structures>0)&&!meta.r.fallback_used)composed++}
  results.push({family:family0,target,baseline:{success:!!b,used:base.r.used,ms:base.ms,size:b?.size||null},warmBaseline:{success:warmValid,lookupUnits:1,buildUnits:warmMeter.used},meta:{success:!!m,used:meta.r.used,ms:meta.ms,size:m?.size||null,method:meta.r.method,fallback_used:meta.r.fallback_used,parents:m?.parents||[],method_program:meta.r.method_program}});
 }
 traces.push({kind:"heldout",seed,warmBaselineBuildUnits:warmMeter.used,warmBaselineBuildMs:warmBuildMs,results});assert(novel>0);return {solved:novel,total:results.length,composedNotFallback:composed,warmBaselineBuildUnits:warmMeter.used,warmBaselineSolved:results.filter(x=>x.warmBaseline.success).length,baselineSolved:results.filter(x=>x.baseline.success).length,baselineUsed:results.reduce((s,x)=>s+x.baseline.used,0),metaUsed:results.reduce((s,x)=>s+x.meta.used,0),win:results.filter(x=>x.meta.success&&x.baseline.success&&x.meta.used<x.baseline.used).length,loss:results.filter(x=>x.meta.success&&x.baseline.success&&x.meta.used>x.baseline.used).length}
});
gate("R19 persistent second-order method proof is receiver-owned, replay rejected",()=>{
 const a=R19.create(teacherMemory),target=table(3,(x,y,z)=>!(x&&y&&!z)),{r}=ask(a,"meta-receipt","metacriar",{n:3,examples:observations(3,target)}),alt=r.alternatives.find(x=>receiveOperator(3,x,target));
 assert(alt);const decision={id:alt.id,ok:true,receipt:digest({target,proof:"all 8 independent scalar checks",alt}),proof:{domain:"finite_boolean",rows:observations(3,target)}};
 assert.throws(()=>a.feedback(r.ticket,[{...decision,proof:undefined}]));a.feedback(r.ticket,[decision]);assert.throws(()=>a.feedback(r.ticket,[decision]));const m=a.memory();assert(m.metaPlans.length===1&&m.metaPlans[0].ok&&m.accepted.some(x=>x.mask===target));assert.deepEqual(R19.create(JSON.parse(JSON.stringify(m))).memory().metaPlans,m.metaPlans);const next=ask(R19.create(m),"meta-alternate","metacriar",{n:3,examples:observations(3,table(3,(x,y,z)=>x&&y&&z))}).r;assert(next.generated_strategy_candidates.length>=4&&next.generated_strategy_candidates[0].id!==m.metaPlans[0].strategy);return {metaPlans:m.metaPlans.length,accepted:m.accepted.length,firstStrategy:m.metaPlans[0].strategy,nextStrategy:next.generated_strategy_candidates[0].id}
});
gate("R19 sparse unresolved and budget limits remain honest",()=>{
 const a=R19.create(teacherMemory),{r}=ask(a,"meta-low","metacriar",{n:3,examples:[{row:0,value:0}]},1);assert(r.status!=="proposed");return {status:r.status,used:r.used}
});
const proof={schema:"cain-r18-r19-independent-receiver/1",seed,tests,passed:tests.filter(x=>x.ok).length,total:tests.length,training_records:train.length,traces,limitations:["synthetic finite Boolean domains and original single effects only","held-out truth kept outside engine, same tester author for fixture and controller; confirm with root independently","historical R17 not installed or changed","no proof of unrestricted invention, aesthetic emotion or music","no external models or private training"]};
fs.writeFileSync(path.join(B,"PROOF-R18-R19-"+seed+".json"),JSON.stringify(proof,null,2));console.log(JSON.stringify({seed,passed:proof.passed,total:proof.total,results:tests},null,2));
if(proof.passed!==proof.total)process.exitCode=1;
