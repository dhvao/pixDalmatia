"""Drive from the Spinut supermarket with the street view, chart, keys and pedals."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, observe_chart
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
    if page.viewport_size["width"]>680:
        waypoint_checks(page)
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
    if page.viewport_size["width"]>680:
        hydrant_checks(page)
    page.evaluate("resetTestRun()")
    page.wait_for_function("!rover.occupied && rover.x===24.5 && rover.y===-15.3")
    if page.viewport_size["width"]<680:
        joystick_checks(page)
    assert not errors,errors


def hydrant_checks(page):
    hydrant=page.evaluate("""()=>{
      const drive=Traffic.driving(Split);
      const hydrant=Split.hydrants.find(h=>[0,.3].every(dx=>
        drive.fits({...rover,x:h.x+dx,y:h.y,angle:0},[])));
      const begin=Demolition.begin;
      Demolition.begin=collapse=>{
        const count=Demolition.particles.length+Demolition.clouds.length;
        const result=begin(collapse);
        if(collapse.index===hydrant.index) {
          window.hydrantDebris=Demolition.particles.length+Demolition.clouds.length-count;
        }
        return result;
      };
      Object.assign(rover,{x:hydrant.x,y:hydrant.y,angle:0,speed:2.6,route:[]});
      return {...hydrant,hp:pula.hero.hp,condition:rover.condition};
    }""")
    page.wait_for_function("""h=>demolition.info(h.index).status==="ruined" &&
      Demolition.particles.some(p=>p.kind==="spray" && Math.hypot(p.x-h.x,p.y-h.y)<1)""",arg=hydrant)
    assert page.evaluate("""h=>window.hydrantDebris===0 && pula.hero.hp===h.hp &&
      rover.condition===h.condition && !Demolition.blocksVehicles(Split,Math.floor(h.x),Math.floor(h.y))""",hydrant)
    page.wait_for_function("rover.speed===0")
    pose=page.evaluate("[rover.x,rover.y,rover.angle]")
    page.keyboard.press("r")
    page.wait_for_function("""([x,y,a])=>rover.occupied && (rover.x!==x || rover.y!==y || rover.angle!==a)
      && Traffic.driving(Split).fits(rover,[])""",arg=pose)
    page.keyboard.down("w")
    lamp=page.evaluate("""()=>{
      const probe=Traffic.driving(Split);
      const index=Split.objects.findIndex((o,index)=>o.type==="streetLamp" &&
        Demolition.breakawayAt(Split,o.x,o.y).includes(index) &&
        [0,.45].every(dx=>probe.fits({...rover,x:o.x+.5+dx,y:o.y+.5,angle:0},[])));
      const o=Split.objects[index], condition=rover.condition;
      const begin=Demolition.begin;
      Demolition.begin=c=>{
        if(c.index===index) window.lampImpactSpeed=rover.speed;
        return begin(c);
      };
      Object.assign(rover,{x:o.x+.5,y:o.y+.5,angle:0,speed:4,route:[]});
      return {index,condition};
    }""")
    page.wait_for_function("() => window.lampImpactSpeed>=4")
    page.keyboard.up("w")
    assert page.evaluate("lamp=>rover.condition===lamp.condition && demolition.info(lamp.index).status!=='standing'",lamp)


def waypoint_checks(page):
    observe_chart(page)
    toggle=page.locator("#map-toggle")
    toggle.click()
    pixel=page.evaluate("""()=>{
      const map=document.querySelector("#minimap"), box=map.getBoundingClientRect();
      const {x,y,scale}=chartView;
      for(let tx=20;tx<36;tx++) for(let ty=-22;ty<-9;ty++) {
        if(Split.tile(tx,ty)!=="r" || Math.hypot(tx+.5-rover.x,ty+.5-rover.y)<6) continue;
        const px=x+(tx+.5-Split.west)*scale,py=y+(ty+.5-Split.north)*scale;
        if(px<10 || py<10 || px>map.width-50 || py>map.height-10) continue;
        if(MapWaypoint.driving(Split,rover,{x:tx+.5,y:ty+.5})) {
          return [box.left+px*box.width/map.width,box.top+py*box.height/map.height];
        }
      }
    }""")
    page.mouse.click(*pixel)
    page.wait_for_function("document.querySelector('#waypoint-status').value.startsWith('Road route · ')")
    assert page.evaluate("rover.route.length===0")
    # Panning the full map while a tag is active cannot offset the corner map.
    box=page.locator("#minimap").bounding_box()
    page.mouse.move(box["x"]+box["width"]*.5,box["y"]+box["height"]*.5)
    page.mouse.down()
    page.mouse.move(box["x"]+box["width"]*.5+65,box["y"]+box["height"]*.5+35,steps=4)
    page.mouse.up()
    toggle.click()
    assert page.evaluate("""()=>{
      const map=document.querySelector("#minimap"),{x,y,scale}=chartView;
      return Math.abs(x+(rover.x-Split.west)*scale-map.width/2)<.15 &&
        Math.abs(y+(rover.y-Split.north)*scale-map.height/2)<.15;
    }""")
    page.keyboard.press("f")
    page.wait_for_function("!rover.occupied")
    toggle.click()
    page.wait_for_function("document.querySelector('#waypoint-status').value.startsWith('Walking route · ')")
    page.get_by_role("button",name="Clear waypoint").click()
    assert page.locator("#map-waypoint").is_hidden()
    toggle.click()
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")


def joystick_checks(page):
    page.evaluate("Object.assign(hero,{x:24.5,y:-16.5})")
    page.keyboard.press("f")
    page.wait_for_function("rover.occupied")
    page.wait_for_timeout(200)
    assert not page.locator(".drive-pedals").is_visible()
    rect=page.locator("#drive-joystick").bounding_box()
    x,y=rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2
    # The stick points where the car should head on screen, so each push must
    # settle on a steady heading, and opposite pushes on opposite headings.
    import math
    settled={}
    for dx,dy in [(0,-50),(0,50),(-50,0),(50,0),(-40,-40),(40,-40)]:
        page.evaluate("Object.assign(rover,{x:27.5,y:-8.5,angle:0,speed:0,route:[]})")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=3)
        page.wait_for_function("Math.abs(rover.speed)>.8")
        page.wait_for_timeout(1400)
        first=page.evaluate("rover.angle")
        page.wait_for_timeout(250)
        second=page.evaluate("rover.angle")
        settled[(dx,dy)]=second
        assert abs(math.atan2(math.sin(second-first),math.cos(second-first)))<.2,(dx,dy,first,second)
        page.mouse.up()
        page.wait_for_function("Math.abs(rover.speed)<.05")
    gap=abs(math.atan2(math.sin(settled[(-50,0)]-settled[(50,0)]),math.cos(settled[(-50,0)]-settled[(50,0)])))
    assert gap>2.2,(settled,gap)


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for w,h in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":w,"height":h})
            exercise(page)
            print(f"Firefox {w}×{h}: road and off-road driving, keyboard, pedals or joystick, parking and restart passed",flush=True)
            page.close()
        browser.close()
