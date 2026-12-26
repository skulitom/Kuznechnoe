import * as T from 'three'
import { block, merge, oval } from './foodParts.js'
import { late } from './liquid.js'

const { PI, min, max, sin, cos, abs, sqrt } = Math
const ease = T.MathUtils.smoothstep
const mix = (a, b, t) => a + (b - a) * t
const ink = new T.Color(), other = new T.Color()
const shade = (a, b, t) => ink.setHex(a).lerp(other.setHex(b), max(0, min(1, t))).getHex()
const bake = (x, y, z) => .5 + .18 * sin(76 * x + 45 * z + sin(118 * y)) * cos(124 * y - 75 * z) +
  .14 * sin(182 * x - 127 * y - 160 * z + 2 * cos(x * 96 - z * 69)) + .16 * sin(491 * x + 732 * y + 343 * z)
const scatter = i => {
  const value = sin(57.311 * i + 18.13) * 43263.154
  return value - Math.floor(value)
}

// A common grain for all the baked goods. Flecks of flour and the pores left
// by the dough rising stay put when a second bite is taken or the loaf turns.
let paint
function crust() {
  if (paint) return paint
  const n = 256, data = new Uint8Array(n * n * 4).fill(255)
  let seed = 67
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const speck = (x, y, tone) => {
    const at = ((y & 255) * n + (x & 255)) * 4
    data.fill(tone, at, at + 3)
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) speck(x, y, 197 + random() * 58)
  for (let i = 0; i < 1150; i++) {
    const x = random() * n | 0, y = random() * n | 0, dark = 65 + 122 * random()
    speck(x, y, dark)
    if (i % 3) speck(x + 1, y, dark + 25)
    if (i % 4 === 0) speck(x, y + 1, dark + 20)
    speck(x, y - 1, 255)
  }
  const map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  paint = new T.MeshPhongMaterial({ userData: late, vertexColors: true, side: T.DoubleSide, specular: 0x18130e, shininess: 27, map })
  return paint
}

// Bake in the texture coordinates before cutting. Project each triangle
// from its broadest side, so even the edge of a thin crust has some grain.
function dust(g) {
  const { position: p, normal, uv } = g.attributes
  for (let i = 0; i < p.count; i += 3) {
    const x = abs(normal.getX(i)), y = abs(normal.getY(i)), z = abs(normal.getZ(i))
    const side = x > max(y, z), flat = y > z && !side
    for (let j = i; j < i + 3; j++) uv.setXY(j, (side ? p.getZ(j) : p.getX(j)) * 10, (flat ? p.getZ(j) : p.getY(j)) * 10)
  }
  return g
}

// Sweep sections about the long axis. The first and last sample around
// the section are the same vertex, so there is no line in the highlights.
function sweep(rows, sides, point) {
  const g = new T.BufferGeometry(), positions = [], colors = [], index = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i < sides; i++) {
    const a = i * PI * 2 / sides, [x, y, z, color] = point(j / rows, a, j)
    positions.push(x, y, z)
    ink.setHex(color).toArray(colors, colors.length)
    if (j) {
      const r = (j - 1) * sides, p = r + i, q = r + (i + 1) % sides
      index.push(p, q, p + sides, p + sides, q, q + sides)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.BufferAttribute(new Float32Array(positions.length / 3 * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g.toNonIndexed()
}

// The lower sides press against the tin. Above the rim the dough spreads
// out and darkens, with a split just under the shoulder.
function tinLoaf(side, top, flesh, seeds) {
  const body = block(.238, .13, .125, side, { soft: .012, fine: .006 })
  const { position: p, color } = body.attributes
  function dome(x, z) {
    return .0698 - .026 * (z / .063) ** 2 - .011 * (x / .12) ** 6 + .003 * (bake(x, 0, z) - .5)
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const rise = ease(y, .017, .065), shoulder = .022 + .002 * sin(111 * x + 74 * z) + .001 * cos(420 * x)
    const bulge = 1 - .065 * ease(-y, -.034, .065) - .048 * max(0, 1 - abs(y - shoulder) / .009)
    const height = mix(y + .003, dome(x, z) - (.065 - y) * .65, rise)
    p.setXYZ(i, x * bulge, height, z * bulge)
    const dark = ease(y, shoulder - .003, shoulder + .013)
    ink.setHex(side).lerp(other.setHex(top), dark).multiplyScalar(.8 + bake(x, y, z) * .54)
    if (abs(y - shoulder) < .003) ink.multiplyScalar(.62)
    ink.toArray(color.array, i * 3)
  }
  // Smooth the top of the loaf across the corners of the tin.
  const normal = body.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), high = ease(p.getY(i), .02, .055)
    normal.setXYZ(i, normal.getX(i) + high * .5 * (x / .12) ** 5, normal.getY(i), normal.getZ(i) + high * .81 * z / .063)
  }
  body.normalizeNormals()
  const parts = [body]
  if (seeds) for (let i = 0; i < 52; i++) {
    const x = .192 * (scatter(i) - .5), z = .087 * (scatter(74 + i) - .5)
    parts.push(oval(x, dome(x, z), z, .0023, .00145, .0017, i % 3 ? 0xc69451 : 0xe2b573, [-13 * z, i, 0], .18))
  }
  return { skin: merge(parts), flesh, size: [.24, .13, .13] }
}

// Five slanted scores open in the oven, exposing pale crumb below a
// raised, toasted lip. The bread is almost flat where it sat on the tray.
function baton() {
  const skin = sweep(98, 36, (t, a) => {
    const x = .165 * (2 * t - 1), r = sqrt(max(.00001, 1 - (x / .165) ** 2))
    const z = .054 * sin(a) * r, height = .052 * cos(a) * r
    const patch = bake(x, height, z)
    const across = x - .4 * z, score = min(2, max(-2, Math.round(across / .055)))
    const cut = (across - .055 * score) / .011
    const width = max(0, 1 - (z / (.041 - .004 * abs(score))) ** 2) * ease(height, 0, .017)
    const slit = ease(width - abs(cut), -.2, .42), rim = width * max(0, 1 - abs(cut - width) * 1.32)
    const y = max(-.044, height) + .003 * (patch - .5) + .004 * rim - .007 * slit
    const baked = shade(0xffce80, 0x9c3f0e, .06 + .34 * patch + .48 * ease(y, -.018, .057) + .19 * rim)
    return [x, y, z, shade(baked, 0xffdfa3, slit * (.56 + .4 * patch))]
  })
  return { skin, flesh: 0xfaf1da, size: [.33, .11, .115] }
}

// Tear away an arc at a time. Seeds on the unbitten side never move.
function ring(share) {
  const arc = PI * (1 - share), R = .05, r = .0195
  const tube = sweep(Math.ceil(72 * arc / PI), 22, (t, a) => {
    const angle = arc * (2 * t - 1), radius = R + r * cos(a), z = -r * sin(a)
    const x = radius * cos(angle), y = radius * sin(angle)
    return [x, y, z, shade(0xffca74, 0x8c360c, .52 * bake(x, y, z) + .48 * ease(z, -.01, r))]
  })
  const pieces = [tube]
  for (let i = 0; i < 140; i++) {
    const a = 2 * PI * (i * .618034 % 1 - .5)
    if (abs(a) > arc - .017) continue
    const b = PI / 2 + 1.9 * (scatter(i) - .5), radius = R + r * cos(b)
    pieces.push(oval(radius * cos(a), radius * sin(a), r * sin(b) + .00005,
      .00135, .0009, .00053, i % 4 ? 0x35242a : 0x563e38, [0, PI / 2 - b, i * 4], .15))
  }
  if (share) for (const s of [-1, 1]) {
    // A torn end has a soft centre and a crisp brown rim.
    const end = sweep(6, 22, (t, a) => {
      const x = r * t * sin(a), z = r * t * cos(a), crumb = bake(x, t, z)
      return [x, -.004 * (1 - t) * (.8 + .8 * crumb), z, t < .98 ? shade(0xe8bf7d, 0xffefc5, crumb) : 0xc97f3b]
    })
    pieces.push(end.rotateX(s > 0 ? PI : 0).translate(R, 0, 0).rotateZ(s * arc))
  }
  return merge(pieces)
}

const recipes = {
  borodinsky: () => tinLoaf(0x884421, 0x481e10, 0x81593e, true),
  darnitsky: () => tinLoaf(0xb06530, 0x6e2f11, 0xb08e63, false),
  kirpich: () => tinLoaf(0xeaa254, 0xaf5319, 0xf4dda2, false),
  nareznoy: baton,
  bublik: () => ({ size: [.139, .139, .039], arc: ring }),
}

// The hands and all the dropped pieces share the same crust and cut faces.
// Only the visible stage belongs to a particular player.
const goods = new Map()
export function bakedGood(id) {
  if (!recipes[id]) return
  if (!goods.has(id)) {
    const recipe = recipes[id](), stages = new Map()
    if (recipe.skin) dust(recipe.skin)
    goods.set(id, {
      ...recipe, material: crust(), faceMaterial: crust(), smooth: .005,
      stage(n, share, slice) {
        if (!stages.has(n)) {
          const parts = recipe.arc ? { skin: dust(recipe.arc(share)) } : n ? slice() : { skin: recipe.skin }
          if (parts.face) dust(parts.face)
          stages.set(n, parts)
        }
        return stages.get(n)
      },
    })
  }
  return goods.get(id)
}
