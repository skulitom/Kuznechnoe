import * as T from 'three'
import { carbonDoorView } from './carbonDoorView.js'
import { carbonInk } from './carbonInk.js'
import { marks } from './claimPlan.js'
import { deskCarbonView, tokenPrint } from './deskCarbon.js'
import { chairs, flatDepth, flatStep, furniture } from './flatPlan.js'
import { printerButton, studyPrinter } from './flatStudy.js'
import { gloss, merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { paperOrigin, paperShape, printSheet } from './paperHand.js'
import { printerSheet } from './paperStock.js'
import { powered } from './powerCut.js'
import { roomReplyView } from './roomReplyView.js'
import { printerRate, printerSpectrum } from './printerSignal.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { inStudy } from './television.js'
import { nextSheet } from './worksTray.js'

// In the gap between the white lamp and the plate, just in from the edge.
const across = 4.08, depth = -3.635
const [x, z] = stairPoint(halfWidth + across, -flatDepth - depth)
const floor = stairBay.sill + flatStep * rise
export const mineToken = { x, y: floor + .79, z }
const trayDepth = studyPrinter.d + .14
const [trayX, trayZ] = stairPoint(halfWidth + studyPrinter.x, -flatDepth - trayDepth)
export const printerTray = { x: trayX, y: floor + .82, z: trayZ }
const tilt = new T.Euler(-.035, -stairBay.angle, 0, 'YXZ'), feedStep = .06

// Lift the sheet from the last visible roller position, even if the key
// is pressed between two frames. An unseen or finished sheet is fully out.
export function printerOrigin(s, id = 'fax') {
  const feed = s.printerFeed
  const distance = feed?.id === id && feed.day === (s.watch?.day ?? 1) ? feed.distance : 3 * feedStep
  return paperOrigin(printerTray, tilt, distance, id)
}
export const faxOrigin = printerOrigin({})

const atDesk = s => story() && !s.hasToken && !s.neural && inStudy(s)
const waiting = s => s.claimStage === 'sent' && atDesk(s)
const returning = s => s.claimStage === 'return' || s.claimStage === 'pending' && s.checkedDate > 0 &&
  s.watch?.day > s.checkedDate && marks.includes(s.claimMark)

function printerPage(s) {
  if (!story() || !inStudy(s) || s.feedingCopy != null) return
  if (s.queuedPrint) return 'printout'
  if (!s.neural && !s.hasToken && s.claimStage !== 'sent') {
    if (s.needsFax) return s.hasFax ? undefined : 'slip'
    if (returning(s)) return s.hasReply ? undefined : 'return'
    return
  }
  return nextSheet(s)
}

// One real tray. A full tray never discards an incoming sheet. The
// empty rollers can also be used after the last dispatch.
export function canPrint(s) {
  if (!story() || !inStudy(s) || !powered(s) || s.feedingCopy != null) return false
  const page = printerPage(s)
  return !page || page === 'printer' && s.weighbill === 3
}

// The first fax and the reply can arrive on the same morning.
const fedToday = (s, page) => s.printerDay === (s.watch?.day ?? 1) &&
  (page !== 'return' || s.printerReturnDay === s.printerDay)

// A sheet already in transit can wake the printer on approach. Nothing
// has an address here until the walker feeds a signed carbon into it.
export function printerApproach(s, time = 0) {
  if (!story() || s.stairStep !== flatStep || s.seat || s.seatMotion || s.target || s.jump ||
      s.ride || s.onShoulders || s.binoculars || s.pc || !powered(s)) return false
  const page = printerPage(s), morning = s.watch?.day ?? 1
  if (!page || page === 'printout') return false
  const notice = s.hasMail && !s.hasNotice
  if (page === 'printer') {
    if (s.weighbill === 3 || s.printerCopy && (!(s.hasEarnings || notice) || s.printerDay === morning)) return false
  } else if (fedToday(s, page)) return false
  const dx = s.x - trayX, dz = s.z - trayZ, d = Math.hypot(dx, dz)
  if (d > 2.15) return false
  if (d > 1.15 && dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) < d * .5) return false
  if (page === 'printer') s.printerCopy = true
  if (page === 'return') s.printerReturnDay = morning
  if (page !== 'printer' || s.hasEarnings || notice) s.printerDay = morning
  s.printerUntil = time + 3000 / printerRate
  return true
}

export function tokenTarget(s, eye, offBy) {
  if (waiting(s)) return deskTarget(s, eye, offBy, mineToken, across, depth)
}

export function printerTarget(s, eye, offBy) {
  if (s.feedingCopy != null) return
  if (s.queuedPrint && story() && inStudy(s))
    return deskTarget(s, eye, offBy, printerTray, studyPrinter.x, trayDepth, 'printout')
  if (s.claimStage === 'tuned' && s.hasDuplicate && atDesk(s) && powered(s))
    return deskTarget(s, eye, offBy, printerTray, studyPrinter.x, trayDepth, 'duplicate')
  // A pocketed reply can be laid back on the desk, even during a power cut.
  if (s.hasReply && atDesk(s) && returning(s))
    return deskTarget(s, eye, offBy, printerTray, studyPrinter.x, trayDepth, 'return')
  const page = printerPage(s)
  if (!page) return
  if (page !== 'printer' && !fedToday(s, page) && !powered(s)) return
  return deskTarget(s, eye, offBy, printerTray, studyPrinter.x, trayDepth, page)
}

function deskTarget(s, eye, offBy, at, along, from, page) {
  if (s.target || s.seat || s.ride || s.jump || s.wave || s.swimming ||
    s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  const [u, w] = stairLocal(s.x, s.z), d = -w - flatDepth
  if (d <= furniture.desk[3]) return
  const y = eye(), distance = Math.hypot(s.x - at.x, y - at.y, s.z - at.z)
  if (distance > 1.9 || y <= at.y) return
  // From the far side the chair back can hide either end of the desk.
  const chair = chairs[0]
  const t = (chair.d + chair.dd * (s[chair.at] ?? 0) + .225 - from) / (d - from)
  const atChair = along + t * (u - halfWidth - along)
  if (t > 0 && t < 1 && Math.abs(atChair - chair.x) < .235 && at.y + t * (y - at.y) < floor + 1.12) return
  const off = offBy(at)
  if (page) {
    if (off < .05 + Math.atan2(.18, distance)) {
      if (page === 'slip' || page === 'return' || page === 'duplicate' || page === 'printout') return { kind: 'slip', what: printerSheet(page), at, off }
      return { kind: 'quarry', what: page, at, off }
    }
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
  const { picks, number } = tokenPrint()
  const tag = [part(brass, (x, y, z) => z < 6 ? 0x935126 : z === 6 ? 0xffe5a5 : 0xe9ae53),
    picks.translate(0, 0, 8), number.translate(0, -32, 8)]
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
  let model, slip, copy, lamp, fedDay, fedPage, feeding, stamp, input, local
  const showCarbon = deskCarbonView(scene)
  const showHandles = carbonDoorView(scene, reduced)
  const showReply = roomReplyView(scene)
  const stock = {}
  // The two surfaces have different local units and face opposite directions.
  function impress(mark, surface, page) {
    if (!stamp || stamp.name !== mark) {
      stamp?.removeFromParent()
      stamp?.geometry.dispose()
      stamp = new T.Mesh(carbonInk(mark), plain())
      stamp.name = mark
    }
    stamp.visible = true
    if (stamp.parent === surface && stamp.userData.page === page) return
    stamp.userData.page = page
    surface.add(stamp)
    if (surface === model) {
      stamp.position.set(70, 0, .6)
      stamp.scale.setScalar(.7)
      stamp.rotation.set(0, 0, -.17)
    } else {
      if (page === 'return') stamp.position.set(.044, .0014, .124)
      else stamp.position.set(page === 'earnings' ? .02 : .042, .0014, .032)
      stamp.scale.setScalar(page === 'return' ? .001 : .00075)
      stamp.rotation.set(-Math.PI / 2, Math.PI, 0, 'YXZ')
    }
  }
  return (s, time = 0) => {
    showCarbon(s)
    showHandles(s)
    // The blue side of the very same sheet goes between the rollers first.
    const loading = s.feedingCopy != null && s.feedingCopy < .43 && story() && inStudy(s)
    if (input) input.visible = loading
    if (loading) {
      if (!input) {
        input = new T.Mesh(paperShape('duplicate'), plain())
        input.name = 'return address'
        input.rotation.copy(tilt)
        printSheet(input, 'duplicate', s)
        scene.add(input)
      }
      input.position.copy(printerTray)
      input.translateZ(-.106 * (1 - T.MathUtils.smoothstep(s.feedingCopy, .04, .43)))
    }
    showReply(s)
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
    const ordinary = page === 'printout'
    const fed = fedDay === morning && fedPage === page && (!ordinary || local === s.queuedPrint)
    if (slip) slip.visible = !!page && !second && fed
    const press = second && s.weighbill === 3
    if (copy) copy.visible = second && fed && !press
    if (s.printerFeed && (!fed || press)) s.printerFeed = undefined
    if (!page || press) return
    let paper = second ? copy : slip
    const received = !ordinary && (second ? s.printerCopy : fedToday(s, page))
    if (!fed) {
      if (!received && !ordinary) {
        if (!second && !powered(s)) return
        if (s.seat || s.seatMotion || s.pitch <= -.14 || Math.hypot(s.x - trayX, s.z - trayZ) > 2.15) return
        const heading = Math.atan2(s.x - trayX, s.z - trayZ)
        if (Math.cos(s.yaw - heading) <= .76) return
      }
      const id = printerSheet(page)
      const shape = stock[page] ??= paperShape(page)
      if (!paper) {
        scene.add(paper = new T.Mesh(shape, plain()))
        paper.rotation.copy(tilt)
      } else paper.geometry = shape
      printSheet(paper, id, s, true)
      if (second) copy = paper
      else slip = paper
      fedDay = morning
      fedPage = page
      paper.visible = true
      local = ordinary ? s.queuedPrint : undefined
      const start = ordinary ? (s.printStarted ?? -2) :
        received ? (s.printerUntil ?? 0) / 1000 - 3 / printerRate : time
      feeding = { id, day: morning, start, distance: 0 }
    }
    if ((ticket || folded || report && s.hasMail && !s.hasNotice) && marks.includes(s.claimMark)) impress(s.claimMark, paper, page)
    if (feeding) {
      const t = reduced ? 3 : Math.min(3, Math.max(0, (time - feeding.start) * printerRate))
      const step = Math.floor(t)
      const feed = feedStep * (step + T.MathUtils.smoothstep(t - step, 0, .78))
      paper.position.copy(printerTray)
      paper.translateZ(-feed)
      feeding.distance = feed
      if (t === 3) feeding = undefined
    }
    if (s.printerFeed !== feeding) s.printerFeed = feeding
    if (received && !report && s.printerUntil > time * 1000 && powered(s)) {
      lamp ??= buttonLight()
      if (lamp.parent !== paper) paper.add(lamp)
      // The sheet moves under the fixed button as it leaves the printer.
      paper.worldToLocal(lamp.position.set(lampX, floor + printerButton.y + .003, lampZ))
      lamp.rotation.y = reduced ? 0 : (s.printerUntil / 1000 - time) * printerRate * 2 * Math.PI / 3
      lamp.visible = true
    }
  }
}
