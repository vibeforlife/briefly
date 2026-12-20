"""Simulate a transient outage and a later edition without production requests."""
from pathlib import Path
import json,shutil
from playwright.sync_api import sync_playwright,expect

base="https://vibeforlife.github.io/briefly/"
feed=json.loads(Path("dist/feed.json").read_text())
calls=[]
def serve(route):
    url=route.request.url
    if not url.startswith(base):
        return route.abort()
    path=url[len(base):]
    if path=="feed.json":
        calls.append(path)
        if len(calls)==2:
            return route.fulfill(status=503,body="{}")
    if path=="edition.json":
        return route.fulfill(json={"edition":"next","generatedAt":feed["generatedAt"]+60000})
    route.fulfill(path=Path("dist")/(path or "index.html"))

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page(service_workers="block")
    page.clock.install()
    page.route("**/*",serve)
    page.goto(base)
    def click(name):
        page.get_by_role("button",name=name,exact=True).first.click()
    expect(page.locator("article.story").first).to_be_visible()
    click("Dismiss tips")
    click("Refresh")
    expect(page.get_by_role("alert")).to_contain_text("previous results")
    expect(page.locator("article.story").first).to_be_visible()
    page.clock.fast_forward(16000)
    expect(page.get_by_role("alert")).to_have_count(0)
    assert len(calls)==3
    page.clock.fast_forward(960000)
    expect(page.get_by_text("New headlines available",exact=False)).to_be_visible()
    assert len(calls)==3
    page.evaluate("scrollTo(0,innerHeight*2)")
    click("Back to top")
    assert page.evaluate("scrollY")==0
    print("Stale results, automatic recovery, lightweight notice and back to top passed")
    browser.close()
