// stage.js — the shared palette, a seeded skyline and the rain over a neon rooftop.
// Revision 1: every skyline, puddle and raindrop position comes from makeRng,
// so a given seed always paints exactly the same rooftop.
// Revision 2: rain is drawn after the fighters so the foreground layer reads
// clearly while the skyline and floor stay behind the action.
// Haze, railing and one edge light add depth without touching seeded layout.
// Fixed geometry keeps the new detail free of extra random draws.
(function (NS) {
  'use strict';

  const PALETTE = Object.freeze({
    void: '#070b1e',
    deep: '#141b3c',
    cyan: '#35f2ff',
    magenta: '#ff3d81',
    amber: '#ffd447',
    white: '#eef4ff',
  });
  const WIDTH = 1280;
  const HEIGHT = 480;
  const GROUND = 372;

  function makeRng(seed) {
    let s = seed >>> 0;
    return function rng() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildStage(seed) {
    const rng = makeRng((seed ^ 0x9e3779b9) >>> 0);
    const stars = [];
    for (let i = 0; i < 72; i++) {
      stars.push({ x: rng() * WIDTH, y: rng() * 236, r: 0.4 + rng() * 1.3, c: rng() < 0.42 ? PALETTE.cyan : PALETTE.white });
    }

    const far = [];
    let x = -24;
    while (x < WIDTH + 40) {
      const w = 34 + Math.floor(rng() * 46);
      const h = 72 + Math.floor(rng() * 128);
      far.push({ x: x, w: w, top: GROUND - 34 - h, lit: rng() < 0.5 });
      x += w + 5 + Math.floor(rng() * 13);
    }

    const near = [];
    x = -32;
    while (x < WIDTH + 60) {
      const w = 58 + Math.floor(rng() * 66);
      const h = 92 + Math.floor(rng() * 148);
      near.push({ x: x, w: w, top: GROUND - 16 - h });
      x += w + 12 + Math.floor(rng() * 24);
    }

    const windows = [];
    for (const b of near) {
      for (let wy = b.top + 12; wy < GROUND - 26; wy += 18) {
        for (let wx = b.x + 10; wx < b.x + b.w - 8; wx += 17) {
          if (rng() < 0.46) windows.push({ x: wx, y: wy, c: rng() < 0.68 ? PALETTE.amber : PALETTE.cyan });
        }
      }
    }

    const puddles = [];
    for (let i = 0; i < 10; i++) {
      puddles.push({
        x: 60 + rng() * 1160, y: 392 + rng() * 70,
        w: 42 + rng() * 112, h: 4 + rng() * 8,
        c: rng() < 0.5 ? PALETTE.cyan : PALETTE.magenta,
      });
    }

    const rain = [];
    for (let i = 0; i < 116; i++) {
      rain.push({ x: rng() * (WIDTH + 130) - 70, y: rng() * HEIGHT, len: 7 + rng() * 18, v: 9 + rng() * 12 });
    }
    return { stars, far, near, windows, puddles, rain, rng };
  }

  function stepStage(state) {
    for (const drop of state.stage.rain) {
      drop.y += drop.v;
      drop.x -= drop.v * 0.2;
      if (drop.y > HEIGHT + 20 || drop.x < -80) {
        drop.y = -drop.len - state.stage.rng() * 60;
        drop.x = state.stage.rng() * (WIDTH + 140) - 40;
      }
    }
  }

  function neonText(ctx, text, x, y, size, color, align) {
    ctx.save();
    ctx.font = '900 ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function renderStage(ctx, state) {
    const st = state.stage;
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#070b1e');
    sky.addColorStop(0.62, '#101733');
    sky.addColorStop(1, '#251540');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (const star of st.stars) {
      ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(state.tick * 0.03 + star.x));
      ctx.fillStyle = star.c;
      ctx.fillRect(star.x, star.y, star.r, star.r);
    }
    ctx.globalAlpha = 1;

    for (const b of st.far) {
      ctx.fillStyle = '#0e1430';
      ctx.fillRect(b.x, b.top, b.w, GROUND - 30 - b.top);
      if (b.lit) {
        ctx.fillStyle = 'rgba(53,242,255,0.24)';
        ctx.fillRect(b.x + b.w * 0.4, b.top - 22, 2, 22);
        ctx.fillStyle = PALETTE.magenta;
        ctx.fillRect(b.x + b.w * 0.4 - 2, b.top - 25, 6, 4);
      }
    }
    for (const b of st.near) {
      ctx.fillStyle = PALETTE.deep;
      ctx.fillRect(b.x, b.top, b.w, GROUND - b.top);
      ctx.fillStyle = 'rgba(7,11,30,0.75)';
      ctx.fillRect(b.x + 6, b.top + 8, b.w - 12, 6);
    }
    for (const w of st.windows) {
      ctx.fillStyle = w.c;
      ctx.globalAlpha = 0.28 + 0.4 * (0.5 + 0.5 * Math.sin(state.tick * 0.02 + w.x * 0.1));
      ctx.fillRect(w.x, w.y, 6, 8);
    }
    ctx.globalAlpha = 1;

    // A thin haze band settles between the skyline and the rooftop deck.
    const haze = ctx.createLinearGradient(0, GROUND - 66, 0, GROUND + 4);
    haze.addColorStop(0, 'rgba(53,242,255,0)');
    haze.addColorStop(0.5, 'rgba(53,242,255,0.10)');
    haze.addColorStop(0.78, 'rgba(255,61,129,0.07)');
    haze.addColorStop(1, 'rgba(255,61,129,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, GROUND - 66, WIDTH, 70);

    // Rooftop billboard and antenna mast.
    ctx.fillStyle = '#0b1029';
    ctx.fillRect(92, 196, 158, 74);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.strokeRect(92, 196, 158, 74);
    neonText(ctx, 'VOLT', 171, 224, 30, PALETTE.cyan, 'center');
    neonText(ctx, '24 // 7', 171, 252, 15, PALETTE.amber, 'center');
    ctx.strokeStyle = PALETTE.deep;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1130, GROUND);
    ctx.lineTo(1130, 176);
    ctx.stroke();
    ctx.fillStyle = PALETTE.magenta;
    ctx.globalAlpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(state.tick * 0.12));
    ctx.beginPath();
    ctx.arc(1130, 172, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.deep;
    ctx.fillRect(1008, 292, 84, GROUND - 292);
    ctx.fillStyle = '#0a1029';
    ctx.fillRect(1000, 286, 100, 10);

    // Floor: a dark deck with neon trim, perspective seams and reflections.
    const floor = ctx.createLinearGradient(0, GROUND, 0, HEIGHT);
    floor.addColorStop(0, '#182046');
    floor.addColorStop(1, '#080c22');
    ctx.fillStyle = floor;
    ctx.fillRect(0, GROUND, WIDTH, HEIGHT - GROUND);
    ctx.fillStyle = PALETTE.cyan;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, GROUND, WIDTH, 3);
    ctx.fillStyle = PALETTE.magenta;
    ctx.fillRect(0, GROUND + 4, WIDTH, 2);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(53,242,255,0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 16; i++) {
      const px = i * 80;
      ctx.beginPath();
      ctx.moveTo(px, GROUND + 6);
      ctx.lineTo(640 + (px - 640) * 1.9, HEIGHT);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i++) {
      const py = GROUND + i * i * 5.2;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(WIDTH, py);
      ctx.stroke();
    }
    for (const p of st.puddles) {
      ctx.fillStyle = p.c;
      ctx.globalAlpha = 0.11 + 0.07 * Math.sin(state.tick * 0.05 + p.x);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.w, p.h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Foreground service railing, slack cables and one neon edge light.
    ctx.save();
    ctx.strokeStyle = 'rgba(10,16,41,0.92)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 446);
    ctx.lineTo(WIDTH, 446);
    ctx.moveTo(0, 472);
    ctx.lineTo(WIDTH, 472);
    for (let px = 24; px < WIDTH; px += 96) {
      ctx.moveTo(px, 438);
      ctx.lineTo(px, HEIGHT);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(53,242,255,0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 24; px + 192 < WIDTH; px += 192) {
      ctx.moveTo(px, 452);
      ctx.quadraticCurveTo(px + 96, 474, px + 192, 452);
    }
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amber;
    ctx.globalAlpha = 0.5;
    ctx.shadowColor = PALETTE.amber;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 440);
    ctx.lineTo(WIDTH, 440);
    ctx.stroke();
    ctx.restore();
  }

  function renderRain(ctx, state) {
    ctx.save();
    ctx.strokeStyle = 'rgba(53,242,255,0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const d of state.stage.rain) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.2, d.y + d.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  NS.PALETTE = PALETTE;
  NS.WIDTH = WIDTH;
  NS.HEIGHT = HEIGHT;
  NS.GROUND = GROUND;
  NS.makeRng = makeRng;
  NS.buildStage = buildStage;
  NS.stepStage = stepStage;
  NS.neonText = neonText;
  NS.renderStage = renderStage;
  NS.renderRain = renderRain;
})(globalThis.NEON = globalThis.NEON || {});
