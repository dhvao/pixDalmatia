"""Use the shipped tank controls, including a shot aimed by each mouse button."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY)
    assert page.evaluate("armour.open()")
    page.wait_for_function("!armour.tank.stowed")
    assert page.evaluate("armour.board()")
    page.wait_for_function("armour.tank.occupied")
    box = page.locator("#dungeon").bounding_box()
    pose = page.evaluate("""() => {
      window.fired=[];
      const push=armour.shells.push.bind(armour.shells);
      armour.shells.push=shot=>{fired.push({vx:shot.vx,vy:shot.vy});return push(shot)};
      return [armour.tank.x,armour.tank.y,armour.tank.angle];
    }""")
    y = box["y"] + box["height"] * .5
    page.mouse.click(box["x"] + box["width"] * .66, y)
    page.wait_for_function("fired.length===1")
    page.wait_for_function("armour.tank.reload===0")
    page.mouse.click(box["x"] + box["width"] * .34, y, button="right")
    page.wait_for_function("fired.length===2")
    assert page.evaluate("fired[0].vx*fired[1].vx+fired[0].vy*fired[1].vy<0")
    assert page.evaluate("""([x,y,a])=>armour.tank.x===x && armour.tank.y===y &&
      armour.tank.angle===a && !armour.tank.route.length""", pose)
    page.keyboard.down("ArrowUp")
    page.wait_for_function("armour.tank.speed>.8")
    page.keyboard.up("ArrowUp")
    page.wait_for_function("armour.tank.speed===0")
    page.keyboard.down("w")
    page.wait_for_function("armour.tank.speed>.8")
    page.keyboard.up("w")
    assert not errors, errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch()
        exercise(browser.new_page(viewport={"width":1280,"height":820}))
        print("Tank cannon, WASD and arrow movement passed.")
