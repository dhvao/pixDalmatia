"""The whole route: Palace Key, the fight, the move to the Pula Arena, the gate, the
city and the star machine home. Needs Python Playwright and its Firefox build.

Pass a folder to keep screenshots: python3 tests/pula.py /some/folder
"""
import time

from playwright.sync_api import sync_playwright

from roman_split import BY_KEYHOLE, hero, open_game, settled, shot

# Ground well inside the city: outside the gate, and beside the star machine.
BEYOND_GATE = (130, 72)
BY_MACHINE = (33.5, 110.6)


def state(page):
    return page.evaluate("""()=>({area:pula.area,mode:pula.mode,fight:pula.fight,hero:pula.hero,
        boss:pula.boss,view:pula.view,door:pula.door})""")


def wait(page, expression, seconds=40):
    page.wait_for_function("()=>" + expression, timeout=seconds * 1000)


def turn_key(page):
    """By the keyhole, turn the key and skip the monster's entrance."""
    hero(page, *BY_KEYHOLE)
    page.keyboard.press("f")
    settled(page)
    wait(page, "pula.fight.status==='fighting' && pula.area==='RomanSplit'")


def to_arena(page, skip=False):
    """Bring it to 31% with the debug button, then land one bolt's worth."""
    page.locator("#boss-weaken").click()
    wait(page, "pula.fight.hp===279")
    page.evaluate("pula.strike(500)")
    wait(page, "pula.mode==='crossing'")
    assert page.evaluate("pula.fight.hp") == 270, "No blow carries past 30%"
    assert page.locator("#reveal-skip").is_visible()
    if skip:
        page.locator("#reveal-skip").click()
    wait(page, "pula.mode==='fight'")


def wheel(page, direction, steps=8):
    box = page.locator("#dungeon").bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    for _ in range(steps):
        page.mouse.wheel(0, 100 * direction)
    time.sleep(.4)


def win(page):
    page.evaluate("pula.strike(9999)")
    wait(page, "pula.mode==='victory'")
    wait(page, "pula.mode==='free'")
    # The view eases back from the Arena to the player's own zoom.
    wait(page, "Math.abs(pula.view.zoom-pula.view.playerZoom)<.01", 10)
    time.sleep(.3)


def on_screen(page, label):
    now = state(page)
    x, y = now["hero"]["onScreen"]
    width, height = now["view"]["size"]
    assert 0 <= x <= width and 0 <= y <= height, (label, now["hero"], now["view"])


def crank_home(page):
    page.evaluate("([x,y])=>pula.place(x,y)", BY_MACHINE)
    page.locator("#crank-action").wait_for(state="visible")
    page.keyboard.press("f")
    wait(page, "pula.mode==='machine'")
    wait(page, "pula.mode==='idle'")
    time.sleep(.4)


def desktop(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1440, "height": 900})
    turn_key(page)
    page.evaluate("pula.hurt(17)")
    before = state(page)["hero"]
    to_arena(page)

    # The same fight, carried across.
    now = state(page)
    assert now["area"] == "Pula" and now["fight"]["stage"] == "arena" and now["fight"]["hp"] == 270, now["fight"]
    assert now["hero"]["hp"] == before["hp"] and now["hero"]["items"] == before["items"], (before, now["hero"])
    assert now["boss"]["drawn"] and now["door"] == 0
    assert page.locator("#boss-bar").is_visible()
    shot(page, "pula-arena")

    # The view is held on the sand and the gate is barred.
    held = now["view"]
    wheel(page, 1)
    wheel(page, -1)
    assert abs(state(page)["view"]["zoom"] - held["zoom"]) < .01, "Zoom is locked in the fight"
    assert not page.evaluate("pula.open(130,72)"), "The city is closed until it falls"
    on_screen(page, "arena")

    win(page)
    now = state(page)
    assert now["fight"]["status"] == "won" and now["door"] == 1 and not now["boss"]["drawn"], now
    assert page.locator("#boss-bar").is_hidden()
    shot(page, "pula-gate-open")

    # Out through the gate on foot, then as far back as the game zooms.
    page.evaluate("([x,y])=>pula.walk(x,y)", BEYOND_GATE)
    wait(page, f"Math.hypot(pula.hero.x-{BEYOND_GATE[0]},pula.hero.y-{BEYOND_GATE[1]})<1.5", 30)
    wheel(page, 1)
    assert state(page)["view"]["playerZoom"] < .6
    shot(page, "pula-zoomed-out")
    wheel(page, -1, 4)

    crank_home(page)
    now = state(page)
    assert now["area"] == "Split", now
    assert abs(now["hero"]["x"] - BY_KEYHOLE[0]) < .1 and abs(now["hero"]["y"] - BY_KEYHOLE[1]) < .1, now["hero"]
    shot(page, "pula-home")

    # A new turn of the key is a new fight.
    turn_key(page)
    now = state(page)
    assert now["fight"]["hp"] == now["fight"]["max"] and not now["fight"]["crossed"], now["fight"]
    page.close()


def resume_and_restart(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1280, "height": 800})
    turn_key(page)
    page.evaluate("pula.strike(200)")
    # A visit in the middle of the fight: the machine takes it up where it was.
    page.locator("#pula-visit").click()
    wait(page, "pula.area==='Pula' && pula.mode==='free'")
    crank_home(page)
    now = state(page)
    assert now["area"] == "RomanSplit" and now["fight"]["hp"] == 700 and now["boss"]["drawn"], now

    # Falling on the sand ends the run; Try again starts it clean.
    to_arena(page, skip=True)
    page.evaluate("pula.hurt(999)")
    page.locator("#replay").click()
    time.sleep(.6)
    now = state(page)
    assert now["area"] == "Split" and now["mode"] == "idle" and now["fight"]["status"] == "idle", now
    assert now["hero"]["hp"] == 100 and page.locator("#boss-bar").is_hidden()
    turn_key(page)
    to_arena(page, skip=True)
    assert state(page)["boss"]["drawn"]
    page.close()


def small_and_calm(browser, errors):
    for name, options in (("phone", {"viewport": {"width": 390, "height": 760}, "has_touch": True}),
                          ("calm", {"viewport": {"width": 1280, "height": 800}, "reduced_motion": "reduce"})):
        page = open_game(browser, errors, debug=True, **options)
        turn_key(page)
        to_arena(page)
        on_screen(page, name)
        assert state(page)["boss"]["drawn"], name
        shot(page, f"pula-arena-{name}")
        win(page)
        crank_home(page)
        assert state(page)["area"] == "Split", name
        page.close()


def main():
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for run in (desktop, resume_and_restart, small_and_calm):
            errors = []
            run(browser, errors)
            assert not errors, (run.__name__, errors)
            print(f"{run.__name__}: passed")
        browser.close()


if __name__ == "__main__":
    main()
