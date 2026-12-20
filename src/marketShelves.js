import * as T from 'three'
import { meshGrid } from './marketProducts.js'
import { displays } from './marketRange.js'
import { groceryPrint } from './marketPrint.js'

// Metres. y=0 at the shelf, local +z looks out into the aisle.
const sizes = {
  carton: [0.091, 0.254, 0.089], box: [0.216, 0.176, 0.092], pouch: [0.139, 0.211, 0.076],
  bag: [0.177, 0.275, 0.097], jar: [0.097, 0.107, 0.097], hook: [0.119, 0.157, 0.049],
  can: [0.069, 0.169, 0.069], glass: [0.073, 0.297, 0.073],
}

function wrappedBox() {
  const g = new T.BoxGeometry().translate(0, 0.5, 0)
  const { position, normal, uv } = g.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const light = (0.55 + Math.abs(normal.getZ(i)) * 0.44 + normal.getY(i) * 0.23) * (0.69 + y * 0.31)
    colors.push(light, light, light)
    if (normal.getY(i)) uv.setY(i, 0.99)
    if (normal.getX(i)) uv.setX(i, 2 + uv.getX(i))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return g
}

function packet() {
  return meshGrid(12, 10, (u, t) => {
    const a = (u - 0.5) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a)
    const bulge = Math.pow(Math.sin(t * Math.PI), 0.46)
    const crease = Math.sin(x * 13 + t * 4) * Math.cos(t * 12 - x * 5)
    const seal = t < 0.06 || t > 0.94
    return [
      x * (0.495 - 0.069 * bulge + 0.013 * Math.sin(12 * t)),
      1 - t + bulge * crease * 0.018,
      z * (bulge * (0.48 + crease * 0.058) + 0.009) + (t - 0.5) * 0.33,
      0.5 + x * 0.5, t,
      (0.54 + 0.43 * Math.abs(z) + 0.24 * crease) * (seal ? 0.72 : 1 - t * 0.19),
    ]
  })
}

function turned(profile) {
  return meshGrid(16, profile.length - 1, (u, t, j) => {
    const a = (u - 0.5) * Math.PI * 2
    const [y, r, v = 1 - y] = profile[j]
    const light = Math.max(0, Math.cos(a + 0.36))
    const shine = Math.pow(light, 35) * 0.38 + Math.pow(Math.max(0, Math.cos(a - 0.95)), 39) * 0.3
    return [Math.sin(a) * r, y, Math.cos(a) * r, 0.5 + 0.49 * Math.sin(a), v,
      (0.55 + light * 0.32 + shine) * (0.7 + y * 0.3)]
  })
}

function packageShapes() {
  const bag = packet()
  return {
    carton: wrappedBox(), box: wrappedBox(), pouch: bag.clone(), bag, hook: bag.clone(),
    jar: turned([[1, 0.44], [0.91, 0.5], [0.07, 0.5], [0, 0.42]]),
    can: turned([[1, 0.44], [0.952, 0.44], [0.9, 0.5], [0.09, 0.5], [0.02, 0.43], [0, 0.43]]),
    glass: turned([[0.594, 0.504, 0], [0.153, 0.504, 1]]),
    collar: turned([[0.915, 0.193, 0], [0.789, 0.253, 1]]),
    // One continuous dark glass silhouette underneath the paper body label.
    bottle: turned([[1, 0], [1, 0.195], [0.91, 0.181], [0.785, 0.241], [0.71, 0.308],
      [0.659, 0.446], [0.604, 0.5], [0.045, 0.5], [0.012, 0.461], [0, 0.35], [0, 0]]),
  }
}

// The aisle lighting is fixed to the building. Approximate two long light
// strips on glossy packages in object space, even when viewed from the side.
function finishMaterial(map) {
  const material = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    const varying = `
      varying vec3 vEye, vNormalLocal;
      varying vec2 vFinish;
    `
    shader.vertexShader = varying + 'attribute vec4 printRect; attribute float gloss;\n' + shader.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = uv.x > 1.5
            ? (vec2(1802.,110.) + vec2(uv.x - 2., uv.y) * vec2(196.,256.)) / 2048.
            : vec2(printRect.x, 1. - printRect.y - printRect.w) + uv * printRect.zw;
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        mat3 basis = mat3(instanceMatrix);
        vec3 scaleLocal = vec3(length(basis[0]), length(basis[1]), length(basis[2]));
        mat3 axes = mat3(modelViewMatrix) * mat3(basis[0]/scaleLocal.x, basis[1]/scaleLocal.y, basis[2]/scaleLocal.z);
        vEye = -mvPosition.xyz * axes;
        vNormalLocal = normalize(normal / scaleLocal);
        vFinish = vec2(gloss, position.y);`)
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 n = normalize(vNormalLocal);
      vec3 eye = normalize(vEye);
      vec3 ray = reflect(-eye, n);
      float edge = 1. - abs(dot(eye,n));
      float strip = 1. - smoothstep(.017,.075,abs(ray.x - .59));
      float rim = 1. - smoothstep(.012,.105,abs(ray.x + .8));
      float highlights = (.46*strip+.25*rim) * smoothstep(-.3,.74,ray.z)
        + .23*pow(edge,4.) + .24*pow(max(0.,ray.y),12.);
      float light = .65 + .35*smoothstep(0.,.16,vFinish.y);
      light *= 1.-.22*smoothstep(.8,1.,vFinish.y);
      outgoingLight = light * (outgoingLight + vFinish.x * highlights * vec3(.95,.97,1.));
      #include <opaque_fragment>
    `)
  }
  return material
}

export function groceryShelves(parent, surface, { box, cylinder, label, panel }) {
  const { map, slots } = groceryPrint(surface)
  const shapes = packageShapes()
  const batches = new Map()
  let seed = 474
  const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function add(shape, key, x, y, d, angle, scale, gain, tint = 0xffffff) {
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape).push({ x, y, d, angle, scale, tint, gain, uv: slots.get(key).wrap })
  }

  // Shop coordinates use depth into the shop. u runs along the shelf from
  // left to right for someone facing it, and v points out into the aisle.
  function fill(type, x, d, nx, nd, length, front) {
    const short = length < 1
    const put = (u, y, v, w, h, l, color) =>
      box(x - nd * u + nx * v, y, d + nx * u + nd * v, nx ? l : w, h, nx ? w : l, color)
    const decal = (u, y, v, w, h, uv) =>
      label(map, x - nd * u + nx * v, y, d + nx * u + nd * v, w, h, nx, nd, uv)
    const rotation = Math.atan2(nx, -nd)
    const drink = type === 'beer'
    const rail = type === 'juice' || type === 'snack' ? 0x94959e : 0xe2e1de
    const bays = Math.max(1, Math.round(length / 1.22))
    for (let k = 0; k <= bays; k++) {
      const u = length * (k / bays - 0.5)
      put(u, 1.291, 0.065, 0.042, 1.77, 0.048, 0xc3bfb5)
      for (let j = 0; j < 24; j++) put(u, 0.56 + 0.067 * j, 0.091, 0.012, 0.031, 0.004, 0x4b4a45)
    }
    for (const [level, [base, shape, order]] of displays[type].entries()) {
      const hanging = shape === 'hook'
      const y = hanging ? base + 0.19 : base
      const [w, h, depth] = sizes[shape]
      const row = order.split(' ')
      const n = Math.floor(length / (hanging ? 0.24 : w + 0.007))
      const pitch = length / n
      put(0, y, front / 2, length, 0.033, front, 0xcccac1)
      const point = (u, v) => [x - nd * u + nx * v, y + 0.017, d + nx * u + nd * v]
      const half = length / 2
      panel(map, [point(-half, front), point(half, front), point(half, 0), point(-half, 0)], [0.01, 2018 / 2048, 0.98, 28 / 2048])
      put(0, y - 0.008, front + 0.01, length, 0.056, 0.026, rail)
      put(0, y + 0.017, front + 0.023, length, 0.006, 0.007, 0xeeeae2)
      put(0, y - 0.038, front + 0.014, length, 0.009, 0.012, 0x625f59)
      if (shape === 'bag') {
        put(0, y + 0.047, front - 0.01, length, 0.005, 0.005, 0xaaa9a3)
        for (let j = 0; j < n; j++) put(j * pitch - length / 2, y + 0.032, front - 0.01, 0.004, 0.033, 0.004, 0x838280)
      }
      // A flavour usually occupies two to four facings. End displays have
      // just enough room to show a sample of the range.
      const tagEvery = Math.max(1, Math.round(0.264 / pitch))
      const groupSize = short || hanging ? 1 : shape === 'box' || shape === 'bag' ? 2 : tagEvery
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * pitch - length / 2
        const key = short ? row[Math.floor(i / tagEvery) % row.length] : row[Math.floor(i / groupSize) % row.length]
        const { ticket } = slots.get(key)
        if (i % tagEvery === 0 && (i === 0 || n - i > tagEvery * 0.5)) {
          const at = Math.min(length / 2 - 0.075, u + (tagEvery - 1) * pitch / 2)
          decal(at, y - 0.008, front + 0.026, 0.146, 0.049, ticket)
        }
        if (hanging) {
          put(u, base + 0.151, front * 0.5, 0.006, 0.008, front, 0x989693)
          put(u, base + 0.161, front, 0.006, 0.023, 0.007, 0x89877d)
        }
        // Gaps, partly depleted stacks and darker back rows break up the facing.
        const copies = short ? 1 : hanging ? 2 : drink || shape === 'carton' ? 3 : 2
        const first = !short && !hanging && noise() < 0.067 ? 1 : 0
        const stack = shape === 'can' && noise() > 0.13 ? 2 : 1
        const setback = 0.017 + depth / 2 + noise() * 0.027
        for (let j = first; j < copies; j++) {
          const v = front - setback - j * (depth + 0.009)
          const X = x - nd * u + nx * v, D = d + nx * u + nd * v
          const sideways = shape === 'carton' && (i + level * 17) % 29 === 9
          const turn = rotation + (sideways ? Math.PI / 2 : 0) + (noise() - 0.5) * (drink ? 0.4 : 0.108)
          const gain = (0.76 + 0.058 * level) * [1, 0.53, 0.27][j]
          for (let k = 0; k < stack; k++) {
            const bottom = hanging ? base : base + 0.018 + k * (h + 0.004)
            add(shape, key, X, bottom, D, turn, sizes[shape], gain)
            if (shape === 'glass') {
              const glass = key === 'cider' ? 0x955619 : ['heineken', 'tuborg', 'gus'].includes(key) ? 0x092612 : 0x241607
              add('bottle', key, X, bottom, D, turn, sizes[shape], gain, glass)
              cylinder(X, bottom + h - 0.004, D, 0.0159, 0.009, key === 'heineken' ? 0x277038 : 0xd9b774)
              if (!j) add('collar', key, X, bottom, D, turn, sizes[shape], gain)
            } else if (shape === 'carton') {
              const cap = key === 'pear' || key === 'village' ? 0x136f34 : 0xf4f0e6
              cylinder(X + nx * 0.008, bottom + h + 0.008, D + nd * 0.008, 0.0144, 0.019, cap)
            } else if (shape === 'can' || shape === 'jar') {
              const lid = shape === 'can' ? 0xd0c6a8 : key === 'salsa' ? 0xc3131e : 0x22449b
              cylinder(X, bottom + h, D, w * 0.475, shape === 'can' ? 0.004 : 0.011, lid)
              if (!j && shape === 'can') {
                cylinder(X, bottom + 0.003, D, w * 0.451, 0.005, 0xc4c1af)
                cylinder(X, bottom + h + 0.0025, D, 0.008, 0.002, 0x888984)
              }
            }
          }
        }
      }
    }
  }

  function finish() {
    const print = finishMaterial(map), glass = finishMaterial(null)
    const shine = { bottle: 0.68, collar: 0.29, can: 0.42, jar: 0.28, bag: 0.33, hook: 0.29, pouch: 0.31 }
    const obj = new T.Object3D(), tint = new T.Color()
    for (const [shape, list] of batches) {
      const geo = shapes[shape]
      if (!geo.hasAttribute('normal')) geo.computeVertexNormals()
      geo.setAttribute('gloss', new T.InstancedBufferAttribute(new Float32Array(list.map(
        item => (shine[shape] ?? 0.078) * item.gain,
      )), 1))
      geo.setAttribute('printRect', new T.InstancedBufferAttribute(new Float32Array(list.flatMap(item => item.uv)), 4))
      const mesh = new T.InstancedMesh(geo, shape === 'bottle' ? glass : print, list.length)
      mesh.name = 'Пятёрочка · ' + shape
      list.forEach((v, i) => {
        obj.position.set(v.x, v.y, -v.d)
        obj.rotation.y = v.angle
        obj.scale.set(...v.scale)
        obj.updateMatrix()
        mesh.setMatrixAt(i, obj.matrix)
        mesh.setColorAt(i, tint.set(v.tint).multiplyScalar(v.gain))
      })
      parent.add(mesh)
    }
  }
  return { fill, finish }
}

