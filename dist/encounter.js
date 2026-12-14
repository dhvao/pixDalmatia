"use strict";

// The boss fight as a story, whatever the monster is: its health, where it is
// being fought, the one move from Roman Split to the Pula Arena and the ending.
// Nothing here knows how the monster looks or attacks; that is boss.js.
//
//   status  idle (not risen yet) → fighting → won
//   stage   realm (Roman Split) or arena (Pula)
//
// `proxy` is what combat.js sees: an enemy that bolts and TNT can hit. It is the
// same object in both areas, so health carries across the move.
const Encounter=(()=>{
  function create(boss) {
    const state={};
    // Where the monster is, asked every time: the moves own its position and may
    // hand out a new state object (boss.js).
    let body=()=>({x:0,y:0});
    function reset() {
      Object.assign(state,{status:"idle",stage:"realm",hp:boss.maxHp,max:boss.maxHp,
        crossed:false,crossDue:false,exposed:false,
        // Whether the hero is where the monster is (game.js).
        present:false});
      Object.assign(proxy,{hurt:0,fall:0,alert:false,wind:null,recovery:0,stun:0,approach:null});
    }
    // The health at which the fight moves to Pula. It can only happen once, and
    // no single blow can carry past it.
    const threshold=()=>Math.round(state.max*boss.crossAt);
    const floor=()=>state.crossed?0:threshold();
    // How much of a blow lands. combat.js calls this before taking it off.
    function take(amount) {
      if(state.status!=="fighting" || state.crossDue) return 0;
      const real=Math.min(Math.round(amount*(state.exposed?boss.openingBonus:1)),state.hp-floor());
      if(!state.crossed && state.hp-real<=floor()) state.crossDue=true;
      return Math.max(0,real);
    }
    function begin() {
      if(state.status==="idle") state.status="fighting";
    }
    // The move to the arena has started: health and everything else stay.
    function cross() {
      state.crossed=true; state.crossDue=false; state.stage="arena"; state.exposed=false;
    }
    const proxy={
      // `reach` is how much of the usual bolt range its own bulk makes up.
      boss:true,kind:"boss",introduced:true,large:true,labelHeight:boss.labelHeight,hitRadius:boss.hitRadius,reach:boss.hitRadius,
      get x() { return body().x; }, get y() { return body().y; },
      get hp() { return state.hp; }, set hp(value) { state.hp=Math.max(0,value); },
      get maxHp() { return state.max; },
      // Not there to be hit until it has risen, or from anywhere else.
      get dormant() { return state.status==="idle" || !state.present; },
      get inert() { return state.status!=="fighting" || !state.present; },
      take
    };
    reset();
    return {state,reset,begin,cross,take,threshold,proxy,
      follow(where) { body=where; },
      win() { state.status="won"; state.exposed=false; },
      // What combat.js needs from an area that holds this fight.
      encounter:{kinds:{boss:{name:boss.name}},
        create:()=>({enemies:[proxy],stepEnemy(e,dt) {
          e.hurt=Math.max(0,e.hurt-dt);
          if(!e.hp) e.fall=Math.max(0,e.fall-dt);
        }})}
    };
  }
  return {create};
})();
