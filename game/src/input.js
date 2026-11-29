// input.js — keyboard edges, one local human on each side, AI toggle on P.
// Revision 1: edge-triggered moves are consumed once per frame while block
// and movement read the held-key set, so a tap never repeats.
// Revision 2: game keys call preventDefault so arrows and space never scroll
// the page during a match.
(function (NS) {
  'use strict';

  function createInput(target) {
    const down = new Set();
    const pressed = new Set();
    const handled = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG', 'KeyH', 'KeyR', 'KeyT', 'KeyY',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6',
      'Enter', 'KeyP', 'KeyM', 'Space']);

    target.addEventListener('keydown', function (e) {
      if (handled.has(e.code)) e.preventDefault();
      if (!down.has(e.code)) {
        pressed.add(e.code);
        NS.audio.unlock();
      }
      down.add(e.code);
    });
    target.addEventListener('keyup', function (e) {
      if (handled.has(e.code)) e.preventDefault();
      down.delete(e.code);
    });
    target.addEventListener('pointerdown', function () { NS.audio.unlock(); });

    function hit(code) {
      if (!pressed.has(code)) return false;
      pressed.delete(code);
      return true;
    }

    function side(keys) {
      let move = null;
      for (const c of keys.moves) {
        if (hit(c.key)) move = c.id;
      }
      return {
        left: down.has(keys.left), right: down.has(keys.right),
        jump: hit(keys.jump), block: down.has(keys.block), move: move,
      };
    }

    const p1Keys = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS' };
    const p2Keys = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown' };
    const p1Moves = NS.controlsFor('volt');
    const p2Moves = NS.controlsFor('anvil');

    return {
      read: function () {
        return {
          p1: side(Object.assign({}, p1Keys, { moves: p1Moves })),
          p2: side(Object.assign({}, p2Keys, { moves: p2Moves })),
          start: hit('Enter') || hit('Space'),
          toggleAI: hit('KeyP'),
          toggleMute: hit('KeyM'),
        };
      },
      endFrame: function () { pressed.clear(); },
      isDown: function (code) { return down.has(code); },
    };
  }

  NS.createInput = createInput;
})(globalThis.NEON = globalThis.NEON || {});
