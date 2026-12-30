import * as T from 'three'
import { putAway } from './putAway.js'
import { hitInstances } from './shelfShapes.js'
import { stall } from './wares.js'
import { atOnce } from './frameBudget.js'

// Texture coordinates refer to the two product pictures supplied for the shop.
// The four flavours share one photograph. Project each onto its own profile,
// including the red cap, neck, shoulder, waist, label and five moulded feet.
export const bottles = [
  ['Дюшес', 155, 20, 957],
  ['Байкал', 431, 25, 951],
  ['Тархун', 702, 29, 951],
  ['Буратино', 974, 17, 945],
]
export const sodaIds = ['dushes', 'baikal', 'tarhun', 'chernoburatino']
const profile = [
  [0, 0],
  [0, 0.22],
  [0.006, 0.29],
  [0.042, 0.29],
  [0.048, 0.28],
  [0.054, 0.253],
  [0.063, 0.28],
  [0.068, 0.254],
  [0.13, 0.472],
  [0.216, 0.78],
  [0.268, 0.916],
  [0.32, 0.986],
  [0.365, 0.985],
  [0.402, 0.921],
  [0.434, 0.844],
  [0.469, 0.841],
  [0.509, 0.937],
  [0.545, 0.98],
  [0.564, 0.98],
  [0.568, 0.957],
  [0.852, 0.957],
  [0.858, 0.984],
  [0.912, 0.964],
  [0.959, 0.89],
  [0.985, 0.775],
  [1, 0.58],
  [1, 0],
]
// Keep a smaller silhouette on the outer rows and the long wall display.
const shelfProfile = [0, 2, 4, 7, 9, 12, 15, 19, 20, 23, 25, 26].map((i) => profile[i])
// From the bottom up, one unit high and as wide as it really is.
export const sodaOutline = profile.slice(1).reverse().map(([t, r]) => [1 - t, r * 0.051])
export function meshGrid(n, m, point) {
  const p = [],
    uv = [],
    lit = [],
    indices = []
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, y, z, s, t, g] = point(i / n, j / m, j)
      p.push(x, y, z)
      uv.push(s, 1 - t)
      lit.push(g, g, g)
      const a = j * (n + 1) + i
      if (i < n && j < m) indices.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2)
    }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(lit, 3))
  return geo
}
export function bottleShape([, cx, top, base], detailed) {
  const contour = detailed ? profile : shelfProfile
  return meshGrid(detailed ? 16 : 8, contour.length - 1, (u, v, j) => {
    const [t, r] = contour[j]
    const a = (u - 0.5) * Math.PI * 2
    const foot = Math.max(0, (t - 0.922) / 0.078)
    const ridge = (1 - Math.cos(a * 5)) * 0.5 * foot
    const radius = r * 0.051 * (1 - 0.18 * ridge)
    const dx = Math.sin(a)
    // Centre each label on the curved front. Keep neighbouring bottles and
    // the white sweep outside the UV range even at grazing angles.
    const label = t > 0.565 && t < 0.854
    const offset = label
      ? 124 * Math.min(1, Math.abs(a) / 1.37) * Math.sign(dx)
      : dx * r * (t > 0.205 && t < 0.55 ? 109 : 118)
    const y = top + (base - top) * t
    return [
      dx * radius,
      (1 - t + 0.022 * ridge) * 0.326,
      Math.cos(a) * radius,
      (cx + offset) / 1121,
      Math.min(y, base - 32) / 974,
      (0.47 + 0.52 * Math.max(0, Math.cos(a - 0.28))) * (0.88 + 0.11 * (1 - t)) * (t > 0.855 ? 0.81 : 1),
    ]
  })
}
export function snackShape(art) {
  // A pillow pack tapers at the seals, with a little slack along each fold.
  return meshGrid(art ? 10 : 14, art ? 6 : 10, (u, t) => {
    const a = (u - 0.5) * Math.PI * 2
    const x = Math.sin(a),
      z = Math.cos(a)
    const fullness = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.44)
    const seam = Math.min(1, t * 13, (1 - t) * 13)
    const half = 0.086 - 0.012 * fullness + 0.003 * Math.cos(t * 9)
    const crease = 0.0028 * Math.sin(15 * x + 4 * t) + 0.0014 * Math.cos(22 * x - 3 * t)
    const thickness = 0.003 * seam + fullness * (0.036 + crease)
    const m = 1 - Math.abs(x)
    return [
      half * x,
      (1 - t) * 0.179 + seam * (0.004 * x + 0.003 * Math.sin(x * 6)) + crease * (1 - seam),
      thickness * z,
      art ? art[0] + (0.5 + x * 0.5) * art[2] : (498 + x * (350 + 50 * (1 - fullness))) / 1024,
      art ? art[1] + t * art[3] : (159 + t * 679 + 22 * (1 - m) * (1 - t)) / 1024,
      (0.68 + 0.31 * Math.abs(z) + crease * 41) * (0.69 + 0.31 * seam),
    ]
  })
}

export function brandedStock(group, atlas, assets) {
  // The graphics card already has these two photographs, so all settings of them were made when they were loaded.
  const material = map => new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const soda = material(assets.lemonade),
    snack = material(assets.korochki)
  const printed = new T.MeshBasicMaterial({ map: atlas.print, vertexColors: true, side: T.DoubleSide })
  const variants = new Map(), meshes = new Map(), hide = putAway(meshes), shop = stall(group)
  function place(drink, flavour, detailed, x, y, d, nx, nd, turn, brightness) {
    const key = drink ? bottles[flavour][0] + (detailed ? ' · detail' : '') : 'snack-' + flavour
    if (!variants.has(key)) {
      const wrapped = flavour === 1
      variants.set(key, {
        name: drink
          ? 'Черноголовка · ' + bottles[flavour][0]
          : wrapped
            ? 'Три корочки · курица карри'
            : 'Снеки',
        geo: drink
          ? bottleShape(bottles[flavour], detailed)
          : snackShape(wrapped ? null : atlas.item('snack', flavour)),
        mat: drink ? soda : wrapped ? snack : printed,
        list: [],
      })
    }
    // The shelf faces the aisle, but the pack turns a little in its slot.
    // Pick and remove the same copy, including its real neck or folded seam.
    const angle = Math.atan2(nx, -nd), bounds = new T.Box3()
    const list = variants.get(key).list, parts = [[key, list.length]]
    list.push([x, y, d, angle + turn, brightness, bounds])
    shop.offer(drink ? sodaIds[flavour] : flavour === 1 ? 'korochki' : 'snack-' + flavour, x, y, d, drink ? [0.1, 0.326, 0.1] : [0.17, 0.18, 0.075],
      { angle, bounds, pick: (eye, look) => hitInstances(meshes, parts, eye, look), take: gone => hide(parts, gone) })
  }
  function* steps() {
    const m = new T.Object3D(),
      tint = new T.Color()
    for (const [key, { geo, mat, name, list }] of variants) {
      yield
      const inst = new T.InstancedMesh(geo, mat, list.length)
      inst.name = name
      if (!geo.boundingBox) geo.computeBoundingBox()
      list.forEach(([x, y, d, angle, gain, bounds], j) => {
        m.position.set(x, y, -d)
        m.rotation.y = angle
        m.updateMatrix()
        bounds.copy(geo.boundingBox).applyMatrix4(m.matrix)
        inst.setMatrixAt(j, m.matrix)
        inst.setColorAt(j, tint.setScalar(gain))
      })
      group.add(inst)
      meshes.set(key, inst)
    }
  }
  return { place, steps, finish: () => atOnce(steps()) }
}
