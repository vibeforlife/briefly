"""Check the built PWA using only local artifacts, including narrow touch devices."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import shutil, json

base = "https://vibeforlife.github.io/briefly/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":390,"height":844}, has_touch=True, is_mobile=True, service_workers="block")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))

    def serve(route):
        url = route.request.url
        if not url.startswith(base):
            return route.abort()
        path = Path("dist") / (url[len(base):].split("?")[0] or "index.html")
        route.fulfill(path=path)

    page.route("**/*", serve)
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    click("Toggle theme")
    story = page.locator("article.story:visible").first
    expect(story).to_be_visible()
    for width in (320, 360, 390, 430):
        page.set_viewport_size({"width":width, "height":844})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        for layout in ("Grid","Compact","Magazine"):
            click(layout)
            rects=story.locator(".actions button, .options>summary").evaluate_all("els=>els.map(e=>e.getBoundingClientRect().toJSON())")
            assert len(rects)==5 and all(r["width"]>=44 and r["height"]>=44 and abs(r["y"]-rects[0]["y"])<2 for r in rects), (width,layout,rects)
            assert all(a["right"]<=b["left"]+1 for a,b in zip(rects,rects[1:]))
    print("Five touch targets on a single row across 12 width/layout combinations")
    page.set_viewport_size({"width":390,"height":844})
    page.screenshot(path="/tmp/briefly-v5-mobile.png")
    def swipe(start,end):
        story.evaluate("""(el,coords)=>{for(const [i,type] of ['touchstart','touchend'].entries()){
          const p=new Touch({identifier:1,target:el,clientX:coords[i],clientY:120});
          el.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:i?[]:[p],changedTouches:[p]}))
        }}""",[start,end])
    swipe(70,260)
    expect(story.get_by_role("button",name="Bookmarked")).to_be_visible()
    swipe(260,70)
    click("Undo")
    expect(story.get_by_role("button",name="Bookmarked")).to_be_visible()
    story.locator(".options>summary").click()
    click("Focus on this story")
    expect(page.locator("article.story")).to_have_count(1)
    click("Exit focus")
    click("Morning paper")
    expect(page.get_by_text("You’re caught up.")).to_be_visible()
    click("Radar")
    page.get_by_label("Publisher market",exact=True).select_option(index=1)
    page.locator("button", has_text="Watch ").first.click()
    expect(page.get_by_text("Watching ·",exact=False)).to_be_visible()
    manifest=json.loads(Path("dist/manifest.webmanifest").read_text())
    for icon in manifest["icons"]:
        assert (Path("dist")/icon["src"]).is_file()
    for shortcut in manifest["shortcuts"]:
        page.goto("https://vibeforlife.github.io"+shortcut["url"])
        title={"Library":"Your library","Daily briefing":"Daily briefing","Happy News":"Happy News","News Radar":"News Radar"}[shortcut["name"]]
        expect(page.locator("h1").first).to_have_text(title)
    assert not errors, errors
    print("Swipe, undo, focus, paper, watchlist and PWA shortcuts passed")
    browser.close()
