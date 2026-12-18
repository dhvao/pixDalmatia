"""Drive to Kampus Garage, repair a vehicle, and try the workshop controls."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE, reached
from sailing import chart


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    page.evaluate("""()=>{
        const draw=Traffic.model;
        window.parked={};
        Traffic.model=(vehicle,...args)=>{
            if(vehicle.drivable && vehicle.x!==0) parked[vehicle.vehicle]=vehicle;
            return draw(vehicle,...args);
        };
        Object.assign(hero,{x:25.5,y:-16.5});
    }""")
    reached(page,25.5,-16.5)
    page.keyboard.press("f")
    page.wait_for_function("parked.rover?.occupied")
    page.evaluate("""()=>{
        Object.assign(parked.rover,{x:215.5,y:-40.5,angle:-Math.PI/2,speed:0});
        Traffic.damage(parked.rover,36,1);
    }""")
    entrance=page.get_by_role("button",name="Kampus Garage Drive into the marked bay")
    entrance.wait_for()
    entrance.click()
    action=page.locator("#garage-action")
    action.wait_for(state="visible")
    page.wait_for_function("parked.rover.route.length===0 && parked.rover.speed===0")
    assert entrance.is_hidden()

    page.keyboard.press("g")
    workshop=page.get_by_role("dialog",name="Kampus Garage")
    workshop.wait_for(state="visible")
    preview=page.locator("#garage-preview")
    assert preview.evaluate("""c=>c.getContext('2d').getImageData(0,0,c.width,c.height)
        .data.some((v,i)=>i%4===3 && v>0)""")
    original=preview.evaluate("c=>c.toDataURL()")
    workshop.get_by_role("radio",name="Coral").check()
    assert preview.evaluate("c=>c.toDataURL()")!=original
    page.keyboard.press("Escape")
    workshop.wait_for(state="hidden")
    assert page.evaluate("parked.rover.finish.paint")=="olive"

    action.click()
    workshop.get_by_role("button",name="Repair vehicle").click()
    assert page.evaluate("parked.rover.condition") == 100
    workshop.get_by_role("radio",name="Coral").check()
    workshop.get_by_role("radio",name="Bronze").check()
    workshop.get_by_role("checkbox",name="Racing stripes").check()
    workshop.get_by_role("checkbox",name="Roof rack").check()
    before_rotation=preview.evaluate("c=>c.toDataURL()")
    workshop.get_by_role("button",name="Rotate right").click()
    assert preview.evaluate("c=>c.toDataURL()")!=before_rotation
    workshop.get_by_role("button",name="Apply and drive").click()
    assert page.evaluate("parked.rover.finish")=={
        "paint":"coral","wheels":"bronze","stripe":True,"rack":True
    }

    page.get_by_role("button",name="Park and get out").click()
    page.wait_for_function("!parked.rover.occupied")
    chart(page,"Parked Coupé","Walk to vehicle")
    page.locator("#boat-action").filter(has_text="Drive Coupé").click()
    page.wait_for_function("parked.coupe?.occupied")
    assert page.evaluate("parked.coupe.finish.paint")=="oxblood"
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        for width,height in [(1280,820),(390,844)]:
            page=browser.new_page(viewport={"width":width,"height":height},has_touch=width<600)
            exercise(page)
            print(f"Firefox {width}×{height}: drive-in, repair, customisation and civilian cars passed",flush=True)
            page.close()
        browser.close()
