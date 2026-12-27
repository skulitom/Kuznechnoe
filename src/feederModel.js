import * as T from 'three'
import { merge, part } from './foodParts.js'
import { story } from './gameMode.js'
import { brass, copper, enamel, iron, steel } from './strandFinish.js'
import { surveyPlate } from './surveyBox.js'
import { yardTag } from './yardTag.js'
import { dutyHandsets } from './dutyCable.js'

const { PI } = Math
const ink = 0x252725, paper = 0xf7eed3, red = 0xb53325, green = 0x3f5c51
const box = (x, y, z, w, h, d, color, turn = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), color)
const disc = (x, y, z, r, depth, color, n = 16) =>
  part(new T.CylinderGeometry(r, r, depth, n).rotateX(PI / 2).translate(x, y, z), color)

const dial = [-.084, .028], pivot = [.14, -.035], townX = .075, mineX = .16, lampY = .073

// The scale reads from left to right, with a red sector below zero.
function ammeter() {
  const face = [
    disc(0, 0, .031, .113, .021, ink, 36),
    disc(0, 0, .04, .104, .009, brass, 36),
    disc(0, 0, .044, .097, .005, paper, 36),
    part(new T.RingGeometry(.071, .092, 16, 1, PI / 2 + .65, .5).translate(0, 0, .047), 0xde8a6d),
    box(-.06, .013, .048, .023, .005, .001, red),
    box(.06, .013, .048, .023, .005, .001, ink),
    box(.06, .013, .048, .005, .023, .001, ink),
    part(new T.RingGeometry(.005, .008, 14).scale(1, 1.25, 1).translate(0, .052, .048), ink),
    box(0, -.056, .048, .014, .003, .001, ink),
    disc(0, 0, .056, .012, .014, ink), disc(0, 0, .063, .007, .003, brass),
  ]
  for (const side of [-1, 1]) face.push(box(side * .005, -.052, .048, .004, .024, .001, ink, side * .4))
  for (let i = -10; i <= 10; i++) {
    const major = i % 5 === 0
    face.push(box(0, major ? .079 : .085, .048, major ? .005 : .002, major ? .026 : .013, .001, ink).rotateZ(i * .11))
  }
  return merge(face).translate(...dial, 0)
}

function cabinet() {
  const parts = [
    box(0, 0, .012, .45, .315, .024, iron),
    box(0, 0, .024, .444, .309, .008, green),
    box(.117, .087, .029, .17, .118, .006, enamel),
    box(...pivot, .03, .063, .112, .008, ink),
    box(townX, .106, .033, .026, .004, .002, ink),
    disc(...pivot, .044, .024, .025, steel),
    box(.064, -.04, .068, .033, .034, .084, steel),
    ammeter(), surveyPlate().scale(.52, .52, .52).translate(-.084, -.119, .034),
    yardTag().translate(0, -.215, .026),
  ]
  for (const x of [townX, mineX]) parts.push(
    disc(x, lampY, .035, .031, .01, ink),
    disc(x, lampY, .04, .027, .009, brass),
    disc(x - .009, lampY + .009, .056, .0035, .001, paper),
  )
  // Enamel pictograms above the glass lenses.
  for (const side of [-1, 1]) parts.push(
    box(townX + side * .009, .128, .033, .024, .005, .002, ink, -side * .65),
    box(townX + side * .011, .114, .033, .005, .016, .002, ink),
    merge([box(0, 0, 0, .004, .038, .002, ink), box(0, .012, 0, .022, .007, .002, ink)])
      .rotateZ(side * .73).translate(mineX, .12, .033),
  )
  // Four porcelain standoffs bridge the two printed busbars.
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const x = side * .124, y = end * .178
    parts.push(
      disc(side * .21, end * .141, .029, .006, .004, brass, 6),
      box(x, y, .004, .008, end > 0 ? .072 : .05, .006, copper),
      disc(x, y, .014, .012, .024, 0xa69e8b),
      disc(x, y, .008, .018, .006, enamel),
      disc(x, y, .02, .017, .006, enamel),
      disc(x, y, .027, .008, .006, brass, 6),
    )
  }
  return merge(parts)
}

function handle() {
  const grip = color => part(new T.CylinderGeometry(.016, .016, .092, 12).rotateZ(PI / 2), color)
  return merge([
    box(0, .036, 0, .017, .072, .013, brass),
    grip((x, y, z) => z < 0 ? 0x73251a : z < .012 ? red : 0xcd4734).translate(0, .075, 0),
    ...[-1, 1].map(side => grip(ink).scale(.105, 1.03, 1.03).translate(side * .038, .075, 0)),
  ])
}

// Built in the same local frame as the diagram and the clock.
export function feederModel(group, reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
  if (!story()) return
  const root = new T.Group()
  root.name = 'feeder'
  root.position.set(2.75, 1.84, -3.366)
  group.add(root)
  const paint = new T.MeshBasicMaterial({ vertexColors: true })
  const signs = new T.Mesh(dutyHandsets(), paint)
  signs.name = 'duty room handsets'
  signs.raycast = () => {}
  group.add(signs)
  function mount(name, geometry, material = paint) {
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    root.add(mesh)
    return mesh
  }
  mount('board', cabinet())
  const needle = mount('needle', box(0, .032, 0, .006, .11, .003, red))
  needle.position.set(...dial, .052)
  const lever = mount('lever', handle())
  lever.position.set(...pivot, .051)
  const catchBar = mount('catch', box(0, 0, 0, .064, .014, .015, brass))
  const lens = part(new T.SphereGeometry(.022, 16, 10).scale(1, 1, .66),
    (x, y, z) => z > .011 ? 0xffffff : z > .006 ? 0xe2d9cd : 0x969590)
  function pilot(name, x, dark, lit) {
    const material = new T.MeshBasicMaterial({ vertexColors: true })
    material.userData.cabin = true
    mount(name, lens, material).position.set(x, lampY, .044)
    const off = new T.Color(dark), on = new T.Color(lit)
    return amount => material.color.lerpColors(off, on, amount)
  }
  const townLamp = pilot('town', townX, 0x253f38, 0x6fe8a6)
  const mineLamp = pilot('mine', mineX, 0x50311d, 0xffb238)
  let previous
  return ({ town, mine, ready, engaged }, time = performance.now() * .001) => {
    townLamp(town)
    mineLamp(+mine)
    // The pin slides back before the handle can pass it.
    catchBar.position.set(ready || engaged ? .06 : .121, -.04, .105)
    const u = reduced || previous == null ? 1 : 1 - Math.exp(-12 * Math.max(0, time - previous))
    previous = time
    needle.rotation.z += ((mine ? .97 : -.88 * town) - needle.rotation.z) * u
    lever.rotation.x += ((engaged ? .75 : .25) * PI - lever.rotation.x) * u
  }
}
