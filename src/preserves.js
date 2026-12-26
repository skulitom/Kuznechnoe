import * as T from 'three'
import { block, merge, oval, part, round, solid, speckle } from './foodParts.js'

// Open tins and preserve jars. Follow the outer wall over the rolled lip
// and down the inside to the stamped floor, so the back stays solid as the
// contents go down. The paper labels are separate, shared with the closed pack.
const { PI, sin, cos, sqrt, max, abs, hypot, atan2 } = Math
const clear = 0xb0c5c2, edge = 0xe1ede3, dark = 0x64837f
function turned(profile, sides) {
  const g = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), sides)
  const n = g.attributes.position.count, colours = new Float32Array(n * 3), tint = new T.Color()
  for (let i = 0; i < n; i++) {
    const angle = 2 * PI * Math.floor(i / profile.length) / sides
    const light = 1 + .06 * sin(7 * angle) + .22 * max(0, cos(5 * angle + .5)) ** 8
    tint.set(profile[i % profile.length][2]).multiplyScalar(light).toArray(colours, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colours, 3))
  g.deleteAttribute('uv')
  return g
}

export function can(r, h, metal) {
  const shadow = new T.Color(metal).multiplyScalar(.52), rolled = new T.Color(metal).lerp(new T.Color(0xf3f2dc), .6)
  const inside = r - .001
  return turned([
    [.001, 0, metal], [.001, r - .004, metal], [0, r - .002, shadow], [0, r, rolled],
    [.001, r * 1.012, metal], [.002, r, shadow], [.003, r, metal],
    [h - .004, r, metal], [h - .003, r, shadow], [h - .002, r * 1.012, metal],
    [h, r * 1.012, rolled], [h + .0008, r, rolled], [h + .0007, inside - .0007, metal],
    [h, inside - .0014, shadow], [h - .001, inside, rolled], [h - .003, inside, metal],
    [.004, inside, shadow], [.002, inside - .002, metal], [.002, r * .8, metal],
    [.0027, r * .75, rolled], [.002, r * .7, shadow], [.002, 0, metal],
  ], 36)
}

export function glass(r, h, fill, color) {
  const neck = .8 * r, tint = new T.Color(color).lerp(new T.Color(dark), .12)
  const heel = .05 * h, lip = .9 * h, step = .027 * h
  return turned([
    [.002, 0, dark], [0, .88 * r, clear], [.002, .96 * r, dark], [heel, r, fill ? tint : clear],
    ...(fill ? [[fill, r, tint], [fill + .0015, r, clear]] : []),
    [.85 * h, r, clear], [lip, neck + .001, dark],
    [lip + step, neck, clear], [lip + 1.4 * step, neck + .0016, edge], [lip + 1.8 * step, neck, dark],
    [lip + 2.3 * step, neck, clear], [lip + 2.7 * step, neck + .0016, edge], [lip + 3.1 * step, neck, dark],
    [h, neck, clear], [h + .0006, neck - .0012, edge], [h, neck - .003, dark],
    [lip, neck - .002, clear], [.85 * h, r - .002, dark], [heel, r - .002, clear],
    [.003, r * .87, dark], [.004, r * .77, edge], [.004, 0, clear],
  ], 32)
}

// Coordinates are relative to the surface. A full and a half-empty jar
// share a single food mesh. Keep the meniscus tucked just into the wall.
const grain = (x, y, z, size, color, i) => oval(x, y, z, size * .47, size * .39, size, color, [0, i * 3.7, .25], .16)
const scatter = (n, radius, make) => Array.from({ length: n }, (_, i) => {
  const r = radius * sqrt((i + .5) / n), a = i * 2.4 + .059 * sin(i * 13.2)
  return make(r * cos(a), r * sin(a), i)
})

// A thick spread holds the curved furrow of a spoon. Oil and brine instead
// rise at the wall and pick up a little of the darker colour of the sides.
function surface({ color, spread, flecks }, radius) {
  const rim = new T.Color(color).multiplyScalar(.61), pale = new T.Color(color).lerp(new T.Color(0xffcd6a), .18)
  const rings = spread || flecks ? round(10, t => 1 - t) : [1, .78, 0]
  const g = new T.LatheGeometry(rings.map(r => new T.Vector2(r * radius, 0)), 36)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / radius, z = p.getZ(i) / radius, r = hypot(x, z)
    const swirl = spread ? .0022 * sin(r * 14 - atan2(x, z)) * sin(PI * r) + .0003 * sin(x * 14 + z * 11) : 0
    p.setY(i, swirl + .0011 * r ** 12)
  }
  g.computeVertexNormals()
  return part(g, (x, y, z) => {
    if (hypot(x, z) > radius * .98) return rim
    if (flecks && sin(859 * x - 327 * z) * cos(524 * x + z * 563) > .75) return flecks
    return y > .00065 ? pale : color
  })
}

// Peas with a small pale eye, corn with a flattened germ, translucent roe
// and stewed berries all take their colour from the surrounding liquid.
function kernel(x, y, z, i, kind, submerged = false) {
  const corn = kind === 'corn', egg = kind === 'roe', pea = kind === 'pea'
  const size = (egg ? .0036 : .0044) * (1 + .1 * cos(i * 4))
  const color = corn ? [0xf6b623, 0xffcd49, 0xffde63] : egg ? [0xdb3910, 0xf76114, 0xe94b12] :
    pea ? [0x769341, 0x92a955, 0x879942] : [0x791021, 0x9b2133, 0x531e25]
  const shape = submerged ? new T.SphereGeometry(1, 6, 2, 0, 2 * PI, .001, PI * .61) : new T.SphereGeometry(1, 7, 4)
  const p = shape.attributes.position
  for (let j = 0; j < p.count; j++) {
    const a = p.getX(j), b = p.getY(j), c = p.getZ(j)
    if (corn) p.setXYZ(j, Math.sign(a) * abs(a) ** .6 * (1 + b * .32), b * .84, c * 1.1)
    else if (pea && b > .99) p.setY(j, .76)
    else if (!egg) p.setZ(j, c * (1 + .14 * sin(i * 7)))
  }
  return part(shape, (a, b, c) => {
    if (b < -.1) return color[0]
    if (b > .6 && a > .2 && c > 0) return egg ? 0xffaf50 : corn ? 0xffeda5 : pea ? 0xb3bd73 : 0xd85756
    return color[i % 3]
  }).scale(size, size, size).rotateX(submerged ? 0 : .33 * sin(i)).rotateY(i * 2.1).translate(x, y, z)
}
const kernels = (n, kind) => r => scatter(n, r - (kind === 'roe' ? .004 : .0055),
  (x, z, i) => kernel(x, .0001 + .0009 * cos(i * 7), z, i, kind, kind === 'roe'))
const spoonful = (kind, n = 4) => () => scatter(n, .01, (x, z, i) => kernel(x, -.067 + z * .88, .007 + z * .45, i, kind))

// The smoked fish lie head to tail in oil. A paler flank follows the
// backbone to the pinched tail. Sprats in tomato sauce have a redder glaze.
function sprat(x, y, z, length, tomato, turn, i = 0) {
  const side = tomato ? 0xc96327 : 0xb47732, back = tomato ? 0x833323 : 0x583716
  const g = solid([[-1, 0], [-1, .62], [-.88, .83], [-.53, 1], [-.21, .97], [.13, .85], [.41, .72], [.67, .46], [.83, .22], [.96, .08]],
    (x, y, z) => x > .52 || y > .72 ? back : x < -.58 ? 0xebca93 : sin(x * 12 + y * 17 + i) > .35 ? 0xe4ae63 : side, 10)
    .scale(.0061, length, .0044).rotateX(PI / 2).rotateY(PI / 2)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const t = p.getX(j) / length
    p.setZ(j, p.getZ(j) + .0022 * (1 - t * t) * cos(i * 2.7))
    p.setY(j, p.getY(j) + .0007 * sin(t * 4 + i))
  }
  const tail = [-1, 1].map(s => part(new T.ConeGeometry(.0021, .008, 5)
    .scale(1, 1, .36).rotateX(PI / 2).rotateY(-PI / 2 + s * .48).translate(length * .85 + .001, 0, s * .0016), back))
  return merge([g, ...tail]).rotateY(turn).translate(x, y, z)
}
const sprats = (n, tomato) => r => Array.from({ length: n }, (_, i) => {
  const z = (i - (n - 1) * .5) * (r * 1.79 / n)
  const length = sqrt((r - .005) ** 2 - z * z)
  return sprat(.001 * cos(i), .00045, z, length, tomato, i % 2 ? PI : 0, i)
})

// Saury is cut across the bone. The little centre disc and dark skin
// outline the segments of the flesh on each slice.
function saury(x, y, z, i) {
  const g = solid([[-.004, 0], [-.004, .012], [.002, .013], [.003, .012], [.0031, .0108],
    [.0032, .006], [.0027, .0037], [.0033, .0019], [.0033, 0]], (a, b, c) => {
    const r = hypot(a, c)
    return r > .011 ? a > 0 ? 0x50493e : 0x939585 : r < .002 ? 0xf6e4bd :
      abs(a) < .0016 ? 0x8f5e43 : cos(4 * atan2(a, c) + r * 600 + i) > .3 ? 0xb7896f : 0xe7c2a0
  }, 14)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const a = p.getX(j), b = p.getY(j), c = p.getZ(j)
    p.setXYZ(j, a * (1 + .13 * sin(c * 650 + i)), b + .0007 * cos(c * 620 + i), c + a * a * 8)
  }
  return g.scale(1.19, 1, .96).rotateZ(.13 * sin(i)).rotateY(i * 1.8).translate(x, y, z)
}
const rough = (x, y, z, i, liver, size = 1) => {
  const color = liver ? [0xb38c57, 0xe6c78e, 0xf3dfa2] : [0x603c2d, 0x8d5236, 0xba835c]
  const g = new T.SphereGeometry(1, 12, 6), p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const a = p.getX(j), b = p.getY(j), c = p.getZ(j)
    const k = 1 + .11 * sin(a * 6 + c * 3 + i) + .075 * cos(b * 8 + i * 3)
    p.setXYZ(j, a * k, b * k, c * k)
  }
  g.computeVertexNormals()
  return part(g, (a, b, c) => color[b < 0 ? 0 : sin(a * 17 + c * 3 + i) > .3 ? 2 : 1])
    .scale(.011 * size, .004 * size, .0075 * size).rotateY(i * 1.39).translate(x, y, z)
}

// Soft ribbons of seaweed or pepper, creased along their length.
function ribbon(x, y, z, i, kelp) {
  const width = kelp ? .0035 : .007, length = kelp ? .024 : .021
  const shape = new T.BoxGeometry(length, kelp ? .0011 : .003, width, 5)
  const p = shape.attributes.position
  for (let j = 0; j < p.count; j++) {
    const a = p.getX(j) / length, c = p.getZ(j)
    p.setXYZ(j, p.getX(j), p.getY(j) + .0012 * sin(a * 6 + i) + c * .4 * sin(a * 3 + i),
      c + (kelp ? .004 : .002) * sin(6 * a + i))
  }
  shape.computeVertexNormals()
  const color = kelp ? [0x455f36, 0x293d28, 0x678240] : [0xd0441b, 0xe06922, 0xde932d, 0xb02514]
  return part(shape, color[i % color.length]).rotateY(i * 1.4).translate(x, y, z)
}

function pickle(x, z, i) {
  const g = solid([[-.027, 0], [-.025, .008], [-.018, .0095], [-.005, .0097], [.002, .009],
    [.007, .0075], [.01, .0045], [.011, 0]], (a, y, c) => y > .009 ? 0x849447 :
      cos(atan2(a, c) * 5 + i) > .3 ? 0x6e8332 : 0x4e6422, 12)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const b = p.getY(j), a = atan2(p.getX(j), p.getZ(j))
    const k = 1 + .05 * cos(5 * a + i + 85 * b)
    p.setXYZ(j, p.getX(j) * k + b * b * 3, b, p.getZ(j) * k)
  }
  return g.rotateZ(.16 * sin(i)).rotateY(i * 2).translate(x, .002 * sin(i * 3), z)
}
function pickleSlice(x, y, z) {
  const pieces = [solid([[-.005, 0], [-.005, .011], [.005, .011], [.0055, .0095], [.0057, .005], [.0057, 0]],
    (a, b, c) => hypot(a, c) > .01 ? 0x5c742b : 0xb7c47b, 16)]
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3
    pieces.push(grain(.005 * sin(a), .0056, .005 * cos(a), .0016, 0xe3da9d, i))
  }
  return merge(pieces).rotateX(PI / 2).translate(x, y, z)
}

// Each bite uses the same ingredients as the open container. Spoon toppings
// lie along the tilt of its bowl; the fork takes a single slice or chunk.
const flakes = (n, color, size = .002) => r => scatter(n, r * .88, (x, z, i) => grain(x, .001, z, size, color, i))
const diced = (x, z, i) => block(.006, .003, .005, [0xd8452a, 0x5f9a3a, 0xe9b23c, 0xc23222][i % 4],
  { soft: .001, fine: .005 }).rotateY(i * 1.7).translate(x, .001 + .0006 * sin(i), z)
const ham = speckle(0xdf8f88, 0xf3cfc2, .35)
const preserves = {
  goroshek: { color: 0x8c9247, bits: kernels(60, 'pea'), spoon: 0x929e53, bite: spoonful('pea') },
  kukuruza: { color: 0xdfad42, bits: kernels(56, 'corn'), spoon: 0xf2c22e, bite: spoonful('corn') },
  ikra: { color: 0xb8310e, bits: kernels(181, 'roe'), spoon: 0xd8401a, bite: spoonful('roe', 9), shiny: true },
  jam: { color: 0x721925, bits: kernels(46, 'berry'), spoon: 0x8e1f2b, bite: spoonful('berry', 3), shiny: true },
  tushonka: { color: 0xb5874b, oily: true, bits: r => scatter(15, r * .78, (x, z, i) => i % 4 ?
    rough(x, .0008, z, i) : oval(x, 0, z, .009, .0025, .006, 0xe9d6b8, [0, i, 0], .25)),
    fork: (x, y, z) => rough(x, y, z, 2, false, 1.35) },
  turist: { color: 0xcb7a41, bits: r => scatter(81, r * .83, (x, z, i) => i % 7 ?
    grain(x, .001 + .0007 * sin(i), z, .004, 0xf0d398, i) : rough(x, 0, z, i, false, .7)),
    spoon: 0xd89e61, bite: () => scatter(7, .011, (x, z, i) => grain(x, -.067 + z, .007 + z * .4, .0038, 0xf1dcb4, i)) },
  shproty: { color: 0xa96815, oily: true, bits: sprats(8, false), fork: (x, y, z) => sprat(x, y, z, .022, false, .2) },
  kilka: { color: 0xb73516, oily: true, bits: sprats(7, true), fork: (x, y, z) => sprat(x, y, z, .02, true, .2) },
  saira: { color: 0xc69b45, oily: true, bits: r => scatter(7, r * .67, (x, z, i) => saury(x, .0003, z, i)), fork: (x, y, z) => saury(x, y, z, 2) },
  tresk: { color: 0xd39c3a, oily: true, bits: r => scatter(7, r * .69, (x, z, i) => rough(x, -.001, z, i, true, 1.27)),
    spoon: 0xdbc08f, bite: () => [rough(0, -.067, .006, 1, true, .76)] },
  kapusta: { color: 0x47532c, bits: r => scatter(43, r * .73, (x, z, i) => ribbon(x, .001 + .0006 * sin(i), z, i, i % 11 !== 0)),
    fork: (x, y, z) => merge([0, 1, 2].map(i => ribbon(x, y + .003 * i, z, i, true))) },
  kabachok: { color: 0xc36c20, spread: true, flecks: 0xe39938, spoon: speckle(0xc9721d, 0xe39a3c, .4) },
  lecho: { color: 0xb5300f, bits: r => scatter(19, r * .71, (x, z, i) => ribbon(x, .0015, z, i, false)),
    fork: (x, y, z) => ribbon(0, 0, 0, 0, false).rotateZ(PI / 2).translate(x, y, z) },
  ogurtsy: { color: 0x94934c, bits: r => [...scatter(7, r * .68, pickle), ...flakes(13, 0x4e742e, .0027)(r)], fork: pickleSlice },
  vetchina: { color: 0xd3877b, flecks: 0xeeb5ad, bits: r => scatter(44, r * .84, (x, z, i) =>
    grain(x + .002 * cos(i * 7), 0, z, .0017 + .001 * sin(i * 2.8), 0xf4c5af, i)),
    fork: (x, y, z) => block(.02, .016, .007, ham, { soft: .002, fine: .005 }).translate(x, y, z) },
  gorchitsa: { color: 0xbd871b, spread: true, flecks: 0x995c0f, spoon: speckle(0xcc961e, 0x995c0f, .3) },
  hren: { color: 0xe9e3cf, spread: true, flecks: 0xcbbb93, bits: flakes(27, 0xfff7da), spoon: speckle(0xefe8d2, 0xd8cda8, .4) },
  'dip-salsa': { color: 0xb8301a, spread: true, flecks: 0x8f291e, bits: r => scatter(26, r * .86, diced),
    spoon: 0xc23a20, bite: () => [diced(.002, .007, 1).translate(0, -.068, 0)] },
  'dip-ranch': { color: 0xf0b94a, spread: true, bits: r => [...flakes(17, 0x6b8f3a)(r), ...flakes(9, 0xb8442a)(r)],
    spoon: 0xf2c866, bite: () => [grain(.003, -.067, .008, .0025, 0x6b8f3a, 2)] },
  honey: { color: 0xd88715, shiny: true, bits: r => scatter(12, r * .86, (x, z, i) =>
    oval(x, 0, z, .0014, .0006, .0014, 0xffcb64, undefined, .17)), spoon: 0xe8a32e },
}

export const inTins = id => id in preserves
export function preserve(id, radius) {
  const food = preserves[id]
  return { ...food, make() {
    const parts = [surface(food, radius), ...(food.bits?.(radius) ?? [])]
    if (food.oily) {
      const oil = new T.Color(food.color).lerp(new T.Color(0xfacc54), .48)
      parts.push(...scatter(32, radius * .94, (x, z, i) => {
        const size = .0016 + .0011 * sin(7 * i)
        return solid([[0, size], [.00035, size * .65], [.00046, 0]], oil, 7).translate(x, .00024, z)
      }))
    }
    return merge(parts)
  } }
}
