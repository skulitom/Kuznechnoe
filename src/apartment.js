import * as T from 'three'
import { batch } from './shopBatch.js'
import { flatHeight as H, flatEntry, furniture, walls, openings, rooms } from './flatPlan.js'
import { cloth, flatPaint } from './flatPaint.js'

const enamel = 0xfff7df, brass = 0xd69a45, iron = 0x393334, oak = 0x874528, dark = 0x583126,
  birch = 0xc18851, plaster = 0xefe1bb, steel = 0xa5adae, blue = 0x476b81
const half = Math.PI / 2
const palette = [0x813131, 0x52796d, 0xecc281, 0x395272, 0x927464, 0xe6ddc2, 0xac6c39]

// Keep the warm ceiling lights local to the apartment. Vary skylight at the
// windows and give the jambs, ceilings and furniture a soft contact shadow.
function floorShade(surface) {
  return surface(256, 512, g => {
    g.fillStyle = 'white'
    g.fillRect(0, 0, 256, 512)
    for (const blur of [6, 2]) {
      g.filter = 'blur(' + blur + 'px)'
      g.fillStyle = 'rgba(0,0,0,.24)'
      for (const [l, a, r, b] of Object.values(furniture))
        g.fillRect(20 + l * 34, 310 - b * 34, (r - l) * 34, (b - a) * 34)
    }
  })
}
function lighting(material, lights) {
  material.userData.cabin = true
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, lights)
    shader.vertexShader = 'varying vec3 vFlat;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        vFlat = (instanceMatrix * vec4(transformed,1.)).xyz;
      #else
        vFlat = transformed;
      #endif
      #include <project_vertex>
    `)
    shader.fragmentShader = 'varying vec3 vFlat; uniform float flatDay; uniform sampler2D shadeMap;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 p=vec3(vFlat.xy,-vFlat.z);
        bool leftSide=p.x<3.22;
        float side=leftSide ? min(p.x,3.22-p.x) : min(p.x-3.22,6.28-p.x);
        float ends=abs(abs(p.z)-.76);
        if(abs(p.z)<.76) side=min(p.x,6.28-p.x);
        if(p.z<-.76) ends=min(ends, leftSide ? abs(p.z+3.) : abs(p.z+4.32));
        if(p.z>.76) ends=min(ends, leftSide ? abs(p.z-6.56) : min(abs(p.z-6.56),abs(p.z-3.82)));
        float shade=.65+.35*smoothstep(.0,.34,min(p.y,2.58-p.y));
        if(p.y<.04 || p.y>2.54) shade=.72+.28*smoothstep(.0,.38,min(side,ends));
        else shade*=.8+.2*smoothstep(.0,.25,max(side,ends));
        if(p.y<.04) shade*=texture2D(shadeMap,(vec2(20.,202.)+p.xz*34.)/vec2(256.,512.)).r;
        float reach=leftSide ? max(-p.z-2.8,p.z-3.9) : max(-p.z-1.75,p.z-4.4);
        float sky=smoothstep(0.,2.7,reach)*flatDay;
        float glow=.88+.13*cos(2.02*(p.x-1.6))+.06*cos(2.8*p.z);
        vec3 warm=vec3(1.11,.96,.83)*glow;
        if(p.z>6.59) warm*=.34;
        outgoingLight *= shade*(warm+sky*vec3(.54,.72,.96));
        #include <opaque_fragment>
      `)
  }
}

function fittings(root, map, lights) {
  const b = batch(root)
  const { box, cylinder, produce: oval, panel, label } = b
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const uv = key => {
    const [x, y, w, h] = cloth[key]
    return [x + 0.002, y + 0.002, w - 0.004, h - 0.004]
  }
  const face = (key, x, y, d, w, h, nx, nd, tint) => label(paint, x, y, d, w, h, nx, nd, uv(key), tint)
  const top = (key, x, y, d, w, l, tint) => {
    const a = x - w / 2, c = x + w / 2, s = d - l / 2, t = d + l / 2
    panel(paint, [[a, y, s], [c, y, s], [c, y, t], [a, y, t]], uv(key), tint)
  }
  function rod(x, y, d, dx, dy, dd, r, color) {
    cylinder(x + dx / 2, y + dy / 2, d + dd / 2, r, Math.hypot(dx, dy, dd), color,
      Math.atan2(-dd, dy), -Math.atan2(dx, Math.hypot(dy, dd)))
  }
  function finish() {
    b.finish()
    for (const mesh of root.children) if (mesh.material) lighting(mesh.material, lights)
  }
  return { ...b, oval, face, top, rod, finish }
}

function shell({ box, face, top, cylinder, oval }) {
  const head = flatEntry.height
  // Narrow return alongside the stair wall, then the two different yard setbacks.
  for (const [x, w, lo] of [[1.61, 3.22, -5.25], [4.75, 3.06, -4.32]]) {
    box(x, -0.055, (lo + 8.2) / 2, w, 0.103, 8.2 - lo, birch)
    box(x, H + 0.05, (lo + 8.2) / 2, w, 0.1, 8.2 - lo, 0xfff7e8)
  }
  for (const [name, [l, a, r, b]] of Object.entries(rooms)) {
    const x = (l + r) / 2, d = (a + b) / 2
    top('oak', x, 0, d, r - l, b - a, name === 'balcony' ? 0xd7c7b9 : 0xfff4ed)
    if (name === 'balcony') continue
    const lamps = name === 'hall' ? [1.5, 4.6] : [x]
    for (const u of lamps) {
      const drop = name === 'living' || name === 'kitchen' ? 0.22 : 0.06
      cylinder(u, H - drop / 2, d, 0.022, drop, brass)
      cylinder(u, H - drop, d, 0.15, 0.05, 0xb5844b)
      oval(u, H - drop - 0.035, d, 0.157, 0.084, 0.157, 0xfffada)
    }
  }
  for (const { vertical, at, a, b } of walls) {
    let color = plaster
    if (vertical && at === 0) color = 0xc9d9c7
    if (vertical && at === 6.28) color = a < 0 ? 0xf0d397 : 0xbcd0ce
    if (!vertical && at > 3) color = 0xd1e0d4
    const inner = vertical && at === 0
    const wall = (low, high, y, h, t, c) => {
      const m = (low + high) / 2, l = high - low
      if (vertical) box(inner ? 0.088 : at, y, m, inner ? t + 0.023 : t, h, l, c)
      else box(m, y, at, l, h, t, c)
    }
    // Both rear windows look through the external facade. Extend the living
    // room reveal up to the same plane as the glazed balcony.
    const loggia = !vertical && at === 8.16
    const window = !vertical && at === 6.56 && a === 0
    if (loggia || window) {
      const l = loggia ? 3.41 : 0.52, r = loggia ? 6.08 : 2.56
      wall(a, b, 0.46, 0.92, 0.1, color)
      wall(a, b, 2.46, 0.24, 0.1, color)
      for (const [u, v] of [[a, l], [r, b]]) wall(u, v, 1.63, 1.42, 0.1, color)
      box((l + r) / 2, 0.919, at - 0.055, r - l + 0.16, 0.06, 0.26, enamel)
      if (window) {
        for (const u of [l, r]) box(u, 1.63, 7.38, 0.074, 1.46, 1.64, enamel)
        for (const y of [0.9, 2.36]) box(1.54, y, 7.38, 2.1, 0.062, 1.64, enamel)
        box(1.54, 1.62, 6.53, 0.043, 1.42, 0.083, enamel)
      }
    } else wall(a, b, H / 2, H, 0.1, color)
    wall(a, b, 0.052, 0.102, 0.144, oak)
    wall(a, b, H - 0.032, 0.061, 0.132, enamel)
  }

  for (const { vertical, at, a, b, swing, hinge } of openings) {
    const w = b - a, middle = (a + b) / 2
    const bar = (u, y, v, width, h, depth, c) => vertical
      ? box(at + v, y, u, depth, h, width, c)
      : box(u, y, at + v, width, h, depth, c)
    if (vertical && at === 0) {
      bar(middle, (head + H) / 2, 0.103, w, H - head, 0.092, plaster)
      continue
    }
    bar(middle, (head + H) / 2, 0.006, w, H - head, 0.098, plaster)
    for (const u of [a, b]) bar(u, head / 2, 0, 0.067, head, 0.162, 0x975432)
    bar(middle, head, 0, w + 0.08, 0.073, 0.17, oak)
    bar(middle, 0.009, 0, w, 0.018, 0.107, brass)
    if (!swing) continue
    const v = swing * w / 2
    const light = at < 0 || at === 2.05 || at === 6.56
    bar(hinge, 1.03, v, 0.045, 2.034, w - 0.024, light ? 0xefe4c8 : 0xa86239)
    for (const s of [-1, 1]) {
      for (const [y, h] of [[0.442, 0.623], [1.431, 1.005]])
        bar(hinge + s * 0.024, y, v, 0.009, h, w - 0.231, light ? 0xd6c6a4 : 0x844427)
      bar(hinge + s * 0.047, 0.968, 1.76 * v, 0.078, 0.048, 0.051, brass)
      bar(hinge + s * 0.086, 0.968, 1.65 * v, 0.029, 0.035, 0.145, brass)
    }
  }
  top('rug', 3.02, 0.014, 0, 4.92, 0.99)
  top('rug', 1.8, 0.014, 3.31, 1.98, 3.35)
  top('rug', 1.49, 0.014, -4.3, 1.37, 1.58)
  top('rug', 4.46, 0.014, 2.25, 1.16, 1.79)
  for (const [x, d, w, c] of [[1.54, 6.32, 2.21, 0xa9b9a7], [4.78, -4.14, 2.81, 0xe49674],
    [1.65, -5.11, 1.92, 0xe2b354]]) {
    const nd = d > 0 ? -1 : 1
    cylinder(x, 2.41, d, 0.019, w + 0.23, brass, 0, half)
    if (d < 0) {
      box(x, 1.62, d - 0.077, w, 1.58, 0.037, 0xfffae3)
      face('lace', x, 1.62, d - 0.043, w, 1.58, 0, nd)
      box(x, 0.814, d, w * 0.32, 0.048, 0.26, enamel)
    }
    for (const sign of [-1, 1]) {
      const width = w * (d > 0 ? 0.185 : 0.358)
      const centre = x + (w - width) / 2 * sign
      box(centre, 1.306, d, width, 2.17, 0.069, c)
      face('drape', centre, 1.306, d + nd * 0.038, width, 2.17, 0, nd, c)
    }
  }
}


// The refrigerator, laundry and washing-up area form one continuous run.
// Cabinet fronts face across the room, the cooker turns the corner.
function kitchen({ box, face, cylinder, oval, rod, top }) {
  box(0.39, 0.934, -4.798, 0.562, 1.85, 0.572, 0xc1bbaa)
  for (const [y, h] of [[0.303, 0.543], [1.211, 1.235]]) {
    box(0.686, y, -4.798, 0.05, h, 0.564, enamel)
    box(0.736, y, -4.57, 0.041, 0.196, 0.028, steel)
  }
  for (let i = 0; i < 23; i++) {
    const y = 1.743 - Math.floor(i / 4) * 0.174 - 0.03 * Math.sin(i)
    const d = -4.993 + i % 4 * 0.128 + 0.014 * Math.sin(i * 5)
    if (!(i % 3)) oval(0.724, y, d, 0.016, 0.045, 0.043, palette[i % 7])
    else {
      box(0.72, y, d, 0.019, 0.117, 0.096, palette[i % 7], 0, Math.sin(i) / 8)
      box(0.731, y + 0.009, d, 0.005, 0.064, 0.075, palette[(i + 2) % 7])
      box(0.731, y - 0.037, d, 0.005, 0.01, 0.071, enamel)
    }
  }
  box(0.38, 0.458, -4.21, 0.57, 0.857, 0.565, enamel)
  for (const [x, r, c] of [[0.68, 0.217, steel], [0.701, 0.19, 0xe7dfcd], [0.718, 0.157, iron], [0.73, 0.128, 0x516265]])
    cylinder(x, 0.399, -4.21, r, 0.027, c, 0, half)
  box(0.673, 0.794, -4.331, 0.03, 0.073, 0.22, 0xadc0ba)
  for (const d of [-4.123, -4.006]) cylinder(0.691, 0.79, d, 0.046, 0.046, enamel, 0, half)
  box(0.324, 1.39, -4.21, 0.421, 0.309, 0.548, enamel)
  box(0.543, 1.387, -4.273, 0.021, 0.243, 0.354, 0x2d2c29)
  box(0.559, 1.387, -4.273, 0.019, 0.185, 0.286, 0x454545)
  box(0.546, 1.477, -4.015, 0.023, 0.057, 0.089, 0x505954)
  for (let i = 0; i < 9; i++)
    box(0.548, 1.408 - i % 3 * 0.041, -4.044 + Math.floor(i / 3) * 0.033, 0.02, 0.026, 0.023, steel)

  const board = (y, d, h, w, x = 0.653) => {
    box(x, y, d, 0.04, h, w, 0x713718)
    face('cherry', x + 0.022, y, d, w - 0.023, h - 0.024, 1, 0)
    box(x + 0.026, y, d, 0.014, h * 0.78, w * 0.74, 0x783814)
    face('cherry', x + 0.035, y, d, w * 0.7, h * 0.73, 1, 0)
    box(x + 0.06, y + 0.32 * h, d, 0.043, 0.022, w * 0.39, brass)
  }
  box(0.37, 0.469, -3.495, 0.535, 0.81, 0.85, dark)
  for (const d of [-3.708, -3.28]) {
    board(0.375, d, 0.584, 0.418)
    board(0.77, d, 0.177, 0.418)
  }
  box(0.392, 0.892, -3.495, 0.59, 0.056, 0.85, 0xd5b17c)
  face('tiles', 0.159, 1.251, -3.5, 0.885, 0.7, 1, 0)
  face('tiles', 0.71, 1.2, -3.069, 1.17, 0.729, 0, -1)
  box(0.28, 1.95, -3.78, 0.28, 0.742, 1.435, dark)
  for (const d of [-4.32, -3.24]) board(1.946, d, 0.736, 0.345, 0.428)
  for (const d of [-3.963, -3.602]) {
    box(0.432, 1.95, d, 0.019, 0.686, 0.344, 0x3f392e)
    for (const y of [1.605, 1.91, 2.29])
      box(0.461, y, d, 0.078, 0.028, 0.345, oak)
    for (const z of [d - 0.154, d + 0.154]) box(0.475, 1.95, z, 0.034, 0.736, 0.031, oak)
    box(0.51, 1.706, d + (d < -3.8 ? 0.11 : -0.11), 0.023, 0.122, 0.018, brass)
    for (let i = 0; i < 6; i++) oval(0.445, 1.634 + 0.026 * i, d, 0.03, 0.016, 0.121, 0xebe1c8)
    for (const z of [d - 0.063, d + 0.063]) {
      box(0.455, 2.049, z, 0.049, 0.221, 0.099, 0xae9774)
      box(0.46, 2.166, z, 0.055, 0.028, 0.1, brass)
    }
  }
  box(0.466, 0.925, -3.405, 0.368, 0.02, 0.398, steel)
  box(0.47, 0.937, -3.405, 0.319, 0.007, 0.339, 0x66665a)
  cylinder(0.258, 1.033, -3.4, 0.019, 0.226, steel)
  rod(0.258, 1.15, -3.4, 0.169, -0.026, 0, 0.018, steel)
  cylinder(0.428, 1.1, -3.4, 0.019, 0.063, steel)
  cylinder(0.241, 1.314, -3.707, 0.116, 0.06, steel, 0, half)
  cylinder(0.276, 1.314, -3.707, 0.093, 0.015, iron, 0, half)
  box(0.23, 1.477, -3.707, 0.025, 0.128, 0.031, iron)
  oval(0.461, 1.031, -3.797, 0.107, 0.125, 0.099, enamel)
  rod(0.46, 1.042, -3.73, 0, 0.064, 0.095, 0.034, enamel)
  cylinder(0.462, 1.164, -3.8, 0.055, 0.023, dark)
  oval(0.444, 0.937, -4.214, 0.175, 0.049, 0.16, 0xd59b49)
  for (let i = 0; i < 6; i++)
    oval(0.407 + 0.075 * Math.cos(i * 2), 0.984 + i % 2 * 0.061, -4.21 + 0.094 * Math.sin(i * 2), 0.055, 0.053, 0.057, i % 2 ? 0xf98512 : 0xa8b849)

  box(0.962, 0.47, -3.366, 0.539, 0.862, 0.534, enamel)
  box(0.962, 0.915, -3.369, 0.566, 0.056, 0.567, 0xfffbed)
  for (const x of [0.842, 1.087])
    for (const d of [-3.25, -3.49]) cylinder(x, 0.953, d, 0.101, 0.025, iron)
  for (let j = 0; j < 4; j++) cylinder(0.777 + j * 0.122, 0.801, -3.66, 0.034, 0.057, 0xe0d5bd, half)
  box(0.962, 0.44, -3.642, 0.444, 0.324, 0.032, iron)
  box(0.962, 0.44, -3.665, 0.387, 0.276, 0.021, 0x514944)
  box(0.962, 0.665, -3.691, 0.474, 0.049, 0.084, enamel)
  cylinder(0.856, 1.026, -3.285, 0.134, 0.134, iron)
  cylinder(0.856, 1.098, -3.285, 0.141, 0.021, steel)
  box(1.078, 1.064, -3.285, 0.23, 0.034, 0.042, iron)
  for (let i = 0; i < 3; i++) {
    const x = 0.839 + i * 0.142
    box(x, 1.499, -3.108, 0.128, 0.514, 0.057, [0xad3346, 0xe1ab48, blue][i])
    box(x, 1.332, -3.139, 0.128, 0.03, 0.009, enamel)
    oval(x, 1.774, -3.12, 0.022, 0.021, 0.032, brass)
  }

  // Breakfast table, tea service and a tucked-in spindle chair.
  const x = 2.64, d = -4.72
  box(x, 0.747, d, 0.975, 0.055, 0.641, birch)
  top('lace', x, 0.778, d, 0.973, 0.639, 0xffdfbb)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) box(x + i * 0.411, 0.357, d + j * 0.265, 0.054, 0.718, 0.054, oak)
  for (const u of [2.34, 2.96]) {
    cylinder(u, 0.797, d, 0.118, 0.026, enamel)
    cylinder(u, 0.863, d, 0.055, 0.119, 0x76a2b6)
    cylinder(u, 0.925, d, 0.045, 0.006, dark)
  }
  oval(x, 0.89, d, 0.12, 0.11, 0.12, enamel)
  cylinder(x, 1.001, d, 0.064, 0.022, blue)
  rod(x, 0.876, d, 0.17, 0.086, 0, 0.031, enamel)
  box(2.59, 0.445, -4.352, 0.383, 0.056, 0.384, oak)
  for (const u of [2.43, 2.75]) {
    box(u, 0.455, -4.177, 0.036, 0.915, 0.04, oak)
    box(u, 0.225, -4.513, 0.036, 0.448, 0.04, oak)
  }
  for (const y of [0.74, 0.873]) box(2.59, y, -4.176, 0.355, 0.061, 0.038, birch)
}

function bookcase({ box, face }, name) {
  const [l, a, r, b] = furniture[name]
  const d = (a + b) / 2, w = r - l, x = (l + r) / 2
  box(r - 0.02, 1.14, d, 0.037, 2.26, b - a, dark)
  box(x, 0.32, d, w, 0.582, b - a, dark)
  for (let k = 0; k < 3; k++) {
    const u = a + (k + 0.5) * (b - a) / 3
    face('cherry', l - 0.005, 0.332, u, (b - a) / 3 - 0.023, 0.527, -1, 0)
    box(l - 0.022, 0.477, u, 0.034, 0.025, 0.16, brass)
  }
  for (const z of [a, d, b]) box(x, 1.45, z, w, 1.66, 0.046, oak)
  for (let i = 0; i <= 4; i++) {
    const y = 0.64 + i * 0.397
    box(x, y, d, w + 0.022, 0.052, b - a, oak)
    if (i === 4) break
    for (let j = 0; j < 2; j++) {
      const start = a + j * (b - a) / 2
      if (!j && i === 1) {
        // A little CRT television in a gap on the second shelf.
        const z = start + (b - a) / 4
        box(x - 0.07, y + 0.195, z, 0.348, 0.329, 0.451, 0x302f2f)
        box(x - 0.251, y + 0.195, z, 0.029, 0.256, 0.359, 0x526061)
        box(x - 0.27, y + 0.094, z - 0.194, 0.011, 0.013, 0.013, 0xdf502a)
        continue
      }
      let u = start + 0.043
      for (let k = 0; u < start + (b - a) / 2 - 0.109; k++) {
        const h = 0.209 + 0.108 * Math.sin(9 * k + i + j) ** 2
        const l = 0.029 + 0.048 * Math.cos(k * 3.72 + i) ** 2
        const left = x - 0.144 - 0.026 * Math.sin(k * 3.1 + i)
        box(left + 0.093, y + 0.024 + h / 2, u + l / 2, 0.186, h, l - 0.002, palette[(k * 3 + i + j) % 7])
        box(left - 0.002, y + h * 0.84, u + l / 2, 0.005, 0.014, l * 0.91, 0xddb36a)
        u += l
      }
    }
  }
}

function plant({ cylinder, oval, rod }, x, y, d, size, cactus = false) {
  const r = size * (cactus ? 0.19 : 0.124)
  const soil = y + r * 1.7
  cylinder(x, y + r * 0.84, d, r, r * 1.67, cactus ? 0xb05d3b : enamel)
  cylinder(x, soil, d, r * 1.13, r * 0.27, cactus ? 0xe79558 : 0xe2cca6)
  cylinder(x, soil + r * 0.14, d, r * 0.91, 0.01, dark)
  if (cactus) {
    oval(x, soil + r * 1.25, d, r * 0.67, r * 1.6, r * 0.67, 0x4a8051)
    for (const side of [-1, 1])
      oval(x + side * r * 0.79, soil + r, d, r * 0.34, r, r * 0.37, 0x729142, 0, -side * 0.47)
    oval(x, soil + 2.84 * r, d, 0.031, 0.027, 0.032, 0xdf5283)
    return
  }
  rod(x, soil, d, 0, size * 0.78, 0, 0.011, 0x4f6732)
  for (let i = 0; i < 17; i++) {
    const dx = Math.cos(i * 2.4) * size * 0.157, dd = Math.sin(i * 2.4) * size * 0.157
    const h = soil + size * (0.18 + i * 0.037)
    rod(x, h, d, dx, 0.048, dd, 0.004, 0x567a39)
    oval(x + dx, h + 0.05, d + dd, 0.093 * size, 0.026 * size, 0.072 * size, i % 2 ? 0x497136 : 0x73953e, dd * 3, dx * 3)
  }
}

function lounge(kit) {
  const { box, oval, face, top, cylinder } = kit
  for (const name of ['sofa', 'sofaBed', 'cactusBed', 'catBed']) {
    const [l, a, r, b] = furniture[name]
    const x = (l + r) / 2, d = (a + b) / 2, w = r - l, len = b - a
    const sofa = name === 'sofa' || name === 'sofaBed'
    const c = sofa ? (name === 'sofa' ? 0x7a4841 : blue) : name === 'catBed' ? 0xb68486 : 0x809776
    box(x, 0.23, d, w - 0.052, 0.34, len - 0.026, dark)
    box(x, 0.402, d, w, 0.188, len, c)
    top(sofa ? 'quilt' : 'lace', x, 0.498, d, w - 0.014, len - 0.023, name === 'catBed' ? 0xefbbb8 : 0xe6f0e9)
    if (sofa) {
      box(l + 0.091, 0.557, d, 0.187, 0.828, len, c, 0, 0, 0.067)
      for (const z of [a + 0.079, b - 0.079]) box(x, 0.484, z, w, 0.473, 0.16, c)
      for (const z of [a + 0.43, b - 0.47]) oval(l + 0.293, 0.689, z, 0.103, 0.238, 0.236, 0xdeaf73, 0.21, 0.184)
    } else {
      box(x, 0.451, b, w + 0.023, 0.893, 0.06, oak)
      oval(x, 0.583, b - 0.271, w * 0.43, 0.123, 0.223, enamel)
      box(x, 0.513, a + 0.332, w, 0.037, 0.62, c)
    }
  }
  bookcase(kit, 'cabinet')
  bookcase(kit, 'shelves')
  box(0.188, 1.637, 3.23, 0.037, 0.84, 1.31, dark)
  box(0.208, 1.637, 3.23, 0.016, 0.793, 1.26, 0xe1b471)
  face('painting', 0.22, 1.637, 3.23, 1.19, 0.71, 1, 0)
  // A woven wall hanging above the bed, and a small kitchen-style clock.
  box(6.203, 1.633, 5.26, 0.048, 1.118, 1.821, dark)
  face('rug', 6.176, 1.633, 5.26, 1.786, 1.086, -1, 0, 0xe4bfc0)
  cylinder(6.19, 1.858, 2.261, 0.226, 0.082, oak, 0, half)
  cylinder(6.141, 1.858, 2.261, 0.202, 0.022, enamel, 0, half)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    box(6.124, 1.858 + 0.172 * Math.cos(a), 2.261 + 0.172 * Math.sin(a), 0.01, 0.031, 0.012, dark, 0, a)
  }
  kit.rod(6.117, 1.858, 2.261, 0, 0.052, 0.082, 0.009, iron)
  kit.rod(6.117, 1.858, 2.261, 0, 0.079, -0.127, 0.006, iron)
  box(4.14, 0.77, 3.53, 1.57, 0.072, 0.417, birch)
  for (const x of [3.433, 4.843]) box(x, 0.376, 3.53, 0.066, 0.749, 0.369, oak)
  for (let i = 0; i < 5; i++) plant(kit, 3.547 + i * 0.295, 0.808, 3.53, 0.431 + 0.19 * Math.cos(i * 4) ** 2, true)
  // Low shelves beside the seasonal tree, below the window sill.
  box(2.061, 0.408, 6.164, 1.062, 0.768, 0.391, dark)
  for (const y of [0.115, 0.435, 0.78]) box(2.061, y, 6.131, 1.106, 0.039, 0.423, oak)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 16; i++) {
      const h = 0.185 + 0.074 * Math.sin(i + j) ** 2
      box(1.616 + 0.059 * i, 0.136 + j * 0.322 + h / 2, 5.963, 0.055, h, 0.071, palette[(i + j) % 7])
    }
  plant(kit, 5.75, 0, 7.58, 1.15)
  plant(kit, 3.67, 0, -3.755, 1.42)
  for (let i = 0; i < 3; i++) plant(kit, 3.81 + i * 0.27, 0.95, 8.105, 0.43, true)
  // Mirror, shelf and coats opposite the front door.
  box(6.025, 0.247, 0, 0.394, 0.461, 1.322, dark)
  box(6.123, 1.331, 0, 0.128, 1.764, 1.322, oak)
  box(6.025, 1.344, -0.314, 0.054, 1.502, 0.504, brass)
  box(5.995, 1.346, -0.314, 0.018, 1.437, 0.45, 0xb7c9c9)
  box(6.012, 2.141, 0, 0.429, 0.067, 1.366, birch)
  for (let i = 0; i < 3; i++) {
    const d = 0.112 + i * 0.208
    cylinder(5.961, 1.916, d, 0.019, 0.246, brass, 0, half)
    const color = [blue, 0xc58b40, 0x765345][i]
    oval(5.921, 1.802, d, 0.105, 0.124, 0.151, color)
    box(5.912, 1.364, d, 0.157, 0.791, 0.224, color)
    box(5.823, 1.402, d, 0.018, 0.852, 0.014, dark)
    for (const side of [-1, 1]) oval(5.839, 1.507, d + side * 0.103, 0.067, 0.347, 0.054, color, side * 0.091)
  }
}

function study({ box, face, cylinder, rod, oval }) {
  box(4.87, 0.758, -3.73, 1.8, 0.067, 0.634, oak)
  for (const x of [4.091, 5.65]) box(x, 0.367, -3.734, 0.064, 0.735, 0.58, dark)
  for (let i = 0; i < 3; i++) {
    const y = 0.178 + i * 0.212
    box(5.45, y, -3.743, 0.377, 0.195, 0.573, birch)
    box(5.45, y, -3.441, 0.142, 0.019, 0.03, brass)
  }
  box(4.871, 1.129, -3.857, 0.55, 0.387, 0.052, enamel)
  box(4.871, 1.136, -3.824, 0.501, 0.327, 0.019, iron)
  face('painting', 4.871, 1.136, -3.811, 0.482, 0.312, 0, 1, 0xbde2ff)
  cylinder(4.871, 0.875, -3.86, 0.04, 0.182, steel)
  cylinder(4.871, 0.807, -3.86, 0.123, 0.031, steel)
  box(4.861, 0.817, -3.581, 0.451, 0.041, 0.156, 0xd9d6c9)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 14; i++) box(4.67 + i * 0.029, 0.843, -3.634 + 0.03 * j, 0.025, 0.01, 0.023, steel)
  oval(5.236, 0.816, -3.549, 0.043, 0.028, 0.066, iron)
  for (const u of [4.487, 5.251]) {
    box(u, 0.954, -3.841, 0.136, 0.321, 0.171, dark)
    for (const y of [0.892, 1.031]) cylinder(u, y, -3.744, 0.049, 0.026, iron, half)
  }
  box(5.507, 0.892, -3.733, 0.33, 0.188, 0.366, 0xd4caba)
  box(5.507, 0.868, -3.547, 0.294, 0.051, 0.017, iron)
  box(5.507, 0.855, -3.474, 0.247, 0.009, 0.155, enamel)
  rod(4.18, 0.799, -3.67, 0, 0.516, -0.17, 0.017, enamel)
  rod(4.18, 1.315, -3.84, 0.204, 0.159, 0.229, 0.017, enamel)
  oval(4.395, 1.447, -3.604, 0.092, 0.069, 0.118, enamel, 0, -0.403)
  cylinder(4.841, 0.234, -3.155, 0.052, 0.444, iron)
  for (let i = 0; i < 5; i++)
    rod(4.841, 0.102, -3.155, 0.303 * Math.cos(i * 1.257), -0.059, 0.303 * Math.sin(i * 1.257), 0.025, iron)
  oval(4.841, 0.475, -3.143, 0.277, 0.082, 0.263, 0x29272a)
  box(4.841, 0.738, -2.946, 0.14, 0.523, 0.044, iron)
  oval(4.841, 0.932, -2.932, 0.258, 0.322, 0.077, 0x272629)
}


function bathroom({ box, cylinder, oval, rod, face }) {
  for (const [d, span] of [[-1.285, 0.935], [-2.405, 1.08]]) {
    for (let i = 0; i < 2; i++) {
      face('tiles', 0.158, 0.561 + i * 1.051, d, span, 1.057, 1, 0)
      face('tiles', 1.063, 0.561 + 1.051 * i, d - span / 2, 1.91, 1.053, 0, 1)
    }
  }
  box(0.477, 0.263, -2.402, 0.742, 0.499, 1.034, enamel)
  box(0.491, 0.517, -2.402, 0.599, 0.014, 0.867, 0xb0c7ca)
  box(0.49, 0.529, -2.403, 0.545, 0.015, 0.82, 0xdae6de)
  cylinder(0.222, 1.228, -2.794, 0.018, 1.375, steel)
  rod(0.222, 1.912, -2.794, 0.167, 0.119, 0, 0.019, steel)
  cylinder(0.392, 2.02, -2.794, 0.088, 0.038, steel, 0, -0.25)
  box(1.21, 0.509, -2.811, 0.412, 0.693, 0.272, enamel)
  oval(1.205, 0.845, -2.771, 0.269, 0.086, 0.174, enamel)
  oval(1.205, 0.898, -2.762, 0.214, 0.039, 0.134, 0xbdd2cd)
  box(1.208, 1.591, -2.913, 0.557, 0.73, 0.047, enamel)
  box(1.208, 1.591, -2.886, 0.504, 0.669, 0.015, 0xa6c4c9)
  cylinder(1.21, 0.974, -2.888, 0.018, 0.184, steel)
  rod(1.21, 1.055, -2.888, 0, 0, 0.133, 0.014, steel)
  const d = -1.285
  box(0.292, 0.625, d, 0.182, 0.375, 0.415, enamel)
  cylinder(0.288, 0.817, d, 0.032, 0.016, steel)
  cylinder(0.487, 0.168, d, 0.134, 0.33, enamel)
  oval(0.518, 0.336, d, 0.285, 0.114, 0.207, enamel)
  oval(0.547, 0.427, d, 0.241, 0.04, 0.192, 0x87a3a0)
  oval(0.547, 0.451, d, 0.183, 0.025, 0.129, 0xdde4d8)
  cylinder(0.934, 0.704, -0.884, 0.071, 0.127, enamel, 0, half)
  box(0.935, 0.616, -0.954, 0.124, 0.183, 0.005, enamel)
}

// A little fir with layered branches, coloured lights and a Ded Moroz
// figurine. All ornaments share the same three draw calls as the tree.
function winter(kit) {
  const { box, cylinder, rod, oval } = kit
  const x = 0.85, d = 5.682
  cylinder(x, 1.015, d, 0.039, 2.03, dark)
  const lights = [0xf52838, 0xffbe4f, 0x2bdb90, 0x7196ff, 0xe0a1ff].map(c => new T.Color(c).multiplyScalar(3))
  for (let i = 0; i < 12; i++) {
    const y = 0.36 + i * 0.141, size = 0.573 - i * 0.039
    for (let k = 0; k < 11; k++) {
      const angle = i * 1.381 + k * 2 * Math.PI / 11
      const du = Math.sin(angle) * size, dv = Math.cos(angle) * size
      rod(x, y + 0.135, d, du, -0.161, dv, 0.043 + size * 0.062, k % 2 ? 0x184233 : 0x113328)
      oval(x + du * 0.56, y + 0.068, d + dv * 0.56, size * 0.43, 0.15, size * 0.43, k % 3 ? 0x103625 : 0x205139)
      if (k % 3 === 0) {
        const r = (i + k) % 3 ? 0.028 : 0.058
        oval(x + du, y - 0.048, d + dv, r, r * 1.12, r, lights[(k * 2 + i) % lights.length])
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5
    box(x + Math.sin(a) * 0.064, 2.108 + Math.cos(a) * 0.064, d, 0.065, 0.179, 0.055, lights[0], 0, 0, -a)
  }
  oval(x, 2.108, d - 0.034, 0.065, 0.065, 0.034, lights[1])
  const u = x + 0.297, z = d - 0.502, red = 0xb6232b
  cylinder(u, 0.018, z, 0.195, 0.03, enamel)
  oval(u, 0.278, z, 0.158, 0.292, 0.139, enamel)
  oval(u, 0.61, z, 0.109, 0.121, 0.104, 0xeab88e)
  oval(u, 0.521, z - 0.076, 0.1, 0.121, 0.068, enamel)
  cylinder(u, 0.725, z, 0.098, 0.094, red)
  cylinder(u, 0.689, z, 0.124, 0.04, enamel)
  for (const s of [-1, 1]) {
    oval(u + s * 0.037, 0.632, z - 0.098, 0.01, 0.01, 0.01, iron)
    oval(u + s * 0.14, 0.405, z, 0.053, 0.132, 0.065, enamel, 0, s * 0.38)
  }
  oval(u + 0.163, 0.187, z - 0.063, 0.083, 0.13, 0.088, red)
}

export function apartment(root, surface) {
  const lights = { flatDay: { value: 1 }, shadeMap: { value: floorShade(surface) } }
  const map = flatPaint(surface)
  const kit = fittings(root, map, lights)
  shell(kit)
  kitchen(kit)
  lounge(kit)
  study(kit)
  bathroom(kit)
  kit.finish()
  const tree = new T.Group(), ficus = new T.Group()
  root.add(tree, ficus)
  return state => {
    tree.visible = state.season === 3
    ficus.visible = !tree.visible
    const corner = tree.visible ? tree : ficus
    if (!corner.children.length) {
      const plants = fittings(corner, map, lights)
      if (tree.visible) winter(plants)
      else plant(plants, 0.85, 0, 5.682, 1.65)
      plants.finish()
    }
    lights.flatDay.value = { night: 0, evening: 0.36, morning: 0.67 }[state.timeOfDay] ?? 1
  }
}
