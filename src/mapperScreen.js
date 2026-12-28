import { replayTime } from './mapperPlan.js'
import { cell, half, side } from './trodden.js'
import { bare, walkedFog } from './walkedFog.js'

// The picture on the small screen of the device: the surroundings from above, north up, as far as
// somebody has been there, with an arrow for the walker and a dot for each friend.
export const screenSize = [288, 216]
const across = 190, { PI, max, min } = Math
const ease = v => { const f = max(0, min(1, v)); return f * f * (3 - 2 * f) }
const greens = { 1: '#8fb890', 2: '#bcd29c', 3: '#b4d0ae', 8: '#c9dda6', 9: '#add291', 10: '#9ccb98', 11: '#eccb86' }

export function mapperScreen(data, record) {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = screenSize
  const c = canvas.getContext('2d'), [w, h] = screenSize, fog = walkedFog(record)
  const shape = (line, closed) => {
    const path = new Path2D(), box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [x, z] of line) {
      path.lineTo(x, z)
      box[0] = min(box[0], x), box[1] = min(box[1], z), box[2] = max(box[2], x), box[3] = max(box[3], z)
    }
    if (closed) path.closePath()
    return { path, box }
  }
  const areas = data.areas.filter(([k]) => greens[k]).map(([k, ring]) => ({ ...shape(ring, true), color: greens[k] }))
  const lakes = data.lakes.map(([, ring]) => ({ ...shape(ring, true), color: '#7cc0d8' }))
  const roads = data.roads.map(([line, width, dirt]) => ({ ...shape(line), width: max(2.4, width), color: dirt ? '#f3dcb0' : '#fffdf0' }))
  const rails = data.rails.map(([line]) => ({ ...shape(line), width: 2.6, color: '#6b7577' }))
  const houses = data.buildings.map(([, ring]) => ({ ...shape(ring, true), color: '#bf9f8a' }))
  let shown = '', age = Infinity
  // The whole record in the picture, for the first look.
  function whole() {
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const at of record.order) {
      const x = (at % side + .5) * cell - half, z = (Math.floor(at / side) + .5) * cell - half
      left = min(left, x), right = max(right, x), top = min(top, z), bottom = max(bottom, z)
    }
    return { x: (left + right) / 2, z: (top + bottom) / 2, scale: min(w / across, w / (right - left + 90), h / (bottom - top + 90)) }
  }
  // Draws what has changed since the last time, and says whether anything has.
  function draw(s, friends = [], dt = 0, overlay) {
    const replaying = age < replayTime + 1
    age += dt
    const { order } = record, n = age < replayTime ? Math.ceil(order.length * ease(age / replayTime)) : order.length
    const now = [Math.round(2 * s.x), Math.round(2 * s.z), Math.round(24 * s.yaw), n, !!overlay, ...friends.map(p => Math.round(p.x) + ' ' + Math.round(p.z))].join()
    if (!replaying && now === shown) return false
    shown = now
    fog.show(n)
    const view = { x: s.x, z: s.z, scale: w / across }, all = replaying && whole(), near = all ? ease((age - replayTime) / 1) : 1
    if (all) {
      view.scale = all.scale * (view.scale / all.scale) ** near
      view.x = all.x + (s.x - all.x) * near
      view.z = all.z + (s.z - all.z) * near
    }
    const { scale } = view, left = view.x - w / 2 / scale, right = view.x + w / 2 / scale, top = view.z - h / 2 / scale, bottom = view.z + h / 2 / scale
    const within = ({ box }) => box[0] < right && box[2] > left && box[1] < bottom && box[3] > top
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.fillStyle = '#d6e2c2'
    c.fillRect(0, 0, w, h)
    c.setTransform(scale, 0, 0, scale, w / 2 - view.x * scale, h / 2 - view.z * scale)
    c.lineJoin = c.lineCap = 'round'
    for (const list of [areas, lakes]) for (const it of list) if (within(it)) {
      c.fillStyle = it.color
      c.fill(it.path)
    }
    for (const list of [roads, rails]) for (const it of list) if (within(it)) {
      c.strokeStyle = it.color
      c.lineWidth = max(it.width, 1.8 / scale)
      c.stroke(it.path)
    }
    for (const it of houses) if (within(it)) {
      c.fillStyle = it.color
      c.fill(it.path)
    }
    fog.paint(c)
    // A square for every fifty metres.
    c.beginPath()
    for (let x = Math.ceil(left / 50) * 50; x < right; x += 50) c.moveTo(x, top), c.lineTo(x, bottom)
    for (let z = Math.ceil(top / 50) * 50; z < bottom; z += 50) c.moveTo(left, z), c.lineTo(right, z)
    c.strokeStyle = '#8fe0d02e'
    c.lineWidth = 1 / scale
    c.stroke()
    if (age >= replayTime) overlay?.(c, scale, true)
    const place = (x, z) => c.setTransform(1, 0, 0, 1, w / 2 + (x - view.x) * scale, h / 2 + (z - view.z) * scale)
    for (const p of friends) {
      place(p.x, p.z)
      c.beginPath()
      c.arc(0, 0, 7, 0, 2 * PI)
      c.fillStyle = '#ffb547'
      c.fill()
      c.lineWidth = 2.5
      c.strokeStyle = bare
      c.stroke()
    }
    if (age >= replayTime) {
      place(s.x, s.z)
      c.rotate(-s.yaw)
      c.beginPath()
      c.moveTo(0, -15)
      c.lineTo(11, 11)
      c.lineTo(0, 6)
      c.lineTo(-11, 11)
      c.closePath()
      c.fillStyle = '#e2502f'
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#fffef4'
      c.stroke()
    }
    return true
  }
  return { canvas, draw, replay() { age = 0 }, get replaying() { return age < replayTime + 1 } }
}
