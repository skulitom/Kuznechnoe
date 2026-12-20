import * as T from 'three'
import { paving } from './paving.js'
import { sheds, lockers, rinkPoint, gymPoint, gymAngle, bars } from './centralPlan.js'

// Metal doors face the service lane. Individual thresholds follow the
// grade, leaving a stepped roofline rather than a single sloping box.
export function centralYards({
  garageBatches,
  scene,
  H,
  frame,
  rod,
  season,
  Batch,
  assets,
  strip,
  gravel,
  plants,
  roadLookup,
  shade,
  grass,
  shrub,
  clump,
  random,
  rocks,
}) {
  const floor = new Batch()
  paving(
    floor,
    [
      [-10, -5.82],
      [10, -5.82],
      [10, 5.82],
      [-10, 5.82],
    ].map(([a, b]) => [...gymPoint(a, b), a / 3, b / 3]),
    0.055,
    new T.Color(0xa96957),
    H,
  )
  const rubber = floor.finish(scene, assets.asphalt_02)
  rubber.material.onBeforeCompile = (shader) => {
    shader.uniforms.weather = season
    shader.fragmentShader =
      'uniform vec3 weather;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     vec3 surface=diffuseColor.rgb;
     #include <color_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb*1.85,vec3(.87,.91,.96)*(.61+surface),weather.z);
   `,
      )
  }
  const { local: q } = frame(71.675, 0, -57.125, gymAngle)
  for (const [u, v, w, h] of bars) {
    const y = H(...gymPoint(u, v))
    for (const x of [u, u + w]) {
      rod(q(x, y - 0.25, v), q(x, y + h + 0.13, v), 0.052, 0x3a515c)
      rod(q(x, y + h + 0.12, v), q(x, y + h + 0.18, v), 0.057, 0x20272a)
      shade(...gymPoint(x, v), 0.51, 0.41)
    }
    rod(q(u, y + h, v), q(u + w, y + h, v), 0.029, 0xe18c38)
    if (u === 5.83)
      for (let k = 0.32; k < 2.2; k += 0.264) rod(q(u, y + k, v), q(u + w, y + k, v), 0.023, 0xc88a4f)
  }

  const { stone, metal, cover } = garageBatches
  for (const [i, [x, z, angle]] of sheds.entries()) {
    const garage = i < lockers.length,
      a = garage ? angle : angle + Math.PI
    const { local, box } = frame(x, H(x, z), z, a)
    const tan = [0x69685b, 0x7c726b, 0x675b4e, 0x858478, 0x7b645a][i % 5]
    const paint = garage ? [0x327771, 0x78635a, 0x67777d, 0xa14237, 0x73736a, 0x596567][i % 6] : 0x5e5144
    const h = 2.47 + 0.087 * Math.sin(i * 6.81)
    box(0, h / 2 - 0.61, 0, 3.46, h + 1.22, 5.73, tan)
    box(0, h - 0.084, 0, 3.51, 0.166, 5.91, 0x49453f)
    const edge = (u, v) => local(u, h + 0.066 - v * 0.016, v)
    cover(edge(-1.766, -3.065), edge(1.766, -3.065), edge(-1.766, 3.065), garage ? 0xa6a49c : 0x594e49)
    for (const v of [-2.873, 2.873]) {
      stone.face(
        [
          local(-1.724, -0.6, v),
          local(1.724, -0.6, v),
          local(1.724, h - 0.17, v),
          local(-1.724, h - 0.17, v),
        ],
        i % 4 === 0 ? 0xd8d2bf : 0xe4e0da,
        [0, 0, 0.739, 0, 0.739, 1, 0, 1],
      )
    }
    // The exposed end walls sit on stepped plinths. Keep the door thresholds
    // above the high side of each apron even on the downhill row.
    for (const side of [-1, 1]) {
      const corner = (v, y) => local(side * 1.737, y, v)
      stone.face(
        [corner(-2.865, -0.5), corner(2.865, -0.5), corner(2.865, h - 0.152), corner(-2.865, h - 0.152)],
        i % 3 === 1 ? 0xb4a795 : 0xbcb9af,
        [0, 0, 1.223, 0, 1.223, 1, 0, 1],
      )
      box(side * 1.742, -0.064, 0, 0.025, 0.43, 5.74, 0x595650)
    }
    const rise = Math.max(
      ...[-1.38, 0, 1.38].map((u) => {
        const p = local(u, 0, -2.94)
        return H(p.x, p.z) - H(x, z)
      }),
    )
    const sill = Math.max(0.068, Math.min(0.25, rise + 0.076))
    box(0, sill - 0.083, -2.942, 3.01, 0.166, 0.228, 0x87827a)
    box(0, 1.08, -2.89, 2.88, 2.176, 0.07, 0x302d28)
    for (const k of [-1, 1]) {
      const at = (u, y) => local(k * u, y, -2.931)
      const tint = k < 0 ? paint : paint - 0x070805
      metal.face(
        [at(0.014, sill), at(1.413, sill), at(1.413, 2.174), at(0.014, 2.174)],
        tint,
        [0.015, 0.007, 0.975, 0.007, 0.975, 0.998, 0.015, 0.998],
        k < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2],
      )
      if (i % 3 === 1)
        for (let j = 1; j <= 4; j++) box(k * 0.282 * j, 1.17, -2.943, 0.024, 1.8, 0.022, paint - 0x181716)
      if (i % 4 === 0 && k === 1) {
        box(0.985, 1.832, -2.964, 0.409, 0.216, 0.062, 0x343335)
        for (let j = 0; j < 5; j++) box(0.985, 1.754 + j * 0.041, -3.003, 0.378, 0.017, 0.035, tint)
      }
      for (const y of [0.31, 1.85])
        rod(local(k * 1.427, y - 0.101, -2.988), local(k * 1.427, y + 0.101, -2.988), 0.034, 0x40372c)
      box(0.712 * k, sill + 0.033, -2.957, 1.411, 0.064, 0.048, 0x53483e)
      box(1.457 * k, 1.08, -2.912, 0.067, 2.26, 0.062, 0x403d38)
      for (const y of [0.31, 1.85]) box(1.386 * k, y, -2.945, 0.137, 0.114, 0.063, 0x3f3f39)
      box(0.14 * k, 0.997, -2.94, 0.205, 0.09, 0.06, 0x4c433a)
    }
    box(0, 2.201, -2.94, 2.99, 0.079, 0.13, 0x48423a)
    box(0, 1.026, -2.965, 0.084, 0.194, 0.098, 0x635d54)
    rod(local(0, 1.012, -3.037), local(0, 0.92, -3.053), 0.024, 0x706859)
    box(0, 0.913, -3.058, 0.109, 0.098, 0.082, 0xa1967c)
    if (garage && i % 3 !== 1) {
      const u = i % 2 ? 1.14 : -1.03
      box(u, h + 0.114, 2.23, 0.362, 0.129, 0.371, 0x534d47)
      rod(local(u, h + 0.141, 2.23), local(u, h + 0.544, 2.23), 0.083, 0x504d48)
      rod(local(u, h + 0.547, 2.23), local(u, h + 0.586, 2.23), 0.145, 0x353432)
    }
    for (const v of [-2.74, 2.74]) {
      const p = local(0, 0, v)
      shade(p.x, p.z, 3.07, 0.46, 1.32, a)
    }
    const to = (v) => {
      const p = local(0, 0, v)
      return [p.x, p.z]
    }
    strip(gravel, [to(-2.8), to(-5.63)], 3.54, 0.052, 0xa79e96, 3.6)
    if (garage) {
      for (let u = -1.5; u <= 1.5; u += 0.26) box(u, h + 0.07, 0, 0.039, 0.04, 5.89, 0x787a78)
      grass(...to(3.28), 3.61, 2.63, 34)
      if (i % 3 !== 0) shrub(...to(3.55), 1.43 + random() * 1.2)
    }
  }

  // Dense stand on the steep bank above the last houses. Keep an
  // irregular gap along the crest of the cutting for grass and rock.
  for (let i = 0; i < 570; i++) {
    const z = -397 - random() * 143
    const axis = z < -467 ? -176 + (z + 467) * 0.46 : -119.6 + 0.81 * (z + 400)
    const x = axis + 5.56 + random() * 62.52
    if (roadLookup.blocked(x, z, null, 2.73) || sheds.some(([a, b]) => Math.hypot(x - a, z - b) < 5.45))
      continue
    if (i % 4 === 0 || i % 7 === 0)
      plants.trees.push([x, z, 9.9 + random() * 12, random() < 0.41 ? i % 4 : -(1 + (i % 3))])
    if (i % 3 === 1) clump(x, z, 2.6, 1.37 + random() * 2.06, 7)
    if (i % 7 === 1) rocks(x, z, 0.36 + random() ** 2 * 1.51)
    grass(x, z, 6, 4.2, 17)
  }
  for (let i = 0; i < 197; i++) {
    const z = -392 - random() * 97
    const x = (z < -467 ? -176 + (z + 467) * 0.46 : -119.6 + 0.81 * (z + 400)) + 4.5 + random() * 11.51
    if (roadLookup.blocked(x, z, null, 1.5) || sheds.some(([a, b]) => Math.hypot(x - a, z - b) < 5.4))
      continue
    if (i % 17 === 0) rocks(x, z, 0.49 + random() * 0.57)
    if (i % 4 === 0) clump(x, z, 1.91, 1.2 + random() * 0.77, 10)
    grass(x, z, 4, 5, 33)
  }
  for (const [x, z, h, kind] of [
    [94, -120, 11.4, 1],
    [97.7, -115.2, 8.7, 2],
    [98, -112.7, 9, 1],
    [105, -107, 14.2, 0],
    [115, -91.5, 10.2, 1],
    [117.6, -89.7, 13.81, 3],
    [128, -80, 11.3, 0],
    [131, -76.1, 14.8, 1],
    [135, -66, 10.8, 1],
    [131, -59, 7.6, 2],
    [125, -53, 12.4, 3],
    [121, -49, 15.7, -3],
    [113, -42, 12.5, 3],
    [105, -39.6, 9.4, 1],
    [61, -127, 11.3, 1],
    [75.2, -133.5, 11.3, 1],
    [107.1, -155, 10.5, 0],
    [139.9, -116, 11.8, 1],
    [134, -114.9, 8.76, 2],
    [82.6, -160.2, 13.4, -2],
    [128.4, -170, 9.4, 0],
    [150.9, -115, 14.1, 1],
    [-18.2, -243, 10.1, 3],
    [-27.9, -267, 9, 1],
    [-28.5, -280.7, 8.66, -3],
    [-30.8, -281, 13.41, 0],
  ]) {
    if (roadLookup.blocked(x, z, null, 0.87)) continue
    plants.trees.push([x, z, h, kind, -0.225])
    grass(x, z, 5.39, 4.22, 90)
    if (kind === 1) clump(x, z, 1.53, 1.76, 9)
  }
  for (let i = 0; i < 131; i++) {
    const u = -52 + random() * 76,
      v = random() < 0.4 ? -16.1 - 3.16 * random() : 15.66 + 2.48 * random()
    if (v > 0 && (Math.abs(u + 10) < 2.3 || Math.abs(u - 13) < 2.5)) continue
    grass(...rinkPoint(u, v), 2.04, 2.21, 20)
  }
  for (let j = 0; j < 6; j++) {
    const x = 47 + j * 2.12,
      z = -114.2 - j * 1.6
    rocks(x, z, 0.36 + random() * 0.23)
    shade(x, z, 0.88, 0.39)
    grass(x, z, 1.74, 1.33, 31)
  }
  for (const [x, z, a] of [
    [-62, -353, 0.94],
    [-126, -324, -0.61],
    [-191, -393, 0.96],
    [-181, -452, -0.65],
  ]) {
    const { local, box } = frame(x, 0, z, a)
    for (let i = 0; i < 5; i++) {
      const v = i * 1.42
      const p = local(0, 0, v)
      for (let j = 0; j < 8; j++) {
        const q = local((j - 3.5) * 0.45, 0, v)
        box((j - 3.5) * 0.45, H(q.x, q.z) - 0.065, v, 0.477, 0.25, 0.736, 0x67503b)
        shrub(q.x, q.z, 0.34 + random() * 0.25)
      }
      shade(p.x, p.z, 2.4, 0.22, 0.76, a)
    }
  }
}

// Low H-shaped kindergarten. Two long hipped roofs over the wings,
// short transverse link, with the same mapped outline as the walls.
export function nursery({ ring, y, frame, rod, tops }) {
  const roof = (a, b, width, rise) => {
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const { local, box } = frame(a[0], y, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]))
    const l = local(width * 0.68, rise, 0),
      r = local(length - width * 0.68, rise, 0)
    const corners = []
    for (const s of [-1, 1]) {
      const p = local(-0.46, 0.28, s * width),
        q = local(length + 0.46, 0.28, s * width)
      tops.face([p, q, r, l], s < 0 ? 0x5b5e60 : 0x626465)
      box(length / 2, 0.21, s * width, length + 0.92, 0.246, 0.14, 0xddd9c8)
      rod(p, l, 0.09, 0x858682)
      rod(q, r, 0.09, 0x858682)
      corners.push([p, q])
    }
    rod(l, r, 0.112, 0x999c9b)
    for (const [k, t] of [l, r].entries()) {
      tops.face([corners[0][k], corners[1][k], t], 0x606062, null, [0, 1, 2])
      box(k ? length + 0.47 : -0.47, 0.21, 0, 0.12, 0.246, width * 2, 0xe0ddd3)
    }
  }
  const mid = (i, j) => ring[i].map((v, k) => (v + ring[j][k]) * 0.5)
  roof(mid(0, 1), mid(11, 10), 7.23, 2.93)
  roof(mid(4, 5), mid(7, 6), 7.19, 2.96)
  roof(mid(2, 9), mid(3, 8), 3.97, 2.24)
  for (const i of [0, 4, 6, 10]) {
    const a = ring[i],
      b = ring[(i + 1) % 12]
    const { box } = frame(a[0], y, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]))
    box(0.3, -1.92, 0.136, 0.167, 4.08, 0.164, 0x888d89)
    box(6.43, -2.96, 0.06, 1.92, 2.62, 0.184, 0x586560)
    box(6.43, -1.46, 0.74, 3.19, 0.174, 2.1, 0x777675)
    box(6.43, -1.59, 1.77, 3.21, 0.19, 0.132, 0xe6d8bd)
    for (const k of [-1, 1]) box(6.43 + 1.26 * k, -2.83, 1.44, 0.096, 2.71, 0.096, 0x466657)
  }
}
