import * as T from 'three'
import { barkTexture } from './branchAtlas.js'
import { treePose, variationOf, leavesOnly } from './treePlacement.js'
import { viewSlope, outsideView } from './spatialBatches.js'
import { shapeOf } from './treeKinds.js'
import { blossomGLSL } from './birdCherry.js'

const up = new T.Vector3(0, 1, 0)
const radial = (angle, distance, rise = 0) =>
  new T.Vector3(Math.cos(angle) * distance, rise, Math.sin(angle) * distance)

// One reusable tree per habit. Build in units of tree height, with y=0
// at the soil, so rotating a stand never changes its contact with a slope.
// The stem of a pine, a spruce, a birch or another leafy tree of unit height: where its
// middle is and how thick it is at each part of the height. `draw` bends it one way or the other.
const seedOf = type => 12381 + type * 781
const drawn = seed => (Math.imul(seed, 1664525) + 1013904223) >>> 0
function trunkShape(type, draw) {
  // On photographs from here pines of 14 to 18 m have trunks of 18 to 35 cm, birches and spruces of 15 to 30.
  const needles = type < 2 || type === 11 || type === 13, width = { 3: 0.017, 12: 0.0092, 14: 0.0085 }[type] ?? 0.0095
  const lean = (needles ? 0.014 : 0.037) * (draw - 0.4)
  return {
    width,
    stem: t => new T.Vector3(lean * t + Math.sin(t * 11) * width * 0.39, t, Math.sin(t * 8) * width * 0.42),
    // The last shoot runs out to a point.
    radius: t => width * (1 - 0.89 * t) * (1 + 0.74 * Math.max(0, 1 - Math.max(0, t) * 26)) * Math.min(1, Math.max(.05, (.985 - t) / .07)),
  }
}
// The same for one tree as it stands in the forest, `up` metres above its foot. It follows
// `treePose` and the leaning below, all but the wind.
export function standingStem(base, species, i) {
  const [x, , z, whole] = base.slice(4 * i, 4 * i + 4), [kind, hue, tone, spin] = species.slice(4 * i, 4 * i + 4), type = shapeOf(kind)
  const h = (whole - .08) / (1 + (kind < 3.5 ? .032 : .041)), slim = x < -1012 || x > -272 || z < -1745 || z > -640 ? 1 : .75
  const wide = (.82 + .36 * hue) * slim, a = 2 * Math.PI * spin, c = Math.cos(a), s = Math.sin(a), { stem, radius } = trunkShape(type, drawn(seedOf(type)) / 4294967296)
  return up => {
    const t = up / h, p = stem(t)
    return { x: x + (c * p.x - s * p.z) * h * wide + t * h * (hue - .5) * .071, z: z + (s * p.x + c * p.z) * h * wide + t * h * (tone - .5) * .071, r: radius(t) * h * wide }
  }
}

// The picture of a spray fills less than half of its square, so the graphics card would look at many
// points for nothing. Four corners on either side of the fold hold every twig: how far from the
// fold and how far along the spray. A bush shows one of the two leafy sprays, and the third
// outline holds both of them.
const square = [[0, 0], [1, 0], [1, 1], [0, 1]]
const outlines = [
  [[[0, 0], [.949, .284], [.655, .946], [0, .949]], [[0, 0], [.998, .318], [.768, .847], [0, 1]]],
  [[[0, 0], [.879, .171], [.755, .841], [0, 1]], [[0, 0], [.987, .175], [.986, .586], [0, .947]]],
  [[[0, 0], [.969, .022], [.998, .79], [0, 1]], [[0, 0], [.987, .09], [.986, .717], [0, 1]]],
]

// `limbs` collects where each branch leaves the stem, bends and ends, in heights of the tree.
// `whole` sprays keep their empty corners, so that a tree is as large as in its flat pictures.
export function treeShape(type, limbs, whole, thin = false) {
  const pine = type === 0,
    closed = type === 11,
    spruce = type === 1 || closed,
    birch = type === 2 || type === 14,
    slender = type === 12 || type === 14,
    young = type === 13,
    broad = !pine && !spruce
  let seed = seedOf(type)
  const random = () => (seed = drawn(seed)) / 4294967296
  const pos = [],
    normal = [],
    uv = [],
    faces = []
  function vertex(p, n, u, v, tile) {
    pos.push(...p)
    normal.push(...n)
    uv.push(u, v, tile)
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d)
  }
  // Overlap the joints. The bark coordinates continue up the central stem.
  function wood(a, b, r, s, sides = 4) {
    // In the small solid view the twigs are about a pixel wide. Keep
    // every fork and spray, with fewer sides around the narrow stems.
    if (thin) sides = Math.min(sides, r <= .007 ? 3 : r < .012 ? 4 : 6)
    const d = b.clone().sub(a).normalize()
    const across = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d))
    // A tip narrower than a third of a pixel can end at one vertex.
    const start = pos.length / 3, point = thin && s < .0015
    if (point) vertex(b, d, .5, b.y, -1)
    for (let j = 0; j <= sides; j++) {
      const n = across.clone().applyAxisAngle(d, (j * 2 * Math.PI) / sides)
      const rough = 1 + 0.085 * Math.sin((j * 5 * 2 * Math.PI) / sides)
      vertex(
        a
          .clone()
          .addScaledVector(d, -r * 0.17)
          .addScaledVector(n, r * rough),
        n,
        j / sides,
        a.y,
        -1,
      )
      if (point) {
        if (j) faces.push(start + j, start + j + 1, start)
        continue
      }
      vertex(
        b
          .clone()
          .addScaledVector(d, s * 0.17)
          .addScaledVector(n, s * rough),
        n,
        j / sides,
        b.y,
        -1,
      )
      const k = start + j * 2
      if (j) quad(k - 2, k, k + 1, k - 1)
    }
  }
  // A pair of folded sprays occupies the fork in world space. Looking up
  // from beneath the tree reveals the underside instead of a thin edge.
  function fan(a, b, w, tile, angle) {
    const axis = b.clone().sub(a).normalize()
    const right = axis.clone().cross(up)
    if (right.lengthSq() < 0.00001) right.set(1, 0, 0)
    right.normalize().applyAxisAngle(axis, angle)
    const n = right.clone().cross(axis)
    const outline = !whole && (type >= 7 && type < 10 ? outlines[2] : outlines[tile])
    // The two halves share the foot of the fold. Keep separate tips
    // only where trimming the picture left them at different heights.
    const left = outline ? outline[0] : square, rightEdge = outline ? outline[1] : square
    const start = pos.length / 3, joined = left[3][1] === rightEdge[3][1]
    function corner(side, [x, v]) {
      vertex(a.clone().lerp(b, v).addScaledVector(right, side * x * w).addScaledVector(n, x * w * 0.33), n, (side * x + 1) * 0.5, v, tile)
    }
    for (const point of left) corner(-1, point)
    corner(1, rightEdge[1])
    corner(1, rightEdge[2])
    if (!joined) corner(1, rightEdge[3])
    quad(start, start + 1, start + 2, start + 3)
    quad(start, start + 4, start + 5, start + (joined ? 3 : 6))
  }
  function finish() {
    const geom = new T.InstancedBufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geom.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geom.setAttribute('surface', new T.Float32BufferAttribute(uv, 3))
    geom.setIndex(faces)
    return geom
  }
  // Shoots that go on from the end of a modelled branch, which is the origin, or from the
  // foot of a bush. Every one of them starts on wood, and none turns with the viewer.
  // Tile 1 marks a spray that is only there for its leaves. A bare bush goes without it,
  // or its twigs would close up into a wall.
  function shoot(from, knee, tip, r, w, side, more = 2) {
    wood(from, knee, r, r * 0.68, 4)
    wood(knee, tip, r * 0.68, r * 0.22, 3)
    const ahead = tip.clone().sub(knee)
    const on = tip.clone().addScaledVector(ahead, 0.55).addScaledVector(up, w * 0.35)
    fan(knee, tip.clone().addScaledVector(ahead, 0.16), w, 2, random() * 0.8 - 0.4)
    fan(knee.clone().lerp(tip, 0.55), on, w * 0.9, more, 1.2 + random() * 0.5)
    for (const turn of [-1, 1]) {
      const start = turn < 0 ? knee : knee.clone().lerp(tip, 0.38)
      const end = start.clone().add(ahead.clone().applyAxisAngle(up, turn * (0.75 + random() * 0.4)).multiplyScalar(side)).addScaledVector(up, w * 0.55)
      fan(start, end, w * 0.86, more, random() * 1.4 - 0.7)
    }
  }
  if (type === 7 || type === 8) {
    // The first limbs climb, the later ones reach out and hang a little. Each forks before
    // it carries any shoots, so that no broom of straight sticks leaves the branch.
    const limbs = type === 7 ? 6 : 3
    for (let i = 0; i < limbs; i++) {
      const a = i * 2.4 + 0.6 * random(), t = (i + 0.25) / limbs
      const out = 0.12 + 0.34 * t ** 0.8, rise = 0.4 - 0.42 * t * t
      const thick = 0.005 * (1 - 0.3 * t)
      const fork = radial(a + 0.3 * (random() - 0.5), out * (0.22 + 0.16 * random()), 0.03 + rise * (0.2 + 0.14 * random()))
      wood(new T.Vector3(), fork, thick, thick * 0.8, 5)
      for (const side of [-1, 1]) {
        const tip = radial(a + side * (0.36 + 0.3 * random()), out * (1 + 0.16 * side), rise + side * 0.05 * (1 + random()))
        const knee = fork.clone().lerp(tip, 0.4 + 0.12 * random()).addScaledVector(up, 0.035 * random())
        shoot(fork, knee, tip, thick * 0.7, type === 7 ? 0.115 : 0.15, 0.95)
      }
    }
    return finish()
  }
  if (type === 10) {
    // Flat tufts of needles round the end of a pine branch.
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + 0.5 * random(), t = i / 7
      const tip = radial(a, 0.1 + 0.27 * t, 0.36 - 0.34 * t)
      wood(new T.Vector3(), tip, 0.007, 0.003, 4)
      const end = tip.clone().add(radial(a, 0.06 + 0.14 * t, 0.17 - 0.12 * t))
      const from = tip.clone().multiplyScalar(0.25)
      fan(from, end, 0.19, 0, random() * 0.7 - 0.35)
      fan(from, end, 0.17, 0, 1.25 + random() * 0.4)
      for (const side of [-1, 1])
        fan(tip.clone().multiplyScalar(0.55), tip.clone().add(radial(a + side * 1.2, 0.2, 0.04)), 0.15, 0, random() - 0.5)
    }
    return finish()
  }
  if (type === 9) {
    // Many thin stems of a bush leave the ground apart from each other. The foot is below it.
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + 0.5 * random(), t = i / 11
      const foot = radial(a, 0.03 + 0.17 * t, 0.08)
      const knee = radial(a, 0.07 + 0.23 * t, 0.34 - 0.08 * t + 0.08 * random())
      const tip = radial(a + 0.3 * random(), 0.12 + 0.34 * t, 0.78 - 0.3 * t * t - 0.08 * random())
      shoot(foot, knee, tip, 0.0036 * (1 - 0.3 * t), 0.13, 0.9, 1)
      // Leaves reach down to the grass, so that a hedge does not stand on legs.
      fan(foot, radial(a - 0.5, 0.24 + 0.2 * t, 0.46 - 0.06 * t), 0.15, i % 3 ? 1 : 2, random() * 1.2 - 0.6)
    }
    return finish()
  }
  if (type === 6) {
    // Low outward fans overlap to form hummocks along the floor.
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      const reach = .48 + .123 * i
      fan(radial(a, .06, -.14), radial(a, reach, .97 - .094 * i + random() * .14),
        .47 + random() * .19, 5, .62 * Math.sin(i * 5))
    }
    return finish()
  }
  if (type === 5) {
    // Fine, bowed blades are independently lit, even when viewed edge on.
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        h = 0.39 + random() * 0.61
      const root = radial(a, 0.21 * random(), -0.12)
      const right = radial(a + 1.57, 0.009 + 0.011 * random())
      const bend = root.clone().add(radial(a, 0.21, h * 0.83))
      const start = pos.length / 3
      vertex(root.clone().sub(right), up, 0, 0, 4)
      vertex(root.clone().add(right), up, 1, 0, 4)
      vertex(bend.clone().sub(right), up, 0, 0.69, 4)
      vertex(bend.clone().add(right), up, 1, 0.69, 4)
      vertex(bend.clone().add(radial(a, 0.12 + 0.29 * random(), h * (random() - 0.23) * 0.43)), up, 0.5, 1, 4)
      quad(start, start + 1, start + 3, start + 2)
      faces.push(start + 2, start + 3, start + 4)
    }
    return finish()
  }
  if (type === 4) {
    // Unfurl from one crown, from upright young blades to arching outer ones
    // with their tips hanging.
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + .3 * random(), out = i / 11, reach = .3 + 1.02 * out
      const right = radial(a + 1.57, .19 + .08 * random(), .12 * (random() - .5))
      const normal = radial(a, -.52, .85)
      const height = .86 + random() * .3 - .2 * out, drop = .34 + 1.02 * out
      for (let k = 0; k <= 4; k++) {
        const t = k / 4
        const p = radial(a, reach * t ** 1.3, -.081 + t * (1.5 - drop * t) * height)
        const n = pos.length / 3
        vertex(p.clone().sub(right), normal, 0, t, 3)
        vertex(p.clone().add(right), normal, 1, t, 3)
        if (k) quad(n - 2, n - 1, n + 1, n)
      }
    }
    return finish()
  }
  const { width, stem, radius } = trunkShape(type, random())
  let prev = -0.035
  for (const t of [0.007, 0.045, 0.13, 0.23, 0.32, 0.43, 0.56, 0.68, 0.8, 0.91, pine ? 0.94 : 0.976]) {
    wood(stem(prev), stem(t), radius(prev), radius(t), t < 0.43 ? 10 : 6)
    prev = t
  }
  for (let j = 0; j < 6; j++) {
    const angle = j * 1.047 + random() * 0.51
    const knee = radial(angle, width * 1.56, 0.002)
    wood(stem(0.026 + random() * 0.018), knee, width * 0.7, width * 0.45, 6)
    // Bury the toe on the downhill side, including steep rock banks.
    wood(knee, radial(angle + 0.21, width * 3.56, -width * 3.41), width * 0.45, 0.0014)
  }
  if (pine) {
    // An old pine carries its needles high. Below them the stem is bare but for dry stubs. The
    // crown is a rounded cloud of flat pads, with sky between them and no even tiers.
    for (let j = 0; j < 23; j++) {
      const t = j / 22, h = 0.5 + 0.44 * t + 0.02 * random(), theta = j * 2.4 + random() * 0.9
      const size = Math.sqrt(1 - ((t - 0.36) / 0.82) ** 2)
      const reach = size * (0.09 + 0.1 * random()), rise = Math.min(0.985 - h, -0.012 + 0.085 * t + 0.035 * random())
      const foot = stem(h), knee = foot.clone().add(radial(theta - 0.3, reach * 0.46, rise * 0.3 + 0.008))
      const tip = foot.clone().add(radial(theta, reach, rise)), r = Math.max(0.0022, radius(h) * 0.34)
      limbs?.push({ t: h, foot, knee, tip, r, dead: false })
      wood(foot, knee, r, r * 0.66, 5)
      wood(knee, tip, r * 0.66, r * 0.2)
      const w = 0.052 + 0.03 * size
      // One pad lies flat round the end of the branch, one stands across it, and two shoots spread.
      fan(foot.clone().lerp(tip, 0.55), tip.clone().add(radial(theta, 0.05, 0.012)), w, 0, random() * 0.7 - 0.35)
      fan(knee.clone().lerp(tip, 0.4).addScaledVector(up, -0.012), tip.clone().add(radial(theta, 0.022, 0.05)), w * 0.94, 0, 1.2 + random() * 0.6)
      for (const side of [-1, 1]) {
        const from = knee.clone().lerp(tip, 0.3 + 0.3 * random())
        fan(from, from.clone().add(radial(theta + side * (0.8 + 0.5 * random()), 0.075 + 0.03 * size, 0.014 + 0.03 * random())), w * 0.8, 0, side * (0.35 + 0.5 * random()))
      }
    }
    for (let i = 0; i < 4; i++) fan(stem(0.9), stem(0.97).add(radial(i * 1.57 + 0.5, 0.045, 0.024)), 0.05, 0, i * 0.8)
    for (let j = 0; j < 11; j++) {
      const a = stem(0.2 + 0.028 * j), out = 0.012 + 0.03 * random() * (0.4 + 0.06 * j)
      const b = a.clone().add(radial(2.34 * j + random(), out, 0.006 - 0.012 * random()))
      limbs?.push({ t: a.y, foot: a, knee: b, tip: b, r: 0.0024, dead: true })
      wood(a, b, 0.0024, 0.0009, 3)
    }
    return finish()
  }
  if (young) {
    // Every year adds a ring of branches that climb, and light passes between the rings.
    for (let j = 0; j < 8; j++) {
      const t = j / 8, rings = j < 5 ? 5 : 4
      for (let k = 0; k < rings; k++) {
        const theta = (k + 0.5 * (j % 2)) * 2 * Math.PI / rings + 0.6 * random()
        const reach = (0.25 - 0.18 * t) * (0.78 + 0.4 * random()), foot = stem(0.07 + 0.8 * t)
        const knee = foot.clone().add(radial(theta - 0.15, reach * 0.5, reach * (0.12 + 0.2 * t)))
        const tip = foot.clone().add(radial(theta, reach, reach * (0.4 + 0.45 * t + 0.2 * random()))), w = 0.072 - 0.034 * t
        const r = radius(0.1 + t) * 0.42 + 0.0012
        limbs?.push({ t: foot.y, foot, knee, tip, r, dead: false })
        wood(foot, knee, r, 0.0022, 4)
        wood(knee, tip, 0.0022, 0.001, 3)
        fan(foot.clone().lerp(knee, 0.7), tip.clone().add(radial(theta, 0.02, 0.035)), w, 0, 0.9 * random() - 0.45)
        fan(knee.clone().lerp(tip, 0.1), tip.clone().add(radial(theta, 0.012, 0.055)), w * 0.9, 0, 1.15 + 0.6 * random())
      }
    }
    for (let i = 0; i < 3; i++) fan(stem(0.8), stem(1), 0.036, 0, i * 1.047)
    return finish()
  }
  // Inside a wood the lowest boughs of a spruce have died for want of light, and thin dry twigs
  // are left of them. In the open its boughs reach the ground.
  const start = closed ? 0.27 : slender ? 0.42 : broad ? 0.24 : 0.1
  const count = slender ? 15 : broad ? 17 : closed ? 38 : 46
  for (let j = 0; j < count; j++) {
    const t = j / count,
      h = start + (0.94 - start) * t
    const theta = j * 2.4 + random() * 0.74
    const size = broad ? (0.77 + 0.23 * Math.sin(t * 4.6)) * (1 - 0.55 * t * t) : 1 - 0.81 * t
    const reach = size * (slender ? 0.11 + random() * 0.07 : broad ? 0.18 + random() * 0.1 : closed ? 0.13 + random() * 0.065 : 0.156 + random() * 0.078)
    const rise = broad
      ? Math.min(0.97 - h, slender ? 0.1 + random() * 0.11 : 0.142 + random() * 0.138)
      : 0.066 * t - 0.03 - random() * 0.03
    const foot = stem(h)
    const knee = foot
      .clone()
      .add(radial(theta - 0.34, reach * 0.39, rise * (broad ? 0.43 : 0.14) - (spruce ? 0.026 : 0)))
    const tip = foot.clone().add(radial(theta, reach, rise))
    const r = radius(h) * (broad ? 0.56 : 0.26)
    limbs?.push({ t: h, foot, knee, tip, r, dead: false })
    wood(foot, knee, r, r * 0.68, 5)
    wood(knee, tip, r * 0.7, r * 0.16)
    const tile = birch ? 1 : broad ? 2 : 0
    const span = (slender ? 0.112 : broad ? 0.137 : 0.093) * size
    const end = tip
      .clone()
      .add(radial(theta, span * (spruce ? 0.68 : 0.26), Math.min(1 - h - rise, span * (spruce ? 0.09 : 0.78))))
    fan(knee, end, span, tile, random() * 0.72 - 0.36)
    if (spruce) {
      // The boughs lie in layers, and their side twigs hang down from them like a fringe.
      const below = up.clone().multiplyScalar(-span * 0.36)
      fan(knee.clone().add(below), end.clone().add(below), span * 0.6, tile, 1.4 + random() * 0.34)
      fan(foot.clone().addScaledVector(up, -0.006), tip.clone().add(radial(theta + 0.5, span * 0.4, -span * 0.4)), span * 0.8, tile, random() * 0.5 - 0.25)
    } else fan(knee, end, span * 0.96, tile, 1.21 + random() * 0.46)
    if (broad || j % 2 === 1) {
      const side = knee.clone().add(radial(theta - 1.37, reach * 0.48, rise * 0.38))
      wood(knee, side, r * 0.48, 0.0004)
      fan(knee, side.clone().addScaledVector(up, span * (spruce ? -0.52 : 1)), span * 0.88, tile, random() * 2)
    }
  }
  if (closed) for (let j = 0; j < 22; j++) {
    const a = stem(0.06 + 0.0098 * j), out = 0.03 + 0.075 * random() * (0.5 + 0.024 * j)
    const knee = a.clone().add(radial(j * 2.4 + random(), out * 0.6, -0.006))
    const tip = a.clone().add(radial(j * 2.4 + random(), out, -0.022 - 0.02 * random()))
    limbs?.push({ t: a.y, foot: a, knee, tip, r: 0.0021, dead: true })
    wood(a, knee, 0.0021, 0.0013, 3)
    wood(knee, tip, 0.0013, 0.0005, 3)
  }
  for (let j = 1; j <= (broad ? 3 : 8); j++) {
    const t = start * ((broad ? 0.53 : 0.27) + j * 0.078)
    const a = stem(t),
      angle = 2.34 * j
    const knot = a.clone().add(radial(angle, 0.012 + 0.014 * random(), random() * 0.013))
    const b = knot.clone().add(radial(angle + 0.52, 0.006 + 0.009 * random(), random() * 0.016))
    limbs?.push({ t, foot: a, knee: knot, tip: b, r: 0.0029, dead: true })
    wood(a, knot, 0.0029, 0.0019)
    wood(knot, b, 0.0019, 0.00073)
  }
  // A spruce ends in a thin spire, a leafy tree in a tuft.
  for (let i = 0; i < 3; i++) fan(stem(spruce ? 0.83 : 0.863), stem(1), spruce ? 0.027 : 0.062, birch ? 1 : broad ? 2 : 0, i * 1.047)
  return finish()
}

// One byte per stem, shared by the spatial query and both draw passes.
// Keep taller trees longer. The fixed seed staggers the change among
// neighbours without depending on walk direction, frame rate or weather.
export function treeLimits({ base, species }, forestCount, planted, range, near = []) {
  const limits = new Uint8Array(base.count)
  function assign(i) {
    const height = base.getW(i)
    if (height < 3.5) return
    const size = T.MathUtils.smoothstep(height, 4, 18)
    limits[i] = Math.round(range * (0.7 + 0.15 * size + 0.15 * variationOf(species.getW(i))))
  }
  for (let i = 0; i < forestCount; i++) assign(i)
  planted.forEach((i, j) => {
    assign(i)
    // A closed wood hides its own depth, so its trees can turn flat sooner, but not round somebody
    // who sits in the crown.
    if (near[j]) limits[i] = Math.max(Math.round(limits[i] * near[j]), Math.ceil(1.5 * base.getW(i)))
  })
  // Bushes and the crowns on modelled branches. A flat one turns to face the viewer,
  // which shows more the larger and the nearer it is.
  for (let i = 0; i < base.count; i++) {
    const kind = species.getX(i), height = base.getW(i)
    if (kind < 7.5) continue
    const reach = species.getW(i) < 0 || kind > 11.5 ? Math.min(112, 34 + 8 * height) : Math.min(46, 14 + 9 * height)
    limits[i] = Math.round(reach * range / 112)
  }
  return limits
}

// The tree shader scales the leaf channel to this range when writing the
// distant views. The landscape shader uses the same scale to read it back.
export const brightest = 4.5

// The main and reflected views must agree on which trees are present.
export const detailGLSL = `
  uniform vec3 treeEye;
  uniform float detailRadius;
  float treeDetail(vec3 foot,float limit){
    if(limit<=0.)return 0.;
    return 1.-smoothstep(.66*limit,limit,distance(treeEye,foot));
  }
  float treeDither(vec2 pixel) {
    return fract(52.982*fract(dot(floor(pixel),vec2(.06711056,.00583715))));
  }`

export const breezeGLSL = `
  uniform float breeze;
  float gust(vec2 p){
    return .68*sin(breeze*1.39-dot(p,vec2(.36,.18))) + .32*sin(breeze*2.49+p.y*.74-p.x*.41);
  }`

// What the solid trees and their pictures colour alike.
export const woodGLSL = `
  const vec3 twig=vec3(.051,.037,.025), snowOnNeedles=vec3(.68,.76,.81);
  float brightness(vec3 c){return dot(c,vec3(.3,.6,.1));}
  vec3 underCloud(float overcast){return mix(vec3(1.),vec3(.65,.7,.725),overcast);}
  // An aspen is grey-tan and smooth above a dark foot. Lichen makes alders and rowans grey.
  vec3 slenderBark(float kind,float level){
    if(fract(kind)<.1 || kind>7.5)return vec3(.126,.092,.063);
    return mix(vec3(.105,.095,.08),kind>7.?vec3(.29,.28,.235):vec3(.185,.18,.165),smoothstep(.02,.2,level));
  }
`

const solidTrees = foliageGLSL => ({
  vertexShader: `
      attribute vec4 base,species;
      attribute float treeLimit;
      attribute vec3 surface;
      uniform vec3 season;
      varying vec3 st,lightNormal,tint;
      varying float weight,level,bare,blossom;
      // Whole numbers would come out a hair less between the corners, and the bark would change from point to point.
      flat varying float frost,kind;
      varying vec3 toEye,vViewPosition;
      ${detailGLSL}
      ${foliageGLSL}
      ${breezeGLSL}
      ${treePose}
      void main(){
        bool fern=surface.z>2.5;
        bool sprig=species.x>7.5 && !fern;
        // Overlap coverage a little where the two silhouettes differ.
        weight=fern?1.-smoothstep(.65*detailRadius,detailRadius,distance(treeEye,base.xyz))
                   :min(1.,treeDetail(base.xyz,treeLimit)*1.25);
        #ifdef SHEET
          weight=1.;
        #endif
        bare=leafless(base,species,season);
        bool shed=sprig && bare>.5 && surface.z>.5 && surface.z<1.5;
        if(weight<=0. || shed || (fern && season.z>.5)){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        kind=species.x;
        if(sprig && leavesOnly(species.w) && bare>.5){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        bool bough=sprig && kind>11.5;
        float leaf=bough?0.:step(3.5,kind);
        float h,wide,a; vec3 foot;
        treePose(base,species,h,wide,a,foot);
        if(fern){h=base.w;wide=mix(.82,1.18,species.y);a=species.w*6.2831853;foot=base.xyz;}
        // In late May the fronds are still unrolling.
        if(fern && surface.z<3.5){h*=1.-.45*season.x;wide*=1.-.25*season.x;}
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 p=position*h;
        p.xz=turn*p.xz*wide;
        if(surface.z>4.5){
          p.xz*=1.09;
          p.y*=.63+.47*species.z;
        }
        // A modelled trunk already stands where the roots of this tree would spread.
        if(!sprig && !fern && species.w>1.5 && position.y<.04)p.xz*=.3;
        p+=foot;
        level=position.y;
        float sway=level*level*.011;
        if(sprig){
          // The end of the branch keeps still.
          sway=dot(position,position)*.05;
          if(species.w<0. || bough)level=.34+.6*position.y;
        }else if(!fern){
          // Lean and width vary independently of each crown's rotation.
          p.xz+=level*h*(species.yz-.5)*.071;
        }
        st=surface;
        if(st.z<0.)st.xy=vec2(st.x,st.y*h*.32)+species.yz;
        lightNormal=normal;
        lightNormal.xz=turn*normal.xz;
        // Two kinds of shoot, as on the flat pictures.
        if(sprig && !bough && st.z>.5)st.z=1.+mod(kind,2.);
        p.xz+=vec2(1.,.42)*h*sway*gust(base.xz);
        if(st.z>=0.)p.xz+=vec2(1.,.45)*(fern?h*.087:.018)*st.y*gust(p.xz);
        tint=treeTint(base,species,leaf,season);
        // Bushes are darker towards the ground, near and far alike.
        if(sprig && !bough && species.w>=0.)tint*=vec3(.61,.77,.59)*(.5+.75*smoothstep(.1,.85,position.y));
        #ifdef SHEET
          tint=vec3(1.);
        #endif
        frost=mix(.13,.82,variationOf(species.w));
        // How tall the bird cherry is that flowers here.
        blossom=sprig && inBlossom(kind,season)?h:0.;
        // Their trunk is dark below, so no white birch goes on from it.
        if(!fern && species.w>1.5 && kind>3.5 && kind<5.5)kind=6.;
        toEye=cameraPosition-p;
        // Up in a crown the leaves give way a little farther from the eyes, for the view out.
        if(!fern)toEye/=1.+.42*smoothstep(1.9,3.4,cameraPosition.y-base.y);
        vec4 view=viewMatrix*vec4(p,1.);
        vViewPosition=-view.xyz;
        gl_Position=projectionMatrix*view;
      }
  `,
  fragmentShader: `
      uniform sampler2D branches,barkMap;
      uniform float overcast;
      uniform vec3 season;
      varying vec3 st,lightNormal,tint;
      varying float weight,level,bare,blossom;
      // Whole numbers would come out a hair less between the corners, and the bark would change from point to point.
      flat varying float frost,kind;
      varying vec3 toEye,vViewPosition;
      ${detailGLSL}
      ${woodGLSL}
      ${blossomGLSL}
      #ifdef SHEET
        const vec3 sunRay=vec3(.36,.72,.593);
      #endif
      void main(){
        // Only thin leaves in the immediate path of the eye. A camera
        // start inside a bough should still see past it to the trunk.
        float cover=weight;
        if(st.z>=0. && gl_FragCoord.w>1.)
          cover*=smoothstep(.28,.95,length(toEye));
        if(cover<1. && treeDither(gl_FragCoord.xy)>=cover)discard;
        vec3 c;
        bool wood=st.z<0.;
        float snow=0.,white=0.;
        if(wood){
          vec2 sampleBark=texture2D(barkMap,st.xy).rg;
          float grain=sampleBark.r;
          float crack=texture2D(barkMap,st.xy*vec2(3.,2.41)).r;
          float rough=.24+grain*1.12+crack*.58;
          // Only the pine is orange higher up, above the grey plates of the lowest metres. A spruce stays grey-brown.
          c=kind<.5?mix(vec3(.115,.088,.068),vec3(.29,.125,.055),smoothstep(.16,.5,level))
            :kind<3.5?mix(vec3(.108,.09,.073),vec3(.142,.108,.08),smoothstep(.2,.7,level)):slenderBark(kind,level);
          c*=rough;
          if(kind>3.5 && kind<5.5){
            float pale=smoothstep(.12,.92,sampleBark.g);
            white=pale*smoothstep(.0,.052,level+.023*(grain-.5))*(1.-smoothstep(.39,.85,level));
            c=mix(c*.45,vec3(.73,.705,.64)*(.68+.4*grain+.24*crack),white);
          }
          float sun=max(0.,dot(normalize(lightNormal),sunRay));
          #ifdef SHEET
            sun=.3; // the sides change places as the tree turns
          #endif
          c*=(.45+sun*(1.-overcast)*.89)*(.42+.58*smoothstep(.0,.072,level));
        }else if(st.z>4.5){
          vec4 texel=texture2D(branches,vec2(.5+st.x*.5,st.y)/vec2(3.,2.));
          if(texel.a<.32)discard;
          vec3 leaf=texel.rgb/max(.46,texel.a);
          bool berry=leaf.b>leaf.g;
          if(berry && season.x>.5)discard;
          c=leaf*leaf;
          if(!berry){
            c*=mix(vec3(.82,.86,.72),vec3(1.06,1.22,.78),season.x);
            // By autumn most of the leaves are crimson, and some bushes are still green.
            c=mix(c,vec3(1.32,.42,.24)*c.g,season.y*smoothstep(.12,.62,frost)*.92);
          }
          c*=(.05+.62*st.y)*(.36+.46*frost+.22*abs(dot(lightNormal,sunRay))*(1.-overcast));
        }else if(st.z>3.5){
          c=mix(vec3(.063,.106,.023),vec3(.321,.333,.101),frost)*(.23+st.y*st.y);
          c=mix(c,vec3(.24,.205,.07)*(.35+st.y),season.y);
        }else{
          bool fern=st.z>2.5;
          vec2 tile=vec2(fern?0.:floor(st.z+.5),fern?0.:1.-bare);
          vec2 sprayAt=(tile+vec2(fern?.5*st.x:st.x,st.y))/vec2(3.,2.);
          #ifdef SHEET
            // Twigs are cut from smaller copies of the sheet at the distance where a picture
            // takes over, which makes them a little stronger.
            vec4 texel=texture2D(branches,sprayAt,bare>.5?1.4:.5);
          #else
            // The gaps between the leaflets of a fern show from a little farther off.
            vec4 texel=texture2D(branches,sprayAt,fern?-1.2:0.);
          #endif
          if(texel.a<(fern?.37:.285))discard;
          float tone=texel.g/max(.5,texel.a);
          float sun=abs(dot(lightNormal,sunRay));
          float radial=(.39+.76*st.y)*(.79+.55*sun*(1.-overcast));
          c=tint*(.19+1.91*tone*tone)*radial*(.55+.86*level);
          if(fern){
            vec3 fernTint=mix(vec3(.07,.148,.056),vec3(.165,.272,.092),frost);
            // By October one fern in three is brown, the others are yellowish green.
            c=mix(fernTint,mix(vec3(.25,.25,.065),vec3(.43,.197,.041),step(.6,frost)),season.y)*tone*radial*(.65+.81*st.y);
          }
          else if(texel.r>texel.g){
            wood=true;
            c=twig*(.49+.59*level)*(kind>7.5 && kind<11.5?1.7:1.);
          }else if(kind<3.5 || kind>11.5){
            snow=st.y*smoothstep(.54,.98,tone);
            c=mix(c,snowOnNeedles,season.z*frost*snow);
          }else if(blossom>0.){
            // White spikes 14 cm long among the young leaves, each of many small round flowers,
            // thick on the outer shoots and few by the ground. From afar they run together.
            vec2 q=st.xy*blossom*vec2(3.7,5.)+3.*lightNormal.xz;
            float blur=smoothstep(.35,1.,fwidth(q.x)+fwidth(q.y));
            q.y+=fract(.618*floor(q.x));
            vec2 k=floor(q), r=fract(q)-.5;
            float lot=fract(sin(dot(k,vec2(12.9898,78.233))+7.*frost)*43758.5453), more=fract(61.7*lot);
            float thick=smoothstep(.05,.42,level)*(.72+.28*sin(1.3*q.x+1.7*sin(.9*q.y)));
            r+=vec2((more-.5)*(.4+1.1*r.y),.24*fract(17.3*lot)-.12);
            float size=.75+.3*more, spike=step(1.-thick,lot)*step(abs(r.x),.29*size-.2*r.y)*step(abs(r.y),.42*size);
            vec2 flower=fract(r*vec2(5.5,11.)+.5*floor(r.y*11.))-.5;
            spike*=1.-.4*step(.18,dot(flower,flower));
            c=mix(c,vec3(.9,.89,.82)*(.6+.4*st.y)*radial,mix(.95*spike,.38*thick,blur));
          }
        }
        #ifdef SHEET
          gl_FragColor=wood?vec4(0.,sqrt(min(1.,brightness(c))),white,1.):vec4(sqrt(min(1.,c.g/${brightest})),0.,snow,1.);
          return;
        #endif
        c*=underCloud(overcast);
        // Twigs under a street lamp take its light like the trunk that carries them.
        vec4 diffuseColor=vec4(c,1.);
        gl_FragColor=diffuseColor;
        #include <colorspace_fragment>
      }
  `,
})

// What comes up round a wild tree: how much there is, what part of it is fern and what part
// grass. The rest are bilberries, in a mound round the foot of every other pine and of every
// third spruce or leafy tree. The needles of a spruce wood stay bare for the most part. Ferns
// like the damp ground of alders.
const company = kind => kind < .5 ? [.85, .02, .4, .55] : kind < 3.6 ? [.5, .06, .12, .34] : kind > 6 && kind < 6.5 ? [.9, .5, .38, .34] : [.8, .06, .7, .34]

// The widest branch and the highest point of a solid tree, in tree heights.
// Its horizontal radius holds for every rotation, including in the lake.
function crownSize({ attributes: { position } }) {
  let radius = 0, rise = 0
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    radius = Math.max(radius, x * x + z * z)
    rise = Math.max(rise, Math.abs(position.getY(i)))
  }
  return { radius: Math.sqrt(radius), rise }
}

// Follow treePose and solidTrees. Burial and close neighbours only make the
// tree smaller. A gust adds at most .011 * length(vec2(1., .42)) times the
// squared level and another .018 * length(vec2(1., .45)) metres at a twig.
function crownReach({ radius, rise }, height, hue, tone) {
  const width = Math.abs(.82 + .36 * hue)
  const lean = .071 * Math.hypot(hue - .5, tone - .5)
  return height * (radius * width + rise * lean + .012 * rise * rise) + .03
}

// Reuse the terrain's spatial index. Only rebuild the list of potential
// trees and generate undergrowth when crossing a cell boundary.
export function nearbyTrees(scene, geometry, shade, light, branches, foliageGLSL, ground, clear, { forestCount, range, software }) {
  const uniforms = { ...light, barkMap: { value: barkTexture() }, branches: { value: branches } }
  const treeEye = uniforms.treeEye.value
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms, ...solidTrees(foliageGLSL) })
  mat.userData.streetObjects = true
  // Standing trees, and after the undergrowth the crowns on branches, large and small, the bushes and the pine boughs.
  const undergrown = [4, 5, 6], standingTypes = [0, 1, 2, 3, 7, 8, 9, 10, 11, 12, 13, 14]
  function batch(shape) {
    const mesh = new T.Mesh(shape, mat)
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    return { mesh, ids: [], count: 0, changed: false }
  }
  // Climbers and the photographed sheets always use the original forms.
  const group = Array.from({ length: 15 }, (_, type) => {
    if (type >= 4 && type <= 10) return batch(treeShape(type))
    const shape = limbedTree(type)
    return { ...batch(shape), crown: crownSize(shape) }
  })
  const stems = standingTypes.map(type => group[type])
  if (software) for (const type of standingTypes) {
    const thin = batch(treeShape(type, null, false, true))
    group[type].thin = thin
    stems.push(thin)
  }
  const { base, species, treeLimit } = geometry.attributes
  // A turn can change every batch at once. Fill the interleaved buffer
  // directly instead of building and copying another array of instances.
  function instances({ mesh }, count) {
    const shape = mesh.geometry
    mesh.visible = count > 0
    if (!mesh.visible) return
    let buffer = shape.getAttribute('base')?.data
    if (!buffer || buffer.count < count) {
      if (buffer) shape.dispose()
      buffer = new T.InstancedInterleavedBuffer(new Float32Array(9 * Math.max(128, count * 2)), 9)
      buffer.setUsage(T.DynamicDrawUsage)
      shape.setAttribute('base', new T.InterleavedBufferAttribute(buffer, 4, 0))
      shape.setAttribute('species', new T.InterleavedBufferAttribute(buffer, 4, 4))
      shape.setAttribute('treeLimit', new T.InterleavedBufferAttribute(buffer, 1, 8))
    }
    buffer.clearUpdateRanges()
    buffer.addUpdateRange(0, count * buffer.stride)
    buffer.needsUpdate = true
    shape.instanceCount = count
    return buffer.array
  }

  // What comes up round one tree, in rows of eight: kind, place, size and three numbers for the colour.
  // It stays the same, and a walker passes the same trees many times.
  const grown = new Map()
  function shootsOf(i) {
    if (grown.has(i)) return grown.get(i)
    if (grown.size > 4000) grown.clear()
    const hue = species.getY(i),
      tone = species.getZ(i),
      spin = species.getW(i)
    const x = base.getX(i),
      z = base.getZ(i)
    const rows = [], count = uniforms.detailRadius.value < 20 ? 6 : 14
    const [much, ferns, grass, mounds] = company(species.getX(i)), mound = (7.3 * spin + .4) % 1 < mounds
    for (let j = 0; j < much * (count * tone + 2); j++) {
      const a = spin * 6.28 + j * 2.4
      const roll = (spin + j * 0.418) % 1, light = (spin + j * 0.67) % 1
      const what = roll < ferns ? 4 : roll < ferns + grass ? 5 : 6
      if (what === 6 && !mound) continue
      // The bilberries stand in a mound round the foot of the tree, the others wherever there is room.
      const radius = what === 6 ? .38 + .115 * j : 0.51 + j * 0.239 / much
      const u = x + Math.sin(a) * radius + (what === 6 ? 0 : hue - 0.5)
      const v = z + Math.cos(a) * radius
      if (!clear(u, v)) continue
      if (what !== 6) {
        const size = 0.29 + 0.48 * ((hue + j * 0.39) % 1)
        rows.push(what, u, ground(u, v), v, what === 4 ? size : size * .62, hue, tone, light)
        continue
      }
      // Sample the slope under each shoot, highest in the middle of the mound.
      for (let k = 0; k < 3; k++) {
        const angle = a + k * 2.4, r = k * (.17 + .07 * light)
        const X = u + Math.cos(angle) * r, Z = v + Math.sin(angle) * r
        if (!clear(X, Z)) continue
        const turn = (light + k * .421) % 1
        rows.push(6, X, ground(X, Z), Z, .2 + .19 * turn - .006 * j, light, tone, turn)
      }
    }
    const kept = Float64Array.from(rows)
    grown.set(i, kept)
    return kept
  }
  // Nothing wild comes up round the planted town trees.
  const bushy = i => i < forestCount && treeLimit.getX(i) > 0 && species.getZ(i) >= 0.12

  const stands = []
  function undergrowth(band) {
    // Include trees up to six metres beyond the fade, since a shoot
    // can enter the visible cell before its parent tree does.
    const range = uniforms.detailRadius.value
    shade.collect(stands, range + 6)
    function inReach(x, z, distance) {
      const dx = Math.max(0, Math.abs(x - shade.centre.x) - 8)
      const dz = Math.max(0, Math.abs(z - shade.centre.y) - 8)
      return dx * dx + dz * dz <= distance * distance
    }
    for (const i of undergrown) {
      const patch = group[i]
      patch.roots ??= []
      patch.roots.length = 0
      patch.changed = true
    }
    for (const i of stands) {
      if (!bushy(i)) continue
      if (Math.abs(band - base.getY(i)) > range + 9 || !inReach(base.getX(i), base.getZ(i), range + 6)) continue
      const rows = shootsOf(i)
      for (let o = 0; o < rows.length; o += 8) {
        const kind = rows[o]
        if (inReach(rows[o + 1], rows[o + 3], kind === 6 ? range : range + 1.1))
          group[kind].roots.push(rows[o + 1], rows[o + 2], rows[o + 3], rows[o + 4], 8, rows[o + 5], rows[o + 6], rows[o + 7], 0)
      }
    }
    // The soil samples this contact map later in the same frame.
    shade.settle(() => {
      for (const i of undergrown) {
        const { roots: data } = group[i]
        for (let j = 0; j < data.length; j += 9) {
          const x = data[j], z = data[j + 2]
          shade.stamp(x, z, .17 + data[j + 3] * (i === 6 ? 1.34 : .68), i === 5 ? .51 : .85)
        }
      }
    })
  }

  // Stamp the entire patch once. Only send plants within the shader fade
  // and the shared view wedge of the camera and lake reflection. A moving
  // frond can extend up to twice the stem height beyond its root.
  function visiblePlants(patch, slope, padding) {
    const { roots, ids } = patch
    const radius = uniforms.detailRadius.value + .01
    let count = 0
    for (let i = 0; i < roots.length; i += 9) {
      const dx = roots[i] - treeEye.x, dz = roots[i + 2] - treeEye.z
      const dy = roots[i + 1] - treeEye.y
      if (dx * dx + dz * dz + dy * dy > radius * radius ||
          outsideView(dx, dz, forward, slope, roots[i + 3] * 2 * padding)) continue
      if (ids[count] !== i) {
        ids[count] = i
        patch.changed = true
      }
      count++
    }
    if (!patch.changed && count === ids.length) return
    patch.changed = false
    ids.length = count
    const data = instances(patch, count)
    for (let i = 0; i < count; i++) {
      const src = ids[i]
      for (let j = 0; j < 9; j++) data[i * 9 + j] = roots[src + j]
    }
  }

  const candidates = [], loose = []
  // Sort positions in each list, leaving the ids in survey order for
  // comparison on the next turn. Reuse the same scratch space for all kinds.
  const order = [], distance = []
  const nearer = (a, b) => distance[a] - distance[b]
  // What is asked about each of them in every frame, side by side: x, y, z, radius, limit squared, kind and number.
  let stand = new Float64Array(0), standing = 0
  function record(i, radius, limit, kind) {
    const o = 7 * standing++
    stand[o] = base.getX(i)
    stand[o + 1] = base.getY(i)
    stand[o + 2] = base.getZ(i)
    stand[o + 3] = radius
    stand[o + 4] = limit * limit
    stand[o + 5] = kind
    stand[o + 6] = i
  }
  const forward = new T.Vector3()
  let version = -1, band = -Infinity, frozen
  // Where the eye was and which way it looked, the last time the trees around it were picked out.
  const looked = new Float64Array(8)
  function sameView(...view) {
    let same = true
    view.forEach((value, i) => {
      if (looked[i] !== value) same = false
      looked[i] = value
    })
    return same
  }
  function update(camera, height = Infinity) {
    let fresh = false
    treeEye.copy(camera.position)
    const vertical = Math.round(treeEye.y / 16) * 16
    const winter = uniforms.season?.value.z > .5
    if (version !== shade.square || band !== vertical || frozen !== winter) {
      frozen = winter
      version = shade.square
      band = vertical
      fresh = true
      shade.collect(candidates, range)
      shade.collect(loose, range, shade.sprigs)
      // Most bushes turn flat long before the trees do. Leave out what no step in this cell can reach.
      let few = 0
      for (const i of loose) {
        const reach = treeLimit.getX(i) + 12
        if ((base.getX(i) - shade.centre.x) ** 2 + (base.getZ(i) - shade.centre.y) ** 2 < reach * reach) loose[few++] = i
      }
      loose.length = few
      if (stand.length < 7 * (candidates.length + few)) stand = new Float64Array(14 * (candidates.length + few))
      standing = 0
      for (const i of loose) {
        // Leaves of the old trees, with nothing left of them in winter.
        if (winter && leavesOnly(species.getW(i))) continue
        const limit = treeLimit.getX(i), h = base.getW(i)
        // They spread wider than a tree of the same height.
        if (limit) record(i, .57 * 1.4 * h, limit, species.getX(i) > 11.5 ? 10 : species.getW(i) >= 0 ? 9 : h < 3 ? 8 : 7)
      }
      for (const i of candidates) {
        const limit = treeLimit.getX(i)
        if (!limit) continue
        const kind = shapeOf(species.getX(i))
        const radius = crownReach(group[kind].crown, base.getW(i), species.getY(i), species.getZ(i))
        record(i, radius, limit, kind)
      }
      if (winter) group[4].mesh.visible = group[5].mesh.visible = group[6].mesh.visible = false
      else undergrowth(band)
    }

    const slope = viewSlope(camera, forward)
    const padding = Math.hypot(1, slope)
    // At about 130 pixels per tree height the thinnest limbs are below
    // a pixel. A closer look or a longer lens calls for the full stem.
    const thinAt = software && camera.isPerspectiveCamera && camera.fov >= 50
      ? Math.max(2.25, height * camera.projectionMatrix.elements[5] / 260) ** 2 : Infinity
    if (sameView(treeEye.x, treeEye.y, treeEye.z, forward.x, forward.z, slope, uniforms.detailRadius.value, thinAt) && !fresh) return
    if (!winter) for (const i of undergrown) visiblePlants(group[i], slope, padding)
    for (const tree of stems) tree.count = 0
    const { x: eyeX, y: eyeY, z: eyeZ } = treeEye
    for (let o = 0; o < 7 * standing; o += 7) {
      const dx = stand[o] - eyeX, dy = stand[o + 1] - eyeY, dz = stand[o + 2] - eyeZ
      const d2 = dx * dx + dz * dz + dy * dy
      if (d2 > stand[o + 4]) continue
      if (slope > 0 && outsideView(dx, dz, forward, slope, stand[o + 3] * padding)) continue
      const i = stand[o + 6], full = group[stand[o + 5]]
      const tree = full.thin && d2 > Math.max(100, thinAt * base.getW(i) ** 2) ? full.thin : full
      if (tree.ids[tree.count] !== i) {
        tree.ids[tree.count] = i
        tree.changed = true
      }
      tree.count++
    }

    // The shader handles movement inside the blend. Avoid streaming the
    // instance buffer again until the actual set of visible stems changes.
    for (const tree of stems) {
      if (!tree.changed && tree.count === tree.ids.length) continue
      tree.changed = false
      tree.ids.length = tree.count
      const data = instances(tree, tree.count)
      if (!data) continue
      // The nearest first. It hides much of what stands behind it, and the card skips what is hidden.
      for (let j = 0; j < tree.count; j++) {
        const i = tree.ids[j]
        distance[j] = (base.getX(i) - eyeX) ** 2 + (base.getZ(i) - eyeZ) ** 2
        order[j] = j
      }
      order.length = tree.count
      order.sort(nearer)
      for (let j = 0; j < tree.count; j++) {
        const i = tree.ids[order[j]], o = 9 * j
        data[o] = base.getX(i); data[o + 1] = base.getY(i); data[o + 2] = base.getZ(i); data[o + 3] = base.getW(i)
        data[o + 4] = species.getX(i); data[o + 5] = species.getY(i); data[o + 6] = species.getZ(i); data[o + 7] = species.getW(i)
        data[o + 8] = treeLimit.getX(i)
      }
    }
  }
  // One job for each tree of a square whose shoots nobody has asked for yet.
  update.ahead = square => (shade.cells.get(square) ?? []).filter(i => bushy(i) && !grown.has(i)).map(i => () => shootsOf(i))
  // Berries or mushrooms were found here, and the ferns leave them room.
  update.forget = (x, z) => {
    const r = 5.5, cell = v => Math.floor(v / 16)
    for (let a = cell(x - r); a <= cell(x + r); a++) for (let b = cell(z - r); b <= cell(z + r); b++)
      for (const i of shade.cells.get(1000 * a + b) ?? []) if (Math.hypot(base.getX(i) - x, base.getZ(i) - z) < r) grown.delete(i)
    shade.found(x, z)
  }
  update.shapes = group.map(({ mesh }) => mesh.geometry)
  update.shader = { ...solidTrees(foliageGLSL), uniforms }
  return update
}

// The branches of a kind from the lowest up, the same for every tree of the kind.
const ladders = []
function limbedTree(type) {
  const list = [], shape = treeShape(type, list)
  ladders[type] ??= list.sort((a, b) => a.t - b.t)
  return shape
}
export function treeLimbs(type) {
  if (!ladders[type]) limbedTree(type)
  return ladders[type]
}
