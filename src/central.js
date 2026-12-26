import * as T from 'three'
import { paving } from './paving.js'
import { sheds, lockers, rinkPoint, gymPoint, gymAngle, bars } from './centralPlan.js'
import { byMiddleStreet } from './tsentralnayaHomesPlan.js'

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
    // The core shows only where the ground drops away below the walls.
    box(0, h / 2 - 0.61, 0, 3.34, h + 1.22, 5.61, tan)
    box(0, h - 0.084, 0, 3.51, 0.166, 5.91, 0x49453f)
    const edge = (u, v) => local(u, h + 0.066 - v * 0.016, v)
    cover(edge(-1.766, -3.065), edge(1.766, -3.065), edge(-1.766, 3.065), garage ? 0xa6a49c : 0x594e49)
    for (const v of [-2.873, 2.873]) {
      stone.face(
        [
          local(-1.737, -0.6, v),
          local(1.737, -0.6, v),
          local(1.737, h - 0.17, v),
          local(-1.737, h - 0.17, v),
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
        [corner(-2.873, -0.5), corner(2.873, -0.5), corner(2.873, h - 0.152), corner(-2.873, h - 0.152)],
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
    box(0, 1.08, -2.87, 2.88, 2.176, 0.07, 0x302d28)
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
    if (i % 4 === 0 || i % 7 === 0) {
      const tree = [x, z, 9.9 + random() * 12, random() < 0.41 ? i % 4 : -(1 + (i % 3))]
      if (!byMiddleStreet(x, z)) plants.trees.push(tree)
    }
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

// The long wall at 6А drops almost three metres towards its north end.
// Keep window heads level. Let each entry descend to its own landing.
export function nurseryWall({
  index, L, angle, base, bottom, eaves, levels,
  local, box, face, image, windowFrame, porchLight, at, shadow, terrace, bricks, concrete, steps, rod, tops,
}) {
  const west = levels === 1
  const gable = west && [0, 4, 6, 10].includes(index)
  const bays = gable ? 3 : Math.round(L / 3.55)
  const span = L / bays
  const paint = west ? 0x477369 : 0x42677a
  const skirt = 0.31
  const repeat = L / 5.08, v = (eaves - skirt) / 1.19
  const blocks = Math.round(L / 3.1), rows = (bottom - skirt) / 1.36
  concrete.face(face(0, L, bottom, skirt), west ? 0x8d867b : 0x858789,
    [0, rows, blocks, rows, blocks, 0, 0, 0])
  bricks.face(face(0, L, skirt, eaves), west ? 0xffe2b5 : 0xfff8e1, [0, 0, repeat, 0, repeat, v, 0, v])
  box(L / 2, eaves + .08, .018, L, .33, .13, 0xd8d5c6)
  box(L / 2, eaves + .21, .047, L + .1, .077, .27, 0x52595a)
  if (!west) box(L / 2, 3.63, .028, L, .13, .103, 0xc1bca8)

  function entry(u) {
    const landing = 1.42, tread = .31, width = 2.56
    const rise = Math.max(.28, Math.min(1.02, .43 - at(u, landing)))
    const count = Math.round(rise / .15)
    const depth = landing + (count - 1) * tread
    const step = rise / count
    const low = at(u, depth) + .052
    const y = low + rise
    terrace(u, depth, width + .22, .94)
    for (let j = 0; j < count; j++) {
      const run = j ? tread : landing
      const w = landing + j * tread - run / 2
      const top = y - j * step
      box(u, (top + bottom) / 2, w, width, top - bottom, run, 0x938e84)
      box(u, top - .038, w + run / 2 - .045, width + .046, .071, .137, 0xc9c4b8)
      steps.add(local(u, 0, w), angle, width, run + .001, base + top)
    }

    // Paired glazed leaves, enamel plaque and a painted steel hood.
    const canopy = y + 2.62
    shadow(u, canopy, 3.43, 1.56)
    porchLight(u, canopy - .206)
    box(u, y + 1.22, .071, 2.04, 2.44, .16, paint)
    image(30, u, y + .014, 1.88, 2.32, .162)
    // Hardware follows the painted joinery in fittingsPaint tile 30.
    // Use the same crop as the classroom windows. Profiles are estimates.
    const doorX = px => u + (px - 128) / (256 * .95) * 1.88
    const doorY = py => y + .014 + (.5 + (96 - py) / (192 * .93)) * 2.32
    const trim = 0xd7d5ca
    box(u, y + .023, .131, 1.965, .046, .295, 0x817d73)
    box(u, doorY(96), .175, .031, doorY(10) - doorY(182), .055, 0x433e37)
    for (const left of [11, 130]) {
      const x = doorX(left + 57.5), edge = doorX(left === 11 ? 14 : 242)
      for (const h of [11, 128, 178]) box(x, doorY(h), .167, .881, .046, .062, trim)
      for (const h of [31, 160]) rod(local(edge, doorY(h) - .074, .183), local(edge, doorY(h) + .074, .183), .017, 0x969284)
    }
    box(u + 1.32, y + 1.64, .049, .54, .408, .108, 0x474f49)
    image(west ? 29 : 28, u + 1.32, y + 1.45, .51, .38, .114)
    box(u, canopy - .076, .94, 3.06, .14, 1.94, 0xe1dcc7)
    box(u, canopy, .94, 3.15, .095, 2.04, paint)
    tops.roof.awning(local, u, canopy + .048, .94, 3.15, 2.04)
    box(u, canopy - .087, 1.949, 3.15, .093, .044, paint)
    for (const s of [-1, 1]) {
      const pull = doorX(128 + s * 7)
      box(pull, y + 1.09, .245, .028, .358, .047, 0xc4bda6)
      for (const h of [.94, 1.24]) box(pull, y + h, .209, .032, .035, .095, 0x5a574f)
      const x = u + s * 1.19
      box(x, canopy - .148, .982, .072, .061, 1.862, paint)
      box(x, y + 1.88, .052, .119, .226, .112, paint)
      rod(local(x, y + 1.86, .075), local(x, canopy - .14, 1.43), .035, paint)
      for (const h of [.56, .91]) {
        rod(local(x, y + h, .022), local(x, y + h, landing), .027, paint)
        rod(local(x, y + h, landing), local(x, low + step + h, depth), .027, paint)
      }
      // Pickets rise from the level treads to a continuously sloping rail.
      // The post at the turn is still on the landing.
      function upright(w, foot, rail, post) {
        const thick = post ? .046 : .024
        box(x, (foot + rail) / 2, w, thick, rail - foot, thick, paint)
        if (post) box(x, foot + .027, w, .092, .059, .092, 0x686965)
      }
      for (let k = 0; k <= 6; k++)
        upright(.24 + (landing - .3) * k / 6, y, y + .91, k === 0 || k === 6)
      for (let j = 1; j < count; j++) {
        for (const offset of [.24, .76]) {
          const t = j - 1 + offset
          upright(landing + t * tread, y - j * step, y + .91 - t * step, j === count - 1 && offset > .5)
        }
      }
    }
  }

  for (let j = 0; j < bays; j++) {
    const u = (j + .5) * span
    const door = west ? gable && j === 1 :
      (index === 0 && (j === 6 || j === 11)) || (index === 5 && j === 3)
    const w = Math.min(2.56, span * .74)
    if (door) entry(u)
    else if (at(u, .2) < -.64) {
      // Grilles in the exposed plinth, never behind the approach steps.
      image(31, u, -.424, 1.11, .5, .055)
      box(u, -.445, .094, 1.18, .055, .205, 0xaaa699)
    }
    for (let level = door ? 1 : 0; level < levels; level++) {
      const sill = (west ? 1.14 : .98) + level * 3.32
      const h = west ? 2.34 : 2.16
      const variant = (index * 3 + j * 5 + level * 3) % 8
      image(8 + variant, u, sill, w, h, .073)
      windowFrame(u, sill, w, h, 0xd9d2bc)
      box(u, sill - .045, .118, w + .16, .089, .275, 0xe7e5db)
      shadow(u, sill, w + .36, .32)
      // The three lights in tiles 8–15 split at x=94 and x=162. Only
      // tiles 10 and 14 have a transom, centred on row 67.
      const pane = w / (256 * .95), row = h / (192 * .93)
      for (const s of [-1, 1])
        box(u + s * 34 * pane, sill + h / 2, .096, 5.6 * pane, 140 * row, .055, 0xd9d6c9)
      if (variant % 4 === 2)
        box(u, sill + h / 2 + 29 * row, .105, 211 * pane, 5.6 * row, .058, 0xe5e3da)
    }
  }

  // Folded drain shoes at grade, with collars below the eaves.
  if (L > 16 || gable) for (const u of [.24, L - .24]) {
    const low = at(u, .32) + .34
    rod(local(u, low, .14), local(u, eaves + .18, .14), .069, 0x8f9695)
    rod(local(u, low, .14), local(u, low - .16, .4), .073, 0x777e7c)
    for (let y = eaves - .28; y > low; y -= 2.83)
      box(u, y, .124, .163, .048, .207, 0x565d58)
  }
}

export function nurseryRoof({ ring, levels, y, frame, rod, tops }) {
  tops.face(
    ring.map(([x, z]) => [x, y + .23, z]),
    0x757976, null,
    T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []).flat(),
  )
  if (levels === 2) {
    const [x, z] = ring[0]
    const angle = Math.atan2(ring[1][1] - z, ring[1][0] - x)
    const { box } = frame(x, y, z, angle)
    for (const u of [5, 17, 31, 44]) {
      box(u, .85, -4.1, 1.3, 1.6, .9, 0xcac0a9)
      box(u, 1.7, -4.1, 1.55, .2, 1.15, 0x575a55)
    }
    return
  }
  // Low H-shaped kindergarten. Two hipped wings and a transverse link.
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
}
