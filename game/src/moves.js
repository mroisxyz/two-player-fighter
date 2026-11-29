// moves.js — the data-driven six-move table shared by both fighters.
// Revision 1: reach, damage, startup and meter cost live here rather than in
// the renderer, so a move can be tuned without touching combat code.
// Revision 2: the six ids are ordered jab, heavy, sweep, projectile, dash and
// special, and that same order drives the on-screen control legend.
(function (NS) {
  'use strict';

  const MOVE_TABLE = {
    volt: {
      jab: { label: 'STATIC JAB', key: 'KeyF', keyLabel: 'F', kind: 'melee', startup: 4, active: 4, recovery: 8, damage: 5, reach: 70, height: 'mid', hitstop: 4, meterGain: 9, blockStun: 8, hitStun: 14, push: 8 },
      heavy: { label: 'ARC BREAKER', key: 'KeyG', keyLabel: 'G', kind: 'melee', startup: 10, active: 5, recovery: 18, damage: 12, reach: 116, height: 'mid', hitstop: 5, meterGain: 13, blockStun: 12, hitStun: 20, push: 16 },
      sweep: { label: 'LOW VOLT', key: 'KeyH', keyLabel: 'H', kind: 'melee', startup: 7, active: 6, recovery: 14, damage: 8, reach: 148, height: 'low', hitstop: 4, meterGain: 10, blockStun: 10, hitStun: 18, push: 11 },
      projectile: { label: 'SIGNAL BOLT', key: 'KeyR', keyLabel: 'R', kind: 'projectile', startup: 10, active: 3, recovery: 17, damage: 9, reach: 460, speed: 10, height: 'mid', hitstop: 4, meterGain: 11, blockStun: 9, hitStun: 16, push: 12 },
      dash: { label: 'FLASH STEP', key: 'KeyT', keyLabel: 'T', kind: 'dash', startup: 3, active: 9, recovery: 11, damage: 7, reach: 96, speed: 15, height: 'mid', hitstop: 4, meterGain: 8, blockStun: 8, hitStun: 14, push: 10 },
      special: { label: 'OVERLOAD', key: 'KeyY', keyLabel: 'Y', kind: 'special', startup: 15, active: 9, recovery: 24, damage: 24, reach: 250, height: 'mid', hitstop: 5, meterGain: 0, meterCost: 50, blockStun: 18, hitStun: 28, push: 30 },
    },
    anvil: {
      jab: { label: 'PISTON JAB', key: 'Digit1', keyLabel: '1', kind: 'melee', startup: 5, active: 4, recovery: 9, damage: 6, reach: 78, height: 'mid', hitstop: 4, meterGain: 9, blockStun: 9, hitStun: 15, push: 10 },
      heavy: { label: 'HAMMER FALL', key: 'Digit2', keyLabel: '2', kind: 'melee', startup: 12, active: 5, recovery: 20, damage: 14, reach: 122, height: 'mid', hitstop: 5, meterGain: 14, blockStun: 13, hitStun: 22, push: 20 },
      sweep: { label: 'MAGNET SWEEP', key: 'Digit3', keyLabel: '3', kind: 'melee', startup: 8, active: 6, recovery: 15, damage: 9, reach: 154, height: 'low', hitstop: 4, meterGain: 11, blockStun: 11, hitStun: 19, push: 13 },
      projectile: { label: 'RIVET SHOT', key: 'Digit4', keyLabel: '4', kind: 'projectile', startup: 12, active: 3, recovery: 18, damage: 10, reach: 400, speed: 8, height: 'mid', hitstop: 4, meterGain: 12, blockStun: 10, hitStun: 17, push: 14 },
      dash: { label: 'RAM CHARGE', key: 'Digit5', keyLabel: '5', kind: 'dash', startup: 4, active: 10, recovery: 13, damage: 9, reach: 100, speed: 13, height: 'mid', hitstop: 4, meterGain: 9, blockStun: 9, hitStun: 16, push: 16 },
      special: { label: 'FOUNDRY QUAKE', key: 'Digit6', keyLabel: '6', kind: 'special', startup: 17, active: 9, recovery: 26, damage: 26, reach: 270, height: 'mid', hitstop: 5, meterGain: 0, meterCost: 50, blockStun: 20, hitStun: 30, push: 34 },
    },
  };

  const MOVE_ORDER = ['jab', 'heavy', 'sweep', 'projectile', 'dash', 'special'];

  function moveFor(fighterId, moveId) {
    const set = MOVE_TABLE[fighterId];
    return set ? set[moveId] || null : null;
  }

  function controlsFor(fighterId) {
    return MOVE_ORDER.map(function (id) {
      const move = MOVE_TABLE[fighterId][id];
      return { id: id, key: move.key, keyLabel: move.keyLabel, label: move.label };
    });
  }

  function moveColor(fighterId, kind) {
    if (fighterId === 'volt') return kind === 'special' ? NS.PALETTE.amber : NS.PALETTE.cyan;
    return kind === 'special' ? NS.PALETTE.amber : NS.PALETTE.magenta;
  }

  NS.MOVE_TABLE = MOVE_TABLE;
  NS.MOVE_ORDER = MOVE_ORDER;
  NS.moveFor = moveFor;
  NS.controlsFor = controlsFor;
  NS.moveColor = moveColor;
})(globalThis.NEON = globalThis.NEON || {});
