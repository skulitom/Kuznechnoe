import { comparisonId, loopNoteIds, loopSites } from './loopIds.js'
import { breakfastDishes } from './teaPlan.js'

export const knownActions = [
  'carry-worn', 'carry-loss', 'flash-held', 'flash-faded',
  'watch-two', 'watch-three', 'watch-together',
  'dial-hour', 'dial-sky', 'dial-leaf', 'dial-year', 'west-gate',
  'signal', 'three-banks', 'return-call', 'dawn-call',
  'tuned', 'addressed', 'pinned-date', 'hook-knot', 'wire-stamp', 'line-tag', 'mail-clock',
  'outbound', 'return', 'wagon-leaf', 'sample', 'spill', 'blank-granite', 'blank-press', 'ivory-mark', 'balance-mark', 'wagon-mark',
  'proof-clock', 'proof-light', 'proof-fold', 'spare-place', 'quiet-room',
  'carbon-door', 'samovar', 'tea-lift', 'class-seat', 'zero-load', 'seat-ride', 'granite', 'ink-ride', 'granite-run', 'day-press', 'measured', 'soft-step', 'pale-stitches', 'four-stitches', 'sight-step', 'direct-line',
  'seal', 'install', 'carry', 'marker', 'compass', 'hook', 'hook-latch', 'hook-brace', 'wire', 'wire-survey', 'dial', 'map', 'receiver',
  'rail', 'slip', 'posted', 'duplicate', 'bin', 'tape', 'watch', 'light', 'cuff', 'home-tea', 'vatrushka', 'fold', 'post-line', 'watch-pads', 'watch-pins', 'roll-back', 'carbon-ride', 'freight', 'flash-cell', 'flash-post', 'bag-tag', 'tag-ring', 'bag-pull', 'updraft', ...breakfastDishes,
  ...loopSites.map(comparisonId), 'door-sketch',
]

// The phone stores keys, never translated strings.
export const archiveIds = [
  ...knownActions, 'cat-sketch', 'window', 'cups', 'thread', 'reverse', 'coach-print', 'coach-pair', 'granite-proof',
  'loop-wire', 'loop-pin', 'loop-coil', 'same-date', 'slow-hand', 'slow-hand-2', 'receipt', 'class-list', 'brass', 'paths', 'summit', 'stamp-watch', 'stamp-karta', 'stamp-pogoda',
  'post-night', 'post-express', 'post-match', 'luggage', 'clock-slot',
  'dispatch', 'rock', 'pulse', 'circuit', 'print', 'counterfoil', 'carbon-copy', 'wagon-stamp', 'range', 'cushion', 'lining', 'cold-ticket', 'heat-ticket', 'balance', ...loopNoteIds,
]
