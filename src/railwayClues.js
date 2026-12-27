import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { depot, planCoordinates } from './plazas.js'
import { holes, ticketTrays } from './railwayLead.js'
import { sideSteps, stationPoint } from './railwayPath.js'
import { lamplit } from './roomLamps.js'
import { bearing, datum, deck, nameBoards, railPoint } from './stationPlan.js'
import { booths, entry, hallLevel, inTicketOffice } from './ticketPlan.js'

const paper = 0xffe8b9, ink = 0x253e52, red = 0x942e27, enamel = 0x195651, brass = 0xe0ad57
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const rim = (x, y, z, r) => part(new T.RingGeometry(.72 * r, r, 16), brass).translate(x, y, z)
const pin = (x, y, z, r, color) =>
  part(new T.CylinderGeometry(r, r, 2, 12), color).rotateX(Math.PI / 2).translate(x, y, z)

// Millimetres. The folded ticket and the punch sit on the same stack of blanks.
function tray(punch) {
  const face = new T.Shape().moveTo(-138, 0).lineTo(138, 0).lineTo(138, 86)
    .lineTo(132, 92).lineTo(-132, 92).lineTo(-138, 86).closePath()
  const pieces = []
  for (const i of holes) {
    const x = (i - 4) * 28
    face.holes.push(new T.Path().absarc(x, 56, 9, 0, Math.PI * 2))
    pieces.push(rim(x, 56, 2, 12))
    if (punch) {
      pieces.push(pin(x, 56, 4, 8, paper))
      // К, Е, Ч on the three plungers.
      const stroke = (u, v, w, h, turn = 0) =>
        pieces.push(box(0, 0, 0, w, h, 1, ink).rotateZ(turn).translate(x + u, 56 + v, 5.5))
      if (i === 0) {
        stroke(-3, 0, 2, 10)
        for (const side of [-1, 1]) stroke(1, side * 2, 8, 2, side * .65)
      } else if (i === 4) {
        stroke(-3, 0, 2, 10)
        for (const v of [-4, 0, 4]) stroke(0, v, 7, 2)
      } else {
        stroke(3, 0, 2, 10)
        stroke(0, 0, 7, 2)
        stroke(-3, 2, 2, 6)
      }
    }
  }
  pieces.push(part(new T.ExtrudeGeometry(face, { depth: 1, bevelEnabled: false, curveSegments: 4 }), paper))
  for (let i = -4; i <= 4; i++) {
    const x = i * 28
    pieces.push(box(x, 78, 1.5, 21, 5, 1, red))
    if (i < 4) pieces.push(box(x + 14, 55, 1.5, 1.5, 32, 1, 0xaf9b7c))
  }
  if (punch) {
    pieces.push(box(0, 46, -7, 288, 100, 14, enamel), box(0, 20, 1.5, 211, 6, 1, red))
    for (const side of [-1, 1]) {
      pieces.push(box(0, 0, 0, 23, 6, 1, red).rotateZ(side * .55).translate(-96, 20 + side * 6, 1.5))
      for (const y of [10, 81]) pieces.push(pin(side * 131, y, 2, 4, brass))
    }
  } else {
    // The red commuter below the perforations also appears on the filed slip.
    pieces.push(box(0, 18, 1.5, 206, 19, 1, red), box(-76, 29, 1.5, 39, 5, 1, red))
    for (let i = -4; i <= 4; i++) pieces.push(box(22 * i, 21, 2.5, 14, 8, 1, paper))
  }
  const tilt = .51
  const front = merge(pieces).rotateX(-tilt).translate(0, punch ? 11 : 0, 44)
  const support = punch
    ? box(0, 7, -4, 287, 14, 104, ink)
    : box(0, 46, -.5, 264, 92, 1, ink).rotateX(tilt).translate(0, 0, 44 - 184 * Math.sin(tilt))
  return merge([front, support]).scale(.001, .001, .001)
}

// The letter centres on the enamel panel are 110 atlas pixels apart.
// The brass eyelets hang from the lower rail, leaving the letters readable.
function eyelets() {
  return merge(holes.flatMap(i => {
    const x = (i - 4) * 3.566 * 110 / 1020
    return [
      box(x, -.492, .053, .074, .116, .019, red),
      part(new T.TorusGeometry(.083, .019, 6, 16), brass).translate(x, -.62, .054),
    ]
  }))
}

function cues(scene, stage) {
  const platform = stage === 1
  const paint = platform ? plain() : new T.MeshBasicMaterial({ vertexColors: true, userData: { cabin: true } })
  const points = platform ? nameBoards.map(u => {
    const [x, z] = railPoint(u, -2.45)
    return { x, z }
  }) : ticketTrays
  const pair = new T.InstancedMesh(platform ? eyelets() : tray(stage === 2), paint, points.length)
  if (!platform) lamplit(pair)
  const pose = new T.Matrix4().makeRotationY(platform ? -bearing : -depot.angle)
  const y = platform ? datum + deck + 2.6 : hallLevel + 1.054
  points.forEach(({ x, z }, i) => pair.setMatrixAt(i, pose.setPosition(x, y, z)))
  scene.add(pair)
  return pair
}

// An enamel ticket on the timber fascia and the rail either side of the
// stairs. Both faces read left to right, even on the return journey.
function plates(scene) {
  const face = [box(0, 0, 11, 704, 136, 4, paper), box(0, -37, 15, 578, 31, 4, red)]
  for (let i = -4; i <= 4; i++) {
    face.push(box(i * 73, 53, 15, 56, 10, 4, red), box(i * 61, -33, 19, 34, 13, 4, paper))
  }
  for (const i of holes) {
    const x = (i - 4) * 73
    face.push(pin(x, 14, 15, 21, ink), rim(x, 14, 18, 28))
  }
  for (const side of [-1, 1]) face.push(pin(side * 331, -35, 15, 9, brass))
  const front = merge(face)
  const plate = merge([box(0, 0, 0, 724, 156, 18, enamel), front, front.clone().rotateY(Math.PI)])
  const signs = new T.InstancedMesh(plate.scale(.001, .001, .001), plain(), 3)
  signs.name = 'station ticket plates'
  signs.raycast = () => {}
  // The fascia faces the platform at w=5.99, above the existing office sign.
  const door = stationPoint(entry.x, 5.999)
  const pose = new T.Matrix4().makeRotationY(-depot.angle)
  signs.setMatrixAt(0, pose.setPosition(door.x, datum + 3.45, door.z))
  pose.makeRotationY(-bearing)
  for (const side of [-1, 1]) {
    const [x, z] = railPoint(sideSteps.u + side * (sideSteps.width / 2 + .55), -2.47)
    signs.setMatrixAt(side < 0 ? 1 : 2, pose.setPosition(x, datum + deck + .907, z))
  }
  signs.computeBoundingSphere()
  scene.add(signs)
  return signs
}

export function railwayClues(scene) {
  const stages = []
  let current, signs
  return (s, eye) => {
    const stage = s.railStage
    const walk = s.mode === 'walk' && story() && Math.abs(s.x - depot.x) < 45 && Math.abs(s.z - depot.z) < 60
    const visible = walk && (stage === 1
      ? Math.abs(eye - datum - deck) < 4
      : (stage === 0 || stage === 2) && Math.abs(eye - ticketTrays[0].y) < 1.88 &&
        inTicketOffice(s.x, s.z) && planCoordinates(depot, s.x, s.z)[1] > booths.front)
    const next = visible ? (stages[stage] ??= cues(scene, stage)) : undefined
    const stairs = stage === 1 || stage === 2
    const marked = walk && (stairs || stage === 0 && s.railPrint || stage === 3 && s.luggageTag)
    if (marked) {
      signs ??= plates(scene)
      signs.count = stairs ? 3 : 1
    }
    if (signs) signs.visible = !!marked
    if (current === next) return
    if (current) current.visible = false
    if (next) next.visible = true
    current = next
  }
}
