"""Build additive standalone HTML copies, no desktop installer or network."""
from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parent
old=(R/"CAIN-R17.html").read_text(encoding="utf8")
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def insert(html,payload):
 marker="</body>" if "</body>" in html else "</html>"
 assert marker in html
 before,after=html.rsplit(marker,1)
 return before+payload+marker+after
s18=(R/"R18/engine/contract.js").read_text(encoding="utf-8-sig")
s19=(R/"R19/engine/contract.js").read_text(encoding="utf-8-sig")
ui=(R/"research-ui.js").read_text(encoding="utf-8-sig")
assert "</script>" not in s18 and "</script>" not in s19 and "</script>" not in ui
out={}
for version,scripts in [("R18",[s18,ui]),("R19",[s18,s19,ui])]:
 p=R/f"CAIN-{version}.html";assert not p.exists()
 text=insert(old,"\n".join("<script>"+s+"</script>" for s in scripts))
 p.write_bytes(text.encode("utf8"));out[version]={"path":str(p),"sha256":sha(p),"bytes":p.stat().st_size,"base_sha256":sha(R/"CAIN-R17.html")}
(R/"proofs/BUILD-HTML.json").write_text(json.dumps(out,indent=2),encoding="utf8")
print(json.dumps(out))
