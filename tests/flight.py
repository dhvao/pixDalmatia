"""Exercise the terminal action, animated flight and walkable Zagreb arrival."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached
from sailing import chart


def exercise(page, reduced=False):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    assert not page.locator("#flight-action").is_visible()
    page.evaluate("""()=>{
      const plane=RegionalArt.plane, clouds=Aviation.clouds;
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
      Object.assign(hero,{x:-57.5,y:-149.5});
    }""")
    reached(page, -57.5, -149.5)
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
    reached(page, 15.5, 22.5)
    assert page.evaluate("cloudCover===1")
    if reduced:
        assert page.evaluate("lifted===0")
    assert page.locator("#map-title").inner_text() == "Zagreb map"
    assert page.locator("#city-destination option").count() == 2

    chart(page, "Zagrebačka katedrala · Zagreb Cathedral", "Walk here")
    page.wait_for_function("hero.x===15.5 && hero.y===17.5")
    assert page.locator("#room-name").text_content() == "Zagrebačka katedrala"
    assert not page.locator("#flight-action").is_visible()
    chart(page, "Kaptol · Return to Split", "Walk here")
    page.get_by_role("button", name="Return to Split").click()
    board.wait_for(timeout=15000)
    reached(page, -53.5, -149.5)
    assert page.locator("#map-title").inner_text() == "Split map"
    assert page.locator("#city-destination option").count() > 30

    board.click()
    page.get_by_role("button", name="Restart").click()
    reached(page, 18.5, 24.5)
    assert not page.locator("#dungeon").evaluate("(canvas)=>canvas.inert")
    assert page.locator("#map-toggle").is_visible()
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
