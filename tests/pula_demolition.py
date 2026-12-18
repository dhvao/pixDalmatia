"""Breaking ancient Pula: every kind of thing comes down, the rubble can be walked
on, what hangs on it goes with it, and Restart or a new fight puts it all back.
Needs Python Playwright and its Firefox build.

Pass a folder to keep screenshots: python3 tests/pula_demolition.py /some/folder
"""
from playwright.sync_api import sync_playwright

from pula import BY_MACHINE, to_arena, turn_key, wait, win
from roman_split import open_game, shot

# Every thing but the helpers has a way to fall, and none takes more than two
# charges close by. Only the star machine, the way home, stays up.
KINDS = """()=>Pula.objects.flatMap((o,i)=>{
  if(o.helper) return [];
  const t=demolition.info(i);
  const bad=t.kind==='none' || (t.kind==='landmark')!==(o.type==='starMachine') || !(t.hp>0 && t.hp<=190);
  return bad ? [[o.type,t.kind,t.hp]] : [];
})"""
# One of each type, turned and raised ones first.
ONE_OF_EACH = """()=>{
  const seen=new Map();
  Pula.objects.forEach((o,i)=>{
    if(o.helper || o.type==='starMachine') return;
    const rank=(o.angle?2:0)+(o.z?1:0), held=seen.get(o.type);
    if(!held || rank>held[1]) seen.set(o.type,[i,rank]);
  });
  return [...seen.values()].map(v=>v[0]);
}"""
BROKEN = "()=>PulaLife.fragile.filter(t=>t.piece.broken).map(t=>t.kind)"


def index_of(page, kind, near):
    return page.evaluate("""([kind,x,y])=>Pula.objects.map((o,i)=>({o,i})).filter(t=>t.o.type===kind)
        .sort((a,b)=>Math.hypot(a.o.x+a.o.w/2-x,a.o.y+a.o.d/2-y)-Math.hypot(b.o.x+b.o.w/2-x,b.o.y+b.o.d/2-y))[0].i""",
                         [kind, *near])


def stand(page, x, y):
    page.evaluate(f"pula.place({x},{y}); pula.settle()")


def fallen(page):
    wait(page, "demolition.collapsing()===0", 60)


def visit(page):
    page.evaluate("pula.visit()")
    wait(page, "pula.area==='Pula' && pula.mode==='free'", 90)


def every_kind(browser, errors):
    page = open_game(browser, errors, debug=True)
    visit(page)
    assert page.evaluate(KINDS) == []
    stand(page, *BY_MACHINE)
    pristine = page.evaluate("[demolition.hash(), Pula.rows.join('\\n')]")
    chosen = page.evaluate(ONE_OF_EACH)
    assert len(chosen) > 70, len(chosen)
    for start in range(0, len(chosen), 12):
        for index in chosen[start:start + 12]:
            # A long block falls a section at a time: bring down all of them.
            assert page.evaluate(f"""(()=>{{ const bays=demolition.info({index}).bays;
                return bays ? demolition.collapse({index},bays.map((_,k)=>k)) : demolition.collapse({index}); }})()"""), index
        fallen(page)
    left = page.evaluate(f"{chosen}.filter(i=>demolition.info(i).status!=='ruined')"
                         ".map(i=>Pula.objects[i].type)")
    assert left == [], left
    assert page.evaluate("demolition.rubble()") > 100
    # Restart puts back the very same picture and ground.
    page.evaluate("resetTestRun()")
    wait(page, "pula.area==='Split'", 30)
    visit(page)
    stand(page, *BY_MACHINE)
    assert page.evaluate("demolition.rubble()") == 0
    assert page.evaluate("[demolition.hash(), Pula.rows.join('\\n')]") == pristine
    page.close()


def walls_open(browser, errors):
    page = open_game(browser, errors, debug=True)
    visit(page)
    # A stretch of the town wall: solid before, rubble to walk over after.
    wall = index_of(page, "rampart", (132, 140))
    tiles = page.evaluate(f"Pula.objects[{wall}].cells.filter(([x,y])=>Pula.tile(x,y)==='m')")
    assert tiles, "The wall holds tiles"
    assert not any(page.evaluate(f"pula.open({x},{y})") for x, y in tiles)
    cx, cy = page.evaluate(f"(o=>[o.x+o.w/2,o.y+o.d/2])(Pula.objects[{wall}])")
    stand(page, cx + 4, cy + 6)
    shot(page, "wall-before")
    # Three thrown-down charges, on their fuses, as a player would.
    for dx, dy in ((0, 0), (1, -.6), (-1, .6)):
        assert page.evaluate(f"demolition.place({cx + dx},{cy + dy})")
    page.evaluate("demolition.detonateAll()")
    wait(page, "demolition.charges().length===0", 10)
    fallen(page)
    shot(page, "wall-after")
    assert page.evaluate(f"demolition.info({wall}).status") == "ruined"
    assert all(page.evaluate(f"pula.open({x},{y})") for x, y in tiles)
    assert page.evaluate("pula.hero.hp") > 0
    page.close()


def terraces_and_things(browser, errors):
    page = open_game(browser, errors, debug=True)
    visit(page)
    # A turned house on a terrace comes down where it stands, up on the terrace.
    house = page.evaluate("Pula.objects.findIndex(o=>o.type==='house' && o.z>1 && Math.abs(o.angle)>.3)")
    o = page.evaluate(f"(({{x,y,w,d,z}})=>({{x:x+w/2,y:y+d/2,z}}))(Pula.objects[{house}])")
    stand(page, o["x"] + 5, o["y"] + 7)
    assert page.evaluate(f"demolition.collapse({house})")
    fallen(page)
    assert page.evaluate(f"demolition.info({house}).status") == "ruined"
    # Its rubble lies on the terrace, not down at sea level.
    assert page.evaluate(f"Pula.elevation({o['x']},{o['y']})") > 1
    shot(page, "terrace-house")

    # A boat: it goes under, and its timbers float.
    stand(page, 49, 108)
    boats = page.evaluate("PulaLife.fragile.filter(t=>t.kind==='boat').map(t=>[t.x,t.y])")
    x, y = min(boats, key=lambda b: (b[0] - 43) ** 2 + (b[1] - 105) ** 2)
    page.evaluate(f"demolition.blast({x},{y})")
    assert "boat" in page.evaluate(BROKEN)
    shot(page, "boat-sinking")
    wait(page, "Pula.mood.time-PulaLife.fragile.find(t=>t.kind==='boat' && t.piece.broken).piece.broken.at>3", 20)
    shot(page, "boat-gone")

    # Fires and the crowd go with what held them.
    lit = page.evaluate("Pula.flames.length")
    seats = index_of(page, "arenaSeats", (146, 40))
    stand(page, 132, 46)
    assert page.evaluate(f"demolition.collapse({seats})")
    assert page.evaluate("Pula.flames.length") < lit
    assert not page.evaluate(f"Pula.standing(Pula.objects[{seats}])")
    fallen(page)
    shot(page, "seats")

    # A new turn of the key finds the city whole.
    page.evaluate("resetTestRun()")
    wait(page, "pula.area==='Split'", 30)
    assert page.evaluate(BROKEN) == []
    assert page.evaluate("Pula.flames.length") == lit
    page.close()


def during_the_fight(browser, errors):
    page = open_game(browser, errors, debug=True)
    turn_key(page)
    to_arena(page, skip=True)
    seats = index_of(page, "arenaSeats", (118, 40))
    hero = page.evaluate("pula.hero")
    # The stands can be blown up round the hero; they are still held to the sand.
    assert page.evaluate(f"demolition.collapse({seats})")
    fallen(page)
    tiles = page.evaluate(f"Pula.objects[{seats}].cells")
    assert tiles and not any(page.evaluate(f"pula.open({x},{y})") for x, y in tiles)
    assert page.evaluate(f"pula.open({int(hero['x'])},{int(hero['y'])})")
    shot(page, "fight")
    win(page)
    assert any(page.evaluate(f"pula.open({x},{y})") for x, y in tiles), "Rubble opens once the fight is over"
    # Back to Split and round again: the next fight begins in an unbroken city.
    page.evaluate("resetTestRun()")
    wait(page, "pula.area==='Split'", 30)
    turn_key(page)
    to_arena(page, skip=True)
    assert page.evaluate(f"Pula.standing(Pula.objects[{seats}])")
    page.close()


def reduced_motion(browser, errors):
    page = open_game(browser, errors, debug=True, reduced_motion="reduce")
    visit(page)
    stand(page, *BY_MACHINE)
    for kind in ("house", "temple", "arenaWall", "theatreSeats", "lighthouse"):
        index = index_of(page, kind, BY_MACHINE)
        assert page.evaluate(f"demolition.collapse({index})"), kind
        fallen(page)
        assert page.evaluate(f"demolition.info({index}).status") == "ruined", kind
    page.close()


def main():
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for run in (every_kind, walls_open, terraces_and_things, during_the_fight, reduced_motion):
            errors = []
            run(browser, errors)
            assert not errors, (run.__name__, errors)
            print(f"{run.__name__}: passed", flush=True)
        browser.close()


if __name__ == "__main__":
    main()
