"""Exercise the shipped News panel, real ruin photographs and air-strike impact."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def open_scene(page):
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("window.hero && window.demolition", timeout=60000)


def read_edition(page, headline, photos):
    page.locator("#news-toggle").click()
    assert page.locator("#news-front-page h3").inner_text() == headline
    assert page.locator("#news-front-page img").count() == photos
    page.wait_for_function("""[...document.querySelectorAll('#news-front-page img')]
      .every(image=>image.complete && image.naturalWidth===576 && image.src.startsWith('data:image/jpeg'))""")
    assert page.locator("#news-count").is_hidden()


def player_destruction(page):
    open_scene(page)
    assert page.locator("#news-toggle").is_disabled()
    page.keyboard.press("n")
    assert page.locator("#news").is_hidden()
    ids = page.evaluate("""Split.objects.map((o,i)=>({o,i}))
      .filter(({o})=>o.type==='radunicaHouse' && o.w*o.d>=12 && o.x>=97 && o.x<=140 && o.y>=9 && o.y<=35)
      .slice(0,6).map(({i})=>i)""")
    assert len(ids) == 6, ids
    page.evaluate("ids=>ids.forEach(i=>demolition.collapse(i))", ids[:4])
    page.wait_for_function("ids=>ids.every(i=>demolition.info(i).status==='ruined')", arg=ids[:4])
    assert page.evaluate("NewsDesk.issues.length===0 && !AirPatrol.pending(Split)")
    page.evaluate("""([fifth,target])=>{
      const o=demolition.object(target);
      Object.assign(hero,{x:o.x+o.w/2,y:o.y+o.d/2});
      demolition.collapse(fifth);
    }""", ids[4:])
    page.wait_for_function("NewsDesk.issues.length===1")
    read_edition(page, "Lunatic on the Loose", 2)
    assert page.evaluate("AirPatrol.pending(Split)")
    page.keyboard.press("Escape")
    page.wait_for_function("AirPatrol.active(Split) && !AirPatrol.active(Split).applied", timeout=20000)
    assert "Leave the marked circle" in page.locator("#objective-text").inner_text()
    locked = page.evaluate("""()=>{
      const {x,y}=AirPatrol.active(Split);
      Object.assign(hero,Split.start);
      return [x,y];
    }""")
    page.wait_for_function("""([x,y])=>Demolition.stateOf(Split).scorches.some(
      mark=>mark.strike && mark.x===x && mark.y===y)""", arg=locked, timeout=20000)
    page.wait_for_function("i=>demolition.info(i).status==='ruined'", arg=ids[5])
    assert not page.evaluate("NewsDesk.issues.length>1"), "Patrol damage must not trigger a new player edition"
    assert page.locator("#hp-text").inner_text().startswith("100"), "Leaving the marked circle avoids the hit"


def special_editions(page):
    open_scene(page)
    assert page.evaluate("demolition.collapse(demolition.find('poljud'))")
    page.wait_for_function("NewsDesk.issues[0]?.headline==='Poljud Is Down'", timeout=30000)
    read_edition(page, "Poljud Is Down", 1)
    page.keyboard.press("Escape")
    page.evaluate("resetTestRun()")
    assert page.evaluate("!NewsDesk.issues.length && !AirPatrol.pending(Split)")
    page.evaluate("""()=>{
      Object.assign(hero,{x:-74.5,y:49.5});
      blackhole.start();
      blackhole.seek(BlackHole.time.done+.03);
    }""")
    read_edition(page, "A Black Hole Over Marjan", 2)
    assert page.evaluate("!AirPatrol.pending(Split)")


def exercise(browser):
    for viewport, scenario in [({"width":1280,"height":820}, player_destruction),
                               ({"width":390,"height":844}, special_editions)]:
        page = browser.new_page(viewport=viewport, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        scenario(page)
        assert not errors, errors
        print(f"News and patrol checks passed at {viewport['width']}×{viewport['height']}", flush=True)
        page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        exercise(browser)
        browser.close()
