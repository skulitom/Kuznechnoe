import { gardenAngle, gardenPoint, gardenRoofs, gardenFences } from './stationGardens.js'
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

export function redGable({ frame, H, rod, solid, tops, y, angle, a, length }) {
  const { local: p, box } = frame(a[0], y, a[1], angle)
  // The long side faces the footpath. Take the doorstep down to the bank.
  const entrance = length * 0.43
  const foot = p(entrance, 0, 1.5)
  const ground = H(foot.x, foot.z) - y
  const sill = -7.24
  const count = Math.max(1, Math.ceil((sill - ground) / 0.17))
  for (let i = 0; i < count; i++) {
    const high = sill - ((sill - ground) * i) / count
    const depth = 1.03 + i * 0.29
    const tread = i ? 0.29 : 1.03
    box(entrance, (high + ground - 0.32) / 2, depth - tread / 2, 2.48, high - ground + 0.32, tread, 0x968e82)
    box(entrance, high - 0.042, depth - 0.085, 2.52, 0.079, 0.21, 0xb4ada1)
  }
  for (const u of [0.45, length - 0.45]) {
    const q = p(u, 0, 0.16)
    rod(p(u, 0, 0.16), p(u, H(q.x, q.z) + 0.28 - y, 0.16), 0.078, 0x837e76)
  }
  box(length / 2, -0.08, 0.165, length + 0.42, 0.18, 0.154, 0xeee4ce)
  for (const end of [-0.23, length + 0.23]) {
    solid.face([p(end, 0, 0.24), p(end, 0, -13.1), p(end, 2.13, -6.43)], 0xe3c497, null, [0, 1, 2])
  }
  for (const depth of [0.24, -13.1]) {
    tops.face(
      [p(-0.23, 0, depth), p(length + 0.23, 0, depth), p(length + 0.23, 2.13, -6.43), p(-0.23, 2.13, -6.43)],
      0xa13838,
    )
  }
  const peak = length - 12.1
  solid.face([p(peak - 3, 0, -14.92), p(peak + 3, 0, -14.92), p(peak, 1.53, -14.92)], 0xf0d5b3, null, [0, 1, 2])
  for (const u of [peak - 3, peak + 3])
    tops.face([p(u, 0, -14.92), p(u, 0, -7.7), p(peak, 1.53, -7.7), p(peak, 1.53, -14.92)], 0xb94b3f)
}

function buildings({ frame, H, rod, solid, tops, garageBatches }) {
  const boards = garageBatches.boards
  for (const [i, site] of gardenRoofs.entries()) {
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
    const wood = [0x918273, 0x795945, 0x867e6a, 0x6a6154, 0x8f765d][i % 5]
    const wall = (a, b, w) =>
      boards.face([a(0.12), b(0.12), b(eave), a(eave)], wood, [0, 0, w / 2.35, 0, w / 2.35, 1, 0, 1])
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
      solid.face([p(-r, eave, d * k), p(r, eave, d * k), p(0, eave + rise, d * k)], wood, null, [0, 1, 2])
      const eaveEdge = (z) => p(k * (r + 0.19), eave - 0.05, z)
      garageBatches.cover(eaveEdge(-d - 0.23), eaveEdge(d + 0.23), p(0, eave + rise, -d - 0.23), 0x68655f)
      box(k * r, eave - 0.06, 0, 0.13, 0.16, depth + 0.47, 0x544c42)
      for (const side of [-1, 1]) box(k * r, eave * 0.5, d * side, 0.094, eave, 0.094, 0x51473a)
    }
    const paint = [0x736254, 0x4c6b63, 0x8d4738, 0x635046, 0x736f60][i % 5]
    shedDoor(
      frame(...p(0, 0.11, d), angle),
      garageBatches,
      i % 3 === 0 ? 1.18 : 2.47,
      2.02,
      paint,
      i,
      i % 3 === 0,
    )
    if (i % 3 === 0) {
      box(-r * 0.61, 1.43, d + 0.043, 1.07, 0.86, 0.08, 0xb6ac95)
      for (const k of [-1, 1]) box(-r * 0.61 + 0.246 * k, 1.43, d + 0.09, 0.435, 0.732, 0.045, 0x374448)
    }
    const step = p(0, 0, d + 0.42)
    const drop = y + 0.12 - H(step.x, step.z)
    const count = Math.max(1, Math.ceil(drop / 0.18))
    for (let j = 0; j < count; j++) {
      const high = 0.115 - (drop * j) / count
      box(
        0,
        (high + bottom) / 2,
        d + 0.21 + j * 0.254,
        i % 3 === 0 ? 1.65 : 2.71,
        high - bottom,
        0.257,
        0x857f70,
      )
    }
  }
}

function wires({ frame, H, rod, cable }) {
  // Ground each fence post separately along the sloping garden boundary.
  for (const { xz, width, angle } of gardenFences) {
    const { local: p } = frame(xz[0], 0, xz[1], angle)
    const n = Math.ceil(width / 3.1)
    let prev
    for (let j = 0; j <= n; j++) {
      const a = p(width * (j / n - 0.5), 0, 0)
      a.y = H(a.x, a.z)
      const height = 1.35 + 0.07 * Math.sin(a.x * 5)
      const q = frame(...a, angle).local
      rod(q(0, -0.15, 0), q(0.036, height, 0), 0.054, j % 3 === 1 ? 0x706052 : 0x4d4b42)
      if (prev) {
        for (const h of [0.24, 0.53, 0.86, 1.16]) cable(prev(0.02, h, 0), q(0.02, h, 0), 0x6d7166)
        // A second low rail catches the light where the fine strands disappear.
        rod(prev(0.02, 1.24, 0), q(0.02, 1.24, 0), 0.032, 0x72675b)
        rod(prev(0.02, 0.41, 0), q(0.02, 0.41, 0), 0.026, 0x807563)
      }
      prev = q
    }
  }
  let last
  for (const [u, w, h, brace] of [
    [-43, -9, 7, 0],
    [-8.9, -28.6, 7.39, 1],
    [-8.7, -42.5, 7.65, 2],
    [-13, -56, 7.08, 2],
    [-10, -86, 7.1, 0],
    [-29, -99, 7.5, 0],
  ]) {
    const [x, z] = gardenPoint(u, w),
      y = H(x, z)
    const { local: p, box } = frame(x, y, z, gardenAngle)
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

// The west side is open to the house. The opposite side has a dense,
// irregular hedge from the first bend to the foot of the fork.
function grow({ H, plants, roadLookup, strip, gravel }) {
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
      if (roadLookup.blocked(X, Z, null, 0.04) || (a < -14 && a > -21 && b < -28)) continue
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
    [160, -113, 14, 10],
  ]) {
    for (let j = 0; j < n; j++) {
      const a = u + 1.15 * j
      const line = [gardenPoint(a, w), gardenPoint(a, w + l)]
      strip(gravel, line, 0.91, 0.027, 0x5d4231, 2.43)
      if (j % 4 === 3) continue
      for (let k = 0.37; k < l; k += 0.54) shrub(a + 0.085 * rand(), w + k, 0.24 + 0.29 * rand())
    }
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
  for (const line of [
    [
      [-51, -74],
      [-51, -69],
    ],
    [
      [14, -76],
      [14, -68],
    ],
    [
      [-8, -111],
      [-10, -106],
      [-24, -105],
      [-34, -103],
      [-60, -94],
      [-69, -79],
    ],
    [
      [-59, -69],
      [-63, -115],
      [-52, -137],
      [-33, -139],
      [-15, -134],
      [-8, -125],
    ],
    [
      [101, -89],
      [101, -81],
    ],
    [
      [120, -89],
      [120, -81],
    ],
    [
      [166, -90],
      [166, -84],
    ],
  ])
    strip(
      gravel,
      line.map(([u, w]) => gardenPoint(u, w)),
      1.22,
      0.044,
      0xb6a284,
      2.9,
    )
}

export function stationPlots(context) {
  buildings(context)
  wires(context)
  grow(context)
}
