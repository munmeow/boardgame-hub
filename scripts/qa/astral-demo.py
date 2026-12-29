import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

GEM_NAMES = {"diamond", "ruby", "sapphire", "emerald", "onyx", "gold"}
CARD_DIR = Path(__file__).resolve().parents[2] / "apps/web/src/app/games/astral-dominion/cards"
CARDS = {card["name"]: card for tier in (1, 2, 3) for card in json.loads((CARD_DIR / f"tier{tier}.json").read_text())}
assert len(CARDS) == 90

def assert_gem_images(page):
    page.wait_for_function("""() => Array.from(document.querySelectorAll("img.ad-gem")).every(img => img.complete && img.naturalWidth > 0)""")
    gems = page.locator(".ad-gem").evaluate_all("""els => els.map(el => ({
        color: el.dataset.gem, parent: el.parentElement.className,
        src: el.currentSrc, tag: el.tagName, width: el.naturalWidth,
        background: getComputedStyle(el).backgroundImage
    }))""")
    bank = page.locator(".ad-bank-token img.ad-gem").evaluate_all("els => Object.fromEntries(els.map(el => [el.dataset.gem, el.currentSrc]))")
    assert set(bank) == GEM_NAMES and len(set(bank.values())) == 6, bank
    assert gems, "No gemstone icons rendered"
    for g in gems:
        assert g["tag"] == "IMG" and g["width"] > 0 and g["background"] == "none", g
        assert g["color"] in GEM_NAMES and "ad-" + g["color"] in g["parent"].split(), g
        assert g["src"] == bank[g["color"]] and ("/" + g["color"] + "-") in g["src"], g

def assert_portrait_cards(page):
    cards = page.locator(".ad-structure").evaluate_all("""els => els.map(card => {
        const r = card.getBoundingClientRect(), art = card.querySelector(".ad-art"), a = art.getBoundingClientRect();
        const footer = card.querySelector(".ad-card-footer"), f = footer.getBoundingClientRect();
        const s = getComputedStyle(art), top = card.querySelector(".ad-card-top").getBoundingClientRect();
        return {name: card.querySelector(".ad-card-name").textContent, width:r.width, height:r.height,
            artWidth:a.width, artHeight:a.height, image:s.backgroundImage, fit:s.backgroundSize,
            footerInside:f.left >= r.left && f.right <= r.right && f.top >= top.bottom && f.bottom <= r.bottom,
            costs:Array.from(card.querySelectorAll(".ad-cost .ad-gem")).map(g=>({width:g.getBoundingClientRect().width,inside:g.getBoundingClientRect().right<=f.right}))
        };
    })""")
    assert cards
    for c in cards:
        assert c["height"] > c["width"] * 1.18, c
        assert c["artWidth"] >= c["width"]-5 and c["artHeight"] >= c["height"]-5, c
        assert ".webp" in c["image"] and "cover" in c["fit"] and c["footerInside"], c
        assert all(g["width"] >= 21 and g["inside"] for g in c["costs"]), c

def assert_card_costs(page):
    actual = page.locator(".ad-market .ad-structure").evaluate_all("""cards => cards.map(card => ({
        name: card.querySelector(".ad-card-name").textContent,
        bonus: card.querySelector(".ad-card-top img").dataset.gem,
        costs: Object.fromEntries(Array.from(card.querySelectorAll(".ad-cost .ad-energy")).map(el => [el.querySelector("img").dataset.gem, Number(el.querySelector("b").textContent)]))
    }))""")
    assert len(actual) == 12
    for card in actual:
        expected = CARDS[card["name"]]
        assert card["bonus"] == expected["bonus"], (card, expected)
        assert card["costs"] == {c: v for c, v in expected["cost"].items() if v > 0}, (card, expected)
    return {card["name"] for card in actual}

def shuffle_draws(size, batch):
    # Force the real engine's Fisher-Yates shuffle to expose the next four
    # catalogue cards. This tests React rendering, not a synthetic card fixture.
    wanted = [(batch * 4 + i) % size for i in range(4)]
    target = wanted + [i for i in range(size) if i not in wanted]
    live = list(range(size))
    draws = []
    for i in range(size-1, 0, -1):
        j = live.index(target[i], 0, i+1)
        draws.append((j+0.5)/(i+1))
        live[i], live[j] = live[j], live[i]
    assert live == target
    return draws

def audit_token_limit(page):
    page.goto("http://localhost:4173/#/games/astral-dominion")
    page.reload()
    page.get_by_role("button", name="Start game").click()
    player = page.locator(".ad-players .ad-panel").first
    def collect(colors):
        for color in colors:
            page.get_by_role("button", name="Select "+color, exact=True).click()
        page.get_by_role("button", name="Confirm collection").click()
    def seal():
        page.get_by_role("button", name="Reserve face-down tier 2").click()
    for colors in (["Diamond","Ruby","Sapphire"], ["Diamond","Ruby","Sapphire"], ["Emerald","Onyx","Sapphire"]):
        collect(colors)
        seal()
    seal()
    expect(player.locator(".ad-token-count")).to_have_text("10 / 10 tokens (incl. Gold)")
    collect(["Diamond","Ruby","Emerald"])
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(page.locator(".ad-hand-limit")).to_contain_text("You can collect normally")
    collect(["Diamond","Ruby","Onyx"])
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(player.locator(".ad-token-count")).to_have_text("13 / 10 tokens (incl. Gold)")
    expect(page.locator(".ad-overflow")).to_contain_text("Return 3 tokens")
    expect(page.get_by_role("button", name="Reserve face-down tier 2")).to_be_disabled()
    expect(page.get_by_role("button", name="Confirm return")).to_be_disabled()
    for color in ["Gold","Diamond","Ruby"]:
        page.get_by_role("button", name="Select "+color, exact=True).click()
    expect(page.locator(".ad-overflow")).to_contain_text("After selection: 10 / 10")
    page.get_by_role("button", name="Confirm return").click()
    expect(page.get_by_text("Player 2’s turn")).to_be_visible()
    expect(player.locator(".ad-token-count")).to_have_text("10 / 10 tokens (incl. Gold)")
    expect(player.locator(".ad-gold b")).to_have_text("0")
    collect(["Diamond","Ruby","Onyx"])
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(page.get_by_role("button", name="Reserve face-down tier 2")).to_contain_text("+1 gold, return 1")
    seal()
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(page.locator(".ad-overflow")).to_contain_text("Return 1 token")
    expect(player.locator(".ad-token-count")).to_have_text("11 / 10 tokens (incl. Gold)")
    expect(player.locator(".ad-gold b")).to_have_text("1")
    page.get_by_role("button", name="Select Diamond", exact=True).click()
    page.get_by_role("button", name="Confirm return").click()
    expect(page.get_by_text("Player 2’s turn")).to_be_visible()
    expect(player.locator(".ad-token-count")).to_have_text("10 / 10 tokens (incl. Gold)")
    expect(player.locator(".ad-gold b")).to_have_text("1")
    expect(player).to_contain_text("2 reserved")
    collect(["Sapphire","Emerald","Onyx"])
    expect(page.locator(".ad-overflow")).to_contain_text("Return 2 tokens")
    for color in ["Gold","Ruby"]:
        page.get_by_role("button", name="Select "+color, exact=True).click()
    page.get_by_role("button", name="Confirm return").click()
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    page.locator(".ad-market .ad-structure").first.click()
    expect(page.locator("dialog")).to_contain_text("Receive 1 Gold, then return 1 token")
    page.get_by_role("button", name="Reserve", exact=True).click()
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(page.locator(".ad-overflow")).to_contain_text("Return 1 token")
    expect(player.locator(".ad-token-count")).to_have_text("11 / 10 tokens (incl. Gold)")
    expect(player.locator(".ad-gold b")).to_have_text("2")
    page.get_by_role("button", name="Select Sapphire", exact=True).click()
    page.get_by_role("button", name="Confirm return").click()
    expect(page.get_by_text("Player 2’s turn")).to_be_visible()
    expect(player.locator(".ad-token-count")).to_have_text("10 / 10 tokens (incl. Gold)")
    expect(player.locator(".ad-gold b")).to_have_text("2")
    expect(player).to_contain_text("3 reserved")
    print("Verified end-of-turn Gold-inclusive limit and both reservation paths")

def audit_all_cards(page):
    seen = set()
    for batch in range(10):
        page.goto("http://localhost:4173/#/games/astral-dominion")
        page.reload()
        page.get_by_role("button", name="Start game").wait_for()
        draws = [draw for size in (40,30,20) for draw in shuffle_draws(size,batch)]
        page.evaluate("""draws => {
            let index = 0;
            Math.random = () => index < draws.length ? draws[index++] : 0.5;
        }""", draws)
        page.get_by_role("button", name="Start game").click()
        expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
        assert_gem_images(page)
        seen.update(assert_card_costs(page))
        assert_portrait_cards(page)
        if batch == 0:
            loaded = page.locator(".ad-market .ad-art").evaluate_all("""async els => {
                const urls = [...new Set(els.map(el => getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]))];
                return Promise.all(urls.map(async url => {
                    const img = new Image(); img.src = url; await img.decode();
                    return {url, width: img.naturalWidth};
                }));
            }""")
            assert len(loaded) == 3 and all(img["width"] > 0 for img in loaded), loaded
    assert seen == set(CARDS), (len(seen), set(CARDS)-seen)
    print(f"Verified all {len(seen)} development cards at {page.viewport_size}")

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
        assert_gem_images(page)
        assert_card_costs(page)
        assert_portrait_cards(page)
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
        page.locator(".ad-market .ad-structure").first.hover()
        assert page.locator(".ad-market .ad-structure").first.evaluate("el => getComputedStyle(el).backgroundColor") == "rgb(36, 27, 28)"
        assert_portrait_cards(page)
        page.locator(".ad-market .ad-structure").first.click()
        expect(page.locator("dialog")).to_be_visible()
        assert_gem_images(page)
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
        assert_gem_images(page)
        assert_card_costs(page)
        assert_portrait_cards(page)
        assert not errors, errors
        page.goto("http://localhost:4173/#/games/astral-dominion")
        expect(page.get_by_role("heading",name="Gemstone Dynasty")).to_be_visible()
        audit_token_limit(page)
        audit_all_cards(page)
        assert not errors, errors
        page.close()
    browser.close()
