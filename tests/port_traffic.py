"""Port vehicle destruction and separate sailboat render surfaces."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("window.hero", timeout=60000)

    page.evaluate("""()=>{
      const ctx=document.querySelector('#dungeon').getContext('2d');
      const paint=ctx.drawImage.bind(ctx), model=Sailing.boatModel;
      let vessel;
      window.boatSurfaces=new Map();
      Sailing.boatModel=(boat,...args)=>{
        vessel=boat;
        return model(boat,...args);
      };
      ctx.drawImage=(sheet,...args)=>{
        if(vessel && sheet.width===84*6 && sheet.height===77*8) boatSurfaces.set(vessel,sheet);
        paint(sheet,...args);
      };
      Object.assign(hero,{x:-118.5,y:-32.5});
    }""")
    for _ in range(4):
        page.get_by_role("button", name="Zoom game out").click()
    page.wait_for_function("boatSurfaces.size>=2")
    assert page.evaluate("new Set(boatSurfaces.values()).size===boatSurfaces.size")

    page.evaluate("Object.assign(hero,Split.start)")
    for vehicle in ("portParkedCoach", "portParkedCar"):
        page.evaluate("""type=>{
          const index=demolition.find(type), o=demolition.object(index);
          if(type==="portParkedCoach") demolition.crash(index,9.5);
          else demolition.blast(o.x+o.w/2,o.y+o.d/2);
        }""", vehicle)
        page.wait_for_function("type=>demolition.info(demolition.find(type)).status==='ruined'", arg=vehicle)
        assert page.evaluate("""type=>{
          const o=demolition.object(demolition.find(type));
          return Emergency.fires.some(f=>f.kind==="fuel" && Math.hypot(f.x-o.x-o.w/2,f.y-o.y-o.d/2)<1);
        }""", vehicle)

    page.evaluate("demolition.crash(demolition.find('skverJib'),9.5)")
    assert page.evaluate("demolition.info(demolition.find('skverJib')).damage===0")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        exercise(page)
        browser.close()
