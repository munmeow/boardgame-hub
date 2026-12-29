from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    browser = p.chromium.launch()
    for size in [{"width":1440,"height":900},{"width":390,"height":844}]:
        page = browser.new_page(viewport=size)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://localhost:4173/")
        expect(page.get_by_text("Astral Dominion", exact=True)).to_be_visible()
        page.get_by_role("link", name="Play demo").click()
        expect(page.get_by_role("heading",name="Astral Dominion")).to_be_visible()
        page.get_by_role("button",name="Begin expedition").click()
        expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
        expect(page.get_by_text("Orion’s turn")).to_be_visible()
        page.get_by_role("button",name="Focus ×2 Lunar").click()
        expect(page.get_by_text("Lyra’s turn")).to_be_visible()
        page.locator(".ad-market button").filter(has_text="Seal").first.click()
        expect(page.get_by_text("Orion’s turn")).to_be_visible()
        assert not errors, errors
        page.close()
    browser.close()
