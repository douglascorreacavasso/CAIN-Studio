"use strict";
function rng(seed){return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}}
const train=["inspection-stack","ledger-check","relay-lock"],validation=["checkpoint-merge","gated-paint"],holdout=["checksum-stages","dual-flag-routing","panel-latches","budgeted-cart","keyed-transform","locked-terminal"];
function generate(family,seed,budget=120){
 const r=rng(seed),A=[],eq=(i,v)=>[i,v,v];let initial,limits,target,horizon,domain;
 const a=(role,requires=[],delta=[],assign=[])=>A.push({id:"x"+A.length,role,requires,delta,assign});
 if(family==="inspection-stack"){
  domain="inspection";initial=[0,0,0,0];limits=[3,1,1,1];target=[eq(3,1)];horizon=6;
  const quality=1+r(3);for(let i=1;i<=3;i++)a("prepare",[],[],[[0,i]]);
  a("route",[eq(0,quality)],[],[[1,1]]);a("combine",[eq(1,1)],[],[[2,1]]);a("verify",[eq(2,1)],[],[[3,1]]);
  a("adjust",[eq(1,1)],[],[[1,0]]);
 }else if(family==="ledger-check"){
  domain="bookkeeping";const n=2+r(2);initial=[0,0,0,0];limits=[3,3,3,1];target=[eq(3,1)];horizon=6;
  for(let i=1;i<=3;i++)a("prepare",[],[],[[0,i]]);
  a("route",[eq(0,n)],[],[[1,n]]);a("combine",[eq(1,n)],[],[[2,n]]);a("verify",[eq(2,n)],[],[[3,1]]);
  a("adjust",[],[[1,-1]]);
 }else if(family==="relay-lock"){
  domain="automation";initial=[0,0,0,0,0];limits=[1,1,1,1,1];target=[eq(4,1)];horizon=7;
  a("prepare",[],[],[[0,1]]);a("route",[eq(0,1)],[],[[1,1],[2,1]]);
  a("combine",[eq(1,1),eq(2,1)],[],[[3,1]]);a("verify",[eq(3,1)],[],[[4,1]]);
  for(let i=0;i<4;i++)a("adjust",[eq(i,1)],[],[[i,0]]);
 }else if(family==="checkpoint-merge"){
  domain="simulation";initial=[0,0,0,0];limits=[2,2,1,1];target=[eq(3,1)];horizon=6;
  const t=1+r(2);a("prepare",[],[],[[0,t]]);a("route",[eq(0,t)],[],[[1,t]]);
  a("combine",[eq(1,t)],[],[[2,1]]);a("verify",[eq(2,1)],[],[[3,1]]);
  a("adjust",[],[],[[0,3-t]]);a("adjust",[eq(2,1)],[],[[2,0]]);
 }else if(family==="gated-paint"){
  domain="visual";initial=[0,0,0,0,0];limits=[3,3,1,1,1];target=[eq(4,1)];horizon=7;
  const x=1+r(3),y=1+r(3);for(let i=1;i<=3;i++){a("prepare",[],[],[[0,i]]);a("route",[eq(0,x)],[],[[1,i]])}
  a("combine",[eq(1,y)],[],[[2,1],[3,1]]);a("verify",[eq(2,1),eq(3,1)],[],[[4,1]]);
 }else if(family==="checksum-stages"){
  domain="document";initial=[0,0,0,0];limits=[4,4,1,1];target=[eq(3,1)];horizon=6;
  const x=1+r(4);for(let i=1;i<=4;i++)a("prepare",[],[],[[0,i]]);
  a("route",[eq(0,x)],[],[[1,5-x]]);a("combine",[eq(0,x),eq(1,5-x)],[],[[2,1]]);a("verify",[eq(2,1)],[],[[3,1]]);
  a("adjust",[eq(2,1)],[],[[1,0],[2,0]]);
 }else if(family==="dual-flag-routing"){
  domain="network";initial=[0,0,0,0,0];limits=[1,1,1,1,1];target=[eq(4,1)];horizon=7;
  a("prepare",[],[],[[0,1]]);a("prepare",[],[],[[1,1]]);
  a("route",[eq(0,1)],[],[[2,1]]);a("route",[eq(1,1)],[],[[3,1]]);
  a("combine",[eq(2,1),eq(3,1)],[],[[4,1]]);a("verify",[eq(4,1)],[],[[0,r(2)]]);
  a("adjust",[eq(2,1)],[],[[2,0]]);
 }else if(family==="panel-latches"){
  domain="ui";initial=[0,0,0,0,0];limits=[3,3,1,1,1];target=[eq(4,1)];horizon=7;
  const x=1+r(3),y=1+r(3);
  for(let i=1;i<=3;i++)a("prepare",[],[],[[0,i]]);
  for(let i=1;i<=3;i++)a("route",[eq(0,x)],[],[[1,i]]);
  a("combine",[eq(1,y)],[],[[2,1],[3,1]]);a("verify",[eq(2,1),eq(3,1)],[],[[4,1]]);
  a("adjust",[eq(3,1)],[],[[3,0]]);
 }else if(family==="budgeted-cart"){
  domain="logistics";initial=[0,3,0,0];limits=[3,3,3,1];target=[eq(3,1),eq(2,2+r(2))];horizon=8;
  a("prepare",[[1,1,3]],[[0,1],[1,-1]]);a("route",[[0,1,3]],[[0,-1],[2,1]]);
  a("combine",[[2,1,3]],[],[[3,1]]);a("verify",[eq(3,1)],[],[[3,0]]);
  a("adjust",[[2,1,3]],[[2,-1],[1,1]]);
 }else if(family==="keyed-transform"){
  domain="symbolic";initial=[0,0,0,0];limits=[3,3,1,1];target=[eq(3,1),eq(0,1+r(3))];horizon=6;
  for(let i=1;i<=3;i++)a("prepare",[],[],[[0,i]]);
  a("route",[[0,1,3]],[],[[1,2]]);a("combine",[eq(1,2)],[],[[2,1]]);a("verify",[eq(2,1)],[],[[3,1]]);
  a("adjust",[eq(2,1)],[],[[2,0]]);
 }else if(family==="locked-terminal"){
  domain="constraints";initial=[0,0,0,0];limits=[2,2,1,1];target=[eq(3,1)];horizon=6;
  a("prepare",[],[],[[0,1]]);a("route",[eq(0,1)],[],[[1,1]]);a("combine",[eq(1,1)],[],[[2,1]]);
  // Goal impossible: verification requires state 0==2 but no operation can produce 2.
  a("verify",[eq(0,2),eq(2,1)],[],[[3,1]]);a("adjust",[eq(1,1)],[],[[1,0]]);
 }else throw Error("family");
 for(let i=A.length-1;i>0;i--){const j=r(i+1);[A[i],A[j]]=[A[j],A[i]]}A.forEach((x,i)=>x.id="k-"+i+"-"+r(1000000));
 return {version:3,id:"r24-"+seed,goal:"plan",context:{domain,initial,limits,target,actions:A,horizon},constraints:{budget,alternatives:1}};
}
module.exports={train,validation,holdout,generate};
