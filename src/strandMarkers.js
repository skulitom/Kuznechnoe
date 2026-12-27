import * as T from 'three'
import { merge, part, solid } from './foodParts.js'
import { foldRoom } from './foldRoomPlan.js'
import { story } from './gameMode.js'
import { blue, brass, copper, enamel, iron, red, steel, yellow } from './strandFinish.js'
import { hookSpots, plates, practiceRings, rescueRings, strandSites, wireEnds, wireSpots } from './strandSites.js'
import { bridgeEnds } from './wireCrossing.js'
import { wireCrossingView } from './wireCrossingView.js'
import { yardContact } from './yardTag.js'

const outdoor = [...practiceRings, ...rescueRings]
const { PI, cos, sin } = Math, sides = [-1, 1]
const zinc = 0x858d86, rubber = 0x2d2a24
const box = (x, y, z, w, h, d, tint) => part(new T.BoxGeometry(w, h, d), tint).translate(x, y, z)
const pin = (y, r, h, tint, n = 12) => part(new T.CylinderGeometry(r, r, h, n), tint).translate(0, y, 0)
const place = (parts, { x, y, z }, angle = 0) => merge(parts).rotateY(angle).translate(x, y, z)

function post(height, paint) {
  return [
    pin(.035, .19, .09, iron, 8),
    pin(.11, .104, .13, steel),
    pin(height / 2, .064, height, zinc),
    pin(height * .56, .067, .23, paint),
    pin(height * .56 + .076, .069, .036, enamel),
  ]
}

// The cable jackets carry the same tape as the post they lead to.
function cable(from, to, ground, paint) {
  const dx = to.x - from.x, dz = to.z - from.z, length = Math.hypot(dx, dz)
  const count = Math.ceil(length * 2), path = []
  for (let i = 0; i <= count; i++) {
    const u = i / count, bend = .16 * sin(3 * PI * u)
    const x = from.x + dx * u - bend * dz / length, z = from.z + dz * u + bend * dx / length
    path.push(new T.Vector3(x, ground(x, z) + .025, z))
  }
  const jacket = new T.TubeGeometry(new T.CatmullRomCurve3(path), count * 3, .027, 6)
  return part(jacket, (x, y, z) => {
    const d = ((x - from.x) * dx + (z - from.z) * dz) / length
    return d % 2.5 < .38 ? enamel : paint
  })
}

function pullRing(radius) {
  return [
    part(new T.TorusGeometry(radius, radius * .18, 8, 26), blue),
    box(0, radius, 0, radius * .63, radius * .38, radius * .44, iron),
    box(0, radius, 0, radius * .32, radius * .38, radius * .47, brass),
    box(0, -radius * .97, 0, radius * .7, radius * .38, radius * .39, enamel),
  ]
}

// The arm projects over the landing so there's no post at the walker's feet.
function davit(site, ground, start) {
  const { x, y, z, powered } = site
  const angle = start ? Math.atan2(start.x - x, start.z - z) : PI / 2
  // The middle ring is mounted on the outside stringer of the raised path.
  const turn = powered ? 0 : angle, offset = powered ? -1.07 : -1
  const pole = { x: x + offset * cos(turn), z: z - offset * sin(turn) }
  pole.y = powered ? foldRoom.balcony : ground(pole.x, pole.z)
  const parts = [
    place(post(y - pole.y + .53, blue), pole),
    place([
      box(offset / 2, .48, 0, -offset + .22, .12, .12, steel),
      box(0, .4, 0, .084, .21, .1, zinc),
      box(0, 0, 0, .68, .075, .072, steel).rotateZ(.76).translate(offset + .24, .2, 0),
    ], site, turn),
    place(pullRing(.31), site, angle),
  ]
  if (start) parts.push(cable(start, pole, ground, blue))
  return merge(parts)
}

function terminal(site, ground) {
  const free = site.x === wireEnds[0].x, h = site.y - (free ? ground(site.x, site.z) : foldRoom.balcony)
  const body = post(h, red).map(p => p.translate(0, -h, 0))
  body.push(pin(.015, .062, .39, copper), pin(.225, .076, .06, brass, 6))
  for (const v of [-.12, -.015, .09]) body.push(
    solid([[0, 0], [0, .184], [.025, .188], [.064, .14], [.085, .08], [.106, .08], [.106, 0]],
      (x, y) => y < .01 ? iron : y > .08 ? enamel : red, 20).translate(0, v, 0))
  if (free) {
    body.push(box(0, -.47, 0, .52, .246, .18, steel), box(0, -.47, 0, .48, .21, .185, enamel))
    for (const x of [-.12, .12]) body.push(box(x, -.47, 0, .048, .16, .19, iron))
    for (const x of [-.18, .06, .18]) body.push(box(x, -.47, 0, .018, .065, .19, iron))
  }
  return place(body, site)
}

function switchBox(site, ground, fixed, group, material) {
  const left = site.act === 'a', h = site.y - ground(site.x, site.z)
  const housing = post(h, yellow).map(p => p.translate(0, -h, 0))
  const lever = []
  housing.push(pin(0, .24, .22, steel, 24).rotateZ(PI / 2))
  for (const side of sides) {
    const rotate = g => g.rotateZ(-side * PI / 2)
    // Readable from either side of the cable even with the handle lowered.
    const badge = yardContact(!left, .092).translate(0, 0, .244)
    const mount = pin(.226, .092, .035, iron, 20).rotateX(PI / 2)
    housing.push(merge([mount, badge]).rotateX(-.28).rotateY(side < 0 ? PI : 0))
    housing.push(rotate(solid([[.105, 0], [.105, .239], [.132, .237], [.158, .213], [.16, 0]], enamel, 24)),
      rotate(pin(.165, .096, .025, iron)), rotate(pin(.183, .051, .022, brass)))
    for (const z of left ? [0] : [-.031, .031])
      housing.push(box(side * .163, .146, z, .012, .079, .022, iron))
    lever.push(box(side * .211, 0, 0, .065, .044, .044, steel),
      box(side * .235, 0, .108, .041, .041, .238, steel),
      pin(0, .043, .142, yellow).rotateZ(PI / 2).translate(side * .247, 0, .226),
      pin(0, .045, .069, rubber).rotateZ(PI / 2).translate(side * .247, 0, .226))
  }
  fixed.push(place(housing, site), cable(site, wireEnds[0], ground, yellow))
  const handle = new T.Mesh(merge(lever), material)
  const flag = new T.Mesh(box(left ? -.12 : .12, -.527, 0, .042, .04, .194, yellow), material)
  flag.position.copy(wireEnds[0])
  handle.position.copy(site)
  group.add(handle, flag)
  return s => {
    const on = s.strandPower || (left ? s.strandA : s.strandB)
    handle.rotation.x = on ? -.75 : .75
    flag.position.y = wireEnds[0].y + (on ? .114 : 0)
  }
}

function tread(w, d) {
  const parts = [
    box(0, -.054, 0, w - .034, .097, d - .025, zinc),
    box(0, -.003, 0, .59, .007, .086, iron),
    box(0, -.003, .043 - d / 2, w - .04, .008, .05, yellow),
  ]
  for (const side of sides) {
    parts.push(box(side * (w / 2 - .068), -.127, 0, .084, .23, d, steel))
    for (let i = 1; i < d * 6; i++)
      parts.push(box(0, -.002, side * i * .075, w - .186, .009, .018, steel))
  }
  return merge(parts)
}

// Only the locking pins move in their slots. The steel underfoot stays put.
function bridge(deck, fixed, material, reduced) {
  const shapes = new Map()
  for (const { x, y, z, w, d } of plates) {
    const deep = Math.min(w, d)
    if (!shapes.has(deep)) shapes.set(deep, tread(Math.max(w, d), deep))
    fixed.push(shapes.get(deep).clone().rotateY(w >= d ? 0 : -PI / 2).translate(x, y, z))
  }
  const bolts = new T.InstancedMesh(merge([pin(.003, .049, .008, brass), pin(.012, .034, .014, enamel, 6)]), material, plates.length)
  deck.add(bolts)
  const mat = new T.Matrix4()
  let lastX, lastZ
  return s => {
    deck.visible = !!s.strandPower
    if (!deck.visible || (lastX !== undefined && (reduced || lastX === s.x && lastZ === s.z))) return
    lastX = s.x
    lastZ = s.z
    for (const [i, { x, y, z, w, d }] of plates.entries()) {
      const wide = w >= d, shift = reduced ? 0 : .235 * Math.tanh((wide ? s.x - x : s.z - z) / 2)
      mat.setPosition(x + (wide ? shift : 0), y, z + (wide ? 0 : shift))
      bolts.setMatrixAt(i, mat)
    }
    bolts.instanceMatrix.needsUpdate = true
  }
}

function yard(scene, ground, material, reduced) {
  const group = new T.Group(), deck = new T.Group(), fixed = [], raised = [], moves = []
  group.add(deck)
  for (const site of strandSites) {
    if (site.act === 'anchor') (site.powered ? raised : fixed).push(davit(site, ground))
    else if (site.act === 'wire') fixed.push(terminal(site, ground))
    else if (site.act === 'latch') {
      fixed.push(place([box(0, .14, .095, .094, .24, .132, steel)], site))
      const latch = new T.Mesh(merge(pullRing(.207)), material)
      latch.position.copy(site)
      group.add(latch)
      moves.push(s => { latch.position.y = site.y - (s.strandLatch ? .128 : 0) })
    } else moves.push(switchBox(site, ground, fixed, group, material))
  }
  fixed.push(cable(wireSpots[0], wireEnds[0], ground, red))
  moves.push(bridge(deck, raised, material, reduced))
  group.add(new T.Mesh(merge(fixed), material))
  deck.add(new T.Mesh(merge(raised), material))
  scene.add(group)
  return s => {
    group.visible = !!s
    if (s) for (const update of moves) update(s)
  }
}

export function strandMarkers(scene, ground, prepare, reduced) {
  let show, material, spanView
  const practice = new Map()
  function finish() {
    if (!material) {
      material = new T.MeshLambertMaterial({ vertexColors: true })
      prepare(material)
    }
    return material
  }
  return (s, time) => {
    const here = story() && s.mode === 'walk'
    const nearSpan = here && bridgeEnds.some(p => Math.hypot(s.x - p.x, s.z - p.z) < 65)
    if (nearSpan && !spanView) spanView = wireCrossingView(scene, ground, finish(), reduced)
    spanView?.(nearSpan && s, time)
    const visible = here && Math.hypot(s.x - 430, s.z + 99) < 96
    if (visible && !show) show = yard(scene, ground, finish(), reduced)
    show?.(visible && s)
    const site = here && outdoor.find(p => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 48 ** 2)
    if (site && !practice.has(site)) {
      const support = new T.Mesh(davit(site, ground, hookSpots[practiceRings.indexOf(site)]), finish())
      practice.set(site, support)
      scene.add(support)
    }
    for (const [ring, mesh] of practice) mesh.visible = ring === site
  }
}
