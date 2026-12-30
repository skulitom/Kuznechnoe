import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks, readPencil } from './claimPlan.js'
import { lampOn } from './flatLamps.js'
import { studyPrinter } from './flatStudy.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { late } from './liquid.js'
import { stairBay } from './stairPlan.js'
import { spot } from './teaPlan.js'
import { inStudy } from './television.js'

// Millimetres, face up, tucked just under the foot of the anglepoise.
export const deskPaper = spot([3.86, -3.619], .7806)
// The blue backing comes out of the very slot that took the duplicate.
const feeder = spot([studyPrinter.x, studyPrinter.d + .072], .82)
const lip = spot([studyPrinter.x, studyPrinter.d + .27], .82)
function deliver(back, progress = 1) {
  const out = T.MathUtils.smoothstep(progress, .37, .57)
  const over = T.MathUtils.smoothstep(progress, .54, 1)
  const air = Math.sin(Math.PI * over)
  back.position.copy(feeder).lerp(lip, out).lerp(deskPaper, over)
  // A little static lift clears the mouse and keyboard. The last
  // corner settles beneath the foot of the lamp.
  back.position.y += .115 * air
  back.rotation.set(-Math.PI / 2 + .145 * air * Math.cos(over * 5),
    Math.PI - stairBay.angle + .07 * air, -.046 * over - .13 * air, 'YXZ')
}

export function carbonStock() {
  const face = new T.Shape().moveTo(-88, -54).lineTo(88, -54).lineTo(88, 42)
    .lineTo(76, 54).lineTo(-88, 54).closePath()
  for (const x of [-80, 80]) for (let y = -40; y <= 40; y += 16)
    face.holes.push(new T.Path().absarc(x, y, 3, 0, Math.PI * 2))
  const pieces = [part(new T.ExtrudeGeometry(face, { depth: .55, bevelEnabled: false, curveSegments: 3 }), 0xffedc2)]
  const line = (x, y, w, h, color) =>
    pieces.push(part(new T.PlaneGeometry(w, h), color).translate(x, y, .7))
  line(0, 32, 140, 4, 0xab3c29)
  line(0, -49, 140, 1.6, 0x304775)
  line(0, -15, 140, 1, 0xbda887)
  for (const x of [-71, 71]) line(x, 0, 1, 94, 0xbda887)
  return merge(pieces)
}

// The two settings of the time stamp share the same personal impression.
const digits = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 8: 'abcdefg', 9: 'abfgcd',
}
export function timeStamp(time) {
  const lines = []
  const line = (x, y, w, h) => lines.push(part(new T.PlaneGeometry(w, h)).translate(x, y, 0))
  for (const [i, char] of [...time].entries()) {
    const x = [-20, 3, 19, 35, 58][i]
    if (char === ':') {
      line(x, 10, 4, 4)
      line(x, 24, 4, 4)
      continue
    }
    const strokes = digits[char]
    for (const [key, y] of [['a', 32], ['g', 17], ['d', 2]])
      if (strokes.includes(key)) line(x, y, 17, 4)
    for (const [key, side, y] of [['b', 1, 24.5], ['c', 1, 9.5], ['e', -1, 9.5], ['f', -1, 24.5]])
      if (strokes.includes(key)) line(x + 7 * side, y, 4, 14)
  }
  return merge(lines).translate(0, -11, 0)
}

export function impression(mark, drawing) {
  const strokes = mark ? [carbonInk(mark).scale(.62, .62, 1).translate(-51, 6, 0)] : []
  let previous
  for (const point of readPencil(drawing) ?? []) {
    if (point === -1) {
      previous = undefined
      continue
    }
    const x = (point % 256 - 127.5) * .44, y = -18 - (point >> 8) * .44
    const dx = previous ? x - previous.x : 0, dy = previous ? y - previous.y : 0
    strokes.push(part(new T.PlaneGeometry(Math.hypot(dx, dy) + 1.7, 1.7))
      .rotateZ(Math.atan2(dy, dx)).translate(x - dx / 2, y - dy / 2, 0))
    previous = { x, y }
  }
  return merge(strokes)
}

// The same two punches stamp the brass check and its paper impression.
export function tokenPrint() {
  const bar = (w, h) => part(new T.BoxGeometry(w, h, 1), 0x553018)
  const picks = [], number = []
  for (const side of [-1, 1]) {
    picks.push(bar(6, 54).rotateZ(.89 * side).translate(0, 1, 0),
      bar(26, 10).rotateZ(.89 * side).translate(-21 * side, 18, .1))
  }
  for (const line of [
    [[-24, 7], [-16, 7], [-21, -7]], [[-12, 0], [-5, 0]],
    [[0, 7], [8, 7], [8, 0], [0, 0], [0, -7], [8, -7]],
    [[14, 7], [22, 7], [22, -7], [14, -7], [14, 7]],
  ]) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [u, v] = line[i]
    number.push(bar(Math.hypot(u - a, v - b) + 2, 2.5)
      .rotateZ(Math.atan2(v - b, u - a)).translate((a + u) / 2, (b + v) / 2, 0))
  }
  return { picks: merge(picks), number: merge(number) }
}

// The brass check in millimetres, face up. The hole goes right through it.
export function tokenCheck() {
  const blank = new T.Shape()
  blank.moveTo(-46, 27).lineTo(-20, 51).lineTo(20, 51).lineTo(46, 27)
    .lineTo(46, -30).lineTo(25, -51).lineTo(-25, -51).lineTo(-46, -30).closePath()
  const hole = new T.Path()
  hole.absarc(0, 34, 9, 0, Math.PI * 2)
  blank.holes.push(hole)
  const brass = new T.ExtrudeGeometry(blank, { depth: 6, bevelThickness: 1.5, bevelSize: 2, bevelSegments: 1, curveSegments: 8 })
  const { picks, number } = tokenPrint()
  return merge([part(brass, (x, y, z) => z < 6 ? 0x935126 : z === 6 ? 0xffe5a5 : 0xe9ae53),
    picks.translate(0, 0, 8), number.translate(0, -32, 8)])
}

function make(scene, mark, drawing) {
  const back = new T.Mesh(part(new T.BoxGeometry(182, 113, .6), 0x396575), plain())
  back.name = 'desk carbon'
  back.scale.setScalar(.001)
  const sheet = new T.Mesh(carbonStock(), plain())
  const paint = new T.MeshLambertMaterial({ userData: late })
  const signature = new T.Mesh(impression(mark, drawing), paint)
  const received = timeStamp('05:59'), posted = timeStamp('06:01')
  const stamp = new T.Mesh(received, paint)
  signature.position.z = stamp.position.z = 1.2
  sheet.add(signature, stamp)
  back.add(sheet)
  scene.add(back)
  return { back, sheet, signature, stamp, paint, received, posted }
}

export function deskCarbonView(scene) {
  let paper, lastMark, lastPosition
  return s => {
    const mark = story() && s.routine && inStudy(s) && s.claimMark
    const show = marks.includes(mark) && (s.feedingCopy != null ? s.feedingCopy >= .37
      : s.claimStage === 'pending' || s.claimStage === 'return' || s.claimStage === 'sent')
    if (paper) paper.back.visible = !!show
    if (!show) return
    // The drawing is fixed when posted. Read the defensive copy only once.
    if (!paper) paper = make(scene, mark, s.pencil)
    else if (lastMark !== mark) {
      paper.signature.geometry.dispose()
      paper.signature.geometry = impression(mark, s.pencil)
    }
    lastMark = mark
    const progress = s.feedingCopy ?? 1
    if (lastPosition !== progress) {
      lastPosition = progress
      deliver(paper.back, progress)
    }
    const { sheet, stamp, paint, received, posted } = paper
    const slide = T.MathUtils.smoothstep(s.routine.slide ?? 0, 0, 1), lit = lampOn(s, 'desk') || s.deskBeam
    sheet.position.set(3 + slide * 7, -6 - slide * 11, .55)
    sheet.rotation.z = .108 - slide * .045
    stamp.geometry = lit ? posted : received
    paint.color.setHex(lit ? 0xaf3024 : 0x294a81).multiplyScalar(s.routine.mains ?? 1)
  }
}
