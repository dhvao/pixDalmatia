"""Check a moving Spinut bus can hit the player, then restart normally."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached


def exercise(page):
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("()=>!!window.hero")
    page.evaluate("""()=>{
        const draw=Traffic.model;
        Traffic.model=v=>{
            if(v.vehicle==="bus") window.bus=v;
            return draw(v);
        };
        Object.assign(hero,{x:-7.5,y:-21.5});
    }""")
    page.wait_for_function("""()=>{
        if(!(window.bus?.roadSpeed>1.7)) return false;
        const d=bus.length/2+.25;
        const x=bus.x+Math.cos(bus.angle)*d, y=bus.y+Math.sin(bus.angle)*d;
        if(!Split.walkable(Math.floor(x),Math.floor(y))) return false;
        Object.assign(hero,{x,y});
        return true;
    }""", timeout=50000)
    assert page.locator("#complete").is_hidden()
    page.wait_for_function("document.querySelector('#hp-bar').value<100", timeout=8000)
    assert page.locator("#complete").is_hidden()
    page.evaluate("resetTestRun()")
    reached(page,18.5,24.5)
    assert page.locator("#hp-bar").evaluate("bar=>bar.value") == 100


if __name__=="__main__":
    with sync_playwright() as runner:
        browser=runner.firefox.launch()
        for width,height in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            exercise(page)
            page.close()
            print(f"Firefox {width}×{height}: Promet bus collision and restart passed",flush=True)
        browser.close()
