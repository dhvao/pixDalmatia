"""The Palace Key, the change into Roman Split and the way back. Needs Python Playwright and its Firefox build.

Pass a folder to keep screenshots: python3 tests/roman_split.py /some/folder
"""
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri()
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
# Open ground beside the keyhole, and the realm's outer wall (rift.js, roman-split.js).
BY_KEYHOLE = (43.4, 33.2)
WALL = (13.5, 1.5, 75.5, 53.5)


def shot(page, name):
    if SHOTS:
        SHOTS.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(SHOTS / f"{name}.png"))


def area(page):
    return page.evaluate("rift.area")


def view(page):
    return page.evaluate("rift.view")


def inside(point):
    return WALL[0] < point["x"] < WALL[2] and WALL[1] < point["y"] < WALL[3]


def hero(page, x, y):
    page.evaluate("([x,y])=>works.hero(x,y)", [x, y])
    time.sleep(.35)
    # The Peristil sphinx wakes for anyone at the keyhole; take up its challenge.
    fight = page.locator('button:has-text("Fight!")')
    if fight.is_visible():
        page.keyboard.press("Space")
        fight.wait_for(state="hidden")


def settled(page, skip=True):
    """Wait out the change, and by default skip Anubis’s entrance too."""
    if skip and page.evaluate("()=>Boolean(realm.reveal)"):
        page.evaluate("realm.skip()")
    page.wait_for_function("()=>!rift.state", timeout=45000)
    time.sleep(.3)


def open_game(browser, errors, debug=False, **options):
    page = browser.new_page(**options)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: message.type == "error" and errors.append(message.text))
    page.goto(ENTRY + ("?debug#playtest" if debug else "#playtest"))
    page.wait_for_function("()=>!!window.rift && !!window.works")
    # The salvage suite earns the key through gameplay. Seed it here to exercise the realm.
    page.evaluate("rift.giveKey()")
    # These suites look at the realm itself: Anubis waits for the test to start the fight.
    page.evaluate("realm.hold()")
    time.sleep(1)
    return page


def bag(page):
    page.locator("#inventory-toggle").click()
    rows = page.locator("#inventory-list li b").all_inner_texts()
    page.locator("#inventory-close").click()
    return rows


def one_key(page):
    assert view(page)["items"]["palaceKey"] == 1, view(page)["items"]
    assert [row for row in bag(page) if "Palace Key" in row] == ["Palace Key"], bag(page)


def screen_point(page, x, y):
    """Where a floor tile is drawn, measured from the hero's own label."""
    return page.evaluate("""([x,y])=>{
        const box=document.querySelector('#dungeon').getBoundingClientRect();
        // Screen pixels per tile, including any framing of the colossus.
        const {player,scale:unit}=rift.view;
        const label=document.querySelector('#player-label'), dx=x-player.x, dy=y-player.y;
        return [box.left+parseFloat(label.style.left)+(dx*World.axisX-dy*World.axisY)*unit,
          box.top+parseFloat(label.style.top)+6+((dx*World.axisY+dy*World.axisX)*World.slope+2.51*World.rise)*unit];
    }""", [x, y])


def desktop(browser, errors):
    page = open_game(browser, errors, viewport={"width": 1440, "height": 900})
    assert area(page) == "Split"
    one_key(page)

    # Without the key: a hint, and nothing changes.
    hero(page, *BY_KEYHOLE)
    page.evaluate("rift.takeKey()")
    action = page.locator("#rift-action")
    action.wait_for()
    # The label follows the bag on the next HUD update.
    page.wait_for_function("document.querySelector('#rift-action').textContent==='Examine the keyhole'")
    page.keyboard.press("f")
    page.wait_for_function("()=>document.body.innerText.includes('The Palace Key lies in the Split Channel')")
    shot(page, "desktop-no-key")
    time.sleep(1)
    assert area(page) == "Split" and page.evaluate("rift.state") is None

    # Restart clears recovered quest items.
    for _ in range(3):
        page.evaluate("resetTestRun()")
        time.sleep(.3)
        assert view(page)["items"]["palaceKey"] == 0
    page.evaluate("rift.giveKey()")

    # Away from the keyhole there is nothing to turn.
    hero(page, 45.5, 24.5)
    assert action.is_hidden()
    page.keyboard.press("f")
    time.sleep(.3)
    assert page.evaluate("rift.state") is None

    # The hero stays put as the camera takes in the cats, then the ring.
    hero(page, *BY_KEYHOLE)
    assert action.inner_text() == "Turn the Palace Key"
    entry = view(page)["player"]
    shot(page, "desktop-modern")
    page.evaluate("""()=>{window.gaps=[];let last=performance.now();
        const tick=now=>{gaps.push(now-last);last=now;if(rift.state) requestAnimationFrame(tick);};
        window.watch=()=>requestAnimationFrame(tick);}""")
    page.keyboard.press("f")
    page.evaluate("watch()")
    assert page.evaluate("rift.state.kind") == "enter"
    page.keyboard.down("s")
    page.mouse.click(300, 300)
    page.keyboard.press("e")
    held = view(page)
    assert held["player"] == entry
    page.wait_for_function("()=>rift.state?.phase==='race' && rift.state.radius>5")
    shot(page, "desktop-ring")
    held = view(page)
    assert held["player"] == entry
    page.keyboard.up("s")
    settled(page, skip=False)
    shot(page, "desktop-realm")
    print("  longest frame during the change: %d ms" % max(page.evaluate("gaps")))
    assert area(page) == "RomanSplit"
    assert inside(view(page)["player"]) and view(page)["items"]["palaceKey"] == 1
    assert page.locator("#rift-exit").is_hidden(), "No way out without ?debug"
    assert action.is_hidden()
    # Skip the waking statues.
    page.evaluate("realm.skip()")
    time.sleep(.3)

    # Walking at the wall goes no further than the wall.
    hero(page, 16.5, 8.5)
    for key, seconds in (("w", 1.5), ("a", 1.5), ("s", .3), ("d", .3)):
        page.keyboard.down(key)
        time.sleep(seconds)
        page.keyboard.up(key)
        assert inside(view(page)["player"]), view(page)["player"]
    shot(page, "desktop-boundary")

    # Teleport works, but not through the seal.
    for target in ((8.5, 8.5), (16.5, -3.5), (20.5, 8.5)):
        hero(page, 16.5, 8.5)
        page.wait_for_selector("#skill-teleport:not([disabled])", timeout=20000)
        page.keyboard.press("w")
        page.mouse.click(*screen_point(page, *target), button="right")
        time.sleep(.6)
        assert inside(view(page)["player"]), (target, view(page)["player"])
    assert view(page)["player"]["x"] > 18, "Teleport should still work inside the realm"

    # Map travel only knows the realm's own places, and walks there.
    hero(page, 44.5, 30.5)
    page.locator("#map-toggle").click()
    options = page.locator("#city-destination option").all_inner_texts()
    shot(page, "desktop-map")
    assert options and not any(word in " ".join(options) for word in ("Riva", "Zagreb", "Bačvice", "Poljud")), options
    page.locator("#city-destination").select_option(label="Golden Gate · Northern forecourt")
    page.get_by_role("button", name="Walk here").click()
    if page.locator("#city-destination").is_visible():
        page.locator("#map-toggle").click()
    page.wait_for_function("()=>rift.view.player.y<12.5", timeout=40000)
    assert inside(view(page)["player"])

    # Nothing else from modern Split reaches in: no flight, doors, boats or TNT depots.
    for x, y in ((44.5, 30.5), (45.5, 49.5), (19.5, 24.5), (70.5, 24.5)):
        hero(page, x, y)
        for selector in ("#flight-action", "#boat-action", "#door-action", "#bunker-action", "#challenge-action"):
            assert page.locator(selector).is_hidden(), (selector, x, y)
        page.keyboard.press("f")
        assert area(page) == "RomanSplit"

    # The usual powers still run without trouble.
    hero(page, 44.5, 30.5)
    for key in ("q", "e", "t"):
        page.keyboard.press(key)
        time.sleep(.3)
    page.mouse.click(*screen_point(page, 47.5, 30.5), button="right")
    time.sleep(2.5)
    assert area(page) == "RomanSplit" and inside(view(page)["player"])

    # Restart from inside the realm, and in the middle of a change.
    page.evaluate("resetTestRun()")
    time.sleep(.5)
    assert area(page) == "Split"
    assert view(page)["items"]["palaceKey"] == 0
    page.evaluate("rift.giveKey()")
    hero(page, *BY_KEYHOLE)
    page.keyboard.press("f")
    page.locator("#dungeon").focus()
    page.evaluate("resetTestRun()")
    time.sleep(3.5)
    assert area(page) == "Split" and page.evaluate("rift.state") is None
    assert page.evaluate("!document.querySelector('#dungeon').closest('[inert]')"), "Controls stayed locked"
    assert view(page)["items"]["palaceKey"] == 0
    page.close()


def debug_exit(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1440, "height": 900})
    exit_button = page.locator("#rift-exit")
    assert exit_button.is_hidden()
    for turn in range(2):
        hero(page, *BY_KEYHOLE)
        entry = view(page)["player"]
        page.keyboard.press("f")
        settled(page)
        hero(page, 70.5, 24.5)
        exit_button.click()
        assert page.evaluate("rift.state.kind") == "unlock"
        page.wait_for_function("()=>rift.state?.phase==='contract' && rift.area==='Split'")
        shot(page, "desktop-unlock")
        settled(page)
        assert area(page) == "Split"
        assert view(page)["player"] == entry and view(page)["camera"] == entry, (entry, view(page))
        assert exit_button.is_hidden()
        assert view(page)["items"]["palaceKey"] == 1
    shot(page, "desktop-back")
    # The statues stay asleep on their plinths.
    for spot in ((44.5, 30.5), (43.5, 24.5)):
        hero(page, *spot)
        time.sleep(1.5)
        assert page.locator("#boss-intro").is_hidden()
    page.close()


def phone(browser, errors):
    for width, height in ((390, 844), (320, 568), (844, 390)):
        page = open_game(browser, errors, debug=True, viewport={"width": width, "height": height}, has_touch=True)
        one_key(page)
        hero(page, *BY_KEYHOLE)
        action = page.locator("#rift-action")
        action.wait_for()
        shot(page, f"phone-{width}-modern")
        entry = view(page)["player"]
        action.tap()
        page.wait_for_function("()=>rift.state?.phase==='race' && rift.state.radius>3")
        shot(page, f"phone-{width}-ring")
        settled(page)
        assert area(page) == "RomanSplit"
        shot(page, f"phone-{width}-realm")
        before = view(page)["player"]
        point = screen_point(page, before["x"] - 1.5, before["y"] + 1.5)
        under = page.evaluate("p=>{const e=document.elementFromPoint(...p);return e && (e.id||e.tagName)}", point)
        page.touchscreen.tap(*point)
        time.sleep(1.5)
        assert view(page)["player"] != before and inside(view(page)["player"]), (
            "A tap should walk in the realm", width, height, point, under, entry, view(page)["player"])
        exit_button = page.locator("#rift-exit")
        for button in (exit_button, page.locator("#rift-replay")):
            box = button.bounding_box()
            assert box and box["x"] >= 0 and box["x"] + box["width"] <= width and box["y"] + box["height"] <= height
        exit_button.tap()
        settled(page)
        assert area(page) == "Split" and view(page)["player"] == entry
        page.close()


def calm_and_resize(browser, errors):
    page = open_game(browser, errors, viewport={"width": 1200, "height": 800}, reduced_motion="reduce")
    hero(page, *BY_KEYHOLE)
    started = time.time()
    page.keyboard.press("f")
    settled(page)
    assert area(page) == "RomanSplit" and time.time() - started < 3
    page.close()
    page = open_game(browser, errors, viewport={"width": 1200, "height": 800})
    hero(page, *BY_KEYHOLE)
    page.keyboard.press("f")
    page.wait_for_function("()=>rift.state?.phase==='race'")
    page.set_viewport_size({"width": 700, "height": 900})
    settled(page)
    assert area(page) == "RomanSplit"
    page.close()


def main():
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        for run in (desktop, debug_exit, phone, calm_and_resize):
            run(browser, errors)
            print(f"{run.__name__}: passed")
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
