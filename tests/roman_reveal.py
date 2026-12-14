"""Anubis’s entrance and attacks, the two waking statues and the breakable palace.
Needs Python Playwright and its Firefox build.

Pass a folder to keep screenshots: python3 tests/roman_reveal.py /some/folder
"""
import time

from playwright.sync_api import sync_playwright

from roman_split import BY_KEYHOLE, hero, open_game, screen_point, settled, shot, view


def reveal(page):
    return page.evaluate("realm.reveal")


def cast(page):
    return {statue["name"].split()[0]: statue for statue in page.evaluate("realm.cast")}


def enter(page):
    """Turn the key and stop as the entrance begins."""
    hero(page, *BY_KEYHOLE)
    page.keyboard.press("f")
    page.wait_for_function("()=>!!realm.reveal")


def seek(page, t):
    page.evaluate("t=>realm.seek(t)", t)
    time.sleep(.45)


def leave(page):
    page.locator("#rift-exit").click()
    settled(page)
    assert page.evaluate("rift.area") == "Split"


def in_view(page, label):
    figure = page.evaluate("realm.figure")
    left, top, right, bottom = figure["box"]
    width, height = figure["view"]
    assert left >= -1 and top >= -1 and right <= width + 1 and bottom <= height + 1, (label, figure)
    return figure


def damaged(page):
    """Every Roman object that is no longer whole."""
    return page.evaluate("""()=>realm.objects().filter(o=>{
        const s=realm.status(o.index); return s.status!=='standing' || s.level>0;
    }).map(o=>o.type)""")


def desktop(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1440, "height": 900})
    page.wait_for_function("()=>!!window.realm")
    enter(page)
    assert reveal(page) and not page.evaluate("realm.risen")
    assert page.locator("#reveal-skip").is_visible()

    # The world is held: keys and clicks other than Skip do nothing.
    seek(page, 0.3)
    held = view(page)["player"]
    page.keyboard.down("w")
    page.mouse.click(400, 300)
    time.sleep(.4)
    page.keyboard.up("w")
    assert view(page)["player"] == held
    assert page.evaluate("document.querySelector('#dungeon').closest('[inert]')!==null")
    statues = cast(page)
    assert statues["Grgur"]["dormant"] and statues["Peristil"]["dormant"]

    # The pile forms in modern Split. Only the finished jackal summons the realm.
    arrivals = []
    for t in (.5, 1, 1.5, 2, 2.7):
        seek(page, t)
        arrivals.append(reveal(page)["cats"])
    assert arrivals[0] > 0 and arrivals[3] >= 2 * arrivals[2] > 2 * arrivals[1], arrivals
    assert page.evaluate("realm.figure") is None
    assert page.evaluate("rift.area") == "Split"
    shot(page, "reveal-cats")
    heights = []
    for t in (3.59, 3.78, 4.13):
        seek(page, t)
        if t < 4.08:
            assert page.evaluate("rift.area") == "Split"
        else:
            settled(page, skip=False)
            assert page.evaluate("rift.area") == "RomanSplit"
        box = in_view(page, t)["box"]
        heights.append(box[3] - box[1])
        shot(page, f"reveal-{t}")
    assert heights[-1] > heights[0], heights
    assert cast(page)["Grgur"]["dormant"], "The statues wait for its scream"
    assert not page.evaluate("realm.open(41,30)"), "Its ground is closed once it forms"

    # The statues wake in order: fingers and paw first, then the step and the head.
    seek(page, 4.98)
    statues = cast(page)
    assert statues["Grgur"]["grip"] == 1 and statues["Grgur"]["leave"] == 0, statues["Grgur"]
    assert statues["Peristil"]["paw"] == 1 and statues["Peristil"]["head"] == 0, statues["Peristil"]
    shot(page, "reveal-command")
    seek(page, 5.52)
    statues = cast(page)
    assert statues["Grgur"]["leave"] == 1 and statues["Peristil"]["head"] == 1

    # Running to the end leaves it formed and the hero in the foreground.
    page.evaluate("realm.play()")
    page.wait_for_function("()=>!realm.reveal", timeout=20000)
    time.sleep(1)
    assert page.evaluate("realm.risen") and page.locator("#reveal-skip").is_hidden()
    mark = view(page)["player"]
    assert abs(mark["x"] - 46.1) < .01 and abs(mark["y"] - 35.4) < .01, mark
    assert page.evaluate("realm.route(rift.view.player,{x:44.5,y:30.5})"), "A way round it"
    shot(page, "risen")

    # A manual zoom takes the view back from the framing.
    framed = view(page)["scale"]
    page.locator("#camera-zoom-in").evaluate("button=>button.click()")
    time.sleep(1)
    assert view(page)["scale"] > framed, (framed, view(page))

    # Walking behind him still works and nothing errors.
    hero(page, 39.5, 27.5)
    time.sleep(1)
    shot(page, "behind")

    # Escape skips, from the debug replay.
    page.locator("#rift-replay").click()
    assert reveal(page) and not page.evaluate("realm.risen")
    page.keyboard.press("Escape")
    time.sleep(.5)
    assert reveal(page) is None and page.evaluate("realm.risen")
    assert page.evaluate("!document.querySelector('#dungeon').closest('[inert]')")

    # The hero's own attacks break the palace. A stick of TNT first.
    assert not damaged(page)
    hero(page, 19.5, 38.5)
    time.sleep(1.5)
    before = view(page)["items"]["tnt"]
    page.keyboard.press("t")
    page.mouse.click(*screen_point(page, 22.6, 38.5))
    page.wait_for_function("()=>realm.objects().some(o=>realm.status(o.index).status!=='standing' || realm.status(o.index).level>0)",
                           timeout=30000)
    assert view(page)["items"]["tnt"] == before - 1
    time.sleep(4)
    shot(page, "tnt")

    # Each key turn summons the cats and restores the palace.
    leave(page)
    assert page.evaluate("demolition.rubble()") == 0, "Modern Split must be untouched"
    enter(page)
    assert reveal(page)
    settled(page)
    assert reveal(page) is None and page.evaluate("realm.risen")
    assert not damaged(page) and page.evaluate("demolition.rubble()") == 0
    assert not page.evaluate("realm.open(41,30)")

    # Then bolts: the pointer on a house wall.
    hero(page, 20.5, 37.5)
    time.sleep(1.5)
    for _ in range(4):
        page.mouse.move(*screen_point(page, 23.5, 37.5))
        time.sleep(.2)
        page.keyboard.press("q")
        time.sleep(1.2)
    hurt = page.evaluate("""()=>realm.objects().filter(o=>o.type==='domus')
        .reduce((sum,o)=>sum+demolition.info(o.index).damage,0)""")
    assert hurt > 0, "Bolts should chip the masonry"
    shot(page, "bolts")

    # A breach: the west court opens straight into Jupiter's court.
    west, east = {"x": 19.5, "y": 38.5}, {"x": 30.5, "y": 38.5}
    far = page.evaluate("([a,b])=>realm.route(a,b)", [west, east])
    for x, y in ((23.5, 38.5), (25.5, 38.5), (23.5, 37.5), (25, 38), (24.5, 38.5)):
        page.evaluate("([x,y])=>demolition.blast(x,y)", [x, y])
        time.sleep(2.5)
    near = page.evaluate("([a,b])=>realm.route(a,b)", [west, east])
    assert near and near < far / 2, ("No shortcut", far, near)
    hero(page, 24.5, 38.5)
    time.sleep(1)
    assert abs(view(page)["player"]["x"] - 24.5) < .5, "Rubble must hold the hero, not trap them"
    assert page.evaluate("([a,b])=>realm.route(a,b)", [{"x": 24.5, "y": 38.5}, {"x": 44.5, "y": 34.5}])
    shot(page, "breach")

    # Restart forgets everything, so the next visit plays the entrance again.
    page.locator("#reset").click()
    time.sleep(.6)
    assert not page.evaluate("realm.risen")
    enter(page)
    assert reveal(page) and not damaged(page)
    page.locator("#reveal-skip").click()
    time.sleep(.3)
    leave(page)

    # The replay button also works from modern Split.
    page.locator("#rift-replay").click()
    page.wait_for_function("()=>!!realm.reveal", timeout=30000)
    page.locator("#reveal-skip").click()
    page.close()


def phone(browser, errors):
    for width, height in ((390, 844), (320, 568), (844, 390)):
        page = open_game(browser, errors, debug=True, viewport={"width": width, "height": height}, has_touch=True)
        page.wait_for_function("()=>!!window.realm")
        enter(page)
        for t in (3.78, 4.14, 5.42):
            seek(page, t)
            in_view(page, (width, height, t))
        shot(page, f"reveal-{width}")
        skip = page.locator("#reveal-skip")
        box = skip.bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= width
        skip.tap()
        time.sleep(2)
        in_view(page, (width, height, "risen"))
        shot(page, f"risen-{width}")
        page.close()


def calm(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1200, "height": 800}, reduced_motion="reduce")
    page.wait_for_function("()=>!!window.realm")
    hero(page, *BY_KEYHOLE)
    page.keyboard.press("f")
    started = time.time()
    page.wait_for_function("()=>!rift.state && !realm.reveal && realm.risen", timeout=30000)
    assert time.time() - started < 5
    time.sleep(1)
    shot(page, "calm")
    camera = view(page)["camera"]
    time.sleep(1)
    assert view(page)["camera"] == camera
    page.close()


def fight(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1280, "height": 800})
    page.evaluate("realm.hold(false)")
    enter(page)
    page.evaluate("realm.skip()")

    # The beam: shown on the ground first, then it takes health and masonry.
    colonnade = page.evaluate("realm.objects().find(o=>o.type==='romanColonnade' && o.x===37).index")
    page.evaluate("""()=>{ works.hero(39.2,30.6); const d=realm.duel.state;
        Object.assign(d,{act:null,rest:0,cooldown:{beam:0,meteor:999,vortex:999}}); }""")
    page.wait_for_function("()=>realm.duel.state.act?.type==='beam'", timeout=30000)
    assert page.evaluate("realm.status", colonnade)["status"] == "standing"
    shot(page, "beam")
    page.wait_for_function("i=>realm.status(i).status!=='standing'", arg=colonnade, timeout=30000)
    assert page.evaluate("!Demolition.damaged(Split)"), "Modern Split was damaged"

    # Falling souls: rings first, then they land.
    page.evaluate("""()=>{ const d=realm.duel.state;
        Object.assign(d,{act:null,rest:0,cooldown:{beam:999,meteor:0,vortex:999}}); }""")
    page.wait_for_function("()=>realm.duel.state.meteors.length>0", timeout=30000)
    shot(page, "meteors")
    page.wait_for_function("()=>realm.duel.state.meteors.some(m=>m.struck)", timeout=30000)

    # The whirl drags a hero who does nothing towards its jaws.
    page.evaluate("""()=>{ const d=realm.duel.state;
        works.hero(44.5,37.5);
        Object.assign(d,{act:null,rest:0,meteors:[],cooldown:{beam:999,meteor:999,vortex:0}}); }""")
    far = "()=>{ const d=realm.duel.state, p=rift.view.player; return Math.hypot(p.x-d.x,p.y-d.y); }"
    page.wait_for_function("()=>realm.duel.state.act?.type==='vortex'", timeout=30000)
    before = page.evaluate(far)
    page.wait_for_function("()=>realm.duel.state.act?.t>2.2 || !realm.duel.state.act", timeout=30000)
    shot(page, "vortex")
    assert page.evaluate(far) < before - 1, (before, page.evaluate(far))

    # Left alone it wins, and Try again puts the palace back.
    page.wait_for_function("()=>!document.querySelector('#complete').hidden", timeout=120000)
    shot(page, "dead")
    page.locator("#replay").click()
    time.sleep(1)
    assert page.evaluate("rift.area") == "Split" and not page.evaluate("realm.risen")
    enter(page)
    assert page.evaluate("realm.duel.state.meteors.length") == 0 and not damaged(page)
    page.close()


def main():
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        for run in (desktop, phone, calm, fight):
            run(browser, errors)
            print(f"{run.__name__}: passed")
        browser.close()
    assert not errors, errors


if __name__ == "__main__":
    main()
