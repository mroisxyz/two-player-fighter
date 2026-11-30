// effects.js — pooled particles, contact bursts, afterimages and screen flashes.
// Revision 1: all particles and flashes share one pool and are stepped with
// the seeded RNG, which keeps replays and staged shots identical.
// Revision 2: contact effects use additive compositing and a contact flash,
// while the full-screen tint is reserved for specials and the K.O. freeze.
// REV-1: the contact ring expands faster and is stroked thicker so the
// shockwave remains legible in a single captured frame.
// REV-2: full-screen tints and the K.O. freeze wash are reduced so action
// silhouettes stay visible in the special and KO stills.
// Full-screen washes are gentler while contact flashes keep their punch.
// Impact radii grow a little so hero moments still bloom on camera.
(function (NS) {
  'use strict';

  const P = NS.PALETTE;
  const GROUND = NS.GROUND;

  function createEffects() {
    return { particles: [], flashes: [], afterimages: [], screenFlash: 0, screenColor: P.white };
  }

  function clearEffects(effects) {
    effects.particles.length = 0;
    effects.flashes.length = 0;
    effects.afterimages.length = 0;
    effects.screenFlash = 0;
  }

  function emitHitBurst(effects, x, y, color, count, rng, power) {
    for (let i = 0; i < count; i++) {
      const angle = rng() * Math.PI * 2;
      const speed = (0.35 + rng() * 0.9) * power;
      effects.particles.push({
        x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
        life: 16 + Math.floor(rng() * 22), maxLife: 38, size: 2 + rng() * 5,
        color: i % 4 === 0 ? P.amber : color, gravity: 0.32,
      });
    }
    effects.flashes.push({ x: x, y: y, r: 14, grow: 5 + power * 0.08, life: 13, maxLife: 13, color: P.white, ring: true });
  }

  function emitBlockSparks(effects, x, y, color) {
    for (let i = 0; i < 9; i++) {
      const a = -2.4 + i * 0.26;
      effects.particles.push({
        x: x, y: y, vx: Math.cos(a) * (3 + i * 0.5), vy: Math.sin(a) * (3 + i * 0.4),
        life: 14, maxLife: 14, size: 2 + i * 0.2, color: i % 2 ? P.amber : color, gravity: 0.35,
      });
    }
  }

  function emitDust(effects, x, y, color, rng) {
    if (effects.particles.length > 260) return;
    effects.particles.push({
      x: x + (rng() - 0.5) * 18, y: y - rng() * 6, vx: (rng() - 0.5) * 2, vy: -0.6 - rng(),
      life: 12, maxLife: 12, size: 2 + rng() * 3, color: color, gravity: 0.04,
    });
  }

  function emitFlash(effects, x, y, color, size) {
    effects.flashes.push({ x: x, y: y, r: 10, grow: size / 7, life: 20, maxLife: 20, color: color, ring: false });
  }

  function emitAfterimage(effects, fighter) {
    effects.afterimages.push({
      fighter: {
        id: fighter.id, x: fighter.x, y: fighter.y, facing: fighter.facing,
        state: fighter.state, walkPhase: fighter.walkPhase, hp: fighter.hp,
        move: fighter.move, moveFrame: fighter.moveFrame,
      },
      life: 12, maxLife: 12, color: fighter.id === 'volt' ? P.cyan : P.magenta,
    });
    if (effects.afterimages.length > 24) effects.afterimages.shift();
  }

  function flashScreen(effects, color, frames) {
    effects.screenFlash = Math.max(effects.screenFlash, frames);
    effects.screenColor = color;
  }

  function stepEffects(effects, rng) {
    for (let i = effects.particles.length - 1; i >= 0; i--) {
      const p = effects.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.life--;
      if (p.life <= 0) effects.particles.splice(i, 1);
    }
    for (let i = effects.flashes.length - 1; i >= 0; i--) {
      const f = effects.flashes[i];
      f.r += f.grow;
      f.life--;
      if (f.life <= 0) effects.flashes.splice(i, 1);
    }
    for (let i = effects.afterimages.length - 1; i >= 0; i--) {
      effects.afterimages[i].life--;
      if (effects.afterimages[i].life <= 0) effects.afterimages.splice(i, 1);
    }
    if (effects.screenFlash > 0) effects.screenFlash--;
  }

  function renderAfterimages(ctx, state) {
    for (const a of state.effects.afterimages) {
      NS.drawFighter(ctx, a.fighter, state.tick, 0.16 * (a.life / a.maxLife));
    }
  }

  function renderProjectiles(ctx, state) {
    const P = NS.PALETTE;
    for (const p of state.projectiles) {
      const color = p.owner === 0 ? P.cyan : P.magenta;
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 22;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.white;
      ctx.fillRect(p.x - 5 * p.dir, p.y - 2, 11, 4);
      ctx.globalAlpha = 0.4;
      ctx.fillRect(p.x - 34 * p.dir, p.y - 2, 30, 4);
      ctx.restore();
    }
  }

  function renderWorldEffects(ctx, state) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of state.effects.flashes) {
      const a = f.life / f.maxLife;
      ctx.globalAlpha = a * (f.ring ? 0.85 : 0.55);
      ctx.strokeStyle = f.color;
      ctx.fillStyle = f.color;
      ctx.lineWidth = f.ring ? 6 : 0;
      if (f.ring) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const p of state.effects.particles) {
      ctx.globalAlpha = Math.min(1, p.life / p.maxLife + 0.2);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    ctx.restore();
  }

  function renderScreenEffects(ctx, state) {
    const e = state.effects;
    if (e.screenFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.10, e.screenFlash / 18);
      ctx.fillStyle = e.screenColor;
      ctx.fillRect(0, 0, NS.WIDTH, NS.HEIGHT);
      ctx.restore();
    }
    if (state.freeze > 0 && state.phase === 'ko') {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = P.white;
      ctx.fillRect(0, 0, NS.WIDTH, NS.HEIGHT);
      ctx.strokeStyle = P.amber;
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, NS.WIDTH - 8, NS.HEIGHT - 8);
      ctx.restore();
    }
  }

  NS.createEffects = createEffects;
  NS.clearEffects = clearEffects;
  NS.emitHitBurst = emitHitBurst;
  NS.emitBlockSparks = emitBlockSparks;
  NS.emitDust = emitDust;
  NS.emitFlash = emitFlash;
  NS.emitAfterimage = emitAfterimage;
  NS.flashScreen = flashScreen;
  NS.stepEffects = stepEffects;
  NS.renderAfterimages = renderAfterimages;
  NS.renderProjectiles = renderProjectiles;
  NS.renderWorldEffects = renderWorldEffects;
  NS.renderScreenEffects = renderScreenEffects;
})(globalThis.NEON = globalThis.NEON || {});
