"""Exercise the shipped file entry point. Requires Python Playwright and its Firefox build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri() + "#playtest"

# Observe the rendered player through the public model builder. Input still goes
# through the canvas/keyboard handlers and the ordinary simulation.
PROBE = """() => {
  const original = World.avatar;
  World.avatar = function(player, ...rest) {
    window.hero=player;
    window.paintedPlayer = {x:player.x,y:player.y};
    return original(player, ...rest);
  };
  window.floorPixel = (x,y,z=.05) => {
    const box=document.querySelector('#dungeon').getBoundingClientRect();
    const label=document.querySelector('#player-label');
    const zoom=Number(document.querySelector('#zoom-value').textContent.match(/\\d+/)[0])/100;
    const unit=Math.min(76,Math.max(31,Math.min(box.width/(box.width<750?9.6:18),box.height/10.9)))*zoom;
    const dx=x-paintedPlayer.x, dy=y-paintedPlayer.y;
    return [box.left+parseFloat(label.style.left)+(dx*World.axisX-dy*World.axisY)*unit,
      box.top+parseFloat(label.style.top)+6+((dx*World.axisY+dy*World.axisX)*World.slope+
        (World.headTop(hero.appearance)-z)*World.rise)*unit];
  };
  window.order = (x,y) => {
    const [clientX,clientY]=floorPixel(x,y);
    document.querySelector('#dungeon').dispatchEvent(new PointerEvent('pointerdown',
      {button:2,pointerType:'mouse',clientX,clientY,bubbles:true,cancelable:true}));
  };
}"""


def skip_intro(page, name):
    """A waking boss pauses the game behind its intro card. Check it, then skip it."""
    page.wait_for_selector("#boss-intro:not([hidden])")
    assert page.locator("#boss-intro-name").inner_text() == name
    assert page.locator("#boss-intro-line").inner_text().strip()
    assert page.evaluate("()=>document.querySelector('#boss-intro-portrait').getContext('2d')"
                         ".getImageData(0,0,240,280).data.some((v,i)=>i%4===3 && v>0)"), "empty portrait"
    page.keyboard.press("Space")
    page.wait_for_selector("#boss-intro", state="hidden")


def reached(page, x, y, tolerance=.04):
    page.wait_for_function("([x,y,e])=>Math.hypot(paintedPlayer.x-x,paintedPlayer.y-y)<e",
                           arg=[x,y,tolerance], timeout=6000)


def scout(page, tx, ty):
    page.locator("#map-toggle").click()
    zoom_out=page.get_by_role("button",name="Zoom map out")
    while zoom_out.is_enabled():
        zoom_out.click()
    pixel = page.evaluate("""([x,y]) => {
      const m=document.querySelector('#minimap'), b=m.getBoundingClientRect();
      const s=Math.min((m.width-20)/Split.width,(m.height-18)/Split.height);
      return [b.left+((m.width-Split.width*s)/2+(x+.5-Split.west)*s)/m.width*b.width,
              b.top+((m.height-Split.height*s)/2+(y+.5-Split.north)*s)/m.height*b.height];
    }""",[tx,ty])
    page.keyboard.down("Shift")
    page.mouse.click(*pixel)
    page.keyboard.up("Shift")


def start_in_court(page):
    page.evaluate("resetTestRun()")
    reached(page,18.5,24.5)


def mouse_controls(page):
    start_in_court(page)
    target = (19.5,25.5)
    lock = page.locator("#camera-lock")
    pixel = page.evaluate("([x,y])=>floorPixel(x,y)", target)
    page.mouse.click(*pixel)
    assert lock.get_attribute("aria-pressed") == "false"
    assert page.evaluate("Math.hypot(pula.view.camera.x-19.5,pula.view.camera.y-25.5)") < .15
    assert page.evaluate("pula.hero.x===18.5 && pula.hero.y===24.5")
    page.keyboard.press("Space")
    page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    page.mouse.click(*page.evaluate("([x,y])=>floorPixel(x,y)", target), button="right")
    reached(page,*target,.07)

    for expanded in (False, True):
        start_in_court(page)
        if expanded:
            page.locator("#map-toggle").click()
        pixel = page.evaluate("""([x,y])=>{
          const m=document.querySelector("#minimap"), box=m.getBoundingClientRect();
          const {x:left,y:top,scale}=chartView;
          return [box.left+(left+(x-Split.west)*scale)*box.width/m.width,
            box.top+(top+(y-Split.north)*scale)*box.height/m.height];
        }""", target)
        if expanded:
            page.keyboard.down("Shift")
        page.mouse.click(*pixel)
        if expanded:
            page.keyboard.up("Shift")
        assert lock.get_attribute("aria-pressed") == "false"
        assert page.evaluate("Math.hypot(pula.view.camera.x-19.5,pula.view.camera.y-25.5)") < .4
        assert page.evaluate("pula.hero.x===18.5 && pula.hero.y===24.5")
        if expanded:
            page.locator("#map-toggle").click()
        page.mouse.click(*pixel, button="right")
        reached(page,*target,.4)

def observe_chart(page):
    page.evaluate("""()=>{
        const map=document.querySelector('#minimap'), ctx=map.getContext('2d');
        const draw=ctx.drawImage.bind(ctx);
        ctx.drawImage=(image,sx,sy,sw,sh,dx,dy,dw,dh)=>{
            const scale=dw/sw;
            window.chartView={x:dx-sx*scale,y:dy-sy*scale,scale};
            draw(image,sx,sy,sw,sh,dx,dy,dw,dh);
        };
    }""")
    page.wait_for_function("!!window.chartView")
    return page.evaluate("chartView")


def chart_checks(page, start, move_x, move_y):
    page.wait_for_function("""([start,x,y])=>chartView.scale===start.scale &&
        Math.abs(chartView.x-start.x+x*start.scale)<.5 &&
        Math.abs(chartView.y-start.y+y*start.scale)<.5""", arg=[start,move_x,move_y])
    assert start["scale"]>1
    toggle=page.locator("#map-toggle")
    toggle.click()
    activities=page.locator('#city-destination optgroup[label="Activities"] > option').all_text_contents()
    for name in ["Kampus Garage","Jure","Small boat","Cruise ship",
                 "Škver crane","Brodosplit TNT refill","Cementara Sv. Kajo TNT refill",
                 "Kerum","Parked Coupé"]:
        assert name in activities
    assert "Peristil Sphinx" in activities, "The statues can be fought without the key"
    center=page.locator("#minimap").bounding_box()
    x,y=center["x"]+center["width"]/2,center["y"]+center["height"]/2
    expanded=page.evaluate("chartView")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+35,y+20,steps=3)
    page.mouse.up()
    assert page.evaluate("chartView.x")>expanded["x"]+30
    page.get_by_role("button",name="Zoom map in").click()
    assert page.evaluate("chartView.scale")>expanded["scale"]
    page.get_by_role("button",name="Zoom map out").click()
    assert page.evaluate("chartView.scale")==expanded["scale"]
    toggle.click()
    assert page.evaluate("chartView.scale")==start["scale"]
    assert abs(page.evaluate("chartView.x")-start["x"]+move_x*start["scale"])<1
    assert page.locator(".map-header button").count()==1
    page.get_by_role("button",name="Expand split map").click()
    page.get_by_role("button",name="Close split map").click()


def camera_checks(page):
    start_in_court(page)
    reached(page,18.5,24.5)
    box = page.locator("#dungeon").bounding_box()
    cx, cy = box["x"]+box["width"]*.5, box["y"]+box["height"]*.54
    lock = page.locator("#camera-lock")

    # Drag with the middle button, then walk with the detached view stationary.
    page.mouse.move(cx,cy)
    page.mouse.down(button="middle")
    page.mouse.move(cx-76,cy+18,steps=5)
    page.mouse.up(button="middle")
    assert lock.get_attribute("aria-pressed")=="false"
    page.wait_for_function("()=>Math.abs(parseFloat(document.querySelector('#player-label').style.left)-document.querySelector('#dungeon').clientWidth/2)>50")
    landmark = page.evaluate("()=>floorPixel(18.5,24.5)")
    page.evaluate("()=>order(18.2,25.3)")
    reached(page,18.2,25.3)
    stayed = page.evaluate("()=>floorPixel(18.5,24.5)")
    assert max(abs(a-b) for a,b in zip(landmark,stayed))<1
    page.keyboard.press("Space")
    page.wait_for_function("()=>Math.abs(parseFloat(document.querySelector('#player-label').style.left)-document.querySelector('#dungeon').clientWidth/2)<1")
    assert lock.get_attribute("aria-pressed")=="true"

    # Edge scrolling detaches. Space remains locked while the pointer is still.
    page.mouse.move(cx,cy)
    page.mouse.move(box["x"]+box["width"]-2,cy)
    page.wait_for_function("()=>document.querySelector('#camera-lock').getAttribute('aria-pressed')==='false'")
    page.wait_for_function("()=>parseFloat(document.querySelector('#player-label').style.left)<document.querySelector('#dungeon').clientWidth/2-20")
    page.keyboard.press("Space")
    page.wait_for_timeout(160)
    assert lock.get_attribute("aria-pressed")=="true"

    # Vertical panning reaches both window edges, including the footer.
    for y, direction in [(1, 1), (page.viewport_size["height"]-1, -1)]:
        page.mouse.move(cx,cy)
        label_top = page.locator("#player-label").evaluate("e=>parseFloat(e.style.top)")
        page.mouse.move(cx,y)
        page.wait_for_function("""([start, direction]) =>
            (parseFloat(document.querySelector('#player-label').style.top)-start)*direction>15""",
            arg=[label_top,direction])
        page.keyboard.press("Space")
        page.wait_for_function("v=>Math.abs(parseFloat(document.querySelector('#player-label').style.top)-v)<1", arg=label_top)

    # Jump across the expanded world without moving the player. Click a distant
    # floor in the scouted view, then lock back onto the still-travelling hero.
    scout(page,106,59)
    page.wait_for_function("()=>document.querySelector('#room-name').textContent==='Shipwrights’ Quay'")
    assert page.locator("#character-status").inner_text()=="On foot"
    page.evaluate("()=>order(112.5,59.5)")
    page.wait_for_function("()=>document.querySelector('#character-status').textContent==='Walking'")
    page.keyboard.press("Space")
    assert lock.get_attribute("aria-pressed")=="true"
    page.wait_for_function("()=>Math.hypot(paintedPlayer.x-18.2,paintedPlayer.y-25.3)>.45")
    assert page.locator("#character-status").inner_text()=="Walking"

    # The Split encounter suite exercises the statue's occluded body and pick mask.
    page.mouse.move(cx,cy)
    for _ in range(4): page.mouse.wheel(0,-100)
    page.wait_for_function("()=>document.querySelector('#zoom-value').textContent==='ZOOM 110%'")
    for _ in range(9): page.mouse.wheel(0,100)
    phone = page.viewport_size["width"]<600
    page.wait_for_function("value=>document.querySelector('#zoom-value').textContent===value",
                           arg="ZOOM 40%")
    if phone:
        zoom_out=page.get_by_role("button",name="Zoom game out")
        zoom_in=page.get_by_role("button",name="Zoom game in")
        assert zoom_out.is_disabled()
        zoom_in.tap()
        assert page.locator("#camera-zoom-value").text_content()=="50%"
        zoom_out.tap()
        assert page.locator("#camera-zoom-value").text_content()=="40%"
    page.locator("#camera-zoom-in").click(click_count=2)


def sea_checks(page):
    # At the southern map edge the upper patch is inside the harbour and the
    # lower patch is beyond the last terrain row. Both should keep sparkling.
    scout(page,24,160)
    page.wait_for_function("()=>document.querySelector('#room-name').textContent==='Adriatic Sea'")
    page.evaluate("""()=>{
        const c=document.querySelector('#dungeon'), g=c.getContext('2d');
        window.waterSample=fraction=>{
            const pixels=g.getImageData(Math.floor(c.width/2)-45,Math.floor(c.height*fraction),90,60).data;
            let hash=0;
            for(let i=0;i<pixels.length;i+=4) hash=(Math.imul(hash,31)+pixels[i])|0;
            return hash;
        };
        window.seaStart=[waterSample(.38),waterSample(.85)];
    }""")
    page.wait_for_function("()=>waterSample(.38)!==seaStart[0] && waterSample(.85)!==seaStart[1]")
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(250)
    still=page.evaluate("()=>[waterSample(.38),waterSample(.85)]")
    page.wait_for_timeout(350)
    assert page.evaluate("()=>[waterSample(.38),waterSample(.85)]")==still
    page.emulate_media(reduced_motion="no-preference")


def scenery_checks(page):
    # Measure visible horizontal ink runs, excluding the one-cell outline on
    # each end. Use the same character pose in each view.
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("""()=>{
        const ctx=document.querySelector('#dungeon').getContext('2d');
        const clear=ctx.clearRect.bind(ctx), fill=ctx.fillRect.bind(ctx), paint=ctx.fill.bind(ctx);
        ctx.clearRect=(...args)=>{window.figureInk=0; window.reversedOutline=0; clear(...args)};
        ctx.fill=(...args)=>{if (ctx.globalCompositeOperation==="difference") reversedOutline++; paint(...args)};
        ctx.fillRect=(...args)=>{if (ctx.fillStyle==='#08121c') figureInk+=args[2]-2*2.35; fill(...args)};
    }""")
    def ink_at(x,y):
        page.evaluate("([x,y])=>Object.assign(hero,{x,y,angle:0})",[x,y])
        reached(page,x,y)
        return page.evaluate("()=>figureInk")
    clear=ink_at(110.5,63.5)
    assert clear>0 and page.evaluate("()=>reversedOutline===0")
    assert ink_at(110.5,53.65)==0, "Dalmacijavino must hide the hero on its far side"
    assert page.evaluate("()=>reversedOutline===1"), "Hidden silhouette must invert the covering scenery"
    assert 0<ink_at(84.65,48.44)<clear*.8, "Palm should cover part of the hero"
    assert page.evaluate("()=>reversedOutline===1"), "A partly covered silhouette needs an outline"
    assert ink_at(86.5,50.7)>=clear*.9, "Hero must appear in front on the near side"
    assert page.evaluate("()=>reversedOutline===0"), "Outline should disappear in front of the tree"
    # Click right up to the trunk and then across it. Observe all feet positions
    # from input to arrival, including the first diagonal out of the edge tile.
    ink_at(84.5,49.5)
    page.evaluate("()=>order(84.99,49.5)")
    reached(page,84.76,49.5,.025)
    page.evaluate("""()=>{
        const draw=World.avatar;
        window.clipped=false;
        World.avatar=(actor,...args)=>{
            if (!Split.canTravel(actor,actor)) clipped=true;
            return draw(actor,...args);
        };
        order(86.5,49.5);
    }""")
    reached(page,86.5,49.5)
    assert not page.evaluate("()=>clipped"), "Route around the trunk clipped its footprint"


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("()=>!!window.paintedPlayer")
    start_in_court(page)
    start = page.evaluate("()=>Split.start")
    x, y = start["x"], start["y"]
    initial_chart = observe_chart(page)
    # Native mouse input at a fractional position in the starting tile.
    pixel = page.evaluate("([x,y])=>floorPixel(x,y)", [x+.27,y+.20])
    page.mouse.click(*pixel, button="right")
    reached(page,x+.27,y+.20,.06)
    chart_checks(page,initial_chart,.27,.20)

    page.evaluate("()=>order(21.5,24.5)")
    page.wait_for_function("()=>paintedPlayer.x>19.0")
    page.evaluate("()=>order(18.2,25.8)")
    reached(page,18.2,25.8)
    # Go around the fountain, then take the newest of two orders.
    page.evaluate("()=>order(15.5,29.5)")
    reached(page,15.5,29.5)
    page.evaluate("""() => {
      order(18.4,25.4); order(19.35,26.7);
    }""")
    reached(page,19.35,26.7)
    mouse_controls(page)
    camera_checks(page)
    sea_checks(page)
    if page.viewport_size["width"]<600:
        start_in_court(page)
        reached(page,18.5,24.5)
        pixel=page.evaluate("()=>floorPixel(18.20,24.75)")
        page.touchscreen.tap(*pixel)
        reached(page,18.20,24.75,.07)
    start_in_court(page)
    scenery_checks(page)
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for width,height in [(1440,900),(390,844)]:
            page = browser.new_page(has_touch=width<600,viewport={"width":width,"height":height})
            exercise(page)
            print(f"Firefox {width}×{height}: movement and camera checks passed")
            page.close()
        browser.close()
