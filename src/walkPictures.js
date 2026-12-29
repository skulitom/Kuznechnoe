import { tr } from './language.js'

// Small signs for the walk, its first lessons and the controls sheet. The
// adjacent verb carries the meaning, even when the picture cannot move.
const mint = '#8ae4d4', sun = '#ffcd73', paper = '#f6f4df', dark = '#163033'
const stroke = (d, color = mint, width = 2.4) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`
const dot = (cx, cy, r, fill = paper) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
const motion = (body, kind = 'rise') => `<g class="demo-${kind}">${body}</g>`
const person = (x, y, body) => dot(x, y, 3.4) + stroke(body, paper, 3.1)
const up = stroke('M23 14V4M19 8l4-4 4 4', sun)
const down = stroke('M24 5V15M20 11l4 4 4-4', sun)
const wave = stroke('M2 26q4-4 8 0t8 0t8 0l4-1')
const reel = stroke('M4 28 17 6q4-5 8 0', paper) + dot(11, 22, 4, sun) + dot(11, 22, 1.8, dark)
const rail = stroke('M3 29h26', mint, 1.6) + dot(9, 25, 3) + dot(23, 25, 3) +
  '<path d="M3 12h26l-2 9H5Z" fill="#de7845"/>' + stroke('M10 14v5m6-5v5m6-5v5', '#743e2c', 1.6)
const rope = stroke('M5 2v12C5 31 20 28 20 18S5 12 5 21v9', paper, 3)
const pointer = stroke('M9 23l-3-5q-2-4 2-4l5 4V7a2.5 2.5 0 0 1 5 0v6l7 2q3 1 2 6l-2 8H13Z', paper)
const stick = stroke('M4 20a12 8 0 1 0 24 0a12 8 0 1 0-24 0', mint, 1.6)
const fire = '<path fill="#ec7045" d="M6 23Q2 16 10 9L12 16Q18 8 15 1Q29 12 25 22Q21 32 6 23Z"/>' +
  '<path fill="#ffdb75" d="M10 23L16 13L21 23Q15 30 10 23Z"/>'
const signs = {
  walk: motion(person(18, 6, 'M16 12l-3 8 7 3 2 6M13 20l-2 6-6 2M7 16l4-5 5 1 4 5h6'), 'slide'),
  run: stroke('M3 7h7M2 12h4') + motion(person(22, 6, 'M19 11l-6 8 10 1-1 8M13 19l-4 5-6-3M10 15l4-5 5 1 4 5 5-4'), 'slide'),
  jump: up + motion(person(12, 7, 'M6 5l1 7 6 2 5-4M13 14l-1 6 6 2-3 6M12 20l-6 3 3 5')),
  pull: stroke('M17 5h13v23') + motion(person(9, 9, 'M6 14l4 1 6-6 2-4M10 15l-1 7 7-3 3 5M9 22l-4 6')),
  rung: stroke('M2 4h28M6 4v3m9-3v3m9-3v3') + stroke('M21 15h9m-4-4 4 4-4 4', sun)
    + motion(person(10, 12, 'M6 7v8l4 3 6-5V7M10 18l-1 6 6 2 2 4M9 24l-5 5'), 'slide'),
  leap: stroke('M4 2v28M4 12h5') + motion(person(20, 6, 'M7 12l9 1 11-6M16 13l-2 6 8-3 6 5M14 19l2 6-9 2'), 'slide'),
  free: stroke('M6 3l-3 26M26 3l3 26', sun) + motion(person(16, 7, 'M5 10l2 6 9-3 9 3 2-6M16 13v8l-7 7M16 21l7 7')),
  fast: wave + motion(person(22, 14, 'M5 22l12-5 13 2M17 17l-6-8 8-5'), 'slide'),
  dive: wave + down + motion(person(15, 16, 'M3 5l6 1 1 6 6-5M10 12l2 6 6 4M12 18l-6 3'), 'sink'),
  surface: wave + up + motion(person(12, 11, 'M4 13l8 4 7-1M12 17v7')),
  release: down + stroke('M3 3h14') + motion(person(11, 13, 'M4 11l2 5 5 3 6-4 1-4M11 19v4l6 4M11 23l-3 6'), 'sink'),
  stand: up + motion(person(12, 6, 'M4 17l8-5 6 5M12 12v8l-5 9M12 20l5 9')),
  crouch: down + motion(person(15, 10, 'M13 16l-7 6 12 1-6 6H6M13 16l3 3 6-1'), 'sink'),
  throw: motion(person(10, 11, 'M3 11l3 6 6-1 5-4M12 16l1 6 6 6M13 22l-8 6')) +
    stroke('M9 4q12-6 21 6M24 10h6l-1-6', sun, 2) + motion(dot(22, 5, 3), 'slide'),
  place: down + stroke('M4 28h24') + motion('<rect x="4" y="8" width="13" height="13" rx="3" fill="#f6f4df"/>', 'sink'),
  look: stroke('M3 8h25m-4-4 4 4-4 4M7 4L3 8l4 4', sun) + motion(dot(14, 21, 7, mint) + dot(15, 21, 4, dark), 'slide'),
  stick: stick + motion(stroke('M16 21V10', paper, 5) + dot(16, 9, 6, sun)),
  swing: stroke('M3 29L8 4H24L29 29M5 4H27', mint, 2) +
    motion(stroke('M11 5V23M21 5V23', sun, 1.6) + stroke('M9 23H23', sun, 3) +
      person(15, 10, 'M11 15L16 16L21 14M16 16L17 21L22 24L24 28'), 'swing'),
  seesaw: stroke('M11 27L16 17L21 27Z') +
    stroke('M3 11L29 23M8 8L6 12M25 17L23 21', sun, 3) + dot(16, 17, 2),
  slide: stroke('M4 28L9 6H15V14M7 13H15M6 19H13M5 25H13') +
    stroke('M13 14C18 14 19 28 29 26', sun, 4) + dot(20, 10, 3),
  roundabout: stroke('M6 17V11H12M26 17V11H20M16 6V24M11 9H21') +
    stroke('M3 17A13 6 0 1 0 29 17A13 6 0 1 0 3 17Z', sun) + stroke('M7 27Q15 32 24 27L21 26'),
  hoop: stroke('M5 14L10 28H22L27 14M10 14L16 28L22 14M8 21H24', paper, 1.8) +
    stroke('M3 14H29', sun, 3) + dot(16, 7, 5, '#f3803e') + stroke('M11 7H21M16 2V12', dark, 1.1),
  bike: stroke('M3 12h5l4 7h8l4-7h5M16 19v9') + motion(stroke('M16 13V3m-5 5 5-5 5 5', sun)),
  tap: stroke('M3 6l4 2M7 1l3 3M26 2l-4 4', sun) + motion(pointer, 'sink'),
  hold: stroke('M4 12C1 3 16-3 23 5l3 5-5-1', sun) + motion(pointer, 'press'),
  cast: reel + stroke('M21 27q4-2 8 0') + motion(stroke('M25 6q6 2 2 14', mint, 1.6) + dot(27, 20, 2.7, sun), 'slide'),
  reel: reel + motion(stroke('M18 16q9 0 10 7m-1-9 1 9-7-1', sun), 'rise'),
  climb: stroke('M5 2v28M19 2v28M5 7h14M5 16h14M5 25h14', mint, 2) + motion(stroke('M26 25V5M22 9l4-4 4 4', sun)),
  tie: rope + stroke('M29 7H15l4-4m-4 4 4 4', mint),
  untie: rope + stroke('M15 7h14l-4-4m4 4-4 4', sun),
  up: stroke('M10 1v30', paper, 4) + up,
  down: stroke('M10 1v30', paper, 4) + down,
  belay: rope + dot(25, 10, 3, sun) + stroke('M24 16l-4 4-3-2M24 16v6l-6 7M24 22l4 7', sun),
  freight: rail + stroke('M6 10l6-5 5 4 5-3 4 4', '#b6c4c4', 3),
  empties: rail,
  lever: stroke('M4 27h24M8 25 21 9', paper, 4) + dot(22, 8, 5, sun) + stroke('M6 5l-1 9 6-3'),
  skewer: stroke('M3 29 27 5', paper, 3) + stroke('M10 18l4 4M15 13l4 4M20 8l4 4', '#f79254', 6),
  sticks: stroke('M4 28 27 18M5 18l22 10', '#dc9b62', 4) + '<g transform="translate(4 0) scale(.75)">' + fire + '</g>',
  roast: fire,
  snow: dot(15, 23, 8, mint) + dot(15, 12, 6) + dot(15, 3, 3, sun),
  eyes: dot(10, 14, 6, sun) + dot(24, 14, 6, sun) + dot(10, 14, 3, dark) + dot(24, 14, 3, dark),
  nose: '<path fill="#ff9d54" d="M2 9Q15 0 29 28Q6 24 2 9Z"/>' + stroke('M4 9l-2-6m4 4 5-4'),
  buttons: [6, 16, 26].map(y => dot(16, y, 4, sun)).join(''),
  hat: stroke('M4 23h24M8 22l2-14h12l2 14', sun, 4) + stroke('M10 17h13', mint, 3),
  pet: stroke('M4 24q8-10 16 0l5 4M5 23l-1-7 6 3m10 4 1-7-6 3', mint) + motion(stroke('M30 10L18 5 7 10l2 3 8-2 4 2h7', paper), 'sink'),
  seeds: stroke('M3 6l20 4-4 15H4Z', sun) + [8, 16, 25].map((x, i) => dot(x, 14 + i * 3, 2.7, paper)).join(''),
  laser: stroke('M4 28 14 18', mint, 5) + stroke('M15 17 25 7', '#ff8062', 1.5) + dot(26, 6, 4, '#ff8062'),
}
export const gesturePicture = id => signs[id] ? `<svg class="walkPicture" aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke-linejoin="round" stroke-linecap="round">${signs[id]}</svg>` : ''

export const barPose = hang => !hang ? 'jump' : !hang.rung ? 'pull' : hang.rung.end ? 'release' : 'rung'

const thumbNames = {
  rung: ['Дальше', 'Next rung'],
  free: ['Выбраться', 'Push free'], fast: ['Быстрее', 'Faster'], pull: ['Вверх', 'Pull up'],
  leap: ['Рывок', 'Leap'], jump: ['Прыжок', 'Jump'], release: ['Слезть', 'Let go'], surface: ['Всплыть', 'Come up'],
  dive: ['Нырнуть', 'Dive'], stand: ['Встать', 'Stand'], crouch: ['Присесть', 'Crouch'],
  throw: ['Бросить', 'Throw'], place: ['Поставить', 'Put down'],
}
export function thumbAction(button, pose) {
  const verb = tr(...thumbNames[pose])
  if (button.dataset.pose === pose && button.textContent === verb) return
  button.dataset.pose = pose
  button.innerHTML = gesturePicture(pose)
  button.append(verb)
  button.classList.toggle('long', verb.length > 8)
}
