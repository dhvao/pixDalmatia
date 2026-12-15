"""Walk to the harbour, sail by chart and helm, go ashore, and lose the ship at the wreck."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def chart(page,name,action):
    page.locator("#map-toggle").click()
    page.get_by_label("City destination").select_option(label=name)
    page.get_by_role("button",name=action,exact=True).click()


def exercise(page):
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("""()=>{const draw=Sailing.vessel;
      Sailing.vessel=(ship,t)=>{window.vessel=ship;return draw(ship,t)};}""")
    assert not page.locator("#room-name").is_visible()
    chart(page,"Mandrač landing","Walk here")
    page.get_by_role("button",name="Board ship").click(timeout=55000)
    page.wait_for_function("window.vessel?.afloat")
    page.locator("#dungeon").press("ArrowDown")
    page.wait_for_function("vessel.y>Sailing.ports[0].water.y+1.8")
    page.wait_for_function("!vessel.course.length")
    point=page.evaluate("""()=>{window.paintedPlayer={x:vessel.x,y:vessel.y};
        return floorPixel(20.5,58.5)}""")
    page.mouse.click(*point)
    page.wait_for_function("Math.hypot(vessel.x-20.5,vessel.y-58.5)<.12 && !vessel.course.length")
    chart(page,"Split cruise berth","Sail here")
    page.wait_for_function("Sailing.distance(vessel,Sailing.berths[0].tender)<.05 && !vessel.course.length")
    page.get_by_role("button",name="Board cruise ship").click()
    page.evaluate("""()=>{window.mooring={x:vessel.x,y:vessel.y};
        const model=Sailing.liner; Sailing.liner=(ship,t)=>{window.liner=ship;return model(ship,t)};}""")
    chart(page,"Outer Mole","Sail here")
    page.wait_for_function("window.liner && !liner.course.length && liner.x>110",timeout=110000)
    page.get_by_role("button",name="Dock cruise ship").click()
    page.wait_for_function("!liner.afloat && Split.canTravel(hero,hero)")
    assert page.evaluate("()=>Sailing.distance(vessel,mooring)===0 && !vessel.afloat")
    page.get_by_role("button",name="Board cruise ship").click()
    chart(page,"Split cruise berth","Sail here")
    page.wait_for_function("Sailing.distance(liner,Sailing.berths[0].water)<.1",timeout=110000)
    page.get_by_role("button",name="Return to small boat").click()
    page.wait_for_function("vessel.afloat && !liner.afloat && Sailing.distance(vessel,mooring)===0")
    chart(page,"Outer Mole","Sail here")
    page.get_by_role("button",name="Go ashore").click(timeout=110000)
    page.wait_for_function("!vessel.afloat && Split.canTravel(hero,hero)")
    page.get_by_role("button",name="Board ship").click()
    page.wait_for_function("vessel.afloat")
    chart(page,"Wreck of the Sirena","Sail here")
    page.wait_for_function("vessel.attack>0",timeout=110000)
    page.wait_for_function("!document.querySelector('#complete').hidden")
    assert page.locator("#hp-bar").evaluate("e=>e.value")==0
    assert page.locator("#complete-title").text_content()=="Dead"
    assert page.locator("#complete").get_attribute("data-cause")=="octopus"
    page.get_by_role("button",name="Try again").click()
    page.wait_for_function("!vessel.afloat && vessel.attack===0")
    assert page.locator("#room-name").inner_text()=="Pjaca"
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for width,height in [(1280,800),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            exercise(page)
            print(f"Firefox {width}×{height}: cruise transfer, Split shore landings, sinking and restart passed",flush=True)
            page.close()
        browser.close()
