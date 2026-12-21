import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const cream = 0xfff3db, ink = 0x221b24
// Base, markings and eyes. The mask is painted in model space, so it
// follows the head when the cat looks up or leans into a stroke.
const coats = {
  ginger: [0xf49a41, 0xa13d17, 0x8fb64b],
  smoke: [0x9397a5, 0x464052, 0xb9db76],
  tuxedo: [0x333442, 0x161821, 0xffbd3e],
  calico: [0xfff1d8, 0x392c31, 0x95b061],
  brown: [0xb38159, 0x402b26, 0x9ac78a],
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
  root.add(new T.Mesh(geo, new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
  })))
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
  // Only the nearest cat is visible. Share one material with the glove,
  // including when it moves from one cat to another.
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
    if (state.weather === 'rain') ground.value.multiplyScalar(0.78)
  }
  return { material, heart, update }
}

export function catModel(root, coat, material) {
  const [fur, dark, iris] = coats[coat]
  const tabby = coat !== 'tuxedo' && coat !== 'calico'
  const shade = (x, y, z) => {
    if (coat === 'calico') {
      if (x + 0.053 * Math.sin(y * 50 + z * 14) > 0.063) return 0xe48334
      if (x + 0.069 * Math.cos(z * 28 + y * 19) < -0.062) return dark
    }
    if (tabby && Math.cos(y * 97 + z * 26 - 240 * x * x) > 0.55) return dark
    return fur
  }
  contact(root)
  const body = sculpt(root, material)
  body.oval(shade, 0, 0.157, -0.043, 0.113, 0.157, 0.159, 0, 40)
  body.oval(shade, 0, 0.259, 0.028, 0.099, 0.145, 0.109, 0, 40)
  body.oval(cream, 0, 0.271, 0.082, 0.076, 0.106, 0.066)
  for (const s of [-1, 1]) {
    body.oval(shade, s * 0.081, 0.105, -0.04, 0.064, 0.101, 0.11, -s * 0.17, 28)
    body.oval(cream, s * 0.095, 0.025, 0.049, 0.038, 0.028, 0.076)
    body.oval(shade, s * 0.049, 0.151, 0.093, 0.036, 0.137, 0.041, -s * 0.05, 28)
    body.oval(cream, s * 0.044, 0.062, 0.1, 0.034, 0.055, 0.041)
    body.oval(cream, s * 0.044, 0.029, 0.122, 0.04, 0.031, 0.048)
    for (let j = -1; j <= 1; j++)
      body.oval(cream, s * 0.044 + j * 0.019, 0.019, 0.153 - j * j * 0.006, 0.017, 0.021, 0.022)
  }
  body.finish()

  // A curved ringed tail comes around the haunch. Weight movement toward
  // the free end of the tube so the root never slides off the body.
  const tail = sculpt(root, material)
  const curve = new T.CatmullRomCurve3([
    [0, 0.082, -0.148], [0.105, 0.045, -0.199], [0.19, 0.037, -0.101],
    [0.183, 0.039, 0.051], [0.145, 0.055, 0.158], [0.072, 0.067, 0.196],
  ].map(p => new T.Vector3(...p)))
  tail.add(new T.TubeGeometry(curve, 42, 0.028, 10, false), (x, y, z, i) =>
    i >= 38 * 11 ? cream : Math.floor(i / 33) % 2 ? dark : fur)
  tail.oval(cream, 0.072, 0.067, 0.196, 0.028, 0.028, 0.028)
  const plume = tail.finish()
  const pos = plume.geometry.attributes.position, rest = pos.array.slice()

  const neck = group(root, 0, 0.371, 0.064)
  neck.rotation.order = 'YXZ'
  const head = sculpt(neck, material)
  const face = (x, y, z) => {
    const a = Math.abs(x)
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
    gaze.oval(iris, x, -0.001, 0.095, 0.0215, 0.018, 0.01)
    gaze.oval(0x14121b, x - s * 0.002, 0, 0.101, 0.011, 0.018, 0.006)
    gaze.oval(glint, x - 0.004, 0.007, 0.107, 0.0042, 0.0042, 0.002)
    gaze.oval(cream, x + 0.005, -0.005, 0.107, 0.0018, 0.0018, 0.001)
    lids.line(ink, 0.0025, [x - 0.018, 0.006, 0.098], [x, 0.014, 0.099], [x + 0.018, 0.006, 0.098])
    head.oval(cream, s * 0.019, -0.025, 0.097, 0.032, 0.023, 0.022)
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

  return (time, look, tilt, rub, phase) => {
    const blink = Math.max(0, 1 - Math.abs(time % 4.3 - 2.5) * 10)
    const shut = Math.max(blink, rub)
    eyes.scale.y = 1 - 0.98 * shut
    closed.visible = shut > 0.73
    eyes.visible = !closed.visible
    neck.position.y = 0.371 + 0.004 * Math.sin(time * 3) + rub * 0.017
    neck.rotation.set(-tilt - rub * 0.16, look, 0.045 * Math.sin(time * 1.47) + rub * (0.17 + 0.12 * Math.sin(phase)), 'YXZ')
    const sway = Math.sin(time * 2.1) * 0.05
    for (let i = 0; i < pos.count; i++) {
      const k = 3 * i, weight = Math.max(0, (rest[k + 2] + 0.04) / 0.264) ** 2
      pos.setXYZ(i, rest[k] + weight * sway, rest[k + 1] + weight * (0.013 + 0.036 * rub), rest[k + 2])
    }
    pos.needsUpdate = true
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
