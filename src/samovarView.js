import * as T from 'three'
import { timeStamp } from './deskCarbon.js'
import { merge, part, solid } from './foodParts.js'
import { story } from './gameMode.js'
import { lamplit } from './roomLamps.js'
import { samovarAt, samovarYaw } from './samovarPlan.js'

// Millimetres on the ticket shelf. The tap faces the waiting room (+Z).
const { PI, sin, cos, min, max } = Math
const gold = 0xf0be65, dark = 0x714022, wood = 0x42261e, blue = 0x204d83
const milk = 0xfff5d9, teal = 0x174e50, nickel = 0xb9c8c8, iron = 0x39444d
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const bead = (x, y, z, a, b, c, color) =>
  part(new T.SphereGeometry(1, 10, 6), color).scale(a, b, c).translate(x, y, z)
const bend = (points, r, color) => part(new T.TubeGeometry(
  new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 14, r, 8), color)
const rim = (y, r, h, color = gold) =>
  solid([[y - h, r - 2], [y, r], [y + h, r - 2]], color, 32)

// Broad reflections of the windows in the turned brass.
const shade = new T.Color()
function brass(x, y, z) {
  const a = Math.atan2(x, z) + .0005 * y
  return shade.set(0xd69a45).multiplyScalar(.85 + .28 * sin(4 * a) + .23 * cos(9 * a) + .1 * sin(14 * a))
}

function urn() {
  const parts = [
    solid([[20, 0], [20, 92], [25, 95], [31, 93], [37, 79], [44, 70]], brass),
    solid([[39, 74], [48, 70], [81, 62], [86, 52]], teal),
    solid([[78, 63], [84, 65], [89, 48], [102, 45], [112, 63], [122, 70],
      [143, 88], [174, 102], [222, 109], [278, 112], [349, 109], [394, 100],
      [423, 89], [435, 83]], brass, 48),
    rim(36, 84, 3), rim(80, 66, 3), rim(110, 64, 4), rim(120, 73, 3, dark),
    rim(228, 112, 3), rim(235, 112, 2, dark), rim(338, 112, 2, dark), rim(345, 112, 3),
    // The lid, two turned knobs and the perforated crown under the teapot.
    solid([[431, 87], [434, 106], [440, 108], [443, 104], [446, 85], [457, 61], [461, 48]], brass),
    rim(441, 108, 2), solid([[459, 52], [489, 52]], dark, 24),
    solid([[487, 52], [492, 63], [497, 63], [497, 0]], brass),
  ]
  for (const side of [-1, 1]) {
    for (const z of [-51, 51]) parts.push(solid([[0, 18], [5, 19], [14, 12], [21, 18]],
      brass, 10).translate(57 * side, 0, z))
    parts.push(solid([[441, 8], [453, 7], [463, 13], [470, 10], [473, 0]], wood, 12).translate(80 * side, 0, 0))
    for (const y of [258, 330]) {
      parts.push(bead(side * 107, y, 0, 10, 18, 17, dark),
        bend([[109 * side, y, 0], [152 * side, y, 0], [172 * side, y + 6, 0]], 7, gold))
    }
    parts.push(solid([[255, 0], [255, 11], [267, 12], [280, 16], [315, 16],
      [331, 12], [344, 12], [347, 0]], wood, 12).translate(side * 172, 0, 0))
    for (const y of [266, 336]) parts.push(rim(y, 15, 4).translate(side * 172, 0, 0))
  }
  const flute = bend([[0, 133, 78], [0, 155, 95], [0, 179, 103], [0, 209, 108]], 2.4, gold)
  for (let i = 0; i < 24; i++) {
    const a = i * PI / 12
    parts.push(box(0, 474, 53, 6, 30, 5, gold).rotateY(a),
      box(0, 61, 66, 3, 31, 3, brass).rotateX(-.22).translate(0, -13, 15).rotateY(a))
    if (i > 1 && i < 23) parts.push(flute.clone().rotateY(a))
  }
  // The enamel time plate sits on two riveted lugs above the tap.
  parts.push(box(0, 380, 102, 119, 58, 28, dark), box(0, 380, 116, 126, 61, 4, gold),
    box(0, 380, 118, 121, 56, 3, teal), box(0, 380, 120, 106, 43, 2, milk))
  for (const x of [-47, 47]) parts.push(bead(x, 380, 121, 3, 3, 2, brass))
  return merge(parts)
}

// Blue sprigs on the little pot of strong tea warming on the crown.
function pot() {
  const parts = [
    solid([[497, 0], [497, 39], [502, 42], [509, 41], [523, 57], [544, 64],
      [558, 64], [577, 55], [584, 43], [590, 42]], milk, 28),
    solid([[589, 44], [594, 45], [600, 31], [606, 0]], milk, 28),
    rim(502, 44, 2, blue), rim(591, 46, 3, blue), bead(0, 609, 0, 12, 10, 12, blue),
    bend([[-46, 519, 0], [-85, 523, 0], [-98, 562, 0], [-87, 578, 0], [-49, 575, 0]], 7, blue),
    bend([[51, 530, 0], [80, 542, 0], [102, 578, 0], [119, 587, 0]], 10, milk),
    bead(119, 588, 0, 10, 3, 10, blue),
  ]
  const sprig = merge([
    bead(0, 552, 64, 5, 5, 2, blue),
    ...[-1, 1].map(sign => bead(0, 0, 0, 8, 3, 2, blue).rotateZ(.62 * sign).translate(sign * 9, 542, 63)),
  ])
  for (let i = 0; i < 10; i++) parts.push(sprig.clone().rotateY(i * PI / 5))
  return merge(parts)
}

function spout() {
  // A bracket on the foot catches drips just over the edge of the shelf.
  const parts = [
    box(0, 23, 139, 43, 10, 123, dark),
    solid([[16, 0], [16, 39], [24, 49], [30, 50], [32, 46], [29, 44], [28, 0]], brass, 24).translate(0, 0, 220),
    solid([[29, 42], [30, 42], [30, 0]], iron, 20).translate(0, 0, 220),
    solid([[0, 29], [10, 26], [16, 17], [32, 13], [76, 10], [84, 14], [116, 14]],
      brass, 16).rotateX(PI / 2).translate(0, 191, 98),
    solid([[148, 10], [152, 13], [156, 10], [178, 12], [185, 17], [197, 17],
      [204, 13], [207, 16], [212, 16], [212, 0]], brass, 16).translate(0, 0, 220),
    rim(207, 17, 2).translate(0, 0, 220),
  ]
  for (let j = -3; j <= 3; j++) parts.push(box(0, 31, 220 + j * 11, 2 * Math.sqrt(42 ** 2 - (j * 11) ** 2), 2, 5, nickel))
  return merge(parts)
}

function valve() {
  return merge([
    solid([[-3, 8], [20, 8], [26, 12], [29, 0]], gold, 12),
    ...[-1, 1].flatMap(s => [box(s * 16, 21, 0, 29, 8, 10, dark), bead(s * 34, 22, 0, 17, 11, 10, wood)]),
    bead(0, 29, 0, 7, 4, 7, 0x982f1e),
  ])
}

// Faceted glass in a pierced nickel holder with a flared foot.
function glass() {
  const pieces = [
    solid([[0, 41], [4, 43], [8, 37], [15, 36]], nickel, 16),
    solid([[55, 37], [61, 38], [66, 36]], nickel, 16),
    rim(12, 38, 2), rim(61, 39, 2),
    bend([[34, 16, 0], [55, 20, 0], [63, 58, 0], [54, 74, 0], [34, 61, 0]], 3.6, nickel),
    solid([[7, 0], [7, 29], [103, 32], [103, 0]], (x, y) => y < 50 ? 0x6f2108 : 0xc56612, 16),
    rim(118, 36, 1.6, 0xeaf5f4),
  ]
  for (let i = 0; i < 12; i++) for (const s of [-1, 1])
    pieces.push(box(0, 0, 36, 3, 49, 3, nickel).rotateZ(s * .4).translate(0, 35, 0).rotateY(i * PI / 6))
  return merge(pieces).translate(245, 0, 20)
}

function saucer() {
  return merge([
    solid([[1, 0], [1, 37], [13, 66], [16, 66], [6, 36], [6, 0]], milk, 24),
    rim(15, 67, 2, blue), rim(11, 51, 1, blue),
    box(-11, 16, -7, 20, 20, 20, 0xfffced), box(11, 16, -7, 20, 20, 20, 0xf4ecda),
    box(-2, 16, 15, 20, 20, 20, 0xfffced),
  ]).translate(-231, 0, 46)
}

function frost(melt) {
  const ring = new T.RingGeometry(melt ? 98 : 50, 122, 56).rotateX(-PI / 2)
  const p = ring.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), edge = 1 + .028 * sin(17 * a) + .035 * cos(9 * a)
    p.setXYZ(i, p.getX(i) * edge, 1, p.getZ(i) * edge * .88)
  }
  const ice = part(ring, (x, y, z) => sin(x + 4 * z) > .35 ? 0xc1d5df : 0xe7edef)
  if (!melt) return ice
  return merge([ice, part(new T.CircleGeometry(104, 36), 0x88877e).rotateX(-PI / 2).scale(1, 1, .88).translate(0, .6, 0)])
}

// Two soft curls on a single moving strip mesh. Fade across each strand
// as well as towards its free end.
function vapour() {
  const count = 24, positions = new T.BufferAttribute(new Float32Array((count + 1) * 18), 3)
  const alpha = [], indices = []
  for (let i = 0; i <= count * 2 + 1; i++) {
    const step = i % (count + 1), a = i * 3
    for (let j = 0; j < 3; j++) alpha.push(1, 1, 1, j === 1 ? .35 * sin(PI * step / count) : 0)
    if (step < count) for (const k of [a, a + 1]) indices.push(k, k + 1, k + 3, k + 1, k + 4, k + 3)
  }
  const shape = new T.BufferGeometry().setIndex(indices)
  shape.setAttribute('position', positions)
  shape.setAttribute('color', new T.Float32BufferAttribute(alpha, 4))
  shape.boundingSphere = new T.Sphere(new T.Vector3(180, 430, 0), 390)
  const steam = new T.Mesh(shape, new T.MeshBasicMaterial({
    color: 0xfff8e9, transparent: true, depthWrite: false, vertexColors: true, side: T.DoubleSide,
  }))
  steam.name = 'samovar steam'
  steam.userData.lamplit = false
  steam.material.forceSinglePass = true
  function curl(time) {
    for (let k = 0; k < 2; k++) for (let i = 0; i <= count; i++) {
      const t = i / count, phase = 9 * t - 2.6 * time + 3 * k
      const x = (k ? 245 : 119) + (sin(phase) * 19 + 6) * t
      const y = k ? 108 + t * 118 : 588 + t * 180
      for (const j of [-1, 0, 1]) positions.setXYZ(3 * (k * (count + 1) + i) + j + 1,
        x + j * (5 + 14 * t), y, k * 20 + 11 * t * cos(phase))
    }
    positions.needsUpdate = true
  }
  curl(0)
  return { steam, curl }
}

function make(scene) {
  const root = lamplit(new T.Group())
  root.name = 'station samovar'
  root.position.copy(samovarAt)
  root.rotation.y = samovarYaw
  root.scale.setScalar(.001)
  const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x584933, shininess: 48 })
  function mesh(name, shape, material = metal) {
    const m = new T.Mesh(shape, material)
    m.name = name
    root.add(m)
    return m
  }
  mesh('urn', merge([urn(), spout(), pot(), glass(), saucer()]))
  mesh('tea glass', solid([[7, 31], [116, 35]], 0xb2dded, 16).translate(245, 0, 20),
    new T.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: .27, flatShading: true }))
  const key = mesh('tap handle', valve())
  key.position.set(0, 211, 220)
  const cube = mesh('sugar', box(0, 0, 0, 20, 20, 20, 0xfffced))
  const time = t => timeStamp(t).translate(-19, -6, 0).scale(.86, .86, 1)
  const cold = time('05:59'), hot = time('06:01')
  const stamp = mesh('time plate', cold, new T.MeshLambertMaterial())
  stamp.position.set(0, 380, 122)
  const ice = frost(false), wet = frost(true)
  const ring = mesh('thaw', ice)
  const stream = mesh('trickle', solid([[0, 2.7], [1, 4]], 0xabdeea, 8),
    new T.MeshPhongMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: .75 }))
  const { steam, curl } = vapour()
  root.add(steam)
  root.traverse(m => { if (m.material && m !== steam) m.material.userData.cabin = true })
  scene.add(root)
  return { root, key, cube, stamp, cold, hot, ice, wet, ring, stream, steam, curl }
}

export function samovarView(scene, reduced) {
  let model
  return (s, time = 0) => {
    const near = s.mode === 'walk' && story() &&
      (s.x - samovarAt.x) ** 2 + (s.z - samovarAt.z) ** 2 <= 14 ** 2
    if (!near) {
      if (model) model.root.visible = false
      return
    }
    const { root, key, cube, stamp, cold, hot, ice, wet, ring, stream, steam, curl } = model ??= make(scene)
    root.visible = true
    const warm = !!s.samovarHot, left = s.samovarPour || 0, rattle = s.samovarRattle || 0
    stamp.geometry = warm ? hot : cold
    stamp.material.color.setHex(warm ? 0xaf3024 : 0x294a81)
    ring.visible = s.season === 3
    ring.geometry = warm ? wet : ice
    steam.visible = warm
    if (warm && !reduced) curl(time)
    // The fourth lump is still above the saucer when the water boils.
    cube.position.set(-231, warm ? 86 + (reduced ? 0 : 3 * sin(time * 3)) : 36, 40)
    cube.rotation.y = warm ? .62 : .29
    const open = reduced ? Number(left > 0) : T.MathUtils.smoothstep(min(left, .95 - left), 0, .16)
    key.rotation.y = 1.35 * open + (reduced ? 0 : .47 * rattle * sin(41 * rattle))
    const fall = t => min(1, max(0, t / .154)) ** 2
    const bottom = reduced ? 1 : fall(.88 - left), top = reduced ? 0 : fall(.16 - left)
    stream.visible = left > 0 && bottom > top
    if (stream.visible) {
      stream.position.set(0, 148 - bottom * 116, 220)
      stream.scale.y = (bottom - top) * 116
    }
  }
}
