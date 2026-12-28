import { PlaneGeometry, RingGeometry } from 'three'
import { isApparel } from './apparel.js'
import { apparelGeometry } from './apparelModel.js'
import { summerTee } from './garments.js'
import { isPaper } from './paperPlan.js'
import { paperCut, paperStock } from './paperStock.js'

// Match the enamel, leather and glass on the inventory icons with vertex colours.
const ink = 0x29343b, steel = 0xa6bfbd, brass = 0xf1b755, pine = 0x416160
const leather = 0x86492d, mint = 0x83cbb1, ivory = 0xfff2cc, red = 0xda4831
const sides = [-1, 1], forward = -Math.PI / 2
const paint = { sprayRed: 0xb8372b, sprayBlue: 0x2f6fae, sprayGreen: 0x1f7a5c }

// Stack the sections along the tilted axis so the glass sits flush with its rim.
function barrel(p, x, y, z, angle, sides) {
  const up = Math.cos(angle), depth = Math.sin(angle)
  return (colour, at, height, top, bottom = top) =>
    p.ring(colour, x, y + up * at, z + depth * at, top, bottom, height, 1, sides, 0, angle)
}

export function drawTool(p, id, x, y, z, pose = {}) {
  if (id === 'lens') {
    p.box(ink, x, y, z, .106, .042, .045, 0, .79)
    p.box(steel, x, y + .009, z - .026, .024, .024, .012, .785, .79)
    for (const side of sides) {
      const at = x + side * .049, tube = barrel(p, at, y, z, .79, 8)
      tube(ink, .056, .036, .028)
      tube(0x49585a, .004, .074, .033, .044)
      tube(0x1c2939, -.046, .03, .046)
      tube(0x4185ab, -.062, .006, .033)
      p.box(0xc3f9ff, at + .009, y - .035, z - .058, .024, .011, .005, .56, .79)
    }
  } else if (id === 'whistle') {
    p.box(red, x, y, z, .049, .107, .045)
    p.ring(brass, x, y - .032, z, .038, .038, .053, 1, 7, 0, forward)
    p.box(ink, x, y + .022, z - .022, .032, .018, .006)
  } else if (id === 'light') {
    const torch = barrel(p, x, y, z, pose.torch ? -1.2 : -.26, 7)
    torch(ink, -.019, .125, .028)
    torch(brass, .058, .035, .047, .027)
    torch(ink, .082, .016, .047)
    torch(pose.torch ? 0xfff7ae : 0xbfdbea, .091, .005, .037)
    if (!pose.torch) p.box(red, x, y + .007, z - .029, .019, .026, .012)
  } else if (id === 'watch') {
    const dial = barrel(p, x, y, z, forward, 10)
    dial(brass, 0, .026, .048)
    dial(ivory, .014, .007, .037)
    p.box(ink, x + .008, y + .007, z - .019, .03, .009, .005, .61)
    p.box(red, x - .009, y + .011, z - .019, .011, .035, .005, .65)
  } else if (id === 'pogoda' || id === 'karta') {
    const dial = id === 'pogoda'
    p.box(mint, x, y, z, dial ? .117 : .139, dial ? .087 : .108, .043)
    if (dial) p.ring(ivory, x + .016, y, z - .022, .034, .034, .008, 1, 8, 0, forward)
    else p.box(pine, x + .014, y, z - .022, .091, .081, .007)
    p.box(dial ? red : brass, x + .016, y, z - .028, dial ? .039 : .065, .012, .006, -.75)
    p.box(ink, x - .039, y, z - .023, .018, .025, .009)
  } else if (id === 'kryuk') {
    p.box(steel, x, y, z, .025, .188, .027)
    p.box(steel, x - .027, y + .086, z, .087, .026, .027, -.29)
    p.ring(0x3c83a2, x, y - .021, z, .049, .049, .064, 1, 7, 0, forward)
    p.box(brass, x, y - .021, z - .034, .026, .026, .01, .785)
  } else if (id === 'verevka' || id === 'nitka') {
    const rope = id === 'verevka'
    p.ring(rope ? 0xe67d3b : 0xb14a27, x, y, z, .054, .054, rope ? .176 : .11, .72, 6)
    p.box(rope ? ink : brass, x, y, z, .111, .032, .08)
    if (rope) p.box(0xffb758, x + .046, y - .066, z, .022, .145, .025, .36)
    else p.ring(brass, x, y + .087, z, .005, .038, .075, 1, 5)
  } else if (id === 'thermos' || pose.way === 'drink' || pose.can) {
    p.ring(paint[id] ?? (id === 'thermos' ? pine : 0x9b512b), x, y, z, .044, .045, .168, 1, 6)
    p.ring(steel, x, y + .1, z, .035, .037, .043, 1, 6)
    p.box(0xffe0a1, x, y, z - .04, .056, .064, .009)
  } else if (id === 'rockets' || pose.way === 'rocket') {
    p.box(0xb07a41, x, y, z, .015, .45, .015)
    p.ring(red, x, y + .171, z, .041, .041, .153, 1, 6)
    p.box(ivory, x, y + .171, z - .035, .073, .037, .01, -.46)
    p.ring(red, x, y + .288, z, 0, .057, .099, 1, 6)
  } else if (id === 'sticks' || id === 'sparklers' || id === 'clocks' || pose.way === 'fish') {
    const length = pose.way === 'fish' ? 1.22 : .43
    p.box(0x926139, x, y + length * .32, z, .019, length, .019, -.18)
    if (id === 'clocks' || id === 'sparklers') p.box(0xffedbc, x + .038, y + .35, z, .049, .058, .045, .6)
  } else if (id === 'snowball' || id === 'myach' || pose.finds) {
    const colour = id === 'blueberries' ? 0x48437e : id === 'leaves' || id === 'burs' ? 0x659139 : 0xca4038
    const shell = id === 'snowball' ? 0xe0eef9 : colour
    p.ring(shell, x, y + .027, z, .031, .065, .054, 1, 7)
    p.ring(shell, x, y - .027, z, .065, .031, .054, 1, 7)
  } else if (pose.way === 'sled') {
    p.box(0xd85833, x, y - .104, z, .178, .315, .04)
    for (const side of sides) p.box(steel, x + .082 * side, y - .104, z + .028, .018, .355, .035)
  } else if (id === 'magnitofon') {
    drawRadio(p, x, y, z, -1)
  } else {
    p.box(0xd99b55, x, y, z, .115, .15, .065)
    p.box(0xffe0ab, x, y + .01, z - .033, .093, .059, .005)
    p.box(leather, x, y - .049, z - .033, .113, .015, .005)
  }
}

// Pin the right edge under the mitten's thumb. Only the bold marks survive
// at portrait scale. Each stroke is two triangles on the outward face.
function drawSheet(p, id) {
  const [w, h, colour] = paperStock(id), cut = paperCut(id)
  const x = .26 + w / 2000, y = .8 - h * .00018
  p.box(colour, x, y, -.16, w / 1000, h / 1000, .002)
  const line = (u, v, width, height, dye = ink, angle = 0) =>
    p.add(new PlaneGeometry(width / 1000, height / 1000), dye, x - u / 1000, y + v / 1000, -.162, angle, 0, Math.PI)
  const seal = (u, v, radius, dye) =>
    p.add(new RingGeometry((radius - 7) / 1000, radius / 1000, 8), dye, x - u / 1000, y + v / 1000, -.1625, 0, 0, Math.PI)
  if (cut === 'envelope') {
    for (const side of sides) line(side * 43, 22, 78, 6, 0xa78356, side * .64)
    seal(0, -10, 16, red)
  } else if (cut === 'ticket' || cut === 'strip') {
    line(-9, h / 2 - 10, w - 38, 8, red)
    line(w / 2 - 18, 0, 5, h, leather)
    for (let i = 0; i < 4; i++) line(-w / 2 + 16 + 17 * i, -6, 9, 14)
    if (cut === 'ticket') line(-14, -25, 76, 6)
  } else if (cut === 'tag') {
    seal(0, 43, 11, leather)
    line(0, 12, 60, 7, red)
    seal(0, -19, 20, ink)
  } else if (cut === 'stamps') {
    for (const side of sides) {
      const dye = side > 0 ? ink : red
      seal(-26, 32 * side, 23, dye)
      line(24, 32 * side, 48, 9, dye, side * .1)
    }
  } else if (cut === 'calendar') {
    line(0, 56, w, 25, red)
    for (const side of sides) line(22 * side, -6, 12, 58, red)
    line(6, 2, 40, 9, red, 1.1)
    line(16, -15, 44, 9, red)
  } else if (cut === 'slip') {
    line(0, 62, 90, 10)
    line(0, 6, 56, 46, steel)
    for (const side of sides) line(34 * side, -54, 54, 24, side > 0 ? red : pine, side * .08)
  } else {
    line(0, h / 2 - 17, w - 24, 12, cut === 'order' ? pine : cut === 'return' ? red : ink)
    for (let i = 0; i < 3; i++) line(-7 * i, h / 2 - 39 - 14 * i, w - 28 - 14 * i, 6)
    if (cut === 'printer' || cut === 'return') {
      if (cut === 'return') line(0, 6 - h / 2, w, 12, 0xa0c9cb)
      else line(-45, -61, 40, 22, red)
      for (let i = 0; i < 6; i++) line(i * 12, -61, 5, 22)
    } else if (cut === 'note') line(-8, -38, 73, 6, ink, .45)
    else seal(28 - w / 2, 17 - h / 2, 14, red)
  }
}

export function drawRadio(p, x, y, z, face, receiver) {
  const front = z + face * .046
  p.box(ink, x, y, z, .296, .17, .09)
  p.box(steel, x, y + .052, front, .265, .028, .009)
  p.ring(0x61757b, x - face * .076, y - .019, front, .053, .053, .013, 1, 7, 0, forward)
  p.box(receiver?.inside ? brass : steel, x + face * .063, y - .016, front, .106, .076, .012)
  p.box(ink, x + face * .063, y - .022, front + face * .007, .074, .021, .005)
  if (receiver) {
    p.box(steel, x + .109, y + .3, z, .012, .451, .012)
    p.box(receiver.down ? red : ink, x - .104, y + .052, front + .006, .04, .016, .007)
  }
}

function backpack(p, receiver) {
  const web = 0xc3a373, seam = 0x263f43
  p.box(pine, 0, 1.154, .211, .351, .45, .197)
  p.box(seam, 0, .955, .212, .357, .073, .207)
  p.box(0x527572, 0, 1.314, .237, .364, .166, .187)
  p.box(seam, 0, 1.236, .327, .361, .019, .018)
  p.box(0xe18142, 0, 1.314, .334, .069, .069, .013, .785)
  for (const side of sides) {
    // The broad shoulder pad folds into the narrower strap under the arm.
    p.box(seam, .14 * side, 1.415, .041, .054, .035, .222, 0, -.09)
    p.box(seam, .14 * side, 1.378, -.092, .054, .133, .034, 0, .82)
    p.box(seam, .151 * side, 1.163, -.129, .051, .356, .035, .074 * side, -.066)
    p.box(seam, .186 * side, .97, -.076, .04, .04, .11, 0, .36, .54 * side)
    p.box(seam, .201 * side, .96, .059, .039, .038, .215, 0, -.13, -.12 * side)
    p.box(web, .152 * side, 1.144, -.149, .054, .03, .012)
    p.box(pine, .187 * side, 1.049, .217, .05, .183, .137)
    p.box(seam, .187 * side, 1.124, .217, .055, .021, .143)
    p.box(web, .109 * side, 1.297, .337, .029, .205, .014)
    p.box(brass, .109 * side, 1.225, .344, .046, .035, .013)
  }
  if (receiver) {
    p.mark('receiver')
    drawRadio(p, 0, 1.088, .353, 1, receiver)
  } else {
    p.box(0x345151, 0, 1.065, .318, .267, .16, .065)
    p.box(web, 0, 1.095, .351, .22, .009, .005)
    p.box(leather, .086, 1.079, .354, .017, .039, .009)
  }
}

// The strap fits either over a sleeve or directly round the wrist.
export const watchRadius = ({ pose, gear, coat }) => gear.watch && !coat && pose.top === summerTee.id ? .056 : .094

export function drawGear(part, kit) {
  const { pose, gear, held, receiver, slot } = kit
  function clipped(id, x, y, z) {
    if (!id || id === held) return
    part.mark(id)
    drawTool(part, id, x, y, z, pose)
  }
  if (pose.pack) backpack(part, receiver)
  if (gear.ear && gear.ear !== held) {
    part.mark(gear.ear)
    part.ring(brass, -.153, 1.568, -.031, .024, .024, .022, 1, 6, 0, forward)
    part.box(leather, -.153, 1.568, -.044, .014, .014, .005, .785)
  }
  if (gear.neck && gear.neck !== held) {
    for (const side of sides) part.box(ink, .066 * side, 1.32, -.16, .016, .232, .014, -.4 * side, .29)
    clipped(gear.neck, 0, 1.202, -.207)
  }
  if (gear.watch && gear.watch !== held) {
    const radius = watchRadius(kit)
    part.ring(0x512e25, -.309, .93, -.05, radius, radius - .001, .052, 1.15, 8, 0, .21)
    clipped(gear.watch, -.309, .942, -.05 - radius * 1.15)
  }
  if (gear.belt || gear.hip) {
    part.box(leather, 0, .865, -.137, .39, .047, .047)
    part.box(brass, 0, .865, -.163, .076, .056, .014)
    clipped(gear.hip, -.157, .801, -.162)
    clipped(gear.belt, .157, .801, -.162)
  }
  clipped(gear.map, .113, 1.005, -.158)
  if (pose.torch) drawTool(part, 'light', -.31, .80, -.16, pose)
  else clipped(gear.light, -.16, 1.248, -.156)
  if (isPaper(held)) drawSheet(part, held)
  // The same folded piece, turned outward under the lowered hand's thumb.
  else if (isApparel(held)) part.add(apparelGeometry(held, slot), null, .184, .738, -.165, Math.PI, 1.42, 0, .8)
  else if (held && !(held === 'light' && pose.torch)) drawTool(part, held, .31, .80, -.16, pose)
}
