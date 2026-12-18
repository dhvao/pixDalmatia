"""Check offscreen scheduling, route visibility and camera scouting in the shipped game."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, scout


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY, timeout=90000)
    page.wait_for_function("window.pula && window.keptGround")
    page.evaluate("""()=>{
      const player={x:0,y:0}, camera={x:-852,y:-67};
      const visible=(x,y)=>Math.abs(x-camera.x)<20 && Math.abs(y-camera.y)<20;
      const sim=Simulation.create(player,camera,visible);
      for(const [x,y,rate] of [[1,1,60],[-852,-67,60],[75,0,10],[200,0,2]]) {
        const actor={x,y};
        let sum=0, steps=0;
        for(let i=0;i<600;i++) {
          const dt=sim.elapsed(actor,1/60,2);
          sum+=dt;
          if(dt) steps++;
        }
        if(Math.abs(steps-rate*10)>2) throw Error('Unexpected rate '+steps/10+' at '+x);
        Object.assign(actor,player);
        sum+=sim.elapsed(actor,1/60,2);
        if(Math.abs(sum-601/60)>1e-8) throw Error('Time lost on return');
      }
      const far={x:200,y:0};
      sim.elapsed(far,.04,0);
      sim.reset();
      if(sim.elapsed(far,.02,0,0)!==.02) throw Error('Time carried across reset');

      // Check exact positions and order, including negative sector boundaries.
      for(const life of [SplitLife,TrogirLife]) {
        for(const [x,y] of [[32,32],[-864,-64],[-896,-32],[128,128],[-740,25]]) {
          const box={x0:x-40,y0:y-40,x1:x+40,y1:y+40};
          const inside=a=>Math.abs(a.x-x)<=40 && Math.abs(a.y-y)<=40;
          for(const t of [1,36,129.5,599]) {
            const local=life.actors(t,false,box).filter(inside);
            const all=life.actors(t,false).filter(inside);
            if(local.length!==all.length || all.some((a,i)=>local[i]!==a))
              throw Error('Missing or duplicated actor at '+[x,y,t]);
          }
        }
      }
    }""")
    # Leave the camera and the player in Trogir while boats and traffic run in Split.
    page.evaluate("""()=>{
      const far={x:-852,y:-67}, sim=Simulation.create(far,far,()=>false);
      let seed=29;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
      const boats=Sailing.create(Split,{rand}).locals, traffic=Traffic.create(Split);
      const states=new Set(), bus=traffic.vehicles[0], start=bus.distance;
      let stopped=false;
      for(let i=0;i<6000;i++) {
        boats.step(.05,()=>false,sim);
        traffic.step(.05,null,null,[],sim);
        if(bus.wait>0) stopped=true;
        for(const b of boats.fleet) {
          if(Split.tile(Math.floor(b.x),Math.floor(b.y))!=="~") throw Error('Boat ashore');
          states.add(b.state);
        }
      }
      if(!stopped || bus.distance===start) throw Error('Distant bus failed to travel and stop');
      if(!states.has('sailing') || !states.has('docking')) throw Error('Distant boats stalled');
    }""")
    start = page.evaluate("pula.view.playerZoom")
    scout(page, -852, -67)
    page.wait_for_function("Math.abs(pula.view.camera.x+852)<6")
    assert abs(page.evaluate("pula.hero.x") - 18.5) < .1
    page.keyboard.press("Space")
    page.wait_for_function("Math.abs(pula.view.camera.x-pula.hero.x)<.1")
    assert page.evaluate("pula.view.playerZoom") == start
    # A wide free camera reduces the backing resolution only. The displayed
    # size stays fixed and zooming in or following the hero restores density.
    page.evaluate("""()=>{for(let i=0;i<6;i++) document.querySelector('#camera-zoom-out').click()}""")
    page.wait_for_function("Math.abs(pula.view.zoom-.4)<.005")
    page.mouse.move(640, 380)
    page.mouse.down(button="middle")
    page.mouse.move(560, 340, steps=4)
    page.mouse.up(button="middle")
    width = "document.querySelector('#dungeon').width"
    page.wait_for_function(f"{width}===1280")
    page.locator("#camera-zoom-in").click()
    page.wait_for_function(f"{width}>1280 && Math.abs(pula.view.zoom-.5)<.005")
    page.evaluate("""()=>{for(let i=0;i<3;i++) document.querySelector('#camera-zoom-out').click()}""")
    page.wait_for_function(f"{width}===1280 && Math.abs(pula.view.zoom-.4)<.005")
    # Space activates the focused button while the zoom controls have focus.
    page.locator("#dungeon").focus()
    page.keyboard.press("Space")
    page.wait_for_function(f"{width}>1280 && Math.abs(pula.view.camera.x-pula.hero.x)<.1")
    assert page.evaluate("pula.view.size[0]") == 1280
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.firefox.launch()
        exercise(browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.5))
        browser.close()
    print("Simulation rates, route sectors and remote camera passed.")
