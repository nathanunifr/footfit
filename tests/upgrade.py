"""Test an actual cache upgrade from the v1 revision in a temporary directory."""
from pathlib import Path
import os, shutil, subprocess, tempfile, threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

root=Path.cwd()
with tempfile.TemporaryDirectory() as folder,sync_playwright() as pw:
    for name in subprocess.check_output(['git','ls-tree','--name-only','1c43e84'],text=True).splitlines():
        (Path(folder)/name).write_bytes(subprocess.check_output(['git','show','1c43e84:'+name]))
    os.chdir(folder)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%s/'%server.server_port
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    ctx=browser.new_context()
    p=ctx.new_page()
    p.set_default_timeout(8000)
    p.on("pageerror",lambda err:print(err))
    p.goto(url)
    p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
    p.click('[data-act=demo]')
    p.evaluate("state.events[0].logs.bench=[{value:'25',reps:'9',checked:true}];save()")
    old=p.evaluate('state')
    p.goto(url+'nutrition.html')
    p.evaluate("settings.theme='dark';save()")
    assert p.evaluate("caches.keys().then(keys=>keys.some(k=>k.endsWith(':2')))")
    for file in root.iterdir():
        if file.is_file():shutil.copy(file,folder)
    p.evaluate("""async()=>{const reg=await navigator.serviceWorker.ready;const changed=new Promise(r=>navigator.serviceWorker.addEventListener("controllerchange",()=>r(true),{once:true}));await reg.update();return changed}""")
    p.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
    assert p.evaluate("caches.keys().then(keys=>keys.length===1&&keys[0].endsWith(':3'))")
    ctx.set_offline(True)
    for i in range(2):
        p.goto(url+'index.html')
        assert p.evaluate('state.version')==2
        assert p.evaluate('state.events')==old['events']
        p.goto(url+'nutrition.html')
        assert p.evaluate("settings.version===2&&settings.theme==='dark'")
    browser.close()
    os.chdir(root)
    print('Migration Train + Fuel, cache 2 → 3 et redémarrage hors ligne OK')
