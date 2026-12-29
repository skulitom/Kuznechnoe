import { bubbles } from './stepAudio.js'
import { atOnce, stepwise } from './frameBudget.js'
import { printerRate } from './printerSignal.js'
import { creak, dice, finish, grains, puff, strike, tau } from './synth.js'

const rate = 32000

// A soft bell at an exact pitch.
function chime(wave, at, hertz, level, decay) {
  const first = Math.round(at * rate)
  for (let j = 0; first + j < wave.length; j++) {
    const t = j / rate, end = Math.min(1, (wave.length - first - j) / 2400)
    wave[first + j] += level * end * Math.min(1, t / 0.03) * (Math.exp(-decay * t) * Math.sin(tau * hertz * t) + 0.2 * Math.exp(-1.8 * decay * t) * Math.sin(2 * tau * hertz * t))
  }
}

// Spring latch, geared drum and a short scrape through a porcelain guide.
function filament(w, r, reverse) {
  const duration = w.length / rate
  strike(w, rate, r, { at: .002, level: .48, modes: [[560, 1, 76], [1870, .55, 132]] })
  puff(w, rate, r, { at: .011, attack: .03, length: duration * .83, decay: 7, hertz: reverse ? 920 : 1620, rough: .41, level: .32 })
  for (let i = 0; i < 10; i++) {
    const t = i / 9, progress = reverse ? 1 - (1 - t) ** 1.6 : t ** 1.6
    strike(w, rate, r, { at: .021 + duration * .7 * progress, level: i % 3 ? .14 : .23, modes: [[1320, 1, 219], [3150, .5, 310]] })
  }
  strike(w, rate, r, { at: duration * .8, level: reverse ? .33 : .17, modes: [[490, 1, 80], [2640, .4, 117]] })
}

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
  // A bottle or a tin down a steel urn, and a crumpled paper.
  bin: { level: 0.15, reach: 26, seconds: 0.62, paint(w, r) {
    strike(w, rate, r, { at: 0.004, level: 0.8, soft: 0.002, modes: [[212, 1, 15], [347, 0.7, 19], [591, 0.45, 26], [1130, 0.25, 44]] })
    strike(w, rate, r, { at: 0.12, level: 0.34, modes: [[1720, 1, 60], [2950, 0.5, 90], [212, 0.7, 20]] })
    strike(w, rate, r, { at: 0.21, level: 0.17, modes: [[1840, 1, 70], [260, 0.6, 26]] })
  } },
  // A bottle bursts: a dry crack, the walls falling apart, and splinters that skip away.
  shatter: { level: 0.2, reach: 39, seconds: 1.25, *paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.0012, decay: 85, length: 0.09, hertz: 3300, q: 0.4, level: 0.8, rough: 0.8 })
    yield
    strike(w, rate, r, { at: 0.001, level: 0.5, modes: [[760, 0.7, 90], [1890, 1, 75], [3270, 0.8, 85], [5120, 0.5, 110]] })
    yield
    for (let i = 0; i < 15; i++) {
      grains(w, rate, r, { at: 0.004, length: 0.2, count: 10, low: 2600, high: 11000, level: 0.6, decay: 420, bias: 1.8 })
      yield
    }
    for (let i = 0; i < 26; i++) {
      const hertz = 2300 + 4300 * r()
      strike(w, rate, r, { at: 0.02 + 0.85 * r() ** 1.9, level: 0.05 + 0.17 * r() ** 2 * (1 - i / 34), modes: [[hertz, 1, 34 + 40 * r()], [hertz * 1.57, 0.5, 70], [hertz * 2.21, 0.25, 95]] })
      yield
    }
  } },
  // The same at the bottom of a bin.
  crash: { level: 0.17, reach: 30, seconds: 0.9, *paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.002, decay: 60, length: 0.1, hertz: 1700, q: 0.5, level: 0.7, rough: 0.7 })
    yield
    strike(w, rate, r, { at: 0.002, level: 0.5, soft: 0.002, modes: [[212, 1, 17], [347, 0.7, 21], [1690, 0.6, 80], [2950, 0.4, 95]] })
    yield
    for (let i = 0; i < 9; i++) {
      grains(w, rate, r, { at: 0.004, length: 0.18, count: 10, low: 1700, high: 6200, level: 0.45, decay: 480, bias: 1.6 })
      yield
    }
    for (let i = 0; i < 9; i++) {
      strike(w, rate, r, { at: 0.03 + 0.4 * r() ** 1.6, level: 0.12 * r(), modes: [[1900 + 2600 * r(), 1, 60], [4300, 0.3, 110]] })
      yield
    }
  } },
  // A sole on splinters.
  shards: { level: 0.05, reach: 8, seconds: 0.34, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.17, count: 60, low: 2300, high: 9000, level: 0.45, decay: 700 })
    for (let i = 0; i < 4; i++) strike(w, rate, r, { at: 0.02 + 0.16 * r(), level: 0.14 * r(), modes: [[2600 + 2900 * r(), 1, 85], [6100, 0.4, 140]] })
  } },
  // Leaves brushed aside, and a short breath in through the teeth.
  sting: { level: 0.075, reach: 7, seconds: 0.8, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.16, count: 50, low: 1300, high: 5200, level: 0.3, decay: 900 })
    puff(w, rate, r, { at: 0.17, attack: 0.3, decay: 20, length: 0.5, hertz: 4100, q: 0.6, level: 0.62, rough: 0.12 })
    puff(w, rate, r, { at: 0.17, attack: 0.28, decay: 18, length: 0.48, hertz: 1900, q: 0.7, level: 0.2, rough: 0.1 })
  } },
  // A sole gives way and a palm skids over grit, with the same breath after it.
  graze: { level: 0.08, reach: 8, seconds: 0.85, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.2, count: 90, low: 900, high: 3600, level: 0.42, decay: 700 })
    puff(w, rate, r, { at: 0, attack: 0.02, decay: 22, length: 0.24, hertz: 760, q: 0.6, level: 0.6, rough: 0.7 })
    puff(w, rate, r, { at: 0.26, attack: 0.28, decay: 20, length: 0.46, hertz: 4000, q: 0.6, level: 0.5, rough: 0.12 })
  } },
  // A cool leaf patted flat, then a slow breath out.
  soothe: { level: 0.08, reach: 6, seconds: 1.5, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.012, decay: 30, length: 0.16, hertz: 620, q: 0.7, level: 0.8, rough: 0.3 })
    grains(w, rate, r, { at: 0.01, length: 0.09, count: 18, low: 1200, high: 3800, level: 0.16, decay: 800 })
    puff(w, rate, r, { at: 0.42, attack: 0.22, decay: 4.5, length: 1, hertz: 920, q: 0.55, level: 0.5, rough: 0.2 })
    puff(w, rate, r, { at: 0.44, attack: 0.24, decay: 6, length: 0.9, hertz: 2700, q: 0.5, level: 0.13, rough: 0.25 })
  } },
  rustle: { level: 0.07, reach: 12, seconds: 0.32, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.16, count: 60, low: 1500, high: 6400, level: 0.4, decay: 900 })
    strike(w, rate, r, { at: 0.05, level: 0.3, soft: 0.004, modes: [[225, 1, 26], [360, 0.5, 34]] })
  } },
  toss: { level: 0.05, reach: 8, seconds: 0.24, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.07, decay: 24, length: 0.22, hertz: 1250, q: 0.6, level: 1 })
  } },
  // A light pat on cloth with the hooks taking hold.
  cling: { level: 0.12, reach: 16, seconds: 0.26, paint(w, r) {
    puff(w, rate, r, { at: 0.002, attack: 0.004, decay: 42, length: 0.12, hertz: 320, q: 0.6, level: 1 })
    grains(w, rate, r, { at: 0.012, length: 0.09, count: 46, low: 1900, high: 6000, level: 0.34, decay: 1000 })
  } },
  // Two swallows from a bottle.
  sip: { level: 0.1, reach: 5, seconds: 0.86, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 13, length: 0.24, hertz: 1500, q: 0.8, level: 0.3, rough: 0.5 })
    for (const [at, level] of [[0.2, 1], [0.56, 0.8]]) {
      strike(w, rate, r, { at, level: level * 0.7, soft: 0.012, modes: [[205, 1, 30], [312, 0.6, 38], [470, 0.25, 55]] })
      puff(w, rate, r, { at: at + 0.02, attack: 0.02, decay: 26, length: 0.14, hertz: 520, q: 1.2, level: level * 0.5, rough: 0.4 })
      strike(w, rate, r, { at: at + 0.085, level: level * 0.35, soft: 0.01, modes: [[290, 1, 44], [430, 0.5, 58]] })
    }
  } },
  // Something dry breaks between the teeth.
  crunch: { level: 0.1, reach: 7, seconds: 0.66, paint(w, r) {
    for (const [at, level] of [[0.01, 1], [0.2, 0.6], [0.38, 0.42]]) {
      grains(w, rate, r, { at, length: 0.085, count: 42, low: 900, high: 4600, level: level * 0.62, decay: 700 })
      puff(w, rate, r, { at, attack: 0.006, decay: 40, length: 0.11, hertz: 1500, q: 0.6, level: level * 0.5, rough: 0.8 })
    }
  } },
  // Paper and foil, folded back.
  wrapper: { level: 0.07, reach: 7, seconds: 0.5, paint(w, r) {
    grains(w, rate, r, { at: 0, length: 0.2, count: 90, low: 1700, high: 7000, level: 0.4, decay: 900 })
    grains(w, rate, r, { at: 0.2, length: 0.2, count: 70, low: 1500, high: 6200, level: 0.32, decay: 900 })
    puff(w, rate, r, { at: 0.02, attack: 0.1, decay: 12, length: 0.4, hertz: 3600, q: 0.5, level: 0.3, rough: 0.85 })
  } },
  uncap: { level: 0.06, reach: 6, seconds: 0.26, paint(w, r) {
    strike(w, rate, r, { at: 0.01, level: 0.6, modes: [[780, 1, 90], [1650, 0.5, 140]] })
    puff(w, rate, r, { at: 0.02, attack: 0.01, decay: 26, length: 0.18, hertz: 1500, q: 0.7, level: 0.5, rough: 0.6 })
  } },
  // The cap gives and the bubbles rush up.
  fizz: { level: 0.08, reach: 7, seconds: 0.95, paint(w, r) {
    strike(w, rate, r, { at: 0.01, level: 0.5, modes: [[1250, 1, 120], [2700, 0.5, 190]] })
    puff(w, rate, r, { at: 0.015, attack: 0.02, decay: 7, length: 0.7, hertz: 5200, q: 0.5, level: 0.8, rough: 0.5 })
    grains(w, rate, r, { at: 0.1, length: 0.7, count: 130, low: 3000, high: 8500, level: 0.16, decay: 1200 })
  } },
  // A pot on a low boil: small round bubbles under the lid of steam.
  simmer: { level: 0.05, reach: 7, seconds: 2.02, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.35, decay: 1.6, length: 2.25, hertz: 420, q: 0.5, level: 0.4, rough: 0.35 })
    for (let i = 0; i < 26; i++) {
      const pitch = 190 + 260 * r()
      strike(w, rate, r, { at: 0.06 + 1.95 * r(), level: 0.1 + 0.2 * r(), soft: 0.009, modes: [[pitch, 1, 38], [pitch * 1.62, 0.35, 55]] })
    }
  } },
  // Butter in a pan.
  fry: { level: 0.045, reach: 7, seconds: 2.02, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.3, decay: 1.5, length: 2.25, hertz: 3300, q: 0.4, level: 0.42, rough: 0.7 })
    grains(w, rate, r, { at: 0.05, length: 2, count: 150, low: 1500, high: 5200, level: 0.2, decay: 700 })
  } },
  // The kettle as it warms.
  kettle: { level: 0.045, reach: 7, seconds: 2.02, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.6, decay: 1.4, length: 2.25, hertz: 620, q: 0.7, level: 0.7, rough: 0.4 })
    puff(w, rate, r, { at: 0.1, attack: 0.7, decay: 1.7, length: 2.1, hertz: 1900, q: 0.6, level: 0.22, rough: 0.5 })
  } },
  // Hot water into a glass, higher as it fills.
  pour: { level: 0.06, reach: 6, seconds: 1.45, paint(w, r) {
    for (let i = 0; i < 9; i++) puff(w, rate, r, { at: 0.02 + i * 0.13, attack: 0.06, decay: 13, length: 0.3, hertz: 620 + 95 * i, q: 1.6, level: 0.5, rough: 0.5 })
    puff(w, rate, r, { at: 0, attack: 0.1, decay: 2.6, length: 1.35, hertz: 2300, q: 0.5, level: 0.2, rough: 0.6 })
  } },
  // A spoon laid on the rim.
  clink: { level: 0.04, reach: 7, seconds: 0.4, paint(w, r) {
    strike(w, rate, r, { at: 0.01, level: 0.6, soft: 0.002, modes: [[1180, 1, 24], [2310, 0.35, 34], [3420, 0.12, 48]] })
    strike(w, rate, r, { at: 0.12, level: 0.25, soft: 0.002, modes: [[1210, 1, 28], [2380, 0.3, 38]] })
  } },
  // The computer in the study starts, stops and has something to say.
  welcome: { level: 0.05, reach: 6, seconds: 2.6, paint(w) {
    for (const [at, hertz, level] of [[0.02, 293.7, 0.4], [0.24, 440, 0.35], [0.46, 587.3, 0.37], [0.8, 740, 0.3], [0.84, 370, 0.25]]) chime(w, at, hertz, level, 2.6)
  } },
  goodbye: { level: 0.045, reach: 6, seconds: 1.9, paint(w) {
    for (const [at, hertz, level] of [[0.02, 587.3, 0.35], [0.26, 440, 0.35], [0.5, 293.7, 0.4]]) chime(w, at, hertz, level, 3.4)
  } },
  notice: { level: 0.04, reach: 5, seconds: 0.8, paint(w) {
    chime(w, 0.01, 523.3, 0.5, 7)
  } },
  // A page out of a school notebook.
  tear: { level: 0.07, reach: 8, seconds: 0.4, paint(w, r) {
    grains(w, rate, r, { at: 0.01, length: 0.24, count: 170, low: 1700, high: 6800, level: 0.42, decay: 1100 })
    puff(w, rate, r, { at: 0.01, attack: 0.16, decay: 26, length: 0.34, hertz: 3400, q: 0.5, level: 0.5, rough: 0.8 })
  } },
  // A thin jet of water, and where it lands.
  squirt: { level: 0.05, reach: 12, seconds: 0.36, paint(w, r) {
    puff(w, rate, r, { at: 0.002, attack: 0.02, decay: 11, length: 0.32, hertz: 4200, q: 0.6, level: 0.8, rough: 0.35 })
    strike(w, rate, r, { at: 0.002, level: 0.25, soft: 0.002, modes: [[1500, 1, 160], [2700, 0.5, 210]] })
  } },
  spatter: { level: 0.05, reach: 12, seconds: 0.3, paint(w, r) {
    grains(w, rate, r, { at: 0.002, length: 0.17, count: 26, low: 700, high: 3000, level: 0.6, decay: 420 })
    puff(w, rate, r, { at: 0, attack: 0.006, decay: 30, length: 0.16, hertz: 900, q: 0.5, level: 0.4, rough: 0.6 })
  } },
  // The little rods inside a roly-poly ring as it rocks, slower and slower.
  tinkle: { level: 0.075, reach: 20, seconds: 4.2, paint(w, r) {
    const notes = [1318.5, 1568, 1760, 2093]
    for (let i = 0, at = 0.02; at < 3; i++, at += 0.15 + 0.022 * i + 0.05 * r()) {
      const hertz = notes[(i * 3 + Math.floor(2 * r())) % 4], level = 0.5 * Math.exp(-0.75 * at)
      strike(w, rate, r, { at, level, soft: 0.003, modes: [[hertz, 1, 5], [hertz * 2.76, 0.3, 11], [hertz * 5.4, 0.08, 26]] })
    }
  } },
  // A tin top: three reeds that sink a little as it slows down.
  hum: { level: 0.045, reach: 16, seconds: 6.9, paint(w, r) {
    const reeds = [[294, 1], [370, 0.75], [440, 0.6]].map(([hertz, level]) => ({ hertz, level, phase: r() }))
    let low = 0
    for (let i = 0; i < w.length; i++) {
      const t = i / rate, slow = 1 - 0.16 * (t / 6.9) ** 2, swell = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, 6.8 - t) / 1.8), beat = 0.82 + 0.18 * Math.sin(tau * (5.5 - 0.4 * t) * t)
      let v = 0
      for (const reed of reeds) {
        reed.phase += reed.hertz * slow / rate
        v += reed.level * (Math.sin(tau * reed.phase) + 0.28 * Math.sin(tau * 2 * reed.phase) + 0.1 * Math.sin(tau * 3 * reed.phase))
      }
      low += (r() * 2 - 1 - low) * 0.12
      w[i] += swell * beat * (0.3 * v + 0.5 * low)
    }
  } },
  // A soft palm against a stretched balloon.
  balloonTap: { level: .083, reach: 13, seconds: .24, paint(w, r) {
    strike(w, rate, r, { at: .003, level: .72, soft: .006, modes: [[245, 1, 28], [368, .53, 36], [657, .26, 46], [924, .16, 58]] })
    puff(w, rate, r, { at: .003, attack: .002, decay: 79, length: .069, hertz: 1850, q: 1.3, level: .24, rough: .4 })
  } },
  // A rubber ball on the ground.
  bounce: { level: 0.13, reach: 26, seconds: 0.3, paint(w, r) {
    strike(w, rate, r, { at: 0.004, level: 0.9, soft: 0.005, modes: [[128, 1, 24], [212, 0.55, 30], [395, 0.16, 44]] })
    puff(w, rate, r, { at: 0.002, attack: 0.004, decay: 48, length: 0.1, hertz: 540, q: 0.6, level: 0.35, rough: 0.4 })
  } },
  // A few coins put down on the counter.
  coins: { level: 0.06, reach: 7, seconds: 0.55, paint(w, r) {
    for (const [at, level, pitch] of [[0.01, 1, 1], [0.09, 0.7, 1.13], [0.21, 0.5, 0.94]])
      strike(w, rate, r, { at, level: level * 0.5, modes: [[3150 * pitch, 1, 34], [5230 * pitch, 0.6, 46], [7400 * pitch, 0.3, 62], [900, 0.3, 160]] })
  } },
  // A pea whistle: the note flutters as the pea goes round.
  whistle: { level: 0.17, reach: 520, seconds: 0.95, paint(w, r) {
    let phase = 0, low = 0
    for (let i = 0; i < w.length; i++) {
      const t = i / rate, breath = Math.min(1, t / 0.05) * Math.min(1, Math.max(0, 0.86 - t) / 0.16), flutter = Math.sin(tau * (33 + 5 * t) * t)
      phase += (2560 + 70 * Math.min(1, t / 0.12) + 85 * flutter) / rate
      low += (r() * 2 - 1 - low) * 0.5
      w[i] += breath * ((0.62 + 0.38 * flutter) * (0.8 * Math.sin(tau * phase) + 0.12 * Math.sin(tau * 2 * phase)) + 0.1 * low)
    }
  } },
  // Two palms, and two glasses.
  clap: { level: 0.13, reach: 22, seconds: 0.2, paint(w, r) {
    puff(w, rate, r, { at: 0.001, attack: 0.002, decay: 70, length: 0.09, hertz: 1250, q: 0.6, level: 1, rough: 0.5 })
    puff(w, rate, r, { at: 0.002, attack: 0.003, decay: 46, length: 0.12, hertz: 480, q: 0.8, level: 0.6, rough: 0.3 })
  } },
  cheers: { level: 0.07, reach: 18, seconds: 0.7, paint(w, r) {
    strike(w, rate, r, { at: 0.004, level: 0.6, soft: 0.0015, modes: [[2140, 1, 11], [3520, 0.5, 15], [5230, 0.22, 22], [1050, 0.2, 40]] })
    strike(w, rate, r, { at: 0.03, level: 0.22, soft: 0.002, modes: [[2310, 1, 13], [3790, 0.4, 19]] })
  } },
  patter: { level: 0.05, reach: 10, seconds: 0.2, paint(w, r) {
    grains(w, rate, r, { at: 0.002, length: 0.09, count: 13, low: 900, high: 3800, level: 0.8, decay: 620, bias: 1.6 })
    puff(w, rate, r, { at: 0, attack: 0.003, decay: 48, length: 0.1, hertz: 700, q: 0.6, level: 0.4, rough: 0.4 })
  } },
  // A handful of sunflower seeds: a dry rustle out of the packet, then they come down one after another.
  strew: { level: 0.042, reach: 11, seconds: 0.72, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 17, length: 0.24, hertz: 2300, q: 0.5, level: 0.22, rough: 0.7 })
    grains(w, rate, r, { at: 0.2, length: 0.42, count: 30, low: 1100, high: 3600, level: 0.7, decay: 520, bias: 0.8 })
  } },
  // Something soft drops on the ground.
  plop: { level: 0.09, reach: 14, seconds: 0.26, paint(w, r) {
    puff(w, rate, r, { at: 0.001, attack: 0.004, decay: 34, length: 0.15, hertz: 210, q: 0.7, level: 1, rough: 0.3 })
    puff(w, rate, r, { at: 0.004, attack: 0.006, decay: 46, length: 0.12, hertz: 1300, q: 0.5, level: 0.22, rough: 0.8 })
    strike(w, rate, r, { at: 0.002, level: 0.4, soft: 0.006, modes: [[120, 1, 34], [205, 0.5, 48]] })
  } },
  // A bottle, a jar or a tin knocks once and settles.
  clunk: { level: 0.08, reach: 16, seconds: 0.34, paint(w, r) {
    strike(w, rate, r, { at: 0.001, level: 0.55, soft: 0.002, modes: [[410, 1, 52], [930, 0.5, 70], [1720, 0.24, 96]] })
    strike(w, rate, r, { at: 0.115, level: 0.2, soft: 0.002, modes: [[440, 1, 60], [980, 0.45, 84]] })
    puff(w, rate, r, { at: 0, attack: 0.004, decay: 42, length: 0.12, hertz: 260, q: 0.7, level: 0.6, rough: 0.3 })
  } },
  // Into the lake, with a few drops falling back.
  splash: { level: 0.12, reach: 24, seconds: 0.62, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.012, decay: 11, length: 0.42, hertz: 900, q: 0.5, level: 0.8, rough: 0.6 })
    puff(w, rate, r, { at: 0.02, attack: 0.03, decay: 14, length: 0.35, hertz: 330, q: 0.9, level: 0.7, rough: 0.35 })
    grains(w, rate, r, { at: 0.12, length: 0.4, count: 26, low: 800, high: 2600, level: 0.35, decay: 260 })
  } },
  // Dry wood on dry wood.
  stick: { level: 0.09, reach: 14, seconds: 0.32, paint(w, r) {
    strike(w, rate, r, { at: 0.002, level: 0.5, soft: 0.002, modes: [[520, 1, 75], [1180, 0.5, 105], [2050, 0.2, 150]] })
    strike(w, rate, r, { at: 0.085, level: 0.22, soft: 0.002, modes: [[610, 1, 90], [1340, 0.45, 120]] })
    puff(w, rate, r, { at: 0, attack: 0.004, decay: 40, length: 0.12, hertz: 900, q: 0.5, level: 0.35, rough: 0.7 })
  } },
  // A match along the box, a small flare, and then the twigs take.
  light: { level: 0.11, reach: 12, seconds: 2.4, paint(w, r) {
    puff(w, rate, r, { at: 0.01, attack: 0.05, decay: 14, length: 0.16, hertz: 3300, q: 0.5, level: 0.7, rough: 0.85 })
    puff(w, rate, r, { at: 0.15, attack: 0.05, decay: 6, length: 0.7, hertz: 1500, q: 0.45, level: 0.75, rough: 0.35 })
    puff(w, rate, r, { at: 0.55, attack: 0.55, decay: 1.9, length: 1.8, hertz: 300, q: 0.5, level: 0.75, rough: 0.45 })
    grains(w, rate, r, { at: 0.8, length: 1.4, count: 46, low: 1300, high: 5000, level: 0.42, decay: 700 })
  } },
  // Dry wood catching from the coals.
  catch: { level: 0.08, reach: 14, seconds: 1.5, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.3, decay: 3.2, length: 1.4, hertz: 330, q: 0.5, level: 0.9, rough: 0.4 })
    grains(w, rate, r, { at: 0.12, length: 1.1, count: 38, low: 1300, high: 4800, level: 0.42, decay: 700 })
  } },
  // Raking through ash and charcoal.
  ash: { level: 0.08, reach: 8, seconds: 0.8, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.16, decay: 7, length: 0.7, hertz: 1200, q: 0.45, level: 0.55, rough: 0.8 })
    grains(w, rate, r, { at: 0.04, length: 0.55, count: 60, low: 900, high: 3800, level: 0.4, decay: 620 })
  } },
  // The point going in.
  skewer: { level: 0.07, reach: 6, seconds: 0.36, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 15, length: 0.3, hertz: 760, q: 0.6, level: 0.9, rough: 0.75 })
    puff(w, rate, r, { at: 0.04, attack: 0.08, decay: 20, length: 0.25, hertz: 2300, q: 0.5, level: 0.24, rough: 0.8 })
  } },
  // Fat on a hot skin, much softer than a pan.
  sizzle: { level: 0.04, reach: 5, seconds: 2.4, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.5, decay: 1.6, length: 2.35, hertz: 3900, q: 0.4, level: 0.34, rough: 0.75 })
    grains(w, rate, r, { at: 0.1, length: 2.1, count: 70, low: 1500, high: 5000, level: 0.2, decay: 760 })
  } },
  toast: { level: 0.022, reach: 4, seconds: 2.2, paint(w, r) {
    grains(w, rate, r, { at: 0.05, length: 2, count: 34, low: 1600, high: 5200, level: 0.4, decay: 900 })
  } },
  // Sleeves and trousers brush once across dry snow.
  sweep: { level: 0.05, reach: 14, seconds: 0.8, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.24, decay: 6.5, length: 0.78, hertz: 1500, q: 0.45, level: 1, rough: 0.6 })
    puff(w, rate, r, { at: 0.05, attack: 0.28, decay: 8, length: 0.7, hertz: 4200, q: 0.5, level: 0.3, rough: 0.85 })
  } },
  // Somebody in a thick coat lands on their back in it.
  flop: { level: 0.16, reach: 24, seconds: 0.6, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.014, decay: 17, length: 0.4, hertz: 150, q: 0.6, level: 1, rough: 0.3 })
    puff(w, rate, r, { at: 0.006, attack: 0.03, decay: 11, length: 0.55, hertz: 1150, q: 0.45, level: 0.5, rough: 0.7 })
  } },
  // New sounds go last, because the place in this list decides how the others turn out.
  // Claws up the bark of a pine.
  scratch: { level: 0.05, reach: 22, seconds: 0.62, paint(w, r) {
    for (let i = 0; i < 6; i++) grains(w, rate, r, { at: 0.004 + 0.085 * i + 0.02 * r(), length: 0.045, count: 15, low: 1700, high: 5600, level: 0.55 * (1 - 0.09 * i), decay: 1000 })
  } },
  // Small teeth on the shell of a seed.
  gnaw: { level: 0.035, reach: 5, seconds: 0.5, paint(w, r) {
    for (let i = 0; i < 7; i++) grains(w, rate, r, { at: 0.004 + 0.058 * i + 0.008 * r(), length: 0.018, count: 6, low: 2300, high: 6500, level: 0.4 + 0.3 * r(), decay: 1500 })
  } },
  // A hedgehog noses through the leaves, and puffs when it is touched.
  snuffle: { level: 0.045, reach: 9, seconds: 0.7, paint(w, r) {
    for (const [at, level] of [[0.01, 0.8], [0.17, 1], [0.36, 0.6]]) puff(w, rate, r, { at, attack: 0.03, decay: 26, length: 0.14, hertz: 1500, q: 0.7, level: level * 0.5, rough: 0.7 })
    grains(w, rate, r, { at: 0.06, length: 0.5, count: 30, low: 1300, high: 5200, level: 0.24, decay: 800 })
  } },
  huff: { level: 0.05, reach: 7, seconds: 0.6, paint(w, r) {
    for (const [at, level] of [[0.005, 1], [0.21, 0.6]]) puff(w, rate, r, { at, attack: 0.012, decay: 19, length: 0.2, hertz: 1900, q: 0.5, level, rough: 0.55 })
  } },
  // A bell of folded sheet iron on a strap: dull, with hardly any ring.
  bell: { level: 0.055, reach: 190, seconds: 1.1, paint(w, r) {
    for (const [at, level] of [[0.004, 1], [0.24, 0.42]]) strike(w, rate, r, { at, level: level * 0.5, soft: 0.003, modes: [[612, 1, 9], [941, 0.55, 13], [1498, 0.3, 20], [2210, 0.12, 34], [318, 0.3, 18]] })
  } },
  // The rod goes over, and the line runs out after it.
  cast: { level: 0.055, reach: 14, seconds: 0.9, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.1, decay: 13, length: 0.4, hertz: 760, q: 0.7, level: 1, rough: 0.12 })
    puff(w, rate, r, { at: 0.12, attack: 0.08, decay: 5.5, length: 0.72, hertz: 1500, q: 0.8, level: 0.2, rough: 0.55 })
  } },
  // A float on still water: one low drop and a smaller one.
  plip: { level: 0.075, reach: 26, seconds: 0.42, paint(w, r) {
    strike(w, rate, r, { at: 0.004, level: 0.7, soft: 0.009, modes: [[465, 1, 34], [742, 0.35, 48]] })
    strike(w, rate, r, { at: 0.115, level: 0.26, soft: 0.008, modes: [[610, 1, 46], [980, 0.3, 60]] })
    puff(w, rate, r, { at: 0, attack: 0.008, decay: 30, length: 0.18, hertz: 620, q: 0.8, level: 0.4, rough: 0.4 })
  } },
  // A few turns of the reel: a soft pawl on a small wheel.
  reel: { level: 0.03, reach: 8, seconds: 0.5, paint(w, r) {
    for (let i = 0; i < 9; i++) strike(w, rate, r, { at: 0.01 + 0.047 * i + 0.006 * r(), level: 0.5 + 0.2 * r(), soft: 0.0015, modes: [[1240, 1, 230], [2150, 0.35, 300], [420, 0.5, 150]] })
    puff(w, rate, r, { at: 0, attack: 0.1, decay: 5, length: 0.46, hertz: 700, q: 0.7, level: 0.22, rough: 0.4 })
  } },
  // The line comes up tight out of the water.
  strike: { level: 0.06, reach: 16, seconds: 0.42, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.05, decay: 17, length: 0.3, hertz: 880, q: 0.7, level: 0.9, rough: 0.2 })
    grains(w, rate, r, { at: 0.08, length: 0.26, count: 18, low: 700, high: 2300, level: 0.3, decay: 300 })
  } },
  // A fish pulls away: the reel gives line and the water swirls.
  run: { level: 0.05, reach: 14, seconds: 1.05, paint(w, r) {
    for (let at = 0.02, i = 0; at < 0.8; i++) {
      strike(w, rate, r, { at, level: 0.42 * (1 - at) + 0.08 * r(), soft: 0.0015, modes: [[1080, 1, 240], [1890, 0.3, 310], [380, 0.6, 150]] })
      at += 0.022 + 0.0011 * i + 0.003 * r()
    }
    puff(w, rate, r, { at: 0.04, attack: 0.16, decay: 6, length: 0.8, hertz: 380, q: 0.8, level: 0.55, rough: 0.45 })
  } },
  // A fish slips into the water, or is lifted out of it.
  slip: { level: 0.1, reach: 26, seconds: 0.85, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.03, decay: 9, length: 0.5, hertz: 520, q: 0.6, level: 0.8, rough: 0.5 })
    puff(w, rate, r, { at: 0.03, attack: 0.04, decay: 12, length: 0.4, hertz: 240, q: 0.9, level: 0.6, rough: 0.3 })
    for (const [at, hertz] of [[0.31, 540], [0.44, 690], [0.6, 610]]) strike(w, rate, r, { at, level: 0.12, soft: 0.009, modes: [[hertz, 1, 42], [hertz * 1.6, 0.3, 56]] })
  } },
  // Wooden slats and a steel frame take somebody's weight.
  creak: { level: 0.06, reach: 14, seconds: 0.62, paint(w, r) {
    creak(w, rate, r, { at: 0.03, length: 0.24, from: 62, to: 38, hertz: [380, 910, 1640], level: 0.5 })
    creak(w, rate, r, { at: 0.34, length: 0.16, from: 46, to: 30, hertz: [340, 820], level: 0.26 })
    puff(w, rate, r, { at: 0, attack: 0.02, decay: 20, length: 0.3, hertz: 240, q: 0.7, level: 0.5, rough: 0.4 })
  } },
  // A sled comes down on snow, or goes over a bump.
  thump: { level: 0.15, reach: 28, seconds: 0.42, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.005, decay: 26, length: 0.28, hertz: 125, q: 0.7, level: 1, rough: 0.25 })
    puff(w, rate, r, { at: 0.004, attack: 0.012, decay: 17, length: 0.36, hertz: 1050, q: 0.5, level: 0.3, rough: 0.7 })
    strike(w, rate, r, { at: 0.006, level: 0.13, soft: 0.002, modes: [[510, 1, 48], [1270, 0.4, 70]] })
  } },
  // Its curved front meets something hard.
  knock: { level: 0.13, reach: 28, seconds: 0.45, paint(w, r) {
    strike(w, rate, r, { at: 0.001, level: 0.42, soft: 0.0015, modes: [[330, 1, 44], [760, 0.6, 52], [1540, 0.3, 60], [2480, 0.12, 80]] })
    puff(w, rate, r, { at: 0, attack: 0.003, decay: 34, length: 0.2, hertz: 190, q: 0.7, level: 0.9, rough: 0.25 })
    strike(w, rate, r, { at: 0.09, level: 0.1, soft: 0.002, modes: [[350, 1, 60], [800, 0.4, 80]] })
  } },
  // Something small goes through the wet ice crumbs in a hole.
  slush: { level: 0.045, reach: 12, seconds: 0.55, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.03, decay: 15, length: 0.34, hertz: 460, q: 0.6, level: 0.7, rough: 0.5 })
    grains(w, rate, r, { at: 0.02, length: 0.34, count: 26, low: 900, high: 3000, level: 0.24, decay: 420 })
    strike(w, rate, r, { at: 0.16, level: 0.14, soft: 0.009, modes: [[520, 1, 40], [840, 0.3, 56]] })
  } },
  // A fish beats its tail on the snow, twice and softly.
  flap: { level: 0.05, reach: 13, seconds: 0.5, paint(w, r) {
    for (const [at, level] of [[0.004, 1], [0.17, 0.6]]) {
      puff(w, rate, r, { at, attack: 0.008, decay: 30, length: 0.16, hertz: 210, q: 0.7, level, rough: 0.35 })
      puff(w, rate, r, { at: at + 0.004, attack: 0.02, decay: 24, length: 0.2, hertz: 1250, q: 0.5, level: level * 0.3, rough: 0.7 })
    }
  } },
  // Somebody wants to say something: psst, through the teeth.
  psst: { level: 0.05, reach: 24, seconds: 0.42, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.004, decay: 90, length: 0.05, hertz: 900, q: 0.7, level: 0.9, rough: 0.2 })
    puff(w, rate, r, { at: 0.03, attack: 0.05, decay: 13, length: 0.24, hertz: 5600, q: 0.9, level: 0.8, rough: 0.12 })
    puff(w, rate, r, { at: 0.275, attack: 0.003, decay: 70, length: 0.1, hertz: 3400, q: 0.6, level: 0.75, rough: 0.2 })
  } },
  // A big stuffed cushion lands on a carpet.
  plump: { level: 0.1, reach: 9, seconds: 0.5, paint(w, r) {
    puff(w, rate, r, { at: 0.004, attack: 0.012, decay: 19, length: 0.4, hertz: 150, q: 0.6, level: 1, rough: 0.2 })
    puff(w, rate, r, { at: 0.01, attack: 0.02, decay: 24, length: 0.3, hertz: 520, q: 0.5, level: 0.4, rough: 0.5 })
    puff(w, rate, r, { at: 0.03, attack: 0.05, decay: 17, length: 0.42, hertz: 1700, q: 0.5, level: 0.1, rough: 0.6 })
  } },
  // A key of the cassette player goes down on its spring and catches.
  key: { level: 0.05, reach: 7, seconds: 0.34, paint(w, r) {
    strike(w, rate, r, { at: 0.012, level: 0.45, soft: 0.002, modes: [[340, 1, 60], [820, 0.6, 95], [1650, 0.25, 160]] })
    strike(w, rate, r, { at: 0.075, level: 0.8, soft: 0.0015, modes: [[265, 1, 48], [610, 0.7, 80], [1420, 0.35, 150], [2600, 0.12, 240]] })
    puff(w, rate, r, { at: 0.07, attack: 0.004, decay: 60, length: 0.09, hertz: 900, q: 0.6, level: 0.35, rough: 0.5 })
  } },
  // Its little door springs open against a stop, or is pushed shut.
  lid: { level: 0.05, reach: 7, seconds: 0.3, paint(w, r) {
    strike(w, rate, r, { at: 0.006, level: 0.3, soft: 0.002, modes: [[720, 1, 90], [1560, 0.4, 150]] })
    strike(w, rate, r, { at: 0.06, level: 0.75, soft: 0.002, modes: [[260, 1, 46], [620, 0.65, 80], [1350, 0.3, 150]] })
    puff(w, rate, r, { at: 0.055, attack: 0.005, decay: 55, length: 0.1, hertz: 1000, q: 0.6, level: 0.35, rough: 0.5 })
  } },
  // A cassette slides past plastic, or against another one, and its reels rattle a little.
  shuffle: { level: 0.04, reach: 6, seconds: 0.3, paint(w, r) {
    puff(w, rate, r, { at: 0.004, attack: 0.03, decay: 26, length: 0.16, hertz: 2100, q: 0.6, level: 0.3, rough: 0.6 })
    for (const [at, level, k] of [[0.02, 0.35, 1.3], [0.085, 0.5, 1], [0.12, 0.2, 1.5]]) strike(w, rate, r, { at, level, soft: 0.0015, modes: [[880 * k, 1, 110], [1930 * k, 0.45, 180]] })
  } },
  // A plastic box with batteries in it is set down on its four rubber feet.
  stand: { level: 0.075, reach: 12, seconds: 0.36, paint(w, r) {
    puff(w, rate, r, { at: 0.006, attack: 0.006, decay: 42, length: 0.16, hertz: 170, q: 0.7, level: 1, rough: 0.2 })
    strike(w, rate, r, { at: 0.012, level: 0.3, soft: 0.003, modes: [[210, 1, 40], [470, 0.5, 70]] })
    strike(w, rate, r, { at: 0.075, level: 0.16, soft: 0.002, modes: [[760, 1, 95], [1500, 0.3, 160]] })
  } },
  // It is taken by its handle, which clicks upright.
  lift: { level: 0.045, reach: 8, seconds: 0.3, paint(w, r) {
    strike(w, rate, r, { at: 0.008, level: 0.35, soft: 0.002, modes: [[540, 1, 80], [1240, 0.4, 140]] })
    puff(w, rate, r, { at: 0.03, attack: 0.03, decay: 24, length: 0.18, hertz: 700, q: 0.5, level: 0.35, rough: 0.5 })
    strike(w, rate, r, { at: 0.11, level: 0.25, soft: 0.002, modes: [[430, 1, 70], [980, 0.4, 120]] })
  } },
  // A tap is turned: the lever clicks over and the water comes up the pipe.
  valve: { level: 0.05, reach: 7, seconds: 0.4, paint(w, r) {
    strike(w, rate, r, { at: 0.012, level: 0.7, soft: 0.002, modes: [[690, 1, 75], [1480, 0.45, 120], [330, 0.5, 60]] })
    puff(w, rate, r, { at: 0.05, attack: 0.09, decay: 13, length: 0.32, hertz: 640, q: 0.6, level: 0.45, rough: 0.6 })
  } },
  // It is shut, and the last drops fall.
  shut: { level: 0.045, reach: 7, seconds: 2.3, paint(w, r) {
    strike(w, rate, r, { at: 0.012, level: 0.55, soft: 0.002, modes: [[610, 1, 80], [1320, 0.4, 125], [300, 0.5, 60]] })
    puff(w, rate, r, { at: 0.02, attack: 0.02, decay: 16, length: 0.3, hertz: 720, q: 0.6, level: 0.35, rough: 0.6 })
    for (const [at, level, hertz] of [[0.42, 0.42, 860], [0.95, 0.3, 980], [1.86, 0.2, 910]])
      strike(w, rate, r, { at, level, soft: 0.004, modes: [[hertz, 1, 42], [hertz * 1.63, 0.3, 66]] })
  } },
  // The cistern empties: a push of the button, a rush round the bowl and a gurgle at the end.
  flush: { level: 0.12, reach: 11, seconds: 4.6, paint(w, r) {
    strike(w, rate, r, { at: 0.01, level: 0.3, soft: 0.002, modes: [[420, 1, 70], [930, 0.5, 110]] })
    puff(w, rate, r, { at: 0.1, attack: 0.3, decay: 1.05, length: 3.6, hertz: 380, q: 0.5, level: 1, rough: 0.35 })
    puff(w, rate, r, { at: 0.16, attack: 0.28, decay: 1.3, length: 3.2, hertz: 1050, q: 0.5, level: 0.42, rough: 0.55 })
    bubbles(w, rate, r, { at: 0.2, length: 3, count: 330, low: 240, high: 1300, level: 0.16 })
    for (const [at, level] of [[2.75, 0.5], [2.98, 0.75], [3.2, 0.6], [3.5, 0.4], [3.9, 0.2]]) {
      bubbles(w, rate, r, { at, length: 0.12, count: 7, low: 130, high: 380, level: 0.5 * level })
      puff(w, rate, r, { at, attack: 0.03, decay: 20, length: 0.2, hertz: 270, q: 1, level: 0.5 * level, rough: 0.4 })
    }
  } },
  // Dry snow gives way under a heavy ball, with the short creak that frost makes.
  pack: { level: 0.06, reach: 16, seconds: 0.62, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.09, decay: 9, length: 0.58, hertz: 330, q: 0.6, level: 0.8, rough: 0.55 })
    creak(w, rate, r, { at: 0.04, length: 0.34, from: 84, to: 58, hertz: [640, 1150], level: 0.2, q: 3 })
    grains(w, rate, r, { at: 0.03, length: 0.42, count: 46, low: 700, high: 2600, level: 0.2, decay: 520 })
  } },
  // Mittens pat snow firm, twice.
  pat: { level: 0.055, reach: 11, seconds: 0.5, paint(w, r) {
    for (const [at, level] of [[0.004, 1], [0.19, 0.75]]) {
      puff(w, rate, r, { at, attack: 0.012, decay: 32, length: 0.17, hertz: 270, q: 0.6, level, rough: 0.3 })
      grains(w, rate, r, { at: at + 0.004, length: 0.07, count: 16, low: 800, high: 2900, level: level * 0.2, decay: 620 })
    }
  } },
  // One ball of snow settles on another.
  heap: { level: 0.09, reach: 16, seconds: 0.6, paint(w, r) {
    puff(w, rate, r, { at: 0.004, attack: 0.014, decay: 18, length: 0.4, hertz: 140, q: 0.6, level: 1, rough: 0.25 })
    puff(w, rate, r, { at: 0.012, attack: 0.03, decay: 13, length: 0.5, hertz: 720, q: 0.5, level: 0.36, rough: 0.65 })
    creak(w, rate, r, { at: 0.07, length: 0.2, from: 70, to: 46, hertz: [520, 980], level: 0.12, q: 3 })
  } },
  // The lid of the toilet leans back against the cistern.
  seatLid: { level: 0.055, reach: 7, seconds: 0.5, paint(w, r) {
    strike(w, rate, r, { at: 0.3, level: 0.8, soft: 0.002, modes: [[290, 1, 46], [640, 0.55, 74], [1350, 0.2, 130]] })
    strike(w, rate, r, { at: 0.385, level: 0.2, soft: 0.002, modes: [[310, 1, 60], [690, 0.5, 90]] })
    puff(w, rate, r, { at: 0.02, attack: 0.14, decay: 14, length: 0.3, hertz: 420, q: 0.6, level: 0.18, rough: 0.6 })
  } },
  // A part goes between two spring clips, which give and close.
  clip: { level: 0.055, reach: 7, seconds: 0.3, paint(w, r) {
    puff(w, rate, r, { at: 0.004, attack: 0.02, decay: 34, length: 0.1, hertz: 1300, q: 0.6, level: 0.25, rough: 0.6 })
    for (const [at, level, k] of [[0.05, 0.75, 1], [0.082, 0.5, 1.18]]) strike(w, rate, r, { at, level, soft: 0.0015, modes: [[480 * k, 1, 62], [1130 * k, 0.55, 95], [2350 * k, 0.18, 190]] })
  } },
  // In the receiver of a telephone: far away somebody else picks up.
  pickup: { level: 0.05, reach: 4, seconds: 0.7, paint(w, r) {
    strike(w, rate, r, { at: 0.02, level: 0.7, soft: 0.002, modes: [[620, 1, 70], [1380, 0.5, 110]] })
    strike(w, rate, r, { at: 0.13, level: 0.4, soft: 0.002, modes: [[540, 1, 80], [1210, 0.4, 120]] })
    puff(w, rate, r, { at: 0.2, attack: 0.12, decay: 9, length: 0.45, hertz: 620, q: 0.6, level: 0.16, rough: 0.5 })
  } },
  // One short tone on the line.
  pip: { level: 0.032, reach: 4, seconds: 0.24, paint(w) {
    for (let i = 0; i < w.length; i++) { const t = i / rate, edge = Math.min(1, t * 90, (0.19 - t) * 90); if (edge > 0) w[i] += 0.7 * edge * Math.sin(tau * 850 * t) }
  } },
  // New ones go to the end, or every sound after them would come out a little different.
  // The phone buzzes in the pocket, twice and briefly. Cloth keeps most of it in.
  buzz: { level: 0.028, reach: 3, seconds: 0.62, paint(w, r) {
    for (const at of [0.01, 0.32]) {
      const first = Math.round(at * rate), long = Math.round(0.19 * rate)
      for (let j = 0; j < long && first + j < w.length; j++) {
        const t = j / rate, hertz = 152 + 9 * Math.min(1, t / 0.05), swell = Math.min(1, t / 0.035, (long - j) / rate / 0.05)
        w[first + j] += swell * (0.62 * Math.sin(tau * hertz * t) + 0.24 * Math.sin(2 * tau * hertz * t + 0.6) + 0.07 * Math.sin(3 * tau * hertz * t))
      }
      puff(w, rate, r, { at, attack: 0.03, decay: 9, length: 0.2, hertz: 460, q: 0.6, level: 0.14, rough: 0.7 })
    }
  } },
  // A quick breath in through the teeth.
  ouch: { level: 0.07, reach: 9, seconds: 0.5, paint(w, r) {
    puff(w, rate, r, { at: 0.01, attack: 0.2, decay: 22, length: 0.4, hertz: 4200, q: 0.6, level: 0.62, rough: 0.12 })
    puff(w, rate, r, { at: 0.01, attack: 0.18, decay: 20, length: 0.38, hertz: 1900, q: 0.7, level: 0.24, rough: 0.1 })
  } },
  // A television without a picture.
  fuzz: { level: 0.03, reach: 7, seconds: 1.7, paint(w, r) {
    puff(w, rate, r, { at: 0, attack: 0.02, decay: 0.9, length: 1.66, hertz: 3600, q: 0.3, level: 0.6, rough: 0.35 })
    puff(w, rate, r, { at: 0, attack: 0.02, decay: 0.9, length: 1.66, hertz: 1100, q: 0.4, level: 0.35, rough: 0.35 })
  } },
  unspool: { level: .065, reach: 18, seconds: .31, paint: (w, r) => filament(w, r, false) },
  windIn: { level: .072, reach: 18, seconds: .27, paint: (w, r) => filament(w, r, true) },
  // The glass flexes, then the sound comes back along the line.
  membrane: { level: .13, reach: 40, seconds: 1.2, paint(w, r) {
    const modes = [[112, 1, 5], [253, .43, 8], [773, .24, 12], [1567, .13, 15]]
    strike(w, rate, r, { at: .37, level: .45, modes, soft: .006 })
    w.reverse()
    strike(w, rate, r, { at: .004, level: .83, modes, soft: .002 })
    grains(w, rate, r, { at: .81, length: .14, count: 15, low: 2300, high: 4150, level: .1, decay: 240 })
  } },
  // A wooden seat squeaks before the weight comes down.
  upend: { level: .103, reach: 16, seconds: 1.14, paint(w, r) {
    creak(w, rate, r, { at: .34, length: .73, from: 190, to: 36, hertz: [308, 856, 1730], level: .43 })
    w.reverse()
    for (const at of [.77, .794, .87])
      strike(w, rate, r, { at, level: at === .77 ? .85 : .36, modes: [[147, 1, 35], [525, .32, 54], [1280, .2, 95]] })
  } },
}
// Until the cassette recording arrives, use the same springs in both directions.
recipes.releaseKey = recipes.key
recipes.closeLid = recipes.lid
// Cloth sliding over a hand, with a muffled tap at the bottom of the bag.
recipes.drawItem = { level: .055, reach: 4, seconds: .36, paint(w, r) {
  puff(w, rate, r, { at: 0, attack: .07, decay: 14, length: .35, hertz: 1150, q: .55, level: .5, rough: .65 })
} }
recipes.stowItem = { ...recipes.drawItem, paint(w, r) {
  recipes.drawItem.paint(w, r)
  strike(w, rate, r, { at: .19, level: .5, soft: .007, modes: [[178, 1, 42], [355, .35, 66]] })
} }
recipes.dish = { ...recipes.clink, level: .055 }
recipes.fillCup = { ...recipes.pour, seconds: .86 }
// Grass torn off by the mouthful.
recipes.grazing = { level: 0.06, reach: 15, seconds: 0.55, paint(w, r) {
  grains(w, rate, r, { at: 0.01, length: 0.15, count: 80, low: 1100, high: 4400, level: 0.45, decay: 700 })
  puff(w, rate, r, { at: 0.02, attack: 0.06, decay: 17, length: 0.26, hertz: 1700, q: 0.5, level: 0.5, rough: 0.8 })
  puff(w, rate, r, { at: 0.31, attack: 0.02, decay: 24, length: 0.18, hertz: 520, q: 0.7, level: 0.4, rough: 0.5 })
} }
// A decisive tug pulls the float under, louder and deeper than a nibble.
recipes.bite = { level: .13, reach: 40, seconds: .46, paint(w, r) {
  recipes.plip.paint(w, r)
  strike(w, rate, r, { at: .07, level: .68, soft: .009, modes: [[285, 1, 23], [590, .4, 37]] })
  puff(w, rate, r, { at: .07, attack: .018, decay: 15, length: .35, hertz: 980, level: .45, rough: .5 })
} }
recipes.grasp = { ...recipes.drawItem, level: .05 }
recipes.glassTap = { ...recipes.clink, level: .083, reach: 16 }
recipes.tinTap = { ...recipes.bin, level: .078, reach: 16, seconds: .4 }
recipes.plasticTap = { ...recipes.clunk, level: .072 }
recipes.soapPop = { level: .035, reach: 5, seconds: .14, paint(w, r) {
  strike(w, rate, r, { at: .004, level: .6, modes: [[1070, 1, 125], [1730, .7, 170]] })
  puff(w, rate, r, { at: .005, attack: .002, decay: 100, length: .065, hertz: 3400, level: .45 })
} }
// A walking visitor usually startles a hare at 15 m and an elk at 36 m.
recipes.bound = { ...recipes.rustle, level: .088, reach: 40 }
recipes.hoof = { ...recipes.plop, level: .135, reach: 92 }
recipes.stoneSlide = { ...recipes.ash, level: .1, reach: 18 }
recipes.stoneDrop = { ...recipes.clunk, level: .13, reach: 20 }
recipes.logDrop = { ...recipes.clunk, level: .115, reach: 18 }
recipes.squelch = recipes.plop
// The pinch rollers take three short bites. The ratchet slows as each
// stroke ends and the paper brushes the lip of the tray.
recipes.printer = { level: .093, reach: 6, seconds: 3 / printerRate, paint(w, r) {
  for (let i = 0; i < 3; i++) {
    const at = i / printerRate, load = 1 - i * .08
    puff(w, rate, r, { at, attack: .006, length: .09, decay: 57, hertz: 510, level: .8 * load })
    puff(w, rate, r, { at, attack: .057, length: .334, decay: 4, hertz: 920, q: 1.6, rough: .41, level: .34 * load })
    for (let j = 0; j < 14; j++) {
      const tooth = at + .032 + .016 * j + .0005 * j ** 2
      puff(w, rate, r, { at: tooth, attack: .001, length: .016, decay: 260, hertz: 2020, level: .32 * load })
    }
    grains(w, rate, r, { at: at + .17, length: .16, count: 65, low: 1600, high: 4600, level: .085, decay: 530 })
    puff(w, rate, r, { at: at + .311, attack: .002, length: .08, decay: 78, hertz: 770, level: i === 2 ? .79 : .4 })
  }
} }
// Chair legs drag with a little give in the frame, then settle on the rug.
recipes.chair = { level: .067, reach: 9, seconds: .48, paint(w, r) {
  puff(w, rate, r, { at: .008, attack: .09, length: .34, decay: 7, hertz: 265, rough: .64, level: .83 })
  creak(w, rate, r, { at: .025, length: .318, from: 82, to: 43, hertz: [295, 620, 910], level: .25, q: 3 })
  strike(w, rate, r, { at: .346, level: .21, soft: .006, modes: [[135, 1, 36], [378, .29, 56]] })
} }
// Soft cloth under the small taps of loose rings gathering on the pole.
recipes.curtain = { level: .054, reach: 8, seconds: .94, paint(w, r) {
  puff(w, rate, r, { at: .008, attack: .29, length: .77, decay: 4, hertz: 1650, rough: .38, level: .42 })
  puff(w, rate, r, { at: .136, attack: .32, length: .74, decay: 7, hertz: 530, rough: .5, level: .71 })
  for (let i = 0; i < 9; i++) {
    const t = i / 8, at = .1 + .72 * (1 - (1 - t) ** 1.42) + .012 * r()
    strike(w, rate, r, { at, level: .026 + .033 * r(), modes: [[1460, 1, 100], [3220, .38, 150]] })
  }
} }
// Short playground sounds, local to the mechanism. The motion of the
// equipment supplies their rhythm, including when a friend is riding.
recipes.chainSwing = { level: .043, reach: 13, seconds: .36, paint(w, r) {
  creak(w, rate, r, { at: .018, length: .236, from: 58, to: 167, hertz: [441, 1230, 2670], level: .43 })
  for (const at of [.004, .039, .216])
    strike(w, rate, r, { at, level: .15, modes: [[1094, .41, 71], [2390, .63, 44], [3920, .34, 65]] })
} }
recipes.rockBoard = { level: .059, reach: 11, seconds: .28, paint(w, r) {
  creak(w, rate, r, { at: .003, length: .14, from: 154, to: 69, hertz: [225, 624, 1420], level: .3 })
  strike(w, rate, r, { at: .086, level: .52, soft: .006, modes: [[113, .93, 29], [271, .72, 33], [755, .38, 62]] })
  strike(w, rate, r, { at: .128, level: .19, modes: [[517, .41, 54], [1840, .38, 69]] })
} }
recipes.turnHub = { level: .032, reach: 10, seconds: .4, paint(w, r) {
  puff(w, rate, r, { at: .006, attack: .046, decay: 9, length: .36, hertz: 326, q: 1.1, level: .67, rough: .84 })
  for (const at of [.028, .063])
    strike(w, rate, r, { at, level: .29, modes: [[230, .85, 23], [680, .35, 37], [1471, .18, 31]] })
} }
recipes.downSlide = { level: .058, reach: 11, seconds: 1.15, paint(w, r) {
  // Trouser legs sliding quicker as the chute steepens.
  for (let i = 0; i < 6; i++) {
    const at = .008 + i * (.164 - .005 * i)
    puff(w, rate, r, { at, attack: .136, decay: 6, length: .43, hertz: 531 + 225 * i,
      q: .6, level: .25 + .08 * i, rough: .52 })
  }
} }
recipes.packSand = { level: .064, reach: 7, seconds: .54, paint(w, r) {
  grains(w, rate, r, { at: .002, length: .21, count: 109, low: 820, high: 4340, level: .16, decay: 320 })
  for (const at of [.19, .32]) {
    puff(w, rate, r, { at, attack: .012, decay: 22, length: .19, hertz: 414, q: .7, level: .6, rough: .48 })
    grains(w, rate, r, { at, length: .114, count: 45, low: 712, high: 2860, level: .16, decay: 460 })
  }
} }
// A ball slips through the knots, then the metal fixings tick back.
recipes.swishNet = { level: .095, reach: 17, seconds: .46, paint(w, r) {
  puff(w, rate, r, { at: .006, attack: .082, decay: 15, length: .31, hertz: 950, q: .61, level: .67, rough: .36 })
  grains(w, rate, r, { at: .036, length: .24, count: 44, low: 1400, high: 4340, level: .2, decay: 338 })
  for (const at of [.027, .181])
    strike(w, rate, r, { at, level: .15, modes: [[628, .74, 23], [1440, .48, 26], [2915, .25, 40]] })
} }
export const forageSounds = Object.keys(recipes)

function* forageSamples(context, kind) {
  const random = dice(24001 + forageSounds.indexOf(kind) * 6151)
  for (let i = 0; i < 8; i++) random()
  const { seconds, paint } = recipes[kind]
  const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate)
  const wave = buffer.getChannelData(0), steps = paint(wave, random)
  if (steps) yield* steps
  finish(wave, rate, 0.8, 0.001, 0.02)
  return buffer
}

export function forageSound(context, kind) {
  return atOnce(forageSamples(context, kind))
}

// Drawing all the splinters on the first impact can take several frames.
// If a bottle breaks early, finish just the remaining samples immediately.
export function glassSounds(context) {
  const shatter = stepwise(() => forageSamples(context, 'shatter'))
  const crash = stepwise(() => forageSamples(context, 'crash'))
  function* ahead() {
    yield* shatter.ahead()
    yield* crash.ahead()
  }
  return { shatter, crash, ahead }
}

export function forageLevel(kind, distance) {
  const { level, reach } = recipes[kind], f = Math.max(0, 1 - distance / reach)
  return level * f * f
}
