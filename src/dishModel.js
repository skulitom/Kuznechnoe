import * as T from 'three'
import { crockery, fork, insideBowl, insidePlate, spoon } from './dishWare.js'
import { block, gloss, merge, oval, part, plain, round, solid, speckle } from './foodParts.js'

// Hot food on grandma's crockery, and tins and jars once they are open. What
// is inside goes down one portion at a time.
const { PI, sin, cos, sqrt, abs, min, max, hypot, floor, atan2 } = Math
const small = .28, dill = 0x4c7a2c, cream = 0xfbf8ef, butter = 0xf7d566
const ball = (x, y, z, r, color, fine = small) => oval(x, y, z, r, r, r, color, undefined, fine)
const stick = (x, y, z, w, h, d, color, turn = 0, lean = 0) => part(new T.BoxGeometry(w, h, d).rotateZ(lean).rotateY(turn).translate(x, y, z), color)
// Spread evenly over a round surface, from the middle out.
const strewn = (n, R, make) => Array.from({ length: n }, (_, i) => {
  const r = R * sqrt((i + .5) / n), a = i * 2.39996
  return make(r * cos(a), r * sin(a), i, r / R)
})
const reach = (outline, y) => {
  for (let i = 1; i < outline.length; i++) {
    const [a, r] = outline[i - 1], [b, q] = outline[i]
    if (y <= b) return r + (q - r) * (y - a) / (b - a || 1)
  }
  return outline.at(-1)[1]
}
const smooth = (y, r, color, rise = .0012) => solid([[y, r], [y + rise * .6, r * .7], [y + rise, 0]], color, 40)

// A fork or a spoon, held like a pencil. The end with the food is below.
const steel = 0xc3c8cc
const onFork = make => () => fork([make(0, -.078, .002)])
const onSpoon = (color, more = []) => () => spoon([oval(0, -.071, .003, .0128, .0052, .019, color, [1.15, 0, 0], .5), ...more])

const sprig = (n, R, y) => strewn(n, R, (x, z, i) => stick(x + .004 * sin(i * 5), y, z, .0045, .0008, .0013, dill, i * 1.9))
// The spoon trails off to one side, leaving a soft fold of sour cream.
function dollop(x, y, z, r = .017) {
  const g = solid([[-.24, 0], [-.15, .8], [-.05, 1], [.09, .94], [.18, .63], [.21, .74], [.32, .54], [.38, .25], [.44, 0]],
    (x, y) => y < 0 ? 0xe1d6bd : y < .2 ? 0xeee6d4 : cream, 26)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), t = atan2(a, c)
    const k = 1 + .1 * sin(t * 3 + b * 7) + .055 * sin(5 * t - b * 4)
    p.setXYZ(i, a * k + b * .48, b + .06 * sin(3 * t - b * 8) * hypot(a, c), c * .86 * k)
  }
  return [g.scale(r, r, r).translate(x, y, z)]
}
const pat = (x, y, z) => block(.017, .006, .014, butter, { soft: .002, fine: .005 }).rotateY(.4).translate(x, y, z)

// One continuous folded piece of dough. The pelmen curls until its ends
// meet. On the varenik, the pinched scallops run along the outside seam.
function dumpling(curled) {
  const cross = [[-9, 0], [-7, 5], [-3, 7.5], [1, 7], [4, 4], [5, 1.7],
    [8.7, 2.2], [10, 1], [9, -.6], [4.5, -1.8], [2, -6], [-4, -7.5], [-7, -5]]
  const cols = cross.length, rows = curled ? 14 : 16, points = [], index = []
  for (let i = 0; i <= rows; i++) {
    const u = i / rows * 2 - 1, k = sqrt(max(0, 1 - u * u)), a = PI * u
    for (const [j, [width, h]] of cross.entries()) {
      const pinch = width > 7 ? (curled ? .45 * sin(4 * a) : cos(i * PI) * .65) : 0
      const y = k * (h + pinch * .55) + 1.5 * u * u
      const d = (width + pinch) * k
      if (curled) {
        const r = 8 + .8 * d
        points.push(new T.Vector3(sin(a) * r, y, cos(a) * r))
      } else points.push(new T.Vector3(u * 19, y, d + 5.5 * k * k))
      if (i === rows) continue
      const b = i * cols + j, c = i * cols + (j + 1) % cols
      index.push(b, c, b + cols, c, c + cols, b + cols)
    }
  }
  const g = new T.BufferGeometry().setFromPoints(points).setIndex(index)
  g.computeVertexNormals()
  return part(g, (x, y, z) => y < -1 ? 0xc9a678 : y > 4 ? 0xf2e1be : (curled ? hypot(x, z) > 12 : z > 10) ? 0xf9eccb : 0xd8bb85).scale(.001, .001, .001)
}
const pelmen = (x, y, z, turn, size = 1) => once('pelmen', () => dumpling(true)).clone().scale(size, size, size).rotateY(turn).translate(x, y, z)
const varenik = (x, y, z, turn, size = 1) => once('varenik', () => dumpling(false)).clone().scale(size, size, size).rotateY(turn).translate(x, y, z)

function dumplings(make, n) {
  return share => {
    const count = Math.ceil(n * share), curled = make === pelmen
    const bottom = min(count, curled ? 10 : 9), top = count - bottom
    const dish = [smooth(.0135, reach(insideBowl, .0135), curled ? 0xdcc48a : 0xe9c65e)]
    for (const [many, start, at, step] of [[bottom, 0, .021, .013], [top, bottom, .034, -.012]]) {
      for (let j = 0; j < many; j++) {
        const i = j + start, a = i * 2.45 + .5 * sin(i), r = step * sqrt(j + .5), angle = j * 2.4
        const y = at + .0025 * (1 - j / many) + .001 * sin(i * 2)
        const pieces = [make(0, 0, 0, 0, .96 + .06 * sin(i * 9))]
        if (!curled && i % 3) {
          pieces.push(stick(.003 * cos(i), .007, .003, .006, .0014, .0018, 0xb5722a, i * 1.7))
          pieces.push(stick(-.002, .0071, .004, .003, .0014, .002, 0xd89633, i * 1.4))
        }
        dish.push(merge(pieces).rotateY(a).rotateZ(.42 * sin(i * 4)).rotateX(.33 * cos(i * 3)).translate(r * cos(angle), y, r * sin(angle)))
      }
    }
    if (curled && share > .4) {
      const h = top ? .042 : .029
      dish.push(...dollop(.004, h, -.004, .0175), ...sprig(6, .011, h + .004))
    }
    return dish
  }
}
// Cut penne on the bias with the darker hollow showing at each end.
function tube(x, y, z, turn, lean) {
  const g = once('penne', () => {
    const shape = solid([[-11, 3], [-11, 4.4], [11, 4.4], [11, 3], [-11, 3]],
      (x, y, z) => hypot(x, z) > 4 ? 0xeec465 : 0xab7127, 8)
    const p = shape.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .52 * p.getX(i))
    return shape.scale(.001, .001, .001)
  })
  return g.clone().rotateZ(PI / 2 + lean).rotateY(turn).translate(x, y, z)
}
function wedge(x, y, z, turn, lean, size = 1, k = 0) {
  const g = block(.034 * size, .0098 * size, .0125 * size, (a, b, c) =>
    abs(a) > .0145 * size || abs(b) > .0044 * size && abs(c) > .0052 * size ? 0xb86721 :
      sin(a * 372 + c * 484 + k * 2.8) > .89 ? 0xcc7625 : k % 3 ? 0xe9b548 : 0xf0c768, { soft: .0018, fine: .0062 })
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), t = a / (.017 * size)
    p.setXYZ(i, a * (1 + .1 * sin(k * 3.8)), b * (1 - .1 * t * t), c * (1 - .38 * t * t) + .0018 * t * sin(k + t))
  }
  return g.rotateZ(lean).rotateY(turn).translate(x, y, z)
}
// A slice of a mushroom, fried until the edge is brown.
const slice = (x, y, z, turn, lean, size = 1, k = 0) => merge([
  part(new T.SphereGeometry(1, 12, 6, 0, 2 * PI, 0, PI / 2).scale(.0135 * size, .0085 * size, .0032), (a, b) => b > .0052 * size || abs(a) > .0105 * size ? [0x7a4620, 0x9a5a22, 0xb06c1f][k % 3] : 0xe3b877),
  part(new T.CylinderGeometry(.0042 * size, .0052 * size, .0115 * size, 8).scale(1, 1, .55).translate(0, -.0052 * size, 0), k % 2 ? 0xdcae6a : 0xe8c78c),
]).translate(0, .002 * size, 0).rotateX(1.42 + lean).rotateY(turn).translate(x, y, z)
const curl = (x, y, z, r, turn) => part(new T.TorusGeometry(r, .0014, 5, 16, 4.6).rotateX(PI / 2 + .2 * sin(turn * 3)).rotateY(turn).translate(x, y, z), 0xf3da92)
// Browned patches where the batter touches the pan, and the pale little
// bubbles it leaves behind. One small texture serves every layer of the stack.
function griddle() {
  const pixels = new Uint8Array(256 * 256 * 4).fill(255)
  const noise = new Float32Array(256 * 256)
  let seed = 17
  for (let i = 0; i < noise.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    noise[i] = seed / 2147483648
  }
  function heat(x, y, size) {
    const a = x / size, b = y / size, u = a % 1, v = b % 1, i = floor(a) + 256 * floor(b)
    return (noise[i] * (1 - u) + noise[i + 1] * u) * (1 - v) + (noise[i + 256] * (1 - u) + noise[i + 257] * u) * v
  }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const r = hypot(x - 128, y - 128) / 118
    if (r > 1.04) continue
    const i = x + y * 256, fleck = noise[i]
    const spot = .52 * heat(x, y, 29) + .4 * heat(x, y, 12) + .27 * heat(x, y, 5) + .22 * heat(x, y, 2)
    const t = min(1, max(0, .44 + spot + .085 * fleck + (r > .94 ? .26 : 0) - (fleck > .87 ? .33 : 0)))
    pixels[i * 4] = 253 - 107 * t * t
    pixels[i * 4 + 1] = 221 - 154 * t
    pixels[i * 4 + 2] = 152 - 137 * sqrt(t)
  }
  const map = new T.DataTexture(pixels, 256, 256)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const skin = plain().clone()
  skin.map = map
  return skin
}
function pancake(y, r, k, top, pan = false) {
  const profile = [[0, 0], [-.1, .94], [.6, .992], [1.4, 1], [2.6, .986],
    ...round(top ? 8 : 2, t => [2.75 + .1 * t, .93 * (1 - t)])]
  const g = solid(profile, (x, h, z) => h < .7 ? 0x9e4d16 : h < 1.6 ? 0xebae64 : h < 2.7 ? 0xc47a2c :
    pan ? sin(x * 23) * cos(z * 29) > .35 ? 0xb06a24 : 0xe6b568 : 0xffffff, 48)
  const { position: p, uv } = g.attributes
  let toasted = false
  for (let i = 0; i < p.count; i++) {
    if (i % 3 === 0) toasted = !pan && max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > 2.7
    const x = p.getX(i), z = p.getZ(i), h = p.getY(i), a = atan2(x, z), d = hypot(x, z)
    const w = 1 + d * (.024 * sin(a * 4 + k) + .013 * cos(a * 9 - k) + .009 * sin(a * 13 + k))
    const curl = d ** 5 * ((pan ? .0004 : .004) + .0008 * sin(5 * a) + .0005 * cos(a * 6 + k))
    p.setXYZ(i, x * w, h + curl * 1000, z * w)
    if (!toasted) uv.setXY(i, 0, 0)
    else uv.setXY(i, .5 + .46 * (x * cos(k) - z * sin(k)), .5 + .46 * (x * sin(k) + z * cos(k)))
  }
  return g.scale(r, .001, r).translate(0, y, 0)
}
function blini(share) {
  const n = Math.round(10 * share), y = .009, thickness = .003
  const stack = Array.from({ length: n }, (_, i) => pancake(y + i * thickness, .057 - .001 * (i * 7 % 3), i * 2.3, i === n - 1)
    .translate(.002 * sin(i * 5), 0, .002 * cos(i * 3)))
  if (n > 2) {
    const at = y + n * thickness
    const patAtop = merge([pat(.004, at + .0024, -.003), oval(.003, at - .0002, -.002, .016, .0007, .012, 0xeaa334, [0, .44, 0], .4)])
    patAtop.attributes.uv.array.fill(0)
    stack.push(patAtop)
  }
  return stack
}

// Ketchup squeezed to and fro over a heap of pasta.
const ketchup = 0xb8200f
function squeezed(share) {
  const r = .037 * share ** .44
  const points = round(24, f => {
    const t = 2 * f - 1, x = r * t, z = .63 * r * sin(t * 7.8) * sqrt(1 - .75 * t * t)
    const y = .041 - .013 * (x * x + z * z) / (r * r) - .012 * t ** 6
    return new T.Vector3(x, y, z)
  })
  return merge([part(new T.TubeGeometry(new T.CatmullRomCurve3(points), 60, .003, 7), ketchup),
    ...[points[0], points.at(-1)].map(p => oval(p.x, p.y, p.z, .004, .003, .0045, ketchup, undefined, .22))])
}
// A pepper lies on its side, filled with rice and mince. The last one may be half eaten.
const stuffed = (x, y, z, turn, color, half) => {
  const long = half ? .5 : 1, lay = shape => shape.rotateZ(-PI / 2 + .34).rotateY(turn).translate(x, y + .0155, z)
  return [
    ...[0, 1, 2].map(k => lay(solid(round(10, t => [(.05 * t - .026) * long, .0185 * sin(PI / 2 * min(1, .12 + t * 1.5)) ** .6]), speckle(color, 0xe88a4a, .14), 20).translate(.0058 * cos(k * 2.1), 0, .0058 * sin(k * 2.1)))),
    lay(oval(0, .024 * long, 0, .0195, .0075, .0195, speckle(0xeadcc0, 0x9a6844, .45), undefined, .6)),
    ...strewn(20, .0175, (a, b, i) => lay(oval(a, .0305 * long + .002 * sin(i * 5) - 9 * (a * a + b * b), b, .0014, .0012, .0036, i % 4 ? 0xfaf4e2 : 0x9a6844, [0, i, .3 * sin(i)], .16))),
  ]
}
// Potato, sausage, egg, pickle and carrot.
const diced = [0xf3e6b8, 0xe9a89c, 0xfbf7ea, 0x93a050, 0xe8995a, 0xf5ead0, 0xf0c4b6, 0xf6da86]
const cube = (x, y, z, i, turn, size = 1) => block(.0074 * size, .0062 * size, .0074 * size, diced[i % diced.length], { soft: .0011, fine: .004 }).rotateX(.7 * sin(i * 3.1)).rotateZ(.5 * sin(i * 5.3)).rotateY(turn).translate(x, y, z)
// Mixed with a spoon, so nothing lies in order, and half of it is under the mayonnaise.
const salad = (x, y, z, i) => {
  const a = (i * 7919 + 13) % 101 / 101, b = (i * 104729 + 57) % 97 / 97, X = x + .009 * (a - .5), Z = z + .009 * (b - .5), Y = y - .0042 * ((i * 31) % 17 / 17)
  return i % 7 === 1 ? ball(X, Y + .0012, Z, .0041, b > .5 ? 0x8fa648 : 0x9db45c, .22) : i % 6 === 2 ? oval(X, Y + .0018, Z, .0085, .0034, .0066, cream, [.2 * a, i, .2 * b], .35) : cube(X, Y, Z, (i * 13 + (i >> 3)) % 97, i * 1.7, .85 + .4 * a)
}

// Each dish by the share that is left, and what a fork or a spoon takes.
// Stack the remaining handful in shallow layers, including the last few
// pieces on the bottom of the plate.
function heap(n, radius, low, high, make) {
  return share => {
    const count = Math.ceil(n * share), pieces = []
    let i = 0
    for (const [layer, fraction] of [.12, .34, .62, 1].entries()) {
      const many = max(1, Math.round(fraction * count)) - i
      const span = radius * share ** .46 * (.4 + .13 * layer)
      for (let j = 0; j < many; j++, i++) {
        const r = span * sqrt((j + .32) / many), a = i * 2.4 + layer * 1.9
        const y = low + high * (1 - layer / 3) + .0008 * sin(i * 3.8)
        pieces.push(make({ x: r * cos(a), z: r * sin(a), y, i }))
      }
    }
    return pieces
  }
}
const crown = (low, high, share, out) => low + high * share ** .6 * (1 - out * out) ** .4
const spread = share => .6 + .4 * share
const mound = (color, R, low, high) => share => solid(round(14, t => [low + high * share ** .6 * cos(t * PI / 2) ** .8, R * spread(share) * sin(t * PI / 2)]), color, 40)
// Break up the regular spiral, keeping each grain nestled in the porridge.
function grains(share, rice) {
  const radius = (rice ? .0655 : .0635) * spread(share)
  return strewn(Math.ceil((rice ? 250 : 230) * share), radius, (x, z, i) => {
    x += .0026 * sin(i * 13.1)
    z += .0026 * cos(i * 4.2)
    const out = min(.998, hypot(x, z) / radius)
    const y = crown(.0105, rice ? .02 : .025, share, out) + .0009 * sin(i * 2.5)
    const angle = [.33 * sin(i), i * 12.3 + sin(i * 4.5), .28 * cos(i * 6)]
    return rice ? oval(x, y, z, .0017, .0014, .0039, i % 3 ? 0xfdfaf0 : 0xf0e8d4, angle, .16)
      : oval(x, y, z, .0029, .0023, .0037, [0xa06c40, 0x5c3820, 0x855530, 0x6d4526][i % 4], angle, .16)
  })
}

// Slivers of beet, carrot and cabbage soften and curl in the broth.
function shreds(borsch) {
  const colours = borsch ? [0x71172d, 0xc54933, 0x971627, 0xe2874a, 0xe8ae79] : [0xe07b2c, 0xdfe0a4, 0xc9d38a, 0xf1cd76]
  return (share, y, r) => strewn(Math.ceil((borsch ? 41 : 36) * (.65 + .35 * share)), r, (x, z, i) => {
    const colour = colours[i % colours.length], length = .015 + .006 * cos(i * 4)
    const g = new T.BoxGeometry(length, .002, (borsch ? .003 : .005) + .001 * sin(i * 3), 3)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      const t = p.getX(j) / length
      p.setXYZ(j, p.getX(j), p.getY(j) + .0007 * sin(t * 6 + i), p.getZ(j) * (1 - .8 * t * t) + .012 * t * t * cos(i))
    }
    g.computeVertexNormals()
    return part(g.rotateY(i * 7.8).translate(x + .002 * sin(i * 12), y + .0007 + .0006 * sin(i), z), colour)
  })
}
function soup(color, borsch, spot) {
  const bits = shreds(borsch), oil = borsch ? 0xd65e2f : 0xf4d56b
  return { pot: [color, bits], level: share => .0125 + .0135 * share, fill(share, y, r) {
    const broth = solid([[y + .0006, r + .001], [y, r - .003], [y + .0003, r * .8], [y + .0004, 0]],
      (x, h, z) => hypot(x, z) < .87 * r ? color : borsch ? 0xb12f20 : 0xcf8c36, 56)
    const drops = strewn(38, r * .94, (x, z, i) => {
      const d = .0013 + .0009 * sin(i * 1.6)
      return solid([[0, d], [.0003, .66 * d], [.00048, 0]], oil, 7).translate(x, y + .00032, z)
    })
    return [broth, ...drops, ...bits(share, y, r * .87), ...sprig(27, r * .82, y + .0008),
      ...(share > .3 ? dollop(spot[0], y + .002, spot[1], .015 * share ** .3) : [])]
  } }
}
const dishes = {
  'home-borsch': { ...soup(0x8f1b2c, true, [.014, -.012]), piece: onSpoon(0x9a2233, [oval(.002, -.067, .008, .0055, .0022, .005, cream, [1.15, 0, 0], .3)]) },
  'home-shchi': { ...soup(0xc8a94e, false, [-.016, .012]), piece: onSpoon(0xcfb45e, [stick(.001, -.066, .008, .011, .0018, .004, 0xdfe0a4, .4)]) },
  // Pike perch, potato and carrot in a clear broth.
  uha: { level: share => .0125 + .0135 * share, piece: onSpoon(0xd9b45c, [ball(.002, -.066, .008, .0046, 0xf6ead0)]),
    fill: (share, y, r) => [smooth(y, r, 0xd2a94e, .0004), ...strewn(17, r * .84, (x, z, i) => i % 3 === 0 ? oval(x, y, z, .0125, .0045, .0085, speckle(0xfaf3e4, 0xe0cdaa, .3), [0, i, 0], .4) : i % 3 === 1 ? block(.0115, .006, .0105, 0xf2d98a, { soft: .0016, fine: .006 }).rotateY(i).translate(x, y - .001, z) : solid([[-.0008, 0], [-.0008, .0062], [.0012, .006], [.0014, 0]], 0xe8842c, 12).translate(x, y, z)),
      ...strewn(22, r * .8, (x, z, i) => stick(x + .003, y + .0012, z, .0052, .0007, .0013, dill, i * 1.7)), ...strewn(13, r * .86, (x, z, i) => solid([[0, .0016 + .0012 * (i % 2)], [.0004, 0]], 0xeccb6a, 12).translate(x * .97, y + .0004, z + .003))] },
  'home-noodles': { bowl: true, level: share => .016 + .024 * share, piece: onFork((x, y, z) => merge([0, 1, 2, 3].map(i => curl(x, y + .003 * i, z, .0085 - .001 * i, i * 1.4)))),
    fill: (share, y, r) => [smooth(y - .002, r, 0xc98f36, .0004), ...strewn(Math.ceil(26 * share), r * .74, (x, z, i) => curl(x, y + .0012 * (i % 3), z, .011 + .003 * sin(i), i * 1.3)), ...strewn(10, r * .8, (x, z, i) => stick(x, y + .002, z, .004, .0012, .003, i % 2 ? 0xd9632c : dill, i))] },
  'home-pelmeni': { bowl: true, level: share => .016 + .016 * share, piece: onFork((x, y, z) => pelmen(x, y, z, .3, 1.02)), fill: dumplings(pelmen, 18) },
  'home-vareniki': { bowl: true, level: share => .016 + .016 * share, piece: onFork((x, y, z) => varenik(x, y, z, .2)), fill: dumplings(varenik, 16) },
  'home-oats': { level: () => .012, piece: onSpoon(0xe6d6b4),
    fill: share => [mound(speckle(0xeadcbd, 0xcdb68b, .42), .066, .0105, .019)(share), ...(share > .5 ? [pat(.004, .0105 + .019 * share ** .6 + .001, .004), smooth(.0288 * share ** .3, .014, 0xf3cf62, .0004)] : [])] },
  'home-buckwheat': { level: () => .012, piece: onSpoon(speckle(0x80532f, 0x4e2f1a, .5)),
    fill: share => [mound(speckle(0x55341d, 0x896332, .46), .064, .0105, .025)(share), ...grains(share, false), ...(share > .5 ? [pat(.002, .0365 * share ** .5, .002)] : [])] },
  'home-rice': { level: () => .012, piece: onSpoon(0xf6f0e0),
    fill: share => [mound(speckle(0xe3d9bf, 0xb8a987, .44), .066, .0105, .02)(share), ...grains(share, true), ...(share > .5 ? [pat(-.003, .0315 * share ** .5, .003)] : [])] },
  'home-semolina': { level: share => .013 + .009 * share, piece: onSpoon(0xfbf3df, [oval(.002, -.067, .008, .006, .0024, .005, 0x8e1f2b, [1.15, 0, 0], .3)]),
    fill: (share, y, r) => [smooth(y, r, 0xfaf1db, .002), ...(share > .3 ? [oval(.004, y + .003, 0, .02 * share ** .4, .0045, .017 * share ** .4, 0x8e1f2b, undefined, .6), ...strewn(9, .015, (x, z) => ball(x + .004, y + .006, z, .0036, 0xa82433))] : [])] },
  'home-pasta': { level: () => .012, piece: onFork((x, y, z) => merge([tube(x, y, z, .2, .1), tube(x, y + .008, z, -.4, -.1), oval(x + .002, y + .009, z + .004, .0075, .0036, .006, ketchup, [.3, 0, .2], .4)])),
    fill: share => [...heap(42, .062, .0145, .023, ({ x, y, z, i }) => tube(x, y, z, i * 2.3, .25 * sin(i * 1.9)))(share), squeezed(share)] },
  // Red and green peppers, one to three of them, open at the top with the rice showing.
  'home-peppers': { level: share => .0125 + .004 * share, piece: onFork((x, y, z) => merge([oval(x, y, z, .009, .008, .008, speckle(0xefe3c8, 0xa5714a, .4), undefined, .4), stick(x + .004, y + .003, z + .006, .017, .012, .0028, 0xc0392b, .3, .5)])),
    fill: (share, y, r) => [smooth(y, r, speckle(0xd9803c, 0xe9a45e, .3), .0006), ...strewn(16, r * .9, (x, z, i) => stick(x, y + .0012, z, .005, .0008, .0014, dill, i * 1.9)),
      ...[[-.026, -.018, .3], [.029, -.012, 2.6], [.002, .032, 4.4]].slice(0, Math.ceil(3 * share - .01)).flatMap(([x, z, a], i, all) => stuffed(x, .0125, z, a, [0xb92d20, 0x6f9a3a, 0xc8391f][i], i === all.length - 1 && Math.round(6 * share) % 2)),
      ...(share > .5 ? dollop(.004, y + .003, -.002, .013) : [])] },
  // Everything cut into small cubes, with peas, and mayonnaise all through it.
  'home-olivier': { level: () => .012, piece: onFork((x, y, z) => merge([0, 1, 2, 3].map(i => i === 2 ? ball(x + .004, y + .006, z + .003, .0042, 0x86a23a) : cube(x + .005 * sin(i * 2.4), y + .004 * (i % 2), z + .004 * cos(i * 2.4), i, i)))),
    fill: share => [mound(cream, .061, .0105, .026)(share), ...strewn(Math.ceil(170 * share), .062 * spread(share), (x, z, i, out) => salad(x, crown(.0112, .026, share, out), z, i)),
      ...(share > .5 ? [...sprig(9, .012, .0415), ...[0, 1, 2].map(i => oval(.004 + .0125 * cos(i * 2.1), .0405, -.004 + .0125 * sin(i * 2.1), .0085, .0022, .0068, (a, b, c) => 0xf6c445, [.12, i, 0], .4))] : [])] },
  'home-potatoes': { level: () => .012, piece: onFork((x, y, z) => wedge(x, y, z, .2, 1.2, .9)),
    fill: share => [...heap(34, .06, .0145, .025, ({ x, y, z, i }) => wedge(x, y, z, i * 2.3, .2 * sin(i * 1.9), 1, i))(share), ...heap(16, .05, .0207, .025, ({ x, y, z, i }) => stick(x, y, z, .009, .0012, .0022, i % 3 ? dill : 0xd9b27a, i * 1.7))(share)] },
  'home-mushrooms': { level: () => .012, piece: onFork((x, y, z) => slice(x, y, z, .2, -.7, .95, 1)),
    fill: share => [...heap(46, .058, .0135, .026, ({ x, y, z, i }) => slice(x, y, z, i * 2.3, .22 * sin(i * 1.9), 1.1 + .2 * sin(i), i))(share), ...heap(18, .05, .0185, .0264, ({ x, y, z, i }) => i % 3 ? stick(x, y, z, .009, .0012, .0022, dill, i * 1.7) : curl(x, y, z, .008, i))(share),
      ...(share > .4 ? dollop(.006, .013 + .024 * share ** .6, -.006, .017) : [])] },
  'home-pancakes': { level: () => .012, piece: onFork((x, y, z) => part(new T.CylinderGeometry(.021, .021, .0075, 12, 1, false, 0, 1).rotateX(1.3).translate(x - .008, y, z), 0xe3ae55)),
    fill: blini },
}

// The same food while it is still on the cooker, by the colour of the water
// and what floats in it. The rest are fried.
const boiling = {
  'home-borsch': dishes['home-borsch'].pot, 'home-shchi': dishes['home-shchi'].pot,
  'home-cocoa': [0x7b4a2e], 'home-kisel': [0xa61f3c], 'home-semolina': [0xfaf1db], 'home-oats': [speckle(0xe6d6b4, 0xc9b188, .4)],
  'home-pelmeni': [0xd9d0b4, (share, y, r) => strewn(13, r, (x, z, i) => pelmen(x, y - .001, z, i * 2.2, .88))],
  'home-vareniki': [0xdcd6bd, (share, y, r) => strewn(9, r * .92, (x, z, i) => varenik(x, y - .001, z, i * 2.2, .86))],
  'home-pasta': [0xe6dcb0, (share, y, r) => strewn(26, r, (x, z, i) => tube(x, y, z, i * 2.3, .2 * sin(i)))],
  'home-peppers': [speckle(0xd9803c, 0xe9a45e, .3), (share, y, r) => [[-.024, -.02], [.028, -.008], [-.004, .03]].flatMap(([x, z], i) => stuffed(x, y - .016, z, i * 2.1 + .4, [0xb92d20, 0x6f9a3a, 0xc8391f][i]))],
  // First the potatoes, carrots and eggs are boiled.
  'home-olivier': [0xcfcab2, (share, y, r) => [[-.03, -.02, 0xd8b878, .021], [.02, -.032, 0xd2ae6c, .019], [.034, .016, 0xf4e6cf, .017], [-.004, .034, 0xf0dfc4, .017]].map(([x, z, color, q], i) => oval(x, y - .006, z, q, q * .8, q * .82, color, [0, i, 0], .6)).concat(part(new T.CapsuleGeometry(.008, .045, 4, 12).rotateZ(PI / 2 - .1).rotateY(.8).translate(-.004, y - .002, 0), 0xe0752c))],
  'home-rice': [0xf1ead8, (share, y, r) => strewn(120, r, (x, z, i) => oval(x, y, z, .0017, .0014, .0039, i % 3 ? 0xfdfaf0 : 0xe6dcc2, [0, i, 0], .16))],
  'home-buckwheat': [0x55341d, (share, y, r) => strewn(130, r, (x, z, i) => oval(x, y, z, .0029, .0023, .0037, [0xa06c40, 0x5c3820, 0x855530][i % 3], [0, i, 0], .16))],
}
const frying = {
  'home-pancakes': () => [pancake(.0035, .099, 1.7, true, true)],
  'home-mushrooms': () => strewn(34, .084, (x, z, i) => slice(x, .0085 + .007 * (i % 2), z, i * 2.3, .3 * sin(i * 1.9), 1.15, i)),
  'home-potatoes': () => strewn(30, .084, (x, z, i) => wedge(x, .0085 + .008 * (i % 2), z, i * 2.3, .15 * sin(i * 1.9), 1, i)),
}
export function cooking(id) {
  const y = .074, [color, bits = () => []] = boiling[id] ?? []
  return { food: once(id + ' cooking', () => merge(frying[id]?.() ?? [smooth(y, .0735, color), ...bits(1, y + .001, .064)])), height: frying[id] ? .02 : y }
}

const kept = new Map()
const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key) }
// The fork turns against the slant in which a sweet would be held.
const upright = new T.Quaternion().setFromEuler(new T.Euler(.4, .5, .3)).invert()
function cutlery(key, make) {
  const mesh = new T.Mesh(once(key, make), plain()), whole = new T.Group()
  mesh.quaternion.copy(upright)
  // How far below the fingers the food on it is.
  mesh.geometry.computeBoundingBox()
  whole.userData.tip = -mesh.geometry.boundingBox.min.y - .008
  whole.add(mesh)
  return whole
}

// Shows one of several shapes, made when it is first asked for.
function levels(group, key, make, material) {
  const made = new Map()
  return left => {
    if (left > 0 && !made.has(left)) {
      const mesh = new T.Mesh(once(key + left, () => merge(make(left))), material)
      group.add(mesh)
      made.set(left, mesh)
    }
    for (const [n, mesh] of made) mesh.visible = n === left
  }
}

export function dishModel(id, portions) {
  const { bowl, level, fill, piece } = dishes[id], inside = bowl ? insideBowl : insidePlate, group = new T.Group(), inner = new T.Group()
  const [r, h] = bowl ? [.0775, .0555] : [.0995, .0335]
  inner.position.set((bowl ? .028 : .03) - r, .008 - h, 0)
  group.add(inner)
  inner.add(crockery(!!bowl))
  const material = id === 'home-pancakes' ? once('griddle', griddle) : plain()
  const show = levels(inner, id, left => fill(left / portions, level(left / portions), reach(inside, level(left / portions))), material)
  return { group, hold: ['plate'], rim: bowl ? 'bowl' : 'plate', lips: new T.Vector3((bowl ? .028 : .03) - r - .012, bowl ? .055 : .062, 0), piece: () => cutlery(id + ' fork', piece), show }
}

// Contents of tins and jars: the colour of the surface and what lies in it.
const fish = (x, y, z, long, color, turn) => merge([
  oval(x, y, z, long, .0042, .0068, speckle(color, 0xe9d9b0, .3), [0, turn, 0], .4),
  part(new T.ConeGeometry(.0052, .009, 5).scale(1, 1, .4).rotateZ(PI / 2).translate(long + .001, 0, 0).rotateY(turn).translate(x, y, z), color),
])
const rows = (n, R, make) => Array.from({ length: n }, (_, i) => make((i - (n - 1) / 2) * 2 * R / n, i))
const contents = {
  goroshek: { color: 0xa3a558, bits: (y, r) => strewn(62, r * .92, (x, z, i) => ball(x, y + .001 * (i % 3), z, .0046, i % 4 ? 0x86a23a : 0x9bb34c, .22)), bite: onSpoon(0x86a23a, [ball(.003, -.067, .009, .0044, 0x9bb34c), ball(-.004, -.069, .004, .0044, 0x86a23a)]) },
  kukuruza: { color: 0xe9cf73, bits: (y, r) => strewn(58, r * .92, (x, z, i) => oval(x, y + .001 * (i % 3), z, .0044, .0036, .0054, i % 4 ? 0xf2c22e : 0xf7d450, [0, i, 0], .22)), bite: onSpoon(0xf2c22e, [ball(.003, -.067, .009, .0044, 0xf7d450)]) },
  tushonka: { color: 0xc99a66, bits: (y, r) => strewn(15, r * .8, (x, z, i) => block(.017, .01, .013, speckle(i % 4 ? 0x8b5a3c : 0xf0e4cc, i % 4 ? 0x6a4029 : 0xe0cfae, .4), { soft: .004, fine: .006 }).rotateY(i * 1.3).translate(x, y - .001, z)), bite: onFork((x, y, z) => block(.018, .014, .012, speckle(0x8b5a3c, 0x6a4029, .4), { soft: .004, fine: .006 }).translate(x, y, z)) },
  turist: { color: 0xcf8a56, bits: (y, r) => strewn(60, r * .9, (x, z, i) => i % 6 ? oval(x, y, z, .0016, .0014, .0036, 0xf1dcb4, [0, i, 0], .16) : oval(x, y, z, .008, .004, .0055, 0xb98a68, [0, i, 0], .3)), bite: onSpoon(speckle(0xe0b27c, 0xf4e4c4, .4)) },
  shproty: { color: 0xb9832a, bits: (y, r) => rows(8, r * .92, (z, i) => fish(.002 * sin(i * 4), y, z, sqrt(max(0, (r * .9) ** 2 - z * z)) * .86, i % 2 ? 0xa06a22 : 0xb98234, i % 2 ? PI : 0)), bite: onFork((x, y, z) => fish(x, y, z, .022, 0xa9752a, .2)) },
  kilka: { color: 0xb9431d, bits: (y, r) => rows(7, r * .9, (z, i) => fish(.003 * sin(i * 4), y - .0008, z, sqrt(max(0, (r * .88) ** 2 - z * z)) * .84, i % 2 ? 0xc25a34 : 0xa8482a, i % 2 ? PI : 0)), bite: onFork((x, y, z) => fish(x, y, z, .02, 0xb8502c, .2)) },
  saira: { color: 0xd2bd8c, bits: (y, r) => strewn(5, r * .66, (x, z, i) => oval(x, y, z, .017, .008, .015, (a, b, c) => abs(sin(a * 260 + i)) > .93 ? 0x8d7f6a : 0xb7a488, [0, i, 0], .5)), bite: onFork((x, y, z) => oval(x, y, z, .013, .01, .008, 0xb7a488, undefined, .5)) },
  tresk: { color: 0xe3b64a, bits: (y, r) => strewn(6, r * .66, (x, z, i) => oval(x, y, z, .017, .0075, .014, speckle(0xe2cfa6, 0xcbb07c, .4), [0, i, 0], .5)), bite: onSpoon(speckle(0xe2cfa6, 0xcbb07c, .4)) },
  kapusta: { color: 0x4d5a2c, bits: (y, r) => strewn(40, r * .82, (x, z, i) => i % 9 ? part(new T.TorusGeometry(.009 + .003 * sin(i), .0013, 4, 10, 3.4).rotateX(PI / 2).rotateY(i * 1.3).translate(x, y + .0014 * (i % 3), z), i % 2 ? 0x3c5226 : 0x55703a) : stick(x, y + .003, z, .014, .0018, .0024, 0xdf7a2e, i)), bite: onFork((x, y, z) => merge([0, 1, 2].map(i => part(new T.TorusGeometry(.0085, .0016, 4, 10, 4).rotateX(1.2 + i * .5).rotateY(i).translate(x, y + .003 * i, z), 0x455e2c)))) },
  kabachok: { color: speckle(0xc9721d, 0xe39a3c, .35), bits: () => [], bite: onSpoon(0xc9721d) },
  lecho: { color: 0xb5300f, bits: (y, r) => strewn(16, r * .8, (x, z, i) => stick(x, y + .001, z, .021, .0045, .0075, [0xc8321a, 0xd8542a, 0xe39a34][i % 3], i * 1.4, .12 * sin(i))), bite: onFork((x, y, z) => stick(x, y, z, .009, .024, .005, 0xc8321a, .3)) },
  ogurtsy: { color: 0x7d8440, bits: (y, r) => [...strewn(7, r * .7, (x, z, i) => part(new T.CapsuleGeometry(.0105, .03, 4, 12).translate(x, y - .011 + .003 * sin(i * 3), z), speckle(i % 2 ? 0x66762b : 0x748336, 0x9aa352, .3))), ...sprig(9, r * .7, y + .003)], bite: onFork((x, y, z) => part(new T.CylinderGeometry(.0115, .0115, .011, 14).rotateX(PI / 2).translate(x, y, z), (a, b) => hypot(a - x, b - y) > .0095 ? 0x66762b : 0xb7bc78)) },
  vetchina: { color: 0xe7a79a, bits: (y, r) => [smooth(y, r * .9, speckle(0xdf8f88, 0xf3cfc2, .35), .003)], bite: onFork((x, y, z) => block(.02, .016, .007, speckle(0xdf8f88, 0xf3cfc2, .35), { soft: .002, fine: .005 }).translate(x, y, z)) },
  ikra: { color: 0xd23a12, bits: (y, r) => strewn(130, r * .93, (x, z, i) => ball(x, y + .0009 * (i % 3), z, .0031, i % 3 ? 0xe4471a : 0xf0662c, .16)), bite: onSpoon(0xd8401a, strewn(9, .011, (x, z, i) => ball(x, -.0675 - z * .4, .006 + z, .003, i % 2 ? 0xe4471a : 0xf0662c, .16))), shiny: true },
  gorchitsa: { color: 0xc99a1c, bits: () => [], bite: onSpoon(0xd0a01f) },
  hren: { color: speckle(0xefe8d2, 0xd8cda8, .35), bits: () => [], bite: onSpoon(0xf1ead6) },
  'dip-salsa': { color: 0xb8301a, bits: (y, r) => strewn(26, r * .88, (x, z, i) => block(.006, .003, .005, [0xd8452a, 0x5f9a3a, 0xe9b23c, 0xc23222][i % 4], { soft: .001, fine: .005 }).rotateY(i).translate(x, y + .0006, z)), bite: onSpoon(0xc23a20, [ball(.003, -.067, .009, .003, 0x5f9a3a)]) },
  'dip-ranch': { color: 0xf0c25a, bits: (y, r) => strewn(18, r * .85, (x, z, i) => oval(x, y + .0004, z, .0014, .0006, .0014, i % 2 ? 0x6b8f3a : 0xb8442a, undefined, .3)), bite: onSpoon(0xf2c866) },
  honey: { color: 0xe39a26, bits: () => [], bite: onSpoon(0xe8a32e), shiny: true },
  jam: { color: 0x7e1a26, bits: (y, r) => strewn(34, r * .9, (x, z, i) => ball(x, y + .001 * (i % 2), z, .0044, i % 3 ? 0x9c2230 : 0xb52e3a, .22)), bite: onSpoon(0x8e1f2b, [ball(.003, -.067, .009, .004, 0xb52e3a), ball(-.004, -.069, .004, .004, 0x9c2230)]), shiny: true },
}
export const inTins = id => id in contents

// Without its lid: the wall can be seen from both sides, and the contents
// stand a little lower each time.
export function openTin(id, { r, h, jar, metal = 0xc4c7c6 }, portions) {
  const { color, bits, bite, shiny } = contents[id], group = new T.Group(), side = jar ? [[0, .43 / .496], [.05, 1], [.85, .99], [.9, .83], [1, .8]] : [[0, 1], [1, 1]]
  const wide = y => r * reach(side, y / h), top = r * side.at(-1)[1], skin = shiny ? gloss() : plain(), glass = 0xbccac0
  const wall = level => solid([[0, 0], ...side.filter(([y]) => y * h < level).map(([y, k]) => [y * h, r * k]), [level, wide(level)], [level + .0004, wide(level)], ...side.filter(([y]) => y * h > level + .0004).map(([y, k]) => [y * h, r * k])],
    jar ? (x, y) => y <= level + 1e-5 ? typeof color === 'function' ? 0xc9721d : color : glass : metal, 40)
  const rim = () => solid(jar ? [[h - .001, top - .003], [h + .0006, top - .0015], [h - .001, top + .0004], [h - .012, top + .0002]] : [[h - .003, r * .95], [h + .0006, r * .955], [h + .0008, r * .99], [h - .003, r * 1.012]], jar ? 0xc6d0c8 : 0xdadcdb, 40)
  const height = left => jar ? h * (.12 + .7 * left / portions) : h * (.24 + .6 * left / portions)
  const show = levels(group, id + ' in', left => { const y = height(left); return [smooth(y, wide(y) - .0012, color, .0008), ...bits(y + .001, wide(y) - .002)] }, skin)
  const around = levels(group, id + ' tin', left => [wall(left > .5 ? height(left) : h * .02), rim()], gloss())
  return { group, piece: () => cutlery(id + ' fork', bite), show(left) { show(left); around(left || .4) } }
}

// The big glass bowl of salad that stands on the table all winter.
export const saladBowl = () => ({
  bowl: once('salad bowl', () => solid([[0, 0], [0, .046], [.004, .049], [.03, .083], [.062, .099], [.0635, .0975], [.032, .0805], [.008, .046], [.006, 0]], (x, y, z) => sin(24 * atan2(x, z) + 160 * y) * sin(24 * atan2(x, z) - 160 * y) > .1 ? 0xf2fafc : 0xb9d2dc, 48)),
  salad: once('salad', () => merge([
    solid(round(16, t => [.05 + .032 * cos(t * PI / 2) ** .8, .0915 * sin(t * PI / 2)]), cream, 40), solid([[.008, 0], [.008, .045], [.032, .0795], [.05, .0905]], (x, y, z) => diced[floor(9 * (1 + sin(x * 900 + y * 700 + z * 800)) / 2) % diced.length], 40),
    ...strewn(330, .092, (x, z, i, out) => salad(x, .0515 + .032 * (1 - out * out) ** .4, z, i)), ...sprig(16, .02, .0885),
  ])),
  spoon: once('salad spoon', () => merge([solid([[0, .0028], [.13, .0022], [.17, .0042], [.176, 0]], steel, 10).rotateZ(-.85).translate(.03, .078, .01), oval(.026, .074, .01, .026, .008, .019, steel, [0, 0, .5], .5)])),
})
