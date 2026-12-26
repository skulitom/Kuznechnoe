import { openBin } from './openBin.js'
import * as T from 'three'
import { photoPlane, panels } from './projection.js'
import { ticketOffice, platformWall } from './ticketOffice.js'
import { hallWing } from './hallWing.js'
import { hallSquare } from './hallSquare.js'
import { graniteBust } from './graniteBust.js'
import { club, depot, stationPaving, stationTreads } from './plazas.js'
import { paving } from './paving.js'

function courtyard(batch, local, H) {
  return (u0, w0, u1, w1, color = 0xc3bdb2, dy = 0.103) => {
    const quad = [
      [u0, w0],
      [u0, w1],
      [u1, w1],
      [u1, w0],
    ].map(([u, w]) => {
      const p = local(u, 0, w)
      return [p.x, p.z, u / 5.2, w / 5.2]
    })
    paving(batch, quad, dy, new T.Color(color), H)
  }
}

// The asymmetric glazed entrance and the shorter rear wing at Yubileynaya 8B.
// Coordinates run from left to right across the front, then towards the road.
export function houseOfCulture(site) {
  const { frame, scene, H, assets, rod } = site
  const { box, local } = frame(club.x, club.floor, club.z, club.angle)
  const wall = panels(scene, assets.town)
  const width = club.width
  const brick = 0xc2a98f,
    cap = 0x736a62,
    base = 0x978579
  // The bodies stand a few centimetres behind the tiled skins that hallWing.js lays around them.
  box(width / 2, 4.43, -4.98, width - 0.1, 12.68, 9.68, brick)
  box(8.04, 4.24, -24.485, 15.96, 12.31, 29.52, brick)
  box(20.2575, 2.44, -24.485, 8.455, 8.92, 29.52, 0xcbb29b)
  for (const [u, w, L, D, y] of [
    [width / 2, -4.93, width, 9.85, 10.83],
    [8.03, -24.52, 16.06, 29.54, 10.4],
    [20.3, -24.52, 8.47, 29.54, 6.96],
  ]) {
    box(u, y, w, L + 0.16, 0.24, D + 0.16, cap)
    box(u, y + 0.13, w, L + 0.24, 0.045, D + 0.24, 0x857e77)
    site.roof?.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => local(u + i * L / 2, y + 0.153, w + j * D / 2)))
    for (const side of [-1, 1]) box(u + side * L * 0.5, y + 0.17, w, 0.15, 0.29, D + 0.17, 0xa3a19d)
  }
  // Divide the photograph at the jambs so glass is recessed behind the brick,
  // and leave the pedestal and steps to the separate geometry below.
  const rect = photoPlane([28, 46], [929, 62], [937, 439], [27, 448])
  const X = (t) => t * width,
    Y = (t) => (1 - t) * 10.7
  const panel = (l, t, r, b, z, from = l, to = r) => {
    wall.add(
      (u, v) => local(X(l + (r - l) * u), Y(t + (b - t) * v), z),
      (u, v) => rect(from + (to - from) * u, t + (b - t) * v),
      6,
      4,
    )
  }
  panel(0, 0, 1, 0.164, 0)
  panel(0, 0.164, 0.05, 1, 0)
  panel(0.733, 0.164, 1, 1, 0)
  panel(0.05, 0.164, 0.733, 0.628, -0.11)
  panel(0.05, 0.628, 0.628, 0.94, -0.11)
  panel(0.05, 0.94, 0.457, 1, -0.11)
  panel(0.457, 0.94, 0.49, 1, -0.11, 0.408, 0.441)
  panel(0.49, 0.94, 0.618, 1, -0.11)
  panel(0.618, 0.94, 0.628, 1, -0.11, 0.59, 0.6)
  // Repeat an adjacent display bay under the portion occluded by the bust.
  panel(0.628, 0.628, 0.717, 1, -0.11, 0.532, 0.618)
  panel(0.717, 0.628, 0.733, 1, -0.11, 0.72, 0.736)
  box(width / 2, -0.82, -0.04, width - 0.03, 1.63, 0.23, base)
  clubFront({ box, local, rod, roof: site.roof }, wall)
  // Tile the photographed brickwork over the returns at real brick scale.
  function returnWall(x, depth, length, y) {
    for (let w = 0; w < length; w += 5.5)
      for (let bottom = -1.4; bottom < y; bottom += 3.5) {
        const h = Math.min(y - bottom, 3.5),
          l = Math.min(5.5, length - w)
        wall.add(
          (u, v) => local(x, bottom + h * (1 - v), -depth - w - u * l),
          (u, v) => [721 + (u * 198 * l) / 5.5, 90 + (v * 113 * h) / 3.5],
        )
      }
  }
  returnWall(-0.012, 0.02, 39.26, 10.71)
  returnWall(16.075, 9.87, 29.42, 10.36)
  hallWing(site, wall, courtyard(site.asphalt, local, H))
  for (const u of [0.04, width - 0.05]) rod(local(u, -1, 0.09), local(u, 10.68, 0.09), 0.067, 0x817d72)
  wall.finish()
  hallSquare(site)
  graniteBust(site)
}

// Follow the nine bays and the three pairs of doors in town.jpg. The
// joinery is in front of the photograph so the notices stay on the glass.
export function clubFront({ box, local, rod, roof }, wall) {
  const timber = 0x473e36, steel = 0x48515b
  const left = 1.21, bay = 1.82, centre = left + 4.5 * bay
  box(1.085, 4.46, 0.018, 0.26, 8.92, 0.41, 0xa29180)
  box(17.8, 4.46, 0.018, 0.44, 8.92, 0.41, 0xa29180)
  box(centre, 8.77, -0.016, 9 * bay, 0.35, 0.24, 0x897c6e)
  box(centre, 9.015, 0.08, 17.22, 0.19, 0.35, 0x968a80)
  box(centre, 9.15, 0.125, 17.22, 0.07, 0.43, 0x737b83)
  for (let k = 0; k <= 9; k++) {
    const bottom = k >= 3 && k <= 6 ? 2.78 : 0.31
    box(left + k * bay, (8.61 + bottom) / 2, -0.041, 0.057, 8.61 - bottom, 0.145, timber)
  }
  for (const h of [6.96, 5.28, 3.58]) box(centre, h, -0.045, 9 * bay, 0.059, 0.134, 0x605048)
  for (const side of [-1, 1]) {
    const u = centre + side * 3 * bay
    box(u, 1.91, -0.041, 3 * bay, 0.068, 0.156, timber)
    box(u, 0.17, -0.021, 3 * bay, 0.32, 0.203, 0x968a80)
    box(u, 0.338, 0.048, 3 * bay, 0.052, 0.342, 0xb5ac9d)
  }
  wall.add(
    (u, v) => local(6.85 + 6.08 * u, 6.94 - v * 1.59, 0.067 + 0.036 * Math.sin(Math.PI * u)),
    (u, v) => [292 + 226 * u, 189 + 58 * v + u],
    12,
    2,
  )

  // Narrow steel stiles and inset lower panels. Pair the pulls at the
  // meeting edges, with both ends returned to the metal beneath the glass.
  const leaf = bay / 2
  for (let k = 0; k <= 6; k++) {
    const u = centre + (k - 3) * leaf
    box(u, 1.26, -0.024, 0.064, 2.52, 0.176, 0x393f45)
    if (k === 6) continue
    const x = u + leaf / 2
    box(x, 0.561, -0.067, leaf - 0.069, 1.084, 0.098, steel)
    box(x, 0.573, -0.02, leaf - 0.177, 0.829, 0.031, 0x535b64)
    box(x, 1.102, -0.034, leaf - 0.066, 0.052, 0.158, 0x5f676f)
    const pull = u + (k % 2 ? 0.106 : leaf - 0.106)
    box(pull, 1.08, -0.033, 0.076, 0.456, 0.177, 0x373c41)
    rod(local(pull, 0.895, 0.104), local(pull, 1.268, 0.104), 0.017, 0xb2afa3)
    for (const h of [0.913, 1.25])
      rod(local(pull, h, -0.116), local(pull, h, 0.104), 0.014, 0x86867e)
  }
  box(centre, 2.415, -0.036, 3 * bay, 0.107, 0.163, steel)
  box(centre, 2.624, -0.008, 3 * bay + 0.13, 0.323, 0.228, 0x3a3837)
  box(centre, 0.021, 0.058, 3 * bay, 0.043, 0.34, 0x837d71)

  // Keep the walkable roof in place. Six dark fittings sit between its ribs.
  box(9.63, 2.87, 0.92, 6.2, 0.18, 2.22, 0xaaa29b)
  roof.awning(local, 9.63, 2.96, 0.92, 6.2, 2.22)
  box(9.63, 2.96, 1.98, 6.3, 0.088, 0.16, 0xa3a09c)
  for (let i = 0; i < 7; i++) {
    const u = 6.63 + i
    box(u, 2.761, 0.938, 0.087, 0.086, 2.079, 0x635855)
    if (i === 6) continue
    box(u + 0.5, 2.75, 1.12, 0.234, 0.078, 0.312, 0x363330)
    box(u + 0.5, 2.71, 1.12, 0.15, 0.017, 0.231, 0x9b9582)
  }
}

// The station forecourt is an older continuous surface. Its cracks,
// damp marks and joint against the foundation use metres in the depot frame.
function stationForecourt(batch, scene, assets, season) {
  const pad = batch.finish(scene, assets.asphalt_02)
  pad.material.onBeforeCompile = (shader) => {
    shader.uniforms.weather = season
    shader.uniforms.moss = { value: assets.concrete_moss }
    shader.fragmentShader =
      'uniform vec3 weather; uniform sampler2D moss;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p = vMapUv * 5.2;
      vec2 d = max(abs(p)-vec2(5.51,4.06),0.);
      float border = 1.-smoothstep(.08,.8,length(d));
      float wet = texture2D(moss,p/6.7).g;
      float grit = texture2D(map,p/2.43).g;
      vec2 st = (p+vec2(wet-.32,grit*.07))/10.6;
      float fissures = texture2D(map,st).g;
      float seams = texture2D(map,st.yx*.81+.37).r;
      float wear = clamp(1.02*fissures + .64*grit + .62*seams + .77*wet, .16, 1.15);
      vec3 paving = vec3(.97,.98,.962) * wear * (.68+.88*wet);
      paving = mix(paving,vec3(.11,.14,.064)*wear,border*clamp(1.22-1.52*wet,0.,1.));
      diffuseColor.rgb *= mix(paving,vec3(1.29,1.52,1.77)*(.66+.56*grit),weather.z*.99);
      `,
      )
  }
}

// The platform elevation is almost level here. The four corners come from
// the station footprint, with the long axis running parallel to the rails.
export function stationBuilding({ roof: walkable, frame, scene, H, assets, rod, cable, apron, season, plants, petals, surface }) {
  const { local, box } = frame(depot.x, H(depot.x, depot.z), depot.z, depot.angle)
  const photo = panels(scene, assets.station)
  const tiled = panels(scene, assets.station)
  const front = photoPlane([124, 289], [581, 227], [583, 475], [124, 451])
  const end = photoPlane([590, 222], [812, 297], [815, 453], [590, 476])
  const slate = photoPlane([332, 220], [511, 188], [512, 211], [333, 239])
  const timber = 0x885322,
    edge = 0x642e1f,
    paint = 0xcdc8ad,
    iron = 0x56534a
  let updateOffice
  box(0, 2.23, -3.925, 10.9, 4.35, 0.1, timber)
  for (const side of [-1, 1]) box(side * 5.395, 2.23, 0, 0.11, 4.35, 7.98, timber)
  box(0, 0.215, 0, 11.04, 0.37, 8.12, 0x665d50)
  const pave = courtyard(apron, local, H)
  for (const slab of stationPaving) pave(...slab, 0xbcb2a1, 0.114)
  stationForecourt(apron, scene, assets, season)
  for (const { u, w, width, depth, h } of stationTreads) {
    box(u, h / 2 - 0.015, w, width, h - 0.03, depth, 0xc7bdab)
    box(u, h - 0.021, w, width + 0.02, 0.042, depth + 0.019, 0xe0dac9)
  }
  for (const side of [-1, 1]) {
    // The front faces the tracks. Retain the original siding on both sides.
    if (side === 1) platformWall(photo, front, local, box)
    else photo.add((u, v) => local(side * (u * 11 - 5.5), 4.64 - v * 4.34, 4.02 * side), front, 30, 9)
    // The original canopy projects across the wall in the photograph.
    // Fill the part behind the physical canopy with adjacent timber siding.
    const boards = photoPlane([331, 264], [518, 241], [520, 266], [330, 287])
    photo.add((u, v) => local(side * (5.74 * u - 5.5), 4.637 - 0.88 * v, side * 4.028), boards, 8, 3)
    photo.add((u, v) => local(side * 5.5, 4.64 - v * 4.34, (4 - u * 8) * side), end, 20, 9)
    // Vertical boards and the three attic windows continue over the gable.
    photo.add(
      (u, v) => local(side * 5.505, 4.63 + v * 2.05, (4.03 - 8.06 * u) * (1 - v) * side),
      (u, v) => end(0.5 + (u - 0.5) * (1 - v), -v * 0.409),
      20,
      8,
    )
    box(0, 4.63, side * 4.23, 11.9, 0.18, 0.51, 0xbab399)
    box(0, 4.53, side * 4.23, 11.58, 0.058, 0.43, 0x51463f)
    for (const u of [-5.5, 5.5]) {
      box(u, 0.32, 4 * side, 0.14, 0.29, 0.145, 0x584540)
      box(u, 2.46, 4 * side, 0.11, 4.2, 0.14, edge)
    }
    if (side < 0) box(0, 1.7, side * 4.053, 11, 0.056, 0.098, edge)
    else box(2.36, 1.7, 4.053, 6.23, 0.056, 0.098, edge)
    for (let i = 0; i < 73; i++) {
      if (side === 1 ? i <= 30 : i >= 8 && i <= 28) continue
      box((-5.4 + i * 0.15) * side, 1.03, 4.029 * side, 0.012, 1.26, 0.026, 0x6e461e)
    }
    for (const x of [1.65, 3.93]) {
      for (const k of [-1, 1]) box((x + k * 0.663) * side, 2.61, 4.055 * side, 0.07, 1.97, 0.078, edge)
      box(x * side, 3.618, 4.069 * side, 1.45, 0.094, 0.14, edge)
      box(x * side, 1.691, 4.087 * side, 1.45, 0.066, 0.22, 0x7e5234)
      box(x * side, 2.605, 4.046 * side, 0.045, 1.76, 0.044, paint)
    }
    // Metal awnings slope out above the doors, with timber braces at the ends.
    function awning(origin, angle, span, depth, leftOffset = 0) {
      const pt = local(...origin)
      const { box, local: at } = frame(pt.x, pt.y, pt.z, angle)
      const fall = 0.46
      for (let j = 0; j < 15; j++) {
        const t = (j + 0.5) / 15
        box(0, 3.94 - fall * t, depth * t, span, 0.079, depth / 15 + 0.028, iron)
      }
      for (let i = 0; i <= 16; i++) {
        const u = (i / 16 - 0.5) * span
        rod(at(u, 3.98, 0), at(u, 3.98 - fall, depth), 0.016, 0x81766a)
      }
      box(0, 3.45, depth, span + 0.08, 0.17, 0.12, edge)
      for (const k of [-1, 1]) {
        const u = k * (span * 0.5 - 0.37) - (k < 0 ? leftOffset : 0)
        box(u, 3.44, depth * 0.48, 0.13, 0.16, depth, edge)
        rod(at(u, 2.52, 0.09), at(u, 3.46, depth * 0.82), 0.066, 0x766044)
        box(u, 3.11, 0.065, 0.113, 1.21, 0.133, edge)
        for (const h of [2.57, 3.43]) rod(at(u, h, 0.127), at(u, h, 0.154), 0.025, iron)
      }
    }
    const rot = depot.angle + (side < 0 ? Math.PI : 0)
    awning([-2.79 * side, 0, 4.06 * side], rot, 5.13, 1.87, side === 1 ? 0.24 : 0)
    awning([5.52 * side, 0, 0.38 * side], rot - Math.PI * 0.5, 3.68, 1.61)
    // Wall and door relief covers the handrail baked into the rectified
    // siding behind the actual steps. The rear porch is inferred.
    const frontX = -2.97 * side
    if (side < 0) box(frontX, 1.19, 4.094 * side, 3.96, 1.09, 0.07, 0x76411f)
    // Recessed entrance on the short side. Bring the threshold forward
    // to the landing so there is no strip of exposed plinth at the door.
    box(5.6 * side, 0.582, 0.13 * side, 0.36, 0.204, 2.3, 0x6c4e36)
    box(5.536 * side, 1.839, 0.13 * side, 0.072, 2.34, 1.91, 0x391f16)
    for (const k of [-1, 1]) {
      const w = (0.13 + k * 0.44) * side
      for (const h of [1.56, 1.78])
        rod(
          local(5.65 * side, h, w - k * side * 0.32),
          local(5.696 * side, h, w - k * side * 0.32),
          0.014,
          0x887d6a,
        )
      box(5.61 * side, 1.808, w, 0.082, 2.21, 0.85, 0x572e20)
      for (let j = -3; j < 4; j++) box(5.656 * side, 1.808, w + j * 0.116, 0.009, 2.14, 0.01, 0x462311)
      rod(
        local(5.696 * side, 1.56, w - k * side * 0.32),
        local(5.696 * side, 1.78, w - k * side * 0.32),
        0.017,
        0xada484,
      )
    }
    if (side === 1) updateOffice = ticketOffice({ scene, surface, local, box, rod, plants, petals })
    else {
      for (let i = -13; i <= 13; i++) box(frontX + i * 0.14, 1.19, 4.132 * side, 0.011, 1.09, 0.014, 0x572913)
      box(frontX, 1.84, 4.14 * side, 1.91, 2.36, 0.112, 0x3f241a)
      for (const k of [-1, 1]) {
        const u = frontX + k * 0.438
        box(u, 1.79, 4.21 * side, 0.846, 2.19, 0.073, 0x652f1c)
        box(u, 1.2, 4.253 * side, 0.643, 0.76, 0.023, 0x4e281d)
        box(u, 2.28, 4.253 * side, 0.643, 0.94, 0.023, 0x44271e)
        const a = u - k * 0.314
        rod(local(a, 1.54, 4.296 * side), local(a, 1.84, 4.296 * side), 0.019, 0xb7af8e)
        for (const h of [1.54, 1.84])
          rod(local(a, h, 4.245 * side), local(a, h, 4.296 * side), 0.019, 0x967a59)
        box(frontX + k * 0.981, 1.83, 4.21 * side, 0.087, 2.37, 0.133, edge)
        box(6.5 * side, 0.32, k * 1.495 + 0.13 * side, 2.04, 0.64, 0.145, 0xd1cdbc)
      }
      box(frontX, 3.03, 4.215 * side, 2.16, 0.105, 0.17, edge)
      box(frontX, 0.683, 4.27 * side, 1.97, 0.06, 0.29, 0x7b6655)
      box(frontX + 0.423 * side, 2.261, 4.272 * side, 0.463, 0.319, 0.024, 0xc8be98)
      for (let i = 0; i < 6; i++)
        box(
          frontX + 0.423 * side,
          2.367 - i * 0.041,
          4.286 * side,
          i % 3 === 0 ? 0.205 : 0.373,
          0.009,
          0.006,
          0x64593f,
        )
    }
    // A dark green metal bin tucked against the return, beside the steps.
    openBin(box, -4.99 * side, 5.79 * side, 0.34, 0.354, 0.116, 0.684, 0x314531, { rim: 0x536048, edge: 0.058 })
    // Low weeds and shadow under the timber skirt.
    box(2.23 * side, 0.199, 4.076 * side, 6.29, 0.136, 0.084, 0x3d362a)
    for (let i = 0; i < 138; i++) {
      const u = ((i / 137) * 6.17 - 0.87) * side
      if (Math.cos(i * 0.18) + Math.sin(i * 0.4) < -0.45) continue
      const p = local(u, 0.094, (4.15 + 0.097 * Math.sin(i * 2.7)) * side)
      plants.grass.push(p.x, p.y, p.z, 0.145 + 0.098 * Math.cos(i * 1.39))
    }
    cable(local(5.56 * side, 4.51, 2.53 * side), local(5.56 * side, 4.17, -2.27 * side), 0x312823)
    rod(local(5.56 * side, 4.51, 2.53 * side), local(5.56 * side, 6.12, 0.22 * side), 0.019, 0x413832)
    for (const sign of side === 1 ? [1] : [-1, 1]) {
      const u = (-2.97 + sign * 1.79) * side
      for (const [w, y] of [
        [4.28, 0.68],
        [5.28, 0.68],
        [6.19, 0.27],
      ])
        rod(local(u, y, w * side), local(u, y + 1.01, w * side), 0.026, 0x44523d)
      rod(local(u, 1.69, 4.28 * side), local(u, 1.69, 5.28 * side), 0.034, 0x495742)
      rod(local(u, 1.69, 5.28 * side), local(u, 1.28, 6.19 * side), 0.034, 0x495742)
    }
    walkable?.face([local(-5.92, 6.89, 0), local(5.92, 6.89, 0), local(5.92, 4.72, 4.58 * side), local(-5.92, 4.72, 4.58 * side)])
    // The tiled roof projects beyond the gable. Tile courses are sourced
    // only from the unobstructed middle part of the photograph.
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++) {
        tiled.add(
          (s, t) =>
            local(-5.92 + ((i + s) * 11.84) / 3, 6.89 - ((j + t) * 2.17) / 7, (((j + t) * 4.58) / 7) * side),
          slate,
          5,
          3,
        )
      }
    for (const k of [-1, 1]) {
      rod(local(5.875 * k, 6.87, 0), local(5.875 * k, 4.65, 4.6 * side), 0.105, 0x766d5f)
      rod(local(5.875 * k, 6.76, 0), local(5.875 * k, 4.54, 4.6 * side), 0.082, 0xa39a8c)
    }
    const x = side * 1.37
    for (let j = 0; j < 7; j++) {
      box(
        x,
        6.71 + j * 0.129,
        side * 0.24,
        0.59,
        0.119,
        0.61,
        side > 0 ? 0xab9e87 : j % 2 ? 0x7a3925 : 0x995a3d,
      )
    }
    box(x, 7.57, side * 0.24, 0.69, 0.093, 0.72, 0x574b3e)
  }
  rod(local(-5.96, 6.89, 0), local(5.96, 6.89, 0), 0.075, 0x675646)
  photo.finish()
  const roof = tiled.finish()
  roof.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.95);',
      )
  }
  return updateOffice
}
