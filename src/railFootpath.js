import * as T from 'three'
import { marshAlders } from './marshAlders.js'
import { crossingSnow, crossingWear } from './crossingSnow.js'
import { marshBed } from './railMarsh.js'
import { looseGround, strewn } from './grit.js'
import { benchHeight, halfBed, steelRail, trackNetwork } from './railTrack.js'

// The two industrial lines and the main railway intersect the trail at
// different angles. Split the OSM lines exactly where the detailed beds
// meet the standard track sections.
export const sidingIds = [129707329, 149430572, 257711253]
const clamp = (t) => Math.max(0, Math.min(1, t))
const lerp = (a, b, t) => a + (b - a) * t
export const signalFoot = [286.64, -130.8]
// The leaning support is visible both across the deck and looking
// south between the sidings. Their bearings meet on the bank lip.
const crossingPole = [289.22, -105.18]
export const wirePosts = [
  [293, -176],
  [288.74, -127.5],
  crossingPole,
  [300, -56],
]
const mainLine = 257711253
const highSiding = 149430572
const bankWeight = (z) => clamp((44 - Math.abs(z + 114)) / 18)
function makeBed(path, ref, H) {
  const line = path[0][1] > path.at(-1)[1] ? path.slice().reverse() : path
  const before = [],
    core = [],
    after = []
  for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i]
    if (i) {
      const [u, v] = line[i - 1]
      for (const [cut, left, right] of [
        [-161, before, core],
        [-72, core, after],
      ]) {
        if (v < cut && z >= cut) {
          const p = [lerp(u, x, (cut - v) / (z - v)), cut]
          left.push(p)
          right.push(p)
        }
      }
    }
    if (z !== -161 && z !== -72) (z < -161 ? before : z < -72 ? core : after).push(line[i])
  }
  const joints = []
  let along = 0
  for (let i = 1; i < core.length; i++) {
    const [x, z] = core[i - 1],
      [X, Z] = core[i]
    const len = Math.hypot(X - x, Z - z),
      n = Math.ceil(len / 0.63)
    for (let j = 0; j <= n; j++) {
      if (i > 1 && !j) continue
      const a = lerp(x, X, j / n),
        b = lerp(z, Z, j / n)
      joints.push({ x: a, z: b, h: H(a, b), s: along + (len * j) / n })
    }
    along += len
  }
  for (let i = 0; i < joints.length; i++) {
    const a = joints[Math.max(0, i - 1)],
      b = joints[Math.min(i + 1, joints.length - 1)],
      p = joints[i]
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    p.nx = (b.z - a.z) / len
    p.nz = (a.x - b.x) / len
  }
  if (ref === mainLine) {
    // Limit short kinks at triangle boundaries. Both rails clear the
    // higher seat, even on a cross slope near the marsh.
    const source = joints.map(p => 0.128 + Math.max(p.h,
      ...[-0.85, 0.85].map(w => H(p.x + p.nx * w, p.z + p.nz * w) - 0.082)))
    for (const [i, p] of joints.entries()) {
      const neighbours = source.slice(Math.max(i - 6, 0), i + 7)
      const mean = neighbours.reduce((v, h) => v + h, 0) / neighbours.length
      // The main line crosses higher than the sampled marsh floor in
      // both views along the deck. Feather the lift back to both joins.
      const t = Math.min((p.z + 161) / 56, (-72 - p.z) / 33)
      const y = Math.max(source[i] - 0.008, mean) + 0.8 * t * t * (3 - 2 * t)
      const blend = clamp(Math.min(p.z + 161, -72 - p.z) / 13)
      p.y = lerp(benchHeight(p, H), y, blend)
    }
  } else {
    // The two sidings rise together above the marsh (terrain.siding_crest).
    // Keep the 1.69 m step seen from the lower line in summer. Ease into
    // the outer grade over 12 m instead of following each terrain triangle.
    const grade = z => (ref === highSiding ? 16.39 : 14.7) + 0.006 * (z + 115)
    const ease = d => d < 0 ? 0 : d < 12 ? d * d / 24 : d - 6
    const first = joints[0], last = joints.at(-1)
    const north = (benchHeight(first, H) - grade(first.z)) / ease(-121 - first.z)
    const south = (benchHeight(last, H) - grade(last.z)) / ease(last.z + 106)
    for (const p of joints)
      p.y = grade(p.z) + north * ease(-121 - p.z) + south * ease(p.z + 106)
  }
  const segments = joints.slice(1).map((p, i) => {
    const a = joints[i],
      dx = p.x - a.x,
      dz = p.z - a.z
    return { a, b: p, dx, dz, d2: dx * dx + dz * dz }
  })
  // Precompute sections for both the ballast mesh and the walker's
  // contact surface. A 4 m terrain cell spans most of the steep bank.
  const widths =
    ref === 129707329
      ? [-4.24, -3.25, -2.5, -1.87, -1.42, -0.88, 0.88, 1.42, 2.05, 2.55, 3.06, 3.63]
      : ref === highSiding
        ? [
            -4.62, -4.1, -3.5, -3.04, -2.35, -1.65, -1.42, -1.16, -0.88, 0.88, 1.42, 2.25, 3.2, 4.45, 6.4,
            8.1, 8.65,
          ]
        : [-4.62, -4.1, -3.5, -3.04, -2.35, -1.42, -0.88, 0.88, 1.42, 2.35, 3.5]
  function at(p, w) {
    // Let the wide banks taper into the normal ballast shoulders before
    // each join. Keep the rail seats and the fitted crossing unchanged.
    const blend = clamp(Math.min(p.z + 161, -72 - p.z) / 13)
    const edge = w > 0 ? widths.at(-1) : -widths[0]
    if (Math.abs(w) > 1.42)
      w = Math.sign(w) * (1.42 + (Math.abs(w) - 1.42) * lerp((halfBed - 1.42) / (edge - 1.42), 1, blend))
    const x = p.x + w * p.nx,
      z = p.z + w * p.nz,
      ground = H(x, z)
    const fall = clamp((Math.abs(w) - 1.42) / 1.5)
    let y = Math.max(ground + 0.039, lerp(p.y, ground + 0.064, fall))
    if (ref === highSiding) {
      // Worn lip under the exposed timber ends. The far side is a
      // grass shoulder extending past the rail, with a gentler fall.
      const weight = bankWeight(z)
      if (w < -0.88) {
        const lip = 0.118 * clamp((-w - 0.88) / 0.54)
        const bank = p.y - lip - 0.625 * Math.max(0, -w - 1.42)
        // A short gravel spur carries the mast foundation out from
        // the upper track. The toe stays clear of the lower sleepers.
        const reach = clamp((3.4 - Math.abs(z - crossingPole[1])) / 2.6)
        const shelf = p.y - 0.16 - 1.36 * Math.max(0, -w - 3.42)
        const shoulder = lerp(bank, Math.max(bank, shelf), reach * reach * (3 - 2 * reach))
        y = lerp(y, Math.max(ground + 0.039, shoulder), weight)
      } else if (w > 1.42) {
        const shelf = p.y - 0.095 * (w - 1.42) + 0.032 * Math.sin(1.68 * z + w)
        y = lerp(y, Math.max(y, shelf), weight * clamp((8.65 - w) / 4.2))
        // The path from the sheds ends at w=7.98. Bring the last half
        // metre down through its 34 mm gravel coat, into the turf.
        if (w > 6.4) {
          const toe = ground + .041 - .061 * clamp((w - 8.1) / .55)
          y = lerp(y, toe, weight * clamp((w - 6.4) / 1.7))
        }
      }
    }
    if (ref === 129707329) {
      // The narrow landing beside the sleepers rolls into the west
      // slope where the trail turns down to the footbridge.
      if (w < -0.88) {
        const shoulder = p.y - 0.13 * clamp((-w - .88) / .54) - 0.53 * Math.max(0, -w - 1.42)
        const toe = clamp((w + 4.24) / 1.74)
        // Bury the outer edge in the terrain instead of leaving a
        // vertical lip at the transition from the birch bank.
        y = lerp(y, Math.max(ground + .039, shoulder), bankWeight(z) * toe)
        y = lerp(ground - .012, y, clamp(w + 4.24))
      } else if (w > 2) {
        // Tuck the last row of stone under the toe of the upper bed.
        y = lerp(y, ground + .015 - .14 * Math.max(0, w - 3), clamp((w - 2) / .55))
      } else if (w < 1.47)
        y += 0.041 + 0.021 * Math.sin(8.4 * z + 17.5 * w) + 0.009 * Math.cos(1.81 * z - w)
    }
    const join = lerp(p.y, ground + .033, clamp((Math.abs(w) - 1.42) / (halfBed - 1.42)))
    return [x, lerp(Math.max(ground + .029, join), y, blend), z]
  }
  for (const p of joints) {
    p.section = widths.map(w => at(p, w))
    p.offsets = p.section.map(([x, , z]) => (x - p.x) * p.nx + (z - p.z) * p.nz)
  }
  // A loose chip sits on the straight chord between adjacent mesh
  // vertices. The graded profile beneath a sleeper can differ by several
  // centimetres, particularly where the shoulder breaks away.
  function stoneSeat(p, w) {
    let i = 1
    while (i < widths.length - 1 && widths[i] < w) i++
    const a = p.section[i - 1], b = p.section[i]
    const t = (w - widths[i - 1]) / (widths[i] - widths[i - 1])
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
  }
  return { ref, segments, widths, at, stoneSeat, outer: [before, after] }
}

export function footRails(data, H) {
  const beds = data.rails
    .filter((t) => sidingIds.includes(t[3]))
    .map(([path, , , ref]) => makeBed(path, ref, H))
  const rows = new Map()
  // Query the same diagonal as Batch.face for the raised shoulders
  // beyond the ordinary sleeper contact strip.
  const bankRows = new Map()
  function triangle(a, b, c) {
    const u = b[0] - a[0],
      v = b[2] - a[2],
      r = c[0] - a[0],
      s = c[2] - a[2]
    const det = u * s - r * v
    if (Math.abs(det) < 1e-8) return
    const height = (x, z) => {
      const t = ((x - a[0]) * s - (z - a[2]) * r) / det,
        m = ((z - a[2]) * u - (x - a[0]) * v) / det
      return t < -1e-6 || m < -1e-6 || t + m > 1.000001
        ? -Infinity
        : a[1] + t * (b[1] - a[1]) + m * (c[1] - a[1])
    }
    for (let j = Math.floor(Math.min(a[2], b[2], c[2])); j <= Math.max(a[2], b[2], c[2]); j++) {
      if (!bankRows.has(j)) bankRows.set(j, [])
      bankRows.get(j).push(height)
    }
  }
  for (const bed of beds)
    for (const { a, b } of bed.segments)
      for (let j = 1; j < bed.widths.length; j++) {
        triangle(a.section[j - 1], b.section[j - 1], b.section[j])
        triangle(a.section[j - 1], b.section[j], a.section[j])
      }
  for (const bed of beds)
    for (const s of bed.segments) {
      for (let j = Math.floor(s.a.z - 3); j <= s.b.z + 3; j++) {
        if (!rows.has(j)) rows.set(j, [])
        rows.get(j).push(s)
      }
    }
  function floor(x, z, y) {
    if (x < 218 || x > 310 || z < -161 || z > -72) return y
    let best = 2.65,
      level = y
    for (const { a, b, dx, dz, d2 } of rows.get(Math.floor(z)) || []) {
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / d2)
      const d = Math.hypot(x - lerp(a.x, b.x, t), z - lerp(a.z, b.z, t))
      if (d >= best) continue
      best = d
      const rail = 0.1 * clamp(1 - Math.abs(d - 0.76) / 0.27)
      // Use the actual face of the raised bed beyond the sleeper ends.
      // A wide ground blend here would let the walker hover over the cut.
      const contact = clamp((1.42 - d) / 0.28)
      level = lerp(y, lerp(a.y, b.y, t) + 0.048 + rail, contact)
    }
    for (const height of bankRows.get(Math.floor(z)) || []) level = Math.max(level, height(x, z))
    return Math.max(level, y)
  }
  return { beds, floor }
}

export function sidingDetails({
  rails,
  beds,
  scene,
  assets,
  frame,
  rod,
  cable,
  plants,
  level,
  shoreHeight,
  solid,
  Batch,
  H,
  season,
  rocks,
}) {
  const snow = new Batch()
  const stone = new Batch(), toes = []
  const sleepers = new Batch()
  let seed = 108
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const colours = [0xa6a29a, 0x776659, 0x93867b, 0x68635a, 0xab9a82, 0x837c79]
  const chip = (x, y, z, r) => {
    const rot = new T.Quaternion().setFromEuler(new T.Euler(random(), random() * 6, random()))
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), rot, new T.Vector3(r, r * 0.52, r * 0.78))
    rocks.push([m, colours[Math.floor(random() * colours.length)]])
  }
  for (const { segments, ref, widths, stoneSeat } of beds) {
    const west = ref === 129707329,
      main = ref === mainLine
    const side = (p, w, dy = 0) => [p.x + w * p.nx, p.y + dy, p.z + w * p.nz]
    const snowLine = (p, i) => {
      const [x, y, z] = p.section[i]
      const w = Math.abs(p.offsets[i])
      const depth = 0.117 + 0.019 * Math.sin(3.11 * p.s + x) - (west ? 0.023 : 0)
      const snow = lerp(depth, .006, clamp((w - 1.36) / 2.04))
      // Match the outer snow vertices across the whole joint, including
      // the extra subdivisions on the broad slope at the crossing.
      const fade = clamp(Math.min(p.z + 161, -72 - p.z) / 7)
      const join = lerp(.108, .006, clamp((w - 1.42) / (halfBed - 1.42)))
      return [x, y + lerp(join, snow, fade), z]
    }
    for (const { a, b, dx, dz } of segments) {
      const x = (a.x + b.x) * 0.5,
        z = (a.z + b.z) * 0.5,
        y = (a.y + b.y) * 0.5
      for (let j = 1; j < widths.length; j++) {
        const tint = widths[j-1] < 0 && widths[j] > 0 ? 0xccc5ba : 0xd8d1c6
        const uv = [a.offsets[j-1], a.s, b.offsets[j-1], b.s, b.offsets[j], b.s, a.offsets[j], a.s]
        snow.face([snowLine(a, j - 1), snowLine(b, j - 1), snowLine(b, j), snowLine(a, j)], 0xffffff, uv)
        stone.face(
          [a.section[j - 1], b.section[j - 1], b.section[j], a.section[j]],
          tint,
          uv.map(k => k / 2.8),
        )
        const first = +(j === 1), last = +(j === widths.length - 1)
        toes.push(first, first, last, last)
      }
      const { box, local } = frame(x, y, z, Math.atan2(dz, dx))
      const concrete = west || main
      box(
        0,
        -0.045,
        0,
        0.247,
        0.155,
        2.68,
        concrete ? [0x888375, 0x8e877f, 0x76716c][Math.floor(random() * 3)] : 0x453a30,
      )
      if (west) {
        const a = x * 0.48,
          b = z * 0.73
        sleepers.face(
          [
            local(-0.123, 0.034, -1.34),
            local(-0.123, 0.034, 1.34),
            local(0.123, 0.034, 1.34),
            local(0.123, 0.034, -1.34),
          ],
          0xd2c6b2,
          [a, b, a, b + 1.68, a + 0.155, b + 1.68, a + 0.155, b],
        )
      }
      for (const w of [-0.76, 0.76]) {
        box(0, 0.042, w, 0.196, 0.022, 0.312, 0x47372f)
        for (const v of [-0.114, 0.114]) {
          box(0, 0.069, w + v, 0.072, 0.04, 0.044, 0x604b3c)
          if (!main && Math.abs(z + 112) < 21) {
            box(0, 0.089, w + v * 0.76, 0.05, 0.017, 0.088, 0x856550)
            box(0, 0.103, w + v, 0.031, 0.018, 0.031, 0x514437, 0.31)
          }
        }
        // Extrude a continuous rail profile to keep joints flush on bends.
        steelRail(solid, (t, u, h) => side(t ? b : a, w + u, h))
      }
      if (Math.abs(z + 111) < 25)
        for (let i = 0; i < 17; i++) {
          const w = (random() - 0.5) * 4.5
          if (Math.abs(Math.abs(w) - 0.76) < 0.145) continue
          const [X, Y, Z] = stoneSeat(a, w)
          chip(X, Y + 0.003, Z, 0.022 + random() * 0.048)
        }
    }
  }
  // Reeds and willow scrub sit on the far shoulder. The footpath
  // crosses it obliquely, then bends towards the road by the sheds.
  const upper = beds.find((bed) => bed.ref === highSiding)
  for (const { a } of upper?.segments || []) {
    if (a.z < -147 || a.z > -84) continue
    for (let i = 0; i < 21; i++) {
      const w = 1.87 + random() ** 1.31 * 4.68
      const x = a.x + w * a.nx,
        z = a.z + w * a.nz + random() * 0.61
      const trail = Math.abs(z + 120.8 + (x - 290.9) * 0.494)
      if (trail < 1.24 || (z < -114.1 && z > -119.8)) continue
      const y = level(x, z)
      plants.meadow.push(x, y - 0.058, z, 0.32 + random() * 0.86)
      if (i % 5 === 0) plants.grass.push(x, y - 0.049, z, 0.22 + random() * 0.56)
      if (w > 4.6 && trail > 3.4 && i % 4 === 0)
        plants.shrubs.push(x, y - 0.13, z, 1.7 + random() * 2.43, 5, random(), random(), random())
    }
  }
  // Small deciduous crowns screen the marsh on either side of the
  // bridge entrance, leaving the path beside the track open.
  for (let i = 0; i < 146; i++) {
    const z = -144 + random() * 53
    if (z > -113 && z < -100) continue
    const x = 278.5 + 0.083 * (z + 113) - random() * 2.64
    const ground = marshBed(x, z, H(x, z))?.y ?? H(x, z)
    plants.shrubs.push(x, ground - 0.18, z, 2.11 + random() * 3.74, 5, random() * 0.65, random(), random())
    if (i % 6 === 0) plants.trees.push([x - 1.17, z, 6.91 + random() * 5.13, 3])
  }
  // A low ridge of broken stone flanks the beaten path to the bridge.
  for (let n = 0; n < 430; n++) {
    const z = -126 + random() * 15.3,
      x = 278.5 + 0.067 * (z + 113) + (random() - 0.5) * 1.94
    const r = 0.035 + random() ** 2 * 0.38
    const floor = shoreHeight(x, z)
    chip(x, floor - r * 0.24, z, r)
  }
  // The sheltered flank is lined with tall saplings, leaving a narrow
  // gap on the trail below the rail. Their canopy hides much of the pond.
  for (let i = 0; i < 136; i++) {
    const z = -146 + (i / 136) * 52
    const x = 277.64 + Math.sin(z * 1.37) * 0.71 + 0.082 * (z + 112)
    if (z > -108.43 && z < -102.28) continue
    const ground = marshBed(x, z, H(x, z))?.y ?? H(x, z)
    const h = 2.84 + 0.77 * Math.cos(z * 0.49) + 1.24 * Math.sin(z * 1.86)
    plants.shrubs.push(x, ground - 0.14, z, h, 5 + (i % 3), (i * 0.812) % 1, (i * 0.367) % 1, (i * 0.253) % 1)
  }
  sleepers.finish(scene, assets.concrete_wall_004)
  const extension = new Batch()
  const railway = trackNetwork({ scene, Batch, assets, rails, beds, H, stone: extension })
  const ballast = stone.finish(scene, assets.rocky_gravel)
  // One along both outer edges, where the bed thins out to single stones.
  ballast.geometry.setAttribute('toe', new T.Float32BufferAttribute(toes, 1))
  const outer = extension.finish(scene, assets.rocky_gravel)
  const winter = crossingSnow(snow, scene, assets, season, false, outer.geometry)
  outer.material.defines = { OUTER_TRACK: 1 }
  outer.material.userData.pavement = ballast.material.userData.pavement = true
  outer.material.onBeforeCompile = ballast.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.sand = { value: assets.gravel_road }
    s.uniforms.verge = { value: assets.grass_ground }
    s.vertexShader =
      '#ifndef OUTER_TRACK\nattribute float toe; varying float outside;\n#endif\nvarying vec2 town;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n town=position.xz;\n#ifndef OUTER_TRACK\noutside=toe;\n#endif')
    s.fragmentShader =
      '#ifndef OUTER_TRACK\nvarying float outside;\n#endif\nvarying vec2 town;uniform sampler2D sand,verge;uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      stoneSize=.62;
      vec3 tex=texture2D(map,town/2.86).rgb;
      float shade=dot(tex,vec3(.6,1.3,.67));
      float grit=texture2D(map,town/1.04).g;
      float flecks=texture2D(sand,town/2.6).r;
      float patchTone=texture2D(map,town/5.6).g;
      float chips=texture2D(map,vec2(town.x+town.y,town.y-town.x)/1.74).r;
      // Cool crushed granite, with warmer, coarser fragments. Keep a
      // second frequency on the slope where the first one foreshortens.
      float value=(.44+.15*shade)*(.62+.22*grit)*(.8+.16*chips)*(.64+.63*patchTone);
      vec3 rock=mix(vec3(.80,.91,1.04),vec3(1.16,1.05,.92),smoothstep(.17,.51,patchTone))*value;
      rock = rock * 1.28 + vec3(.056,.059,.06);
      // At the station the ballast is the pink granite of the quarry, as in August 2008.
      float station=smoothstep(180.,480.,town.y);
      rock*=mix(vec3(1.),vec3(1.36,.93,.77),station);
      rock+=vec3(.92,.99,1.07)*.06*smoothstep(.46,.73,grit);
      #ifdef OUTER_TRACK
        float dist = 100., turn = 100., worn = 100., trackside = 100.;
      #else
        ${crossingWear}
      #endif
      float side=abs(vMapUv.x*2.8);
      // Break up the toe of the embankment with scattered gravel.
      #ifdef OUTER_TRACK
        // The outermost stones lie singly on the grass.
        float past = side + .39 * (grit-.29) + .8 * (patchTone-.32) - 1.86;
      #else
        float past = .55 * (outside + 1.1 * (patchTone-.32) + .5 * (grit-.29) - .42);
        // The worn path continues over the thinning stones at the two
        // landings. Leave gaps in the gravel only outside the tread.
        float tread=1.-smoothstep(.23,.83,min(dist,trackside*1.39)+.41*(grit-.29)+.36*(patchTone-.32));
        past-=.49*tread;
      #endif
      if (past > 0. && !${strewn('1.1*past')}) discard;
      vec2 coarseUV=vec2(.87*town.x-.49*town.y,.49*town.x+.87*town.y);
      vec3 stones=texture2D(map,coarseUV*.159).rgb;
      float grey=dot(stones,vec3(.65,1.19,.76));
      float speckle=texture2D(map,town*.36).g;
      float vein=texture2D(map,town*.047).g;
      float path=(1.-smoothstep(.21,1.39,min(dist,trackside*1.39)+.53*(shade-.82)+1.44*(flecks-.39)+.69*(vein-.28)))*smoothstep(.81,1.38,side);
      float dust=dot(texture2D(sand,town/3.8).rgb,vec3(.61,1.45,.58));
      rock=mix(rock,vec3(1.19,1.095,.99)*dust*dust*(.62+.54*grit),(.61+.14*shade)*path);
      float crossing=1.-smoothstep(.37,1.3,dist+.43*(shade-.82));
      rock+=vec3(.122,.092,.059)*crossing;
      // Cool grey faces, warm fragments and occasional pale quartz
      // interrupt the trodden dust. Shade the exposed ends of the ties.
      float fleck=clamp(.64+.6*(grey-.69)+.3*(speckle-.27),.13,1.89);
      vec3 granite=mix(mix(vec3(.884,.938,1.13),vec3(.96,.93,.96),station),vec3(1.19,1.04,.98),smoothstep(.21,.47,stones.g));
      rock*=granite*mix(fleck, .7+.43*fleck,path*.83);
      rock+=vec3(.21,.19,.17)*smoothstep(1.05,1.31,grey)*.3;
      float lip=1.-smoothstep(0.,.45,abs(side-1.37));
      float marsh=smoothstep(-161.,-146.,town.y)*(1.-smoothstep(-87.,-72.,town.y))*(1.-smoothstep(304.,314.,town.x));
      float highBank=marsh*smoothstep(288.8,290.2,town.x-.1*(town.y+111.));
      // Fine sand fills the spaces between stones on the diagonal
      // climb. Leave a broken edge where the sleepers project.
      float sandLine=min(turn, worn*1.44+.52)+.39*(grey-.81)+.93*(vein-.29);
      float rampDust=(1.-smoothstep(.36,2.11,sandLine))*smoothstep(1.31,1.87,side);
      vec3 fines=vec3(.81,.702,.543)*(.42+.48*dust+.29*patchTone+.17*fleck);
      // Light, weathered stone in the foot crossing. The darker
      // band of oil and rust runs down the middle of the lower track.
      float crossingArea=marsh*(1.-smoothstep(13.,26.,abs(town.y+111.)))*smoothstep(274.,280.,town.x);
      float centre=(1.-smoothstep(.54,1.09,side))*(1.-highBank);
      float warm=clamp(.56+.62*(vein-.3)+.33*(patchTone-.31),.17,.94);
      vec3 gravel=mix(vec3(.456,.491,.518),vec3(.906,.721,.53),warm);
      gravel*=clamp(.73*fleck+.54*chips+.37*(shade-.75),.16,1.52);
      rock=mix(rock,gravel,crossingArea*(.72-.3*path)*(1.-.19*centre));
      // A thin apron of pale fines lies between the exposed lower ties.
      float lowerBed=(1.-highBank)*(1.-smoothstep(1.57,2.42,side));
      rock+=crossingArea*lowerBed*vec3(.31,.257,.174)*(.34+.75*fleck);
      rock=mix(rock,fines,rampDust*(.74+.14*smoothstep(.1,.5,grit)));
      rock*=1.-lip*highBank*.47;
      float gritEdge=1.-smoothstep(.42,1.35,trackside+.48*(vein-.29));
      rock=mix(rock,fines*(.95+.32*patchTone),gritEdge*.79);
      float buried=smoothstep(1.78,2.68,side+vein-.29)*(1.-path);
      rock=mix(rock,vec3(.141,.163,.066)*(.4+grey),buried*.37*smoothstep(.3,.47,patchTone));
      float terrace=marsh*smoothstep(292.2,293.2,town.x-.102*(town.y+112.))*smoothstep(1.68,3.3,side+shade-.8);
      if(terrace>0.){
        vec3 turf=texture2D(verge,town/4.1).rgb*vec3(.58,.65,.47);
        turf=mix(turf,vec3(.58,.31,.092)*(.38+.54*grit),season.y*.3);
        rock=mix(rock,turf,terrace*(1.-path));
      }
      #ifdef OUTER_TRACK
        float joint=abs(fract(vMapUv.y)-.5);
      #else
        float joint=abs(fract(vMapUv.y*2.8/.623)-.5);
      #endif
      float edge=1.-smoothstep(.06,.33,abs(side-.76));
      rock*=1.-.27*edge-.18*(1.-smoothstep(.18,.41,joint))*(1.-smoothstep(1.35,1.57,side));
      diffuseColor.rgb*=mix(rock,vec3(.72,.76,.8)*(.48+.59*shade),season.z);
      stony=(1.-.72*max(path,max(rampDust,gritEdge)))*(1.-terrace*(1.-path))*(1.-.7*season.z);
      sandy=.3*season.z;
      #ifndef OUTER_TRACK
        // Fine, pressed gravel carries the same diagonal over both
        // sidings. Keep the rusty seats visible right under each rail.
        float pressed=tread*(1.-edge)*(1.-season.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,fines*(.91+.38*patchTone),.38*pressed);
        stony*=1.-.6*pressed;
        sandy+=.62*pressed;
      #endif
      #ifdef OUTER_TRACK
        // The distant representation follows the same gauge and tie spacing.
        float farTrack=smoothstep(62.,99.,length(vViewPosition));
        float sleeper=(1.-smoothstep(.17,.24,joint))*(1.-smoothstep(1.29,1.36,side));
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.105,.087,.071), farTrack*sleeper*(1.-season.z));
        float web=abs(side-.76);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.045,.035),farTrack*(1.-smoothstep(.052,.089,web)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.52,.46),farTrack*(1.-smoothstep(.02,.048,web)));
      #endif
    `,
      )
    looseGround(s, assets)
  }
  marshAlders({ frame, H, level, rod, cable, plants })
  // Saplings take root on a low spoil ridge above the west path.
  for (const [x, z, h, bend] of [
    [278.68, -108.62, 6.6, 0.54],
    [278.11, -112.37, 9.25, -0.44],
    [277.4, -119.48, 7.2, 0.57],
  ]) {
    const { local } = frame(x, shoreHeight(x, z), z, 0)
    const leaves = []
    let last = local(0, -0.17, 0)
    for (let i = 1; i <= 15; i++) {
      const k = i / 15,
        r = 0.068 * (1.06 - k)
      const top = local(0.24 * Math.sin(6 * k), h * k, k * bend + 0.115 * Math.sin(k * 11))
      rod(last, top, r, i % 4 ? 0xbdb6a4 : 0x897d6d)
      for (const j of [0.13 + random() * 0.32, 0.58 + random() * 0.31]) {
        const t = last.clone().lerp(top, j)
        t.x += r * 0.47
        t.z += (random() - 0.52) * r
        rod(t, t.clone().add(new T.Vector3(0.003, 0.019 + random() * 0.058, 0.018)), r * 0.71, 0x423e36)
      }
      if (i > 3) {
        const a = 2.38 * i,
          d = (1 - k) * 1.81 + 0.22
        const tip = top.clone().add(new T.Vector3(Math.cos(a) * d, 0.22 + random() * 0.63, Math.sin(a) * d))
        rod(top, tip, 0.018 * (1.4 - k), 0x534837)
        leaves.push([tip.x, tip.y - 0.91, tip.z, 1.45 + random() * 1.54])
      }
      last = top
    }
    plants.trees.push([x, z, h, 1, 0, leaves])
  }
  for (let i = 0; i < 1150; i++) {
    const z = -129 + random() * 30
    const x = 278.45 + 0.049 * (z + 113) + (random() - 0.5) * 2.17
    if (z < -108.2) {
      const h = 0.16 + random() * 0.25
      plants.meadow.push(x, shoreHeight(x, z) - 0.031, z, h)
    }
    if (i % 2) continue
    const dx = 291.86 + 0.102 * (z + 112) + 0.0038 * (z + 114) ** 2 - 1.68 - random() * 2.9
    const ground = level(dx, z)
    chip(dx, ground, z, random() * 0.037 + 0.011)
    if (z > -109.4 || z < -124.1 || (z < -116.95 && z > -117.9 && dx > 288.5)) {
      for (let j = 0; j < 3; j++) {
        const A = dx + 0.41 * (random() - 0.5),
          B = z + 0.61 * (random() - 0.5)
        const h = 0.12 + random() * 0.31
        // The lower half of the shoulder is bare gravel under the mast.
        const height = level(A, B)
        if (B < -109.4 || height > 16.08 || B > -100) plants.meadow.push(A, height - 0.024, B, h)
      }
    }
  }
  // Scatter angular granite on the inside of the bend and under the first tread.
  for (let i = 0; i < 316; i++) {
    const t = random() ** 1.4 * 1.95
    const edge = (random() > 0.5 ? 1 : -1) * random() ** 0.49 * 0.89
    const x = 278.7 + t + 0.205 * edge,
      z = -105.17 - t * (0.16 + 0.32 * t) - 0.979 * edge
    const r = 0.009 + random() ** 3 * (Math.abs(edge) > 0.68 ? 0.062 : 0.027)
    chip(x, H(x, z) + 0.041 - r * 0.32, z, r)
  }
  // Short length of dark timber on the shoulder below the signal.
  {
    const x = 285.94,
      z = -119.45
    const { box } = frame(x, level(x, z), z, 1.37)
    box(0, 0.061, 0, 1.41, 0.207, 0.273, 0x473d39)
    box(0.3, 0.173, 0, 0.21, 0.022, 0.286, 0x49332b)
    for (const u of [-0.39, 0.254, 0.347]) box(u, 0.178, -0.046, 0.032, 0.051, 0.044, 0x292823)
    for (let i = 0; i < 35; i++) {
      const a = x + random() - 0.5,
        b = z + random() * 2.3 - 1.15
      chip(a, level(a, b), b, 0.034 + random() * 0.079)
    }
  }
  // A two-aspect signal on a concrete plinth, looking down the siding.
  {
    const [x, z] = signalFoot,
      { box, local } = frame(x, level(x, z), z, -0.06)
    box(0, 0.38, 0, 0.58, 1.06, 0.53, 0x746f62)
    box(0, 0.894, 0, 0.44, 0.078, 0.41, 0x474239)
    box(-0.27, 1.06, -0.28, 0.36, 0.581, 0.25, 0x676761)
    box(-0.27, 1.35, -0.28, 0.405, 0.046, 0.294, 0x403e38)
    rod(local(-0.186, 0.33, -0.25), local(-0.186, 4.57, -0.25), 0.019, 0x403830)
    for (const s of [-1, 1]) {
      rod(local(0.157 * s, 4.01, -0.065), local(0.157 * s, 5.27, -0.065), 0.034, 0x22221e)
    }
    rod(local(0, 0.84, 0), local(0, 4.87, 0), 0.091, 0x60564b)
    box(0, 3.22, 0.123, 0.17, 0.61, 0.032, 0xe0daca)
    for (let i = 0; i < 3; i++) box(0, 3.04 + i * 0.166, 0.142, 0.083, 0.08, 0.009, 0x26221d)
    box(0, 4.75, 0.12, 0.67, 0.845, 0.16, 0x151613)
    for (const h of [4.38, 5.12]) rod(local(0, h, 0), local(0, h, 0.2), 0.336, 0x171814)
    for (const h of [4.48, 5.01]) {
      rod(local(0, h, 0.19), local(0, h, 0.247), 0.219, 0x11120f)
      rod(local(0, h, 0.248), local(0, h, 0.269), 0.147, h < 4.6 ? 0xc44929 : 0x293031)
      box(0, h + 0.19, 0.37, 0.38, 0.041, 0.36, 0x181918)
    }
  }
  let previous
  for (const point of wirePosts) {
    const [x, z] = point
    // Move the fittings and the endpoints of all three wires
    // with the slight lean of the pole south of the crossing.
    const post = frame(x, level(x, z), z, 1.46)
    const lean = point === crossingPole ? 0.105 : 0
    if (point === crossingPole) {
      // Exposed concrete skirt and the dark lip under the pole shoe.
      post.box(0, -0.32, 0.06, 1.16, 0.86, 0.99, 0x797063)
      post.box(0, 0.112, 0.06, 1.21, 0.068, 1.04, 0x928675)
      post.box(0, 0.149, 0, 0.66, 0.054, 0.68, 0x514841)
    }
    const local = (u, v, w) => post.local(u + v * lean, v, w)
    const box = (u, v, ...rest) => post.box(u + v * lean, v, ...rest)
    rod(local(0, -0.55, 0), local(0, 8.87, 0), 0.135, 0x675e50)
    rod(local(0, -0.16, 0), local(0, 0.65, 0), 0.191, 0x696258)
    box(0, 0.044, 0, 0.491, 0.474, 0.51, 0x888374)
    box(0, 0.296, 0, 0.443, 0.05, 0.454, 0x544a3d)
    for (const u of [-0.17, 0.17])
      for (const w of [-0.17, 0.17]) box(u, 0.336, w, 0.051, 0.061, 0.046, 0x352f26)
    rod(local(0, 8.86, 0), local(0, 8.93, 0), 0.146, 0x493e37)
    for (const y of [5.62, 5.695, 5.77]) rod(local(0, y, -0.48), local(0, y + 0.041, -0.48), 0.094, 0x48322b)
    for (const y of [0.79, 4.56, 5.75, 6.11, 7.65])
      rod(local(0, y, 0), local(0, y + 0.088, 0), 0.146, 0x443d35)
    rod(local(0, 7.65, 0), local(0, 7.46, -2.65), 0.023, 0x3e3933)
    rod(local(0, 6.09, 0), local(0, 7.46, -2.34), 0.038, 0x403931)
    for (let i = 0; i < 6; i++)
      rod(local(0, 7.46, -2.16 - i * 0.088), local(0, 7.46, -2.21 - i * 0.088), 0.071, 0x292421)
    box(0, 5.53, -0.18, 0.14, 0.14, 0.65, 0x463f36)
    const ends = [local(0, 7.46, -2.65), local(0, 5.53, -0.48), local(0, 5.78, 0)]
    if (previous) for (let k = 0; k < 3; k++) cable(previous[k], ends[k], 0x473e38)
    previous = ends
  }
  return {
    floor: railway.floor,
    route: railway.route,
    update(eye, camera) {
      railway.update(eye, camera)
      winter.visible = season.value.z > .5
    },
  }
}
