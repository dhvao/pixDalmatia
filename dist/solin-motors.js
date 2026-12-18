"use strict";

const SolinMotors=(()=>{
  const name="Solin Motors", approach=[209,-125], lot=[204,-131,234,-119];
  const inLot=(x,y)=>x>=lot[0] && x<lot[2] && y>=lot[1] && y<lot[3];
  const catalog={
    highline:{name:"Highline V8",type:"Luxury 4×4",description:"Upright British-style SUV with a floating roof, square lamps and a planted ride.",
      length:2.78,width:1.28,paint:"graphite",topSpeed:8.5,accel:8.6,turning:.46,body:"luxury",bay:207.5},
    rossa:{name:"Rossa GT",type:"Mid-engine supercar",description:"Low Italian wedge with twin bonnet channels, side intakes and a wide rear diffuser.",
      length:2.48,width:1.18,paint:"rosso",topSpeed:10.3,accel:11.5,turning:.54,body:"supercar",bay:211},
    veloce:{name:"Veloce R",type:"Track special",description:"A carbon-wing coupe with a roof scoop and a short, responsive wheelbase.",
      length:2.38,width:1.16,paint:"lagoon",topSpeed:9.6,accel:10.5,turning:.58,body:"track",bay:214.5},
    rover:{name:"4×4",type:"Classic off-roader",description:"Ivory safari roof, a tailgate spare and broad mud tyres.",
      length:2.72,width:1.25,cruise:3.65,paint:"olive",topSpeed:8.5,body:"offroad",original:true},
    hatch:{name:"Hatchback",type:"City runabout",description:"Short bumpers, a tall rear window and a tight turning circle.",
      length:1.98,width:.93,cruise:4.25,paint:"lagoon",topSpeed:8.2,turning:.56,body:"hatch",original:true},
    wagon:{name:"Estate",type:"Touring wagon",description:"A long glasshouse, roof rails and upright rear lamps.",
      length:2.55,width:1.02,cruise:4.7,paint:"ivory",topSpeed:8.8,body:"estate",original:true},
    pickup:{name:"Pickup",type:"Utility pickup",description:"Open ribbed bed, a rear cab guard and raised suspension.",
      length:2.84,width:1.16,cruise:3.9,paint:"ochre",topSpeed:8.2,body:"pickup",original:true},
    coupe:{name:"Coupé",type:"Classic fastback",description:"Round running lights, a sloping rear window and twin pipes.",
      length:2.30,width:1.02,cruise:4.8,paint:"oxblood",topSpeed:9.2,turning:.54,body:"coupe",original:true},
    bura:{name:"Bura RS",type:"Sport saloon",description:"A long bonnet, broad rear light bar and a black lip spoiler.",
      length:2.64,width:1.14,cruise:4.7,paint:"violet",topSpeed:9.8,accel:10.8,turning:.5,body:"saloon"},
    mare:{name:"Mare E",type:"Electric city car",description:"A contrasting glass canopy and one continuous front lighting strip.",
      length:2.06,width:1,cruise:4.3,paint:"coral",topSpeed:8.9,accel:11.8,turning:.58,body:"electric"},
    jadran:{name:"Jadran Camper",type:"Coastal camper",description:"A two-tone pop-top, sliding side door and roof vent.",
      length:2.75,width:1.22,cruise:3.7,paint:"lagoon",topSpeed:7.6,accel:7.2,turning:.43,body:"camper"},
    delivery:{name:"Courier Van",type:"Delivery van",description:"Tall split rear doors, steel wheels and reflective side trim.",
      length:3.52,width:1.19,cruise:3.55,paint:"ivory",topSpeed:7.8,accel:7.4,turning:.39,body:"van"},
    flatbed:{name:"Adria Flatbed",type:"Light commercial",description:"A forward cab, tandem rear wheels and an open slatted platform.",
      length:3.9,width:1.22,cruise:3.6,paint:"ochre",topSpeed:7.5,accel:7,turning:.37,body:"flatbed"}
  };
  const upgrades=[
    {id:"engine",name:"Sport ECU",effect:"+1.3 top speed and stronger acceleration",price:650},
    {id:"grip",name:"Sport tyres",effect:"Sharper steering and shorter stops",price:400},
    {id:"armour",name:"Reinforced chassis",effect:"35% less vehicle damage",price:550},
    {id:"boost",name:"Nitrous kit",effect:"Rechargeable speed burst · hold Shift or Boost",price:850}
  ];
  const stockKey=id=>catalog[id].original?"dealer-"+id:id;
  const home=id=>{
    const spec=catalog[id], i=Object.keys(catalog).indexOf(id)-3;
    const longBay=id==="flatbed"?232.5:id==="jadran"?229.6:null;
    const south=i>=5 && longBay===null;
    return {vehicle:id,dealerStock:true,saveKey:stockKey(id),...spec,
      x:spec.bay ?? longBay ?? 217.5+(i%5)*2.25,
      y:Stretch.y(spec.bay?-121.7:longBay?-127.1:south?-119.8:-128.35),angle:south?-Math.PI/2:Math.PI/2};
  };
  const mat=color=>({color,texture:"fine",sculpture:true});
  const rubber=mat([29,33,37]), carbon=mat([36,43,49]), black=mat([22,29,34]), glass=mat([57,91,108]);
  const bright=mat([231,248,247]), tail=mat([168,26,35]), brake=mat([255,72,48]), mint=mat([98,185,164]);
  const silver=mat([175,190,196]), amber=mat([253,158,51]);
  const cream=mat([237,224,187]);
  const shapes={
    luxury:[.77,1.24,.09,-.42,.23,-.39,.10],
    supercar:[.57,.83,.21,-.35,.18,-.17,.02],
    track:[.57,.88,.21,-.27,.26,-.13,.09],
    offroad:[.79,1.31,.07,-.44,.24,-.40,.13],
    hatch:[.64,1.01,.14,-.44,.28,-.36,.11],
    estate:[.67,1.05,.10,-.45,.25,-.42,.13],
    pickup:[.66,1.14,.10,-.11,.29,-.09,.15],
    coupe:[.60,.89,.15,-.40,.19,-.20,.06],
    saloon:[.62,.91,.12,-.31,.23,-.21,.07],
    electric:[.63,1.02,.16,-.43,.34,-.34,.17],
    camper:[.88,1.45,.10,-.45,.39,-.42,.29],
    van:[.93,1.55,.09,-.45,.42,-.42,.33],
    flatbed:[.72,1.34,.07,.16,.45,.18,.39]
  };

  function showroom(mesh,{x,y,w,d}) {
    const facade=mat([42,52,57]), pane=mat([63,126,132]), light=mat([223,242,222]);
    const box=(u,v,z,l,b,h,m)=>World.box(mesh,x+u,y+v,z,l,b,h,m);
    box(w/2,d/2,0,w,d,.18,carbon);
    box(w/2,d/2,.18,w-.18,d-.18,2.2,pane);
    box(w/2,d/2,2.38,w,d,.35,facade);
    box(w/2,d/2,2.73,w-.24,d-.24,.09,silver);
    box(w/2,d-.03,2.38,w-.18,.10,.12,mint);
    box(w/2,d-.025,.29,1.24,.06,1.54,black);
    for(let u=.22;u<w;u+=1.1) box(u,d-.055,.2,.055,.09,2.21,facade);
    for(let v=.22;v<d;v+=.85) box(w-.055,v,.2,.09,.055,2.21,facade);
    for(const u of [w*.22,w*.77]) box(u,d-.06,2.07,.65,.1,.09,light);
    for(const u of [w*.23,w*.73]) box(u,d*.51,2.82,1.05,.95,.09,glass);
  }

  function model(v,paint,rim,calm) {
    const mesh=[],c=Math.cos(v.angle),s=Math.sin(v.angle), l=v.length,w=v.width;
    const style=catalog[v.vehicle].body;
    const [belt,top,chamfer,back,front,roofBack,roofFront]=shapes[style];
    const cabin=[back*l,front*l,roofBack*l,roofFront*l];
    const utility=["luxury","offroad","pickup","camper","van","flatbed"].includes(style);
    const raisedBed=style==="pickup" || style==="flatbed";
    const steer=calm?0:(v.steering ?? 0), spin=calm?0:(v.wheelRoll ?? 0);
    const speed=v.drivable?v.speed:v.roadSpeed;
    const lean=!calm?steer*Math.min(Math.abs(speed ?? 0)/8,1)*.10:0;
    const pitch=!calm?(v.braking?-.022:v.boosting?.023:0):0;
    const point=([u,n,z])=>[v.x+u*c-n*s,v.y+u*s+n*c,z];
    const face=(vertices,m,body=true)=>World.surface(mesh,vertices.map(([u,n,z])=>
      point([u,n,z+(body?lean*n+pitch*u:0)])),m);
    function block(u,n,z,a,b,h,m) {
      const [x,y,height]=point([u,n,z+lean*n+pitch*u]);
      World.box(mesh,x,y,height,a,b,h,m,1,v.angle);
    }
    function shell(rings,materials,roof) {
      const outline=([a,b,n,k,z])=>[[a+k,-n,z],[b-k,-n,z],[b,-n+k,z],[b,n-k,z],
        [b-k,n,z],[a+k,n,z],[a,n-k,z],[a,-n+k,z]];
      for(let i=1;i<rings.length;i++) {
        const low=outline(rings[i-1]),high=outline(rings[i]);
        for(let j=0;j<low.length;j++) {
          const k=(j+1)%low.length;
          face([low[j],low[k],high[k],high[j]],materials[i-1]);
        }
      }
      const top=outline(rings.at(-1));
      face([top[0],top[1],top[4],top[5]],roof);
      face([top[1],top[2],top[3],top[4]],roof);
      face([top[5],top[6],top[7],top[0]],roof);
    }
    shell([[-l*.47,l*.45,w*.44,chamfer,.19],[-l*.50,l*.50,w*.50,chamfer,.32],
      [-l*.49,l*.49,w*.49,chamfer,belt-.09],[-l*.46,l*.43,w*.43,chamfer,belt]],
      [carbon,paint,paint],paint);
    shell([[cabin[0],cabin[1],w*.403,.09,belt-.006],[cabin[2],cabin[3],w*.325,.055,top]], [glass],black);
    const roof=style==="offroad" || style==="camper"?cream:style==="luxury"?silver:style==="track" || style==="electric"?carbon:paint;
    block((cabin[2]+cabin[3])/2,0,top,(cabin[3]-cabin[2]),w*.62,.035,roof);
    const tailLight=v.braking?brake:tail, headLight=style==="offroad" || style==="coupe"?cream:bright;
    for(const side of [-1,1]) {
      const n=side*w;
      block(0,n*.486,.24,l*.62,.037,.055,carbon);
      block(-l*.11,n*.486,belt-.11,.15,.038,.023,silver);
      block(l*.16,n*.49,belt+.035,.12,.14,.058,paint);
      block(l*.447,n*.335,belt-.055,.17,.17,.037,headLight);
      block(-l*.479,n*.315,belt-.105,.055,.22,.078,tailLight);
      block(-l*.487,n*.188,belt-.154,.031,.075,.034,speed<-.1?bright:carbon);
      block(l*.31,n*.155,belt+.005,l*.21,.035,.013,utility?silver:carbon);
      if(utility && !raisedBed) {
        block(-l*.29,n*.36,belt+.10,.055,.058,top-belt-.10,black);
        block(-l*.03,n*.365,belt+.07,.053,.060,top-belt-.07,black);
      } else if(!raisedBed) {
        block(-l*.222,n*.49,belt-.19,.25,.038,.12,black);
        block(-l*.39,n*.2,belt+.004,.14,.14,.024,carbon);
      }
      block(-l*.475,n*.345,.23,.12,.082,.07,v.boosting?mint:silver);
      if(v.boosting && !calm) block(-l*.54,n*.345,.23,.13,.055,.055,amber);
      if(raisedBed) block(-l*.31,n*.444,belt,.30*l,.075,.17,paint);
      if(style==="estate") block(-l*.46,n*.33,belt-.025,.045,.118,.26,tailLight);
      if(style==="camper" || style==="van") {
        block(-l*.09,n*.48,belt-.14,l*.73,.027,.055,style==="camper"?cream:amber);
        block(-l*.28,n*.404,belt+.13,.45,.045,.28,style==="van"?paint:glass);
      }
      const axles=style==="flatbed"?[-.37,-.22,.35]:[-.327,.327];
      for(const axle of axles) wheel(axle*l,n*.426,side,axle>0?steer*.49:0);
    }
    block(l*.483,0,belt-.25,.043,w*.55,.13,black);
    for(const z of [belt-.225,belt-.17]) block(l*.505,0,z,.026,w*.46,.015,silver);
    block(-l*.501,0,.32,.025,w*.36,.075,silver);
    if(style==="track") {
      for(const side of [-1,1]) block(-l*.376,side*w*.24,belt,.09,.062,.22,carbon);
      block(-l*.376,0,belt+.20,.21,w*.92,.049,carbon);
      block(-l*.055,0,top+.026,.19,.19,.044,carbon);
    }
    if(raisedBed) {
      block(-l*.305,0,belt,l*.32,w*.78,.035,carbon);
      for(const side of [-.26,-.13,0,.13,.26]) block(-l*.31,w*side,belt+.035,l*.30,.027,.023,silver);
      block(-l*.466,0,belt,.07,w*.84,.14,paint);
      block(-l*.126,0,belt,.06,w*.78,.26,carbon);
    }
    if(style==="offroad") {
      block(-l*.476,0,belt-.08,.21,.36,.36,rubber);
      block(-l*.515,0,belt+.018,.035,.16,.16,silver);
      for(const side of [-1,1]) block(l*.48,side*w*.30,belt-.16,.036,.12,.10,cream);
    }
    if(style==="estate" || style==="camper") for(const side of [-1,1])
      block(-l*.15,side*w*.28,top+.04,l*.42,.045,.05,carbon);
    if(style==="saloon" || style==="electric") {
      block(-l*.497,0,belt-.085,.026,w*.69,.046,tailLight);
      if(style==="electric") block(l*.5,0,belt-.12,.021,w*.76,.050,bright);
      else block(-l*.431,0,belt,.16,w*.88,.046,carbon);
    }
    if(style==="camper" || style==="van") {
      block(-l*.46,0,belt+.02,.09,w*.73,top-belt-.02,style==="camper"?cream:paint);
      block(-l*.51,0,belt+.055,.055,.021,top-belt-.08,carbon);
      block(-l*.11,0,top+.038,.42,.42,.065,style==="camper"?cream:carbon);
    }
    if(v.finish?.stripe) for(const side of [-1,1]) block(l*.28,side*.055,belt+.016,l*.23,.043,.012,bright);
    if(v.finish?.rack) for(const u of [cabin[2]+.08,cabin[3]-.08]) block(u,0,top+.045,.05,w*.75,.07,carbon);
    return mesh;

    function wheel(u,n,side,turn) {
      const radius=utility?.265:.225, depth=.096, count=12;
      const wheelPoint=(angle,r,across)=>[u+Math.cos(angle)*r*Math.cos(turn)-across*Math.sin(turn),
        n+Math.cos(angle)*r*Math.sin(turn)+across*Math.cos(turn),radius+Math.sin(angle)*r];
      for(let i=0;i<count;i++) {
        const a=i*Math.PI*2/count,b=(i+1)*Math.PI*2/count;
        face([wheelPoint(a,radius,-depth),wheelPoint(b,radius,-depth),
          wheelPoint(b,radius,depth),wheelPoint(a,radius,depth)],i%3?rubber:carbon,false);
        const outer=side*depth,inner=outer+side*.012;
        const disc=[wheelPoint(a,.83*radius,outer),wheelPoint(b,.83*radius,outer),
          wheelPoint(b,.23*radius,inner),wheelPoint(a,.23*radius,inner)];
        face(side>0?disc:disc.reverse(),rubber,false);
      }
      for(let i=0;i<5;i++) {
        const a=spin+i*Math.PI*2/5,b=a+.19,outer=side*(depth+.016);
        const spoke=[wheelPoint(a,.78*radius,outer),wheelPoint(b,.78*radius,outer),
          wheelPoint(b,.09*radius,outer),wheelPoint(a,.09*radius,outer)];
        face(side>0?spoke:spoke.reverse(),rim,false);
      }
    }
  }
  return {name,approach,lot,inLot,catalog,upgrades,home,stockKey,showroom,model};
})();
