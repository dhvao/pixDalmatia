"use strict";

const MapClouds = (() => {
  let layer, brush, clouds;
  const masks=new WeakMap();

  function cloudPattern() {
    const tile=document.createElement("canvas");
    const width=tile.width=480, height=tile.height=300;
    const ctx=tile.getContext("2d",{willReadFrequently:true}), {noise}=World;
    ctx.fillStyle="#b6cbd2";
    ctx.fillRect(0,0,width,height);
    for(let i=0;i<40;i++) {
      const x=width*noise(i,1), y=height*noise(i,2), r=24+92*noise(i,3), squash=.44+.35*noise(i,4);
      for(const dx of [-width,0,width]) for(const dy of [-height,0,height]) {
        const cx=x+dx, cy=y+dy;
        if(cx+r<0 || cx-r>width || cy+r*squash<0 || cy-r*squash>height) continue;
        ctx.save();
        ctx.translate(cx,cy);
        ctx.scale(1,squash);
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

  function edges(setting,fallback) {
    return typeof setting==="number"
      ? {west:setting,north:setting,east:setting,south:setting}
      : {west:setting?.west??fallback,north:setting?.north??fallback,
        east:setting?.east??fallback,south:setting?.south??fallback};
  }

  function ease(value) {
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  }

  // Broad scallops with smaller lobes in between. The outline stays fixed
  // to the terrain while the cloud texture drifts through it.
  function swell(along,phase) {
    return .52+.26*Math.sin(along*.19+phase)+.14*Math.sin(along*.43+phase*2)+.08*Math.cos(along*.81+phase);
  }

  function makeMask(area,feather,margin) {
    const left=area.west-margin.west, top=area.north-margin.north;
    const mask=document.createElement("canvas");
    const width=mask.width=area.width+margin.west+margin.east;
    const height=mask.height=area.height+margin.north+margin.south;
    const g=mask.getContext("2d",{willReadFrequently:true});
    const radius=area.cloudCornerRadius ?? 12;
    const pixels=g.createImageData(width,height);
    const shape=(length,phase)=>Array.from({length},(_,i)=>.44+.68*swell(i,phase));
    const west=shape(height,.3), east=shape(height,2.1);
    const north=shape(width,4.8), south=shape(width,1.9);
    // Most tiles are clear. Work on one scanline, intersect only the banks
    // that reach it and round once, after all overlapping banks are applied.
    const clear=new Float64Array(width);
    for(let y=0;y<height;y++) {
      clear.fill(1);
      const wy=top+y+.5, dy=Math.min(y+.5,height-y-.5);
      for(let x=0;x<width;x++) {
        const side=1-Math.min((x+.5)/(feather.west*west[y]),(width-x-.5)/(feather.east*east[y]));
        const end=1-Math.min((y+.5)/(feather.north*north[x]),(height-y-.5)/(feather.south*south[x]));
        if(side>0 || end>0) clear[x]=1-ease(Math.hypot(Math.max(0,side),Math.max(0,end)));
        const dx=Math.min(x+.5,width-x-.5);
        if(dx<radius && dy<radius) {
          const arc=radius-Math.hypot(radius-dx,radius-dy);
          clear[x]=Math.min(clear[x],ease(arc/2.5));
        }
      }
      for(const {bounds:[l,t,r,b],direction,feather,sideFeather,opacity=1} of area.cloudBanks ?? []) {
        if(wy<t || wy>b) continue;
        const start=direction==="west"?t:l, stop=direction==="west"?b:r;
        const last=Math.min(width-1,Math.floor(r-left-.5));
        for(let x=Math.max(0,Math.ceil(l-left-.5));x<=last;x++) {
          const wx=left+x+.5, across=direction==="west"?wy:wx;
          const depth=direction==="west"?r-wx:b-wy;
          const side=ease(Math.min(across-start,stop-across)/sideFeather);
          const front=ease(depth/(feather*(.95+.85*swell(across,3.8)))-(1-side)*.65);
          clear[x]*=1-opacity*front*side;
        }
      }
      for(let x=0;x<width;x++) pixels.data[(y*width+x)*4+3]=Math.round(clear[x]*255);
    }
    g.putImageData(pixels,0,0);
    g.globalCompositeOperation="destination-out";
    const {noise,axisX,axisY,slope}=World;

    function puff(x,y,rx,ry,angle,opacity) {
      g.save();
      g.translate(x,y);
      // Invert the ground projection so the cloud reads as round on screen.
      g.transform(axisX,-axisY,axisY/slope,axisX/slope,0,0);
      g.rotate(angle);
      g.scale(rx,ry);
      const gradient=g.createRadialGradient(0,0,0,0,0,1);
      for(const [at,density] of [[0,1],[.58,1],[.76,.86],[.89,.36],[1,0]])
        gradient.addColorStop(at,`rgba(0,0,0,${opacity*density})`);
      g.fillStyle=gradient;
      g.fillRect(-1,-1,2,2);
      g.restore();
    }

    // Lay a broken chain of rounded lobes along each edge. Some sit in
    // clusters, while others drift just inside the main cloud bank.
    function patches(start,end,line,spread,seed,side,vertical,opacity) {
      if(spread<=0) return;
      for(let i=0,u=start;u<end;i++) {
        const sample=channel=>noise(i,channel,seed);
        const depth=side*spread*(.38+sample(1)*.82);
        const radius=spread*(.77+sample(2)*.68);
        const angle=(sample(4)-.5)*.9;
        const x=vertical?line+depth:u, y=vertical?u:line+depth;
        puff(x,y,radius,radius*(.88+sample(3)*.25),angle,opacity);
        if(sample(6)>.48) {
          const trail=u+radius*(.38+sample(5)*.55), drift=depth+side*radius*.45;
          puff(vertical?line+drift:trail,vertical?trail:line+drift,
            radius*.57,radius*.54,-angle,opacity*.83);
        }
        u+=spread*(1.05+sample(7)*1.35);
      }
    }

    patches(0,height,0,feather.west,901,1,true,.98);
    patches(0,height,width,feather.east,603,-1,true,.98);
    patches(0,width,0,feather.north,807,1,false,.96);
    patches(0,width,height,feather.south,201,-1,false,.98);
    for(const [x,y,sx,sy] of [[0,0,1,1],[width,0,-1,1],[0,height,1,-1],[width,height,-1,-1]]) {
      puff(x+sx*radius*.34,y+sy*radius*.34,radius*.46,radius*.42,0,.98);
      for(let i=0;i<6;i++) {
        const angle=(i+.5)*Math.PI/12;
        const r=radius*(.22+.11*noise(x+i,y,289));
        const depth=radius*(.76+.17*noise(x,y+i,292));
        const cx=x+sx*(radius-Math.cos(angle)*depth);
        const cy=y+sy*(radius-Math.sin(angle)*depth);
        puff(cx,cy,r,r*.96,angle,.96);
      }
    }
    for(const [index,bank] of (area.cloudBanks ?? []).entries()) {
      const [l,t,r,b]=bank.bounds;
      const vertical=bank.direction==="west";
      const inset=bank.sideFeather*.65;
      const start=(vertical?t-top:l-left)+inset, end=(vertical?b-top:r-left)-inset;
      const line=(vertical?r-left:b-top)-bank.feather*.84;
      patches(start,end,line,bank.feather*.49,983+index,1,vertical,(bank.opacity ?? 1)*.72);
    }
    return mask;
  }

  function draw(ctx,area,viewport,screenPoint,unproject,time) {
    const {width,height,dpr}=viewport;
    const {west,north}=area;
    const feather=edges(area.cloudFeather,area.drawSea?4:2.6), margin=edges(area.cloudMargin,0);
    const corners=[[0,0],[width,0],[width,height],[0,height]].map(([u,v])=>unproject(u,v));
    const radius=area.cloudCornerRadius ?? 12;
    const inside=corners.every(({x,y})=>{
      const dx=Math.min(x-west+margin.west,west+area.width+margin.east-x);
      const dy=Math.min(y-north+margin.north,north+area.height+margin.south-y);
      return dx>=4.1*Math.max(feather.west,feather.east) &&
        dy>=4.1*Math.max(feather.north,feather.south) && (dx>=radius || dy>=radius);
    });
    const bankInView=(area.cloudBanks ?? []).some(({bounds:[left,top,right,bottom],feather})=>
      corners.some(p=>p.x>=left-feather) && corners.some(p=>p.x<=right+feather) &&
      corners.some(p=>p.y>=top-feather) && corners.some(p=>p.y<=bottom+feather));
    if(inside && !bankInView) return;

    let mask=masks.get(area);
    if(!mask) {
      mask=makeMask(area,feather,margin);
      masks.set(area,mask);
    }
    if(!layer) {
      layer=document.createElement("canvas");
      brush=layer.getContext("2d",{willReadFrequently:true});
      clouds=cloudPattern();
    }
    const cols=Math.ceil(width/2), rows=Math.ceil(height/2);
    if(layer.width!==cols || layer.height!==rows) {
      layer.width=cols; layer.height=rows;
    }
    const sx=cols/width, sy=rows/height;
    const [u,v]=screenPoint(west,north,.05);
    const [ux,vx]=screenPoint(west+1,north,.05), [uy,vy]=screenPoint(west,north+1,.05);
    const drift=(u*sx+time*3)%480, lift=(v*sy+time*.8)%300;
    const world=[(ux-u)*sx,(vx-v)*sy,(uy-u)*sx,(vy-v)*sy,u*sx,v*sy];
    paintClouds(brush,cols,rows,drift,lift);
    if(area.cloudBody) {                      // a solid body under the drifting puffs, so a bank hides what lies behind it
      brush.setTransform(1,0,0,1,0,0);
      brush.globalCompositeOperation="destination-over";
      brush.fillStyle=`rgba(226,236,240,${area.cloudBody})`;
      brush.fillRect(0,0,cols,rows);
    }
    brush.setTransform(...world);
    brush.globalCompositeOperation="destination-out";
    brush.imageSmoothingEnabled=true;
    brush.drawImage(mask,-margin.west,-margin.north);

    ctx.save();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.drawImage(layer,0,0,width,height);
    ctx.restore();
  }

  function paintClouds(ctx,cols,rows,drift,lift) {
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalCompositeOperation="source-over";
    ctx.clearRect(0,0,cols,rows);
    ctx.translate(drift,lift);
    ctx.fillStyle=clouds;
    ctx.fillRect(-drift,-lift,cols,rows);
  }

  return {draw};
})();
