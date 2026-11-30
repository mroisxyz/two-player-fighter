// fighter.js — two distinct vector silhouettes and their shared state machine.
// Revision 1: attackPose maps startup/active/recovery frames to one number,
// which keeps the two silhouettes animated by the same state machine.
// Revision 2: the courier and the machine share hitstun, blockstun, jump and
// dash frames but never share a silhouette or a move name.
// Hit flashes now read as a soft glow that hugs each fighter's silhouette.
// Additive fill and a thin outline replace the old solid white rectangle.
(function (NS) {
  'use strict';

  const GROUND = NS.GROUND;

  function createFighter(id, x, facing) {
    const f = {
      id: id, name: id === 'volt' ? 'VOLT' : 'ANVIL',
      x: x, homeX: x, facing: facing, y: 0, vy: 0, vx: 0,
      walkPhase: 0, hp: 100, meter: 0,
      state: 'idle', stateFrame: 0, stun: 0, blockHeld: false,
      move: null, moveId: '', moveFrame: 0, moveHitDone: false, moveSpawnDone: false,
      combo: 0, comboTimer: 0, flash: 0, koFrame: 0, victoryFrame: 0, afterimageClock: 0,
    };
    return f;
  }

  function resetFighter(f, x, facing) {
    f.x = x;
    f.homeX = x;
    f.facing = facing;
    f.y = 0;
    f.vy = 0;
    f.vx = 0;
    f.walkPhase = 0;
    f.state = 'idle';
    f.stateFrame = 0;
    f.stun = 0;
    f.blockHeld = false;
    f.move = null;
    f.moveId = '';
    f.moveFrame = 0;
    f.moveHitDone = false;
    f.moveSpawnDone = false;
    f.combo = 0;
    f.comboTimer = 0;
    f.flash = 0;
    f.koFrame = 0;
    f.victoryFrame = 0;
    f.afterimageClock = 0;
  }

  function startMove(f, moveId) {
    const move = NS.moveFor(f.id, moveId);
    if (!move) return false;
    if (move.meterCost && f.meter < move.meterCost) return false;
    if (move.meterCost) f.meter -= move.meterCost;
    f.state = 'attack';
    f.stateFrame = 0;
    f.move = move;
    f.moveId = moveId;
    f.moveFrame = 0;
    f.moveHitDone = false;
    f.moveSpawnDone = false;
    return true;
  }

  function stepFighter(f, intent, state) {
    f.stateFrame++;
    if (f.flash > 0) f.flash--;
    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer === 0) f.combo = 0;
    }
    if (f.hp <= 0) {
      f.state = 'ko';
      f.koFrame++;
      return;
    }
    if (f.state === 'victory') {
      f.victoryFrame++;
      return;
    }
    if (f.state === 'hitstun' || f.state === 'blockstun') {
      f.stun--;
      f.x += f.vx;
      f.vx *= 0.8;
      if (f.stun <= 0) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.vx = 0;
      }
      f.x = Math.max(75, Math.min(1205, f.x));
      return;
    }

    const foe = state.fighters[f.id === 'volt' ? 1 : 0];
    if (f.state !== 'attack' && f.y === 0) f.facing = foe.x >= f.x ? 1 : -1;
    f.blockHeld = !!intent.block && f.y === 0;

    if (f.state === 'attack') {
      const move = f.move;
      f.moveFrame++;
      if (move.kind === 'dash' && f.moveFrame >= move.startup && f.moveFrame < move.startup + move.active) {
        f.x += move.speed * f.facing;
        if (f.moveFrame % 2 === 0) NS.emitAfterimage(state.effects, f);
      }
      if (move.kind === 'dash' && f.moveFrame % 3 === 0) NS.emitDust(state.effects, f.x, GROUND, NS.moveColor(f.id, move.kind), state.rng);
      const total = move.startup + move.active + move.recovery;
      if (f.moveFrame >= total) {
        f.state = f.y === 0 ? 'idle' : 'jump';
        f.move = null;
        f.stateFrame = 0;
      }
      f.x = Math.max(75, Math.min(1205, f.x));
      return;
    }

    if (f.y < 0 || f.vy < 0) {
      f.vy += 0.85;
      f.y += f.vy;
      if (f.y >= 0) {
        f.y = 0;
        f.vy = 0;
        if (f.state === 'jump') f.state = 'idle';
      }
    }

    if (f.y === 0 && intent.jump && !f.blockHeld) {
      f.vy = -13.5;
      f.y = -0.2;
      f.state = 'jump';
      NS.audio.play('jump');
    }
    if (!f.blockHeld) {
      const speed = f.y === 0 ? 3.1 : 2.1;
      if (intent.left) f.x -= speed;
      if (intent.right) f.x += speed;
      if (intent.left || intent.right) f.walkPhase += 0.24;
      else f.walkPhase *= 0.86;
      if (f.y === 0 && f.state !== 'jump' && f.walkPhase > 0.15) NS.emitDust(state.effects, f.x, GROUND, NS.PALETTE.deep, state.rng);
    }
    f.x = Math.max(75, Math.min(1205, f.x));

    if (intent.move && !f.blockHeld && startMove(f, intent.move)) {
      NS.audio.play(intent.move);
      return;
    }
  }

  function attackPose(f) {
    if (f.state !== 'attack' || !f.move) return { arm: 0, lean: 0, lift: 0 };
    const m = f.move;
    const p = f.moveFrame;
    if (p < m.startup) return { arm: -0.12, lean: -0.08, lift: 0 };
    if (p < m.startup + m.active) {
      const punch = m.kind === 'projectile' ? 0.7 : 1;
      return { arm: punch, lean: m.kind === 'special' ? 0.5 : 0.32, lift: m.height === 'low' ? -0.5 : 0 };
    }
    return { arm: 0.3, lean: 0.12, lift: 0 };
  }

  function drawVolt(ctx, f, pose, tick) {
    const P = NS.PALETTE;
    const swing = Math.sin(f.walkPhase) * 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Scarf ribbon trails behind the lean courier.
    ctx.strokeStyle = P.cyan;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -96);
    ctx.quadraticCurveTo(-38, -94 + Math.sin(tick * 0.16) * 5, -64, -78 + Math.sin(tick * 0.12) * 7);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -90);
    ctx.quadraticCurveTo(-33, -84, -54, -66 + Math.sin(tick * 0.14) * 6);
    ctx.stroke();

    // Legs.
    ctx.strokeStyle = P.cyan;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6, -42);
    ctx.lineTo(-11 + swing, -20);
    ctx.lineTo(-13 + swing * 1.4, 0);
    ctx.moveTo(7, -42);
    ctx.lineTo(10 - swing, -19);
    ctx.lineTo(12 - swing * 1.3, 0);
    ctx.stroke();

    // Torso and head.
    ctx.fillStyle = '#0b1330';
    ctx.strokeStyle = P.cyan;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-13, -92);
    ctx.lineTo(14, -92);
    ctx.lineTo(17, -42);
    ctx.lineTo(-14, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.cyan;
    ctx.fillRect(-11, -119, 23, 23);
    ctx.fillStyle = P.void;
    ctx.fillRect(-9, -114, 19, 7);
    ctx.fillStyle = P.amber;
    ctx.fillRect(2, -113, 6, 4);
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2, -119);
    ctx.lineTo(9, -139);
    ctx.stroke();
    ctx.fillStyle = P.amber;
    ctx.fillRect(8, -142, 4, 4);

    // Front arm: extension is the whole animation vocabulary.
    const reach = 20 + pose.arm * 36;
    const low = pose.lift * 24;
    ctx.strokeStyle = P.cyan;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(11, -84);
    ctx.lineTo(14 + reach * 0.5, -70 + low * 0.4);
    ctx.lineTo(14 + reach, -70 + low);
    ctx.stroke();
    ctx.fillStyle = P.amber;
    ctx.fillRect(11 + reach, -75 + low, 8, 10);
    ctx.strokeStyle = 'rgba(53,242,255,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-11, -84);
    ctx.lineTo(-20, -58 - swing * 0.4);
    ctx.stroke();
  }

  function drawAnvil(ctx, f, pose, tick) {
    const P = NS.PALETTE;
    const swing = Math.sin(f.walkPhase) * 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Heavy legs and boots.
    ctx.fillStyle = '#160f2c';
    ctx.strokeStyle = P.magenta;
    ctx.lineWidth = 3;
    ctx.fillRect(-29 + swing, -40, 20, 38);
    ctx.strokeRect(-29 + swing, -40, 20, 38);
    ctx.fillRect(9 - swing, -40, 20, 38);
    ctx.strokeRect(9 - swing, -40, 20, 38);
    ctx.fillStyle = P.magenta;
    ctx.fillRect(-33 + swing, -7, 28, 7);
    ctx.fillRect(7 - swing, -7, 28, 7);

    // Wide chassis, sunken head and shoulder blocks.
    ctx.fillStyle = '#1a1033';
    ctx.fillRect(-34, -92, 68, 54);
    ctx.strokeRect(-34, -92, 68, 54);
    ctx.fillStyle = '#24153f';
    ctx.fillRect(-46, -104, 30, 26);
    ctx.strokeRect(-46, -104, 30, 26);
    ctx.fillRect(16, -104, 30, 26);
    ctx.strokeRect(16, -104, 30, 26);
    ctx.fillStyle = P.amber;
    for (const rx of [-38, 27]) {
      ctx.fillRect(rx, -98, 5, 5);
      ctx.fillRect(rx, -86, 5, 5);
    }
    ctx.fillStyle = P.magenta;
    ctx.fillRect(-12, -112, 24, 20);
    ctx.fillStyle = P.void;
    ctx.fillRect(-9, -107, 18, 6);
    ctx.fillStyle = P.amber;
    ctx.fillRect(4, -106, 5, 4);

    // Piston arm with a claw fist.
    const reach = 22 + pose.arm * 44;
    const low = pose.lift * 26;
    ctx.fillStyle = P.magenta;
    ctx.fillRect(22, -92, reach, 15);
    ctx.fillStyle = '#24153f';
    ctx.fillRect(18 + reach, -96 + low, 22, 23);
    ctx.strokeRect(18 + reach, -96 + low, 22, 23);
    ctx.fillStyle = P.amber;
    ctx.fillRect(36 + reach, -92 + low, 6, 6);
    ctx.fillRect(36 + reach, -82 + low, 6, 6);
    ctx.fillStyle = P.magenta;
    ctx.fillRect(-40, -88, 14, 30 + Math.sin(tick * 0.1) * 2);
  }

  function drawFighter(ctx, f, tick, alpha) {
    const P = NS.PALETTE;
    const pose = attackPose(f);
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.translate(f.x, GROUND + f.y);
    if (f.state === 'ko') {
      ctx.translate(-f.facing * 26, -6);
      ctx.rotate(f.facing * 1.24);
    } else {
      ctx.scale(f.facing, 1);
      ctx.translate(pose.lean * 8, 0);
    }
    if (f.state === 'attack' && f.move && f.move.kind === 'special') {
      ctx.shadowColor = P.amber;
      ctx.shadowBlur = 26;
    } else if (f.state === 'hitstun') {
      ctx.shadowColor = P.white;
      ctx.shadowBlur = 16;
    } else if (f.state === 'victory') {
      ctx.shadowColor = f.id === 'volt' ? P.cyan : P.magenta;
      ctx.shadowBlur = 22;
      pose.arm = 1;
      pose.lean = -0.2;
    }
    if (f.blockHeld) {
      ctx.strokeStyle = P.amber;
      ctx.lineWidth = 4;
      ctx.globalAlpha *= 0.75;
      ctx.beginPath();
      ctx.arc(0, -62, 60, -1.1, 1.1);
      ctx.stroke();
      ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    }
    if (f.id === 'volt') drawVolt(ctx, f, pose, tick);
    else drawAnvil(ctx, f, pose, tick);
    ctx.shadowBlur = 0;
    if (f.flash > 0) {
      const flashAlpha = alpha === undefined ? 1 : alpha;
      const rx = f.id === 'volt' ? 34 : 50;
      const ry = f.id === 'volt' ? 76 : 64;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.45, f.flash / 8) * flashAlpha;
      const glow = ctx.createRadialGradient(0, -70, 6, 0, -70, ry + 8);
      glow.addColorStop(0, P.white);
      glow.addColorStop(0.55, 'rgba(238,244,255,0.35)');
      glow.addColorStop(1, 'rgba(238,244,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -70, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(0.55, f.flash / 8) * flashAlpha;
      ctx.strokeStyle = P.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -70, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  NS.createFighter = createFighter;
  NS.resetFighter = resetFighter;
  NS.startMove = startMove;
  NS.stepFighter = stepFighter;
  NS.drawFighter = drawFighter;
})(globalThis.NEON = globalThis.NEON || {});
