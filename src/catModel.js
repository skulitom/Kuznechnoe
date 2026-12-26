import { morsel } from './foodModel.js'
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
  cream: [0xf8e3c2, 0xdcae78, 0x7fb573],
  apricot: [0xf8c794, 0xe08a50, 0x8fb0a0],
  ash: [0xcbc6c0, 0x8b837f, 0xd3c04e],
  soot: [0x4d4c54, 0x2d2c33, 0xf2a53a],
  patches: [0xf7f0e4, 0x8793a3, 0xa9bd58],
  brick: [0xb5583c, 0x702f22, 0xe3b84e],
  chocolate: [0x70492f, 0x40281c, 0xa6c65c],
  lynx: [0xcfb389, 0x5b4531, 0xb9c65a],
  ember: [0x3a3034, 0xc4532a, 0xffab36],
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// The cats are some hundreds of ovals in a few tints. Work each kind out once.
const balls = new Map(), tints = new Map(), shapes = new Map()
function linear(tint) {
  if (typeof tint !== 'number') return new T.Color(tint).toArray()
  if (!tints.has(tint)) tints.set(tint, new T.Color(tint).toArray())
  return tints.get(tint)
}

// Merge the small facial features and markings by moving part. One mesh
// per eyelid pair, head, body and tail keeps a close-up inexpensive.
// All cats have the same build. A part with a `name` is modelled for the first one, and
// the others share its shape and get only a coat of their own.
function sculpt(parent, material, name) {
  const known = shapes.get(name), parts = [], paints = []
  function add(model, paint) {
    if (!known) parts.push(model())
    paints.push(paint)
  }
  function oval(paint, x, y, z, w, h, depth, tilt = 0, detail = 16) {
    add(() => {
      if (!balls.has(detail)) balls.set(detail, new T.SphereGeometry(1, detail, Math.ceil(detail * 0.72)))
      return new T.BufferGeometry().copy(balls.get(detail)).scale(w, h, depth).rotateZ(tilt).translate(x, y, z)
    }, paint)
  }
  function line(color, radius, ...points) {
    add(() => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 3, radius, 6, false), color)
  }
  function finish() {
    const { whole, counts } = known ?? { whole: mergeGeometries(parts), counts: parts.map(p => p.attributes.position.count) }
    if (name && !known) shapes.set(name, { whole, counts })
    const geometry = new T.BufferGeometry().setIndex(whole.index), { position: p } = whole.attributes
    for (const key in whole.attributes) geometry.setAttribute(key, whole.attributes[key])
    const rgb = new Float32Array(3 * p.count)
    let k = 0
    for (const [part, paint] of paints.entries()) {
      const painted = typeof paint === 'function', plain = !painted && linear(paint)
      for (let i = 0; i < counts[part]; i++, k++) {
        const tint = painted ? linear(paint(p.getX(k), p.getY(k), p.getZ(k), i)) : plain
        rgb[3 * k] = tint[0]
        rgb[3 * k + 1] = tint[1]
        rgb[3 * k + 2] = tint[2]
      }
    }
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3))
    const mesh = new T.Mesh(geometry, material)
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

// Metres per full four-beat walk. A hind paw lands just before the
// forepaw on its side steps away, close to its previous footprint.
// At a trot the diagonal paws move together, and each stride is longer.
export const strideLength = 0.39, turnRadius = 0.30, trotLength = 0.68
// Lying down, washing, stretching and so on, each from 0 to 1. The tail goes
// from -1, low with fright, to 1, straight up in greeting.
const calm = { lie: 0, sleep: 0, wash: 0, beat: 0, stretch: 0, tail: 0, mouth: 0, run: 0, crouch: 0, wiggle: 0 }
const { lerp, smoothstep } = T.MathUtils
// Six seconds of washing: licks at the paw, then three strokes over the ear.
export const washing = 6
function washed(beat) {
  const t = beat % washing, over = smoothstep(t, 3.3, 3.7) * (1 - smoothstep(t, 5.6, 6))
  const licks = (1 - over) * smoothstep(t, 0, .3)
  return { over, licks, lap: Math.sin(t * 2 * Math.PI * 3.2), swipe: .5 - .5 * Math.cos((t - 3.6) * 2 * Math.PI * 1.45) }
}
const vertical = new T.Vector3(0, 1, 0)
// Carry a footprint along a straight line, a circle or a pivot in place.
// Its distance along the bend counts towards the step just as in cats.js.
function advance(point, distance, forward, bend) {
  const angle = bend * distance / turnRadius
  if (Math.abs(angle) < 1e-6) point.z += distance * forward
  else {
    const { x, z } = point, s = Math.sin(angle), c = Math.cos(angle), radius = forward * turnRadius / bend
    point.x = x * c + z * s + radius * (1 - c)
    point.z = z * c - x * s + radius * s
  }
  return angle
}
function leg(root, material, shade, side, front, paws) {
  const limb = group(root)
  const first = side > 0 ? 0.5 : 0
  const anchor = new T.Vector3(), planted = new T.Vector3()
  const site = new T.Vector3(), direction = new T.Vector3()
  let last = -1
  function segment(name, color, radius, depth) {
    const shape = sculpt(limb, material, name)
    // Sample the fur at the real limb scale before stretching this unit
    // segment. Otherwise a small calico patch repeats down the leg.
    const paint = color === shade ? (x, y, z) => shade(x + side * 0.045, y * 0.077, z) : color
    shape.oval(paint, 0, 0, 0, radius, 1, depth, 0, 24)
    const mesh = shape.finish()
    const axis = new T.Vector3()
    return (x, y, z, endX, endY, endZ) => {
      mesh.position.set((x + endX) / 2, (y + endY) / 2, (z + endZ) / 2)
      axis.set(x - endX, y - endY, z - endZ)
      mesh.scale.y = axis.length() / 2 + radius * 0.85
      mesh.quaternion.setFromUnitVectors(vertical, axis.normalize())
    }
  }
  const upper = segment(front ? 'upper arm' : 'thigh', shade, front ? 0.036 : 0.059, front ? 0.043 : 0.077)
  const shin = segment('shin', front ? paws : shade, 0.029, 0.031)
  const heel = front ? null : segment('heel', paws, 0.023, 0.024)
  const toes = sculpt(limb, material, 'paw')
  toes.oval(paws, 0, 0.028, 0, 0.036, 0.028, 0.047)
  for (let j = -1; j <= 1; j++)
    toes.oval(paws, j * 0.017, 0.019, 0.03 - j * j * 0.006, 0.016, 0.019, 0.021)
  const paw = toes.finish()
  paw.name = (front ? 'fore' : 'hind') + (side > 0 ? 'Left' : 'Right')
  return (rise, stride, cycle, bob, hips, shoulders, forward, bend, inverse, { lie, wash, stretch, run, crouch = 0 }, wipe) => {
    const t = (cycle + first + (front ? lerp(0.8, 0.5, run) : 0)) % 1
    const down = lerp(0.58, 0.35, run)
    const swing = Math.max(0, (t - down) / (1 - down))
    const arc = Math.sin(Math.PI * swing) ** 2 * stride
    const lift = (front ? 0.044 : 0.038) * arc * (1 + 0.5 * run - 0.28 * crouch)
    const reach = lerp(strideLength, trotLength, run) * stride
    // At speed the forepaws reach ahead on a narrower track. Leave the
    // hind paws room to pass outside them as the trot gathers.
    const pivot = smoothstep(Math.abs(bend), 0.55, 1) * stride
    const stretchOut = smoothstep(run, 0, 0.65) * stride * (1 - pivot)
    const width = front ? 0.046 + 0.012 * lie - 0.008 * stretchOut : 0.084 - 0.018 * rise + 0.021 * lie + 0.018 * stretchOut
    const baseZ = front ? 0.122 + 0.03 * rise + 0.075 * lie + 0.125 * stretch : 0.049 - 0.181 * rise + 0.01 * lie - 0.03 * stretch
    // A tight turn needs a wider stance and shorter steps under the body.
    site.set(side * lerp(width, 0.094, pivot), 0, baseZ + (front ? 0.04 : -0.045) * stretchOut + (front ? -0.024 : 0.024) * pivot)
    let angle = advance(site, reach * (down / 2 - t), forward, bend)

    // Hold both the toes and the heel still through a turn. Fade only
    // the correction during lift-off, so it cannot arrest the swing.
    if (stride > 0.05 && swing < 0.5) {
      if (last < 0 || t < last) {
        anchor.copy(site).applyMatrix4(root.matrixWorld)
        direction.set(Math.sin(angle), 0, Math.cos(angle)).transformDirection(root.matrixWorld)
      }
      planted.copy(anchor).applyMatrix4(inverse)
      // Don't reach back for an old footprint after time off screen.
      const lock = smoothstep(stride, 0.05, 0.68) * (1 - smoothstep(swing, 0, 0.5)) *
        (1 - smoothstep(Math.hypot(planted.x - site.x, planted.z - site.z), 0.055, 0.14))
      site.lerp(planted, lock)
      planted.copy(direction).transformDirection(inverse)
      angle = lerp(angle, Math.atan2(planted.x, planted.z), lock)
      last = t
    } else last = -1
    if (swing) angle += advance(site, reach * smoothstep(swing, 0, 1), forward, bend)
    let x = site.x + side * arc * (front ? 0.006 : 0.016), z = site.z
    // The left forepaw goes to the mouth, and from there over the ear.
    const raised = front && side > 0 ? wash : 0
    let y = lift
    if (raised) {
      const { over, swipe, lap } = wipe
      x = lerp(x, lerp(0.02, lerp(0.092, 0.036, swipe), over), raised)
      y = lerp(y, lerp(0.248 + 0.004 * lap, lerp(0.372, 0.262, swipe), over), raised)
      z = lerp(z, lerp(0.196, lerp(0.118, 0.186, swipe), over), raised)
    }
    paw.position.set(x, y, z)
    paw.rotation.x = 0.24 * arc * Math.cos(Math.PI * swing) - 1.15 * raised
    paw.rotation.y = angle

    // Solve the elbow backwards and the knee forwards. The rear hock
    // folds under the thigh as the paw clears the ground.
    const topX = front ? side * 0.055 + shoulders : side * (0.064 + 0.016 * lie) + hips
    const topY = front ? 0.252 + bob - 0.125 * lie - 0.092 * stretch - 0.078 * crouch : 0.153 + rise * (0.097 - 0.062 * crouch) + bob - 0.042 * lie
    const topZ = (front ? 0.083 + rise * 0.045 + 0.01 * lie : -0.075 - 0.063 * rise - 0.015 * lie) + 0.18 * (1 - raised) * (z - baseZ)
    const endY = y + (front ? 0.035 : 0.038 + rise * 0.043 - 0.012 * lie)
    const endZ = z - (front ? 0.014 : 0.067 + lift * 0.4)
    const dy = topY - endY, dz = topZ - endZ
    const length = Math.max(0.001, Math.hypot(dy, dz))
    const bone = front ? 0.125 : 0.117
    const fold = (front ? -1 : 1) * Math.sqrt(Math.max(0.0004, bone * bone - length * length / 4)) / length
    const bent = Math.max(rise, raised)
    const midY = lerp(front ? 0.117 - 0.074 * lie : 0.07 - 0.01 * lie, endY + dy * 0.5 - dz * fold, bent)
    const midZ = lerp(front ? 0.091 + 0.016 * lie : 0.004, endZ + dz * 0.5 + dy * fold, bent)
    const midX = (topX + x) / 2 + side * (0.02 * lie + 0.026 * raised)
    upper(topX, topY, topZ, midX, midY, midZ)
    shin(midX, midY, midZ, x, endY, endZ)
    if (heel) heel(x, endY, endZ, x, 0.032 + y, z)
  }
}

// Bend the same rings from a seated curl around the paws to an upright
// tail with a hooked tip. Integrating the tangent keeps its length fixed.
function ringedTail(root, material, fur, dark, tipColor) {
  const rings = 32, sides = 10
  // The tail bends, so every cat needs its own.
  const tail = sculpt(root, material)
  const band = 3 * (sides + 1)
  tail.add(() => new T.CylinderGeometry(1, 1, 1, sides, rings, true), (x, y, z, i) => i < band ? tipColor : Math.floor(i / band) % 2 ? dark : fur)
  const plume = tail.finish().geometry
  const { position, normal } = plume.attributes
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  const circle = Array.from({ length: sides + 1 }, (_, j) => {
    const a = j * Math.PI * 2 / sides
    return [Math.sin(a), Math.cos(a)]
  })
  const cap = sculpt(root, material, 'tip')
  cap.oval(tipColor, 0, 0, 0, 0.025, 0.025, 0.025)
  const tip = cap.finish()
  plume.boundingSphere = new T.Sphere(new T.Vector3(0, 0.29, -0.13), 0.74)
  return (rise, time, rub, back, sway, curve, stride, beat, { lie, sleep, tail: mood, stretch, crouch = 0, run }) => {
    let x = sway, y = 0.082 + rise * (0.163 + 0.012 * stretch - 0.062 * crouch) + back - 0.04 * lie, z = -0.156 - rise * 0.091 - 0.062 * lie
    const glad = Math.max(0, mood), low = Math.max(0, -mood)
    const wave = Math.sin(time * 2.1) * (1 - sleep)
    const flick = smoothstep(Math.sin(time * 1.3), 0.6, 1) * Math.sin(time * 6.2) * (1 - sleep)
    for (let i = 0; i <= rings; i++) {
      const t = i / rings
      const curl = 1.33 + 2.9 * t + 0.27 * wave * t * t
      // The first few rings follow the pelvis, the rest lag behind. When
      // the rump is on the ground the curl lies flat beside the paws.
      const balance = 0.12 * stride * Math.sin(beat - 2.3 * t) - curve * (0.55 + t)
      const sweep = 0.33 * (1 - crouch) * Math.sin(time * 1.9 - t * 3) + 0.85 * crouch * t ** 3 * Math.sin(time * 5.3)
      const a = lerp(curl, 0.15 + balance + sweep, rise) + 0.42 * flick * t ** 4
      const angle = -0.5 * (1 - 0.9 * lie) * Math.max(0, 1 - 3 * t) + (0.26 + 0.45 * rub) * t ** 4
      // Straight up with a hooked tip for a friend, down for a fright, and
      // low and level behind a bird.
      const up = 0.47 + 1.6 * t + 0.21 * wave * t - 0.55 * run * stride
      const alert = up + glad * (1.32 + 0.95 * t ** 5 + 0.07 * wave * t - up) + low * (0.62 * t - 0.42 - up)
      const aim = lerp(alert, 0.55 * t * t - 0.2, crouch)
      const e = angle * (1 - rise) + rise * aim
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
  const tabby = !['tuxedo', 'calico', 'magpie', 'seal', 'snow', 'patches', 'lynx'].includes(coat)
  const mottled = (x, y, z) => Math.sin(43 * x + 26 * z) + Math.cos(58 * y - 31 * x) > 0.62
  const shade = (x, y, z) => {
    if (coat === 'tortie') return mottled(x, y, z) ? dark : fur
    if (coat === 'magpie' && y > -0.015 + 0.055 * Math.cos(z * 31 + x * 17)) return dark
    if (coat === 'calico') {
      if (x + 0.053 * Math.sin(y * 50 + z * 14) > 0.063) return 0xe48334
      if (x + 0.069 * Math.cos(z * 28 + y * 19) < -0.062) return dark
    }
    if (coat === 'patches') {
      if (x + 0.05 * Math.sin(y * 41 + z * 19) > 0.058) return dark
      if (x + 0.061 * Math.cos(z * 31 + y * 22) < -0.07) return 0xf0b483
    }
    if (coat === 'lynx' && Math.sin(71 * x + 19 * z) * Math.cos(63 * y - 47 * z) > .52) return dark
    if (tabby && Math.cos(y * 97 + z * 26 - 240 * x * x) > 0.55) return dark
    return fur
  }
  const shadow = contact(root)
  const belly = group(root)
  const body = sculpt(belly, material, 'belly')
  body.oval(shade, 0, 0, 0, 0.113, 0.157, 0.159, 0, 40)
  body.finish()
  const chest = group(root)
  const bib = sculpt(chest, material, coat === 'black' ? 'chest' : 'bib')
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
  const head = sculpt(neck, material, 'head')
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
  const gaze = sculpt(eyes, material, 'eyes')
  const lids = sculpt(neck, material, 'lids')
  // Small, bright reflections still go through the outdoor lighting pass.
  const glint = new T.Color(3, 3, 3)
  for (const s of [-1, 1]) {
    const ear = coat === 'calico' && s < 0 ? 0xe48334 : dark
    // Tapered ears with inset pink folds.
    for (const inner of [false, true]) {
      head.add(() => new T.CylinderGeometry(0.1, 1, inner ? 0.067 : 0.098, 8)
        .scale(inner ? 0.026 : 0.048, 1, inner ? 0.013 : 0.038)
        .rotateZ(-s * 0.27).translate(s * 0.079, inner ? 0.091 : 0.086, inner ? 0.029 : 0.002), inner ? 0xef9c91 : ear)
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
  // Only drawn while it speaks: the dark of the mouth, a tongue and the chin.
  const jaw = group(neck, 0, -0.037, 0.098)
  const lip = sculpt(jaw, material, 'jaw')
  lip.oval(0x5d2a2b, 0, 0, 0, 0.019, 0.015, 0.013)
  lip.oval(0xe58d8b, 0, -0.007, 0.004, 0.011, 0.007, 0.012)
  lip.oval(coat === 'black' ? 0x373440 : cream, 0, -0.016, -0.002, 0.021, 0.008, 0.016)
  lip.finish()
  const lick = sculpt(neck, material, 'tongue')
  lick.oval(0xe58d8b, 0, -0.05, 0.116, 0.009, 0.013, 0.005)
  const tongue = lick.finish()

  const inverse = new T.Matrix4()
  return (time, look, tilt, rub, phase, rise, stride, cycle, forward = 1, bend = 0, mood = calm) => {
    const { lie, sleep, wash, stretch, mouth, run, crouch = 0, wiggle = 0 } = mood
    const wipe = wash > 0 ? washed(mood.beat) : null, busy = wash * (wipe?.licks ?? 0), over = wash * (wipe?.over ?? 0)
    const breath = Math.sin(time * (3 - 1.6 * sleep)), up = Math.max(rise, 1 - lie)
    const beat = cycle * 2 * Math.PI
    // Weight passes over each supporting paw. At a trot diagonal pairs
    // push off together, so the chest and pelvis rise together too.
    const walk = (1 - run) * stride * (1 - 0.55 * crouch)
    const spring = 0.009 * run * stride * Math.cos(beat * 2 + 0.55)
    const bob = spring + 0.005 * walk * Math.sin(beat * 2 + 0.4)
    const back = spring - 0.005 * walk * Math.sin(beat * 2 - 0.4)
    const hips = -0.009 * Math.sin(beat + 0.42 * run) * stride + 0.017 * wiggle * Math.sin(time * 19)
    const shoulders = 0.008 * Math.cos(beat + 0.15 - 1.3 * run) * stride
    const lean = bend * stride
    if (stride > 0.05) {
      root.updateWorldMatrix(true, false)
      inverse.copy(root.matrixWorld).invert()
    }
    shadow.scale.set(1 - 0.14 * rise + 0.12 * lie, 1, 1 + 0.26 * rise + 0.2 * lie + 0.15 * stretch)
    shadow.material.opacity = 1 - 0.27 * rise
    belly.position.set(hips, 0.157 + 0.079 * rise + back - 0.052 * lie - 0.006 * stretch - 0.062 * crouch, -0.043 - 0.014 * rise - 0.022 * lie)
    belly.rotation.y = -0.08 * lean - hips * 3
    belly.rotation.x = 0.36 * stretch + 0.05 * run * Math.sin(beat * 2 + 1) * stride
    belly.scale.set(1 - 0.11 * rise + (0.1 + 0.012 * breath) * lie, 1 - 0.36 * rise - (0.35 - 0.014 * breath) * lie, 1 + 0.23 * rise + 0.27 * lie)
    chest.position.set(shoulders, 0.259 - 0.012 * rise + bob - 0.142 * lie - 0.092 * stretch - 0.078 * crouch, 0.028 + 0.09 * rise + 0.052 * lie + 0.022 * stretch + 0.012 * crouch)
    chest.rotation.y = 0.11 * lean + shoulders * 4
    chest.rotation.x = 0.54 * rise + 0.3 * stretch + 0.4 * lie
    chest.scale.y = 1 - 0.14 * rise - 0.24 * lie
    for (let i = 0; i < legs.length; i++) legs[i](rise, stride, cycle, i % 2 ? back : bob, hips, shoulders, forward, bend, inverse, mood, wipe)
    tail(rise, time, rub, back, hips, lean, stride, beat, mood)
    const blink = Math.max(0, 1 - Math.abs(time % 4.3 - 2.5) * 10)
    const shut = Math.max(blink, rub, sleep, busy, over, 0.45 * mouth, stretch)
    eyes.scale.y = 1 - 0.98 * shut
    closed.visible = shut > 0.73
    eyes.visible = !closed.visible
    jaw.visible = mouth > 0.03
    if (jaw.visible) {
      jaw.scale.set(1 + 0.25 * mouth, 0.3 + 1.05 * mouth, 1)
      jaw.position.y = -0.033 - 0.012 * mouth
    }
    tongue.visible = busy > 0.7 && wipe.lap > -0.2
    neck.position.set(shoulders * 0.5 + lean * 0.024,
      0.371 - 0.047 * rise + bob * 0.46 + 0.004 * breath + rub * 0.017 - (0.125 + 0.05 * sleep) * lie - 0.075 * stretch - 0.018 * wash - 0.118 * crouch,
      0.064 + rise * 0.141 + stride * 0.008 + (0.096 + 0.02 * sleep) * lie + 0.045 * stretch + 0.012 * wash + 0.036 * crouch)
    // Washing, the head bends to the paw, and leans into it past the ear.
    const nod = 0.52 * busy + 0.05 * busy * (wipe?.lap ?? 0) + 0.3 * over + 0.22 * sleep * lie - 0.13 * mouth + 0.16 * stretch
    neck.rotation.set((-tilt - rub * 0.16) * (1 - 0.8 * Math.max(wash, sleep)) + nod, look * (1 - Math.max(wash, sleep)) + 0.24 * over - 0.06 * busy,
      0.045 * Math.sin(time * 1.47) * up * (1 - sleep) + rub * (0.17 + 0.12 * Math.sin(phase)) + over * (0.24 - 0.2 * (wipe?.swipe ?? 0)) + 0.1 * sleep, 'YXZ')
  }
}

// A knitted glove and cuff, with the wrist trailing out of frame.
// The fingertips touch the forehead between the ears.
export function petModel(root, material, heartMaterial) {
  const glove = group(root)
  const hand = sculpt(glove, material, 'glove')
  const wool = 0x215367
  hand.oval(wool, 0.051, 0.015, 0, 0.079, 0.039, 0.049, 0.19)
  hand.oval(0x183f51, 0.049, 0.002, 0.039, 0.041, 0.022, 0.022, 0.22)
  hand.add(() => new T.CylinderGeometry(0.083, 0.05, 0.69, 20).rotateZ(-Math.PI * 0.5).translate(0.505, 0.026, 0), 0x244459)
  for (let j = 0; j < 9; j++)
    hand.add(() => new T.CylinderGeometry(0.057, 0.057, 0.008, 22, 1, j !== 0 && j !== 8)
      .rotateZ(-Math.PI * 0.5).translate(0.10 + j * 0.008, 0.026, 0), j === 2 || j === 5 ? 0xfbc758 : 0x38728a)
  hand.finish()
  const outline = new T.Shape()
  outline.moveTo(0, -0.9)
  outline.bezierCurveTo(-0.28, -0.61, -1, -0.11, -1, 0.39)
  outline.bezierCurveTo(-1, 0.98, -0.28, 1.14, 0, 0.64)
  outline.bezierCurveTo(0.28, 1.14, 1, 0.98, 1, 0.39)
  outline.bezierCurveTo(1, -0.11, 0.28, -0.61, 0, -0.9)
  const heart = new T.Mesh(new T.ShapeGeometry(outline), heartMaterial)
  root.add(heart)
  // A piece of something good between the fingers, by its kind.
  const pieces = {}
  return (rub, phase, progress, offer = 0, treat, eaten = 0) => {
    for (const id in pieces) pieces[id].visible = id === treat && offer > 0 && eaten < 1
    glove.visible = offer > 0 || rub > 0
    heart.visible = rub > 0
    if (offer > 0) {
      if (!pieces[treat]) root.add(pieces[treat] = morsel(treat))
      const away = 1 - offer
      pieces[treat].position.set(0.022 + 0.4 * away, 0.346 - 0.05 * away, 0.226 + 0.06 * away)
      pieces[treat].rotation.set(0.3, 0.25, -0.5)
      pieces[treat].scale.setScalar(0.85 * Math.max(0.01, 1 - eaten))
      glove.rotation.set(0, -0.5, 0.2)
      glove.position.set(0.086 + 0.4 * away, 0.32 - 0.05 * away, 0.246 + 0.06 * away)
      return
    }
    glove.rotation.y = -0.64
    glove.rotation.z = 0.13 + Math.cos(phase) * 0.11
    glove.position.set(0.014 + (1 - rub) * 0.47, 0.495 + 0.013 * Math.cos(phase), 0.091 + 0.047 * Math.sin(phase))
    heart.position.set(-0.158 + 0.013 * Math.sin(phase), 0.488 + progress * 0.122, 0.051)
    heart.scale.setScalar(rub * (0.039 + 0.004 * Math.cos(2 * phase)))
    heart.rotation.set(-0.37, 0, 0.19)
  }
}
