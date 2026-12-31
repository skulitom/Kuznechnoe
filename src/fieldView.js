import * as T from 'three'
import { grassTrail, partGLSL } from './grassTrail.js'
import { breezeGLSL } from './treeDetail.js'
import { outsideView, viewSlope } from './spatialBatches.js'
import { spareView } from './waterVisibility.js'
import { blooming, flowers, plotGap, plotKey, plotOf, side, tuftsPerPlot, turnOf } from './fieldPlan.js'

const { PI, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math
export { mostWalkers } from './grassTrail.js'

// How many of the tufts are left at a distance, from 1 at the feet. Those
// that remain grow wider, so the meadow looks as thick as before.
const left = u => 1 / (1 + (4.5 * u) ** 1.7)
// Low plants are lost among the others so many times sooner.
const lowly = { rosettes: 2.2, hawkweed: 1.5, eyebright: 2, goldclover: 1.5, trefoil: 1.5, pink: 1.4 }
const sooner = (rank, times) => left((1 / max(rank, .001) - 1) ** (1 / 1.7) / 4.5 / times)
const leftGLSL = `
  uniform float limit;
  float left(float u){return 1./(1.+pow(4.5*u,1.7));}
  float grown(float rank,float range){
    float keep=left(range/limit);
    return clamp((keep-rank)/(.2*keep),0.,1.)*(1.-smoothstep(.72*limit,limit,range));
  }`
// A tuft of bent blades, and two stalks with ears that stand above them. On dry ground the ears are
// loose panicles: slivers round the stalk, which have no width where it is damp.
function tuft(small) {
  let seed = 90127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [], lateral = [], look = [], full = [], simple = []
  const blade = (turn, r, high, wide, bend, tone, ear) => {
    const k = position.length / 3, x = cos(turn) * r, z = sin(turn) * r, way = turn + 1.6 * (random() - .5), a = cos(way), b = sin(way)
    // An ear is a thin stalk that widens near the top.
    const rows = ear ? [[0, 1], [.8, .8], [.89, 3.1], [1, 0]] : [[0, 1], [.55, .8], [1, 0]]
    rows.forEach(([t, w], n) => {
      const last = n === rows.length - 1, at = k + 2 * n
      for (const s of last ? [0] : [-1, 1]) {
        position.push(x + a * bend * t * t, t * high, z + b * bend * t * t)
        lateral.push(-b * s * wide * w, a * s * wide * w)
        look.push(tone, ear ? min(1, max(0, (t - .7) * 8)) : 0, 0)
      }
      if (last) full.push(at - 2, at - 1, at)
      else if (n) full.push(at - 2, at - 1, at, at, at - 1, at + 1)
    })
    if (ear) simple.push(k + 4, k + 5, k + 6)
    else simple.push(k, k + 1, k + 4)
    if (ear) [[.8, .025], [.86, .02], [.92, .015], [.96, .01]].forEach(([t, out], n) => {
      for (const [far, turn, up] of [[0, 0, 0], [out, 2.4 * n, .03], [out, 2.4 * n + .5, .045]]) {
        position.push(x + a * bend * t * t, t * high + up, z + b * bend * t * t)
        lateral.push(far * cos(turn), far * sin(turn))
        look.push(tone, 1, 1)
      }
      full.push(k + 7 + 3 * n, k + 8 + 3 * n, k + 9 + 3 * n)
    })
  }
  for (let i = 0; i < (small ? 9 : 15); i++) blade(2 * PI * random(), sqrt(random()) * .3, .34 + .62 * random() ** 1.3, .005 + .006 * random(), .06 + .24 * random(), random())
  for (let i = 0; i < 2; i++) blade(2 * PI * random(), .16 * random(), 1.02 + .34 * random(), .0021, .04 + .12 * random(), random(), true)
  return {
    attributes: { position: new T.Float32BufferAttribute(position, 3), lateral: new T.Float32BufferAttribute(lateral, 2), look: new T.Float32BufferAttribute(look, 3) },
    full: new T.Uint16BufferAttribute(full, 1), simple: new T.Uint16BufferAttribute(simple, 1),
  }
}

const green = [.075, .15, .03], dark = [.05, .1, .025]
const petal = { white: [.84, .85, .8], gold: [.88, .52, .015], yellow: [.88, .62, .02], pink: [.44, .09, .35], cream: [.72, .71, .62] }
const dye = hex => [...new T.Color(hex)]
// A flower of about one unit of height. `rich` is for a look from close by.
export function flowerShape(name, rich) {
  const position = [], paint = [], hub = [], index = []
  const vertex = (p, colour, centre = p, dyed = 0) => {
    position.push(...p)
    paint.push(...colour, dyed)
    hub.push(...centre)
    return position.length / 3 - 1
  }
  function stem(a, b, wide = .008, colour = green) {
    const k = position.length / 3
    for (const [p, w] of [[a, wide], [b, wide * .7]]) for (const s of [-1, 1]) vertex([p[0] + s * w, p[1], p[2] + s * w * .6], colour)
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  // `dyed` is -1 for leaves that stay green in autumn. Those with a `middle` spread from it far off.
  function leaf(a, turn, long, wide, rise, tone = green, dyed = 0, middle = null) {
    const c = cos(turn), s = sin(turn), k = position.length / 3
    vertex(a, tone === green ? dark : tone.map(v => .75 * v), middle ?? a, dyed)
    for (const p of [[a[0] + c * long * .5 - s * wide, a[1] + rise * .7, a[2] + s * long * .5 + c * wide], [a[0] + c * long * .5 + s * wide, a[1] + rise * .7, a[2] + s * long * .5 - c * wide], [a[0] + c * long, a[1] + rise, a[2] + s * long]]) vertex(p, tone, middle ?? p, dyed)
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  // Petals round a centre, tilted towards `turn`. `cup` lifts their tips.
  function head(p, r, petals, colour, heart, turn = 0, tilt = .35, cup = 0, inner = .3) {
    const c = cos(turn), s = sin(turn), ct = cos(tilt), st = sin(tilt)
    const at = (a, d, up) => {
      const x = cos(a) * d, z = sin(a) * d, u = x * ct + up * st, y = up * ct - x * st
      return [p[0] + u * c - z * s, p[1] + y, p[2] + u * s + z * c]
    }
    const count = rich ? petals : 5, middle = vertex(at(0, 0, .004), rich && heart ? colour.map(v => v * .7) : colour, p)
    for (let i = 0; i < count; i++) {
      const a = 2 * PI * i / count, w = PI / count * (rich ? .82 : 1)
      const shade = colour.map(v => v * (.86 + .14 * cos(2.6 * i)))
      index.push(middle, vertex(at(a - w, r * .93, cup * r), shade, p), vertex(at(a + w, r * .93, cup * r), shade, p))
      if (rich) index.push(position.length / 3 - 2, position.length / 3 - 1, vertex(at(a, r * 1.06, cup * r * 1.1), shade, p))
    }
    if (!heart) return
    const k = vertex(at(0, 0, .16 * r + .004), heart, p), sides = rich ? 7 : 4
    for (let i = 0; i < sides; i++) vertex(at(2 * PI * i / sides, inner * r, .008), heart.map(v => v * .75), p)
    for (let i = 0; i < sides; i++) index.push(k, k + 1 + i, k + 1 + (i + 1) % sides)
  }
  // A small five-sided bell or bud, `open` wide at its lower end.
  function bell(p, r, long, colour, dyed = 0, open = 1, lipped = true) {
    const sides = rich ? 5 : 3, k = vertex(p, colour.map(v => v * .7), p, dyed)
    for (let i = 0; i < sides; i++) vertex([p[0] + cos(2 * PI * i / sides) * r * open, p[1] - long, p[2] + sin(2 * PI * i / sides) * r * open], colour.map(v => v * (.85 + .3 * (i % 2))), p, dyed)
    for (let i = 0; i < sides; i++) index.push(k, k + 1 + i, k + 1 + (i + 1) % sides)
    if (dyed || !rich || !lipped) return
    // The lip opens outwards.
    for (let i = 0; i < 2 * sides; i++) {
      const turn = PI * i / sides, wide = i % 2 ? 1.12 : 1.5
      vertex([p[0] + cos(turn) * r * wide, p[1] - long * (i % 2 ? 1.12 : 1.34), p[2] + sin(turn) * r * wide], colour.map(v => v * (i % 2 ? .95 : 1.3)), p)
    }
    const lip = k + 1 + sides
    for (let i = 0; i < sides; i++) {
      const a = k + 1 + i, b = k + 1 + (i + 1) % sides, m = lip + 2 * i + 1
      index.push(a, lip + 2 * i, m, a, m, b, b, m, lip + (2 * i + 2) % (2 * sides))
    }
  }
  const ring = (i, r) => [cos(2.4 * i) * r, sin(2.4 * i) * r]
  // Clover: leaves of three on lying stems, and round heads made of two cones, some of them faded.
  function clover(tint, r, heads, out, old) {
    for (let i = 0; i < (rich ? heads : ceil(heads / 2)); i++) {
      const [x, z] = ring(i, out * (.5 + i)), y = 1 - .4 * i / heads, colour = old && i % 2 ? old : tint, wide = rich ? r : 1.35 * r
      stem([.4 * x, 0, .4 * z], [x, y, z], .007)
      if (rich) for (let k = 0; k < 3; k++) leaf([.8 * x, .62 * y, .8 * z], 2.1 * k + i, .13, .028, .03)
      else leaf([.8 * x, .62 * y, .8 * z], 2 * i, .2, .07, .03)
      bell([x, y + r, z], wide, 1.1 * r, colour, 0, 1, false)
      bell([x, y - r, z], wide, -1.05 * r, colour.map(v => .72 * v), 0, 1, false)
    }
  }
  if (name === 'dandelion') {
    for (let i = 0; i < 5; i++) leaf([0, 0, 0], 1.26 * i, .85, .12, .16)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .2 + .3 * i), y = 1 - .22 * i
      stem([0, 0, 0], [x, y, z], .016)
      head([x, y, z], .1, 13, petal.gold, [.7, .34, .01], 2.4 * i, .25, .25, .4)
    }
  } else if (name === 'buttercup') {
    for (let i = 0; i < 3; i++) leaf([0, .2, 0], 2.1 * i, .3, .06, .16)
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .1 + .07 * i), y = 1 - .13 * i
      stem([0, .1 * i, 0], [x, y, z], .007)
      head([x, y, z], rich ? .028 : .045, 5, petal.yellow, [.5, .42, .02], 2.4 * i, .3, .45, .3)
    }
  } else if (name === 'daisy') {
    for (let i = 0; i < 4; i++) leaf([0, .12 * i, 0], 1.7 * i, .2, .03, .1)
    for (let i = 0; i < 2; i++) {
      const [x, z] = ring(i, .05 + .11 * i), y = 1 - .15 * i
      stem([.3 * x, 0, .3 * z], [x, y, z], .006)
      head([x, y, z], .055, 11, petal.white, petal.gold, 2.4 * i, .4, -.08, .36)
    }
  } else if (name === 'bellflower') {
    // Harebell: stems as thin as a hair, with one or two nodding bells on each.
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .1 + .1 * i), y = 1 - .14 * i
      stem([.3 * x, 0, .3 * z], [x, y, z], .005)
      for (let k = 0; k < (rich ? 2 : 1); k++) bell([x + .05 * k, y - .1 * k, z + .04 * k], rich ? .034 : .05, rich ? .062 : .09, dye('#6f6fce'))
    }
  } else if (name === 'lupin') {
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .2), y = .3 + .07 * i
      stem([0, 0, 0], [x, y, z], .006)
      for (let k = 0; k < (rich ? 6 : 3); k++) leaf([x, y, z], (rich ? 1.05 : 2.1) * k, .15, .024, .035)
    }
    for (let k = 0; k < 2; k++) {
      const [x, z] = ring(k + 1, .1 * k), top = 1 - .2 * k
      stem([0, 0, 0], [x, top, z], .009)
      const rows = rich ? 11 : 6
      for (let i = 0; i < rows; i++) for (let n = 0; n < (rich ? 4 : 2); n++) {
        const t = i / rows, y = top * (.52 + .48 * t), a = 1.57 * (rich ? 1 : 2) * n + .8 * i, r = .05 * (1 - .72 * t)
        bell([x + cos(a) * r, y + .02, z + sin(a) * r], .032 * (1 - .5 * t) * (rich ? 1 : 1.6), .055 * (rich ? 1 : 1.5), [1.05 - .35 * t, 1.05 - .35 * t, 1.05 - .35 * t], 1)
      }
    }
  } else if (name === 'knapweed') {
    for (let i = 0; i < 4; i++) leaf([0, .16 * i, 0], 2 * i, .2, .02, .08)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .06 + .1 * i), y = 1 - .17 * i
      stem([.2 * x, .1, .2 * z], [x, y, z], .006)
      if (rich) bell([x, y + .012, z], .014, .05, [.09, .07, .03])
      head([x, y, z], rich ? .034 : .05, 12, petal.pink, [.3, .05, .26], 2.4 * i, .25, .5, .45)
    }
  } else if (name === 'rosettes') {
    // Mouse-ear hawkweed: flat rosettes of felted leaves that touch each other. One unit is some 27 cm.
    for (let i = 0; i < 6; i++) {
      const [x, z] = ring(i, .4 * sqrt(i)), n = rich ? 6 : 3
      for (let k = 0; k < n; k++) leaf([x, .02, z], 2 * PI * k / n + i, .24 + .05 * (k % 2), rich ? .045 : .11, .05 + .05 * (k % 2), dye('#b4cfa4'), -1, [x, .07, z])
    }
  } else if (name === 'hawkweed') {
    // Its heads stand one by one on bare stalks. Every third has gone to seed.
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .2 + .3 * i), y = 1 - .16 * i, old = i === 2
      stem([.8 * x, 0, .8 * z], [x, y, z], .009)
      head([x, y, z], old ? .055 : .075, 12, dye(old ? '#d8d2c0' : '#efd048'), null, 2.4 * i, .25, old ? .5 : .15)
    }
  } else if (name === 'bedstraw' || name === 'whitestraw') {
    // A round clump of leaning stems, each with a cloud of tiny flowers. The yellow one is wider.
    const gold = name === 'bedstraw', out = gold ? rich ? .2 : .26 : rich ? .13 : .17
    for (let i = 0; i < (rich ? 7 : 4); i++) {
      const [x, z] = ring(i, out * sqrt(i) + .04), y = 1 - .05 * i
      stem([.35 * x, 0, .35 * z], [x, y, z], .006)
      if (rich) for (let k = 0; k < 3; k++) leaf([x * (.4 + .2 * k), y * (.2 + .2 * k), z * (.4 + .2 * k)], 2.1 * k + i, .1, .03, .03)
      for (let k = 0; k < (rich ? 5 : 2); k++) {
        const a = 2.4 * k + i, r = (gold ? .02 : .04) + .012 * k
        head([x + cos(a) * r, y - (rich ? .055 : .12) * k, z + sin(a) * r], rich ? .032 : .06, 4, dye(gold ? '#d6cc3e' : '#f1f0da'), null, a, .5, .3)
      }
    }
  } else if (name === 'stjohnswort') {
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .08 + .1 * i), y = 1 - .1 * i
      stem([.4 * x, 0, .4 * z], [x, y, z], .009, [.13, .1, .035])
      if (rich) for (let k = 0; k < 4; k++) for (const way of [0, PI]) leaf([x * (.5 + .1 * k), y * (.25 + .16 * k), z * (.5 + .1 * k)], i + 1.57 * k + way, .06, .014, .02)
      // One head in four is over and dry.
      for (let k = 0; k < (rich ? 4 : 2); k++) head([x + .05 * cos(2.4 * k), y - .035 * k, z + .05 * sin(2.4 * k)], rich ? .026 : .045, 5, dye(k === 3 ? '#a8622a' : '#e3c71a'), rich ? dye('#c78a14') : null, 2.4 * k, .3, .2, .35)
    }
  } else if (name === 'eyebright') {
    for (let i = 0; i < 2; i++) {
      const [x, z] = ring(i, .05 + .22 * i), y = 1 - .2 * i
      stem([x, 0, z], [x, y, z], .014, [.1, .09, .05])
      for (let k = 0; k < (rich ? 5 : 2); k++) leaf([x, y * (.35 + .14 * k), z], 2.4 * k, .12, .04, .05)
      for (let k = 0; k < (rich ? 4 : 2); k++) head([x + .07 * cos(2.4 * k), y - .1 * k, z + .07 * sin(2.4 * k)], rich ? .03 : .05, 5, dye('#eeeaf2'), rich ? dye('#e8c62c') : null, 2.4 * k, .9, .1, .25)
    }
  } else if (name === 'zigzag') {
    clover(dye('#c5709f'), .045, 3, .11)
  } else if (name === 'goldclover') {
    clover(dye('#eadb34'), .032, 6, .07, dye('#c98f6c'))
  } else if (name === 'trefoil') {
    // Bird's-foot trefoil spreads out as a mat.
    for (let i = 0; i < (rich ? 9 : 5); i++) {
      const [x, z] = ring(i, .42 * sqrt(i)), y = 1 - .07 * i
      stem([.6 * x, 0, .6 * z], [x, y, z], .008)
      leaf([.8 * x, .5 * y, .8 * z], 2 * i, .22, .09, .06)
      head([x, y, z], rich ? .065 : .09, 5, dye('#f0db22'), null, i, .4, .5)
    }
  } else if (name === 'pink') {
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .05 + .16 * i), y = 1 - .1 * i
      stem([.3 * x, 0, .3 * z], [x, y, z], .006)
      head([x, y, z], .043, 5, dye('#d968c4'), rich ? dye('#8c2f74') : null, 2.4 * i, .35, .05, .2)
    }
  } else if (name === 'hawkbit') {
    for (let i = 0; i < 6; i++) leaf([0, 0, 0], 1.05 * i, .42, .05, .1)
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .08 + .1 * i), y = 1 - .12 * i, old = i > 1
      stem([0, 0, 0], [x, y, z], .007)
      head([x, y, z], .05, 13, dye(old ? '#cdb89a' : '#dcc016'), null, 2.4 * i, .2, old ? .7 : .1)
    }
  } else if (name === 'scabious') {
    for (let i = 0; i < 4; i++) leaf([0, .04 * i, 0], 1.6 * i, .24, .03, .05)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .08 + .14 * i), y = 1 - .13 * i
      stem([.1 * x, .2 * i, .1 * z], [x, y, z], .006)
      head([x, y, z], .028, 9, dye('#c39ad6'), dye('#a883c4'), 2.4 * i, .2, .15, .62)
    }
  } else if (name === 'vetchling' || name === 'vetch') {
    // A tangle of thin stems. The yellow one has a few flowers in a bunch, the violet one a spike to one side.
    const violet = name === 'vetch'
    for (let i = 0; i < (rich ? 5 : 3); i++) {
      const [x, z] = ring(i, .22 * sqrt(i)), y = 1 - .1 * i, a = 2.4 * i
      stem([.5 * x, 0, .5 * z], [x, y, z], .006)
      for (let k = 0; k < (rich ? 4 : 2); k++) for (const way of [0, PI]) leaf([x * (.6 + .1 * k), y * (.35 + .16 * k), z * (.6 + .1 * k)], a + 1.57 * k + way, .08, .012, .02)
      for (let k = 0; k < (rich ? violet ? 6 : 4 : 2); k++)
        bell([x + .02 * cos(a), y - (violet ? .024 : .01) * k * (rich ? 1 : 2), z + .02 * sin(a + k)], rich ? .014 : .024, rich ? .03 : .06, dye(violet ? '#9270bd' : '#ecd826'), 0, 1, false)
    }
  } else if (name === 'cranesbill') {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) leaf([.1 * cos(2 * i), .35 + .1 * i, .1 * sin(2 * i)], 1.57 * k + i, .13, .04, .02)
    for (let i = 0; i < 4; i++) {
      const [x, z] = ring(i, .04 + .07 * i), y = 1 - .07 * i
      stem([0, .1 * i, 0], [x, y, z], .006)
      head([x, y, z], .027, 5, dye('#9a62c0'), rich ? dye('#e6dcf0') : null, 2.4 * i, .3, .15, .25)
    }
  } else if (name === 'avens') {
    // Water avens: dull red bells that hang from the crook of a brown stem.
    for (let i = 0; i < 4; i++) leaf([0, .02, 0], 1.57 * i, .3, .08, .16)
    for (let i = 0; i < 3; i++) {
      const [x, z] = ring(i, .08 + .08 * i), y = 1 - .13 * i, a = 2.4 * i + .5, tip = [x + .05 * cos(a), y - .02, z + .05 * sin(a)]
      stem([0, 0, 0], [x, y, z], .006, [.12, .04, .03])
      stem([x, y, z], tip, .004, [.12, .04, .03])
      bell(tip, rich ? .022 : .032, rich ? .045 : .06, dye('#765155'), 0, 1, false)
      if (rich) bell([tip[0], tip[1] - .038, tip[2]], .02, .012, dye('#e8ab7c'), 0, 1, false)
    }
  } else {
    // Flat clusters of small heads: yarrow and tansy.
    const tansy = name === 'tansy', count = rich ? 9 : 4
    for (let i = 0; i < 6; i++) leaf([0, .13 * i + .05, 0], 2.4 * i, tansy ? .24 : .15, tansy ? .05 : .02, .06)
    stem([0, 0, 0], [0, rich ? .86 : .98, 0], .009)
    for (let i = 0; i < count; i++) {
      const [x, z] = ring(i, .055 * sqrt(i) * (tansy ? 1 : 1.25)), y = 1 - .012 * i
      if (rich) stem([0, .84, 0], [x, y, z], .005)
      head([x, y, z], (tansy ? .034 : .044) * (rich ? 1 : 1.8), 6, tansy ? petal.gold : petal.cream, tansy ? null : [.5, .47, .3], i, .1, tansy ? -.3 : .1)
    }
  }
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('paint', new T.Float32BufferAttribute(paint, 4))
  geometry.setAttribute('hub', new T.Float32BufferAttribute(hub, 3))
  geometry.setIndex(index)
  return geometry
}

const output = `
  varying vec3 tint;
  uniform float overcast;
  void main(){
    gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.75,.86,.89),overcast),1.);
    #include <colorspace_fragment>
  }`

export function fieldView(scene, plan, season, overcast, breeze, small) {
  const reach = small ? 46 : 84, bloomReach = small ? 34 : 62, rich = small ? 7 : 13
  const trail = grassTrail(scene)
  const grass = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze, ...trail.uniforms, limit: { value: reach } },
    vertexShader: `
      ${breezeGLSL}
      ${leftGLSL}
      ${partGLSL}
      attribute vec4 root;
      attribute float rank, arid;
      attribute vec2 lateral;
      attribute vec3 look;
      uniform vec3 season;
      varying vec3 tint;
      void main(){
        float range=distance(root.xyz,cameraPosition);
        // In winter only a few dry stalks still show above the snow.
        float up=season.z>.5?step(rank,.09)*step(.5,look.y+look.x)*(1.-smoothstep(.5*limit,.8*limit,range)):grown(rank,range);
        if(up<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(63.289,19.557))), rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        // Every tuft has the same blades, so each gives them another turn. In late May one in five is
        // last year's straw and lies low.
        float own=fract(look.x+7.31*seed), old=step(.8,own)*(1.-step(.5,look.y))*season.x;
        float t=position.y, high=root.w*(1.-.42*season.x-.16*season.y-.2*season.z)*(1.-.6*old);
        float spread=.6+.7*root.w, wide=season.z>.5?.62:pow(max(.05,left(range/limit)),-.62);
        wide=mix(wide*(1.+look.y*arid*step(.3,range/limit)*(1.-season.z)),arid*(1.-season.x)*(1.-season.z),look.z);
        // Ears come out in summer.
        if(look.y>0.&&season.x>.5)high*=.6;
        float swath=.5+.25*sin(dot(root.xz,vec2(.23,.17)))+.25*cos(dot(root.xz,vec2(.13,-.31)));
        vec3 way=parted(root.xz,high,range);
        vec3 p=root.xyz;
        p.xz+=axis*(position.xz*spread+lateral*wide);
        float wind=gust(root.xz);
        p.xz+=(vec2(.26,.11)*(wind+.2)*high+vec2(cos(seed*41.),sin(seed*41.))*.14*high+way.xy)*t*t;
        p.y+=t*high*up*way.z;
        vec3 leaf=mix(vec3(.06,.125,.026),vec3(.27,.31,.07),.4*look.x+.2*seed+.4*swath);
        vec3 ear=mix(vec3(.36,.29,.13),vec3(.3,.17,.12),step(.5,fract(seed*7.)));
        // Bent grass flowers in a pinkish haze where it is dry.
        ear=mix(ear,vec3(.39,.22,.25),.75*arid*step(.35,fract(seed*7.)));
        vec3 dry=vec3(.43,.31,.13)*(.75+.45*look.x);
        leaf=mix(leaf,vec3(.15,.29,.05)*(.8+.4*look.x),season.x*.7);
        leaf=mix(leaf,vec3(.46,.38,.19),arid*(own<.42?.6:.12)*(1.-.55*season.x));
        leaf=mix(leaf,vec3(.36,.3,.17)*(.8+.3*seed),old);
        // In early October two blades of three are still olive.
        leaf=mix(leaf,dry,max(season.y*mix(.15,.82,step(.66,own)),season.z))*(1.-.3*season.y);
        ear=mix(ear,dry*1.08,max(season.y,season.z));
        ear=mix(ear,vec3(.2,.31,.09),season.x);
        // It is dark down between the blades.
        tint=mix(leaf,ear,look.y*.8)*(.3+.82*t+.1*wind*t);
        // Far off it takes the colour of the ground that goes on behind it.
        vec3 beyond=mix(mix(mix(vec3(.1,.105,.024),vec3(.15,.122,.05),.4*arid),vec3(.099,.096,.025),season.y),vec3(.104,.112,.028),season.x);
        tint=mix(tint,beyond*(.8+.4*swath),.75*smoothstep(.4,.95,range/limit)*(1.-season.z));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: output,
  })
  const bloom = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze, ...trail.uniforms, limit: { value: bloomReach } },
    vertexShader: `
      ${breezeGLSL}
      ${leftGLSL}
      ${partGLSL}
      attribute vec4 root, paint;
      attribute vec3 hub;
      attribute float rank;
      uniform vec3 season;
      varying vec3 tint;
      void main(){
        float range=distance(root.xyz,cameraPosition), up=grown(rank,range);
        if(up<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(41.17,29.83))), rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        // From afar the heads count more than their true size.
        vec3 q=hub+(position-hub)*(1.+.05*max(0.,range-6.));
        vec3 way=parted(root.xz,root.w,range);
        float t=clamp(hub.y,0.,1.);
        vec3 p=root.xyz;
        p.xz+=axis*q.xz*root.w;
        p.xz+=(vec2(.3,.13)*(gust(root.xz)+.35)*root.w+way.xy)*t*t;
        // Their feet are under the snow.
        p.y+=q.y*root.w*up*way.z-.2*season.z;
        vec3 c=paint.rgb;
        if(paint.a>.5)c*=seed<.62?vec3(.17,.12,.6):seed<.86?vec3(.5,.16,.42):vec3(.74,.7,.74);
        else if(paint.a<0.)c=mix(c,vec3(.2,.17,.08),.25*season.y);
        else {
          bool stalk=paint.g>1.5*paint.r&&paint.g>paint.b*1.5;
          if(stalk)c=mix(c,vec3(.3,.2,.08),max(.6*season.y,season.z));
          else c=mix(c,vec3(.13,.075,.03),season.z);
        }
        tint=c*(.45+.6*t)*(.9+.2*seed);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: output,
  })
  const { attributes, full, simple } = tuft(small)
  const plots = new Map(), low = new Map()
  const forward = new T.Vector3(), here = { x: Infinity, z: Infinity }
  const previous = new T.Vector3(), ahead = new T.Vector3(), ranked = new T.Vector3()
  const waiting = []
  let fresh = true, packed = '', lastX, lastZ, leadX, leadZ, spreadAt

  function plant(plot, index) {
    const geometry = new T.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute)
    geometry.setAttribute('root', plot.root)
    geometry.setAttribute('rank', plot.rank)
    geometry.setAttribute('arid', plot.arid)
    geometry.setIndex(index)
    // Plot visibility is handled below, but Three still uses the centre
    // for near-to-far drawing. Only the loading sample has no plot.
    const centre = new T.Vector3()
    if (plot.count) centre.set((plot.i + .5) * side, plot.root.getY(0), (plot.j + .5) * side)
    geometry.boundingSphere = new T.Sphere(centre, Infinity)
    const mesh = new T.Mesh(geometry, grass)
    mesh.name = 'field'
    mesh.matrixAutoUpdate = mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  // The shared programs need something to draw before the first plot is there.
  const one = size => new T.InstancedBufferAttribute(new Float32Array(size), size)
  const sample = plant({ root: one(4), rank: one(1), arid: one(1) }, full)
  sample.geometry.instanceCount = 1
  sample.visible = false

  const shorten = (rows, x, z, r) => {
    let any = false
    for (let k = 0; k < rows.length; k += 4) if (hypot(rows[k] - x, rows[k + 2] - z) < r && rows[k + 3] > .05) {
      rows[k + 3] = .05
      any = true
    }
    return any
  }
  function make(i, j) {
    const { tufts, arid, blooms } = plan.plot(i, j), count = tufts.length / 5, plot = { i, j, count, blooms, near: null, far: null }
    plots.set(plotKey(i, j), plot)
    if (blooms.length) fresh = true
    if (!count) return
    const root = new Float32Array(count * 4), rank = new Float32Array(count)
    for (let n = 0; n < count; n++) {
      for (let c = 0; c < 4; c++) root[4 * n + c] = tufts[5 * n + c]
      rank[n] = tufts[5 * n + 4]
    }
    for (const spot of low.get(plotKey(i, j)) ?? []) shorten(root, ...spot)
    plot.root = new T.InstancedBufferAttribute(root, 4)
    plot.rank = new T.InstancedBufferAttribute(rank, 1)
    plot.arid = new T.InstancedBufferAttribute(arid, 1)
  }
  function drop(key, plot) {
    for (const mesh of [plot.near, plot.far]) if (mesh) {
      scene.remove(mesh)
      mesh.geometry.dispose()
    }
    plots.delete(key)
  }
  // Keeps the grass short round something small on the ground.
  function part(x, z, r) {
    for (const [i, j] of new Map([[x - r, z - r], [x - r, z + r], [x + r, z - r], [x + r, z + r]].map(p => plotOf(...p)).map(p => [plotKey(...p), p])).values()) {
      const key = plotKey(i, j), root = plots.get(key)?.root
      if (!low.has(key)) low.set(key, [])
      low.get(key).push([x, z, r])
      if (root && shorten(root.array, x, z, r)) root.needsUpdate = true
    }
  }

  // Keep the ground at our feet first. Then finish the current view before
  // the one a few steps ahead, leaving the rest in the queue for a turn.
  function tend(x, z, slope) {
    const until = performance.now() + 2
    const moved = hypot(x - here.x, z - here.z), jumped = moved > side * 1.5
    const renew = jumped || !waiting.length && moved > 4
    if (renew) {
      here.x = x
      here.z = z
      const [a, b] = plotOf(x, z), r = ceil(reach / side) + 1
      waiting.length = 0
      for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++)
        if (!plots.has(plotKey(i, j)) && plotGap(i, j, x, z) < reach + 6) waiting.push([i, j, 0])
      for (const [key, plot] of plots) if (plotGap(plot.i, plot.j, x, z) > reach * 1.8) drop(key, plot)
    }
    if (waiting.length) {
      // Look up to six metres ahead and a little into a turn. A jump
      // carries no momentum. A reversal immediately replaces the old lead.
      const dx = jumped ? 0 : x - lastX, dz = jumped ? 0 : z - lastZ
      const steps = min(24, 6 / hypot(dx, dz)), u = x + dx * steps, v = z + dz * steps
      if (renew || ranked.dot(forward) < .99 || Math.abs(slope - spreadAt) > .1 || hypot(u - leadX, v - leadZ) > 2) {
        ranked.copy(forward)
        ahead.copy(forward)
        if (!jumped) ahead.multiplyScalar(3).addScaledVector(previous, -2).normalize()
        leadX = u
        leadZ = v
        spreadAt = slope
        const padding = 12.5 * hypot(1, slope)
        for (const row of waiting) {
          const [i, j] = row, gap = plotGap(i, j, x, z)
          row[2] = gap
          if (gap < 26) continue
          const px = (i + .5) * side, pz = (j + .5) * side
          const soon = plotGap(i, j, u, v)
          row[2] = max(26, soon)
          if (gap >= reach || outsideView(px - x, pz - z, forward, slope, padding)) {
            row[2] += reach + 6
            if (soon >= reach || outsideView(px - u, pz - v, ahead, slope, padding)) row[2] += reach + 6
          }
        }
        waiting.sort((a, b) => b[2] - a[2])
      }
    }
    previous.copy(forward)
    lastX = x
    lastZ = z
    while (waiting.length) {
      const [i, j, gap] = waiting.at(-1), atOnce = jumped && gap < 26
      if (!atOnce && performance.now() >= until) break
      if (!atOnce && !plan.further(i, j)) continue
      make(i, j)
      waiting.pop()
    }
  }

  // What is open on a plot in this season: the same rows with one number more, the rank at which it fades.
  function opened(plot, time) {
    if (plot.time === time) return plot.open
    const { blooms } = plot, open = []
    for (let k = 0; k < blooms.length; k += 5) {
      const name = flowers[blooms[k + 4]], share = blooming[name][time], rank = turnOf(blooms[k], blooms[k + 2]) / share
      if (rank < 1) open.push(blooms[k], blooms[k + 1], blooms[k + 2], blooms[k + 3], blooms[k + 4], lowly[name] ? sooner(rank, lowly[name]) : rank)
    }
    plot.time = time
    return plot.open = open
  }
  // One batch for each kind of flower and each distance, filled again after a few steps. A small device
  // has the plain form of some kinds even close by.
  const plain = small ? ['pink', 'scabious', 'goldclover', 'stjohnswort'] : []
  const beds = flowers.map(name => [true, false].map(close => {
    const mesh = new T.Mesh(flowerShape(name, close && !plain.includes(name)), bloom)
    mesh.name = name
    mesh.matrixAutoUpdate = mesh.frustumCulled = mesh.visible = false
    scene.add(mesh)
    return { mesh, rows: [], shown: [], used: 0 }
  }))
  // The rank limit falls with distance. Only flowers between the limits at
  // either end of their metre need the exact power again as the walker moves.
  const limitAt = d => left(max(0, d - 3) / bloomReach)
  const limits = Array.from({ length: bloomReach + 3 + 2 * side }, (_, d) => limitAt(d))
  function kept(rank, d) {
    const metre = floor(d)
    if (rank > limits[metre]) return false
    return rank <= limits[metre + 1] || rank <= limitAt(d)
  }
  function pack(x, z, time) {
    // Reuse the large arrays through successive squares of a dense meadow.
    for (const pair of beds) for (const bed of pair) bed.used = 0
    for (const plot of plots.values()) {
      if (!plot.blooms.length || plotGap(plot.i, plot.j, x, z) > bloomReach + 3) continue
      const rows = opened(plot, time)
      for (let k = 0; k < rows.length; k += 6) {
        const d = hypot(rows[k] - x, rows[k + 2] - z)
        if (!kept(rows[k + 5], d)) continue
        const bed = beds[rows[k + 4]][d < rich && !plain.includes(flowers[rows[k + 4]]) ? 0 : 1]
        for (let c = 0; c < 4; c++) bed.rows[bed.used++] = rows[k + c]
        bed.rows[bed.used++] = rows[k + 5]
      }
    }
  }
  // The corner of the wider lake picture bounds a cone round the line of sight,
  // even when the camera rolls. Its projection on the ground widens as we look
  // up or down, and includes every direction once the cone reaches the vertical.
  const facing = new T.Vector3(), turn = .16
  let spread = 0
  function showFlowers(camera, changed) {
    const lens = camera.projectionMatrix.elements, view = camera.matrixWorld.elements
    const corner = spareView * hypot(1 / lens[0], 1 / lens[5])
    const flat = hypot(view[8], view[10]), sine = corner / hypot(1, corner)
    const half = camera.isPerspectiveCamera && flat > sine ? Math.asin(sine / flat) : PI / 2
    // Leave room for small turns and changes of the lens. A larger turn only
    // revisits the packed flowers, without looking through all the plots.
    const around = half + turn >= PI / 2
    if (!changed && (around && spread + turn >= PI / 2 ||
        Math.abs(half - spread) + facing.angleTo(forward) <= turn)) return
    facing.copy(forward)
    spread = half
    const slope = around ? 0 : 1 / Math.tan(half + turn), padding = hypot(1, slope)
    // From the middle of the same three-metre square to any corner, plus
    // the spread of a flower in the wind with all six walkers bending it.
    const x = floor(camera.position.x / 3) * 3 + 1.5, z = floor(camera.position.z / 3) * 3 + 1.5
    for (const pair of beds) for (const { mesh, rows, shown, used } of pair) {
      const { geometry } = mesh
      let count = 0, upload = false
      for (let k = 0; k < used; k += 5) {
        if (outsideView(rows[k] - x, rows[k + 2] - z, forward, slope, (2.2 + 4 * rows[k + 3]) * padding)) continue
        // Keep the array through turns. Beyond the last draw count the
        // same index can refer to a different flower after repacking.
        if (changed || count >= geometry.instanceCount || shown[count] !== k) {
          shown[count] = k
          upload = true
        }
        count++
      }
      geometry.instanceCount = count
      mesh.visible = count > 0
      if (!upload) continue
      if (!geometry.attributes.root || geometry.attributes.root.count < count) {
        if (geometry.attributes.root) geometry.dispose()
        const room = max(64, floor(count * 1.6))
        geometry.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(4 * room), 4).setUsage(T.DynamicDrawUsage))
        geometry.setAttribute('rank', new T.InstancedBufferAttribute(new Float32Array(room), 1).setUsage(T.DynamicDrawUsage))
      }
      const { root, rank } = geometry.attributes
      for (let n = 0; n < count; n++) {
        for (let c = 0; c < 4; c++) root.array[4 * n + c] = rows[shown[n] + c]
        rank.array[n] = rows[shown[n] + 4]
      }
      // Keep the room for turning back. Send just the flowers in view.
      root.clearUpdateRanges()
      rank.clearUpdateRanges()
      root.addUpdateRange(0, 4 * count)
      rank.addUpdateRange(0, count)
      root.needsUpdate = rank.needsUpdate = true
    }
  }

  function showGrass(mesh, on, count) {
    if (!mesh) return
    mesh.visible = on && count > 0
    mesh.geometry.instanceCount = count
  }

  function draw(camera, people = []) {
    const { x, y, z } = camera.position
    trail.draw(people, camera.position)
    const slope = viewSlope(camera, forward), winter = season.value.z > .5
    tend(x, z, slope)
    for (const plot of plots.values()) {
      if (!plot.count) continue
      const gap = plotGap(plot.i, plot.j, x, z), up = max(0, y - 2 - plot.root.array[1])
      const range = hypot(gap, up), shown = range < reach && !outsideView((plot.i + .5) * side - x, (plot.j + .5) * side - z, forward, slope, 12.5 * hypot(1, slope))
      let count = 0
      if (shown) {
        const keep = winter ? .09 : left(range / reach), { array } = plot.rank
        let a = 0, b = plot.count
        while (a < b) {
          const m = a + b >> 1
          if (array[m] < keep) a = m + 1
          else b = m
        }
        count = a
      }
      const close = range < reach * .3
      if (count && close) plot.near ??= plant(plot, full)
      if (count && !close) plot.far ??= plant(plot, winter ? full : simple)
      showGrass(plot.near, close, count)
      showGrass(plot.far, !close, count)
    }
    const time = winter ? 3 : season.value.y > .5 ? 2 : season.value.x > .5 ? 0 : 1, now = `${floor(x / 3)} ${floor(z / 3)} ${time}`
    const changed = fresh && !waiting.length || now !== packed
    if (changed) {
      pack(x, z, time)
      packed = now
      fresh = false
    }
    showFlowers(camera, changed)
  }
  return { draw, part, plots, sample, most: tuftsPerPlot }
}
