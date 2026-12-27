import * as T from 'three'
import { flatDepth, flatStep, furniture } from './flatPlan.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { firstMorning, threadParts } from './partDays.js'
import { partShape } from './partModel.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { inStudy } from './television.js'

// Two brass drawing pins in the wooden lip beside the printer. Local +z
// points out from the books towards the bed. The paper patterns are in mm.
const [edge, start, , end] = furniture.shelves
const across = edge + .006, middle = (start + end) / 2
const [x, z] = stairPoint(halfWidth + across, -flatDepth - middle)
const origin = new T.Vector3(x, stairBay.sill + flatStep * rise + 1.66, z)
const angle = -stairBay.angle - Math.PI / 2
const sag = u => 58 * ((u / 490) ** 2 - 1)
const spots = threadParts.map((id, i) => {
  const u = (i - 1) * 260, y = sag(u)
  const at = new T.Vector3(u, y - 103, 45).multiplyScalar(.001)
    .applyAxisAngle(new T.Vector3(0, 1, 0), angle).add(origin)
  return { id, bit: 1 << i, u, y, at, day: firstMorning(id) }
})
const here = s => story() && s.watch?.day > 0 && inStudy(s)

export function threadTarget(s, walkEye, offBy) {
  if (!here(s) || s.target || s.seat || s.seatMotion || s.ride || s.jump || s.wave || s.swimming ||
      s.onShoulders || s.hold || s.cast || s.binoculars || s.climb) return
  const reach = across - .045 - (stairLocal(s.x, s.z)[0] - halfWidth)
  if (reach <= 0 || reach > 1.9) return
  let best
  const eye = walkEye()
  for (const { id, at, bit, day } of spots) {
    if (s.watch.day < day || s.threadMask & bit) continue
    const distance = Math.hypot(s.x - at.x, eye - at.y, s.z - at.z)
    if (distance > 1.9 || reach < .38 * distance) continue
    const off = offBy(at)
    if (off < Math.min(.14, .016 + Math.atan2(.079, distance)) && (!best || off < best.off))
      best = { kind: 'thread', what: id, at, off }
  }
  return best
}

const red = 0xc92524, brass = 0xd6a150, ink = 0x58737b
const box = (x, y, z, w, h, d, color, a = 0) =>
  part(new T.BoxGeometry(w, h, d).rotateZ(a).translate(x, y, z), color)
const cord = (points, radius, steps) =>
  part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), steps, radius, 6), red)
function line() {
  const points = Array.from({ length: 15 }, (_, i) => {
    const u = (i - 7) * 70
    return [u, sag(u), 0]
  })
  const pieces = [cord(points, 2.6, 28)]
  for (const s of [-1, 1]) {
    const u = s * 490
    pieces.push(
      part(new T.CylinderGeometry(3, 3, 52, 8).rotateX(Math.PI / 2).translate(u, 0, -21), brass),
      part(new T.SphereGeometry(10, 12, 6).scale(1, 1, .45).translate(u, 0, 5), brass),
      cord([[u, 0, 0], [u + s * 5, 4, 0], [u + s * 8, -4, 0], [u + s * 4, -24, 1]], 2.4, 10))
  }
  return merge(pieces)
}

// The eyelet and its frayed tab stay on the line.
function tab() {
  const pieces = [
    box(0, -17, 0, 40, 25, 1.5, 0xead6a3),
    part(new T.RingGeometry(4, 8, 12).translate(0, -14, 1), brass),
    part(new T.CircleGeometry(4, 12).translate(0, -14, 1.2), 0x79432b),
    cord([[0, -14, -2], [-4, -3, -4], [0, 4, 0], [4, -2, 5], [0, -14, 2], [0, -14, -2]], 2, 12),
    box(0, 0, 0, 12, 7, 8, red, -.15),
  ]
  for (let i = -2; i <= 2; i++) pieces.push(box(8 * i, -29, 0, 8.2, 7 + i * 2, 1.5, 0xead6a3, .14 * i))
  return merge(pieces)
}

function stamp(aerial) {
  const pieces = []
  if (aerial) {
    pieces.push(part(new T.CircleGeometry(2.5, 10).translate(-8, 0, 0), ink))
    for (const r of [7, 14, 21]) pieces.push(part(new T.RingGeometry(r - 1, r + 1, 12, 1, -.9, 1.8).translate(-8, 0, 0), ink))
  } else {
    pieces.push(part(new T.RingGeometry(13, 15, 24), ink), box(0, 16, 0, 6, 4, .3, ink),
      box(0, 5, 0, 2, 11, .3, ink), box(3, 1.5, 0, 8, 2, .3, ink, .55))
  }
  return merge(pieces).rotateZ(-.12).translate(0, -132, 46)
}

function packet(id) {
  // A tab already drawn has non-enumerable attributes after hush().
  // Only merge fresh shapes when a new packet arrives.
  const pieces = [tab(), stamp(id === 'ferrit')]
  function fold(color, ...corners) {
    const g = new T.BufferGeometry(), points = []
    for (let i = 2; i < corners.length; i++) points.push(...corners[0], ...corners[i - 1], ...corners[i])
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.computeVertexNormals()
    pieces.push(part(g, color))
  }
  // The mouth dips into a V, exposing the component above the fold.
  fold(0xd5ad73, [-76, -39, -28], [-18, -21, 0], [18, -21, 0], [76, -39, -28])
  fold(0xc59966, [-76, -39, -28], [76, -39, -28], [76, -176, -28], [-76, -176, -28])
  for (const s of [-1, 1]) {
    const u = s * 76
    fold(0xbe8c55, [u, -39, -28], [u, -63, 45], [u, -176, 45], [u, -176, -28])
    fold(s < 0 ? 0xf7ddad : 0xe9c58e, [u, -63, 45], [0, -95, 45], [0, -176, 45], [u, -176, 45])
  }
  fold(0xf4d9a3, [-76, -176, 45.5], [0, -97, 45.5], [76, -176, 45.5])
  fold(0xc29258, [-76, -176, -28], [-76, -176, 45], [76, -176, 45], [76, -176, -28])
  for (let i = -4; i <= 4; i++) pieces.push(box(i * 16, -168, 46, 8, 9, .3, i % 2 ? ink : 0xac4b3d, -.45))
  const [lean, y] = id === 'ferrit' ? [-.23, -92] : id === 'tranzistor' ? [.19, -82] : [.05, -88]
  const sample = partShape(id).clone().scale(1000, 1000, 1000).rotateZ(lean).translate(0, y, 10)
  sample.computeBoundingBox()
  const bottom = sample.boundingBox.min.y + 1
  pieces.push(box(0, (bottom - 176) / 2, 8, 150, 176 + bottom, 70, 0xb99259), sample)
  return merge(pieces)
}

export function threadLineView(scene, reduced = false) {
  let root, stub
  const packets = []
  return (s, time = 0) => {
    if (!here(s)) {
      if (root) root.visible = false
      return
    }
    if (!root) {
      root = new T.Mesh(line(), plain())
      root.scale.setScalar(.001)
      root.position.copy(origin)
      root.rotation.y = angle
      scene.add(root)
    }
    root.visible = true
    for (const [i, { id, bit, u, y, day }] of spots.entries()) {
      let slot = packets[i]
      if (s.watch.day < day) {
        if (slot) slot.mesh.visible = false
        continue
      }
      if (!slot) {
        const mesh = new T.Mesh(stub ??= tab(), plain())
        mesh.position.set(u, y, 0)
        root.add(mesh)
        slot = packets[i] = { mesh }
      }
      slot.mesh.visible = true
      slot.mesh.geometry = s.threadMask & bit ? stub : slot.paper ??= packet(id)
      slot.mesh.rotation.z = (i - 1) * .048 + (reduced ? 0 : .019 * Math.sin(time * 1.7 + i * 1.6))
    }
  }
}
