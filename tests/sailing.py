"""Walk to the harbour, sail by chart and helm, go ashore, and lose the ship at the wreck."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def chart(page,name,action):
    page.locator("#map-toggle").click()
    page.get_by_label("City destination").select_option(label=name)
    page.get_by_role("button",name=action,exact=True).click()


def chart_point(page,x,y):
    page.locator("#map-toggle").click()
    zoom_out=page.get_by_role("button",name="Zoom map out")
    while zoom_out.is_enabled():
        zoom_out.click()
    # Preserve the requested chart tile even when a phone packs two tiles
    # into one physical pixel. Use the same pointer handler as a chart tap.
    page.locator("#minimap").evaluate("""(m,[x,y])=>{
        const b=m.getBoundingClientRect(), s=Math.min((m.width-20)/Split.width,(m.height-18)/Split.height);
        const clientX=b.x+((m.width-Split.width*s)/2+(x+.5-Split.west)*s)*b.width/m.width;
        const clientY=b.y+((m.height-Split.height*s)/2+(y+.5-Split.north)*s)*b.height/m.height;
        for(const type of ['pointerdown','pointerup'])
            m.dispatchEvent(new PointerEvent(type,{clientX,clientY,button:0,bubbles:true,cancelable:true}));
    }""",[x,y])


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
    chart(page,"Hvar harbour","Sail here")
    page.wait_for_function("window.liner && Sailing.distance(liner,Sailing.berths[1].water)<.1",timeout=110000)
    page.get_by_role("button",name="Dock cruise ship").click()
    page.wait_for_function("!liner.afloat && Split.canTravel(hero,hero)")
    assert page.evaluate("()=>Sailing.distance(vessel,mooring)===0 && !vessel.afloat")
    page.get_by_role("button",name="Board cruise ship").click()
    chart(page,"Split cruise berth","Sail here")
    page.wait_for_function("Sailing.distance(liner,Sailing.berths[0].water)<.1",timeout=110000)
    page.get_by_role("button",name="Return to small boat").click()
    page.wait_for_function("vessel.afloat && !liner.afloat && Sailing.distance(vessel,mooring)===0")
    for name in ["St Nicholas Island","Gull Islet"]:
        chart(page,name,"Sail here")
        page.wait_for_function("name=>Sailing.distance(vessel,Sailing.ports.find(p=>p.name===name).water)<1",arg=name,timeout=110000)
        page.get_by_role("button",name="Go ashore").click(timeout=110000)
        page.wait_for_function("!vessel.afloat")
        page.wait_for_function("name=>document.querySelector('#room-name').textContent===name",arg=name)
        page.get_by_role("button",name="Board ship").click()
    # Point steering is straight. Choose an offshore waypoint before turning
    # along the coast of Gull Islet.
    chart_point(page,117,102)
    page.wait_for_function("Math.hypot(vessel.x-117.5,vessel.y-102.5)<.04 && !vessel.course.length",timeout=20000)
    chart_point(page,117,115)
    page.wait_for_function("Math.hypot(vessel.x-117.5,vessel.y-115.5)<.04 && !vessel.course.length",timeout=20000)
    page.keyboard.press("f")
    page.wait_for_function("!vessel.afloat && !Sailing.ports.includes(vessel.port)")
    assert page.evaluate("()=>Split.canTravel(hero,hero) && Math.hypot(vessel.x-117.5,vessel.y-115.5)<.04")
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
            print(f"Firefox {width}×{height}: cruise transfer, island landings, sinking and restart passed",flush=True)
            page.close()
        browser.close()
