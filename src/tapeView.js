import * as T from 'three'
import { casesAt, cassettes, deckAt, deskTop, playing, swapping } from './tapePlan.js'

// The cassette player on the desk by the cacti, seen from the room. `u` runs to the right along its
// front. The door swings out for a new cassette, and the reels go round while it plays.
const [X, D] = deckAt, Y = deskTop, half = Math.PI / 2
const black = 0x26272b, dark = 0x17181b, silver = 0xb4b7b8, chrome = 0xd6d9da
const at = u => X - u, front = D + 0.036
const uv = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024]
const cards = i => uv(706 + 106 * i, 264, 96, 60), label = uv(706, 412, 146, 86), marks = uv(706, 374, 236, 26), badge = uv(706, 336, 236, 28), mesh = uv(862, 412, 86, 86)
const window = { u: 0.064, y: Y + 0.086, w: 0.112, h: 0.072 }, keys = 6

function drawBody(kit, map) {
  const { box, cylinder, rod, tube, label: print } = kit
  box(X, Y + 0.0835, D, 0.3, 0.155, 0.07, black)
  for (const s of [-1, 1]) for (const v of [-0.022, 0.022]) cylinder(X + 0.13 * s, Y + 0.003, D + v, 0.008, 0.006, dark)
  // A brushed front with a dark edge all round.
  box(X, Y + 0.0835, front, 0.288, 0.143, 0.004, silver)
  box(X, Y + 0.0265, front + 0.0022, 0.288, 0.0022, 0.0022, chrome)
  // The loudspeaker behind its mesh.
  const u = at(-0.081)
  cylinder(u, Y + 0.09, front + 0.0025, 0.0585, 0.005, dark, half)
  print(map, u, Y + 0.09, front + 0.0056, 0.078, 0.078, 0, 1, mesh)
  for (const [r, w] of [[0.0565, 0.0028], [0.0415, 0.0012]]) tube(Array.from({ length: 33 }, (_, i) => { const a = i / 16 * Math.PI; return [u + r * Math.cos(a), Y + 0.09 + r * Math.sin(a), front + 0.0058] }), w, chrome, { segments: 6 })
  // Its name, a wheel for the volume, and the little hole of the microphone.
  print(map, at(0.064), Y + 0.0375, front + 0.0026, 0.1, 0.0118, 0, 1, badge)
  cylinder(at(0.128), Y + 0.018, front + 0.003, 0.0062, 0.009, dark, half)
  cylinder(at(0.128), Y + 0.018, front + 0.008, 0.0044, 0.002, chrome, half)
  cylinder(at(0.1), Y + 0.017, front + 0.0022, 0.0022, 0.002, dark, half)
  // The well for the cassette, and a row of keys on top with their marks below.
  box(at(window.u), window.y, front + 0.0014, window.w + 0.01, window.h + 0.01, 0.003, dark)
  print(map, at(window.u), Y + 0.1435, front + 0.0026, 0.118, 0.0115, 0, 1, marks)
  // The handle lies back on its two pivots.
  tube([[at(-0.146), Y + 0.13, D - 0.004], [at(-0.147), Y + 0.172, D - 0.018], [at(-0.128), Y + 0.187, D - 0.024], [at(0.128), Y + 0.187, D - 0.024], [at(0.147), Y + 0.172, D - 0.018], [at(0.146), Y + 0.13, D - 0.004]], 0.0052, dark, { segments: 9 })
  for (const s of [-1, 1]) cylinder(at(0.1515 * s), Y + 0.13, D - 0.004, 0.009, 0.006, chrome, 0, half)
  // Two cassettes on top of each other and one beside, each in its box.
  for (const [i, dx, up, turn] of [[0, 0.055, 0, 0.09], [1, 0.052, 1, -0.12], [2, -0.07, 0, 0.2]]) {
    const x = casesAt[0] + dx, y = Y + 0.0085 + 0.0172 * up, d = casesAt[1] + (up ? 0.003 : 0), c = Math.cos(turn), s = Math.sin(turn)
    box(x, y, d, 0.108, 0.0162, 0.069, 0x2a2b2f, turn)
    const corner = (a, b) => [x + a * c - b * s, y + 0.0085, d + a * s + b * c]
    // Read from the near side of the desk, where x runs to the left.
    kit.panel(map, [corner(0.0525, 0.033), corner(-0.0525, 0.033), corner(-0.0525, -0.033), corner(0.0525, -0.033)], cards(i))
  }
  rod(at(-0.12), Y + 0.004, D - 0.035, 0.05, -0.002, -0.03, 0.0022, dark)
}
function drawKey({ box }, i, pressed) {
  box(at(window.u - 0.049 + 0.0196 * i), Y + (pressed ? 0.1625 : 0.1665), D + 0.016, 0.0176, 0.011, 0.024, i ? chrome : 0xb23a30)
}
function drawDoor({ panel, tube }, glass) {
  const { u, y, w, h } = window, a = w / 2 + 0.003, b = h / 2 + 0.003, d = front + 0.0075, ring = [[-a, -b], [a, -b], [a, b], [-a, b], [-a, -b]]
  for (let i = 0; i < 4; i++) tube([ring[i], ring[i + 1]].map(([p, q]) => [at(u + p), y + q, d]), 0.0034, black, { segments: 6 })
  panel(glass, [[at(u - a), y - b, d], [at(u + a), y - b, d], [at(u + a), y + b, d], [at(u - a), y + b, d]])
}
function drawCassette({ box, label: print }, map, tape) {
  const { u, y } = window
  box(at(u), y, front + 0.0042, 0.1, 0.063, 0.0035, 0x3a3b40)
  print(map, at(u), y, front + 0.0061, 0.1, 0.063, 0, 1, label, cassettes[tape].color)
}
// The hub of a reel: six teeth inside a white ring.
function drawReel({ cylinder, box }, u) {
  const x = at(window.u + u), y = window.y + 0.004, d = front + 0.0064
  cylinder(x, y, d, 0.0078, 0.0008, 0xf2efe6, half)
  cylinder(x, y, d + 0.0006, 0.0056, 0.0008, dark, half)
  for (let i = 0; i < 3; i++) box(x, y, d + 0.0012, 0.0108, 0.0016, 0.0008, 0xf2efe6, 0, i * Math.PI / 3)
}

export function tapeDeck(root, map, make) {
  function piece(paint, foot = [0, 0, 0]) {
    const moving = new T.Group(), inner = new T.Group(), kit = make(inner)
    paint(kit)
    kit.finish()
    inner.position.set(-foot[0], -foot[1], -foot[2])
    moving.position.set(...foot)
    moving.add(inner)
    return moving
  }
  const glass = new T.MeshBasicMaterial({ color: 0x9fb0b6, transparent: true, opacity: 0.16, depthWrite: false })
  const hinge = [at(window.u), window.y - window.h / 2 - 0.004, -front]
  const door = piece(kit => drawDoor(kit, glass), hinge)
  const reels = [-0.0215, 0.0215].map(u => piece(kit => drawReel(kit, u), [at(window.u + u), window.y + 0.004, -front]))
  const up = piece(kit => drawKey(kit, 1, false)), down = piece(kit => drawKey(kit, 1, true))
  const rest = piece(kit => { drawBody(kit, map); for (let i = 0; i < keys; i++) if (i !== 1) drawKey(kit, i, false) })
  const lamp = piece(({ lathe }) => lathe(at(0.082), Y + 0.017, D + 0.0395, [[0, 0.0022], [0.0022, 0.0014], [0.0026, 0]], 0xff3a22, { segments: 10, key: 'spark' }))
  const inside = []
  root.add(rest, up, down, door, lamp, ...reels)
  let turn = 0, shown = 0
  return (deck, time) => {
    const runs = playing(deck), open = deck.swap > 0 ? Math.sin(Math.PI * Math.min(1, (swapping - deck.swap) / swapping)) : 0
    // The old cassette is still in there until the door is wide open.
    const tape = deck.swap > swapping / 2 ? (deck.tape + cassettes.length - 1) % cassettes.length : deck.tape
    inside.forEach((c, i) => { if (c) c.visible = i === tape })
    if (!inside[tape]) root.add(inside[tape] = piece(kit => drawCassette(kit, map, tape)))
    door.rotation.x = 0.62 * open
    up.visible = !deck.on
    down.visible = lamp.visible = deck.on
    if (runs) turn += Math.min(0.1, Math.max(0, time - shown))
    shown = time
    reels.forEach((reel, i) => { reel.rotation.z = -turn * (i ? 1.9 : 2.7) })
  }
}
