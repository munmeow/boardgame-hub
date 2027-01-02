"""Isolated multi-client lobby-to-match smoke for the shared framework."""
import os
from playwright.sync_api import sync_playwright, expect

ORIGIN = "http://localhost:4173"
ROUTES = [
    ("abyss", "/rooms", 2, ".dsa-game"),
    ("spl", "/games/salt-pepper-lime/online", 2, ".spl-online-match"),
    ("rail", "/games/rail-and-ticket/online", 2, ".vr-prototype--online"),
    ("mosaic", "/games/mosaic/online", 2, ".mo-game"),
    ("gemstone", "/games/gemstone-dynasty/online", 2, ".ad-online-match"),
    ("moon", "/games/the-last-moon/online", 3, ".tlm-online-match"),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,
                                args=["--no-sandbox", "--disable-dev-shm-usage"])
    for game, route, seats, board in ROUTES:
        for width in (390, 1440):
            contexts = []
            try:
                pages = []
                for i in range(seats):
                    ctx = browser.new_context(viewport={"width": width, "height": 850})
                    contexts.append(ctx)
                    page = ctx.new_page()
                    page.goto(ORIGIN + "/#" + route)
                    if game in ("gemstone", "moon"):
                        page.get_by_role("button", name="English", exact=True).click()
                    page.get_by_label("Nickname", exact=True).fill("QA Player " + str(i + 1))
                    pages.append(page)
                host = pages[0]
                host.get_by_role("button", name="Create room", exact=True).click(timeout=20000)
                lobby = host.locator(".bgh-room-waiting")
                expect(lobby).to_be_visible(timeout=20000)
                toolbar = host.locator("[data-match-toolbar]")
                expect(toolbar).to_have_count(1)
                expect(toolbar).to_be_visible()
                toolbar.evaluate("(node) => { window.__qaToolbarNode = node; }")
                code = lobby.locator(".bgh-room-top .bgh-room-identity > h2").inner_text().strip()
                # Room metadata is compact by default; only the host can reveal the editor.
                editor = lobby.locator(".bgh-room-settings-form")
                edit_room = lobby.get_by_role("button", name="Edit room", exact=True)
                expect(editor).to_have_count(0)
                expect(edit_room).to_be_visible()
                edit_room.click()
                expect(editor).to_be_visible()
                expect(editor.get_by_role("button", name="Save", exact=True)).to_be_disabled()
                editor.get_by_label("Room name").fill("QA draft")
                expect(editor.get_by_role("button", name="Save", exact=True)).to_be_enabled()
                editor.get_by_role("button", name="Cancel", exact=True).click()
                expect(editor).to_have_count(0)
                expect(lobby.locator(".bgh-room-top .bgh-room-identity > h2")).to_have_text(code)
                if game == "spl":
                    edit_room.click()
                    editor.get_by_label("Room name").fill("QA Table")
                    editor.get_by_role("button", name="Save", exact=True).click()
                    expect(lobby.locator(".bgh-room-top .bgh-room-identity > h2")).to_have_text("QA Table")
                    expect(editor).to_have_count(0)
                    expect(lobby.locator(".bgh-room-code")).to_have_text(code)
                start = lobby.get_by_role("button", name="Start match", exact=True)
                expect(start).to_be_disabled()
                expect(lobby.get_by_role("button", name="Ready", exact=True)).to_have_count(0)
                for guest in pages[1:]:
                    guest.get_by_label("Room code", exact=True).fill(code)
                    guest.get_by_role("button", name="Join room", exact=True).click(timeout=20000)
                    guest_lobby = guest.locator(".bgh-room-waiting")
                    expect(guest_lobby).to_be_visible(timeout=20000)
                    expect(guest_lobby.get_by_role("button", name="Edit room", exact=True)).to_have_count(0)
                    expect(guest_lobby.locator(".bgh-room-settings-form")).to_have_count(0)
                    if game == "spl":
                        expect(guest_lobby.locator(".bgh-room-top .bgh-room-identity > h2")).to_have_text("QA Table")
                expect(start).to_be_disabled()
                for guest in pages[1:]:
                    guest.locator(".bgh-room-waiting").get_by_role("button", name="Ready", exact=True).click()
                expect(start).to_be_enabled(timeout=15000)
                start.click()
                for page in pages:
                    expect(page.locator(".bgh-room-waiting")).to_have_count(0, timeout=20000)
                    expect(page.locator(board)).to_be_visible(timeout=20000)
                expect(toolbar).to_have_count(1)
                expect(toolbar).to_be_visible()
                assert toolbar.evaluate("(node) => node === window.__qaToolbarNode"), "Toolbar remounted during match entry"
                expect(toolbar.locator(":scope > button")).to_have_count(3)
                expect(toolbar.locator(":scope > details.bgh-match-settings")).to_have_count(1)
                expect(toolbar.locator(".bgh-quick-rules-trigger")).to_have_count(1)
                expect(toolbar.locator(".bgh-fullscreen")).to_have_count(1)
                if game == "spl":
                    expect(host.locator(".spl-experience-header [data-match-toolbar]")).to_have_count(1)
                    expect(host.locator(".bgh-header [data-match-toolbar]")).to_have_count(0)
                    expect(host.locator(".bgh-shell > .bgh-header")).to_be_hidden()
                # Open the original guide from the in-match toolbar, never a second rule implementation.
                rules = host.get_by_role("button", name="Rules", exact=True)
                expect(rules).to_have_count(1)
                expect(rules).to_be_visible(timeout=15000)
                rules.click()
                guide = host.locator("dialog.bgh-rules[open]")
                expect(guide).to_be_visible()
                host.keyboard.press("Escape")
                expect(guide).to_have_count(0)
                expect(host.locator(board)).to_be_visible()
                # One public info owner per eligible game, private role phases are excluded.
                trigger = host.locator(".bgh-match-info-trigger")
                if game == "moon":
                    expect(trigger).to_have_count(0)
                else:
                    expect(trigger).to_have_count(1)
                    expect(trigger).to_be_visible(timeout=15000)
                    mode = "combined"
                    expect(trigger).to_have_attribute("data-match-info-mode", mode)
                    trigger.click()
                    dialog = host.locator("dialog.bgh-match-info[open]")
                    expect(dialog).to_be_visible()
                    expect(dialog).to_have_attribute("data-match-info-mode", mode)
                    choices = dialog.locator(".bgh-player-choices button")
                    expect(choices).to_have_count(seats)
                    choices.nth(1).click()
                    expect(choices.nth(1)).to_have_attribute("aria-pressed", "true")
                    expect(dialog.locator(".bgh-player-inspection")).to_be_visible()
                    if game == "gemstone":
                        expect(dialog.get_by_text("Victory points", exact=True)).to_be_visible()
                        expect(dialog.get_by_text("Reserved", exact=True)).to_be_visible()
                    dialog.get_by_role("button", name="Action log").click()
                    expect(dialog.locator(".bgh-player-inspection")).to_have_count(0)
                    if game == "spl":
                        expect(dialog.locator(".bgh-log-note")).to_be_visible()
                    if game == "rail":
                        expect(host.locator(".vr-action-log")).to_have_count(0)
                    host.keyboard.press("Escape")
                    expect(dialog).to_have_count(0)
                    trigger.click()
                    expect(dialog).to_be_visible()
                    dialog.get_by_role("button", name="Close", exact=True).click()
                    expect(dialog).to_have_count(0)
                toolbar.locator("summary").click()
                expect(toolbar.locator(".bgh-match-settings-panel")).to_be_visible()
                print(f"PASS {game} {width}px: {seats} isolated clients, ready/start"
                      + (", native match dialog" if game != "moon" else ", private phase"), flush=True)
            finally:
                for ctx in contexts:
                    ctx.close()
    browser.close()
