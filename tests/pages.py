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
        if url.startswith(("https://www.nasa.gov/wp-content/uploads/", "https://globalvoices.org/wp-content/uploads/")):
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
    expect(page.get_by_text(headline, exact=True).first).to_be_visible()
    assert not unexpected, unexpected
    print("Static feed and browser bookmark persistence passed")
    browser.close()
