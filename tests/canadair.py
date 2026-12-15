"""A woodland fire calls the water bomber: taxi, takeoff, sea scoop, drop, landing, and a cooler fire."""
from playwright.sync_api import sync_playwright
from browser_input import ENTRY, PROBE


def exercise(page):
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(ENTRY)
    page.evaluate(PROBE)
    page.wait_for_function("!!window.hero")
    assert page.evaluate("()=>Canadair.unit.state")=="parked"
    # A mainland fire never calls it.
    page.evaluate("""()=>{const x=18.5,y=24.5;Emergency.report(Split,{x,y,level:3,wide:3,z:.5,fuel:()=>true,spots:[{x,y},{x:x+2,y}]})}""")
    page.wait_for_timeout(9000)
    assert page.evaluate("()=>Canadair.unit.state")=="parked"
    page.evaluate("()=>{Emergency.fires.length=0;Emergency.incidents.length=0}")
    # A woodland fire does.
    page.evaluate("""()=>{const x=-559,y=111;Emergency.report(Split,{x,y,level:3,wide:3,z:.5,wildfire:true,fuel:()=>true,
      spots:[{x,y},{x:x+2,y:y+1},{x:x-2,y},{x:x+1,y:y-2}].map(p=>({...p,kind:"wildfire"}))});window.seen=new Set();
      setInterval(()=>{seen.add(Canadair.unit.state+(Canadair.unit.scooping?":scoop":"")+(Canadair.unit.doors>.5?":drop":""))},50)}""")
    page.wait_for_function("seen.has('taxi') && seen.has('takeoff') && seen.has('fly:scoop') && seen.has('fly:drop')"
                           " && seen.has('rollout') && seen.has('taxiin')",timeout=240000)
    page.wait_for_function("Canadair.unit.state==='parked'",timeout=60000)
    assert page.evaluate("()=>Emergency.fires.reduce((n,f)=>n+Math.max(0,f.heat),0)")<3.5
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.firefox.launch()
        page=browser.new_page(viewport={"width":1280,"height":800})
        exercise(page)
        print("Firefox: water bomber sortie passed",flush=True)
