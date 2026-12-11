"""Walk the coast road and the historic center through the shipped browser controls."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached, skip_intro
from sailing import chart_point


def walk_to(page,x,y):
    chart_point(page,x,y)
    page.wait_for_function("([x,y])=>Math.hypot(hero.x-x-.5,hero.y-y-.5)<.09",
                           arg=[x,y],timeout=65000)


def visit_sphinx(page):
    page.evaluate("""()=>{
        const draw=Sphinx.model;
        Sphinx.model=(actor,now)=>{window.sphinx=actor;return draw(actor,now)};
    }""")
    walk_to(page,40,24)
    page.wait_for_function("()=>window.sphinx?.dormant")
    page.mouse.click(*page.evaluate("()=>floorPixel(sphinx.x,sphinx.y,1.05)"))
    page.wait_for_function("()=>sphinx.alert")
    skip_intro(page,"Peristil Sphinx")
    reached(page,44.5,30.5)
    page.wait_for_function("()=>sphinx.wind")
    # During the warning the head and body hold still. Select the shoulder.
    point=page.evaluate("""()=>floorPixel(sphinx.x-.37*Math.sin(sphinx.angle),
        sphinx.y+.37*Math.cos(sphinx.angle),1.12)""")
    page.mouse.click(*point)
    page.wait_for_function("()=>sphinx.hp<sphinx.maxHp")
    page.wait_for_function("()=>sphinx.hp===0",timeout=18000)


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
    assert page.evaluate("()=>booksDrawn===0")
    # Click the robed body, once to approach the sleeping monument, then to fight.
    def click_robe():
        point=page.evaluate("()=>floorPixel(statue.x,statue.y,2.25)")
        page.mouse.click(*point)
    click_robe()
    page.wait_for_function("()=>statue.alert && !statue.dormant")
    skip_intro(page,"Grgur Ninski")
    reached(page,43.5,8.5)
    page.wait_for_function("()=>booksDrawn>0")
    page.wait_for_function("()=>document.querySelector('#hp-bar').value<100")
    click_robe()
    page.wait_for_function("()=>statue.hp<statue.maxHp")
    page.wait_for_function("()=>statue.hp===0",timeout=18000)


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
        if name=="Peškarija":
            page.get_by_role("button",name="Old Town detail").click()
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
    page.locator("#reset").click()
    reached(page,18.5,24.5)
    page.locator("#map-toggle").click()
    page.get_by_label("City destination").select_option(label="Outer Mole")
    assert page.locator("#map-detail").get_attribute("aria-pressed")=="false"
    page.locator("#map-toggle").click()
    # Start this leg on the eastern road and exercise the new quay and breakwater.
    page.evaluate("()=>Object.assign(hero,{x:126.5,y:24.5})")
    reached(page,126.5,24.5)
    for x,y,name in [(136,13,"Cloister Garden"),(137,39,"Ropewalk"),(111,64,"Shipwrights’ Quay"),(141,76,"Outer Mole")]:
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
            print(f"Firefox {w}×{h}: Split spawn, old town, both living statues, eastern districts and restart passed")
            page.close()
        browser.close()
