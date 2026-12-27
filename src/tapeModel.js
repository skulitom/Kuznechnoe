import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { merge, part } from './foodParts.js'
import { late } from './liquid.js'
import { fitIds } from './fitPlan.js'
import { signalAngle, signalColor } from './receiverSignal.js'
import { plain } from './foodParts.js'
import { partShape } from './partModel.js'
import { cassettes, playing, side, swapping } from './tapePlan.js'
import { badge, blank, digit, faces, lamp as power, marks, mesh as grille, mic, paintTapes, panel, rear, reverse, sheet, volume } from './tapePrint.js'

// The cassette player and its cassettes. The player stands on the origin with its front to +Z. All
// of those that are built, on the desk, in a hand or at a friend's side, show the one that there is.
const { PI, min, max, cos, sin } = Math
const smooth = T.MathUtils.smoothstep
export const deckSize = [0.3, 0.155, 0.07], barAt = [0, 0.187, -0.02], tapeSize = [0.1, 0.0638, 0.0088]
const black = 0x26272b, dark = 0x17181b, silver = 0xb4b7b8, chrome = 0xd6d9da
const front = 0.036, slot = { x: 0.064, y: 0.086, w: 0.112, h: 0.072 }, keys = 6
// The little door turns about its lower edge.
export const hinge = [slot.x, slot.y - slot.h / 2 - 0.004, front], wide = 0.55

// Where the parts go: between the two clips on top, clear of the hand on the handle.
export const places = {
  ferrit: [[-0.078, 0.1705, 0.012], [0, 0, PI / 2]], katushka: [[-0.088, 0.2085, 0.012], [0, 0, 0.6]], dinamik: [[-0.092, 0.2105, 0.0305], [0, 0, 2.2]],
}
export function partOn(id) {
  const one = new T.Mesh(partShape(id), plain()), [at, turn] = places[id]
  one.position.set(...at)
  one.rotation.set(...turn)
  return one
}
const eyeAt = [-0.0072, 0.118], brass = 0xc59b46

let paint, glassPaint
function printed() {
  if (paint) return paint
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = sheet
  paintTapes(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return paint = new T.MeshLambertMaterial({ userData: late, map, vertexColors: true })
}
const glass = () => glassPaint ??= new T.MeshLambertMaterial({ userData: late, color: 0x9fb0b6, transparent: true, opacity: 0.2, depthWrite: false })

// Plain parts lie on a white patch of the sheet, so that everything is one mesh.
const u0 = (blank[0] + blank[2] / 2) / sheet[0], v0 = 1 - (blank[1] + blank[3] / 2) / sheet[1]
const white = g => {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0, v0)
  return g
}
const solid = (geo, color) => part(geo, color, white)
const box = (x, y, z, w, h, d, color) => solid(new T.BoxGeometry(w, h, d).translate(x, y, z), color)
const soft = (x, y, z, w, h, d, r, color, cuts = 1) => solid(new RoundedBoxGeometry(w, h, d, cuts, r).translate(x, y, z), color)
const disc = (x, y, z, r, d, color, sides = 20) => solid(new T.CylinderGeometry(r, r, d, sides).rotateX(PI / 2).translate(x, y, z), color)
const pipe = (points, r, color, bends = 24, sides = 7, closed = false) => solid(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', 0.2), bends, r, sides, closed), color)
const print = (geo, [x, y, w, h], color = 0xffffff) => part(geo, color, g => {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / sheet[0], 1 - (y + (1 - uv.getY(i)) * h) / sheet[1])
  return g
})
const sign = (x, y, z, w, h, at) => print(new T.PlaneGeometry(w, h).translate(x, y, z), at)

function cassette(i) {
  const [w, h, d] = tapeSize, { shell } = cassettes[i]
  const face = side => {
    const g = new T.PlaneGeometry(w - 0.0016, h - 0.0016).translate(0, 0, d / 2 + 0.0002)
    return print(side < 0 ? g.rotateY(PI) : g, faces(i))
  }
  // Project the same face over the raised shoulder so its screw and
  // locating holes stay visible on both halves of the shell.
  const lip = new T.BoxGeometry(1, 1, d + 0.0026), { position, normal, uv } = lip.attributes
  for (let k = 0; k < position.count; k++) {
    const high = position.getY(k) > 0, y = high ? -0.0173 : -0.0315, x = position.getX(k) * (high ? 0.059 : 0.068)
    position.setXY(k, x, y)
    if (normal.getZ(k)) uv.setXY(k, 0.5 + normal.getZ(k) * x / (w - 0.0016), max(0.005, 0.5 + y / (h - 0.0016)))
    else uv.setXY(k, 0.025, 0.3)
  }
  lip.computeVertexNormals()
  const list = [soft(0, 0, 0, w, h, d, 0.0016, shell), print(lip, faces(i)), face(1), face(-1),
    sign(-0.0376, -0.0003, 0.0048, 0.009, 0.0095, reverse).rotateY(PI),
    box(0, -h / 2 + 0.0002, 0, 0.064, 0.0012, 0.004, 0x523224),
    box(0, h / 2 - 0.0003, 0, 0.097, 0.0007, 0.00035, dark)]
  for (const s of [-1, 1]) {
    list.push(box(s * 0.037, h / 2 - 0.0003, 0, 0.008, 0.0007, 0.004, dark))
    list.push(box(s * 0.0498, 0, 0, 0.00045, 0.06, 0.0004, dark))
    for (const x of [0.011, 0.024]) list.push(box(x * s, -0.0318, 0, 0.003, 0.00095, 0.008, shell))
  }
  return merge(list)
}
const cut = []
// One cassette about its middle, with its first side to +Z.
export const cassetteModel = i => new T.Mesh(cut[i] ??= cassette(i), printed())

// The three counter drums share their six vertices per digit with the
// front panel. Only this little run of UVs changes as the drums advance.
let counter
function count(seconds) {
  const n = Math.floor(seconds), rolling = smooth(seconds - n, 0.82, 1)
  if (counter.reading === n + rolling) return
  counter.reading = n + rolling
  const { uv, start, stride } = counter
  for (const [j, step] of [100, 10, 1].entries()) {
    const at = Math.floor(n / step) % 10 + (n % step === step - 1 ? rolling : 0)
    for (let i = stride * j + 1; i < stride * (j + 1); i += 2) uv.array[i] = start[i] - at * digit[3] / sheet[1]
  }
  uv.clearUpdateRanges()
  uv.addUpdateRange(0, start.length)
  uv.needsUpdate = true
}

function body() {
  const [w, h, d] = deckSize
  const list = [-1, 0, 1].map(i => sign(-0.02 + 0.009 * i, 0.142, front + 0.004, 0.008, 0.011, digit))
  list.push(soft(0, 0.0835, 0.00075, w, h, d - 0.0015, 0.009, black, 2))
  for (const s of [-1, 1]) for (const v of [-0.022, 0.022]) list.push(solid(new T.CylinderGeometry(0.008, 0.008, 0.008, 12).translate(0.12 * s, 0.004, v), dark))
  // A brushed front with a dark edge all round.
  list.push(box(0, 0.0835, front - 0.0005, 0.286, 0.141, 0.004, silver),
    sign(0, 0.0835, front + 0.0017, 0.286, 0.141, panel),
    box(0, 0.0265, front + 0.0018, 0.286, 0.0022, 0.0022, chrome),
    box(-0.02, 0.142, front + 0.0025, 0.032, 0.016, 0.0024, dark),
    box(-0.04, 0.142, front + 0.003, 0.005, 0.009, 0.005, black))
  // A recessed battery hatch, vents and the maker's plate on the reverse.
  list.push(box(0.018, 0.05, -0.0325, 0.199, 0.061, 0.003, dark),
    box(0.018, 0.05, -0.033, 0.194, 0.056, 0.0028, 0x313236),
    print(new T.PlaneGeometry(0.078, 0.042).rotateY(PI).translate(0.063, 0.116, -0.0339), rear))
  for (let i = 0; i < 11; i++) list.push(box(-0.081, 0.096 + i * 0.0047, -0.0334, 0.096, 0.0024, 0.0012, 0x0b0c0e))
  for (let i = 0; i < 4; i++) list.push(box(0.018, 0.057 + i * 0.0034, -0.0344, 0.033, 0.0017, 0.0012, dark))
  // The loudspeaker behind its mesh.
  const u = -0.081, v = 0.09, ring = r => Array.from({ length: 24 }, (_, i) => [u + r * cos(i * PI / 12), v + r * sin(i * PI / 12), front + 0.0045])
  list.push(disc(u, v, front + 0.0022, 0.0585, 0.004, dark, 32), print(new T.CircleGeometry(0.0555, 32).translate(u, v, front + 0.0046), grille), pipe(ring(0.0565), 0.0026, chrome, 48, 6, true))
  // Its name, a wheel for the volume, and the little hole of the microphone.
  list.push(sign(0.052, 0.0365, front + 0.002, 0.1, 0.0118, badge),
    sign(0.119, 0.0365, front + 0.002, 0.031, 0.007, volume),
    sign(0.0685, 0.018, front + 0.002, 0.014, 0.006, power),
    sign(0.0925, 0.018, front + 0.002, 0.013, 0.006, mic),
    disc(0.128, 0.018, front + 0.003, 0.008, 0.009, dark),
    disc(0.128, 0.018, front + 0.008, 0.0062, 0.002, chrome),
    solid(new T.BoxGeometry(0.0011, 0.0044, 0.0007).rotateZ(-0.5).translate(0.1295, 0.0207, front + 0.009), dark),
    disc(0.104, 0.018, front + 0.0018, 0.0031, 0.002, silver, 12),
    disc(0.104, 0.018, front + 0.0025, 0.0022, 0.002, dark, 12))
  // The well for the cassette, with a row of keys on top and their marks below.
  list.push(box(slot.x, slot.y, front + 0.0002, slot.w + 0.008, slot.h + 0.008, 0.004, dark),
    box(slot.x, 0.1435, front + 0.002, 0.12, 0.014, 0.001, 0x5d6061),
    sign(slot.x, 0.1435, front + 0.0027, 0.118, 0.0115, marks),
    box(slot.x, 0.161, 0.016, 0.122, 0.003, 0.031, dark))
  for (const s of [-1, 1]) list.push(disc(slot.x + s * 0.02075, slot.y - 0.0011, front + 0.003, 0.004, 0.003, 0x4e504f, 12))
  for (let i = 0; i < keys; i++) if (i !== 1) list.push(key(i))
  // Two spring clips on top, for something that is not there.
  for (const u of [-0.122, -0.034]) for (const s of [-1, 1]) list.push(box(u, 0.1622, 0.012, 0.007, 0.0014, 0.018, brass), solid(new T.BoxGeometry(0.007, 0.0115, 0.0012).rotateX(-0.16 * s).translate(u, 0.1672, 0.012 + 0.0082 * s), brass))
  // A round eye that has gone out.
  list.push(disc(eyeAt[0], eyeAt[1], front + 0.0022, 0.0092, 0.004, chrome), disc(eyeAt[0], eyeAt[1], front + 0.0036, 0.0076, 0.002, 0x10201a))
  // The handle stands up on its two pivots.
  const [, y, z] = barAt
  list.push(pipe([[-0.1465, 0.13, -0.004], [-0.1475, 0.17, z + 0.004], [-0.13, y, z], [-0.05, y, z], [0.05, y, z], [0.13, y, z], [0.1475, 0.17, z + 0.004], [0.1465, 0.13, -0.004]], 0.0056, dark, 40, 8))
  for (const s of [-1, 1]) list.push(solid(new T.CylinderGeometry(0.009, 0.009, 0.006, 16).rotateZ(PI / 2).translate(0.1515 * s, 0.13, -0.004), chrome))
  const result = merge(list), uv = result.attributes.uv, stride = list[0].attributes.uv.array.length
  counter = { uv, stride, start: uv.array.slice(0, 3 * stride) }
  return result
}
function key(i) {
  const x = slot.x - 0.049 + 0.0196 * i
  const list = [soft(x, 0.1625, 0.016, 0.0176, 0.012, 0.024, 0.0015, i ? chrome : 0xb23a30)]
  for (let j = 0; j < 4; j++) list.push(box(x, 0.1685, 0.015 + j * 0.0028, 0.013, 0.0008, 0.0011, i ? 0x9ea1a0 : 0x83291d))
  return merge(list)
}
function frame() {
  const { w, h } = slot, a = w / 2 + 0.003, b = h / 2 + 0.003, y = h / 2 + 0.004
  const list = []
  for (const s of [-1, 1]) {
    list.push(box(0, y + s * b, 0.0072, 2 * a + 0.007, 0.007, 0.006, black),
      box(s * a, y, 0.0072, 0.007, 2 * b, 0.006, black),
      box(0, y + s * (b - 0.0027), 0.009, w, 0.0017, 0.0028, silver),
      box(s * (a - 0.0027), y, 0.009, 0.0017, h, 0.0028, silver),
      solid(new T.CylinderGeometry(0.0033, 0.0033, 0.021, 12).rotateZ(PI / 2).translate(s * 0.042, 0.001, 0.006), dark))
  }
  return merge(list)
}
// Six inward-facing teeth engage the spindle. Leave the centre dark.
function hub() {
  const ivory = 0xe5dfcd
  const list = [disc(0, 0, 0, 0.0056, 0.001, ivory), disc(0, 0, 0.0006, 0.0039, 0.0006, dark)]
  for (let i = 0; i < 6; i++) {
    list.push(solid(new T.BoxGeometry(0.0018, 0.0011, 0.0008).translate(0.0035, 0, 0.0009).rotateZ(i * PI / 3), ivory))
  }
  list.push(box(0.0048, 0, 0.00065, 0.001, 0.0009, 0.0004, 0x8c7356))
  return merge(list)
}

// How far the door is open, what is behind it and whether the key is down, at this moment.
export function innards(deck) {
  const t = deck.swap > 0 ? swapping - deck.swap : Infinity
  return { open: t === Infinity ? 0 : smooth(t, 0.38, 0.62) * (1 - smooth(t, 1.9, 2.1)), inside: t < 0.8 ? deck.old ?? deck.tape : t < 1.6 ? null : deck.tape, down: deck.on && t > 2.58, travel: deck.on ? smooth(t, 2.5, 2.58) : 0, runs: playing(deck),
    fit: deck.fit ?? null, ...(deck.air?.line && deck.shimmer != null && { shimmer: deck.shimmer }),
    eye: deck.air ? 0.12 + 0.88 * Math.sqrt(max(...Object.values(deck.air))) : 0 }
}

// Both faces use the same material. During reception only the rim picks up
// the changing colours, leaving the centre green and the pulse legible.
function lens(film) {
  const shape = new T.CircleGeometry(.0068, 24)
  const colors = new Float32Array(shape.attributes.position.count * 3).fill(1)
  if (film) {
    signalColor(0).toArray(colors)
    for (let i = 0; i <= 24; i++) signalColor(i / 24).toArray(colors, 3 * (i + 1))
  }
  return shape.setAttribute('color', new T.BufferAttribute(colors, 3))
}

let shapes
const built = new Set()
export function deckModel(shadows = false) {
  shapes ??= { body: body(), key: key(1), door: frame(), hub: hub(), pane: new T.PlaneGeometry(slot.w + 0.004, slot.h + 0.004).translate(0, slot.h / 2 + 0.004, 0.0082), lamp: new T.SphereGeometry(0.0026, 8, 6), eye: lens(false), film: lens(true) }
  const group = new T.Group(), mesh = (geo, material = printed()) => new T.Mesh(geo, material)
  const door = new T.Group(), press = mesh(shapes.key), lamp = mesh(shapes.lamp, new T.MeshBasicMaterial({ userData: late, color: 0x5a1712 }))
  const reels = [-1, 1].map(s => {
    const reel = mesh(shapes.hub)
    reel.position.set(0.02076 * s, slot.h / 2 + 0.00286, 0.0061)
    return reel
  })
  door.position.set(...hinge)
  door.add(mesh(shapes.door), mesh(shapes.pane, glass()), ...reels)
  lamp.position.set(0.082, 0.018, front + 0.002)
  const eye = mesh(shapes.eye, new T.MeshBasicMaterial({ userData: late, vertexColors: true }))
  eye.position.set(...eyeAt, front + 0.0049)
  group.add(mesh(shapes.body), press, door, lamp, eye)
  const inside = [], fitted = {}
  function show({ open, inside: tape, down, travel = down ? 1 : 0, fit, eye: glow, shimmer }) {
    // In the hands a part may still be on its way.
    const part = fitIds[deck.waits ? null : fit]
    if (part && !fitted[part]) {
      group.add(fitted[part] = partOn(part))
      fitted[part].castShadow = fitted[part].receiveShadow = shadows
    }
    for (const id in fitted) fitted[id].visible = id === part
    // The more there is in the air, the wider it opens.
    eye.visible = glow > 0
    eye.scale.setScalar(0.45 + 0.55 * glow)
    if (shimmer !== undefined) {
      eye.geometry = shapes.film
      eye.rotation.z = signalAngle(shimmer)
      eye.material.color.setRGB(1, 1, 1)
    } else {
      eye.geometry = shapes.eye
      eye.rotation.z = 0
      eye.material.color.setRGB(0.08 + 0.25 * glow, 0.3 + 0.7 * glow, 0.16 + 0.34 * glow)
    }
    door.rotation.x = wide * open
    press.position.y = -0.0042 * travel
    lamp.material.color.setHex(down ? 0xff4a2c : 0x5a1712)
    if (tape !== null && !inside[tape]) {
      const one = inside[tape] = cassetteModel(tape)
      one.position.set(0, slot.h / 2 + 0.004, 0.0012)
      one.castShadow = one.receiveShadow = shadows
      door.add(one)
    }
    inside.forEach((one, i) => { one.visible = i === tape })
    reels.forEach((reel, i) => {
      reel.visible = tape !== null
      reel.rotation.z = angles[i]
    })
  }
  const deck = { group, show, waits: false }
  built.add(deck)
  show(latest)
  return deck
}
// All of them follow the one of this walk.
const angles = [0, 0]
let latest = { open: 0, inside: 0, down: false, runs: false, fit: null, eye: 0 }, shownAt = 0
export function syncDecks(deck, time) {
  if (!built.size) return
  latest = innards(deck)
  const seconds = deck.at ?? 0
  count(seconds)
  if (latest.runs) {
    // Tape runs left to right at 47.6 mm/s. The fuller reel turns more slowly.
    const length = 47.6 * min(0.1, max(0, time - shownAt)), progress = min(1, max(0, seconds / side))
    for (let i = 0; i < 2; i++) {
      const radius = Math.sqrt(11 ** 2 + (23 ** 2 - 11 ** 2) * (i ? progress : 1 - progress))
      angles[i] += length / radius
    }
  }
  shownAt = time
  for (const one of built) one.show(latest)
}

// As things in a hand. The player hangs from its handle, across the palm.
export function deckInHand() {
  const { group } = deckModel()
  return { group, hold: ['bar'], lips: new T.Vector3(), show() {},
    cord() {
      const hung = new T.Group()
      group.position.set(-barAt[1], 0, -barAt[2])
      group.rotation.z = -PI / 2
      hung.add(group)
      return hung
    } }
}
export function tapeInHand(i) {
  const group = new T.Group(), tape = cassetteModel(i)
  // The hand has it by its right edge.
  tape.position.set(0.034 - tapeSize[0] / 2, -0.012, 0)
  group.add(tape)
  return { group, hold: ['edge'], lips: new T.Vector3(), show() {} }
}
