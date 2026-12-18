"""Measure unmodified Firefox builds. Run by itself, with the earlier project folder as an optional argument."""
import argparse
import json
from math import ceil
from pathlib import Path
from statistics import mean, median
from threading import Event, Thread

from playwright.sync_api import sync_playwright

try:
    import psutil
except ImportError:
    psutil = None

ROOT = Path(__file__).resolve().parents[1]
# Record the enclosing callback and actual game canvas clears separately. A
# refresh callback that skips painting is not a frame presented by the game.
PROBE = """(()=>{
  const raf=requestAnimationFrame.bind(window), clear=CanvasRenderingContext2D.prototype.clearRect;
  let painted=false;
  CanvasRenderingContext2D.prototype.clearRect=function(...args) {
    if(this.canvas.id==='dungeon') painted=true;
    return clear.apply(this,args);
  };
  window.samples=[];
  window.requestAnimationFrame=cb=>raf(time=>{
    if(cb.name!=='tick') { cb(time); return; }
    const d=window.pan;
    if(d && d.n>0) {
      d.x-=9; d.y-=4; d.n--;
      document.querySelector('#dungeon').dispatchEvent(new PointerEvent('pointermove',{
        pointerId:d.id,pointerType:'mouse',buttons:4,clientX:d.x,clientY:d.y,bubbles:true
      }));
    }
    painted=false;
    const start=performance.now();
    cb(time);
    const end=performance.now();
    samples.push([time,end-start,painted,end]);
  });
})()"""


def memory(stop, peaks):
    """Sample the largest local page process of this test, excluding the browser and other users' processes."""
    if not psutil:
        return
    parent = psutil.Process()
    while not stop.wait(.1):
        for child in parent.children(recursive=True):
            try:
                if child.name() in ("file:// Content", "Web Content", "Isolated Web Co"):
                    peaks.append(child.memory_info().rss)
            except psutil.Error:
                pass


def summarize(frames):
    work = [row[1] for row in frames]
    stamps = [row[0] for row in frames if row[2]]
    gaps = [y-x for x, y in zip(stamps, stamps[1:])]

    def p95(values):
        return round(sorted(values)[ceil(.95*len(values))-1], 2)

    return dict(fps=round(1000/mean(gaps), 1), median_ms=round(median(work), 2),
                mean_ms=round(mean(work), 2), p95_ms=p95(work), max_ms=round(max(work), 2),
                p95_paint_interval_ms=p95(gaps), painted=len(stamps))


def run(browser, root, width, height, dpr, seconds):
    page = browser.new_page(viewport=dict(width=width, height=height), device_scale_factor=dpr, has_touch=dpr > 1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(120000)
    page.add_init_script(PROBE)
    stop, peaks = Event(), []
    worker = Thread(target=memory, args=(stop, peaks), daemon=True)
    worker.start()
    try:
        page.goto((root/"dist/index.html").as_uri() + "#playtest")
        page.wait_for_function("samples.some(f=>f[2])")
        first = page.evaluate("samples.find(f=>f[2])[3]")
        page.wait_for_function("samples.length>=211")
        idle = summarize(page.evaluate("samples.slice(31,211)"))
        page.mouse.move(width/2, height/2)
        page.evaluate("""()=>document.querySelector('#dungeon').addEventListener('pointerdown',
            e=>window.pointer=e.pointerId,{once:true})""")
        page.mouse.down(button="middle")
        page.evaluate("""()=>{window.begin=samples.length;window.pan={id:pointer,x:innerWidth/2,y:innerHeight/2,n:180}}""")
        page.wait_for_function("pan.n===0")
        page.mouse.up(button="middle")
        drag = summarize(page.evaluate("samples.slice(begin,begin+180)"))
        page.wait_for_function("ms=>performance.now()>=ms", arg=seconds*1000)
        assert not errors, errors
        return dict(width=width, height=height, dpr=dpr, first_paint_ms=round(first), idle=idle, drag=drag,
                    peak_content_mib=round(max(peaks)/2**20) if peaks else None)
    finally:
        stop.set()
        worker.join()
        page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", nargs="?", type=Path)
    parser.add_argument("--runs", type=int, default=1)
    parser.add_argument("--seconds", type=int, default=35, help="Minimum observation time per page")
    parser.add_argument("--headed", action="store_true")
    args = parser.parse_args()
    builds = [args.reference.resolve(), ROOT] if args.reference else [ROOT]
    with sync_playwright() as pw:
        for repeat in range(args.runs):
            for root in builds[::(-1 if repeat%2 else 1)]:
                for dims in [(1280, 800, 1), (390, 844, 2)]:
                    b = pw.firefox.launch(headless=not args.headed, firefox_user_prefs={"privacy.reduceTimerPrecision": False})
                    data = run(b, root, *dims, args.seconds)
                    print(json.dumps(dict(root=str(root), firefox=b.version, run=repeat+1, **data)), flush=True)
                    b.close()
