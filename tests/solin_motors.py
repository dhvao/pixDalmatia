"""Buy at Solin Motors, reload the save and drive with real touch events."""
from playwright.sync_api import sync_playwright
from player_save import ENTRY, wait_saved


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    editor = page.locator("#wardrobe")
    editor.get_by_role("textbox", name="Name", exact=True).fill("Solin test driver")
    editor.get_by_role("button", name="Start playing").click()
    wait_saved(page)
    # Starting wallets are empty. Seed this isolated browser's save for the purchase.
    assert page.evaluate("""async () => {
      const store=await PlayerSave.open();
      const {profile,progress}=store.current;
      progress.economy.euros=1000;
      return await new Promise(resolve=>store.write(profile,progress,resolve));
    }""") == "saved"
    page.reload()
    page.wait_for_function("document.querySelector('#hero-name').textContent==='Solin test driver'")
    page.evaluate("""() => {
      const [x,y]=Split.sites.find(site=>site.dealership).approach;
      pula.place(x+.5,y+.5);
    }""")
    page.locator("#dealer-action").tap()
    assert page.locator("#dealer-car option").count() == 13
    for car in ("highline", "veloce", "rossa"):
        page.select_option("#dealer-car", car)
        page.get_by_role("button", name="Collect for free").tap()
        assert page.get_by_role("button", name="In your fleet").is_disabled()
    page.get_by_role("button", name="Buy Nitrous kit for €850").tap()
    assert page.get_by_role("button", name="Nitrous kit installed").is_disabled()
    assert page.get_by_role("button", name="Buy Sport ECU for €650").is_disabled()
    record = wait_saved(page, "record.progress.vehicles.rossa?.tune?.boost")
    assert record["progress"]["economy"]["euros"] == 150
    page.select_option("#dealer-car", "rover")
    page.get_by_role("button", name="Collect for free").tap()
    record = wait_saved(page, """record.progress.vehicles["dealer-rover"]""")
    assert record["progress"]["vehicles"]["rover"]["x"] == 24.5
    assert record["progress"]["vehicles"]["dealer-rover"]["x"] != 24.5

    page.reload()
    page.locator("#dealer-action").tap()
    page.select_option("#dealer-car", "rossa")
    assert page.get_by_role("button", name="In your fleet").is_disabled()
    assert page.get_by_role("button", name="Nitrous kit installed").is_disabled()
    page.get_by_role("button", name="Close dealership").tap()
    page.evaluate("""() => {
      const draw=Traffic.model, home=SolinMotors.home("rossa");
      Traffic.model=(car,...args)=>{
        if(car.vehicle==="rossa" && car.occupied) window.testCar=car;
        return draw(car,...args);
      };
      pula.place(home.x+.95,home.y);
    }""")
    page.get_by_role("button", name="Drive Rossa GT").tap()
    page.wait_for_function("window.testCar?.occupied")
    # The showroom hides a car parked just behind its north wall.
    page.evaluate("""() => {
      const showroom=Split.objects.find(object=>object.type==="solinShowroom");
      Object.assign(testCar,{x:showroom.x+showroom.w/2,y:showroom.y-1,angle:0,speed:0});
    }""")
    page.wait_for_function("""() => {
      const canvas=document.querySelector("#dungeon");
      const {data}=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height);
      for(let i=0;i<data.length;i+=4) if(data[i]===184 && data[i+1]===255 && data[i+2]===240) return true;
      return false;
    }""", timeout=9000)
    page.evaluate("Object.assign(testCar,{x:27.5,y:-8.5,angle:0,speed:0})")

    cdp = page.context.new_cdp_session(page)
    stick = page.locator("#drive-joystick").bounding_box()
    x = round(stick["x"] + stick["width"] * .34)
    y = round(stick["y"] + stick["height"] * .66)

    def touch(kind, points=()):
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(points)})

    touch("touchStart", [{"x": x, "y": y, "id": 1}])
    assert page.evaluate("testCar.speed===0")
    thumb = {"x": x + 4, "y": y - 40, "id": 1}
    touch("touchMove", [thumb])
    page.wait_for_function("testCar.speed > 1.2")
    assert page.evaluate("Math.abs(testCar.angle)<.01")
    boost = page.get_by_role("button", name="Hold for nitrous boost (Shift)").bounding_box()
    touch("touchStart", [thumb, {"x": round(boost["x"] + boost["width"] / 2),
                                 "y": round(boost["y"] + boost["height"] / 2), "id": 2}])
    page.wait_for_function("testCar.boosting && testCar.boost < .99")
    touch("touchCancel")
    page.wait_for_function("testCar.speed===0")
    assert page.locator("#drive-joystick").get_attribute("data-active") is None
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        exercise(page)
        print("Solin Motors delivery, saved ownership and nitrous, and touch driving passed.")
