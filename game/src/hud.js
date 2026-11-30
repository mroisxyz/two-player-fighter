// hud.js — mirrored health and meter bars, timer, round pips, popups and overlays.
// Revision 1: the right-hand bars are flipped explicitly, keeping both
// health bars draining toward the center of the screen.
// Revision 2: move-name popups rise and fade from the contact point, and the
// round intro, K.O. and winner banners are drawn in the same HUD pass.
// REV-1: character names and the timer grow slightly so the HUD stays
// readable when the capture is downscaled to about 700px wide.
// REV-2: control legends are enlarged without moving their panels; the dark
// outline in label() is kept for contrast over the bright stage.
// The title screen is a clean poster: big fighters, one prompt, no HUD.
// Control panels sit fully inside the deck instead of running past the edge.
// Control legends use plain words so no arrow glyph can break.
// Panel geometry, sizes and styling stay unchanged.
(function (NS) {
  'use strict';

  const P = NS.PALETTE;

  function label(ctx, text, x, y, size, color, align, weight) {
    ctx.save();
    ctx.font = (weight || 900) + ' ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, Math.round(size * 0.17));
    ctx.strokeStyle = P.void;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, fraction, color, flip) {
    ctx.fillStyle = 'rgba(7,11,30,0.88)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#1d2447';
    ctx.fillRect(x, y, w, h);
    const span = Math.max(0, Math.min(1, fraction)) * w;
    ctx.fillStyle = color;
    if (flip) ctx.fillRect(x + w - span, y, span, h);
    else ctx.fillRect(x, y, span, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = 'rgba(7,11,30,0.5)';
    for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i - 1, y, 2, h);
  }

  function pips(ctx, x, y, count, color, flip) {
    for (let i = 0; i < 2; i++) {
      const px = x + (flip ? -i * 22 : i * 22);
      ctx.save();
      ctx.translate(px, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i < count ? color : 'rgba(20,27,60,0.9)';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }

  function controlsPanel(ctx, x, fighterId, color) {
    const moves = NS.controlsFor(fighterId);
    const moveKeys = moves.map(function (m) { return m.keyLabel + ' ' + m.label.split(' ')[0]; }).join('  ');
    ctx.save();
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = P.void;
    ctx.fillRect(x, 396, 452, 56);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 396, 452, 56);
    ctx.restore();
    label(ctx, fighterId === 'volt' ? 'P1  A/D MOVE  W JUMP  S BLOCK' : 'P2  LEFT/RIGHT MOVE  UP JUMP  DOWN BLOCK', x + 12, 414, 17, color, 'left');
    label(ctx, moveKeys, x + 12, 440, 16, P.white, 'left', 800);
  }

  function renderHud(ctx, state) {
    if (state.phase === 'title') {
      renderTitle(ctx, state);
      return;
    }
    const a = state.fighters[0];
    const b = state.fighters[1];
    const seconds = Math.max(0, Math.ceil(state.timer / 60));

    label(ctx, a.name, 40, 26, 27, P.cyan, 'left');
    label(ctx, b.name, 1240, 26, 27, P.magenta, 'right');
    bar(ctx, 40, 42, 500, 26, a.hp / 100, a.hp < 28 && state.tick % 24 < 12 ? P.white : P.cyan, false);
    bar(ctx, 740, 42, 500, 26, b.hp / 100, b.hp < 28 && state.tick % 24 < 12 ? P.white : P.magenta, true);
    label(ctx, String(Math.ceil(a.hp)), 552, 55, 20, P.white, 'right');
    label(ctx, String(Math.ceil(b.hp)), 728, 55, 20, P.white, 'left');

    label(ctx, 'METER', 40, 84, 15, P.amber, 'left', 800);
    bar(ctx, 110, 79, 430, 11, a.meter / 100, P.amber, false);
    bar(ctx, 740, 79, 430, 11, b.meter / 100, P.amber, true);
    pips(ctx, 566, 30, state.wins[0], P.cyan, false);
    pips(ctx, 714, 30, state.wins[1], P.magenta, true);

    ctx.fillStyle = 'rgba(7,11,30,0.86)';
    ctx.fillRect(578, 16, 124, 76);
    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 2;
    ctx.strokeRect(578, 16, 124, 76);
    label(ctx, 'ROUND ' + state.round, 640, 30, 14, P.white, 'center', 800);
    label(ctx, String(seconds).padStart(2, '0'), 640, 64, 44, seconds <= 10 ? P.magenta : P.amber, 'center');

    controlsPanel(ctx, 24, 'volt', P.cyan);
    controlsPanel(ctx, 804, 'anvil', P.magenta);

    for (const p of state.popups) {
      ctx.globalAlpha = Math.min(1, p.life / 24);
      label(ctx, p.text, p.x, p.y, p.size, p.color, 'center');
      ctx.globalAlpha = 1;
    }

    if (state.aiEnabled) label(ctx, 'P2: AI  [P] HUMAN', 640, 110, 15, P.white, 'center', 800);
    else label(ctx, 'P2: HUMAN  [P] AI', 640, 110, 15, P.white, 'center', 800);

    if (state.phase === 'intro') {
      const early = state.introFrames > 52;
      label(ctx, early ? 'ROUND ' + state.round : 'FIGHT!', 640, 196, early ? 52 : 82, early ? P.cyan : P.amber, 'center');
    } else if (state.phase === 'ko') {
      label(ctx, 'K.O.', 640, 186, 88, P.amber, 'center');
    } else if (state.phase === 'over') {
      const name = state.winner === 0 ? 'VOLT' : 'ANVIL';
      const color = state.winner === 0 ? P.cyan : P.magenta;
      ctx.fillStyle = 'rgba(7,11,30,0.68)';
      ctx.fillRect(360, 128, 560, 132);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(360, 128, 560, 132);
      label(ctx, name + ' WINS', 640, 168, 58, color, 'center');
      label(ctx, 'ROUND SCORE  ' + state.wins[0] + ' - ' + state.wins[1], 640, 210, 24, P.white, 'center', 800);
      label(ctx, 'PRESS ENTER FOR A REMATCH', 640, 238, 17, P.amber, 'center', 800);
    }
  }

  function renderTitle(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(7,11,30,0.62)';
    ctx.fillRect(0, 0, NS.WIDTH, 146);
    ctx.fillRect(0, 392, NS.WIDTH, 88);
    ctx.restore();

    ctx.save();
    ctx.translate(640, NS.GROUND);
    ctx.scale(1.5, 1.5);
    ctx.translate(-640, -NS.GROUND);
    NS.drawFighter(ctx, state.fighters[0], state.tick, 1);
    NS.drawFighter(ctx, state.fighters[1], state.tick, 1);
    ctx.restore();

    label(ctx, 'VOLT  //  ANVIL', 640, 72, 68, P.white, 'center');
    label(ctx, 'NEON ROOFTOP DUEL', 640, 124, 28, P.magenta, 'center');
    label(ctx, 'PRESS ENTER TO FIGHT', 640, 418, 24, P.amber, 'center');
    label(ctx, 'BEST OF THREE  ·  SIX MOVES EACH  ·  BLOCK, COMBO, OVERLOAD', 640, 452, 17, P.cyan, 'center', 800);
  }

  NS.renderHud = renderHud;
})(globalThis.NEON = globalThis.NEON || {});
