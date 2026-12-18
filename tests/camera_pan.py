"""Measure a sustained camera drag on a fresh view. Run separately from other browser tests."""
from math import ceil
from pathlib import Path
from statistics import mean
import sys

from playwright.sync_api import sync_playwright

ENTRY = Path(__file__).resolve().parents[1] / "dist/index.html"
# Dispatch input before the game's own frame and sample the work it performs.
PROBE = """() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = callback => raf(time => {
        const drag = window.panSample;
        if (!drag || callback.name !== 'tick') { callback(time); return; }
        drag.x -= 9;
        drag.y -= 4;
        document.querySelector('#dungeon').dispatchEvent(new PointerEvent('pointermove', {
            pointerId:drag.id, pointerType:'mouse', buttons:4, clientX:drag.x, clientY:drag.y, bubbles:true
        }));
        const start = performance.now();
        callback(time);
        drag.frames.push([time, performance.now()-start]);
        if (drag.frames.length === 180) {
            window.panFrames = drag.frames;
            window.panSample = null;
        }
    });
}"""


def measure(browser, entry, zoom):
    page = browser.new_page(viewport={"width":1280, "height":800})
    page.add_init_script("("+PROBE+")()")
    page.goto(entry.as_uri() + "#playtest")
    for _ in range((100-zoom)//10):
        page.locator("#camera-zoom-out").click()
    page.wait_for_function("(zoom)=>Math.abs(pula.view.zoom-zoom/100)<.005",arg=zoom)
    page.mouse.move(640,380)
    page.wait_for_timeout(800)
    page.evaluate("""()=>document.querySelector('#dungeon').addEventListener('pointerdown',
        e=>window.samplePointer=e.pointerId,{once:true})""")
    page.mouse.down(button="middle")
    page.evaluate("window.panSample={x:640,y:380,id:samplePointer,frames:[]}")
    page.wait_for_function("!!window.panFrames",timeout=90000)
    frames = page.evaluate("panFrames")
    page.mouse.up(button="middle")
    page.close()
    gaps = [b[0]-a[0] for a,b in zip(frames,frames[1:])]
    work = sorted(frame[1] for frame in frames)
    p95 = work[ceil(len(work)*.95)-1]
    print(f"{zoom}% zoom   {1000/mean(gaps):.1f} FPS   {p95:.1f} ms p95 game frame   "
          f"{sorted(gaps)[ceil(len(gaps)*.95)-1]:.1f} ms p95 frame interval",flush=True)


if __name__ == "__main__":
    entry = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ENTRY
    with sync_playwright() as playwright:
        browser = playwright.firefox.launch()
        for zoom in (100,40):
            measure(browser,entry,zoom)
        browser.close()
