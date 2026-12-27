import { onPowerApron } from './substationPlan.js'
import { site } from './allotmentPlan.js'
import { marshBridge } from './marshBridge.js'
import { deckWidth } from './railMarsh.js'
import { inGarden } from './allotmentPlan.js'
import { snowNoise } from './junctionSnow.js'
import { gardenMargin, gardenPoint, poleAhead, bracedPole } from './pondGardens.js'
import { footRails } from './railFootpath.js'
import { collar, forkPosts, pondAxes, pondFixtures, pondWillows, trimPondVerge } from './pondFork.js'
import { planCoordinates, walkingLevel } from './plazas.js'

// Geometry and collision height share a set of treads. The mapped alignment
// fixes the bridge endpoints. Tread spacing and roadside offsets are estimates.
const near = (x, z, a, b) => Math.hypot(x - a, z - b) < 0.8
export function approaches(data, H) {
  const railway = footRails(data, H)
  const fork = pondAxes(data)
  const route = data.route
  const from = route.findIndex((p) => near(...p, 644.4, -86.3))
  const to = route.findIndex((p) => near(...p, 596.2, -109))
  const span = route.findIndex((p) => near(...p, 278.8, -105.2))
  const paths = []
  function make(a, b, n, width, deck, spans = null) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const length = Math.hypot(dx, dz),
      angle = Math.atan2(dz, dx)
    const path = { x: a[0], z: a[1], length, width, angle, bridge: !!spans, treads: [] }
    let start = 0
    for (let i = 0; i < n; i++) {
      const run = spans ? spans[i] : length / n
      const t = (start + run * 0.5) / length,
        x = a[0] + dx * t,
        z = a[1] + dz * t
      path.treads.push({ x, z, y: deck(i, t, x, z), start, run })
      start += run
    }
    paths.push(path)
  }
  if (from >= 0 && to > from) {
    const edge = route.slice(from, to + 1).map(([x, z], j) => {
      let a = route[from + Math.max(0, j - 1)],
        b = route[Math.min(to, from + j + 1)]
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
      return [x + Math.sin(angle) * 2.82, z - Math.cos(angle) * 2.82]
    })
    // Facing downhill, the first slabs fill a broad landing. Its garden
    // rail turns inward, leaving a narrower flight beside the road.
    const crest = gardenPoint(0.18, 3.32)
    const lip = gardenPoint(-4.86, 3.32)
    const high = H(...crest) + 0.155
    make(crest, lip, 4, 2.04, (i) => high - [0, 0.103, 0.262, 0.425][i])
    paths[0].landing = true
    edge[0] = gardenPoint(-4.86, 2.94)
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1],
        b = edge[i]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      // Sample the local grade. Averaging a whole flight hides the
      // steeper section and makes a few treads too high to climb.
      const slab = (t) => {
        const end = i === edge.length - 1 ? (1 - t) * len : 5
        return H(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])) + 0.115 + Math.min(0.27, end * 0.096)
      }
      let count = Math.ceil(len / 1.55)
      while (
        count < len / 0.35 &&
        Array.from({ length: count }, (_, j) => Math.abs(slab(j / count) - slab((j + 1) / count))).some(
          (rise) => rise > 0.185,
        )
      )
        count++
      make(a, b, count, 1.28, (_, t) => slab(t))
    }
  }
  if (span >= 0) {
    const a = route[span],
      b = route[span + 1],
      ya = H(...a) + 0.055,
      yb = H(...b) + 0.055
    const top = ya + 0.69,
      rise = 4,
      fall = Math.ceil((top - yb) / 0.17)
    // The approach has three deep treads below the deck. Keep the two
    // mapped landings fixed and take the extra depth out of the flat span.
    const count = 30
    const east = rise - 1,
      west = fall - 1
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const flat = (length - east * 0.44 - west * 0.37) / (count - east - west)
    const spans = Array.from({ length: count }, (_, i) => (i < east ? 0.44 : i >= count - west ? 0.37 : flat))
    make(
      a,
      b,
      count,
      deckWidth,
      (i) =>
        i < rise
          ? ya + ((i + 1) * (top - ya)) / rise
          : i >= count - fall
            ? yb + ((count - i) * (top - yb)) / fall
            : top,
      spans,
    )
  }
  function level(x, z) {
    let ground = railway.floor(x, z, walkingLevel(x, z, H(x, z), H))
    if (fork && x > 534 && x < 600 && z > -170 && z < -104) {
      const lane = Math.abs(fork.through(x, z)) - 1.36
      const branch = Math.max(Math.abs(fork.branch(x, z)) - 1.24, z + 118.45)
      const edge = Math.min(lane, branch)
      const fade = Math.min(1, (x - 534) * 0.5, (600 - x) * 0.5, (z + 170) * 0.5)
      ground += 0.084 * fade * Math.max(0, 1 - Math.max(0, edge) / 0.6)
      if (Math.hypot(x - collar[0], z - collar[1]) < 0.395) ground = H(...collar) + 0.232
    }
    if (x < 263 || x > 670 || z < -125 || z > -60) return ground
    let top = ground
    for (const p of paths) {
      const [u, v] = planCoordinates(p, x, z)
      if (u < -0.06 || u > p.length + 0.06 || Math.abs(v) > p.width * 0.5) continue
      const n = p.treads.length
      const tread = p.bridge
        ? p.treads.find((t) => u < t.start + t.run) ?? p.treads[n - 1]
        : p.treads[Math.max(0, Math.min(n - 1, Math.floor((u * n) / p.length)))]
      top = Math.max(top, tread.y)
    }
    return top
  }
  return { paths, level, beds: railway.beds, handrails: gardenRails(paths) }
}

// One set of endpoints for the steelwork, map starts and jump landings.
// The top landing is wider on the garden side. The little return across
// its lower end must stop at the next flight, clear of the walking line.
function gardenRails(paths) {
  const spans = []
  function link(a, b, angle, start, side, cross = false) {
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz)
    const { ring } = site((a.x + b.x) / 2, (a.z + b.z) / 2, len, 0.08, Math.atan2(dz, dx))
    const top = (x, z) => {
      const t = ((x - a.x) * dx + (z - a.z) * dz) / (len * len)
      return a.top + Math.max(0, Math.min(1, t)) * (b.top - a.top) + 0.032
    }
    spans.push({ a, b, angle, start, cross, side, ring, top })
  }
  for (const p of paths) {
    if (p.bridge) continue
    const { angle, treads, width, landing } = p
    const c = Math.cos(angle), s = Math.sin(angle)
    for (const side of [-1, 1]) {
      let previous
      for (const [i, { x, y, z, run }] of treads.entries()) {
        // The lower flight runs out onto an open grass bank above the fork.
        if (x < 605) break
        const end = i === treads.length - 1
        if (!landing && !end && i % 4) continue
        const u = i === 0 ? -run / 2 : end ? run / 2 : 0
        const w = side * (width / 2 - 0.028)
        const top = y + (landing ? 1.1 + (treads[0].y - y) * 0.58 : 1.02)
        const point = (v) => ({ x: x + c * u - s * v, y, z: z + s * u + c * v, top })
        const here = point(w)
        if (previous) link(previous, here, angle, previous.first, side)
        else here.first = true
        if (landing && side < 0 && end) link(here, point(w + 0.76), angle, false, side, true)
        previous = here
      }
    }
  }
  return spans
}

// UVs are metres along and across the flight. Many boots have trodden the
// middle of the snow down to grey ice and grit, the edges stay white.
function finishSlabs(slabs, { scene, assets, season }) {
  const steps = slabs.finish(scene, assets.concrete_wall_004)
  steps.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader = `
      uniform vec3 season;
      ${snowNoise}
    ` + s.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `
        #include <color_fragment>
        vec2 uv = vMapUv;
        bool nosing = uv.y>50.;
        if(nosing) uv.y -= 60.;
        float grit = texture2D(map,uv*2.14).r-.44;
        float worn = texture2D(map,uv*.37).r;
        diffuseColor.rgb *= .59+.88*worn+.49*grit;
        if(season.z>.5) {
          // Noise, not the concrete, so that no joints of the panels show in the snow.
          float broad = snowNoise(uv*vec2(.8,1.2)+4.), clods = snowNoise(uv*3.4), crumbs = snowNoise(uv*11.), fine = snowNoise(uv*37.);
          float middle = 1.-smoothstep(.2,.72,abs(uv.y+.07*sin(uv.x*1.9)));
          float trodden = middle*smoothstep(.5,.74,broad*.36+clods*.34+crumbs*.3+fine*.1);
          vec3 snow = vec3(.83,.836,.84)*(.80+.1*broad+.1*clods+.1*crumbs);
          vec3 packed = vec3(.43,.42,.40)*(.62+.45*crumbs+.4*fine);
          diffuseColor.rgb = mix(snow,packed,trodden*(.42+.4*fine));
          if(nosing) {
            float strip = smoothstep(.42,.6,broad*.42+clods*.3+.36*middle);
            diffuseColor.rgb = mix(diffuseColor.rgb*.95,vec3(.085,.079,.071)*(.6+.9*crumbs),strip*.9);
          }
        }
      `,
    )
  }
}

export function crossingDetails(options) {
  const { paths, frame, rod, cable, H, tops } = options
  const slabs = new options.Batch()
  for (const p of paths) {
    if (p.bridge) {
      marshBridge(p, options)
      continue
    }
    const { width, angle, treads } = p
    const metal = 0x383832
    for (const [i, { x, y, z, run }] of treads.entries()) {
      const { box, local } = frame(x, y, z, angle)
      const colour = [0xd6c6aa, 0xcab998, 0xd3c2a7]
      const u = (run - 0.012) * 0.5,
        v = width * 0.5
      // Thin exposed edges, a darker underside and textured upper face.
      box(0, -0.0875, 0, u * 2, 0.155, width, 0x948577)
      // The worn metal nosing. Rows from 50 up mark it for the slab shader, which
      // buries most of it in trodden snow.
      const nose = [[u - 0.026, 0.005], [u + 0.007, 0.004], [u + 0.007, -0.04]]
      for (let k = 1; k < nose.length; k++) slabs.face([-1, 1].flatMap((s) => (s < 0 ? [k - 1, k] : [k, k - 1]).map((j) => local(nose[j][0], nose[j][1], s * (v - 0.014)))), 0x685f52, [
        i * run, 60 - v, i * run + 0.04, 60 - v, i * run + 0.04, 60 + v, i * run, 60 + v,
      ])
      slabs.face([local(-u, 0, -v), local(-u, 0, v), local(u, 0, v), local(u, 0, -v)], colour[i % 3], [
        i * run, -v,
        i * run, v,
        (i + 1) * run, v,
        (i + 1) * run, -v,
      ])
      for (const side of [-1, 1]) {
        const w = side * (v - 0.028)
        box(0, -0.118, w, run + 0.012, 0.113, 0.076, 0x47392c)
        const r = i % 3 === 0 ? 0.008 : 0.007
        for (const k of [-1, 1])
          rod(local(k * 0.053, -0.08, w * 0.971), local(k * 0.053, 0.072, w * 0.971), r, metal)
        rod(local(-0.053, 0.072, w * 0.971), local(0.053, 0.072, w * 0.971), r, metal)
      }
    }
  }
  // Angle-iron posts with two rails. A weathered half-round pole lies on the
  // garden side, a flat steel channel beside the road. January 2017.
  const steel = 0x34302c, worn = 0x5b3b2b, timber = 0x857c6c
  const beam = (from, to, wide, high, tone, cap) => {
    const side = from.clone().set(from.z - to.z, 0, to.x - from.x).normalize().multiplyScalar(wide / 2)
    const at = (p, s, h) => p.clone().addScaledVector(side, s).setY(p.y + h)
    for (const s of [-1, 1]) options.solid.face([at(from, s, -high), at(to, s, -high), at(to, s, 0), at(from, s, 0)], tone)
    options.solid.face([at(from, -1, -high), at(from, 1, -high), at(to, 1, -high), at(to, -1, -high)], tone)
    // Snow settles on the timber. Hands keep the steel clear.
    const lid = cap ? tops : options.solid
    lid.face([at(from, -1, 0), at(from, 1, 0), at(to, 1, 0), at(to, -1, 0)], cap ?? 0x47403a)
  }
  for (const [i, { a, b, angle, start, cross, side }] of options.handrails.entries()) {
    const post = ({ x, y, z, top }, k) => {
      const { box } = frame(x, y, z, angle)
      box(0, (top - y) / 2 - 0.46, 0.028, 0.072, top - y + 0.9, 0.012, steel)
      box(-0.03, (top - y) / 2 - 0.46, 0, 0.012, top - y + 0.9, 0.066, steel)
      // Rust creeps up from the slab and down from the welds.
      box(0, 0.1 + 0.05 * Math.sin(k * 5), 0.035, 0.07, 0.24, 0.006, worn)
      box(0, top - y - 0.12, 0.035, 0.05, 0.13, 0.006, worn)
    }
    if (start) post(a, i)
    post(b, i + 0.5)
    const point = (p, height) => frame(p.x, height, p.z, angle).local(0, 0, 0)
    const left = point(a, a.top), right = point(b, b.top)
    if (side < 0 && !cross) {
      // The pole is not quite straight and rests on a thin strap.
      const mid = left.clone().lerp(right, 0.5)
      mid.y -= 0.012 + 0.01 * Math.sin(i * 3)
      for (const [p, q] of [[left, mid], [mid, right]]) rod(p.clone().add({ x: 0, y: -0.02, z: 0 }), q.clone().add({ x: 0, y: -0.02, z: 0 }), 0.052, timber)
      const cap = (p) => p.clone().setY(p.y + 0.028)
      beam(cap(left), cap(right), 0.066, 0.012, 0x7a7162, 0x8f8676)
      beam(left.clone().setY(left.y - 0.066), right.clone().setY(right.y - 0.066), 0.05, 0.012, worn)
    } else beam(left.clone().setY(left.y + 0.02), right.clone().setY(right.y + 0.02), 0.074, 0.042, steel)
    const low = (p) => point(p, p.y + (p.top - p.y) * 0.45)
    beam(low(a), low(b), 0.052, 0.05, i % 3 ? steel : 0x47352b)
    if (!cross) rod(point(a, a.y - 0.18), point(b, b.y - 0.18), 0.055, 0x4b3b30)
  }
  finishSlabs(slabs, options)
  pondFixtures(options)
  pondWillows(options)
  // Wires on short roadside poles follow the descent to the pond.
  for (const side of [-1, 1]) {
    let last
    const line =
      side < 0
        ? [
            [684, -48],
            [661.41, -69.36],
            poleAhead,
            [566, -113.8],
            [541, -114.9],
          ]
        : [
            [692, -60],
            bracedPole,
            forkPosts[0],
            [545, -123.9],
          ]
    for (const [dx, dz] of line) {
      const { box, local, lamp } = frame(dx, H(dx, dz), dz, dx > 585 ? 0.51 : 0.09)
      const top = dx === poleAhead[0] ? 8.7 : dx === bracedPole[0] ? 10.4 : 8.37
      const beam = top - 1.31
      rod(local(0, -0.32, 0), local(0, top - 0.04, 0), 0.119, 0x382d25)
      for (const h of [0.29, 0.96, beam - 0.09, beam + 0.11, top - 0.43])
        box(0, h, 0, 0.222, 0.036, 0.228, 0x211f19)
      if (dx === forkPosts[0][0]) {
        for (const h of [0.35, 1.2, 3.17, 5.97, 7.63])
          rod(local(0, h, 0), local(0, h + 0.064, 0), 0.136, 0x211c19)
        box(0, beam + 0.087, 0, 0.159, 0.071, 2.24, 0x463732)
        box(0, top - 0.05, 0, 0.248, 0.037, 0.25, 0x574e46)
        for (const side of [-1, 1]) {
          const w = side * 0.49
          box(0, beam + 0.235, w, 0.037, 0.24, 0.037, 0x403e38)
          for (const y of [0.24, 0.3, 0.36])
            rod(local(0, beam + y, w), local(0, beam + y + 0.033, w), 0.074, 0x363229)
          cable(local(0, beam + 0.38, w), local(0, beam + 0.19, side * 0.83))
        }
      }
      if (dx === bracedPole[0]) {
        // A second leg leans against the pole, bolted through below the beam.
        const foot = local(-0.55, 0, -2.35)
        rod(foot.setY(H(foot.x, foot.z) - 0.35), local(0.02, beam - 0.42, -0.12), 0.115, 0x453a30)
        box(0, beam - 0.78, 0, 0.12, 0.12, 1.7, 0x3c332c)
        for (const h of [2.2, 5]) box(0, h, 0, 0.25, 0.05, 0.25, 0x5d5a52)
      }
      if (dx === 661.41) {
        lamp([0, 5.19, 0], [0, 5.67, -1.12], 0.71)
        box(0, 0.81, 0, 0.46, 1.83, 0.46, 0x827b6e)
      }
      box(0, beam, 0, 0.13, 0.134, 1.88, 0x3c332c)
      for (const s of [-1, 1]) rod(local(0, beam - 0.66, 0), local(0, beam, s * 0.72), 0.023, 0x403e3a)
      const pins = [-0.83, 0, 0.83].map((w) => {
        const y = w === 0 ? top : beam + 0.19
        box(0, y - 0.13, w, 0.05, 0.3, 0.05, 0x4e514a)
        for (const h of [-0.033, 0.016, 0.068])
          rod(local(0, y + h, w), local(0, y + h + 0.038, w), 0.069, 0x211f1c)
        return local(0, y, w)
      })
      if (last)
        pins.forEach((p, j) => {
          let prev = last[j]
          for (let i = 1; i <= 12; i++) {
            const t = i / 12,
              q = last[j].clone().lerp(p, t)
            q.y -= t * (1 - t) * 3
            cable(prev, q, 0x302c28)
            prev = q
          }
        })
      last = pins
    }
  }
}

// Vegetation bands flank the gravel descent and cover the banks between
// the two sidings and the main line. Keep the route and tracks clear.
export function routePlants(data, H, roads) {
  const shrubs = [],
    trees = [],
    grass = []
  let seed = 1456
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  function plant(x, z, h, k) {
    const buffer = h < 1 ? 0.04 : Math.max(0.76, h * (k < 4 ? 0.39 : 0.71))
    if (roads.blocked(x, z, null, buffer)) return
    const y = H(x, z)
    if (k < 4) trees.push([x, z, h, k])
    else if (k === 8) grass.push(x, y - 0.045, z, h)
    else shrubs.push(x, y - 0.08, z, h, k, random(), random(), random())
  }
  for (let j = 1; j < data.route.length; j++) {
    const [x, z] = data.route[j - 1],
      [X, Z] = data.route[j]
    if (x > 705 || x < 300 || z < -133 || z > -40) continue
    const len = Math.hypot(X - x, Z - z),
      dx = (X - x) / len,
      dz = (Z - z) / len
    for (let i = 0; i < len; i += 0.27)
      for (const s of [-1, 1]) {
        const a = x + i * dx,
          b = z + i * dz
        const at = (off, h, k) => plant(a - dz * s * off, b + dx * s * off, h, k)
        const shoulder = a < 366 ? 0.95 : 2.02
        const raised = a > 592 && a < 646 && s === -1
        if ((a > 435 && a < 487 && s < 0) || (a < 575 && a > 447 && s > 0 && random() < 0.8)) continue
        const edge = raised ? 3.78 : shoulder
        at(edge + random() * 1.4, 0.19 + random() * 0.54, 8)
        if (random() < 0.52) at(edge + 0.2 + random() * 1.65, 0.44 + random() * 0.62, random() < 0.7 ? 7 : 6)
        if (a > 580 || a < 376) {
          if (random() < 0.35) at(edge + 1.4 + random() * 3.1, 1.39 + random() * 1.75, 5)
          if (random() < 0.05) at(edge + 4 + random() * 4, 4.7 + random() * 4.5, random() > 0.5 ? 3 : 2)
        }
      }
  }
  for (let i = 0; i < 1170; i++) {
    const x = 260 + random() * 28,
      z = -148 + random() * 68
    if (x > 284 + (z + 113) * 0.1 - (z < -108 && z > -128 ? 7 : 3.67) || x < 259 + (z + 98) * 0.5 + 3.1)
      continue
    const r = random()
    if (r < 0.05) plant(x, z, 7 + random() * 9, i % 3)
    else if (r < 0.47) plant(x, z, 1.16 + random() * 2.69, random() > 0.18 ? 5 : 7)
    else plant(x, z, 0.38 + random() * 0.74, 8)
  }
  // Brush fills the narrow banks between the road and both ponds.
  for (let x = 536; x < 582; x += 0.34) {
    for (const side of [-1, 1]) {
      const center = -120.15 + (x - 536) * 0.026
      const z = center + side * (3.43 + random() * 0.49)
      if (!roads.blocked(x, z, null, 0.86) && (x > 570 || side < 0 || random() > 0.46)) {
        const h = 1.9 + random() * 1.48
        // Leave room for the visible foliage, including when the leaf
        // cards rotate toward the camera at the fork.
        const bankZ = z + side * Math.max(0, h * 0.69 - 1.38)
        shrubs.push(x, H(x, bankZ) - 0.42, bankZ, h, 5, random() * 0.56, random(), random())
      }
      if (x > 566 && random() < 0.079) plant(x, z + side * 1.28, 5.7 + random() * 5, 1)
    }
  }
  for (let i = 0; i < 250; i++) {
    const x = 300 + random() * 64,
      z = -128 + (random() > 0.5 ? -1 : 1) * (4 + random() * 14)
    plant(x, z, 0.69 + random() * 2.65, i % 3 ? 5 : 7)
  }

  // The first point of the descent that is not east of x.
  const westOf = (x) => data.route.findIndex((p, j) => j >= 30 && p[0] <= x)
  const flowers = []
  // Banks of willow scrub close the view of both ponds. Use clumps of
  // mixed heights and leave the verge closest to the bend open.
  function thicket(x, z, h) {
    if (roads.blocked(x, z, null, h * 0.92)) return
    if (x < 267 && Math.abs(x - (258.9 + (z + 98.3) * 0.502)) < 4.8 + h * 0.55) return
    shrubs.push(x, H(x, z) - 0.19, z, h, random() < 0.74 ? 5 : 7, random() * 0.59, random() * 0.57, random())
  }
  function meadow(x, z, h, bloom = false) {
    if (roads.blocked(x, z, null, 0.035)) return
    const y = H(x, z)
    if (x < 267 && Math.abs(x - (258.9 + (z + 98.3) * 0.502)) < 4.21) return
    grass.push(x, y - 0.056, z, h)
    if (bloom) flowers.push(x, y, z, h * 0.84)
  }
  for (let i = 0; i < 44; i++) {
    const x = 572 + random() * 7,
      z = -123.4 - random() * 8
    if (!roads.blocked(x, z, null, 2.25))
      shrubs.push(x, H(x, z) - 0.14, z, 2.15 + random() * 1.46, 5, random() * 0.4, random(), random())
  }
  for (let x = 521; x < 574; x += 0.42) {
    const z = -125.9 + random() * 0.85
    const h = 3.76 + random() * 1.44
    shrubs.push(x, H(x, z) - 0.25, z, h, 5, random() * 0.46, random() * 0.49, random())
  }
  for (let i = 0; i < 205; i++) {
    const x = 539 + random() * 41
    const direction = i % 2 ? 1 : -1
    const z = -119.6 + (x - 560) * 0.029 + direction * (4.03 + random() * 1.28)
    thicket(x, z, (x > 565 ? 3.47 : 2.65) + random() * 1.72)
  }
  for (const [x, z, h, k] of [
    [574.1, -112.6, 9.6, 2],
    [567, -114.3, 8.9, 3],
    [550, -114.4, 11.5, 1],
    [522, -114, 9.4, 2],
    [505, -125.2, 12, 3],
    [520, -126, 7.6, 3],
    [575, -142.4, 14, 3],
    [560, -130, 8.15, 2],
    [553, -136, 7.46, 2],
  ])
    trees.push([x, z, h, k])
  const spur = data.roads.find(([p, w]) => w === 3 && near(...p[0], 580.1, -118.6))?.[0] || []
  for (let j = 1; j < spur.length; j++) {
    const [x, z] = spur[j - 1],
      [X, Z] = spur[j]
    const length = Math.hypot(X - x, Z - z)
    for (let d = 1; d < length; d += 0.29) {
      const a = x + ((X - x) * d) / length,
        b = z + ((Z - z) * d) / length
      if (j !== 1 || d > 2.3) {
        const u = a + 0.44 * (random() - 0.5)
        grass.push(u, H(u, b) - 0.033, b, 0.12 + random() * 0.27)
      }
      for (const s of [-1, 1]) {
        const u = a + s * (1.72 + random())
        meadow(u, b, 0.58 + random() * 0.79, random() < 0.14)
        thicket(u + s * (1.4 + random() * 2.25), b, 1.37 + random() * 3.6)
        if (random() < 0.076) plant(u + s * (5 + random() * 4), b, 7 + random() * 9, s < 0 ? 3 : 1)
      }
    }
  }
  // Tall grasses, meadow flowers and the pale seed heads beside the descent.
  for (let i = 0; i < 1820; i++) {
    const x = 583 + random() * 112
    const j = westOf(x)
    const [a, b] = data.route[j - 1],
      [A, B] = data.route[j]
    const z = b + ((B - b) * (x - a)) / (A - a)
    const off = 2.64 + random() ** 1.7 * 3.4
    meadow(
      x,
      z - off,
      0.39 + random() * 0.89,
      random() < 0.086 && (Math.sin(x * 0.38) > 0.04 || (x > 639 && x < 649)),
    )
  }
  for (let i = 0; i < 1420; i++) {
    const z = -164 + random() * 93
    const border = 291 + 0.102 * (z + 121) + 0.0038 * (z + 114) ** 2
    const x = border + 2.18 + random() ** 1.64 * 10.8
    meadow(x, z, 0.35 + random() * 0.97, random() < 0.038)
    if (x > border + 5 && random() < 0.21) thicket(x, z, 1.6 + random() * 3.83)
    if (x > border + 8 && random() < 0.082) plant(x, z, 5.7 + random() * 6, 3)
  }
  // Short growth and birches around the deck. Dense vegetation behind the
  // lower bank hides the exposed face of the railway cutting.
  for (let i = 0; i < 1110; i++) {
    const z = -132 + random() * 55,
      x = 266 + random() * 13
    if (x < 259 + (z + 98) * 0.5 + 3) continue
    meadow(x, z, 0.43 + random() * 0.98, random() < 0.06)
    if (i % 4 === 0 && (x < 276 || z < -128 || z > -109)) thicket(x, z, 1.55 + random() * 2.41)
    if (i % 29 === 0 && x < 275) plant(x, z, 6 + random() * 9, 3)
  }
  for (let i = 0; i < 1500; i++) {
    const z = -172 + random() * 102
    const x = 258.9 + (z + 98.3) * 0.502 - 3.54 - random() * 19
    meadow(x, z, 0.36 + random() * 0.91, random() < 0.043)
    if (i % 4 === 0) thicket(x, z, 1.4 + random() * 3.7)
    if (i % 16 === 0) plant(x, z, 6.23 + random() * 10, i % 3)
  }
  // Keep canopies and stems clear of the handrail, the ballast
  // shoulders and the merging wheel tracks.
  const clear = ([x, z, h]) =>
    !(x > 256 && x < 274 && z < -95 && z > -107 && roads.blocked(x,z,null,h*.32)) &&
    !gardenMargin(x, z) &&
    !inGarden(x, z, h * 0.32) &&
    !(x > 659 && z < -28 && roads.blocked(x, z, null, h * 0.42)) &&
    !(x > 569 && x < 583 && z > -133 && z < -122 && h > 6) &&
    !(x > 578 && x < 603 && z > -111 && z < -91) &&
    !(x > 292 && x < 318 && z > -140 && z < -85 && h > 7)
  const brush = []
  for (let j = 0; j < shrubs.length; j += 8) {
    const [x, y, z, h] = shrubs.slice(j, j + 4)
    if (x > 659 && z < -28 && (inGarden(x, z, h * 0.75) || roads.blocked(x, z, null, h * 1.11))) continue
    if (gardenMargin(x, z)) continue
    if (x > 578 && x < 600 && z > -113 && z < -98) continue
    if (x > 564 && x < 577 && z > -118 && z < -114 && h > 1.86) continue
    if (x > 563 && x < 580 && z < -121 && z > -126 && Math.abs(z + 119.74) < h * 0.995 + 1.1) continue
    brush.push(...shrubs.slice(j, j + 8))
  }
  // Alder scrub along the shaded waterline, low growth on the inside
  // bend and a much taller verge on the uphill side of the stair.
  for (let i = 0; i < 135; i++) {
    const x = 518 + random() * 49,
      z = -123.34 - random() * 0.54
    brush.push(
      x,
      H(x, z) - 0.18,
      z,
      1.51 + random() * 1.19,
      4 + (i % 4),
      random() * 0.44,
      random() * 0.49,
      random(),
    )
  }
  for (let i = 0; i < 46; i++) {
    const x = 572.51 + random() * 4.78,
      z = -123.51 - random() * 0.89
    brush.push(
      x,
      H(x, z) - 0.22,
      z,
      2.77 + random() * 1.25,
      4 + (i % 4),
      random() * 0.59,
      random() * 0.56,
      random(),
    )
  }
  for (let i = 0; i < 94; i++) {
    const x = 563.5 + random() * 14
    const z = -115.41 + 0.165 * (x - 568) + random() * 0.87
    const h = 2.9 + random() * 0.95
    brush.push(x, H(x, z) - 0.14, z, h, 4 + (i % 4), random() * 0.48, random() * 0.49, random())
  }
  for (let i = 0; i < 620; i++) {
    const x = 579 + random() * 15,
      z = -113 + random() * 10
    meadow(x, z, 0.42 + random() * 0.77, i % 35 === 0)
  }
  // Shrub cards turn with the observer. Limit their projected spread
  // to the verge even while looking down the narrow causeway.
  for (let i = 0; i < brush.length; i += 8) {
    const x = brush[i],
      z = brush[i + 2]
    if (x < 510 || x > 578 || z < -132 || z > -105) continue
    const center = x > 571.2 ? -119.5 + 0.101 * (x - 571.2) : -119.5 + 0.021 * (x - 571.2)
    const side = Math.sign(z - center)
    const edge = side < 0 ? -123.93 : -116.96 + Math.max(0, x - 560) * 0.147
    const dz = Math.min(Math.abs(edge - center), Math.abs(z - center))
    brush[i + 2] = center + side * dz
    brush[i + 1] = H(x, brush[i + 2]) - 0.17
    brush[i + 3] = Math.min(brush[i + 3], Math.max(0.28, (dz - 1.42) / 0.87))
  }
  const blades = []
  for (let i = 0; i < 680; i++) {
    const d = random() * 28
    const z = -118.6 - d
    const j=spur.findIndex(([,Z])=>Z<z)
    if(j<=0)continue
    const [u,v]=spur[j-1], [X,Z]=spur[j]
    const x=u+(X-u)*(z-v)/(Z-v)
    const a = x + (random() < 0.5 ? -1 : 1) * (0.986 + random() * 0.96)
    if (d > 2.3) blades.push(a, H(a, z), z, 0.19 + random() * 0.38)
    if (d > 3.6 && i % 2) blades.push(x, H(x, z), z, 0.16 + random() * 0.27)
  }
  for (let i = 0; i < 34; i++) {
    const x = 589 + random() * 10,
      z = -123.7 - random() * 11.46
    brush.push(x, H(x, z) - 0.23, z, 2.36 + random() * 2.86, 4 + (i % 4), random(), random(), random())
  }
  for (let i = 0; i < 3800; i++) {
    const x = 585 + random() * 87,
      j = westOf(x)
    const [u, v] = data.route[j - 1],
      [X, Z] = data.route[j]
    const z = v + ((Z - v) * (x - u)) / (X - u)
    const w = 1.91 + random() ** 1.42 * 3.25
    const b = z - w * Math.hypot(1, (Z - v) / (X - u))
    const h = (0.55 + random() * 0.73) * Math.min(1, (w - 1.47) * 0.91)
    blades.push(x, H(x, b), b, h)
    if (i % 21 === 0 && w > 2.12) flowers.push(x, H(x, b), b, h * 0.91)
  }
  const tufts = []
  for (let i = 0; i < grass.length; i += 4) {
    const [x, y, z, h] = grass.slice(i, i + 4)
    if (gardenMargin(x, z) && z > -89 + 0.56 * (x - 641.6)) continue
    if (x > 592 && x < 645 && z > -110 + (x - 596) * 0.45 && roads.blocked(x, z, null, 2.4)) continue
    if (x > 260 && x < 303 && z > -161 && z < -73 && Math.abs(x - 284.1 - 0.1 * (z + 113)) < 3.34) continue
    if (!onPowerApron(x, z, 0.24)) tufts.push(x, y, z, h)
  }
  const stand = trees.filter(clear)
  stand.push([560.46, -116.97, 13.94, 1], [558.93, -117.21, 12.31, 3], [299.5, -117.38, 9.94, 3])
  // `posts` takes x, the height of the top, z and a radius of whatever stands like a trunk: planted trees, lamps, poles.
  return { ...trimPondVerge({ trees: stand, shrubs: brush, grass: tufts, flowers, meadow: blades }, data, H), posts: [] }
}
