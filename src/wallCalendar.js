import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { stairBay, stairLocal, halfWidth } from './stairPlan.js'
import { spot } from './teaPlan.js'
import { inStudy } from './television.js'

// The narrow strip of wall between the watercolour and the television.
export const calendarAt = spot([6.28, -1.602], 1.73)
const here = s => story() && s.watch?.day > 0 && inStudy(s)
export function calendarTarget(s, eye, offBy) {
  if (!here(s) || s.calendar?.day === s.watch.day || s.seat || s.seatMotion || s.target || s.binoculars ||
      s.pc || s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.ride) return
  const dx = calendarAt.x - s.x, dz = calendarAt.z - s.z
  const distance = Math.hypot(dx, dz, calendarAt.y - eye())
  if (distance > 1.9 || 6.28 - (stairLocal(s.x, s.z)[0] - halfWidth) < distance * .38) return
  const off = offBy(calendarAt)
  if (off < .025 + Math.atan2(.125, distance)) return { kind: 'calendar', what: 'leaf', at: calendarAt, off }
}

// Small two-colour print with the same misprint on every leaf.
function print() {
  const paper = document.createElement('canvas')
  paper.width = 384
  paper.height = 480
  const c = paper.getContext('2d')
  const red = '#b63526', blue = '#1c5262', cream = '#f8e7bf'
  const block = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
  const text = (word, y, size, color, family = 'serif') => {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px ' + family
    c.textAlign = 'center'
    c.fillText(word, 192, y)
  }
  block(0, 0, 384, 480, cream)
  block(0, 0, 384, 73, blue)
  text('И Ю Н Ь', 56, 49, cream)
  text('14', 313, 302, red)
  block(183, 215, 16, 4, cream)
  block(30, 329, 324, 4, red)
  text('ВТОРНИК', 382, 47, blue, 'sans-serif')
  // The sun, telegraph wires and the row of five hoppers below the type.
  c.fillStyle = red
  c.beginPath()
  c.arc(301, 446, 38, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 5; i++) {
    const x = 52 + 57 * i
    block(x, 435, 52, 19, blue)
    block(x + 7, 454, 8, 6, blue)
    block(x + 37, 454, 8, 6, blue)
    block(x + 8, 437, 3, 14, cream)
    block(x + 40, 437, 3, 14, cream)
  }
  for (const x of [38, 151, 265, 350]) {
    block(x - 2, 404, 5, 58, blue)
    block(x - 10, 411, 20, 4, blue)
  }
  block(36, 416, 316, 2, blue)
  block(0, 460, 384, 20, blue)
  for (let i = 0; i < 26; i++) block(i * 15, 4, 8, 3, cream)
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

const pins = [[-.227, .016, -.07], [-.43, -.028, .095], [-.632, .025, -.05]]
function make() {
  const board = [], brass = 0xd59a45
  const box = (x, y, z, w, h, d, tint) => board.push(part(new T.BoxGeometry(w, h, d), tint).translate(x, y, z))
  box(0, .024, -.024, .23, .33, .014, 0x72432a)
  box(0, 0, -.011, .192, .24, .015, 0xd7bf94)
  box(0, 0, -.003, .185, .232, .002, 0xe8dac0)
  box(0, .132, .002, .20, .026, .015, 0x2c5d5e)
  for (const x of [-.084, .084]) box(x, .132, .011, .008, .011, .005, brass)
  const tack = (x, y, z) => part(new T.SphereGeometry(.009, 12, 8), brass).translate(x, y, z)
  board.push(tack(0, .168, -.012))
  for (const [x, y, a] of pins)
    board.push(tack(x - .067 - .102 * Math.sin(a), y + .102 - .067 * Math.sin(a), -.018))
  const stand = new T.Mesh(merge(board), plain())
  stand.position.copy(calendarAt)
  stand.rotation.y = -stairBay.angle - Math.PI / 2
  const stock = new T.MeshLambertMaterial({ map: print(), side: T.DoubleSide, emissive: 0x2e2519 })
  const paper = new T.PlaneGeometry(.192, .24, 1, 10)
  const leaves = Array.from({ length: 4 }, () => {
    const page = new T.Mesh(paper, stock)
    stand.add(page)
    return page
  })
  return { stand, leaves }
}

export function calendarView(scene, reduced = false) {
  let book
  return s => {
    if (!here(s)) {
      if (book) book.stand.visible = false
      return
    }
    if (!book) {
      book = make()
      scene.add(book.stand)
    }
    const { stand, leaves } = book
    stand.visible = true
    const torn = s.calendar?.day === s.watch.day
    leaves[0].visible = !torn
    // Keep the upper edge under the binding as the loose sheet lifts.
    const lift = s.routine?.lift ?? 0
    leaves[0].rotation.x = -lift
    leaves[0].position.set(0, .12 * (1 - Math.cos(lift)), .12 * Math.sin(lift))
    const count = s.calendar?.count ?? 0
    for (let i = 0; i < pins.length; i++) {
      const leaf = leaves[i + 1]
      leaf.visible = i < count
      if (!leaf.visible) continue
      const [x, y, a] = pins[i]
      const progress = !reduced && torn && i === count - 1 ? s.routine?.paper ?? 1 : 1
      const t = T.MathUtils.smoothstep(progress, 0, 1), curl = Math.sin(t * Math.PI)
      leaf.position.set(x * t, y * t - .09 * curl, .14 * curl - .019 * t)
      leaf.rotation.set(.54 * curl, -.22 * curl, a * t - .28 * curl)
    }
  }
}
