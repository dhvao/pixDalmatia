"""Compare deterministic Firefox renders against an earlier project directory."""
import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
START = "  showIdentity();\n  enterArea(Split,Split.start);"
# These hooks live in temporary copies only. Use the same projection, lighting,
# glyphs, actor drawing and canvas outputs as an ordinary game frame.
HOOKS = """
  window.capture=(x,y,z,name)=>{
    if(name) enterArea({Pula,RomanSplit,Zagreb}[name],{x,y});
    Object.assign(player,{x,y}); zoom=z; resize(); setCameraLocked(true); follow(); hurry=true;
    if(area.pieces) while(!scenery.warm(area,1000)) {}
    paint(); paint();
    return canvas.toDataURL();
  };
  const value=new Float32Array(1), bits=new Uint32Array(value.buffer);
  function digest(x,y,x1,y1) {
    ensureBaked(x,y,x1-1,y1-1);
    let glyph=2166136261, colour=glyph, depth=glyph, occupied=0;
    for(let r=y;r<y1;r++) for(let c=x;c<x1;c++) {
      const i=r*world.columns+c;
      const word=still.glyphs ? still.colors[i]<<8 | still.glyphs[i] : still.ink(c,r);
      glyph=Math.imul(glyph^(word&255),16777619);
      colour=Math.imul(colour^(word>>>8),16777619);
      if(word&255) {
        occupied++;
        value[0]=still.glyphs ? still.depth[i] : still.depthAt(c,r);
        depth=Math.imul(depth^bits[0],16777619);
      }
    }
    return [x,y,glyph,colour,depth,occupied];
  }
  window.regions=()=>{
    const out=[];
    for(let y=0;y<world.rows;y+=128) for(let x=0;x<world.columns;x+=160)
      out.push(digest(x,y,Math.min(x+160,world.columns),Math.min(y+128,world.rows)));
    return out;
  };
  window.checkReturn=()=>{
    enterArea(Split,Split.start);
    reset();
    const i=demolition.find('trogirHouse'), rect=objectRect(i);
    const read=()=>digest(rect.c0-16,rect.r0-16,rect.c1+17,rect.r1+17);
    const original=read();
    if(!demolition.collapse(i)) throw Error("Collapse did not start");
    flushDemolition();
    const damaged=read();
    enterArea(Zagreb,Zagreb.squareEntrance);
    enterArea(Split,Split.start);
    const returned=read();
    reset();
    return [original,damaged,returned,read()];
  };
"""
FREEZE = """window.requestAnimationFrame=()=>0;window.requestIdleCallback=()=>0;
let seed=1667;Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)"""


def compare_build(browser, root, full):
    errors, images = [], {}
    with TemporaryDirectory() as directory:
        dist = Path(directory)/"dist"
        shutil.copytree(root/"dist", dist)
        game = dist/"game.js"
        source = game.read_text(encoding="utf-8")
        assert source.count(START) == 1, "Update the game startup marker"
        game.write_text(source.replace(START, HOOKS+START), encoding="utf-8")
        desktop = dict(width=1280, height=800)
        page = browser.new_page(viewport=desktop, reduced_motion="reduce")
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(180000)
        page.add_init_script(FREEZE)
        page.goto((dist/"index.html").as_uri() + "#playtest")

        def capture(label, x, y, zoom=1, area=""):
            data = page.evaluate("p=>capture(...p)", [x, y, zoom, area])
            images[label] = sha256(base64.b64decode(data.split(",")[1])).hexdigest()

        capture("Pjaca", 18.5, 24.5)
        capture("Riva", 38, 46, .5)
        capture("hinterland", -695, -215, .7)
        capture("Trogir old town", -852, -67, .4)
        capture("Čiovo", -740, 25, .4)
        capture("Trogir overview", -852, -67, .2)
        capture("Split harbour overview", 42, 52, .2)
        capture("airport", -606.5, -275.5, .5)
        capture("wide", 106, 14, .2)
        page.set_viewport_size(dict(width=390, height=844))
        capture("mobile", 18.5, 24.5)
        capture("mobile bay", -100, -190, .5)
        page.set_viewport_size(desktop)
        capture("liner", 141, 139, .8)
        capture("liner wide", 148, 135, .3)
        capture("liner stern", 107, 130)
        capture("liner bow", 190, 137, .5)
        capture("water", 59, 88, .4)
        capture("eastern edge", 250, 22, .25)
        capture("western cloud banks", -1082, -303, .3)
        regions = page.evaluate("regions()") if full else []
        assert page.evaluate("demolition.collapse(demolition.find('house'))")
        capture("damage", 18, 9)
        capture("Pula", 104, 121, .65, "Pula")
        capture("Roman Split", 44, 29, .8, "RomanSplit")
        capture("Zagreb", 15, 22, .6, "Zagreb")
        initial, damaged, returned, restored = page.evaluate("checkReturn()")
        assert initial != damaged and damaged == returned and initial == restored, (
            root, "Damage, travel or restart mismatch", initial, damaged, returned, restored)
        page.close()
        assert not errors, errors
        print(root, len(images), "views, travel and restart checked", flush=True)
        return images, regions, damaged


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--full", action="store_true", help="Also hash every cell in Split")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.firefox.launch()
        old, before, original_damage = compare_build(browser, args.reference.resolve(), args.full)
        new, after, damage = compare_build(browser, ROOT, args.full)
        browser.close()
    assert old == new, [name for name in old if old[name] != new[name]]
    assert damage == original_damage, (damage, original_damage)
    assert before == after, (len(before), len(after), [a[:2] for a, b in zip(before, after) if a != b][:10])
    for name, checksum in new.items():
        print(checksum, name)
    print(len(new), "byte-identical canvas PNGs and identical ruin checksums")
    if args.full:
        print(len(after), "matching regions,", sum(r[-1] for r in after), "occupied cells,",
              sha256(json.dumps(after).encode()).hexdigest())
