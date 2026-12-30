import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

GEM_NAMES = {"diamond", "ruby", "sapphire", "emerald", "onyx", "gold"}
CARD_DIR = Path(__file__).resolve().parents[2] / "apps/web/src/app/games/astral-dominion/cards"
CARDS = {card["name"]: card for tier in (1, 2, 3) for card in json.loads((CARD_DIR / f"tier{tier}.json").read_text())}
assert len(CARDS) == 90
CARDS_BY_ID = {card["id"]:card for card in CARDS.values()}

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
        const scene = card.querySelector(".ad-scene"), j = scene.getBoundingClientRect();
        const footer = card.querySelector(".ad-card-footer"), f = footer.getBoundingClientRect();
        const top = card.querySelector(".ad-card-top").getBoundingClientRect();
        return {id:card.dataset.cardId, width:r.width, height:r.height,
            face:getComputedStyle(card).backgroundImage, artImage:getComputedStyle(art).backgroundImage,
            scene:art.classList.contains("ad-scene-"+card.dataset.tier) && scene.tagName.toLowerCase()==="svg" && scene.classList.contains("ad-isometric") && scene.dataset.art===card.dataset.tier+"-"+card.dataset.cardId.split("-")[2]+"-"+card.querySelector(".ad-card-top img").dataset.gem && scene.querySelectorAll("polygon").length>=6 && j.width>=30 && j.height>=30 && a.width>=r.width-5 && a.height>=r.height-5,
            names:card.querySelectorAll(".ad-card-name,.ad-card-hint").length,
            footerInside:f.left >= r.left && f.right <= r.right && f.top >= top.bottom-1 && f.bottom <= r.bottom,
            costs:Array.from(card.querySelectorAll(".ad-cost .ad-energy")).map(g=>({x:g.getBoundingClientRect().left,y:g.getBoundingClientRect().top,bottom:g.getBoundingClientRect().bottom,width:g.querySelector("img").getBoundingClientRect().width,inside:g.getBoundingClientRect().right<=f.right}))
        };
    })""")
    assert cards
    for c in cards:
        assert c["height"] > c["width"] * 1.18, c
        assert "linear-gradient" in c["face"] and "url(" not in c["face"] and c["artImage"] == "none", c
        assert c["scene"] and c["footerInside"] and c["names"] == 0, c
        assert all(g["width"] >= 10 and g["inside"] for g in c["costs"]), c
        assert all(abs(g["x"]-c["costs"][0]["x"])<1 for g in c["costs"]), c
        assert all(b["y"]>=a["bottom"] for a,b in zip(c["costs"],c["costs"][1:])), c
    decks = page.locator(".ad-market-cards").evaluate_all("""rows => rows.map(row => {
        const deck=row.querySelector(".ad-deck"), card=row.querySelector(".ad-structure"), d=deck.getBoundingClientRect(), c=card.getBoundingClientRect();
        return {level:deck.querySelector(".ad-deck-level").textContent,width:d.width,height:d.height,cardWidth:c.width,cardHeight:c.height,first:row.firstElementChild===deck,face:getComputedStyle(deck).backgroundImage,info:deck.querySelector(".ad-deck-info").textContent,client:row.clientWidth,scroll:row.scrollWidth,overflow:getComputedStyle(row).overflowX};
    })""")
    assert [d["level"] for d in decks] == ["1","2","3"], decks
    for d in decks:
        assert d["first"] and abs(d["width"]-d["cardWidth"])<2 and abs(d["height"]-d["cardHeight"])<2 and "gradient" in d["face"], d
        assert "gold" not in d["info"].lower(), d
        if page.viewport_size["width"] <= 760:
            assert 48 <= d["width"] <= 150 and d["height"] <= 215 and d["scroll"] <= d["client"] + 1, d

def assert_compact_board(page):
    expect(page.locator(".ad-compact-match")).to_be_visible()
    for details in page.locator(".ad-players .ad-player-details").all():
        expect(details).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "Board overflows viewport"
    for player in page.locator(".ad-players .ad-panel").all():
        for stat in ("purchased", "reserved", "nobles"):
            expect(player.locator(f'[data-stat="{stat}"] b')).to_be_visible()
    for noble in page.locator(".ad-nobles-panel .ad-guardian").all():
        expect(noble.locator(".ad-noble-art")).to_be_visible()
        expect(noble.locator(".ad-noble-points")).to_have_text("3 VP")
        assert noble.locator("strong").all_text_contents() == ["3 VP"]
        assert noble.locator(".ad-energy img").count() in (2,3)
        assert noble.evaluate("""el => [...el.querySelectorAll('.ad-cost .ad-energy')].every(chip => {
          const r=el.getBoundingClientRect(), c=chip.getBoundingClientRect();
          return c.left >= r.left && c.right <= r.right && c.bottom <= r.bottom + 1;
        })"""), "Noble requirement clipped"
    bounds = page.locator(".ad-market-cards").evaluate_all("""rows => rows.map(row => ({left:row.getBoundingClientRect().left,right:row.getBoundingClientRect().right,bottom:row.getBoundingClientRect().bottom,children:row.children.length}))""")
    assert len(bounds) == 3 and all(r["children"] == 5 and r["left"] >= 0 and r["right"] <= page.viewport_size["width"]+1 for r in bounds), bounds
    if page.viewport_size["width"] >= 1024 and page.viewport_size["height"] >= 678:
        rects = page.evaluate("""() => Object.fromEntries(['.ad-market','#ad-gem-bank','#ad-nobles','#ad-reserved','.ad-players','.ad-board','.ad-side'].map(s => {const r=document.querySelector(s).getBoundingClientRect();return [s,{top:r.top,bottom:r.bottom,height:r.height}]}))""")
        assert all(rects[s]["bottom"] <= page.viewport_size["height"] + 1 for s in (".ad-market","#ad-gem-bank","#ad-nobles","#ad-reserved",".ad-players")), (page.viewport_size, rects)

def assert_card_costs(page):
    actual = page.locator(".ad-market .ad-structure").evaluate_all("""cards => cards.map(card => ({
        id: card.dataset.cardId,
        bonus: card.querySelector(".ad-card-top img").dataset.gem,
        vp: card.querySelector(".ad-vp")?.textContent ?? null,
        text: card.textContent,
        costs: Object.fromEntries(Array.from(card.querySelectorAll(".ad-cost .ad-energy")).map(el => [el.querySelector("img").dataset.gem, Number(el.querySelector("b").textContent)]))
    }))""")
    assert len(actual) == 12
    for card in actual:
        expected = CARDS_BY_ID[card["id"]]
        assert card["bonus"] == expected["bonus"], (card, expected)
        assert card["vp"] == (f'{expected["points"]} VP' if expected["points"] > 0 else None), (card, expected)
        assert expected["name"] not in card["text"] and "0 VP" not in card["text"], (card, expected)
        assert card["costs"] == {c: v for c, v in expected["cost"].items() if v > 0}, (card, expected)
    return {CARDS_BY_ID[card["id"]]["name"] for card in actual}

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
    page.evaluate("localStorage.removeItem('bgh.gemstone.local-match.v1')")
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
    expect(page.locator(".ad-hand-limit")).to_contain_text("In hand: 10 / 10")
    expect(page.locator(".ad-turn-toast")).not_to_be_visible(timeout=3500)
    collect(["Diamond","Ruby","Onyx"])
    expect(page.get_by_text("Player 1’s turn")).to_be_visible()
    expect(page.locator(".ad-turn-toast")).not_to_be_visible()
    expect(player.locator(".ad-token-count")).to_have_text("13 / 10 tokens (incl. Gold)")
    expect(page.locator(".ad-overflow")).to_contain_text("Return 3 tokens")
    if page.viewport_size["width"] <= 760:
        expect(page.locator("#ad-gem-bank h2")).to_be_focused()
        expect(page.locator("#ad-gem-bank")).to_be_visible()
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
    expect(page.get_by_role("button", name="Reserve face-down tier 2")).not_to_contain_text("gold")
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
    expect(page.locator("dialog .ad-purchase-cost")).to_be_visible()
    expect(page.locator("dialog")).not_to_contain_text("Receive 1 Gold")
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

def audit_language(page):
    page.goto("http://localhost:4173/#/games/astral-dominion")
    page.evaluate("localStorage.removeItem('bgh.gemstone.local-match.v1')")
    page.reload()
    page.get_by_role("button",name="Tiếng Việt",exact=True).click()
    expect(page.locator(".shared-lobby[data-theme=gemstone]")).to_have_attribute("lang","vi")
    expect(page.get_by_role("button",name="Bắt đầu",exact=True)).to_be_visible()
    page.reload()
    expect(page.get_by_role("button",name="Bắt đầu",exact=True)).to_be_visible()
    expect(page.get_by_role("button",name="Cách chơi",exact=True)).to_have_count(0)
    page.goto("http://localhost:4173/#/")
    for game, guide in [("Gemstone Dynasty","gemstone"),("Mosaic","mosaic")]:
        card=page.locator(".bgh-game-card").filter(has=page.get_by_role("heading",name=game,exact=True))
        card.get_by_role("button",name="How to play",exact=True).click()
        modal=page.locator("#"+guide+"-how-to-play")
        expect(modal).to_be_visible()
        expect(modal.locator(".bgh-rule")).to_have_count(6)
        expect(modal.locator(".bgh-rule-visual")).to_have_count(6)
        expect(modal.get_by_role("heading",name="Cách chơi",exact=True)).to_be_visible()
        modal.get_by_role("button",name="English",exact=True).click()
        expect(modal.get_by_role("heading",name="How to play",exact=True)).to_be_visible()
        expect(modal).to_contain_text("15 VP" if guide=="gemstone" else "3 + 2 = 5")
        assert modal.evaluate("el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth")
        page.keyboard.press("Escape")
        expect(modal).not_to_be_visible()
    page.goto("http://localhost:4173/#/games/astral-dominion")
    page.get_by_role("button",name="Bắt đầu",exact=True).click()
    expect(page.get_by_text("Lượt: Người chơi 1")).to_be_visible()
    expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
    expect(page.locator(".ad-event-log")).not_to_have_attribute("open","")
    page.get_by_role("button",name="Chọn Kim cương",exact=True).click()
    page.get_by_role("button",name="Chọn Hồng ngọc",exact=True).click()
    page.get_by_role("button",name="Chọn Lam ngọc",exact=True).click()
    expect(page.get_by_role("button",name="Xác nhận lấy",exact=True)).to_be_enabled()
    page.get_by_role("button",name="English",exact=True).click()
    expect(page.get_by_role("button",name="Confirm collection",exact=True)).to_be_enabled()
    page.get_by_role("button",name="Tiếng Việt",exact=True).click()
    page.get_by_role("button",name="Xác nhận lấy",exact=True).click()
    expect(page.get_by_text("Lượt: Người chơi 2")).to_be_visible()
    page.locator(".ad-market .ad-structure").first.click()
    expect(page.locator("dialog").get_by_role("button",name="Mua",exact=True)).to_be_visible()
    page.locator("dialog").get_by_role("button",name="Đặt trước",exact=True).click()
    expect(page.get_by_text("Lượt: Người chơi 1")).to_be_visible()
    page.locator(".ad-event-log summary").click()
    expect(page.locator(".ad-event-log")).to_contain_text("đặt trước thẻ và nhận Vàng")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    page.get_by_role("button",name="English",exact=True).click()
    expect(page.get_by_role("heading",name="Development market")).to_be_visible()

def audit_all_cards(page):
    seen = set()
    for batch in range(10):
        page.goto("http://localhost:4173/#/games/astral-dominion")
        page.evaluate("localStorage.removeItem('bgh.gemstone.local-match.v1')")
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
    assert seen == set(CARDS), (len(seen), set(CARDS)-seen)
    print(f"Verified all {len(seen)} development cards at {page.viewport_size}")

def audit_feedback(page):
    page.add_init_script("""(() => {
        window.__gemstoneSoundCount = 0;
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function(...args) {
            window.__gemstoneSoundCount++;
            return start.apply(this,args);
        };
    })()""")
    page.goto("http://localhost:4173/#/games/gemstone-dynasty")
    sound = page.get_by_role("button", name="Sound effects", exact=True)
    expect(sound).to_have_attribute("aria-pressed","false")
    sound.click()
    expect(sound).to_have_attribute("aria-pressed","true")
    page.reload()
    expect(sound).to_have_attribute("aria-pressed","true")
    page.get_by_role("button",name="Start game").click()
    toast = page.locator(".ad-turn-toast")
    expect(toast).to_have_attribute("data-turn-player","0")
    expect(toast).to_contain_text("NEXT TURN")
    page.wait_for_function("window.__gemstoneSoundCount > 0")
    expect(toast).not_to_be_visible(timeout=3500)
    count = page.evaluate("window.__gemstoneSoundCount")
    for color in ("Diamond","Ruby","Sapphire"):
        page.get_by_role("button",name="Select "+color,exact=True).click()
    assert page.evaluate("window.__gemstoneSoundCount") == count, "Unconfirmed selections must not play action sounds"
    page.get_by_role("button",name="Confirm collection",exact=True).click()
    expect(toast).to_have_attribute("data-turn-player","1")
    page.wait_for_function("n => window.__gemstoneSoundCount > n", arg=count)
    expect(toast).not_to_be_visible(timeout=3500)
    sound.click()
    expect(sound).to_have_attribute("aria-pressed","false")
    count = page.evaluate("window.__gemstoneSoundCount")
    page.get_by_role("button",name="Reserve face-down tier 1").click()
    expect(toast).to_have_attribute("data-turn-player","0")
    expect(toast).not_to_be_visible(timeout=3500)
    assert page.evaluate("window.__gemstoneSoundCount") == count, "Muted game still emitted sound"
    page.get_by_role("button",name="Tiếng Việt",exact=True).click()
    expect(page.get_by_role("button",name="Âm thanh",exact=True)).to_have_attribute("aria-pressed","false")
    expect(toast).not_to_be_visible()
    page.reload()
    expect(page.get_by_role("button",name="Âm thanh",exact=True)).to_have_attribute("aria-pressed","false")
    print("Gemstone sound preference, confirmed action audio, local turn notice, timeout and mute PASS")

with sync_playwright() as p:
    browser = p.chromium.launch()
    feedback_page = browser.new_page(viewport={"width":1440,"height":900})
    audit_feedback(feedback_page)
    feedback_page.close()
    for size in [{"width":1440,"height":900},{"width":390,"height":844}]:
        page = browser.new_page(viewport=size)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto("http://localhost:4173/")
        expect(page.get_by_text("Gemstone Dynasty", exact=True)).to_be_visible()
        page.locator(".bgh-game-card").filter(has=page.get_by_role("heading", name="Gemstone Dynasty", exact=True)).get_by_role("link", name="Play local", exact=True).click()
        expect(page.get_by_role("heading",name="Gemstone Dynasty")).to_be_visible()
        page.get_by_role("button",name="Start game").click()
        expect(page.locator(".ad-market .ad-structure")).to_have_count(12)
        assert page.locator(".ad-market .ad-tier h3").all_text_contents() == ["Tier 1 · Mines", "Tier 2 · Workshops", "Tier 3 · Trade Guilds"]
        expect(page.locator(".ad-market .ad-deck")).to_have_count(3)
        assert_gem_images(page)
        assert_card_costs(page)
        assert_portrait_cards(page)
        assert_compact_board(page)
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
        assert page.locator(".ad-market .ad-structure").first.evaluate("el => getComputedStyle(el).backgroundColor") == "rgb(243, 233, 215)"
        assert_portrait_cards(page)
        card_id = page.locator(".ad-market .ad-structure").first.get_attribute("data-card-id")
        page.locator(".ad-market .ad-structure").first.click()
        expect(page.locator("dialog")).to_be_visible()
        expect(page.locator("#ad-detail-title")).to_have_text("Tier 1 development")
        expect(page.locator("dialog")).not_to_contain_text("0 VP")
        expect(page.locator("dialog table")).to_have_count(0)
        expect(page.locator("dialog .ad-purchase-gems")).to_be_visible()
        expect(page.locator("dialog .ad-actions button")).to_have_count(2)
        expect(page.locator("dialog")).not_to_contain_text("Permanent bonus")
        required = page.locator("dialog .ad-purchase-gems .ad-energy").evaluate_all("""els => Object.fromEntries(els.map(el => [el.querySelector("img").dataset.gem, Number(el.querySelector("b").textContent)]))""")
        assert required == {k:v for k,v in CARDS_BY_ID[card_id]["cost"].items() if v>0}, required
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
        # Reload preserves the exact market, turn, bank and reserved cards.
        saved = page.evaluate("localStorage.getItem('bgh.gemstone.local-match.v1')")
        assert saved
        page.reload()
        expect(page.get_by_text("Player 2’s turn")).to_be_visible()
        expect(page.locator(".ad-players .ad-panel").nth(0)).to_contain_text("1 reserved")
        assert page.evaluate("localStorage.getItem('bgh.gemstone.local-match.v1')") == saved
        audit_token_limit(page)
        audit_all_cards(page)
        audit_language(page)
        assert not errors, errors
        page.close()
    page = browser.new_page(viewport={"width":320,"height":740})
    page.goto("http://localhost:4173/#/games/astral-dominion")
    page.get_by_role("button",name="Start game").click()
    assert_gem_images(page)
    assert_card_costs(page)
    assert_portrait_cards(page)
    assert_compact_board(page)
    page.close()
    for width in (430, 760):
        page = browser.new_page(viewport={"width":width,"height":900})
        page.goto("http://localhost:4173/#/games/astral-dominion")
        page.get_by_role("button",name="Start game").click()
        assert_compact_board(page)
        assert_portrait_cards(page)
        page.close()
    for size in [{"width":1477,"height":678},{"width":1366,"height":768},{"width":1826,"height":865}]:
        page = browser.new_page(viewport=size)
        page.goto("http://localhost:4173/#/games/astral-dominion")
        for _ in range(2):
            page.get_by_role("button", name="+ Add Player", exact=True).click()
        page.get_by_role("button",name="Start game").click()
        for gem in ("diamond", "ruby", "sapphire", "emerald", "onyx", "gold"):
            token = page.locator(".ad-bank-token").filter(has=page.locator(f'img[data-gem="{gem}"]'))
            expect(token.locator("b")).to_have_text("5" if gem == "gold" else "7")
        assert_compact_board(page)
        assert_portrait_cards(page)
        page.close()
    bot_page = browser.new_page(viewport={"width":1440,"height":900})
    bot_page.goto("http://localhost:4173/#/games/astral-dominion")
    bot_page.get_by_role("combobox", name="Player 2 type").select_option("bot")
    bot_page.get_by_role("combobox", name="Bot difficulty 2").select_option("normal")
    bot_page.get_by_role("button", name="Start game").click()
    bot_page.get_by_role("button", name="Reserve face-down tier 1").click()
    expect(bot_page.get_by_text("Player 1’s turn")).to_be_visible(timeout=15000)
    expect(bot_page.locator(".ad-players .ad-panel").nth(1)).to_contain_text("Normal Bot")
    bot_page.reload()
    expect(bot_page.get_by_text("Player 1’s turn")).to_be_visible()
    bot_page.close()
    browser.close()
