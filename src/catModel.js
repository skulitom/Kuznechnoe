import { morsel } from './foodModel.js'
import * as T from 'three'
import { raining } from './conditions.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { catFur, cream, linear, mix, pelt } from './catCoat.js'
import { gestureGlove } from './handModel.js'
import { cuffBands, woolColor, wristShape } from './handWool.js'
import { lookOf } from './bodyShape.js'
import { jacketColor } from './partyPlayers.js'

const ink = 0x221b24

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Share the base meshes and the finished shapes between cats.
const balls = new Map(), shapes = new Map()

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
  function oval(paint, x, y, z, w, h, depth, tilt = 0, detail = 16, shape) {
    add(() => {
      if (!balls.has(detail)) balls.set(detail, new T.SphereGeometry(1, detail, Math.ceil(detail * 0.72)))
      const g = new T.BufferGeometry().copy(balls.get(detail))
      if (shape) {
        const p = g.attributes.position
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = shape(p.getX(i), p.getY(i), p.getZ(i))
          p.setXYZ(i, x, y, z)
        }
        g.computeVertexNormals()
      }
      return g.scale(w, h, depth).rotateZ(tilt).translate(x, y, z)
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

export function birchSprig(parent, material) {
  const twig = sculpt(parent, material, 'sprig')
  twig.line(0x744022, .006, [-.155, .004, -.012], [-.07, -.006, 0], [0, 0, 0], [.09, -.007, .008], [.166, .019, .013])
  twig.line(0x834c24, .004, [.1, -.005, .009], [.136, -.029, .013], [.158, -.032, .016])
  twig.oval(0xb76219, .164, -.032, .016, .036, .016, .005, -.21)
  twig.oval(0xf1af36, .164, .023, .012, .04, .018, .005, .52)
  twig.oval(0xda8023, -.15, -.005, -.01, .028, .013, .005, .57)
  const mesh = twig.finish()
  mesh.name = 'birch sprig'
  mesh.position.set(0, -.039, .111)
  return mesh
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
  const material = new T.MeshLambertMaterial({ vertexColors: true, color: 0xf9f9f9, map: catFur() })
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
    const paint = (x, y, z) => {
      const fur = shade(x + side * .045, y * .077, z)
      return color === shade ? fur : mix(color, fur, smoothstep(y, -.24, .48))
    }
    shape.oval(paint, 0, 0, 0, radius, 1, depth, 0, 18, (x, y, z) => [x * (1 + .2 * y), y, z * (1 + .16 * y)])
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
  toes.oval(paws, 0, 0.028, 0, .033, .025, .043)
  for (let j = -1; j <= 1; j++)
    toes.oval(paws, j * .015, .015, .027 - j * j * .004, .0145, .015, .021, 0, 12)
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
  tail.add(() => new T.CylinderGeometry(1, 1, 1, sides, rings, true), (x, y, z, i) => {
    const at = Math.floor(i / (sides + 1)), band = .42 + .39 * Math.cos(1.03 * at + .4 * x)
    return mix(tipColor, mix(fur, dark, band), smoothstep(at, 1, 4))
  })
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
  return (rise, time, rub, back, sway, curve, stride, beat, { lie, sleep, tail: mood, stretch, crouch = 0, run, bristle = 0 }) => {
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
      const lash = bristle * Math.sin(13 * time - 2 * t)
      const a = lerp(curl, 0.15 + balance + sweep, rise) + (0.42 * flick + .8 * lash) * t ** 4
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

export function catModel(root, coat, material, name) {
  const { fur, dark, iris, paws, muzzle, shade, bib, face } = pelt(coat, name)
  const shadow = contact(root)
  const belly = group(root)
  const body = sculpt(belly, material, 'belly')
  body.oval(shade, 0, 0, 0, .109, .157, .159, 0, 42, (x, y, z) => [x * (1 - .12 * y), y, z])
  body.finish()
  const chest = group(root)
  const front = sculpt(chest, material, 'chest')
  front.oval(bib, 0, 0, 0, .096, .15, .112, 0, 42, (x, y, z) => [x * (1 - .2 * y), y, z - .08 * y])
  front.finish()
  const legs = []
  for (const side of [-1, 1]) {
    legs.push(leg(root, material, shade, side, true, paws), leg(root, material, shade, side, false, paws))
  }
  const darkTail = coat === 'seal' || coat === 'magpie'
  const tail = ringedTail(root, material, darkTail ? dark : fur, dark, darkTail ? dark : paws)

  const neck = group(root, 0, 0.371, 0.064)
  neck.rotation.order = 'YXZ'
  const head = sculpt(neck, material, 'head')
  // Broad cheeks beneath the eyes, narrower chin and a little nose bridge.
  head.oval(face, 0, 0, 0, .104, .088, .092, 0, 72, (x, y, z) => {
    const cheek = 1 + .02 * Math.exp(-12 * (y + .17) ** 2) - .26 * Math.max(0, -y) ** 2
    return [x * cheek, y, z + .13 * Math.exp(-21 * x * x - 12 * (y + .15) ** 2) * Math.max(z, 0)]
  })
  const eyes = group(neck, 0, .009, 0)
  const gaze = sculpt(eyes, material, 'eyes'), lids = sculpt(neck, material, 'lids')
  const ears = [], glint = new T.Color(3, 3, 3)
  for (const s of [-1, 1]) {
    // Curve the shell out at the rim, leaving a hollow for the pink lining.
    const ear = group(neck, s * .067, .045, .002)
    ear.name = s < 0 ? 'right ear' : 'left ear'
    ears.push(ear)
    const shell = sculpt(ear, material, ear.name)
    const edge = coat === 'calico' ? (s < 0 ? 0xba5a25 : dark) : coat === 'seal' ? dark : mix(fur, dark, .53)
    shell.oval((x, y, z) => {
      if (z < .002 || y < -.004) return edge
      const v = (y - .033) / .055
      const u = (x - s * .019 * v) / (.036 - .022 * v)
      const lining = mix(0x874b48, 0xecac9c, smoothstep(v, -.45, .61))
      const fluff = Math.hypot(u, v) + .045 * Math.sin(492 * y + 2 * u)
      return mix(mix(lining, mix(edge, cream, .4), smoothstep(fluff, .46, .80)), edge, smoothstep(fluff, .70, .89))
    }, 0, .033, 0, 1, .055, 1, 0, 32, (x, y, z) =>
      [(.036 - .022 * y) * x + s * .019 * y, y, (.028 - .01 * y) * z - .019 * Math.max(0, z) ** 3 + .009 * x * x])
    shell.finish()

    // The outer corners wrap around the cheek. Both eyelids sweep to
    // a point, and the brow casts a shadow over the top of each iris.
    const x = s * .042, color = coat === 'magpie' && s < 0 ? 0xf6bb54 : iris
    const lens = (u, v, w) => [u, v * (1 - .32 * u * u) + s * .24 * u, w - s * 1.11 * u]
    gaze.oval(ink, x, 0, .083, .0235, .0164, .009, 0, 24, lens)
    gaze.oval((u, v) => {
      const radius = Math.hypot((u - x) / .021, v / .014)
      const ring = .1 * Math.cos(Math.atan2(v, u - x) * 31)
      const shade = .58 * smoothstep(v, -.003, .014) + .4 * smoothstep(radius, .68, 1)
      return mix(mix(color, cream, Math.max(0, .22 + ring - v * 17)), ink, shade)
    }, x, -.0007, .085, .0208, .0142, .009, 0, 28, lens)
    gaze.oval(0x11111a, x - s * .001, 0, .093, .0063, .0136, .0034, 0, 16,
      (u, v, w) => [u * (1 - .39 * v * v), v, w - s * .88 * u - v * v])
    gaze.oval(glint, x - .0037, .005, .097 + s * .0017, .0032, .0027, .0013, 0, 12)
    gaze.oval(cream, x + .0038, -.004, .0968 - s * .002, .0013, .0012, .0009, 0, 10)
    lids.line(ink, .00165, [x - s * .02, .006, .096], [x, .010, .089], [x + s * .021, .01, .075])

    head.oval(muzzle, s * .016, -.029, .091, .028, .021, .024, s * .12, 22)
    head.line(0x543637, .00115, [0, -.029, .113], [s * .011, -.037, .114], [s * .021, -.038, .111])
    for (let i = -2; i <= 2; i++) {
      const u = .028 + .0027 * i, v = -.028 + i * .004
      const z = .091 + .024 * Math.sqrt(1 - ((u - .016) / .028) ** 2 - ((v + .029) / .021) ** 2)
      head.oval(0x705343, s * u, v, z, .0011, .001, .0011, 0, 8)
      head.line(0xfff4db, .00048, [s * u, v, z],
        [s * (.078 + .004 * i), -.024 + i * .009, .123], [s * (.157 - .008 * i * i), -.039 + i * .021, .091 + i * .005])
    }
    head.line(cream, .00043, [s * .056, .038, .061], [s * .073, .052, .08], [s * .086, .063, .084])
  }
  head.oval(muzzle, 0, -.046, .089, .023, .012, .019, 0, 24)
  head.oval((x, y) => mix(0x8b4846, 0xe7897d, smoothstep(y, -.026, -.013)), 0, -.019, .113, .012, .008, .006, 0, 24,
    (x, y, z) => [x * (1 + .58 * y), y, z])
  for (const s of [-1, 1]) head.oval(0x562f30, s * .007, -.0183, .1176, .0024, .0011, .001, s * .42, 10)
  head.line(0x543637, .0009, [0, -.025, .115], [0, -.027, .114], [0, -.03, .112])
  head.finish().name = 'face'
  gaze.finish()
  const closed = lids.finish()
  // Only drawn while it speaks: the dark of the mouth, a tongue and the chin.
  const jaw = group(neck, 0, -0.037, 0.098)
  jaw.name = 'jaw'
  const lip = sculpt(jaw, material, 'jaw')
  lip.oval(0x5d2a2b, 0, 0, 0, 0.019, 0.015, 0.013)
  lip.oval(0xe58d8b, 0, -0.007, 0.004, 0.011, 0.007, 0.012)
  lip.oval(coat === 'black' ? 0x373440 : cream, 0, -0.016, -0.002, 0.021, 0.008, 0.016)
  lip.finish()
  const lick = sculpt(neck, material, 'tongue')
  lick.oval(0xe58d8b, 0, -0.05, 0.116, 0.009, 0.013, 0.005)
  const tongue = lick.finish()
  let sprig
  const inverse = new T.Matrix4()
  const delay = (iris % 71) * .092
  return (time, look, tilt, rub, phase, rise, stride, cycle, forward = 1, bend = 0, mood = calm, reduced = false) => {
    const { lie, sleep, wash, stretch, mouth, run, crouch = 0, wiggle = 0, bristle = 0 } = mood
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
    // Each ear listens independently. They swivel towards a sound and
    // relax outwards under the hand, with an occasional quick flick.
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, t = (time + delay + i * 3.73) % 8.14
      const twitch = smoothstep(t, 0, .09) * (1 - smoothstep(t, .09, .32)) * (1 - sleep)
      const flat = Math.max(.75 * (mood.duck || 0), .7 * bristle, .33 * rub + .35 * sleep + .47 * run * stride)
      ears[i].rotation.set(-flat - .23 * twitch, side * (.18 + .39 * twitch) + .54 * look, -side * (.07 + flat + .24 * twitch))
    }
    const wink = (time + delay) % 4.7
    const blink = smoothstep(wink, 2.3, 2.39) * (1 - smoothstep(wink, 2.42, 2.58))
    if (mood.sprig && !sprig) sprig = birchSprig(neck, material)
    if (sprig) {
      sprig.visible = !!mood.sprig
      sprig.rotation.z = .08 * walk * Math.sin(beat + .4)
    }
    const dip = mood.dip || 0
    // One cat tucks its chin under the other's nose. Three short licks,
    // then a pause, with both sets of feet still planted.
    const groom = mood.groom || 0, nuzzle = mood.nuzzle || 0, together = Math.max(groom, nuzzle)
    const lap = reduced ? 0 : groom * (time % 2.4 < 1.8 ? .5 - .5 * Math.cos(time * Math.PI / .3) : 0)
    const shut = Math.max(blink, rub, sleep, busy, over, 0.45 * mouth, stretch, nuzzle, lap)
    eyes.scale.y = 1 - 0.98 * shut
    closed.visible = shut > 0.73
    eyes.visible = !closed.visible
    jaw.visible = mouth > 0.03
    if (jaw.visible) {
      jaw.scale.set(1 + 0.25 * mouth, 0.3 + 1.05 * mouth, 1)
      jaw.position.y = -0.033 - 0.012 * mouth
    }
    tongue.visible = lap > .35 || busy > 0.7 && wipe.lap > -0.2
    tongue.position.z = .024 * lap
    tongue.position.y = .009 * lap
    neck.position.set(shoulders * 0.5 + lean * 0.024,
      0.371 - 0.047 * rise + bob * 0.46 + 0.004 * breath + rub * 0.017 - (0.125 + 0.05 * sleep) * lie - 0.075 * stretch - 0.018 * wash - 0.118 * crouch,
      0.064 + rise * 0.141 + stride * 0.008 + (0.096 + 0.02 * sleep) * lie + 0.045 * stretch + 0.012 * wash + 0.036 * crouch)
    neck.position.z += .044 * groom + .014 * nuzzle
    neck.position.y += .031 * groom - .078 * nuzzle - .012 * lap - .055 * (mood.duck || 0)
    neck.position.y -= .075 * dip
    look *= (1 - together) * (1 - dip)
    tilt = tilt * (1 - together) * (1 - dip) - .86 * dip
    // Washing, the head bends to the paw, and leans into it past the ear.
    const nod = 0.52 * busy + 0.05 * busy * (wipe?.lap ?? 0) + 0.3 * over + 0.22 * sleep * lie - 0.13 * mouth + 0.16 * stretch
    neck.rotation.set((-tilt - rub * 0.16) * (1 - 0.8 * Math.max(wash, sleep)) + nod + .42 * nuzzle + .18 * lap, look * (1 - Math.max(wash, sleep)) + 0.24 * over - 0.06 * busy,
      0.045 * Math.sin(time * 1.47) * up * (1 - sleep) + rub * (0.17 + 0.12 * Math.sin(phase)) + over * (0.24 - 0.2 * (wipe?.swipe ?? 0)) + 0.1 * sleep, 'YXZ')
  }
}

// The same gently cupped fingers stroke the forehead and turn palm up for a treat.
// Share the pose across cats, including those furnished before the first stroke.
let sleeveCount, palm
function petHand(parent, material, skin) {
  const shape = sculpt(parent, material, skin ? 'bare hand' : 'glove')
  shape.add(() => {
    const sleeve = new T.CylinderGeometry(.057, .083, .69, 24).translate(0, -.39, 0)
    sleeveCount = sleeve.attributes.position.count
    return sleeve
  }, jacketColor(0))
  palm ??= gestureGlove({
    fingers: [[.04, .14, .08, -.045], [.02, .18, .08, 0], [.04, .19, .08, .02], [.08, .2, .1, .075]],
    thumb: [-.08, .18, .5, .14, .16],
  })
  shape.add(() => palm, skin ?? woolColor)
  if (skin) shape.add(() => wristShape().clone().translate(0, cuffBands()[0][0], 0), skin)
  else for (const [y, band, paint] of cuffBands()) shape.add(() => band.clone().translate(0, y, 0), paint.color.toArray())
  const hand = shape.finish()
  hand.geometry.userData.fingers = palm.userData.fingers
  return hand
}

export function petModel(root, material, heartMaterial) {
  const glove = group(root), mitten = petHand(glove, material)
  let hand = mitten, bare, skin, jacket = jacketColor(0)
  const outline = new T.Shape()
  outline.moveTo(0, -0.9)
  outline.bezierCurveTo(-0.28, -0.61, -1, -0.11, -1, 0.39)
  outline.bezierCurveTo(-1, 0.98, -0.28, 1.14, 0, 0.64)
  outline.bezierCurveTo(0.28, 1.14, 1, 0.98, 1, 0.39)
  outline.bezierCurveTo(1, -0.11, 0.28, -0.61, 0, -0.9)
  const heart = new T.Mesh(new T.ShapeGeometry(outline), heartMaterial)
  root.add(heart)
  // A piece of something good on the fingertips, by its kind.
  const pieces = {}
  return (rub, phase, progress, offer = 0, treat, eaten = 0, slot, state) => {
    for (const id in pieces) pieces[id].visible = id === treat && offer > 0 && eaten < 1
    glove.visible = offer > 0 || rub > 0
    heart.visible = rub > 0
    const coat = jacketColor(slot, state), tone = state?.bareHands ? lookOf(slot).skin : undefined
    if (jacket !== coat || skin !== tone) {
      hand.visible = false
      hand = tone ? bare ??= petHand(glove, material, tone) : mitten
      hand.visible = true
      // The sleeve comes first in the single, vertex-coloured mesh.
      jacket = coat
      const { color } = hand.geometry.attributes, tint = linear(coat)
      for (let i = 0; i < sleeveCount; i++) color.setXYZ(i, ...tint)
      if (tone && skin !== tone) {
        const tint = linear(tone)
        for (let i = sleeveCount; i < color.count; i++) color.setXYZ(i, ...tint)
      }
      skin = tone
      color.needsUpdate = true
    }
    if (offer > 0) {
      hand.position.set(.12, .009, .021)
      hand.rotation.set(Math.PI / 2 - .3, 0, Math.PI / 2)
      if (!pieces[treat]) root.add(pieces[treat] = morsel(treat))
      const away = 1 - offer
      pieces[treat].position.set(0.022 + 0.4 * away, 0.346 - 0.05 * away, 0.226 + 0.06 * away)
      pieces[treat].rotation.set(0.3, 0.25, -0.5)
      pieces[treat].scale.setScalar(0.85 * Math.max(0.01, 1 - eaten))
      glove.rotation.set(0, -0.5, 0.2)
      glove.position.set(0.086 + 0.4 * away, 0.32 - 0.05 * away, 0.246 + 0.06 * away)
      return
    }
    // Bend the wrist a little as the fingertips pass over the crown.
    hand.position.set(.171, .024, 0)
    hand.rotation.set(-Math.PI / 2, -.1 - .05 * Math.cos(phase - .4), Math.PI / 2)
    glove.rotation.y = -0.64
    glove.rotation.z = 0.13 + Math.cos(phase) * 0.11
    glove.position.set(0.014 + (1 - rub) * 0.47, 0.495 + 0.013 * Math.cos(phase), 0.091 + 0.047 * Math.sin(phase))
    heart.position.set(-0.158 + 0.013 * Math.sin(phase), 0.488 + progress * 0.122, 0.051)
    heart.scale.setScalar(rub * (0.039 + 0.004 * Math.cos(2 * phase)))
    heart.rotation.set(-0.37, 0, 0.19)
  }
}
