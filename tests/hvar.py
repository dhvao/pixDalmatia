"""Sail to the far towns of Hvar, land, and check the island is one shore with named places."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE
from sailing import chart


def exercise(page):
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("""()=>{const draw=Sailing.vessel;
      Sailing.vessel=(ship,t)=>{window.vessel=ship;return draw(ship,t)};}""")
    chart(page,"Mandrač landing","Walk here")
    page.get_by_role("button",name="Board ship").click(timeout=55000)
    page.wait_for_function("window.vessel?.afloat")
    for name,place in [("Stari Grad","Stari Grad"),("Sućuraj","Sućuraj"),("Palmižana","Palmižana")]:
        chart(page,name,"Sail here")
        page.wait_for_function("name=>Sailing.distance(vessel,Sailing.ports.find(p=>p.name===name).water)<1",
                               arg=name,timeout=200000)
        page.get_by_role("button",name="Go ashore").click(timeout=35000)
        page.wait_for_function("!vessel.afloat")
        page.wait_for_function("name=>document.querySelector('#room-name').textContent===name",arg=place)
        assert page.evaluate("()=>Split.canTravel(hero,hero)")
        page.get_by_role("button",name="Board ship").click()
        page.wait_for_function("vessel.afloat")
    # Both ends of the long island are one region, and its towns carry their names.
    assert page.evaluate("""()=>Sailing.portForLand({x:-34,y:198})===Sailing.portForLand({x:112,y:238}) &&
        Split.roomAt(-34.5,198.5).name==='Hvar Town' && Split.roomAt(40.5,215.5).name==='Stari Grad · Tvrdalj'""")
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for width,height in [(1280,800),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            exercise(page)
            print(f"Firefox {width}×{height}: Stari Grad, Sućuraj and Palmižana landings passed",flush=True)
            page.close()
        browser.close()
