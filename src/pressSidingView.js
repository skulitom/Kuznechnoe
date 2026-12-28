import * as T from 'three'
import { carbonInk } from './carbonInk.js'
import { marks, readPencil } from './claimPlan.js'
import { timeStamp, tokenPrint } from './deskCarbon.js'
import { part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { pressBoard, pressExit, pressMachine } from './pressSidingPlan.js'
import { proofModel } from './proofModel.js'
import { metalwork } from './throughTrainModel.js'

// Millimetres, +Z towards the passenger. The platform and the machinery
// use the same castings, railway yellow and enamel as the rolling stock.
const { PI, cos, sin } = Math
const both = [-1, 1]
const dark = 0x232827, iron = 0x414341, steel = 0x898477, zinc = 0xbfbca9
const green = 0x37635c, jade = 0x4a786b, deep = 0x264744
const yellow = 0xf1b536, brass = 0xc68a3e, copper = 0xe39565, blue = 0x81d0d4
const cream = 0xffe6b6, white = 0xfff6e1, red = 0xb63526, ink = 0x1c5262

function place(scene, name, at) {
  const root = new T.Group()
  root.name = name
  root.position.copy(at)
  root.rotation.y = at.yaw
  root.scale.setScalar(.001)
  scene.add(root)
  return root
}

function add(root, name, shape, x = 0, y = 0, z = 0, paint = plain()) {
  const mesh = new T.Mesh(shape.finish ? shape.finish() : shape, paint)
  mesh.name = name
  mesh.position.set(x, y, z)
  root.add(mesh)
  return mesh
}

function wheel({ rod }, radius, thickness, color) {
  const edge = a => [radius * cos(a), radius * sin(a), 0]
  for (let i = 0; i < 16; i++) rod(edge(i * PI / 8), edge((i + 1) * PI / 8), thickness, color)
}

function step(scene, at) {
  const root = place(scene, at === pressBoard ? 'boarding step' : 'return step', at)
  const base = metalwork(), { box, rod } = base
  box(0, 137, 0, 1180, 116, 686, iron)
  for (const side of both) {
    box(478 * side, 27, 0, 104, 165, 657, dark)
    box(570 * side, 193, 0, 64, 58, 708, yellow)
    box(0, 174, side * 338, 1210, 78, 40, yellow)
    for (let i = -4; i <= 4; i++) {
      const x = i * 122, z = side * 359
      base.face(dark, [x - 50, 138, z], [x, 138, z], [x + 50, 209, z], [x, 209, z])
    }
  }
  for (let i = -7; i <= 7; i++) box(0, 209, i * 42, 1100, 26, 23, steel)
  // A waist-high handrail leaves the tread clear all the way to the train.
  for (const z of [-248, 249]) {
    rod([530, 211, z], [530, 1126, z], 24, yellow, 10)
    box(530, 252, z, 81, 60, 82, iron)
  }
  for (const y of [484, 787, 1117]) rod([530, y, -265], [530, y, 266], 22, yellow, 10)
  rod([530, 1046, -248], [530, 1836, -248], 31, iron)
  box(450, 1664, -254, 276, 282, 79, deep)
  box(450, 1579, -211, 244, 83, 10, cream)
  box(450, 1805, -235, 309, 22, 163, green)
  for (const sign of both) {
    // A little locomotive in negative, visible from either approach.
    const z = -254 + sign * 50
    box(450, 1579, z, 244, 80, 5, cream)
    box(450, 1577, z, 172, 26, 9, ink)
    box(398, 1594, z, 60, 25, 9, ink)
    box(404, 1595, z, 27, 13, 11, cream)
    box(509, 1593, z, 26, 15, 10, ink)
    for (const x of [390, 423, 489, 520]) rod([x, 1562, z], [x, 1562, z + 7 * sign], 12, ink, 10)
    rod([450, 1710, -254], [450, 1710, -254 + sign * 64], 80, dark, 16)
  }
  box(450, 1516, -232, 106, 23, 89, brass)
  box(450, 1166, -223, 154, 98, 22, deep)
  add(root, 'railway tread', base)
  const ring = metalwork()
  wheel(ring, 98, 16, yellow)
  ring.rod([0, 95, 0], [0, 204, 0], 17, brass)
  ring.box(0, -97, 0, 98, 34, 33, yellow)
  const pull = add(root, 'pull ring', ring, 450, 1350, -210)
  add(root, 'check', part(tokenPrint().picks, cream).scale(1.4, 1.4, 1), 450, 1166, -210)
  const lens = metalwork()
  lens.rod([0, 0, -76], [0, 0, 76], 59, 0xffffff, 16)
  const signal = add(root, 'departure lamp', lens, 450, 1710, -254, plain().clone())
  return { root, pull, signal }
}

function machine(root) {
  const bed = metalwork(), { box, rod } = bed
  box(0, 47, -38, 1074, 163, 804, iron)
  box(0, 149, -38, 1010, 73, 712, deep)
  box(0, 547, -38, 900, 743, 656, green)
  box(0, 553, 293, 781, 615, 22, deep)
  box(0, 548, 310, 745, 580, 21, jade)
  for (let j = 0; j < 8; j++) box(0, 320 + j * 36, 327, 503, 19, 18, deep)
  box(0, 726, 326, 405, 141, 23, brass)
  box(0, 726, 337, 388, 124, 8, cream)
  const { picks, number } = tokenPrint()
  add(root, 'pit number', number.scale(4, 4, 1), 55, 726, 343)
  add(root, 'pit mark', picks.scale(1.25, 1.25, 1), -119, 722, 343)
  for (const x of [-338, 338]) for (const y of [297, 795]) rod([x, y, 318], [x, y, 328], 15, steel)
  box(0, 925, -47, 1048, 83, 778, iron)
  box(0, 967, -47, 1034, 14, 774, brass)
  box(0, 1388, -346, 946, 874, 117, deep)
  box(0, 1317, -269, 675, 701, 97, dark)
  for (const side of both) {
    const x = 409 * side
    box(x, 1415, -94, 168, 902, 518, green)
    box(x, 1386, 169, 113, 756, 23, jade)
    box(x, 1403, 180, 66, 671, 15, deep)
    for (const y of [1040, 1367, 1695]) rod([x, y, 171], [x, y, 205], 23, zinc)
    box(x, 1757, -28, 222, 58, 496, iron)
    box(x, 1789, -28, 222, 12, 496, brass)
    rod([x, 1824, -130], [x, 2014, -130], 43, steel, 12)
    rod([x, 1954, -130], [x, 1984, -130], 64, brass)
    box(296 * side, 1526, -79, 41, 339, 80, steel)
    box(300 * side, 1120, 274, 40, 87, 509, deep)
    for (const x of [294, 463]) rod([side * x, 1873, 195], [side * x, 1873, 210], 17, zinc)
    rod([303 * side, 1143, 506], [426 * side, 920, 165], 23, steel)
  }
  box(0, 1873, -32, 1004, 156, 461, jade)
  box(0, 1957, -32, 1043, 23, 475, green)
  box(0, 1873, 207, 478, 140, 37, dark)
  box(0, 1873, 229, 454, 120, 15, cream)
  const clock = add(root, 'six o’clock', part(timeStamp('06:00'), red).scale(2.85, 2.85, 1), -54, 1856, 238)
  rod([400, 1115, 175], [400, 1115, 245], 59, iron, 14)
  rod([400, 1115, 242], [400, 1115, 283], 39, brass, 12)
  box(0, 1382, -26, 652, 52, 382, iron)
  box(0, 1414, 97, 632, 24, 146, brass)
  box(0, 1112, 303, 616, 38, 430, steel)
  box(0, 1106, 480, 685, 66, 26, brass)
  add(root, 'press castings', bed)
  return clock
}

function drum(root, side) {
  const roll = metalwork(), { box, rod } = roll
  rod([-353, 0, 0], [353, 0, 0], 88, side < 0 ? iron : steel, 20)
  for (const a of both) {
    const x = a * 246
    rod([x - 18, 0, 0], [x + 18, 0, 0], 92, brass, 20)
    rod([x - 2, 0, 0], [x + 2, 0, 0], 93, iron, 20)
    box(0, 0, a * 88, 445, 13, 4, side < 0 ? copper : blue)
  }
  return add(root, side < 0 ? 'feed roller' : 'ink roller', roll, 0, 1156 + side * 108, 25)
}

function mechanism(root) {
  const handle = metalwork()
  handle.rod([0, 0, 0], [0, 125, 33], 23, yellow, 10)
  handle.rod([-67, 125, 34], [67, 125, 34], 32, yellow, 12)
  const crank = add(root, 'press lever', handle, 400, 1115, 260)
  const drive = metalwork()
  wheel(drive, 117, 16, red)
  for (let j = 0; j < 6; j++) {
    const a = j * PI / 3
    drive.rod([0, 0, 0], [117 * cos(a), 117 * sin(a), 0], 12, red)
  }
  drive.rod([0, 0, -57], [0, 0, 23], 42, iron, 12)
  drive.rod([0, 0, 18], [0, 0, 37], 22, brass)
  drive.rod([0, 117, 11], [0, 117, 35], 16, cream)
  const flywheel = add(root, 'flywheel', drive, -400, 1307, 233)
  const die = metalwork()
  die.box(0, 0, 0, 538, 73, 296, deep)
  die.box(0, -46, 0, 515, 24, 291, brass)
  for (const side of both) {
    die.rod([side * 164, 26, -4], [side * 164, 273, -4], 39, zinc, 12)
    die.box(side * 160, 0, 148, 166, 14, 6, yellow)
  }
  const hammer = add(root, 'date stamp', die, 0, 1680, -11)
  const stone = metalwork()
  // The polished seams follow the chipped outline all the way across.
  const edge = (x, v) => [[-x, v, -91], [-x, v, 41], [35 - x, v, 93], [x - 54, v, 93], [x, v, 23], [x, v, -91]]
  let lo = edge(169, 0)
  for (const [h, w, tint] of [[34, 217, 0x787571], [39, 215, copper], [54, 208, 0x565861],
    [59, 205, blue], [100, 223, 0x818083], [106, 219, copper], [152, 153, 0x747578]]) {
    const hi = edge(w, h)
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length
      stone.face(tint, lo[i], lo[j], hi[j], hi[i])
    }
    lo = hi
  }
  for (let i = 0; i < lo.length; i++) stone.face(0x93908c, lo[i], lo[(i + 1) % lo.length], [39, 160, -21])
  const rock = add(root, 'stratified block', stone, 0, 1415, -11)
  return { crank, flywheel, hammer, rock, top: drum(root, 1), bottom: drum(root, -1) }
}

// An unaddressed delivery has the knotted pencil and the empty row of dies
// that the walker can find under any lid. It leaves the same paper edge
// free for a scratch made in the sample hatch.
function unsignedEnvelope() {
  const e = metalwork(), { box, rod } = e
  box(0, 131, 0, 496, 257, 7, cream)
  for (const side of both) {
    rod([247 * side, 255, 6], [0, 114, 6], 3, 0x946746)
    rod([247 * side, 5, 5], [67 * side, 150, 5], 2, 0xb6885b)
    box(238 * side, 129, 4, 2, 233, 3, 0xb6885b)
  }
  for (const x of [-64, 0, 64]) {
    rod([x, 79, 4], [x, 79, 7], 21, red, 20)
    rod([x, 79, 7], [x, 79, 8], 18, cream, 20)
  }
  for (let i = -6; i <= 6; i++) box(i * 16, 37, 5, 9, 3, 3, ink)
  const knots = [[151, 212], [186, 241], [220, 218], [204, 183], [166, 183]]
  for (let i = 1; i < knots.length; i++) rod([...knots[i - 1], 10], [...knots[i], 10], 3, ink)
  rod([151, 212, 4], [151, 212, 8], 9, brass)
  rod([164, 195, 14], [194, 59, 14], 13, yellow, 6)
  rod([158, 219, 14], [164, 195, 14], 13, red, 6)
  e.face(copper, [181, 61, 16], [201, 30, 16], [207, 61, 16])
  rod([200, 35, 16], [202, 27, 16], 3, ink)
  return e
}

// A flat card leaves the rollers first. The wall folds up along the desk,
// then the furniture rises off the floor like the tabs of a pop-up book.
function study(root) {
  const paper = metalwork()
  paper.box(0, 0, 152, 547, 9, 304, cream)
  paper.box(0, 5, 152, 528, 4, 292, 0xba8752)
  for (let i = 0; i < 8; i++) paper.box(0, 7, 23 + i * 36, 520, 1, 2, 0x89583a)
  paper.box(43, 8, 216, 259, 2, 123, red)
  paper.box(43, 9, 216, 240, 2, 105, 0xf0bf71)
  paper.box(43, 10, 216, 222, 2, 91, 0x973520)
  const sheet = add(root, 'morning sheet', paper, 0, 1149, 0)
  const wall = metalwork(), blueWall = 0x83b3b6
  wall.box(0, 137, 0, 534, 274, 8, 0xe7c48e)
  for (let i = -9; i <= 9; i++) wall.box(i * 27, 139, 4, 2, 263, 2, cream)
  wall.box(-71, 154, 6, 243, 216, 8, white)
  wall.box(-71, 154, 11, 222, 195, 5, blueWall)
  wall.rod([-127, 198, 13], [-127, 198, 14], 30, yellow, 20)
  wall.box(-71, 183, 15, 235, 8, 5, white)
  wall.box(-80, 151, 15, 9, 204, 5, white)
  for (const s of both) wall.box(-71 + s * 116, 148, 16, 31, 217, 7, 0xffedc0)
  // The same missing chip of red ink in the 4 as the study calendar.
  wall.box(189, 191, 9, 131, 153, 8, white)
  wall.box(189, 254, 15, 131, 26, 5, ink)
  wall.box(189, 133, 15, 115, 4, 4, red)
  wall.box(160, 188, 15, 13, 77, 4, red)
  wall.box(157, 223, 15, 22, 10, 4, red)
  wall.box(215, 188, 15, 13, 77, 4, red)
  wall.box(210, 177, 15, 48, 12, 4, red)
  wall.face(red, [186, 183, 18], [199, 183, 18], [221, 226, 18], [209, 226, 18])
  wall.box(214, 178, 18, 9, 4, 2, white)
  const room = add(sheet, 'calendar wall', wall, 0, 10, 8)
  const kit = metalwork(), { box, rod } = kit
  const cherry = 0x77452e
  // Face it from the same side as the walker in the study and the TV.
  // Leave the width of the little chair clear beneath the keyboard.
  box(17, 83, 71, 303, 10, 92, cherry)
  for (const x of [-122, 157]) box(x, 39, 71, 17, 78, 87, cherry)
  box(43, 95, 64, 17, 18, 9, white)
  box(43, 135, 64, 86, 68, 12, white)
  box(43, 136, 71, 75, 54, 4, dark)
  box(43, 171, 66, 13, 7, 5, dark)
  box(43, 90, 100, 79, 7, 25, dark)
  for (const x of [-13, 99]) {
    box(x, 109, 70, 18, 41, 18, cherry)
    rod([x, 104, 79], [x, 104, 82], 7, dark, 10)
    rod([x, 120, 79], [x, 120, 82], 4, dark, 8)
  }
  rod([149, 88, 74], [128, 157, 69], 4, white)
  rod([128, 157, 69], [151, 196, 78], 7, white)
  rod([149, 88, 74], [149, 94, 74], 15, white, 16)
  rod([117, 88, 99], [117, 91, 99], 17, white, 16)
  rod([117, 91, 99], [117, 97, 99], 6, yellow, 10)
  box(-66, 102, 75, 81, 28, 46, white)
  box(-66, 100, 99, 58, 6, 3, dark)
  box(-66, 129, 60, 52, 40, 3, white)
  box(-66, 97, 109, 47, 2, 19, cream)
  box(-194, 29, 169, 116, 58, 220, 0xb98f6d)
  box(-194, 61, 169, 115, 12, 220, white)
  box(-194, 71, 93, 88, 16, 47, white)
  box(-194, 71, 201, 125, 16, 157, 0x4280ac)
  for (let i = 0; i < 5; i++) box(-194, 75, 230 + i * 10, 127, 14, 10, i % 2 ? red : cream)
  const furniture = add(sheet, 'study furniture', kit, 0, 8, 0)
  const flap = metalwork()
  flap.box(0, -46, 0, 544, 92, 6, cream)
  flap.box(0, -46, 4, 306, 80, 4, white)
  for (const s of both) for (let i = 0; i < 4; i++) flap.box(252 * s, -13 - 21 * i, 4, 8, 8, 4, iron)
  const receipt = add(sheet, 'carbon slip', flap, 0, 0, 303)
  return { sheet, room, furniture, receipt }
}

function carbon(receipt, line) {
  const points = readPencil(line)
  if (!points) return
  const drawing = metalwork()
  let last
  for (const n of points) {
    if (n === -1) {
      last = undefined
      continue
    }
    const x = n % 256 - 127.5, y = -14 - (n >> 8)
    const [a, b] = last ?? [x - .01, y]
    const d = Math.atan2(y - b, x - a), u = 1.7 * cos(d), v = 1.7 * sin(d)
    drawing.face(ink, [a - u + v, b - v - u, 7], [x + u + v, y + v - u, 7],
      [x + u - v, y + v + u, 7], [a - u - v, b - v + u, 7])
    last = [x, y]
  }
  return add(receipt, 'pencil mark', drawing)
}

function press(scene) {
  const root = place(scene, 'dawn press', pressMachine)
  const clock = machine(root)
  const { crank, flywheel, hammer, rock, top, bottom } = mechanism(root)
  const { sheet, room, furniture, receipt } = study(root)
  const showProof = proofModel({ root, sheet, furniture, receipt, clock, crank, flywheel, add })
  let last, mark, blank, stamp
  const ease = T.MathUtils.smoothstep
  function turn(t, line, proof, unsigned, symbol) {
    const stroke = ease(t, .13, .37), lift = ease(t, .4, .55)
    crank.rotation.x = 1.87 * (ease(t, 0, .14) - ease(t, .78, .95))
    rock.position.y = 1415 - Math.max(0, 205 * stroke - 47)
    rock.visible = stroke < 1
    hammer.position.y = 1680 - 205 * (stroke - lift)
    flywheel.rotation.z = -2 * PI * ease(t, .02, .89)
    top.rotation.x = -4 * PI * ease(t, .32, .84)
    bottom.rotation.x = -top.rotation.x
    const feed = ease(t, .48, .82), fold = ease(t, .78, .92)
    sheet.visible = feed > 0
    showProof(proof)
    if (!sheet.visible) return
    sheet.position.z = -313 + feed * 538
    if (unsigned && !blank) blank = add(sheet, 'unaddressed envelope', unsignedEnvelope(), 0, 10, 8)
    room.visible = furniture.visible = !unsigned
    if (blank) blank.visible = !!unsigned
    const pop = unsigned ? blank : room
    pop.rotation.x = (1 - fold) * PI / 2
    pop.position.y = 9 + 12 * (1 - fold)
    if (!unsigned && marks.includes(symbol) && stamp?.userData.symbol !== symbol) {
      stamp?.removeFromParent()
      stamp?.geometry.dispose()
      stamp = add(furniture, 'home die', carbonInk(symbol), -66, 138, 63)
      stamp.userData.symbol = symbol
      stamp.scale.setScalar(.36)
    }
    if (stamp) stamp.visible = stamp.userData.symbol === symbol
    furniture.scale.y = .02 + .98 * ease(t, .83, 1)
    // The perforated strip feeds vertically over the edge of the tray.
    receipt.visible = feed === 1
    receipt.scale.y = .02 + .98 * ease(t, .82, .93)
    if (line !== last) {
      if (mark) {
        receipt.remove(mark)
        mark.geometry.dispose()
      }
      mark = carbon(receipt, line)
      last = line
    }
  }
  return { root, turn }
}

function service(stop, visible, order, direction, reduced) {
  if (!stop) return
  stop.root.visible = visible
  if (!stop.root.visible) return
  const phase = order?.direction === direction ? order.phase : undefined
  const ready = phase === 'boarding', coming = phase === 'approach' || order?.next === direction
  const paint = stop.signal.material
  paint.color.setHex(ready ? 0x53ef92 : coming ? 0xffa120 : 0x523422)
  paint.emissive.setHex(ready ? 0x29c068 : coming ? 0xe27011 : 0x120900)
  stop.pull.position.y = coming && !reduced ? 1300 : 1350
}

const near = (s, site) => (s.x - site.x) ** 2 + (s.z - site.z) ** 2 < 52 ** 2

export function pressSidingView(scene, reduced) {
  let origin, destination, printer
  return s => {
    const walk = story() && s.mode === 'walk'
    const here = walk && near(s, pressBoard), there = walk && near(s, pressExit)
    if (here) origin ??= step(scene, pressBoard)
    if (there) destination ??= step(scene, pressExit)
    service(origin, here, s.shunt, 1, reduced)
    service(destination, there, s.shunt, -1, reduced)
    if (!walk || !near(s, pressMachine)) {
      if (printer) printer.root.visible = false
      return
    }
    printer ??= press(scene)
    printer.root.visible = true
    const t = s.pressCycle
    printer.turn(t == null ? 0 : reduced ? 1 : t, s.pressInk, s.roomProof, s.blankProof, s.claimMark)
  }
}
