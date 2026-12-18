"""Walk the coast road and the historic center through the shipped browser controls."""
import time

from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached
from sailing import chart_point


def walk_to(page,x,y):
    chart_point(page,x,y)
    page.wait_for_function("([x,y])=>Math.hypot(hero.x-x-.5,hero.y-y-.5)<.09",
                           arg=[x,y],timeout=65000)


def stays_asleep(page,name):
    """The statues are inert: no wake, no intro card, no attack, however long you stand there."""
    time.sleep(2.5)
    assert page.evaluate(f"()=>{name}.dormant && !{name}.alert && {name}.hp==={name}.maxHp")
    assert page.locator("#boss-intro").is_hidden()
    assert page.evaluate("()=>document.querySelector('#hp-bar').value===100")


def visit_sphinx(page):
    page.evaluate("""()=>{
        const draw=Sphinx.model;
        Sphinx.model=(actor,now)=>{window.sphinx=actor;return draw(actor,now)};
    }""")
    walk_to(page,40,24)
    page.wait_for_function("()=>window.sphinx?.dormant")
    # Selecting it still walks over for a look.
    page.mouse.click(*page.evaluate("()=>floorPixel(sphinx.x,sphinx.y,1.05)"), button="right")
    reached(page,44.5,30.5)
    stays_asleep(page,"sphinx")


def visit_statue(page):
    page.evaluate("""()=>{
        const draw=Grgur.model,book=Grgur.projectile;
        Grgur.model=(actor,now)=>{window.statue=actor; return draw(actor,now)};
        window.booksDrawn=0;
        Grgur.projectile=shot=>{booksDrawn++; return book(shot)};
    }""")
    walk_to(page,45,13)
    walk_to(page,46,11)
    page.wait_for_function("()=>window.statue?.dormant")
    page.mouse.click(*page.evaluate("()=>floorPixel(statue.x,statue.y,2.25)"), button="right")
    reached(page,43.5,8.5)
    stays_asleep(page,"statue")
    assert page.evaluate("()=>booksDrawn===0")


def exercise(page):
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("()=>!!window.hero")
    reached(page,18.5,24.5)
    assert page.locator("#room-name").inner_text()=="Pjaca"
    assert page.locator("#city-destination option:checked").inner_text().startswith("Pjaca")
    assert page.evaluate("()=>typeof Meadow==='undefined' && typeof Dungeon==='undefined'")
    for name,translation,x,y in [("Peškarija","Fish Market",13,17),("Prokurative","Republic Square",4,36)]:
        page.locator("#map-toggle").click()
        page.get_by_label("City destination").select_option(label=f"{name} · {translation}")
        page.get_by_role("button",name="Walk here").click()
        page.wait_for_function("([x,y])=>Math.hypot(hero.x-x-.5,hero.y-y-.5)<.09",arg=[x,y],timeout=65000)
        assert page.locator("#room-name").inner_text()==name
    walk_to(page,18,38)
    assert page.locator("#room-name").inner_text()=="Voćni trg"
    visit_sphinx(page)
    assert page.locator("#room-name").inner_text()=="Peristil"
    for x,y,name in [(51,34,"Sv. Duje"),
                     (44,40,"Vestibul"),(43,50,"Riva")]:
        walk_to(page,x,y)
        assert page.locator("#room-name").inner_text()==name
    visit_statue(page)
    assert page.evaluate("()=>typeof Dungeon==='undefined' && typeof DungeonEncounter==='undefined'")
    page.evaluate("resetTestRun()")
    reached(page,18.5,24.5)
    page.locator("#map-toggle").click()
    page.get_by_label("City destination").select_option(label="Outer Mole")
    assert page.get_by_role("button",name="Center on player").get_attribute("data-away") is not None
    page.locator("#map-toggle").click()
    # Start this leg on the eastern road and exercise the new quay and breakwater.
    page.evaluate("()=>Object.assign(hero,{x:126.5,y:24.5})")
    reached(page,126.5,24.5)
    for x,y,name in [(123,20,"Radunica"),(120,19,"Spomenik tovaru"),
                     (96,22,"Zagrebačka"),(124,1,"OŠ Lučac"),
                     (142,29,"Jadran Business Tower"),(61,61,"Lučka kapetanija"),
                     (42,63,"Gat sv. Nikole"),(111,64,"Shipwrights’ Quay"),(141,76,"Outer Mole")]:
        walk_to(page,x,y)
        assert page.locator("#room-name").inner_text()==name
    walk_to(page,140,84)
    assert page.locator("#room-name").inner_text()=="Outer Mole"
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for w,h in [(1440,900),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h})
            exercise(page)
            print(f"Firefox {w}×{h}: Split spawn, old town, both sleeping statues, eastern districts and restart passed")
            page.close()
        browser.close()
