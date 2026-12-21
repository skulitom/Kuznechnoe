import * as T from 'three'
import { beachClearing, containerPoint, parkingPost, shoreFringe, eastGap } from './shoreAccess.js'
import { beachBank, clump } from './beachBank.js'
import { paving } from './paving.js'
import { culvertInlet } from './shoreline.js'

// The fence, entrances, seats, cabins, picnic and court centres come
// from OSM. Spans, hut turns, colours and tree positions are estimates.
export const benchAngle = (x, z) => 0.14 * Math.sin(1.83 * x + z)
const turn = 0.255
// Looking towards the wide gate from between the posts, the nearer
// upright is about ten degrees to its right in the winter panorama.
const netAngle = -1.025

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
  const rect = (p, ang, w, h, height) => {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => position(p, ang, (i * w) / 2, (j * h) / 2))
    obstacles.push({ ring, height })
  }
  if (!b) return { obstacles, fence, nets }
  if (pipe) rect(position([pipe.x, pipe.z], pipe.dir, 0.42, 0), pipe.dir, 1.28, 2.02)
  for (const p of b.waste_disposal) rect(containerPoint(p), -0.24, 1.28, 0.94, 1.16)
  for (const p of b.parking) rect(parkingPost(p), 0, 0.1, 0.1)
  for (const p of b.dressing_room) rect(p, turn, 2.27, 1.59)
  // The seats and table are indexed with their heights in landings.js.
  rect(clump, 0, 0.4, 0.4)
  for (const [x, z, , r] of eastPines) rect([x, z], 0, r * 2, r * 2)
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
  for (let i = 1; i < b.fence.length; i++) {
    const a = b.fence[i - 1],
      end = b.fence[i],
      dx = end[0] - a[0],
      dz = end[1] - a[1],
      angle = Math.atan2(dz, dx)
    const left = inset(a),
      right = inset(end)
    const len = Math.hypot(dx, dz) - left - right
    if (len < 0.1) continue
    const start = position(a, angle, left, 0)
    rect(position(start, angle, len / 2, 0), angle, len, 0.1, 1.26)
    fence.push({ start, len, angle, leftGate: left > 0, rightGate: right > 0 })
  }
  return { obstacles, fence, nets }
}

// Faded blue chain link along the parking edge. A tiled diamond weave
// keeps the forest visible at grazing angles without modelling each wire.
function beachFence(b, H, frame, rod, scene, Batch) {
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
  const panels = new Batch()
  const blue = 0x305f77
  for (const { start, len, angle, leftGate, rightGate } of beachPlan(b).fence) {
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
  panels.finish(scene, wire, { transparent: true, depthWrite: false })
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
}) {
  const b = data.beach
  if (!b) return
  // Keep wood grain and shore planting independent of fence subdivision.
  let seed = 1125603581
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const wood = new Batch()
  const contact = new Batch()
  function shadow(p, w, d, strength = 0.46, angle = 0) {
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
  shoreFringe(data, H, roadLookup, plants)
  for (const [x, z] of b.waste_disposal) {
    // Keep the container on the shoulder, clear of the entrance path.
    const [X, Z] = containerPoint([x, z])
    const { box, local } = frame(X, H(X, Z), Z, -0.24)
    shadow([X, Z], 1.32, 0.9, 0.82, -0.24)
    box(0, 0.626, 0, 1.22, 0.918, 0.87, 0x40635e)
    box(0, 1.048, 0, 1.285, 0.057, 0.944, 0x30514a)
    box(0, 1.12, 0, 1.32, 0.081, 0.98, 0x636f62)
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
  const grain = (local, a, b, c, d, colour, scale = 1) => {
    const u = random(),
      v = random()
    wood.face(
      [a, b, c, d].map((p) => local(...p)),
      colour,
      [u, v, u + scale, v, u + scale, v + 0.87, u, v + 0.87],
    )
  }
  beachFence(b, H, frame, rod, scene, Batch)
  for (const [x, z] of b.dressing_room) {
    shadow([x, z], 2.5, 1.85, 0.89, turn)
    const y = H(x, z) + 0.068,
      { local, box } = frame(x, y, z, turn)
    box(0, 0.029, 0, 2.34, 0.11, 1.68, 0x52483e)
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
      solid.face(
        [local(s * 1.14, 2.12, -0.79), local(s * 1.14, 2.12, 0.79), local(s * 1.14, 2.48, 0)],
        0x328ac0,
        null,
        [0, 1, 2],
      )
      tops.face(
        [
          local(-1.22, 2.47, 0),
          local(1.22, 2.47, 0),
          local(1.22, 2.08, s * 0.89),
          local(-1.22, 2.08, s * 0.89),
        ],
        0x77776b,
      )
      box(0, 2.074, s * 0.89, 2.45, 0.074, 0.056, 0x494942)
      for (let i = 0; i <= 6; i++)
        rod(local(-1.22 + i * 0.406, 2.083, s * 0.89), local(-1.22 + i * 0.406, 2.48, 0), 0.014, 0x555e57)
    }
    box(-0.22, 1.11, 0.27, 0.051, 1.98, 1.04, 0x245476)
    box(0, 2.476, 0, 2.45, 0.057, 0.075, 0x66665d)
  }

  for (const [x, z] of b.bench) {
    const angle = benchAngle(x, z)
    shadow([x, z], 1.83, 0.84, 0.71 + random() * 0.06, angle)
    const { box, local } = frame(x, H(x, z), z, angle)
    for (const s of [-1, 1]) {
      box(0.69 * s, 0.17, 0, 0.105, 0.59, 0.49, 0x706f64)
      box(0.69 * s, 0.391, 0, 0.13, 0.057, 0.55, 0x615b4b)
    }
    for (let k = -1; k <= 1; k++) {
      const tone = random() > 0.5 ? 0xab9274 : 0xc3a987
      box(0, 0.45, k * 0.168, 2.04, 0.069, 0.156, tone)
      const v = k * 0.168
      tops.face(
        [
          local(-1.02, 0.487, v - 0.076),
          local(-1.02, 0.487, v + 0.076),
          local(1.02, 0.487, v + 0.076),
          local(1.02, 0.487, v - 0.076),
        ],
        tone,
      )
      for (const s of [-1, 1]) box(0.69 * s, 0.485, k * 0.168, 0.021, 0.01, 0.021, 0x564d46)
    }
  }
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
  const mesh = net.finish(scene)
  beachBank({ H, frame, rod, shadow, rocks, plants, tops, roadLookup, scene, Batch })
  pipeMouth(culvertInlet(data), frame, wood, solid, rocks)
  const timber = wood.finish(scene, assets.concrete_wall_004, {}, true)
  timber.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 paint=texture2D(map,vMapUv).rgb;
      diffuseColor.rgb*=.39+paint*paint*1.47;
    `,
    )
  }
  shorePines({ H, plants, frame, rod, roadLookup, random, scene, assets, Batch, season, shadow })
  const floorShade = contact.finish(scene)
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
  return mesh
}

// Use three-dimensional, tapering trunks in the first row. The crowns
// use the existing cutouts, lifted so the shoreline remains visible below.
function shorePines({ H, plants, frame, rod, roadLookup, random, scene, assets, Batch, season, shadow }) {
  const bark = new Batch()
  function pine(x, z, h, r, placed = false) {
    const y = H(x, z)
    if (!placed && eastGap(x, z)) {
      // Keep the other pines in place when the path displaces one.
      for (let i = 0; i < 22; i++) random()
      return
    }
    shadow([x, z], r * 9, r * 8, 0.66)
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
        bark.face([pt(k, a), pt(k + 1, a), pt(k + 1, b), pt(k, b)], j ? 0x835a3c : 0x634d42, [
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
    for (let i = 0; i < 19; i++) {
      const t = 0.18 + i * 0.036,
        dx = Math.cos(i * 2.4),
        dz = Math.sin(i * 2.4)
      const d = i < 8 ? 0.16 + random() * 0.63 : 1.2 + random() * 0.95
      rod(
        local(lean * t, t * h, 0),
        local(dx * d + lean * t, t * h + d * 0.31, dz * d),
        i < 8 ? 0.023 : 0.057,
        0x553e2c,
      )
    }
    plants.trees.push([x, z, h * 0.71, -3 + Math.floor(random() * 2), h * 0.43])
  }
  for (const [x, z, h, r] of [
    [-801.36, -1533.56, 15, 0.235],
    [-802.6, -1536.13, 17, 0.28],
    [-807, -1540.6, 14, 0.18],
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
  for (const p of eastPines) pine(...p, true)
  const timber = bark.finish(scene, assets.rock_pitted_mossy, {}, true)
  timber.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float cracks=texture2D(map,vMapUv*vec2(2.8,.74)).r;
      float ridge=texture2D(map,vMapUv*vec2(1.91,.39)).g;
      diffuseColor.rgb*=clamp(3.6*cracks*ridge,.11,1.14);
      diffuseColor.rgb*=vec3(.73,.74,.76);
      diffuseColor.rgb+=vec3(.22)*season.z*smoothstep(.44,.59,ridge);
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
