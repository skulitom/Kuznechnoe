import * as T from 'three'
import { seasonings } from './marketRange.js'
import { block, merge, part, round, speckle } from './foodParts.js'

// A piece from a packet, between two fingers. Reuse the same small mesh
// for all the pieces in the open pack and for any given to the cat.
const { PI, abs, cos, hypot, max, min, sign, sin } = Math
const grain = (x, y, z = 0) => sin(3.7 * x + 7.3 * y + z) * cos(5.7 * y - x + 3 * z)
const both = half => [...half.map(([h, r]) => [-h, r]).reverse(), ...half]

// Rings in millimetres. Bends, fluting and local colour are baked into
// shared vertices so that even the twisted paper ends cost no extra draws.
function rings(sides, profile, shape) {
  const positions = [], colors = [], uv = [], indices = [], tint = new T.Color()
  profile.forEach(([h, r], j) => {
    for (let i = 0; i < sides; i++) {
      const [x, y, z, color, shade = 1] = shape(h, r, 2 * PI * i / sides)
      positions.push(x * .001, y * .001, z * .001)
      tint.set(color).multiplyScalar(shade)
      colors.push(tint.r, tint.g, tint.b)
      uv.push(i / sides, j / (profile.length - 1))
      if (!j) continue
      const p = j * sides + i, q = j * sides + (i + 1) % sides
      indices.push(p - sides, q - sides, p, p, q - sides, q)
    }
  })
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

const cream = 0xf6efdb, gilt = 0xf5c554
export const wrappers = {
  mishka: [0x326da1, cream], shapochka: [0xb8322c, cream], belochka: [0x387a42, 0xede0b8],
  karakum: [0xd8a03a, 0x7a3a22], korovka: [0xf0cf5a, cream, 0xa34a29], klyuchik: [0xe0ad38, 0xa8382c, cream],
  barbaris: [0xc22f3c, 0xf3c9c4, 0x467441], sever: [0x1f4f9a, 0xeaf4fb, 0x81b3d2],
  lastochka: [0x17315f, 0xf7d24a, cream], burevestnik: [0x1b6a8c, 0xf3ead0], shkolnye: [0x8a2a1c, 0xf0c95a, cream],
  trufel: [0x5a2f78, 0xe9c65c, cream], grilyazh: [0x9a3a1c, 0xe9c65c, 0xf8e6bc],
  gusi: [0xfaf1da, 0xef8a1f, 0xb6301c], rakovye: [0xe8503a, 0xfdf4ee, 0xbe2618], kiskis: [0xf2c62c, 0xc8281f, cream],
}
function wrapped(id, [ink, paper, trim = gilt], shelf = false) {
  const drop = ['barbaris', 'gusi', 'rakovye', 'trufel'].includes(id)
  const half = [[3, 8.6], [8, 8.5], [10, 8.5], [11.2, 8.5], [12, 8.5], [15, 8.3],
    [17.5, 6.7], [19.5, 2.6], [21, 2.1], [23, 4.1], [27, 6.8], [32, 9.6]]
  // Keep the stripe, pinched waist and splayed ends in a full tray.
  const profile = shelf ? [half[1], half[2], half[5], half[8], half[11]] : half
  const paperWrap = rings(shelf ? 6 : 12, both(profile), (h, r, a) => {
    const d = abs(h), end = d > 18, fold = cos((shelf ? 3 : 6) * a), twist = a + sign(h) * min(1.32, max(0, d - 16) * .16)
    const wrinkle = grain(h, a), lip = d > 30 ? .6 * wrinkle : 0
    const edge = v => end || drop ? v : sign(v) * abs(v) ** .58
    const radius = r * (end ? 1 + .19 * fold : drop ? 1.09 - .002 * d * d : 1) * (1 + .025 * wrinkle)
    const band = d === 10 || d === 11.2 || d === 21
    const color = band ? trim : end ? paper : ink
    return [edge(sin(twist)) * radius, h + lip, edge(cos(twist)) * radius * (end ? .91 : .84),
      color, 1 + .08 * wrinkle + (end ? .26 * fold : 0)]
  }).rotateZ(-PI / 2)
  if (shelf) return paperWrap
  // Small stamped rosette on either face of the band.
  const seal = rings(10, [[6.45, 5.2], [7.53, 4.8], [7.58, .01]], (h, r, a) => {
    const d = r * (1 + .18 * cos(5 * a))
    return [d * sin(a), h * (drop ? 1.09 : 1), .8 * d * cos(a), r < 1 ? ink : trim]
  }).rotateX(PI / 2)
  return merge([paperWrap, seal, seal.clone().rotateY(PI)])
}

// The pressed rim is scalloped. The top has a raised ring round a rosette.
// The double-stuffed biscuits get a thicker layer of cream between the halves.
function biscuit(r, h, color, filling = 0) {
  const disc = rings(36, [[-.5, .01], [-.5, .92], [-.32, 1], [.28, 1], [.48, .95], [.5, .87],
    [.33, .82], [.36, .7], [.5, .53], [.33, .32], [.48, .01]], (y, u, a) => {
    const rib = cos(18 * a), flower = cos(6 * a)
    const radius = r * u * (1 + (u > .88 ? .024 * rib : u < .7 ? .22 * flower : 0))
    const relief = y > 0 && u === .53 ? .13 * flower : 0
    return [sin(a) * radius, h * (y + relief), cos(a) * radius, color,
      (u === .82 || u === .32 ? .64 : 1) + (u > .88 ? .15 * rib : .075 * grain(a, u))]
  })
  if (!filling) return disc
  const half = (filling + h) * .0005
  return merge([disc.clone().rotateX(PI).translate(0, -half, 0), disc.translate(0, half, 0),
    rings(20, [[-.51, .88], [-.35, .91], [.35, .9], [.51, .88]], (v, u, a) =>
      [r * sin(a) * u, filling * v, r * cos(a) * u, 0xfff8e7, 1 + .04 * sin(5 * a)])])
}

// Thin chocolate glaze settles into the seam between the sponge layers.
function pie(color) {
  return rings(24, both([[1, 30.5], [3, 31.6], [8, 32], [11, 31.4], [13, 29.8], [14.4, 26], [14.8, 16], [15, .01]]),
    (h, r, a) => {
      const ripple = sin(7 * a + h / 9) * r / 32, seam = abs(h) === 1
      return [(r + .24 * ripple) * sin(a), h + .5 * ripple * r / 32, (r + .24 * ripple) * cos(a), color,
        (seam ? .6 : 1) + .09 * ripple + .055 * grain(r, a)]
    })
}

function shortbread(milk) {
  const w = .05, h = milk ? .036 : .034
  const border = (x, y) => max(abs(x) / w, abs(y) / h)
  const slab = block(w, h, .007, (x, y) => border(x, y) > .44 ? 0xbf7a32 : milk ? 0xe9bd73 : 0xdfaa58,
    { soft: .0024, fine: .003, relief: (x, y) => border(x, y) > .38 && border(x, y) < .44 ? .00085 : 0 })
  const holes = []
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    if (!milk && (i + j) % 2) continue
    const step = milk ? .0075 : .0062
    holes.push(part(new T.CircleGeometry(.00116, 8).translate(i * step, j * step, .00353), 0x915321))
  }
  if (!milk) holes.push(part(new T.TorusGeometry(.0106, .00084, 5, 22).scale(1.49, 1, 1).translate(0, 0, .0035), 0xf0c073))
  return merge([slab, ...holes])
}

function wafer(artek) {
  const w = artek ? 60 : 62, g = new T.BoxGeometry(w, 26, 13, 16, 8, 8), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (abs(z) > 6 && abs(x) < w / 2 && abs(y) < 13 && Math.round(x * 16 / w + y * 8 / 26) % 2) p.setZ(i, z * .87)
  }
  // Alternate the diagonals of the two wide faces to raise a diamond grid.
  const cells = g.index.array
  for (let i = cells.length - 2 * 16 * 8 * 6; i < cells.length; i += 6) {
    const a = cells[i], b = cells[i + 1], c = cells[i + 4], d = cells[i + 2]
    if (abs(p.getZ(a)) > 6 && abs(p.getZ(c)) > 6) cells.set([a, b, c, a, c, d], i)
  }
  g.computeVertexNormals()
  return part(g, (x, y, z) => {
    const level = abs(z)
    if (level > 6) return 0xecc17c
    if (level > 5) return 0xbf833d
    return Math.round(level / 1.625) % 2 ? artek ? 0xb37238 : 0x69351f : 0xefd196
  }).scale(.001, .001, .001)
}

function kurabye(shelf = false) {
  const biscuit = rings(shelf ? 12 : 36, [[-5, .01], [-5, 14], [-4, 17], [-1, 18.2], [2, 17.6], [4.8, 13], [5.3, 9], [3.5, 6], [3, .01]],
    (h, r, a) => {
      const flutes = cos(6 * a) + .45 * cos(12 * a), u = r * (1 + .12 * flutes)
      return [u * sin(a), h + .83 * flutes * r / 18, u * cos(a), h < -2 ? 0xbd7530 : 0xe2aa58, 1 + .22 * flutes]
    })
  const jam = rings(shelf ? 7 : 14, [[3, 6.1], [4.7, 6.4], [6.6, 5], [7.2, 2.5], [7.5, .01]],
    (h, r, a) => [r * sin(a), h, r * cos(a), h < 5 ? 0x841c0b : 0xc62d16, 1 + .28 * sin(a + h)])
  return merge([biscuit, jam]).rotateX(PI / 2)
}

function oat(shelf = false) {
  return rings(shelf ? 10 : 24, [[-3.6, .01], [-3.5, 21], [-2.4, 23], [.4, 24], [2.5, 22], [4.5, 17], [5.1, 11], [5.3, 6], [5.4, .01]],
    (h, r, a) => {
      const fleck = grain(h, a, r), radius = r * (1 + .027 * fleck)
      return [radius * sin(a), h + .7 * fleck * r / 24, radius * cos(a),
        h < 0 ? 0x965123 : fleck > .59 ? 0xf1d390 : fleck < -.52 ? 0x81431f : 0xbf803e]
    }).rotateX(PI / 2)
}

// Two halves of whipped fruit puree, piped in spirals and joined base to base.
function zefir(shelf = false) {
  const profile = [[0, 19], [1.2, 20], [4, 19.7], [8, 17.6], [12, 14.2], [15, 10], [17, 6.3], [18, 3], [19, .01]]
  const ringsAlong = shelf ? profile.filter((_, i) => i % 2 === 0) : profile
  return merge([-1, 1].map(side => rings(shelf ? 20 : 30, ringsAlong,
    (h, r, a) => {
      const fold = cos(10 * a), u = r * (1 + .062 * fold), turn = a + h * .044
      return [u * sin(turn) + 2 * (h / 19) ** 4, h, .87 * u * cos(turn), side > 0 ? 0xfff8f2 : 0xf3adbc, .91 + .12 * fold]
    }).rotateX(side * PI / 2)))
}

function lemonSlice() {
  // Sugar on the rind and a pale web dividing the jelly into six wedges.
  const g = rings(26, both([[3.4, 21], [4.5, 20], [4.5, 18.5], [4.5, 17.1], [4.5, 3], [4.5, .01]]),
    (h, r, a) => {
      const k = Math.round(26 * a / (2 * PI)), t = min(24, k) * PI / 24
      const color = r >= 20 ? 0xe6a51e : r > 18 || r < 1 || !(k % 4) ? 0xffedac : 0xf6ca35
      return [r * sin(t), h, k === 25 ? 0 : r * cos(t), color, 1 + .06 * grain(r, a, h)]
    })
  return g.rotateX(PI / 2)
}

function chip([base, herb] = seasonings.classic) {
  return rings(20, both([[.44, 1], [.81, .92], [.86, .68], [.75, .4], [.84, .0001]]), (h, r, a) => {
    const wave = sin(3 * a) + .6 * cos(5 * a), n = grain(h, r, a)
    const u = r * (1 + .043 * wave), x = 24 * sin(a) * u, z = 17 * cos(a) * u
    const bend = .0077 * x * x - .009 * z * z + .42 * wave * r * r
    return [x, bend + h + .41 * r * n, z, r === 1 ? 0xc67c28 : n > .6 ? herb : base, 1 + .17 * n]
  })
}

function crouton(id) {
  const garlic = id === 'garlic' || id === '2', rye = id === 'korochki' || id === 'toast'
  const fleck = garlic ? 0xeec87f : id === '4' ? 0x67672e : id === '3' ? 0xe78a1f : 0x673718
  return block(.026, .012, .012, (x, y, z) => {
    const n = grain(x * 1000, y * 1000, z * 1000)
    if (n > .48) return fleck
    return y < -.004 || n < -.62 ? 0x643212 : rye ? 0x935022 : 0xc1813e
  }, { soft: .0016, fine: .0035, relief: (x, y) => .0006 * abs(grain(x * 1000, y * 1000)) })
}

function puff(long) {
  const outline = long ? [[5, 7.5], [12, 7.4], [18, 7.3], [21, 6.3], [24, 4], [25, .01]]
    : [[1, 11.4], [5, 10.3], [8, 8], [10, 5.8], [11, 3], [11.3, .01]]
  return rings(14, both(outline), (h, r, a) => {
    const n = grain(h, r, a), d = r * (1 + .108 * n)
    return [d * sin(a) + (long ? 2 * cos(h / 12) : 0), h + r * .08 * n, d * cos(a), long ? 0xf4d265 : 0xf59d24, 1 + .41 * n]
  })
}

function seeds() {
  return merge([-1, 0, 1].map(i => rings(10, [[-6.8, .01], [-6.1, 2.2], [-4, 3.35], [-1, 3.6], [3, 2.3], [6.3, .72], [6.8, .01]],
    (h, r, a) => [r * sin(a) + .36 * (h / 7) ** 2, h, .61 * r * cos(a),
      h > 6 || abs(sin(a)) > .92 ? 0x8c8171 : 0x252223, 1 + .45 * cos(5 * a)])
    .rotateY(.64 * i).rotateZ(.6 * i).translate(.008 * i, .002 * i, .003 * i)))
}

function peanuts() {
  return rings(14, both([[.4, 4.9], [3.5, 5.9], [6, 6.6], [9, 6.1], [12.4, 3.8], [13.3, .01]]), (h, r, a) => {
    const seam = abs(sin(a)) < .13, groove = seam ? .77 : 1
    return [r * sin(a) + .8 * sin(h / 5), h, groove * r * cos(a),
      seam ? 0xad6b2e : h > 1 ? 0xe5b467 : 0xd89e50, 1 + .12 * grain(a, h)]
  })
}

function pistachio() {
  // Left and right shell flaring apart at the tip, green kernel in the slit.
  const shell = [-1, 1].map(s => rings(12, [[-9.8, .01], [-8, .52], [-5, .85], [0, 1], [5, .89], [8.2, .57], [9.8, .01]],
    (h, r, a) => {
      const inner = s * sin(a) < 0
      return [s * (.43 + 2.5 * r + .095 * h) + (inner ? 2 : 3.8) * sin(a) * r,
        h, 6.6 * r * cos(a), inner ? 0x987142 : 0xe5cca1, 1 + .11 * grain(a, h)]
    }))
  const nut = rings(10, [[-8, .01], [-5, 4.7], [0, 5.6], [6, 4.1], [8, .01]],
    (h, r, a) => [r * sin(a) * .85, h, r * cos(a) + 1.2, h < -1 ? 0x986052 : 0x97a439])
  return merge([...shell, nut])
}

// Dry instant noodles snapped off in a piece. One continuous strand in
// each row, with the cut ends and the folds at slightly different depths.
function noodles() {
  // A broken quarter of a pressed cake. Keep the ripples mostly parallel,
  // with darker strands tucked behind the ridges.
  return merge([-2, -1, 0, 1, 2, 3].map(i => {
    const points = round(24, t => new T.Vector3(.044 * (t - .5) + .00085 * sin(11 * PI * t + i),
      .00265 * (i - .5) + .0031 * sin(8 * PI * t + .15 * i) + .00065 * cos(13 * PI * t + i),
      .0011 * cos(7 * PI * t + i) + .0014 * cos(PI * i)))
    return part(new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .00133, 4),
      (x, y, z) => z < -.001 ? 0xca9034 : z < .0007 ? 0xeab64a : 0xffdf85)
  }))
}

// Three strands of smoked string cheese, braided over and under.
function braid() {
  return merge([0, 1, 2].map(i => {
    const path = round(17, t => {
      const a = 4 * PI * t + i * 2 * PI / 3
      return new T.Vector3(.0026 * cos(a), .062 * (t - .5), .00155 * sin(2 * a))
    })
    return part(new T.TubeGeometry(new T.CatmullRomCurve3(path), 20, .00169, 6),
      (x, y, z) => abs(x) > .003 ? 0xaa5822 : i ? 0xdda45a : 0xefbd72)
  }))
}

function straws(kind) {
  const bread = kind === 'solomka', squid = kind === 'kalmar'
  const half = bread ? 45 : 23, r = bread ? 2.1 : squid ? 2.3 : 1.6
  const profile = both([[.24, 1], [.61, 1], [.93, 1], [1, bread ? .62 : .89], [1, .01]])
  return merge([-1, 0, 1].map(i => {
    const g = rings(bread ? 7 : 5, profile, (t, u, a) => {
      const n = grain(t, a, i), d = r * u * (1 + .13 * n)
      const light = squid ? 0xf2dfae : bread ? 0xd9923d : 0xf1c55f
      return [d * sin(a) + (squid ? 1.7 : .71) * sin(3 * t + i), t * half + .35 * n, d * cos(a) * (squid ? .6 : 1),
        abs(t) === 1 ? squid ? 0xddad63 : 0xb5722f : light, 1 + .2 * n]
    }).rotateZ(i * (bread ? .1 : .22)).translate(i * (bread ? .005 : .004), 0, i * (bread || squid ? .002 : .003))
    return squid ? g.rotateZ(PI / 2) : g
  }))
}

function sausage() {
  return rings(14, both([[14, 9.5], [30, 9.4], [34, 8.8], [37, 7.4], [39, 5.2], [40.5, 2.1], [39.6, .01]]),
    (h, r, a) => {
      const tip = abs(h) > 37, d = r * (tip ? 1 + .11 * cos(7 * a) : 1)
      return [sin(a) * d + 1.2 * cos(h / 15), h, cos(a) * d, tip ? 0xb96654 : 0xdf8c76, 1 + .085 * sin(5 * a + .08 * h)]
    }).rotateZ(PI / 2)
}

function crabStick() {
  return rings(18, both([[26, 8.5], [32, 8.4], [33, 8], [33, 6], [33, 5], [33, 3], [33, .01]]), (h, r, a) => {
    const rim = sin(a + .002 * h) > .14 && r >= 8
    return [r * sin(a), h, r * cos(a), rim ? 0xe4593c : r === 5 ? 0xd8bca7 : 0xfff4e8, 1 + .11 * cos(9 * a)]
  })
}

function fillet(smoked) {
  const w = smoked ? 13 : 12, thick = smoked ? 7.5 : 6.25
  return rings(18, both([[.09, 1], [.27, 1], [.44, 1], [.61, 1], [.78, 1], [.97, .94], [1, .72], [1, .36], [1, .01]]),
    (t, r, a) => {
      const u = sin(a), v = cos(a), skin = u < .1 && r > .9
      const flesh = smoked ? 0xe2b788 : 0xc78c78, back = smoked ? sin(a * 3 + 15 * t) > .05 ? 0x524638 : 0xad793c : 0x768991
      const seam = r === .72 || cos(15 * t + 2 * v) > .73
      return [thick * r * u, 15 * t + .53 * r * sin(3 * a), w * r * v, skin ? back : seam ? 0xe9c7a4 : flesh, 1 + .12 * grain(a, t)]
    }).rotateZ(PI / 2)
}

function bagel(shelf = false) {
  const g = new T.TorusGeometry(14.5, 5.8, shelf ? 5 : 9, shelf ? 12 : 24), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    p.setXYZ(i, x, y * .96 + .42 * sin(x / 5), max(-4.9, z + .27 * sin(y / 4)))
  }
  g.computeVertexNormals()
  return part(g, (x, y, z) => z < -4 ? 0xe4b76a : hypot(x, y) < 12 ? 0xbe7133 :
    grain(x, y, z) > .4 ? 0xe7ac4d : 0xcf8736).scale(.001, .001, .001)
}

function cuts(fat) {
  const w = fat ? 24 : 13
  const g = new T.BoxGeometry(52, fat ? 4.5 : 2.8, w, 9, 1, 12), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const ripple = cos(z * .63 + x * .17)
    p.setXYZ(i, x + .76 * ripple, y + .42 * ripple + .0019 * x * x, z + .53 * sin(.23 * x + z * .18))
  }
  g.computeVertexNormals()
  return part(g, (x, y, z) => {
    if (fat) return z < -10 ? 0xc69353 : abs(z - 2 * sin(.12 * x)) < 1.5 ? 0xe79f90 : 0xf9eadb
    return abs(z) > 5.2 ? 0xaa6417 : abs(z) < 1 ? 0xefc64a : sin(z * 3 + x * .24) > .5 ? 0xb06b2c : 0xdd993d
  }).scale(.001, .001, .001)
}

function drops() {
  return merge([[0xca2d22, -9, 0], [0xefa41e, 8, 4], [0x70ac36, 0, -8]].map(([color, x, y], i) =>
    rings(12, both([[.45, 8.3], [1, 7.9], [3.6, 6.8], [5.4, 4], [5.7, .01]]),
      (h, r, a) => [r * sin(a), h, .8 * r * cos(a), color, abs(h) === .45 ? .65 : 1 + .17 * cos(4 * a)])
      .rotateX(PI / 2).rotateZ(i * .65).translate(x * .001, y * .001, i * .001)))
}

const snacks = {
  sushki: bagel, zefir, limon: lemonSlice, kurabye, ovsyanoe: oat, monpanse: drops,
  ptichka: () => block(.034, .017, .017, speckle(0x522711, 0x30160c), {
    soft: .0028, fine: .0038, relief: (x, y) => .00042 * sin(650 * x + 240 * y),
  }),
  pastila: () => merge([-1, 1].map(s => block(.017, .044, .0104,
    speckle(s < 0 ? 0xfff6f0 : 0xf6b8c8, 0xfff9ed, .42), { soft: .0023, fine: .004 }).translate(0, 0, s * .0052))),
  pie: () => pie(0x542916), banana: () => pie(0xe6b74c), cocoa: () => pie(0x33180f),
  oreo: () => biscuit(21.5, 4.4, 0x301914, 3.85), oreoMilk: () => biscuit(21.5, 4.4, 0x301914, 8.4),
  jubilee: () => shortbread(false), vanilla: () => shortbread(true),
  tea: () => biscuit(25.5, 8.4, 0xe3a85d), chocolate: () => biscuit(26.4, 10.8, 0x60311e),
  artek: () => wafer(true), wafers: () => wafer(false),
  askorbinka: () => rings(24, both([[1.1, 5.8], [1.55, 5.3], [1.66, 4.8], [1.7, .01]]),
    (h, r, a) => [r * sin(a), h, r * cos(a), r > 5.5 ? 0xe3d4ac : 0xfff9e7]).rotateX(PI / 2),
  rafinad: () => block(.021, .012, .012, speckle(0xfffefa, 0xcac6c3, .41), { soft: .0012, fine: .003 }),
  semechki: seeds, fistashki: pistachio, peanuts, arahis: peanuts,
  palochki: () => puff(true), cheesePuff: () => puff(false),
  solomka: () => straws('solomka'), kartofel: () => straws('kartofel'), kalmar: () => straws('kalmar'),
  doshirak: noodles, kurochka: noodles, rollton: noodles, bigbon: noodles,
  kosichka: braid, sosiski: sausage, krab: crabStick, salo: () => cuts(true), polosatik: () => cuts(false),
  seld: () => fillet(false), skumbria: () => fillet(true),
}

// In the bag a biscuit faces the shopper. On a tray it lies flat, jam up.
const trays = new Map()
export function trayPiece(id) {
  if (!trays.has(id)) {
    const g = wrappers[id] ? wrapped(id, wrappers[id], true) : snacks[id](true)
    trays.set(id, g.rotateX(-PI / 2))
  }
  return trays.get(id)
}

const made = new Map()
export function piece(id) {
  const key = id.split('-').at(-1), make = snacks[key], cache = make ?? id
  if (!made.has(cache)) {
    const geometry = make ? make() : wrappers[key] ? wrapped(key, wrappers[key])
      : id.startsWith('chips-') || id === 'snack-0' ? chip(seasonings[key]) : crouton(key)
    made.set(cache, geometry)
  }
  return made.get(cache)
}
