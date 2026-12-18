"""Rebuilding crews never stall, and every crane load lands in a truck or a skip.

Big buildings in different parts of the map are wrecked, with the parked 4×4
left standing on the first site and the player watching nearby. The town is run
on by hand, a second at a time, and each crew is watched:

- no crew may go 30 simulated seconds with nothing about it changing (outside
  the building phase, where only the site's progress moves);
- every grab the crane lets go must be over the bed of a working truck or over
  a skip, within the jib's reach;
- every site must be standing again within the time allowed.

`python3 tests/crews.py --sites 8` checks more sites (default 4). Allow about
five minutes per four sites.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[1:]
SITES = int(args[args.index("--sites") + 1]) if "--sites" in args else 4
LIMIT = 1200
FREEZE = 30

PICK = """(n)=>{
  const out=[];
  Split.objects.forEach((o,i)=>{
    if(o.helper || o.w*o.d<80 || o.w*o.d>900 || o.type.startsWith("karepovac")) return;
    const kind=rebuilding.kindOf(i);
    if(!kind || ["none","tree","prop","light","sink","topple","repair"].includes(kind)) return;
    out.push({index:i,type:o.type,x:o.x,y:o.y,o:{x:o.x,y:o.y,w:o.w,d:o.d}});
  });
  // Spread over the map, in a fixed order.
  const chosen=[];
  for(let k=0;k<out.length && chosen.length<n;k++) {
    const c=out[(k*7919)%out.length];
    if(chosen.every(d=>Math.hypot(d.x-c.x,d.y-c.y)>40)) chosen.push(c);
  }
  return chosen;
}"""

SNAP = """()=>{
  const r=v=>v==null?null:Math.round(v*100)/100;
  window.crewDrops ??= {good:0,bad:[]};
  return Construction.crews.map(c=>{
    const j=c.job;
    if(j?.grabs && Number.isFinite(j.clock)) {
      for(const g of j.grabs) if(g.t+1.6>(c.seen ?? 0) && g.t+1.6<=j.clock) {
        const t=c.truck, bed={x:t.x-Math.cos(t.angle)*.62,y:t.y-Math.sin(t.angle)*.62};
        const into=g.drop?.skip ?? (t.state==="working"?bed:null);
        const ok=into && Math.hypot(into.x-g.mast.x,into.y-g.mast.y)<=Construction.JIB-.5 &&
          (!g.drop?.skip || (j.skips ?? []).includes(g.drop.skip));
        if(ok) crewDrops.good++; else crewDrops.bad.push({crew:c.n,site:j.sites[0].index,truck:t.state});
      }
      c.seen=j.clock;
    } else c.seen=0;
    return {n:c.n,phase:j?.phase ?? null,k:j?.k ?? null,loose:j?.loose?.length ?? null,erecting:Boolean(j?.erecting),
      sites:j?j.sites.map(s=>r(s.t)):[],
      v:[c.excavator,c.truck,c.lorry].filter(Boolean).map(v=>[v.state,r(v.x),r(v.y),r(v.angle),v.script?.length ?? 0,
        v.script?.[0]?.op ?? "",v.way?v.way.length:-1,r(v.arm?.yaw)])};
  });
}"""


def same(a, b):
    return (a["phase"], a["k"], a["loose"], a["erecting"], a["sites"], a["v"]) == \
           (b["phase"], b["k"], b["loose"], b["erecting"], b["sites"], b["v"])


def main():
    with sync_playwright() as p:
        browser = p.firefox.launch()
        page = browser.new_page(viewport={"width": 900, "height": 600})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((ROOT / "dist/index.html").as_uri() + "?debug#playtest", wait_until="load")
        page.wait_for_function("Boolean(window.rebuilding && window.demolition)", timeout=120000)
        page.wait_for_timeout(1500)
        page.evaluate("""()=>{rebuilding.hold(true); Construction.TIMES.wait=[3,6]; Construction.TIMES.little=[2,4];
          const model=Traffic.model; Traffic.model=(v,...r)=>{ if(v.drivable && v.vehicle==='rover') window.rover=v; return model(v,...r); };
          rebuilding.view(24.5,-15.3,1.5); rebuilding.paint();}""")
        page.wait_for_function("!!window.rover")
        picks = page.evaluate(PICK, SITES)
        assert len(picks) == SITES, picks
        frozen, unfinished = [], []
        for start in range(0, len(picks), 4):
            batch = [c for c in picks[start:start + 4] if page.evaluate("i=>rebuilding.wreck(i)", c["index"])]
            o = batch[0]["o"]
            # The 4×4 left on the first wreck, and the player watching from beside it.
            page.evaluate("""o=>{Object.assign(rover,{x:o.x-.4,y:o.y+o.d/2,angle:Math.PI/2,speed:0,route:[]});
              pula.place(o.x-7,o.y+o.d/2);}""", o)
            last, still, spent, open_ = {}, {}, 0, batch
            while open_ and spent < LIMIT:
                page.evaluate("()=>rebuilding.advance(1,.05)")
                spent += 1
                for c in page.evaluate(SNAP):
                    if not c["phase"]:
                        last.pop(c["n"], None); still.pop(c["n"], None)
                        continue
                    prev = last.get(c["n"])
                    still[c["n"]] = still.get(c["n"], 0) + 1 if prev and c["phase"] != "build" and same(prev, c) else 0
                    if still[c["n"]] == FREEZE:
                        frozen.append((spent, c))
                    last[c["n"]] = c
                states = page.evaluate("l=>l.map(c=>rebuilding.state(c.index))", open_)
                open_ = [c for c, s in zip(open_, states) if s["site"] or s["status"] != "standing"]
            unfinished += [(c["type"], c["index"]) for c in open_]
            page.evaluate("()=>rebuilding.advance(60,.05)")
        drops = page.evaluate("()=>window.crewDrops ?? {good:0,bad:[]}")
        browser.close()
    assert not errors, errors[:5]
    assert not frozen, frozen[:3]
    assert not unfinished, unfinished
    assert not drops["bad"], drops["bad"][:5]
    print(f"Rebuilding crews passed: {SITES} sites rebuilt, no stalls, {drops['good']} crane loads into a truck or skip.")


if __name__ == "__main__":
    main()
