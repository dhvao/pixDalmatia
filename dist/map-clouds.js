"use strict";

const MapClouds = (() => {
  let layer, brush, clouds;

  function cloudPattern() {
    const tile=document.createElement("canvas");
    const width=tile.width=480, height=tile.height=300;
    const ctx=tile.getContext("2d"), {noise}=World;
    ctx.fillStyle="#b6cbd2";
    ctx.fillRect(0,0,width,height);
    for(let i=0;i<32;i++) {
      const x=width*noise(i,1), y=height*noise(i,2), r=32+84*noise(i,3);
      for(const dx of [-width,0,width]) for(const dy of [-height,0,height]) {
        const cx=x+dx, cy=y+dy;
        if(cx+r<0 || cx-r>width || cy+r*.56<0 || cy-r*.56>height) continue;
        ctx.save();
        ctx.translate(cx,cy);
        ctx.scale(1,.56);
        const mist=ctx.createRadialGradient(0,0,r*.12,0,0,r);
        mist.addColorStop(0,i%4===0?"#9eb7c680":"#fffdf2cf");
        mist.addColorStop(.51,i%4===0?"#a7bfcc50":"#ecf1eeb8");
        mist.addColorStop(1,"#edf2ef00");
        ctx.fillStyle=mist;
        ctx.fillRect(-r,-r,r*2,r*2);
        ctx.restore();
      }
    }
    return brush.createPattern(tile,"repeat");
  }

  function draw(ctx,area,viewport,screenPoint,unproject,time) {
    const {width,height,dpr}=viewport;
    const {west,north}=area, east=west+area.width, south=north+area.height;
    const feather=area.drawSea?4:2.6;
    const inside=[[0,0],[width,0],[width,height],[0,height]].every(([u,v])=>{
      const {x,y}=unproject(u,v);
      return x>=west+feather && x<=east-feather && y>=north+feather && y<=south-feather;
    });
    if(inside) return;

    if(!layer) {
      layer=document.createElement("canvas");
      brush=layer.getContext("2d");
      clouds=cloudPattern();
    }
    const cols=Math.ceil(width/2), rows=Math.ceil(height/2);
    if(layer.width!==cols || layer.height!==rows) {
      layer.width=cols; layer.height=rows;
    }
    const sx=cols/width, sy=rows/height;
    const [u,v]=screenPoint(west,north,.05);
    const [ux,vx]=screenPoint(west+1,north,.05), [uy,vy]=screenPoint(west,north+1,.05);
    brush.setTransform(1,0,0,1,0,0);
    brush.globalCompositeOperation="source-over";
    brush.clearRect(0,0,cols,rows);
    const drift=(u*sx+time*3)%480, lift=(v*sy+time*.8)%300;
    brush.translate(drift,lift);
    brush.fillStyle=clouds;
    brush.fillRect(-drift,-lift,cols,rows);

    brush.setTransform((ux-u)*sx,(vx-v)*sy,(uy-u)*sx,(vy-v)*sy,u*sx,v*sy);
    brush.globalCompositeOperation="destination-out";
    const w=area.width, h=area.height;
    function fade(x,y,width,height,endX,endY) {
      const edge=brush.createLinearGradient(x,y,endX,endY);
      edge.addColorStop(0,"#0000");
      edge.addColorStop(1,"#000");
      brush.fillStyle=edge;
      brush.fillRect(Math.min(x,endX),Math.min(y,endY),width,height);
    }
    // Leave a cloud layer outside the finite ground and feather it toward the interior.
    const blend=.12;
    brush.fillStyle="#000";
    brush.fillRect(feather-blend,feather-blend,w-2*(feather-blend),h-2*(feather-blend));
    fade(0,feather,feather,h-2*feather,feather,feather);
    fade(w,feather,feather,h-2*feather,w-feather,feather);
    fade(feather,0,w-2*feather,feather,feather,feather);
    fade(feather,h,w-2*feather,feather,feather,h-feather);
    for(const left of [0,w-feather]) for(const top of [0,h-feather]) {
      const x=left===0?feather:left, y=top===0?feather:top;
      const corner=brush.createRadialGradient(x,y,0,x,y,feather);
      corner.addColorStop(0,"#000");
      corner.addColorStop(1,"#0000");
      brush.fillStyle=corner;
      brush.fillRect(left,top,feather,feather);
    }

    ctx.save();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=area.drawSea ? .91 : .98;
    ctx.drawImage(layer,0,0,width,height);
    ctx.restore();
  }
  return {draw};
})();
