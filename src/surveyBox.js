import * as T from 'three'
import { merge, part, solid } from './foodParts.js'
import { story } from './gameMode.js'
import { brass, enamel, iron, red, steel, yellow } from './strandFinish.js'
import { benchPlate } from './benchPlate.js'
import { surveyLine } from './surveyLine.js'
import { surveyPoint, surveyTurn } from './surveyPlan.js'

const { PI, sin, cos } = Math
const green = 0x557565, cream = 0xf4ead3, ink = 0x242a28, sides = [-1, 1]
const block = (x, y, z, w, h, d, color, a = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(a).translate(x, y, z), color)
const pin = (x, y, z, r, h, color, n = 14) =>
  part(new T.CylinderGeometry(r, r, h, n).translate(x, y, z), color)
const face = (r, depth, color, n) => pin(0, 0, 0, r, depth, color, n).rotateX(PI / 2)

// A punched metal plate, .445 × .107 m, centred at the origin and facing +Z.
export function surveyPlate() {
  const plate = [
    block(0, 0, 0, .445, .107, .019, brass),
    block(0, 0, .009, .43, .094, .008, green),
  ]
  const stamp = {
    Р: ['00 04 24 22 02'],
    О: ['00 04 24 20 00'],
    В: ['00 04 24 20 00', '02 22'],
    Н: ['00 04', '20 24', '02 22'],
    Е: ['20 00 04 24', '02 22'],
    7: ['04 24 10'], '–': ['02 22'], 2: ['04 24 22 02 00 20'], 0: ['00 04 24 20 00'],
    '·': ['12 12'],
  }
  const letters = 'РОВНОЕ·7–20'
  for (let i = 0; i < letters.length; i++) {
    const x = (i - 5) * .035
    for (const stroke of stamp[letters[i]]) {
      const points = stroke.split(' ')
      for (let k = 1; k < points.length; k++) {
        const [a, b] = [...points[k - 1]].map(Number), [u, v] = [...points[k]].map(Number)
        const bar = new T.PlaneGeometry(.011 * Math.hypot(u - a, v - b) + .0045, .0045)
        bar.rotateZ(Math.atan2(v - b, u - a)).translate(x + (a + u - 2) * .0055, (b + v - 4) * .0055, .014)
        plate.push(part(bar, cream))
      }
    }
  }
  return merge(plate)
}

function casework(ground) {
  const parts = [
    block(0, -.081, -.49, 1.28, .50, .62, green),
    block(0, -.319, -.49, 1.3, .067, .638, iron),
    block(0, -.064, -.18, 1.215, .402, .02, enamel),
    block(0, .151, -.49, 1.32, .066, .663, steel),
    block(0, .188, -.489, 1.29, .019, .617, green),
    benchPlate('lens').scale(.884, .884, 1).translate(.279, .003, -.157),
    surveyPlate().translate(.358, -.157, -.158),
    block(0, -.625, -.493, 1.047, .071, .05, steel),
  ]
  const c = cos(surveyTurn), s = sin(surveyTurn)
  for (const side of sides) {
    const x = .535 * side
    parts.push(
      block(x, -.653, -.487, .051, .081, .494, iron),
      block(.678 * side, -.072, -.5, .042, .034, .322, brass),
    )
    for (const z of [-.34, -.66]) {
      const foot = ground(surveyPoint.x + x * c + z * s, surveyPoint.z + z * c - x * s) - surveyPoint.y
      parts.push(
        block(x, (foot - .32) / 2, z, .064, -.32 - foot, .068, steel),
        block(x, foot, z, .16, .14, .16, iron),
        block(x, -.462, z, .072, .085, .074, yellow),
        block(side * .66, -.072, z, .082, .029, .033, iron),
      )
    }
    for (const y of [-.227, .097]) parts.push(face(.014, .02, brass, 6).translate(.573 * side, y, -.165))
    for (let j = 0; j < 5; j++) parts.push(block(.638 * side, -.192 + .048 * j, -.492, .013, .022, .246, ink))
  }
  for (let j = 0; j < 3; j++) parts.push(block(.483, .058 - j * .044, -.164, .112 - .016 * j, .015, .021, steel))
  const clock = [face(.189, .04, ink, 36), face(.172, .022, brass, 36).translate(0, 0, .021),
    face(.158, .021, cream, 36).translate(0, 0, .024), face(.016, .027, brass).translate(0, 0, .051)]
  for (let j = 0; j < 60; j++) {
    const hour = j % 5 === 0
    clock.push(block(0, hour ? .126 : .14, .037, hour ? .012 : .004, hour ? .036 : .009, .003,
      j ? ink : red).rotateZ(j * PI / 30))
  }
  parts.push(merge(clock).translate(-.364, -.057, -.16))
  for (const z of [-.168, -.125, -.082]) {
    parts.push(solid([[0, 0], [0, .113], [.012, .12], [.029, .086], [.031, .057], [.05, .057], [.05, 0]],
      (x, y) => y > .031 ? cream : red, 20).rotateX(PI / 2).translate(0, 0, z))
  }
  parts.push(face(.066, .021, brass, 12).translate(0, 0, -.031))
  return merge(parts)
}

// The legs lie flat in the tray, hinged at the four corners. The upper
// slice pivots round its rear edge as the lower slice rises.
function samples(root, material, fixed) {
  const stone = [0xb37562, 0x6a7076, 0xbfafa0]
  const seats = [], backs = []
  for (const [j, color] of stone.entries()) {
    const x = (j - 1) * .414
    fixed.push(pin(x, .213, -.472, .178, .033, iron, 24), pin(x, .227, -.472, .162, .027, brass, 24))
    seats.push(block(x, 0, 0, .21, .035, .205, color))
    backs.push(block(x, .014, .089, .21, .028, .18, color))
    for (const side of sides) {
      seats.push(block(x + side * .083, .022, -.084, .019, .019, .026, brass))
      backs.push(block(x + side * .083, .015, .017, .022, .036, .043, brass))
    }
    for (let k = 0; k < 24; k++) {
      const u = x + .096 * sin(53 * k + j), shade = k % 3 ? iron : cream
      backs.push(block(u, .029, .094 + .072 * cos(k * 1.75), .005 + .003 * (k % 3), .002, .007, shade))
      seats.push(block(u, .013 * cos(32 * k), .103, .007, .005, .001, shade))
    }
  }
  const seat = new T.Mesh(merge(seats), material), back = new T.Mesh(merge(backs), material)
  const legs = new T.InstancedMesh(block(0, -.069, 0, .04, .138, .04, 0xffffff), material, 12)
  for (let i = 0; i < 12; i++) legs.setColorAt(i, new T.Color(stone[Math.floor(i / 4)]))
  legs.boundingSphere = new T.Sphere(new T.Vector3(0, .322, -.472), .68)
  root.add(seat, back, legs)
  const m = new T.Matrix4(), rotation = new T.Matrix4()
  return u => {
    const a = (1 - u) * PI / 2, y = .2405 + .138 * cos(a) + .02 * sin(a)
    const top = y + .02 * sin(a)
    seat.position.set(0, top + .0175, -.472)
    back.position.set(0, top + .035, -.557)
    back.rotation.x = -u * PI / 2
    for (let i = 0; i < 12; i++) {
      const turn = i % 4 * PI / 2
      m.makeRotationZ(a).premultiply(rotation.makeRotationY(turn))
      m.setPosition((Math.floor(i / 4) - 1) * .414 + .078 * (sin(turn) - cos(turn)), y,
        -.472 + .078 * (cos(turn) + sin(turn)))
      legs.setMatrixAt(i, m)
    }
    legs.instanceMatrix.needsUpdate = true
  }
}

function apparatus(scene, ground, prepare, root) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  prepare(material)
  const fixed = [casework(ground)]
  const lift = samples(root, material, fixed)
  const minute = new T.Mesh(block(0, .058, 0, .009, .123, .006, red), material)
  const hour = new T.Mesh(block(0, .043, 0, .016, .089, .006, ink), material)
  const handle = new T.Mesh(merge([block(0, 0, -.011, .13, .042, .026, red), block(.043, 0, .002, .024, .011, .003, cream)]), material)
  minute.position.set(-.364, -.057, -.11)
  hour.position.set(-.364, -.057, -.118)
  root.add(new T.Mesh(merge(fixed), material), minute, hour, handle)
  scene.add(root)
  let previous, opening, spin = 0
  return (time, on, reduced) => {
    const dt = Math.min(.2, Math.max(0, time - (previous ?? time)))
    previous = time
    const amount = reduced || opening == null ? +on : Math.min(1, Math.max(0, opening + (on ? 1.9 : -1.9) * dt))
    if (opening !== amount) {
      opening = amount
      const u = amount * amount * (3 - 2 * amount)
      lift(u)
      handle.rotation.z = (u - .5) * PI / 2
    }
    if (!opening) spin = 0
    else if (on && !reduced) spin = (spin + dt * 6) % (24 * PI)
    minute.rotation.z = -2 * PI / 3 + spin % (2 * PI) * opening
    hour.rotation.z = 7 * PI / 9 + spin * opening / 12
  }
}

export function surveyBoxView(scene, ground, prepare, reduced) {
  let root, update
  const line = surveyLine(scene, ground, prepare, reduced)
  return (s, time) => {
    const walking = story() && s.mode === 'walk'
    const on = !!(s.surveyOn || s.quarryPulse)
    const near = walking && Math.hypot(s.x - surveyPoint.x, s.z - surveyPoint.z) < 88
    if (near && !root) {
      root = new T.Group()
      root.position.copy(surveyPoint)
      root.rotation.y = surveyTurn
      update = apparatus(scene, ground, prepare, root)
    }
    if (root) root.visible = near
    if (near) update(time, on, reduced)
    line(s, time, walking, on)
  }
}
