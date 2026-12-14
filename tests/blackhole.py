"""The Telegrin flag: the beacon, the saucer, the ball and its five-second fuse, the black hole,
dying inside it, getting out, the collapse and the crater, and Restart."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE

APPROACH = (-107.5, 42.5)  # Telegrin's walkable approach, about 3.6 tiles from the mast
SAFE = (-74.5, 49.5)      # beyond the farthest the horizon reaches, down the east trail
SEA = (-110.5, 100.5)     # water off Meje: it must never be touched


def place(page, x, y):
    page.evaluate("([x,y])=>Object.assign(hero,{x,y})", [x, y])
    page.wait_for_timeout(150)


def hp(page):
    return int(page.locator("#hp-text").inner_text().split("/")[0])


def seek(page, t):
    page.evaluate("t=>blackhole.seek(t)", t)


def clock(page):
    """The timeline lives in blackhole.js; the test follows it instead of copying seconds."""
    return page.evaluate("BlackHole.time")


def says(page, *words):
    """The objective line is written on the next frame, so wait for it."""
    page.wait_for_function("(words)=>words.some(w=>document.querySelector('#objective-text').textContent.includes(w))",
                           arg=list(words), timeout=5000)


def state(page, expr):
    return page.evaluate(f"blackhole.state.{expr}")


def trigger(page):
    place(page, *APPROACH)
    page.wait_for_function("blackhole.state.started")


def beacon_and_saucer(page):
    assert state(page, "phase") == "idle" and not state(page, "started")
    place(page, -124.5, 55.5)
    page.wait_for_timeout(300)
    assert "Telegrin" not in page.evaluate("document.querySelector('#objective-text').textContent"), "The beacon needs no caption"
    assert not state(page, "started"), "The flag must wait until the hero walks up to it"
    trigger(page)
    assert state(page, "phase") == "arrive"
    # It comes down out of the sky and hangs east of the flag.
    T = clock(page)
    seek(page, T["arrive"] * .3)
    high = state(page, "ship")
    seek(page, T["arrive"] + .3)
    ship = state(page, "ship")
    assert high["z"] > ship["z"] + 8, "The saucer should drop out of the sky"
    assert abs(ship["z"] - 4.6) < .6 and abs(ship["x"] + 106.5) < .3 and abs(ship["y"] - 39.5) < .3, ship
    says(page, "saucer", "coming down")
    # It throws the ball at the flag and leaves; nothing of it remains.
    seek(page, T["release"] + .4)
    flying = state(page, "orb")
    assert flying and flying["flying"], "The ball is in the air"
    seek(page, T["land"] + .5)
    orb = state(page, "orb")
    assert orb and not orb["flying"] and abs(orb["x"] + 109.6) < .3 and abs(orb["y"] - 41.4) < .3, orb
    says(page, "goes off in")
    seek(page, T["gone"] + .2)
    assert state(page, "ship") is None, "The saucer flies away and is gone"
    assert hp(page) == 100 and state(page, "R") == 0, "Nothing happens until the five seconds are up"


def fuse_is_five_seconds(page):
    # The ball lands and the hole opens exactly five seconds later.
    T = clock(page)
    assert abs(T["ignite"] - T["land"] - 5) < 1e-9
    seek(page, T["ignite"] - .2)
    assert state(page, "phase") == "fuse"
    seek(page, T["ignite"] + .2)
    assert state(page, "phase") == "grow" and 0 < state(page, "R") < 4


def swallowed(page, pristine):
    # Stay put at the flag and the horizon catches you. You are drawn in, the
    # whole event plays out, and only then does it kill you.
    T = clock(page)
    seek(page, T["ignite"] + .8)
    assert state(page, "dead") and hp(page) > 0, "Caught, but not dead yet"
    says(page, "pulling you in", "nothing left")
    x0 = page.evaluate("hero.x")
    seek(page, T["burst"] - .1)
    assert state(page, "absorbed") and hp(page) > 0, "Drawn in to the middle, still alive while it grows"
    assert abs(page.evaluate("hero.x") - x0) > 1 or abs(page.evaluate("hero.y") - 42.5) > 1, "The hero was carried to the middle"
    seek(page, T["burst"] + .2)
    assert state(page, "phase") == "after" and hp(page) > 0, "Alive through the collapse and the blast"
    assert not state(page, "won")
    seek(page, T["done"] + .2)
    page.wait_for_selector("#complete:not([hidden])", timeout=8000)
    assert hp(page) == 0
    assert page.locator("#complete-title").text_content() == "Dead"
    assert page.locator("#complete").get_attribute("data-cause") == "blackhole"
    page.locator("#replay").click()
    page.wait_for_function("!blackhole.state.started")
    assert hp(page) == 100 and state(page, "phase") == "idle" and not state(page, "dead")
    assert page.evaluate("demolition.hash()") == pristine, "Restart must bring back the same Marjan"


def escape_and_crater(page, pristine):
    trigger(page)
    T = clock(page)
    seek(page, T["ignite"] + .2)
    cells = [[-105.5, 45.5], [-102.5, 38.5], [-116.5, 44.5], [-110.5, 49.5], [-119.5, 40.5]]
    before = page.evaluate("c=>c.map(([x,y])=>blackhole.cell(x,y,.05).color)", cells)
    sea = page.evaluate("([x,y])=>blackhole.cell(x,y,0).color", SEA)
    place(page, *SAFE)
    seek(page, T["ignite"] + 1)
    assert hp(page) == 100, "A hero well clear is not touched"
    radius = state(page, "R")
    assert 5 < radius < 14, radius
    taken = state(page, "cursor")
    assert taken > 10, f"Only {taken} objects have gone in"
    # This phase lasts .3 seconds. Read everything in the same frame as the seek.
    hold = page.evaluate("""t=>{
      blackhole.seek(t);
      const s=blackhole.state;
      return {phase:s.phase, crater:s.craterOn, all:s.cursor===s.targets.length,
        note:BlackHole.note(s,hero.x,hero.y)};
    }""", T["holdAt"] + .1)
    assert hold["phase"] == "hold" and hold["crater"] and hold["all"], hold
    assert "Stay clear" in hold["note"], hold
    seek(page, T["done"])
    assert state(page, "phase") == "after" and state(page, "won") and hp(page) == 100
    fires = page.evaluate("""Emergency.fires.filter(f=>f.kind==='crater').map(f=>({
      hot:f.heat>0, land:BlackHole.isLand(blackhole.state,f.x,f.y), x:f.x, y:f.y
    }))""")
    assert len(fires) >= 3 and all(f["hot"] and f["land"] for f in fires), fires
    page.wait_for_function("demolition.collapsing()===0", timeout=30000)
    page.wait_for_timeout(300)
    says(page, "You got away")
    after = page.evaluate("c=>c.map(([x,y])=>blackhole.cell(x,y,.05).color)", cells)
    assert sum(a != b for a, b in zip(after, before)) >= 4, "The ground inside the circle should be a crater"
    assert page.evaluate("([x,y])=>blackhole.cell(x,y,0).color", SEA) == sea, "The sea is left alone"
    assert page.evaluate("demolition.rubble()") > 0, "Ruins are left on the ridge"
    assert page.evaluate("demolition.hash()") != pristine
    # The crater can be walked across and the hero is not hurt by it.
    place(page, -110.5, 44.5)
    page.wait_for_timeout(400)
    assert hp(page) == 100 and state(page, "phase") == "after"
    page.locator("#reset").click()
    page.wait_for_function("!blackhole.state.started")
    page.wait_for_timeout(300)
    assert page.evaluate("demolition.hash()") == pristine, "Restart must bring back the same Marjan"
    assert page.evaluate("demolition.rubble()") == 0 and state(page, "phase") == "idle"
    assert not state(page, "craterOn") and state(page, "orders.length") == 0
    assert page.evaluate("Emergency.fires.length===0 && AirResponse.aircraft.every(a=>a.state==='parked')")


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero && !!window.blackhole")
    page.wait_for_timeout(800)
    pristine = page.evaluate("demolition.hash()")
    beacon_and_saucer(page)
    fuse_is_five_seconds(page)
    swallowed(page, pristine)
    escape_and_crater(page, pristine)
    # With reduced motion the same event runs, held still, without errors.
    page.emulate_media(reduced_motion="reduce")
    escape_and_crater(page, pristine)
    page.emulate_media(reduced_motion="no-preference")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for w, h in [(1280, 820), (390, 844)]:
            page = browser.new_page(viewport={"width": w, "height": h})
            exercise(page)
            print(f"Firefox {w}×{h}: beacon, saucer, ball, five-second fuse, black hole, death, escape, collapse, "
                  "crater, restart and reduced motion passed", flush=True)
            page.close()
        browser.close()
