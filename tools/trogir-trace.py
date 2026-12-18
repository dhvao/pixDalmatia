#!/usr/bin/env python3
"""Trace a satellite view of Trogir into dist/trogir-plan.js.

usage: python3 tools/trogir-trace.py SCREENSHOT.png

The screenshot (Google Maps satellite, rotated so the Riva is not level) is
straightened by 13.5 degrees, cut into 10 px tiles, and every tile is given one
character: ~ water, R terracotta roof, g trees or grass, A asphalt, d bare earth,
p other paving or pale roofs. u runs east and v south, in tiles, with the
origin 290,420 px into the straightened image. The map screen furniture (left
panel, chips, controls) is cropped away first. The output is plain data, read by
dist/trogir.js, which turns it into land, water, lots and roads.
"""
import sys, json
import numpy as np
from PIL import Image

src = sys.argv[1]
T, OX, OY = 10, 290, 420
U0, U1, V0, V1 = -14, 152, -30, 100

im = Image.open(src).convert("RGB").crop((497, 110, 2560, 1440))
rot = im.rotate(-13.5, resample=Image.BILINEAR, expand=True, fillcolor=(255, 0, 255))
a = np.asarray(rot).astype(int)
H, W, _ = a.shape
R, G, B = a[..., 0], a[..., 1], a[..., 2]
mx, mn = a.max(2), a.min(2)
sat = (mx - mn) / np.maximum(mx, 1)
water = (B > R + 18) & (G > R + 8) & (B >= G - 25)
roof = (R - G > 34) & ((G - B) < 24) & (R > 105) & ~water
veg = (G > R + 3) & (G > B + 3) & ~water & ~roof
fill = (R > 240) & (B > 240) & (G < 30)
asphalt = (mx - mn < 26) & (mx > 55) & (mx < 138) & ~water & ~roof & ~veg & ~fill
dirt = (R > G) & (G > B + 22) & (sat > .16) & (mx > 140) & ~water & ~roof & ~veg & ~fill

rows = []
for v in range(V0, V1):
    row = ""
    for u in range(U0, U1):
        x0, y0 = OX + u * T, OY + v * T
        if x0 < 0 or y0 < 0 or x0 + T > W or y0 + T > H:
            row += "?"
            continue
        sl = (slice(y0, y0 + T), slice(x0, x0 + T))
        n = T * T
        f = fill[sl].sum() / n
        if f > .3: row += "?"; continue
        w = water[sl].sum() / n; r = roof[sl].sum() / n; g = veg[sl].sum() / n
        s = asphalt[sl].sum() / n; d = dirt[sl].sum() / n
        if w > .5: row += "~"
        elif r > .28: row += "R"
        elif g > .42: row += "g"
        elif s > .5: row += "A"
        elif d > .45: row += "d"
        else: row += "p"
    rows.append(row)

grid = [list(r) for r in rows]
hh, ww = len(grid), len(grid[0])
def at(i, j, default="?"):
    return grid[i][j] if 0 <= i < hh and 0 <= j < ww else default
# water: a lone speck is a boat or a pier post; a lone gap in the sea is foam
for _ in range(2):
    nxt = [r[:] for r in grid]
    for i in range(hh):
        for j in range(ww):
            nb = [at(i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
            wn = nb.count("~")
            if grid[i][j] != "~" and grid[i][j] != "?" and wn >= 6: nxt[i][j] = "~"
            elif grid[i][j] == "~" and wn <= 2: nxt[i][j] = "p"
    grid = nxt
# connected-component clean-up: puddles on land and boats or piers in the sea
def components(match):
    seen = [[False] * ww for _ in range(hh)]
    out = []
    for i in range(hh):
        for j in range(ww):
            if seen[i][j] or not match(grid[i][j]): continue
            stack, comp = [(i, j)], []
            seen[i][j] = True
            while stack:
                a, b = stack.pop(); comp.append((a, b))
                for da, db in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    x, y = a + da, b + db
                    if 0 <= x < hh and 0 <= y < ww and not seen[x][y] and match(grid[x][y]):
                        seen[x][y] = True; stack.append((x, y))
            out.append(comp)
    return out
for comp in components(lambda c: c == "~"):
    if len(comp) < 60:
        for a, b in comp: grid[a][b] = "p"
for comp in components(lambda c: c not in "~?"):
    if len(comp) < 14:
        for a, b in comp: grid[a][b] = "~"
# roofs: a single stray tile is a chimney or a label
nxt = [r[:] for r in grid]
for i in range(hh):
    for j in range(ww):
        if grid[i][j] == "R":
            n4 = sum(at(i + a, j + b) == "R" for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if n4 == 0: nxt[i][j] = "p"
grid = nxt
rows = ["".join(r) for r in grid]

out = "\"use strict\";\n\n// Traced from satellite imagery by tools/trogir-trace.py. One character per tile,\n// rows from v=%d, columns from u=%d (u east, v south).\n// ~ water  R terracotta roof  g trees or grass  A asphalt  d bare earth  p other paving  ? outside the picture\n" % (V0, U0)
out += "const TrogirPlan={u0:%d,v0:%d,rows:[\n" % (U0, V0)
out += ",\n".join(json.dumps(r) for r in rows)
out += "\n]};\n"
open("dist/trogir-plan.js", "w").write(out)
print(len(rows), len(rows[0]), sum(r.count("R") for r in rows), "roof tiles")
