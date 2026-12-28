"""Real Chromium entry-point smoke. Run only after serial resource gate."""
from pathlib import Path
import json,hashlib,psutil
from playwright.sync_api import sync_playwright,expect
R=Path(__file__).resolve().parents[1]
import os
if os.environ.get("GITHUB_ACTIONS") != "true":
 p=psutil.Process()
 if hasattr(p,"cpu_affinity"):p.cpu_affinity([p.cpu_affinity()[-1]])
 if os.name=="nt":p.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS)
 assert psutil.virtual_memory().available>=10.5*2**30 and psutil.cpu_percent(1)<55
checks=[]
def evaluate(node,values):
 if node["op"]=="const":return bool(node["v"])
 if node["op"]=="var":return values[node["i"]]
 assert node["op"]=="nand";return not(evaluate(node["a"],values) and evaluate(node["b"],values))
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=["--disable-dev-shm-usage"])
 for version in ("R18","R19"):
  page=browser.new_page(viewport={"width":1360,"height":850});errors=[]
  page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto((R/f"CAIN-{version}.html").as_uri(),wait_until="load",timeout=30000)
  expect(page.locator("#go17")).to_be_visible(timeout=30000)
  page.locator("#go17").click();expect(page.locator("#play17")).to_be_visible()
  page.locator("#numbers17").fill("7 5 8 4");page.locator("#target17").fill("24");page.locator("#math17").click();expect(page.locator("#proofMath17")).to_contain_text("24")
  page.locator("#cain-new-open").click();expect(page.locator("#cain-research-panel")).to_be_visible()
  page.locator("#cain-goal").select_option("operador")
  # sparse input must be visibly ambiguous and request additional observations
  page.locator("#cain-run").click();expect(page.locator("#cain-new-status")).to_contain_text("ambiguous")
  page.locator("#cain-context").fill(json.dumps({"n":2,"examples":[{"row":i,"value":int(i!=3)} for i in range(4)]}))
  page.locator("#cain-run").click();expect(page.locator("#cain-new-status")).to_contain_text("proposed")
  result=json.loads(page.locator("#cain-new-result").inner_text())
  alt=result["alternatives"][0];assert alt["mask"]==7
  assert all(evaluate(alt["ast"],[bool(i&1),bool(i&2)])==(i!=3) for i in range(4))
  page.locator("#cain-external-proof").fill(json.dumps({"domain":"finite_boolean","rows":[{"row":i,"value":int(i!=3)} for i in range(4)]}));page.locator("#cain-external-receipt").fill("bad");page.locator("#cain-feedback-ok").click();expect(page.locator("#cain-new-status")).to_contain_text("não gravado")
  sha=hashlib.sha256(json.dumps({"receiver":"browser Python scalar","rows":4,"ast":alt["ast"],"result":"proved"},sort_keys=True).encode()).hexdigest()
  page.locator("#cain-external-receipt").fill(sha);page.locator("#cain-feedback-ok").click();expect(page.locator("#cain-new-status")).to_contain_text("registrado")
  # persisted receipt in local browser storage, not training or new file side effects
  m=page.evaluate("(v)=>JSON.parse(localStorage.getItem('CAIN-lab-'+v+'-receiver-memory-v2'))",version)
  assert any(x["receipt"]==sha for x in m["accepted"])
  page.locator("#cain-goal").select_option("expressivo");page.locator("#cain-run").click();expect(page.locator("#cain-play-effect")).to_be_enabled();expect(page.locator("#cain-new-result")).to_contain_text("pcm_samples")
  page.screenshot(path=str(R/"proofs"/f"UI-{version}.png"))
  page.locator("#cain-new-close").click();expect(page.locator("#cain-research-panel")).to_be_hidden()
  expect(page.locator("#play17")).to_be_visible()
  assert not errors,errors
  checks.append({"version":version,"old_game_preserved":True,"old_math_preserved":True,"new_visible":True,"ambiguous":True,"scalar_receiver":True,"invalid_receipt_rejected":True,"receiver_feedback_persisted":True,"effect_available":True,"js_errors":errors})
  page.close()
 browser.close()
(R/"proofs"/"PROOF-CHROMIUM.json").write_text(json.dumps({"checks":checks,"pass":len(checks)==2,"scope":"headless Chromium standalone user HTML entry; not native WebView2 installer"},indent=2),encoding="utf8")
print(json.dumps(checks))
