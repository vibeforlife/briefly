"""Local Vite only. Block every off-origin browser request."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import shutil

origin = 'http://127.0.0.1:5174'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    page.set_default_timeout(5000)
    errors = []
    blocked = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def guard(route):
        if urlparse(route.request.url).netloc == "127.0.0.1:5174":
            route.continue_()
        else:
            blocked.append(urlparse(route.request.url).hostname)
            route.abort()

    page.route('**/*', guard)

    def button(name):
        return page.get_by_role("button", name=name, exact=True).first

    def click(name):
        button(name).click()

    def field(name):
        if name in ("Reading mode","Topic","Publisher") and not page.get_by_label(name, exact=True).is_visible():
            page.locator("details.filters:not([open]) summary").first.click()
        return page.get_by_label(name, exact=True)

    def logout():
        click('Sign out')

    def family(user, group):
        click("Read as "+user)
        click("Family")
        field("Family ID").fill(group)

    def check_width():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

    page.goto(origin+"/briefly/")
    click("Read as Alex")
    expect(page.get_by_text("29 stories")).to_be_visible()
    for width in (1280, 768, 375, 320):
        page.set_viewport_size({"width":width, "height":820})
        for section in ("Library","Stories","Sources","Family","Settings","Feed"):
            click(section)
            check_width()
        for mode in ("Quick catch-up","Daily briefing","Related coverage","Slow news","Learning","Deep dive","Discovery","Solutions","Trending","Latest"):
            field("Reading mode").select_option(mode)
            assert page.locator("article").count()>0, mode
            check_width()
        print("Navigation, layout and reading modes",width)

    field("Topic").select_option('palestine')
    expect(button('Gaza hospitals receive new water supplies')).to_be_visible()
    field("Topic").select_option('all')
    field("Search").fill("Toronto opens")
    expect(page.locator('article')).to_have_count(2)
    click("Bookmark")
    click("Read later")
    click("Mark read")
    click("Follow story")
    page.get_by_text("Source & reading options").first.click()
    field("Private note").fill("private-only")
    click('Pin publisher')
    click("Stories")
    expect(page.get_by_text("Unfollow story")).to_be_visible()
    click('Settings')
    click('Compact cards')
    click('Dark theme')
    field('Follow keywords').fill('Toronto')
    field('Local places').fill('Toronto')
    field('Mute keywords').fill('music')
    page.reload()
    expect(page.locator(".dark.compact")).to_be_visible()
    field('Reading mode').select_option("Following")
    assert page.locator("article").count()>=2
    field('Reading mode').select_option("Local")
    assert page.locator("article").count()>=2
    field('Reading mode').select_option("Local essentials")
    expect(page.locator("article")).to_have_count(1)
    field('Reading mode').select_option("Reading week")
    expect(page.get_by_text("1 distinct reads",exact=False)).to_be_visible()
    page.locator('header button').first.click()
    page.reload()
    expect(page.locator('header button').first).to_have_attribute("aria-pressed","true")
    page.locator('header button').first.click()
    click("Library")
    expect(page.locator('article')).to_have_count(1)
    with page.expect_download() as pending:
        click("Download offline list")
    text=pending.value.path().read_text()
    assert "Toronto opens" in text and "private-only" not in text
    page.get_by_text("Source & reading options").click()
    expect(page.get_by_role("textbox",name="Private note")).to_have_value('private-only')
    click("History")
    expect(page.locator('article')).to_have_count(1)
    click("Read later")
    expect(page.locator('article')).to_have_count(1)
    print("Personalization, reading state, private note and persistence")
    click("Family")
    click("Create family")
    expect(field('Account to invite')).to_be_visible()
    group=field("Family ID").input_value()
    field("Account to invite").fill("Sam")
    click("Invite")
    field("Bookmark to share").select_option(index=1)
    field('Shared note (optional)').fill('shared-only')
    click("Share with family")
    expect(page.locator("article")).to_contain_text("shared-only")
    logout()
    family('Lee',group)
    click('Accept invitation')
    expect(page.get_by_role("alert")).to_contain_text("Access denied")
    logout()
    family('Sam',group)
    click("Open family")
    expect(page.get_by_role("alert")).to_contain_text("Access denied")
    click('Accept invitation')
    click("Weekly digest")
    expect(page.locator("article")).to_contain_text("shared-only")
    assert 'private-only' not in page.locator('body').inner_text()
    click("Library")
    expect(page.locator("article")).to_have_count(0)
    logout()
    family('Alex',group)
    click("Open family")
    click("Remove member")
    expect(button('Remove member')).to_have_count(0)
    logout()
    family('Sam',group)
    click('Open family')
    expect(page.get_by_role('alert')).to_contain_text('Access denied')
    print('Local profile isolation, invitation, explicit sharing, removal')
    click('Feed')
    field("Search").fill("missing story 99999")
    expect(page.get_by_text("No matches.",exact=False)).to_be_visible()
    field("Search").fill("research")
    page.get_by_text("Filters & saved searches").click()
    click("Save topic & search")
    page.reload()
    page.get_by_text("Filters & saved searches").click()
    click("All · research")
    expect(field("Search")).to_have_value("research")
    click("Delete search")
    click("Reset filters")
    print("Empty results, saved search and offline export")
    page.route('**/api/feed',lambda r:r.fulfill(status=503,body='{}'))
    click('Refresh')
    expect(page.get_by_role("alert")).to_contain_text("previous results")
    page.reload()
    expect(page.get_by_role('alert')).to_contain_text('Retry')
    click("Library")
    expect(page.locator("article")).to_have_count(0)
    page.unroute("**/api/feed")
    click("Feed")
    click("Refresh")
    expect(page.get_by_text("29 stories")).to_be_visible()
    page.get_by_text("Source & reading options").first.click()
    click("Snooze 24h")
    expect(page.get_by_text("26 stories")).to_be_visible()
    click("Settings")
    click("Resume City Journal")
    click("Hide graphic headlines")
    click("Hide read")
    click("In-app interest alerts")
    field("Daily reading goal (0 disables)").fill("4")
    click("Feed")
    expect(page.get_by_text("28 stories")).to_be_visible()
    click("Mark read")
    expect(page.get_by_text("27 stories")).to_be_visible()
    expect(page.get_by_role("progressbar")).to_have_attribute("value","1")
    click("Library")
    click("History")
    page.once("dialog",lambda dialog:dialog.accept())
    click("Clear history")
    expect(page.locator('article')).to_have_count(0)
    print("Cold failure, recovery, snooze, filtering, progress and history")
    assert not blocked,blocked
    assert not errors,errors
    print("Stale fallback, zero external requests and no runtime exceptions")
    browser.close()
