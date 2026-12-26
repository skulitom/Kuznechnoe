import * as T from 'three'
import { packs } from './classicRange.js'
import { merge, part, plain } from './foodParts.js'
import { mealTime } from './foodPlan.js'
import { printedToy, squaredPaper } from './toyPrint.js'

// The school notebook from the grocer's. Its cut edge lies against the palm,
// and its front cover swings about the two staples on the left.
const [w, h, d] = packs.book.size
const side = .034 - w / 2, up = -.014, width = w - .004, height = h - .004
const ease = T.MathUtils.smoothstep
let boards, front, ruling, folds

function cover(c) {
  c.fillStyle = '#86b995'
  c.fillRect(0, 0, 512, 768)
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 3 ? '#32533920' : '#faf6c92b'
    c.fillRect(512 * (i * .618034 % 1), 768 * (i * .732051 % 1), 1 + i % 4, 1)
  }
  // The rubbed fold and the two blind lines pressed into the card.
  for (const [x, n, fill] of [[0, 19, '#558762'], [18, 3, '#407354'], [22, 2, '#b0d1a6'], [29, 2, '#649767']]) {
    c.fillStyle = fill
    c.fillRect(x, 0, n, 768)
  }
  const ink = '#204d40'
  c.strokeStyle = ink
  c.lineWidth = 2
  c.strokeRect(63, 148, 403, 431)
  c.strokeRect(71, 157, 387, 413)
  c.fillStyle = ink
  c.font = 'bold 63px serif'
  c.textAlign = 'center'
  c.fillText('ТЕТРАДЬ', 264, 251, 338)
  c.font = 'italic 29px serif'
  c.textAlign = 'left'
  for (const [i, text] of ['для', 'ученика', 'класса', 'школы', ''].entries()) {
    c.fillText(text, 99, 323 + i * 52)
    c.fillRect(97, 330 + i * 52, 335, 2)
  }
  c.textAlign = 'center'
  c.font = 'bold 27px serif'
  c.fillText('12 листов', 264, 679)
  // A little pen drawing in the corner, with a looping line of flight.
  c.save()
  c.translate(405, 644)
  c.rotate(-.31)
  c.strokeStyle = '#2a5686'
  c.lineWidth = 3
  c.beginPath()
  for (const [x, y] of [[-39, -14], [49, -30], [-18, 29], [-20, 9], [49, -30], [-12, 16], [-8, 36], [-3, 19]]) c.lineTo(x, y)
  c.moveTo(-39, -14)
  c.lineTo(-3, 0)
  c.stroke()
  c.setLineDash([8, 5])
  c.beginPath()
  c.moveTo(-29, 15)
  c.bezierCurveTo(-132, 71, -24, 88, -51, 50)
  c.bezierCurveTo(-62, 30, -88, 51, -133, 48)
  c.stroke()
  c.restore()
}

function binding() {
  const card = (w, h, d, color) => part(new T.BoxGeometry(w, h, d), color)
  const pieces = [
    card(w, h, .001, 0x6e9f78).translate(0, 0, .0005 - d / 2),
    card(.003, h, d - .001, 0x4c7858).translate(.0015 - w / 2, 0, -.0005),
  ]
  // A few shadows between the signatures and the exposed edge of the staples.
  for (let i = 0; i < 12; i++) {
    pieces.push(card(width + .001, height, .00079, i % 3 ? 0xf6edda : 0xd3c5a9)
      .translate(.0005, 0, -.0046 + i * .0008))
  }
  for (const y of [-.058, .058]) {
    pieces.push(card(.002, .015, .0011, 0xbcc4bc).translate(.001 - w / 2, y, .0054))
  }
  return merge(pieces)
}

function jacket() {
  const panel = part(new T.BoxGeometry(w - .002, h, .001))
  const { position, uv } = panel.attributes
  for (let i = 0; i < uv.count; i++) {
    if (position.getZ(i) < 0 || panel.attributes.normal.getZ(i) < .9) uv.setXY(i, .06, .5)
  }
  return panel.translate((w - .002) / 2, 0, 0)
}

// Both wings and the corners that tuck under them share the ink on the
// finished plane. Each corner has a true hinge along its diagonal crease.
function creases() {
  const half = width / 2
  return [-1, 1].map(s => {
    const tip = [0, 0], tail = [s * half, -height], diagonal = [s * half, -half]
    // Once the corner is turned in, this point lies on the long crease.
    const split = [s * half, -half * half / height]
    const triangle = (points, color) => {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(points.flatMap(([x, y]) => [x, y, 0]), 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(([x, y]) => [.5 + x / width, 1 + y / height]), 2))
      g.computeVertexNormals()
      return part(g, color)
    }
    return {
      s, long: new T.Vector3(...tail, 0).normalize(), short: new T.Vector3(...diagonal, 0).normalize(),
      wing: triangle([tip, tail, [0, -height]], 0xffffff),
      flap: triangle([tip, diagonal, tail], 0xfefdfa),
      corner: triangle([tip, split, diagonal], 0xf7f4ef),
      tuck: triangle([tip, [s * half, 0], split], 0xf7f4ef),
    }
  })
}

export function exerciseBook() {
  const group = new T.Group(), lips = new T.Vector3()
  const back = new T.Mesh(boards ??= binding(), plain())
  const lid = new T.Mesh(front ??= jacket(), printedToy(cover, true))
  back.position.set(side, up, 0)
  lid.position.set(side - w / 2 + .002, up, .0055)
  group.add(back, lid)
  // A closed notebook on the shelf or on the ground needs no loose sheet.
  let page, next, wings, last = false
  function open() {
    const paper = printedToy(squaredPaper, true)
    next = new T.Mesh(ruling ??= part(new T.PlaneGeometry(width, height)), paper)
    next.position.set(side, up, .0048)
    page = new T.Group()
    page.name = 'folding page'
    wings = (folds ??= creases()).map(({ s, long, short, wing, flap, corner, tuck }) => {
      const face = new T.Mesh(wing, paper), edge = new T.Mesh(flap, paper)
      const outer = new T.Mesh(corner, paper), inner = new T.Mesh(tuck, paper)
      edge.add(outer)
      face.add(edge, inner)
      page.add(face)
      return { s, long, short, face, edge, outer, inner }
    })
    group.add(next, page)
  }
  function animate(age) {
    const active = age > 0 && age < mealTime.fold
    if (active && !page) open()
    if (page) {
      page.visible = active
      next.visible = active && !last
    }
    lid.rotation.y = -3.08 * ease(age, .02, .24) * (1 - ease(age, .9, mealTime.fold))
    lips.set(side - width * .38, up + .076, .006)
    if (!active) return
    const tear = ease(age, .26, .52), crease = ease(age, .54, .78), leave = ease(age, .8, mealTime.fold)
    // Lift the loose corner clear of the binding in an arc. The wings
    // spring apart slightly after the long folds have been pressed flat.
    const lift = 4 * tear * (1 - tear)
    const press = ease(age, .62, .75) * (1 - ease(age, .75, .84))
    page.position.set(side - .224 * tear, up + height / 2 + .088 * tear + .038 * lift - .43 * leave,
      .005 + .085 * tear + .023 * lift)
    page.rotation.set(-.12 * tear - .17 * lift, .18 * tear, .66 * crease - .14 * lift)
    for (const { s, long, short, face, edge, outer, inner } of wings) {
      face.rotation.y = -s * (.28 * crease + .22 * press)
      // Turn both top corners down, then bring the long edges to the centre.
      // The two halves of a corner part company at the second crease.
      const start = age - s * .018
      outer.quaternion.setFromAxisAngle(short, -s * 3.137 * ease(start, .36, .55))
      inner.quaternion.copy(outer.quaternion)
      edge.quaternion.setFromAxisAngle(long, -s * 3.105 * ease(start, .55, .76))
    }
    // The left hand pinches near the spine, then takes the folded keel.
    const pinch = ease(age, .26, .54)
    lips.set(-width * .38 * (1 - pinch), -.025 - .123 * pinch, 0)
      .applyQuaternion(page.quaternion).add(page.position)
  }
  animate(Infinity)
  function show(left) {
    last = left <= 1
    if (next) next.visible = page.visible && !last
  }
  return { group, hold: ['edge'], lips, animate, show }
}
