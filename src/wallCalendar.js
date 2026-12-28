import * as T from 'three'
import { merge, part, plain } from './foodParts.js'
import { gravelDeparture } from './storyClock.js'
import { story } from './gameMode.js'
import { stairBay, stairLocal, halfWidth } from './stairPlan.js'
import { spot } from './teaPlan.js'
import { inStudy } from './television.js'

// The narrow strip of wall between the watercolour and the television.
export const calendarAt = spot([6.28, -1.602], 1.73)
export const calendarUp = s => !!(s.pinnedDate || s.calendar)
const here = s => story() && calendarUp(s) && s.watch?.day > 0 && inStudy(s)
export function calendarTarget(s, eye, offBy) {
  if (!here(s) || s.seat || s.seatMotion || s.target || s.binoculars ||
      s.pc || s.jump || s.climb || s.onShoulders || s.wave || s.hold || s.ride) return
  const torn = s.calendar?.day === s.watch.day
  if (torn && (!s.trainReady || s.routine?.paper < 1)) return
  const at = torn ? calendarSound(s, 1) : calendarAt
  const distance = Math.hypot(at.x - s.x, at.z - s.z, at.y - eye())
  if (distance > 1.9 || 6.28 - (stairLocal(s.x, s.z)[0] - halfWidth) < distance * .38) return
  const off = offBy(at)
  // Count the width of the paper as a hit. Otherwise looking at the date
  // near either edge can switch on the TV beside it instead.
  if (off < .025 + Math.atan2(.125, distance))
    return { kind: 'calendar', what: torn ? 'train' : 'leaf', at, off: Math.max(0, off - Math.atan2(.096, distance)) }
}

export function calendarChalk(s) {
  const mark = s.wallChalk
  if (mark?.strip === 'joined' && s.watch?.day > mark.day && s.routine?.knocked) return mark.line
}

// Keep the same slightly uneven row of pencil rings on the wall and in Inspect.
export function signalMarks(keys) {
  return [0, -1, 1, 0, -1, 1].map((y, i) => ({ x: i * 32 - 80, y, hit: !!(keys & (1 << i)) }))
}

// Small two-colour print with the same misprint on every leaf.
const red = '#b63526', blue = '#1c5262', cream = '#f8e7bf'
function print(line, chalk, keys) {
  const paper = document.createElement('canvas')
  paper.width = 384
  paper.height = 480
  const c = paper.getContext('2d')
  const block = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
  const text = (word, y, size, color, family = 'serif', x = 192) => {
    c.fillStyle = color
    c.font = 'bold ' + size + 'px ' + family
    c.textAlign = 'center'
    c.fillText(word, x, y)
  }
  function stroke(line, color) {
    c.strokeStyle = color
    c.lineWidth = 5
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    let fresh = true
    for (const n of line) {
      if (n === -1) { fresh = true; continue }
      const x = n % 256, y = n >> 8
      if (fresh) c.moveTo(x + .01, y)
      c.lineTo(x, y)
      fresh = false
    }
    c.stroke()
  }
  block(0, 0, 384, 480, cream)
  block(0, 0, 384, 73, blue)
  if (chalk) {
    text('ИЮНЬ', 53, 34, cream, 'serif', 64)
    block(123, 14, 2, 48, cream)
    c.save()
    c.translate(137, 10)
    c.scale(.92, .92)
    stroke(chalk, '#9ffff0')
    c.restore()
  } else text('И Ю Н Ь', 56, 49, cream)
  text('14', 313, 302, red)
  block(241, 246, 15, 5, cream)
  block(252, 250, 6, 4, cream)
  if (line) {
    c.save()
    c.translate(64, 255)
    c.rotate(-.09)
    block(-5, -4, 267, 72, '#fff1cc')
    stroke(line, '#154b74')
    c.restore()
  }
  if (keys) {
    block(30, 329, 56, 4, red)
    block(298, 329, 56, 4, red)
    c.fillStyle = c.strokeStyle = '#156963'
    c.lineWidth = 3.5
    for (const { x, y, hit } of signalMarks(keys)) {
      c.beginPath()
      c.arc(192 + x, 332 + y, 7.5, 0, Math.PI * 2)
      if (hit) c.fill()
      c.stroke()
    }
  } else block(30, 329, 324, 4, red)
  text('ВТОРНИК', 382, 47, blue, 'sans-serif')
  // The little station board is printed underneath the rolling stock.
  c.fillStyle = red
  c.beginPath()
  c.arc(316, 439, 31, 0, Math.PI * 2)
  c.fill()
  for (const x of [33, 93, 275, 350]) {
    block(x - 2, 404, 5, 58, blue)
    block(x - 10, 410, 20, 4, blue)
  }
  block(30, 414, 322, 2, blue)
  const two = n => String(n).padStart(2, '0')
  text(two(Math.floor(gravelDeparture / 60)) + ':' + two(gravelDeparture % 60), 454, 42, blue, 'sans-serif')
  block(0, 460, 384, 20, blue)
  for (let i = 0; i < 26; i++) block(i * 15, 4, 8, 3, cream)
  return texture(paper)
}

function texture(paper) {
  const map = new T.CanvasTexture(paper)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// A narrow second pass of ink. Move only the printed strip so that the
// stock, the sun and the station board don't need repainting on each frame.
function freightInk() {
  const strip = document.createElement('canvas')
  strip.width = 384
  strip.height = 48
  const c = strip.getContext('2d')
  const block = (x, y, w, h, color = blue) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
  block(119, 5, 245, 38, cream)
  const wheel = x => {
    c.fillStyle = blue
    c.beginPath()
    c.arc(x, 43, 5, 0, Math.PI * 2)
    c.fill()
  }
  block(25, 34, 340, 5)
  block(28, 11, 53, 23)
  block(34, 5, 43, 7)
  block(32, 15, 10, 8, cream)
  block(68, 15, 9, 8, cream)
  block(27, 27, 55, 4, red)
  block(23, 19, 5, 6, red)
  wheel(36)
  wheel(72)
  for (let i = 0; i < 6; i++) {
    const x = 87 + 47 * i
    if (i !== 2 && i !== 4) {
      block(x + 4, 11, 34, 4)
      block(x + 11, 7, 19, 5)
    }
    block(x, 15, 42, 21)
    for (const bar of [5, 19, 33]) block(x + bar, 18, 3, 14, cream)
    wheel(x + 7)
    wheel(x + 35)
  }
  block(365, 19, 5, 9, red)
  return texture(strip)
}

function moveInk(leaf, travel) {
  const ink = leaf.children[0]
  if (ink.userData.travel === travel) return
  ink.userData.travel = travel
  ink.visible = travel < 1
  if (!ink.visible) return
  ink.position.x = -.096 * travel
  ink.scale.x = 1 - travel
  const uv = ink.geometry.attributes.uv
  uv.setX(0, travel)
  uv.setX(2, travel)
  uv.needsUpdate = true
}

const pins = [[-.227, .016, -.07], [-.43, -.028, .095], [-.632, .025, -.05]]
const pinX = -.071
export const pinnedTrains = record => ((1 << (record?.count ?? 0)) - 1) & ~(record?.empty ?? 0)

export function calendarSound(s, progress) {
  if (s.calendar?.day !== s.watch.day) return calendarAt
  const [x, y] = pins[s.calendar.count - 1]
  const t = T.MathUtils.smoothstep(progress, 0, 1), curl = Math.sin(t * Math.PI)
  return spot([6.28 + .019 * t - .14 * curl, -1.602 - x * t], 1.73 + y * t - .09 * curl)
}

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
  for (const [x, y, a] of pins) {
    for (const edge of [-.101, .102]) {
      board.push(tack(x + pinX * Math.cos(a) - edge * Math.sin(a), y + edge * Math.cos(a) + pinX * Math.sin(a), -.018))
    }
  }
  const stand = new T.Mesh(merge(board), plain())
  stand.position.copy(calendarAt)
  stand.rotation.y = -stairBay.angle - Math.PI / 2
  const stock = new T.MeshLambertMaterial({ map: print(), side: T.DoubleSide, emissive: 0x2e2519 })
  const paper = new T.PlaneGeometry(.192, .24, 1, 10)
  const blueInk = new T.MeshLambertMaterial({ map: freightInk(), alphaTest: .42, emissive: 0x2e2519 })
  const leaves = Array.from({ length: 4 }, () => {
    const page = new T.Mesh(paper, stock)
    const ink = new T.Mesh(new T.PlaneGeometry(.192, .024), blueInk)
    ink.position.set(0, -.098, .0007)
    page.add(ink)
    stand.add(page)
    return page
  })
  function imprint(page, line, chalk, keys = 0) {
    const data = page.userData
    if (data.line === line && data.chalk === chalk && (data.signalKeys ?? 0) === keys) return
    if (page.material !== stock) {
      page.material.map.dispose()
      page.material.dispose()
    }
    data.line = line
    data.chalk = chalk
    data.signalKeys = keys
    page.material = line || chalk
      ? new T.MeshLambertMaterial({ map: print(line, chalk, keys), side: T.DoubleSide, emissive: 0x2e2519 })
      : stock
  }
  return { stand, leaves, imprint }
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
    // The writer answers through today's leaf, wherever it is. Yesterday's
    // pinned train and the granite tracing under the date keep their own ink.
    const chalk = calendarChalk(s), keys = chalk ? s.routine.signalKeys : 0
    if (!torn) book.imprint(leaves[0], s.loadInk, chalk, keys)
    // Keep the upper edge under the binding as the loose sheet lifts.
    const lift = reduced ? 0 : s.routine?.lift ?? 0
    const travel = s.routine?.inkTravel ?? 0
    const run = reduced && s.routine?.departed ? 1 : travel * travel * (2 - travel)
    const caught = pinnedTrains(s.calendar)
    moveInk(leaves[0], run)
    leaves[0].rotation.x = -lift
    leaves[0].position.set(0, .12 * (1 - Math.cos(lift)), .12 * Math.sin(lift))
    const count = s.calendar?.count ?? 0
    for (let i = 0; i < pins.length; i++) {
      const leaf = leaves[i + 1]
      leaf.visible = i < count
      if (!leaf.visible) continue
      const current = torn && i === count - 1
      book.imprint(leaf, s.calendar.etchings?.[i] ?? undefined, current ? chalk : undefined, current ? keys : 0)
      const [x, y, a] = pins[i]
      const progress = !reduced && current ? s.routine?.paper ?? 1 : 1
      const t = T.MathUtils.smoothstep(progress, 0, 1), curl = Math.sin(t * Math.PI)
      // The free edge pivots around the line of the two tacks.
      const swing = current ? lift * t : 0
      const shift = pinX * (1 - Math.cos(swing))
      leaf.position.set(x * t + shift * Math.cos(a), y * t - .09 * curl + shift * Math.sin(a),
        .14 * curl - .019 * t - pinX * Math.sin(swing))
      leaf.rotation.set(.54 * curl - (current ? lift * (1 - t) : 0), -.22 * curl - swing, a * t - .28 * curl, 'ZXY')
      moveInk(leaf, caught & (1 << i) ? 0 : current ? run : 1)
    }
  }
}
