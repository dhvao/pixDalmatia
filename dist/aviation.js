"use strict";

const Aviation=(()=>{
  const {departures,departureJet,runway}=Kastela;
  const clamp=(n)=>Math.max(0,Math.min(1,n));
  const smooth=n=>clamp(n)**2*(3-2*clamp(n));
  const taxiEnd=2.67, liftOff=4.25, cloudsIn=4.51;

  function runwayPoint(offset) {
    return {x:runway.x+offset*Math.cos(runway.angle),y:runway.y+offset*Math.sin(runway.angle)};
  }
  const taxiStops=[
    {...departureJet,time:.45},
    {x:-60,y:Stretch.y(-171.75),angle:-.82,time:1.10},
    {x:-52,y:Stretch.y(-172.15),angle:-.08,time:1.58},
    {...runwayPoint(18),angle:runway.angle-Math.PI,time:taxiEnd}
  ];

  function pose(time) {
    if(time<taxiEnd) {
      const next=taxiStops.findIndex(stop=>stop.time>time);
      if(next===0) return {...departureJet};
      const from=taxiStops[next-1], to=taxiStops[next];
      const t=smooth((time-from.time)/(to.time-from.time));
      return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,
        angle:from.angle+(to.angle-from.angle)*t,z:0};
    }
    const t=time-taxiEnd, rollTime=liftOff-taxiEnd;
    const roll=Math.min(t,rollTime), climb=Math.max(0,t-rollTime);
    const delta=2.8*roll+12.4*roll*roll+41.9*climb;
    return {...runwayPoint(18-delta),angle:runway.angle-Math.PI,z:climb*(3+climb*4)};
  }

  function trip(outbound,reduced) {
    const animate=outbound && !reduced;
    const handoff=animate?5.62:reduced?.38:1.05;
    return {outbound,animate,elapsed:0,swapped:false,handoff,
      coverFrom:animate?cloudsIn:0,duration:handoff+(reduced?.36:.85)};
  }

  function cover({elapsed,handoff,coverFrom,duration}) {
    return smooth(Math.min((elapsed-coverFrom)/(handoff-coverFrom-.12),
      (duration-elapsed)/(duration-handoff)));
  }

  function title({outbound,animate,elapsed,swapped}) {
    if(swapped) return outbound?"Arrived in Zagreb · Kaptol":"Arrived in Split · SPU";
    if(!outbound) return "ZAG → SPU · Returning to Split";
    if(!animate || elapsed>=cloudsIn) return "SPU → ZAG · Above the clouds";
    if(elapsed>=taxiEnd) return "SPU → ZAG · Taking off";
    return "SPU → ZAG · Boarding and taxiing";
  }

  function clouds(ctx,width,height,flight) {
    const opacity=cover(flight);
    if(!opacity) return;
    ctx.save();
    ctx.globalAlpha=opacity;
    ctx.fillStyle="#b7d2d9";
    ctx.fillRect(0,0,width,height);
    const drift=flight.animate?(flight.elapsed-cloudsIn)*width*.24:0;
    for(let i=0;i<13;i++) {
      const x=(i*.381*width+drift+width*.4)%(width*1.4)-width*.2;
      const y=height*(.11+World.noise(i,7)*.83);
      const radius=Math.max(width*.13,height*.16)*(1.1+World.noise(i,3));
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,.61);
      const wisp=ctx.createRadialGradient(0,0,radius*.18,0,0,radius);
      wisp.addColorStop(0,"#fffdf3");
      wisp.addColorStop(.60,"#e8f0ec");
      wisp.addColorStop(1,"#e7f1ef00");
      ctx.fillStyle=wisp;
      ctx.fillRect(-radius,-radius,2*radius,2*radius);
      ctx.restore();
    }
    ctx.restore();
  }
  return {departures,departureJet,pose,trip,cover,clouds,title};
})();
