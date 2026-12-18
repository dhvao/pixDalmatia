"""Exercise first visit, autosave, and the camera through the shipped game."""
from pathlib import Path

from playwright.sync_api import sync_playwright


ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri()


def wait_saved(page, condition="record"):
    return page.evaluate("""async condition=>{
      const matches=new Function("record", "return "+condition);
      for(let i=0;i<120;i++) {
        const record=(await PlayerSave.open()).current;
        if(record && matches(record)) return record;
        await new Promise(resolve=>setTimeout(resolve,50));
      }
      throw new Error("Save did not reach the expected state: "+condition);
    }""", condition)


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    editor = page.locator("#wardrobe")
    editor.wait_for()
    page.keyboard.press("Escape")
    assert editor.is_visible()
    name = editor.get_by_role("textbox", name="Name", exact=True)
    assert name.input_value() == ""
    editor.locator('[data-preset]').last.click()
    name.fill("Ana Smokva")
    editor.get_by_role("button", name="Start playing").click()
    profile = wait_saved(page)["profile"]
    assert profile["appearance"]["name"] == "Ana Smokva"

    # Pick up and install the actual quest parts, then save its reward and world state.
    page.evaluate("()=>pula.place(Cementara.parts[0].x,Cementara.parts[0].y)")
    for part in range(3):
        page.evaluate("i=>pula.place(Cementara.parts[i].x,Cementara.parts[i].y)", part)
        page.keyboard.press("f")
    page.evaluate("()=>pula.place(Cementara.bench.x,Cementara.bench.y)")
    for _ in range(3):
        page.keyboard.press("f")
    saved = wait_saved(page, "record.progress.cement.installed===3")["progress"]
    assert saved["bag"]["iron"] > 0
    page.evaluate("()=>pula.place(19.5,25.5)")
    zoom_out = page.get_by_role("button", name="Zoom game out")
    for _ in range(6):
        zoom_out.click()
    assert zoom_out.is_disabled()
    assert page.locator("#camera-zoom-value").text_content() == "40%"
    wait_saved(page, "record.progress.checkpoint.point.x===19.5 && record.progress.zoom===.4")

    page.locator("#map-toggle").click()
    box = page.locator("#minimap").bounding_box()
    page.keyboard.down("Shift")
    page.mouse.click(box["x"] + box["width"]/2 + 38, box["y"] + box["height"]/2 + 12)
    page.keyboard.up("Shift")
    assert page.locator("#map-toggle").get_attribute("aria-expanded") == "false"
    assert page.locator("#camera-lock").get_attribute("aria-pressed") == "false"
    assert page.evaluate("Math.hypot(pula.view.camera.x-pula.hero.x,pula.view.camera.y-pula.hero.y)>3")
    assert page.evaluate("pula.hero.x") == 19.5

    page.reload()
    page.wait_for_function("document.querySelector('#hero-name').textContent === 'Ana Smokva'")
    assert not editor.is_visible()
    assert page.evaluate("pula.hero.x") == 19.5
    assert page.evaluate("async()=>(await PlayerSave.open()).current.profile") == profile
    assert page.locator("#camera-zoom-value").text_content() == "40%"
    page.evaluate("()=>pula.place(Cementara.bench.x,Cementara.bench.y)")
    page.wait_for_function("document.querySelector('#cement-hint').textContent.includes('running')")
    assert page.evaluate("rift.view.items.iron") == saved["bag"]["iron"]

    index = page.evaluate("demolition.find('fireHydrant')")
    assert index >= 0
    assert page.evaluate("i=>demolition.collapse(i)", index)
    page.wait_for_function("i=>demolition.info(i).status==='ruined'", arg=index)
    assert page.get_by_role("button", name="Restart", exact=True).count() == 0
    assert page.evaluate("typeof resetTestRun") == "undefined"
    page.evaluate("pula.place(19.5,25.5)")
    wait_saved(page, "record.progress.checkpoint.point.x===19.5 && record.progress.damage.split?.length===1")
    page.evaluate("pula.hurt(999)")
    page.get_by_role("button", name="Respawn").click()
    assert page.evaluate("pula.hero.hp===100 && pula.hero.x===19.5")
    assert page.evaluate("rift.view.items.iron") == saved["bag"]["iron"]
    assert page.evaluate("i=>demolition.info(i).status", index) == "ruined"
    assert wait_saved(page, "record.progress.hp===100")["progress"]["cement"]["installed"] == 3

    tower = page.evaluate("demolition.find('jadranTower')")
    with page.expect_navigation():
        page.evaluate("""index=>{
          const transaction=IDBDatabase.prototype.transaction;
          IDBDatabase.prototype.transaction=function(stores,mode,...args) {
            if(mode==="readwrite") throw new Error("Reload interrupted the database write");
            return transaction.call(this,stores,mode,...args);
          };
          if(!demolition.collapse(index)) throw new Error("Collapse did not start");
          location.reload();
        }""", tower)
    page.wait_for_function("i=>demolition.info(i).status==='ruined'", arg=tower)
    wait_saved(page, "record.progress.damage.split?.length===2")
    page.evaluate("demolition.goZagreb()")
    wait_saved(page, "record.progress.checkpoint.area==='zagreb'")
    page.reload()
    page.wait_for_function("demolition.area==='Zagreb'")
    assert page.evaluate("i=>Demolition.infoOf(Demolition.stateOf(Split),i).status", index) == "ruined"
    assert page.evaluate("i=>Demolition.infoOf(Demolition.stateOf(Split),i).status", tower) == "ruined"
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="reduce")
        page.set_default_timeout(60000)
        exercise(page)
        browser.close()
        print("Character creation, saved quest and position, camera zoom and map scouting passed.")
