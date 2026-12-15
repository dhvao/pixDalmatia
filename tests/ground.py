"""The kept ground must match one painted from scratch: after travel, zoom and damage."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ENTRY = (Path(__file__).resolve().parents[1] / "dist/index.html").as_uri()

# Pixels that differ visibly between the remembered picture and the present one.
DIFFER = """()=>{
  const a=window.before.data, b=keptGround.read().data;
  let n=0;
  for(let i=0;i<a.length;i+=4)
    if(Math.abs(a[i]-b[i])>24 || Math.abs(a[i+1]-b[i+1])>24 || Math.abs(a[i+2]-b[i+2])>24) n++;
  return n/(a.length/4);
}"""


# Moving scenery with cloud behind it: the cloud is painted into the ground, so a
# boat out there would seem to fly.
AFLOAT = """()=>{
  const {axisX,axisY}=World, unit=48;
  const at=([x,y,z])=>[(x*axisX-y*axisY)*unit, ((x*axisY+y*axisX)*.61-z*.792)*unit];
  return PulaLife.pieces().flatMap((piece,index)=>{
    const points=[], frames=piece.frames ?? 1;
    for(let f=0;f<frames;f+=Math.max(1,Math.floor(frames/6)))
      for(const face of piece.build(f,frames)) for(const vertex of face.vertices) points.push(at(vertex));
    const us=points.map(p=>p[0]), vs=points.map(p=>p[1]);
    const x=Math.floor(Math.min(...us)), y=Math.floor(Math.min(...vs));
    const w=Math.ceil(Math.max(...us))-x+1, h=Math.ceil(Math.max(...vs))-y+1;
    const canvas=document.createElement("canvas"); canvas.width=w; canvas.height=h;
    const g=canvas.getContext("2d",{willReadFrequently:true});
    g.translate(-x,-y); PulaClouds.bank(g,[0,0],{x,y,w,h});
    const data=g.getImageData(0,0,w,h).data;
    const worst=Math.max(...points.map(([u,v])=>data[(Math.round(v-y)*w+Math.round(u-x))*4+3] || 0));
    return worst>50 ? [{index,x:piece.bounds.x0,y:piece.bounds.y0,cloud:worst}] : [];
  });
}"""


def wait(page, expression, seconds=60):
    page.wait_for_function("()=>" + expression, timeout=seconds * 1000)


def check(page, name):
    page.wait_for_timeout(2000)
    page.evaluate("()=>{ window.before=keptGround.read() }")
    page.evaluate("keptGround.repaint()")
    page.wait_for_timeout(2500)
    share = page.evaluate(DIFFER)
    assert share < .001, (name, share)


def zoom(page, steps):
    page.locator("#dungeon").hover()
    for _ in range(abs(steps)):
        page.mouse.wheel(0, 100 if steps > 0 else -100)
        page.wait_for_timeout(80)


def travel(page, spots):
    for x, y in spots:
        page.evaluate("([x,y])=>pula.place(x,y)", [x, y])
        page.wait_for_timeout(120)


def exercise(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(ENTRY + "?debug")
    wait(page, "!!window.keptGround && !!window.pula")
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("realm.hold()")
    page.evaluate("demolition.hash()")
    travel(page, [(x, 20) for x in range(20, 61, 4)])
    check(page, "Split, travelled in strips")
    zoom(page, 5)
    check(page, "Split, zoomed out")
    for _ in range(3):
        page.locator("#camera-zoom-out").click()
    wait(page, "Math.abs(pula.view.zoom-.2)<.005")
    travel(page, [(x, 24) for x in range(62, 95, 8)])
    check(page, "Split, travelling at 20% zoom")
    zoom(page, -5)
    travel(page, [(95, 24)])
    check(page, "Split, zoomed part way back")
    page.evaluate("()=>{ for(const [x,y] of [[95.4,20],[93.5,21.4],[95.4,18]]) demolition.place(x,y); demolition.detonateAll() }")
    wait(page, "demolition.rubble()>0 && demolition.collapsing()===0", 40)
    check(page, "Split, after a collapse")
    page.evaluate("pula.visit(104,121)")
    wait(page, "pula.area==='Pula'", 120)
    check(page, "Pula")
    assert page.evaluate(AFLOAT) == [], page.evaluate(AFLOAT)
    travel(page, [(x, 168) for x in range(104, 170, 5) if page.evaluate("x=>pula.open(x,168)", x)])
    check(page, "Pula, travelled along the coast and its cloud")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        for name, size in [("desktop", (1280, 820)), ("phone", (390, 844))]:
            page = browser.new_page(viewport={"width": size[0], "height": size[1]})
            exercise(page)
            page.close()
            print(f"{name}: passed", flush=True)
        browser.close()
