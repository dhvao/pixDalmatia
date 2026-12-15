"""Exercise the terminal action, animated flight and walkable Zagreb arrival."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached, skip_intro
from sailing import chart


def camera_view(page):
    return page.evaluate("""() => {
      const box=document.querySelector('#dungeon').getBoundingClientRect();
      const {x,y}=paintedPlayer;
      const [px,py]=floorPixel(x,y);
      const [eastX,eastY]=floorPixel(x+1,y);
      const [southX,southY]=floorPixel(x,y+1);
      return [
        document.querySelector('#zoom-value').textContent,
        ...[px-box.left,py-box.top,eastX-px,eastY-py,southX-px,southY-py]
          .map(value=>Math.round(value*100)/100)
      ];
    }""")


def exercise(page, reduced=False):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("Kastela.flights.open=true")
    split_view = camera_view(page)
    assert not page.locator("#flight-action").is_visible()
    page.evaluate("""()=>{
      const plane=RegionalArt.plane, clouds=Aviation.clouds, tram=Zagreb.tramModel, rider=Zagreb.enemyModel;
      window.lifted=0;
      window.cloudCover=0;
      RegionalArt.plane=(mesh,x,y,angle,z=0)=>{
        lifted=Math.max(lifted,z);
        return plane(mesh,x,y,angle,z);
      };
      Aviation.clouds=(ctx,w,h,flight)=>{
        cloudCover=Math.max(cloudCover,Aviation.cover(flight));
        return clouds(ctx,w,h,flight);
      };
      window.tramDistances={};
      Zagreb.tramModel=actor=>{
        tramDistances[actor.id]=actor.distance;
        return tram(actor);
      };
      Zagreb.enemyModel=actor=>{
        window.ban=actor;
        return rider(actor);
      };
      Object.assign(hero,{x:Kastela.departures.x-4,y:Kastela.departures.y});
    }""")
    departure = page.evaluate("Kastela.departures")
    reached(page, departure["x"] - 4, departure["y"])
    sign = page.get_by_role("button", name="Zagreb departures")
    sign.wait_for()
    if reduced:
        chart(page, "Split Airport · SPU Departures", "Walk here")
    else:
        sign.click()
    board = page.get_by_role("button", name="Board flight to Zagreb")
    board.wait_for()
    assert not sign.is_visible()
    if reduced:
        page.keyboard.press("f")
    else:
        board.click()
        page.wait_for_function("lifted>1")
    page.get_by_role("button", name="Return to Split").wait_for(timeout=25000)
    reached(page, 35.5, 22.5)
    assert page.evaluate("cloudCover===1")
    if reduced:
        assert page.evaluate("lifted===0")
    assert page.locator("#map-title").inner_text() == "Zagreb map"
    assert camera_view(page) == split_view
    assert page.locator("#city-destination option").count() == page.evaluate("Zagreb.sites.length + 1")
    assert "Ban Jelačić" in page.locator('#city-destination optgroup[label="Activities"]').inner_text()

    chart(page, "Zagrebačka katedrala · Zagreb Cathedral", "Walk here")
    page.wait_for_function("hero.x===35.5 && hero.y===17.5")
    assert page.locator("#room-name").text_content() == "Zagrebačka katedrala"
    assert not page.locator("#flight-action").is_visible()
    chart(page, "Trg bana Jelačića · Ban Jelačić Square", "Walk here")
    page.wait_for_function("hero.x===22.5 && hero.y===35.5", timeout=16000)
    assert page.locator("#room-name").text_content() == "Trg bana Jelačića"
    chart(page, "Praška · Tram Quarter", "Walk here")
    page.wait_for_function("hero.x===29.5 && hero.y===54.5", timeout=16000)
    assert page.locator("#room-name").text_content() == "Praška"
    chart(page, "Kaptol · Return to Split", "Walk here")
    page.get_by_role("button", name="Return to Split").click()
    board.wait_for(timeout=15000)
    reached(page, departure["x"], departure["y"])
    assert page.locator("#map-title").inner_text() == "Split map"
    assert camera_view(page) == split_view
    assert page.locator("#city-destination option").count() > 30

    board.click()
    page.get_by_role("button", name="Restart").click()
    reached(page, 18.5, 24.5)
    assert not page.locator("#dungeon").evaluate("(canvas)=>canvas.inert")
    assert page.locator("#map-toggle").is_visible()
    page.evaluate("tramDistances={}")
    page.get_by_role("button", name="Teleport to Zagreb").click()
    reached(page, 22.5, 35.5)
    assert camera_view(page) == split_view
    page.wait_for_function("Object.keys(tramDistances).length>0")
    tram_distances = page.evaluate("tramDistances")
    if reduced:
        initial = page.evaluate("Object.fromEntries(Zagreb.tramPoses(0).map(tram=>[tram.id,tram.distance]))")
        assert all(distance == initial[tram] for tram, distance in tram_distances.items())
    else:
        page.wait_for_function("""initial=>Object.entries(initial).some(([id,distance])=>
          Math.abs(tramDistances[id]-distance)>.5)""", arg=tram_distances)
    challenge = page.get_by_role("button", name="Challenge Ban Jelačić")
    challenge.wait_for()
    assert page.evaluate("ban.dormant")
    challenge.click()
    skip_intro(page,"Ban Jelačić")
    page.wait_for_function("ban.phase==='hunt'")
    assert not challenge.is_visible()
    page.get_by_role("button", name="Restart").click()
    reached(page, 18.5, 24.5)
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for w, h, reduced in [(1440, 900, False), (390, 844, False), (390, 844, True)]:
            page = browser.new_page(viewport={"width":w,"height":h},
                                    reduced_motion="reduce" if reduced else "no-preference")
            exercise(page, reduced)
            print(f"Firefox {w}×{h}, reduced motion {reduced}: boarding, Zagreb, return and restart passed",
                  flush=True)
            page.close()
        browser.close()
