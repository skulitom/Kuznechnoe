import * as T from 'three'
import { paving } from './paving.js'

// The yard boundary, driveway, building outline and incoming line nodes
// are mapped. Building finishes, bay spacing, height and outdoor plant
// are an interpretation. No interior survey is available.
export function substation({ data, H, scene, frame, rod, cable, Batch, assets, season, gravel }) {
  const boundary = data.areas.find(
    ([k, p]) => k === 12 && p.some(([x, z]) => Math.hypot(x - 374.6, z + 114.5) < 0.5),
  )?.[1]
  if (!boundary) return
  const cement = new Batch()
  const lettering = new Batch()
  const panelUV = []
  // Painted triangular warning plaque. Draw it as flat ink on the plate.
  function warning(local, x) {
    const shape = (points, depth, color, indices = [0, 1, 2]) =>
      lettering.face(
        points.map(([u, y]) => local(x + u, 1.363 + y, depth)),
        color,
        null,
        indices,
      )
    for (const [r, d, c] of [
      [0.205, 0.129, 0x231f18],
      [0.173, 0.133, 0xf3c02d],
    ])
      shape(
        [
          [-r, -r * 0.64],
          [r, -r * 0.64],
          [0, r * 1.09],
        ],
        d,
        c,
      )
    shape(
      [
        [0.031, 0.121],
        [-0.065, -0.006],
        [0.001, 0.009],
        [-0.026, -0.091],
        [0.073, 0.044],
        [0.005, 0.027],
      ],
      0.137,
      0x201d17,
      [0, 1, 2, 0, 2, 5, 5, 2, 3, 5, 3, 4],
    )
    shape(
      [
        [-0.029, -0.095],
        [-0.029, -0.042],
        [0.022, -0.076],
      ],
      0.138,
      0x201d17,
    )
  }
  let seed = 780
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const hues = [0xafa997, 0xbab3a4, 0xa3a49a, 0xbeb7a6, 0xb7b1a1]
  function concretePanel(local, u0, u1, low, high, w, colour) {
    const a = random() * 2,
      b = random()
    panelUV.push(0, 0, 1, 0, 1, 1, 0, 1)
    cement.face([local(u0, low, w), local(u1, low, w), local(u1, high, w), local(u0, high, w)], colour, [
      a,
      b,
      a + (u1 - u0) / 3,
      b,
      a + (u1 - u0) / 3,
      b + (high - low) / 3,
      a,
      b + (high - low) / 3,
    ])
  }
  for (let i = 0; i < boundary.length; i++) {
    const [x, z] = boundary[i],
      [X, Z] = boundary[(i + 1) % boundary.length]
    const dx = X - x,
      dz = Z - z,
      len = Math.hypot(dx, dz),
      ang = Math.atan2(dz, dx)
    const n = Math.ceil(len / 3.08),
      width = len / n
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        a = x + dx * t,
        b = z + dz * t
      if (b < -112 && a > 436 && a < 486.4) continue
      const { box, local } = frame(a, H(a, b), b, ang)
      const u = width * 0.5
      const gate = a < 381 && b < -113
      box(u, 1.02, 0, 0.24, 2.86, 0.29, gate ? 0x505b53 : 0x979889)
      if (gate) {
        box(0, 1.03, 0, width, 2.11, 0.073, 0x50635d)
        for (let k = -u; k < u; k += 0.165) box(k, 1.03, 0.042, 0.039, 2.07, 0.035, 0x647570)
        for (const h of [0.14, 1.91]) box(0, h, 0.066, width, 0.096, 0.058, 0x344342)
        continue
      }
      box(0, 0.25, 0, width, 1.3, 0.17, 0x766e5f)
      const colour = hues[Math.floor(random() * hues.length)]
      for (const side of [-1, 1]) {
        concretePanel(local, -u, u, 0.17, 2.08, side * 0.087, colour)
        if (b < -107) {
          for (const h of [0.34, 1.9]) box(0, h, 0.103 * side, width, 0.085, 0.057, 0x9f9c90)
        }
      }
      box(0, 2.1, 0, width, 0.1, 0.216, 0xbab5a4)
      box(u, 2.43, 0, 0.3, 0.076, 0.34, 0xbdbdaf)
      if (b < -106 && j % 2) {
        const s = (2 * random() - 1) * 0.66
        box(s, 1.404, 0.102, 0.491, 0.446, 0.033, 0xd8cdae)
        warning(local, s)
        for (const u of [-0.217, 0.217])
          for (const h of [1.21, 1.595]) box(s + u, h, 0.125, 0.018, 0.018, 0.012, 0x554531)
      }
    }
  }
  // Fit each bay sill to the lane. A single floor plane makes doors float
  // over the downhill end where the road steps down to the pond.
  const garage = data.buildings.find(([ref]) => ref === 2307005)
  if (garage) {
    const roof = Math.max(...garage[1].map((p) => H(...p))) + 4.45
    for (let i = -3; i <= 3; i++) {
      const x = 461.36 + i * 7.08,
        z = -116.866 - i * 0.02832
      const low = Math.min(H(x - 2.17, z), H(x + 2.17, z), H(x, z))
      const y = Math.min(roof - 0.32, H(x, z) + 3.83)
      const { box, local } = frame(x, y, z, -0.004)
      const shade = [0x495c56, 0x596865, 0x65736d, 0x5c6869, 0x596964, 0x656e65, 0x646b67][i + 3]
      const sill = Math.min(low, H(x - 3.54, z), H(x + 3.54, z))
      concretePanel(local, -3.54, 3.54, sill - y - 0.28, roof - y - 0.15, -0.032, 0xc3b69c)
      box(0, sill - y - 0.041, -0.055, 7.08, 0.56, 0.129, 0x6e6657)
      box(0, roof - y - 0.176, -0.076, 7.08, 0.143, 0.31, 0x68635b)
      box(0, (low - y) * 0.5 - 0.19, -0.061, 4.41, y - low + 0.35, 0.14, 0x232c29)
      const h = y - low + 0.16
      for (const side of [-1, 1]) {
        box(side * 1.065, -h * 0.5 - 0.09, -0.146, 2.09, h, 0.062, shade)
        for (let j = 0; j < 11; j++)
          box(side * (0.081 + j * 0.193), -h * 0.5 - 0.091, -0.185, 0.042, h, 0.06, 0x78817a)
        for (const v of [-0.58, -h + 0.62]) box(side * 1.83, v, -0.216, 0.52, 0.08, 0.048, 0x343c36)
        box(side * 0.142, H(x, z) - y + 1.06, -0.238, 0.05, 0.38, 0.092, 0x302e29)
        box(side * 2.173, -h * 0.5, -0.148, 0.068, h + 0.16, 0.169, 0x424843)
      }
      box(0, -0.012, -0.207, 4.74, 0.13, 0.91, 0x60665e)
      box(0, -0.106, -0.48, 4.68, 0.079, 0.41, 0x343f3a)
      box(2.97, (low - y) * 0.5, -0.173, 0.089, h + 0.94, 0.082, 0x717771)
      const apron = [
        [x - 2.37, z, 0, 0],
        [x + 2.37, z, 1, 0],
        [x + 2.74, z - 2.23, 1, 0.47],
        [x - 2.74, z - 2.23, 0, 0.47],
      ]
      paving(gravel, apron, 0.061, new T.Color(0xaba594), H)
    }
  }
  lettering.finish(scene)
  const face = cement.finish(scene, assets.concrete_wall_004, {}, true)
  face.geometry.setAttribute('panelUV', new T.Float32BufferAttribute(panelUV, 2))
  face.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.wash = { value: assets.concrete_moss }
    s.uniforms.chips = { value: assets.rocky_gravel }
    s.vertexShader =
      'attribute vec2 panelUV; varying vec2 panel;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panel=panelUV;')
    s.fragmentShader =
      'varying vec2 panel; uniform sampler2D wash,chips; uniform vec3 season;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 plaster=texture2D(map,vMapUv).rgb;
      float m=dot(plaster, vec3(.31,.57,.12));
      float dirt=texture2D(wash,vMapUv*.87).g;
      float run=texture2D(wash,vec2(vMapUv.x*2.38,vMapUv.y*.34)).g;
      float stone=texture2D(chips,vMapUv*1.86).g;
      float foot=1.-smoothstep(.04,.46,panel.y+.54*(dirt-.36)+.09*stone);
      float joint=smoothstep(.387,.49,abs(panel.x-.5));
      float cap=smoothstep(.84,.995,panel.y);
      float streak=clamp((.49-run)*1.57,.0,.7)*max(cap*.94,.23+joint*.73);
      vec3 stain=mix(vec3(1.),vec3(.29,.32,.128),foot*clamp(1.12-dirt,0.,1.));
      diffuseColor.rgb*=stain*clamp(1.19*m*m+.48*dirt+.46*stone,.19,1.3)*(1.-streak-.14*joint);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.69,.72),season.z*.12);
    `,
      )
  }
  // Alternate open framework with larger housings. Leave sightlines
  // through the rows from the public road.
  const steel = 0x717571
  for (let i = 0; i < 8; i++) {
    for (const z of [-87, -64, -43]) {
      const x = 389 + i * 18
      const { box, local } = frame(x, H(x, z), z, 0)
      const heavy = (i === 2 || i === 5) && z !== -43
      box(0, 0.12, 0, 10, 0.28, heavy ? 7 : 4, 0xa6a69c)
      if (heavy) {
        box(0, 2, 0, 5, 3.6, 3.5, 0x6e827b)
        for (const s of [-1, 1]) {
          for (let n = -2; n <= 2; n += 0.45) box(n, 2, s * 1.84, 0.2, 2.8, 0.3, 0x434d48)
          rod(local(-2.56, 4.77, s * 1.36), local(2.56, 4.77, s * 1.36), 0.32, 0x65776f)
        }
      } else {
        for (const s of [-1, 1]) box(s * 2, 1.41, 0, 0.26, 2.7, 0.31, steel)
        box(0, 2.87, 0, 5.6, 0.22, 0.37, steel)
      }
      const h = z === -43 ? 8.1 : 10.24
      for (const s of [-1, 1]) {
        for (const v of [-0.28, 0.28]) box(s * 5, h / 2, v, 0.132, h, 0.128, steel)
        for (let j = 0; j < h - 0.91; j += 1.01)
          rod(local(s * 5, j, -0.28), local(s * 5, j + 1, 0.28), 0.041, steel)
        rod(local(s * 5, h - 2, 0), local(s * 3, h, 0), 0.078, steel)
      }
      for (const d of [-1, 0, 1]) {
        box(d * 1.72, 4.22, 0, 0.24, 2.43, 0.24, 0x4c453d)
        for (let y = heavy ? 4.07 : 3.16; y < 5.46; y += 0.29)
          box(d * 1.72, y, 0, 0.48, 0.105, 0.48, 0x57473b)
        cable(local(d * 1.72, 5.44, 0), local(d * 2.5, h, 0))
        if (z !== -43) cable(local(d * 2.5, h, 0), local(d * 2.5, z === -87 ? h : 8.1, z === -87 ? 23 : 21))
      }
      for (const side of [-1, 1]) box(0, h + 0.34 * side, 0, 10.45, 0.116, 0.57, steel)
      for (let j = -5; j < 5; j++) rod(local(j, h - 0.34, 0), local(j + 1, h + 0.34, 0), 0.047, steel)
    }
  }
}
