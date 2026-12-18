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
    chart(page,"Parked 4×4","Walk to vehicle")
    page.get_by_role("button",name="Drive 4×4").click()
    page.wait_for_function("rover.occupied")
    # The touch controls resize the scene on entry. Aim from the next painted frame.
    page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    page.mouse.click(*page.evaluate("()=>floorPixel(20.5,-15.5)"), button="right")
    page.wait_for_function("Math.abs(rover.x-20.5)<.08 && !rover.route.length")
    chart_point(page,33,-24)
    page.wait_for_function("Math.abs(rover.y+23.5)<.15 && !rover.route.length")
    chart_point(page,30,-9)
    page.wait_for_function("Math.hypot(rover.x-30.5,rover.y+8.5)<.15 && !rover.route.length")
    assert page.evaluate("Split.tile(30,-9)==='p'")
    # Take over from an active click route with the keyboard.
    chart_point(page,34,-16)
    page.wait_for_function("rover.route.length>0")
    assert page.evaluate("""()=>new Promise(resolve=>{
      rover.speed=0;
      for(const type of ["keydown","keyup"]) {
        document.querySelector("#dungeon").dispatchEvent(
          new KeyboardEvent(type,{key:"s",code:"KeyS",bubbles:true,cancelable:true}));
      }
      requestAnimationFrame(()=>resolve(!rover.route.length && rover.speed<0));
    })"""), "A tap between frames should take over and apply reverse"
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
    page.evaluate("resetTestRun()")
    page.wait_for_function("!rover.occupied && rover.x===24.5 && rover.y===-15.3")
    if page.viewport_size["width"]<680:
        joystick_checks(page)
    assert not errors,errors


def joystick_checks(page):
    page.evaluate("Object.assign(hero,{x:24.5,y:-16.5})")
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")
    page.wait_for_timeout(200)
    assert not page.locator(".drive-pedals").is_visible()
    rect=page.locator("#drive-joystick").bounding_box()
    x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
    # Stick offsets and what the car should then do: (speed sign, turn sign).
    for dx,dy,speed,turn in [(0,-50,1,0),(0,50,-1,0),(-50,0,1,-1),(50,0,1,1),(-40,-40,1,-1),(40,-40,1,1)]:
        page.evaluate("Object.assign(rover,{x:27.5,y:-8.5,angle:0,speed:0,route:[]})")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=3)
        page.wait_for_function("s=>rover.speed*s>.8",arg=speed)
        page.wait_for_timeout(150)
        angle=page.evaluate("rover.angle")
        assert abs(angle)<.02 if not turn else angle*turn>.05, (dx,dy,angle)
        page.mouse.up()
        page.wait_for_function("rover.speed===0")


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for w,h in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h})
            exercise(page)
            print(f"Firefox {w}×{h}: road and off-road driving, keyboard, pedals or joystick, parking and restart passed",flush=True)
            page.close()
        browser.close()
