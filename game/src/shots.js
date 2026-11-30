// shots.js — deterministic, self-contained scenes for the four capture routes.
// Revision 1: shotMode freezes simulation after staging, so a capture always
// shows the intended dramatic frame instead of a later idle pose.
// Revision 2: the four routes share one reset and then override health, meter,
// timers and effects, so each capture is dramatic yet reproducible.
// Staged impact text is smaller, higher and offset so faces stay clear.
// Stunned fighters keep a restrained flash and the winner panel says K.O.
// Popups now clear the stretched fighters and sit farther outward.
// Shot routes, popup sizes and determinism stay exactly as staged.
(function (NS) {
  'use strict';

  const P = NS.PALETTE;
  const GROUND = NS.GROUND;

  function poseAttack(f, moveId, frame) {
    f.state = 'attack';
    f.move = NS.moveFor(f.id, moveId);
    f.moveId = moveId;
    f.moveFrame = frame;
    f.moveHitDone = true;
    f.moveSpawnDone = true;
  }

  function poseStun(f, frames) {
    f.state = 'hitstun';
    f.stun = frames;
    f.flash = 2;
  }

  function applyShot(state, name) {
    state.shotMode = true;
    state.shotName = name || 'title';
    const a = state.fighters[0];
    const b = state.fighters[1];
    NS.resetFighter(a, 470, 1);
    NS.resetFighter(b, 810, -1);
    a.hp = 100;
    b.hp = 100;
    a.meter = 0;
    b.meter = 0;
    a.facing = 1;
    b.facing = -1;
    state.projectiles.length = 0;
    state.popups.length = 0;
    NS.clearEffects(state.effects);
    state.phase = 'fight';
    state.phaseFrame = 0;
    state.shake = 0;
    state.freeze = 0;
    state.hitstop = 0;
    state.timer = 3600;
    state.round = 1;
    state.wins = [0, 0];
    state.winner = -1;

    if (name === 'title') {
      state.phase = 'title';
      a.x = 470;
      b.x = 810;
      a.state = 'victory';
      b.state = 'victory';
      a.victoryFrame = 46;
      b.victoryFrame = 46;
      NS.emitFlash(state.effects, 470, GROUND - 96, P.cyan, 70);
      NS.emitFlash(state.effects, 810, GROUND - 96, P.magenta, 70);
    } else if (name === 'fight') {
      a.x = 554;
      b.x = 666;
      a.hp = 64;
      b.hp = 38;
      a.meter = 46;
      b.meter = 22;
      a.combo = 2;
      a.comboTimer = 60;
      poseAttack(a, 'heavy', 12);
      poseStun(b, 22);
      state.shake = 9;
      state.timer = 42 * 60;
      NS.emitHitBurst(state.effects, 626, GROUND - 62, P.cyan, 28, state.rng, 190);
      NS.emitFlash(state.effects, 626, GROUND - 62, P.cyan, 82);
      NS.addPopup(state, 'ARC BREAKER x2', 430, GROUND - 235, P.cyan, 24);
    } else if (name === 'special') {
      a.x = 520;
      b.x = 700;
      a.hp = 78;
      b.hp = 14;
      a.meter = 100;
      b.meter = 62;
      a.combo = 3;
      a.comboTimer = 70;
      poseAttack(a, 'special', 19);
      poseStun(b, 34);
      state.round = 2;
      state.timer = 18 * 60;
      state.shake = 16;
      NS.flashScreen(state.effects, P.amber, 12);
      NS.emitFlash(state.effects, 700, GROUND - 66, P.amber, 190);
      NS.emitHitBurst(state.effects, 700, GROUND - 66, P.amber, 52, state.rng, 280);
      NS.addPopup(state, 'OVERLOAD! x3', 900, GROUND - 245, P.amber, 26);
    } else if (name === 'ko') {
      a.x = 556;
      b.x = 822;
      a.hp = 56;
      b.hp = 0;
      a.meter = 34;
      b.meter = 18;
      a.state = 'victory';
      a.victoryFrame = 48;
      b.state = 'ko';
      b.koFrame = 38;
      state.phase = 'over';
      state.wins = [2, 1];
      state.winner = 0;
      state.round = 3;
      state.shake = 18;
      state.freeze = 44;
      NS.flashScreen(state.effects, P.white, 14);
      NS.emitFlash(state.effects, 822, GROUND - 56, P.amber, 150);
      NS.emitHitBurst(state.effects, 822, GROUND - 54, P.magenta, 40, state.rng, 230);
    }
    return state;
  }

  NS.applyShot = applyShot;
})(globalThis.NEON = globalThis.NEON || {});
