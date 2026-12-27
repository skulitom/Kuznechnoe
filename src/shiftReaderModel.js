import * as T from 'three'
import { merge, part } from './foodParts.js'
import { story } from './gameMode.js'
import { oldSet } from './litterPlan.js'
import { lampAt } from './mapperPlan.js'
import { shiftAt } from './shiftReader.js'
import { brass, enamel, iron, steel } from './strandFinish.js'
import { surveyPlate } from './surveyBox.js'

const tilt = .65, green = 0x426056, ink = 0x221e1a
const block = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
const stud = (x, y, z, r, depth, color, n = 12) =>
  part(new T.CylinderGeometry(r, r, depth, n).rotateX(Math.PI / 2).translate(x, y, z), color)

function housing() {
  // Sloped desk case with a rubber foot. The lid faces up towards the walker.
  const box = new T.BoxGeometry(.217, .1, .102).translate(0, -.04, -.016)
  const p = box.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) p.setY(i, (-.018 - p.getZ(i) * Math.cos(tilt)) / Math.sin(tilt))
  }
  box.computeVertexNormals()
  const panel = [
    block(0, 0, -.012, .224, .151, .02, green),
    block(0, 0, -.003, .215, .142, .005, enamel),
    surveyPlate().scale(.322, .322, .322).translate(-.017, .043, .003),
    stud(.076, .043, .002, .021, .008, steel),
    stud(.076, .043, .006, .0175, .005, brass),
    block(0, -.021, .001, .172, .026, .004, steel),
    block(0, -.021, .003, .159, .016, .003, ink),
  ]
  for (const side of [-1, 1]) {
    for (const y of [-.059, .059]) panel.push(stud(.099 * side, y, .001, .004, .005, iron, 6))
    panel.push(block(.053 * side, .013, .001, .026, .005, .004, green))
  }
  return merge([part(box, green), block(0, -.093, -.016, .219, .01, .109, iron), merge(panel).rotateX(-tilt)])
}

// A stamped brass tally on a captive pin. Its position shows the status
// even when the little lamp is washed out in daylight.
function tally() {
  return merge([
    stud(0, 0, .007, .008, .013, steel),
    stud(0, 0, .016, .034, .011, brass, 8),
    stud(0, 0, .022, .029, .003, 0xe7bf72, 8),
    stud(0, .019, .024, .004, .002, ink),
    block(0, .009, .024, .021, .004, .002, ink),
    block(0, 0, .024, .004, .026, .002, ink).rotateZ(-.55).translate(.002, -.002, 0),
  ])
}

// A scrap caught under the two screws at the left of the plate.
// Millimetres. Each line is a continuous stroke of blue carbon.
const drawings = {
  moon: [[[-2, 25], [-16, 19], [-23, 8], [-24, -5], [-17, -18], [-4, -24], [9, -22],
    [20, -14], [24, -3], [12, -6], [1, -1], [-5, 9], [-2, 25]]],
  pine: [[[0, 27], [-15, 10], [-8, 10], [-21, -4], [-13, -4], [-25, -17], [24, -17], [13, -4],
    [21, -4], [8, 10], [15, 10], [0, 27]], [[0, -17], [0, -26]]],
  fish: [[[-27, 0], [-18, 12], [-5, 16], [8, 11], [17, 0], [8, -10], [-5, -15], [-18, -12], [-27, 0]],
    [[17, 0], [27, 13], [27, -13], [17, 0]], [[-6, 15], [-2, 6], [-2, -6], [-6, -15]], [[-15, 3], [-13, 3]]],
}
function carbon(mark) {
  const bits = [block(0, 0, 0, 75, 70, 1.4, 0xf1dbac), block(-23, 31, 1, 25, 9, 2, 0xb8a680)]
  for (const line of drawings[mark]) {
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1], [u, v] = line[i]
      bits.push(block(0, 0, 0, Math.hypot(u - x, v - y) + 2.6, 4.4, .6, 0x243763)
        .rotateZ(Math.atan2(v - y, u - x)).translate((x + u) / 2, (y + v) / 2, 1))
    }
  }
  return merge(bits).scale(.001, .001, .001)
}

function reader(scene, ground, prepare) {
  const root = new T.Group(), face = new T.Group()
  root.position.copy(shiftAt(ground))
  root.rotation.y = -oldSet.a
  face.rotation.x = -tilt
  const paint = new T.MeshLambertMaterial({ vertexColors: true })
  prepare(paint)
  const tag = new T.Mesh(tally(), paint)
  tag.name = 'brass tally'
  tag.position.y = -.021
  const lamp = new T.Mesh(new T.SphereGeometry(.014, 12, 8), new T.MeshBasicMaterial())
  lamp.name = 'shift light'
  lamp.position.set(.076, .043, .009)
  lamp.scale.z = .6
  face.add(tag, lamp)
  root.add(new T.Mesh(housing(), paint), face)
  scene.add(root)
  const scraps = new Map()
  function impression(mark) {
    if (Object.hasOwn(drawings, mark) && !scraps.has(mark)) {
      const paper = new T.Mesh(carbon(mark), paint)
      paper.name = 'carbon ' + mark
      paper.position.set(-.064, -.017, .027)
      paper.rotation.z = -.09
      face.add(paper)
      scraps.set(mark, paper)
    }
    for (const [key, paper] of scraps) paper.visible = key === mark
  }
  return { root, tag, light: lamp.material.color, impression }
}

export function shiftReaderView(scene, ground, prepare, reduced) {
  let model, active, since, lastMark
  return (s, time) => {
    const near = story() && s.mode === 'walk' && Math.hypot(s.x - oldSet.x, s.z - oldSet.z) < 38
    if (model) model.root.visible = near
    if (!near) return
    model ??= reader(scene, ground, prepare)
    const { tag, light } = model, on = !!s.overnight?.gear
    const mark = s.claimStage === 'copy' && !s.neural ? s.claimMark : undefined
    if (mark !== lastMark) {
      model.impression(mark)
      lastMark = mark
    }
    if (on !== active) {
      since = on && active === false && !reduced ? time : -Infinity
      active = on
    }
    const u = on ? Math.min(1, (time - since) / .36) : 0
    tag.position.x = -.053 + .106 * u * u * (3 - 2 * u)
    if (on) light.setHex(0x89e7a3)
    else if (!s.neural && s.claimStage !== 'copy') light.setHex(0x433629)
    else light.setHex(0xffb336).multiplyScalar(reduced ? 1 : .57 + .43 * lampAt(time))
  }
}
