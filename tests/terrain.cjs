"use strict";
// Exercise streaming without building the city or opening a browser.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const script=fs.readFileSync(path.join(__dirname,"../dist/terrain.js"),"utf8");
const Terrain=vm.runInNewContext(script+"\nTerrain");

// A face may cross many bins. Negative sunlight coordinates, exact bin
// boundaries and long ribbons must still produce precisely one hit.
const boxes=[[-91,-3,260,8],[0,0,12,12],[12,-12,12,0],[5,5,4,4],[24,24,40,40]];
const query=Terrain.index(boxes.flat(),12,12);
for(let y=-25;y<=35;y+=5) for(let x=-100;x<=100;x+=4) {
  const found=[], expected=[];
  query(x,y,x+39,y+23,i=>found.push(i));
  boxes.forEach(([l,t,r,b],i)=>{
    if(l<=r && t<=b && r>=x && b>=y && l<=x+39 && t<=y+23) expected.push(i);
  });
  assert.deepEqual(found.sort(),expected);
}

const {width,height}=Terrain;
let draws=0;
const cells=Terrain.create({columns:15454,rows:6438},tile=>{
  draws++;
  // A stand-in for a painted cell at the origin of each tile.
  tile.ink=[tile.x+1];
  tile.depth=[tile.y];
  return 1;
});
let last;
for(let x=0;x<14500;x+=73) {
  last=x;
  cells.view(x,0,x+500,230);
  cells.warm();
  for(let c=Math.ceil(x/width)*width;c<=x+500;c+=width) {
    assert.equal(cells.ink(c,0),c+1);
    assert.equal(cells.depthAt(c,height),height);
  }
  assert.ok(cells.size<=192);
}
while(cells.pending) cells.warm();
const settled=draws;
for(let i=0;i<100;i++) { cells.view(last,0,last+500,230); cells.warm(); }
assert.equal(draws,settled);
assert.equal(cells.depthAt(0,0),-Infinity);
cells.ensure(0,0,0,0);
assert.equal(cells.ink(0,0),1);
cells.trim(0);
assert.equal(cells.size,0);
assert.equal(cells.pending,0);
console.log("Terrain queries, moving view, idle work, eviction and return passed.");
