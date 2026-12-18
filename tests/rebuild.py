"""One of every kind of object is brought down and must come back whole.

For each object type in Split one instance is wrecked, the town is run on by
hand until its rebuilding site closes, and the picture is checked: standing
again, no broken piece or rubble left behind, no page errors. Long: allow half
an hour. `python3 tests/rebuild.py trogirHouse poljud` checks only those types;
`--first N` and `--step N` split the list for a shorter run.
"""
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
BATCH = 6
LIMIT = 1500  # simulated seconds a batch may take


def main():
    args = sys.argv[1:]
    first = step = None
    if "--first" in args:
        i = args.index("--first"); first = int(args[i + 1]); del args[i:i + 2]
    if "--step" in args:
        i = args.index("--step"); step = int(args[i + 1]); del args[i:i + 2]
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 900, "height": 600})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((ROOT / "dist/index.html").as_uri() + "?debug#playtest", wait_until="load")
        page.wait_for_function("Boolean(window.rebuilding && window.demolition)", timeout=90000)
        page.wait_for_timeout(1500)
        page.evaluate("()=>{rebuilding.hold(true); Construction.TIMES.wait=[3,6]; Construction.TIMES.little=[2,4]}")
        # One of each type, preferably a middling one of its kind.
        picks = page.evaluate("""()=>{const by={}; Split.objects.forEach((o,i)=>(by[o.type]??=[]).push(i));
          return Object.entries(by).map(([type,list])=>({type,index:list[Math.floor(list.length/2)],kind:rebuilding.kindOf(list[list.length>>1])}))
            .filter(p=>p.kind && p.kind!=="none" && !p.type.startsWith("karepovac")).sort((a,b)=>a.type<b.type?-1:1)}""")
        if args:
            picks = [c for c in picks if c["type"] in args]
        if step:
            picks = picks[::step]
        if first:
            picks = picks[:first]
        print(len(picks), "types", flush=True)
        failures, unbreakable, done = [], [], 0
        started = time.time()
        for start in range(0, len(picks), BATCH):
            batch = []
            for c in picks[start:start + BATCH]:
                if page.evaluate("i=>rebuilding.wreck(i)", c["index"]):
                    batch.append(c)
                else:
                    unbreakable.append(c["type"])
            spent = 0
            open_ = batch
            while open_ and spent < LIMIT:
                page.evaluate("()=>rebuilding.advance(20,.1)")
                spent += 20
                states = page.evaluate("l=>l.map(c=>rebuilding.state(c.index))", open_)
                open_ = [c for c, s in zip(open_, states) if s["site"] or s["status"] != "standing"]
            # A moment for the last repaint.
            page.evaluate("()=>rebuilding.advance(2,.1)")
            for c in batch:
                s = page.evaluate("i=>rebuilding.state(i)", c["index"])
                if s["site"] or s["status"] != "standing" or s["pieces"] or s["extras"]:
                    failures.append((c["type"], c["kind"], c["index"], s))
                    print("FAIL", c["type"], c["kind"], c["index"], s, flush=True)
            done += len(batch)
            print(f"{done} checked, {len(failures)} bad, {spent}s simulated, {int(time.time() - started)}s", flush=True)
            if errors:
                print("page errors after", [c["type"] for c in batch], errors[:3])
                break
        browser.close()
    print("never fell:", " ".join(unbreakable))
    assert not errors, errors[:5]
    assert not failures, failures
    print(f"Rebuilding passed for {done} object types.")


if __name__ == "__main__":
    main()
