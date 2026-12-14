"use strict";

// THE MONSTER SLOT. The fight, the move to Pula, the arena, the gate and the
// return (encounter.js, pula-stage.js) only know what is listed here. To swap in
// the final monster, write its art and moves and point this file at them.
//
// Anubis shares the palace effects and the two-stage encounter.
//
// art    how it looks and arrives (see devourer.js for each one):
//          spot, facing, mark, footprint, frame     where it stands in Roman Split
//          beats, calmEnd, pose(t)                  its entrance, and `pose(99)` once formed
//          model(pose,time,{calm,place,act})        → {mesh,glows,raised}
//          glowColor, warnings(), attacks()         light and ground warnings
//          statues, stepStatues                     Grgur and the sphinx in its entrance
//          optional: ground, scars, stream, arcs, wisps, scatter, stepGrit, drawGrit, clearGrit
//        The move to Pula and its end also pose it: `act` may hold any of
//        {lean, maw, spread, raise, pace}. A new model can ignore what it lacks.
// moves  how it fights (see devourer-fight.js):
//          create(spot,facing) → {reset,place,step,pose,threats,state,exposed}
//            state    must keep x, y, facing, pace and act (null between attacks)
//            exposed  true while a missed attack leaves it open
//          footprint(where)    the tiles under it
const Boss={
  name:"Anubis",
  maxHp:900,
  // The share of its health at which the fight moves to the Pula Arena.
  crossAt:.3,
  // Damage is multiplied by this while a missed blow leaves it open.
  openingBonus:2,
  // How near a bolt or a blast must come, from the middle of it.
  hitRadius:1.05,
  labelHeight:4.9,
  art:Devourer,
  moves:DevourerFight
};
