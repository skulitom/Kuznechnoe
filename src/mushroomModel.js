import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { late } from './liquid.js'
import { ripe } from './foragePlan.js'
import { mushroomIds } from './mushroomPlan.js'

// Mushrooms as they stand in the moss, in metres, with the ground at zero.
const { sin, cos, PI, max, min, abs, floor } = Math
const dice = n => {
  const v = sin(n * 127.1 + 3.7) * 43758.5453
  return v - floor(v)
}
const swatch = new T.Color(), other = new T.Color()


// A single set of tiles for picked mushrooms. The long side of each
// strip runs round the stalk or the rim. All patterns meet at the seam.
const gills = new Set(['muhomor', 'syroezhka', 'ryzhik', 'openok', 'lisichka'])
function mushroomSkin() {
  const w = 512, h = 256, data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = 2 * PI * x / w, t = (y % 64) / 64, i = y * w + x
    const noise = dice(i + 1), grain = dice(floor(x / 3) + w * floor(y / 2))
    let shade, earth = 0
    if (y < 64) {
      // Soft, irregular blooms in the cap skin with little weathered spots.
      const bloom = sin(9 * a + 23 * t + 2 * sin(6 * a - 15 * t)) * cos(16 * a - 21 * t)
      shade = 232 + 18 * bloom + 20 * (noise - .5) + 17 * (grain - .5)
      if (grain > .976) shade *= .67 + noise * .19
    } else if (y < 128) {
      // Interleaved long and short gills.
      const arc = 38 * a + .52 * sin(6 * a + t * 4) + .28 * sin(17 * a - t * 2)
      const short = min(1, max(0, 3 * t - .8 + .6 * sin(11 * a)))
      shade = 241 - 122 * max(0, cos(arc)) ** 3 - short * 96 * max(0, -cos(arc)) ** 3
    } else if (y < 192) {
      // The sponge under a bolete.
      shade = 232 + noise * 23 - (grain > .63 ? 76 : 15) * noise
    } else {
      const fibre = sin(54 * a + 2 * sin(6 * t + 6 * a)) + .7 * sin(90 * a - 3 * t)
      shade = 223 + fibre * 16 + noise * 21
      // Birch and aspen boletes have dark, broken scales on a pale stem.
      if (x < w / 2 && grain > .87) shade *= .15 + .32 * noise
      earth = min(1, max(0, 1.15 - t * 6 + .38 * sin(6 * a) + .8 * (grain - .5)))
      shade *= 1 - earth * (.5 + .39 * noise)
    }
    data[4 * i] = min(255, shade)
    data[4 * i + 1] = min(255, shade * (1 - .46 * earth))
    data[4 * i + 2] = min(255, shade * (1 - .77 * earth))
    data[4 * i + 3] = 255
  }
  const map = new T.DataTexture(data, w, h)
  map.wrapS = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// Unwrap after smoothing so the texture seam and the underside of the rim
// don't change the normals. The forest and basket keep the plain indexed mesh.
function picked(g, id, surface, sides, rows) {
  const stem = surface === 'stem' || id === 'lisichka'
  if (stem) {
    // The end normally buried in the moss is exposed in the hand.
    const indices = Array.from(g.index.array)
    for (let j = 1; j < sides - 1; j++) indices.push(0, j, j + 1)
    g.setIndex(indices)
  }
  const trumpet = id === 'lisichka', scales = id === 'osinovik' || id === 'berezovik'
  const foot = trumpet ? .18 : 0, lip = trumpet ? .51 : .24
  const out = g.toNonIndexed(), uv = new T.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)
  for (let row = 0; row < rows; row++) {
    const t = (row + .5) / rows, stalk = surface === 'stem' || t < foot
    const below = !stalk && (surface === 'veil' || t < lip)
    const strip = stalk ? 3 : !below ? 0 : gills.has(id) ? 1 : 2
    const low = stalk || surface === 'veil' ? 0 : below ? foot : lip
    const high = stalk ? foot || 1 : below && surface !== 'veil' ? lip : 1
    for (let j = 0; j < sides; j++) for (let k = 0; k < 6; k++) {
      const i = (row * sides + j) * 6 + k, vertex = g.index.getX(i)
      const v = min(1, max(0, (floor(vertex / sides) / rows - low) / (high - low)))
      const u = (j + (k === 2 || k >= 4 ? 1 : 0)) / sides
      uv.setXY(i, stalk ? u * .49 + (scales ? .005 : .505) : u, (strip * 64 + 2 + 60 * v) / 256)
    }
  }
  if (stem) for (let i = rows * sides * 6; i < uv.count; i++) {
    const p = out.attributes.position
    uv.setXY(i, .41 + p.getX(i) * 3, .61 + p.getZ(i) * 3)
    out.attributes.normal.setXYZ(i, 0, -1, 0)
    swatch.set(0x62391f).multiplyScalar(.82 + .46 * dice(g.index.getX(i))).toArray(out.attributes.color.array, 3 * i)
  }
  out.setAttribute('uv', uv)
  return out
}

// Turned from a curve through [radius, height, colour]. `wave` bends the rim
// and `paint` adds flecks. Points close together keep a colour edge sharp.
function turned(points, { sides = 18, fine = 3, wave, paint, lean = 0, held, surface = 'veil' } = {}) {
  const curve = new T.SplineCurve(points.map(([r, y]) => new T.Vector2(r, y))), rows = (points.length - 1) * fine, place = [], colour = [], index = []
  // Varying the height around the rim must not split the pole into a slit.
  const cap = held && surface === 'cap'
  const apex = cap && wave ? max(...Array.from({ length: sides }, (_, j) => wave(j * 2 * PI / sides, 1)[1])) : 0
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, at = t * (points.length - 1), k = min(points.length - 2, floor(at)), p = curve.getPoint(t)
    for (let j = 0; j < sides; j++) {
      const a = 2 * PI * j / sides, [grow, lift] = wave?.(a, t) ?? [1, 0], r = max(0, p.x) * grow
      const y = p.y + (cap ? lift * min(1, t * 9) + max(0, (t - .74) / .26) * (apex - lift) : lift)
      const x = r * cos(a) + lean * y, z = r * sin(a)
      swatch.set(points[k][2]).lerp(other.set(points[k + 1][2]), at - k)
      paint?.(swatch, a, t, y, r, x, z)
      if (cap && t > .28) {
        const bloom = .11 * sin(x * 221 + 2 * sin(z * 139)) * cos(z * 169 - x * 38)
        swatch.multiplyScalar(1.05 + bloom)
      }
      if (held && surface === 'stem') swatch.multiplyScalar(1 - .28 * max(0, 1 - t * 4) - .22 * max(0, 6 * t - 5))
      place.push(x, y, z)
      colour.push(swatch.r, swatch.g, swatch.b)
      if (!i) continue
      const p0 = (i - 1) * sides + j, p1 = (i - 1) * sides + (j + 1) % sides, q0 = p0 + sides, q1 = p1 + sides
      index.push(p0, q0, p1, q0, q1, p1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  if (cap) for (let j = sides * rows; j < place.length / 3; j++) g.attributes.normal.setXYZ(j, 0, 1, 0)
  return held ? picked(g, held, surface, sides, rows) : g
}
const mix = (colour, to, share) => colour.lerp(other.set(to), share)
// Soft patches over the top of a cap, and streaks down a stem.
const patch = (x, z, k = 0) => .5 + .5 * sin(x * 95 + 2 * sin(z * 70 + k)) * cos(z * 85 - 2 * sin(x * 60 + 1.7 * k))
const streak = (a, y, k = 0) => sin(a * 5 + y * 60 + k) * sin(a * 3 - y * 45 + 2 * k)

// Over the top of the cap: the height at a share `out` of the way to the rim.
const dome = ({ low, high, dent = 0, full = 1 }, out) => low + (high - low) * max(0, 1 - out ** 2) ** (.5 * full) - dent * (1 - min(1, out / .62) ** 2) ** 2
// The cap from the stem out under the rim and over the top.
function cap({ r, low, under, skin, middle = skin, rim = skin, gills = under, droop = .006, ...more }) {
  const shape = { low: low + .002, ...more }, over = [.985, .93, .83, .68, .5, .3, .12, 0].map(out => [r * out, dome(shape, out), out > .95 ? rim : out > .6 ? skin : middle])
  return turned([[0, low + .014, gills], [r * .45, low + .007, under], [r * .92, low - droop, under], [r, low - .4 * droop, rim], ...over], { fine: 2, ...more, surface: 'cap' })
}
const stem = (radii, colours, high, more) => turned(radii.map((r, i) => [r, -.04 + (high + .054) * i / (radii.length - 1), colours[min(i, colours.length - 1)]]), { fine: 2, ...more, surface: 'stem', sides: floor((more.sides ?? 18) * .7) })
// Small dark scales all the way up a pale stem.
const scaly = (colour, share) => (c, a, t, y) => { if (y > .008 && dice(a * 31 + y * 977) > .64) mix(c, colour, share * (.6 + .4 * dice(a * 7 + y * 311))) }
const mottled = (colour, share, k = 0) => (c, a, t, y, r, x, z) => { if (t > .36) mix(c, colour, share * patch(x, z, k)) }
const gilled = (colour, share, n = 9) => (c, a, t) => { if (t < .26 && sin(a * n) > .3) mix(c, colour, share) }

// White flecks sit on the scarlet skin, smaller towards the rim.
function warts(r, shape, lean) {
  const up = new T.Vector3(0, 1, 0), slope = new T.Vector3(), turn = new T.Quaternion()
  return Array.from({ length: 34 }, (_, i) => {
    const out = .95 * Math.sqrt((i + .35) / 34), a = i * 2.39996 + .5 * dice(i), y = dome(shape, out), fall = (dome(shape, max(0, out - .03)) - dome(shape, min(1, out + .03))) / (.06 * r)
    const size = (.0068 - .0026 * out) * (.65 + .7 * dice(i + 40)), one = new T.IcosahedronGeometry(1, 0).rotateY(i).scale(size, size * .5, size * (.7 + .5 * dice(i + 9)))
    slope.set(fall * cos(a), 1, fall * sin(a)).normalize()
    one.applyQuaternion(turn.setFromUnitVectors(up, slope)).translate(out * r * cos(a) + lean * y, y, out * r * sin(a))
    const n = one.attributes.position.count, colour = new Float32Array(3 * n)
    swatch.set(i % 4 ? 0xfffaf0 : 0xf4ead2)
    for (let j = 0; j < n; j++) colour.set([swatch.r, swatch.g, swatch.b], 3 * j)
    one.setAttribute('color', new T.BufferAttribute(colour, 3))
    one.deleteAttribute('uv')
    return one
  })
}

const scarlet = { low: .126, high: .167 }
const shapes = {
  bely: q => [
    stem([.03, .042, .039, .031, .027, .026], [0xc9b48d, 0xd9c7a0, 0xe4d6b6, 0xf0e6cd], .1, { ...q, lean: .1, paint: (c, a, t, y) => mix(c, 0xb9996b, .3 * max(0, streak(a, y, 1))) }),
    cap({ ...q, r: .083, low: .096, high: .152, full: .86, under: 0xece0b4, skin: 0x86512a, middle: 0x6e4120, rim: 0xc49a66, droop: .009, lean: .1, wave: a => [1 + .025 * sin(3 * a), .003 * sin(2 * a + 1)], paint: mottled(0x9d683a, .5) }),
  ],
  osinovik: q => [
    stem([.02, .025, .0235, .021, .019, .018], [0xd8d2c4, 0xe7e2d6, 0xeeeae0], .134, { ...q, fine: (q.fine ?? 3) + 1, lean: -.09, paint: scaly(0x33291f, q.held ? .27 : .85) }),
    cap({ ...q, r: .068, low: .131, high: .187, full: .84, under: 0xd9cfb9, skin: 0xc4481c, middle: 0xb23c15, rim: 0xd97a3c, droop: .009, lean: -.09, wave: a => [1 + .02 * sin(3 * a + 2), .002 * sin(2 * a)], paint: mottled(0xdb6a30, .5, 2) }),
  ],
  berezovik: q => [
    stem([.016, .022, .0205, .0175, .0155, .0145], [0xcfc8b9, 0xe2ddd0, 0xe9e5da], .128, { ...q, fine: (q.fine ?? 3) + 1, lean: .13, paint: scaly(0x453b32, q.held ? .24 : .75) }),
    cap({ ...q, r: .066, low: .125, high: .166, under: 0xd8cfbc, skin: 0x7c6049, middle: 0x664b37, rim: 0xa88c6f, lean: .13, wave: a => [1 + .03 * sin(2 * a), .004 * sin(2 * a + .6)], paint: mottled(0x99795c, .55, 4) }),
  ],
  maslenok: q => [
    stem([.0125, .0145, .0135, .013, .013], [0xd8c07a, 0xe9d695, 0xf3e6b4], .062, { ...q, lean: .06, paint: (c, a, t, y) => mix(c, 0xa97a38, .35 * max(0, streak(a, y * 3, 3))) }),
    turned([[.013, .045, 0xf6efdd], [.021, .041, 0xf1e6cc], [.022, .043, 0xf8f2e4], [.013, .053, 0xf6efdd]], { ...q, fine: 1, lean: .06, wave: a => [1 + .08 * sin(5 * a), 0] }),
    cap({ ...q, r: .053, low: .06, high: .101, under: 0xf0d464, skin: 0xa05f22, middle: 0x864a18, rim: 0xdcae58, lean: .06, wave: a => [1 + .02 * sin(3 * a + 1), .002 * sin(2 * a)], paint: mottled(0xbd8032, .5, 1) }),
  ],
  mokhovik: q => [
    stem([.0105, .0145, .0135, .012, .0115], [0xb98b4c, 0xcfa458, 0xdcbc6a], .083, { ...q, lean: -.14, paint: (c, a, t, y) => mix(c, 0x9a4f2c, .45 * max(0, streak(a, y, 6))) }),
    cap({ ...q, r: .06, low: .08, high: .119, under: 0xd9c548, skin: 0x7c6a38, middle: 0x6b5a2e, rim: 0xb09a55, lean: -.14, wave: a => [1 + .035 * sin(3 * a), .004 * sin(2 * a + 2)], paint: (c, a, t, y, r, x, z) => { if (t > .36) mix(c, 0xb7a064, .75 * max(0, patch(1.6 * x, 1.6 * z, 3) - .45)) } }),
  ],
  // A frilled trumpet, with folds running down to the foot.
  lisichka: q => [turned([
    [.008, -.03, 0xf3c763], [.0085, .01, 0xf2bd48], [.0125, .034, 0xf0ad2a], [.026, .051, 0xf0a41c], [.042, .061, 0xf2a81e], [.0445, .065, 0xf7ba3c],
    [.036, .064, 0xf3ab22], [.02, .056, 0xeea01a], [.008, .046, 0xe6951a], [0, .043, 0xe08e18],
  ], { ...q, surface: 'cap', sides: floor((q.sides ?? 18) * 1.4), lean: .12, wave: (a, t) => { const out = max(0, sin(PI * min(1, t * 1.05))) ** 2; return [1 + out * (.1 * sin(3 * a) + .06 * sin(7 * a + 1)), out * (.006 * sin(4 * a + .5) + .003 * sin(7 * a))] },
    paint: (c, a, t) => { if (t < .5 && t > .16 && sin(a * 12) > .2) mix(c, 0xd9860f, .4) } })],
  syroezhka: q => [
    stem([.0135, .0155, .0145, .014, .015], [0xe9e4da, 0xf8f5ee], .066, { ...q, lean: .05 }),
    cap({ ...q, r: .057, low: .068, high: .093, dent: .011, under: 0xf6efdd, skin: 0xb84a62, middle: 0xc9707c, rim: 0xcf7484, droop: .002, lean: .05, wave: (a, t) => [1 + .035 * sin(3 * a + 1), t > .2 ? .003 * sin(3 * a) : 0], paint: (c, a, t, y, r, x, z) => { gilled(0xd8cdb4, .5)(c, a, t); mottled(0xe6b3a2, .55, 2)(c, a, t, y, r, x, z) } }),
  ],
  ryzhik: q => [
    stem([.0125, .014, .0135, .0155], [0xd98a48, 0xe39a56], .047, { ...q, lean: -.05, paint: (c, a, t, y) => mix(c, 0xb9641f, .5 * max(0, streak(a, y * 3, 2))) }),
    // Rings run round the hollow in the middle.
    cap({ ...q, fine: 3, r: .057, low: .05, high: .078, dent: .021, under: 0xe28a35, skin: 0xe07c2c, middle: 0xd4701f, rim: 0xf0a660, droop: 0, lean: -.05, wave: a => [1 + .04 * sin(2 * a + 1), .003 * sin(3 * a)], paint: (c, a, t, y, r, x, z) => { gilled(0xb8621c, .45)(c, a, t); if (t > .36) { mix(c, 0xb4530f, .55 * max(0, sin(r * 640))); mix(c, 0x7d8a4c, .5 * max(0, patch(x, z, 8) - .7)) } } }),
  ],
  // Several caps from one foot.
  openok: q => Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.39996 + .4, out = i ? .6 + .4 * dice(i) : 0, size = i ? .62 + .42 * dice(i + 5) : 1.1, high = i ? .058 + .04 * dice(i + 11) : .108, r = .031 * size
    const few = { ...q, sides: max(8, floor((q.sides ?? 18) * .6)), fine: 1 }, lie = new T.Matrix4().makeRotationAxis(new T.Vector3(sin(a), 0, -cos(a)), .5 * out).setPosition(.012 * out * cos(a), 0, .012 * out * sin(a))
    return [
      stem([.0055, .006, .0055, .0055], [0x8a6a42, 0xc7a572, 0xe6d6b2], high, few),
      turned([[.0058, high * .72, 0xf5ecd6], [.0105, high * .68, 0xe9dabb], [.0058, high * .78, 0xf5ecd6]], few),
      cap({ ...few, r, low: high - .001, high: high + .021 * size, under: 0xf0e2c2, skin: 0xcb9a57, middle: 0x966434, rim: 0xe5c68e, droop: .003, paint: (c, b, t) => { if (t > .55 && dice(b * 13 + t * 91 + i) > .7) mix(c, 0x64401f, .55) } }),
    ].map(g => g.applyMatrix4(lie))
  }).flat(),
  muhomor: q => [
    stem([.0215, .028, .021, .0175, .0155, .014], [0xe6ddc6, 0xf3ecd9, 0xfbf7ec, 0xffffff], .128, { ...q, fine: 3, lean: .05, paint: (c, a, t, y) => { if (y < .026 && sin(y * 620) > .3) mix(c, 0xcdbf9c, .45) } }),
    // The skirt left by the veil.
    turned([[.0145, .103, 0xffffff], [.025, .096, 0xfaf5e8], [.032, .083, 0xf4ecd8], [.031, .0825, 0xefe5cd], [.0235, .0945, 0xf6efdf], [.0145, .099, 0xffffff]], { ...q, fine: 1, lean: .05, wave: a => [1 + .06 * sin(6 * a), .003 * sin(5 * a)] }),
    cap({ ...q, ...scarlet, low: scarlet.low - .002, r: .082, under: 0xfbf6e9, gills: 0xefe6d0, skin: 0xcf1f12, middle: 0xc01810, rim: 0xe2552e, droop: .005, lean: .05, paint: (c, a, t, y, r, x, z) => { gilled(0xe3d8bf, .55)(c, a, t); mottled(0xe8451e, .3)(c, a, t, y, r, x, z) } }),
    ...warts(.082, scarlet, .05),
  ],
}

const made = new Map()
// The parts have no texture, so every kind can share one material.
export function mushroomGeometry(id, small = false) {
  const key = id + small
  if (!made.has(key)) {
    const parts = shapes[id](small ? { sides: 12, fine: 2 } : {}).map(g => g.index ? g : g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)))
    const g = mergeGeometries(parts)
    g.computeBoundingBox()
    made.set(key, g)
  }
  return made.get(key)
}

const heldMeshes = new Map()
let matte, silk, texture
function inHand(id) {
  if (heldMeshes.has(id)) return heldMeshes.get(id)
  const parts = shapes[id]({ held: id })
  // The raised scales on the fly agaric keep their own ivory colour.
  for (const g of parts) if (!g.attributes.uv) {
    const uv = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5, .125)
    g.setAttribute('uv', uv)
  }
  const body = mergeGeometries(parts)
  heldMeshes.set(id, body)
  return body
}

// In the hand it is held by the stem, a little below the cap.
const stems = { bely: .05, osinovik: .072, berezovik: .07, maslenok: .026, mokhovik: .04, lisichka: .012, syroezhka: .03, ryzhik: .02, openok: .02, muhomor: .05 }
export function mushroomModel(id) {
  const options = { userData: late, vertexColors: true, map: texture ??= mushroomSkin() }
  const material = id === 'maslenok' || id === 'muhomor'
    ? silk ??= new T.MeshPhongMaterial({ ...options, shininess: 42, specular: 0x453d36 })
    : matte ??= new T.MeshLambertMaterial(options)
  const group = new T.Group(), scale = .8, at = stems[id], mesh = new T.Mesh(inHand(id), material)
  mesh.scale.setScalar(scale)
  mesh.position.y = -at * scale
  group.add(mesh)
  return { group, hold: ['wrap'], lips: new T.Vector3(0, .06, 0), show() {} }
}

// The ones around the camera. They shrink away before they are too far to see.
// The same draws other small things that are picked one by one, from their own shapes.
export function mushroomView(scene, camera, middle, near, season, small, { geometry = mushroomGeometry, first = mushroomIds[0], name = 'mushrooms ', most = small ? 40 : 90, lean = .14 } = {}) {
  const count = most, reach = small ? 17 : 26
  const fade = { value: new T.Vector2(small ? 11 : 17, small ? 16 : 24) }
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.customProgramCacheKey = () => 'mushrooms'
  material.onBeforeCompile = shader => {
    shader.uniforms.fade = fade
    shader.vertexShader = 'uniform vec2 fade;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed *= 1. - smoothstep(fade.x, fade.y, distance(cameraPosition, instanceMatrix[3].xyz));`)
  }
  const meshes = new Map()
  function batch(id) {
    const mesh = new T.InstancedMesh(geometry(id, small), material, count)
    mesh.count = 0
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name = name + id
    scene.add(mesh)
    meshes.set(id, mesh)
    return mesh
  }
  // One is there from the start, so that the shader is ready.
  batch(first)
  const eye = new T.Vector3(Infinity, 0, 0), matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(), at = new T.Vector3(), size = new T.Vector3()
  let revision = -1, standing = [], when, gone = 0, last
  const seasonNow = () => season.value.z ? 3 : season.value.y ? 2 : season.value.x ? 0 : 1
  // Soft shade in the moss at the foot, all over the piece of ground that the
  // shade is drawn on.
  function stamp(press) {
    for (const p of near(middle.x, middle.y, 32)) if (ripe(p, seasonNow()) && !last?.taken(p)) press(p.x, p.z, .08 + .15 * p.size, .8)
  }
  // Says whether that shade has to be drawn again.
  function draw(play) {
    const now = seasonNow(), turned = now !== when, moved = turned || eye.distanceTo(camera.position) > 2.5
    last = play
    if (!moved && revision === (play?.revision ?? 0)) return false
    if (moved) {
      eye.copy(camera.position)
      when = now
      standing = near(eye.x, eye.z, reach).filter(p => ripe(p, now) && abs(p.y - eye.y) < reach)
    }
    revision = play?.revision ?? 0
    for (const mesh of meshes.values()) mesh.count = 0
    let missing = 0
    for (const p of standing) {
      if (play?.taken(p)) {
        missing++
        continue
      }
      const mesh = meshes.get(p.food) ?? batch(p.food)
      if (mesh.count === count) continue
      tilt.set(lean * (dice(p.seed * 70) - .5), p.yaw, lean * (dice(p.seed * 50) - .5))
      matrix.compose(at.set(p.x, p.y, p.z), turn.setFromEuler(tilt), size.setScalar(p.size))
      mesh.setMatrixAt(mesh.count++, matrix)
    }
    for (const mesh of meshes.values()) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
    }
    const picked = !moved && missing !== gone
    gone = missing
    return turned || picked
  }
  return { draw, stamp }
}
