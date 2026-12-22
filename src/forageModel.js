import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { headCount } from './foragePlan.js'

const { sin, cos, PI, sqrt, min, max } = Math
const up = new T.Vector3(0, 1, 0)

// The two leaves share a sheet with a white corner for everything plain.
const sheet = 512
const regions = { burdock: [4, 4, 320, 400], leaflet: [336, 4, 168, 212] }
const plain = [.84, .12]
export const part = { leaf: 0, stem: 1, fruit: 2, cup: 3, flower: 4, stalk: 5, tuft: 6, frond: 7 }

function seeded(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

// Both blades are drawn with the stalk at the bottom and the tip at the top.
function blade(g, [x, y, w, h], half, fill, edge, vein, veins, seed) {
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

function leafSheet() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = sheet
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
        vertex(p, n, (x + (s + 1) / 2 * w) / sheet, 1 - (y + (1 - t) * h) / sheet, hex, id, k)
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

// About one unit across and a little longer than wide, hanging from its cup.
// +Y is the end with the cup.
const berries = {}
export function berryGeometry(fine = true) {
  if (berries[fine]) return berries[fine]
  const outline = [[0, -.72], [.17, -.68], [.33, -.5], [.46, -.2], [.5, .06], [.44, .3], [.27, .45], [0, .47]]
  const body = painted(new T.LatheGeometry(outline.map(p => new T.Vector2(...p)), fine ? 18 : 8), (x, y, z) =>
    blend(blend(0xc40d18, 0xec2028, (y + .7) * 1.1), 0xff7a5a, (y - .16) * 2.1))
  const parts = [body]
  if (fine) {
    // Seeds sit on the skin in a spiral.
    for (let i = 0; i < 54; i++) {
      const y = -.6 + .95 * (i + .5) / 54, a = i * 2.39996
      let r = 0
      for (let j = 1; j < outline.length; j++) {
        const [r0, y0] = outline[j - 1], [r1, y1] = outline[j]
        if (y >= y0 && y <= y1) r = r0 + (r1 - r0) * (y - y0) / (y1 - y0)
      }
      parts.push(painted(new T.IcosahedronGeometry(.026, 0).scale(1, 1.6, 1).translate(cos(a) * r, y, sin(a) * r).toNonIndexed(), () => 0xf3c45c))
    }
  }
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
  const tag = (list, id) => list.map(g => {
    const flat = g.index ? g.toNonIndexed() : g
    return flat.setAttribute('part', new T.Float32BufferAttribute(new Float32Array(flat.attributes.position.count).fill(id), 1))
  })
  return berries[fine] = mergeGeometries([...tag(parts, part.fruit), ...tag(cup, part.cup)])
}

// The round head of burdock: overlapping hooked scales, and in summer a tuft
// of purple flowers with pale tips on top. About one unit across.
const burs = new Map()
export function burGeometry(dry = false, fine = true) {
  const key = `${dry}${fine}`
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
  const core = new T.IcosahedronGeometry(.33, fine ? 2 : 1).toNonIndexed(), p = core.attributes.position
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
    const base = d.clone().multiplyScalar(.31), wide = fine ? .036 : .055
    const mid = d.clone().multiplyScalar(.43).addScaledVector(rise, .03), end = d.clone().multiplyScalar(.52).addScaledVector(rise, .015)
    const n = d.clone().addScaledVector(up, .25).normalize()
    const l = base.clone().addScaledVector(side, wide), m = base.clone().addScaledVector(side, -wide)
    if (fine) {
      const thin = .012
      const u = mid.clone().addScaledVector(side, thin), w = mid.clone().addScaledVector(side, -thin)
      const hook = end.clone().addScaledVector(rise, -.05).addScaledVector(d, .012)
      face(l, m, u, n, [scale, scale, tip])
      face(m, w, u, n, [scale, tip, tip])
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
export const berrySize = .031, burSize = .056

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
  for (let j = 0; j < headCount / 3; j++) {
    const a = j * 2.4 + .3, y = [1.24, 1.0, .86, .74][j], r = [.05, .24, .3, .33][j], h = y + [.17, .24, .2, .17][j]
    const foot = new T.CatmullRomCurve3(stem).getPoint(min(1, y / 1.26)), fork = v(r, h, a)
    b.tube([foot, foot.clone().lerp(fork, .5).add(v(.03, -.03, a)), fork], [.0085, .005], [0x8a6a55, 0x8f8b5a], part.stem, 0, 5)
    for (let i = 0; i < 3; i++) {
      const t = a + (i - 1) * 1.5, out = i ? .062 : .026
      const head = fork.clone().add(v(out, .052 - .03 * (i % 2) + .012 * j, t)), lean = v(.55, 1, t)
      b.tube([fork, head], [.0042, .0032], 0x8f8b5a, part.stem, 0, 4)
      b.add(burGeometry(false, fine), head.addScaledVector(lean.clone().normalize(), .35 * burSize), lean, burSize * (1.02 - .07 * i), part.fruit, 3 * j + i)
    }
  }
  return b.geometry()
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
        float id = part.x, burdock = trait.w, summer = 1. - season.x - season.y - season.z;
        bool left = mod(floor(trait.x / exp2(part.y) + .001), 2.) > .5;
        vec3 root = instanceMatrix[3].xyz;
        float grow = 1. - smoothstep(.82, 1., distance(cameraPosition, root) / trait.z);
        if (burdock > .5) {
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
        vForage = vec3(id, trait.y, burdock);
      }
    `)
    shader.fragmentShader = 'uniform vec3 season;\nvarying vec3 vForage;\n' + shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        {
          float id = floor(vForage.x + .5), tone = vForage.y, bright = dot(diffuseColor.rgb, vec3(.3, .59, .11));
          vec3 c = diffuseColor.rgb;
          if (id == 0. || id == 7.) {
            c *= .82 + .3 * tone;
            c = mix(c, c * vec3(1.12, 1.16, .8), season.x);
            vec3 old = vForage.z > .5 ? mix(vec3(1.5, .98, .42), vec3(1.05, .7, .38), tone) : mix(vec3(2.3, .5, .22), vec3(1.9, .98, .28), smoothstep(.55, .95, tone));
            c = mix(c, old * bright, season.y * (vForage.z > .5 ? .86 : .9));
          } else if (vForage.z < .5 && (id == 2. || id == 4.)) {
            // Small and bright, so they catch the eye even in the shade.
            c *= 1.3;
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
