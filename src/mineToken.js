import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { deskCarbonView } from './deskCarbon.js'
import { flatDepth, flatStep, furniture } from './flatPlan.js'
import { printerButton, studyPrinter } from './flatStudy.js'
import { gloss, merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { powered } from './powerCut.js'
import { printerRate, printerSpectrum } from './printerSignal.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { inStudy } from './television.js'

// In the gap between the white lamp and the plate, just in from the edge.
const across = 4.08, depth = -3.635
const [x, z] = stairPoint(halfWidth + across, -flatDepth - depth)
const floor = stairBay.sill + flatStep * rise
export const mineToken = { x, y: floor + .79, z }
const trayDepth = studyPrinter.d + .14
const [trayX, trayZ] = stairPoint(halfWidth + studyPrinter.x, -flatDepth - trayDepth)
export const printerTray = { x: trayX, y: floor + .82, z: trayZ }
const atDesk = s => story() && !s.hasToken && !s.neural && inStudy(s)
const waiting = s => s.claimStage === 'sent' && atDesk(s)
const returning = s => s.claimStage === 'return' || s.claimStage === 'pending' && s.checkedDate > 0 &&
  s.watch?.day > s.checkedDate && marks.includes(s.claimMark)

function printerPage(s) {
  if (!story() || !inStudy(s)) return
  if (!s.neural && !s.hasToken && s.claimStage !== 'sent') return returning(s) ? 'return' : 'slip'
  if (s.neural && s.weighbill === 2) return 'printer'
  if (s.neural && s.benchFare === 'tray') return 'ticket'
  if (s.hasEarnings) return 'earnings'
  if (s.neural && s.hasMail) return 'mail'
  if (s.neural && s.weighbill === 3) return 'printer'
}

// The first fax and the reply can arrive on the same morning.
const fedToday = (s, page) => s.printerDay === (s.watch?.day ?? 1) &&
  (page !== 'return' || s.printerReturnDay === s.printerDay)

// First approach in this walk. Getting up from the sofa leaves the walker
// facing away. Turning towards the desk or walking right beside it is enough.
export function printerApproach(s, time = 0) {
  if (!story() || s.stairStep !== flatStep || s.seat || s.seatMotion || s.target || s.jump ||
      s.ride || s.onShoulders || s.binoculars || s.pc || !powered(s)) return false
  const page = printerPage(s), morning = s.watch?.day ?? 1
  if (!page) return false
  if (page === 'printer') {
    if (s.weighbill === 3 || s.printerCopy && (!(s.hasEarnings || s.hasMail) || s.printerDay === morning)) return false
  } else if (page === 'earnings' || page === 'mail' || page === 'ticket' || page === 'return') {
    if (fedToday(s, page)) return false
  } else if (s.printerDay || s.claimStage) return false
  const dx = s.x - trayX, dz = s.z - trayZ, d = Math.hypot(dx, dz)
  if (d > 2.15) return false
  if (d > 1.15 && dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) < d * .5) return false
  if (page === 'printer') s.printerCopy = true
  if (page === 'return') s.printerReturnDay = morning
  if (page !== 'printer' || s.hasEarnings || s.hasMail) s.printerDay = morning
  s.printerUntil = time + 3000 / printerRate
  return true
}

export function tokenTarget(s, eye, offBy) {
  if (waiting(s)) return deskTarget(s, eye, offBy, mineToken, across, depth)
}

export function printerTarget(s, eye, offBy) {
  const page = printerPage(s)
  if (!page) return
  if ((page === 'earnings' || page === 'mail' || page === 'ticket' || page === 'return') && !fedToday(s, page) && !powered(s)) return
  return deskTarget(s, eye, offBy, printerTray, studyPrinter.x, trayDepth, page === 'return' ? 'slip' : page)
}

function deskTarget(s, eye, offBy, at, along, from, page) {
  if (s.target || s.seat || s.ride || s.jump || s.wave || s.swimming ||
    s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  const [u, w] = stairLocal(s.x, s.z), d = -w - flatDepth
  if (d <= furniture.desk[3]) return
  const y = eye(), distance = Math.hypot(s.x - at.x, y - at.y, s.z - at.z)
  if (distance > 1.9 || y <= at.y) return
  // From the far side the chair back can hide either end of the desk.
  const [left, back, right, front] = furniture.chair
  const t = ((front + back) / 2 + .225 - from) / (d - from)
  const atChair = along + t * (u - halfWidth - along)
  if (t < 1 && Math.abs(atChair - (left + right) / 2) < .235 && at.y + t * (y - at.y) < floor + 1.12) return
  const off = offBy(at)
  if (page) {
    if (off < .05 + Math.atan2(.18, distance)) return page === 'slip'
      ? { kind: 'slip', what: at, at, off } : { kind: 'quarry', what: page, at, off }
  } else if (off < .05 + Math.atan2(.115, distance)) return { kind: 'token', what: mineToken, at, off }
}

// Millimetres, face up. The hole goes right through the brass check.
function tokenModel() {
  const blank = new T.Shape()
  blank.moveTo(-46, 27).lineTo(-20, 51).lineTo(20, 51).lineTo(46, 27)
    .lineTo(46, -30).lineTo(25, -51).lineTo(-25, -51).lineTo(-46, -30).closePath()
  const hole = new T.Path()
  hole.absarc(0, 34, 9, 0, Math.PI * 2)
  blank.holes.push(hole)
  const brass = new T.ExtrudeGeometry(blank, { depth: 6, bevelThickness: 1.5, bevelSize: 2, bevelSegments: 1, curveSegments: 8 })
  const bar = (w, h, d, color) => part(new T.BoxGeometry(w, h, d), color)
  const ink = 0x553018
  const tag = [part(brass, (x, y, z) => z < 6 ? 0x935126 : z === 6 ? 0xffe5a5 : 0xe9ae53)]
  for (const side of [-1, 1]) {
    tag.push(bar(6, 54, 1, ink).rotateZ(.89 * side).translate(0, 1, 8),
      bar(26, 10, 1, ink).rotateZ(.89 * side).translate(-21 * side, 18, 8.1))
  }
  // The same shift number as on the punched tag in the inventory.
  for (const line of [
    [[-24, 7], [-16, 7], [-21, -7]], [[-12, 0], [-5, 0]],
    [[0, 7], [8, 7], [8, 0], [0, 0], [0, -7], [8, -7]],
    [[14, 7], [22, 7], [22, -7], [14, -7], [14, 7]],
  ]) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [u, v] = line[i]
    tag.push(bar(Math.hypot(u - a, v - b) + 2, 2.5, 1, ink)
      .rotateZ(Math.atan2(v - b, u - a)).translate((a + u) / 2, (b + v) / 2 - 32, 8))
  }
  // The stamped face is all that shows above the folded time slip.
  const slip = [bar(169, 125, 1, 0xe9dfc6)]
  for (let row = 0; row < 7; row++) {
    const width = row === 0 ? 138 : 106 - (row % 3) * 19
    slip.push(bar(width, row === 0 ? 6 : 2, .4, 0x584d40).translate(width / 2 - 69, 46 - row * 12, .7))
  }
  for (let i = 0; i < 17; i++) slip.push(bar(i % 3 + 1, 17, .4, 0x613528).translate(8 + 4 * i, -38, .7))
  const body = merge([merge(tag).rotateZ(.18).translate(-8, 0, 2), merge(slip).rotateZ(-.17).translate(9, 2, -1)])
  const model = new T.Mesh(body, gloss())
  model.scale.setScalar(.001)
  model.position.set(x, floor + .7805, z)
  model.rotation.set(-Math.PI / 2, Math.PI - stairBay.angle, 0, 'YXZ')
  return model
}

// The leading edge is at the origin. The rest stays inside the printer
// until it passes through the slot, a few lines at a time.
function paperShape(copy, folded) {
  const sheet = []
  if (folded) {
    // The carbon copy sits a little out of register. On the walker's
    // right a turned corner exposes a narrow brass rim between the sheets.
    const stock = new T.Shape().moveTo(-.024, 0).lineTo(.084, 0).lineTo(.084, .188)
      .lineTo(-.084, .188).lineTo(-.084, .06).closePath()
    const flap = new T.BufferGeometry()
    flap.setAttribute('position', new T.Float32BufferAttribute([
      -.084, .0005, .06, -.024, .0005, 0, -.037, .035, .047,
    ], 3))
    flap.computeVertexNormals()
    sheet.push(
      part(new T.BoxGeometry(.168, .001, .188), 0xa0c9cb).translate(-.012, -.0017, .082),
      part(new T.ShapeGeometry(stock).rotateX(Math.PI / 2), 0xf3dda9).translate(0, .0005, 0),
      part(new T.BoxGeometry(.046, .001, .009), 0xb87730).rotateY(Math.PI / 4).translate(-.061, -.0005, .022),
      part(new T.BoxGeometry(.042, .0004, .003), 0xffe29a).rotateY(Math.PI / 4).translate(-.062, .0001, .021),
      part(flap, (x, y) => y > .01 ? 0xfff8e3 : 0xbf9861))
  } else sheet.push(part(new T.BoxGeometry(.168, .001, .188), copy ? 0xc8e4df : 0xf3dda9).translate(0, 0, .094))
  function ink(x, z, w, h, color = 0x53423b) {
    sheet.push(part(new T.BoxGeometry(w, .0006, h), color).translate(x, .001, z))
  }
  ink(0, .165, .14, .012, copy ? 0x165977 : 0x9f3925)
  if (copy) ink(.045, .026, .04, .022, 0x9f3925)
  for (let i = 0; i < 7; i++) {
    const w = .13 - .014 * (i % 3)
    ink(.069 - w / 2, .143 - i * .013, w, .003)
  }
  for (let i = 0; i < (folded ? 10 : 18); i++) ink(.002 - .004 * i, .026, .001 + i % 3 * .0008, .022)
  return merge(sheet)
}

// A thin film on the green key. The pinhead of light is visible from
// either side of the tray and adds no light to the surrounding room.
const [lampX, lampZ] = stairPoint(halfWidth + printerButton.x, -flatDepth - printerButton.d)
function buttonLight() {
  const stops = printerSpectrum.map(rgb => new T.Color(rgb)), paint = new T.Color()
  const lens = part(new T.SphereGeometry(1, 24, 10), (x, y, z) => {
    const phase = (Math.atan2(z, x) / (2 * Math.PI) + .5) * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(phase))
    return paint.lerpColors(stops[i], stops[i + 1], phase - i).lerp(stops[0], y * y)
  })
  const lamp = new T.Mesh(lens, new T.MeshBasicMaterial({ vertexColors: true }))
  lamp.scale.set(.008, .0045, .008)
  return lamp
}

export function tokenView(scene, reduced = false) {
  let model, slip, copy, lamp, start, fedDay, fedPage, stamp
  const showCarbon = deskCarbonView(scene)
  const stock = {}
  // The two surfaces have different local units and face opposite directions.
  function impress(mark, surface) {
    if (!stamp || stamp.name !== mark) {
      stamp?.removeFromParent()
      stamp?.geometry.dispose()
      stamp = new T.Mesh(carbonInk(mark), plain())
      stamp.name = mark
    }
    stamp.visible = true
    if (stamp.parent === surface) return
    surface.add(stamp)
    if (surface === model) {
      stamp.position.set(70, 0, .6)
      stamp.scale.setScalar(.7)
      stamp.rotation.set(0, 0, -.17)
    } else {
      stamp.position.set(.042, .001, .032)
      stamp.scale.setScalar(.001)
      stamp.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ')
    }
  }
  return (s, time = 0) => {
    showCarbon(s)
    if (lamp) lamp.visible = false
    if (stamp) stamp.visible = false
    const visible = waiting(s)
    if (visible && !model) scene.add(model = tokenModel())
    if (model) model.visible = visible
    if (visible && marks.includes(s.claimMark)) impress(s.claimMark, model)
    // The bed faces away from the desk. Wait for the first glance back.
    const page = printerPage(s), folded = page === 'return'
    const ticket = page === 'ticket', report = page === 'earnings' || page === 'mail', second = page === 'printer'
    const morning = s.watch?.day ?? 1
    const fed = fedDay === morning && fedPage === page
    if (slip) slip.visible = !!page && !second && fed
    if (copy) copy.visible = second && fed
    if (!page) return
    let paper = second ? copy : slip
    const read = second && s.weighbill === 3
    const received = second ? s.printerCopy : fedToday(s, page)
    if (!fed) {
      if (!read && !received) {
        if ((report || ticket || folded) && !powered(s)) return
        if (s.seat || s.seatMotion || s.pitch <= -.14 || Math.hypot(s.x - trayX, s.z - trayZ) > 2.15) return
        const heading = Math.atan2(s.x - trayX, s.z - trayZ)
        if (Math.cos(s.yaw - heading) <= .76) return
      }
      const shape = stock[second || folded ? page : 'slip'] ??= paperShape(second, folded)
      if (!paper) {
        scene.add(paper = new T.Mesh(shape, plain()))
        paper.rotation.set(-.035, -stairBay.angle, 0, 'YXZ')
      } else paper.geometry = shape
      if (second) copy = paper
      else slip = paper
      fedDay = morning
      fedPage = page
      paper.visible = true
      start = received ? s.printerUntil / 1000 - 3 / printerRate : time
    }
    if ((ticket || folded || report && s.hasMail) && marks.includes(s.claimMark)) impress(s.claimMark, paper)
    if (start !== undefined) {
      const t = reduced || read ? 3 : Math.min(3, Math.max(0, (time - start) * printerRate))
      const step = Math.floor(t)
      const feed = .06 * (step + T.MathUtils.smoothstep(t - step, 0, .78))
      paper.position.copy(printerTray)
      paper.translateZ(-feed)
      if (t === 3) start = undefined
    }
    if (received && !read && !report && s.printerUntil > time * 1000 && powered(s)) {
      lamp ??= buttonLight()
      if (lamp.parent !== paper) paper.add(lamp)
      // The sheet moves under the fixed button as it leaves the printer.
      paper.worldToLocal(lamp.position.set(lampX, floor + printerButton.y + .003, lampZ))
      lamp.rotation.y = reduced ? 0 : (s.printerUntil / 1000 - time) * printerRate * 2 * Math.PI / 3
      lamp.visible = true
    }
  }
}
