import * as T from 'three'
import { merge, part, solid } from './foodParts.js'
import { story } from './gameMode.js'
import { brass, copper, enamel, iron, red, steel } from './strandFinish.js'
import { bridgeEnds, bridgeFloor, crossing } from './wireCrossing.js'

const { PI, min, max } = Math
const { west, east, z, half } = crossing
const pitch = .25, count = Math.round((east - west) / pitch)
const sides = [-1, 1], oak = 0x655443, rust = 0x754631
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const pin = (y, r, h, color, n = 12) => part(new T.CylinderGeometry(r, r, h, n), color).translate(0, y, 0)

function winch(station, ground, fixed) {
  const { x, y, z } = station, base = ground(x, z), h = y - base
  const pieces = [
    box(0, .044, 0, .76, .16, .36, oak),
    box(0, h / 2, 0, .16, h, .16, oak),
    box(0, h - .22, 0, .18, .19, .18, red),
    box(0, h - .25, 0, .183, .045, .183, enamel),
    pin(h, .056, .45, copper), pin(h + .22, .072, .05, brass, 6),
  ]
  for (let i = -1; i <= 1; i++)
    pieces.push(solid([[-.06, 0], [-.06, .182], [-.024, .188], [.028, .108], [.05, .078], [.05, 0]],
      (x, y) => y < -.05 ? iron : y > .028 ? enamel : red, 16).translate(0, h + .105 * i, 0))
  for (const side of sides)
    pieces.push(box(0, 0, 0, .081, .65, .108, steel).rotateZ(side * .48).translate(side * .16, .375, 0))
  fixed.push(merge(pieces).translate(x, base, z))

  // The crank and both cheeks turn on an axle running along the bank.
  const drum = [pin(0, .223, .232, copper, 20), pin(0, .088, .373, steel)]
  for (const side of sides) {
    drum.push(pin(side * .129, .311, .033, red, 24), pin(side * .152, .13, .024, iron))
    for (let i = 0; i < 6; i++) {
      const angle = PI * i / 3
      drum.push(pin(side * .15, .024, .012, brass, 6).translate(.245 * Math.cos(angle), 0, .245 * Math.sin(angle)))
    }
  }
  for (let i = -4; i <= 4; i++) drum.push(pin(.025 * i, .229, .011, rust, 20))
  drum.push(box(.108, -.193, 0, .28, .032, .066, enamel), pin(-.26, .032, .152, iron).translate(.205, 0, 0))
  const wheel = merge(drum).rotateX(-PI / 2)
  // The crank faces outwards, clear of the walking lane.
  return { wheel, x, y: base + .72, z: z + .24 }
}

// The two banks feed boards in pairs. The slope changes at a board joint.
function planks() {
  const wood = [0x92765c, 0x988275, 0x826f60, 0xa48d75, 0x927b66]
  const boards = [], ends = [], templates = new Map()
  let vertices = 0
  for (let i = 0; i < count; i++) {
    const n = i % 2 ? count - 1 - (i >> 1) : i >> 1
    const x = west + pitch * n, a = bridgeFloor(x, z), b = bridgeFloor(x + pitch, z)
    const length = Math.hypot(pitch, b - a), color = wood[n % wood.length]
    const key = (b === a ? 0 : 1) * wood.length + n % wood.length
    if (!templates.has(key)) {
      const parts = [box(0, -.036, 0, length - .006, .072, half * 2, color)]
      for (const side of sides) parts.push(
        box(0, -.108, side * .544, length, .089, .092, oak),
        box(0, .002, side * .544, .032, .005, .032, iron),
        box(0, .023, side * .71, length - .009, .05, .064, rust),
      )
      templates.set(key, merge(parts))
    }
    const board = templates.get(key).clone().rotateZ(Math.atan2(b - a, pitch))
      .translate(x + pitch / 2, (a + b) / 2, z)
    boards.push(board)
    vertices += board.attributes.position.count
    ends.push(vertices)
  }
  return { geometry: merge(boards), ends }
}

export function wireCrossingView(scene, ground, material, reduced) {
  const group = new T.Group(), drums = []
  let deck, ends, unwinding, previous, roll = 0
  function build() {
    const fixed = []
    for (const station of bridgeEnds) {
      const { wheel, x, y, z } = winch(station, ground, fixed)
      const drum = new T.Mesh(wheel, material)
      drum.position.set(x, y, z)
      drums.push(drum)
      group.add(drum)
    }
    group.add(new T.Mesh(merge(fixed), material))
    scene.add(group)
  }
  return (s, time = performance.now() / 1000) => {
    const near = s && s.mode === 'walk' && story() && bridgeEnds.some(at => (at.x - s.x) ** 2 + (at.z - s.z) ** 2 < 65 ** 2)
    group.visible = !!near
    if (!near) {
      previous = unwinding = undefined
      roll = 0
      return
    }
    if (!drums.length) build()
    const on = !!s.strandSpan
    if (on && !deck) {
      const span = planks()
      ends = span.ends
      deck = new T.Mesh(span.geometry, material)
      group.add(deck)
    }
    if (previous === on && unwinding == null) return
    if (deck) deck.visible = on
    if (previous === false && on && !reduced) unwinding = time
    previous = on
    if (!on) {
      unwinding = undefined
      roll = 0
      return
    }
    // Friends arriving mid-crossing must always see boards under their feet.
    const elapsed = unwinding == null ? 1 : (time - unwinding) / .84
    const ahead = Math.abs(s.z - z) < half + 1 ? min(s.x - west, east - s.x) + 1.5 : 0
    roll = min(1, max(.03, roll, elapsed, 2 * ahead / (east - west)))
    const end = ends[Math.ceil(count * roll) - 1]
    deck.geometry.setDrawRange(0, end)
    drums[0].rotation.z = -4 * PI * roll
    drums[1].rotation.z = 4 * PI * roll
    if (roll === 1) unwinding = undefined
  }
}
