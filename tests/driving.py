"""Drive from the Spinut supermarket with the street view, chart, keys and pedals."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE
from sailing import chart, chart_point


def exercise(page):
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("""()=>{
      const model=Traffic.model;
      Traffic.model=v=>{
        if(v.drivable && v.vehicle==='rover') {
          window.rover=v;
          if(v.occupied) window.paintedPlayer={x:v.x,y:v.y};
        }
        return model(v);
      };
      Object.assign(hero,{x:24.5,y:-16.5});
    }""")
    chart(page,"Parked 4×4","Walk here")
    page.get_by_role("button",name="Drive 4×4").click()
    page.wait_for_function("rover.occupied")
    # The touch controls resize the scene on entry. Aim from the next painted frame.
    page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    page.mouse.click(*page.evaluate("()=>floorPixel(20.5,-15.5)"))
    page.wait_for_function("Math.abs(rover.x-20.5)<.08 && !rover.route.length")
    chart_point(page,33,-24)
    page.wait_for_function("Math.abs(rover.y+23.5)<.15 && !rover.route.length")
    chart_point(page,27,-9)
    page.wait_for_function("Math.hypot(rover.x-27.5,rover.y+8.5)<.15 && !rover.route.length")
    assert page.evaluate("Split.tile(27,-9)==='p'")
    # Take over from an active click route with the keyboard.
    chart_point(page,34,-16)
    page.wait_for_function("rover.route.length>0")
    page.keyboard.down("s")
    page.keyboard.down("d")
    page.wait_for_function("!rover.route.length && rover.speed < -1.5")
    page.keyboard.up("d")
    page.keyboard.up("s")
    page.wait_for_function("rover.speed===0")
    if page.viewport_size["width"]>680:
        pedal=page.get_by_role("button",name="Accelerate")
        pedal.hover()
        page.mouse.down()
        page.wait_for_function("rover.speed>2")
        page.mouse.up()
    page.get_by_role("button",name="Park and get out").click()
    page.wait_for_function("!rover.occupied && Split.canTravel(hero,hero)")
    page.wait_for_function("document.querySelector('#character-status').textContent==='On foot'")
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")
    page.locator("#reset").click()
    page.wait_for_function("!rover.occupied && rover.x===24.5 && rover.y===-15.3")
    if page.viewport_size["width"]<680:
        finger_checks(page)
    assert not errors,errors


def finger(page,kind,x,y):
    """One touch pointer on the street view, as a phone sends it."""
    page.evaluate("""([kind,x,y])=>{
        const [clientX,clientY]=floorPixel(x,y);
        document.querySelector('#dungeon').dispatchEvent(new PointerEvent(kind,
          {pointerId:7,pointerType:'touch',button:0,clientX,clientY,bubbles:true,cancelable:true}));
    }""",[kind,x,y])


def finger_checks(page):
    page.evaluate("Object.assign(hero,{x:24.5,y:-16.5})")
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")
    page.evaluate("Object.assign(rover,{x:27.5,y:-8.5,angle:0,speed:0,route:[]})")
    page.wait_for_timeout(200)
    assert not page.locator(".drive-pedals").is_visible()
    # Synthetic pointers are not live ones, so there is nothing to capture.
    page.evaluate("document.querySelector('#dungeon').setPointerCapture=()=>{}")
    # Hold ahead: drive forward. Lift: stop.
    finger(page,"pointerdown",31.5,-8.5)
    page.wait_for_function("rover.speed>1")
    finger(page,"pointerup",31.5,-8.5)
    page.wait_for_function("rover.speed===0")
    # Hold just behind: back up.
    page.evaluate("Object.assign(rover,{x:27.5,y:-8.5,angle:0,speed:0,route:[]})")
    page.wait_for_timeout(200)
    finger(page,"pointerdown",24.5,-8.5)
    page.wait_for_function("rover.speed < -1")
    finger(page,"pointerup",24.5,-8.5)
    page.wait_for_function("rover.speed===0")
    # A quick tap sends it there on its own.
    page.evaluate("Object.assign(rover,{x:27.5,y:-8.5,angle:0,speed:0,route:[]})")
    page.wait_for_timeout(200)
    finger(page,"pointerdown",30.5,-8.5)
    finger(page,"pointerup",30.5,-8.5)
    page.wait_for_function("Math.abs(rover.x-30.5)<.2 && !rover.route.length")


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for w,h in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h})
            exercise(page)
            print(f"Firefox {w}×{h}: road and off-road driving, keyboard, pedals or touch, parking and restart passed",flush=True)
            page.close()
        browser.close()
