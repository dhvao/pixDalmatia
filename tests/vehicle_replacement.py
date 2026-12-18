"""Destroy vehicles and check their replacement timing and saved wrecks."""
from playwright.sync_api import sync_playwright

from player_save import ENTRY, wait_saved


def observe_rover(page):
    page.evaluate("""()=>{
      const draw=Traffic.model;
      Traffic.model=(vehicle,...args)=>{
        if(vehicle.drivable && vehicle.vehicle==="rover") window.rover=vehicle;
        return draw(vehicle,...args);
      };
      pula.place(25.5,-14.5);
    }""")
    page.wait_for_function("!!window.rover")


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""(()=>{
      const now=Date.now.bind(Date);
      Date.now=()=>window.vehicleTestTime ?? now();
    })()""")
    page.goto(ENTRY)
    page.locator("#wardrobe-name").fill("Driver")
    page.get_by_role("button", name="Start playing").click()
    wait_saved(page)
    observe_rover(page)
    deadline = page.evaluate("""()=>{
      window.vehicleTestTime=Date.now();
      Object.assign(rover,{x:27.5,y:-8.5});
      demolition.blast(rover.x,rover.y);
      if(!rover.wrecked || rover.replaceAt!==vehicleTestTime+90000) throw Error("Missing wreck timer");
      return rover.replaceAt;
    }""")
    wait_saved(page, "record.progress.vehicles.rover.wrecked")
    page.reload()
    page.wait_for_function("document.querySelector('#hero-name').textContent==='Driver'")
    observe_rover(page)
    assert page.evaluate("(at)=>rover.wrecked && rover.replaceAt===at && rover.x===27.5", deadline)
    page.evaluate("at=>window.vehicleTestTime=at-1", deadline)
    page.wait_for_timeout(1200)
    assert page.evaluate("rover.wrecked && rover.x===27.5")
    # Keep the player clear of the delivery bay before expecting the home spot.
    page.evaluate("pula.place(26.5,-13.5)")
    page.evaluate("at=>window.vehicleTestTime=at", deadline)
    page.wait_for_function("!rover.wrecked && rover.condition===100 && rover.x===24.5 && rover.y===-15.3")
    wait_saved(page, "!record.progress.vehicles.rover.wrecked")

    assert page.evaluate("""()=>{
      const fleet=Traffic.create(Split), traffic=fleet.vehicles[0], unit=Emergency.units[0];
      for(const [vehicle,replace] of [[traffic,fleet.replace],[unit,Emergency.replace]]) {
        if(!Traffic.damage(vehicle,100,1)) return false;
        if(replace(vehicle,vehicle.replaceAt-1,[vehicle],null)) return false;
        if(!replace(vehicle,vehicle.replaceAt,[vehicle],null) || vehicle.condition!==100 || vehicle.wrecked) return false;
      }
      return true;
    }""")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 820}, reduced_motion="reduce")
        exercise(page)
        browser.close()
        print("Land vehicle replacement and persistence passed.")
