import { Color } from 'three'
import { workshopRows } from './novYards.js'
import { paving } from './paving.js'
import { onTrim } from './spatialBatches.js'
// OpenStreetMap relation 18709847 covers both sides of Priozerskoye Shosse.
// Only the footprints and land use are mapped. Finishes and bay counts are estimates.
// Front edge, door paints, roof and optional apron length in a courtyard.
const rows = new Map([
  [1302596904, [3, [0x713e32, 0x998468, 0x585853, 0x773f38], 0x716b62, 4.2]],
  [1302596905, [5, [0x537a78, 0x715343, 0x695958, 0x964b3d, 0x585d5b], 0x7e7f7a, 4.2]],
  [495530529, [2, [0x805142, 0x657779], 0x827e78]],
  [495530483, [3, [0x596465, 0x697263], 0x656364]],
  [495530494, [2, [0x664a43], 0x534e4a]],
  [495530496, [3, [0x447274], 0xa9aeb0]],
  [495530492, [3, [0x8b6c58], 0x82807a]],
  [495530489, [3, [0x495855], 0x626465]],
  [495530490, [3, [0x7e5144, 0x8b6757], 0x767370]],
  [495530487, [2, [0x7d7970], 0x746c66]],
  [495530485, [3, [0x535f61, 0x735248], 0x474342]],
])
export const isGarage = (id) => rows.has(id)
// Plain gravel in front of the doors, since wheels cross it on the way in.
export const doorGravel = (gravel, corners, H, lift = 0.039) =>
  paving(gravel, corners.map(([x, z]) => [x, z, x / 5.1, z / 5.1]), lift, new Color(0x9f8e78), H)
const { sin, cos, abs, hypot, min, max } = Math
const distance = ([x, z], [a, b]) => hypot(a - x, b - z)
function makeDoors(H, at, W, paints, reach, bayWidth) {
  return paints.map((paint, j) => {
    const u = (W * (j + 0.5)) / paints.length
    const width = bayWidth ?? (paints.length === 2 ? 2.72 : 3.04)
    const y = max(...[-0.5, 0, 0.5].map((t) => H(...at(u + t * width, 0)))) + 0.062
    const length = min(3.65, reach - 0.4)
    function height(t, w, ground) {
      const blend = max(0, 1 - w / length) * min(1, max(0, (width / 2 + 0.32 - abs(t)) / 0.43))
      return ground + max(0, y - ground) * blend
    }
    return { u, y, width, paint, length, height }
  })
}

// Thickness of the concrete laid over the levelled ground.
export const workshopSlab = 0.083
export function workshops(H) {
  const colours = [
    0xae4635, 0x557975, 0x817771, 0x646669, 0x8c7570, 0x109699, 0xad3d32, 0x836f6a, 0x5b675d, 0x79433a,
  ]
  return workshopRows.map(({ x, z, w: W, d: D, a: angle, point, bays, k }) => {
    const c = cos(angle),
      s = sin(angle)
    const at = (u, v) => point(u - W / 2, v + D / 2)
    const uv = (X, Z) => [(X - x) * c + (Z - z) * s + W / 2, (Z - z) * c - (X - x) * s - D / 2]
    const reach = k < 2 ? 3.94 : 3.25
    const paints = Array.from({ length: bays }, (_, j) => colours[(j + k * 3) % colours.length])
    const doors = makeDoors(H, at, W, paints, reach, min(3.04, W / bays - 0.69))
    const roof = [0x6c6968, 0x938b7d, 0x67554b, 0x7b8180][k % 4]
    return { id: 110 + k, nov: true, at, uv, W, D, angle, doors, roof, reach }
  })
}

function apronHeight(lots, x, z, ground) {
  for (const { uv, W, doors, reach } of lots) {
    const [u, w] = uv(x, z)
    if (w < -0.0001 || w > reach || u < 0 || u > W) continue
    for (const door of doors) ground = door.height(u - door.u, w, ground)
  }
  return ground
}

export function garagePlan({ buildings, roads }, H) {
  const [line, width] = roads.find(
    ([path]) =>
      path[0][0] === -299.2 &&
      path[0][1] === -571.9 &&
      path.at(-1)[0] === -597.4 &&
      path.at(-1)[1] === -1303.4,
  )
  function verge([x, z]) {
    let distance = Infinity
    for (let j = 1; j < line.length; j++) {
      const [a, b] = line[j - 1],
        dx = line[j][0] - a,
        dz = line[j][1] - b
      const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      distance = min(distance, hypot(x - a - t * dx, z - b - t * dz))
    }
    return distance - width * 0.5
  }
  const lots = []
  for (const [id, p] of buildings) {
    if (!rows.has(id)) continue
    const [i, paints, roof, yard] = rows.get(id)
    const a = p[i], b = p[(i + 1) % p.length]
    const reach = yard ?? min(verge(a), verge(b))
    const W = distance(a, b)
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]),
      c = cos(angle),
      s = sin(angle)
    // u runs along the frontage, w is positive out towards the lane.
    const at = (u, w) => [a[0] + u * c - w * s, a[1] + u * s + w * c]
    const uv = (x, z) => [(x - a[0]) * c + (z - a[1]) * s, (z - a[1]) * c - (x - a[0]) * s]
    // The last bay of the upper station row is shallower at the back.
    const notch = p.length === 6 ? uv(...p[2]) : null
    const left = distance(a, p[(i + p.length - 1) % p.length])
    const D = notch ? left : (left + distance(b, p[(i + 2) % p.length])) / 2
    const doors = makeDoors(H, at, W, paints, reach)
    lots.push({ id, at, uv, W, D, angle, doors, roof, reach, yard, notch })
  }
  function floor(x, z, ground) {
    if (!(x >= -358 && x <= -295 && z >= -723 && z <= -624) &&
        !(x >= 900 && x <= 928 && z >= 980 && z <= 1010)) return ground
    return apronHeight(lots, x, z, ground)
  }
  return { lots, floor }
}

function finishes(surface, assets, random) {
  // A tile for old sand-lime block and one for folded sheet steel. The texture
  // gets its staining and chipped patches from the same CC0 concrete as the town.
  // 18 stretchers by 30 courses, including a slightly recessed mortar bed.
  const mortar = surface(1152, 720, (ctx, w, h) => {
    ctx.fillStyle = '#837f72'
    ctx.fillRect(0, 0, w, h)
    for (let row = 0; row < 30; row++) {
      for (let i = 0; i < 18; i++) {
        const offset = i * 64 + (row % 2) * 32
        const colour =
          'hsl(' + (33 + random() * 16) + ' ' + (4 + random() * 9) + '% ' + (84 + random() * 15) + '%)'
        const y = row * 24 + 1.1 + random() * 0.84
        const chip = random() ** 5 * 6
        const n = chip * 0.51 + 0.46
        for (const x of offset + 64 > w ? [offset, offset - w] : [offset]) {
          ctx.fillStyle = '#42372aa1'
          ctx.fillRect(x + 1, y - 1, 62, 22)
          ctx.fillStyle = colour
          ctx.beginPath()
          ctx.moveTo(x + 1, y + n)
          ctx.lineTo(x + 2 + chip, y)
          ctx.lineTo(x + 62, y + 0.2)
          ctx.lineTo(x + 62, y + 20 - n * 0.6)
          ctx.lineTo(x + 61 - n, y + 21)
          ctx.lineTo(x + 1, y + 21)
          ctx.closePath()
          ctx.fill()
          ctx.fillStyle = '#ffffffa6'
          ctx.fillRect(x + 3 + chip, y + 0.21, 57 - chip, 1.36)
          ctx.fillStyle = '#4c3e363d'
          ctx.fillRect(x + 1, y + 20, 60 - n, 1.14)
        }
      }
    }
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.36
    ctx.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
  })
  const steel = surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'multiply'
    ctx.globalAlpha = 0.12
    ctx.drawImage(assets.concrete_moss.image, 0, 0, w, h)
    ctx.globalAlpha = 0.08
    ctx.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 175; i++) {
      ctx.fillStyle = i % 2 ? '#341d130b' : '#e8eeed09'
      ctx.fillRect(random() * w, random() * h, 1 + random() * 4, random() * h * 0.62)
    }
    for (let i = 0; i < 950; i++) {
      const x = random() * w,
        y = h * (1 - random() ** 9)
      ctx.fillStyle = i % 4 ? '#5428136a' : '#b9773b60'
      ctx.fillRect(x, y, 0.5 + random() * 2.8, 0.5 + random() * 3.3)
    }
    // Flaked enamel and streaks below the hinges collect along the sill.
    for (let j = 0; j < 63; j++) {
      const x = random() * w,
        y = h * (1 - 0.074 * random() ** 3)
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 ? '#562e1e96' : '#b5794872'
        ctx.fillRect(x + random() * 13, y - random() * 9, random() * 4 + 1, random() * 2 + 1)
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = j * 159 + 17,
        y = 45 + (j % 2) * 329
      const drip = ctx.createLinearGradient(0, y, 0, y + 84)
      drip.addColorStop(0, '#663c2082')
      drip.addColorStop(1, '#63341d00')
      ctx.fillStyle = drip
      ctx.fillRect(x, y, 2, 84)
    }
  })
  return { mortar, steel }
}

// Garages have a tall door on the high side of a masonry box, a shallow
// fall to the back, folded edges, hinged steel leaves and a short flue.
export function garageLane({
  data,
  H,
  scene,
  garageBatches,
  frame,
  rod,
  apron,
  strip,
  gravel,
  plants,
  roadLookup,
  surface,
  assets,
}) {
  const { lots, floor } = garagePlan(data, H)
  let seed = 77881
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { mortar, steel } = finishes(surface, assets, random)
  const { stone, metal, numbers, cover } = garageBatches
  // One hand-painted number per door, all sharing a small stencil atlas.
  const stencil = surface(1024, 512, (ctx) => {
    ctx.fillStyle = '#efe8ce'
    ctx.font = 'italic 68px Arial'
    ctx.textAlign = 'center'
    for (let i = 0; i < 25; i++) {
      const u = (i % 8) * 128,
        v = (i >> 3) * 128
      ctx.fillText(String(i + 1), u + 64, v + 92)
      ctx.clearRect(u + 7, v + 53, 114, 1)
      for (let j = 0; j < 74; j++) ctx.clearRect(u + ((31 * j) % 119), v + ((j * j) % 111), 2, 3)
    }
  })
  let serial = 0
  const extra = workshops(H)
  for (const { id, at, angle, W, D, doors, roof, reach, nov, notch } of [...lots, ...extra]) {
    const [x, z] = at(0, 0)
    const { box, local } = frame(x, 0, z, angle)
    const Y = max(...doors.map((d) => d.y)),
      top = Y + 2.68 + (id % 3) * 0.13
    const tint = [0xdcd7cd, 0xe8dfcf, 0xf0efe9, 0xdedbd1][id % 4]
    const level = (w) => top + w * 0.051
    const lip = 0.17
    const [back, cut] = notch ?? [W, -D]
    const wallEdges = [[0, 0, W, 0], [W, 0, W, cut], [back, -D, 0, -D], [0, -D, 0, 0]]
    if (notch) wallEdges.push([W, cut, back, cut], [back, cut, back, -D])
    // The high edge faces the road. A folded steel skirt returns under
    // the sheets on the sides and back, including the short yard wing.
    // Keep the slopes parallel so the return meets the masonry all round.
    function flashing(u, w, offset, h) {
      const d = w === 0 ? offset : w - offset
      return local(u === 0 ? -offset : u + offset, level(d) + h, d)
    }
    for (const [u, v, U, V] of wallEdges) {
      const len = hypot(U - u, V - v) / 4.68
      const wall = (y, b, h, k) => [local(u, y, v), local(U, b, V), local(U, k, V), local(u, h, v)]
      stone.face(wall(Y - 0.4, Y - 0.4, level(v), level(V)), tint, [
        0,
        0,
        len,
        0,
        len,
        1 + V * 0.016,
        0,
        1 + v * 0.016,
      ])
      apron.face(wall(Y - 3, Y - 3, Y - 0.4, Y - 0.4), 0x746d60, [0, 0, len, 0, len, 0.4, 0, 0.4])
      if (!nov) {
        let a = flashing(u, v, 0, 0), b = flashing(U, V, 0, 0), t = 0
        // Offset from wall, height over masonry, steel colour, texture height.
        for (const [offset, h, colour, next] of [
          [0.134, 0.013, 0x423e39, 0.049],
          [0.157, 0.015, 0x383635, 0.057],
          [0.134, 0.047, 0x8c877e, 0.071],
          [0.134, 0.154, roof, 0.11],
        ]) {
          const c = flashing(u, v, offset, h), d = flashing(U, V, offset, h)
          metal.face([a, b, d, c], colour, [0, t, len, t, len, next, 0, next])
          a = c
          b = d
          t = next
        }
      } else metal.face(wall(level(v), level(V), level(v) + 0.143, level(V) + 0.143), 0x534f4c, [
        0,
        0.08,
        len,
        0.08,
        len,
        0.17,
        0,
        0.17,
      ])
    }
    const panel = (u, w) => local(u, level(w) + 0.151, w)
    cover(panel(-lip, lip + 0.134), panel(back + lip, lip + 0.134), panel(-lip, -D - lip), roof)
    if (notch) cover(panel(back + lip, lip + 0.134), panel(W + lip, lip + 0.134), panel(back + lip, cut - lip), roof)
    if (nov) box(W * 0.5, top + 0.086, lip, W + 0.39, 0.103, 0.067, 0x514e48)
    // Drip gutter in short runs with collars and straps below the waves.
    if (nov && id % 2 === 0) {
      rod(local(-0.13, top + 0.007, 0.211), local(W + 0.13, top + 0.007, 0.211), 0.066, 0x747674)
      for (let t = 0.16; t < W; t += 1.39) {
        rod(local(t, top + 0.007, 0.211), local(t + 0.036, top + 0.007, 0.211), 0.072, 0x444641)
        box(t, top + 0.046, 0.155, 0.035, 0.106, 0.049, 0x504742)
      }
    }
    if (id % 3 !== 1 && !notch) {
      const u = W - 0.64,
        w = -D + 0.78
      box(u, level(w) + 0.21, w, 0.45, 0.22, 0.46, 0x4d4944)
      rod(local(u, level(w) + 0.2, w), local(u, top + (nov ? 0.73 : 0.62), w), 0.086, 0x63544b)
      if (!nov) {
        // Leave a vent gap under the existing cap, held on two iron tabs.
        rod(local(u, top + 0.62, w), local(u, top + 0.624, w), 0.074, 0x282523)
        for (const s of [-1, 1]) box(u + s * 0.083, top + 0.661, w, 0.018, 0.166, 0.038, 0x55524d)
      }
      rod(local(u, top + 0.71, w), local(u, top + 0.79, w), 0.14, 0x393636)
    }
    if (nov) {
      doorGravel(gravel, [at(-0.69, 0), at(-0.69, reach + 0.65), at(W + 0.71, reach + 0.65), at(W + 0.71, 0)], H)
      // Exposed conduit beneath the eaves, junction boxes and sheet-steel vents.
      rod(local(0, top - 0.124, 0.08), local(W, top - 0.124, 0.08), 0.021, 0x473c33)
      for (let j = 0; j <= doors.length; j++) {
        const u = (j * W) / doors.length + (j === doors.length ? -0.167 : 0.167)
        if (j % 3 === 0) {
          rod(local(u, top - 0.124, 0.065), local(u, Y + 1.77, 0.065), 0.021, 0x564c43)
          box(u, Y + 1.68, 0.082, 0.216, 0.305, 0.167, 0x635f56)
          box(u, Y + 1.68, 0.173, 0.205, 0.279, 0.028, 0x929184)
          box(u, Y + 1.729, 0.194, 0.102, 0.056, 0.021, 0x332f28)
          box(u + 0.06, Y + 1.63, 0.199, 0.036, 0.022, 0.027, 0x372c23)
        } else {
          box(u, Y + 2.33, 0.04, 0.261, 0.221, 0.086, 0x50443e)
          for (let k = -2; k <= 2; k++) box(u, Y + 2.33 + k * 0.043, 0.09, 0.248, 0.016, 0.038, 0x858079)
        }
        if (j % 4 === 2) {
          const v = -D * 0.74
          box(u, level(v) + 0.18, v, 0.31, 0.16, 0.33, 0x3c3936)
          rod(local(u, level(v) + 0.19, v), local(u, top + 0.57, v), 0.079, 0x604c3c)
          rod(local(u, top + 0.55, v), local(u, top + 0.624, v), 0.128, 0x4c4139)
        }
      }
    }
    for (const { u, y, paint, width, length, height } of doors) {
      const h = 2.27 + (id % 4) * 0.091
      if (nov) {
        const i = serial++,
          j = (i % 8) / 8,
          v = 1 - (i >> 3) / 4
        const a = u + width * 0.128,
          b = y + h - 0.288 + 0.024 * sin(i * 3.4)
        const corner = (x, t) => local(a + x, b + t, 0.083)
        numbers.face(
          [corner(-0.123, -0.123), corner(0.123, -0.123), corner(0.123, 0.123), corner(-0.123, 0.123)],
          i % 4 === 2 ? 0xc1b997 : 0xf6eedb,
          [j, v - 0.25, j + 0.125, v - 0.25, j + 0.125, v, j, v],
        )
      }
      box(u, y + h * 0.5, 0.019, width + 0.19, h + 0.13, 0.09, 0x302c29)
      box(u, y + h + 0.13, 0.056, width + 0.42, 0.165, 0.114, 0xb3afa6)
      box(u, y + h + 0.011, 0.106, width + 0.31, 0.079, 0.076, paint)
      for (const side of [-1, 1]) {
        const edge = u + side * width * 0.5,
          mid = u + side * 0.013
        const end = y + h - 0.028
        metal.face(
          [local(mid, y, 0.076), local(edge, y, 0.076), local(edge, end, 0.076), local(mid, end, 0.076)],
          side === 1 ? paint : paint - 0x030303,
          [0.03, 0.002, 0.96, 0.002, 0.96, 0.984, 0.03, 0.984],
          side > 0 ? undefined : [0, 2, 1, 0, 3, 2],
        )
        for (const t of [0.23, h - 0.24]) {
          rod(
            local(edge, y + t - 0.099, 0.132),
            local(edge, y + t + 0.099, 0.132),
            0.035,
            nov ? paint : 0x352f2b,
          )
          box(
            edge - (nov ? 0.062 : 0.1) * side,
            y + t,
            0.105,
            nov ? 0.139 : 0.22,
            0.054,
            0.04,
            nov ? paint : 0x413c37,
          )
        }
        box(edge, y + h * 0.5, 0.098, 0.064, h, 0.066, nov ? paint : 0x4c4742)
        if (!nov && id % 2)
          for (let i = 1; i <= 4; i++)
            box(mid + (side * i * width) / 10, y + h * 0.5, 0.084, 0.023, h - 0.08, 0.025, paint - 0x151517)
        box(mid, y + 0.9, 0.121, 0.09, 0.152, 0.076, 0x3e3834)
        box((mid + edge) / 2, y + 0.036, 0.09, width * 0.5, 0.064, 0.061, nov ? paint : 0x473a32)
      }
      rod(local(u, y + 0.893, 0.161), local(u, y + 0.98, 0.157), 0.019, 0x6c645d)
      box(u, y + 0.861, 0.163, 0.103, 0.096, 0.091, 0x999185)
      rod(local(u, y + 0.857, 0.203), local(u, y + 0.857, 0.216), 0.014, 0x352f2b)
      if (id % 2 === 0) {
        box(u - 0.32, y + 0.956, 0.142, 0.315, 0.052, 0.052, 0x322f2a)
        box(u - 0.185, y + 0.976, 0.118, 0.054, 0.154, 0.059, 0x53524e)
      }
      if ((id + (nov ? Math.floor(u * 1.7) : 0)) % 3 === 1) {
        for (const v of [0.24, 1.12]) box(u + v, y + 1, 0.102, 0.037, 1.93, 0.042, 0x322f2a)
        for (const t of [0.073, 1.96]) box(u + 0.68, y + t, 0.102, 0.913, 0.038, 0.042, 0x322f2a)
        box(u + 0.37, y + 1, 0.126, 0.142, 0.036, 0.092, 0xb5ae9a)
      }
      const point = (t, w) => {
        const [X, Z] = at(u + t, w)
        return [X, height(t, w, H(X, Z)) + (nov ? workshopSlab : 0.068), Z]
      }
      // Evaluate the wedge and the on-foot height from exactly the same function.
      const cuts = [
        -width / 2 - 0.32,
        -width / 2 + 0.11,
        -1.08,
        -0.49,
        0,
        0.49,
        1.08,
        width / 2 - 0.11,
        width / 2 + 0.32,
      ]
      // Cast slabs, patched wheel strips and bare gravel at adjoining bays.
      const track = nov && serial % 4 === 2,
        slab = nov && serial % 4 === 1
      for (let i = 1; i < cuts.length; i++) {
        const l = cuts[i - 1],
          r = cuts[i]
        for (let j = 0; j < 6; j++) {
          const a = (length * j) / 6,
            b = (length * (j + 1)) / 6
          const low = 0.5 + l / (width + 0.64),
            high = 0.5 + r / (width + 0.64)
          const middle = (l + r) / 2
          const tyre = abs(middle) > 0.49 && abs(middle) < 1.08
          const inner = abs(middle) < width / 2 - 0.11
          const paved = (slab && inner && j < 4) || (track && tyre && j < 3)
          const points = [point(l, a), point(r, a), point(r, b), point(l, b)]
          if (paved) {
            const x0 = slab ? low * 0.5 : i === 3 ? 0 : 0.5
            const x1 = slab ? high * 0.5 : x0 + 0.5
            apron.face(points, track ? 0xdfd7c6 : 0xc2bbb0, [
              x0,
              a / 3.54,
              x1,
              a / 3.54,
              x1,
              b / 3.54,
              x0,
              b / 3.54,
            ])
          } else {
            const tint = j === 0 ? 0x84796c : !inner ? 0x9b8b79 : tyre ? 0x968976 : 0xaba093
            gravel.face(points, tint, [low, a / 3, high, a / 3, high, b / 3, low, b / 3])
          }
        }
      }
      if (!nov) strip(gravel, [at(u, 0.25), at(u, reach + 0.18)], width + 0.39, 0.054, 0xada295, 4.1)
    }
  }
  function finish() {
    numbers.finish(scene, stencil, { alphaTest: 0.36, ...onTrim })
    // Use two frequencies of pitted concrete for the missing paint, runoff
    // and dirty courses at the foot of a wall. Cut the gloss at the reveals.
    for (const [batch, tile] of [
      [stone, mortar],
      [metal, steel],
    ]) {
      const mesh = batch.finish(scene, tile, batch === metal ? onTrim : {}, true)
      mesh.material.defines = { STEEL: batch === metal ? 1 : 0 }
      mesh.material.onBeforeCompile = (s) => {
        s.uniforms.pitting = { value: assets.concrete_moss }
        s.fragmentShader =
          'uniform sampler2D pitting;\n' +
          s.fragmentShader
            .replace(
              '#include <color_fragment>',
              `
        #include <color_fragment>
        vec2 uv=vMapUv;
        float chips=texture2D(pitting,uv*vec2(4.21,5.1)).g;
        float rough=texture2D(pitting,uv*vec2(1.04,.74)).r;
        float stain=texture2D(pitting,uv*vec2(2.13,.53)).g;
        #if STEEL
          float rim=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
          float damage=1.-smoothstep(.02,.18,rim+uv.y*.12);
          float oxide=damage*(1.-smoothstep(.27,.48,stain+.13*chips+rim));
          float enamel=.89+rough*.35+chips*.18+stain*.26;
          enamel*=1.-.21*smoothstep(.924,1.,uv.y);
          diffuseColor.rgb=diffuseColor.rgb*enamel+vec3(.011,.013,.015)*(.65+chips);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.064,.032)*(.54+chips),oxide*.74);
          diffuseColor.rgb*=.78+.22*smoothstep(.0,.042,rim);
        #else
          float damp=1.-smoothstep(.075,.34,uv.y+.65*(stain-.35)+.26*(chips-.34));
          float lip=smoothstep(.83,.994,uv.y);
          diffuseColor.rgb*=vec3(1.19,1.18,1.15)*mix(vec3(1.),vec3(.45,.47,.33),damp)*(1.-.41*lip);
          diffuseColor.rgb*=clamp(1.+1.64*(rough-.35)+2.05*(chips-.35)+1.51*(stain-.35),.56,1.44);
        #endif
      `,
            )
            .replace(
              '#include <normal_fragment_maps>',
              `
          #include <normal_fragment_maps>
          #if STEEL
            // Soft sky reflection at a grazing angle on painted sheet steel.
            float glint=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
            diffuseColor.rgb+=glint*vec3(.11,.15,.19);
          #endif
          `,
            )
      }
    }
  }
  verge({ lots, H, plants, roadLookup, random })
  return {
    finish,
    floor: (x, z, ground) =>
      x > 1230 && x < 1420 && z > 12 && z < 308 ? apronHeight(extra, x, z, ground) : floor(x, z, ground),
  }
}

// Mixed forest on either side of the climb, with the break in the
// eastern canopy and clear gaps for the highway, access lane and doors.
function verge({ lots, H, plants, roadLookup, random }) {
  function free(x, z, r) {
    if (roadLookup.blocked(x, z, null, r)) return false
    for (const { uv, D, W, reach } of lots) {
      const [u, w] = uv(x, z)
      if (u > -r && u < W + r && w > -D - r && w < reach) return false
    }
    return true
  }
  const spine = (z) => -325.7 + (z + 667.2) * (z < -667.4 ? 0.35 : 0.261)
  for (let i = 0; i < 630; i++) {
    const z = -742 + random() * 182,
      x = spine(z) + random() * 104 - 52
    const east = x - spine(z)
    if (east > 8 && east < 37 && z < -683 && z > -710) continue
    const h = 6.1 + random() * 11.4
    if (!free(x, z, h * 0.237)) continue
    const spruce = random() < (abs(east) > 17 ? 0.67 : 0.32)
    plants.trees.push([x, z, h, (i % 4) - (spruce ? 4 : 0)])
  }
  for (let i = 0; i < 5100; i++) {
    const z = -737 + random() * 173,
      side = i % 2 ? 1 : -1
    const x = spine(z) + side * (3.65 + random() ** 2 * 13)
    if (!free(x, z, 0.27)) continue
    const y = H(x, z)
    const h = 0.16 + random() * 0.39
    plants.grass.push(x, y - 0.058, z, h)
    if (i % 4 < 2) plants.meadow.push(x, y - 0.033, z, h * 0.84)
    if (i % 3 === 1 && free(x, z, 1.17)) {
      const size = 0.65 + (1 + sin(x * 0.65 + z * 0.52)) * 0.95 * random()
      plants.shrubs.push(x, y - 0.11, z, size, 4 + (i % 4), random(), random(), random())
    }
  }
}
