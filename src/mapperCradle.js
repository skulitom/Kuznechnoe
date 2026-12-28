import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { merge, part, plain } from './foodParts.js'
import { oldSet } from './litterPlan.js'
import { lampGlow, mapperModel } from './mapperModel.js'
import { redLeadEnd } from './partModel.js'

const steel = 0x59635d, edge = 0x9c9c82, brass = 0xd6933e
const box = (x, y, z, w, h, d, colour) => part(new T.BoxGeometry(w, h, d).translate(x, y, z), colour)

// Pick up the cut red wire where it comes out of the television. The base
// follows the slope of the pavement, the TV chassis is level. Millimetres.
function tray({ x, z, a, tip = 0, wireRise = 0 }) {
  const [u, height, w] = redLeadEnd
  const [tx, tz] = oldSet.point(u, w)
  const at = new T.Vector3(tx - x, height + wireRise, tz - z)
    .applyAxisAngle(new T.Vector3(0, 1, 0), -a)
    .applyAxisAngle(new T.Vector3(1, 0, 0), -tip).multiplyScalar(1000)
  const wire = new T.CatmullRomCurve3([at, new T.Vector3(24, 21, -82),
    new T.Vector3(42, 13, -55), new T.Vector3(42, 11, -30)])
  const parts = [
    part(new T.TubeGeometry(wire, 12, 3, 6), 0xc23a2c),
    part(new T.SphereGeometry(5, 8, 5).translate(...at), 0x56473e),
    box(42, 11, -31, 15, 14, 23, 0x433d37),
    box(0, 3, 65, 221, 9, 179, steel),
    box(0, 8, 65, 212, 3, 171, 0x343e3b),
    // The punched slip is trapped under the glass until the set swings up.
    box(-7, 11, 95, 140, 2, 90, 0xeee3c7),
    box(-7, 12.5, 130, 139, 1, 2, 0x966853),
  ]
  for (let i = 0; i < 5; i++) parts.push(box(54, 12.5, 60 + 15 * i, 5, 1, 6, steel))
  for (const side of [-1, 1]) parts.push(
    // The crossfall is a few millimetres across the width of the case.
    ...[5, 137].map(z => box(side * 87, -5, z, 19, 10, 17, 0x272420)),
    box(side * 106, 22, 24, 9, 40, 35, edge),
    part(new T.CylinderGeometry(12, 12, 18, 12).rotateZ(Math.PI / 2).translate(side * 108, 42, 24), steel),
    part(new T.CylinderGeometry(6, 6, 20, 10).rotateZ(Math.PI / 2).translate(side * 109, 42, 24), brass),
    box(side * 66, 11, 5, 24, 5, 26, brass),
    box(side * 87, 14, 137, 16, 11, 16, 0x52443a))
  return merge(parts).scale(.001, .001, .001)
}

// A shallow shoe holds the feet of the case between the bearings. It
// stays on the two pins when the portable set is lifted out.
function shoe() {
  const parts = [box(0, -13.5, -20, 184, 3, 18, steel)]
  for (const side of [-1, 1]) parts.push(
    box(side * 91, -5, -13, 7, 20, 30, steel),
    box(side * 91, -6, -2, 7.5, 6, 13, brass),
    part(new T.CylinderGeometry(7, 7, 12, 12).rotateZ(Math.PI / 2).translate(side * 95, 0, 0), brass))
  return merge(parts).scale(.001, .001, .001)
}

// Like an old test set returning to its stops. The walker's distance is
// the control. Walk backwards and the same two pins fold it down again.
export function mapperCradle(group, spot, reduced) {
  const rest = new T.Mesh(tray(spot), plain()), hinge = new T.Group()
  rest.name = 'TV test stand'
  hinge.name = 'map hinge'
  hinge.position.set(0, .042, .024)
  const set = mapperModel({ asleep: true }), pilot = lampGlow()
  set.position.set(0, -.012, -.024)
  set.add(pilot)
  hinge.add(new T.Mesh(shoe(), plain()), set)
  group.add(rest, hinge)
  const stamps = marks.map(mark => {
    const ink = new T.Mesh(carbonInk(mark).scale(.0012, .0012, .001).rotateX(-Math.PI / 2), plain())
    ink.name = mark
    ink.position.set(-.012, .013, .091)
    ink.visible = false
    group.add(ink)
    return ink
  })
  return (available, time, far) => {
    const rise = spot.taken ? 1 : !available ? 0 : reduced ? 1 : 1 - T.MathUtils.smoothstep(far, 2.35, 4.6)
    set.visible = !spot.taken
    hinge.rotation.x = T.MathUtils.lerp(Math.PI / 2, -.51, rise)
    if (rise > .7 && set.visible) pilot.userData.shine(time, far)
    else pilot.visible = false
    const mark = rise && spot.mark
    for (const ink of stamps) ink.visible = ink.name === mark
  }
}
