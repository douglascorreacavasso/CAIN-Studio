"use strict";
const by=id=>document.getElementById(id);
let last=null,working=false;
const eq=(i,v)=>[i,v,v],action=(id,role,requires,assign)=>({id,role,requires,delta:[],assign});
function sample(impossible=false){
 return {version:3,id:impossible?"workflow-impossible":"workflow-example",goal:"plan",context:{domain:"workflow",initial:[0,0,0,0],limits:[2,2,1,1],target:[eq(3,1)],horizon:6,actions:[action("prepare-a","prepare",[],[[0,1]]),action("prepare-b","prepare",[],[[0,2]]),action("route","route",[eq(0,2)],[[1,2]]),action("combine","combine",[eq(1,2)],[[2,1]]),action("verify","verify",[eq(2,1),...(impossible?[eq(0,0)]:[])],[[3,1]])]},constraints:{budget:120,alternatives:1}};
}
function preset(){by("request").value=JSON.stringify(sample(by("preset").value==="impossible"),null,2)}
by("preset").onchange=preset;preset();
const routeNames={verified_adaptive_macro:"Analogia estrutural validada",base_no_evidence:"Busca R22 — sem evidência de transferência suficiente",base_low_budget:"Busca R22 — orçamento reduzido",macro_failed_safe_fallback:"Analogia recusada — fallback R22 seguro",macro_exhausted:"Orçamento insuficiente, sem proposta validada"};
async function post(url,body){const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),o=await r.json();if(!r.ok)throw Error(o.error||"Falha local");return o}
function text(el,s){el.textContent=s}
function reset(){last=null;by("export").disabled=true;by("like").disabled=true;by("dislike").disabled=true;for(const id of ["work","count","verified"])text(by(id),"—");text(by("plans"),"Aguardando resultado.");text(by("receipt"),"—")}
function status(s,kind){text(by("status"),s);by("status").className="badge "+kind}
function running(on){working=on;for(const id of ["run","preset","mode","request","import"])by(id).disabled=on;by("progress-bar").className="bar"+(on?" running":" done");text(by("phase"),on?"Validando contrato e pesquisando — aguarde…":"Execução encerrada.")}
by("import").onchange=async()=>{const f=by("import").files[0];if(!f)return;try{if(f.size>65536)throw Error("Arquivo acima de 64 KiB.");const q=JSON.parse(await f.text());const x=q.request??q;if(x.version!==3||x.goal!=="plan")throw Error("Contrato v3 requerido.");by("request").value=JSON.stringify(x,null,2);status("IMPORTADO","neutral");text(by("phase"),"Arquivo lido. Pressione pesquisar para a validação completa.")}catch(e){status("RECUSADO","error");text(by("phase"),e.message)}finally{by("import").value=""}};
by("run").onclick=async()=>{
 if(working)return;reset();let q;try{q=JSON.parse(by("request").value);if(by("request").value.length>65536)throw Error("Contrato acima de 64 KiB.")}catch(e){status("RECUSADO","error");text(by("phase"),e.message);return}
 running(true);status("PESQUISANDO","neutral");try{
  const o=await post("/plan24",{request:q,mode:by("mode").value});last={request:q,mode:by("mode").value,result:o.result,receipt:o.receipt};
  const r=o.result,p=o.receipt;text(by("work"),r.used+" / "+p.budget);text(by("count"),r.alternatives.length);text(by("verified"),p.verified.length);
  status(r.status==="proposed"?"VERIFICADO":"ABSTENÇÃO",r.status==="proposed"?"":"warn");
  text(by("route"),(routeNames[r.route]||r.route||"Busca tipada")+" · "+o.memory_scope);
  const parent=by("plans");parent.replaceChildren();parent.className="";
  if(!r.alternatives.length){parent.className="empty";text(parent,"Nenhum plano verificado dentro do orçamento. Isso não prova impossibilidade global.")}
  r.alternatives.forEach((a,i)=>{const box=document.createElement("article");box.className="plan";const h=document.createElement("h3");text(h,"Plano "+(i+1)+" · "+a.cost+" ações");box.append(h);const steps=document.createElement("div");steps.className="steps";a.path.forEach((v,j)=>{if(j){const arrow=document.createElement("span");arrow.className="arrow";text(arrow,"→");steps.append(arrow)}const el=document.createElement("span");el.className="step";text(el,v);steps.append(el)});box.append(steps);const state=document.createElement("div");state.className="state";text(state,"Estado verificado: "+JSON.stringify(a.state));box.append(state);parent.append(box)});
  text(by("receipt"),JSON.stringify({receipt:p,method:r.method_program,resources:o.resources},null,2));by("export").disabled=false;by("like").disabled=!r.alternatives.length;by("dislike").disabled=!r.alternatives.length;text(by("feedback-note"),"Preferência local; não altera o motor, pesos ou calibração.");await history();
 }catch(e){status("RECUSADO","error");text(by("route"),e.message);text(by("phase"),e.message)}finally{running(false)}
};
by("export").onclick=()=>{if(!last)return;const file=new Blob([JSON.stringify(last,null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(file);a.download="CAIN-R24-recibo-"+last.receipt.receipt.slice(0,12)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
async function rating(r){if(!last)return;try{const x=await post("/plan24-feedback",{receipt:last.receipt.receipt,rating:r});text(by("feedback-note"),"Avaliação registrada. "+x.scope);by("like").disabled=true;by("dislike").disabled=true;await history()}catch(e){text(by("feedback-note"),e.message)}}
by("like").onclick=()=>rating("useful");by("dislike").onclick=()=>rating("not_useful");
async function history(){try{const o=await post("/plan24-history",{}),box=by("history");box.replaceChildren();text(by("history-note"),o.node_available?"Node.js detectado; recibos deste perfil.":"Node.js não detectado; R19 segue disponível.");for(const v of o.history.slice().reverse()){const row=document.createElement("div");row.className="history-row";for(const [i,val] of [v.status,v.route,v.used+" / "+v.budget,v.rating||"Sem avaliação"].entries()){const el=document.createElement(i?"span":"strong");text(el,val);row.append(el)}box.append(row)}if(!o.history.length)text(box,"Nenhum recibo ainda.")}catch(e){text(by("history-note"),e.message)}}
by("refresh").onclick=history;history();
