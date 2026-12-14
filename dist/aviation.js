"use strict";

const Aviation=(()=>{
  const {departures,departureJet,runway}=Kastela;
  const clamp=(n)=>Math.max(0,Math.min(1,n));
  const smooth=n=>clamp(n)**2*(3-2*clamp(n));
  const taxiStart=.45, taxiEnd=5.0, rollTime=1.58, liftOff=taxiEnd+rollTime, cloudsIn=liftOff+.26;
  const S=Stretch.y;

  function runwayPoint(offset) {
    return {x:runway.x+offset*Math.cos(runway.angle),y:runway.y+offset*Math.sin(runway.angle)};
  }
  // Out of the stand, along the connector, round the hairpin onto the runway,
  // then the roll toward its west end. Drawn as one smooth curve.
  const ROLL_FROM=12.5, toward=runway.angle-Math.PI;
  const taxiPoints=[departureJet,{x:-60+Kastela.shift.x,y:S(-171.75+Kastela.shift.y)},{x:-52+Kastela.shift.x,y:S(-172.6+Kastela.shift.y)},{x:-49.4+Kastela.shift.x,y:S(-177.6+Kastela.shift.y)},{x:-48.5+Kastela.shift.x,y:S(-181+Kastela.shift.y)},
    {x:-47.6+Kastela.shift.x,y:S(-185+Kastela.shift.y)},{x:-46.4+Kastela.shift.x,y:S(-188.2+Kastela.shift.y)},{x:-46.8+Kastela.shift.x,y:S(-190+Kastela.shift.y)},{x:-49+Kastela.shift.x,y:S(-189.6+Kastela.shift.y)},runwayPoint(ROLL_FROM)];
  const taxiRoute=(()=>{
    const P=[taxiPoints[0],...taxiPoints,taxiPoints.at(-1)], dense=[];
    for(let i=1;i<P.length-2;i++) for(let k=0;k<12;k++) {
      const t=k/12, t2=t*t, t3=t2*t;
      const f=(a,b,c,d)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
      dense.push({x:f(P[i-1].x,P[i].x,P[i+1].x,P[i+2].x),y:f(P[i-1].y,P[i].y,P[i+1].y,P[i+2].y)});
    }
    dense.push(taxiPoints.at(-1));
    const sum=[0];
    for(let i=1;i<dense.length;i++) sum.push(sum[i-1]+Math.hypot(dense[i].x-dense[i-1].x,dense[i].y-dense[i-1].y));
    return {dense,sum,length:sum.at(-1)};
  })();
  function onRoute(s) {
    const {dense,sum}=taxiRoute;
    let i=1; while(i<sum.length-1 && sum[i]<s) i++;
    const t=clamp((s-sum[i-1])/Math.max(.001,sum[i]-sum[i-1]));
    const a=dense[i-1], b=dense[i], far=dense[Math.min(dense.length-1,i+3)];
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(far.y-a.y,far.x-a.x)};
  }
  const turn=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;

  function pose(time) {
    if(time<taxiEnd) {
      if(time<=taxiStart) return {...departureJet,pitch:0};
      // Eases off the stand, and arrives at the runway already rolling.
      const T=taxiEnd-taxiStart, u=(time-taxiStart)/T, v1=2.8;
      const s=taxiRoute.length*(-2*u**3+3*u**2)+v1*T*(u**3-u**2);
      const p=onRoute(Math.max(0,s));
      // The nose comes round gently from the way the aircraft was parked.
      return {x:p.x,y:p.y,angle:turn(departureJet.angle,p.angle,smooth(s/7)),z:0,pitch:0};
    }
    const t=time-taxiEnd, roll=Math.min(t,rollTime), climb=Math.max(0,t-rollTime);
    const delta=2.8*roll+12.4*roll*roll+41.9*climb;
    const rotate=smooth((t-(rollTime-.7))/.7)*.1+Math.atan2(3+8*climb,42)*smooth(climb/.7);
    return {...runwayPoint(ROLL_FROM-delta),angle:toward,z:climb*(3+climb*4),pitch:Math.min(.34,rotate)};
  }

  function trip(outbound,reduced) {
    const animate=outbound && !reduced;
    const handoff=animate?cloudsIn+1.11:reduced?.38:1.05;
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
