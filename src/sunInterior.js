import * as T from 'three'
import { shopRoom } from './shopKit.js'
import { shopAngle, shopPoint } from './shopPlan.js'
import { counter, doorX, leaf, opening, rise, sill, stair } from './sunPlan.js'
import { batch } from './shopBatch.js'
import { shopView, wallReady } from './shopSight.js'
import { prepareClassics } from './classicPrint.js'
import { classicStock } from './classicShelves.js'
import { stall } from './wares.js'
import { shopPrint, tiledFloor } from './sunPrint.js'
import { fitCounter, stockRoom } from './sunStock.js'

const oak = 0x935533,
  walnut = 0x58372b,
  ivory = 0xf8f2dc,
  steel = 0xa5aaab
function group(parent, x = 0, y = 0, d = 0) {
  const node = new T.Group()
  node.position.set(x, y, -d)
  parent.add(node)
  return node
}

function entrance(root, glass, print) {
  const leaves = []
  for (const side of [-1, 1]) {
    const door = group(root, doorX - side * leaf)
    const parts = batch(door)
    const { box, label } = parts
    for (const x of [side * 0.038, side * (leaf - 0.038)]) box(x, 1.15, 0, 0.076, 2.3, 0.083, ivory)
    const x = (side * leaf) / 2
    for (const y of [0.06, 0.77, 1.32, 2.24]) box(x, y, 0, leaf, 0.091, 0.09, ivory)
    box(x, 0.41, 0, 0.62, 0.64, 0.06, 0xd4cebe)
    box(x, 0.07, 0, 0.72, 0.1, 0.099, steel)
    label(glass, x, 1.51, 0, leaf - 0.114, 1.47, 0, -1)
    for (const k of [-1, 1]) {
      box(side * 0.632, 1.136, k * 0.113, 0.034, 0.39, 0.034, walnut)
      for (const y of [0.955, 1.316]) box(side * 0.632, y, k * 0.075, 0.033, 0.035, 0.102, walnut)
    }
    if (side < 0) {
      box(x, 1.57, -0.018, 0.49, 0.161, 0.018, walnut)
      print(parts)('door', x, 1.57, -0.029, 0.477, 0.146)
    }
    parts.finish()
    leaves.push({ door, side })
  }
  return (s) => {
    for (const { door, side } of leaves) door.rotation.y = side * (s.sunOut ? -1 : 1) * opening(s.sunSwing)
  }
}

function hatch(root, print) {
  const node = group(root, counter.right, 0.981, (counter.front + counter.back) / 2)
  const parts = batch(node)
  const span = counter.right - counter.left
  parts.box(-span / 2, 0, 0, span - 0.015, 0.065, 0.9, oak)
  parts.box(-span / 2, -0.038, 0, span - 0.03, 0.019, 0.878, walnut)
  for (const k of [-1, 1]) {
    parts.box(-0.052, 0.036, 0.317 * k, 0.105, 0.013, 0.112, steel)
    parts.box(-span + 0.172, 0.068, 0.334 * k, 0.17, 0.02, 0.025, 0xc5b292)
    for (const x of [0.102, 0.242]) parts.box(-span + x, 0.047, 0.334 * k, 0.015, 0.046, 0.024, steel)
  }
  parts.box(-span / 2, -0.082, -0.423, 0.55, 0.116, 0.035, walnut)
  print(parts)('hatch', -span / 2, -0.082, -0.444, 0.54, 0.113)
  parts.finish()
  return (s) => {
    node.rotation.z = -opening(s.sunLift)
  }
}

function stairs(parts, sign) {
  const { box, cylinder } = parts
  const { start, end, count, wall, divider } = stair
  const pitch = (end - start) / count,
    step = rise / (2 * count)
  const half = rise / 2
  box(wall, 2.755, 5.956, 0.14, 5.51, 5.056, 0xf0dfb9)
  box(9.86, half - 0.085, 7.56, 4.01, 0.17, 1.94, 0xc7ac8b)
  // Two opposite flights sharing one full-width landing and a steel balustrade.
  for (const first of [true, false]) {
    const l = first ? divider : wall + 0.07,
      r = first ? 11.85 : divider
    for (let i = 0; i < count; i++) {
      const y = first ? (i + 1) * step : rise - i * step
      const d = start + i * pitch
      const nose = d + (first ? 0 : pitch)
      box((l + r) / 2, y - 0.134, d + pitch / 2, r - l, 0.261, pitch, 0xb09170)
      box((l + r) / 2, y - 0.021, d + pitch / 2, r - l + 0.012, 0.043, pitch + 0.014, 0xd4c0a7)
      box((l + r) / 2, y - 0.009, nose, r - l + 0.018, 0.025, 0.039, 0x61473a)
      box((l + r) / 2, y + 0.001, nose + (first ? 0.06 : -0.06), r - l, 0.006, 0.014, walnut)
    }
    const a = Math.atan2(half, end - start) * (first ? 1 : -1)
    for (const x of first ? [divider + 0.062, r - 0.069] : [divider - 0.062, l + 0.069]) {
      for (let n = 0; n <= 18; n++) {
        const top = first ? (half * n) / 18 : rise - (half * n) / 18
        cylinder(x, top + 0.457, start + ((end - start) * n) / 18, n % 6 ? 0.014 : 0.033, 1.102, 0x494848)
      }
      box(
        x,
        (first ? 0 : half) + half / 2 + 1.009,
        (start + end) / 2,
        0.087,
        0.075,
        Math.hypot(half, end - start) + 0.113,
        oak,
        0,
        a,
      )
    }
  }
  box(8.662, rise * 0.5, start + 0.049, 1.53, rise, 0.104, 0xebd7ac)
  box(8.662, 0.525, start - 0.01, 1.53, 1.05, 0.023, 0xb78665)
  box(8.662, .07, start - .018, 1.53, .14, .033, walnut)
  box(8.662, 1.026, start - .022, 1.53, .066, .028, oak)
  for (const y of [1.371, 1.84]) box(8.658, y, start - .015, 1.438, .455, .019, walnut)
  for (const [x, w] of [[10.57, 1.806], [8.857, 1.53]]) box(x, 3.202, 8.477, w, x > 10 ? .55 : .474, .024, walnut)
  sign('stair', 8.658, 1.84, start - 0.028, 1.407, 0.43)
  sign('food', 8.658, 1.371, start - 0.028, 1.407, 0.43)
  sign('turn', 10.57, 3.202, 8.462, 1.776, 0.52)
  sign('down', 8.857, 3.202, 8.462, 1.5, 0.444)
  for (let i = 0; i <= 14; i++)
    cylinder(divider + 0.062 + i * 0.164, rise + 0.467, start, 0.019, 0.958, 0x424344)
  box(10.67, rise + 0.965, start, 2.39, 0.078, 0.085, oak)
  box(10.68, rise + 0.294, start, 2.38, 0.041, 0.041, 0x554f4b)
  box(10.71, rise + 0.58, start - 0.05, 1.598, 0.414, 0.042, walnut)
  sign('way', 10.71, rise + 0.58, start - 0.074, 1.55, 0.38)
}

// Geraniums in earthenware pots, tucked between the blinds and sill edge.
function geranium({ cylinder, produce }, x, petals) {
  const d = .329
  cylinder(x, .588, d, .061, .016, 0x813e26)
  cylinder(x, .643, d, .05, .103, 0xb95d36)
  cylinder(x, .692, d, .057, .024, 0xd48252)
  cylinder(x, .705, d, .049, .005, 0x482f23)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    produce(x + .059 * Math.cos(a), .734 + .012 * (i % 4), d + .049 * Math.sin(a), .053, .016, .038,
      [0x4a7136, 0x739342, 0x355d38][i % 3], -.57 * Math.sin(a), .63 * Math.cos(a))
  }
  for (const side of [-1, 1]) {
    const y = .876 + side * .032
    cylinder(x + side * .023, (y + .71) / 2, d, .004, y - .704, 0x456537, 0, -side * .27)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      produce(x + side * .043 + .021 * Math.cos(a), y + i * .006, d + .018 * Math.sin(a),
        .023, .022, .021, i < 3 ? petals : 0xff9280)
    }
  }
}

export function sunRoom(parts, sign, floor, upper) {
  const { box, panel } = parts
  const wall = upper ? 0xf0e6ce : 0xf9e7c4,
    trim = upper ? 0x4b8585 : 0xad6240
  // Keep the slab edges and even the widest moulding inside the brick
  // shell. Its front and sides are single faces at d = 0 and x = 0, 12.
  const inset = 0.05
  // Leave a full-height void over both flights and the turn.
  const slab = (l, r, far) => {
    box((l + r) / 2, -0.078, (far + inset) / 2, r - l, 0.134, far - inset, 0xf6eedc)
    panel(
      floor,
      [
        [l, 0, 0],
        [r, 0, 0],
        [r, 0, far],
        [l, 0, far],
      ],
      [l / 12, 1 - far / 8.65, (r - l) / 12, far / 8.65],
    )
  }
  slab(inset, stair.wall, 8.59)
  slab(stair.wall, 12 - inset, upper ? stair.start : 8.59)
  if (upper) box(6, 2.689, 4.32, 11.9, 0.074, 8.54, 0xf9f4e7)
  // Wall spans end at the inside corners. The final two components
  // point into the room so a trim layer only thickens the visible face.
  const front = (l, r) => [l, r, inset, 0.152, 0, 1]
  for (const [l, r, near, far, dx, dd] of [
    [inset, 0.1625, inset, 8.59, 1, 0],
    [11.8375, 12 - inset, inset, 8.59, -1, 0],
    [0.1625, 11.8375, 8.4885, 8.59, 0, -1],
    ...(upper
      ? [front(0.1625, 11.8375)]
      : [front(0.1625, doorX - leaf), front(doorX + leaf, 11.8375)]),
  ]) {
    const x = (l + r) / 2, d = (near + far) / 2
    for (const [y, h, color, out] of [
      [1.425, 2.854, wall, 0],
      [0.51, 1.02, trim, 0.007],
      [0.07, 0.14, walnut, 0.016],
      [1.026, 0.066, oak, 0.015],
      [2.58, 0.091, ivory, 0.011],
    ]) {
      const u = dx * out, v = dd * out
      // Let the ends wrap the jamb instead of sharing the wall's end face.
      const w = r - l + Math.abs(u) + Math.abs(v) / 2
      box(x + u / 2, y, d + v / 2, w, h, far - near + Math.abs(v), color)
    }
  }
  if (!upper) {
    box(doorX, 2.51, 0.101, 2 * leaf, 0.428, 0.102, wall)
    sign('exit', doorX, 2.47, 0.164, 0.672, 0.164, 0, 1)
    box(doorX, 0.008, 0.971, 1.813, 0.014, 1.42, 0x514844)
    for (let i = 0; i < 38; i++) box(doorX, 0.016, 0.277 + i * 0.037, 1.766, 0.006, 0.015, 0x67594f)
  }
  for (const x of upper ? [2.32, 4.91, 7.424, 10.115] : [2.32, 4.91, 7.424]) {
    const w = upper ? 0.85 : 1.53
    box(x, 1.39, 0.175, w + 0.142, 1.695, 0.075, 0x9f8668)
    box(x, 1.39, 0.223, w, 1.604, 0.044, 0xfff9dd)
    const shut = !upper && x !== 4.91
    box(x, 1.39, 0.25, w - 0.091, 1.51, 0.02, shut ? 0xcdbfa8 : 0xcae1de)
    if (!shut) sign('pane', x, 1.39, .262, w - .09, 1.509, 0, 1)
    for (let j = 0; j < (shut ? 26 : 5); j++) box(x, 2.11 - j * 0.058, 0.263, w - 0.092, 0.048, 0.029, 0xe3d7bc)
    box(x, 0.549, 0.243, w + 0.201, 0.062, 0.263, ivory)
    box(x, .508, .28, w + .11, .028, .143, 0xa39074)
    box(x, 1.39, 0.278, 0.055, 1.59, 0.044, ivory)
    box(x, 1.649, 0.28, w, 0.052, 0.046, ivory)
    if (x !== 4.91) {
      // White cast-iron radiators beneath the three exposed windows.
      const n = upper ? 8 : 12
      for (const y of [.154, .402]) box(x, y, .237, n * .078, .042, .063, 0xb7aa94)
      for (let i = 0; i < n; i++) {
        const u = x + (i - (n - 1) / 2) * .078
        box(u, .278, .232, .055, .312, .114, 0xd6cdb4)
        box(u, .278, .294, .041, .29, .025, ivory)
      }
      box(x + n * .039, .278, .226, .026, .319, .032, steel)
      box(x + n * .039, .46, .226, .046, .042, .056, ivory)
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 5; i++)
        box(
          x + side * (w / 2 - i * 0.046),
          1.433,
          0.293 + (i % 2) * 0.028,
          0.054,
          1.764,
          0.06,
          i % 2 ? 0xe4d19f : ivory,
        )
  }
  for (const x of [1.59, 4.23, 6.76, 10.02])
    for (const d of [1.85, 4.2, 6.84]) {
      if (x > 8 && !upper && d > 3) continue
      const y = upper ? 2.611 : 2.674
      box(x, y, d, 1.375, .073, .367, 0xc2bfb3)
      box(x, y - .04, d, 1.316, .015, .328, 0xa4a49b)
      for (const k of [-1, 1]) {
        box(x, y - .048, d + .078 * k, 1.273, .021, .121, 0xfffbd7)
        box(x, y - .061, d + .078 * k, 1.241, .01, .061, 0xffffff)
      }
      for (let i = -5; i <= 5; i++) box(x + i * .117, y - .061, d, .012, .022, .312, 0xe3deca)
    }
  for (let i = 1; i < 14; i++) {
    const z = i * 0.6
    const w = upper || z < stair.start ? 11.72 : 7.68
    box(0.14 + w / 2, upper ? 2.65 : 2.71, z, w, 0.009, 0.012, 0xd6d1bc)
  }
}

// Both storeys are lined with solid boards. From the street there is
// just the one opening, below the lintel on the ground floor.
const openingBox = new T.Box3(new T.Vector3(doorX - leaf - .08, -.05, -.17), new T.Vector3(doorX + leaf + .08, 2.38, .01))
const shelves = new T.Box3(new T.Vector3(.2, .06, -8.42), new T.Vector3(stair.wall - .12, 2.50, -.2))
function shopSight(storey, boxes, ground) {
  const upper = boxes !== ground
  const { eye, locate, doorInView, missesEntrance } = shopView(openingBox, .1)
  function hidden(renderer, camera, box) {
    if (!ground.parent.visible || !wallReady(renderer, camera, ground) || upper && !wallReady(renderer, camera, boxes)) return false
    const gap = locate(camera, ground)
    const { x, y, z } = eye
    if (!(y > .02 && y < 2.65)) return false
    if (!(x < -gap || x > 12 + gap || z < -8.65 - gap || z > gap)) return false
    if (upper) {
      if (z <= gap) return false
      // Even the lowest ray crosses an upstairs wall if it's already
      // above the floor just inside the front lining.
      const front = (z + .14) / (z - box.min.z)
      if (y + (rise + box.min.y - y) * front > rise) return true
      // From straight outside, rays through the door hit the floor or
      // the wall beside the stairs. Allow for a seam above the slab.
      // A ray rising 12 mm per 10 cm crosses the lining before it can
      // pass through that 9 mm gap. Keep shallower views and the sides.
      return x >= .2 && x <= 11.8 && rise - .02 - y > .12 * (z + .05)
    }
    return !doorInView() || missesEntrance(box)
  }
  for (const mesh of storey.children) {
    if (!mesh.isMesh || mesh === boxes || mesh.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
        mesh.onAfterRender !== T.Object3D.prototype.onAfterRender) continue
    const geometry = mesh.geometry
    const shape = mesh.isInstancedMesh ? mesh : geometry
    if (!shape.boundingBox) shape.computeBoundingBox()
    const box = shape.boundingBox
    if (!shelves.containsBox(box)) continue
    const range = mesh.isInstancedMesh ? mesh : geometry.drawRange
    let count
    mesh.onBeforeRender = (renderer, scene, camera) => {
      count = range.count
      if (camera.isPerspectiveCamera && !renderer.getRenderTarget() && !scene.overrideMaterial && scene.matrixWorldAutoUpdate &&
          mesh.matrixWorld.equals(boxes.matrixWorld) && hidden(renderer, camera, box)) range.count = 0
    }
    mesh.onAfterRender = () => { range.count = count }
  }
}

export function installSunShop(scene, surface) {
  const [x, z] = shopPoint(0, 0)
  const root = group(scene, x, sill, -z)
  root.rotation.y = -shopAngle
  const glass = new T.MeshBasicMaterial({
    color: 0xb6dbdc,
    transparent: true,
    opacity: 0.145,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const print = shopPrint(surface)
  const swing = entrance(root, glass, print)
  let lift, expected
  const { furnish, show } = shopRoom(root, function* (inside) {
    const floor = tiledFloor(surface)
    lift = hatch(inside, print)
    yield
    let ground
    for (const upper of [false, true]) {
      const storey = group(inside, 0, upper ? rise : 0)
      const parts = batch(storey),
        sign = print(parts)
      // The shelves behind the counter are the seller's to reach.
      const shop = stall(storey, 4.3), classics = !upper && classicStock(storey, surface, parts, 'Солнышко')
      sunRoom(parts, sign, floor, upper)
      geranium(parts, 2.32 - (upper ? .13 : .36), 0xc72e38)
      geranium(parts, 7.424 + (upper ? .13 : .36), 0xd14261)
      yield
      if (!upper) stairs(parts, sign)
      yield
      fitCounter(parts, sign, glass, upper, shop)
      yield
      stockRoom(parts, sign, glass, upper, classics, shop)
      yield
      if (classics) yield* classics.steps()
      yield* parts.steps()
      ground ??= parts.boxMesh
      shopSight(storey, parts.boxMesh, ground)
    }
  }, 55)
  function update(eye, state) {
    const distance = eye.distanceToSquared(root.position)
    root.visible = distance < 600 ** 2
    if (!root.visible) return
    swing(state)
    if (!expected && distance < 170 ** 2) {
      expected = true
      prepareClassics(surface)
    }
    // The starting street is close enough to see through the windows.
    // Let the shared product sheet arrive in strips before exposing the
    // shelves, unless the walker has already reached the shop itself.
    if (show(distance, distance < 20 ** 2)) lift(state)
  }
  return Object.assign(update, { furnish })
}
