"""Sell finds to Baba Ana and Mirko, enter the auction house, and fit an upgrade.

Pass an optional folder for desktop and phone screenshots.
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri() + "?debug"
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def shot(page, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS / f"{name}.png"), animations="disabled")


def run(browser, phone):
    size = {"width": 390, "height": 844} if phone else {"width": 1280, "height": 720}
    page = browser.new_page(viewport=size, has_touch=phone, is_mobile=phone)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.wait_for_timeout(1200)
    tag = "phone" if phone else "desktop"
    for item, count in [("salvageWasher", 1), ("romanCoin", 2), ("romanBrooch", 1), ("romanCameo", 1), ("romanMask", 1)]:
        page.evaluate("([id,n])=>salvageTest.give(id,n)", [item, count])
    # Baba Ana, just inside the Silver Gate at Pazar: everyday finds only.
    page.evaluate("works.hero(76.5,24.2)")
    page.locator("#market-action").wait_for(state="visible")
    page.locator("#market-action").click()
    shot(page, f"{tag}-ana")
    assert page.locator(".market-item").count() == 5
    page.locator(".market-item", has_text="cameo").click()
    assert "too fine" in page.locator("#market-speech").inner_text()
    page.locator(".market-item", has_text="Bronze as").click()
    page.locator(".market-item", has_text="Bronze as").click()
    page.locator("#market-sell").click()
    assert page.evaluate("salvageTest.salvage.euros") == 10000 + 36
    assert page.locator(".bill").count() >= 3
    shot(page, f"{tag}-ana-paid")
    page.locator("#market-dialogue [data-close]").click()
    # Mirko, inside Vila Plevna.
    page.evaluate("works.hero(38.5,-11.6)")
    page.locator("#door-action").wait_for(state="visible")
    page.locator("#door-action").click()
    page.evaluate("works.hero(14.2,7.0)")
    page.locator("#market-action").wait_for(state="visible")
    assert page.locator("#market-action").inner_text() == "Talk to Mirko"
    shot(page, f"{tag}-auction")
    page.locator("#market-action").click()
    page.locator(".market-item", has_text="Dolphin fibula").click()
    page.locator(".market-item", has_text="Emerald sea cameo").click()
    page.locator("#market-sell").click()
    assert page.evaluate("salvageTest.salvage.euros") == 10000 + 36 + 150 + 812
    shot(page, f"{tag}-mirko-paid")
    page.locator("#market-dialogue [data-close]").click()
    # Back out through the door, then fit an upgrade at the yard catalogue.
    page.evaluate("works.hero(14.5,20.6)")
    page.locator("#door-action").wait_for(state="visible")
    page.locator("#door-action").click()
    page.evaluate("works.hero(Works.booth.x,Works.booth.y)")
    page.locator("#yard-action").click()
    page.locator("#tab-upgrades").click()
    assert "cast off both mooring lines" in page.locator("#upgrade-lede").inner_text()
    assert page.locator("#orbital-purchase").is_disabled()
    assert page.locator(".upgrade", has_text="Deep sonar array").locator("button").is_disabled()
    page.locator("#ship-catalogue [data-close]").click()
    page.locator("#debug-explorer").click()
    page.wait_for_function("works.great.launched && works.great.afloat")
    page.locator("#boat-action").click()
    page.wait_for_function("!works.great.afloat")
    page.evaluate("works.hero(Works.booth.x,Works.booth.y)")
    page.locator("#yard-action").click()
    assert page.locator("#orbital-purchase").is_enabled()
    shot(page, f"{tag}-upgrades")
    page.locator(".upgrade", has_text="Deep sonar array").locator("button").click()
    assert page.evaluate("salvageTest.salvage.upgrades.sonar") == 1
    assert page.evaluate("Salvage.reach(salvageTest.salvage)") == 30
    price = page.evaluate("Market.upgradeById.sonar.prices[0]")
    assert page.evaluate("salvageTest.salvage.euros") == 10000 + 36 + 150 + 812 - price
    assert not errors, errors
    page.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    run(browser, False)
    run(browser, True)
    browser.close()
print("Market desktop and phone passed.")
