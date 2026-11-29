// combat.js — rounds, hit resolution, blocking, projectiles, hitstop and K.O. flow.
// Revision 1: hits route through one applyHit function, so chip damage,
// hitstop, meter gain, combos and K.O. behave identically for all moves.
// Revision 2: hitstop is measured in 4-5 frames (about 67-83 ms); the longer
// celebratory freeze happens only after a K.O.
(function (NS) {
  'use strict';

  const GROUND = NS.GROUND;
  const P = NS.PALETTE;

  function createMatch(rng, seed) {
    const state = {
      rng: rng, seed: seed, tick: 0, timer: 3600,
      shakeRng: NS.makeRng((seed + 0xabc) >>> 0),
      stage: NS.buildStage(seed),
      effects: NS.createEffects(),
      fighters: [NS.createFighter('volt', 430, 1), NS.createFighter('anvil', 850, -1)],
      projectiles: [], popups: [],
      phase: 'title', phaseFrame: 0, introFrames: 0, koFrames: 0,
      hitstop: 0, shake: 0, freeze: 0,
      round: 1, wins: [0, 0], winner: -1, aiEnabled: true,
      ai: { think: 0, cooldown: 0, intent: { left: false, right: false, jump: false, block: false, move: null } },
      shotMode: false, shotName: '',
    };
    return state;
  }

  function addPopup(state, text, x, y, color, size) {
    state.popups.push({ text: text, x: x, y: y, color: color, size: size, life: 72, maxLife: 72 });
    if (state.popups.length > 6) state.popups.shift();
  }

  function stepPopups(state) {
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.y -= 0.55;
      p.life--;
      if (p.life <= 0) state.popups.splice(i, 1);
    }
  }

  function startRound(state) {
    const a = state.fighters[0];
    const b = state.fighters[1];
    NS.resetFighter(a, 430, 1);
    NS.resetFighter(b, 850, -1);
    a.hp = 100;
    b.hp = 100;
    a.meter = 0;
    b.meter = 0;
    state.projectiles.length = 0;
    state.popups.length = 0;
    NS.clearEffects(state.effects);
    state.phase = 'intro';
    state.phaseFrame = 0;
    state.timer = 3600;
    state.introFrames = 118;
    state.koFrames = 0;
    state.hitstop = 0;
    state.shake = 0;
    state.freeze = 0;
    state.winner = -1;
    state.ai.think = 0;
    state.ai.cooldown = 0;
    NS.audio.play('start');
  }

  function resetMatch(state) {
    state.wins = [0, 0];
    state.round = 1;
    startRound(state);
  }

  function idleIntent() {
    return { left: false, right: false, jump: false, block: false, move: null };
  }

  function triggerKO(state, attacker, defender) {
    defender.hp = 0;
    defender.state = 'ko';
    defender.koFrame = 0;
    defender.move = null;
    state.phase = 'ko';
    state.koFrames = 82;
    state.freeze = 48;
    state.winner = attacker.id === 'volt' ? 0 : 1;
    state.wins[state.winner]++;
    state.shake = 24;
    NS.flashScreen(state.effects, P.white, 18);
    NS.emitFlash(state.effects, defender.x, GROUND - 64, P.amber, 150);
    NS.emitHitBurst(state.effects, defender.x, GROUND - 60, P.amber, 44, state.rng, 260);
    addPopup(state, 'K.O.', 640, 154, P.amber, 76);
    NS.audio.play('ko');
  }

  function applyHit(state, attacker, defender, move, x, y) {
    const guarding = defender.blockHeld && defender.facing === -attacker.facing && defender.hp > 0;
    const color = NS.moveColor(attacker.id, move.kind);
    if (guarding) {
      const chip = Math.max(1, Math.round(move.damage * 0.12));
      defender.hp = Math.max(0, defender.hp - chip);
      defender.state = 'blockstun';
      defender.stun = move.blockStun;
      defender.vx = attacker.facing * move.push * 0.55;
      attacker.meter = Math.min(100, attacker.meter + Math.round(move.meterGain * 0.5));
      defender.meter = Math.min(100, defender.meter + 7);
      state.hitstop = 3;
      state.shake = 4;
      NS.emitBlockSparks(state.effects, x, y, P.amber);
      NS.audio.play('block');
      addPopup(state, 'BLOCK', x, y - 18, P.amber, 20);
      if (defender.hp <= 0) triggerKO(state, attacker, defender);
      return;
    }

    if (defender.state === 'hitstun') {
      attacker.combo++;
      attacker.comboTimer = 76;
    } else {
      attacker.combo = 1;
      attacker.comboTimer = 76;
    }
    const scaled = Math.max(3, Math.round(move.damage * Math.max(0.55, 1 - (attacker.combo - 1) * 0.09)));
    defender.hp = Math.max(0, defender.hp - scaled);
    defender.state = 'hitstun';
    defender.stun = move.hitStun;
    defender.vx = attacker.facing * move.push;
    defender.blockHeld = false;
    defender.flash = 8;
    attacker.meter = Math.min(100, attacker.meter + move.meterGain);
    defender.meter = Math.min(100, defender.meter + 5);

    state.hitstop = move.hitstop;
    state.shake = move.kind === 'special' ? 17 : move.kind === 'heavy' ? 10 : 6;
    NS.emitHitBurst(state.effects, x, y, color, move.kind === 'special' ? 40 : 20, state.rng, move.kind === 'special' ? 250 : 150);
    NS.emitFlash(state.effects, x, y, color, move.kind === 'special' ? 130 : 66);
    NS.audio.play(move.kind === 'special' ? 'special' : 'hit');
    const comboText = attacker.combo > 1 ? '  x' + attacker.combo : '';
    addPopup(state, move.label + comboText, x, y - 24, color, move.kind === 'special' ? 32 : 24);
    if (defender.hp <= 0) triggerKO(state, attacker, defender);
  }

  function tryMeleeHit(state, attacker, defender, move) {
    if (defender.hp <= 0) return;
    const dx = (defender.x - attacker.x) * attacker.facing;
    if (dx < 0 || dx > move.reach) return;
    if (move.height === 'low' && defender.y < -16) return;
    attacker.moveHitDone = true;
    const x = attacker.x + attacker.facing * Math.min(dx, move.reach);
    const y = GROUND + defender.y - (move.height === 'low' ? 24 : 62);
    applyHit(state, attacker, defender, move, x, y);
  }

  function spawnProjectile(state, attacker, move) {
    const owner = attacker.id === 'volt' ? 0 : 1;
    state.projectiles.push({
      x: attacker.x + attacker.facing * 34, y: GROUND - 58,
      dir: attacker.facing, speed: move.speed, owner: owner,
      life: 86, move: move, color: NS.moveColor(attacker.id, move.kind),
    });
    NS.audio.play('projectile');
    NS.emitFlash(state.effects, attacker.x + attacker.facing * 30, GROUND - 58, NS.moveColor(attacker.id, move.kind), 40);
  }

  function stepProjectiles(state) {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.dir * p.speed;
      p.life--;
      if (p.life <= 0 || p.x < 30 || p.x > 1250) {
        state.projectiles.splice(i, 1);
        continue;
      }
      const defender = state.fighters[1 - p.owner];
      const attacker = state.fighters[p.owner];
      if (defender.hp <= 0 || defender.y < -56) continue;
      if (Math.abs(p.x - defender.x) < 26) {
        applyHit(state, attacker, defender, p.move, p.x, GROUND + defender.y - 60);
        state.projectiles.splice(i, 1);
      }
    }
  }

  function resolveTimeout(state) {
    const a = state.fighters[0];
    const b = state.fighters[1];
    state.timer = 0;
    addPopup(state, 'TIME UP', 640, 160, P.amber, 46);
    if (a.hp === b.hp) {
      startRound(state);
      return;
    }
    const winner = a.hp > b.hp ? a : b;
    const loser = a.hp > b.hp ? b : a;
    loser.hp = 0;
    triggerKO(state, winner, loser);
  }

  function stepIdleFighters(state) {
    for (const f of state.fighters) NS.stepFighter(f, idleIntent(), state);
  }

  function stepMatch(state, controls) {
    state.tick++;
    NS.stepStage(state);
    NS.stepEffects(state.effects, state.rng);
    stepPopups(state);
    if (state.shake > 0) state.shake--;
    if (state.freeze > 0) state.freeze--;

    if (state.phase === 'title' || state.phase === 'over') {
      stepIdleFighters(state);
      return;
    }
    if (state.phase === 'intro') {
      state.introFrames--;
      stepIdleFighters(state);
      if (state.introFrames <= 0) {
        state.phase = 'fight';
        state.phaseFrame = 0;
      }
      return;
    }
    if (state.phase === 'ko') {
      state.koFrames--;
      if (state.koFrames <= 0) {
        if (state.wins[state.winner] >= 2) {
          state.phase = 'over';
          state.phaseFrame = 0;
          NS.audio.play('win');
        } else {
          state.round++;
          startRound(state);
        }
      }
      return;
    }
    if (state.hitstop > 0) {
      state.hitstop--;
      return;
    }

    state.phaseFrame++;
    state.timer--;
    const p2Intent = state.aiEnabled ? NS.computeAIIntent(state) : controls.p2;
    NS.stepFighter(state.fighters[0], controls.p1, state);
    NS.stepFighter(state.fighters[1], p2Intent, state);

    for (const f of state.fighters) {
      if (f.state !== 'attack' || !f.move) continue;
      const move = f.move;
      if (move.kind === 'projectile' && !f.moveSpawnDone && f.moveFrame >= move.startup) {
        f.moveSpawnDone = true;
        spawnProjectile(state, f, move);
      }
      const foe = state.fighters[f.id === 'volt' ? 1 : 0];
      if (move.kind !== 'projectile' && !f.moveHitDone && f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active) {
        tryMeleeHit(state, f, foe, move);
      }
    }
    stepProjectiles(state);
    if (state.timer <= 0 && state.phase === 'fight') resolveTimeout(state);
  }

  NS.createMatch = createMatch;
  NS.startRound = startRound;
  NS.resetMatch = resetMatch;
  NS.addPopup = addPopup;
  NS.stepMatch = stepMatch;
})(globalThis.NEON = globalThis.NEON || {});
