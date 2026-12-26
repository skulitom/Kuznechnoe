import * as T from 'three'
import { powered } from './powerCut.js'
import { driveGap, driveGate, driveOpen } from './substationPlan.js'
import { doorBlocks, sheets } from './shopKit.js'
import { tools } from './sheet.js'

// One little enamel diagram for the switches and the gate. Redraw only
// when one of the lamps changes, including a switch thrown by a friend.
function diagram(surface) {
  let paint
  const map = surface(360, 180, g => { paint = tools(g) })
  const { rect, disc, line, shape } = paint
  const ink = '#25423f', rim = '#86ae99', paper = '#f1e7ca', lit = '#ffc747', green = '#84ffbe'
  let last
  function update(s) {
    const a = !!s.dutyCorridorOpen, b = !!s.dutyRoomsOpen, moon = s.timeOfDay === 'night', cut = !powered(s)
    const state = +a + 2 * b + 4 * moon + 8 * cut
    if (state === last) return
    last = state
    rect(0, 0, 360, 180, ink)
    rect(4, 4, 352, 172, rim)
    rect(8, 8, 344, 164, ink)
    for (const x of [16, 344]) for (const y of [16, 164]) disc(x, y, 4, rim)
    const colour = on => on ? lit : paper
    // Three parallel branches, with both bulbs in series on the last.
    line(rim, 5, [90, 49], [102, 49], [115, 81], [225, 81])
    line(rim, 5, [184, 49], [202, 49], [215, 81])
    line(rim, 5, [184, 125], [202, 125], [215, 81])
    disc(61, 49, 26, colour(moon))
    disc(74, 40, 22, ink)
    shape(colour(cut), [162, 23], [136, 53], [152, 53], [144, 72], [171, 42], [156, 42])
    line('#e4795b', 5, [131, 27], [175, 69])
    for (const [x, on] of [[61, a], [154, b]]) {
      disc(x, 121, 20, colour(on))
      rect(x - 10, 137, 20, 7, colour(on))
      rect(x - 8, 148, 16, 5, colour(on))
      line(ink, 3, [x - 5, 139], [x - 9, 119], [x + 9, 119], [x + 5, 139])
      if (on) for (const side of [-1, 1]) {
        line(lit, 4, [x + side * 19, 102], [x + side * 23, 98])
        line(lit, 4, [x + side * 25, 121], [x + side * 29, 121])
      }
    }
    line(paper, 6, [98, 122], [117, 122])
    line(paper, 6, [107, 112], [107, 132])
    const open = driveOpen(s), signal = open ? green : paper
    for (const side of [-1, 1]) {
      const edge = 282 + side * (open ? 20 : 2)
      rect(282 + side * 48 - 5, 40, 10, 100, signal)
      for (let i = 0; i < (open ? 3 : 5); i++) rect(edge + side * 9 * i - 2, 50, 4, 80, signal)
      for (const y of [60, 116]) rect(edge, y, side * (open ? 28 : 46), 5, signal)
      rect(282 + side * 4, 70, side * 36, 38, ink)
      line(signal, 6, [282 + side * 7, 89], [282 + side * 33, 89])
      line(signal, 6, [282 + side * 23, 79], [282 + side * 33, 89], [282 + side * 23, 99])
    }
    map.needsUpdate = true
  }
  update({})
  return { map, update }
}

export function serviceGate({ scene, frame, Batch, H, surface }) {
  const { x, z, half, angle, travel } = driveGate, level = H(x, z)
  const { box } = frame(x, level, z, angle), root = new T.Group()
  root.position.set(x, level, z)
  root.rotation.y = -angle
  scene.add(root)
  const steel = 0x344342, sage = 0x50635d, edge = 0x73877d, plates = []
  for (const side of [-1, 1]) {
    const u = side * (half + travel) / 2
    box(side * (half - .026), 1.04, 0, .052, 2.63, .38, steel)
    for (const face of [-1, 1]) {
      box(u, 1.02, face * .15, half - travel, 2.44, .052, sage)
      for (const y of [.19, 1.93, 2.21]) box(u, y, face * .18, half - travel, .06, .04, steel)
      for (let i = -2; i <= 2; i++) box(u, .55 + i * .062, face * .18, .64, .035, .04, edge)
      plates.push([u, 1.43, face * .18, .83, .415, face < 0 ? Math.PI : 0])
    }
    box(u, 2.29, 0, half - travel + .08, .1, .47, edge)
  }
  const signals = diagram(surface)
  const pilot = new T.MeshBasicMaterial({ map: signals.map })
  pilot.userData.cabin = true
  root.add(sheets(plates, pilot))
  // The two leaves on each side ride on separate tracks. At full travel
  // they nest together inside the fixed casing, entirely clear of the road.
  const { parts, block } = doorBlocks(Batch), width = travel / 2 + .022
  block(0, 1.145, 0, width, 2.034, .046, sage)
  for (const face of [-1, 1]) {
    for (let i = -3; i <= 3; i++) block(i * .13, 1.145, face * .027, .034, 2.034, .014, edge)
    for (const y of [.25, 2.04]) block(0, y, face * .037, width, .088, .014, steel)
    for (const u of [-1, 1]) block(u * (width / 2 - .026), 1.145, face * .036, .047, 2.034, .015, steel)
  }
  const leaf = parts.finish(root, null, {}, true)
  leaf.material.userData.streetObjects = true
  const panels = [leaf, ...Array.from({ length: 3 }, () => leaf.clone())]
  root.add(...panels.slice(1))
  function update(s) {
    const gap = driveGap(s)
    panels.forEach((panel, i) => {
      const u = i % 2 ? .75 * travel + gap / 2 : .25 * travel + gap
      panel.position.set((i < 2 ? -1 : 1) * (u + .012), 0, i % 2 ? -.058 : .058)
    })
    signals.update(s)
  }
  update({})
  return { update, pilot }
}
