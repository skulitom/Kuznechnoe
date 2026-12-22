import * as T from 'three'
import { raining } from './conditions.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const cream = 0xfff3db, ink = 0x221b24
// Base, markings and eyes. The mask is painted in model space, so it
// follows the head when the cat looks up or leans into a stroke.
const coats = {
  black: [0x26242e, 0x1b1a21, 0xebc545],
  ginger: [0xf49a41, 0xa13d17, 0x8fb64b],
  smoke: [0x9397a5, 0x464052, 0xb9db76],
  tuxedo: [0x333442, 0x161821, 0xffbd3e],
  calico: [0xfff1d8, 0x392c31, 0x95b061],
  brown: [0xb38159, 0x402b26, 0x9ac78a],
  silver: [0xe4e4ea, 0x727b94, 0x72d8be],
  tortie: [0x483237, 0xe58840, 0xffbe42],
  midnight: [0x3a4054, 0x232432, 0xd9ee76],
  snow: [0xfffaf0, 0xe1dbd7, 0x69caff],
  biscuit: [0xe8bc89, 0xb97250, 0x87c498],
  slate: [0x718496, 0x303848, 0xd8aa49],
  seal: [0xe9d9c3, 0x49383b, 0x75bcff],
  honey: [0xffcd66, 0xd76e28, 0xa2c949],
  magpie: [0xfff6e6, 0x262433, 0x93cdff],
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Merge the small facial features and markings by moving part. One mesh
// per eyelid pair, head, body and tail keeps a close-up inexpensive.
function sculpt(parent, material) {
  const parts = []
  function add(geo, paint) {
    const p = geo.attributes.position, rgb = []
    const c = new T.Color()
    for (let i = 0; i < p.count; i++) {
      const tint = typeof paint === 'function' ? paint(p.getX(i), p.getY(i), p.getZ(i), i) : paint
      c.set(tint)
      rgb.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    parts.push(geo)
  }
  function oval(paint, x, y, z, w, h, depth, tilt = 0, detail = 16) {
    add(new T.SphereGeometry(1, detail, Math.ceil(detail * 0.72))
      .scale(w, h, depth).rotateZ(tilt).translate(x, y, z), paint)
  }
  function line(color, radius, ...points) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, points.length * 3, radius, 6, false), color)
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  return { add, oval, line, finish }
}

function contact(root) {
  const geo = new T.RingGeometry(0, 1, 32, 9)
  const p = geo.attributes.position, rgba = []
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i))
    // Neutral contact darkening cannot brighten blue shadows at night.
    rgba.push(0, 0, 0, 0.72 * (1 - r * r) ** 2)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  geo.scale(0.32, 0.39, 1).rotateX(-Math.PI / 2).translate(0, 0.009, -0.009)
  const shadow = new T.Mesh(geo, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
  }))
  root.add(shadow)
  return shadow
}

// Approximate bounce from the surface under each cat in linear RGB.
// Only the indirect light picks up ground colour. The sun, shadows,
// weather and time of day come from the same lights as the street.
const bounce = {
  gravel: new T.Color(0.81, 0.74, 0.68),
  sand: new T.Color(1.04, 0.91, 0.75),
  asphalt: new T.Color(0.62, 0.64, 0.68),
  paving: new T.Color(0.86, 0.83, 0.8),
  grass: new T.Color(0.61, 0.78, 0.49),
  leaves: new T.Color(0.81, 0.65, 0.45),
  snow: new T.Color(1.24, 1.33, 1.47),
}

export function catLighting() {
  // Each cat and its petting glove share a material. Two cats in view
  // can be on different surfaces, at different heights.
  const material = new T.MeshLambertMaterial({ vertexColors: true, color: 0xeeeeee })
  const heart = new T.MeshBasicMaterial({ color: 0xff4767, side: T.DoubleSide })
  const ground = { value: new T.Color() }
  const level = { value: 0 }
  material.onBeforeCompile = shader => {
    shader.uniforms.catGround = ground
    shader.uniforms.catLevel = level
    shader.fragmentShader = 'uniform vec3 catGround; uniform float catLevel;\n' +
      shader.fragmentShader.replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        float down = .5 - .5 * (normal * mat3(viewMatrix)).y;
        float abovePaws = cameraPosition.y - (vViewPosition * mat3(viewMatrix)).y - catLevel;
        float contact = smoothstep(.012, .19, abovePaws);
        reflectedLight.indirectDiffuse *= mix(vec3(.95), catGround, down) * (.58 + .42 * contact);
        // Soft sky reflection at grazing angles keeps dark fur legible.
        float rim = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
        reflectedLight.indirectDiffuse += vec3(.036) * rim * rim * (1. - down) * contact;
      `)
  }
  function update(cat, state) {
    level.value = cat.y
    const autumn = state.season === 2 && cat.surface === 'grass'
    const surface = state.season === 3 ? 'snow' : autumn ? 'leaves' : cat.surface
    ground.value.copy(bounce[surface])
    if (raining(state.weather)) ground.value.multiplyScalar(0.78)
  }
  return { material, heart, update }
}

// The stride clock measures distance along the path in 36 cm cycles.
// Each paw stays planted for 60% of a cycle, then lifts and swings
// forward. The hind paw follows the print of the forepaw on its side.
function leg(root, material, shade, side, front, paws) {
  const limb = group(root)
  const offset = (side > 0 ? 0.5 : 0) + (front ? 0.18 : 0)
  function segment(color, radius, depth) {
    const shape = sculpt(limb, material)
    // Sample the fur at the real limb scale before stretching this unit
    // segment. Otherwise a small calico patch repeats down the leg.
    const paint = color === shade ? (x, y, z) => shade(x + side * 0.045, y * 0.077, z) : color
    shape.oval(paint, 0, 0, 0, radius, 1, depth, 0, 24)
    const mesh = shape.finish()
    return (y, z, endY, endZ) => {
      mesh.position.set(0, (y + endY) / 2, (z + endZ) / 2)
      mesh.rotation.x = Math.atan2(z - endZ, y - endY)
      mesh.scale.y = Math.hypot(y - endY, z - endZ) / 2 + radius * 0.85
    }
  }
  const upper = segment(shade, front ? 0.036 : 0.059, front ? 0.043 : 0.077)
  const shin = segment(front ? paws : shade, 0.029, 0.031)
  const heel = front ? null : segment(paws, 0.023, 0.024)
  const toes = sculpt(limb, material)
  toes.oval(paws, 0, 0.028, 0, 0.036, 0.028, 0.047)
  for (let j = -1; j <= 1; j++)
    toes.oval(paws, j * 0.017, 0.019, 0.03 - j * j * 0.006, 0.016, 0.019, 0.021)
  const paw = toes.finish()
  return (rise, stride, cycle, bob) => {
    const t = (cycle + offset) % 1
    const swing = Math.max(0, (t - 0.6) / 0.4)
    const lift = 0.049 * Math.sin(Math.PI * swing) ** 2 * stride
    const step = 0.36 * (0.3 - t + swing * swing * (3 - 2 * swing)) * stride
    const z = (front ? 0.122 + 0.026 * rise : 0.049 - 0.173 * rise) + step
    paw.position.set(0, lift, z)
    if (front) {
      limb.position.x = side * (0.046 + 0.009 * rise)
      const elbow = 0.091 + 0.012 * rise + step * 0.46 - lift
      upper(0.252 + bob, 0.083 + rise * 0.045, 0.117 + lift, elbow)
      shin(0.117 + lift, elbow, 0.035 + lift, z - 0.014)
    } else {
      limb.position.x = side * (0.084 - 0.027 * rise)
      const knee = 0.004 - rise * 0.081 + step * 0.52 + lift
      const hock = z - 0.067 - lift * 0.4
      upper(0.153 + rise * 0.097 - bob, -0.075 - 0.063 * rise, 0.07 + rise * 0.078 + lift, knee)
      shin(0.07 + rise * 0.078 + lift, knee, 0.038 + rise * 0.043 + lift, hock)
      heel(0.038 + rise * 0.043 + lift, hock, 0.032 + lift, z)
    }
  }
}

// Bend the same rings from a seated curl around the paws to an upright
// tail with a hooked tip. Integrating the tangent keeps its length fixed.
function ringedTail(root, material, fur, dark, tipColor) {
  const rings = 32, sides = 10
  const geometry = new T.CylinderGeometry(1, 1, 1, sides, rings, true)
  const tail = sculpt(root, material)
  const band = 3 * (sides + 1)
  tail.add(geometry, (x, y, z, i) => i < band ? tipColor : Math.floor(i / band) % 2 ? dark : fur)
  const plume = tail.finish().geometry
  const { position, normal } = plume.attributes
  const circle = Array.from({ length: sides + 1 }, (_, j) => {
    const a = j * Math.PI * 2 / sides
    return [Math.sin(a), Math.cos(a)]
  })
  const cap = sculpt(root, material)
  cap.oval(tipColor, 0, 0, 0, 0.025, 0.025, 0.025)
  const tip = cap.finish()
  plume.boundingSphere = new T.Sphere(new T.Vector3(0, 0.29, -0.13), 0.74)
  return (rise, time, rub, bob) => {
    let x = 0, y = 0.082 + rise * 0.163 - bob, z = -0.156 - rise * 0.091
    const wave = Math.sin(time * 2.1)
    for (let i = 0; i <= rings; i++) {
      const t = i / rings
      const curl = 1.33 + 2.9 * t + 0.27 * wave * t * t
      const a = curl * (1 - rise) + rise * (0.22 + 0.38 * Math.sin(time * 2.3 - t * 3))
      const angle = -0.5 * Math.max(0, 1 - 3 * t) + (0.26 + 0.45 * rub) * t ** 4
      const e = angle * (1 - rise) + rise * (0.47 + 1.6 * t + 0.21 * wave * t)
      const sa = Math.sin(a), ca = Math.cos(a), se = Math.sin(e), ce = Math.cos(e)
      if (i) {
        x += 0.016 * sa * ce
        y += 0.016 * se
        z -= 0.016 * ca * ce
      }
      const radius = 0.031 - 0.006 * t
      for (let j = 0; j <= sides; j++) {
        const k = (rings - i) * (sides + 1) + j
        const [u, v] = circle[j]
        const nx = ca * u - sa * se * v, ny = ce * v, nz = sa * u + ca * se * v
        normal.setXYZ(k, nx, ny, nz)
        position.setXYZ(k, x + radius * nx, y + radius * ny, z + radius * nz)
      }
    }
    tip.position.set(x, y, z)
    position.needsUpdate = normal.needsUpdate = true
  }
}

export function catModel(root, coat, material) {
  const [fur, dark, iris] = coats[coat]
  const tabby = !['tuxedo', 'calico', 'magpie', 'seal', 'snow'].includes(coat)
  const mottled = (x, y, z) => Math.sin(43 * x + 26 * z) + Math.cos(58 * y - 31 * x) > 0.62
  const shade = (x, y, z) => {
    if (coat === 'tortie') return mottled(x, y, z) ? dark : fur
    if (coat === 'magpie' && y > -0.015 + 0.055 * Math.cos(z * 31 + x * 17)) return dark
    if (coat === 'calico') {
      if (x + 0.053 * Math.sin(y * 50 + z * 14) > 0.063) return 0xe48334
      if (x + 0.069 * Math.cos(z * 28 + y * 19) < -0.062) return dark
    }
    if (tabby && Math.cos(y * 97 + z * 26 - 240 * x * x) > 0.55) return dark
    return fur
  }
  const shadow = contact(root)
  const belly = group(root)
  const body = sculpt(belly, material)
  body.oval(shade, 0, 0, 0, 0.113, 0.157, 0.159, 0, 40)
  body.finish()
  const chest = group(root)
  const bib = sculpt(chest, material)
  bib.oval(shade, 0, 0, 0, 0.099, 0.145, 0.109, 0, 40)
  if (coat !== 'black') bib.oval(cream, 0, 0.012, 0.054, 0.076, 0.106, 0.066)
  bib.finish()
  const paws = coat === 'black' ? fur : cream
  const legs = []
  for (const side of [-1, 1]) {
    legs.push(leg(root, material, shade, side, true, paws), leg(root, material, shade, side, false, paws))
  }
  const darkTail = coat === 'seal' || coat === 'magpie'
  const tail = ringedTail(root, material, darkTail ? dark : fur, dark, darkTail ? dark : paws)

  const neck = group(root, 0, 0.371, 0.064)
  neck.rotation.order = 'YXZ'
  const head = sculpt(neck, material)
  const face = (x, y, z) => {
    const a = Math.abs(x)
    if (coat === 'black') return fur
    if (coat === 'seal') return a * a + (y + 0.016) ** 2 < 0.007 ? dark : fur
    if (coat === 'magpie') return y > 0.045 || (x < -0.014 && y > -0.036) ? dark : fur
    if (coat === 'tortie') return x > 0.013 && mottled(x, y, z) ? dark : fur
    if (y < -0.042 || (z > 0.046 && a < 0.011 - 0.46 * y)) return cream
    if (!tabby) return coat === 'calico' ? (x > 0 ? dark : 0xe48334) : fur
    if (y > 0.029 && a < 0.066 && Math.sin(235 * (a - 0.3 * y)) > 0.3) return dark
    if (a > 0.068 && y < 0.023 && Math.cos(240 * (y - 0.47 * a)) > 0.15) return dark
    return fur
  }
  head.oval(face, 0, 0, 0, 0.113, 0.096, 0.099, 0, 72)
  const eyes = group(neck, 0, 0.008, 0)
  const gaze = sculpt(eyes, material)
  const lids = sculpt(neck, material)
  // Small, bright reflections still go through the outdoor lighting pass.
  const glint = new T.Color(3, 3, 3)
  for (const s of [-1, 1]) {
    const ear = coat === 'calico' && s < 0 ? 0xe48334 : dark
    // Tapered ears with inset pink folds.
    for (const inner of [false, true]) {
      const cone = new T.CylinderGeometry(0.1, 1, inner ? 0.067 : 0.098, 8)
      cone.scale(inner ? 0.026 : 0.048, 1, inner ? 0.013 : 0.038)
        .rotateZ(-s * 0.27).translate(s * 0.079, inner ? 0.091 : 0.086, inner ? 0.029 : 0.002)
      head.add(cone, inner ? 0xef9c91 : ear)
    }
    const x = s * 0.047
    gaze.oval(ink, x, 0, 0.091, 0.025, 0.021, 0.012, s * 0.14)
    gaze.oval(coat === 'magpie' && s < 0 ? 0xf6bb54 : iris, x, -0.001, 0.095, 0.0215, 0.018, 0.01)
    gaze.oval(0x14121b, x - s * 0.002, 0, 0.101, 0.011, 0.018, 0.006)
    gaze.oval(glint, x - 0.004, 0.007, 0.107, 0.0042, 0.0042, 0.002)
    gaze.oval(cream, x + 0.005, -0.005, 0.107, 0.0018, 0.0018, 0.001)
    lids.line(ink, 0.0025, [x - 0.018, 0.006, 0.098], [x, 0.014, 0.099], [x + 0.018, 0.006, 0.098])
    head.oval(coat === 'black' ? 0x373440 : cream, s * 0.019, -0.025, 0.097, 0.032, 0.023, 0.022)
    head.line(0x4c3031, 0.0016, [0, -0.023, 0.118], [s * 0.012, -0.033, 0.118], [s * 0.024, -0.03, 0.118])
    for (let i = -1; i <= 1; i++) {
      head.oval(0x65483b, s * (0.031 + i * 0.004), -0.023 + i * 0.006, 0.117, 0.0015, 0.0015, 0.0015)
      head.line(0xfff5df, 0.00087, [0.037 * s, -0.023 + i * 0.005, 0.114],
        [0.101 * s, -0.019 + i * 0.014, 0.122], [0.169 * s, -0.027 + i * 0.026, 0.105])
    }
  }
  head.oval(0xca6c69, 0, -0.015, 0.117, 0.013, 0.009, 0.008)
  head.finish()
  gaze.finish()
  const closed = lids.finish()

  return (time, look, tilt, rub, phase, rise, stride, cycle) => {
    const bob = 0.008 * Math.sin(cycle * 4 * Math.PI) * stride
    shadow.scale.set(1 - 0.14 * rise, 1, 1 + 0.26 * rise)
    shadow.material.opacity = 1 - 0.27 * rise
    belly.position.set(0, 0.157 + 0.079 * rise - bob, -0.043 - 0.014 * rise)
    belly.scale.set(1 - 0.11 * rise, 1 - 0.36 * rise, 1 + 0.23 * rise)
    chest.position.set(0, 0.259 - 0.012 * rise + bob, 0.028 + 0.09 * rise)
    chest.rotation.x = 0.54 * rise
    chest.scale.y = 1 - 0.14 * rise
    for (const pose of legs) pose(rise, stride, cycle, bob)
    tail(rise, time, rub, bob)
    const blink = Math.max(0, 1 - Math.abs(time % 4.3 - 2.5) * 10)
    const shut = Math.max(blink, rub)
    eyes.scale.y = 1 - 0.98 * shut
    closed.visible = shut > 0.73
    eyes.visible = !closed.visible
    neck.position.set(0, 0.371 - 0.042 * rise + bob + 0.004 * Math.sin(time * 3) + rub * 0.017,
      0.064 + rise * 0.141)
    neck.rotation.set(-tilt - rub * 0.16, look, 0.045 * Math.sin(time * 1.47) + rub * (0.17 + 0.12 * Math.sin(phase)), 'YXZ')
  }
}

// A knitted glove and cuff, with the wrist trailing out of frame.
// The fingertips touch the forehead between the ears.
export function petModel(root, material, heartMaterial) {
  const glove = group(root)
  const hand = sculpt(glove, material)
  const wool = 0x215367
  hand.oval(wool, 0.051, 0.015, 0, 0.079, 0.039, 0.049, 0.19)
  hand.oval(0x183f51, 0.049, 0.002, 0.039, 0.041, 0.022, 0.022, 0.22)
  const sleeve = new T.CylinderGeometry(0.083, 0.05, 0.69, 20)
  sleeve.rotateZ(-Math.PI * 0.5).translate(0.505, 0.026, 0)
  hand.add(sleeve, 0x244459)
  for (let j = 0; j < 9; j++) {
    const band = new T.CylinderGeometry(0.057, 0.057, 0.008, 22, 1, j !== 0 && j !== 8)
    band.rotateZ(-Math.PI * 0.5).translate(0.10 + j * 0.008, 0.026, 0)
    hand.add(band, j === 2 || j === 5 ? 0xfbc758 : 0x38728a)
  }
  hand.finish()
  const outline = new T.Shape()
  outline.moveTo(0, -0.9)
  outline.bezierCurveTo(-0.28, -0.61, -1, -0.11, -1, 0.39)
  outline.bezierCurveTo(-1, 0.98, -0.28, 1.14, 0, 0.64)
  outline.bezierCurveTo(0.28, 1.14, 1, 0.98, 1, 0.39)
  outline.bezierCurveTo(1, -0.11, 0.28, -0.61, 0, -0.9)
  const heart = new T.Mesh(new T.ShapeGeometry(outline), heartMaterial)
  root.add(heart)
  return (rub, phase, progress) => {
    glove.visible = heart.visible = rub > 0
    glove.rotation.y = -0.64
    glove.rotation.z = 0.13 + Math.cos(phase) * 0.11
    glove.position.set(0.014 + (1 - rub) * 0.47, 0.495 + 0.013 * Math.cos(phase), 0.091 + 0.047 * Math.sin(phase))
    heart.position.set(-0.158 + 0.013 * Math.sin(phase), 0.488 + progress * 0.122, 0.051)
    heart.scale.setScalar(rub * (0.039 + 0.004 * Math.cos(2 * phase)))
    heart.rotation.set(-0.37, 0, 0.19)
  }
}
