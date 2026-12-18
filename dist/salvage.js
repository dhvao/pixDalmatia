"use strict";

const Salvage=(()=>{
  const fisherman={x:-295.5,y:32.5,name:"Mate · Rt Marjan"};
  const range=24, depthLimit=95, bounds={width:1100,height:820};
  const tiers={Common:"#a5e0c4",Rare:"#f5d481",Mythic:"#db9dff",Legendary:"#ffb36e"};
  // A site's loot is listed in the order its items lie on the seabed. New finds
  // go on the end of a list, never in the middle, so that what a save records
  // as recovered (site name + index) still means the same piece.
  const sites=[
    {name:"Kaštela Bay Cache",x:27.5,y:-134.5,depth:16,theme:"reef",loot:["romanCoin","romanLamp","romanBrooch","glassBeads","boneHook","majolicaBowl","urchinFossil"]},
    {name:"Marjan Cargo Scatter",x:-120.5,y:100.5,depth:23,theme:"wreck",loot:["romanCoin","romanLamp","romanCameo","inkwell","bronzeMirror","doubloon","cannonball","messageBottle"]},
    {name:"Outer Mole Moorings",x:151.5,y:104.5,depth:21,theme:"cistern",loot:["romanCoin","romanBrooch","romanGold","hourglass","stiletto","boneHook","navyButton"]},
    {name:"Amphora Shoal",x:-56.5,y:154.5,depth:18,theme:"reef",loot:["romanCoin","romanLamp","romanBrooch","majolicaBowl","lionRing","glassBeads","clayPipe"]},
    {name:"The Sunken Merchant",x:-19.5,y:145.5,depth:32,theme:"wreck",loot:["romanLamp","romanGold","romanCameo","doubloon","jadeSeal","inkwell","filigreeButton","muranoFish"]},
    {name:"Emperor’s Anchorage",x:20.5,y:142.5,depth:44,theme:"temple",loot:["romanCoin","romanMask","palaceKey","crystalCross","lionRing","bronzeMirror","issaDrachma"]},
    {name:"Cistern of the Eels",x:-88.5,y:145.5,depth:38,theme:"cistern",loot:["romanLamp","romanBrooch","romanMask","stiletto","hourglass","glassBeads","urchinFossil"]},
    {name:"Resnik Wine Barge",x:-628.5,y:-186.5,depth:24,theme:"wreck",loot:["amphoraSeal","seaGlassFlask","romanCoin","romanLamp","majolicaBowl","doubloon","boneHook","clayPipe"]},
    {name:"Bay Pilot’s Mooring",x:-76.5,y:-155.5,depth:27,theme:"cistern",loot:["leadSounder","pilotCompass","romanBrooch","hourglass","inkwell","doubloon","spyglass"]},
    {name:"Saint George’s Cargo",x:-182.5,y:121.5,depth:34,theme:"wreck",loot:["chapelBell","glazedTile","silverCup","crystalCross","glassBeads","bronzeMirror","glagoliticTablet","cannonball"]},
    {name:"Split Roadstead Lighter",x:110.5,y:133.5,depth:28,theme:"wreck",loot:["shipLantern","ivoryGamePiece","leadSounder","jadeSeal","stiletto","majolicaBowl","navyButton","messageBottle"]},
    {name:"Split Channel Pearl Bank",x:-130.5,y:165.5,depth:31,theme:"reef",loot:["coralComb","pearlEarring","seaGlassFlask","lionRing","doubloon","boneHook","filigreeButton"]},
    {name:"Issa Trader’s Wreck",x:85.5,y:150.5,depth:35,theme:"wreck",loot:["issaDrachma","amphoraSeal","bronzeHand","glassBeads","clayPipe","muranoFish","majolicaBowl","cannonball"]},
    {name:"Austro-Hungarian Picket",x:30.5,y:170.5,depth:29,theme:"wreck",loot:["navyButton","cannonball","spyglass","messageBottle","shipLantern","leadSounder","pilotCompass","hourglass"]},
    {name:"Kaštela Chapel Cistern",x:-20.5,y:-168.5,depth:22,theme:"cistern",loot:["glagoliticTablet","filigreeButton","chapelBell","urchinFossil","clayPipe","glazedTile","illyrianHelmet"]},
    {name:"Sponge Divers’ Ledge",x:180.5,y:120.5,depth:26,theme:"reef",loot:["spongeHelmet","urchinFossil","coralComb","messageBottle","boneHook","muranoFish","navyButton"]}
  ];
  const surveySites=[...sites,
    {name:"Resnik Cable Trench",x:-588.5,y:-196.5,depth:36,theme:"cistern",orbital:true,loot:["romanCoin","romanBrooch","romanCameo","inkwell","glassBeads","navyButton","spyglass"]},
    {name:"Marjan Deep Shelf",x:-148.5,y:118.5,depth:49,theme:"wreck",orbital:true,loot:["romanLamp","romanGold","romanMask","jadeSeal","hourglass","illyrianHelmet","cannonball"]},
    {name:"Split Channel Survey Wreck",x:4.5,y:135.5,depth:53,theme:"wreck",orbital:true,loot:["romanGold","romanCameo","romanMask","stiletto","doubloon","spongeHelmet","issaDrachma"]},
    {name:"The Astronomer’s Galley",x:60.5,y:132.5,depth:52,theme:"wreck",orbital:true,loot:["bronzeAstrolabe","romanCameo","pilotCompass","hourglass","lionRing","spyglass","messageBottle"]},
    {name:"Drowned Chapel Steps",x:-195.5,y:147.5,depth:48,theme:"temple",orbital:true,loot:["enamelReliquary","chapelBell","glazedTile","crystalCross","bronzeMirror","glagoliticTablet","filigreeButton"]},
    {name:"Red Seal Basin",x:-108.5,y:-170.5,depth:43,theme:"cistern",orbital:true,loot:["rubySignet","amphoraSeal","silverCup","doubloon","jadeSeal","bronzeHand","muranoFish"]}
  ];
  // A cleared site fills again: the winter swell turns the sand over and the
  // everyday and rare pieces come back. The great pieces and the key do not.
  const restockAfter=300, restocks=new Set(["Common","Rare"]);
  const practice={name:"Škver Practice Salvage",x:Works.anchorage.x+.5,y:Works.anchorage.y-12.5,
    depth:12,theme:"yard",loot:["salvageWasher"]};
  const layout={
    reef:{wreck:[570,405,-.24],ruins:[780,320],items:[[398,555],[595,508],[770,228],[940,640],[190,300],[470,170],[700,730]]},
    wreck:{wreck:[590,368,.27],ruins:[810,560],items:[[352,549],[663,482],[782,303],[526,269],[960,420],[200,210],[930,720],[430,740]]},
    temple:{wreck:[380,330,-.24],ruins:[730,390],items:[[418,570],[632,506],[820,331],[960,660],[180,640],[560,150],[250,480]]},
    cistern:{wreck:[760,365,-.49],ruins:[398,359],items:[[350,553],[495,322],[854,466],[990,690],[160,260],[620,700],[700,150]]},
    yard:{wreck:[547,407,.26],ruins:[812,285],items:[[305,624]]}
  };
  const reach=state=>Market.value(state,"sonar");
  const clamp=Works.clamp;
  const ease=Works.ease;
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const initial=()=>({
    euros:0,debt:0,orbital:Orbital.initial(),upgrades:{},sold:0,mirko:false,deal:false,paid:false,radar:false,radarOff:false,found:new Set(),recovered:new Set(),dives:0,
    clock:0,restock:{},lost:0,
    phase:"deck",age:0,site:null,dive:null,boarded:false,realmEntered:false,notice:"",noticeTime:0
  });
  const isOpenWater=phase=>["lowering","floating","descending","rising","hoisting"].includes(phase);
  const underwater=phase=>["descending","bottom","rising"].includes(phase);
  const tradable=[...new Set(surveySites.flatMap(site=>site.loot))].filter(id=>id!=="palaceKey");
  const recoverable=bag=>tradable.find(id=>bag[id]>0);
  function tell(state,text) { state.notice=text; state.noticeTime=4.4; }
  const radarActive=state=>state.radar && !state.radarOff;
  function scan(state,boat,dt) {
    state.noticeTime=Math.max(0,state.noticeTime-dt);
    if(!radarActive(state) || boat.sink || boat.aground) return;
    for(const site of sites) {
      const d=gap(site,boat);
      if(d>reach(state) || state.found.has(site)) continue;
      state.found.add(site);
      tell(state,"Strong sonar return · "+site.name);
    }
  }
  function nearest(state,boat,includePractice=true) {
    let closest, distance=Infinity;
    for(const site of state.found) {
      if((site===practice && !includePractice) || !remaining(state,site)) continue;
      const d=gap(site,boat);
      if(d<distance) { closest=site; distance=d; }
    }
    return closest;
  }
  const remaining=(state,site)=>site.loot.filter((_,i)=>!state.recovered.has(site.name+i)).length;
  // Game time passes on deck and at sea alike. A site the captain has emptied
  // is marked, and once `restockAfter` seconds have gone by its everyday and
  // rare pieces lie on the bottom again. Returns the sites that filled.
  function tick(state,dt) {
    state.clock=(state.clock ?? 0)+dt;
    state.restock??={};
    const filled=[];
    for(const site of surveySites) {
      if(state.site===site) continue;
      const due=state.restock[site.name];
      const empty=site.loot.every((id,i)=>state.recovered.has(site.name+i) || !restocks.has(Items.catalog[id]?.rarity));
      if(due===undefined) { if(empty && site.loot.some((_,i)=>state.recovered.has(site.name+i))) state.restock[site.name]=state.clock+restockAfter; continue; }
      if(state.clock<due) continue;
      delete state.restock[site.name];
      site.loot.forEach((id,i)=>{ if(restocks.has(Items.catalog[id]?.rarity)) state.recovered.delete(site.name+i); });
      filled.push(site);
    }
    return filled;
  }
  function field(site,state) {
    const scene=layout[site.theme], [wx,wy]=scene.wreck, [rx,ry]=scene.ruins;
    const hazard=(x,y,r,kind,style)=>({x,y,r,kind,style,broken:false});
    return {site,scene,x:250,y:658,angle:-Math.PI/3,vx:0,vy:0,air:Market.value(state,"tanks"),elapsed:0,sediment:0,stowed:0,grab:null,snag:null,grace:0,
      nextPulse:0,pulseAt:-Infinity,echoes:[],
      items:site.loot.map((id,i)=>({id,i,x:scene.items[i][0],y:scene.items[i][1]})),
      hazards:[hazard(wx-64,wy+21,38,"rib"),hazard(wx+34,wy-20,44,"rib"),
        hazard(rx-52,ry+24,24,"column"),hazard(rx+28,ry-16,25,"column"),
        hazard(rx+46,ry+47,40,"net","trawl"),hazard(wx+80,wy+83,34,"net","line")]};
  }
  function transition(state,phase) { state.phase=phase; state.age=0; }
  function launch(state,site) {
    if(state.phase!=="deck" || !(state.radar || state.orbital.scanned) || !site || !remaining(state,site)) return false;
    state.site=site; state.dive=field(site,state);
    transition(state,"lowering");
    return true;
  }
  const itemNear=(state,r=48)=>state.dive?.items.find(item=>!state.recovered.has(state.site.name+item.i) && gap(item,state.dive)<r);
  function action(state,bag) {
    const d=state.dive;
    if(state.phase==="floating") { transition(state,"descending"); return; }
    if(state.phase!=="bottom") return;
    if(d.snag) {
      d.snag.broken=true; d.snag=null; d.grace=1;
      d.sediment=1; tell(state,"Net cut. You’re clear.");
      return;
    }
    if(d.grab) return;
    const item=itemNear(state);
    if(!item) return;
    // The arm reaches out, lifts the find and stows it. The bag is filled when the arm is home.
    d.grab={item,bag,age:0,len:Market.value(state,"arm")};
  }
  function stow(state) {
    const grab=state.dive?.grab;
    if(!grab) return;
    const {item,bag}=grab;
    state.dive.grab=null;
    bag[item.id]=(bag[item.id] || 0)+1;
    state.recovered.add(state.site.name+item.i);
    state.dive.stowed=1;
    tell(state,Items.name(item.id)+" stowed in the bag");
  }
  const duration={lowering:3.9,descending:1.85,rising:1.65,hoisting:3.9};
  function surface(state,emergency=false) {
    if(state.phase==="floating") transition(state,"hoisting");
    else if(state.phase==="bottom") {
      if(state.dive.grab) { if(!emergency) return; stow(state); }
      if(state.dive.snag && !emergency) { tell(state,"Cut the net before surfacing."); return; }
      if(emergency) tell(state,"Reserve air fired. Emergency recovery.");
      transition(state,"rising");
    }
  }
  function stepDive(state,dt,input,calm) {
    const d=state.dive;
    state.noticeTime=Math.max(0,state.noticeTime-dt);
    state.age+=dt;
    const length=duration[state.phase];
    if(length && state.age>=length*(calm?.52:1)) {
      const next={lowering:"floating",descending:"bottom",rising:"hoisting",hoisting:"deck"}[state.phase];
      transition(state,next);
      if(next==="bottom" && d.site!==practice) state.dives++;
      if(next==="deck") { state.site=null; state.dive=null; }
      return;
    }
    if(state.phase!=="bottom") return;
    d.elapsed+=dt; d.air=Math.max(0,d.air-dt*(d.snag?1.6:1));
    d.sediment=Math.max(0,d.sediment-dt*1.4);
    d.grace=Math.max(0,d.grace-dt);
    d.stowed=Math.max(0,d.stowed-dt*2.2);
    if(d.air<=0) { surface(state,true); return; }
    if(d.grab) {
      // Hold station and face the find while the arm works.
      const grab=d.grab, it=grab.item;
      grab.age+=dt;
      const turn=Math.atan2(Math.sin(Math.atan2(it.y-d.y,it.x-d.x)-d.angle),Math.cos(Math.atan2(it.y-d.y,it.x-d.x)-d.angle));
      d.angle+=Math.sign(turn)*Math.min(Math.abs(turn),dt*5);
      const slow=Math.exp(-dt*9);
      d.vx*=slow; d.vy*=slow;
      d.x=clamp(d.x+d.vx*dt,45,bounds.width-45); d.y=clamp(d.y+d.vy*dt,58,bounds.height-38);
      if(grab.age>=grab.len) stow(state);
      return;
    }
    if(d.snag) return;
    const mag=Math.min(1,Math.hypot(input.x,input.y));
    const speed=Market.value(state,"thrusters")/100;
    let target=0, dx=0, dy=0;
    if(mag>.05) {
      const heading=Math.atan2(input.y,input.x);
      const turn=Math.atan2(Math.sin(heading-d.angle),Math.cos(heading-d.angle));
      d.angle+=Math.sign(turn)*Math.min(Math.abs(turn),dt*12);
      target=210*mag*speed; dx=Math.cos(d.angle)*target; dy=Math.sin(d.angle)*target;
    } else {
      d.angle+=input.turn*dt*3.4;
      target=input.thrust*(input.thrust>0?188:106)*speed;
      dx=Math.cos(d.angle)*target; dy=Math.sin(d.angle)*target;
    }
    const response=1-Math.exp(-dt*(target?12:19));
    d.vx+=(dx-d.vx)*response; d.vy+=(dy-d.vy)*response;
    const next={x:clamp(d.x+d.vx*dt,45,bounds.width-45),y:clamp(d.y+d.vy*dt,58,bounds.height-38)};
    for(const prop of d.hazards) {
      if(prop.broken || gap(prop,next)>prop.r+12) continue;
      if(prop.kind==="net") {
        if(d.grace>0 || Math.hypot(d.vx,d.vy)<25) continue;
        d.snag=prop; d.vx=d.vy=0; tell(state,"Propeller snagged. Cut the net.");
        return;
      }
      if(Math.hypot(d.vx,d.vy)>105) {
        prop.broken=true; d.sediment=1;
        d.vx*=.36; d.vy*=.36; d.air=Math.max(0,d.air-Market.value(state,"plating"));
        tell(state,Market.value(state,"plating")?"Loose stone fell. "+Market.value(state,"plating")+" s of air lost.":"Loose stone glanced off the skid plating.");
      } else { d.vx*=.25; d.vy*=.25; return; }
    }
    Object.assign(d,next);
  }
  // Fit the next tier of an upgrade, paid in euros.
  const upgradesUnlocked=boat=>Boolean(boat?.great && boat.launched && !boat.sink);
  function buy(state,id,boat) {
    if(!upgradesUnlocked(boat)) return false;
    const price=Market.cost(state,id);
    if(price===null || state.euros<price) return false;
    state.euros-=price;
    state.upgrades[id]=Market.level(state,id)+1;
    tell(state,Market.upgradeById[id].name+" fitted");
    return true;
  }
  const stowedRadar={radar:true,frame:"radar"}, stowedRadarOff={...stowedRadar,radarOff:true};
  function rig(state,boat,time,calm) {
    const radar=state.radar;
    if(!isOpenWater(state.phase)) {
      boat.crane=Works.craneStowed;
      boat.salvage=radar?(state.radarOff?stowedRadarOff:stowedRadar):null;
      return;
    }
    const progress=state.phase==="floating" || underwater(state.phase)?1:
      clamp(state.age/(duration[state.phase]*(calm?.52:1)));
    const sequence=state.phase==="hoisting"?1-progress:progress;
    const k=clamp((sequence-.19)/.81);
    const [u,v,z]=Works.cradle, [cu,cv,cz]=Works.craneMount;
    const swing=ease(clamp((k-.24)/.43));
    const from=Math.atan2(v-cv,u-cu)+Math.PI*2, to=Math.PI*2-.09;
    const slew=from+(to-from)*swing;
    const radius=Math.hypot(u-cu,v-cv)+(5.2-Math.hypot(u-cu,v-cv))*swing;
    const lift=ease(clamp(k/.24)), lower=ease(clamp((k-.68)/.32));
    const subZ=z+1.64*lift-3.89*lower+(calm?0:Math.sin(time*3)*.07*lower);
    const vertical=1.65;
    const knuckle=-Math.acos(clamp((radius*radius+vertical*vertical-3.6**2-3.1**2)/(2*3.6*3.1),-1,1));
    const boom=Math.atan2(vertical,radius)-Math.atan2(3.1*Math.sin(knuckle),3.6+3.1*Math.cos(knuckle));
    const pose={slew,boom,knuckle,line:Math.max(.14,cz+vertical-subZ-.93)};
    const move=ease(clamp(sequence/.19));
    boat.crane=Object.fromEntries(Object.entries(pose).map(([id,value])=>[id,Works.craneStowed[id]+(value-Works.craneStowed[id])*move]));
    const frame=state.phase==="floating"?Math.floor(time*12):Math.floor(state.age*24);
    boat.salvage={radar,radarOff:state.radarOff,frame:state.phase+frame,
      sub:[cu+Math.cos(slew)*radius,cv+Math.sin(slew)*radius,subZ],splash:lower};
  }
  return {fisherman,range,sites,surveySites,practice,tiers,bounds,depthLimit,duration,gap,initial,radarActive,isOpenWater,underwater,recoverable,tell,
    scan,nearest,remaining,launch,action,itemNear,surface,stepDive,rig,reach,buy,upgradesUnlocked,tick,restockAfter};
})();
