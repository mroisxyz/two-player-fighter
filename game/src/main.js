// main.js — fixed 1280x480 canvas, a 60 Hz loop and the deterministic shot routes.
// Revision 1: an accumulator paces the simulation at 60 Hz independently of
// the display refresh rate, while rendering every animation frame.
// Revision 2: __shotReady flips after the first painted frame and __game is
// exposed read-only for capture debugging; neither affects normal play.
// REV-1: a 1.28x camera is applied only outside the title phase; its center X
// follows the fighter midpoint clamped to 500..780 so no stage edge shows.
// REV-2: the camera save wraps only the world render; HUD and screen effects
// are drawn afterwards in untouched logical 1280x480 coordinates.
// Staged captures zoom harder and stretch fighters taller on the floor line.
// Normal play keeps its 1.28x camera, routes and fixed-step timing intact.
(function (NS) {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const params = new URLSearchParams(globalThis.location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const rng = NS.makeRng((seed + 0x1234) >>> 0);
  const state = NS.createMatch(rng, seed);
  const input = NS.createInput(globalThis);
  const shotName = params.get('shot');

  if (shotName) NS.applyShot(state, shotName);

  function handleStart() {
    if (state.phase === 'title') NS.startRound(state);
    else if (state.phase === 'over') NS.resetMatch(state);
  }

  function stepOnce() {
    const controls = input.read();
    if (controls.toggleAI) state.aiEnabled = !state.aiEnabled;
    if (controls.toggleMute) NS.audio.toggleMute();
    if (controls.start) handleStart();
    if (state.phase !== 'title' && state.phase !== 'over') NS.stepMatch(state, controls);
    else {
      state.tick++;
      NS.stepStage(state);
      NS.stepEffects(state.effects, state.rng);
      NS.stepFighter(state.fighters[0], { left: false, right: false, jump: false, block: false, move: null }, state);
      NS.stepFighter(state.fighters[1], { left: false, right: false, jump: false, block: false, move: null }, state);
    }
    input.endFrame();
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const zoomed = state.phase !== 'title' || state.shotMode;
    const zoom = state.shotMode ? 1.55 : 1.28;
    if (zoomed) {
      const midpoint = (state.fighters[0].x + state.fighters[1].x) / 2;
      const centerX = Math.max(500, Math.min(780, midpoint));
      ctx.save();
      ctx.translate(640, 240);
      ctx.scale(zoom, zoom);
      ctx.translate(-centerX, -292.5);
    }
    NS.renderStage(ctx, state);
    ctx.save();
    if (state.shake > 0) {
      const amount = state.shake * 0.7;
      ctx.translate((state.shakeRng() * 2 - 1) * amount, (state.shakeRng() * 2 - 1) * amount);
    }
    NS.renderAfterimages(ctx, state);
    if (state.shotMode) {
      ctx.save();
      ctx.translate(0, NS.GROUND);
      ctx.scale(1, 1.25);
      ctx.translate(0, -NS.GROUND);
    }
    NS.drawFighter(ctx, state.fighters[0], state.tick, 1);
    NS.drawFighter(ctx, state.fighters[1], state.tick, 1);
    if (state.shotMode) ctx.restore();
    NS.renderProjectiles(ctx, state);
    NS.renderWorldEffects(ctx, state);
    NS.renderRain(ctx, state);
    ctx.restore();
    if (zoomed) ctx.restore();
    NS.renderHud(ctx, state);
    NS.renderScreenEffects(ctx, state);
  }

  let last = 0;
  let acc = 0;
  let ready = false;
  const FRAME_MS = 1000 / 60;

  function frame(timestamp) {
    if (last === 0) last = timestamp;
    acc += Math.min(120, timestamp - last);
    last = timestamp;
    while (acc >= FRAME_MS) {
      if (!state.shotMode) stepOnce();
      acc -= FRAME_MS;
    }
    render();
    if (shotName && !ready) {
      ready = true;
      globalThis.__shotReady = true;
    }
    globalThis.requestAnimationFrame(frame);
  }

  globalThis.__game = state;
  globalThis.requestAnimationFrame(frame);
})(globalThis.NEON = globalThis.NEON || {});
