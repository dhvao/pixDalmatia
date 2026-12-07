"use strict";

const CityLife=(()=>{
  // Each group goes out and back along public lanes, with time to stop at both ends.
  const walks=[
    {stops:[[15,24],[21,24],[20,28]],people:3,style:"shopper"},
    {stops:[[8,7],[10,10],[10,16],[13,17]],people:2,style:"shopper"},
    {stops:[[3,32],[4,36],[4,46],[7,48]],people:3,style:"shopper"},
    {stops:[[-4,43],[-8,40],[-8,36],[-8,31]],people:2,style:"resident"},
    {stops:[[17,37],[19,41],[17,46],[13,50]],people:2,style:"resident"},
    {stops:[[29,24],[35,24],[44,24],[44,31]],people:2,style:"visitor"},
    {stops:[[45,15],[45,10],[50,7],[56,6]],people:2,style:"visitor"},
    {stops:[[69,24],[73,27],[74,33],[78,38]],people:3,style:"shopper"},
    {stops:[[28,50],[32,48],[39,50],[43,50]],people:3,style:"visitor"},
    {stops:[[54,50],[61,51],[69,50],[79,50]],people:3,style:"visitor"},
    {stops:[[-11,48],[-8,51],[-2,51],[3,51]],people:2,style:"fisher"},
    {stops:[[-22,53],[-21,58],[-17,56],[-17,60]],people:2,style:"fisher"},
    {stops:[[-34,38],[-29,41],[-26,42],[-23,45]],people:2,style:"visitor"},
    {stops:[[-60,-10],[-56,-9],[-52,-7]],people:2,style:"runner"},
    {stops:[[-53,9],[-48,9],[-45,9]],people:2,style:"runner"},
    {stops:[[-8,-22],[0,-22],[4,-22]],people:2,style:"resident"},
    {stops:[[7,-4],[10,-4],[14,-4]],people:2,style:"visitor"},
    {stops:[[9,-38],[9,-47],[12,-48]],people:2,style:"runner"},
    {stops:[[33,-76],[37,-76],[39,-73]],people:2,style:"runner"},
    {stops:[[76,-75],[82,-73],[87,-72]],people:2,style:"shopper"},
    {stops:[[115,-96],[121,-97],[130,-96]],people:2,style:"student"},
    {stops:[[66,-26],[67,-20],[70,-15]],people:2,style:"resident"},
    {stops:[[89,-16],[91,-18],[94,-19]],people:2,style:"visitor"},
    {stops:[[85,59],[85,63],[83,73]],people:3,style:"visitor"},
    {stops:[[101,12],[104,22],[106,30]],people:2,style:"resident"},
    {stops:[[136,13],[137,24],[137,39]],people:2,style:"resident"},
    {stops:[[111,64],[118,64],[125,65]],people:2,style:"fisher"},
    {stops:[[176,34],[181,33],[185,35]],people:2,style:"shopper"},
    {stops:[[160,57],[163,59],[169,60],[174,61]],people:3,style:"swimmer"},
    {stops:[[178,61],[182,62],[187,64],[191,63]],people:2,style:"runner"},
    {stops:[[193,63],[198,62],[205,66],[210,72]],people:3,style:"swimmer"},
    {stops:[[218,67],[225,64],[230,67],[236,70]],people:2,style:"runner"},
    {stops:[[235,70],[241,71],[247,72],[258,72]],people:4,style:"swimmer"},
    {stops:[[211,-23],[215,-24],[219,-20]],people:3,style:"student"},
    {stops:[[215,20],[215,27],[216,33],[215,42]],people:4,style:"student"},
    {stops:[[238,25],[245,28],[248,33],[246,39]],people:2,style:"resident"},
    {stops:[[136,-124],[135,-122],[133,-119],[130,-117]],people:2,style:"visitor"},
    {stops:[[109,-129],[101,-129],[95,-130]],people:2,style:"resident"},
    {stops:[[84,-134],[80,-134],[81,-128],[82,-125]],people:2,style:"fisher"},
    {stops:[[65,-137],[61,-137],[56,-138]],people:2,style:"fisher"},
    {stops:[[46,-140],[42,-140],[37,-140],[35,-142]],people:3,style:"visitor"},
    {stops:[[28,-142],[23,-142],[19,-142]],people:2,style:"shopper"},
    {stops:[[7,-138],[4,-138],[-1,-139],[-6,-140]],people:2,style:"resident"},
    {stops:[[-11,-139],[-15,-139],[-21,-141]],people:2,style:"fisher"},
    {stops:[[-63,-149],[-54,-150],[-49,-149],[-42,-147]],people:4,style:"visitor"},
    {stops:[[-46,-139],[-50,-140],[-56,-140]],people:2,style:"visitor"},
    {stops:[[-34,107],[-33,109],[-30,111],[-26,113]],people:3,style:"visitor"}
  ];
  const speeds={shopper:1.05,resident:1.17,visitor:1.04,fisher:.92,runner:2.14,student:1.21,swimmer:1.17};
  const material=color=>({color,texture:"fine",sculpture:true});
  const tops=[[180,77,63],[228,179,90],[83,144,130],[104,127,186],[192,121,163],[225,219,191],[67,114,160]].map(material);
  const pants=[[51,63,77],[79,105,119],[148,113,81],[85,91,84]].map(material);
  const skins=[[222,170,136],[174,122,91],[114,80,60],[226,187,148]].map(material);
  const hairs=[[67,47,38],[98,74,55],[174,154,119],[44,47,49]].map(material);
  const bag=material([187,153,99]), sole=material([42,44,41]), paper=material([239,222,170]);

  function nearest(area,[x,y]) {
    const stand=area.standingPoint({x:x+.5,y:y+.5});
    if(stand && area.tile(x,y)!=="r") return stand;
    for(let r=1;r<=2;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) {
      if(Math.max(Math.abs(dx),Math.abs(dy))!==r || area.tile(x+dx,y+dy)==="r") continue;
      const point=area.standingPoint({x:x+dx+.5,y:y+dy+.5});
      if(point) return point;
    }
    return stand;
  }

  function create(area) {
    const routes=[];
    for(const [index,{stops,people,style}] of walks.entries()) {
      const waypoints=stops.map(p=>nearest(area,p));
      if(waypoints.some(p=>!p)) continue;
      const legs=[], speed=speeds[style];
      let time=0, cursor=waypoints[0], heading=0;
      function add(next,seconds,moving) {
        if(seconds<=0) return;
        if(moving) heading=Math.atan2(cursor.x-next.x,next.y-cursor.y);
        legs.push({from:cursor,to:next,start:time,end:time+seconds,heading,moving});
        cursor=next;
        time+=seconds;
      }
      for (const stop of [...waypoints.slice(1),...waypoints.slice(0,-1).reverse()]) {
        const path=area.canTravel(cursor,stop)?[stop]:area.route(cursor,Math.floor(stop.x),Math.floor(stop.y));
        if(!path) continue;
        for(const point of path) add(point,Math.hypot(point.x-cursor.x,point.y-cursor.y)/speed,true);
        add(cursor,style==="runner"?.35:1.18,false);
      }
      if(legs.length && Math.hypot(cursor.x-waypoints[0].x,cursor.y-waypoints[0].y)<.01)
        routes.push({legs,time,people,style,speed,index});
    }
    function at(now) {
      const walkers=[];
      for(const {legs,time,people,style,speed,index} of routes) for(let i=0;i<people;i++) {
        const seed=index*7+i, offset=World.noise(index,8)*time;
        const clock=(now+offset+time*i/people)%time;
        const leg=legs.find(segment=>clock<segment.end) || legs.at(-1);
        const f=(clock-leg.start)/(leg.end-leg.start);
        walkers.push({pedestrian:true,x:leg.from.x+(leg.to.x-leg.from.x)*f,
          y:leg.from.y+(leg.to.y-leg.from.y)*f,angle:leg.heading,style,seed,
          stride:leg.moving?Math.sin(clock*speed*6.7):0});
      }
      return walkers;
    }
    return {at};
  }

  function model({x,y,angle,stride,style,seed}) {
    const mesh=[], c=Math.cos(angle),s=Math.sin(angle), sway=.028*Math.abs(stride);
    const at=(u,v,z)=>[x+u*c-v*s,y+u*s+v*c,z];
    const block=(u,v,z,w,d,h,m)=>World.box(mesh,...at(u,v,z),w,d,h,m,1,angle);
    const oval=(u,v,z,rings,m,depth=1)=>World.lathe(mesh,...at(u,v,z),rings,8,m,angle,depth);
    const top=tops[seed%tops.length], bottom=pants[seed%pants.length], skin=skins[(seed+Math.floor(seed/7))%skins.length];
    const hair=hairs[(seed+1)%hairs.length], shorts=style==="swimmer" || style==="runner";
    for(const side of [-1,1]) {
      const u=side*.115, step=stride*side, foot=.115*step, lift=Math.max(0,step)*.065;
      block(u,foot+.072,.054+lift,.185,.30,.106,sole);
      block(u,foot*.70,.13+lift,.146,.151,.30,shorts?skin:bottom);
      block(u,foot*.21,.41,.18,.184,.29,bottom);
      block(side*.28,-foot*.64,.70+sway,.124,.135,.28,skin);
      block(side*.26,-foot*.22,.94+sway,.14,.18,.25,top);
    }
    oval(0,0,.61+sway,[[0,.21],[.15,.248],[.38,.239],[.57,.17]],top,.69);
    oval(0,.025,1.12+sway,[[0,.088],[.10,.094],[.137,.077]],skin);
    oval(0,.010,1.24+sway,[[0,.10],[.11,.177],[.24,.181],[.31,.104]],skin,.94);
    oval(0,-.021,1.43+sway,[[0,.172],[.08,.187],[.17,.093]],hair,.93);
    if(style==="fisher" || (style==="swimmer" && seed%2===0)) {
      oval(0,0,1.48+sway,[[0,.27],[.045,.27],[.07,.17],[.19,.15]],paper,.91);
    } else if(style==="runner") {
      block(0,.132,1.46+sway,.30,.20,.065,top);
    } else if(style==="shopper") {
      block(-.31,.02,.43+sway,.20,.32,.34,bag);
      block(-.31,.02,.73+sway,.05,.23,.16,sole);
    } else if(style==="student" || style==="visitor") {
      block(0,-.16,.73+sway,.29,.15,.39,bag);
      block(0,-.239,1.02+sway,.24,.08,.072,top);
    }
    return mesh;
  }
  return {create,model};
})();
