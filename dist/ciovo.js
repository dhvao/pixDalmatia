"use strict";

// Čiovo, traced from the north-up satellite view. The same scale on both
// axes keeps the outline intact at the compressed scale of the Kaštela shore.
const Ciovo=(()=>{
  const point=([x,y])=>[Math.round((x-2008)*.45)-320,Math.round((y-800)*.45)+8];
  const trace=points=>points.map(point);
  const island=trace([
    [297,947],[306,935],[330,930],[357,932],[386,928],[416,931],[441,926],[469,926],[491,930],
    [511,941],[531,944],[552,950],[570,965],[583,981],[594,996],[614,1005],[642,1008],
    [626,998],[611,984],[608,974],[617,967],[638,968],[662,976],[684,985],[691,996],
    [692,986],[703,981],[729,985],[753,990],[773,986],[793,974],[824,955],[823,927],
    [813,905],[808,882],[803,854],[780,843],[788,822],[773,806],[761,784],[740,776],
    [712,778],[689,771],[655,775],[619,771],[613,761],[638,755],[666,748],[697,744],
    [728,735],[751,725],[777,716],[802,705],[829,704],[850,702],[872,703],[902,709],
    [927,711],[947,723],[973,731],[1007,731],[1028,734],[1055,739],[1086,737],
    [1119,729],[1144,733],[1170,733],[1195,731],[1214,737],[1227,749],[1252,760],
    [1282,763],[1309,774],[1332,791],[1353,803],[1378,817],[1397,837],[1411,852],
    [1431,865],[1457,873],[1474,886],[1505,885],[1529,889],[1548,896],[1562,913],
    [1574,939],[1585,948],[1613,959],[1634,972],[1652,991],[1681,1001],[1710,1011],
    [1733,1016],[1751,1009],[1770,1011],[1779,1019],[1791,1006],[1800,1003],[1809,1016],
    [1813,1032],[1834,1030],[1847,1038],[1861,1051],[1880,1058],[1913,1063],
    [1930,1058],[1948,1049],[1973,1042],[1997,1037],[2020,1040],[2042,1048],
    [2043,1060],[2036,1074],[2024,1083],[1999,1093],[1972,1104],[1940,1109],
    [1914,1111],[1888,1108],[1860,1114],[1820,1117],[1795,1113],[1765,1119],
    [1733,1120],[1706,1126],[1675,1130],[1652,1136],[1618,1132],[1594,1137],
    [1553,1139],[1521,1135],[1493,1134],[1462,1131],[1436,1130],[1407,1136],
    [1380,1130],[1351,1135],[1324,1129],[1295,1128],[1269,1120],[1243,1116],
    [1228,1103],[1217,1092],[1196,1090],[1175,1083],[1149,1084],[1124,1078],
    [1100,1083],[1078,1079],[1055,1071],[1035,1062],[1018,1062],[1000,1054],
    [990,1042],[968,1027],[950,1015],[941,999],[934,1009],[934,1032],[923,1046],
    [935,1066],[934,1079],[926,1088],[900,1098],[880,1103],[868,1096],[853,1103],
    [841,1099],[834,1107],[815,1106],[802,1116],[789,1111],[778,1091],[770,1109],
    [758,1125],[735,1135],[719,1137],[702,1126],[687,1128],[676,1143],[682,1158],
    [698,1170],[701,1177],[687,1176],[667,1165],[657,1148],[649,1138],[621,1137],
    [601,1129],[590,1116],[590,1101],[570,1109],[549,1112],[522,1106],[507,1097],
    [490,1090],[472,1077],[463,1059],[454,1074],[439,1082],[417,1083],[393,1078],
    [368,1068],[350,1058],[336,1042],[332,1025],[337,1010],[345,998],[332,989],
    [316,980],[301,967]
  ]);
  const oldTown=trace([[696,703],[705,691],[725,684],[744,684],[754,691],[751,705],
    [737,710],[719,718],[707,721],[699,715]]);
  const mainland=[
    [-1210,19],...trace([[105,810],[157,809],[199,785],[239,772],[274,770],[306,782],
      [345,777],[373,765],[398,734],[420,704],[449,693],[482,684],[518,683],[546,696],
      [571,706],[605,707],[634,709],[660,714],[683,700],[704,682],[735,677],[763,676],
      [797,664],[831,651],[866,638],[891,614],[917,611],[942,599]]),
    [-786,-97],[-764,-114],[-746,-135],[-725,-157],
    [Kastela.coastWest,Stretch.y(Kastela.coastY(Kastela.coastWest))]
  ];

  // The D8 continues from the existing Resnik road. Čiovo has the two
  // crossings through the old town and the newer mainland crossing.
  const oldCrossing=trace([[734,657],[735,676],[736,694],[746,704],[748,718],[754,735]]);
  const newCrossing=trace([[869,623],[869,649],[870,671],[871,703],[877,717]]);
  const roadEast=trace([[754,735],[785,722],[819,713],[853,711],[877,717],[914,721],
    [947,737],[982,744],[1024,746],[1062,751],[1107,742],[1143,744],[1188,743],
    [1215,752],[1246,773],[1283,779],[1320,795],[1355,817],[1392,843],[1417,874],
    [1453,885],[1476,899],[1514,899],[1546,914],[1560,943],[1598,966],[1633,989],
    [1661,1005],[1697,1019],[1731,1030],[1763,1025],[1779,1035],[1800,1026],
    [1822,1047],[1851,1058]]);
  const roadWest=trace([[754,735],[747,754],[765,772],[790,790],[806,825],[806,849],
    [819,869],[825,898],[837,921],[842,955],[834,979],[802,995],[773,1007],[746,1004],
    [713,1000],[683,1025],[650,1022],[610,1020],[576,1004],[555,977],[524,962],
    [492,950],[450,947],[418,947],[382,950],[344,949],[321,948]]);
  const inland=trace([[877,717],[907,743],[929,775],[932,811],[966,829],[1008,831],
    [1038,854],[1072,843],[1092,813],[1120,810],[1129,778],[1143,744]]);
  const sideRoad=trace([[842,955],[882,969],[911,988],[921,1012],[916,1044],[898,1070]]);
  const trunk=[...Stretch.line(Kastela.trogirRoad,false),[-721,-182],[-744,-152],[-768,-129],
    [-793,-107],...trace([[942,576],[914,586],[891,601],[869,623],[835,639],
      [805,648],[765,655],[734,657],[705,659],[675,663],[643,671],[609,670],[572,665],[541,658]])];
  const roads=[trunk,oldCrossing,newCrossing,roadEast,roadWest,inland,sideRoad];
  const trails=[
    [[1851,1058],[1895,1079],[1937,1076],[1979,1059],[2023,1055]],
    [[1851,1058],[1824,1080],[1791,1100],[1759,1095],[1733,1084],[1694,1090],[1661,1074]],
    [[1514,899],[1492,924],[1459,944],[1431,965],[1397,974],[1358,970],[1320,949],
      [1285,935],[1241,932],[1209,907],[1165,882],[1124,861],[1072,843]],
    [[1165,882],[1167,924],[1195,962],[1211,1007],[1235,1049],[1242,1094]],
    [[1460,944],[1496,969],[1534,981],[1588,1009],[1622,1042],[1661,1074]],
    [[773,1007],[759,1038],[732,1061],[695,1070],[663,1092],[666,1132],[690,1168]],
    [[555,977],[535,1009],[508,1024],[480,1032],[457,1049],[419,1040],[391,1030],[356,1041]]
  ].map(trace);

  const settlements=[
    ["Mastrinka",[1024,746],29,10],
    ["Arbanija",[1188,743],28,10],
    ["Žedno",[1072,843],23,17],
    ["Slatine",[1496,899],37,14,true],
    ["Okrug Gornji",[836,931],24,31,true],
    ["Okrug Donji",[430,947],31,13,true],
    ["Prizidnica",[1791,1100],14,9]
  ].map(([name,position,w,d,mapOverview])=>{
    const [x,y]=point(position);
    const width=Math.round(w*.76), depth=Math.round(d*.76);
    return {name,approach:[x,y],bounds:[x-width,y-depth,x+width,y+depth],mapOverview};
  });
  const bayBeaches=[
    [755,817,823,960],[928,990,972,1037],[752,1084,789,1123],
    [651,1129,704,1179],[1448,871,1512,901],[1585,950,1718,1020],[1817,1030,1866,1060]
  ].map(([x,y,u,v])=>[...point([x,y]),...point([u,v])]);
  const inBox=(x,y,[a,b,c,d])=>x>=a && x<c && y>=b && y<d;

  // Scan the polygon at tile centres so neighbouring rows share the same
  // shoreline. Narrow capes and coves stay part of the original contour.
  function polygon(points,paint) {
    const top=Math.min(...points.map(p=>p[1])), bottom=Math.max(...points.map(p=>p[1]));
    for(let y=top;y<bottom;y++) {
      const cuts=[];
      for(let i=0,j=points.length-1;i<points.length;j=i++) {
        const [a,b]=points[j], [c,d]=points[i];
        if((b>y+.5)!==(d>y+.5)) cuts.push(a+(c-a)*(y+.5-b)/(d-b));
      }
      cuts.sort((a,b)=>a-b);
      for(let i=0;i<cuts.length;i+=2) {
        const x=Math.ceil(cuts[i]-.5), end=Math.ceil(cuts[i+1]-.5);
        if(end>x) paint(x,y,end-x);
      }
    }
  }

  function corridor(points,radius,paint) {
    for(let i=1;i<points.length;i++) {
      const [a,b]=points[i-1], [c,d]=points[i], dx=c-a, dy=d-b;
      for(let y=Math.floor(Math.min(b,d)-radius);y<Math.max(b,d)+radius;y++)
        for(let x=Math.floor(Math.min(a,c)-radius);x<Math.max(a,c)+radius;x++) {
          const t=Math.max(0,Math.min(1,((x+.5-a)*dx+(y+.5-b)*dy)/(dx*dx+dy*dy)));
          const distance=Math.hypot(x+.5-a-t*dx,y+.5-b-t*dy);
          if(distance<=radius) paint(x,y,distance);
        }
    }
  }

  // Kept bare while the coast is planted; split.js turns them back to grass.
  const verges=[];
  function build({fill,place,tile,north}) {
    const {noise}=World;
    const west=mainland[0][0], seam=Kastela.coastWest;
    polygon([[west,north],[seam,north],...mainland.slice().reverse()],(x,y,w)=>fill(x,y,w,1,"g"));
    polygon(island,(x,y,w)=>fill(x,y,w,1,"g"));
    polygon(oldTown,(x,y,w)=>fill(x,y,w,1,"g"));

    const cardinal=[[0,-1],[1,0],[0,1],[-1,0]];
    const shoreline=[];
    for(let y=-275;y<=178;y++) for(let x=west;x<=-280;x++) {
      if((x>seam && y<-43 || x>-454 && y<84) || tile(x,y)!=="g") continue;
      if(cardinal.some(([dx,dy])=>tile(x+dx,y+dy)==="~")) shoreline.push([x,y]);
    }
    for(const [x,y] of shoreline) {
      const beach=bayBeaches.some(box=>inBox(x,y,box));
      fill(x,y,1,1,beach && noise(x,y,61)>.22?"a":"e");
    }

    for(const {bounds,name} of settlements) {
      const [a,b,c,d]=bounds, old=name==="Trogir";
      for(let y=b;y<d;y++) for(let x=a;x<c;x++) {
        if(tile(x,y)!=="g") continue;
        const u=(2*x-a-c)/(c-a), v=(2*y-b-d)/(d-b);
        if(old || u*u+v*v<.84+.14*noise(x,y,642)) fill(x,y,1,1,old?"p":"b");
      }
    }
    // Mark the water deck separately so both channels have proper railings.
    const decks=new Map();
    verges.length=0;
    // The strip kept clear follows the line as it will be paved, rounded corners
    // and all.
    for(const road of roads) corridor(Roadway.ease(road),3,(x,y,d)=>{
      const code=tile(x,y), bridge=road===oldCrossing || road===newCrossing;
      if(code==="~") {
        if(!bridge) return;
        decks.set(x+":"+y,[x,y]);
      }
      if(d<=2 && (code==="~" || bridge)) fill(x,y,1,1,"r");
      else if(d>2 && code!=="r") { fill(x,y,1,1,"v"); if(!bridge) verges.push([x,y]); }
    });
    // Smooth roads over those tiles; the verge goes back to grass.
    // The trunk road stops short of Trogir's plan, which carries it on.
    // It starts at the airport forecourt, a little before the traffic route does.
    const gate=Stretch.line([[Kastela.shift.x-63,Kastela.shift.y-144],[Kastela.shift.x-87,Kastela.shift.y-143]],false);
    const paved=road=>road===trunk
      ?[...gate,...trunk.slice(1,trunk.findIndex(([x,y])=>x===-793 && y===-107)+1)]:road;
    for(const road of roads) Roadway.lay({fill,tile},paved(road),2,{over:"gbevatmpr",claim:road===trunk});
    // Kaštela's side street off the trunk road is paved the same way.
    Roadway.lay({fill,tile},Stretch.line([[-675,-188],[-675,-167],[-668,-156]],false),1.5,{claim:true});
    for(const [x,y] of decks.values()) cardinal.forEach(([dx,dy],side)=>{
      if(tile(x+dx,y+dy)==="~") place("bridgeRail",x,y,1,1,null,side);
    });
    for(const trail of trails) Roadway.track({fill,tile},trail,1.1);

    // The coast west of the Trogir approach disappears into the cloud bank.
    for(let y=north;y<44;y++) {
      const closed=-1030+14*Math.sin(y*.052)+7*Math.cos(y*.105);
      for(let x=west;x<closed;x++) if("gbea".includes(tile(x,y))) fill(x,y,1,1,"i");
    }
    for(const [x,y] of shoreline) {
      if(tile(x,y)==="e" && noise(x,y,724)>.71) place("shoreRocks",x,y,1,1,null,Math.floor(97*noise(x,y,652)));
    }
    // Use Marjan's stands of Aleppo pines. Small clearings, scrub and exposed
    // limestone break up the canopy while spaced trunks leave the woods walkable.
    for(let y=-38;y<178;y+=4) for(let x=-1091;x<-303;x+=4) {
      if(x>seam && y<-43 || x>-454 && y<84) continue;
      const px=x+((y+38)/4%2), py=y+(noise(x,y,20)>.73?1:0);
      const stand=noise(px,py,833), patch=noise(Math.floor(px/16),Math.floor(py/14),834);
      if(stand>.68+.31*patch || ![-1,0,1,2,3].every(j=>[-1,0,1,2,3].every(i=>tile(px+i,py+j)==="g"))) continue;
      const variant=Math.floor(101*noise(px,py,835));
      if(patch<.20 && stand<.09) place("karstWall",px,py,3,2,null,variant);
      else if(patch<.35 && stand>.58) place("agave",px,py,1,1,null,variant);
      else {
        place("forest",px,py,3,3,null,variant);
        if(stand<.47) fill(px,py,1,1,"t");
      }
    }
    // Low planting along the new mainland road gives way to the open town lots.
    Details.groves({tile,place},[-1030,north+4,seam,-28],6,681,(x,y)=>
      !settlements.some(s=>inBox(x,y,s.bounds)) && tile(x,y)==="g");
  }

  function district(x,y) {
    if(x<-303 && y>=(x<-960?40:-36) && (x<=-454 || y>=84)) return "Čiovo";
    return x<Kastela.coastWest?"Trogir hinterland":null;
  }
  return {trunk,build,district,sites:settlements,verges};
})();
