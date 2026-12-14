"""Take HRT's helicopter, land it, then hit a high-rise above ground level."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def exercise(page, touch_controls=False):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("window.hero", timeout=60000)
    page.evaluate("Object.assign(hero,{x:54.5,y:-41.5})")
    page.get_by_role("button", name="Take HRT helicopter").click()
    page.wait_for_function("AirResponse.piloted && AirResponse.aircraft.length===1")

    def hold(key, condition):
        page.keyboard.down(key)
        try:
            page.wait_for_function(condition, timeout=12000)
        finally:
            page.keyboard.up(key)

    def aim(u, v):
        bounds = page.locator(".heli-stick").bounding_box()
        page.mouse.move(bounds["x"] + bounds["width"] * (.5 + u), bounds["y"] + bounds["height"] * (.5 + v))

    if touch_controls:
        rail = page.locator(".heli-lift").bounding_box()
        rx, ry, h = rail["x"] + rail["width"] / 2, rail["y"], rail["height"]
        page.mouse.move(rx, ry + h * .24)
        page.mouse.down()
        page.wait_for_function("AirResponse.current().z>6", timeout=12000)
        # Slide from the rail to the stick and back within a single gesture.
        aim(.25, .17)
        page.wait_for_function("AirResponse.current().speed>.3", timeout=5000)
        page.mouse.move(rx, ry + h * .76)
        page.wait_for_function("AirResponse.current().settled", timeout=12000)
        page.mouse.up()
    else:
        hold("r", "AirResponse.current().z>6")
        hold("c", "AirResponse.current().settled")
    page.get_by_role("button", name="Get out of helicopter").click()
    assert page.evaluate("!AirResponse.piloted && AirResponse.current().state==='parked'")
    page.get_by_role("button", name="Take HRT helicopter").click()

    # Start this leg beside the tower. Forward motion and the collision still
    # run through the same keyboard or pointer controls used in normal play.
    target = page.evaluate("""()=>{
      const index=demolition.find('dalmatiaTower'), state=Demolition.stateOf(Split);
      const info=Demolition.infoOf(state,index), stats=Demolition.statsOf(state,info);
      const {x1,y0,y1}=stats.base, floor=stats.H*.50;
      Object.assign(AirResponse.current(),{x:x1+2,y:(y0+y1)/2,z:floor,angle:Math.PI,
        speed:0,vertical:0,settled:false});
      return {index,floor};
    }""")
    if touch_controls:
        aim(-.36, -.18)
        page.mouse.down()
        page.wait_for_function("!AirResponse.piloted", timeout=12000)
        page.mouse.up()
    else:
        hold("w", "!AirResponse.piloted")
    hinge = page.evaluate("index=>Demolition.collapses.find(c=>c.index===index)?.groups[0]?.hinge", target["index"])
    assert hinge is not None and abs(hinge-target["floor"])<1, (hinge, target)
    page.wait_for_function("NewsDesk.issues.some(e=>e.headline==='Dalmatia Tower Comes Down')", timeout=60000)
    page.locator("#complete-news").wait_for()
    assert page.evaluate("AirResponse.current().state==='disabled'")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        for width, height in [(1280, 820), (390, 844)]:
            page = browser.new_page(viewport={"width": width, "height": height})
            exercise(page, touch_controls=width < 600)
            print(f"{width}x{height}: boarding, flight, landing and high-rise impact passed", flush=True)
            page.close()
        browser.close()
