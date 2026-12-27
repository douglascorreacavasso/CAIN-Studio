"""CAIN Autotelic V0.1.2 - local desktop launcher and executable self-test."""
# Janela do Windows • infraestrutura Codex, 27/12/2026
"""Moldura Windows para a janela principal. Mantém cliente, eventos e menu do sistema."""
def janela_desktop(app):
    import sys
    if sys.platform != "win32":
        return app
    if hasattr(app, "winfo_id"):
        def attach():
            import ctypes as c
            root = c.windll.user32.GetAncestor(app.winfo_id(), 2)
            if root:
                _moldura_windows(root, app)
        app.bind("<Map>", lambda e: attach() if e.widget is app else None, add="+")
        app.after(60, attach)
    elif hasattr(app.events, "before_show"):
        def attach():
            if hasattr(app.native, "Handle"):
                _moldura_windows(int(app.native.Handle.ToInt64()), app)
        app.events.before_show += attach
    return app


def _moldura_windows(hwnd, owner):
    import ctypes as c
    from ctypes import wintypes as w
    import logging
    if getattr(owner, "_desktop_frame_hwnd", None) == hwnd:
        return
    u, g, cc = (c.WinDLL(x) for x in ("user32", "gdi32", "comctl32"))
    ptr, num, uint, rect = c.c_void_p, c.c_ssize_t, c.c_size_t, w.RECT
    callback = c.WINFUNCTYPE(num, ptr, w.UINT, uint, num, uint, uint)
    def api(lib, name, out, *types):
        fn = getattr(lib, name)
        fn.restype, fn.argtypes = out, types
        return fn
    forward = api(cc, "DefSubclassProc", num, ptr, w.UINT, uint, num)
    install = api(cc, "SetWindowSubclass", w.BOOL, ptr, callback, uint, uint)
    remove = api(cc, "RemoveWindowSubclass", w.BOOL, ptr, callback, uint)
    region = api(u, "SetWindowRgn", c.c_int, ptr, ptr, w.BOOL)
    rounded = api(g, "CreateRoundRectRgn", ptr, *([c.c_int] * 6))
    box = api(g, "CreateRectRgn", ptr, *([c.c_int] * 4))
    union = api(g, "CombineRgn", c.c_int, ptr, ptr, ptr, c.c_int)
    delete = api(g, "DeleteObject", w.BOOL, ptr)
    zoom = api(u, "IsZoomed", w.BOOL, ptr)
    iconic = api(u, "IsIconic", w.BOOL, ptr)
    bounds = api(u, "GetWindowRect", w.BOOL, ptr, c.POINTER(rect))
    dc_for = api(u, "GetWindowDC", ptr, ptr)
    release = api(u, "ReleaseDC", c.c_int, ptr, ptr)
    paint = api(u, "FillRect", c.c_int, ptr, c.POINTER(rect), ptr)
    brush = api(g, "CreateSolidBrush", ptr, w.DWORD)
    font = api(g, "GetStockObject", ptr, c.c_int)
    select = api(g, "SelectObject", ptr, ptr, ptr)
    text = api(u, "DrawTextW", c.c_int, ptr, w.LPCWSTR, c.c_int, c.POINTER(rect), w.UINT)
    color = api(g, "SetTextColor", w.DWORD, ptr, w.DWORD)
    mode = api(g, "SetBkMode", c.c_int, ptr, c.c_int)
    title = api(u, "GetWindowTextW", c.c_int, ptr, w.LPWSTR, c.c_int)
    post = api(u, "PostMessageW", w.BOOL, ptr, w.UINT, uint, num)
    style = api(u, "GetWindowLongW", w.LONG, ptr, c.c_int)
    position = api(u, "SetWindowPos", w.BOOL, ptr, ptr, *([c.c_int] * 5))
    dpi = api(u, "GetDpiForWindow", w.UINT, ptr) if hasattr(u, "GetDpiForWindow") else lambda h: 96
    adjust = api(u, "AdjustWindowRectExForDpi", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD, w.UINT) if hasattr(u, "AdjustWindowRectExForDpi") else None
    classic = api(u, "AdjustWindowRectEx", w.BOOL, c.POINTER(rect), w.DWORD, w.BOOL, w.DWORD)
    last = None

    def frame(h, msg, wp, lp, ident, data):
        nonlocal last
        try:
            if msg == 0x82:  # WM_NCDESTROY
                remove(h, proc, ident)
            elif msg in (0x83, 5, 0x85, 0x86, 0x84, 0xa1, 0xae, 0xaf):
                flags = style(h, -16)
                if flags & 0xc00000 != 0xc00000 or iconic(h) or u.GetMenu(w.HWND(h)):
                    return forward(h, msg, wp, lp)
                scale = (dpi(h) or 96) / 96
                full = bool(zoom(h))
                edge = round((8 if full else 3) * scale)
                bar, button, radius = round(27*scale), round(42*scale), round(14*scale)
                # Preserve native client margins. WinForms uses these to recover RestoreBounds.
                if not full:
                    margins = rect()
                    args = (c.byref(margins), flags, False, style(h, -20))
                    valid = adjust(*args, dpi(h) or 96) if adjust else classic(*args)
                    if valid and margins.right > 0 and -margins.top > margins.right:
                        edge = margins.right
                        bar = -margins.top - edge
                if msg == 0x83 and lp:  # WM_NCCALCSIZE
                    r = c.cast(lp, c.POINTER(rect)).contents
                    r.left += edge
                    r.right -= edge
                    r.top += edge + bar
                    r.bottom -= edge
                    return 0
                r = rect()
                bounds(h, c.byref(r))
                width, height = r.right-r.left, r.bottom-r.top
                if msg == 5 and width > 60 and height > 60:
                    key = (width, height, full, radius)
                    if last != key:
                        last = key
                        if full:
                            region(h, None, True)
                        else:
                            top = rounded(0, 0, width+1, height+1, radius*2, radius*2)
                            bottom = box(0, radius, width, height)
                            if top and bottom and union(top, top, bottom, 2) and region(h, top, True):
                                top = None  # Windows owns the region after success.
                            if top:
                                delete(top)
                            if bottom:
                                delete(bottom)
                elif msg in (0x85, 0x86, 0xae, 0xaf):
                    dc = dc_for(h)
                    if dc:
                        bg = brush(0x261a10)
                        old = select(dc, font(17))
                        try:
                            for band in ((0,0,width,edge+bar),(0,edge+bar,edge,height),
                                         (width-edge,edge+bar,width,height),(edge,height-edge,width-edge,height)):
                                paint(dc, c.byref(rect(*band)), bg)
                            mode(dc, 1)
                            color(dc, 0xefe5da)
                            caption = c.create_unicode_buffer(300)
                            title(h, caption, len(caption))
                            right = width-edge
                            text(dc, caption.value, -1, c.byref(rect(radius,edge,right-3*button,edge+bar)), 0x8824)
                            for i, label in enumerate(("×", "❐" if full else "□", "–")):
                                x = right-(i+1)*button
                                text(dc, label, -1, c.byref(rect(x,edge,x+button,edge+bar)), 0x25)
                        finally:
                            select(dc, old)
                            delete(bg)
                            release(h, dc)
                    return 1 if msg == 0x86 else 0
                elif msg == 0x84:  # WM_NCHITTEST
                    x, y = c.c_short(lp).value-r.left, c.c_short(lp >> 16).value-r.top
                    if not full and flags & 0x40000:
                        side = -1 if x < edge else 1 if x >= width-edge else 0
                        if y < edge:
                            return 13 if side < 0 else 14 if side > 0 else 12
                        if y >= height-edge:
                            return 16 if side < 0 else 17 if side > 0 else 15
                        if side:
                            return 10 if side < 0 else 11
                    if y < edge + bar:
                        slot = (width-edge-1-x) // button
                        if slot == 0:
                            return 20
                        if slot == 1 and flags & 0x10000:
                            return 9
                        if slot == 2 and flags & 0x20000:
                            return 8
                        return 2
                    return 1
                elif msg == 0xa1 and wp in (8,9,20):
                    post(h, 0x112, {8:0xf020, 9:0xf120 if full else 0xf030, 20:0xf060}[wp], 0)
                    return 0
        except Exception:
            logging.exception("Falha na moldura da janela")
        return forward(h, msg, wp, lp)

    proc = callback(frame)
    if install(hwnd, proc, 311, 0):
        owner._desktop_frame_ref = proc
        owner._desktop_frame_hwnd = hwnd
        position(hwnd, None, 0, 0, 0, 0, 0x37)



from pathlib import Path
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.request import urlopen, Request
from io import BytesIO
from zipfile import ZipFile
import hashlib
import base64
import json
import os
import sys
import threading
import subprocess
import tempfile
import traceback
from extract_input import extract_document

ROOT = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
def asset_path(name):
    if getattr(sys, "frozen", False):
        return ROOT / name
    return ROOT / ("motores" if name in {"core.js", "laboratory.js", "grafo_aprendizado.js"} else "interface") / name
ASSETS = {"lab.html", "style.css", "app.js", "core.js", "multiverse.html", "multiverse.js", "multiverse-worker.js", "laboratory.js", "grafo_aprendizado.js"}
DATA = Path.home() / ".cain-autotelic"
URL = "http://127.0.0.1:8765/lab.html"
MODEL_DIR = DATA / "models"
MODEL_EXE = MODEL_DIR / "perception" / "CAIN-Percepcao.exe"
MODEL_WEIGHTS = MODEL_DIR / "dinov2-small-int8.onnx"
MODEL_LOCK = threading.Lock()

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        name = self.path.split("?", 1)[0].lstrip("/")
        if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}" or name not in ASSETS:
            self.send_error(404)
            return
        try:
            data = asset_path(name).read_bytes()
        except OSError:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", {"lab.html": "text/html; charset=utf-8", "style.css": "text/css; charset=utf-8", "app.js": "application/javascript; charset=utf-8", "core.js": "application/javascript; charset=utf-8", "grafo_aprendizado.js": "application/javascript; charset=utf-8", "laboratory.js": "application/javascript; charset=utf-8", "multiverse.js": "application/javascript; charset=utf-8", "multiverse-worker.js": "application/javascript; charset=utf-8", "multiverse.html": "text/html; charset=utf-8"}[name])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)
    def do_POST(self):
        if self.path not in {"/extract", "/perceive"} or self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}" or self.headers.get("Origin") != f"http://127.0.0.1:{self.server.server_port}":
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if self.path == "/perceive":
                self.perceive(length)
                return
            kind = self.headers.get("X-CAIN-Format", "")
            if not 0 < length <= 20 * 1024 * 1024 or kind not in {"pdf", "docx", "xlsx", "pptx"}:
                self.send_error(400)
                return
            self.connection.settimeout(30)
            result = extract_document(self.rfile.read(length), kind)
            data = json.dumps(result, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            self.send_error(422, "Falha na extracao")
    def perceive(self, length):
        if not 0 < length <= 20 * 1024 * 1024 or self.headers.get("Content-Type") != "application/octet-stream":
            self.send_error(400)
            return
        if not MODEL_EXE.is_file() or not MODEL_WEIGHTS.is_file():
            self.send_error(503, "Pacote DINOv2 nao instalado")
            return
        if not MODEL_LOCK.acquire(blocking=False):
            self.send_error(429, "Modelo ocupado")
            return
        try:
            self.connection.settimeout(60)
            with tempfile.TemporaryDirectory(prefix="cain-input-") as folder:
                source, output = Path(folder) / "input.img", Path(folder) / "ref.json"
                data = self.rfile.read(length)
                if len(data) != length:
                    raise ValueError("Leitura incompleta")
                source.write_bytes(data)
                # Fixed executable and arguments; no shell, no user-controlled executable.
                subprocess.run([str(MODEL_EXE), "--model", str(MODEL_WEIGHTS), "--image", str(source), "--output", str(output)], check=True, timeout=75, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                body = output.read_bytes()
                if len(body) > 20000:
                    raise ValueError("Mapa muito grande")
                result = json.loads(body)
                if result.get("provenance", {}).get("sha256") != "7cfc69bd1874d20b9dbecdab057f21aeac7b90c2f560bd0fb66af86c78024f62":
                    raise ValueError("Proveniencia invalida")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
        except Exception:
            self.send_error(422, "Inferencia local falhou")
        finally:
            MODEL_LOCK.release()
    def log_message(self, *args):
        pass

def main():
    DATA.mkdir(parents=True, exist_ok=True)
    for name in ASSETS:
        if not asset_path(name).is_file():
            raise RuntimeError("Arquivo ausente: " + name)
    test = "--self-test" in sys.argv
    gui_test = "--gui-test" in sys.argv or "--gui-reopen" in sys.argv
    reopen = "--gui-reopen" in sys.argv
    # Keep the established origin for localStorage; do not silently change ports.
    server = ThreadingHTTPServer(("127.0.0.1", 0 if test else 8765), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        if test:
            hashes = {}
            for name in sorted(ASSETS):
                with urlopen(f"http://127.0.0.1:{server.server_port}/{name}", timeout=5) as response:
                    body = response.read()
                    if body != asset_path(name).read_bytes():
                        raise RuntimeError("Falha na verificação: " + name)
                    hashes[name] = hashlib.sha256(body).hexdigest()
            import webview
            sample = BytesIO()
            with ZipFile(sample, "w") as z:
                z.writestr("word/document.xml", "<document><t>CAIN teste local</t></document>")
            origin = f"http://127.0.0.1:{server.server_port}"
            request = Request(origin + "/extract", data=sample.getvalue(), headers={"Origin": origin, "X-CAIN-Format": "docx", "Content-Type": "application/octet-stream"}, method="POST")
            with urlopen(request, timeout=10) as response:
                extracted = json.load(response)
            if "CAIN teste local" not in extracted.get("text", ""):
                raise RuntimeError("Extração incorporada não funciona")
            (DATA / "self-test.json").write_text(json.dumps({"ok": True, "files": hashes, "documentExtraction": True}), encoding="utf-8")
            return
        import webview
        webview.settings["ALLOW_DOWNLOADS"] = True
        window = janela_desktop(webview.create_window("CAIN — Autotelic", URL, width=1400, height=900, min_size=(850,600)))
        errors = []
        def verify():
            try:
                if not window.events.loaded.wait(30):
                    raise RuntimeError("Timeout da interface")
                script = """(() => {
                  if (!window.Autotelic || !document.getElementById('step')) throw Error('interface incompleta');
                  const canvas=document.getElementById('world');
                  paint();
                  const center=canvas.getContext('2d').getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data;
                  if(canvas.width<100||canvas.height<100||center[1]<180||center[2]<180||center[3]!==255) throw Error('CAIN central invisível');
                  const initialImage=canvas.toDataURL('image/png');
                  const raw = localStorage.getItem('cain-autotelic-v1');
                  const first = document.querySelector('#metrics .metric strong');
                  if (!first) throw Error('métricas ausentes');
                  const initialCycle = Number(first.textContent);
                  if (REOPEN) {
                    if (!raw || Autotelic.restore(JSON.parse(raw)).cycle !== initialCycle) throw Error('estado não restaurado na tela');
                    return {ok:true,raw,initialCycle,paused:document.getElementById('status').textContent==='PAUSADO'};
                  }
                  if (initialCycle !== 0) throw Error('perfil de teste não está vazio');
                  for(let i=0;i<50;i++) document.getElementById('step').click();
                  if (!document.getElementById('batch100') || !document.getElementById('capture')) throw Error('controles de observação ausentes');
                  if(!document.getElementById('actionDetail').textContent.includes('#50')) throw Error('última ação não exibida');
                  document.getElementById('yes').click();
                  document.getElementById('no').click();
                  const g=document.getElementById('gravity');g.value='3';g.dispatchEvent(new Event('input'));
                  const saved=localStorage.getItem('cain-autotelic-v1'),state=Autotelic.restore(JSON.parse(saved));
                  if(state.cycle!==50 || state.feedback.length!==2 || state.world.gravity!==3 || !Autotelic.check(state)) throw Error('sessão de teste inválida');
                  paint();
                  const pixel=canvas.getContext('2d').getImageData(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1).data;
                  if(pixel[1]<180||pixel[2]<180||pixel[3]!==255)throw Error('CAIN desapareceu durante o teste');
                  return {ok:true,raw:saved,cycle:state.cycle,objects:state.objects.length,feedback:state.feedback.length,gravity:state.world.gravity,observationPanel:true,cainVisible:true,initialImage,finalImage:canvas.toDataURL('image/png')};
                })()""".replace("REOPEN", "true" if reopen else "false")
                result = window.evaluate_js(script)
                if not result or not result.get("ok") or not isinstance(result.get("raw"), str):
                    raise RuntimeError("Teste JS sem confirmação")
                digest = hashlib.sha256(result.pop("raw").encode("utf-8")).hexdigest()
                if reopen:
                    original = json.loads((DATA / "gui-test.json").read_text(encoding="utf-8"))
                    if digest != original["sha256"] or result["initialCycle"] != original["cycle"] or not result["paused"]:
                        raise RuntimeError("Sessão alterada após reiniciar")
                    result["sha256"] = digest
                    result["exactMatch"] = True
                    (DATA / "persistence-test.json").write_text(json.dumps(result), encoding="utf-8")
                else:
                    for key, filename in (("initialImage", "cain-windows-inicial.png"), ("finalImage", "cain-windows-50.png")):
                        data = result.pop(key)
                        if not data.startswith("data:image/png;base64,"):
                            raise RuntimeError("Captura Windows inválida")
                        pixels = base64.b64decode(data.split(",", 1)[1], validate=True)
                        if not pixels.startswith(b"\x89PNG\r\n\x1a\n") or len(pixels) < 1000:
                            raise RuntimeError("PNG Windows inválido")
                        (DATA / filename).write_bytes(pixels)
                    result["sha256"] = digest
                    (DATA / "gui-test.json").write_text(json.dumps(result), encoding="utf-8")
            except Exception as exc:
                errors.append(str(exc))
            finally:
                window.destroy()
        options = {"private_mode": False, "storage_path": str(DATA)}
        if sys.platform == "win32":
            options["gui"] = "edgechromium"
        if gui_test:
            options["storage_path"] = str(DATA / "test-profile")
            webview.start(verify, **options)
            if errors:
                raise RuntimeError("; ".join(errors))
        else:
            webview.start(**options)
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    try:
        main()
    except Exception:
        message = traceback.format_exc()
        DATA.mkdir(parents=True, exist_ok=True)
        (DATA / "erro-inicializacao.txt").write_text(message, encoding="utf-8")
        if sys.platform == "win32" and not any(x in sys.argv for x in ("--self-test", "--gui-test", "--gui-reopen")):
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, "Falha ao iniciar CAIN. Consulte " + str(DATA / "erro-inicializacao.txt"), "CAIN — Autotelic", 16)
        sys.exit(1)
