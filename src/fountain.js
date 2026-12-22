import * as T from 'three'
import { paving } from './paving.js'
import { courtAngle, courtPaving, courtPoint, fountain, pots } from './fountainPlan.js'

const tau = Math.PI * 2
// White quartz, dark mica and feldspar. Run the same mineral grain around
// both the turned pieces and the split faces, at real-world scale.
function granite(surface, rand) {
  return surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ae8279'
    ctx.fillRect(0, 0, w, h)
    for (const [size, count, alpha] of [
      [15, 3600, 0.32],
      [5, 28000, 0.73],
      [1.6, 89000, 0.85],
    ]) {
      ctx.globalAlpha = alpha
      for (let i = 0; i < count; i++) {
        const r = (0.27 + 0.8 * rand()) * size,
          x = w * rand(),
          y = h * rand()
        ctx.fillStyle = [
          '#282626',
          '#4a3d39',
          '#d4c4b9',
          '#fff1d8',
          '#946963',
          '#955b4b',
          '#c88b75',
          '#ad9991',
        ][Math.floor(8 * rand())]
        ctx.beginPath()
        ctx.moveTo(x - r, y + r * 0.2)
        ctx.lineTo(x - r * 0.45, y - r * 0.62)
        ctx.lineTo(x + r * 0.87, y - r * 0.57)
        ctx.lineTo(x + r * 0.42, y + r * 0.46)
        ctx.lineTo(x - r * 0.17, y + r * 0.68)
        ctx.fill()
      }
    }
  })
}
// The beds are almost entirely covered with overlapping wet leaves by late
// autumn. Tile the flattened layer under the separate curled leaves so that
// the distant bed stays full without drawing thousands of extra triangles.
function leafMat(surface, rand) {
  return surface(512, 512, (ctx, w) => {
    ctx.fillStyle = '#442f23'
    ctx.fillRect(0, 0, w, w)
    const palette = ['#9d734f', '#996041', '#765640', '#b5895e', '#ac7a4d', '#634336', '#80674f', '#845438']
    const leaf = new Path2D('M0 1L-.21 .64L-.49 .65L-.405 .34L-.78 .245L-.51 -.13L-.71 -.38L-.3 -.38L0 -1L.24 -.44L.65 -.51L.55 -.17L.83 -.03L.48 .26L.62 .63L.21 .52Z')
    for (let i = 0; i < 2210; i++) {
      const x = rand() * w, y = rand() * w, r = 7 + rand() * 13
      const a = tau * rand(), c = r * Math.cos(a), s = r * Math.sin(a)
      const tint = palette[Math.floor(rand() * palette.length)]
      for (const dx of [0, x < w / 2 ? w : -w]) {
        if (dx && Math.abs(x - w / 2) < w / 2 - 25) continue
        for (const dy of [0, y < w / 2 ? w : -w]) {
          if (dy && Math.abs(y - w / 2) < w / 2 - 25) continue
          ctx.setTransform(c, s, -s, c, x + dx, y + dy + 2)
          ctx.fillStyle = '#1a0f0b80'
          ctx.fill(leaf)
          ctx.setTransform(c, s, -s, c, x + dx, y + dy)
          ctx.fillStyle = tint
          ctx.fill(leaf)
          ctx.save()
          ctx.clip(leaf)
          ctx.fillStyle = '#2e140e3b'
          ctx.fillRect(0, -1, 1, 2)
          ctx.restore()
          ctx.fillStyle = '#ffdc9b6e'
          ctx.fillRect(-0.023, -0.89, 0.046, 1.92)
        }
      }
    }
    ctx.resetTransform()
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = i % 2 ? '#fff2d322' : '#150e0a3d'
      ctx.fillRect(rand() * w, rand() * w, 1.4, 1.4)
    }
  })
}

// V follows the profile from the foot upwards. Concentrate chips along
// the rolled edge and use a darker green band down by the wet paving.
function planterPaint(surface, rand) {
  return surface(512, 512, (ctx, w) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, w)
    for (let i = 0; i < 590; i++) {
      const x = w * rand(), v = i < 115 ? 0.415 + rand() * 0.061 : 0.052 + 0.365 * rand()
      ctx.fillStyle = v < 0.17 ? '#494d26aa' : '#cbbfaeaa'
      for (let j = 0; j < 12; j++) {
        const r = 1 + 4.5 * rand()
        ctx.fillRect(x + Math.cos(j) * r, (1 - v) * w + Math.sin(j) * r, 0.35 * r, 0.66 * r)
      }
    }
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = i % 2 ? '#f0ebe71c' : '#15131243'
      ctx.fillRect(rand() * w, rand() * w, 1.2, 2)
    }
  })
}

export function fountainCourt({
  scene,
  frame,
  assets,
  solid,
  cable,
  asphalt,
  H,
  Batch,
  surface,
  season,
  plants,
}) {
  // Keep sampling deterministic without modifying the town's tree sequence.
  let state = 7760333
  function roll() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const stone = new Batch(),
    fallen = new Batch(),
    bowls = new Batch()
  const base = H(...fountain) + 0.077
  const { box, local } = frame(fountain[0], base, fountain[1], courtAngle)
  const ground = (u, v) => H(...courtPoint(u, v)) + 0.077 - base
  for (const poly of courtPaving)
    paving(
      asphalt,
      poly.map(([x, z]) => [x, z, x / 5, z / 5]),
      0.077,
      new T.Color(0x82716c),
      H,
    )
  // Fade the contact shadows across terrain triangles rather than floating
  // flat quads above the camber. A single map serves round and square bases.
  const contact = new Batch()
  function shade(u, v, w, d, round) {
    const xy = (a, b) => [
      ...courtPoint(u + a * w * 0.5, v + b * d * 0.5),
      0.25 * (1 + a) + (round ? 0.5 : 0),
      0.5 * (1 + b),
    ]
    paving(contact, [xy(-1, -1), xy(-1, 1), xy(1, 1), xy(1, -1)], 0.081, new T.Color(0x231b16), H)
  }
  shade(0, 0, 5.12, 5.12, false)
  for (const [u, v] of pots) shade(u, v, 1.53, 1.53, true)
  const dark = surface(256, 128, (ctx) => {
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 64; j++) {
        const radius = 64 - j
        ctx.fillStyle = 'rgba(255,255,255,.034)'
        if (i) {
          ctx.beginPath()
          ctx.arc(192, 64, radius, 0, tau)
          ctx.fill()
        } else ctx.fillRect(j, j, radius * 2, radius * 2)
      }
  })
  contact.finish(scene, dark, { transparent: true, opacity: 0.82, depthWrite: false })
  // A level pool cut into a slightly sloping forecourt.
  for (let j = 0; j < 4; j++) {
    const { box: slab, local: p } = frame(fountain[0], base, fountain[1], courtAngle + (j * Math.PI) / 2)
    slab(0, 0.158, 1.937, 3.902, 0.57, 0.231, 0x4d3830)
    for (const d of [1.801, 2.069]) {
      let left = d === 1.801 ? -1.81 : -2.07
      const end = -left
      while (left < end) {
        let right = Math.min(end, left + 0.217 + 0.298 * roll())
        if (end - right < 0.103) right = end
        const y0 = 0.179 + 0.14 * roll(),
          y1 = 0.207 + 0.142 * roll()
        const depth = d + (d > 2 ? 1 : -1) * roll() * 0.014
        const pts = [
          [left + 0.038, 0.426],
          [left - 0.006, y0],
          [left + 0.029, -0.05],
          [right - 0.011, -0.05],
          [right - 0.022, y1 - 0.05],
          [right + 0.013, 0.428],
        ]
        stone.face(
          pts.map(([u, y], n) => p(u, y, depth + (n === 1 || n === 4 ? (d > 2 ? 0.013 : -0.013) : 0))),
          new T.Color(0xc9a48c).multiplyScalar(0.29 + 0.684 * roll()),
          pts.flatMap(([u, y]) => [u * 0.704, y * 0.704]),
          [0, 1, 5, 1, 2, 4, 2, 3, 4, 1, 4, 5],
        )
        left = right
      }
    }
    for (let k = 0; k < 5; k++) {
      const a = -2.07 + k * 0.828 + 0.004,
        b = a + 0.82
      const pt = (u, y, d) => p(u * (d / 2.07), y, d)
      const top = 0xfff9f7
      stone.face([pt(a, 0.52, 1.79), pt(b, 0.52, 1.79), pt(b, 0.52, 2.07), pt(a, 0.52, 2.07)], top, [
        a,
        0,
        b,
        0,
        b,
        0.31,
        a,
        0.31,
      ])
      for (const d of [1.79, 2.07])
        stone.face([pt(a, 0.52, d), pt(b, 0.52, d), pt(b, 0.43, d), pt(a, 0.43, d)], 0xe3d9d7, [
          a,
          0.15,
          b,
          0.15,
          b,
          0.24,
          a,
          0.24,
        ])
      for (const u of [a, b])
        solid.face([pt(u, 0.52, 1.79), pt(u, 0.52, 2.07), pt(u, 0.43, 2.07), pt(u, 0.43, 1.79)], 0x574543)
    }
  }
  // Profile runs all the way back into the hollow of each bowl.
  function lathe(batch, u, v, dy, profile, n = 48) {
    let t = 0
    for (let k = 1; k < profile.length; k++) {
      const [r, y] = profile[k - 1],
        [R, Y, tint] = profile[k],
        next = t + Math.hypot(R - r, Y - y)
      for (let i = 0; i < n; i++) {
        const point = (j, r, h) =>
          local(u + Math.sin((tau * j) / n) * r, dy + h, v + Math.cos((tau * j) / n) * r)
        const a = (i * 3) / n,
          b = ((i + 1) * 3) / n
        batch.face([point(i, r, y), point(i + 1, r, y), point(i + 1, R, Y), point(i, R, Y)], tint, [
          a,
          t,
          b,
          t,
          b,
          next,
          a,
          next,
        ])
      }
      t = next
    }
  }
  box(0, 0.149, 0, 1.4, 0.185, 1.4, 0x80726d)
  box(0, 0.235, 0, 1.43, 0.034, 1.43, 0x71625a)
  const rose = 0xc79991
  lathe(
    stone,
    0,
    0,
    0,
    [
      [0.34, 0.25],
      [0.328, 0.27, 0x926856],
      [0.228, 1.335, rose],
      [0.378, 1.346, 0x9d7066],
      [0.445, 1.38, rose],
      [0.48, 1.425, rose],
      [0.585, 1.838, rose],
      [0.616, 1.844, 0x7d544c],
      [0.622, 1.906, 0xe2c1bb],
      [0.611, 1.93, 0xffefe9],
      [0.494, 1.93, 0xffe9e0],
      [0.48, 1.9, 0xcc9c90],
      [0.39, 1.52, 0x845e51],
      [0, 1.51, 0x533d31],
    ],
    64,
  )
  snowOnTop(stone.finish(scene, granite(surface, roll), {}, true))
  // A few soft-edged, faded strokes around the front of the bowl.
  const scrawl = surface(384, 112, (ctx) => {
    ctx.lineWidth = 9
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(91,130,94,.73)'
    ctx.shadowBlur = 4
    ctx.shadowColor = '#636d49'
    for (const line of [
      [
        [4, 50],
        [42, 20],
        [55, 80],
        [34, 43],
        [71, 81],
      ],
      [
        [84, 38],
        [92, 84],
        [109, 34],
        [127, 78],
        [145, 37],
        [160, 88],
      ],
      [
        [178, 37],
        [198, 66],
        [210, 32],
        [221, 56],
        [202, 99],
      ],
      [
        [260, 35],
        [283, 34],
        [288, 55],
        [270, 83],
        [300, 72],
      ],
      [
        [314, 30],
        [310, 81],
        [333, 72],
        [340, 34],
      ],
      [
        [354, 23],
        [381, 22],
        [373, 25],
        [368, 75],
      ],
    ]) {
      ctx.beginPath()
      for (const p of line) ctx.lineTo(...p)
      ctx.stroke()
    }
  })
  const ink = new Batch()
  for (let i = 0; i < 24; i++) {
    const pt = (n, h) =>
      local(
        (0.509 + h * 0.08) * Math.sin(n / 12 - 1),
        1.524 + 0.314 * h,
        (0.509 + h * 0.08) * Math.cos(n / 12 - 1),
      )
    ink.face([pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1)], 0xffffff, [
      i / 24,
      0,
      (i + 1) / 24,
      0,
      (i + 1) / 24,
      1,
      i / 24,
      1,
    ])
  }
  ink.finish(scene, scrawl, { transparent: true, depthWrite: false })
  // Shallow pooled rain. Reflect the plinth and column by intersecting
  // the reflected eye ray with successively higher horizontal sections.
  const water = new Batch()
  water.face(
    [
      local(-1.821, 0.124, -1.821),
      local(-1.821, 0.124, 1.821),
      local(1.821, 0.124, 1.821),
      local(1.821, 0.124, -1.821),
    ],
    0xffffff,
  )
  const pool = water.finish(scene)
  pool.material.onBeforeCompile = (shader) => {
    shader.uniforms.season = season
    shader.uniforms.centre = { value: local(0, 0.124, 0) }
    shader.vertexShader =
      'varying vec3 wpos;\n' +
      shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n wpos=position;')
    shader.fragmentShader =
      'varying vec3 wpos; uniform vec3 centre,season;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   vec3 ray=reflect(normalize(wpos-cameraPosition),vec3(0.,1.,0.));
   vec2 p=wpos.xz-centre.xz, d=ray.xz/max(.02,ray.y);
   float h=clamp(-dot(d,p)/max(.001,dot(d,d)),.1,1.25);
   float shade=step(length(p+h*d),.35-h*.079);
   shade=max(shade,step(length(p+1.62*d),.57));
   vec3 sky=mix(vec3(.40,.43,.49),vec3(.067,.085,.069),smoothstep(.28,.88,1.-ray.y));
   diffuseColor.rgb=mix(vec3(.047,.028,.023),mix(sky,vec3(.064,.032,.023),shade),.057+.75*pow(1.-ray.y,3.));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.7),season.z);
  `,
      )
  }
  for (const [u, v] of pots) {
    const y = ground(u, v)
    lathe(
      bowls,
      u,
      v,
      y,
      [
        [0.423, -0.061],
        [0.454, 0.053, 0x123365],
        [0.558, 0.287, 0x215198],
        [0.567, 0.324, 0x275590],
        [0.508, 0.324, 0x6891ad],
        [0.497, 0.253, 0x28446b],
        [0, 0.245, 0x5a422b],
      ],
      32,
    )
    for (let n = 0; n < 42; n++) {
      const a = tau * roll(),
        r = 0.428 * Math.sqrt(roll()),
        x = u + r * Math.cos(a),
        z = v + r * Math.sin(a)
      const [px, pz] = courtPoint(x, z)
      plants.grass.push(px, base + y + 0.221, pz, 0.07 + roll() * 0.12)
      if (n % 7 === 0) plants.flowers.push(px, base + y + 0.19, pz, 0.225 + 0.15 * r)
    }
  }
  // Snow settles on the soil and the flat lips of the blue pots.
  function snowOnTop(mesh, kind = 'stone') {
    const autumn = kind === 'soil' ? leafMat(surface, roll) : null
    mesh.material.customProgramCacheKey = () => 'fountain-' + kind
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.season = season
      if (autumn) {
        shader.uniforms.leafMat = { value: autumn }
        shader.fragmentShader = 'uniform sampler2D leafMat;\n' + shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
           diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(leafMat,vMapUv).rgb,season.y);`,
        )
      }
      if (kind === 'paint') {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `vec3 wear=texture2D(map,vMapUv).rgb;
           float chips=1.-smoothstep(.59,.94,min(wear.r,wear.b));
           diffuseColor.rgb=mix(diffuseColor.rgb,wear, chips*.89);`,
        )
      }
      shader.fragmentShader =
        'uniform vec3 season;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float up=abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.77,.79),season.z*smoothstep(.76,.96,up)*.951);
      `,
        )
    }
  }
  const planters = bowls.finish(scene, null, {}, true)
  const soil = new Batch()
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const v = sign * (6.855 + 0.91 * j),
        y = ground(0, v)
      // Follow the terrain triangles all the way across each bed. A flat
      // support box would break through the snow on the downhill side.
      const point = (a, b) => [...courtPoint(a, b), a / 2.11, b / 2.11]
      paving(
        soil,
        [
          point(-1.019, v - 0.455),
          point(-1.019, v + 0.455),
          point(1.019, v + 0.455),
          point(1.019, v - 0.455),
        ],
        0.146,
        new T.Color(0x87745c),
        H,
      )
      for (const side of [-1, 1]) box(side * 1.051, ground(side, v) + 0.015, v, 0.117, 0.154, 0.906, 0xa29686)
      for (let n = 0; n < 15; n++) {
        const [x, z] = courtPoint(roll() * 1.88 - 0.94, v + 0.91 * (roll() - 0.5))
        plants.grass.push(x, base + y + 0.038, z, 0.075 + 0.122 * roll())
        if (n % 5 === 0) plants.flowers.push(x, base + y - 0.02, z, 0.148 + 0.13 * roll())
      }
    }
    for (const d of [6.39, 15.51]) box(0, ground(0, d * sign) + 0.016, d * sign, 2.22, 0.151, 0.103, 0xa89e94)
  }
  const beds = soil.finish(scene, assets.forrest_ground_01)
  // Curled leaves in the planting strips and on the wet rim in autumn.
  for (let i = 0; i < 5350; i++) {
    let u = (roll() - 0.5) * 2.07,
      v = (i % 2 ? -1 : 1) * (6.39 + 9.13 * roll()),
      y = ground(u, v) + 0.076
    if (i < 1490) {
      u = (roll() - 0.5) * 19
      v = (roll() - 0.5) * 29
      y = ground(u, v) + 0.008
    }
    if (i < 189) {
      u = (roll() - 0.5) * 4.1
      v = (roll() - 0.5) * 4.1
      y = Math.max(Math.abs(u), Math.abs(v)) > 1.79 ? 0.526 : 0.128
    }
    const a = tau * roll(),
      r = 0.044 + 0.065 * roll()
    const pt = (x, z, dy = 0) =>
      local(u + r * (Math.cos(a) * x - Math.sin(a) * z), y + dy, v + r * (Math.sin(a) * x + Math.cos(a) * z))
    const colour = [0x965537, 0xbc8c44, 0x764831, 0x5d3e32, 0xe6b566, 0xb47143][i % 6]
    fallen.face(
      [
        pt(0, -0.93),
        pt(-0.59, -0.09, 0.008),
        pt(-0.29, 0.047, 0.017),
        pt(-0.58, 0.46, 0.008),
        pt(0, 0.792, 0.011),
        pt(0.612, 0.347, 0.022),
        pt(0.394, 0.026, 0.012),
        pt(0.53, -0.21, 0.012),
        pt(0, 0.02, 0.027),
      ],
      colour,
      null,
      [0, 1, 8, 1, 2, 8, 2, 3, 8, 3, 4, 8, 4, 5, 8, 5, 6, 8, 6, 7, 8, 7, 0, 8],
    )
  }
  const litter = fallen.finish(scene)
  litter.material.userData.unpainted = true
  litter.material.onBeforeCompile = (shader) => {
    shader.uniforms.season = season
    shader.vertexShader =
      'uniform vec3 season;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n if(season.y<.35)transformed=vec3(0.);',
      )
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 76; j++) {
      const v = -43 + j * 0.93 + (roll() - 0.5),
        u = side * (10.28 + roll() * 2.46)
      if (Math.abs(v) < 2 || Math.abs(v + 17) < 3) continue
      const [x, z] = courtPoint(u, v)
      plants.shrubs.push(x, H(x, z) - 0.11, z, 0.76 + roll() * 1.79, 4 + (j % 4), 0.65, roll(), roll())
      if (j % 10 === 4 || j === 16 || j === 28) plants.trees.push([x, z, 6.1 + roll() * 6, j % 4])
    }
  }
  planters.material.map = planterPaint(surface, roll)
  snowOnTop(planters, 'paint')
  snowOnTop(beds, 'soil')
  for (let i = 0; i < 12; i++) {
    const wire = (j) => local(-15.82 + 2.41 * j, 13.12 - 2.15 * Math.sin((j * Math.PI) / 12), -12 - j * 0.92)
    cable(wire(i), wire(i + 1), 0x49423b)
  }
}
