import { openBin } from './openBin.js'
import { Color } from 'three'
import { paving } from './paving.js'
import { hut } from './pondGardens.js'
import { shelter } from './townEntrance.js'
import {
  centrePlatforms, forestStop, centreLift, onCentreBay, waysideCross,
  centreHuts, leanTo, glasshouses, centreFences, centreRoofs, centreMeadow,
} from './centrePlan.js'

function platform(ctx, { stop, pad, pole, bin, apron }) {
  const { H, frame, asphalt } = ctx
  const surface = (ring, lift, colour) => paving(asphalt,
    ring.map(([x, z]) => [x, z, x / 5, z / 5]), lift, new Color(colour), H)
  for (const bay of apron) surface(bay, 0.099, 0x83817e)
  surface(pad.ring, centreLift, 0x736f70)
  // Short precast kerbs follow the crossfall. Leave the two path ends flush.
  function kerb(u, v, length, turn) {
    const [x, z] = stop.point(u, v)
    frame(x, H(x, z), z, stop.a + turn).box(0, 0.119, 0, length - 0.008, 0.286, 0.159,
      Math.sin(u * 6 + v) < -0.72 ? 0xaaa69b : 0xc9c5b7)
  }
  for (let i = 0; i < 14; i++) {
    const u = (i - 6.5) * 14.4 / 14
    for (const v of [-1.2, 4.4]) kerb(u, v, 14.4 / 14, 0)
  }
  for (const u of [-7.2, 7.2]) {
    for (const v of [-0.64, 0.32, 1.28, 3.84]) kerb(u, v, 0.96, Math.PI / 2)
    const [x, z] = stop.point(u, 2.56)
    frame(x, H(x, z), z, stop.a).box(0, 0.077, 0, 0.16, 0.278, 1.6, 0x918e84)
  }
  shelter(ctx, stop, pole, centreLift, 'Кузнечное', stop === forestStop ? centreLift : 0, stop === forestStop)
  const { x, z, a } = bin
  const { box } = frame(x, H(x, z) + centreLift, z, a)
  for (const s of [-1, 1]) {
    box(0.21 * s, 0.28, 0, 0.04, 0.61, 0.052, 0x343f38)
    box(0, 0.72, s * 0.204, 0.41, 0.052, 0.025, 0x42725a)
  }
  openBin(box, 0, 0, 0.386, 0.397, 0.11, 0.735, 0x325441)
}

function roadsideCross({ H, frame, rod, solid, tops, plants }) {
  const { x, z, a, w, d } = waysideCross
  const base = H(x, z)
  const { local: p, box } = frame(x, base, z, a)
  const ochre = 0xeaba68
  box(0, 1.65, 0, 0.143, 3.79, 0.153, ochre)
  box(0, 3.01, 0, 1.77, 0.132, 0.137, ochre)
  box(0, 3.29, 0, 0.7, 0.112, 0.129, 0xc99346)
  // Sloping footrest, small framed icon and dark bands at the bar ends.
  function plank(x1, y1, x2, y2, half, depth, colour) {
    const end = (x, y) => [
      p(x, y - half, -depth), p(x, y + half, -depth),
      p(x, y + half, depth), p(x, y - half, depth),
    ]
    const l = end(x1, y1), r = end(x2, y2)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const batch = i === 1 ? tops : solid
      batch.face([l[i], l[j], r[j], r[i]], colour)
    }
    solid.face(l, colour)
    solid.face(r.reverse(), colour)
  }
  plank(-0.254, 1.48, 0.254, 1.15, 0.077, 0.08, ochre)
  for (const sign of [-1, 1]) {
    plank(0, 3.6, sign * 1.066, 2.992, 0.034, 0.241, 0xb98c48)
    plank(0, 3.646, sign * 1.066, 3.038, 0.012, 0.249, 0x786247)
    for (const [u, y, h] of [[0.762, 3.01, 0.14], [0.254, 3.29, 0.118]])
      box(sign * u, y, 0, 0.053, h, 0.145, 0x63503b)
  }
  box(0, 3.01, 0.087, 0.168, 0.203, 0.033, 0xe0be7c)
  box(0, 3.01, 0.107, 0.136, 0.176, 0.012, 0x744534)
  rod(p(0, 3.036, 0.111), p(0, 3.036, 0.116), 0.049, 0xe2b959)
  rod(p(0, 3.03, 0.116), p(0, 3.03, 0.12), 0.031, 0x75503c)
  box(0, 2.964, 0.116, 0.086, 0.046, 0.011, 0x464660)
  // The verge drops towards the allotments. Sink each picket into the
  // local slope while keeping the tops level with the rails.
  function picket(u, v, top, width, depth, colour) {
    const q = p(u, 0, v)
    const foot = H(q.x, q.z) - base - 0.045
    box(u, (top + foot) / 2, v, width, top - foot, depth, colour)
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) picket(side * w/2, end * d/2, 1.165, 0.073, 0.073, 0x947956)
    for (const y of [0.28, 0.864]) {
      box(0, y, side * (d/2 - 0.046), w, 0.054, 0.047, 0x837153)
      box(side * (w/2 - 0.046), y, 0, 0.047, 0.054, d, 0x837153)
    }
    for (let i = -4; i <= 4; i++) {
      const top = 1.03 + 0.023 * Math.cos(2 * i + side)
      const colour = [0xa38c66, 0x8c7856, 0xa18b71][(i + 4) % 3]
      picket(i * 0.155, side * d/2, top, 0.074, 0.039, colour)
      if (Math.abs(i) < 4) picket(side * w/2, i * 0.148, top, 0.039, 0.074, colour)
    }
  }
  // Low growth around the enclosure, deliberately clear of the footway.
  for (const [u, v, height] of [
    [-3.4, -1.6, 1.81], [-2.1, -1.31, 2.5], [-1.1, -2.34, 2],
    [0.7, -2.01, 2.27], [2.2, -1.2, 2.68], [3.6, -1, 2.14], [4.6, -0.81, 1.42],
  ]) {
    const q = p(u, 0, v)
    plants.shrubs.push(q.x, H(q.x, q.z) - 0.09, q.z, height, 5, 0.62, 0.4, 0.75)
  }
  for (let i = 0; i < 62; i++) {
    const q = p(1.08 * Math.sin(i * 2.4), 0, 0.86 * Math.cos(i * 2.4))
    plants.grass.push(q.x, H(q.x, q.z) - 0.036, q.z, 0.21 + 0.09 * Math.sin(i))
  }
}

function glasshouse(p, { H, frame, glass, rod, plants }) {
  const l = p.w / 2, r = p.d / 2
  const heights = p.ring.map(([x, z]) => H(x, z))
  const base = Math.max(...heights) - 0.065
  const { local, box } = frame(p.x, base, p.z, p.a)
  const rail = 0x9f9f88, post = 0x666c59
  const foot = Math.min(...heights) - base - 0.15
  box(0, foot / 2, 0, p.w, -foot + 0.09, p.d, 0x574534)
  box(0, 2.26, 0, 0.084, 0.083, p.d + 0.12, rail)
  for (const sign of [-1, 1]) {
    const x = sign * l, z = sign * r
    const eave = v => local(x, 1.74, v)
    box(x, 1.74, 0, 0.087, 0.074, p.d + 0.1, rail)
    box(x, 0.07, 0, 0.09, 0.14, p.d, post)
    for (let i = 0; i <= 7; i++) {
      const v = -r + p.d * i / 7
      box(x, 0.87, v, 0.061, 1.74, 0.053, i % 3 ? rail : post)
      rod(eave(v), local(0, 2.26, v), 0.037, rail)
      if (i === 7) continue
      const w = v + p.d / 7
      glass.face([local(x, 0, v), local(x, 0, w), eave(w), eave(v)], i % 3 ? 0x92afa2 : 0x7b9889)
      glass.face([eave(v), eave(w), local(0, 2.26, w), local(0, 2.26, v)], i % 2 ? 0xbfd3cf : 0xd8dfdb)
      const crop = local(x * 0.6, 0.16, v + 0.4)
      plants.shrubs.push(crop.x, crop.y, crop.z, 0.95 + 0.3 * Math.cos(i), 5, 0.42, 0.8, 0.36)
    }
    box(x * 0.6, 0.094, 0, 0.83, 0.2, p.d - 0.16, 0x564730)
    glass.face([local(-l, 0, z), local(l, 0, z), local(l, 1.74, z), local(-l, 1.74, z)], 0x96aa9d)
    glass.face([local(-l, 1.74, z), local(l, 1.74, z), local(0, 2.26, z)], 0xb8c4be, [0, 0, 1, 0, 0.5, 1], [0, 1, 2])
    box(0, 1.74, z, p.w, 0.06, 0.07, post)
    for (const u of [-0.42, 0.42]) box(u, 0.89, z, 0.06, 1.79, 0.07, post)
    box(0, 0.95, z, 0.84, 0.055, 0.08, rail)
  }
}

function plots({ H, frame, mesh, rod, glass, plants, cover }) {
  for (const p of centreFences) {
    const n = Math.ceil(p.w / 2.63)
    const { local } = frame(p.x, 0, p.z, p.a)
    let last
    for (let i = 0; i <= n; i++) {
      const foot = local(p.w * (i / n - 0.5), 0, 0)
      foot.y = H(foot.x, foot.z) - 0.085
      const top = foot.clone()
      top.y += 1.14
      rod(foot, top, i % n ? 0.027 : 0.05, 0x66533d)
      if (last) {
        mesh.face([last.foot, foot, top, last.top], 0x635c47, [0, 0, p.w / n, 0, p.w / n, 1, 0, 1])
        rod(last.top, top, 0.009, 0x5e5142)
      }
      last = { foot, top }
    }
  }
  // Older garden gate with its wicket open alongside the fence.
  const gate = frame(1082, H(1082, 403.4), 403.4, -0.51)
  for (const u of [0, 1.59]) gate.box(u, 0.69, 0, 0.075, 1.57, 0.075, 0x4c4635)
  for (const h of [0.21, 1.44]) gate.box(0.8, h, 0, 1.62, 0.068, 0.062, 0x61533a)
  rod(gate.local(0, 0.2, 0), gate.local(1.59, 1.45, 0), 0.019, 0x544932)
  const { x, z, a, w, d } = leanTo
  const { box, local } = frame(x, H(x, z), z, a)
  box(0, 0.71, 0, w, 2.23, d, 0x554537)
  for (const end of [-d / 2, d / 2]) {
    for (let k = 0; k < 8; k++) box(-1.155 + k * 0.33, 1.82 + k * 0.014, end, 0.33, 0.068 + k * 0.031, 0.042, 0x47392e)
  }
  box(w / 2, 1.93, 0, 0.044, 0.31, d, 0x47392e)
  cover(local(-1.47, 1.86, -2.36), local(-1.47, 1.86, 2.36), local(1.47, 2.13, -2.36), 0x4c5441)
  for (let i = -5; i <= 5; i++) box(i * 0.235, 0.9, -d / 2, 0.032, 2.02, 0.034, 0x40372d)
  const shed = centreHuts[0][0]
  const flue = frame(shed.x, H(shed.x, shed.z), shed.z, shed.a).local
  rod(flue(0.54, 2.22, 0.58), flue(0.54, 3.65, 0.58), 0.087, 0x585551)
  rod(flue(0.54, 3.65, 0.58), flue(0.54, 3.71, 0.58), 0.16, 0x3e4141)

  // Timber vegetable boxes, bent tunnel hoops and a propped glass cold frame.
  for (const [x, z, a, count] of [[1067, 380, -1, 4], [1081, 399, -1, 2], [1057, 412, -0.84, 3], [1098, 404, -0.92, 5]]) {
    for (let i = 0; i < count; i++) {
      const X = x + i * 1.37 * Math.cos(a), Z = z + i * 1.37 * Math.sin(a)
      const { laid: box, on: local } = frame(X, H(X, Z), Z, a)
      box(0, 0.04, 0, 0.96, 0.32, 3.38, 0x5b4434)
      for (const side of [-1, 1]) box(side * 0.48, 0.13, 0, 0.055, 0.22, 3.42, 0x907552)
      for (let j = -3; j <= 3; j++) {
        const q = local(0, 0.16, 0.442 * j)
        plants.shrubs.push(q.x, q.y, q.z, 0.42 + 0.12 * Math.sin(j + i), 4 + i % 3, 0.44, 0.75, 0.59)
        if (i || j % 2 === 0) continue
        const arch = k => local(0.51 * Math.cos(k * Math.PI / 6), 0.2 + 0.89 * Math.sin(k * Math.PI / 6), 0.44 * j)
        for (let k = 0; k < 6; k++) rod(arch(k), arch(k + 1), 0.014, 0x9b9c91)
      }
      if (i !== 1) continue
      glass.face([local(-0.52, 0.28, -1.7), local(0.52, 0.93, -1.7), local(0.52, 0.93, 1.7), local(-0.52, 0.28, 1.7)], 0xcad5cc)
      for (const v of [-1.7, 0, 1.7]) rod(local(-0.52, 0.28, v), local(0.52, 0.93, v), 0.031, 0x85866e)
      box(0.52, 0.93, 0, 0.058, 0.052, 3.4, 0x75775d)
    }
  }
}

function summerBank({ scene, Batch, H, frame, surface, season, roadLookup }, random) {
  // Slender leaves and tapered flower spikes, grouped in swathes on the bank.
  const texture = surface(512, 512, c => {
    for (let i = 0; i < 5; i++) {
      const x = 24 + i * 51, y = 8 + 110 * random()
      const lean = 38 * random() - 19
      c.strokeStyle = '#824737'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(x, 512)
      c.lineTo(x + lean, y)
      c.stroke()
      for (let j = 0; j < 32; j++) {
        const side = j % 2 ? 1 : -1, v = 495 - (390 - y) * j / 32
        const u = x + lean * (512 - v) / (512 - y)
        c.fillStyle = ['#738637', '#526726', '#8b9848'][j % 3]
        c.beginPath()
        c.moveTo(u, v)
        c.quadraticCurveTo(u + 19 * side, v - 11, u + 37 * side, v - 45 * random())
        c.quadraticCurveTo(u + 15 * side, v + 3, u, v + 3)
        c.fill()
      }
      for (let j = 0; j < 53; j++) {
        const t = j / 53
        c.fillStyle = ['#ce5987', '#f59dbb', '#b44683', '#fbcee2'][j % 4]
        c.beginPath()
        c.arc(x + lean + (random() - 0.5) * (5 + t * 24), y + t * 103, 2 + t * 5, 0, 2 * Math.PI)
        c.fill()
      }
    }
    // Straw-coloured grass goes to seed around the edges of the mown paths.
    for (let i = 0; i < 116; i++) {
      const side = 2 * random() - 1
      const x = 384 + side * 83
      const y = 512 - (476 - 265 * random()) * (1 - 0.75 * side ** 2)
      const tip = x + side * 24 + random() * 26 - 13
      c.strokeStyle = ['#aca054', '#ad9852', '#c6b764', '#9a9b46', '#8c9146'][i % 5]
      c.lineWidth = 1.38 + random() * 1.29
      c.beginPath()
      c.moveTo(x, 512)
      c.quadraticCurveTo(x, y + 94, tip, y)
      c.stroke()
      if (i % 4) continue
      for (let j = 0; j < 8; j++) {
        c.fillStyle = j % 2 ? '#dec988' : '#bbaa61'
        c.beginPath()
        c.ellipse(tip + 2 * (j % 2), y + j * 3, 2.2, 5.3, (j % 2 - 0.5) * 0.83, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  const flowers = new Batch()
  const clump = (x, z, h, u) => {
    const p = frame(x, H(x, z) - 0.083, z, random() * Math.PI).local, w = h * (u ? 0.39 : 0.25)
    flowers.face([p(-w, 0, 0), p(w, 0, 0), p(w, h, 0), p(-w, h, 0)], 0xffffff,
      [u, 0, u + 0.5, 0, u + 0.5, 1, u, 1])
  }
  for (const [x, z, width] of [[1037, 390, 4], [1045, 399, 6], [1030, 406, 7], [1053, 387, 3], [1063, 401, 4], [1071, 419, 6]]) {
    for (let i = 0; i < 54; i++) {
      const X = x + width * (random() * 2 - 1), Z = z + (random() - 0.5) * 3 + (X - x) * 0.41
      if (pathMargin(X, Z) < 1.15 || onCentreBay(X, Z, 0.45)) continue
      clump(X, Z, 0.89 + random() * 0.58, 0)
    }
  }
  for (let i = 0; i < 4650; i++) {
    const x = 1028 + random() * 51, z = 376 + random() * 35
    if (z < 381 - (x - 1041) * 0.63 || onCentreBay(x, z, 0.28) ||
        pathMargin(x, z) < 1.1 + random() * 0.5 || roadLookup.blocked(x, z, null, 0.62) ||
        centreRoofs.some(p => p.contains(x, z, 0.45))) continue
    const wave = Math.sin(x * 0.65 + z * 0.82) * Math.cos(x * 0.56)
    clump(x, z, 0.41 + random() * 0.38 + wave * 0.17, 0.5)
  }
  const { material } = flowers.finish(scene, texture, { alphaTest: 0.31 })
  material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    shader.vertexShader = 'uniform vec3 season;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nif (season.x + season.y + season.z > .5) gl_Position = vec4(2.,2.,2.,1.);')
  }
}

// Grass tracks down to the two gaps in the wire. Vary the edge with the
// terrain tint so there is no painted strip or hard junction at the fork.
function pathMargin(x, z) {
  const u = x - 1041.4, v = z - 380.7
  return Math.min(Math.abs(v - u * 0.58 - Math.sin(u * 0.18) * 0.6), Math.abs(u - v * 0.326 + Math.sin(v * 0.21)))
}

export function centreGardens(ctx) {
  const { plants, H, roadLookup } = ctx
  let seed = 251054823
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const stop of centrePlatforms) platform(ctx, stop)
  roadsideCross(ctx)
  for (const hutSpec of centreHuts) hut(hutSpec, ctx)
  for (const p of glasshouses) glasshouse(p, ctx)
  plots(ctx)
  summerBank(ctx, random)
  for (let i = 0; i < 9400; i++) {
    const x = 1042 + (random() - 0.32) * (i < 4500 ? 44 : 126)
    const z = 377 + (random() - 0.13) * (i < 4500 ? 31 : 89)
    if (!centreMeadow(x, z) || onCentreBay(x, z, 0.18) || roadLookup.blocked(x, z, null, 0.46)) continue
    const y = H(x, z)
    if (y < 12.18 || centreRoofs.some(p => p.contains(x, z, 0.3))) continue
    const margin = pathMargin(x, z)
    const wave = Math.sin(0.36 * x + 0.28 * z) * Math.cos(z * 0.59)
    const h = (0.25 + random() * 0.37 + 0.115 * wave) * Math.min(1, Math.max(0.14, margin - random() * 0.87))
    plants.grass.push(x, y - 0.038, z, h)
    if (i < 3700 || i % 3 === 0) plants.meadow.push(x, y - 0.02, z, h)
    if (i % 23 === 0 && margin > 1.3) plants.flowers.push(x, y, z, h + 0.13)
    if (i % 19 === 0 && margin > 2 && Math.hypot(x - 1042, z - 378) > 22) {
      const size = z < 411 && x < 1097 ? 0.32 : 1
      plants.shrubs.push(x, y - 0.13, z, (0.71 + random() * 1.68) * size, 4 + (i % 4), 0.54, random(), random())
    }
  }
  for (const tree of [
    [1055.7, 394.1, 5.12, 2], [1040, 389.4, 2.32, -1], [1037.7, 392, 1.68, -2],
    [1125, 402, 10.1, 2], [1129, 406, 11.6, -1], [1132, 411, 9.2, 3],
    [1141, 410, 10.3, 1], [1146, 417, 9.7, 2], [1146, 419, 10.8, -1],
    [1043, 418, 11, 1], [1040, 417, 10, 2], [1038, 427, 8, 2], [1028, 409, 6, 2],
    [1064, 424, 7, 1], [1061, 421, 5, -2], [1092, 407, 5.4, 2], [1093, 389, 7, 3],
    [1105, 398, 6.5, 1], [1101, 441, 4.9, 2], [1078, 448, 6, 2],
  ]) plants.trees.push(tree)
  // The dome clears the treetops while the lower church walls sit behind the pines.
  for (let i = 0; i < 67; i++) {
    const x = 1138 + random() * 33, z = 400 + random() * 38
    if (!roadLookup.blocked(x, z, null, 3.1)) plants.trees.push([x, z, 10.2 + random() * 5.3, i % 2 ? -1 : 2])
  }
  for (let i = 0; i < 57; i++) {
    const x = 1094 + random() * 59, z = 365 + (x - 1094) * 0.54 + random() * 19
    if (!roadLookup.blocked(x, z, null, 2.6) && !centreRoofs.some(p => p.contains(x, z, 2)))
      plants.trees.push([x, z, 7 + random() * 7, i % 3 === 1 ? -1 : i % 4])
  }
}
