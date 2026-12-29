import { rim as hoopRim, netKey } from './basketball.js'
import { movingPart, stationSlide, stationSwing, swingSeats } from './playgroundPlan.js'
import { slideChute, slideSteps } from './slideModel.js'
import * as T from 'three'
import { gardenAngle, gardenPoint, gardenRoofs, gardenFences, gardenTracks, playYard, stationPaths, yardPoles, washingLines } from './stationGardens.js'
import { railCottages } from './railCottages.js'
import { onRestHouse } from './restHousePlan.js'
import { laneSheds } from './zelyonaya.js'
import { plotSheds } from './zelyonayaPlan.js'
import { roadSheds } from './southRoadPlan.js'
import { lakeSheds } from './zaozyornayaPlan.js'
import { shedDoor } from './yardDoors.js'

// Loose aggregate at the junction, islands of older asphalt, and a line of
// shallow water in the sunken edge. Use the lane UVs so these follow the bend.
export const laneSurface = `
  float along = uv.y * 5.2;
  float crust = smoothstep(.29,.37,dust+.073*sin(along*2.)+.11*chips);
  float loose = smoothstep(37.,44.,along + 2.*(dust-.3) + .46*sin(uv.x*9.));
  vec3 fines = vec3(.302,.226,.192) * clamp(.42 + 1.2*chips + .59*grit,.5,1.55);
  diffuseColor.rgb *= .72+.28*crust;
  diffuseColor.rgb = mix(diffuseColor.rgb, fines, max(loose*.84,shoulder*.77));
  // The original tar breaks into small plates along the wheel paths.
  vec2 cell = uv * vec2(5.,7.) + vec2(grain, sand)*.33;
  float split = abs(sin(cell.x*2.+sin(cell.y*3.6))+.54*cos(cell.y*3.2)+.21*sin(cell.x*6.));
  float crease = (1.-smoothstep(.014,.052,split)) * smoothstep(23.,38.,along);
  diffuseColor.rgb *= 1.-.45*crease*crust*(1.-loose);
  float rut = uv.x - .81 + .044*sin(along*1.26) + .05*(chips-.28) + .26*loose;
  float pool = 1.-smoothstep(.014,.026,abs(rut) - .016*sin(along*3.2) + .046*(grit-.34));
  vec2 hole = vec2((uv.x-.36)*5.8,along-38.9);
  float lip = length(hole)+.22*grain+.16*sand;
  diffuseColor.rgb *= 1.-.26*(1.-smoothstep(.37,.46,lip));
  diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.26,.237,.208)*(.72+grit),1.-smoothstep(.29,.34,lip));
  pool *= smoothstep(.23,.37,dust+.12*sin(along*.68))*(1.-smoothstep(41.6,42.4,along));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.385,.422,.455) * (.85+.4*grit),pool*.68);
`

function gardenBuildings({ frame, H, rod, solid, tops, garageBatches }, sites) {
  const boards = garageBatches.boards
  for (const [i, site] of sites.entries()) {
    const { xz, angle, width, depth, eave, rise, ring } = site
    const y = site.level(H),
      r = width / 2,
      d = depth / 2
    const { box, local: p } = frame(xz[0], y, xz[1], angle)
    const bottom = Math.min(...ring.map((pt) => H(...pt))) - y - 0.38
    box(0, (bottom + 0.16) / 2, 0, width, 0.16 - bottom, depth, 0x635e54)
    box(0, 0.1, 0, width + 0.07, 0.08, depth + 0.07, 0x49463e)
    if (site.tunnel) {
      // Cloudy polycarbonate over steel hoops with a metal-framed end door.
      box(0, (eave + 0.16) / 2, 0, width, eave - 0.16, depth, 0x829087)
      const arc = (j, z) => p(r * Math.cos((j * Math.PI) / 10), eave + rise * Math.sin((j * Math.PI) / 10), z)
      for (let j = 0; j < 10; j++) {
        const grey = [0x99a39c, 0xa9b4b0, 0xbac6c5, 0xc6d1d1, 0xd6dbda][Math.min(j, 9 - j)]
        tops.face([arc(j, -d), arc(j, d), arc(j + 1, d), arc(j + 1, -d)], grey)
        for (const z of [-d, d]) solid.face([p(0, eave, z), arc(j, z), arc(j + 1, z)], 0xa2b2ae, null, [0, 1, 2])
        const n = Math.ceil(depth / 1.44)
        for (let k = 0; k <= n; k++) {
          const z = -d + (depth * k) / n
          rod(arc(j, z), arc(j + 1, z), 0.023, 0x767f7b)
          if (j === 0 || j === 9) {
            const x = j === 0 ? r : -r
            box(x, eave * 0.5, z, 0.055, eave, 0.053, 0x858988)
          }
        }
      }
      for (const x of [-r, r]) box(x, 0.21, 0, 0.089, 0.125, depth + 0.08, 0x554e43)
      const sill = p(0, 0, d + 0.11)
      const steps = Math.max(1, Math.ceil((y + 0.18 - H(sill.x, sill.z)) / 0.19))
      for (let j = 0; j < steps; j++) {
        const height = 0.17 - 0.18 * j
        box(0, (height + bottom) / 2, d + 0.18 + j * 0.23, 1.13, height - bottom, 0.26, 0x726657)
      }
      for (const x of [-0.49, 0.49]) box(x, 1.13, d + 0.026, 0.063, 2.04, 0.051, 0xe5e4da)
      for (const h of [0.18, 1.24, 2.12]) box(0, h, d + 0.026, 0.98, 0.065, 0.051, 0xe1ddd1)
      box(0.31, 1.03, d + 0.058, 0.14, 0.042, 0.068, 0x34352e)
      continue
    }
    const plain = site.paint ?? [0x918273, 0x795945, 0x867e6a, 0x6a6154, 0x8f765d][i % 5]
    // The board picture is dark. Grey, sun-bleached planks need more than white paint.
    const wood = site.tone ? new T.Color(plain).multiplyScalar(site.tone) : plain
    const timber = !site.sheet && i % 3 === 0
    const wall = (a, b, w) =>
      (site.rendered ? garageBatches.stone : site.sheet ? garageBatches.metal : boards).face([a(0.16), b(0.16), b(eave), a(eave)], wood, [0, 0, w / 2.35, 0, w / 2.35, 1, 0, 1])
    for (const k of [-1, 1]) {
      wall(
        (h) => p(-r, h, k * d),
        (h) => p(r, h, k * d),
        width,
      )
      wall(
        (h) => p(k * r, h, -d),
        (h) => p(k * r, h, d),
        depth,
      )
      // On a row of lockups the ridge runs parallel to the doors.
      const row = site.bays > 1
      const roof = row ? (u, h, v) => p(v, h, -u) : p
      const half = row ? d : r, length = row ? r : d
      const end = length * k
      solid.face([roof(-half, eave, end), roof(half, eave, end), roof(0, eave + rise, end)], wood, null, [0, 1, 2])
      const edge = (z) => roof(k * (half + 0.19), eave - 0.05, z)
      garageBatches.cover(edge(-length - 0.23), edge(length + 0.23), roof(0, eave + rise, -length - 0.23), site.roofTint ?? 0x68655f)
      if (row) box(0, eave - 0.06, k * d, width + 0.47, 0.16, 0.13, 0x544c42)
      else box(k * r, eave - 0.06, 0, 0.13, 0.16, depth + 0.47, 0x544c42)
      for (const side of [-1, 1]) box(k * r, eave * 0.5, d * side, 0.094, eave, 0.094, 0x51473a)
    }
    if (site.bays > 1) {
      const bay = width / site.bays
      for (let j = 0; j < site.bays; j++) {
        const u = (j + 0.5) * bay - r
        const door = frame(...p(u, 0.11, d), angle)
        shedDoor(door, garageBatches, bay - 0.39, 2.05, [0xc59956, 0x4c413a, 0x635c57, 0x503e37][j], j, true)
        const step = door.local(0, 0, 0.23)
        const rise = Math.max(0.04, step.y - H(step.x, step.z))
        box(u, 0.11 - rise / 2, d + 0.23, bay - 0.23, rise + 0.035, 0.46, 0x79695a)
      }
      continue
    }
    const paint = site.door ?? [0x736254, 0x4c6b63, 0x8d4738, 0x635046, 0x736f60][i % 5]
    shedDoor(
      frame(...p(0, 0.11, d), angle),
      garageBatches,
      timber ? 1.18 : Math.min(2.47, width - .5),
      Math.min(2.02, eave - 0.14),
      paint,
      i,
      timber,
    )
    if (timber) {
      box(-r * 0.61, 1.43, d + 0.043, 1.07, 0.86, 0.08, 0xb6ac95)
      for (const k of [-1, 1]) box(-r * 0.61 + 0.246 * k, 1.43, d + 0.09, 0.435, 0.732, 0.045, 0x374448)
    }
    const step = p(0, 0, d + 0.42)
    const drop = y + 0.12 - H(step.x, step.z)
    const count = Math.max(1, Math.ceil(drop / 0.18))
    const end = p(0, 0, d + 0.34 + count * 0.254)
    const low = Math.min(bottom, H(end.x, end.z) - y - 0.3)
    for (let j = 0; j < count; j++) {
      const high = 0.115 - (drop * j) / count
      box(
        0,
        (high + low) / 2,
        d + 0.21 + j * 0.254,
        timber ? 1.65 : 2.71,
        high - low,
        0.257,
        0x857f70,
      )
    }
  }
}

function wires({ frame, H, rod, cable }) {
  for (const pair of washingLines) {
    const [a, b] = pair.map(([x, z]) => {
      const { local: p } = frame(x, H(x, z), z, 0)
      rod(p(0, -0.12, 0), p(0, 2.13, 0), 0.04, 0x535954)
      return p(0, 2.08, 0)
    })
    const mid = a.clone().lerp(b, 0.5)
    mid.y -= 0.12
    cable(a, mid)
    cable(mid, b)
  }
  // Ground each fence post separately along the sloping garden boundary.
  for (const { xz, width, angle, boards, green } of gardenFences) {
    const { local: p, box } = frame(xz[0], 0, xz[1], angle)
    if (boards) {
      for (let u = 0.097; u < width; u += 0.171) {
        const x = u - width / 2, q = p(x, 0, 0)
        const h = 1.28 + 0.075 * Math.sin(7 * u)
        box(x, H(q.x, q.z) + h / 2, 0.063, 0.143, h, 0.035, u % 1 < 0.28 ? 0x6d5c47 : 0x726753)
      }
    }
    const n = Math.ceil(width / 3.1)
    let prev
    for (let j = 0; j <= n; j++) {
      const a = p(width * (j / n - 0.5), 0, 0)
      a.y = H(a.x, a.z)
      const height = 1.35 + 0.07 * Math.sin(a.x * 5)
      const q = frame(...a, angle).local
      rod(q(0, -0.15, 0), q(0.036, height, 0), green ? .034 : 0.054, green ? 0x2c6b4c : Math.round(a.x * 7) % 3 === 1 ? 0x706052 : 0x4d4b42)
      if (prev && green) {
        // Welded mesh between thin painted posts.
        for (let h = .1; h < 1.34; h += .155) rod(prev(.02, h, 0), q(.02, h, 0), .007, 0x3a8a63)
        const n = Math.ceil(width / Math.ceil(width / 3.1) / .17)
        for (let i = 1; i < n; i++) {
          const low = prev(.02, .1, 0).lerp(q(.02, .1, 0), i / n), high = prev(.02, 1.33, 0).lerp(q(.02, 1.33, 0), i / n)
          rod(low, high, .006, 0x3a8a63)
        }
      } else if (prev) {
        for (const h of [0.24, 0.53, 0.86, 1.16]) cable(prev(0.02, h, 0), q(0.02, h, 0), 0x6d7166)
        // A second low rail catches the light where the fine strands disappear.
        rod(prev(0.02, 1.24, 0), q(0.02, 1.24, 0), 0.032, 0x72675b)
        rod(prev(0.02, 0.41, 0), q(0.02, 0.41, 0), 0.026, 0x807563)
      }
      prev = q
    }
  }
  const feeders = [
    [-43, -9, 7, 0],
    [-8.9, -28.6, 7.39, 1],
    [-8.7, -42.5, 7.65, 2],
    [-13, -56, 7.08, 2],
    [-10, -86, 7.1, 0],
    [-29, -99, 7.5, 0],
  ].map(([u, w, h, brace]) => [...gardenPoint(u, w), h, brace, gardenAngle])
  // Separate overhead run across the footpath behind No. 5.
  for (const run of [feeders, yardPoles]) {
    let last
    for (const [x, z, h, brace, angle] of run) {
      const y = H(x, z)
      const { local: p, box } = frame(x, y, z, angle)
      const foot = (offset) => {
        const q = p(offset, 0, 0)
        q.y = H(q.x, q.z) - 0.24
        return q
      }
      const pole = brace === 1 ? 0x908a7f : 0x665747
      rod(foot(brace === 2 ? -1.09 : 0), p(0, h + 0.32, 0), 0.096, pole)
      if (brace) rod(foot(brace === 2 ? 1.09 : 3.7), p(0, h - 0.61, 0), 0.084, pole)
      for (const level of [h, h - 0.78]) {
        box(0, level, 0, 2.48, 0.103, 0.107, 0x4d453a)
        for (const offset of [-1, -0.49, 0.49, 1]) {
          box(offset, level + 0.102, 0, 0.059, 0.196, 0.061, 0x4b4b43)
          box(offset, level + 0.18, 0, 0.104, 0.093, 0.101, 0xb4b6a9)
        }
      }
      const pins = [-1, -0.49, 0.49, 1].map((v, i) => p(v, h + 0.2 - (i % 2) * 0.78, 0))
      if (last)
        for (const [i, pin] of pins.entries()) {
          let a = last[i]
          for (let k = 1; k <= 10; k++) {
            const t = k / 10,
              b = last[i].clone().lerp(pin, t)
            b.y -= (2.67 + 0.11 * i) * t * (1 - t)
            cable(a, b, 0x4d4c46)
            a = b
          }
        }
      last = pins
    }
  }
}

// The west side is open to the house. The opposite side has a dense,
// irregular hedge from the first bend to the foot of the fork.
export function growStationGardens({ H, plants, roadLookup, strip, gravel }) {
  let seed = 5219
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function shrub(u, w, h) {
    const [x, z] = gardenPoint(u, w)
    if (!roadLookup.blocked(x, z, null, h * 0.98))
      plants.shrubs.push(x, H(x, z) - 0.08, z, h, 4 + Math.floor(rand() * 4), rand(), rand(), rand())
  }
  for (const [u, w, v, d, n, height] of [
    [3.25, -44, 8.3, -4, 169, 4.15],
    [7, -48, 18, -34, 67, 5.1],
    [-15, -10, -9, -6, 41, 3.74],
    [-34, -20, -22, -16, 33, 1.91],
    [-20, -46, -17, -37, 11, 1.93],
    [-20, -26, -14, -22, 16, 1.1],
    [-58, -48, -51, -23, 38, 3.18],
    [-75, -36, -69, 0, 74, 4.18],
    [-93, -38, -84, 2, 77, 3.7],
    [-66, -18, -38, -8, 60, 4.76],
    [-53, -146, -28, -140, 36, 2.5],
    [-44, -77, -41, -74, 6, 1.76],
    [4, -93, 7, -77, 24, 3.36],
    [22, -98, 27, -78, 37, 3.78],
    [21, -56, 49, -43, 54, 4.4],
    [42, -41, 60, -25, 30, 3.46],
    [90, -108, 97, -83, 42, 3.5],
    [93, -68, 127, -63, 24, 2.63],
    [117, -49, 141, -44, 45, 4.21],
    [158, -59, 183, -56, 33, 2.6],
  ])
    for (let i = 0; i < n; i++)
      shrub(u + (v - u) * rand(), w + (d - w) * rand(), height * (0.34 + 0.74 * rand()))
  for (const [u, w, h] of [
    [-37, -39, 6.4],
    [-32, -45, 6.2],
    [-49, -43, 7.9],
    [-18, -44, 3.7],
    [-53, -35, 6.9],
    [-10.6, -9.5, 5.8],
    [-36.7, -36.9, 7.3],
    [6, -13, 8.3],
    [9, -22, 9.8],
    [6.3, -33, 7.8],
    [-73, -28, 10.2],
    [-72, -8, 9.6],
    [-85, -12, 14],
    [-89, -34, 9.4],
    [-61, -40, 12],
    [-59, -23, 11],
    [-65, -33, 8.7],
    [-61.4, -91, 9.4],
    [-52, -111, 9.1],
    [-35, -126, 10.3],
    [-4, -130, 8.3],
    [15, -132, 9],
    [-48, -156, 11.2],
    [-45, -162, 8.6],
    [-25, -87, 9.7],
    [-4, -86, 8.2],
    [4, -108, 9.2],
    [27, -88, 12],
    [21, -60, 10.6],
    [25, -39, 14.8],
    [38, -51, 12],
    [46, -46, 9.8],
    [52, -38, 11.9],
    [57, -46, 7.6],
    [38, -34, 11],
    [109, -61, 9.4],
    [134, -58, 9.8],
    [136, -40, 14.3],
    [128, -43, 11.9],
    [182, -56, 6.4],
  ]) {
    const q = gardenPoint(u, w)
    if (!roadLookup.blocked(...q, null, 1)) plants.trees.push([...q, h, Math.floor(rand() * 4)])
  }
  for (const [u, w, x, z, n, h] of [
    [-18, -47, 3, -2, 5560, 0.92],
    [-36, -20, -18, -6, 1020, 0.75],
    [3, -44, 9, -4, 670, 0.46],
    [-108, -122, -89, -99, 670, 0.48],
    [-91, -101, -61, -73, 1190, 0.51],
    [-52, -179, 13, -139, 1760, 0.64],
    [-76, -37, -54, 0, 960, 0.65],
    [-13, -47, 12, -36, 550, 0.47],
    [-67, -42, -52, -20, 580, 0.49],
    [-100, -37, -83, 2, 420, 0.69],
    [-54, -111, -7, -95, 840, 0.58],
    [14, -66, 62, -25, 1600, 0.7],
    [70, -75, 141, -37, 2180, 0.58],
    [33, -106, 95, -80, 1040, 0.61],
    [97, -58, 114, -27, 614, 0.56],
  ])
    for (let i = 0; i < n; i++) {
      const a = u + (x - u) * rand(),
        b = w + (z - w) * rand()
      const [X, Z] = gardenPoint(a, b)
      if (roadLookup.blocked(X, Z, null, 0.04) || (a < -14 && a > -21 && b < -28) || onRestHouse(X, Z, 0.1)) continue
      const high =
        h *
        (0.47 + 0.28 * Math.sin(a * 0.61 + b * 0.16) + 0.55 * rand()) *
        Math.min(1, Math.max(0.32, (Math.abs(a) - 1.7) * 0.36))
      const y = H(X, Z)
      plants.meadow.push(X, y - 0.022, Z, high)
      if (i % 37 === 1) plants.flowers.push(X, y, Z, 0.77 * high + 0.1)
      if (i % 3 === 0) plants.grass.push(X, y - 0.02, Z, high * 0.72)
    }
  // Parallel beds with bare soil in the furrows, visible between the roofs.
  for (const [u, w, n, l] of [
    [-17.8, -45, 3, 14],
    [-49, -45, 4, 6],
    [-28, -33, 5, 9],
    [-54, -93, 7, 4],
    [-22, -101, 9, 5],
    [1.35, -100, 2, 22],
    [9, -100, 6, 12],
    [-12, -123, 9, 10],
    [10, -122, 7, 9],
    [99, -111, 3, 12],
    [115.9, -119, 4, 27],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = u + 1.15 * j
      const line = [gardenPoint(a, w), gardenPoint(a, w + l)]
      strip(gravel, line, 0.91, 0.027, 0x5d4231, 2.43)
      if (j % 4 === 3) continue
      for (let k = 0.37; k < l; k += 0.54) shrub(a + 0.085 * rand(), w + k, 0.24 + 0.29 * rand())
    }
  }
  // Keep gaps for the shortcut between the garden fences and the row
  // of store rooms. The trees on its two sides appear bare in winter.
  for (const [x, z, h] of [
    [918.7, 1006.8, 8.1], [924.7, 1014.8, 5.8], [922.2, 1030.1, 6.6],
    [931.2, 1053.4, 11.5], [933.6, 1056.1, 9.7], [929.8, 1056.6, 8.8],
    [931.6, 1057.2, 10.3], [936.9, 1051.7, 7.9], [945, 1053.2, 8.6],
    [942.4, 1037.9, 12.2], [945.6, 1037.6, 10.1], [949.1, 1037.7, 9.1],
    [954, 1031.6, 10.3], [952.2, 1021.6, 8.7], [960.9, 1030.5, 12.5],
    [958.7, 1048.6, 9.3], [955.5, 1051.9, 7.4], [917.5, 1061, 5.2],
    [946, 1065, 9.2], [950.2, 1077.4, 9.5], [932.1, 1075.3, 8.8],
    [915.4, 1065.2, 4.5], [940, 1076.6, 11.9], [947.9, 1071, 8.4],
    [920.1, 1117.5, 14], [908.6, 1116.7, 11.7], [914.8, 1110, 7.9],
    [937.56, 1113.3, 16.4], [938.39, 1117.12, 16.9], [945.85, 1109.79, 6.6],
    [947.1, 1107.2, 4.72], [954.4, 1124.81, 8.2], [942.12, 1134.26, 2.34],
    [962.25, 1075.19, 4.9], [972.31, 1066.37, 6.7], [986.65, 1099.75, 14.46],
    [993.6, 1089.47, 6.29], [1008.2, 1091.7, 12.52], [1008.56, 1121.52, 8.16],
    [987.4, 1133.01, 5.8], [979.49, 1124.44, 8.12], [969.62, 1125.17, 5.63],
  ]) {
    if (!roadLookup.blocked(x, z, null, 1)) plants.trees.push([x, z, h, Math.floor(rand() * 4)])
  }
  // In winter the open woodland above the sheds shows through to
  // Zavodskaya. Keep the roadside trunks back from the upper landing.
  for (const [cx, cz, radius, count] of [
    [927, 990, 6, 6], [943, 986, 10, 9], [953, 1004, 7, 9],
    [958, 1020, 6, 8], [957, 1036, 5, 7], [947, 1048, 3, 3],
    [960, 1056, 6, 4], [965, 1067, 6, 4],
    [976, 1058, 5, 6], [1000.6, 1052.37, 5, 7], [1019, 1083, 5, 7],
    [1020, 1104, 4, 5], [999, 1147.2, 4, 4], [907.7, 1108.2, 4, 3],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + cx
      const r = radius * Math.sqrt((i + 0.5) / count)
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r
      if (roadLookup.blocked(x, z, null, 1.5)) continue
      plants.trees.push([x, z, 6.3 + rand() * 8.2, i % 4])
      for (let j = 0; j < 4; j++) {
        const u = x + rand() * 2.5 - 1.25, v = z + rand() * 2.5 - 1.25
        plants.shrubs.push(u, H(u, v) - 0.1, v, 0.75 + rand() * 1.4, 4 + j, rand(), rand(), rand())
      }
    }
  }
  plants.trees.push([928.4, 1078, 4.75, -2], [968.15, 1093.82, 17.16, 1])
  // Worn paths from the turning area between the two sheds, the parked
  // cars and the little play area. Keep the cut-through to the steps.
  for (const [line, width] of [
    [[[962, 1085.1], [969.8, 1083.6], [974.81, 1081.7], [977.26, 1076.22]], 2.68],
    stationPaths.washing,
    [[[972.72, 1093.73], [976.91, 1096.57], [980.6, 1098.67], [983.45, 1102.97]], 2.47],
    stationPaths.play,
    [[[987, 1117.82], [990.4, 1115.29], [996.1, 1118.4]], 1.02],
    [[[944, 1094.7], [950.45, 1093.53], [952.16, 1095.39]], 2.73],
    [[[941.8, 1100.47], [937.38, 1098.5], [934.1, 1095.78]], 2.87],
    stationPaths.shortcut,
  ]) strip(gravel, line, width, 0.039, 0x9e8e76, 2.73)
  // Brambles follow the wire on the uphill side. Leave the gate and
  // the open ground in front of the tipper clear.
  for (const [x, z, n, h] of [
    [957.5, 1075.6, 16, 1.62], [948.5, 1071.76, 10, 1.42], [968.3, 1074.46, 12, 1.57],
    [968, 1065.27, 13, 1.37], [983.92, 1088.77, 9, 1.23], [995, 1119.32, 7, 1.07],
    [918.66, 1118.46, 8, 1.43], [914.84, 1116.62, 14, 1.25], [911.75, 1113.13, 16, 2.14],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + rand() * 3.69 - 1.85, v = z + rand() * 2.13 - 1.06
      plants.shrubs.push(u, H(u, v) - 0.15, v, h * (0.4 + 0.72 * rand()), 4 + i % 4, rand(), rand(), rand())
    }
  }
  // The grass is worn to the soil along the shortcut. A rough verge
  // softens the straight edge where the concrete comes out of the hill.
  for (let i = 0; i < 3400; i++) {
    const x = 909 + rand() * 64, z = 1030 + rand() * 25
    if (roadLookup.blocked(x, z, null, 0.16)) continue
    const height = 0.16 + rand() * 0.28
    const y = H(x, z)
    plants.grass.push(x, y - 0.025, z, height)
    if (i % 3 === 0) plants.meadow.push(x, y - 0.032, z, height + 0.09)
    if (i % 31 === 0) plants.flowers.push(x, y, z, height)
  }
  // Self-seeded weeds along the base of each fence and under the eaves.
  // Keep the line of sight to the gate and leave its full width free.
  for (const site of [...gardenFences, ...gardenRoofs]) {
    const [x, z] = site.xz
    const c = Math.cos(site.angle),
      s = Math.sin(site.angle)
    const border = (u, w, scale) => {
      const a = x + u * c - w * s,
        b = z + u * s + w * c
      if (roadLookup.blocked(a, b, null, 0.29)) return
      const y = H(a, b)
      plants.meadow.push(a, y - 0.014, b, scale * (0.24 + 0.31 * rand()))
      if (rand() < 0.064) plants.flowers.push(a, y, b, scale * 0.43)
      if (rand() < 0.038)
        plants.shrubs.push(a, y - 0.06, b, scale * (0.45 + rand() * 0.64), 5, rand(), rand(), rand())
    }
    if (site.depth < 0.1) {
      for (let j = 0.42; j < site.width - 0.42; j += 0.26)
        border(j - site.width / 2, (rand() - 0.5) * 0.68, 0.84 + 0.46 * Math.sin(j))
    } else {
      for (let j = 0; j < site.depth; j += 0.36)
        for (const k of [-1, 1]) border(k * (site.width / 2 + 0.16 + 0.23 * rand()), j - site.depth / 2, 0.93)
    }
  }
  // Low scrub and spirea in front of the garden fences, under the wires.
  for (let i = 0; i < 72; i++) {
    const u = -26 + 22 * rand()
    shrub(u, -19 + 3.8 * rand(), 0.46 + rand() * 0.92)
  }
  for (let i = 0; i < 1830; i++) {
    const u = (i % 2 ? 1 : -1) * (1.96 + rand() * 2.76)
    const w = -5 - rand() * 38
    if (Math.abs(u) < 1.96 + Math.max(0, 8 + w) * 0.31) continue
    const [x, z] = gardenPoint(u, w)
    if (!roadLookup.blocked(x, z, null, 0.08)) plants.grass.push(x, H(x, z) - 0.018, z, 0.156 + rand() * 0.26)
  }
  for (const [line, width] of gardenTracks) strip(gravel, line, width, 0.044, 0xb6a284, 2.9)
}

export function playground({ H, frame, rod, solid, walks, Batch }, slideSite, swingSite, hoopSite) {
  const mount = ({ xz, angle }) => {
    return frame(xz[0], H(...xz), xz[1], angle)
  }
  const red = 0x994e37, ochre = 0xd2a03f, steel = 0x645f54
  // Run the ladder through the tread ends on the same incline at both
  // sites. Only the buried length varies with the ground.
  const slide = mount(slideSite), { local: p, box, on } = slide
  slideSteps(stationSlide, box, ochre, 0x706a59, 0x9a9079)
  for (const z of [-stationSlide.side, stationSlide.side]) {
    const y = on(-1.85, -.08, z).y - p(0, 0, 0).y
    rod(p(-1.85 + y / 3, y, z), p(-1.23, 1.86, z), .039, red)
    rod(on(-.79, -.08, z), p(-.79, 1.86, z), .039, red)
    rod(p(-1.25, 1.86, z), p(-.77, 1.86, z), .037, ochre)
    rod(p(-1.49, 1.08, z), p(-.79, .75, z), .02, red)
    for (const x of [-1.23, -.79]) {
      rod(p(x, 1.86, z - .045), p(x, 1.86, z + .045), .022, steel)
    }
  }
  slideChute(stationSlide, slide, solid, rod, 1.27, {
    bed: 0xc3c5bf, shoulder: 0x999b93, side: 0x873e2e, lip: 0xb76342, frame: red,
  })

  const swing = mount(swingSite)
  const iron = 0x46423d, zinc = 0x999181
  swing.box(0, 2.23, 0, 2.84, .11, .11, red)
  for (const x of [-1.32, 1.32]) {
    // On the steeper plot the feet differ in height by 30 cm. Join the
    // spreader to the actual legs while keeping the bar and seats level.
    const apex = swing.local(x, 2.23, 0)
    const ends = [-.69, .69].map(z => {
      const foot = swing.on(x, -.08, z)
      rod(foot, apex, .047, steel)
      return foot.clone().lerp(apex, 1 - 1.3 / (apex.y - foot.y))
    })
    rod(ends[0], ends[1], .024, red)
    swing.box(x, 2.185, 0, .122, .171, .148, iron)
    swing.box(Math.sign(x) * 1.41, 2.23, 0, .024, .121, .121, ochre)
  }
  for (const seat of swingSeats) {
    for (const x of [seat - .24, seat + .24]) {
      swing.box(x, 2.194, 0, .069, .196, .13, steel)
      rod(swing.local(x - .05, 2.116, 0), swing.local(x + .05, 2.116, 0), .032, zinc)
    }
    movingPart(swing, stationSwing(swingSite, seat), [seat, 2.116, 0], [1, 0, 0], () => {
      // Three varnished boards on transverse shoes. Split each hanger
      // above the seat so it supports both edges without piercing the wood.
      for (let i = -1; i <= 1; i++)
        swing.box(seat, .4835, i * .106, .56, .048, .098, [0xc78b34, ochre, 0xdba547][i + 1])
      for (const x of [seat - .24, seat + .24]) {
        swing.box(x, .446, 0, .052, .027, .293, iron)
        const joint = swing.local(x, .706, 0)
        for (const s of [-1, 1]) {
          const toe = swing.local(x, .506, s * .117)
          swing.box(x, .505, s * .117, .047, .014, .047, steel)
          rod(toe, joint, .011, steel)
        }
        rod(swing.local(x, .67, 0), swing.local(x, .74, 0), .024, red)
        rod(joint, swing.local(x, 2.116, 0), .016, iron)
      }
    })
    // Shoes scuff a short oval in the turf. The path pass softens both
    // ends and clears the same ground when it plants the grass.
    walks.add([swing.local(seat, 0, -.64), swing.local(seat, 0, .64)], .74)
  }

  const hoop = mount(hoopSite)
  hoop.box(0, 1.57, 0, .12, 3.21, .12, steel)
  hoop.box(0, 2.92, .1, 1.28, .8, .094, 0x484443)
  // Folded edging, a painted target and two angle irons behind the board.
  for (const s of [-1, 1]) {
    hoop.box(s * .63, 2.92, .1, .023, .766, .106, iron)
    hoop.box(0, 2.92 + s * .391, .1, 1.284, .018, .106, steel)
    hoop.box(s * .29, 2.88, .148, .034, .387, .004, 0xd9ccae)
    hoop.box(0, 2.88 + s * .21, .148, .614, .033, .004, 0xd9ccae)
    hoop.box(0, 2.92 + s * .278, .034, .96, .05, .044, steel)
    rod(hoop.local(0, 2.29, 0), hoop.local(s * .439, 2.64, .03), .022, steel)
    for (const y of [2.642, 3.198])
      rod(hoop.local(s * .439, y, .14), hoop.local(s * .439, y, .158), .019, zinc)
  }
  hoop.box(0, 2.632, .165, .176, .148, .04, red)
  for (const x of [-.059, .059])
    rod(hoop.local(x, 2.586, .18), hoop.local(x, 2.68, .228), .014, red)
  basket(hoop, hoopSite, solid, red, Batch)
}

// One continuous rolled ring. Share vertices across the bends so the
// highlights follow the steel all the way around, including at the seam.
function basket(hoop, site, solid, red, Batch) {
  const { height, radius, tube, forward } = hoopRim
  const point = (a, y, r) => hoop.local(r * Math.sin(a), y, forward + r * Math.cos(a))
  const rim = [], triangles = []
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 6; j++) {
      const t = j * Math.PI / 3
      rim.push(point(i * Math.PI / 10, height + tube * Math.sin(t), radius + tube * Math.cos(t)))
      const a = i * 6 + j, b = i * 6 + (j + 1) % 6
      const c = (a + 6) % 120, d = (b + 6) % 120
      triangles.push(a, c, d, a, d, b)
    }
  }
  solid.face(rim, red, null, triangles)
  movingPart(hoop, netKey(site), [0, height, forward], [1, 0, 0], group => {
    if (!group || !Batch) return weaveNet(point, solid)
    const cords = new Batch()
    weaveNet(point, cords)
    cords.finish(group)
  })
}

function weaveNet(point, solid) {
  // Two runs of flat cord share knots every half mesh. Keep the net
  // open at the bottom and use the street batch's two-sided material.
  const radii = [.216, .203, .171, .142, .132, .139]
  for (let i = 0; i < 10; i++) for (const hand of [-1, 1]) {
    const cord = [], faces = []
    for (const [j, r] of radii.entries()) {
      const a = (2 * i + hand * j) * Math.PI / 10
      const y = 2.675 - j * .077
      for (const edge of [-.004, .004]) cord.push(point(a + edge / r, y, r))
      const k = j * 2
      if (j) faces.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
    }
    solid.face(cord, hand > 0 ? 0xe6dcc0 : 0xcbbea2, null, faces)
  }
}

export function stationPlots(context) {
  for (let i = 0; i < playYard.length; i += 3)
    playground(context, playYard[i], playYard[i + 1], playYard[i + 2])
  gardenBuildings(context, gardenRoofs)
  gardenBuildings(context, laneSheds)
  gardenBuildings(context, plotSheds)
  gardenBuildings(context, roadSheds)
  gardenBuildings(context, lakeSheds)
  railCottages(context)
  wires(context)
  growStationGardens(context)
}
