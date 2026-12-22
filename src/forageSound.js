import { dice, draw, finish, grains, puff, strike } from './synth.js'

const rate = 32000

// Small sounds of picking, eating and throwing. Level close by, and how far
// away the sound can still be made out.
const recipes = {
  // A stalk gives and the leaves spring back.
  pluck: { level: 0.09, reach: 9, seconds: 0.3, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.03, decay: 20, length: 0.26, hertz: 3100, q: 0.6, level: 0.5, rough: 0.7 })
    strike(w, rate, r, { at: 0.055, level: 0.7, modes: [[1450, 1, 210], [2600, 0.5, 280], [610, 0.5, 150]] })
  } },
  // Hooks letting go of each other, then a dry snap.
  rip: { level: 0.12, reach: 12, seconds: 0.42, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.21, count: 150, low: 1500, high: 6200, level: 0.5, decay: 900 })
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 16, length: 0.36, hertz: 2700, q: 0.5, level: 0.35, rough: 0.8 })
    strike(w, rate, r, { at: 0.2, level: 0.55, modes: [[1050, 1, 170], [2250, 0.6, 240]] })
  } },
  // Three soft, wet bites.
  munch: { level: 0.12, reach: 6, seconds: 0.72, paint(w, r) {
    for (const [at, level] of [[0.01, 1], [0.2, 0.62], [0.4, 0.42]]) {
      puff(w, rate, r, { at, attack: 0.012, decay: 26, length: 0.16, hertz: 860, q: 0.8, level, rough: 0.55 })
      puff(w, rate, r, { at: at + 0.02, attack: 0.02, decay: 34, length: 0.13, hertz: 2500, q: 0.7, level: level * 0.3, rough: 0.85 })
      strike(w, rate, r, { at: at + 0.008, level: level * 0.24, soft: 0.004, modes: [[190, 1, 38], [330, 0.5, 52]] })
    }
  } },
  // A long breath out through pursed lips.
  breath: { level: 0.13, reach: 7, seconds: 0.95, paint(w, r) {
    puff(w, rate, r, { at: 0.24, attack: 0.09, decay: 5, length: 0.62, hertz: 1050, q: 0.55, level: 1, rough: 0.35 })
    puff(w, rate, r, { at: 0.26, attack: 0.12, decay: 6.5, length: 0.55, hertz: 3300, q: 0.5, level: 0.32, rough: 0.5 })
    puff(w, rate, r, { at: 0.24, attack: 0.05, decay: 8, length: 0.4, hertz: 420, q: 0.7, level: 0.4, rough: 0.25 })
  } },
  toss: { level: 0.05, reach: 8, seconds: 0.24, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.07, decay: 24, length: 0.22, hertz: 1250, q: 0.6, level: 1 })
  } },
  // A light pat on cloth with the hooks taking hold.
  cling: { level: 0.12, reach: 16, seconds: 0.26, paint(w, r) {
    puff(w, rate, r, { at: 0.002, attack: 0.004, decay: 42, length: 0.12, hertz: 320, q: 0.6, level: 1 })
    grains(w, rate, r, { at: 0.012, length: 0.09, count: 46, low: 1900, high: 6000, level: 0.34, decay: 1000 })
  } },
  patter: { level: 0.05, reach: 10, seconds: 0.2, paint(w, r) {
    grains(w, rate, r, { at: 0.002, length: 0.09, count: 13, low: 900, high: 3800, level: 0.8, decay: 620, bias: 1.6 })
    puff(w, rate, r, { at: 0, attack: 0.003, decay: 48, length: 0.1, hertz: 700, q: 0.6, level: 0.4, rough: 0.4 })
  } },
}
export const forageSounds = Object.keys(recipes)

export function forageSound(context, kind) {
  const random = dice(24001 + forageSounds.indexOf(kind) * 6151)
  for (let i = 0; i < 8; i++) random()
  return draw(context, recipes[kind].seconds, rate, wave => {
    recipes[kind].paint(wave, random)
    finish(wave, rate, 0.8, 0.001, 0.02)
  })
}
export function forageLevel(kind, distance) {
  const { level, reach } = recipes[kind], f = Math.max(0, 1 - distance / reach)
  return level * f * f
}
