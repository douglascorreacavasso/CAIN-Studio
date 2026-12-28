/* Local studio panel, deliberately additive to the R17 interface. */
(function(){
"use strict";
const R=globalThis.CainLab19||globalThis.CainLab18,version=globalThis.CainLab19?"R19":"R18";
if(!R)return;
const E=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
const key="CAIN-lab-"+version+"-receiver-memory-v2";
let memory={};try{memory=JSON.parse(localStorage.getItem(key)||"{}")}catch{}
let agent=R.create(memory),last=null;
const nav=document.querySelector("nav"),button=E("button","Pesquisa "+version);
button.id="cain-new-open";if(nav)nav.append(button);else document.body.prepend(button);
const panel=E("section");panel.id="cain-research-panel";panel.hidden=true;
panel.style.cssText="margin:16px auto;padding:20px;max-width:1120px;box-sizing:border-box;background:#111d2f;color:#e9f4ff;border:1px solid #4a6a85;border-radius:14px;font:15px system-ui;box-shadow:0 8px 36px #0008";
const title=E("h2","CAIN "+version+" — pesquisa de operadores, analogia e efeitos");
const intro=E("p","Contrato tipado e local. Hipóteses com poucas pistas, abstenção e consulta ativa. Não há promessa de resolver qualquer objetivo nem de emoção musical. A interface antiga continua disponível.");
const close=E("button","Voltar à bancada anterior");close.id="cain-new-close";
const select=E("select");select.id="cain-goal";select.setAttribute("aria-label","Objetivo de pesquisa");
const supports=[["operador","Síntese de operador"],["analogia","Transferência por analogia"],["expressivo","Efeito sonoro original"]];
if(version==="R19")supports.push(["metacriar","Metacriar por composição de fragmentos"]);
for(const [id,name] of supports){const o=E("option",name);o.value=id;select.append(o)}
const samples={
 operador:{n:3,examples:[{row:0,value:0},{row:1,value:0},{row:2,value:0},{row:3,value:1}]},
 analogia:{n:3,sourceTruth:202,sourceRoles:["contato","forca","sinal"],targetRoles:["revisao","estoque","permissao"],examples:[{row:0,value:0},{row:2,value:1}]},
 expressivo:{duration_ms:260,start_hz:650,end_hz:430,early_rms:.06,late_rms:.17},
 metacriar:{n:3,examples:[{row:0,value:1},{row:1,value:1},{row:2,value:1},{row:3,value:0}]}
};
const textarea=E("textarea");textarea.id="cain-context";textarea.rows=10;textarea.setAttribute("aria-label","Contexto em JSON");textarea.style.cssText="width:100%;box-sizing:border-box;background:#07101f;color:#e5f4ff;border:1px solid #4a6a85;border-radius:8px;padding:10px;font:13px monospace";
const budget=E("input");budget.type="number";budget.value="100000";budget.min="1";budget.max="100000";budget.id="cain-budget";budget.setAttribute("aria-label","Orçamento de busca");
const execute=E("button","Executar pesquisa");execute.id="cain-run";
const status=E("p","Aguardando objetivo.");status.id="cain-new-status";status.setAttribute("role","status");
const output=E("pre");output.id="cain-new-result";output.style.cssText="white-space:pre-wrap;max-height:420px;overflow:auto;background:#07101f;padding:12px;border-radius:8px";
const play=E("button","Ouvir efeito original");play.id="cain-play-effect";play.disabled=true;
const pick=E("select");pick.id="cain-receiver-choice";pick.setAttribute("aria-label","Hipótese avaliada");
const eid=E("input");eid.id="cain-external-receipt";eid.placeholder="SHA-256 de recibo externo";eid.maxLength=64;
const receiverProof=E("textarea");receiverProof.id="cain-external-proof";receiverProof.rows=4;receiverProof.placeholder="Prova JSON do receptor (tabela completa ou descritores medidos)";receiverProof.setAttribute("aria-label","Prova externa JSON");receiverProof.style.cssText="display:block;width:100%;margin:8px 0";
const good=E("button","Registrar aprovação externa");good.id="cain-feedback-ok";
const bad=E("button","Registrar reprovação externa");bad.id="cain-feedback-bad";
const save=E("button","Exportar memória de evidências");save.id="cain-export-memory";
const label=E("p","Feedback somente com recibo externo; a bancada não se autoaprova. As opções propostas nunca são garantias universais.");
const actions=E("div");actions.style.cssText="display:flex;gap:10px;flex-wrap:wrap;align-items:center";
for(const x of [button,close,execute,play,good,bad,save])x.style.cssText="background:#16486b;color:white;border:1px solid #65c8dc;border-radius:8px;padding:9px 12px;cursor:pointer";
actions.append(select, budget,execute,play,save,close);panel.append(title,intro,actions,textarea,status,output,label,pick,eid,receiverProof,good,bad);document.body.append(panel);
function change(){textarea.value=JSON.stringify(samples[select.value],null,2);status.textContent="Exemplo carregado. Edite as observações.";output.textContent="";last=null;pick.replaceChildren();play.disabled=true;good.disabled=bad.disabled=true;}
select.onchange=change;change();
button.onclick=()=>{panel.hidden=false;panel.scrollIntoView({block:"start"})};close.onclick=()=>{panel.hidden=true;button.scrollIntoView({block:"center"})};
execute.onclick=()=>{
 try{
  const q={version:2,id:"ui-"+Date.now(),goal:select.value,context:JSON.parse(textarea.value),constraints:{budget:Number(budget.value),maxNodes:31}};
  last=agent.request(q); const display={...last,alternatives:(last.alternatives||[]).map(x=>{const z={...x};if(z.pcm){z.pcm_samples=z.pcm.length;delete z.pcm}return z})};
  status.textContent=(last.status||"sem status")+" | trabalho medido: "+last.used+" | hipóteses: "+(last.hypotheses??last.alternatives?.length??0);
  if(last.question)status.textContent+=" | Próxima observação sugerida: linha "+last.question.row+" (forneça o valor no JSON)";
  output.textContent=JSON.stringify(display,null,2);pick.replaceChildren();for(const a of last.alternatives||[]){const o=E("option",a.id);o.value=a.id;pick.append(o)}
  play.disabled=!last.alternatives?.some(x=>Array.isArray(x.pcm));good.disabled=bad.disabled=!pick.options.length;
 }catch(e){last=null;status.textContent="Pedido não executado: "+e.message;output.textContent="";play.disabled=true;good.disabled=bad.disabled=true}
};
play.onclick=async()=>{const a=last?.alternatives?.find(x=>Array.isArray(x.pcm));if(!a)return;const ac=new (window.AudioContext||window.webkitAudioContext)();const buf=ac.createBuffer(1,a.pcm.length,a.sample_rate);buf.getChannelData(0).set(Float32Array.from(a.pcm,v=>v/32767));const source=ac.createBufferSource();source.buffer=buf;source.connect(ac.destination);source.onended=()=>ac.close();source.start()};
function feedback(ok){try{if(!last?.ticket)throw Error("Sem recibo pendente");const m=agent.feedback(last.ticket,[{id:pick.value,ok,receipt:eid.value.trim(),...(ok?{proof:JSON.parse(receiverProof.value)}:{})}]);localStorage.setItem(key,JSON.stringify(agent.memory()));status.textContent="Feedback externo registrado. Não é validação universal.";good.disabled=bad.disabled=true;}catch(e){status.textContent="Feedback não gravado: "+e.message}}
good.onclick=()=>feedback(true);bad.onclick=()=>feedback(false);
save.onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(agent.memory(),null,2)],{type:"application/json"}));const a=E("a");a.href=u;a.download="CAIN-"+version+"-memory.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
})();
