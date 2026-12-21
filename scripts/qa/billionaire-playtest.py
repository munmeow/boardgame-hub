"""Isolated Chromium acceptance checks (no shared rooms or production storage)."""
import os
import re

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("BILLIONAIRE_ORIGIN", "http://localhost:4173")
PREFIX = "bgh-billionaire-"
ROUTE = "/#/games/billionaire"


def el(page, part):
    return page.get_by_test_id(PREFIX + part)


def option(page, name):
    return el(page, "action-" + name).first


def visible(page, name):
    return option(page, name).is_visible()


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH") or None,
        args=["--disable-dev-shm-usage"],
    )
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 900})
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(BASE)
        entry = page.locator("article").filter(
            has=page.get_by_role("heading", name="Billionaire", exact=True)
        )
        expect(entry.locator('a[href="#/games/billionaire"]')).to_have_count(1)
        expect(entry.locator('a[href*="/online"]')).to_have_count(0)
        entry.locator('a[href="#/games/billionaire"]').click()
        expect(page).to_have_url(BASE + ROUTE)
        expect(el(page, "start")).to_be_enabled()
        el(page, "seat-type-1").select_option("person")
        el(page, "seat-0").fill("An thử Classic")
        el(page, "seat-1").fill("Bình thử Classic")
        el(page, "start").click()
        expect(el(page, "phase")).to_be_visible()
        expect(page.get_by_test_id(re.compile(PREFIX + r"space-\d+$"))).to_have_count(40)
        expect(el(page, "actor")).to_be_visible()
        expect(option(page, "roll")).to_be_enabled()
        option(page, "roll").click()
        expect(el(page, "phase")).to_be_visible()
        phase = el(page, "phase").get_attribute("data-phase")
        before = el(page, "actor").get_attribute("data-player-id")
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), f"horizontal page overflow at {width}px"
        page.reload()
        expect(el(page, "phase")).to_have_attribute("data-phase", phase)
        expect(el(page, "actor")).to_have_attribute("data-player-id", before)
        # Play normal turns until an unowned plot comes up for auction.
        for _ in range(45):
            if visible(page, "auction"):
                break
            control = next((k for k in ("end", "payDebt", "mortgage", "roll") if visible(page, k)), None)
            assert control is not None, f"unexpected {el(page, 'phase').inner_text()}"
            option(page, control).click()
        else:
            raise AssertionError("no unowned asset reached")
        option(page, "auction").click()
        expect(el(page, "phase")).to_have_attribute("data-phase", "auction")
        option(page, "bid").click()
        option(page, "pass").click()
        expect(el(page, "phase")).not_to_have_attribute("data-phase", "auction")
        page.get_by_text("Nhật ký ván", exact=True).click()
        expect(page.get_by_text(re.compile(r"trả 10 cho ngân hàng · đấu giá"))).to_be_visible()
        el(page, "reset").click()
        expect(el(page, "reset-confirm")).to_be_visible()
        el(page, "reset-confirm").click()
        expect(el(page, "start")).to_be_enabled()
        assert not errors, errors
        print(f"PASS {width}px · library, 40 spaces, roll, auction, save/resume and reset", flush=True)
        ctx.close()
    browser.close()
