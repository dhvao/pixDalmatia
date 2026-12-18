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
  const metals={
    silver:{label:"Silver",plate:materials.silver,trim:materials.brass},
    gold:{label:"Gold",plate:dye(246,204,92),trim:dye(255,236,160)},
    bronze:{label:"Bronze",plate:dye(176,118,70),trim:dye(226,170,100)},
    iron:{label:"Black iron",plate:dye(80,86,98),trim:dye(150,156,168)},
    rose:{label:"Rose gold",plate:dye(228,164,148),trim:dye(255,214,186)},
    verdigris:{label:"Verdigris",plate:dye(96,166,146),trim:dye(214,178,98)}
  };

  const plain=names=>Object.fromEntries(Object.entries(names).map(([key,label])=>[key,{label}]));
  const builds={regular:{label:"Regular",w:1,h:1},slim:{label:"Slim",w:.86,h:1.02},
    broad:{label:"Broad",w:1.17,h:.99},tall:{label:"Tall",w:.98,h:1.11},small:{label:"Small",w:.9,h:.86}};
  const helds=plain({staff:"Lantern staff",trident:"Trident",sword:"Sword",oar:"Oar",rod:"Fishing rod",
    lantern:"Hand lantern",picigin:"Picigin ball",gelato:"Sladoled",none:"Empty hands"});
  const backs=plain({none:"Nothing",sword:"Back blade",shield:"Round shield",pack:"Rucksack",
    mandolin:"Mandolin",surf:"Surfboard",wings:"Gull wings"});
  const auras=plain({none:"None",fireflies:"Fireflies",spray:"Sea spray",petals:"Oleander petals",embers:"Embers",stars:"Little stars"});

  // Field name → what the editor calls it and what it offers. The order of the
  // options is the order of the buttons.
  const figures=plain({wandererM:"Shadow Wanderer",wandererF:"Veil Wanderer"});
  const looks={
    figure:{label:"Figure",options:figures},
    cloak:{label:"Cloth colour",options:cloaks,swatch:entry=>entry.coat.color},
    metal:{label:"Metal",options:metals,swatch:entry=>entry.plate.color},
    light:{label:"Glow",options:lights,swatch:entry=>entry.material.color},
    capeColor:{label:"Scarf and ribbon colour",options:cloaks,swatch:entry=>entry.coat.color},
    build:{label:"Build",options:builds},
    held:{label:"In hand",options:helds},
    back:{label:"On your back",options:backs},
    aura:{label:"Aura",options:auras}
  };
  // The player starts as the Shadow Wanderer (wanderer.js).
  const defaults={figure:"wandererM",cloak:"ink",metal:"iron",light:"tide",capeColor:"navy",build:"regular",
    held:"none",back:"none",aura:"none"};

  // Ready-made Wanderers. Each is laid over the defaults.
  const preset=(label,set)=>({label,look:{...defaults,...set}});
  const presets={
    shadow:preset("Shadow Wanderer",{}),
    veil:preset("Veil Wanderer",{figure:"wandererF",light:"iris",metal:"rose",capeColor:"violet"}),
    ember:preset("Ember Wanderer",{light:"ember",metal:"bronze",capeColor:"coral"}),
    frost:preset("Frost Wanderer",{figure:"wandererF",light:"frost",metal:"silver",cloak:"navy",capeColor:"lagoon"}),
    verdant:preset("Verdant Wanderer",{light:"leaf",metal:"verdigris",cloak:"ink",capeColor:"laurel",aura:"fireflies"}),
    dusk:preset("Dusk Wanderer",{figure:"wandererF",light:"ember",metal:"gold",cloak:"ink",capeColor:"madder",aura:"embers"})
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
    // Drifting things keep their own size.
    const free=(x,y,z,w,d,h,mat,turn=0)=>box(mesh,...pos(x,y),z,w,d,h,mat,1,angle+turn);
    const {cloth,coat}=cloaks[look.cloak];
    const light=lights[look.light].material;
    const {plate,trim}=metals[look.metal];
    // The Wanderers (wanderer.js) bring their own legs, clothes, arms and head.
    World.wanderer({part,form,free,time,moving,step,cast,beam,thrust,look});
    const grip=World.wandererPalette(look).plate;
    const sway=Math.abs(step)*.35;

    // ---- on your back --------------------------------------------------------
    const bz=0;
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

    up=0; swell=1;

    // ---- in your hand --------------------------------------------------------
    const lift=cast*.44;
    const reach=.12+cast*.36-step*.5;
    const item=look.held;
    // Whatever is carried is put away while both hands are busy.
    if (beam) return mesh;
    if (item==="staff") {
      part(.65,reach,.08+lift,.076,.08,1.62,trim);
      part(.54,reach,.92+lift,.26,.16,.17,grip);
      form(.65,reach,1.65+lift,[[0,.11],[.10,.20],[.20,.16]],trim);
      form(.65,reach,1.82+lift,[[0,.09],[.18,.145],[.43,.015]],light);
    } else {
      // The hand that holds it, and the item itself.
      const hand=step*.82+cast*.28;
      const fist=(z,x=.54)=>part(x,reach,z+lift,.22,.17,.16,grip);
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
        part(.48,hand,.77,.18,.24,.14,grip);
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
    aura(look.aura);
    return mesh;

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

  // How high the name plate has to float to clear the antlers or the moon crown.
  const headTop=appearance=>{
    const look=lookOf(appearance);
    return (look.figure==="wandererM" ? 3.12 : 2.72)*builds[look.build].h;
  };

  Object.assign(World,{headTop,avatar,looks,looksDefaults:defaults,presets,lookOf,cloaks,lights,metals});
})();
