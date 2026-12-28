import * as T from 'three'
import { timeStamp } from './deskCarbon.js'
import { chairShadow, lineLight } from './directModel.js'
import { merge, part } from './foodParts.js'
import { metalwork } from './throughTrainModel.js'

// Same tooling as the big press. Millimetres from the crease in the paper.
const dark = 0x242831, jade = 0x35795f, yellow = 0xffbc37, brass = 0xc48130
const red = 0xb63424, paper = 0xffefc1, ink = 0x184e65, blue = 0x295478
const sides = [-1, 1]

function swivel() {
  const c = metalwork(), { box, rod } = c
  rod([0, 11, 0], [0, 46, 0], 5, dark)
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5, x = 32 * Math.sin(a), z = 32 * Math.cos(a)
    rod([0, 15, 0], [x, 9, z], 3, dark)
    rod([x - 3, 6, z], [x + 3, 6, z], 6, dark, 10)
    rod([x - 4, 6, z], [x + 4, 6, z], 2, brass)
  }
  box(0, 44, 0, 62, 8, 52, dark)
  box(0, 51, 0, 62, 9, 52, blue)
  box(0, 53, 0, 63, 2, 54, 0xa6cdd8)
  box(0, 66, 25, 11, 46, 8, dark)
  box(0, 89, 23, 62, 37, 9, blue)
  box(0, 103, 23, 61, 2, 10, 0xa6cdd8)
  for (const x of sides) {
    box(x * 33, 55, 0, 4, 25, 5, dark)
    box(x * 33, 67, -2, 7, 4, 37, dark)
  }
  return c
}

// With the chair in, the rear castor presses on the cable at (43,182).
function flex() {
  const c = metalwork()
  const points = [[141, 111], [146, 145], [134, 177], [106, 187], [69, 182], [22, 182], [0, 161], [-3, 125]]
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i]
    c.rod([x, 13, z], [u, 13, v], 2.6, dark)
  }
  c.rod([141, 13, 111], [141, 88, 80], 2.6, dark)
  c.rod([-3, 13, 125], [-4, 65, 78], 2.6, dark)
  return c
}

function handset(c, x, tone) {
  c.box(x, -17, 0, 92, 40, 8, tone)
  c.rod([x, -17, 4], [x, -17, 7], 18, brass, 14)
  c.rod([x, -17, 7], [x, -17, 9], 10, ink, 12)
  c.box(x, 27, 0, 111, 14, 8, tone)
  for (const a of sides) {
    c.rod([x + a * 54, 27, 0], [x + a * 68, 11, 0], 8, tone)
    c.box(x + a * 66, 10, 0, 24, 17, 11, tone)
  }
}

// A bad impression still prints the shape of its missing die. The drawing
// remains in the machine until the next experiment.
function die(key) {
  const card = metalwork(), { box, rod } = card
  box(0, 0, -8, 388, 132, 6, paper)
  for (const side of sides) {
    box(169 * side, 0, -3, 3, 127, 2, 0xcea676)
    for (let i = -2; i <= 2; i++) box(182 * side, i * 25, -3, 9, 8, 3, ink)
  }
  if (key === 'balance-mark') {
    for (const a of sides) {
      rod([-135 * a, -35, 0], [-61 * a, 27, 0], 6, ink)
      rod([-72 * a, 42, 0], [-51 * a, 15, 0], 9, ink)
    }
    box(76, -32, 0, 133, 19, 8, yellow)
    box(76, -16, 0, 153, 13, 9, ink)
    box(76, 17, 0, 85, 48, 10, 0x736d67)
    rod([35, 9, 6], [119, 17, 6], 4, 0xe6a871)
    rod([35, 26, 6], [119, 34, 6], 3, 0xbbe7ef)
  } else if (key === 'wagon-mark') {
    box(-33, 2, 0, 202, 64, 8, red)
    for (let i = -3; i <= 3; i++) box(-33 + 30 * i, 2, 5, 4, 62, 4, dark)
    box(-33, 36, 5, 207, 9, 5, dark)
    for (const x of [-113, -82, 16, 47]) rod([x, -40, 0], [x, -40, 8], 12, dark, 12)
    box(-33, 2, 10, 49, 44, 5, jade)
    box(-19, 2, 14, 7, 24, 4, yellow)
    rod([87, -39, 0], [139, 29, 0], 7, red)
    rod([124, 36, 0], [148, 17, 0], 9, red)
  } else {
    box(0, -2, -4, 328, 99, 1, 0x857864)
    handset(card, -82, dark)
    handset(card, 82, 0xfff4da)
    rod([83, 1, 4], [83, 1, 7], 7, lineLight(false))
  }
  return card
}

function twinStamps(root, add) {
  const backing = metalwork()
  backing.box(0, 0, 0, 4, 102, 2, brass)
  for (const x of [-108, 108]) {
    backing.box(x, -46, 0, 196, 3, 2, brass)
    backing.rod([x, 47, 0], [x, 47, 2], 7, 0x82644b, 12)
  }
  const slots = add(root, 'double register', backing, 0, 1873, 238)
  const numbers = ['05:59', '06:01'].map((time, i) => {
    const mat = new T.MeshBasicMaterial()
    const wheel = add(slots, time, timeStamp(time).scale(1.85, 1.85, 1), -143 + 216 * i, -11, 2, mat)
    const hole = add(slots, 'punched ' + time, new T.CircleGeometry(7, 12), -108 + 216 * i, 47, 3, mat)
    return { wheel, hole }
  })
  return p => {
    slots.visible = !!p
    if (!p) return
    for (const [i, { wheel, hole }] of numbers.entries()) {
      const inked = (1 << i) & p.stamps
      hole.visible = !!inked
      const aligned = Number(p.lit || p.beam > 0) === i
      wheel.material.color.setHex(inked ? i ? red : blue : aligned ? 0x886f55 : 0xc4ae88)
      wheel.position.y = -11 + (aligned ? 5 : 0)
    }
  }
}

// The same two seams, weight and six red spokes as on the waybill.
// Older impressions sometimes have no saved cut. Leave their weight blank.
function balance(flywheel, add) {
  const block = metalwork()
  block.box(0, 0, 0, 108, 50, 18, 0x514e4c)
  block.rod([-53, 4, 9], [53, 16, 9], 3, 0xbbe7ef)
  block.rod([-53, -14, 9], [53, -2, 9], 4, 0xe6a871)
  block.box(0, 2, 13, 50, 42, 2, dark)
  const weight = add(flywheel, 'test cut', block, 0, -94, 20)
  const numbers = new Map()
  return grams => {
    weight.visible = grams != null
    if (!weight.visible) return
    if (grams && !numbers.has(grams)) {
      const face = timeStamp(String(grams)).translate(8.5, -6, 0)
      const enamel = new T.MeshBasicMaterial({ color: 0xffefc1 })
      numbers.set(grams, add(weight, grams + ' g', face, 0, 2, 15, enamel))
    }
    for (const [n, label] of numbers) label.visible = grams === n
  }
}

export function proofModel({ root, sheet, furniture, receipt, clock, crank, flywheel, add }) {
  const twin = twinStamps(root, add)
  const weigh = balance(flywheel, add)
  const readouts = ['05:59', '06:01'].map((time, i) =>
    add(furniture, 'CRT ' + time, timeStamp(time).scale(.65, .65, 1), 30, 132, 74,
      new T.MeshBasicMaterial({ color: i ? 0xffb599 : 0xa3ecfa })))
  const shade = add(furniture, 'green shade', merge([
    part(new T.CylinderGeometry(13, 31, 28, 16), jade),
    part(new T.CylinderGeometry(32, 32, 4, 16), brass).translate(0, -13, 0),
  ]), 143, 196, 78)
  const bulb = add(shade, 'light switch', new T.SphereGeometry(15, 12, 10), 0, -15, 0, new T.MeshBasicMaterial())
  const eye = add(shade, 'telephone eye', new T.SphereGeometry(6, 8, 6), 0, 15, 0,
    new T.MeshBasicMaterial())
  const cast = add(sheet, 'shadow on the rug', chairShadow(), 43, 12, 218,
    new T.MeshBasicMaterial({ vertexColors: true }))
  cast.scale.set(.65, 1, .5)
  const chair = add(sheet, 'fifth castor', swivel(), 43, 12, 222)
  const cable = add(sheet, 'pinched cord', flex())
  const signed = metalwork()
  signed.box(0, 0, 0, 52, 29, 3, paper)
  signed.box(0, 13, 1, 11, 6, 4, dark)
  signed.box(0, 16, -6, 8, 2, 16, dark)
  signed.box(0, 18, 2, 6, 4, 2, brass)
  signed.rod([14, 0, 2], [14, 0, 4], 8, red, 12)
  const note = add(chair, 'dispatch', signed, -13, 93, 31)
  add(note, 'receipt time', part(timeStamp('05:58'), ink).scale(.26, .26, 1), -13, -2, 2)
  // Only the quilt on the paper takes a print. Two steps fade into the blue cloth.
  const prints = sides.map((sign, i) => {
    const shoe = metalwork()
    shoe.box(0, 0, 13, 17, 2, 12, paper)
    for (let j = 0; j < 4; j++) shoe.box(0, 0, -17 + j * 6, j === 0 ? 15 : 21, 2, 4, paper)
    const step = add(furniture, 'blanket print', shoe, -194 + sign * 16, 80, 201 - i * 46)
    step.rotation.y = -.18 * sign
    return step
  })
  const cards = {}
  const ease = T.MathUtils.smoothstep
  return p => {
    twin(p)
    weigh(p?.counterweight)
    eye.visible = !!p?.wired
    clock.visible = !p
    for (const [id, card] of Object.entries(cards)) card.visible = p?.cue === id
    if (p?.cue && !cards[p.cue]) cards[p.cue] = add(root, p.cue, die(p.cue), 0, 1553, 218)
    const light = p?.lit || p?.beam > 0
    eye.material.color.setHex(lineLight(light))
    for (const [i, display] of readouts.entries())
      display.visible = !!p && p.slide > .18 && i === +light
    bulb.material.color.setHex(light ? 0xfff5a9 : 0xba9669)
    shade.position.y = light ? 191 : 196
    cast.visible = !!light && p.rise < .95
    cable.visible = !!p
    chair.visible = p?.rise > 0
    note.visible = p?.seal > .62
    for (const [i, foot] of prints.entries()) {
      foot.visible = !!p && (p.crease || p.seal > .78 + .1 * i)
      if (foot.visible) foot.scale.setScalar(p.crease ? 1 : ease(p.seal, .78 + .1 * i, .89 + .1 * i))
    }
    receipt.rotation.x = ease(p?.receipt ?? 0, 0, 1) * Math.PI * .45
    if (!p) return
    flywheel.rotation.z = (1 - ease(p.motion, 0, 1)) * 2 * Math.PI
    chair.scale.y = ease(p.rise, 0, 1)
    chair.position.z = 150 + 72 * ease(p.slide, 0, 1)
    note.scale.setScalar(ease(p.seal, .62, 1))
    crank.rotation.x = 1.87 * (ease(p.seal, 0, .23) - ease(p.seal, .71, .98))
  }
}
