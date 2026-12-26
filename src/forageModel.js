import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI, sqrt, min, max, round, floor } = Math
const up = new T.Vector3(0, 1, 0)

// The leaves share a sheet with a white corner for everything plain.
const sheet = [1024, 860]
const regions = {
  burdock: [4, 4, 320, 400], leaflet: [336, 4, 168, 212], dandelion: [336, 224, 100, 186],
  raspberry: [520, 4, 220, 320], blueberry: [752, 4, 150, 236], lingonberry: [752, 250, 140, 236],
  plantain: [4, 420, 220, 432], nettle: [240, 516, 208, 336],
}
const plain = [.445, 1 - 466 / 860]
export const part = { leaf: 0, stem: 1, fruit: 2, cup: 3, flower: 4, stalk: 5, tuft: 6, frond: 7, clock: 8 }

function seeded(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

// Both blades are drawn with the stalk at the bottom and the tip at the top.
// `ribs` run from the stalk to the tip in long arches, `spread` times half the width apart.
function blade(g, [x, y, w, h], half, fill, edge, vein, veins, seed, ribs = []) {
  const rand = seeded(seed), steps = 90
  g.save()
  g.translate(x + w / 2, y + h)
  g.beginPath()
  for (let side = 1; side >= -1; side -= 2)
    for (let i = 0; i <= steps; i++) {
      const t = side > 0 ? i / steps : 1 - i / steps, [u, v] = half(t)
      g.lineTo(side * u * w * .49, -v * h * .985 - 2)
    }
  g.closePath()
  const shade = g.createLinearGradient(0, 0, 0, -h)
  fill.forEach((c, i) => shade.addColorStop(i / (fill.length - 1), c))
  g.fillStyle = shade
  g.fill()
  g.save()
  g.clip()
  // Blistered between the veins, as in life.
  for (let i = 0; i < 620; i++) {
    const a = rand() * w - w / 2, b = -rand() * h, r = (.012 + .03 * rand()) * w
    g.fillStyle = i % 2 ? 'rgba(20,38,10,.075)' : 'rgba(214,232,150,.07)'
    g.beginPath()
    g.ellipse(a, b, r, r * .62, a > 0 ? -.8 : .8, 0, 2 * PI)
    g.fill()
  }
  g.strokeStyle = vein
  g.lineCap = 'round'
  for (const side of [-1, 1])
    for (const [from, to, reach, bend] of veins) {
      g.lineWidth = w * .011
      g.beginPath()
      g.moveTo(0, -from * h)
      g.quadraticCurveTo(side * reach * w * .28, -(from + (to - from) * bend) * h, side * reach * w * .5, -to * h)
      g.stroke()
    }
  for (const spread of ribs) for (const side of [-1, 1]) {
    const arch = (dx, style, wide) => {
      g.strokeStyle = style
      g.lineWidth = w * wide
      g.beginPath()
      g.moveTo(side * spread * w * .05 + dx, -.2 * h)
      g.bezierCurveTo(side * spread * w * .62 + dx, -.4 * h, side * spread * w * .56 + dx, -.76 * h, side * spread * w * .03 + dx, -.95 * h)
      g.stroke()
    }
    // A groove with one lit edge.
    arch(w * .013, 'rgba(24,52,14,.34)', .02)
    arch(0, vein, .016)
  }
  g.strokeStyle = vein
  g.lineWidth = w * .026
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(0, -h * .97)
  g.stroke()
  g.restore()
  g.strokeStyle = edge
  g.lineWidth = 2
  g.stroke()
  g.restore()
}

const plantainEdge = t => {
  const stalk = .13 + .05 * (1 - t), broad = max(0, (t - .16) / .84)
  return [t > .992 ? 0 : max(t < .5 ? stalk : 0, sin(PI * broad ** .8) ** .56 * (1 + .022 * sin(t * 37)) * .98), t]
}

function leafSheet() {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = sheet
  const g = canvas.getContext('2d')
  // Broad, heart-shaped and wavy along the edge.
  blade(g, regions.burdock, t => {
    const a = PI * t, body = sin(a) ** .62 * (1.02 - .43 * t)
    return [max(0, body) * (1 + .045 * sin(t * 41)), min(1, t < .12 ? .1 - .1 * sin(PI * t / .12) + t * .2 : t)]
  }, ['#8ba05a', '#6b8a41', '#5d7e39', '#75944a'], '#4d6a30', 'rgba(206,214,158,.62)',
  [[.06, .1, .8, .1], [.1, .34, .95, .3], [.22, .55, .9, .4], [.36, .7, .74, .45], [.51, .82, .55, .5], [.66, .91, .36, .5]], 41)
  // A strawberry leaflet: saw-toothed, with straight veins into the teeth.
  blade(g, regions.leaflet, t => {
    const tooth = (t * 11) % 1, body = sin(PI * t ** .82) ** .78
    return [max(0, body * (.98 - .13 * tooth) * min(1, .35 + t * 2.4)), t]
  }, ['#4d8a33', '#58993a', '#69a944', '#7db552'], '#3c7029', 'rgba(24,62,16,.4)',
  Array.from({ length: 8 }, (_, i) => [.08 + .1 * i, .24 + .092 * i, .9 - .05 * i, .35]), 97)
  // A dandelion leaf: narrow at the foot, with teeth that point back to it.
  blade(g, regions.dandelion, t => {
    const tooth = (t * 6.4) % 1, body = sin(PI * min(1, .1 + t * .86)) ** .7
    return [max(0, t > .985 ? 0 : body * (.3 + .62 * t) * (t > .8 ? 1 - .75 * (t - .8) : .34 + .66 * (1 - tooth))), t]
  }, ['#8fa455', '#4f8433', '#5c9239', '#6fa345'], '#3d6d29', 'rgba(222,226,176,.75)', [], 53)
  // A raspberry leaflet: pleated between the veins and drawn out to a point.
  blade(g, regions.raspberry, t => {
    const tooth = (t * 15) % 1, body = sin(PI * t ** .74) ** .86
    return [max(0, body * (.97 - .11 * tooth) * min(1, .3 + t * 3.2)), t]
  }, ['#4f8636', '#5c953d', '#69a146', '#78ac50'], '#3f7029', 'rgba(30,66,20,.5)',
  Array.from({ length: 9 }, (_, i) => [.05 + .095 * i, .2 + .09 * i, .96 - .06 * i, .32]), 131)
  // Blueberry leaves are small and thin, with the finest of teeth.
  blade(g, regions.blueberry, t => {
    const tooth = (t * 24) % 1, body = sin(PI * t ** .92) ** .72
    return [max(0, body * (.96 - .045 * tooth)), t]
  }, ['#7fae48', '#74a944', '#83b64f', '#97c25c'], '#5d8a36', 'rgba(222,236,164,.55)',
  Array.from({ length: 5 }, (_, i) => [.1 + .15 * i, .27 + .15 * i, .86 - .08 * i, .4]), 173)
  // A lingonberry leaf is thick and smooth, broadest above the middle, with a pale groove.
  blade(g, regions.lingonberry, t => [max(0, sin(PI * t ** 1.25) ** .6), t],
    ['#5f8f3c', '#3f7a31', '#478535', '#5a9a42'], '#2f5f27', 'rgba(206,226,158,.6)',
    Array.from({ length: 4 }, (_, i) => [.16 + .17 * i, .32 + .17 * i, .7 - .08 * i, .4]), 211)
  // Greater plantain: a broad oval on a stalk, with ribs that run side by side to the tip.
  blade(g, regions.plantain, plantainEdge, ['#a9b86a', '#7fa347', '#5b8f38', '#5f953b', '#74a548'], '#477330', 'rgba(196,216,138,.62)', [], 251, [.34, .68, 1])
  // A nettle leaf: heart-shaped at the stalk, coarse teeth that point forward and a long tip.
  blade(g, regions.nettle, t => {
    const tooth = (t * 12) % 1, body = t < .1 ? sqrt(t / .1) * .84 : sin(PI * min(1, .36 + .64 * ((t - .1) / .9) ** .8)) ** .92 * .93
    return [max(t < .985 ? .03 : 0, body * (.79 + .21 * tooth)), max(0, t + .016 * tooth - (t < .16 ? .04 * sin(PI * t / .16) : 0))]
  }, ['#35682c', '#3b7430', '#458237', '#5a9743'], '#2c5a25', 'rgba(18,46,14,.5)',
  Array.from({ length: 7 }, (_, i) => [.03 + .115 * i, .2 + .115 * i, .92 - .085 * i, .34]), 307)
  g.fillStyle = '#fff'
  g.fillRect(400, 420, 112, 92)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Collects faces with a colour, the part they belong to and, for whatever can
// be picked, which one of them it is.
function builder() {
  const position = [], normal = [], uv = [], color = [], parts = [], index = [], tint = new T.Color()
  function vertex(p, n, u, v, hex, id, k) {
    position.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    uv.push(u, v)
    tint.set(hex)
    color.push(tint.r, tint.g, tint.b)
    parts.push(id, k)
    return position.length / 3 - 1
  }
  function tube(points, radii, hex, id, k = 0, sides = 5) {
    const curve = points.length > 2 ? new T.CatmullRomCurve3(points).getPoints((points.length - 1) * 2) : points
    const frame = new T.Vector3(1, 0, 0)
    let row
    curve.forEach((p, i) => {
      const axis = curve[min(i + 1, curve.length - 1)].clone().sub(curve[max(i - 1, 0)]).normalize()
      const a = frame.clone().addScaledVector(axis, -frame.dot(axis)).normalize(), b = axis.clone().cross(a)
      const f = i / (curve.length - 1), r = radii[0] + (radii[1] - radii[0]) * f, first = position.length / 3
      for (let j = 0; j < sides; j++) {
        const t = 2 * PI * j / sides, n = a.clone().multiplyScalar(cos(t)).addScaledVector(b, sin(t))
        vertex(p.clone().addScaledVector(n, r), n, ...plain, Array.isArray(hex) ? hex[f > .5 ? 1 : 0] : hex, id, k)
        if (i) {
          const q = first + j, s = first + (j + 1) % sides, d = sides
          index.push(q - d, s - d, q, q, s - d, s)
        }
      }
      row = first
    })
    return row
  }
  // A blade from its base, rising at `pitch` and drooping towards the tip.
  function leaf(base, yaw, pitch, length, width, { region, droop = .3, fold = .16, wave = 0, roll = 0, hex = 0xffffff, id = part.leaf, k = 0, across = 4, along = 5 }) {
    const [x, y, w, h] = regions[region], out = new T.Vector3(sin(yaw), 0, cos(yaw)), side = new T.Vector3(cos(yaw), 0, -sin(yaw))
    const first = position.length / 3
    for (let i = 0; i <= along; i++) {
      const t = i / along, reach = t * length, lift = reach * sin(pitch) - droop * length * t * t
      for (let j = 0; j <= across; j++) {
        const s = 2 * j / across - 1
        const p = base.clone().addScaledVector(out, reach * cos(pitch)).addScaledVector(side, s * width / 2)
        p.y += lift + fold * Math.abs(s) * width / 2 + wave * width * sin(t * 13 + s * 2.6) * Math.abs(s) + roll * s * width / 2
        const n = up.clone().addScaledVector(out, .35 * (droop * 2 * t - sin(pitch))).addScaledVector(side, -.55 * fold * Math.sign(s) - .5 * roll).normalize()
        vertex(p, n, (x + (s + 1) / 2 * w) / sheet[0], 1 - (y + (1 - t) * h) / sheet[1], hex, id, k)
        if (i && j) {
          const q = position.length / 3 - 1, d = across + 1
          index.push(q - d - 1, q - d, q, q - d - 1, q, q - 1)
        }
      }
    }
    return first
  }
  // Add a ready shape at a point, with +Y turned to `axis`.
  function add(geometry, at, axis, scale, id, k = 0) {
    const turn = new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize())
    const p = geometry.attributes.position, n = geometry.attributes.normal, c = geometry.attributes.color, own = geometry.attributes.part
    const first = position.length / 3, a = new T.Vector3(), b = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).multiplyScalar(scale).applyQuaternion(turn).add(at)
      b.fromBufferAttribute(n, i).applyQuaternion(turn)
      position.push(a.x, a.y, a.z)
      normal.push(b.x, b.y, b.z)
      uv.push(...plain)
      color.push(c.getX(i), c.getY(i), c.getZ(i))
      parts.push(own ? own.getX(i) : id, k)
    }
    for (let i = 0; i < (geometry.index?.count ?? p.count); i++) index.push(first + (geometry.index ? geometry.index.getX(i) : i))
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setAttribute('part', new T.Float32BufferAttribute(parts, 2))
    g.setIndex(index)
    return g
  }
  return { tube, leaf, add, geometry }
}

const painted = (g, paint) => {
  const p = g.attributes.position, c = new T.Color(), list = []
  for (let i = 0; i < p.count; i++) {
    c.set(paint(p.getX(i), p.getY(i), p.getZ(i), i))
    list.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(list, 3))
  g.deleteAttribute('uv')
  return g
}
const blend = (a, b, f) => new T.Color(a).lerp(new T.Color(b), max(0, min(1, f)))

// Keep the picked fruit indexed. A whole palmful shares one mesh per kind.
function pickedPart(g, id = part.fruit) {
  g.deleteAttribute('uv')
  return g.setAttribute('part', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(id), 1))
}

// A surface of revolution with a continuous seam. The radius and height
// can vary with angle, as at the lobed blossom end of the berries.
function fruitSkin(profile, sides, sample) {
  const position = [], color = [], index = [], tint = new T.Color()
  profile.forEach(([r, h], row) => {
    for (let i = 0; i < sides; i++) {
      const a = 2 * PI * i / sides
      const [radius, y, hue, shade = 1] = sample(r, h, a, row, i)
      position.push(sin(a) * radius, y, cos(a) * radius)
      tint.set(hue).multiplyScalar(shade)
      color.push(tint.r, tint.g, tint.b)
      if (!row) continue
      const p = row * sides + i, q = row * sides + (i + 1) % sides
      index.push(p - sides, q - sides, p, p, q - sides, q)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return pickedPart(g)
}

function wildStrawberry(outline) {
  const parts = [], profile = new T.SplineCurve(outline.map(p => new T.Vector2(...p))).getPoints(21).map(p => p.toArray())
  const seed = new T.SphereGeometry(.019, 5, 3).scale(1, 1.6, .67)
  parts.push(fruitSkin(profile, 32, (r, h, a, row, i) => {
    const y = h + .021 * sin(3 * a + 3 * h) * r
    const radius = r * (1 + .029 * sin(3 * a + h) + .012 * cos(7 * a - 2 * h))
    const tone = blend(blend(0xbe0e1c, 0xe32027, y + .7), 0xff805c, 2.2 * (y - .18))
    // Each seed rests lengthwise in its own small depression.
    if (row > 2 && row < 19 && !(row % 3) && !((i + 2 * row) % (row === 3 ? 8 : 4))) {
      const slope = Math.atan2(profile[row + 1][0] - profile[row - 1][0], profile[row + 1][1] - profile[row - 1][1])
      const bit = seed.clone().rotateX(slope).rotateY(a).translate(sin(a) * (radius - .009), y, cos(a) * (radius - .009))
      parts.push(pickedPart(painted(bit, (x, h) => blend(0xb96827, 0xf5d47c, .61 + 17 * (h - y)))))
      return [radius - .025, y, tone, .52]
    }
    return [radius, y, row > 19 ? 0x557239 : tone, 1 + .075 * sin(11 * a + 33 * y)]
  }))
  // Six folded, tapering sepals, each curled a little differently.
  for (let i = 0; i < 6; i++) {
    const leaf = new T.PlaneGeometry(1, 1, 2, 4), p = leaf.attributes.position
    for (let k = 0; k < p.count; k++) {
      const t = floor(k / 3) / 4, s = k % 3 - 1, w = [.05, .122, .106, .067, .002][floor(k / 3)]
      p.setXYZ(k, s * w + .04 * t * t, .46 + .026 * (s ? 1 : 0) * w / .12 + .095 * sin(t * 3.4) + .11 * cos(i * 7) * t * t,
        .03 + t * (.46 + .05 * sin(i * 4)))
    }
    leaf.computeVertexNormals()
    parts.push(pickedPart(painted(leaf, (x, y, z, j) => blend(0x3c7425, 0xa2c954, z + (j % 3 === 1 ? .35 : 0)))
      .rotateY(i * PI / 3 + .2), part.cup))
  }
  return mergeGeometries(parts)
}

// About one unit across and a little longer than wide, hanging from its cup.
// +Y is the end with the cup.
const berries = {}
export function berryGeometry(fine = true) {
  if (berries[fine]) return berries[fine]
  const outline = [[0, -.72], [.17, -.68], [.33, -.5], [.46, -.2], [.5, .06], [.44, .3], [.27, .45], [0, .47]]
  if (fine) return berries[fine] = wildStrawberry(outline)
  const body = painted(new T.LatheGeometry(outline.map(p => new T.Vector2(...p)), 8), (x, y, z) =>
    blend(blend(0xc40d18, 0xec2028, (y + .7) * 1.1), 0xff7a5a, (y - .16) * 2.1))
  const cup = []
  for (let i = 0; i < 6; i++) {
    const a = i * PI / 3 + .2, c = cos(a), s = sin(a)
    const leaf = new T.BufferGeometry()
    leaf.setAttribute('position', new T.Float32BufferAttribute([
      -s * .13 + c * .08, .47, c * .13 + s * .08, s * .13 + c * .08, .47, -c * .13 + s * .08, c * .52, .5 + .1 * (i % 2), s * .52,
    ], 3))
    leaf.computeVertexNormals()
    leaf.setAttribute('normal', new T.Float32BufferAttribute([c * .3, 1, s * .3, c * .3, 1, s * .3, c * .3, 1, s * .3], 3))
    cup.push(painted(leaf, (x, y, z) => blend(0x4f8a35, 0x8cbc55, sqrt(x * x + z * z) * 1.6)))
  }
  return berries[fine] = mergeGeometries([tagged(body, part.fruit), ...cup.map(g => tagged(g, part.cup))])
}

const tagged = (g, id) => {
  return pickedPart(g.index ? g.toNonIndexed() : g, id)
}
// Flat pointed leaves around a middle, as [distance, height] from base to tip.
function star(count, wide, from, to, hue, id, turn = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = turn + 2 * PI * i / count, c = cos(a), s = sin(a), g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([
      c * from[0] - s * wide, from[1], s * from[0] + c * wide, c * from[0] + s * wide, from[1], s * from[0] - c * wide, c * to[0], to[1], s * to[0]], 3))
    g.setAttribute('normal', new T.Float32BufferAttribute([c * .4, 1, s * .4, c * .4, 1, s * .4, c * .4, 1, s * .4], 3))
    return tagged(painted(g, () => hue), id)
  })
}

// Both have an indented stem scar and the remains of the flower opposite.
// Blueberries carry a powdery bloom which rubs off in dark patches.
function pickedRoundBerry(blue) {
  const points = blue ? 5 : 4, size = blue ? 1 : .8
  const profile = [[0, -.337], [.084 * size, -.36], [.127 * size, -.428], [.158 * size, -.465], [.204 * size, -.425],
    [.282, -.38], [.39, -.297], [.46, -.19], [.495, -.08], [.5, .04], [.47, .174], [.405, .288],
    [.287, .389], [.184, .44], [.102, .453], [.056, .431], [.035, .409], [.011, .417], [0, .411]]
  return fruitSkin(profile, 30, (r, h, a, row) => {
    const lobes = cos(a * points), rim = row === 3 ? max(0, lobes) : 0
    const radius = r * (1 + .018 * sin(3 * a + h) + .024 * lobes * h - .25 * rim)
    const y = h * (blue ? 1 : 1.044) - .048 * rim + .022 * r * cos(3 * a)
    const bloom = sin(9 * r * sin(a) + 7 * h) * cos(11 * r * cos(a) - 6 * h)
    const skin = blue ? blend(0x283671, 0x94a9e3, .51 + .23 * h + .29 * bloom)
      : blend(0xb40a1a, 0xff7053, .12 + .21 * bloom + .67 * y * y)
    const color = row < 2 || row === 16 ? blue ? 0x171932 : 0x4e1812 :
      row < 4 ? blue ? 0x39447a : 0x811e20 : row > 16 ? blue ? 0x55413b : 0x86503e : skin
    return [radius, y, color, 1 + .104 * sin(17 * a + 46 * h) * r + (row === 3 ? .19 * lobes : 0)]
  })
}

// A blueberry is one unit across, dusted with bloom, with a small crown at -Y.
const blues = {}
export function blueberryGeometry(fine = true) {
  if (blues[fine]) return blues[fine]
  if (fine) return blues[fine] = pickedRoundBerry(true)
  const skin = painted(new T.IcosahedronGeometry(.5, 1).scale(1, .92, 1), (x, y, z) => {
    if (y < -.4) return y < -.44 ? 0x161b38 : 0x28325f
    return blend(0x2b3a82, 0x93a7e8, .4 + .75 * y + .26 * sin(x * 7 + z * 4) * cos(z * 6 - y * 5))
  })
  return blues[fine] = tagged(skin, part.fruit)
}

// A lingonberry, one unit across: round and shiny, paler on the shaded side.
const lingons = {}
export function lingonberryGeometry(fine = true) {
  if (lingons[fine]) return lingons[fine]
  if (fine) return lingons[fine] = pickedRoundBerry(false)
  const skin = painted(new T.IcosahedronGeometry(.5, 1).scale(1, .95, 1), (x, y, z) => {
    if (y < -.43) return 0x5a1418
    return blend(blend(0xe86a55, 0xbd1420, (y + .42) * 3.4), 0xff6a58, (y + .3 * x - .26) * 2.6 + .1 * sin(z * 9))
  })
  return lingons[fine] = tagged(skin, part.fruit)
}

// Raspberries are built from their drupelets. On the cane one hangs from its
// sepals and sits on a pale core. The core stays behind, so a picked berry is hollow.
const rasps = {}
export function raspberryGeometry(fine = true, ripe = true) {
  const key = `${fine}${ripe}`
  if (rasps[key]) return rasps[key]
  const parts = [], rows = fine ? 7 : 4, id = ripe ? part.fruit : part.tuft
  const bead = fine ? new T.SphereGeometry(1, 7, 5) : new T.IcosahedronGeometry(1, 0)
  const [dark, light] = ripe ? [0xb01235, 0xf0506e] : [0x9fae5c, 0xe3c9a0]
  let n = 0
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1), y = .36 - .84 * t, r = .4 * sqrt(max(.02, 1 - (.12 + .84 * t) ** 2.4)), size = fine ? .105 : .19
    const count = max(1, round(2 * PI * r / (size * 1.72)))
    for (let j = 0; j < count; j++) {
      const a = 2 * PI * (j + .5 * (i % 2)) / count, g = bead.clone().scale(size, size, size)
      const tone = .5 + .5 * sin(++n * 12.9)
      if (fine) {
        const turn = a + .067 * sin(n * 9), height = y + .014 * cos(n * 8)
        const radius = r + .009 * sin(n * 11)
        g.scale(1, 1.07 + .14 * tone, .91 + .13 * tone).rotateY(turn)
        g.translate(cos(turn) * radius, height, sin(turn) * radius)
        parts.push(pickedPart(painted(g, (x, h, z) => {
          const outside = Math.hypot(x, z) - radius
          return blend(dark, light, .21 * tone + .28 + 2.2 * (h - height) + 3.5 * outside)
            .multiplyScalar(.77 + 2.4 * outside)
        }), id))
        continue
      }
      g.translate(cos(a) * r, y, sin(a) * r)
      parts.push(tagged(painted(g, (x, h) => blend(dark, light, .26 * tone + .34 + 1.9 * (h - y))), id))
    }
  }
  if (fine) {
    // Looking into the hollow.
    parts.push(pickedPart(painted(new T.LatheGeometry([[.32, .37], [.24, .2], [.1, -.08], [0, -.14]].map(p => new T.Vector2(...p)), 14), (x, y) => blend(0x4e0618, 0xb01c3c, (y + .1) * 1.7)), id))
    parts.push(pickedPart(painted(bead.clone().scale(.093, .086, .092).translate(0, -.487, 0), () => dark), id))
  } else if (ripe) {
    parts.push(tagged(painted(new T.ConeGeometry(.17, .5, 5).rotateX(PI).translate(0, .16, 0), () => 0xefe6bd), part.cup))
    parts.push(...star(5, .11, [.06, .44], [.52, .52], 0x9dbb74, part.cup, .3))
  } else parts.push(...star(5, .11, [.06, .44], [.5, .36], 0x8fb063, part.tuft, .3))
  return rasps[key] = mergeGeometries(parts)
}

// The round head of burdock: overlapping hooked scales, and in summer a tuft
// of purple flowers with pale tips on top. About one unit across.
const burs = new Map()
export function burGeometry(dry = false, fine = true, loose = fine) {
  const key = `${dry}${fine}${loose}`
  if (burs.has(key)) return burs.get(key)
  const position = [], normal = [], color = [], parts = [], c = new T.Color()
  const face = (a, b, d, n, hues, id = part.fruit) => [a, b, d].forEach((p, i) => {
    position.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    c.set(hues[i])
    color.push(c.r, c.g, c.b)
    parts.push(id)
  })
  const [heart, scale, tip] = dry ? [0x49331f, 0x7d5a34, 0xb08a55] : [0x718f42, 0x9dbb63, 0xdfe5b0]
  const core = new T.IcosahedronGeometry(.33, fine ? 2 : 1), p = core.attributes.position
  for (let i = 0; i < p.count; i += 3) {
    const v = [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(p, i + j)), n = v[0].clone().add(v[1]).add(v[2]).normalize()
    face(...v, n, [heart, heart, heart])
  }
  const count = fine ? 150 : 66
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count, r = sqrt(1 - y * y), a = i * 2.39996
    if (y > .86) continue
    const d = new T.Vector3(cos(a) * r, y, sin(a) * r)
    const side = d.clone().cross(up).normalize(), rise = side.clone().cross(d).normalize()
    // Each scale leans towards the flower and ends in a hook.
    const base = d.clone().multiplyScalar(.31), wide = loose ? .064 + .008 * cos(i * 13) : fine ? .036 : .055
    const mid = d.clone().multiplyScalar(.43).addScaledVector(rise, .03), end = d.clone().multiplyScalar(.52).addScaledVector(rise, .015)
    const n = d.clone().addScaledVector(up, .25).normalize()
    const l = base.clone().addScaledVector(side, wide), m = base.clone().addScaledVector(side, -wide)
    if (fine) {
      const thin = loose ? .009 + .003 * sin(i * 7) : .012
      const u = mid.clone().addScaledVector(side, thin), w = mid.clone().addScaledVector(side, -thin)
      const hook = end.clone().addScaledVector(rise, -.05).addScaledVector(d, .012)
      if (loose) {
        // A folded bract overlaps its neighbours and curls over at the tip.
        const ridge = d.clone().multiplyScalar(.38).addScaledVector(rise, .06 + .022 * sin(i * 19))
        const shade = blend(scale, tip, .37 + .24 * sin(7 * i))
        const left = n.clone().addScaledVector(side, .7).normalize(), right = n.clone().addScaledVector(side, -.7).normalize()
        face(l, m, ridge, n, [heart, heart, shade])
        face(l, ridge, u, left, [scale, shade, tip])
        face(ridge, m, w, right, [shade, scale, tip])
        face(ridge, w, u, n, [shade, shade, tip])
        const elbow = end.clone().lerp(hook, .37)
        face(w, end, elbow, right, [scale, tip, tip])
        // The barb folds back towards the scale.
        face(elbow, hook, hook.clone().addScaledVector(d, -.033).addScaledVector(rise, -.018), left, [tip, tip, shade])
      } else {
        face(l, m, u, n, [scale, scale, tip])
        face(m, w, u, n, [scale, tip, tip])
      }
      face(u, w, end, n, [tip, tip, tip])
      face(end, end.clone().addScaledVector(side, .014), hook, n, [tip, tip, tip])
    } else face(l, m, end, n, [scale, scale, tip])
  }
  // The flowers wither to a wisp of straw.
  const florets = fine ? dry ? 26 : 74 : dry ? 9 : 26
  for (let i = 0; i < florets; i++) {
    const f = sqrt((i + .5) / florets), a = i * 2.39996, spread = (dry ? .13 : .2) * f
    const foot = new T.Vector3(cos(a) * spread * .7, .27, sin(a) * spread * .7)
    const top = new T.Vector3(cos(a) * spread * 1.45, (dry ? .47 : .63) - .13 * f * f + .03 * sin(i * 7), sin(a) * spread * 1.45)
    const side = new T.Vector3(-sin(a), 0, cos(a)).multiplyScalar(fine ? .019 : .034)
    const n = new T.Vector3(cos(a) * .5, 1, sin(a) * .5).normalize()
    const hues = dry ? [0x6b4a2b, 0x6b4a2b, 0xa88756] : i % 5 ? [0x8d3f9c, 0x8d3f9c, 0xc65fc9] : [0xb767bd, 0xb767bd, 0xf7e9f6]
    face(foot.clone().sub(side), foot.clone().add(side), top, n, hues, part.tuft)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
  burs.set(key, g)
  return g
}

// Drawn sizes in metres. Berries and burs are a little larger than life, so
// that they can be made out from eye level.
export const berrySize = .031, burSize = .056, blueSize = .026, raspSize = .034, lingonSize = .023

export function strawberryGeometry() {
  const b = builder(), rand = seeded(5177), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const root = new T.Vector3(0, -.03, 0)
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + .5 * rand(), r = .03 + .125 * sqrt(i / 11) + .02 * rand(), h = .175 - .09 * (i / 11) + .025 * rand()
    const head = v(r, h, a)
    b.tube([root, v(r * .5, h * .72, a), head], [.0026, .0017], 0x86a14e, part.stem, 0, 3)
    for (const s of [-1, 0, 1]) {
      const size = (s ? .066 : .075) * (.9 + .25 * rand())
      b.leaf(head, a + s * 1.3, .3 - .5 * (i / 11) + .1 * rand(), size, size * .84, { region: 'leaflet', droop: .34, fold: .3, across: 2, along: 3 })
    }
  }
  // Four flower stalks lean out between the leaves and bow under the fruit.
  for (let k = 0; k < 4; k++) {
    const a = .7 + k * 1.72, r = .13 + .035 * (k % 2), h = .195 - .018 * k
    const bow = v(r, h, a), hang = v(r + .022, h - .022, a), axis = v(-.35, 1, a)
    b.tube([root, v(r * .42, h * .82, a), bow, hang], [.0021, .0012], 0x9aa65a, part.stalk, k, 3)
    b.add(berryGeometry(false), hang.clone().addScaledVector(axis.normalize(), -.5 * berrySize), axis, berrySize, part.fruit, k)
    // The same stalk carries the flower in spring.
    const face = v(.4, 1, a).normalize(), eye = v(r + .004, h + .006, a), petals = new T.BufferGeometry(), at = [], n = [], hue = []
    for (let i = 0; i < 5; i++) {
      const c = i * 2 * PI / 5, w = .52
      for (const [t, q] of [[c - w, .62], [c + w, .62], [c, .1], [c - w, .62], [c, 1], [c + w, .62]]) {
        at.push(sin(t) * q, .05 + .1 * q, cos(t) * q)
        n.push(0, 1, 0)
        hue.push(1, 1, .97)
      }
    }
    for (let i = 0; i < 6; i++) for (const t of [i, i + 1, null]) {
      const c = (t ?? 0) * PI / 3
      at.push(t == null ? 0 : sin(c) * .27, t == null ? .24 : .15, t == null ? 0 : cos(c) * .27)
      n.push(0, 1, 0)
      hue.push(.93, .72, .12)
    }
    petals.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    petals.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    petals.setAttribute('color', new T.Float32BufferAttribute(hue, 3))
    b.add(petals, eye, face, .0195, part.flower, k)
  }
  return b.geometry()
}

// A berry from farther away.
const dot = (hue, id) => tagged(painted(new T.IcosahedronGeometry(.45, 0).scale(1, 1.1, 1), (x, y) => blend(hue, 0xffffff, .12 + .3 * y)), id)

// Five petals round a yellow middle, facing +Y.
function blossom() {
  const middle = tagged(painted(new T.ConeGeometry(.3, .24, 6).translate(0, .14, 0), () => 0xd9cf7a), part.flower)
  return mergeGeometries([...star(5, .3, [.3, .06], [1, .16], 0xfbfaf0, part.flower), middle])
}

// A low bush of thin green twigs. The berries hang singly under the outer leaves.
export function blueberryBush(fine = true) {
  const b = builder(), rand = seeded(7321), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const berry = fine ? blueberryGeometry(false) : dot(0x4d62b8, part.fruit), root = new T.Vector3(0, -.03, 0), tips = []
  const greens = [0xffffff, 0xd6e6bc, 0xb9d69c, 0xe9f2cd, 0xf3d9b2]
  const leaf = (at, a, pitch, size) => b.leaf(at, a, pitch, size, size * .64, { region: 'blueberry', droop: .2, fold: .35, across: 2, along: 1, hex: greens[floor(5 * rand() ** 1.4)] })
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + .5 * rand(), reach = .03 + .115 * sqrt(i / 9) + .02 * rand(), h = .3 - .12 * (i / 9) + .03 * rand()
    const knee = v(reach * .5, h * .5, a), top = v(reach, h, a)
    b.tube([root, knee, top], [.0032, .0018], [0x77693f, 0x8fae4e], part.stem, 0, 3)
    for (let j = 0; j < 3; j++) {
      const from = knee.clone().lerp(top, .1 + .42 * j), t = a + (j - 1) * 1.15 + .3 * rand()
      const end = from.clone().add(v(.058 - .008 * j, .04 + .035 * rand(), t))
      if (fine) b.tube([from, end], [.0016, .0011], 0x8fae4e, part.stem, 0, 3)
      tips.push([end, t])
      const leaves = fine ? 8 : 5
      for (let k = 0; k < leaves; k++) {
        const f = (k + .6) / leaves, side = k % 2 ? 1 : -1
        leaf(from.clone().lerp(end, f), t + side * (1.15 - .7 * f) + .3 * rand(), .75 - .7 * rand(), (fine ? .031 : .042) * (.8 + .4 * rand()))
      }
    }
  }
  // Three to a pinch, on the sunny outside of the bush.
  const outer = tips.sort((p, q) => q[0].y + q[0].length() - p[0].y - p[0].length()).filter((_, i) => i % 2).slice(0, 9)
  outer.sort((p, q) => p[1] % (2 * PI) - q[1] % (2 * PI)).forEach(([tip, a], k) => {
    const hang = tip.clone().add(v(.017, -.006, a + .4)), axis = v(-.6, .8, a)
    if (fine) b.tube([tip, hang], [.0009, .0009], 0x9bb05a, part.stalk, k, 3)
    b.add(berry, hang.addScaledVector(axis.clone().normalize(), -.45 * blueSize), axis, blueSize * (.9 + .24 * rand()), part.fruit, k)
    if (fine) b.add(tagged(painted(new T.SphereGeometry(.5, 6, 4), () => 0xe9a7a0), part.flower), hang, axis, .011, part.flower, k)
  })
  return b.geometry()
}

// Short upright shoots from a creeping stem, with small stiff leaves that stay
// green under the snow. The berries hang from the tips in tight bunches.
export function lingonberryBush(fine = true) {
  const b = builder(), rand = seeded(4421), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const berry = fine ? lingonberryGeometry(false) : dot(0xd01c26, part.fruit), greens = [0xffffff, 0xe3efcf, 0xcfe0b4, 0xf0e2b8], tips = []
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + .5 * rand(), reach = .02 + .15 * sqrt(i / 11), h = .165 - .05 * (i / 11) + .025 * rand()
    const foot = v(reach * .7, -.02, a), top = v(reach + .02, h, a)
    b.tube(fine ? [foot, v(reach * .82, h * .55, a), top] : [foot, top], [.0023, .0014], [0x7d5c3e, 0x8d9d4e], part.stem, 0, 3)
    const leaves = fine ? 9 : 6
    for (let k = 0; k < leaves; k++) {
      const f = (k + .8) / leaves, size = (fine ? .032 : .043) * (.8 + .35 * rand()) * (1.1 - .3 * f)
      b.leaf(foot.clone().lerp(top, .16 + .84 * f), a + k * 2.4 + .4 * rand(), .35 + .45 * f, size, size * .6,
        { region: 'lingonberry', droop: .16, fold: .3, across: 2, along: 1, hex: greens[floor(4 * rand() ** 1.5)] })
    }
    tips.push([top, a])
  }
  // Three bunches on the outer shoots, where they catch the light.
  for (const [n, i] of [11, 9, 10].entries()) {
    const [top, a] = tips[i]
    for (let j = 0; j < 4; j++) {
      const k = 3 * n + j % 3, t = a + (j - 1.5) * .95, hang = top.clone().add(v(.012 + .005 * (j % 2), -.002 - .013 * (j >> 1), t)), axis = v(-.45, 1, t)
      if (fine) b.tube([top, hang], [.0009, .0008], 0xb9704f, part.stalk, k, 3)
      b.add(berry, hang.addScaledVector(axis.clone().normalize(), -.45 * lingonSize), axis, lingonSize * (.9 + .24 * rand()), part.fruit, k)
      if (fine) b.add(tagged(painted(new T.SphereGeometry(.5, 6, 4), () => 0xf6d9d6), part.flower), hang, axis, .012, part.flower, k)
    }
  }
  return b.geometry()
}

// Two or three arching canes. Last year's wood stands through the winter.
export function raspberryCanes(fine = true) {
  const b = builder(), rand = seeded(3389), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const berry = fine ? raspberryGeometry(false) : dot(0xd42a50, part.fruit), green = fine ? raspberryGeometry(false, false) : dot(0xc3bb80, part.tuft), flower = blossom()
  const across = fine ? 2 : 1, along = fine ? 3 : 1
  const spray = (at, a, pitch, size, id = part.leaf) => {
    const arm = at.clone().add(v(.05 * size * 10 * cos(pitch), .05 * size * 10 * sin(pitch), a))
    if (fine) b.tube([at, arm], [.0018, .0013], 0xa3b56c, id, 0, 3)
    for (const s of fine ? [-1, 0, 1] : [0, -1, 1]) {
      const l = size * (s ? .82 : 1.06)
      b.leaf(arm, a + s * 1.12, pitch - .38, l, l * .7, { region: 'raspberry', droop: .3, fold: .24, wave: .03, roll: .14 * s, id, across, along })
    }
  }
  for (let c = 0; c < 3; c++) {
    const a = .6 + c * 2.1, h = [1.24, 1.08, .92][c], lean = [.2, .27, .33][c]
    const line = new T.CatmullRomCurve3([v(.03, -.05, a), v(.05, h * .42, a), v(.05 + lean * .42, h * .82, a), v(.07 + lean, h, a), v(.12 + lean * 1.42, h * .965, a)])
    b.tube(line.getPoints(fine ? 5 : 3), [.0068, .0024], [0x8d6644, 0x9a9456], part.stem, 0, fine ? 5 : 3)
    const leaves = fine ? 12 : 9
    for (let i = 0; i < leaves; i++) {
      const f = .3 + .68 * i / (leaves - 1)
      spray(line.getPoint(f), a + (i % 2 ? 1 : -1) * (1.5 - .75 * f) + .5 * (rand() - .5), .35 - .3 * rand(), (fine ? .118 : .14) * (1.12 - .42 * f))
    }
    // The fruit hangs from short side shoots along the upper half.
    for (let i = 0; i < 5; i++) {
      const f = .56 + .095 * i, from = line.getPoint(f), t = a + (i % 2 ? 1 : -1) * (1.25 + .3 * rand())
      const bend = from.clone().add(v(.075, .035, t)), end = from.clone().add(v(.115 + .02 * rand(), -.012, t))
      b.tube([from, bend, end], [.0017, .0011], 0xa8b56a, part.stalk, 0, 3)
      const axis = v(-.22, 1, t), at = end.clone().addScaledVector(axis.clone().normalize(), -.46 * raspSize)
      // Every fifth is still green, and stays on the cane.
      const k = 3 * (i > 2 ? i - 1 : i) + c
      if (i === 2 || i === 4) b.add(green, at, axis, raspSize * .74, part.tuft)
      else b.add(berry, at, axis, raspSize * (.94 + .14 * rand()), part.fruit, k)
      if (fine) b.add(flower, end, v(.4, 1, t), .0135, part.flower)
    }
  }
  return b.geometry()
}

// One seed under its parachute, standing on the point of the seed. In units of
// the whole clock, whose seeds are all like this one.
const flying = new Map()
export function seedGeometry(rays = 13, wide = .015) {
  const key = `${rays} ${wide}`
  if (flying.has(key)) return flying.get(key)
  const position = [], normal = [], color = [], c = new T.Color()
  const face = (points, n, hues) => points.forEach((p, i) => {
    position.push(...p)
    normal.push(...n)
    c.set(hues[i])
    color.push(c.r, c.g, c.b)
  })
  const seed = 0x7b5a38, beak = 0xd6d6bd, silk = 0xffffff, root = 0xe4e6da
  for (const [x, z] of [[1, 0], [0, 1]]) {
    face([[-.004 * x, 0, -.004 * z], [.016 * x, .06, .016 * z], [-.016 * x, .06, -.016 * z]], [z, .4, x], [seed, seed, seed])
    face([[.016 * x, .06, .016 * z], [0, .12, 0], [-.016 * x, .06, -.016 * z]], [z, .4, x], [seed, seed, seed])
    face([[-.006 * x, .1, -.006 * z], [.006 * x, .1, .006 * z], [0, .37, 0]], [z, .6, x], [beak, beak, beak])
  }
  for (let i = 0; i < rays; i++) {
    const a = 2 * PI * i / rays, r = .155 + .016 * (i % 2), y = .435 - .014 * (i % 3), x = cos(a), z = sin(a)
    const w = wide / 2
    face([[-z * w, .355, x * w], [z * w, .355, -x * w], [x * r, y, z * r]], [x * .35, 1, z * .35], [root, root, silk])
    // Fine side hairs make the tips look soft.
    const m = r * .62, h = .355 + (y - .355) * .5
    face([[x * m, h, z * m], [x * m - z * w * .7, h, z * m + x * w * .7], [x * r * .96 - z * .03, y + .008, z * r * .96 + x * .03]], [x * .35, 1, z * .35], [silk, silk, silk])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  flying.set(key, g)
  return g
}

// Where the seeds sit on the head, evenly spread all round.
export const seat = .075
export function seedSeats(count) {
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - 2 * (i + .5) / count, r = sqrt(1 - y * y), a = i * 2.39996
    return new T.Vector3(cos(a) * r, y, sin(a) * r)
  }).filter(d => d.y > -.93)
}

// What is left after a good puff: a pale knob over the folded bracts.
let bare
export function bareGeometry() {
  if (bare) return bare
  const knob = painted(new T.IcosahedronGeometry(.082, 2).scale(1, .8, 1), (x, y, z, i) => i % 5 ? 0xf0eedb : 0xb8b196)
  const bracts = []
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * PI / 9, x = cos(a), z = sin(a), g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([x * .05 - z * .022, -.04, z * .05 + x * .022, x * .05 + z * .022, -.04, z * .05 - x * .022, x * .1, -.17, z * .1], 3))
    g.setAttribute('normal', new T.Float32BufferAttribute([x, .3, z, x, .3, z, x, .3, z], 3))
    bracts.push(painted(g, () => 0x7f9a4c))
  }
  return bare = mergeGeometries([knob.index ? knob.toNonIndexed() : knob, ...bracts])
}

// A whole clock, about one unit across. The far one is a woolly ball.
const clocks = {}
export const clockSize = .084
export function clockGeometry(fine = true) {
  if (clocks[fine]) return clocks[fine]
  const parts = [bareGeometry()], turn = new T.Quaternion(), matrix = new T.Matrix4(), one = new T.Vector3(1, 1, 1)
  if (fine) {
    const seed = seedGeometry(9, .027)
    for (const d of seedSeats(66))
      parts.push(seed.clone().applyMatrix4(matrix.compose(d.clone().multiplyScalar(seat), turn.setFromUnitVectors(up, d), one)))
  } else {
    parts.push(painted(new T.IcosahedronGeometry(.36, 1), (x, y) => blend(0xd2d5c8, 0xf6f7f2, .5 + y)))
    const position = [], normal = []
    for (const d of seedSeats(40)) {
      const side = d.clone().cross(Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : up).normalize(), other = d.clone().cross(side)
      for (let i = 0; i < 3; i++) {
        const a = 2 * PI * i / 3, out = side.clone().multiplyScalar(cos(a)).addScaledVector(other, sin(a))
        const across = d.clone().cross(out), foot = d.clone().multiplyScalar(.33)
        for (const p of [foot.clone().addScaledVector(across, .03), foot.clone().addScaledVector(across, -.03), d.clone().multiplyScalar(.47).addScaledVector(out, .13)]) {
          position.push(p.x, p.y, p.z)
          normal.push(d.x, d.y + .4, d.z)
        }
      }
    }
    const spikes = new T.BufferGeometry()
    spikes.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    spikes.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    parts.push(painted(spikes, () => 0xffffff))
  }
  for (const g of parts) g.deleteAttribute('uv')
  return clocks[fine] = mergeGeometries(parts)
}

function goldGeometry() {
  const position = [], normal = [], color = [], c = new T.Color()
  for (let i = 0; i < 40; i++) {
    const f = sqrt((i + .5) / 40), a = i * 2.39996, x = cos(a), z = sin(a), r = .5 * f, w = .06
    const hues = i < 12 ? [0xd79a17, 0xd79a17, 0xf0bd2c] : [0xe0a91c, 0xe0a91c, 0xf8d543]
    const y = .3 - .2 * f * f
    ;[[x * r * .3 - z * w, .05, z * r * .3 + x * w], [x * r * .3 + z * w, .05, z * r * .3 - x * w], [x * r + .03 * z, y, z * r - .03 * x]].forEach((p, j) => {
      position.push(...p)
      normal.push(x * .3, 1, z * .3)
      c.set(hues[j])
      color.push(c.r, c.g, c.b)
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  return g
}

export function dandelionGeometry(fine = true) {
  const b = builder(), rand = seeded(6221), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const root = new T.Vector3(0, -.03, 0), gold = goldGeometry()
  // A flat rosette of toothed leaves.
  for (let i = 0; i < (fine ? 8 : 6); i++) {
    const a = i * 2.4 + .4 * rand(), size = .19 - .05 * rand()
    b.leaf(v(.012, .006, a), a, .52 - .3 * rand(), size, size * .36, { region: 'dandelion', droop: .32, fold: .3, wave: .06, across: 2, along: fine ? 5 : 3 })
  }
  for (let k = 0; k < 3; k++) {
    const a = .5 + k * 2.2, r = .035 + .035 * k, h = .295 - .045 * k, top = v(r, h, a), axis = v(.22, 1, a).normalize()
    b.tube([root, v(r * .3, h * .55, a), top], [.0034, .0026], [0xa39a68, 0xb4c678], part.stalk, k, fine ? 5 : 3)
    b.add(clockGeometry(fine), top, axis, clockSize, part.clock, k)
    b.add(gold, top, axis, .046, part.flower, k)
  }
  return b.geometry()
}

// The clock in the hand. Its seeds are separate, and leave from the far side.
export function clockModel(count = 118) {
  const model = new T.Group(), hold = .165
  const stem = (x, z, h) => {
    const b = builder()
    b.tube([new T.Vector3(0, -.075, 0), new T.Vector3(x * .3, h * .5, z * .3), new T.Vector3(x, h, z)], [.0036, .0028], [0xa9b468, 0xc6d487], part.stalk, 0, 7)
    const mesh = new T.Mesh(b.geometry(), looseMaterial())
    mesh.geometry.deleteAttribute('uv')
    return mesh
  }
  const head = new T.Group(), knob = new T.Mesh(bareGeometry(), looseMaterial())
  head.position.y = hold
  head.scale.setScalar(clockSize)
  const seats = seedSeats(count).map((d, i) => ({ d, order: .8 * d.y - .6 * d.x - .35 * d.z + .6 * sin(i * 12.9) })).sort((a, b) => a.order - b.order)
  const seeds = new T.InstancedMesh(seedGeometry(15, .017), looseMaterial(), seats.length)
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1)
  const roll = new T.Quaternion()
  seats.forEach(({ d }, i) => {
    // A little variation in the silk, still leaving from the same seats.
    turn.setFromUnitVectors(up, d).multiply(roll.setFromAxisAngle(up, i * 2.4))
    one.y = .966 + .034 * sin(i * 7.13)
    seeds.setMatrixAt(i, matrix.compose(d.clone().multiplyScalar(seat), turn, one))
  })
  seeds.frustumCulled = false
  head.add(knob, seeds)
  model.add(stem(0, 0, hold), head)
  // The rest of the bunch.
  const spare = [[.052, .018, .118, -.42], [-.047, .02, .126, .36]].map(([x, z, h, lean]) => {
    const other = new T.Group(), clock = new T.Mesh(clockGeometry(true), looseMaterial())
    clock.position.set(x, h, z)
    clock.rotation.z = lean
    clock.scale.setScalar(clockSize * .94)
    other.add(stem(x, z, h), clock)
    model.add(other)
    return other
  })
  model.userData.head = head
  model.userData.show = (left, bunch = 1) => {
    seeds.count = round(seats.length * left)
    seeds.visible = seeds.count > 0
    spare.forEach((other, i) => { other.visible = bunch > i + 1 })
  }
  model.userData.show(1)
  return model
}
// Silk in the light: brighter than anything matt.
let silken
export function silkMaterial() {
  if (!silken) {
    silken = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    silken.color.setScalar(1.7)
    silken.userData.unpainted = true
  }
  return silken
}
export function seedModel() {
  const mesh = new T.Mesh(seedGeometry(13, .026), silkMaterial())
  mesh.scale.setScalar(clockSize * 1.5)
  return mesh
}

export function burdockGeometry(fine = true) {
  const b = builder(), rand = seeded(9043), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const root = new T.Vector3(0, -.05, 0)
  // Big ground leaves on thick stalks.
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + .4 * rand(), low = i / 7, r = .13 + .17 * low, h = .34 - .22 * low + .05 * rand()
    const size = .56 - .1 * rand()
    b.tube([root, v(r * .45, h * .75, a), v(r, h, a)], [.013, .008], 0xa8ac72, part.leaf, 0, 4)
    b.leaf(v(r, h, a), a, .42 - .3 * low, size, size * .84, { region: 'burdock', droop: .36, fold: .2, wave: .035, roll: .12 * (rand() - .5), across: 4, along: 6 })
  }
  // The stem branches near the top. Heads come in threes at the ends, so
  // one pull takes one bunch.
  const stem = [root, v(.02, .45, 1), v(.05, .86, 1.4), v(.035, 1.24, 2)]
  b.tube(stem, [.017, .009], [0x8c8a58, 0x8a6a55], part.stem, 0, 6)
  for (let i = 0; i < 4; i++) {
    const a = .4 + i * 2.4, y = .62 + i * .13
    const size = .25 - .035 * i
    b.leaf(v(.04, y, a), a, .5, size, size * .72, { region: 'burdock', droop: .45, fold: .2, wave: .03, id: part.frond, across: 2, along: 4 })
  }
  // As many as `headCount` in foragePlan.js.
  for (let j = 0; j < 4; j++) {
    const a = j * 2.4 + .3, y = [1.24, 1.0, .86, .74][j], r = [.05, .24, .3, .33][j], h = y + [.17, .24, .2, .17][j]
    const foot = new T.CatmullRomCurve3(stem).getPoint(min(1, y / 1.26)), fork = v(r, h, a)
    b.tube([foot, foot.clone().lerp(fork, .5).add(v(.03, -.03, a)), fork], [.0085, .005], [0x8a6a55, 0x8f8b5a], part.stem, 0, 5)
    for (let i = 0; i < 3; i++) {
      const t = a + (i - 1) * 1.5, out = i ? .062 : .026
      const head = fork.clone().add(v(out, .052 - .03 * (i % 2) + .012 * j, t)), lean = v(.55, 1, t)
      b.tube([fork, head], [.0042, .0032], 0x8f8b5a, part.stem, 0, 4)
      b.add(burGeometry(false, fine, false), head.addScaledVector(lean.clone().normalize(), .35 * burSize), lean, burSize * (1.02 - .07 * i), part.fruit, 3 * j + i)
    }
  }
  return b.geometry()
}

// A tuft of stinging nettle: straight square stems with toothed leaves in
// pairs, each pair across the one below, and strings of tiny flowers that hang
// from the upper joints.
export function nettleClump(fine = true) {
  const b = builder(), rand = seeded(7027), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const count = fine ? 7 : 6, greens = [0xffffff, 0xeaf3d6, 0xd6e8c0, 0xc6dfb4]
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + .7 * rand(), r = .23 * sqrt((i + .2) / count), h = 1.16 - .5 * r / .23 * rand() - .16 * rand(), turn = 2 * PI * rand()
    const lean = .05 + .1 * rand(), foot = v(r, -.05, a), top = v(r + lean * h, h, a)
    const at = f => foot.clone().lerp(top, f).add(v(-.02 * sin(PI * f), 0, a))
    b.tube(fine ? [foot, at(.5), top] : [foot, top], [.0058, .0026], [0x6f7f45, 0x7f9a4e], part.stem, 0, fine ? 4 : 3)
    const pairs = fine ? 10 : 7
    for (let j = 0; j < pairs; j++) {
      // Leaves are largest a third of the way down, and stand up round the tip.
      const f = .2 + .8 * ((j + .55) / pairs) ** .86, young = max(0, (f - .8) / .2), joint = at(min(1, f)), across = turn + j * PI / 2
      const size = (fine ? .128 : .158) * (.72 + .34 * sin(PI * min(1, f * .86))) * (1 - .58 * young) * (.9 + .22 * rand())
      const id = f < .52 ? part.frond : part.leaf
      for (const side of [0, PI]) {
        const t = across + side + .3 * (rand() - .5), pitch = .34 + .75 * young - .3 * rand(), arm = joint.clone().add(v(.026 * (1 - .8 * young), .012, t))
        if (fine) b.tube([joint, arm], [.0016, .0012], 0x7f9a4e, id, 0, 3)
        b.leaf(arm, t, pitch, size, size * .62, { region: 'nettle', droop: .5 - .3 * young, fold: .22, roll: .16 * (rand() - .5), hex: greens[floor(4 * rand())], id, across: 2, along: fine ? 3 : 2 })
        // Beaded strings, a few from every joint.
        if (f < .5 || f > .95) continue
        for (let k = 0; k < (fine ? 3 : 1); k++) {
          const c = t + (k - 1) * .62 + (fine ? 0 : .7), long = (.062 - .03 * young) * (.8 + .5 * rand()), hue = [0xa9b077, 0xc3bf92, 0xb6b382][floor(3 * rand())]
          const out = joint.clone().add(v(.03, .004, c)), end = joint.clone().add(v(.04 + .012 * rand(), -long, c))
          b.tube([joint, out, end], fine ? [.0022, .0034] : [.0045, .0062], hue, part.tuft, k, 3)
          if (fine) for (let n = 0; n < 2; n++) {
            const from = out.clone().lerp(end, .3 + .35 * n)
            b.tube([from, from.clone().add(v(.014, -.014, c + (n ? 1.2 : -1.2)))], [.003, .0024], hue, part.tuft, k, 3)
          }
        }
      }
    }
  }
  return b.geometry()
}

// Greater plantain: a flat rosette of ribbed leaves on trodden ground and thin
// upright spikes. Three of the leaves are there for the picking.
export const plantainLeaves = 3
export function plantainRosette(fine = true) {
  const b = builder(), rand = seeded(8111), v = (r, y, a) => new T.Vector3(sin(a) * r, y, cos(a) * r)
  const greens = [0xffffff, 0xf0f5dc, 0xe0edcc]
  const count = fine ? 12 : 9
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + .35 * rand(), low = i / (count - 1), size = .2 - .062 * (1 - low) - .02 * rand(), wide = size * .64
    // The oldest leaves lie on the ground, the young ones in the middle stand.
    b.leaf(v(.008, .008 + .004 * i / count, a), a, .86 - .62 * low + .1 * rand(), size, wide, {
      region: 'plantain', droop: .44 - .2 * low, fold: .3 - .18 * low, wave: .035, roll: .12 * (rand() - .5), hex: greens[floor(3 * rand())],
      ...(i >= 3 && i < 3 + plantainLeaves ? { id: part.frond, k: i - 3 } : {}), across: fine ? 4 : 2, along: fine ? 6 : 3 })
  }
  for (let i = 0; i < (fine ? 5 : 4); i++) {
    const a = .9 + i * 2.1, h = .25 - .028 * i + .03 * rand(), r = .022 + .02 * rand()
    const foot = v(.006, -.01, a), neck = v(r * .9, h * .42, a), tip = v(r * 1.5, h, a)
    b.tube([foot, neck], [.0019, .0017], 0x8fa35a, part.stalk, 0, 3)
    if (fine) {
      const rows = 9
      for (let j = 0; j < rows; j++) {
        // Close-set little capsules, still in flower near the top.
        const p = neck.clone().lerp(tip, j / rows), q = neck.clone().lerp(tip, (j + 1.12) / rows), body = .0046 * (j < 1 ? .74 : j > rows - 2 ? .7 : 1)
        b.tube([p, q], [body * 1.14, body * .8], j > 5 && j < 8 ? 0x9a8f7a : j % 2 ? 0x74803f : 0x838b4c, part.stalk, 0, 6)
      }
    } else b.tube([neck, tip], [.0056, .0038], 0x7c8547, part.stalk, 0, 3)
  }
  return b.geometry()
}

// The plants of forageView.js by name. From farther off all but the low strawberries have a plainer shape.
export const forageShapes = { strawberry: strawberryGeometry }
for (const [name, make] of Object.entries({
  burdock: burdockGeometry, dandelion: dandelionGeometry, blueberry: blueberryBush, lingonberry: lingonberryBush,
  raspberry: raspberryCanes, nettle: nettleClump, plantain: plantainRosette,
})) {
  forageShapes[name] = () => make(true)
  forageShapes['far ' + name] = () => make(false)
}

// One plantain leaf by itself, stalk at the origin and the tip up +Y. It is
// pressed between two fingers, thrown to a friend or laid on a sting.
export const leafLong = .155
let picked
export function plantainLeaf() {
  if (picked) return picked
  const position = [], color = [], index = [], c = new T.Color(), across = 36, along = 28, half = .0425
  const sunlight = new T.Color(0x93b757), vein = new T.Color(0xb4c481)
  for (let i = 0; i <= along; i++) {
    const t = i / along, [wide] = plantainEdge(min(.99, t))
    for (let j = 0; j <= across; j++) {
      const s = 2 * j / across - 1, rib = j % 6 === 0 && j && j < across, middle = j === across / 2
      const reach = max(wide, .07) * half * (i === along ? .06 : 1)
      const edge = s ** 4, tissue = sin(PI * t) * wide
      const wave = sin(t * 38 + 3 * s) * edge * tissue, side = Math.abs(s)
      const thread = max(0, cos(54 * t - side * 13 + sin(6 * s))) ** 5
      const x = s * reach + .0013 * wave + .0016 * tissue * sin(7 * t)
      const z = .0055 * s * s * wide + .0113 * t * t - (middle ? .0016 : rib ? .0011 : .00025 * thread) * wide
      position.push(x, t * leafLong, z + .0025 * wave + .0018 * s * tissue * cos(8 * t))
      c.set(middle || t < .16 ? 0xa9bd6c : rib ? 0x86a953 : 0x588a37)
        .lerp(sunlight, .25 * t + .18 * sin(j * .7 + i * .8) * cos(j + i * .47) + .3 * edge)
        .lerp(vein, .22 * thread * tissue)
      color.push(c.r, c.g, c.b)
      if (i && j) {
        const q = position.length / 3 - 1, d = across + 1
        index.push(q - d - 1, q - d, q, q - d - 1, q, q - 1)
      }
    }
  }
  picked = new T.BufferGeometry()
  picked.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  picked.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  picked.setIndex(index)
  picked.computeVertexNormals()
  return picked
}

// Lit like the rest of the plants, but the underside of a leaf stays bright.
export function plantMaterial(season, breeze) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: .42, map: typeof document === 'undefined' ? null : leafSheet() })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'forage'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { season, forageBreeze: breeze })
    shader.vertexShader = `
      attribute vec2 part;
      // Bits of what is left to pick, a seed, the drawing distance and the kind.
      attribute vec4 trait;
      uniform vec3 season;
      uniform float forageBreeze;
      varying vec3 vForage;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      {
        float id = part.x, kind = trait.w, summer = 1. - season.x - season.y - season.z;
        bool left = mod(floor(trait.x / exp2(part.y) + .001), 2.) > .5;
        vec3 root = instanceMatrix[3].xyz;
        float grow = 1. - smoothstep(.82, 1., distance(cameraPosition, root) / trait.z);
        if (kind > 6.5) {
          // Plantain dies back under the snow. The spikes come up in summer.
          if (season.z > .5) grow = 0.;
          if (id == 7. && !left) grow = 0.;
          if (id == 5.) grow *= season.x > .5 ? 0. : 1.;
          else grow *= 1. - .22 * season.x;
          transformed.xz += vec2(1., .42) * .22 * transformed.y * transformed.y * sin(forageBreeze * 2.1 - dot(root.xz, vec2(.36, .18)) + trait.y * 5.);
        } else if (kind > 5.5) {
          // Nettles are knee-high in spring. Bare stalks stand through the winter.
          if (season.z > .5 && id != 1.) grow = 0.;
          if (id == 6.) grow *= summer > .5 || season.y > .5 ? 1. : 0.;
          if (id == 7. && season.y > .5) grow = 0.;
          transformed *= mix(vec3(1.), vec3(.84, .46, .84), season.x);
          transformed.y *= 1. - .1 * season.z;
          transformed.xz += vec2(.7, -.5) * season.z * .16 * transformed.y * (trait.y - .4);
          transformed.xz += vec2(1., .42) * .022 * transformed.y * transformed.y *
            sin(forageBreeze * 1.6 - dot(root.xz, vec2(.36, .18)) + trait.y * 5.);
        } else if (kind > 4.5) {
          // Lingonberries are pale in summer and red in autumn.
          if (season.z > .5) grow = 0.;
          if (id == 2.) grow *= season.x < .5 && left ? 1. - .2 * summer : 0.;
          if (id == 4.) grow *= season.x;
          transformed.xz += vec2(.6, .25) * .02 * transformed.y * sin(forageBreeze * 1.7 + root.x * 3. + trait.y * 6.);
        } else if (kind > 3.5) {
          // Bare canes are all that is left in winter.
          if (season.z > .5 && id != 1.) grow = 0.;
          if (id == 0.) grow *= 1. - .14 * season.x;
          if (id == 2.) grow *= summer > .5 && left ? 1. : 0.;
          if (id == 3. || id == 6.) grow *= summer > .5 ? 1. : 0.;
          if (id == 4.) grow *= season.x;
          transformed.xz += vec2(1., .42) * .024 * transformed.y * transformed.y *
            sin(forageBreeze * 1.6 - dot(root.xz, vec2(.36, .18)) + trait.y * 5.);
        } else if (kind > 2.5) {
          if (season.z > .5) grow = 0.;
          if (id == 2.) grow *= season.x < .5 && left ? 1. : 0.;
          if (id == 4.) grow *= season.x;
          transformed.xz += vec2(.6, .25) * .035 * transformed.y * sin(forageBreeze * 1.7 + root.x * 3. + trait.y * 6.);
        } else if (kind > 1.5) {
          bool white = summer > .5 || (season.x > .5 && part.y < .5);
          if (season.z > .5) grow = 0.;
          if (id > .5 && (!left || season.y > .5)) grow = 0.;
          if ((id == 8. && !white) || (id == 4. && white)) grow = 0.;
          transformed.xz += vec2(1., .42) * .32 * transformed.y * transformed.y * sin(forageBreeze * 1.9 - dot(root.xz, vec2(.36, .18)) + trait.y * 5.);
        } else if (kind > .5) {
          bool stands = season.x < .5;
          if (id < .5) {
            // The leaves go limp in autumn and rot away under the snow.
            transformed.y *= 1. - .42 * season.y;
            if (season.z > .5) grow = 0.;
            grow *= 1. - .3 * season.x;
          } else if (id > 6.5) grow *= stands && season.z < .5 ? 1. : 0.;
          else if (!stands || ((id == 2. || id == 6.) && !left) || (id == 6. && summer < .5)) grow = 0.;
          transformed.xz += vec2(1., .42) * .017 * transformed.y * transformed.y *
            sin(forageBreeze * 1.5 - dot(root.xz, vec2(.36, .18)) + trait.y * 5.);
        } else {
          if (season.z > .5) grow = 0.;
          if (id == 2. || id == 3.) grow *= summer > .5 && left ? 1. : 0.;
          if (id == 4.) grow *= season.x;
          if (id == 5.) grow *= season.y > .5 ? 0. : 1.;
          transformed.xz += vec2(.6, .25) * .05 * transformed.y * sin(forageBreeze * 1.7 + root.x * 3. + trait.y * 6.);
        }
        transformed = grow > 0. ? transformed * mix(.35, 1., grow) : vec3(0., -.05, 0.);
        vForage = vec3(id, trait.y, kind);
      }
    `)
    shader.fragmentShader = 'uniform vec3 season;\nvarying vec3 vForage;\n' + shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        {
          float id = floor(vForage.x + .5), tone = vForage.y, burdock = 1. - step(.5, abs(vForage.z - 1.)), bright = dot(diffuseColor.rgb, vec3(.3, .59, .11));
          vec3 c = diffuseColor.rgb;
          if (vForage.z > 6.5) {
            c *= .86 + .28 * tone;
            c = mix(c, c * vec3(1.1, 1.14, .82), season.x);
            c = mix(c, (id == 5. ? vec3(1.25, .85, .5) : mix(vec3(1.35, .8, .36), vec3(1.25, 1.02, .3), tone)) * bright, season.y * (id == 5. ? .8 : .42 + .4 * tone));
          } else if (vForage.z > 5.5) {
            c *= .84 + .26 * tone;
            if (id == 1. || id == 6.) c = mix(c, (id == 1. ? vec3(1.15, .92, .66) : vec3(.82, .56, .3)) * bright, min(1., .8 * season.y + season.z));
            else {
              c = mix(c, c * vec3(1.16, 1.12, .82), season.x);
              c = mix(c, vec3(2.1, 1.62, .42) * bright, season.y * (.45 + .5 * tone));
            }
          } else if (id == 0. || id == 7.) {
            c *= .82 + .3 * tone;
            c = mix(c, c * vec3(1.12, 1.16, .8), season.x);
            vec3 old = vForage.z > 3.5 ? mix(vec3(1.75, 1.3, .36), vec3(1.7, .74, .3), smoothstep(.5, .95, tone))
              : vForage.z > 2.5 ? mix(vec3(2.2, .42, .24), vec3(1.7, .8, .24), smoothstep(.6, 1., tone)) : burdock > .5 ? mix(vec3(1.5, .98, .42), vec3(1.05, .7, .38), tone) : mix(vec3(2.3, .5, .22), vec3(1.9, .98, .28), smoothstep(.55, .95, tone));
            c = mix(c, old * bright, season.y * (vForage.z > 4.5 ? .06 : vForage.z < .5 || vForage.z > 2.5 ? .9 : vForage.z < 1.5 ? .86 : .55));
            // Raspberry leaves are felted white underneath.
            if (vForage.z > 3.5 && vForage.z < 4.5 && gl_FrontFacing) c = mix(c, vec3(.5, .56, .44) * (.6 + bright), .62);
          } else if (vForage.z < .5 && (id == 2. || id == 4.)) {
            // Small and bright, so they catch the eye even in the shade.
            c *= 1.3;
          } else if (vForage.z > 2.5) {
            // Berries and flowers stay easy to spot in the shade.
            if (id == 2. && vForage.z > 4.5) c = mix(vec3(.6, .66, .4) * (.55 + bright), c, season.y);
            c *= id == 1. || id == 5. ? 1. : id == 2. ? 1.5 : 1.25;
          } else if (vForage.z > 1.5) {
            c *= id == 8. ? 2.1 : id == 4. ? 1.2 : 1.;
          } else if (vForage.z > .5) {
            c = mix(c, vec3(1.25, .86, .53) * (bright * .8 + .03), min(1., season.y + season.z) * .94);
          }
          diffuseColor.rgb = c;
        }
      `)
  }
  return material
}

// Loose berries and burs: in the hand, in the air, on a coat or on the ground.
let loose
export function looseMaterial() {
  if (!loose) {
    loose = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    loose.userData.unpainted = true
  }
  return loose
}
export function burModel(dry) {
  const mesh = new T.Mesh(burGeometry(!!dry), looseMaterial())
  mesh.scale.setScalar(burSize)
  return mesh
}
