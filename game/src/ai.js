// ai.js — a readable, seeded opponent: guards threats, closes distance, mixes moves.
// Revision 1: the AI thinks on a seeded interval and holds its intent between
// decisions, giving it guards and spacing without random twitching.
// Revision 2: the AI reads projectile direction and opponent startup frames,
// which lets it guard or hop over attacks instead of blindly swinging.
(function (NS) {
  'use strict';

  function emptyIntent() {
    return { left: false, right: false, jump: false, block: false, move: null };
  }

  function computeAIIntent(state) {
    const ai = state.ai;
    const me = state.fighters[1];
    const foe = state.fighters[0];
    if (ai.cooldown > 0) ai.cooldown--;
    if (me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'ko') {
      ai.intent = emptyIntent();
      return ai.intent;
    }
    if (ai.think > 0) {
      ai.think--;
      return ai.intent;
    }
    ai.think = 6 + Math.floor(state.rng() * 9);

    const dist = foe.x - me.x;
    const abs = Math.abs(dist);
    const toward = dist > 0 ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    const intent = emptyIntent();
    const rng = state.rng;

    const attacking = foe.state === 'attack' && foe.move &&
      dist * foe.facing > 0 &&
      abs < foe.move.reach + 46 &&
      foe.moveFrame >= foe.move.startup - 5 &&
      foe.moveFrame < foe.move.startup + foe.move.active + 5;
    const incoming = state.projectiles.some(function (p) {
      return p.owner === 0 && (me.x - p.x) * p.dir > 0 && Math.abs(me.x - p.x) < 280;
    });

    if ((attacking || incoming) && rng() < 0.82) {
      intent.block = true;
    } else if (incoming && rng() < 0.55) {
      intent.jump = true;
    } else if (abs > 300) {
      intent[toward] = true;
      if (abs > 440 && rng() < 0.32) intent.move = 'projectile';
    } else if (abs > 150) {
      if (rng() < 0.68) intent[toward] = true;
      else intent[away] = true;
      if (rng() < 0.17) intent.move = 'dash';
    } else {
      const roll = rng();
      if (roll < 0.3) intent.move = 'jab';
      else if (roll < 0.52) intent.move = 'heavy';
      else if (roll < 0.72) intent.move = 'sweep';
      else if (roll < 0.84) intent.move = 'dash';
      else if (roll < 0.92) intent.move = 'projectile';
      else intent[toward] = true;
    }

    if (me.meter >= 50 && abs < 250 && rng() < 0.18 && ai.cooldown === 0) intent.move = 'special';
    if (intent.move) ai.cooldown = 34;
    ai.intent = intent;
    return intent;
  }

  NS.computeAIIntent = computeAIIntent;
})(globalThis.NEON = globalThis.NEON || {});
