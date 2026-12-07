"""Cross the Spinut bus lane and restart through the normal game controls."""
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
    page.wait_for_function("()=>window.bus?.wait>0", timeout=50000)
    assert page.locator("#complete").is_hidden()
    page.evaluate("()=>order(.5,-24.58)")
    page.wait_for_function("()=>!document.querySelector('#complete').hidden", timeout=18000)
    assert page.locator("#complete").get_attribute("data-cause")=="bus"
    page.locator("#replay").click()
    reached(page,18.5,24.5)


if __name__=="__main__":
    with sync_playwright() as runner:
        browser=runner.firefox.launch()
        for width,height in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height})
            exercise(page)
            page.close()
            print(f"Firefox {width}×{height}: Promet bus collision and restart passed",flush=True)
        browser.close()
