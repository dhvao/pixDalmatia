"use strict";

// The playable character: every choice the editor offers and the model built
// from them. Loaded straight after world.js, which it extends with
// World.avatar, World.looks and World.presets.
(() => {
  const {box,lathe,materials}=World;
  const dye=(r,g,b)=>({color:[r,g,b],texture:"fine",lit:true});

  const cloaks={
    harbour:{label:"Harbour",cloth:materials.mantle,coat:materials.armor},
    navy:{label:"Deep navy",cloth:dye(38,56,120),coat:dye(78,104,178)},
    lagoon:{label:"Lagoon",cloth:dye(20,126,132),coat:dye(86,194,186)},
    laurel:{label:"Laurel",cloth:dye(55,114,74),coat:dye(132,182,106)},
    ochre:{label:"Ochre",cloth:dye(168,100,39),coat:dye(227,166,82)},
    coral:{label:"Coral",cloth:dye(204,88,62),coat:dye(246,146,108)},
    madder:{label:"Madder",cloth:dye(155,49,66),coat:dye(221,111,105)},
    violet:{label:"Violet",cloth:dye(107,70,154),coat:dye(180,143,211)},
    rosewood:{label:"Rose",cloth:dye(176,74,120),coat:dye(236,138,176)},
    limestone:{label:"Limestone",cloth:dye(192,184,166),coat:dye(238,232,214)},
    ink:{label:"Ink",cloth:dye(34,36,48),coat:dye(70,74,92)}
  };
  const lights={
    tide:{label:"Sea glass",material:materials.beacon},
    frost:{label:"Frost",material:dye(214,240,255)},
    leaf:{label:"Young leaf",material:dye(168,240,104)},
    honey:{label:"Honey",material:dye(255,205,90)},
    ember:{label:"Ember",material:dye(255,120,62)},
    rose:{label:"Rose",material:dye(255,141,165)},
    iris:{label:"Iris",material:dye(187,165,255)}
  };
  const skins={
    pearl:{label:"Pearl",material:dye(246,214,188)},
    fair:{label:"Fair",material:dye(232,188,152)},
    olive:{label:"Olive",material:dye(206,160,112)},
    sun:{label:"Summer tan",material:dye(184,126,82)},
    walnut:{label:"Walnut",material:dye(138,90,60)},
    deep:{label:"Deep",material:dye(96,62,46)}
  };
  const hairColors={
    raven:{label:"Raven",material:dye(36,32,38)},
    umber:{label:"Umber",material:dye(86,58,40)},
    chestnut:{label:"Chestnut",material:dye(146,82,46)},
    ginger:{label:"Ginger",material:dye(214,108,42)},
    straw:{label:"Straw",material:dye(232,192,100)},
    silver:{label:"Silver",material:dye(160,164,170)},
    snow:{label:"Snow",material:dye(238,238,232)},
    sea:{label:"Sea blue",material:dye(52,150,176)},
    pink:{label:"Oleander",material:dye(224,104,160)}
  };
  const metals={
    silver:{label:"Silver",plate:materials.silver,trim:materials.brass},
    gold:{label:"Gold",plate:dye(246,204,92),trim:dye(255,236,160)},
    bronze:{label:"Bronze",plate:dye(176,118,70),trim:dye(226,170,100)},
    iron:{label:"Black iron",plate:dye(80,86,98),trim:dye(150,156,168)},
    rose:{label:"Rose gold",plate:dye(228,164,148),trim:dye(255,214,186)},
    verdigris:{label:"Verdigris",plate:dye(96,166,146),trim:dye(214,178,98)}
  };
  const bootColors={
    iron:{label:"Deep blue",material:materials.visor},
    leather:{label:"Leather",material:dye(118,74,44)},
    black:{label:"Black",material:dye(28,28,32)},
    white:{label:"White",material:dye(226,228,224)},
    red:{label:"Red",material:dye(172,46,46)},
    sand:{label:"Sand",material:dye(196,164,112)}
  };

  const plain=names=>Object.fromEntries(Object.entries(names).map(([key,label])=>[key,{label}]));
  const headwear={plume:"Plumed helm",hood:"Pilgrim hood",brim:"Travel hat",none:"Bare head",
    kapa:"Red cap",captain:"Captain’s cap",ballcap:"Ball cap",beanie:"Fisher’s beanie",straw:"Straw hat",
    laurel:"Laurel wreath",galea:"Roman galea",crown:"Stone crown",wizard:"Star hat"};
  const builds={regular:{label:"Regular",w:1,h:1},slim:{label:"Slim",w:.86,h:1.02},
    broad:{label:"Broad",w:1.17,h:.99},tall:{label:"Tall",w:.98,h:1.11},small:{label:"Small",w:.9,h:.86}};
  const outfits=plain({mail:"Wayfarer mail",sailor:"Sailor stripes",folk:"Dalmatian vest",toga:"Palace toga",
    legion:"Legionary",klapa:"Klapa suit",summer:"Summer swim",matchday:"Match day",oilskin:"Oilskin",robe:"Star robe"});
  const hairs=plain({short:"Short",crop:"Cropped",long:"Long",pony:"Ponytail",bun:"Top knot",
    curls:"Curls",mohawk:"Crest",braids:"Braids",bald:"Bald"});
  const beards=plain({none:"Clean",stubble:"Stubble",moustache:"Moustache",goatee:"Goatee",full:"Full beard",sage:"Sage beard"});
  const eyewear=plain({none:"None",shades:"Sunglasses",specs:"Spectacles",patch:"Eyepatch"});
  const capes=plain({none:"None",short:"Short cape",long:"Long cape",banner:"Banner cape"});
  const helds=plain({staff:"Lantern staff",trident:"Trident",sword:"Sword",oar:"Oar",rod:"Fishing rod",
    lantern:"Hand lantern",picigin:"Picigin ball",gelato:"Sladoled",none:"Empty hands"});
  const backs=plain({none:"Nothing",sword:"Back blade",shield:"Round shield",pack:"Rucksack",
    mandolin:"Mandolin",surf:"Surfboard",wings:"Gull wings"});
  const companions=plain({none:"Alone",cat:"Riva cat",gull:"Gull",tovar:"Tovar (donkey)",wisp:"Wisp"});
  const auras=plain({none:"None",fireflies:"Fireflies",spray:"Sea spray",petals:"Oleander petals",embers:"Embers",stars:"Little stars"});

  // Field name → what the editor calls it and what it offers. The order of the
  // options is the order of the buttons.
  const looks={
    hat:{label:"Headwear",options:plain(headwear)},
    outfit:{label:"Outfit",options:outfits},
    cloak:{label:"Outfit colour",options:cloaks,swatch:entry=>entry.coat.color},
    metal:{label:"Metal",options:metals,swatch:entry=>entry.plate.color},
    boots:{label:"Boots",options:bootColors,swatch:entry=>entry.material.color},
    light:{label:"Lantern light",options:lights,swatch:entry=>entry.material.color},
    build:{label:"Build",options:builds},
    skin:{label:"Skin",options:skins,swatch:entry=>entry.material.color},
    hair:{label:"Hair",options:hairs},
    hairColor:{label:"Hair colour",options:hairColors,swatch:entry=>entry.material.color},
    beard:{label:"Beard",options:beards},
    eyes:{label:"Eyewear",options:eyewear},
    cape:{label:"Cape",options:capes},
    capeColor:{label:"Cape colour",options:cloaks,swatch:entry=>entry.coat.color},
    held:{label:"In hand",options:helds},
    back:{label:"On your back",options:backs},
    companion:{label:"Companion",options:companions},
    aura:{label:"Aura",options:auras}
  };
  const defaults={hat:"plume",outfit:"mail",cloak:"harbour",metal:"silver",boots:"iron",light:"tide",
    build:"regular",skin:"olive",hair:"short",hairColor:"umber",beard:"none",eyes:"none",
    cape:"none",capeColor:"madder",held:"staff",back:"sword",companion:"none",aura:"none"};

  // Ready-made outfits. Each is laid over the defaults.
  const preset=(label,set)=>({label,look:{...defaults,...set}});
  const presets={
    wayfarer:preset("Wayfarer",{}),
    sailor:preset("Harbour sailor",{outfit:"sailor",hat:"captain",cloak:"navy",boots:"black",hair:"short",beard:"full",
      hairColor:"silver",held:"oar",back:"none",companion:"gull"}),
    legion:preset("Legionary",{outfit:"legion",hat:"galea",cloak:"madder",metal:"gold",boots:"leather",cape:"long",
      held:"sword",back:"shield"}),
    klapa:preset("Klapa singer",{outfit:"klapa",hat:"none",cloak:"madder",boots:"black",hair:"short",hairColor:"raven",
      beard:"moustache",held:"none",back:"mandolin",companion:"cat"}),
    picigin:preset("Picigin summer",{outfit:"summer",hat:"straw",cloak:"coral",boots:"sand",skin:"sun",hair:"curls",
      hairColor:"straw",eyes:"shades",held:"picigin",back:"none",aura:"spray"}),
    fisher:preset("Old fisherman",{outfit:"oilskin",hat:"beanie",cloak:"ochre",boots:"black",beard:"sage",
      hairColor:"snow",held:"rod",back:"pack",companion:"cat"}),
    wizard:preset("Palace wizard",{outfit:"robe",hat:"wizard",cloak:"violet",metal:"gold",light:"iris",beard:"sage",
      hair:"long",hairColor:"silver",back:"none",companion:"wisp",aura:"stars"}),
    hiker:preset("Marjan hiker",{outfit:"folk",hat:"kapa",cloak:"laurel",boots:"leather",hair:"braids",
      hairColor:"chestnut",held:"lantern",back:"pack",companion:"tovar",aura:"fireflies",light:"honey"})
  };

  const pick=(field,value)=>{
    const {options}=looks[field];
    return Object.hasOwn(options,value) ? value : defaults[field];
  };
  function lookOf(appearance) {
    const look={};
    for (const field of Object.keys(looks)) look[field]=pick(field,appearance?.[field]);
    return look;
  }

  const white=dye(236,234,226), black=dye(30,30,36), lip=dye(150,78,74), wood=dye(150,108,66),
    leather=dye(112,74,48), straw=dye(226,188,104), red=dye(188,44,40), glass=dye(120,190,220),
    yellow=dye(240,196,52), leaf=dye(104,150,74), wafer=dye(214,156,82), cream=dye(250,226,190);

  function avatar(player,time,moving,pose={}) {
    const mesh=[];
    const angle=player.angle;
    const step=moving ? Math.sin(time*14)*.23 : 0;
    const cast=pose.cast ?? 0;
    // The E attack: `beam` is how far off the ground, `thrust` hands pushed out.
    const beam=pose.beam ?? 0, thrust=pose.thrust ?? 0;
    const bob=moving ? Math.abs(step)*.32 : Math.sin(time*2.2)*.028;
    const cos=Math.cos(angle), sin=Math.sin(angle);
    const pos=(x,y)=>[player.x+x*cos-y*sin,player.y+x*sin+y*cos];
    const look=lookOf(player.appearance);
    const {w:sw,h:sh}=builds[look.build];
    // The body: stretched by the build and riding the walking bob. `up` and
    // `swell` raise and widen whatever is worn on the head.
    let up=0, swell=1;
    const part=(x,y,z,w,d,h,mat,turn=0)=>
      box(mesh,...pos(x*sw*swell,y*sw*swell),(z+up)*sh+bob,w*sw*swell,d*sw*swell,h*sh,mat,1,angle+turn);
    const form=(x,y,z,rings,mat,stretch=1)=>lathe(mesh,...pos(x*sw*swell,y*sw*swell),(z+up)*sh+bob,
      rings.map(([height,radius])=>[height*sh,radius*sw*swell]),8,mat,angle,stretch);
    // Companions and drifting things keep their own size.
    const free=(x,y,z,w,d,h,mat,turn=0)=>box(mesh,...pos(x,y),z,w,d,h,mat,1,angle+turn);
    const {cloth,coat}=cloaks[look.cloak];
    const light=lights[look.light].material;
    const {plate,trim}=metals[look.metal];
    const shoe=bootColors[look.boots].material;
    const skin=skins[look.skin].material;
    const hairMat=hairColors[look.hairColor].material;
    const outfit=look.outfit, hat=look.hat;

    // ---- legs ----------------------------------------------------------------
    for (const side of [-1,1]) {
      const stride=side*step;
      // In the air one knee draws up.
      const tuck=side<0 ? beam*.2 : 0;
      const lift=Math.max(0,stride)*.4+tuck, back=stride-tuck*.6;
      if (outfit==="mail") {
        part(side*.20,back,.07+lift,.25,.42,.46,shoe);
        part(side*.20,back+.12,.23+tuck,.24,.22,.23,plate);
      } else if (outfit==="summer") {
        part(side*.19,back+.04,.07+lift,.23,.40,.09,shoe);
        part(side*.19,back,.16+lift,.19,.22,.40,skin);
        part(side*.19,back,.46+tuck,.25,.28,.24,cloth);
      } else if (outfit==="matchday") {
        part(side*.19,back+.03,.07+lift,.23,.38,.16,shoe);
        part(side*.19,back,.23+lift,.20,.23,.24,cloth);
        part(side*.19,back,.44+tuck,.19,.21,.12,skin);
        part(side*.19,back,.52+tuck,.26,.29,.22,white);
      } else {
        const trouser=outfit==="klapa" ? black : outfit==="sailor" || outfit==="folk" ? materials.visor :
          outfit==="legion" ? skin : cloth;
        const tall=outfit==="oilskin" ? .34 : .20;
        part(side*.20,back+.03,.07+lift,.26,.40,tall,shoe);
        part(side*.20,back,.07+tall+lift,.22,.25,.56-tall,trouser);
        if (outfit==="legion") part(side*.20,back+.06,.20+lift,.24,.18,.22,plate);
      }
    }

    // ---- what you wear -------------------------------------------------------
    const sway=Math.abs(step)*.35;
    if (outfit==="mail") {
      form(0,-.17-sway,.39,[[0,.59],[.12,.57],[.91,.35],[1.03,.39]],cloth,.68);
      form(0,.06,.53,[[0,.34],[.58,.43],[.83,.35]],coat,.80);
      form(0,.06,.77,[[0,.38],[.11,.39]],trim,.85);
    } else if (outfit==="sailor") {
      form(0,.02,.58,[[0,.34],[.16,.36]],white,.82);
      for (let i=0;i<4;i++) form(0,.02,.74+i*.15,[[0,.36+i*.012],[.15,.368+i*.012]],i%2 ? white : coat,.82);
      form(0,.02,1.30,[[0,.33],[.07,.30]],white,.82);
      form(0,.02,.56,[[0,.355],[.07,.36]],black,.84);
      part(0,.33,1.15,.20,.07,.19,cloth);
      part(0,.36,1.02,.09,.05,.15,cloth);
    } else if (outfit==="folk") {
      form(0,.02,.56,[[0,.34],[.58,.41],[.80,.32]],white,.80);
      for (const side of [-1,1]) {
        part(side*.23,.24,.80,.20,.16,.52,cloth,side*-.25);
        for (let i=0;i<4;i++) part(side*.15,.335,.84+i*.12,.06,.04,.05,trim);
      }
      part(0,-.27,.80,.60,.12,.52,cloth);
      form(0,.02,.64,[[0,.37],[.18,.385]],red,.84);
      part(.20,.30,.34,.11,.07,.34,red);
    } else if (outfit==="toga") {
      form(0,-.02,.20,[[0,.46],[.40,.37],[.86,.41],[1.15,.30]],white,.76);
      for (let i=0;i<7;i++) part(-.30+i*.10,.30-Math.abs(i-3)*.012,.62+i*.105,.19,.09,.14,coat);
      part(-.32,-.04,.95,.20,.52,.40,cloth);
      part(.30,.20,1.27,.13,.13,.12,trim);
      form(0,-.02,.66,[[0,.40],[.08,.405]],trim,.80);
    } else if (outfit==="legion") {
      for (let i=-3;i<=3;i++) part(i*.11,.27-Math.abs(i)*.02,.40,.085,.10,.34,i%2 ? trim : cloth);
      form(0,-.03,.40,[[0,.40],[.34,.33]],cloth,.74);
      form(0,.04,.70,[[0,.35],[.62,.42],[.66,.33]],coat,.78);
      for (let i=0;i<4;i++) form(0,.04,.78+i*.14,[[0,.39+i*.016],[.08,.395+i*.016]],plate,.79);
      form(0,.04,.70,[[0,.37],[.08,.375]],trim,.84);
    } else if (outfit==="klapa") {
      form(0,.02,.56,[[0,.34],[.58,.43],[.82,.34]],black,.80);
      part(0,.33,.96,.17,.07,.38,white);
      part(0,.37,1.24,.19,.05,.08,cloth);
      for (let i=0;i<3;i++) part(0,.37,.99+i*.09,.045,.04,.045,black);
      for (const side of [-1,1]) part(side*.12,.34,.98,.07,.05,.36,black,side*-.2);
      form(0,.02,.56,[[0,.36],[.07,.365]],cloth,.83);
    } else if (outfit==="summer") {
      form(0,.02,.66,[[0,.31],[.50,.39],[.70,.31]],coat,.76);
      form(0,.02,.64,[[0,.33],[.10,.335]],white,.79);
      form(0,.02,1.30,[[0,.20],[.08,.18]],skin,.90);
      part(0,.32,.98,.17,.04,.17,white);
    } else if (outfit==="matchday") {
      form(0,.02,.66,[[0,.33],[.52,.42],[.72,.32]],white,.80);
      form(0,.02,1.02,[[0,.42],[.09,.425]],cloth,.81);
      form(0,.02,1.11,[[0,.42],[.07,.42]],coat,.81);
      part(0,.34,.78,.13,.04,.19,cloth);
      form(0,.02,1.32,[[0,.25],[.07,.22]],cloth,.86);
    } else if (outfit==="oilskin") {
      form(0,-.01,.34,[[0,.49],[.56,.39],[.90,.43],[1.04,.33]],coat,.78);
      form(0,-.01,1.30,[[0,.35],[.14,.30]],cloth,.82);
      part(0,.35,.42,.07,.05,.86,cloth);
      for (let i=0;i<3;i++) part(.09,.36,.62+i*.22,.08,.04,.07,black);
    } else { // robe
      form(0,-.02,.10,[[0,.55],[.28,.45],[.96,.38],[1.24,.42],[1.34,.28]],cloth,.74);
      form(0,-.02,.11,[[0,.565],[.10,.54]],trim,.75);
      part(0,.34,.28,.15,.07,.96,coat);
      for (const [x,z] of [[-.27,.40],[.26,.62],[-.20,.86],[.29,.34]]) part(x,.34,z,.07,.04,.07,light);
      form(0,-.02,.82,[[0,.40],[.10,.41]],trim,.79);
    }

    // ---- cape ----------------------------------------------------------------
    if (look.cape!=="none") {
      const long=look.cape!=="short", foot=long ? .22 : .80, flap=moving ? .10 : 0;
      const capeMat=cloaks[look.capeColor].cloth, lining=cloaks[look.capeColor].coat;
      for (let i=0;i<4;i++) {
        const f=i/4, z=1.32-(1.32-foot)*(f+.25), width=.72+f*.34, height=(1.32-foot)/4+.02;
        const y=-.37-f*(long ? .16 : .06)-flap*f-sway*f;
        part(0,y,z,width,.09,height,capeMat);
        for (const side of [-1,1]) part(side*(width/2-.02),y+.01,z,.09,.11,height,lining);
        if (look.cape==="banner") {
          part(0,y-.04,z,.14,.05,height,trim);
          part(0,y-.045,z+height*.4,.40-Math.abs(i-1.5)*.1,.05,.09,trim);
        }
        if (i===3) part(0,y-.015,z,width+.03,.11,.08,trim);
      }
      for (const side of [-1,1]) part(side*.30,-.20,1.26,.19,.36,.12,capeMat);
      part(0,-.43,1.31,.34,.08,.10,trim);
    }

    // ---- on your back --------------------------------------------------------
    const bz=look.cape==="none" ? 0 : -.14;
    if (look.back==="sword") {
      part(0,-.48-sway+bz,.70,.10,.08,.62,plate);
      part(0,-.49-sway+bz,1.04,.32,.09,.075,trim);
    } else if (look.back==="shield") {
      for (const [z,w] of [[.56,.42],[.72,.72],[.90,.84],[1.08,.72],[1.24,.42]]) {
        part(0,-.53-sway+bz,z,w,.10,.18,wood);
        for (const side of [-1,1]) part(side*w/2,-.56-sway+bz,z,.09,.12,.18,plate);
      }
      for (const z of [.50,1.40]) part(0,-.54-sway+bz,z,.44,.12,.08,plate);
      part(0,-.61-sway+bz,.62,.11,.07,.72,red);
      part(0,-.63-sway+bz,.88,.26,.08,.22,trim);
    } else if (look.back==="pack") {
      part(0,-.50+bz,.68,.56,.32,.54,leather);
      part(0,-.52+bz,1.18,.60,.34,.16,cloth);
      part(0,-.68+bz,.78,.34,.10,.24,straw);
      part(0,-.52+bz,1.34,.66,.20,.14,coat);
    } else if (look.back==="mandolin") {
      for (const [dx,z,w] of [[-.12,.56,.34],[-.10,.68,.44],[-.07,.82,.36]]) part(dx,-.52+bz,z,w,.14,.16,wood);
      part(-.10,-.61+bz,.72,.12,.04,.12,black);
      for (let i=0;i<6;i++) part(.02+i*.075,-.52+bz,.96+i*.12,.11,.09,.15,i<5 ? leather : black);
    } else if (look.back==="surf") {
      for (const [z,w] of [[.30,.22],[.48,.40],[.80,.48],[1.20,.48],[1.52,.40],[1.80,.24],[1.96,.12]]) {
        part(.10,-.56+bz,z,w,.09,.34,white);
        part(.10,-.62+bz,z,.09,.05,.34,coat);
      }
    } else if (look.back==="wings") {
      const beat=Math.sin(time*(moving ? 9 : 2.4))*.09;
      for (const side of [-1,1]) for (let i=0;i<4;i++) {
        const x=side*(.28+i*.19), z=1.00+i*.13+beat*i;
        part(x,-.40-i*.05+bz,z,.24,.08,.30-i*.02,white);
        part(x,-.41-i*.05+bz,z-.14,.20,.07,.16,i===3 ? black : plate);
      }
    }

    // ---- arms ----------------------------------------------------------------
    const bareArms=outfit==="summer" || outfit==="matchday" || outfit==="legion";
    const sleeve=outfit==="klapa" ? black : outfit==="toga" || outfit==="folk" ? white :
      outfit==="matchday" ? white : outfit==="sailor" ? white : coat;
    for (const side of [-1,1]) {
      const arm=side*step*.82+(side>0 ? cast*.28 : -cast*.11);
      if (beam) {
        // Both arms reach forward to hold the ball between the hands.
        const out=.56+.34*thrust, high=1+.12*thrust;
        for (let i=1;i<=4;i++) {
          const f=i/4;
          part(side*(.46-.3*f),out*f,1.02+(high-1.02)*f,.17,.22,.19,bareArms && i>1 ? skin : sleeve);
        }
        part(side*.17,out+.12,high-.02,.13,.17,.24,outfit==="mail" ? plate : skin);
      } else if (bareArms) {
        part(side*.45,arm,.99,.19,.24,.23,sleeve);
        part(side*.46,arm,.77,.15,.20,.23,skin);
        part(side*.46,arm,.63,.17,.21,.15,skin);
      } else {
        part(side*.46,arm,.77,.18,.24,.45,sleeve);
        if (outfit!=="mail") part(side*.46,arm,.63,.17,.21,.16,skin);
        if (outfit==="sailor") for (let i=0;i<2;i++) part(side*.46,arm,.84+i*.20,.195,.255,.09,coat);
      }
      const at=beam ? 0 : arm;
      const open=hat!=="plume", out=open ? .05 : 0, low=open ? .12 : 0;
      if (outfit==="mail" || outfit==="legion") form(side*(.42+out),at,1.17-low,[[0,.22],[.12,.24],[.25,.13]],plate,.86);
      else form(side*(.40+out),at,1.16-low,[[0,.17],[.12,.18],[.20,.09]],sleeve,.86);
    }

    // ---- head ----------------------------------------------------------------
    const helmed=hat==="plume";
    up=.08;
    if (!helmed) {
      const shade=dye(...skin.color.map(v=>Math.round(v*.72)));
      form(0,.02,1.36,[[0,.24],[.10,.36],[.44,.39],[.60,.31],[.68,.15]],skin,.92);
      const shades=look.eyes==="shades", patched=look.eyes==="patch";
      for (const side of [-1,1]) {
        part(side*.16,.36,1.815,.17,.06,.05,hairMat);
        if (patched && side>0) continue;
        part(side*.165,.35,1.63,.18,.08,.15,white);
        part(side*.145,.385,1.63,.10,.05,.14,black);
      }
      part(0,.385,1.57,.09,.08,.09,shade);
      part(0,.37,1.48,.17,.06,.055,lip);
      if (shades) {
        for (const side of [-1,1]) part(side*.155,.40,1.62,.24,.05,.17,black);
        part(0,.405,1.73,.14,.05,.045,black);
      } else if (look.eyes==="specs") {
        for (const side of [-1,1]) {
          part(side*.155,.415,1.60,.23,.03,.045,white);
          part(side*.155,.415,1.77,.23,.03,.045,white);
          part(side*.27,.41,1.60,.045,.03,.21,white);
          part(side*.05,.415,1.60,.045,.03,.21,white);
        }
      } else if (patched) {
        part(.15,.405,1.61,.21,.05,.19,black);
        part(0,.37,1.81,.70,.05,.045,black);
      }
      const beard=look.beard;
      if (beard==="stubble") {
        part(0,.355,1.40,.42,.06,.085,dye(...skin.color.map(v=>Math.round(v*.55))));
      } else if (beard==="moustache") {
        part(0,.41,1.525,.36,.05,.07,hairMat);
        for (const side of [-1,1]) part(side*.20,.385,1.46,.08,.05,.09,hairMat);
      } else if (beard==="goatee") {
        part(0,.41,1.525,.20,.04,.05,hairMat);
        part(0,.37,1.30,.20,.10,.17,hairMat);
      } else if (beard==="full" || beard==="sage") {
        part(0,.33,1.34,.56,.16,.14,hairMat);
        part(0,.41,1.525,.36,.05,.07,hairMat);
        for (const side of [-1,1]) part(side*.29,.25,1.40,.14,.19,.28,hairMat);
        part(0,.37,1.22,.40,.15,.15,hairMat);
        if (beard==="sage") {
          part(0,.41,1.04,.30,.12,.19,hairMat);
          part(0,.42,.88,.18,.10,.18,hairMat);
        }
      }
    }

    // ---- hair ----------------------------------------------------------------
    const hair=look.hair;
    const covered=helmed || hat==="hood" || hat==="galea";
    const capped=!["none","laurel","crown"].includes(hat);
    if (hair!=="bald") {
      if (!covered) {
        // The hairline: a shell over the back and sides, and a cap over the top
        // when nothing else is worn there.
        const thin=hair==="crop" || hair==="mohawk" ? -.03 : 0;
        form(0,-.10,1.60,[[0,.34+thin],[.17,.405+thin],[.30,.40+thin]],hairMat,.82);
        if (!capped) {
          form(0,-.06,1.93,[[0,.40+thin],[.10,.33+thin],[.17,.17]],hairMat,.95);
          if (hair!=="mohawk" && hair!=="crop") part(.09,.27,1.91,.32,.12,.09,hairMat);
        }
        for (const side of [-1,1]) part(side*.36,.04,1.64,.08,.22,.27,hairMat);
      }
      if (!covered || hair==="long" || hair==="braids" || hair==="pony") {
        if (hair==="long") {
          part(0,-.32,1.28,.68,.20,.60,hairMat);
          for (const side of [-1,1]) part(side*.38,-.06,1.26,.13,.26,.54,hairMat);
          part(0,-.37,1.06,.52,.14,.26,hairMat);
        } else if (hair==="pony") {
          part(0,-.40,1.76,.20,.17,.15,cloth);
          part(0,-.51,1.52,.23,.20,.33,hairMat);
          part(0,-.58-Math.abs(step)*.35,1.22,.17,.17,.34,hairMat);
        } else if (hair==="braids") {
          for (const side of [-1,1]) {
            for (let i=0;i<4;i++) part(side*(.38+(i%2)*.03),.07,1.47-i*.15,.15,.15,.16,hairMat);
            part(side*.39,.07,.86,.12,.12,.09,cloth);
          }
        }
      }
      if (!covered && !capped) {
        if (hair==="bun") form(0,-.10,2.07,[[0,.14],[.13,.21],[.26,.09]],hairMat,.95);
        else if (hair==="curls") {
          for (const [x,y,z] of [[-.31,.14,1.90],[.02,.21,2.01],[.32,.09,1.93],[-.23,-.18,2.04],[.23,-.20,2.02],
            [0,-.04,2.12],[-.40,-.12,1.73],[.40,-.12,1.73],[0,-.38,1.78],[-.26,-.34,1.60],[.26,-.34,1.60]])
            part(x,y,z,.22,.22,.19,hairMat);
        } else if (hair==="mohawk") {
          for (const [y,z,h] of [[.22,2.04,.19],[.08,2.08,.30],[-.08,2.07,.34],[-.24,1.99,.29],[-.35,1.82,.24]])
            part(0,y,z,.13,.17,h,hairMat);
        }
      }
    }

    // ---- headwear ------------------------------------------------------------
    up=0;
    if (hat!=="plume") { up=.20; swell=1.1; }
    if (hat==="hood") {
      // Open at the front, so the face looks out.
      part(0,-.27,1.34,.74,.22,.66,cloth);
      for (const side of [-1,1]) part(side*.37,.0,1.36,.11,.44,.58,cloth);
      form(0,-.06,1.86,[[0,.44],[.16,.37],[.30,.22],[.38,.08]],cloth,.92);
      part(0,.27,1.90,.66,.12,.10,coat);
      part(0,.33,1.92,.12,.05,.07,light);
      part(0,.33,1.28,.19,.10,.11,trim);
    } else if (hat==="brim") {
      form(0,-.015,1.78,[[0,.63],[.07,.66],[.11,.46]],cloth,.90);
      form(0,-.035,1.85,[[0,.39],[.22,.34],[.32,.24]],coat,.89);
      form(0,-.035,1.89,[[0,.392],[.07,.38]],trim,.89);
      part(.24,.25,1.93,.09,.06,.11,light);
    } else if (hat==="plume") {
      form(0,0,1.39,[[0,.30],[.16,.37],[.45,.34],[.56,.20]],plate,.91);
      part(0,.292,1.55,.52,.12,.21,materials.visor);
      part(0,.361,1.63,.42,.028,.067,light);
      form(0,-.06-step*.22,1.93,[[0,.16],[.16,.21],[.36,.09],[.48,.026]],light,.59);
    } else if (hat==="kapa") {
      form(0,-.01,1.84,[[0,.36],[.17,.345],[.21,.28]],red,.93);
      form(0,-.01,1.83,[[0,.368],[.06,.368]],black,.93);
      part(.20,-.06,2.00,.10,.10,.07,black);
      part(.36,-.08,1.78,.08,.08,.26,black);
      for (let i=-2;i<=2;i++) part(i*.11,.34,1.90,.06,.04,.06,i%2 ? trim : white);
    } else if (hat==="captain") {
      form(0,0,1.82,[[0,.355],[.10,.36]],black,.93);
      form(0,0,1.92,[[0,.38],[.06,.45],[.15,.43],[.18,.30]],white,.92);
      part(0,.36,1.80,.46,.22,.05,black);
      part(0,.35,1.86,.15,.05,.11,trim);
    } else if (hat==="ballcap") {
      form(0,-.01,1.82,[[0,.37],[.13,.34],[.23,.20],[.25,.06]],coat,.93);
      part(0,.42,1.83,.42,.30,.05,cloth);
      part(0,.31,1.90,.13,.05,.11,white);
      part(0,-.01,2.06,.09,.09,.05,cloth);
    } else if (hat==="beanie") {
      form(0,-.02,1.78,[[0,.38],[.11,.385]],cloth,.94);
      form(0,-.02,1.89,[[0,.36],[.17,.31],[.30,.16],[.34,.05]],coat,.93);
      form(0,-.02,2.21,[[0,.07],[.08,.13],[.16,.06]],white,1);
    } else if (hat==="straw") {
      form(0,0,1.83,[[0,.66],[.05,.67],[.07,.40]],straw,.92);
      form(0,0,1.87,[[0,.37],[.19,.33],[.23,.20]],straw,.92);
      form(0,0,1.90,[[0,.385],[.09,.37]],cloth,.92);
    } else if (hat==="laurel") {
      for (let i=0;i<12;i++) {
        const a=i*Math.PI/6+Math.PI/12;
        if (i===2) continue;
        part(Math.cos(a)*.36,Math.sin(a)*.33,1.78+(i%2)*.045,.14,.11,.09,i%3 ? leaf : trim,a+Math.PI/2);
      }
    } else if (hat==="galea") {
      form(0,-.02,1.76,[[0,.39],[.17,.36],[.30,.23],[.35,.08]],plate,.94);
      part(0,.33,1.76,.56,.08,.08,trim);
      for (const side of [-1,1]) part(side*.33,.12,1.38,.09,.24,.42,plate);
      part(0,-.33,1.52,.58,.16,.26,plate);
      for (let i=0;i<6;i++) {
        const y=.24-i*.11;
        part(0,y,2.06-Math.abs(i-2)*.03,.11,.12,.07,trim);
        part(0,y,2.13-Math.abs(i-2)*.03,.10,.12,.22-Math.abs(i-2)*.025,red);
      }
    } else if (hat==="crown") {
      form(0,-.01,1.84,[[0,.35],[.14,.37]],trim,.93);
      for (let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        part(Math.cos(a)*.34,Math.sin(a)*.32,1.97,.10,.10,i%2 ? .11 : .21,trim,a);
      }
      part(0,.35,1.88,.09,.05,.08,light);
    } else if (hat==="wizard") {
      form(0,-.01,1.81,[[0,.64],[.06,.65],[.09,.38]],cloth,.92);
      form(0,-.02,1.86,[[0,.39],[.28,.27],[.55,.15]],coat,.93);
      form(.05+step*.1,-.10,2.40,[[0,.155],[.22,.08],[.34,.02]],coat,1);
      form(0,-.02,1.90,[[0,.40],[.09,.37]],trim,.93);
      for (const [x,z] of [[-.14,2.08],[.12,2.24]]) part(x,.25,z,.08,.05,.08,light);
    }

    up=0; swell=1;

    // ---- in your hand --------------------------------------------------------
    const lift=cast*.44;
    const reach=.12+cast*.36-step*.5;
    const item=look.held;
    // Whatever is carried is put away while both hands are busy.
    if (beam) return mesh;
    if (item==="staff") {
      part(.65,reach,.08+lift,.076,.08,1.62,trim);
      part(.54,reach,.92+lift,.26,.16,.17,outfit==="mail" ? plate : skin);
      form(.65,reach,1.65+lift,[[0,.11],[.10,.20],[.20,.16]],trim);
      form(.65,reach,1.82+lift,[[0,.09],[.18,.145],[.43,.015]],light);
    } else {
      // The hand that holds it, and the item itself.
      const hand=step*.82+cast*.28;
      const fist=(z,x=.54)=>part(x,reach,z+lift,.22,.17,.16,outfit==="mail" ? plate : skin);
      if (item==="trident") {
        part(.65,reach,.08+lift,.07,.07,1.82,wood);
        fist(.92);
        part(.65,reach,1.86+lift,.44,.08,.09,trim);
        for (const dx of [-.18,0,.18]) part(.65+dx,reach,1.93+lift,.07,.07,dx ? .30 : .44,plate);
      } else if (item==="oar") {
        part(.65,reach,.40+lift,.08,.08,1.34,wood);
        fist(.92);
        part(.65,reach,.06+lift,.26,.06,.46,wood);
        part(.65,reach,.14+lift,.27,.07,.09,cloth);
        part(.65,reach,1.74+lift,.20,.10,.09,wood);
      } else if (item==="rod") {
        for (let i=0;i<8;i++) part(.60+i*.022,reach+i*.07,.66+i*.19+lift,.065,.065,.22,i<2 ? leather : wood);
        fist(.78,.52);
        for (let i=0;i<6;i++) part(.76,reach+.55,1.90-i*.17+lift,.025,.025,.18,white);
        part(.76,reach+.55,.86+lift,.10,.10,.11,red);
        part(.76,reach+.55,.97+lift,.08,.08,.06,white);
      } else if (item==="sword") {
        fist(.74);
        part(.62,reach,.66+lift,.11,.11,.20,leather);
        part(.62,reach,.85+lift,.42,.12,.09,trim);
        part(.62,reach,.93+lift,.19,.07,.86,plate);
        part(.62,reach,1.79+lift,.10,.06,.14,white);
      } else if (item==="lantern") {
        fist(.84,.56);
        part(.66,reach,.72+lift,.05,.05,.16,trim);
        form(.66,reach,.38+lift,[[0,.12],[.05,.17]],trim);
        part(.66,reach,.43+lift,.22,.22,.24,light);
        form(.66,reach,.66+lift,[[0,.17],[.10,.05]],trim);
      } else if (item==="picigin") {
        const toss=moving ? Math.abs(Math.sin(time*7))*.22 : 0;
        part(.48,hand,.77,.18,.24,.14,skin);
        form(.66,reach+.10,.88+lift+toss,[[0,.07],[.08,.21],[.22,.21],[.30,.07]],yellow);
        part(.66,reach+.10,.99+lift+toss,.44,.44,.07,red);
      } else if (item==="gelato") {
        fist(.80,.52);
        form(.62,reach+.10,.82+lift,[[0,.03],[.34,.18]],wafer);
        form(.62,reach+.10,1.15+lift,[[0,.20],[.15,.20],[.22,.08]],dye(232,120,160));
        form(.62,reach+.10,1.34+lift,[[0,.16],[.14,.14],[.21,.04]],cream);
      }
    }
    if (pose.bare) return mesh;
    companion(look.companion);
    aura(look.aura);
    return mesh;

    // ---- who walks beside you ------------------------------------------------
    function companion(kind) {
      if (kind==="none") return;
      const hop=moving ? Math.abs(Math.sin(time*11))*.09 : 0;
      const wag=Math.sin(time*(moving ? 14 : 5))*.07;
      const run=moving ? Math.sin(time*11)*.07 : 0;
      const cx=-.82, cy=-.22;
      const big=kind==="tovar" ? 1.08 : 1.2;
      const at=(x,y,z,w,d,h,mat)=>free(cx+x*big,cy+y*big,
        kind==="gull" || kind==="wisp" ? z+hop+(h*big-h)/2 : z*big+hop,w*big,d*big,h*big,mat);
      const legs=(spread,long,tall,mat)=>{
        for (const [x,y,s] of [[-1,1,1],[1,1,-1],[-1,-1,-1],[1,-1,1]]) at(x*spread,y*long+s*run,0,.09,.09,tall,mat);
      };
      if (kind==="cat") {
        const fur=dye(226,142,62), pale=dye(248,226,196);
        legs(.08,.14,.17,fur);
        at(0,0,.15,.24,.42,.20,fur);
        at(0,.22,.30,.27,.24,.22,fur);
        at(0,.34,.31,.14,.06,.10,pale);
        for (const side of [-1,1]) {
          at(side*.09,.22,.51,.08,.07,.11,fur);
          at(side*.07,.35,.43,.05,.04,.05,black);
        }
        for (const y of [-.12,.04]) at(0,y,.345,.25,.06,.03,dye(160,86,40));
        at(0,-.23,.28,.07,.08,.22,fur);
        at(wag,-.27,.48,.07,.08,.20,fur);
        at(wag*2,-.27,.66,.07,.08,.09,pale);
      } else if (kind==="gull") {
        const float=1.55+Math.sin(time*3)*.11, beat=Math.sin(time*(moving ? 11 : 6))*.13;
        at(0,0,float,.22,.42,.20,white);
        at(0,.23,float+.14,.19,.19,.18,white);
        at(0,.38,float+.18,.07,.16,.07,yellow);
        for (const side of [-1,1]) {
          at(side*.21,-.02,float+.11+beat*.5,.22,.26,.06,dye(188,196,206));
          at(side*.40,-.05,float+.12+beat,.18,.20,.05,dye(150,160,172));
          at(side*.52,-.07,float+.13+beat*1.3,.09,.14,.05,black);
          at(side*.085,.28,float+.25,.04,.04,.04,black);
        }
        at(0,-.28,float+.04,.16,.18,.08,white);
      } else if (kind==="tovar") {
        const fur=dye(146,134,124), pale=dye(220,210,196), mane=dye(70,62,58);
        legs(.12,.22,.34,fur);
        at(0,0,.32,.34,.62,.30,fur);
        at(0,.31,.50,.20,.20,.34,fur);
        at(0,.40,.76,.26,.34,.25,fur);
        at(0,.60,.76,.20,.16,.17,pale);
        for (const side of [-1,1]) {
          at(side*.11,.33,1.00,.08,.08,.30,fur);
          at(side*.11,.35,1.04,.04,.07,.20,pale);
          at(side*.135,.50,.90,.04,.06,.06,black);
          at(side*.19,-.02,.36,.11,.28,.22,straw);
        }
        at(0,.28,.82,.08,.20,.14,mane);
        at(wag*.6,-.34,.30,.07,.08,.28,mane);
        at(0,-.02,.61,.38,.30,.06,cloth);
      } else if (kind==="wisp") {
        const x=Math.cos(time*1.6)*.18, y=Math.sin(time*1.6)*.18, z=1.62+Math.sin(time*2.7)*.14;
        at(x,y,z,.22,.22,.22,light);
        at(x,y,z+.22,.10,.10,.09,white);
        for (let i=1;i<=3;i++) at(Math.cos(time*1.6-i*.55)*.18,Math.sin(time*1.6-i*.55)*.18,z-i*.11,.14-i*.028,.14-i*.028,.11,light);
      }
    }

    function aura(kind) {
      if (kind==="none") return;
      const mats={fireflies:[dye(232,255,130),dye(255,226,110)],spray:[dye(200,240,255),dye(100,200,232)],
        petals:[dye(244,128,172),dye(255,196,214)],embers:[dye(255,120,50),dye(255,208,90)],
        stars:[dye(255,244,190),light]}[kind];
      for (let i=0;i<9;i++) {
        const turn=time*(kind==="spray" ? 1.5 : kind==="stars" ? .5 : .8)+i*2.39996;
        const cycle=(time*(kind==="petals" ? .28 : .42)+i*.211)%1;
        const radius=.62+(i%3)*.13;
        const x=Math.cos(turn)*radius, y=Math.sin(turn)*radius;
        const z=kind==="fireflies" ? .55+(i%4)*.38+Math.sin(time*2+i)*.16 :
          kind==="petals" ? 2.15-cycle*2.05 :
          kind==="spray" ? .08+Math.sin(cycle*Math.PI)*.52 :
          kind==="stars" ? 1.0+(i%5)*.30+Math.sin(time*1.4+i*2)*.08 : .10+cycle*2.0;
        const size=kind==="embers" ? .12*(1-cycle*.6) : kind==="stars" ? .07+.05*Math.abs(Math.sin(time*3+i)) : .09;
        const mat=mats[i%2];
        free(x,y,z,size,size,size,mat,turn);
        if (kind==="stars") {
          free(x,y,z+size*.35,size*2.3,size*.35,size*.35,mat);
          free(x,y,z-size*.7,size*.35,size*.35,size*2.3,mat);
        }
      }
    }
  }

  // How high the name plate has to float to clear the head and what is on it.
  const tops={wizard:3.08,galea:2.76,crown:2.62,beanie:2.76,captain:2.64};
  const headTop=appearance=>{
    const look=lookOf(appearance);
    return Math.max(2.3,(tops[look.hat] ?? 2.56)*builds[look.build].h);
  };

  Object.assign(World,{headTop,avatar,looks,looksDefaults:defaults,presets,lookOf,cloaks,lights,headwear});
})();
