"""Exercise the catalogue and salvage quest in Chromium, including touch controls.

Pass an optional folder for desktop and phone screenshots.
"""
import math
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri() + "?debug#playtest"
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def shot(page, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS / f"{name}.png"), animations="disabled")


def state(page):
    return page.evaluate("salvageTest.state")


def advance(page, time):
    page.evaluate("(time)=>salvageTest.advance(time)", time)


def action(page, selector, touch=False):
    control = page.locator(selector)
    if touch:
        control.tap()
    else:
        control.click()


def quest(page):
    page.locator("#quest-toggle").click()
    return page.locator("#quest-jobs [aria-current=step] strong").inner_text()


def build(page, touch):
    page.evaluate("works.hero(Works.booth.x,Works.booth.y)")
    action(page, "#yard-action", touch)
    preview = page.locator("#ship-preview")
    original = preview.evaluate("c=>c.toDataURL()")
    action(page, "#ship-turn-right", touch)
    assert original != preview.evaluate("c=>c.toDataURL()")
    action(page, "#ship-designs button:nth-child(2)", touch)
    assert page.locator("#ship-order").inner_text() == "Order Blue Adriatic"
    assert page.evaluate("works.state.placed===0 && works.state.phase==='quiet'")
    page.locator("#ship-outfit").select_option("2")
    shot(page, "phone-catalogue" if touch else "desktop-catalogue")
    action(page, "#ship-order", touch)
    assert page.evaluate("[works.state.design,works.state.outfit]") == [1,2]
    align = "#crane-align"
    for number in range(7):
        advance(page, 5)
        page.wait_for_function("works.state.phase==='ready'")
        action(page, align, touch)
        advance(page, 9)
        assert page.evaluate("works.state.phase==='carried'"), page.evaluate("works.state.phase")
        if number == 3 and not touch:
            assert page.locator("#yard-task").is_hidden()
            shot(page, "desktop-crane")
        action(page, align, touch)
        advance(page, 11)
        assert page.evaluate("works.state.placed") == number + 1
    assert page.evaluate("works.state.phase==='complete'")
    for line in range(2):
        page.evaluate("(i)=>works.hero(Works.lines[i].x,Works.lines[i].y)", line)
        action(page, "#yard-action", touch)
    advance(page, 8)
    assert page.evaluate("works.great.launched")
    page.evaluate("works.hero(Works.gangway.x,Works.gangway.y)")
    action(page, "#boat-action", touch)
    assert page.evaluate("works.great.afloat")


def debug_explorer(page, touch):
    if not touch:
        for _ in range(6):
            action(page, "#camera-zoom-out")
        page.wait_for_function("Math.abs(pula.view.zoom-.4)<.005")
        assert page.locator("#camera-zoom-out").is_disabled()
    action(page, "#debug-explorer", touch)
    page.wait_for_function("works.great.afloat && salvageTest.state.radar")
    for _ in range(6):
        if page.locator("#camera-zoom-out").is_disabled():
            break
        action(page, "#camera-zoom-out", touch)
    page.wait_for_function("Math.abs(pula.view.zoom-.4)<.005")
    assert page.locator("#camera-zoom-value").inner_text() == "40%"
    action(page, "#camera-zoom-in", touch)
    page.wait_for_function("Math.abs(pula.view.zoom-.5)<.005")
    action(page, "#boat-action", touch)
    page.wait_for_function("!works.great.afloat")
    assert page.locator("#boat-action").inner_text() == "Board via gangway"
    shot(page, "phone-gangway" if touch else "desktop-gangway")
    x, y = page.evaluate("()=>pula.screen(...Works.gangwayRoute()[1])")
    if touch:
        page.touchscreen.tap(x, y)
    else:
        page.mouse.click(x, y, button="right")
    page.wait_for_function("works.great.afloat")
    assert state(page)["radar"] and not state(page)["bag"]["salvageRadar"]
    if not touch:
        test_practice_salvage(page)
    page.evaluate("resetTestRun()")
    page.wait_for_function("!works.great.launched && !salvageTest.state.radar")
    assert not state(page)["found"] and not state(page)["bag"]["salvageWasher"]


def test_practice_salvage(page):
    assert "Škver Practice Salvage" in state(page)["found"]
    action(page, "#salvage-action")
    advance(page, 12)
    page.get_by_role("button", name="Launch submersible").wait_for(timeout=5000)
    action(page, "#salvage-action")
    advance(page, 4.2)
    action(page, "#salvage-action")
    advance(page, 2.1)
    assert state(page)["site"] == "Škver Practice Salvage"
    recover(page, "salvageWasher")
    action(page, "#dive-ascend")
    advance(page, 7)
    assert state(page)["phase"] == "deck"
    assert page.evaluate("Salvage.remaining(salvageTest.salvage,Salvage.practice)===0")
    assert page.evaluate("!Salvage.recoverable(salvageTest.state.bag)")
    assert quest(page) == "Search the coast for salvage"
    page.locator("#quest-log [data-close]").click()


def commission_radar(page, touch):
    page.wait_for_function("salvageTest.state.sailing===0")
    assert quest(page) == "Visit Mate at Rt Marjan"
    action(page, "#quest-route", touch)
    assert state(page)["sailing"] > 0
    advance(page, 105)
    page.wait_for_function("!works.great.afloat", timeout=20000)
    page.wait_for_function("Salvage.gap(salvageTest.state.player,Salvage.fisherman)<3", timeout=20000)
    action(page, "#fisherman-action", touch)
    assert "Here’s the radar" in page.locator("#fisherman-speech").inner_text()
    assert "repayment" not in page.locator("#fisherman-speech").inner_text()
    shot(page, "phone-mate-radar" if touch else "desktop-mate-radar")
    action(page, "#fisherman-accept", touch)
    assert state(page)["deal"] and not state(page)["radar"]
    assert state(page)["bag"]["salvageRadar"] == 1
    assert "as repayment" in page.locator("#fisherman-speech").inner_text()
    assert "you’d rather keep it" in page.locator("#fisherman-speech").inner_text()
    action(page, "#fisherman-accept", touch)
    assert quest(page) == "Fit the radar"
    action(page, "#quest-route", touch)
    page.wait_for_function("works.great.afloat", timeout=20000)
    action(page, "#salvage-action", touch)
    assert state(page)["radar"] and state(page)["bag"]["salvageRadar"] == 0
    action(page, "#salvage-radar-toggle", touch)
    assert page.evaluate("!Salvage.radarActive(salvageTest.salvage)")
    assert page.locator("#salvage-scope").is_hidden()
    action(page, "#salvage-radar-toggle", touch)
    assert page.evaluate("Salvage.radarActive(salvageTest.salvage)")


def start_dive(page, touch):
    assert quest(page) == "Search the coast for salvage"
    action(page, "#quest-route", touch)
    advance(page, 45)
    page.get_by_role("button", name="Launch submersible").wait_for()
    assert state(page)["found"]
    shot(page, "phone-radar" if touch else "desktop-radar")
    action(page, "#salvage-action", touch)
    assert state(page)["phase"] == "lowering"
    advance(page, 2.05)
    if not touch:
        shot(page, "desktop-lowering")
    advance(page, 3)
    assert state(page)["phase"] == "floating"
    assert page.locator("#dive-view").is_hidden()
    action(page, "#salvage-action", touch)
    if not touch:
        advance(page, .5)
        shot(page, "desktop-descent")
    advance(page, 2.2)
    assert state(page)["phase"] == "bottom"
    page.locator("#dive-view").wait_for()
    assert page.locator("#dive-oxygen").evaluate("bar=>bar.value") > 0


def go_sub(page, x, y):
    """Pilot toward a point using the same directional input as the phone stick."""
    for _ in range(24):
        d = state(page)["dive"]
        if d["snag"]:
            page.locator("#dive-action").click()
            continue
        dx, dy = x - d["x"], y - d["y"]
        distance = math.hypot(dx, dy)
        if distance < 16:
            return
        page.evaluate("([x,y,t])=>salvageTest.steerSub(x,y,t)",
                      [dx / distance, dy / distance, min(.48, distance / 220)])
    raise AssertionError(("Sub could not reach target", x, y, state(page)["dive"]))


def recover(page, item, waypoints=()):
    for x, y in waypoints:
        go_sub(page, x, y)
    token = next(token for token in state(page)["dive"]["items"] if token["id"] == item)
    go_sub(page, token["x"], token["y"])
    page.locator("#dive-action").click()
    # The arm reaches out first; the bag is filled once the find is stowed.
    assert state(page)["bag"][item] == 0
    page.wait_for_function("document.querySelector('#dive-action').disabled")
    advance(page, 1.6)
    assert state(page)["bag"][item] == 1
    assert page.locator("#dive-action").is_disabled()
    assert page.locator("#dive-action").is_disabled()


def desktop(page):
    assert state(page)["bag"]["palaceKey"] == 0
    page.evaluate("works.hero(Salvage.fisherman.x,Salvage.fisherman.y)")
    page.locator("#fisherman-action").click()
    assert "Come back when you have an explorer" in page.locator("#fisherman-speech").inner_text()
    page.locator("#fisherman-accept").click()
    assert not state(page)["deal"]
    debug_explorer(page, False)
    assert quest(page) == "Build an explorer at Škver"
    page.locator("#quest-log [data-close]").click()
    build(page, False)
    commission_radar(page, False)
    start_dive(page, False)
    shot(page, "desktop-seabed")
    page.keyboard.down("w")
    page.wait_for_timeout(350)
    page.keyboard.up("w")
    assert state(page)["dive"]["x"] > 250
    recover(page, "romanCoin")
    page.locator("#dive-bag").click()
    assert "Bronze as" in page.locator("#inventory-list").inner_text()
    page.locator("#inventory-close").click()
    page.locator("#dive-ascend").click()
    assert state(page)["phase"] == "rising"
    advance(page, 7)
    assert state(page)["phase"] == "deck" and works_afloat(page)
    assert quest(page) == "Recover the Palace Key"
    page.locator("#quest-route").click()
    advance(page, 35)
    page.locator("#salvage-action").click()
    advance(page, 4)
    page.locator("#salvage-action").click()
    advance(page, 2)
    assert state(page)["site"] == "Emperor’s Anchorage"
    recover(page, "palaceKey", [(530, 650), (891, 598), (900, 348)])
    page.locator("#dive-ascend").click()
    advance(page, 7)
    assert quest(page) == "Turn the key at the Peristil"
    page.locator("#quest-favour-route").click()
    advance(page, 45)
    page.wait_for_function("!works.great.afloat")
    page.locator("#fisherman-action").click()
    assert page.locator("#fisherman-accept").inner_text() == "Give Bronze as"
    page.locator("#fisherman-accept").click()
    assert "windowsill" in page.locator("#fisherman-speech").inner_text()
    page.locator("#fisherman-accept").click()
    assert state(page)["paid"]
    assert state(page)["bag"]["romanCoin"] == 0 and state(page)["bag"]["palaceKey"] == 1
    page.evaluate('salvageTest.give("romanCoin")')
    page.locator("#fisherman-action").click()
    page.locator("#fisherman-accept").click()
    assert "You should enjoy that treasure" in page.locator("#fisherman-speech").inner_text()
    assert state(page)["bag"]["romanCoin"] == 1
    page.locator("#fisherman-accept").click()
    assert quest(page) == "Turn the key at the Peristil"
    page.locator("#quest-route").click()
    page.wait_for_function("works.great.afloat && salvageTest.state.sailing>0", timeout=25000)
    advance(page, 125)
    page.wait_for_function("!works.great.afloat")
    assert state(page)["player"]["y"] < 100
    # The quest rewards the existing item and uses the existing real keyhole.
    page.evaluate("works.hero(43.5,33.5)")
    page.locator("#rift-action").click()
    page.wait_for_function("rift.state?.kind==='enter'")
    page.evaluate("resetTestRun()")
    assert state(page)["bag"]["palaceKey"] == 0 and not state(page)["radar"]


def works_afloat(page):
    return page.evaluate("works.great.afloat")


def phone(page):
    debug_explorer(page, True)
    build(page, True)
    commission_radar(page, True)
    start_dive(page, True)
    shot(page, "phone-seabed")
    # Real touch-stick pointer capture. Chromium's protocol keeps the contact down.
    session = page.context.new_cdp_session(page)
    r = page.locator("#dive-stick").bounding_box()
    x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    session.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + 40, "y": y - 15}]})
    page.wait_for_timeout(450)
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(600)
    assert state(page)["dive"]["x"] > 280, state(page)["dive"]
    page.set_viewport_size({"width": 844, "height": 390})
    page.locator("#dive-stick").wait_for()
    assert page.locator("#dive-ascend").is_visible()
    shot(page, "phone-landscape")
    page.set_viewport_size({"width": 390, "height": 844})
    net = next(h for h in state(page)["dive"]["hazards"] if h["kind"] == "net")
    go_sub(page, net["x"], net["y"] + 115)
    d = state(page)["dive"]
    dx, dy = net["x"] - d["x"], net["y"] - d["y"]
    size = math.hypot(dx, dy)
    page.evaluate("([x,y])=>salvageTest.steerSub(x,y,1)", [dx / size, dy / size])
    assert state(page)["dive"]["snag"]
    action(page, "#dive-action", True)
    assert not state(page)["dive"]["snag"]
    advance(page, 110)
    assert state(page)["phase"] == "deck"
    assert works_afloat(page) and page.locator("#dive-view").is_hidden()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    scenarios = {
        "desktop": (desktop, {"viewport": {"width": 1440, "height": 900}}),
        "phone": (phone, {"viewport": {"width": 390, "height": 844},
                          "device_scale_factor": 2, "is_mobile": True, "has_touch": True, "reduced_motion": "reduce"}),
    }
    for name, (scenario, options) in scenarios.items():
        if len(sys.argv) > 2 and sys.argv[2] != name:
            continue
        errors = []
        page = browser.new_page(**options)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(ENTRY, wait_until="load")
        page.wait_for_function("Boolean(window.salvageTest)")
        try:
            scenario(page)
        except Exception as error:
            if errors:
                raise AssertionError(errors) from error
            raise
        assert not errors, errors
        print(f"Salvage {name} passed.", flush=True)
        page.close()
    browser.close()
