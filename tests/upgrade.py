"""Run with the prior Pages artifact path as argument, before publishing."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import tempfile, threading, sys, shutil
from playwright.sync_api import sync_playwright, expect

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        super().end_headers()

with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    tree=Path(folder)/"briefly"
    shutil.copytree(sys.argv[1],tree)
    server=ThreadingHTTPServer(("127.0.0.1",0), partial(Handler,directory=folder))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    root=f"http://127.0.0.1:{server.server_port}/briefly/"
    browser=pw.chromium.launch_persistent_context(str(Path(folder)/"chrome"),executable_path=shutil.which("chromium"))
    page=browser.new_page()
    page.set_default_timeout(15000)
    page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(root) else r.abort())
    page.goto(root)
    page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    page.wait_for_function("!!navigator.serviceWorker.controller")
    def click(name):
        page.get_by_role("button",name=name,exact=True).first.click()
    click("Bookmark")
    click("Compact")
    click("Toggle theme")
    key="briefly:v2:live:device"
    profile=page.evaluate("k=>JSON.parse(localStorage.getItem(k))",key)
    assert profile["saved"] and profile["dark"] and profile["compact"]
    shutil.copytree("dist",tree,dirs_exist_ok=True)
    page.evaluate("navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)")
    page.wait_for_function("async()=>!!(await navigator.serviceWorker.ready).waiting")
    page.reload()
    with page.expect_navigation():
        click("Update Briefly4U and reload")
    click("Dismiss tips")
    click("Library")
    expect(page.locator("article.story h2").first).to_have_text(profile["saved"][0]["title"])
    after=page.evaluate("k=>JSON.parse(localStorage.getItem(k))",key)
    for field in ("saved","dark","compact","view"):
        assert profile[field]==after[field], field
    assert not page.evaluate("async()=> (await caches.keys()).length!==1")
    session=page.context.new_cdp_session(page)
    manifest=session.send("Page.getAppManifest")
    assert not manifest["errors"],manifest["errors"]
    diagnostics=session.send("Page.getInstallabilityErrors")["installabilityErrors"]
    assert not diagnostics,diagnostics
    print("Service worker upgrade, cache cleanup, bookmark and preferences passed")
    browser.close()
    server.shutdown()
