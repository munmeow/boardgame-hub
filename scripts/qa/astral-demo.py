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
        assert page.locator(".ad-market .ad-structure").first.evaluate("el => getComputedStyle(el).backgroundColor") == "rgb(255, 245, 229)"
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
        assert not errors, errors
        page.goto("http://localhost:4173/#/games/astral-dominion")
        expect(page.get_by_role("heading",name="Gemstone Dynasty")).to_be_visible()
        page.close()
    browser.close()
