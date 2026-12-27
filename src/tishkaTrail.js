import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roomLevel } from './powerCut.js'
import { flights, front, lastStep, rear, rise, run, stairBay } from './stairPlan.js'
import { tishkaClues } from './tishkaPlan.js'

const [prints, thread, spool] = tishkaClues

// Bake a little relief into the wool and wood so all the clues in the hall
// can share the same draw call, including the flat marks on the concrete.
function tint(geometry, hex) {
  const { normal } = geometry.attributes, color = new T.Color(hex)
  const rgb = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  for (let i = 0; i < normal.count; i++) {
    const k = .69 + .29 * normal.getY(i) - .19 * normal.getX(i) + .11 * normal.getZ(i)
    rgb.setXYZ(i, k * color.r, k * color.g, k * color.b)
  }
  return geometry.setAttribute('color', rgb)
}

// A lobed pad and four toes. In the stair bay +u is
// right, +w is towards the street and a turn of zero faces into the house.
function paw() {
  const pad = new T.Shape([[-26,-22],[-14,-6],[-6,-2],[0,-5],[7,-2],[15,-6],[26,-22],
    [23,-31],[11,-29],[0,-34],[-11,-29],[-22,-31]].map(p => new T.Vector2(...p)))
  const pieces = [new T.ShapeGeometry(pad)]
  for (const side of [-1, 1]) {
    pieces.push(new T.CircleGeometry(1, 9).scale(8, 12, 1).rotateZ(.32 * side).translate(side * 30, 5, 0))
    pieces.push(new T.CircleGeometry(1, 9).scale(8, 13, 1).rotateZ(.14 * side).translate(side * 10, 20 + side, 0))
  }
  return mergeGeometries(pieces).translate(0, 18, 0).scale(.00115, .00115, 1).rotateX(-Math.PI / 2)
}

function yarn(points, radius, color) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  return tint(new T.TubeGeometry(curve, points.length * 3, radius, 6), color)
}

function snag() {
  // Two turns around the curved end of the first handrail. Its centre is
  // 128 mm beyond the last riser and 1.02 m above the landing.
  const loop = [[-.11,.77,.02],[-.075,.8,.005],[-.09,.91,.03],[-.045,.96,.005]]
  for (let i = 0; i <= 20; i++) {
    const a = i * Math.PI / 4
    loop.push([-.026 + .0026 * i, 1.02 + .039 * Math.sin(a), .042 - .039 * Math.cos(a)])
  }
  loop.push([.035,.969,.06],[.04,.9,.02],[0,.83,0],[.02,.78,-.033],[.06,.66,-.032],[.035,.57,-.04])
  return mergeGeometries([
    yarn(loop, .008, 0xe33728),
    yarn([[.032,.58,-.04],[.01,.537,-.027],[.02,.52,-.02]], .004, 0xff6c4b),
    yarn([[.032,.58,-.04],[.05,.542,-.048],[.045,.51,-.058]], .004, 0xca2327),
  ])
}

function bobbin() {
  // The spool has rolled onto its side below the radiator, unwinding as it went.
  const parts = []
  function roll(radius, length, x, color) {
    const cylinder = new T.CylinderGeometry(radius, radius, length, 16).rotateZ(Math.PI / 2)
    parts.push(tint(cylinder.translate(x, .07, 0), color))
  }
  roll(.054, .15, 0, 0x9f1f1c)
  for (const side of [-1, 1]) {
    roll(.07, .014, side * .08, 0xe5b87a)
    roll(.033, .006, side * .089, 0xc2884d)
    roll(.016, .007, side * .09, 0x4d2f21)
  }
  for (let i = -6; i <= 6; i++) roll(.058 + .002 * Math.sin(i), .01, .011 * i, i % 3 ? 0xe33728 : 0xc52724)
  const wood = mergeGeometries(parts).rotateY(-.36)
  return mergeGeometries([
    wood,
    yarn([[0,.022,-.02],[-.04,.006,-.083],[-.18,.006,-.14],[-.32,.006,-.04],
      [-.25,.006,.064],[-.18,.006,-.013],[-.24,.021,-.12],[-.42,.006,-.14],[-.57,.006,-.07]], .006, 0xdb2a1f),
  ])
}

export function tishkaTrail(scene) {
  const root = new T.Group()
  root.position.set(stairBay.x, stairBay.sill, stairBay.z)
  root.rotation.y = -stairBay.angle
  root.visible = false
  scene.add(root)
  const stamp = paw()
  function track(step, u, w, turn, color = 0x47433f) {
    return tint(stamp.clone().rotateY(-turn).translate(u, step * rise + .003, w), color)
  }
  // The concrete under the porch stays bare in winter. Stop short of the
  // raised mat, then pick up the trail again behind the moving steel door.
  const outside = [[-.5,.47,.95],[-.29,.41,.89],[-.25,.22,.76],[-.06,.17,.64],
    [0,0,.61],[.19,-.085,.52],[.21,-.3,.34]].map(([du, dw, turn], i) =>
      track(0, prints.u + du, prints.w + dw, turn, i % 2 ? 0x46403b : 0x352f2c))
  const hall = [
    snag().translate(thread.u, thread.step * rise, thread.w),
    bobbin().translate(spool.u, spool.step * rise, spool.w),
    track(0, .64, -.61, -.06), track(0, .75, -.85, .01), track(0, .68, -1.26, .15),
    track(thread.step, .61, -4.96, -.62), track(thread.step, .29, -5.24, -1.09),
    track(thread.step, -.23, -5.31, -1.97), track(thread.step, -.61, -4.99, -2.63),
    track(spool.step, -.66, -1.39, 2.96), track(spool.step, -.48, -1.06, 2.36),
    track(spool.step, -.24, -.96, 1.85), track(spool.step, .19, -1.04, 1.44),
    track(spool.step, .65, -1.13, .56), track(spool.step, .72, -1.47, .1),
    track(lastStep, .62, -5.04, -.53), track(lastStep, .2, -5.42, -1.02),
    track(lastStep, -.48, -5.93, -1.03),
  ]
  // Only occasional smudges survive on the way up. Their toes always point
  // to the next landing, on opposite sides of the well on alternate flights.
  for (let flight = 0; flight < flights; flight++) {
    const sign = flight % 2 ? -1 : 1
    for (const i of [1, 2, 6]) {
      const w = -(sign > 0 ? front : rear) - sign * (i - .5) * run
      const u = sign * (.69 + .07 * Math.sin(flight + i)) + (i === 1 ? -.05 : .05)
      hall.push(track(8 * flight + i, u, w, flight * Math.PI + .09 * Math.sin(i), 0x655d54))
    }
  }
  const inside = new T.MeshBasicMaterial({ vertexColors: true, userData: { cabin: true } })
  root.add(new T.Mesh(mergeGeometries(outside), new T.MeshBasicMaterial({ vertexColors: true })))
  root.add(new T.Mesh(mergeGeometries(hall), inside))
  return (s, visible = true) => {
    root.visible = visible && Math.hypot(s.x - stairBay.x, s.z - stairBay.z) < 16
    if (root.visible) inside.color.setScalar(.68 * roomLevel(s))
  }
}
