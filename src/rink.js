import { angle, boards, iceLevel, rinkPoint, gates, lights, nurseryFence } from './centralPlan.js'

// The asphalt and ice use the same perimeter and elevation as Walk.
// Draw skate tracks once. The shader blends ice with grit as seasons change.
function iceTexture(surface, random) {
  return surface(1536, 960, (g, w, h) => {
    g.fillStyle = '#bfced6'
    g.fillRect(0, 0, w, h)
    g.translate(w / 2, h / 2)
    g.scale(32, 32)
    const line = (a, b, r, color) => {
      g.beginPath()
      g.moveTo(...a)
      g.lineTo(...b)
      g.lineWidth = r
      g.strokeStyle = color
      g.stroke()
    }
    const circle = (x, y, r, color) => {
      g.beginPath()
      g.arc(x, y, r, 0, 2 * Math.PI)
      g.lineWidth = 0.095
      g.strokeStyle = color
      g.stroke()
    }
    const red = '#9e40459b',
      blue = '#466e9fba'
    for (const i of [-1, 1]) {
      line([i * 20, -14], [i * 20, 14], 0.094, red)
      line([i * 7.5, -15], [i * 7.5, 15], 0.253, blue)
      for (const j of [-1, 1]) {
        circle(i * 14, j * 7.2, 3.8, red)
        circle(i * 14, j * 7.2, 0.23, red)
      }
    }
    line([0, -15], [0, 15], 0.225, red)
    circle(0, 0, 4, blue)
    circle(0, 0, 0.34, blue)
    for (let i = 0; i < 4300; i++) {
      const x = random() * 48 - 24,
        y = random() * 30 - 15,
        t = random() * 6.28
      g.beginPath()
      g.arc(x, y, 1.1 + random() * 8, t, t + 0.19 + random() * 0.88)
      g.lineWidth = 0.009 + random() * 0.038
      g.strokeStyle = i % 5 ? '#ffffff50' : '#667e9350'
      g.stroke()
    }
  })
}
function slab(scene, assets, season, local, Batch, surface, random) {
  const deck = new Batch()
  for (const { a, b } of boards) {
    deck.face(
      [local(0, 0, 0), local(b[0], 0, b[1]), local(a[0], 0, a[1])],
      0xffffff,
      [0, 0, ...b, ...a],
      [0, 1, 2],
    )
  }
  const mesh = deck.finish(scene, assets.asphalt_02)
  mesh.material.userData.pavement = true
  const ice = iceTexture(surface, random)
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.weather = season
    shader.uniforms.frozen = { value: ice }
    shader.fragmentShader =
      'uniform vec3 weather; uniform sampler2D frozen;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
       vec2 p=vMapUv;
       float edge=6.-length(max(abs(p)-vec2(17.35,8.35),vec2(0.)));
       vec3 a=texture2D(map,p/5.23).rgb;
       vec3 b=texture2D(map,(mat2(.8,.6,-.6,.8)*p)/6.76).rgb;
       float balance=smoothstep(.21,.5,texture2D(map,p/18.7).g);
       vec3 grit=mix(a,b,.12+.76*balance);
       float mottle=texture2D(map,p.yx/18.32).r;
       float grain=texture2D(map,p.yx/1.86).r;
       float wear=smoothstep(.16,.6,mottle+.24*grain);
       vec3 asphalt=mix(grit*.78,grit.bgr*vec3(1.12,.93,.78),wear);
       vec3 ice=texture2D(frozen,p/vec2(48.,30.)+.5).rgb;
       float glaze=pow(1.-clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.),4.);
       ice=mix(ice*(.78+.39*mottle+.25*grain),vec3(.93,.97,1.),.4*glaze);
       ice=mix(ice,vec3(.91,.94,.97),1.-smoothstep(.1,.41+mottle,edge));
       diffuseColor.rgb=mix(asphalt,ice,weather.z)*(.62+.38*smoothstep(0.,.52,edge));
     `,
      )
  }
}
export function hockey({
  H,
  frame,
  rod,
  cable,
  scene,
  Batch,
  surface,
  season,
  assets,
  strip,
  footway,
  shade,
  random,
}) {
  const { local } = frame(104.8, iceLevel, -74, angle)
  slab(scene, assets, season, local, Batch, surface, random)
  const panels = new Batch(),
    net = new Batch()
  const wire = surface(128, 128, (g, w, h) => {
    g.strokeStyle = 'white'
    g.lineWidth = 4
    g.beginPath()
    for (let i = -4; i <= 8; i++) {
      g.moveTo(i * 32, 0)
      g.lineTo(i * 32 + 128, h)
      g.moveTo(i * 32, 0)
      g.lineTo(i * 32 - 128, h)
    }
    g.stroke()
  })
  function weave(points, w, h, col) {
    net.face(points, col, [0, 0, w, 0, w, h, 0, h])
  }
  for (const [i, { a, b, mesh, opening }] of boards.entries()) {
    const base = rinkPoint(...a),
      length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const turn = angle + Math.atan2(b[1] - a[1], b[0] - a[0])
    const { local: p, box } = frame(base[0], iceLevel, base[1], turn)
    const high = mesh || boards[(i + boards.length - 1) % boards.length].mesh
    const top = high ? 3.62 : 1.164
    box(0, (top - 0.23) / 2, -0.108, 0.079, top + 0.23, 0.081, 0x5c6463)
    box(0, top, -0.108, 0.096, 0.06, 0.092, 0x3e4240)
    if (opening) continue
    const mid = length * 0.5
    const tint = [0xefece2, 0xe5e5da, 0xf0ede6, 0xf6f2eb, 0xe6e5de][i % 5]
    box(mid, 0.425, 0, length + 0.016, 1.38, 0.114, 0xbab6a5)
    box(mid, 1.102, 0, length + 0.025, 0.072, 0.17, 0x9e3830)
    box(mid, 0.096, 0.062, length, 0.19, 0.017, 0xe4a834)
    for (const v of [-0.06, 0.06]) {
      const u = random() * 0.76
      panels.face([p(0, 0.001, v), p(length, 0.001, v), p(length, 1.07, v), p(0, 1.07, v)], tint, [
        u,
        0,
        u + 0.45,
        0,
        u + 0.45,
        0.5,
        u,
        0.5,
      ])
    }
    box(0, 0.629, 0.067, 0.018, 0.883, 0.016, 0xaaa693)
    for (const y of [0.201, 0.966]) box(0.055, y, 0.072, 0.026, 0.026, 0.01, 0x807a6f)
    if (mesh) {
      rod(p(0, 3.59, -0.108), p(length, 3.59, -0.108), 0.024, 0x717776)
      weave(
        [p(0, 1.118, -0.108), p(length, 1.118, -0.108), p(length, 3.59, -0.108), p(0, 3.59, -0.108)],
        length * 2.33,
        5.79,
        0x635e50,
      )
    }
    const pt = p(mid, 0, -0.1)
    shade(pt.x, pt.z, 1.65, 0.31, 0.55, turn)
  }
  const paint = surface(768, 512, (g, w, h) => {
    g.fillStyle = '#faf9f7'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.27
    g.globalCompositeOperation = 'multiply'
    g.drawImage(assets.concrete_moss.image, 0, 0, w, h)
    for (let i = 0; i < 1210; i++) {
      g.fillStyle = i % 3 ? '#71503164' : '#221b1455'
      g.fillRect(random() * w, h * (0.5 + 0.5 * random() ** 2), 0.7 + random() ** 3 * 16, random() * 2 + 0.4)
    }
  })
  panels.finish(scene, paint)
  for (const sign of [-1, 1]) {
    const p = (x, y, z) => local(sign * (20 + x), y, z)
    const red = 0xb93730,
      steel = 0xa29f92
    rod(p(0, 1.22, -0.915), p(0, 1.22, 0.915), 0.034, red)
    for (const side of [-1, 1]) {
      const v = 0.915 * side
      rod(p(0, 0.025, v), p(0, 1.22, v), 0.034, red)
      rod(p(0, 0.027, v), p(1.02, 0.027, v * 0.89), 0.023, steel)
      rod(p(0, 1.22, v), p(0.52, 1.22, v * 0.96), 0.02, steel)
      rod(p(0.52, 1.22, v * 0.96), p(1.02, 0.027, v * 0.89), 0.023, steel)
      weave([p(0, 0, v), p(1.02, 0, v * 0.89), p(0.52, 1.22, v * 0.96), p(0, 1.22, v)], 3.53, 5.5, 0xe0dccd)
    }
    for (const [x, y, z] of [
      [0.52, 1.22, 0.88],
      [1.02, 0.027, 0.815],
    ])
      rod(p(x, y, -z), p(x, y, z), 0.024, steel)
    weave(
      [p(1.02, 0.027, -0.815), p(1.02, 0.027, 0.815), p(0.52, 1.22, 0.88), p(0.52, 1.22, -0.88)],
      8,
      5.53,
      0xe5deca,
    )
    weave(
      [p(0, 1.22, -0.915), p(0, 1.22, 0.915), p(0.52, 1.22, 0.88), p(0.52, 1.22, -0.88)],
      8,
      2.33,
      0xe5deca,
    )
  }
  for (const path of nurseryFence) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z
      const L = Math.hypot(dx, dz),
        count = Math.ceil(L / 2.64)
      const { local: p } = frame(x, 0, z, Math.atan2(dz, dx))
      for (let j = 0; j < count; j++) {
        const a = (L * j) / count,
          b = (L * (j + 1)) / count
        const y = H(x + (dx * j) / count, z + (dz * j) / count),
          h = H(x + (dx * (j + 1)) / count, z + (dz * (j + 1)) / count)
        const col = 0x415e50
        rod(p(a, y - 0.15, 0), p(a, y + 1.66, 0), 0.044, col)
        if (j === count - 1) rod(p(b, h - 0.15, 0), p(b, h + 1.66, 0), 0.044, col)
        for (const t of [0.132, 1.55]) rod(p(a, y + t, 0), p(b, h + t, 0), 0.024, col)
        weave([p(a, y + 0.132, 0), p(b, h + 0.132, 0), p(b, h + 1.55, 0), p(a, y + 1.55, 0)], 5, 3, col)
      }
    }
  }
  net.finish(scene, wire, { transparent: true, depthWrite: false, forceSinglePass: true })
  const approaches = gates.map((u) => [rinkPoint(u, 14.27), rinkPoint(u, 18.8), rinkPoint(u, 28.6)])
  for (const line of approaches) strip(footway, line, 2.47, 0.066, 0xc8b9a1, 3.1)
  strip(
    footway,
    [
      [65, -141.7],
      [76, -119.3],
      rinkPoint(-23, 19.4),
      approaches[0][1],
      rinkPoint(0, 19.6),
      approaches[1][1],
    ],
    1.91,
    0.054,
    0xb4ab99,
    3.13,
  )
  let last
  for (const [x, z] of lights) {
    const { local: q, box, flood } = frame(x, H(x, z), z, angle)
    rod(q(0, -0.23, 0), q(0, 8.2, 0), 0.097, 0x8b887c)
    box(0, 8.01, 0.25, 1.75, 0.081, 0.075, 0x4d5353)
    for (const k of [-0.52, 0.52]) {
      box(k, 8.27, 0.25, 0.67, 0.42, 0.24, 0x4d5353)
      box(k, 8.484, 0.329, 0.684, 0.025, 0.354, 0x383d40)
      flood(k, 8.26, 0.424, 1)
      rod(q(k, 8.03, 0.34), q(0, 7.44, 0), 0.029, 0x747971)
    }
    let start = q(0, 7.7, 0)
    if (last) {
      let a = last
      for (let i = 1; i <= 8; i++) {
        const b = last.clone().lerp(start, i / 8)
        b.y -= Math.sin((i * Math.PI) / 8) * 0.53
        cable(a, b)
        a = b
      }
    }
    last = start
  }
}
