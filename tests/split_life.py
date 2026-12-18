"""What stirs round Split: cats keep to open ground and run from a blast, dolphins
and shark fins only ever show over the sea, dolphins well away from land and sharks, and reduced motion leaves it still.
Needs Python Playwright and its Firefox build.

Pass a folder to keep screenshots: python3 tests/split_life.py /some/folder
"""
import time

from playwright.sync_api import sync_playwright

from roman_split import hero, open_game, shot

# Ten minutes of the sea and the streets, a quarter of a second apart.
YEAR = """()=>{
  const bad={cat:0,sea:0}, seen={cat:new Set(),dolphin:new Set(),shark:new Set()};
  for(let t=1;t<600;t+=.25) {
    for(const a of SplitLife.actors(t,false)) {
      const tile=Split.tile(Math.floor(a.x),Math.floor(a.y));
      if(a.kind==="cat") { if(!Split.walkable(Math.floor(a.x),Math.floor(a.y))) bad.cat++; }
      else if(tile!=="~") bad.sea++;
      seen[a.kind].add(a.kind==="dolphin"?a.pod.n:a.n);
    }
  }
  const at=SplitLife.fins.map(f=>f.haunt);
  const apart=Math.min(...at.flatMap((a,i)=>at.slice(i+1).map(b=>Math.hypot(a.x-b.x,a.y-b.y))));
  // How near any leap came to land, and to a shark's haunt.
  const where=new Map();
  for(let t=1;t<600;t+=.25) for(const a of SplitLife.actors(t,false))
    if(a.kind==="dolphin") where.set(Math.round(a.x)+","+Math.round(a.y),[a.x,a.y]);
  let shore=20, shark=1e9;
  for(const [x,y] of where.values()) {
    for(let v=-20;v<=20;v++) for(let u=-20;u<=20;u++) {
      const tile=Split.tile(Math.floor(x)+u,Math.floor(y)+v);
      if(tile!=="~" && tile!==" ") shore=Math.min(shore,Math.hypot(u,v));
    }
    for(const h of at) shark=Math.min(shark,Math.hypot(h.x-x,h.y-y));
  }
  return {bad,apart,shore,shark,cats:seen.cat.size,pods:seen.dolphin.size,fins:seen.shark.size,
    haunts:SplitLife.fins.length};
}"""


def lively(browser, errors):
    page = open_game(browser, errors, debug=True, viewport={"width": 1440, "height": 900})
    got = page.evaluate(YEAR)
    assert got["bad"] == {"cat": 0, "sea": 0}, got
    assert got["cats"] >= 25 and got["pods"] >= 60, got
    # Dolphins stay well out to sea, and nowhere near a shark.
    assert got["shore"] >= 10 and got["shark"] >= 38, got
    # Sharks are rare: a handful of places, far from one another.
    assert 3 <= got["fins"] == got["haunts"] <= 8 and got["apart"] >= 80, got
    # The leap nearest the middle of town, seen from over the water.
    pod = page.evaluate("""()=>SplitLife.pods.map((p,n)=>[n,p.x,p.y])
        .sort((a,b)=>Math.hypot(a[1]-60,a[2]-60)-Math.hypot(b[1]-60,b[2]-60))[0]""")
    hero(page, pod[1] + 3, pod[2] + 4)
    page.wait_for_function(f"()=>SplitLife.leapers.some(d=>d.pod.n==={pod[0]} && d.k>.4 && d.k<.6)",
                           timeout=90000, polling=16)
    shot(page, "dolphins")
    # A blast sends the cats near it running.
    spot = page.evaluate("(c=>[c.x,c.y])(SplitLife.cats[0])")
    hero(page, spot[0] + 1.5, spot[1] + 1.5)
    time.sleep(1)
    shot(page, "cat")
    fled = page.evaluate("""()=>{ const c=SplitLife.cats[0]; SplitLife.startle(c.x,c.y);
        return SplitLife.cats.filter(w=>w.fled!==null && w.fled!==undefined).length; }""")
    assert fled >= 1
    page.evaluate("resetTestRun()")
    assert page.evaluate("SplitLife.cats.every(w=>w.fled===null || w.fled===undefined)")
    page.close()


def calm(browser, errors):
    page = open_game(browser, errors, debug=True, reduced_motion="reduce")
    kinds = page.evaluate("()=>[...new Set(SplitLife.actors(123,true).map(a=>a.kind))]")
    assert kinds == ["cat"], kinds
    where = "()=>SplitLife.actors(performance.now()/1000,true).map(a=>[a.x,a.y])"
    first = page.evaluate(where)
    time.sleep(.5)
    assert page.evaluate(where) == first
    page.close()


def main():
    with sync_playwright() as p:
        browser = p.firefox.launch()
        for run in (lively, calm):
            errors = []
            run(browser, errors)
            assert not errors, (run.__name__, errors)
            print(f"{run.__name__}: passed", flush=True)
        browser.close()


if __name__ == "__main__":
    main()
