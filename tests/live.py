"""Optional smoke test. Vite retrieves live feeds. Stub publisher page loads."""
import shutil
from playwright.sync_api import sync_playwright, expect

origin = "http://127.0.0.1:5173/"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    context = browser.new_context()
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin)
                  else r.fulfill(status=200, content_type="text/plain", body="Publisher"))
    page = context.new_page()
    page.goto(origin + "briefly/")
    titles = page.locator("article h2 a")
    titles.first.wait_for()
    assert not page.locator('article a[href*=".invalid"]').count()
    print(titles.count(), set(page.locator("article .meta strong").all_text_contents()))
    for width in [320, 375, 1280]:
        page.set_viewport_size({"width": width, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for label in ["Settings", "Hide read", "Feed"]:
        page.get_by_role("button", name=label, exact=True).first.click()
    title = titles.first.inner_text()
    url = titles.first.get_attribute("href")
    assert url.startswith("https://")
    with page.expect_popup() as popup:
        titles.first.click()
    popup.value.wait_for_url(url)
    popup.value.close()
    expect(titles.first).to_have_text(title)
    page.get_by_role("button", name="Mark read", exact=True).first.click()
    expect(titles.first).not_to_have_text(title)
    print("Headline opens in new tab and stays until manually marked read")
    browser.close()
