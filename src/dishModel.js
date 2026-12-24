import * as T from 'three'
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
const fork = food => merge([
  solid([[-.052, .0016], [-.03, .0014], [.03, .0022], [.062, .0034], [.066, 0]], steel, 8),
  part(new T.BoxGeometry(.014, .012, .0016).translate(0, -.056, 0), steel),
  ...[-1.5, -.5, .5, 1.5].map(k => part(new T.BoxGeometry(.0017, .024, .0015).translate(k * .0038, -.072, 0), steel)), ...food,
])
const spoon = food => merge([
  solid([[-.056, .0016], [-.03, .0014], [.03, .0022], [.062, .0036], [.066, 0]], steel, 8),
  part(new T.SphereGeometry(1, 16, 8, 0, 2 * PI, PI / 2, PI / 2).scale(.0145, .007, .021).rotateX(1.15).translate(0, -.072, .002), steel), ...food,
])
const onFork = make => () => fork([make(0, -.078, .002)])
const onSpoon = (color, more = []) => () => spoon([oval(0, -.071, .003, .0128, .0052, .019, color, [1.15, 0, 0], .5), ...more])

const sprig = (n, R, y) => strewn(n, R, (x, z, i) => stick(x + .004 * sin(i * 5), y, z, .0045, .0008, .0013, dill, i * 1.9))
const dollop = (x, y, z, r = .017) => [oval(x, y, z, r, r * .3, r * .86, cream, undefined, .6), oval(x + r * .2, y + r * .22, z, r * .55, r * .22, r * .45, cream, undefined, .5)]
const pat = (x, y, z) => block(.017, .006, .014, butter, { soft: .002, fine: .005 }).rotateY(.4).translate(x, y, z)

const pelmen = (x, y, z, turn, size = 1) => merge([
  part(new T.SphereGeometry(1, 12, 8).scale(.0125 * size, .0085 * size, .0105 * size).rotateY(turn).translate(x, y, z), speckle(0xf0e3c8, 0xd9b893, .3)),
  part(new T.TorusGeometry(.0125 * size, .0025 * size, 6, 14, 4.4).rotateX(PI / 2).rotateY(turn).translate(x, y - .001, z), 0xf7eed8),
])
const varenik = (x, y, z, turn, size = 1) => merge([
  part(new T.SphereGeometry(1, 14, 8, 0, 2 * PI).scale(.018 * size, .0075 * size, .0105 * size).rotateY(turn).translate(x, y, z), speckle(0xf6ecd2, 0xe8d6a8, .3)),
  part(new T.TorusGeometry(.0165 * size, .0021 * size, 6, 14, PI).rotateX(-PI / 2).rotateY(turn).translate(x, y - .001, z), 0xfaf3e0),
])
const tube = (x, y, z, turn, lean) => part(new T.CylinderGeometry(.0044, .0044, .026, 9, 1, true).rotateZ(PI / 2 + lean).rotateY(turn).translate(x, y, z), 0xf1cf77)
const wedge = (x, y, z, turn, lean, size = 1, k = 0) => block(.034 * size, .0098 * size, .0125 * size, (a, b, c) => abs(a) > .0145 * size || abs(b) > .0044 * size && abs(c) > .0052 * size ? 0xc07a24 : k % 3 ? 0xe9b548 : 0xf0c768, { soft: .0018, fine: .0062 }).rotateZ(lean).rotateY(turn).translate(x, y, z)
// A slice of a mushroom, fried until the edge is brown.
const slice = (x, y, z, turn, lean, size = 1, k = 0) => merge([
  part(new T.SphereGeometry(1, 12, 6, 0, 2 * PI, 0, PI / 2).scale(.0135 * size, .0085 * size, .0032), (a, b) => b > .0052 * size || abs(a) > .0105 * size ? [0x7a4620, 0x9a5a22, 0xb06c1f][k % 3] : 0xe3b877),
  part(new T.CylinderGeometry(.0042 * size, .0052 * size, .0115 * size, 8).scale(1, 1, .55).translate(0, -.0052 * size, 0), k % 2 ? 0xdcae6a : 0xe8c78c),
]).translate(0, .002 * size, 0).rotateX(1.42 + lean).rotateY(turn).translate(x, y, z)
const curl = (x, y, z, r, turn) => part(new T.TorusGeometry(r, .0014, 5, 16, 4.6).rotateX(PI / 2 + .2 * sin(turn * 3)).rotateY(turn).translate(x, y, z), 0xf3da92)
const pancake = (y, r, k, top) => solid([[y, 0], [y - .0004, r * .97], [y + .0012, r], ...top ? round(20, t => [y + .0026 + .0002 * t, r * .975 * (1 - t)]) : [[y + .0026, r * .97], [y + .0028, 0]]], (x, h, z) => { const s = sin(x * 260 + k) * cos(z * 230 - k * 2) + .5 * sin(x * 110 - z * 150 + k); return hypot(x, z) > r * .95 ? 0xcf9242 : s > .62 ? 0xb06a24 : s > .3 ? 0xd59a48 : 0xf1cb80 }, 72)

// Ketchup squeezed to and fro over a heap of pasta.
const ketchup = 0xb8200f
function squeezed(share) {
  const R = .047 * (.55 + .45 * share), n = Math.round(46 * share ** .7) + 6
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1) * 2 - 1, x = R * t, z = R * .8 * sin(t * 8.6) * sqrt(1 - .7 * t * t), out = hypot(x, z) / .062
    return oval(x, .0215 + .0235 * share ** .3 * max(0, 1 - out * out) + .0006 * sin(i * 7), z, .0052, .0032, .0046, i % 5 ? ketchup : 0xc93220, [0, i, 0], .25)
  })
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
const heap = (n, R, low, high, make) => share => strewn(n, R, (x, z, i, out) => ({ x, z, i, y: low + high * (1 - out * out) })).filter(({ i }) => i < Math.ceil(n * share)).map(p => make(p))
const crown = (low, high, share, out) => low + high * share ** .6 * (1 - out * out) ** .4
const spread = share => .6 + .4 * share
const mound = (color, R, low, high) => (share, top) => solid(round(14, t => [low + high * share ** .6 * cos(t * PI / 2) ** .8, R * spread(share) * sin(t * PI / 2)]), color, 40)
const soup = (color, bits, spot) => ({ pot: [color, bits], level: share => .0125 + .0135 * share, fill: (share, y, r) => [smooth(y, r, color, .0004), ...bits(share, y, r * .86), ...(share > .3 ? [...dollop(spot[0], y + .002, spot[1], .015 * share ** .3), ...sprig(12, r * .8, y + .0014)] : [])] })
const dishes = {
  'home-borsch': { ...soup(0x8f1b2c, (share, y, r) => strewn(26, r, (x, z, i) => stick(x, y + .0008, z, .015, .0022, .0026, [0x6d1122, 0xa82f35, 0xd9793a, 0xe2d3a0][i % 4], i * 1.7)), [.014, -.012]), piece: onSpoon(0x9a2233, [oval(.002, -.067, .008, .0055, .0022, .005, cream, [1.15, 0, 0], .3)]) },
  'home-shchi': { ...soup(0xc8a94e, (share, y, r) => strewn(30, r, (x, z, i) => stick(x, y + .0008, z, i % 3 ? .018 : .008, .0018, i % 3 ? .0042 : .004, [0xe07b2c, 0xdfe0a4, 0xc9d38a][i % 3], i * 2.1)), [-.016, .012]), piece: onSpoon(0xcfb45e, [stick(.001, -.066, .008, .011, .0018, .004, 0xdfe0a4, .4)]) },
  // Pike perch, potato and carrot in a clear broth.
  uha: { level: share => .0125 + .0135 * share, piece: onSpoon(0xd9b45c, [ball(.002, -.066, .008, .0046, 0xf6ead0)]),
    fill: (share, y, r) => [smooth(y, r, 0xd2a94e, .0004), ...strewn(17, r * .84, (x, z, i) => i % 3 === 0 ? oval(x, y, z, .0125, .0045, .0085, speckle(0xfaf3e4, 0xe0cdaa, .3), [0, i, 0], .4) : i % 3 === 1 ? block(.0115, .006, .0105, 0xf2d98a, { soft: .0016, fine: .006 }).rotateY(i).translate(x, y - .001, z) : solid([[-.0008, 0], [-.0008, .0062], [.0012, .006], [.0014, 0]], 0xe8842c, 12).translate(x, y, z)),
      ...strewn(22, r * .8, (x, z, i) => stick(x + .003, y + .0012, z, .0052, .0007, .0013, dill, i * 1.7)), ...strewn(13, r * .86, (x, z, i) => solid([[0, .0016 + .0012 * (i % 2)], [.0004, 0]], 0xeccb6a, 12).translate(x * .97, y + .0004, z + .003))] },
  'home-noodles': { bowl: true, level: share => .016 + .024 * share, piece: onFork((x, y, z) => merge([0, 1, 2, 3].map(i => curl(x, y + .003 * i, z, .0085 - .001 * i, i * 1.4)))),
    fill: (share, y, r) => [smooth(y - .002, r, 0xc98f36, .0004), ...strewn(Math.ceil(26 * share), r * .74, (x, z, i) => curl(x, y + .0012 * (i % 3), z, .011 + .003 * sin(i), i * 1.3)), ...strewn(10, r * .8, (x, z, i) => stick(x, y + .002, z, .004, .0012, .003, i % 2 ? 0xd9632c : dill, i))] },
  'home-pelmeni': { bowl: true, level: share => .016 + .016 * share, piece: onFork((x, y, z) => pelmen(x, y, z, .3, 1.02)),
    fill: (share, y, r) => [smooth(.0135, reach(insideBowl, .0135), 0xdcc48a), ...heap(18, r * .72, .019, .02, ({ x, y, z, i }) => pelmen(x, y, z, i * 2.2))(share), ...(share > .4 ? dollop(.004, .0475 * (.62 + .38 * share), -.006, .018) : [])] },
  'home-vareniki': { bowl: true, level: share => .016 + .016 * share, piece: onFork((x, y, z) => varenik(x, y, z, .2)),
    fill: (share, y, r) => [smooth(.0135, reach(insideBowl, .0135), 0xe9c65e), ...heap(16, r * .68, .019, .019, ({ x, y, z, i }) => varenik(x, y, z, i * 2.2))(share), ...heap(16, r * .66, .0285, .0185, ({ x, y, z, i }) => stick(x, y, z, .007, .0014, .002, 0xb5722a, i * 1.7))(share)] },
  'home-oats': { level: () => .012, piece: onSpoon(0xe6d6b4),
    fill: share => [mound(speckle(0xeadcbd, 0xcdb68b, .42), .066, .0105, .019)(share), ...(share > .5 ? [pat(.004, .0105 + .019 * share ** .6 + .001, .004), smooth(.0288 * share ** .3, .014, 0xf3cf62, .0004)] : [])] },
  'home-buckwheat': { level: () => .012, piece: onSpoon(speckle(0x80532f, 0x4e2f1a, .5)),
    fill: share => [mound(0x55341d, .064, .0105, .025)(share), ...strewn(Math.ceil(230 * share), .0635 * spread(share), (x, z, i, out) => oval(x, crown(.0105, .025, share, out), z, .0029, .0023, .0037, [0xa06c40, 0x5c3820, 0x855530, 0x6d4526][i % 4], [0, i, 0], .16)), ...(share > .5 ? [pat(.002, .0365 * share ** .5, .002)] : [])] },
  'home-rice': { level: () => .012, piece: onSpoon(0xf6f0e0),
    fill: share => [mound(0xe3d9bf, .066, .0105, .02)(share), ...strewn(Math.ceil(250 * share), .0655 * spread(share), (x, z, i, out) => oval(x, crown(.0105, .02, share, out), z, .0017, .0014, .0039, i % 3 ? 0xfdfaf0 : 0xf0e8d4, [0, i, 0], .16)), ...(share > .5 ? [pat(-.003, .0315 * share ** .5, .003)] : [])] },
  'home-semolina': { level: share => .013 + .009 * share, piece: onSpoon(0xfbf3df, [oval(.002, -.067, .008, .006, .0024, .005, 0x8e1f2b, [1.15, 0, 0], .3)]),
    fill: (share, y, r) => [smooth(y, r, 0xfaf1db, .002), ...(share > .3 ? [oval(.004, y + .003, 0, .02 * share ** .4, .0045, .017 * share ** .4, 0x8e1f2b, undefined, .6), ...strewn(9, .015, (x, z) => ball(x + .004, y + .006, z, .0036, 0xa82433))] : [])] },
  'home-pasta': { level: () => .012, piece: onFork((x, y, z) => merge([tube(x, y, z, .2, .1), tube(x, y + .008, z, -.4, -.1), oval(x + .002, y + .009, z + .004, .0075, .0036, .006, ketchup, [.3, 0, .2], .4)])),
    fill: share => [...heap(42, .062, .0145, .023, ({ x, y, z, i }) => tube(x, y, z, i * 2.3, .25 * sin(i * 1.9)))(share), ...squeezed(share)] },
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
    fill: share => [...heap(34, .06, .0145, .025, ({ x, y, z, i }) => wedge(x, y, z, i * 2.3, .2 * sin(i * 1.9), 1, i))(share), ...heap(16, .05, .0215, .025, ({ x, y, z, i }) => stick(x, y, z, .009, .0012, .0022, i % 3 ? dill : 0xd9b27a, i * 1.7))(share)] },
  'home-mushrooms': { level: () => .012, piece: onFork((x, y, z) => slice(x, y, z, .2, -.7, .95, 1)),
    fill: share => [...heap(46, .058, .0185, .021, ({ x, y, z, i }) => slice(x, y, z, i * 2.3, .22 * sin(i * 1.9), 1.1 + .2 * sin(i), i))(share), ...heap(18, .05, .024, .0215, ({ x, y, z, i }) => i % 3 ? stick(x, y, z, .009, .0012, .0022, dill, i * 1.7) : curl(x, y, z, .008, i))(share),
      ...(share > .4 ? dollop(.006, .013 + .024 * share ** .6, -.006, .017) : [])] },
  'home-pancakes': { level: () => .012, piece: onFork((x, y, z) => part(new T.CylinderGeometry(.021, .021, .0075, 12, 1, false, 0, 1).rotateX(1.3).translate(x - .008, y, z), 0xe3ae55)),
    fill: share => { const n = Math.round(5 * share); return [...Array.from({ length: 2 * n }, (_, i) => pancake(.0125 + i * .0031, .068 - .0016 * (i * 7 % 3), i * 2.3, i === 2 * n - 1).translate(.0016 * sin(i * 5), 0, .0016 * cos(i * 3))), ...(n > 1 ? [pat(.004, .0135 + 2 * n * .0031 + .002, -.003)] : [])] } },
}

// A deep plate with a cobalt rim, and a bowl with little red flowers.
const outsidePlate = [[0, 0], [0, .046], [.004, .05], [.026, .07], [.031, .0985], [.0325, .0995], [.0335, .0985]]
const insidePlate = [[.0075, .046], [.0265, .0675], [.03, .072]]
const outsideBowl = [[0, 0], [0, .031], [.006, .034], [.022, .061], [.054, .0775], [.0555, .0765]]
const insideBowl = [[.0095, .03], [.023, .058], [.0545, .0755]]
const china = 0xf8f5ed, cobalt = 0x2d5796, red = 0xb63a34
// Paint ends sharply where two rings of points lie close together.
const between = ([a, r], [b, q], ...at) => [[a, r], ...at.flatMap(s => [s - .0002, s + .0002]).sort((m, n) => (q - r) * (m - n)).map(s => [a + (b - a) * (s - r) / (q - r), s]), [b, q]]
const platter = () => solid([...outsidePlate, ...between([.0325, .0975], [.0275, .0685], .0955, .0885, .0868), [.0085, .046], [.007, 0]],
  (x, y, z) => { const r = hypot(x, z); return r > .0955 || r > .0868 && r < .0885 && y > .02 ? cobalt : china }, 56)
const flowered = () => solid([...outsideBowl.slice(0, 3), ...between([.022, .061], [.054, .0775], .0735, .0705, .0692), ...between([.0555, .0765], [.0235, .058], .0752, .0715, .0704), [.0095, .031], [.0085, 0]],
  (x, y, z) => { const r = hypot(x, z), out = y < .0225 + (r - .061) * 1.94 + .0012; return r > (out ? .0735 : .0752) ? red : r > (out ? .0692 : .0704) && r < (out ? .0705 : .0715) ? 0xd9a53a : china }, 48)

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
  'home-pancakes': () => [pancake(.0035, .099, 1.7, true)],
  'home-mushrooms': () => strewn(34, .084, (x, z, i) => slice(x, .0085 + .007 * (i % 2), z, i * 2.3, .3 * sin(i * 1.9), 1.15, i)),
  'home-potatoes': () => strewn(30, .084, (x, z, i) => wedge(x, .0085 + .008 * (i % 2), z, i * 2.3, .15 * sin(i * 1.9), 1, i)),
}
export function cooking(id) {
  const y = .074, [color, bits = () => []] = boiling[id] ?? []
  return { food: once(id + ' cooking', () => merge(frying[id]?.() ?? [smooth(y, .0735, color), ...bits(1, y + .001, .064)])), height: frying[id] ? .02 : y }
}

let crockery = {}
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
  inner.add(new T.Mesh(crockery[!!bowl] ??= bowl ? flowered() : platter(), gloss()))
  const show = levels(inner, id, left => fill(left / portions, level(left / portions), reach(inside, level(left / portions))), plain())
  return { group, hold: ['plate'], lips: new T.Vector3((bowl ? .028 : .03) - r - .012, bowl ? .055 : .062, 0), piece: () => cutlery(id + ' fork', piece), show }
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
