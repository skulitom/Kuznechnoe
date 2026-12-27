import * as T from 'three'
import { paving } from './paving.js'
import { concreteRuns, garageId, garageWest, powerBoundary } from './substationPlan.js'
import { powerGate } from './powerGate.js'
import { story } from './gameMode.js'
import { serviceGate } from './serviceGate.js'
import { powerHouseFront } from './powerHouse.js'
import { switchyard } from './substationYard.js'
import { castPanel, wallPaint, wallWire } from './substationWall.js'

// The perimeter, entrance approach, building outline and incoming spans
// are mapped. The overhead view informs the internal drive and groupings.
export function substation(ctx) {
  const { data, H, shoreHeight = H, scene, frame, rod, Batch, assets, season, gravel } = ctx
  const boundary = powerBoundary(data)
  if (!boundary) return
  const cement = new Batch()
  const details = new Batch()
  const panelUV = []
  // Painted triangular warning plaque. Draw it as flat ink on the plate.
  function warning(local, x) {
    const shape = (points, depth, color, indices = [0, 1, 2]) =>
      details.face(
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
  const hues = [0xcac6bf, 0xc3c0bb, 0xbebcb9, 0xcecbc5, 0xc6c4bf]
  function concretePanel(local, u0, u1, low, high, w, colour) {
    const a = random() * 2,
      b = random()
    // Attribute z distinguishes garage plaster (0), framing (-1),
    // the faceted field (1) and the single painted field (2).
    panelUV.push(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0)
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
  for (const [[x, z], [X, Z]] of concreteRuns(boundary)) {
    const dx = X - x,
      dz = Z - z,
      len = Math.hypot(dx, dz),
      ang = Math.atan2(dz, dx)
    const n = Math.ceil(len / 3.08),
      width = len / n
    const levels = Array.from({ length: n }, (_, j) => H(x + dx * ((j + 0.5) / n), z + dz * ((j + 0.5) / n)))
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        a = x + dx * t,
        b = z + dz * t
      const level = levels[j]
      const { box, local } = frame(a, level, b, ang)
      const u = width * 0.5
      const gate = a < 381 && b < -113 && Math.abs(dx) > Math.abs(dz)
      if (gate) {
        box(u, 1.02, 0, 0.24, 2.86, 0.29, 0x505b53)
        box(0, 0.88, 0, width, 2.41, 0.073, 0x50635d)
        for (let k = -u; k < u; k += 0.165) box(k, 1.03, 0.042, 0.039, 2.07, 0.035, 0x647570)
        for (const h of [0.14, 1.91]) box(0, h, 0.066, width, 0.096, 0.058, 0x344342)
        const side = a < 377.5 ? -1 : 1
        box(side * (u - 0.17), 1.07, 0.094, 0.065, 0.35, 0.09, 0x252f2c)
        for (const h of [0.42, 1.71]) box(-side * (u - 0.24), h, 0.079, 0.45, 0.084, 0.092, 0x283534)
        if (side < 0) {
          box(0.26, 1.4, 0.091, 0.53, 0.45, 0.046, 0xe1ddc7)
          warning(local, 0.26)
        }
        continue
      }
      const foot = Math.min(H(a - dx / (2 * n), b - dz / (2 * n)), H(a + dx / (2 * n), b + dz / (2 * n)), level) - level - 0.25
      const painted = x === garageWest[0] && z === garageWest[1] && j === 0
      const leftRise = Math.max(0, (levels[j - 1] ?? level) - level)
      const rightRise = Math.max(0, (levels[j + 1] ?? level) - level)
      const top = 2.16 + rightRise
      box(u, (foot + top) / 2, 0, 0.076, top - foot, 0.204, 0x979692)
      const colour = hues[Math.floor(random() * hues.length)]
      const du = random() * 2, dv = random()
      const backU = random() * 2, backV = random()
      castPanel(u, foot, (vertices, indices) => {
        const uv = []
        const pts = vertices.map(([v, y, w, s, t]) => {
          const rear = w < 0
          uv.push((rear ? backU : du) + (v + w * 0.6) / 3, (rear ? backV : dv) + (y + w * 0.4) / 3)
          if (s == null) panelUV.push(v / width + 0.5, y / 2.15, -1)
          else panelUV.push(s, t, painted ? 2 : 1)
          return local(v, y, w)
        })
        cement.face(pts, colour, uv, indices)
      })
      wallWire(u, local, box, ctx.cable, leftRise, rightRise, j === 0)
      if (b < -106 && j % 4 === 1) {
        const s = (2 * random() - 1) * 0.66
        for (const h of [1.24, 1.56]) box(s, h, 0.06, 0.438, 0.035, 0.052, 0x625d51)
        box(s, 1.404, 0.102, 0.491, 0.446, 0.033, 0xd8cdae)
        warning(local, s)
        for (const u of [-0.217, 0.217])
          for (const h of [1.21, 1.595]) box(s + u, h, 0.125, 0.018, 0.018, 0.012, 0x554531)
      }
    }
  }
  // Fit each bay sill to the lane. A single floor plane makes doors float
  // over the downhill end where the road steps down to the pond.
  const garage = data.buildings.find(([ref]) => ref === garageId)
  if (garage) {
    const roof = Math.max(...garage[1].map((p) => H(...p))) + 4.45
    // Standing seams on the two wings follow the setback in the footprint.
    const metal = frame(436.3, roof, -116.7, -0.004)
    for (let j = 0; j < 50; j++) {
      const x = j + 0.45, depth = x < 18.58 ? 7.69 : 14.47
      metal.box(x, 0.263, depth * 0.5, 0.052, 0.076, depth, 0x98a5ac)
    }
    for (const [u, length, depth] of [[9.31, 18.62, 7.78], [34.38, 31.59, 14.46]]) {
      metal.box(u, 0.21, depth, length, 0.218, 0.22, 0x9ba6aa)
      const count = Math.round(length / 4)
      for (let i = 0; i < count; i++) {
        const x = u + ((i + 0.5) / count - 0.5) * length
        metal.box(x, -1.77, depth + 0.096, 2.37, 1.45, 0.11, 0x5a6866)
        for (const k of [-1, 0, 1])
          metal.box(x + k * 0.75, -1.77, depth + 0.167, 0.68, 1.28, 0.05, 0x293f45)
        metal.box(x, -2.51, depth + 0.145, 2.52, 0.102, 0.26, 0xdadacd)
      }
    }
    for (const [u, depth, side] of [[0, 7.78, -1], [50.1, 14.46, 1]]) {
      const face = u + side * 0.092
      metal.box(face, -0.07, depth * 0.5, 0.21, 0.43, depth, 0x899799)
      for (const z of [1.54, depth - 1.54]) {
        metal.box(face, -1.32, z, 0.13, 0.83, 1.43, 0x474e4c)
        for (let j = 0; j < 6; j++)
          metal.box(face + side * 0.071, -1.65 + j * 0.13, z, 0.08, 0.064, 1.37, 0xa5ada7)
      }
      metal.box(face, -2.1, 0.37, 0.16, 4.26, 0.16, 0x656c69)
    }
    metal.box(25.06, 0.24, -0.095, 50.31, 0.175, 0.3, 0xc4caca)
    for (const x of [8, 31.6, 43.7]) {
      const z = x < 18.58 ? 4.46 : 9.8
      rod(metal.local(x, 0.23, z), metal.local(x, 1.16, z), 0.22, 0x6b7375)
      metal.box(x, 1.19, z, 0.67, 0.08, 0.67, 0x565a58)
    }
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
        // Pressed ribs end under the head cover. The folds sit on the
        // leaf itself, leaving the gaps between ribs for the pull feet.
        for (let j = 0; j < 11; j++) {
          const u = side * (0.081 + j * 0.193)
          const fold = (dx, d) => [local(u + dx, -h - 0.09, d), local(u + dx, -0.09, d)]
          const [a, A] = fold(-0.036, -0.175), [b, B] = fold(-0.015, -0.211)
          const [c, C] = fold(0.015, -0.211), [e, E] = fold(0.036, -0.175)
          details.face([a, A, B, b], shade)
          details.face([b, B, C, c], 0x78817a)
          details.face([c, C, E, e], shade)
        }
        // Follow the grade at each jamb, especially the downhill end.
        const foot = local(side * 2.13, 0, -0.2)
        for (const v of [-0.58, H(foot.x, foot.z) - y + 0.58]) {
          box(side * 1.87, v, -0.216, 0.55, 0.08, 0.048, 0x343c36)
          const pin = (t) => local(side * 2.133, v + t, -0.223)
          rod(pin(-0.107), pin(0.107), 0.039, 0x464836)
        }
        const grip = H(x, z) - y + 1.06
        for (const v of [-0.149, 0.149])
          box(side * 0.177, grip + v, -0.229, 0.046, 0.042, 0.126, 0x302e29)
        box(side * 0.177, grip, -0.288, 0.035, 0.34, 0.037, 0x514b3f)
        box(side * 2.173, -h * 0.5, -0.148, 0.068, h + 0.16, 0.169, 0x424843)
      }
      box(0, -h * 0.5 - 0.09, -0.184, 0.062, h, 0.035, 0x424843)
      box(0, -0.012, -0.207, 4.74, 0.13, 0.91, 0x60665e)
      box(0, -0.106, -0.48, 4.68, 0.079, 0.41, 0x343f3a)
      // The fascia is level but the lane falls over two metres. Size
      // each rainwater pipe to the roof and turn it out above the apron.
      const pipe = (v, d = -0.173) => local(2.97, v, d)
      const foot = pipe(0, -0.398)
      const outlet = H(foot.x, foot.z) - y + 0.214
      const head = roof - y - 0.176
      rod(pipe(head), pipe(outlet + 0.19), 0.0445, 0x717771)
      rod(pipe(outlet + 0.22), pipe(outlet, -0.398), 0.048, 0x636960)
      for (const v of [head - 0.43, outlet + 0.56])
        box(2.97, v, -0.126, 0.122, 0.051, 0.211, 0x444942)
      box(-2.64, 0.1, -0.167, 0.53, 0.25, 0.25, 0x43474a)
      box(-2.64, 0.038, -0.254, 0.474, 0.133, 0.178, 0xe5dfce)
      const apron = [
        [x - 2.37, z, 0, 0],
        [x + 2.37, z, 1, 0],
        [x + 2.74, z - 2.23, 1, 0.47],
        [x - 2.74, z - 2.23, 0, 0.47],
      ]
      paving(gravel, apron, 0.061, new T.Color(0xaba594), H)
    }
  }
  details.finish(scene)
  const face = cement.finish(scene, assets.concrete_wall_004, { flatShading: true }, true)
  face.geometry.setAttribute('panelUV', new T.Float32BufferAttribute(panelUV, 3))
  const paint = wallPaint(ctx.surface)
  paint.wrapS = paint.wrapT = T.ClampToEdgeWrapping
  face.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.uniforms.wash = { value: assets.concrete_moss }
    s.uniforms.chips = { value: assets.rocky_gravel }
    s.uniforms.paint = { value: paint }
    s.vertexShader =
      'attribute vec3 panelUV; varying vec3 panel;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panel=panelUV;')
    s.fragmentShader =
      'varying vec3 panel; uniform sampler2D wash,chips,paint; uniform vec3 season;\n' +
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
      if (panel.z==0.) {
        diffuseColor.rgb*=stain*clamp(1.19*m*m+.48*dirt+.46*stone,.19,1.3)*(1.-streak-.14*joint);
      } else {
        float grit=texture2D(chips,vMapUv*7.).g;
        float shade=clamp(.52+.69*m+.61*stone+.45*grit,.53,1.34)*(1.-.52*streak-.08*joint);
        if (panel.z>0.) {
          // Fine mould seams follow the same diagonals as the casting.
          vec2 cell=panel.xy*vec2(7.,4.);
          vec2 edge=.5-abs(fract(cell)-.5);
          float bevel=edge.x-.66*edge.y;
          float crease=min(abs(bevel),max(.33-edge.x,.5-edge.y));
          float aa=max(fwidth(cell.x),fwidth(cell.y));
          float facet=bevel>0. ? sign(fract(cell.y)-.5) : .27*sign(fract(cell.x)-.5);
          shade*=1.+.109*facet*(1.-smoothstep(.05,.25,aa));
          shade*=1.-.32*(1.-smoothstep(.001,.005+aa,crease))*(1.-smoothstep(.003,.028,aa));
          shade*=1.-.17*smoothstep(.92,1.,panel.y)-.11*(1.-smoothstep(.0,.04,min(panel.x,1.-panel.x)));
          if (panel.z>1.5) {
            vec4 ink=texture2D(paint,panel.xy);
            float coverage=clamp(.69+1.25*grit+.24*run,0.,1.);
            diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a*coverage);
          }
        }
        diffuseColor.rgb*=shade*mix(vec3(1.),stain,.48);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.69,.72),season.z*.12);
    `,
      )
  }
  // Scrub follows the banks of the two ponds, leaving gaps along the
  // causeway. Use a local seed so a change here won't move other trees.
  for (const [x0, z0, dx, dz] of [
    [538.4, -106, 0.35, 15], [539.3, -85, 0.5, 26], [539.8, -55, 0, 24],
    [494, -126, 15, 0], [519, -126, 9, 0], [541, -126, 14, 0],
    [544, -115.4, 12, 0], [384, -25, 22, 0], [509, -27, 25, 0],
  ]) {
    for (let i = 0; i < Math.hypot(dx, dz) * 1.45; i++) {
      const t = random(), x = x0 + t * dx + random() - 0.5, z = z0 + t * dz + random() - 0.5
      const h = 0.45 + random() * (dz ? 2.2 : 0.97)
      ctx.plants.shrubs.push(x, shoreHeight(x, z) - 0.07, z, h, 4 + (i % 4), random(), random(), random())
    }
  }
  const pins = switchyard(ctx, boundary), gate = powerGate(ctx), drive = story() && serviceGate(ctx)
  const updatePower = drive ? state => { gate(state); drive.update(state) } : gate
  return { pins, updatePower, updatePowerHouse: garage && powerHouseFront(ctx, drive?.pilot) }
}
