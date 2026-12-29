from playwright.sync_api import sync_playwright, expect
GEM_POSITIONS = {"diamond": "0% 0%", "ruby": "50% 0%", "sapphire": "100% 0%", "emerald": "0% 100%", "onyx": "50% 100%", "gold": "100% 100%"}

def canonical_position(position):
    return " ".join("0%" if part in ("0", "0px", "0%") else part for part in position.split())

def assert_gem_sprites(page):
    gems = page.locator(".ad-gem").evaluate_all("""els => els.map(el => ({
        color: el.dataset.gem,
        parent: el.parentElement.className,
        position: getComputedStyle(el).backgroundPosition,
        image: getComputedStyle(el).backgroundImage
    }))""")
    assert gems, "No gemstone icons rendered"
    for g in gems:
        assert g["color"] in GEM_POSITIONS, g
        assert "ad-" + g["color"] in g["parent"].split(), g
        assert canonical_position(g["position"]) == GEM_POSITIONS[g["color"]], g
        assert "gem-icons" in g["image"], g

def assert_nested_gem_sprites(page):
    # Reproduce every potentially conflicting outer (card bonus) / inner (cost) color.
    actual = page.evaluate("""colors => {
        const host = document.createElement("div");
        document.querySelector(".ad-shell").append(host);
        try {
            return colors.flatMap(outer => colors.map(inner => {
                const card = document.createElement("div");
                card.className = "ad-structure ad-" + outer;
                const wrapper = document.createElement("span");
                wrapper.className = "ad-energy ad-" + inner;
                const gem = document.createElement("i");
                gem.className = "ad-gem";
                gem.dataset.gem = inner;
                wrapper.append(gem); card.append(wrapper); host.append(card);
                return [outer, inner, getComputedStyle(gem).backgroundPosition];
            }));
        } finally { host.remove(); }
    }""", list(GEM_POSITIONS))
    assert len(actual) == 36
    for outer, inner, pos in actual:
        assert canonical_position(pos) == GEM_POSITIONS[inner], (outer, inner, pos)

with sync_playwright() as p:
    browser = p.chromium.launch()
    for size in [{"width":1440,"height":900},{"width":390,"height":844}]:
        page = browser.new_page(viewport=size)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://localhost:4173/")
        expect(page.get_by_text("Gemstone Dynasty", exact=True)).to_be_visible()
        page.get_by_role("link", name="Play demo").click()
        expect(page.get_by_role("heading",name="Gemstone Dynasty")).to_be_visible()
        page.get_by_role("button",name="Start game").click()
        expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
        assert page.locator(".ad-market .ad-tier h3").all_text_contents() == ["Tier 1 · Mines", "Tier 2 · Workshops", "Tier 3 · Trade Guilds"]
        expect(page.locator(".ad-market .ad-deck")).to_have_count(3)
        gem_styles = page.locator(".ad-bank-token .ad-gem").evaluate_all("(els) => els.map(el => [getComputedStyle(el).backgroundImage, getComputedStyle(el).backgroundPosition])")
        assert len(gem_styles) == 6 and len(set(s[1] for s in gem_styles)) == 6, gem_styles
        assert all("gem-icons" in s[0] for s in gem_styles), gem_styles
        assert_gem_sprites(page)
        assert_nested_gem_sprites(page)
        expect(page.locator(".ad-players").get_by_text("0 / 15 VP",exact=True)).to_have_count(2)
        expect(page.get_by_role("button",name="Exchange for gold")).to_have_count(0)
        expect(page.get_by_text("Player 1’s turn")).to_be_visible()
        diamond = page.get_by_role("button",name="Select Diamond")
        ruby = page.get_by_role("button",name="Select Ruby")
        sapphire = page.get_by_role("button",name="Select Sapphire")
        confirm = page.get_by_role("button",name="Confirm collection")
        expect(confirm).to_be_disabled()
        expect(page.get_by_role("button",name="Select Gold")).to_be_disabled()
        diamond.click()
        expect(confirm).to_be_disabled()
        expect(page.get_by_text("Player 1’s turn")).to_be_visible()
        diamond.click()
        expect(confirm).to_be_enabled()
        expect(ruby).to_be_disabled()
        page.get_by_role("button",name="Remove Diamond").last.click()
        ruby.click()
        sapphire.click()
        expect(confirm).to_be_enabled()
        page.get_by_role("button",name="Clear").click()
        expect(confirm).to_be_disabled()
        diamond.click()
        diamond.click()
        confirm.click()
        expect(page.get_by_text("Player 2’s turn")).to_be_visible()
        expect(diamond).to_be_enabled()
        page.locator(".ad-market .ad-structure").first.click()
        expect(page.locator("dialog")).to_be_visible()
        assert_gem_sprites(page)
        expect(page.get_by_role("button",name="Purchase",exact=True)).to_be_visible()
        page.get_by_role("button",name="Reserve",exact=True).click()
        expect(page.get_by_text("Player 1’s turn")).to_be_visible()
        expect(page.locator("dialog")).not_to_be_visible()
        expect(page.locator(".ad-players .ad-panel").nth(1).locator(".ad-gold b")).to_have_text("1")
        deck = page.get_by_role("button", name="Reserve face-down tier 2")
        expect(deck).to_contain_text("26 in deck")
        deck.click()
        expect(page.get_by_text("Player 2’s turn")).to_be_visible()
        expect(deck).to_contain_text("25 in deck")
        expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
        expect(page.locator(".ad-players .ad-panel").nth(0).locator(".ad-gold b")).to_have_text("1")
        expect(page.locator(".ad-players .ad-panel").nth(0)).to_contain_text("1 reserved")
        assert_gem_sprites(page)
        assert not errors, errors
        page.goto("http://localhost:4173/#/games/astral-dominion")
        expect(page.get_by_role("heading",name="Gemstone Dynasty")).to_be_visible()
        page.close()
    browser.close()
