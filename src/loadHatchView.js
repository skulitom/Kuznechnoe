import * as T from 'three'
import { tokenPrint } from './deskCarbon.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { loadHatch, loadYaw } from './loadHatchPlan.js'

// Millimetres. The flange beds against the gondola skin, 90 mm behind the aim point.
const iron = 0x383532, rust = 0x80462e, edge = 0x71655b, enamel = 0x365b57
const zinc = 0xb0aba0, brass = 0xcf8430, yellow = 0xf6bf46, cream = 0xffedc4
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const pin = (x, y, z, r, d, color, n = 6) =>
  part(new T.CylinderGeometry(r, r, d, n), color).rotateX(Math.PI / 2).translate(x, y, z)
const bar = (x, y, z, length, width, angle, color) =>
  part(new T.PlaneGeometry(length, width), color).rotateZ(angle).translate(x, y, z)

function frame() {
  const parts = [box(0, 0, -83, 748, 411, 19, rust), box(0, 0, -73, 700, 364, 12, 0x171616)]
  for (const side of [-1, 1]) {
    parts.push(box(333 * side, 0, -23, 42, 376, 122, iron),
      box(337 * side, 0, 39, 28, 372, 6, edge),
      box(0, 173 * side, -13, 706, 32, 122, iron),
      box(0, 188 * side, -12, 716, 9, 137, edge))
    for (const y of [-163, -61, 61, 163])
      parts.push(pin(337 * side, y, 45, 11, 8, iron), pin(337 * side, y, 50, 7, 7, zinc))
    for (const x of [-223, 223]) {
      parts.push(part(new T.CylinderGeometry(13, 13, 88, 10), iron)
        .rotateZ(Math.PI / 2).translate(x, side * 161, 58))
      for (const dx of [-33, 33])
        parts.push(part(new T.CylinderGeometry(15, 15, 17, 10), edge)
          .rotateZ(Math.PI / 2).translate(x + dx, side * 161, 58))
    }
  }
  return merge(parts)
}

function lip(side) {
  const patina = (x, y) => y * side < 0 ? 0x456963 : enamel
  const pieces = [box(0, 81, 0, 622, 156, 19, iron), box(0, 80, 9, 609, 144, 11, patina),
    box(0, 9, 14, 614, 10, 13, edge), box(0, 154, 11, 623, 8, 9, rust),
    box(0, 153, -16, 596, 9, 22, edge), box(0, 158, 0, 607, 6, 21, iron)]
  for (const x of [-223, 223]) {
    pieces.push(box(x, 26, 16, 39, 49, 7, edge), pin(x, 37, 21, 8, 7, zinc))
    for (const y of [54, 93, 132]) pieces.push(pin(Math.sign(x) * 289, y, 16, 6, 6, edge))
  }
  for (let i = 0; i < 22; i++)
    pieces.push(bar(272 * Math.cos(i * 8), 21 + i * 5.8, 15, 4 + i % 5 * 3, 2, .04 * i, i % 3 ? iron : rust))
  if (side > 0) {
    const { picks, number } = tokenPrint()
    pieces.push(part(number, cream).scale(5, -5, 1).translate(-33, 82, 16),
      part(picks, cream).scale(1.25, -1.25, 1).translate(-233, 93, 16),
      box(191, 132, 20, 62, 54, 11, iron))
  } else {
    pieces.push(pin(191, 119, 21, 46, 14, iron, 16), pin(191, 119, 32, 32, 11, brass, 16))
    for (const y of [41, 80, 119]) pieces.push(box(-56, y, 16, 361, 17, 14, 0x476962))
  }
  return merge(pieces).scale(1, -side, 1)
}

function lever() {
  return merge([box(0, 41, 0, 29, 121, 18, brass), box(0, 48, 7, 24, 106, 9, yellow),
    pin(0, 0, 12, 20, 9, yellow, 12), pin(0, 0, 19, 10, 9, iron),
    box(0, 91, 18, 17, 22, 30, brass), box(0, 91, 35, 77, 26, 21, yellow),
    // The lead seal still hangs by one strand, torn free of the keeper.
    bar(29, 75, 35, 55, 3, 1.42, edge), bar(39, 68, 35, 19, 3, -.64, zinc),
    pin(26, 45, 35, 15, 7, zinc, 10), pin(26, 45, 39, 8, 2, edge)])
}

// Slice a continuous chipped profile. Each seam runs dead level through the bevels.
function granite() {
  const rows = [
    [-123, -114, 105, 14], [-66, -137, 154, 26], [61, -151, 115, 19], [103, -83, 69, -3],
  ]
  const face = y => {
    const i = y <= -66 ? 0 : y <= 61 ? 1 : 2
    const [a, ...bottom] = rows[i], [b, ...top] = rows[i + 1]
    const [l, r, z] = bottom.map((v, j) => T.MathUtils.lerp(v, top[j], (y - a) / (b - a)))
    return [[l, y, -43], [l + 9, y, z], [l + 54, y, 38], [r - 47, y, 38], [r - 14, y, z], [r, y, -43]]
  }
  const rock = [], seams = []
  const stone = [0x454a51, 0x928d88, 0x696a6c, 0x48545e, 0x433f41, 0x35353b]
  // One batch per colour, even across the many small strata.
  const layers = new Map()
  function facet(color, ...vertices) {
    if (!layers.has(color)) layers.set(color, [])
    layers.get(color).push(...vertices.flat())
  }
  const copper = 0xe39565, blue = 0x81d0d4
  let from = face(-123)
  for (const [y, color] of [[-89], [-83, copper], [-66], [-52], [-49, blue], [-40], [-35, copper],
    [41], [46, copper], [55], [58, blue], [61], [75], [81, copper], [103]]) {
    const to = face(y)
    for (let i = 0; i < from.length; i++) {
      const j = (i + 1) % from.length
      facet(color ?? stone[i], from[i], from[j], to[i], to[i], from[j], to[j])
    }
    from = to
  }
  const base = face(-123)
  for (let i = 0; i < from.length; i++) {
    const j = (i + 1) % from.length
    facet(0x969693, from[i], from[j], [42, 128, -27])
    facet(0x35353b, base[j], base[i], [0, -123, -23])
  }
  for (const [color, points] of layers) {
    const surface = new T.BufferGeometry()
    surface.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    surface.computeVertexNormals()
    const pieces = color === copper || color === blue ? seams : rock
    pieces.push(part(surface, color))
  }
  for (let i = 1; i <= 91; i++) {
    const x = i * 43 % 113 - 56, y = i * 41 % 147 - 73
    if (Math.hypot(x, y) < 33 || Math.abs(y) >= 33 && Math.abs(y) <= 61) continue
    rock.push(bar(x, y, 38.4, i % 6 + 2, 1 + i % 3, i, i % 3 ? 0xb7ada0 : 0x302e32))
  }
  const white = 0xfffbe9
  seams.push(part(new T.RingGeometry(26, 29, 24), white).translate(0, 2, 39),
    bar(0, 6, 39, 4, 31, 0, white), pin(0, 2, 40, 4, 2, white))
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    seams.push(bar(22 * Math.cos(a), 2 + 22 * Math.sin(a), 39, i % 3 ? 2 : 5, 2, a, white))
  }
  return { stone: merge(rock), veins: merge(seams) }
}

function* make(scene) {
  const root = new T.Group()
  root.name = 'load hatch'
  root.position.copy(loadHatch)
  root.rotation.y = loadYaw
  root.scale.setScalar(.001)
  function add(name, geometry, parent = root, paint = plain()) {
    const mesh = new T.Mesh(geometry, paint)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
  const gravel = []
  for (const [x, y, r, h, color] of [
    [-225, -105, 84, 68, 0x857268], [-124, -68, 80, 59, 0x514d4e], [-257, -37, 60, 54, 0x656362],
    [-176, 15, 68, 67, 0x786d69], [-271, 29, 54, 56, 0x483f3d],
    [232, -111, 85, 66, 0x575155], [154, -41, 67, 66, 0x99897d], [256, -29, 59, 49, 0x786d69],
    [179, 28, 77, 46, 0x574f4e], [276, 46, 46, 57, 0x7d7776], [216, 83, 61, 52, 0x605952],
  ]) gravel.push(part(new T.DodecahedronGeometry(1), color).rotateX(x).rotateZ(y)
    .scale(r, h, 47).translate(x, y, -17))
  yield
  add('wagon flange', merge([frame(), ...gravel]))
  yield
  const hood = add('sample hood', lip(1))
  yield
  const tray = add('sample tray', lip(-1))
  hood.position.set(0, 161, 58)
  tray.position.set(0, -161, 58)
  const catchBar = add('brass latch', lever(), tray)
  catchBar.position.set(191, 119, 48)
  yield
  const { stone, veins } = granite()
  const pieces = [stone]
  for (const [x, z, r] of [[-192, 3, 35], [-151, 26, 18], [-238, -15, 12], [156, 17, 27], [206, 24, 18]]) {
    pieces.push(part(new T.IcosahedronGeometry(1), r % 2 ? 0x696a6c : 0x938c87)
      .rotateZ(x).scale(r, r * .65, r).translate(x, -123 + r * .48, z))
  }
  const sample = add('granite', merge(pieces))
  const bands = add('dial and seams', veins, sample, plain().clone())
  scene.add(root)
  return { root, hood, tray, catchBar, sample, bands }
}

export function loadHatchView(scene, reduced) {
  let model, building, opening = false, wasOpen = false
  return s => {
    const distance = (s.x - loadHatch.x) ** 2 + (s.z - loadHatch.z) ** 2
    if (!story() || s.mode !== 'walk' || !(distance < 45 ** 2)) {
      if (model) model.root.visible = false
      return
    }
    // Spread the hinges and stone over several frames on the approach. A
    // walker returning directly to the siding needs the whole latch at once.
    if (!model) {
      building ??= make(scene)
      do model = building.next().value
      while (!model && distance < 12 ** 2)
      if (!model) return
      building = undefined
    }
    const { root, hood, tray, catchBar, sample, bands } = model
    root.visible = true
    const open = !!s.loadOpen
    if (!open || !s.loadTouch || reduced) opening = false
    else if (!wasOpen) opening = true
    wasOpen = open
    const t = open ? opening ? 1 - s.loadTouch : 1 : 0
    const swing = T.MathUtils.smoothstep(t, .2, .73)
    const slide = T.MathUtils.smoothstep(t, .6, .97)
    catchBar.rotation.z = 1.56 * T.MathUtils.smoothstep(t, 0, .19)
    hood.rotation.x = -2.03 * swing
    tray.rotation.x = Math.PI / 2 * swing
    sample.position.set(0, -7 - 21 * slide, 104 * slide)
    sample.visible = swing > 0
    bands.material.emissive.setHex(s.loadLit ? 0x979283 : 0x251910)
  }
}
