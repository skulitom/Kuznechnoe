import { openBin } from './openBin.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { barkTexture } from './branchAtlas.js'
import { minerals } from './granite.js'
import { beachClearing, containerPoint, parkingPost, shoreFringe, eastGap } from './shoreAccess.js'
import { beachBank, clump } from './beachBank.js'
import { paving } from './paving.js'
import { culvertInlet } from './shoreline.js'
import { slabs } from './beachStone.js'
import { barPoint, barPost, beachBar } from './pullUpBar.js'
import { detailObstacles, iceHoleView, sandpitView, westWood } from './beachDetails.js'
import { iceView } from './iceView.js'
import { onTrim } from './spatialBatches.js'

// The fence, entrances, seats, cabins, picnic and court centres come
// from OSM. Spans, hut turns, colours and tree positions are estimates.
export const benchAngle = (x, z) => 0.14 * Math.sin(1.83 * x + z)
export const boxSeat = { length: 1.5, depth: 0.66, height: 0.487 }
export const hutAngle = 0.255
// This earlier winter layout is estimated from the court and ice views.
// Keep the mapped pair of changing rooms and the line of seats intact
// for the swimming season. Angles rotate in the horizontal x,z plane.
export const winterBeach = {
  // About 125° from the posts and 51° looking back from the ice.
  dressing_room: [[-801.38, -1524.24, 2.18]],
  bench: [[-802.52, -1533.36, 1.16]],
}
const courtPines = [
  [-801.67, -1530.08, 16.4, 0.31],
  [-798.55, -1529.49, 18.6, 0.26],
  [-796.75, -1531.28, 15.7, 0.24],
  [-804.44, -1541.42, 16.9, 0.26],
]
// Looking towards the wide gate from between the posts, the nearer
// upright is about ten degrees to its right in the winter panorama.
export const netAngle = -1.025

// Tall trunks visible from the open ice to the east. The high crowns
// leave room to see the water from the trail beneath them.
const eastPines = [
  [-780.2, -1518.4, 13.9, 0.205],
  [-778.3, -1519.27, 16.6, 0.234],
  [-775.6, -1516.91, 15.81, 0.21],
  [-773.79, -1517.73, 14.86, 0.19],
  [-771.6, -1515.46, 13.58, 0.18],
  [-767.12, -1514.85, 16.93, 0.221],
  [-778.83, -1526.98, 17.86, 0.28],
  [-775.21, -1526.56, 15.23, 0.218],
]
const position = ([x, z], ang, u, v) => [
  x + Math.cos(ang) * u - Math.sin(ang) * v,
  z + Math.sin(ang) * u + Math.cos(ang) * v,
]

export function beachPlan(b, pipe) {
  const nets = [],
    obstacles = [],
    fence = []
  const rect = (p, ang, w, h, height, winter) => {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => position(p, ang, (i * w) / 2, (j * h) / 2))
    obstacles.push({ ring, height, winter })
  }
  if (!b) return { obstacles, fence, nets }
  if (pipe) rect(position([pipe.x, pipe.z], pipe.dir, 0.42, 0), pipe.dir, 1.28, 2.02)
  for (const p of b.waste_disposal) rect(containerPoint(p), -0.24, 1.28, 0.94, 1.16)
  for (const p of b.parking) rect(parkingPost(p), 0, 0.1, 0.1)
  for (const p of b.dressing_room) rect(p, hutAngle, 2.27, 1.59, undefined, false)
  for (const p of winterBeach.dressing_room) rect(p, p[2], 1.76, 1.49, undefined, true)
  for (const [u] of beachBar.posts) rect(barPoint(u), beachBar.angle, barPost * 2, barPost * 2)
  detailObstacles(rect)
  // The seats, granite and table are indexed with their heights in landings.js.
  rect(clump, 0, 0.4, 0.4)
  for (const [x, z, , r] of [...eastPines, ...courtPines]) rect([x, z], 0, r * 2, r * 2)
  for (const p of b.beachvolleyball) {
    for (const s of [-1, 1]) rect(position(p, netAngle, s * 4.65, 0), netAngle, 0.118, 0.118)
    nets.push(
      [
        [-4.65, -0.026],
        [4.65, -0.026],
        [4.65, 0.026],
        [-4.65, 0.026],
      ].map(([u, v]) => position(p, netAngle, u, v)),
    )
  }
  const inset = ([x, z]) => {
    if (!b.entrance.some(([px, pz]) => px === x && pz === z)) return 0
    return x === -808 && z === -1555.1 ? 2.55 : 1.54
  }
  function span(a, end, winter) {
    const dx = end[0] - a[0],
      dz = end[1] - a[1],
      angle = Math.atan2(dz, dx)
    const left = inset(a),
      right = inset(end)
    const len = Math.hypot(dx, dz) - left - right
    if (len < 0.1) return
    const start = position(a, angle, left, 0)
    rect(position(start, angle, len / 2, 0), angle, len, 0.1, 1.26, winter)
    fence.push({ start, len, angle, leftGate: left > 0, rightGate: right > 0, winter })
  }
  for (let i = 1; i < b.fence.length; i++) {
    const a = b.fence[i - 1], end = b.fence[i]
    if (end[0] === -784.4 && end[1] === -1547.3 && b.fence[i + 1]) {
      // The blue mesh in the earlier view skirts the foot of the hill.
      // Rejoin the mapped line before the paths to either pair of gates.
      const next = b.fence[++i]
      span(a, end, false)
      span(end, next, false)
      const low = [a, [-778, -1529.2], [-788.6, -1529.9], [-799.3, -1536.35],
        [-801.8, -1540.8], [-802.6, -1548.4], next]
      for (let j = 1; j < low.length; j++) span(low[j - 1], low[j], true)
    } else span(a, end)
  }
  return { obstacles, fence, nets }
}

// Faded blue chain link along the parking edge. A tiled diamond weave
// keeps the forest visible at grazing angles without modelling each wire.
function fenceWire() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 64
  const ctx = tile.getContext('2d')
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 4
  ctx.moveTo(0, 32)
  ctx.lineTo(32, 0)
  ctx.lineTo(64, 32)
  ctx.lineTo(32, 64)
  ctx.closePath()
  ctx.stroke()
  const wire = new T.CanvasTexture(tile)
  wire.wrapS = wire.wrapT = T.RepeatWrapping
  wire.anisotropy = 4
  return wire
}

function beachFence(fence, wire, H, frame, rod, group, Batch, winter) {
  const panels = new Batch()
  const blue = 0x2a6283
  for (const { start, len, angle, leftGate, rightGate, winter: when } of fence) {
    if (winter !== when) continue
    const n = Math.ceil(len / 2.55)
    const w = len / n
    for (let j = 0; j < n; j++) {
      const [x, z] = position(start, angle, j * w, 0)
      const [X, Z] = position(start, angle, (j + 1) * w, 0)
      const y = H(x, z)
      const dy = H(X, Z) - y
      const { local, box } = frame(x, y, z, angle)
      const post = (u, v, gate) => {
        const r = gate ? 0.124 : 0.078
        box(u, v + 0.57, 0, r, 1.49, r, blue)
        box(u, v + 1.33, 0, r + 0.014, 0.036, r + 0.014, 0x577988)
        if (gate) {
          box(u, v + 0.04, 0, 0.21, 0.18, 0.23, 0x686866)
          for (const h of [0.27, 1.08]) box(u, v + h, 0, 0.147, 0.126, 0.167, 0x334c52)
        }
      }
      post(0, 0, j === 0 && leftGate)
      if (j === n - 1) post(w, dy, rightGate)
      for (const h of [0.1, 1.24]) rod(local(0, h, 0), local(w, h + dy, 0), 0.032, blue)
      panels.face(
        [local(0, 0.1, 0), local(w, dy + 0.1, 0), local(w, dy + 1.24, 0), local(0, 1.24, 0)],
        0x25556e,
        [0, 0, w * 11, 0, w * 11, 12, 0, 12],
      )
    }
  }
  if (panels.index.length) panels.finish(group, wire, { transparent: true, depthWrite: false, userData: { net: true } })
}

// An exposed concrete ring in the cut below the road. The survey marks
// the crossing. Its diameter, reveal and stones are inferred.
function pipeMouth(pipe, frame, concrete, solid, rocks) {
  if (!pipe) return
  const { x, y, z, dir } = pipe
  const { local } = frame(x, y + 0.31, z, dir)
  const count = 24
  const rim = (d, r, i) =>
    local(d, r * Math.cos((i * 2 * Math.PI) / count), r * Math.sin((i * 2 * Math.PI) / count))
  for (let i = 0; i < count; i++) {
    const u = i * 0.17,
      v = u + 0.17
    const sleeve = (a, r, b, s, color) => {
      concrete.face([rim(a, r, i), rim(a, r, i + 1), rim(b, s, i + 1), rim(b, s, i)], color, [
        u,
        0,
        v,
        0,
        v,
        0.14 + Math.abs(b - a),
        u,
        0.14 + Math.abs(b - a),
      ])
    }
    const shade = Math.cos(((i + 0.5) * 2 * Math.PI) / count) < -0.25 ? 0x726558 : 0xaea58c
    sleeve(-0.16, 0.79, -0.12, 0.835, shade)
    sleeve(-0.12, 0.835, 0.14, 0.835, shade)
    sleeve(0.14, 0.835, 0.14, 0.77, 0x625e55)
    sleeve(0.14, 0.77, 1.62, 0.77, 0x827b6c)
    sleeve(-0.16, 0.79, -0.16, 0.635, shade)
    sleeve(-0.16, 0.635, -0.11, 0.603, 0x777267)
    sleeve(-0.11, 0.603, 0.21, 0.603, 0x4b4740)
    sleeve(0.21, 0.603, 0.95, 0.603, 0x202120)
    solid.face([local(0.7, 0, 0), rim(0.7, 0.61, i), rim(0.7, 0.61, i + 1)], 0x090e0c, null, [0, 1, 2])
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const r = 0.15 + 0.15 * Math.cos(j * 3.45 + side) ** 2
      const p = local(-0.16 - 0.217 * j, -0.26 + 0.36 * Math.max(0, 1 - j * 0.385), side * (0.86 + 0.058 * j))
      const m = new T.Matrix4().makeRotationY(1.39 * j)
      m.scale(new T.Vector3(r, 0.83 * r, 1.22 * r))
      m.setPosition(p)
      rocks.push([m, j % 2 ? 0x787069 : 0x786857])
    }
}

export function lakeBeach({
  scene,
  data,
  H,
  frame,
  rod,
  rocks,
  solid,
  tops,
  assets,
  Batch,
  plants,
  roadLookup,
  season,
  fixtureGroup,
}) {
  const b = data.beach
  if (!b) return
  // Keep wood grain and shore planting independent of fence subdivision.
  let seed = 1125603581
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const shadows = new Map()
  function makeShadow(group) {
    const contact = new Batch()
    shadows.set(group, contact)
    return function shadow(p, w, d, strength = 0.46, angle = 0) {
      const corners = [
        [-1, -1, 0, 0],
        [1, -1, 1, 0],
        [1, 1, 1, 1],
        [-1, 1, 0, 1],
      ]
      paving(
        contact,
        corners.map(([a, b, u, v]) => [...position(p, angle, w * a, d * b), u, v]),
        0.012,
        new T.Color(strength, strength, strength),
        H,
      )
    }
  }
  const shadow = makeShadow(scene)
  shoreFringe(data, H, roadLookup, plants)
  for (const [x, z] of b.waste_disposal) {
    // Keep the container on the shoulder, clear of the entrance path.
    const [X, Z] = containerPoint([x, z])
    const { box, local } = frame(X, H(X, Z), Z, -0.24)
    shadow([X, Z], 1.32, 0.9, 0.82, -0.24)
    openBin(box, 0, 0, 1.22, 0.87, 0.167, 1.09, 0x40635e, { rim: 0x30514a, edge: 0.057, deep: 0.42 })
    // The lid hangs open at the back.
    box(0, 0.68, -0.52, 1.3, 0.86, 0.05, 0x636f62)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) {
        const u = 0.51 * s,
          v = 0.349 * t
        box(u, 0.16, v, 0.089, 0.121, 0.067, 0x727068)
        rod(local(u - 0.041, 0.083, v), local(u + 0.041, 0.083, v), 0.093, 0x262725)
        rod(local(u - 0.048, 0.083, v), local(u + 0.048, 0.083, v), 0.047, 0x828078)
        box(0.48 * s, 0.874, t * 0.439, 0.109, 0.174, 0.011, 0xdcd8cd)
        for (const a of [-1, 1]) box(0.48 * s, 0.874 + a * 0.046, t * 0.447, 0.109, 0.043, 0.011, 0xb34533)
        for (let j = 0; j < 3; j++)
          box(s * (0.09 + j * 0.142), 0.58, t * 0.433, 0.047, 0.689, 0.033, 0x385957)
      }
      box(0.64 * s, 0.93, 0, 0.045, 0.044, 0.469, 0x36534d)
      box(0.631 * s, 0.831, 0, 0.092, 0.087, 0.11, 0x434b42)
    }
  }
  for (const [x, z] of b.parking) {
    const [X] = parkingPost([x, z])
    const { local, box } = frame(X, H(X, z), z, -1.31)
    shadow([X, z], 0.3, 0.32)
    rod(local(0, -0.18, 0), local(0, 2.46, 0), 0.046, 0x716963)
    box(0, 2.19, 0, 0.65, 0.67, 0.054, 0xe4e3db)
    box(0, 2.19, 0, 0.59, 0.608, 0.06, 0x2f61a0)
    box(0, 2.19, -0.035, 0.59, 0.61, 0.012, 0x77776f)
    for (const h of [1.99, 2.39]) box(0, h, -0.062, 0.081, 0.027, 0.088, 0xa7a397)
    box(-0.09, 2.19, 0, 0.066, 0.411, 0.066, 0xf3f2e7)
    for (const h of [2.179, 2.362]) box(0.015, h, 0, 0.21, 0.063, 0.066, 0xf3f2e7)
    box(0.106, 2.269, 0, 0.06, 0.172, 0.066, 0xf3f2e7)
  }
  const { fence } = beachPlan(b)
  const wire = fenceWire()
  beachFence(fence, wire, H, frame, rod, scene, Batch)
  const roof = tops.roof
  const warm = fixtureGroup((group) => {
    beachFence(fence, wire, H, frame, rod, group, Batch, false)
    const panels = new Batch()
    const wood = new Batch()
    const shadow = makeShadow(group)
    const grain = (local, a, b, c, d, colour, scale = 1) => {
      const u = random(),
        v = random()
      wood.face(
        [a, b, c, d].map((p) => local(...p)),
        colour,
        [u, v, u + scale, v, u + scale, v + 0.87, u, v + 0.87],
      )
    }
    for (const [x, z] of b.dressing_room) {
      shadow([x, z], 2.5, 1.85, 0.89, hutAngle)
      const y = H(x, z) + 0.068,
        { local, box } = frame(x, y, z, hutAngle)
      box(0, -0.046, 0, 2.34, 0.26, 1.68, 0x52483e)
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) box(s * 1.1, 1, t * 0.753, 0.099, 2.27, 0.093, 0x39566a)
        // Offset the entrances on the side facing away from the water.
        const u0 = s < 0 ? -0.35 : -1.13,
          u1 = 1.13
        grain(
          local,
          [u0, 0.12, s * 0.79],
          [u1, 0.12, s * 0.79],
          [u1, 2.13, s * 0.79],
          [u0, 2.13, s * 0.79],
          s > 0 ? 0x298dcc : 0x206aaa,
        )
        for (let u = u0; u < u1; u += 0.153) box(u, 1.11, s * 0.803, 0.009, 2, 0.024, 0x246791)
        grain(
          local,
          [s * 1.14, 0.12, -0.79],
          [s * 1.14, 0.12, 0.79],
          [s * 1.14, 2.13, 0.79],
          [s * 1.14, 2.13, -0.79],
          0x3898cb,
        )
        panels.face(
          [local(s * 1.14, 2.13, -0.79), local(s * 1.14, 2.13, 0.79), local(s * 1.14, 2.48, 0)],
          0x328ac0,
          null,
          [0, 1, 2],
        )
        const slope = [
          local(-1.22, 2.47, 0),
          local(1.22, 2.47, 0),
          local(1.22, 2.08, s * 0.89),
          local(-1.22, 2.08, s * 0.89),
        ]
        panels.face(slope, 0x77776b)
        roof.face(slope, undefined, true, 0, () => !season.value.z)
        box(0, 2.074, s * 0.89, 2.45, 0.074, 0.056, 0x494942)
        for (let i = 0; i <= 6; i++)
          rod(local(-1.22 + i * 0.406, 2.083, s * 0.89), local(-1.22 + i * 0.406, 2.48, 0), 0.014, 0x555e57)
      }
      box(-0.22, 1.11, 0.27, 0.051, 1.98, 1.04, 0x245476)
      box(0, 2.476, 0, 2.45, 0.057, 0.075, 0x66665d)
    }

    for (const [x, z] of b.bench) {
      const angle = benchAngle(x, z)
      shadow([x, z], 1.42, 0.9, 0.71 + random() * 0.06, angle)
      const { local, box } = frame(x, H(x, z), z, angle)
      // A low dark box under grey boards, as in a photo of September 2024.
      const u = boxSeat.length / 2 - 0.05, v = boxSeat.depth / 2 - 0.05
      for (const [a, b] of [[[-u, -v], [u, -v]], [[u, -v], [u, v]], [[u, v], [-u, v]], [[-u, v], [-u, -v]]])
        grain(local, [a[0], -0.14, a[1]], [b[0], -0.14, b[1]], [b[0], 0.44, b[1]], [a[0], 0.44, a[1]], 0x8a7d6b, a[0] === b[0] ? 0.36 : 0.9)
      for (let k = -2; k <= 2; k++) {
        const tone = [0x9d9a90, 0xb1aca0, 0x918c81, 0xaaa79c, 0xa09a8c][k + 2]
        box(0, 0.463, k * 0.13, boxSeat.length + 0.03 * (k % 2), 0.048, 0.121, tone)
        if (Math.abs(k) < 2) random()
        for (const s of [-1, 1]) box(0.6 * s, 0.4855, k * 0.13, 0.018, 0.006, 0.018, 0x564d46)
      }
    }
    panels.finish(group, null, {}, true)
    finishWood(wood, group)
    sandpitView(group, H, Batch, shadow)
  })
  const cold = fixtureGroup((group) => {
    beachFence(fence, wire, H, frame, rod, group, Batch, true)
    winterFittings(group, H, frame, Batch, makeShadow(group), roof, season)
    iceHoleView(group, 43.49, Batch)
  })
  beachBars(scene, H, frame, rod, shadow)
  cutGranite(scene, H, shadow, assets, season)
  for (const [x, z] of b.picnic_site) {
    shadow([x, z], 2.25, 1.66, 0.81, 0.19)
    const { box, local } = frame(x, H(x, z), z, 0.19)
    for (const s of [-1, 1]) {
      for (const k of [-1, 1])
        rod(local(0.8 * s, -0.17, k * 0.66), local(0.8 * s, 0.8, -k * 0.26), 0.056, 0x55493b)
      box(s * 0.8, 0.38, 0, 0.11, 0.094, 1.92, 0x7a6250)
      for (let i = 0; i < 2; i++) box(0, 0.46, s * (0.72 + 0.18 * i), 2.25, 0.064, 0.165, 0x977854)
    }
    for (let k = -2; k <= 2; k++) box(0, 0.805, k * 0.181, 2.26, 0.067, 0.164, 0xa58564)
  }
  // Keep the yellow posts in place when the net is taken down for winter.
  const net = new Batch()
  for (const [x, z] of b.beachvolleyball) {
    const { local, box } = frame(x, H(x, z), z, netAngle)
    for (const s of [-1, 1]) {
      const u = s * 4.65
      const [px, pz] = position([x, z], netAngle, u, 0)
      const ground = H(px, pz) - H(x, z)
      shadow([px, pz], 0.44, 0.36, 0.9, netAngle)
      box(u, 1.28, 0, 0.118, 3.36, 0.118, 0xb48d38)
      box(u, 2.958, 0, 0.124, 0.028, 0.124, 0xd3b975)
      box(u, ground + 0.015, 0, 0.175, 0.114, 0.175, 0x635239)
      for (const h of [0.43, 1.58, 2.55])
        rod(local(u, h, -0.075), local(u, h, 0.075), 0.017, 0x564636)
    }
    const sag = (u) => 0.115 * (1 - (u / 4.64) ** 2)
    const at = (u, v) => local(u, v - sag(u), 0)
    for (let j = 0; j < 10; j++) {
      const u = (j - 5) * 0.93
      for (let k = 0; k <= 9; k++) {
        const h = 1.58 + 0.108 * k
        const r = k === 9 ? 0.036 : k === 0 ? 0.019 : 0.007
        net.face(
          [at(u, h - r), at(u + 0.93, h - r), at(u + 0.93, h + r), at(u, h + r)],
          k === 9 ? 0xf0eddf : 0x8c8775,
        )
      }
    }
    for (let i = -43; i <= 43; i++) {
      const u = i * 0.106
      net.face([at(u - 0.006, 1.58), at(u + 0.006, 1.58), at(u + 0.006, 2.55), at(u - 0.006, 2.55)], 0x746f62)
    }
  }
  net.finish(warm)
  beachBank({ H, frame, rod, shadow, rocks, plants, tops, roadLookup, scene, Batch })
  westWood(plants, H, roadLookup, (x, z) => b.picnic_site.some(([a, c]) => Math.hypot(a - x, c - z) < 4.4) || [...eastPines, ...courtPines].some(([a, c]) => Math.hypot(a - x, c - z) < 2))
  const concrete = new Batch()
  pipeMouth(culvertInlet(data), frame, concrete, solid, rocks)
  if (concrete.index.length) finishWood(concrete, scene)
  function finishWood(wood, group) {
    const timber = wood.finish(group, assets.concrete_wall_004, {}, true)
    timber.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec3 paint=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=.39+paint*paint*1.47;
      `,
      )
    }
  }
  shorePines({ H, plants, frame, rod, roadLookup, random, scene, Batch, season, shadow })
  for (const [group, contact] of shadows) {
    const floorShade = contact.finish(group)
    floorShade.material.dispose()
    floorShade.material = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 coord; varying float opacity; attribute vec3 color;
        void main(){ coord=uv*2.-1.; opacity=color.r;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 coord; varying float opacity;
        void main(){ gl_FragColor=vec4(.023,.016,.009,opacity*pow(1.-smoothstep(.02,1.,length(coord)),1.33));
        #include <colorspace_fragment>
      }`,
    })
  }
  let ice
  return () => {
    cold.visible = !!season.value.z
    warm.visible = !cold.visible
    // The anglers' holes are drilled when the first winter comes.
    if (cold.visible && !ice) cold.add(ice = iceView())
  }
}

// Three steel pipes just west of the court, painted pale yellow, carry two exercise
// bars. The bars go right through the pipes and stick out a little at the ends. The
// paint has chipped down to rust, most of all near the ground (January 2017).
function beachBars(scene, H, frame, rod, shadow) {
  const { at, angle, posts, rails } = beachBar
  const { local } = frame(at[0], H(...at), at[1], angle)
  const pipes = posts.map(([u, height]) => {
    rod(local(u, -0.1, 0), local(u, 0.03, 0), barPost * 1.03, 0x7d6547)
    shadow(barPoint(u), 0.31, 0.35, 0.8, angle)
    const pipe = new T.CylinderGeometry(barPost, barPost, height + 0.2, 18, 1)
    return pipe.rotateY(u * 5).translate(...local(u, height / 2 - 0.1, 0))
  })
  const mesh = new T.Mesh(mergeGeometries(pipes), new T.MeshLambertMaterial({ map: pipePaint() }))
  mesh.name = 'Beach bar posts'
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  for (const { from, to, height } of rails) {
    const ends = [from, to].map(u => u + (u < 0 ? -1 : u > 0 ? 1 : 0) * (barPost + 0.05))
    rod(local(ends[0], height, 0), local(ends[1], height, 0), 0.0175, 0x3d3a3a)
    // Yellow brushed over the bar beside each pipe, and a bead of rusty weld.
    for (const [u, side] of [[from, 1], [to, -1]]) {
      rod(local(u + side * barPost * 0.9, height, 0), local(u + side * (barPost + 0.016), height, 0), 0.0215, 0x9a7a4c)
      rod(local(u + side * barPost, height, 0), local(u + side * (barPost + 0.12), height, 0), 0.0185, 0xa98f5d)
    }
  }
}

// Thick pale paint, brushed on more than once. It has chipped through to rust and dark
// steel, mostly on the lower half, and the rust has run a little way down.
function pipePaint() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 1024
  const g = c.getContext('2d')
  let seed = 2017
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  g.fillStyle = '#e9d6a6'
  g.fillRect(0, 0, 128, 1024)
  for (let i = 0; i < 60; i++) {
    g.fillStyle = ['#f3e4bb', '#d9c38f', '#dcc792', '#eedcae'][i % 4] + '1c'
    g.fillRect(128 * random() - 30, 1024 * random() - 40, 30 + 50 * random(), 30 + 120 * random())
  }
  const grime = g.createLinearGradient(0, 800, 0, 1024)
  grime.addColorStop(0, '#6f583200')
  grime.addColorStop(1, '#6f5832c0')
  g.fillStyle = grime
  g.fillRect(0, 800, 128, 224)
  // Chips lie in loose groups, with sharp, uneven outlines.
  let X = 0, Y = 0
  for (let i = 0; i < 150; i++) {
    if (i % 9 === 0) {
      X = 128 * random()
      Y = 1000 * (1 - random() ** 1.6)
    }
    const x = (X + 26 * (random() - 0.5) + 128) % 128, y = Y + 90 * (random() - 0.5), r = 0.5 + 2.1 * random() ** 3
    g.fillStyle = '#a8713f24'
    g.fillRect(x - r * 0.3, y, r * 0.7, 8 + 26 * random())
    for (const [size, colour] of [[1, ['#8a5a36', '#6b4830', '#554a44'][i % 3]]]) {
      g.fillStyle = colour
      g.beginPath()
      for (let k = 0; k < 7; k++) g.lineTo(x + r * size * Math.cos(k * 0.9) * (0.3 + 1.3 * random()), y + 2.6 * r * size * Math.sin(k * 0.9) * (0.3 + 1.3 * random()))
      g.fill()
    }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Painted boards on the old hut. Draw the green loops across the joins,
// then pick out the cracks, nail heads and flakes showing through the paint.
function hutPaint() {
  const c = document.createElement('canvas')
  c.width = c.height = 384
  const g = c.getContext('2d')
  g.fillStyle = '#992928'
  g.fillRect(0, 0, 384, 384)
  g.lineJoin = 'round'
  for (const d of [
    'M86 19 C29 -5 39 94 78 109 C25 121 30 373 84 350 Q146 325 118 136 Q113 90 89 72 Z',
    'M143 72 Q186 -26 205 74 Q250 366 182 351 Q137 350 145 232 Z M168 64 L183 59 L179 42 Z',
    'M241 40 Q255 11 280 68 Q316 -7 336 81 L361 342 Q331 380 315 324 L295 129 L279 107 L274 325 Q241 390 237 325 Z',
    'M379 12 Q345 28 366 99 L378 350 L400 339 L399 24 Z',
  ]) {
    const path = new Path2D(d)
    g.lineWidth = 16
    g.strokeStyle = '#1b181b'
    g.stroke(path)
    g.fillStyle = '#247727'
    g.fill(path, 'evenodd')
  }
  for (let x = 0; x < 384; x += 32) {
    g.fillStyle = '#180e0c91'
    g.fillRect(x, 0, 2, 384)
    g.fillStyle = '#ffe4bb38'
    g.fillRect(x + 2, 0, 1, 384)
    for (const y of [14, 370]) g.fillRect(x + 16, y, 3, 3)
  }
  for (let j = 0; j < 3900; j++) {
    g.fillStyle = j % 2 ? '#fedca61a' : '#1f161521'
    g.fillRect((j * 73.57) % 384, 192 + 191 * Math.sin(j * 7.62), 1.4, 1 + j % 6)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function winterFittings(group, H, frame, Batch, shadow, roof, season) {
  const snow = new Batch()
  const paint = new Batch()
  for (const [x, z, a] of winterBeach.dressing_room) {
    const { local, box } = frame(x, H(x, z), z, a)
    shadow([x, z], 2.21, 1.68, 0.93, a)
    box(0, 0.12, 0, 1.84, 0.094, 1.55, 0x36271f)
    box(0, 1.02, 0.71, 1.74, 1.74, 0.063, 0x7f2724)
    paint.face([local(-0.87, 0.15, 0.748), local(0.87, 0.15, 0.748),
      local(0.87, 1.89, 0.748), local(-0.87, 1.89, 0.748)], 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1])
    for (const s of [-1, 1]) {
      box(s * 0.65, 0.01, 0, 0.13, 0.15, 1.67, 0x403c35)
      for (const t of [-1, 1]) box(0.85 * s, 0.97, t * 0.727, 0.068, 1.92, 0.077, 0x41211d)
      for (let j = -5; j <= 5; j++) box(s * 0.845, 1.03, j * 0.129, 0.061, 1.76, 0.125, j % 2 ? 0x842521 : 0x952e25)
      box(s * 0.58, 1.045, -0.72, 0.55, 1.76, 0.055, 0x76211d)
      box(0, 1.91, s * 0.82, 1.92, 0.083, 0.055, 0x3a2925)
      const panel = [local(-0.97, 2.24, 0), local(0.97, 2.24, 0),
        local(0.97, 1.954, 0.84 * s), local(-0.97, 1.954, 0.84 * s)]
      snow.face(panel, 0xe6eaf0)
      roof.face(panel, undefined, true, 0, () => !!season.value.z)
      snow.face([local(0.876 * s, 1.89, -0.81), local(0.876 * s, 1.89, 0.81),
        local(0.876 * s, 2.237, 0)], 0x612822, null, [0, 1, 2])
    }
  }
  paint.finish(group, hutPaint(), onTrim)
  snow.finish(group, null, {}, true)
  for (const [x, z, a] of winterBeach.bench) {
    const { box } = frame(x, H(x, z), z, a)
    shadow([x, z], 1.85, 0.8, 0.83, a)
    for (const s of [-1, 1]) {
      box(s * 0.86, 0.134, 0, 0.285, 0.42, 0.37, 0x514536)
      box(0, 0.372, s * 0.106, 2.4, 0.096, 0.202, 0x69513c)
    }
    box(0, 0.425, 0, 2.38, 0.02, 0.4, 0xc6cbcf)
  }
}

// The sawn faces have a fine grain and a partial polish. Preserve rough
// shoulders and a dark, damp band where the stone is bedded in the sand.
function cutGranite(scene, H, shadow, assets, season) {
  const stone = new T.MeshStandardMaterial()
  stone.onBeforeCompile = s => {
    minerals(s, assets)
    s.uniforms.season = season
    s.vertexShader = 'attribute vec4 rock; attribute vec3 rockSide; attribute vec4 tone; varying vec4 look; varying float bed;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      rockP=rock.xyz;
      bed=rock.w;
      rockN=rockSide;
      look=tone;
    `)
    s.fragmentShader = 'uniform vec3 season; varying vec4 look; varying float bed;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `
      vec3 n=normalize(rockN);
      vec3 weights=n*n;
      float salts=planeMix(fragments,rockP*4.7,weights).r;
      float quartz=smoothstep(.32,.54,salts);
      float mica=1.-smoothstep(.07,.25,salts);
      float haze=planeMix(fracture,rockP*1.27,weights).g;
      float band=planeMix(crust,rockP*.85,weights).g;
      float up=smoothstep(.68,.96,n.y);
      vec2 face=vec2(rockP.x,mix(rockP.y,rockP.z,up))*vec2(.78,.8);
      float oval=length((face-vec2(-.09,.047))*vec2(2.47,6.73));
      float shoulder=length((face-vec2(.338,.151))*vec2(7.6,8.9));
      float wear=look.a*(1.-smoothstep(.66,1.13,min(oval,shoulder)+.35*(band-.29)+.24*(haze-.36)));
      // Snow lies on most of the top and is trodden thin in the middle, where people stand.
      float drift=(planeMix(crust,rockP*.31+.17,weights).g-.29)+.55*(planeMix(fracture,rockP*.57,weights).g-.36);
      float snow=season.z*up*smoothstep(-.1,.085,drift+.4*(band-.29)+.22*(salts-.3)+.012-.08*wear);
      // Old split faces are dark, with pale lichen.
      float weathered=(1.-look.a)*(1.-smoothstep(.3,.8,n.y));
      float lichen=weathered*smoothstep(.29,.43,planeMix(crust,rockP*2.3,weights).g*.75+.3*haze);
      float polish=wear*smoothstep(.95,.998,max(weights.y,weights.z))*(1.-snow);
      float roughnessFactor=mix(.92,.22,polish);
      vec3 grain=granite(rockP,n,1.,0.,vViewPosition.z)*vec3(.79,.86,.91);
      grain=grain*(1.-.66*mica)+vec3(.24,.23,.21)*quartz;
      grain*=look.rgb*(1.-.47*weathered);
      grain=mix(grain,vec3(.235,.245,.2)*(.7+.9*salts),.55*lichen);
      grain*=mix(.46,1.,smoothstep(-.04,.105,bed+salts*.027))*(1.-.52*polish);
      diffuseColor.rgb=mix(grain,vec3(.76,.78,.8)*(.86+.45*salts),snow*.94);
    `).replace('#include <opaque_fragment>', `
      // The sky glances off smoother patches even in diffuse overcast light.
      // Use the existing hemisphere light so the reflection fades at dusk.
      #if NUM_HEMI_LIGHTS > 0
        vec3 eye=normalize(vViewPosition);
        float sky=dot(reflect(-eye,normal),hemisphereLights[0].direction);
        float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
        outgoingLight+=hemisphereLights[0].skyColor*polish*smoothstep(-.19,.68,sky)*(.028+.21*grazing);
      #endif
      #include <opaque_fragment>
    `)
  }
  const [ox, oz] = slabs[0].at, oy = H(ox, oz)
  const mesh = new T.Mesh(mergeGeometries(slabs.map((slab, i) => slabGeometry(slab, i, H, ox, oy, oz))), stone)
  mesh.name = 'Beach granite'
  mesh.position.set(ox, oy, oz)
  mesh.updateMatrix()
  mesh.matrixAutoUpdate = false
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  for (const { at, width, depth, angle } of slabs) shadow(at, width * 0.55 + 0.4, depth * 0.55 + 0.3, 0.86, angle)
}

// Split stones are never quite square. Bend a rounded block between the four
// corners, turning its normals with it. Keep the block's own coordinates for
// the grain, shifted so that no two stones share a pattern.
function slabGeometry(slab, index, H, ox, oy, oz) {
  const { at: [x, z], angle, width, depth, tops, height, bent, tint, worn = 0 } = slab
  const sunk = 0.16, body = 1
  const shape = new RoundedBoxGeometry(width, body, depth, 3, worn ? 0.014 : 0.024)
  const p = shape.attributes.position, n = shape.attributes.normal
  // The box only has points around its edges. Hang them from the sloping top
  // or stand them on the buried underside.
  const place = (u, y, v) => {
    const [a, b] = bent(u, v)
    return new T.Vector3(a, y > 0 ? height(u, v) + y - body / 2 : y + body / 2 - sunk, b)
  }
  const middle = Math.max(...tops) / 2 + 0.03
  const rock = [], side = [], tone = [], e = 1e-3
  const normal = new T.Vector3(), up = new T.Vector3(0, 1, 0), turned = new T.Vector3()
  const c = Math.cos(angle), s = Math.sin(angle), base = H(x, z) - oy
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), y = p.getY(i), v = p.getZ(i), q = place(u, y, v)
    // Step inwards to follow the slope of the face at this point.
    const eu = u > 0 ? -e : e, ev = v > 0 ? -e : e
    const du = place(u + eu, y, v).sub(q).divideScalar(eu), dv = place(u, y, v + ev).sub(q).divideScalar(ev)
    normal.set(0, 0, 0).addScaledVector(turned.crossVectors(up, dv), n.getX(i))
      .addScaledVector(turned.crossVectors(dv, du), n.getY(i))
      .addScaledVector(turned.crossVectors(du, up), n.getZ(i)).normalize()
    rock.push(q.x + 3.7 * index, q.y - middle, q.z + 1.9 * index, q.y)
    side.push(normal.x, normal.y, normal.z)
    tone.push(...tint, worn)
    p.setXYZ(i, x - ox + c * q.x - s * q.z, base + q.y, z - oz + s * q.x + c * q.z)
    n.setXYZ(i, c * normal.x - s * normal.z, normal.y, s * normal.x + c * normal.z)
  }
  shape.setAttribute('rock', new T.Float32BufferAttribute(rock, 4))
  shape.setAttribute('rockSide', new T.Float32BufferAttribute(side, 3))
  shape.setAttribute('tone', new T.Float32BufferAttribute(tone, 4))
  return shape
}

// Use three-dimensional, tapering trunks in the first row. The crowns
// use the existing cutouts, lifted so the shoreline remains visible below.
function shorePines({ H, plants, frame, rod, roadLookup, random, scene, Batch, season, shadow }) {
  const bark = new Batch()
  function pine(x, z, h, r, placed = false) {
    const y = H(x, z)
    if (!placed && eastGap(x, z)) {
      // Keep the other pines in place when the path displaces one.
      for (let i = 0; i < 22; i++) random()
      return
    }
    shadow([x, z], r * 9, r * 8, 0.66)
    plants.posts.push(x, y + h, z, r)
    const { local } = frame(x, y, z, random() * 6.28)
    const lean = (random() - 0.5) * h * 0.053
    const pt = (k, t) =>
      local(
        lean * t + r * (1 - 0.84 * t) * Math.cos(k * 0.62832),
        t * h,
        r * (1 - 0.84 * t) * Math.sin(k * 0.62832),
      )
    for (let k = 0; k < 10; k++) {
      for (let j = 0; j < 4; j++) {
        const a = j * 0.25 - 0.03,
          b = a + 0.25
        bark.face([pt(k, a), pt(k + 1, a), pt(k + 1, b), pt(k, b)], 0x765846, [
          k / 10,
          a * 6,
          (k + 1) / 10,
          a * 6,
          (k + 1) / 10,
          b * 6,
          k / 10,
          b * 6,
        ])
      }
    }
    // Open-grown Scots pines have long bare trunks and an asymmetric
    // crown of several spreading limbs. Put needles at the tips, leaving
    // clear air beneath them instead of a second conical tree on the trunk.
    const spray = (tip, size, i) => {
      const lift = tip.y - H(tip.x, tip.z) - size * 0.4
      plants.trees.push([tip.x, tip.z, size, 8 + i % 4, lift])
    }
    for (let i = 0; i < 19; i++) {
      const twist = Math.sin(x + i * 8.68)
      const t = i < 8 ? 0.16 + i * 0.046 : 0.55 + (i - 8) * 0.038 + 0.035 * twist
      const dx = Math.cos(i * 2.4 + twist), dz = Math.sin(i * 2.4 + twist)
      const reach = i < 8 ? 0.14 + random() * 0.42 : h * (0.139 + random() * 0.082) * (1.47 - t)
      const branch = (u, v) => local(lean * t + dx * reach * u, h * t + v * reach, dz * reach * u)
      if (i < 8) {
        rod(branch(0, 0), branch(1, 0.16), 0.021, 0x473c33)
        continue
      }
      const elbow = branch(0.52, 0.21 + twist * 0.14), tip = branch(1, 0.68 + twist * 0.18)
      rod(branch(0, 0), elbow, r * 0.27, 0x573b2b)
      rod(elbow, tip, r * 0.15, 0x523726)
      spray(tip, h * (0.185 + 0.045 * Math.cos(x + i * 9.1)), i)
      const fork = local(lean * t + reach * (dx * 0.8 - dz * 0.43),
        h * t + reach * (0.44 - 0.17 * twist), reach * (dz * 0.8 + dx * 0.43))
      rod(elbow, fork, r * 0.089, 0x503e2b)
      spray(fork, h * (0.136 + 0.037 * twist), i + 1)
      if (i % 2 === 0 || t > 0.75) spray(elbow, h * 0.174, i + 2)
    }
    spray(local(lean, h * 0.96, 0), h * 0.235, Math.floor(random() * 4))
  }
  for (const [x, z, h, r] of [
    [-801.36, -1533.56, 15, 0.235],
    [-802.6, -1536.13, 17, 0.28],
    [-808.6, -1541.6, 13.8, 0.18],
    [-794.7, -1536.7, 18.9, 0.245],
    [-788.4, -1533.1, 13, 0.18],
    [-844.6, -1532, 14, 0.25],
    [-848.8, -1522.8, 16, 0.26],
  ])
    pine(x, z, h, r)
  for (let j = 0; j < 1180; j++) {
    const x = -868 + random() * 128,
      z = -1602 + random() * 94
    if (roadLookup.blocked(x, z, null, 2.33) || Math.hypot(x + 808, z + 1555) < 6 || H(x, z) < 43.85) continue
    const edge =
      x < -840 ? -1526 - 0.9 * (x + 840) : x < -805 ? -1553 + 0.27 * (x + 820) : -1545 + 0.46 * (x + 805)
    if (z > edge || Math.hypot(x + 850.5, z + 1530.3) < 3.3 || beachClearing(x, z, 1.26)) continue
    const h = 7 + random() * 10
    if (j % 15 === 0) pine(x, z, h, 0.13 + random() * 0.125)
    else if (j % 3 === 0 && !roadLookup.blocked(x, z, null, 2.2))
      plants.trees.push([x, z, h, random() < 0.58 ? Math.floor(random() * 3) : Math.floor(random() * 4) - 4])
    else
      plants.shrubs.push(
        x,
        H(x, z) - 0.19,
        z,
        0.68 + random() * 2.47,
        random() > 0.5 ? 5 : 7,
        random() * 0.56,
        random(),
        random(),
      )
  }
  // Mixed fringe, denser than the interior of the clearing. Thin birches
  // at the west end and a belt of vegetation screening the roadside.
  for (let j = 0; j < 580; j++) {
    const x = -844 + random() * 99
    const z =
      x < -833
        ? -1534.1 - random() * 11
        : x < -802
          ? -1549 - random() * 6
          : -1542 + (x + 800) * 0.48 - random() * 4.8
    if (
      beachClearing(x, z, 1.28) ||
      roadLookup.blocked(x, z, null, 3.19) ||
      Math.hypot(x + 808, z + 1555) < 6 ||
      Math.hypot(x + 805, z + 1539) < 4.44 ||
      Math.abs(x + 830.5 - (z + 1559.1) * 0.08) < 5.1 ||
      H(x, z) < 43.53
    )
      continue
    if (j % 7 === 0) plants.trees.push([x, z, 6.7 + random() * 10, j % 4])
    else
      plants.shrubs.push(
        x,
        H(x, z) - 0.14,
        z,
        0.71 + random() * 2.43,
        5,
        random() * 0.54,
        random() * 0.58,
        random(),
      )
  }
  for (let i = 0; i < 75; i++) {
    const x = -785 + random() * 33,
      z = -1536 + (x + 785) * 0.83 - random() * 3
    if (H(x, z) > 44 && !roadLookup.blocked(x, z, null, 2.78))
      plants.shrubs.push(x, H(x, z) - 0.24, z, 1.49 + random() * 2.51, 5, random(), random() * 0.7, random())
  }
  // Reeds in the shallows and lower plants at the edge of the sand.
  for (let i = 0; i < 580; i++) {
    const x = -799 + random() * 24,
      z = -1532 - random() * 8
    if (roadLookup.blocked(x, z, null, 0.6) || Math.hypot(x + 799.5, z + 1534.5) < 1.48) continue
    plants.grass.push(x, H(x, z) - 0.047, z, 0.23 + random() * 0.48)
  }
  // Pines on the little island between the two drives, and older trees
  // framing the entrance from the forest. Keep the gate sight lines clear.
  for (const [x, z, h, radius] of [
    [-813.8, -1579.88, 13.37, 0.167],
    [-811.6, -1575.55, 11.84, 0.153],
    [-835.5, -1577.9, 16.35, 0.238],
    [-837.4, -1572.3, 17.9, 0.193],
    [-833.16, -1569.6, 14.25, 0.18],
    [-819.43, -1596.32, 16.8, 0.23],
    [-815.34, -1559.64, 16.84, 0.207],
    [-818.74, -1556.86, 16.21, 0.174],
    [-802.35, -1559.45, 15.77, 0.196],
    [-797.2, -1561.5, 16.96, 0.171],
    [-793.6, -1553.6, 13.52, 0.16],
  ]) {
    if (roadLookup.blocked(x, z, null, 0.78) || beachClearing(x, z, -0.43)) continue
    pine(x, z, h, radius)
    for (let j = 0; j < 31; j++) {
      const u = x + random() * 5.2 - 2.6,
        v = z + random() * 5.2 - 2.6
      if (roadLookup.blocked(u, v, null, 0.71) || beachClearing(u, v, 0.81)) continue
      if (j % 7 === 0)
        plants.shrubs.push(u, H(u, v) - 0.12, v, 0.48 + random() * 0.94, 6, random(), random(), random())
      else plants.meadow.push(u, H(u, v), v, 0.18 + random() * 0.38)
    }
  }
  for (const p of [...eastPines, ...courtPines]) pine(...p, true)
  const timber = bark.finish(scene, barkTexture(), {}, true)
  timber.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float bark=texture2D(map,vMapUv*vec2(1.,.73)).r;
      float splits=texture2D(map,vMapUv*vec2(3.,2.)).r;
      float base=smoothstep(-.19,.83,vMapUv.y);
      diffuseColor.rgb*=mix(.29,.694,base)*(.08+1.54*bark*bark+.52*splits);
      diffuseColor.rgb+=vec3(.11)*season.z*smoothstep(.72,.94,splits);
    `,
      )
  }
  for (let i = 0; i < 1180; i++) {
    const x = -854 + random() * 102
    const z = i < 430 ? -1510 - random() * 10 : -1531 - random() * 22
    const y = H(x, z)
    if (beachClearing(x, z, -0.3) || roadLookup.blocked(x, z, null, 0.45)) continue
    if (y < 43.33 || (x < -805 && x > -841 && z > -1546)) continue
    if (x > -789 && z > -1518 && x < -763) plants.grass.push(x, y - 0.1, z, 0.59 + random() * 0.99)
    else if (z < -1530 || x < -843) plants.grass.push(x, y - 0.047, z, 0.14 + random() * 0.45)
  }
}
