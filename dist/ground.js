"use strict";

// The still ground, kept ready at the screen's own resolution. Painting it anew
// every frame meant resampling the whole screen several times over. Now it is
// painted once, a margin wider than the view, and each frame copies the part in
// view one pixel for one. As the camera travels only the strips it newly reaches
// are painted. Coordinates here are ground pixels: device pixels counted from the
// picture's own origin at the current zoom. game.js does the painting.
const Ground=(()=>{
  const margin=160;
  function create() {
    const make=()=>{ const canvas=document.createElement("canvas"); return {canvas,g:canvas.getContext("2d",{willReadFrequently:true})}; };
    let front=make(), back=make(), left=0, top=0, key=null, dirty=[], steady=0, shown=null;
    // Forget everything: another area, or the picture changed as a whole.
    function reset() { key=null; dirty=[]; }
    function invalidate(x0,y0,x1,y1) { if(key!==null) dirty.push([x0,y0,x1,y1]); }

    function region(paint,x0,y0,x1,y1) {
      x0=Math.max(x0,left); y0=Math.max(y0,top);
      x1=Math.min(x1,left+front.canvas.width); y1=Math.min(y1,top+front.canvas.height);
      if(x1<=x0 || y1<=y0) return;
      const g=front.g;
      g.save();
      g.beginPath(); g.rect(x0-left,y0-top,x1-x0,y1-y0); g.clip();
      g.clearRect(x0-left,y0-top,x1-x0,y1-y0);
      paint(g,left,top,x0,y0,x1,y1);
      g.restore();
    }

    // `view`: {x,y} the screen's corner in ground pixels, {width,height} of the
    // canvas, and `key`, which changes when the whole picture must be painted anew.
    function draw(ctx,view,paint) {
      const {x,y,width,height}=view;
      const sized=front.canvas.width>=width && front.canvas.height>=height &&
        front.canvas.width<=width+2*margin && front.canvas.height<=height+2*margin;
      if(view.key!==key || !sized) {
        // While the zoom is still moving, paint no more than is seen.
        const edge=steady<8 && key!==null ? 0 : margin;
        for(const side of [front,back]) {
          if(side.canvas.width!==width+2*edge || side.canvas.height!==height+2*edge) {
            side.canvas.width=width+2*edge; side.canvas.height=height+2*edge;
          }
        }
        key=view.key; steady=0; dirty=[];
        left=x-edge; top=y-edge;
        region(paint,left,top,left+front.canvas.width,top+front.canvas.height);
      } else {
        steady++;
        const w=front.canvas.width, h=front.canvas.height;
        const grow=steady===8 && w===width;
        if(grow || x<left || y<top || x+width>left+w || y+height>top+h) {
          const edge=margin, nw=width+2*edge, nh=height+2*edge, nl=x-edge, nt=y-edge;
          if(back.canvas.width!==nw || back.canvas.height!==nh) { back.canvas.width=nw; back.canvas.height=nh; }
          else back.g.clearRect(0,0,nw,nh);
          back.g.drawImage(front.canvas,left-nl,top-nt);
          [front,back]=[back,front];
          const ol=left, ot=top, or=left+w, ob=top+h;
          left=nl; top=nt;
          // Only what the old picture did not already hold.
          region(paint,nl,nt,ol,nt+nh);
          region(paint,or,nt,nl+nw,nt+nh);
          region(paint,Math.max(nl,ol),nt,Math.min(nl+nw,or),ot);
          region(paint,Math.max(nl,ol),ob,Math.min(nl+nw,or),nt+nh);
        }
      }
      for(const [x0,y0,x1,y1] of dirty.splice(0)) region(paint,x0,y0,x1,y1);
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.drawImage(front.canvas,x-left,y-top,width,height,0,0,width,height);
      ctx.restore();
      shown=[x-left,y-top,width,height];
    }
    // Testing only: the pixels the last frame copied.
    const read=()=>shown && front.g.getImageData(...shown);
    return {draw,reset,invalidate,read,margin};
  }
  return {create};
})();
