"""The explorer's hull in Chromium: damage, the warning, repairs at Škver, sinking and the replacement.

Run from the project root: python tests/explorer.py [screenshot folder] [desktop|phone] [--headed]
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri() + "?debug#playtest"
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
SHOTS = Path(ARGS[0]) if ARGS else None
ONLY = ARGS[1] if len(ARGS) > 1 else None


def shot(page, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
        page.wait_for_timeout(150)
        page.screenshot(path=str(SHOTS / f"{name}.png"))


def state(page):
    return page.evaluate("explorer.state")


def launch(page):
    page.locator("#debug-explorer").click()
    page.wait_for_function("explorer.state.aboard")


# Seconds into a repair (Works.REPAIR): tow 5.5, lines 1.4, then 5.4 a plate,
# paint 2.8, horn 2.4, cast off 1.2, back out 5.
PLATES = 6.9


def damage_and_warn(page, tag):
    page.evaluate("explorer.sail(27,-146)")
    s = state(page)
    assert s["helmHull"] and not s["warning"] and s["armour"] == 1, s
    # Charges against her side: she takes them, far better than a small boat.
    for _ in range(3):
        page.evaluate("explorer.blast(0,3)")
    s = state(page)
    assert 55 < s["hull"] < 90, s["hull"]
    assert s["aboard"] and s["scars"] and not s["warning"], s
    shot(page, f"{tag}-hull-marked")
    page.evaluate("explorer.hull(34)")
    page.wait_for_timeout(250)
    s = state(page)
    assert s["warning"] and s["level"] == "warn" and not s["vignette"], s
    assert "Škver" in page.locator("#hull-warning-text").inner_text()
    shot(page, f"{tag}-hull-warning")
    page.evaluate("explorer.hull(11)")
    page.wait_for_timeout(250)
    s = state(page)
    assert s["level"] == "critical" and s["vignette"], s
    assert s["scars"][0] == 3 and s["scars"][1] == 3
    shot(page, f"{tag}-hull-critical")
    # The route button plots a course for the yard.
    page.locator("#hull-warning-route").click()
    assert page.evaluate("salvageTest.state.sailing") > 0


def repair(page, tag):
    page.evaluate("explorer.moor()")
    page.evaluate("salvageTest.salvage.euros=150")
    page.wait_for_timeout(200)
    s = state(page)
    assert not s["aboard"] and not s["warning"], s
    # €150 buys 37% at €4 a percent.
    assert s["yardAction"] and "€148" in s["yardAction"], s["yardAction"]
    shot(page, f"{tag}-repair-offer")
    page.locator("#yard-action").click()
    s = state(page)
    assert s["repairing"] and s["repair"]["plates"] == 5 and s["euros"] == 2, s
    length = s["repair"]["length"]
    moments = [("tow", 2.6, "tow"), ("moor", 6.2, "moor"), ("plate-cart", PLATES + 1.0, "plates"),
               ("plate-carry", PLATES + 3.2, "plates"), ("plate-lower", PLATES + 4.2, "plates"),
               ("plate-weld", PLATES + 4.7, "plates"), ("plates-3", PLATES + 5.4 * 2 + 3.6, "plates"),
               ("paint", PLATES + 27 + 1.3, "paint"), ("horn", PLATES + 27 + 2.8 + .7, "test"), ("back", length - 2.2, "back")]
    for name, at, phase in moments:
        page.evaluate("(t)=>explorer.repairAt(t)", at)
        page.wait_for_timeout(200)
        s = state(page)
        assert s["repair"] and s["repair"]["phase"] == phase, (name, s["repair"])
        shot(page, f"{tag}-repair-{name}")
    # Partway through the plates, the first ones are on and their marks gone.
    page.evaluate("(t)=>explorer.repairAt(t)", PLATES + 5.4 * 3)
    s = state(page)
    assert s["repair"]["seated"] == 3 and s["scars"][0] == 0 and s["scars"][3] > 0, s
    assert s["patches"] and len(s["patches"]) == 3
    assert 11 < s["shown"] < 48
    # Hurry it along: done, mended to 48%, at her anchorage.
    page.locator("#yard-action").click()
    page.evaluate("explorer.advance(.1)")
    s = state(page)
    assert not s["repairing"] and not s["repair"] and s["hull"] == 48 and s["patches"] is None, s
    shot(page, f"{tag}-repaired-partly")
    # With money she is mended in full.
    page.evaluate("salvageTest.salvage.euros=5000")
    page.wait_for_timeout(150)
    assert "€208" in state(page)["yardAction"]
    page.locator("#yard-action").click()
    page.evaluate("(t)=>explorer.repairAt(t)", 999)
    page.evaluate("explorer.advance(.1)")
    s = state(page)
    assert s["hull"] == 100 and s["euros"] == 5000 - 208 and s["scars"] is None, s


def sink_and_rebuy(page, tag):
    page.evaluate("salvageTest.salvage.upgrades={armour:1,sonar:2}")
    assert page.evaluate("explorer.board()")
    page.evaluate("explorer.sail(27,-146)")
    page.evaluate("explorer.hull(4)")
    page.evaluate("explorer.blast(0,2.5)")
    page.wait_for_timeout(400)
    s = state(page)
    assert s["sink"] > 0 and not s["aboard"] and s["upgrades"] == {}, s
    assert page.evaluate("window.water.player().hp") > 0
    shot(page, f"{tag}-sunk")
    # The yard sells her again: €900 down, the rest owed.
    page.evaluate("salvageTest.salvage.euros=900")
    page.evaluate("works.hero(Works.booth.x,Works.booth.y)")
    page.wait_for_timeout(150)
    assert "Rebuy" in state(page)["yardAction"]
    page.locator("#yard-action").click()
    page.locator("#ship-catalogue").wait_for(state="visible")
    assert "€900 now" in page.locator("#ship-order").inner_text()
    page.locator("#ship-designs button:nth-child(4)").click()
    shot(page, f"{tag}-rebuy-catalogue")
    page.locator("#ship-order").click()
    s = state(page)
    assert s["autopilot"] and s["euros"] == 0 and s["debt"] == page.evaluate("Market.rebuildPrice") - 900, s
    page.evaluate("explorer.advance(25)")
    shot(page, f"{tag}-rebuilding")
    for _ in range(40):
        if state(page)["launched"]:
            break
        page.evaluate("explorer.advance(10)")
    s = state(page)
    assert s["launched"] and s["hull"] == 100 and not s["sink"] and not s["autopilot"], s
    assert s["upgrades"] == {}


def desktop(page):
    launch(page)
    damage_and_warn(page, "desktop")
    repair(page, "desktop")
    sink_and_rebuy(page, "desktop")


def phone(page):
    launch(page)
    page.evaluate("explorer.sail(27,-146)")
    page.evaluate("explorer.hull(12)")
    page.wait_for_timeout(250)
    assert state(page)["level"] == "critical"
    shot(page, "phone-hull-critical")
    page.evaluate("explorer.moor()")
    page.evaluate("salvageTest.salvage.euros=0")
    page.wait_for_timeout(150)
    assert "free" in state(page)["yardAction"], state(page)["yardAction"]
    page.locator("#yard-action").tap()
    page.evaluate("(t)=>explorer.repairAt(t)", PLATES + 5.4 + 4.7)
    shot(page, "phone-repair-weld")
    page.evaluate("(t)=>explorer.repairAt(t)", 999)
    page.evaluate("explorer.advance(.1)")
    assert state(page)["hull"] == 30


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless="--headed" not in sys.argv)
    scenarios = {
        "desktop": (desktop, {"viewport": {"width": 1440, "height": 900}}),
        "phone": (phone, {"viewport": {"width": 390, "height": 844},
                          "device_scale_factor": 2, "is_mobile": True, "has_touch": True, "reduced_motion": "reduce"}),
    }
    for name, (scenario, options) in scenarios.items():
        if ONLY and ONLY != name:
            continue
        errors = []
        page = browser.new_page(**options)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(ENTRY, wait_until="load")
        page.wait_for_function("Boolean(window.explorer)")
        try:
            scenario(page)
        except Exception as error:
            if errors:
                raise AssertionError(errors) from error
            raise
        assert not errors, errors
        print(f"Explorer {name} passed.", flush=True)
        page.close()
    browser.close()
