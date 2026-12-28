"use strict";
/* Family-disjoint task generator. All labels are generated structurally, no solver uses oracle. */
const {transit}=require("./receiver");
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}}
const train=["assembly-chain","material-transfer","palette-pair"],validation=["numeric-offset","cross-gate"],holdout=["switch-network","graph-resource","layout-packing","recipe-branch","math-coupled","isolated-target"];
function generate(family,seed,budget=450){
 const r=rng(seed),A=[];let initial,limits,target,horizon,domain;
 const a=(role,requires=[],delta=[],assign=[])=>A.push({id:"op"+A.length,role,requires,delta,assign});
 const eq=(i,v)=>[i,v,v],roles=["prepare","route","combine","verify","adjust"];
 if(family==="assembly-chain"){
  domain="factory";initial=[0,0,0,0];limits=[1,1,1,1];target=[eq(3,1)];horizon=6;
  for(let i=0;i<4;i++)a(roles[i],i?[eq(i-1,1)]:[],[],[[i,1]]);
  for(let i=0;i<3;i++)a("adjust",[eq(i,1)],[],[[i,0]]);
 }else if(family==="material-transfer"){
  domain="stock";const n=2+r(3);initial=[n,0,0,0];limits=[n,n,n,1];target=[eq(2,n),eq(3,1)];horizon=n*2+1;
  a("prepare",[[0,1,n]],[[0,-1],[1,1]]);a("route",[[1,1,n]],[[1,-1],[2,1]]);
  a("verify",[eq(2,n)],[],[[3,1]]);a("adjust",[[2,1,n]],[[1,1],[2,-1]]);
 }else if(family==="palette-pair"){
  domain="design";const x=1+r(3),y=1+r(3);initial=[0,0,0,0];limits=[3,3,1,1];target=[eq(0,x),eq(1,y),eq(3,1)];horizon=5;
  for(let i=1;i<=3;i++){a("prepare",[],[],[[0,i]]);a("adjust",[],[],[[1,i]])}
  a("combine",[eq(0,x),eq(1,y)],[],[[2,1]]);a("verify",[eq(2,1)],[],[[3,1]]);
 }else if(family==="numeric-offset"){
  domain="math";initial=[0,1,0];limits=[8,8,8];target=[eq(0,4+r(3)),eq(1,2+r(3)),eq(2,1)];horizon=8;
  for(let i=0;i<3;i++){a(roles[i],[],[[i,1]]);a("adjust",[],[[i,-1]])}a("combine",[[1,1,8]],[[0,2],[1,-1]]);
 }else if(family==="cross-gate"){
  domain="workflow";initial=[0,0,0,0,0];limits=[1,1,1,1,1];target=[eq(4,1)];horizon=6;
  a("prepare",[],[],[[0,1]]);a("route",[],[],[[1,1]]);a("combine",[eq(0,1),eq(1,1)],[],[[2,1]]);
  a("adjust",[eq(1,1)],[],[[3,1]]);a("verify",[eq(2,1),eq(3,1)],[],[[4,1]]);
  a("adjust",[eq(0,1)],[],[[0,0]]);
 }else if(family==="switch-network"){
  domain="logic";initial=Array(5).fill(0);limits=Array(5).fill(1);target=[eq(3,1),eq(4,1),eq(0,r(2))];horizon=8;
  for(let i=0;i<5;i++)for(let v=0;v<2;v++)a(roles[(i+v)%5],i>1?[eq((i-1)%5,1)]:[],[],[[i,v]]);
  a("combine",[eq(0,1)],[],[[2,1],[4,1]]);
 }else if(family==="graph-resource"){
  domain="routing";const pos=r(3),dest=3+r(3);initial=[pos,3+r(2),0];limits=[5,4,1];target=[eq(0,dest),eq(2,1)];horizon=8;
  for(let i=0;i<6;i++)for(const j of [(i+1)%6,(i+5)%6])a("route",[eq(0,i),[1,1,4]],[[1,-1]],[[0,j]]);
  for(let i=0;i<6;i+=2)a("prepare",[eq(0,i)],[],[[1,4]]);
  a("verify",[eq(0,dest)],[],[[2,1]]);
 }else if(family==="layout-packing"){
  domain="layout";const x=1+r(3),y=1+r(3);initial=[0,0,0,0,0];limits=[3,3,1,1,1];target=[eq(0,x),eq(1,y),eq(4,1)];horizon=7;
  for(let i=1;i<=3;i++){a("prepare",[eq(2,0)],[],[[0,i]]);a("route",[eq(3,0)],[],[[1,i]])}
  a("combine",[eq(0,x),eq(1,y)],[],[[2,1],[3,1]]);
  a("verify",[eq(2,1),eq(3,1)],[],[[4,1]]);
  a("adjust",[eq(2,1)],[],[[2,0],[3,0],[4,0]]);
 }else if(family==="recipe-branch"){
  domain="recipe";initial=Array(6).fill(0);limits=Array(6).fill(1);target=[eq(5,1),eq(0,r(2))];horizon=9;
  for(let i=0;i<2;i++)a("prepare",[],[],[[i,1]]);
  a("route",[eq(0,1)],[],[[2,1]]);a("route",[eq(1,1)],[],[[3,1]]);
  a("combine",[eq(2,1),eq(3,1)],[],[[4,1]]);
  a("verify",[eq(4,1)],[],[[5,1]]);a("adjust",[eq(5,1)],[],[[0,0]]);
  a("adjust",[eq(1,1)],[],[[2,0]]);
 }else if(family==="math-coupled"){
  domain="algebra";initial=[r(3),1+r(2),r(2),0];limits=[7,7,7,1];horizon=7;
  for(let i=0;i<3;i++){a("prepare",[],[[i,1]]);a("adjust",[],[[i,-1]])}
  a("combine",[[0,1,7]],[[0,-1],[1,2]]);a("route",[[1,2,7]],[[1,-2],[2,1]]);
  a("verify",[[2,2,7]],[],[[3,1]]);
  // Generate target from a real randomized legal walk of at most six transitions, independently.
  let v=initial.slice();for(let i=0;i<6;i++){const options=A.map(x=>transit({limits},v,x)).filter(Boolean);if(options.length)v=options[r(options.length)]}
  target=v.map((z,i)=>eq(i,z));
 }else if(family==="isolated-target"){
  domain="constraint";initial=[0,0,0];limits=[3,3,1];target=[eq(2,1)];horizon=6;
  for(let i=0;i<2;i++){a("prepare",[],[[i,1]]);a("adjust",[],[[i,-1]])}a("combine",[],[[0,1],[1,1]]);
 }else throw Error("unknown family");
 // Randomize operation order and identifiers (not semantic labels).
 for(let i=A.length-1;i>0;i--){let j=r(i+1);[A[i],A[j]]=[A[j],A[i]]}
 A.forEach((x,i)=>x.id="step-"+i+"-"+r(1000000));
 return {version:3,id:"case-"+seed,goal:"plan",context:{domain,initial,limits,target,actions:A,horizon},constraints:{budget,alternatives:4}};
}
module.exports={generate,train,validation,holdout};
