"""Exercise the static artifact at the Pages URL without contacting production."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright, expect

base = "https://vibeforlife.github.io/briefly/"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    unexpected = []

    def serve(route):
        url = route.request.url
        if route.request.resource_type == "image" and not url.startswith(base):
            return route.abort()
        if not url.startswith(base):
            unexpected.append(url)
            return route.abort()
        path = Path("dist") / (url[len(base):] or "index.html")
        if not path.is_file():
            unexpected.append(url)
            return route.abort()
        route.fulfill(path=path)

    page.route("**/*", serve)
    page.goto(base)
    title = page.locator("article h2 a").first
    expect(title).to_be_visible()
    headline = title.inner_text()
    page.get_by_role("button", name="Bookmark", exact=True).first.click()
    page.reload()
    page.get_by_role("button", name="Library", exact=True).click()
    expect(page.locator("article h2").get_by_text(headline, exact=True).first).to_be_visible()
    page.get_by_role("button", name="Sources", exact=True).click()
    page.get_by_text("Global Voices · Connected", exact=False).first.click()
    page.get_by_role("button", name="Show stories from Global Voices", exact=True).click()
    expect(page.locator("article h2 a").first).to_be_visible()
    assert set(page.locator("article .meta strong").all_text_contents()) == {"Global Voices"}
    assert not unexpected, unexpected
    print("Static feed and browser bookmark persistence passed")
    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click(timeout=4000)

    click("Feed")
    for width in [1280, 375]:
        page.set_viewport_size({"width":width,"height":840})
        for layout in ["Grid", "Compact", "Magazine"]:
            click(layout)
            expect(page.get_by_role("button", name=layout, exact=True).first).to_have_attribute("aria-pressed", "true")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator("article:visible h2").evaluate_all("nodes=>nodes.every(n=>n.clientWidth>115)")
    click("Daily briefing")
    page.get_by_label("Briefing edition").select_option("Evening")
    click("10 min")
    expect(page.get_by_label("Briefing progress")).to_be_visible()
    click("Library")
    page.locator(".organize summary").click()
    click("Select visible")
    page.get_by_label("Destination folder").fill("Weekend")
    click("Move 1")
    page.get_by_label("Bookmark folder").select_option("Weekend")
    expect(page.locator("article")).to_have_count(1)
    click("Unread bookmarks")
    expect(page.locator("article")).to_have_count(1)
    click("Radar")
    page.get_by_label("Publisher market", exact=True).select_option(index=1,timeout=5000)
    page.get_by_role("button", name="Browse ").first.click(timeout=4000)
    expect(page.locator("article").first).to_be_visible()
    print("Layouts, text widths, daily briefing, folders and Radar passed")
    browser.close()
