import { sampleWagon } from './wagonNumbers.js'
import * as T from 'three'
import { part, merge } from './foodParts.js'
import { scalePoint } from './quarryPath.js'
import { brass, steel, iron } from './strandFinish.js'
import { latch, plate, plateEdge } from './tarePlan.js'

const { sin, cos, PI } = Math
const ink = 0x282820, red = 0xae4327, ochre = 0xe7af3e, milk = 0xfff1d3, spruce = 0x276052
const sides = [-1, 1]

// Wire the plate to the little folding gauge on the right of the main dial.
// The four corners sit above the dusting on the apron in winter too.
function floorScale(scene, floor, { mesh, box, disc, face }) {
  const { x, z } = plate, y = floor(x, z), edge = plateEdge
  const stand = new T.Group()
  scene.add(stand)
  stand.position.set(x, y, z)
  stand.rotation.x = Math.atan(floor(x, z - .5) - floor(x, z + .5))
  stand.rotation.z = Math.atan(floor(x + .5, z) - floor(x - .5, z))
  const flat = g => g.rotateX(-PI / 2)
  const base = [box(0, .004, 0, 2 * edge, .072, 2 * edge, iron)]
  const shoe = [box(0, .045, 0, .905, .015, .905, steel)]
  for (let i = -8; i <= 8; i++) shoe.push(box(0, .053, i * .048, .845, .003, .009, 0x484e49))
  for (const a of sides) {
    for (const b of sides) {
      base.push(flat(disc(.425 * a, .425 * b, .052, .014, .012, brass, 6)))
      shoe.push(flat(face(.315 * a, .392 * b, .056, .19, .041, ochre)),
        flat(face(.39 * a, .311 * b, .056, .04, .14, ochre)))
    }
    const toe = new T.Shape().moveTo(-.066, .015).lineTo(-.074, .148)
      .bezierCurveTo(-.074, .235, .068, .232, .072, .148)
      .lineTo(.06, .015).lineTo(0, .005).closePath()
    const print = [part(new T.ShapeGeometry(toe, 5), ochre), face(0, -.085, 0, .113, .131, ochre)]
    for (const v of [-.051, .052, .103, .151]) print.push(face(0, v, .001, .085, .009, iron))
    shoe.push(flat(merge(print).rotateZ(-.13 * a).translate(a * .135, -.022, .058)))
  }
  const dx = scalePoint.x - x + .5, dz = scalePoint.z - z
  // The armoured conduit comes out of the outside leg, clear of the press.
  const length = Math.hypot(dx, dz + edge)
  base.push(box(dx, .67, dz - .084, .033, 1.34, .034, iron),
    box(dx, .023, dz + .012, .035, .037, .226, iron),
    box(0, .025, 0, .04, .038, length, iron).rotateY(Math.atan2(dx, dz + edge)).translate(dx / 2, 0, (dz - edge) / 2))
  for (const v of [.1, .36, .65, .94]) base.push(box(dx * v, .045, -edge + (dz + edge) * v, .065, .012, .058, brass))
  mesh(stand, 'platform', merge(base))
  const tread = mesh(stand, 'treads', merge(shoe))
  return { stand, tread }
}

export function tareView(scene, floor, parts) {
  const { mesh, box, disc, line, face, number } = parts
  const { stand, tread } = floorScale(scene, floor, parts)
  const wing = new T.Group()
  scene.add(wing)
  wing.position.set(latch.x, scalePoint.y + .397, scalePoint.z - .074)
  const board = [
    box(0, .216, 0, .366, .432, .025, spruce),
    box(0, .216, .013, .346, .408, .006, 0x466e61),
    disc(0, .314, .018, .113, .012, iron, 32), disc(0, .314, .025, .106, .006, brass, 32),
    disc(0, .314, .03, .097, .005, milk, 32),
    // A short open wagon, with a brass ring where the sample hatch should be.
    face(0, .106, .018, .318, .112, red), face(0, .049, .019, .326, .011, iron),
    face(0, .167, .019, .33, .012, 0x712d20),
    face(0, .079, .02, .207, .044, 0x7a311f),
    number(sampleWagon, 0, .078, .021, .026, milk),
    box(0, .149, .024, .101, .095, .011, iron),
    box(0, .149, .031, .089, .085, .007, spruce),
    box(0, .195, .042, .034, .024, .041, brass),
    line(-.158, .257, -.108, .257, .019, .007, milk), line(.108, .257, .158, .257, .019, .007, milk),
    number('0', .044, .288, .034, .028, spruce),
  ]
  for (const a of sides) {
    for (const b of [.093, .135]) board.push(disc(a * b, .032, .019, .019, .005, ink),
      disc(a * b, .032, .022, .009, .004, brass))
    board.push(box(a * .126, .104, .021, .011, .1, .005, 0x763320),
      disc(a * .151, .39, .018, .009, .008, brass, 6),
      box(a * .132, .004, 0, .068, .026, .028, brass))
  }
  for (let i = -6; i <= 6; i++) {
    const tick = i * .2, long = i % 3 === 0
    const shade = i < -2 ? red : i > 4 ? spruce : ink
    board.push(face(.078 * sin(tick), .314 + .078 * cos(tick), .034,
      i > 4 || i < -2 ? .015 : .004, long ? .024 : .015, shade, -tick))
  }
  function boot(x, y, color) {
    return merge([face(x - .007, y + .023, .019, .025, .042, color),
      face(x, y + .008, .019, .041, .016, color)])
  }
  board.push(boot(-.132, .262, ochre))
  mesh(wing, 'tare', merge(board))
  const bootStamp = mesh(wing, 'toe', boot(.132, .262, milk))
  const arrow = mesh(wing, 'tare needle', merge([
    box(0, .033, 0, .006, .103, .003, ink), disc(0, 0, .003, .013, .006, ink),
    disc(0, 0, .007, .006, .003, brass)]))
  arrow.position.set(0, .314, .038)
  const ring = mesh(wing, 'scale ring', merge([
    part(new T.TorusGeometry(.044, .009, 6, 24), 0xffc559).translate(0, -.039, 0),
    box(0, .002, 0, .058, .012, .015, 0xe2a643),
  ]))
  ring.position.set(0, .195, .061)
  const free = mesh(wing, 'zero', merge([
    disc(0, .149, .036, .032, .004, 0x91d898),
    number('0', 0, .149, .039, .04),
  ]))
  return (visible, gauge, reduced) => {
    wing.visible = stand.visible = visible
    if (!visible) return
    wing.rotation.x = -(1 - (gauge?.lift ?? 0)) * PI / 2
    arrow.rotation.z = -(gauge?.needle ?? 0) * 1.1
    const tug = gauge?.pull && !reduced ? sin(PI * gauge.pull / .81) : 0
    free.visible = !!gauge?.free
    bootStamp.position.y = .036 + .065 * tug
    ring.rotation.x = -1.17 * (gauge?.swing || tug)
    tread.position.y = gauge?.load ? -.006 : 0
  }
}
