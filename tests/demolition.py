"""TNT, crash cracks, every collapse kind, chaining, rubble, flight persistence and Restart."""
import math
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached

HOUSE = ("radunicaHouse", 97, 9)
CRASH_HOUSE = ("bacviceResidence", 165, 43)
TOWER = ("pointTower", 236, -51)
GALLERY = ("galleryBlock", 159, -100)
CAFE = ("cafe", 79, -75)
ZAGREB_PALACE = 3  # Kaptol chapter palace at 41,5

def object_at(page, landmark):
    index = page.evaluate("([type,x,y])=>Split.objects.findIndex(o=>o.type===type && o.x===x && o.y===y)", landmark)
    assert index >= 0, landmark
    return index


lum = lambda c: (c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11


def hp(page):
    return int(page.locator("#hp-text").inner_text().split("/")[0])


def wait_calm(page, timeout=15000):
    page.wait_for_function("demolition.collapsing()===0 && demolition.charges().length===0", timeout=timeout)


def stand(page, x, y):
    page.evaluate("([x,y])=>Object.assign(hero,{x,y})", [x, y])
    reached(page, x, y, .05)


def blow(page, spots):
    page.evaluate("s=>s.forEach(([x,y])=>demolition.place(x,y))", spots)
    page.evaluate("demolition.detonateAll()")


def scorches(page):
    return page.evaluate("Demolition.stateOf(demolition.area==='Split'?Split:Zagreb).scorches.length")


def thrown_charges(page, phone):
    """T aims and a click throws; the button arms a throw; both go off on impact."""
    stand(page, 33.5, 49.5)
    flying = "demolition.charges().length===1"
    gone = "demolition.charges().length===0"
    if not phone:
        page.mouse.move(*page.evaluate("()=>floorPixel(39.5,49.5)"))
        page.keyboard.press("t")
        assert page.evaluate("demolition.charges().length") == 0, "T only aims"
        page.mouse.click(*page.evaluate("()=>floorPixel(39.5,49.5)"), button="right")
        page.wait_for_function(flying)
        # It is in the air, away from the hero, and needs no five-second fuse.
        page.wait_for_function("demolition.charges().length===0 || demolition.charges()[0].x>34.5", timeout=3000)
        page.wait_for_function(gone, timeout=5000)
        assert hp(page) == 100 and scorches(page) == 1
    page.locator("#skill-tnt").click()
    assert page.locator("#timer-tnt").inner_text() == ("30 left" if phone else "29 left"), "the button only arms"
    page.mouse.click(*page.evaluate("()=>floorPixel(36.5,50.5)"), button="right")
    page.wait_for_function(flying, timeout=3000)
    page.wait_for_function(gone, timeout=5000)
    page.evaluate("resetTestRun()")
    page.wait_for_function("document.querySelector('#timer-tnt').textContent==='30 left'")
    page.wait_for_timeout(300)


def drop_and_time_fuse(page):
    """Set down a lit charge and time its fuse on the page clock."""
    page.evaluate("""()=>{
      window.fuse={placed:null,gone:null,first:null};
      const watch=()=>{
        const n=demolition.charges().length, now=performance.now();
        if (n && fuse.placed===null) { fuse.placed=now; fuse.first=demolition.charges()[0].fuse; }
        if (!n && fuse.placed!==null && fuse.gone===null) { fuse.gone=now; fuse.burst=demolition.particles(); }
        if (fuse.gone===null) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }""")
    page.evaluate("demolition.drop()")
    page.wait_for_function("demolition.charges().length===1")


def tnt_drop_fuse_and_scorch(page, phone):
    pristine = page.evaluate("demolition.hash()")
    assert page.locator("#timer-tnt").inner_text() == "30 left"
    assert page.locator("#skill-tnt").is_visible()
    assert hp(page) == 100

    # A charge set down at the hero's feet: its fuse runs five seconds.
    stand(page, 33.5, 49.5)
    ground = page.evaluate("demolition.cell(33.5,49.5,.05)")
    drop_and_time_fuse(page)
    assert page.locator("#timer-tnt").inner_text() == "29 left"
    charge = page.evaluate("demolition.charges()[0]")
    assert abs(charge["x"] - 33.5) < .01 and abs(charge["y"] - 49.5) < .01, charge
    stand(page, 39.5, 50.5)
    page.wait_for_timeout(2000)
    left = page.evaluate("demolition.charges()[0].fuse")
    assert 2.0 < left < 3.3, f"fuse after ~2.1 s: {left}"
    page.wait_for_function("fuse.gone!==null", timeout=9000)
    fuse = page.evaluate("fuse")
    seconds = (fuse["gone"] - fuse["placed"]) / 1000
    assert fuse["first"] > 4.9, fuse
    assert 4.7 < seconds < 6.0, f"the fuse ran {seconds:.2f} s"
    # The explosion: fireball, embers and smoke particles, and a scorch mark.
    assert fuse["burst"] > 30, f"only {fuse['burst']} explosion particles"
    page.wait_for_timeout(200)
    scorched = page.evaluate("demolition.cell(33.5,49.5,.05)")
    assert lum(scorched["color"]) < lum(ground["color"]) * .75, (ground, scorched)
    assert scorches(page) == 1
    assert page.evaluate("demolition.hash()") != pristine
    assert hp(page) == 100, "six tiles away is safe"
    # The scorch stays: smoke clears but the mark is baked.
    page.wait_for_function("demolition.particles()===0", timeout=12000)
    assert page.evaluate("demolition.cell(33.5,49.5,.05)")["color"] == scorched["color"]

    # A second one: standing a tile from the charge hurts.
    stand(page, 30.5, 49.5)
    drop_and_time_fuse(page)
    assert page.locator("#timer-tnt").inner_text() == "28 left"
    charge = page.evaluate("demolition.charges()[0]")
    assert abs(charge["x"] - 30.5) < .01 and abs(charge["y"] - 49.5) < .01, charge
    stand(page, 31.5, 49.5)
    page.wait_for_function("fuse.gone!==null", timeout=9000)
    page.wait_for_timeout(150)
    expected = round(6 + 46 * (1 - 1 / 3.5) ** 1.3)
    taken = 100 - hp(page)
    assert taken == expected, f"hero took {taken}, expected {expected} at one tile"
    assert 6 <= taken <= 52 and hp(page) > 0
    assert scorches(page) == 2

    # Chaining: a charge inside another's blast radius follows it at once.
    stand(page, 39.5, 52.5)
    page.evaluate("demolition.place(31.5,47.6); demolition.place(34.0,47.6); demolition.place(40.0,47.6)")
    page.evaluate("""()=>{
      const list=Demolition.charges;
      window.chain={start:performance.now(),times:{}};
      list.find(c=>Math.abs(c.x-31.5)<.01).fuse=.01;
      const watch=()=>{
        for (const x of [31.5,34.0,40.0]) if (!list.some(c=>Math.abs(c.x-x)<.01) && !(x in chain.times))
          chain.times[x]=performance.now()-chain.start;
        if (Object.keys(chain.times).length<2 || performance.now()-chain.start<1500) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }""")
    page.wait_for_function("Object.keys(chain.times).length>=2 && performance.now()-chain.start>1500", timeout=6000)
    chain = page.evaluate("chain")
    # (JavaScript prints the keys 34.0 and 40.0 as "34" and "40".)
    assert "34" in chain["times"], chain
    delay = chain["times"]["34"] - chain["times"]["31.5"]
    assert delay < 1200, f"the neighbouring charge waited {delay:.0f} ms after the first blast"
    assert "40" not in chain["times"], "6 tiles away is outside the 3.5-tile radius"
    left = page.evaluate("demolition.charges()")
    assert len(left) == 1 and left[0]["fuse"] > 2.5, left
    page.evaluate("demolition.detonateAll()")
    wait_calm(page)
    assert scorches(page) == 5


def crash_cracks(page):
    """Drive the 4×4 into a house at speed: it cracks, never falls."""
    crash_house = object_at(page, CRASH_HOUSE)
    stand(page, 25.5,-16.5)
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")
    # The skill bar is hidden in the 4×4; the driving controls carry a TNT
    # button (phones have no T key) that rolls a charge out behind the car.
    bag = int(page.locator("#timer-tnt").inner_text().split()[0])
    button = page.locator("#drive-tnt")
    # (The HUD shows the driving controls on the next frame.)
    button.wait_for(state="visible")
    page.wait_for_function("!document.querySelector('#drive-tnt').disabled")
    assert page.locator("#drive-tnt-count").inner_text() == str(bag)
    page.evaluate("Object.assign(rover,{x:169.5,y:55.2,angle:-Math.PI/2,speed:0,route:[]})")
    button.click()
    page.wait_for_function("demolition.charges().length===1")
    # The charge is lobbed out behind the car: read it once it has landed.
    page.wait_for_function("Math.hypot(demolition.charges()[0].x-rover.x,demolition.charges()[0].y-rover.y)>1.2",timeout=4000)
    spot = page.evaluate("[demolition.charges()[0], {x:rover.x,y:rover.y,a:rover.angle}]")
    charge, car = spot
    behind = -(charge["x"] - car["x"]) * math.cos(car["a"]) - (charge["y"] - car["y"]) * math.sin(car["a"])
    assert behind > 1.2, spot
    assert page.locator("#drive-tnt-count").inner_text() == str(bag - 1)
    assert page.locator("#timer-tnt").inner_text() == f"{bag - 1} left"
    assert page.evaluate("[0,1,2,3,4,5].every(d=>Split.walkable(169,49+d))")
    page.evaluate("Object.assign(rover,{x:169.5,y:55.2,angle:-Math.PI/2,speed:0,route:[]})")
    before = page.evaluate(f"demolition.hash()")
    page.keyboard.down("w")
    page.wait_for_function(f"demolition.info({crash_house}).damage>0", timeout=6000)
    page.keyboard.up("w")
    info = page.evaluate(f"demolition.info({crash_house})")
    assert info["status"] == "standing" and info["damage"] >= 6 and info["level"] >= 1, info
    page.wait_for_timeout(200)
    assert page.evaluate("Math.abs(rover.speed)<1 && rover.y>49"), "the crash stops the car at the wall"
    page.wait_for_timeout(100)
    assert page.evaluate("demolition.hash()") != before, "cracks are drawn"
    # Ram it again and again: the house cracks further but stays up.
    for _ in range(8):
        page.evaluate(f"demolition.crash({crash_house},9.5)")
    info = page.evaluate(f"demolition.info({crash_house})")
    assert info["status"] == "standing" and info["level"] >= 3, info
    assert abs(info["damage"] - info["hp"] * .8) < 1e-6, info
    assert page.evaluate("Split.tile(167,45)") == "h"
    page.keyboard.press("f")
    page.wait_for_function("!rover.occupied")


def landmark_crash_bands(page):
    """Cracks on a fortress redraw bands of its facade, never a stale cell."""
    fort = page.evaluate("demolition.find('gripeFortress')")
    o = page.evaluate(f"demolition.object({fort})")
    for f in (.15, .5, .85, .5):
        at = {"x": o["x"] + o["w"] * f, "y": o["y"] + o["d"]}
        band = page.evaluate(f"""at=>{{demolition.crash({fort},9.5,at);
          const out={{hash:demolition.hash(),cells:demolition.stats.lastCells}};
          demolition.redraw({fort});
          return {{...out,full:demolition.hash(),all:demolition.stats.lastCells}};}}""", at)
        assert band["hash"] == band["full"], ("a band redraw left stale cells", f, band)
        assert band["cells"] < band["all"] * .5, ("a fortress crash redrew most of it", f, band)
    assert page.evaluate(f"demolition.info({fort}).status") == "standing"


def house_collapse(page):
    house = object_at(page, HOUSE)
    stand(page, 98.5, 15.5)
    assert page.evaluate(f"Split.tile(97,9)==='h' && !Split.walkable(97,9) && demolition.info({house}).status==='standing'")
    # One charge is not enough for a house; it cracks.
    blow(page, [[96.5, 10.5]])
    wait_calm(page)
    info = page.evaluate(f"demolition.info({house})")
    assert info["status"] == "standing" and 0 < info["damage"] < info["hp"] and info["level"] >= 1, info
    # Two more bring it down, animated, into walkable rubble.
    blow(page, [[96.5, 10.5], [97.1, 10.5]])
    page.wait_for_function(f"demolition.info({house}).status!=='standing'")
    assert page.evaluate("Demolition.collapses.map(c=>c.kind)") == ["pancake"]
    assert page.evaluate("demolition.collapsing()") > 0, "the collapse is animated"
    page.wait_for_timeout(250)
    assert page.evaluate("demolition.particles()") > 60, "bricks and dust fly"
    wait_calm(page)
    assert page.evaluate(f"demolition.info({house}).status") == "ruined"
    assert page.evaluate("[9,10,11,12].every(y=>[97,98,99,100].every(x=>Split.tile(x,y)==='x' && Split.walkable(x,y)))")
    rubble = page.evaluate("demolition.rubble()")
    ruined = page.evaluate("[...Demolition.stateOf(Split).ruined].map(i=>[i,Split.objects[i].type])")
    assert rubble >= 15, (rubble, ruined)
    # The hero walks onto the ruin with an ordinary click.
    page.evaluate("order(98.5,11.5)")
    reached(page, 98.5, 11.5, .3)
    page.wait_for_function("document.querySelector('#character-status').textContent!=='Walking'")
    assert page.evaluate("Math.hypot(hero.x-98.5,hero.y-11.5)<.3 && Split.tile(Math.floor(hero.x),Math.floor(hero.y))==='x'")


def tower_topples(page):
    tower = object_at(page, TOWER)
    stand(page, 239.5, -40.5)
    info = page.evaluate(f"demolition.info({tower})")
    assert info["kind"] == "topple" and info["status"] == "standing", info
    # Charges along the south face: it falls north, away from them.
    health = hp(page)
    blow(page, [[236.5+i, -44.7] for i in range(6)])
    page.wait_for_function(f"demolition.info({tower}).status!=='standing'")
    fall = page.evaluate(f"Demolition.collapses.find(c=>c.index==={tower})")
    # (It may turn up to about 45° to miss the taller tower just north.)
    assert fall["kind"] == "topple" and fall["dir"]["y"] < -.6, fall["dir"]
    wait_calm(page, 20000)
    assert page.evaluate(f"demolition.info({tower}).status") == "ruined"
    assert page.evaluate("[236,241].every(x=>[-51,-46].every(y=>Split.tile(x,y)==='x'))")
    # Debris beyond the footprint is visual only: the lawn to the north stays lawn.
    assert page.evaluate("Split.tile(239,-53)") == "g"
    assert hp(page) >= health, "nothing reaches the hero six tiles away"


def gallery_sections(page):
    gallery = object_at(page, GALLERY)
    stand(page, 175.5, -90.5)
    info = page.evaluate(f"demolition.info({gallery})")
    assert info["kind"] == "sectional" and info["bays"] == [False] * 4, info
    blow(page, [[168.6, -95.7], [169.6, -95.7], [170.3, -97.5]])
    wait_calm(page)
    info = page.evaluate(f"demolition.info({gallery})")
    assert info["bays"] == [False, False, False, True], info
    assert info["status"] == "standing", "the other bays stand"
    assert page.evaluate("[167,168,169].every(x=>Split.tile(x,-98)==='x') && [159,163,166].every(x=>Split.tile(x,-98)==='h')")
    # A charge at the far end takes the next bay only.
    blow(page, [[159.2, -95.7], [158.3, -97.5], [160.2, -95.7]])
    wait_calm(page)
    info = page.evaluate(f"demolition.info({gallery})")
    assert info["bays"][0] and info["bays"][3] and not info["bays"][1], info


def cafe_splinters(page):
    cafe = object_at(page, CAFE)
    stand(page, 85.5, -73.5)
    assert page.evaluate(f"demolition.info({cafe})")["kind"] == "light"
    blow(page, [[80.5, -73.6]])
    page.wait_for_function(f"demolition.info({cafe}).status!=='standing'")
    fall = page.evaluate(f"Demolition.collapses.find(c=>c.index==={cafe})")
    assert fall["kind"] == "light" and fall["duration"] <= 1.1, fall["duration"]
    page.wait_for_function(f"demolition.info({cafe}).status==='ruined'", timeout=4000)
    assert page.evaluate("[79,80,81].every(x=>Split.tile(x,-75)==='x' && Split.walkable(x,-75))")
    assert page.evaluate("Split.tile(80,-72)") == "r", "roads never change"


def fly_and_back(page):
    """A real flight to Zagreb and back keeps the damage in both cities."""
    house = object_at(page, HOUSE)
    tower = object_at(page, TOWER)
    cafe = object_at(page, CAFE)
    crash_house = object_at(page, CRASH_HOUSE)
    page.evaluate("Kastela.flights.open=true")
    after_split = page.evaluate("demolition.hash()")
    departure = page.evaluate("Kastela.departures")
    stand(page, departure["x"] - 4, departure["y"])
    page.get_by_role("button", name="Zagreb departures").click()
    page.get_by_role("button", name="Board flight to Zagreb").click()
    page.get_by_role("button", name="Return to Split").wait_for(timeout=30000)
    page.wait_for_function("demolition.area==='Zagreb'")
    reached(page, 35.5, 22.5)
    zagreb_pristine = page.evaluate("demolition.hash()")
    page.evaluate(f"demolition.collapse({ZAGREB_PALACE},[0,1,2])")
    wait_calm(page)
    assert page.evaluate(f"demolition.info({ZAGREB_PALACE}).status") == "ruined"
    assert page.evaluate("Zagreb.tile(42,6)==='x' && Zagreb.walkable(42,6)")
    zagreb_damaged = page.evaluate("demolition.hash()")
    assert zagreb_damaged != zagreb_pristine
    # An unlit charge is refunded when you leave.
    page.evaluate("demolition.drop()")
    page.wait_for_function("demolition.charges().length===1")
    bag = page.locator("#timer-tnt").inner_text()
    page.get_by_role("button", name="Return to Split").click()
    page.get_by_role("button", name="Board flight to Zagreb").wait_for(timeout=30000)
    page.wait_for_function("demolition.area==='Split' && !document.querySelector('#dungeon').inert", timeout=30000)
    assert page.evaluate("demolition.hash()") == after_split
    assert page.evaluate(f"Split.tile(97,9)==='x' && demolition.info({house}).status==='ruined'")
    assert page.evaluate(f"demolition.info({tower}).status==='ruined' && demolition.info({cafe}).status==='ruined'")
    assert page.evaluate(f"demolition.info({crash_house}).level") >= 3
    assert int(page.locator("#timer-tnt").inner_text().split()[0]) == int(bag.split()[0]) + 1
    return zagreb_pristine


def restart_restores(page, pristine, zagreb_pristine):
    gallery = object_at(page, GALLERY)
    page.evaluate("resetTestRun()")
    page.wait_for_function("demolition.charges().length===0 && Split.tile(97,9)==='h'")
    page.wait_for_timeout(300)
    assert page.evaluate("demolition.hash()") == pristine
    for landmark in (HOUSE, CRASH_HOUSE, TOWER, GALLERY, CAFE):
        index = object_at(page, landmark)
        info = page.evaluate(f"demolition.info({index})")
        assert info["status"] == "standing" and info["damage"] == 0 and info["level"] == 0, (index, info)
    assert page.evaluate(f"demolition.info({gallery}).bays") == [False] * 4
    assert page.evaluate("demolition.rubble()") == 0
    assert scorches(page) == 0
    assert page.evaluate("Split.tile(239,-49)==='h' && Split.tile(80,-75)==='m'")
    assert page.evaluate("Zagreb.tile(42,6)!=='x'")
    assert page.locator("#timer-tnt").inner_text() == "30 left"
    assert hp(page) == 100
    page.evaluate("demolition.goZagreb()")
    page.wait_for_function("demolition.area==='Zagreb'")
    assert page.evaluate("demolition.hash()") == zagreb_pristine
    page.evaluate("resetTestRun()")
    page.wait_for_function("demolition.area==='Split'")
    # The bag never holds more than thirty: a charge still burning when you
    # leave goes back in, but not past a refill from the crate.
    stand(page, 38.5, -99.5)
    page.evaluate("demolition.drop()")
    page.wait_for_function("demolition.charges().length===1")
    page.wait_for_function("document.querySelector('#timer-tnt').textContent==='30 left'")
    page.evaluate("demolition.goZagreb()")
    page.wait_for_function("demolition.area==='Zagreb'")
    assert page.locator("#timer-tnt").inner_text() == "30 left"
    page.evaluate("resetTestRun()")
    page.wait_for_function("demolition.area==='Split' && Split.tile(97,9)==='h'")


def reduced_motion(page, pristine):
    house = object_at(page, HOUSE)
    page.emulate_media(reduced_motion="reduce")
    page.evaluate(f"demolition.collapse({house})")
    page.wait_for_function(f"demolition.info({house}).status==='ruined'", timeout=2000)
    assert page.evaluate("Split.tile(97,9)==='x'")
    page.emulate_media(reduced_motion="no-preference")
    page.evaluate("resetTestRun()")
    page.wait_for_function("Split.tile(97,9)==='h'")
    page.wait_for_timeout(300)
    assert page.evaluate("demolition.hash()") == pristine


def tnt_wrecks_parked_car(page):
    stand(page, 27.5, -13.5)
    page.wait_for_function("window.rover?.condition===100")
    page.evaluate("demolition.blast(rover.x+6,rover.y)")
    assert page.evaluate("rover.condition") == 100

    stand(page, 27.5, -18.25)
    page.evaluate("demolition.drop()")
    page.wait_for_function("demolition.charges().length===1")
    stand(page, 27.5, -13.5)
    page.wait_for_function("rover.wrecked && rover.condition===0")
    page.evaluate("resetTestRun()")
    assert page.evaluate("!rover.wrecked && rover.condition===100")


def exercise(page, phone=False):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("""()=>{
      const model=Traffic.model;
      Traffic.model=v=>{ if(v.drivable && v.vehicle==='rover') window.rover=v; return model(v); };
    }""")
    thrown_charges(page, phone)
    pristine = page.evaluate("demolition.hash()")
    tnt_drop_fuse_and_scorch(page, phone)
    crash_cracks(page)
    landmark_crash_bands(page)
    house_collapse(page)
    tower_topples(page)
    gallery_sections(page)
    cafe_splinters(page)
    zagreb_pristine = fly_and_back(page)
    restart_restores(page, pristine, zagreb_pristine)
    reduced_motion(page, pristine)
    tnt_wrecks_parked_car(page)
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for w, h in [(1280, 820), (390, 844)]:
            page = browser.new_page(viewport={"width": w, "height": h})
            exercise(page, phone=w < 700)
            print(f"Firefox {w}×{h}: fuse, explosion, scorch, hurt, chaining, crash cracks, pancake, topple, "
                  "sections, splinters, rubble walk, flight persistence, restart and reduced motion passed", flush=True)
            page.close()
        browser.close()
