import * as T from 'three'
import { powerEntry, powerPoint, powerAngle } from './substationPlan.js'
import { paving } from './paving.js'
import { doorPaint } from './streetPaint.js'

export function powerGate({ scene, frame, rod, H, gravel, surface }) {
  const { width, height, angle, left, right } = powerEntry
  const h = width / 2
  const [x, z] = powerPoint(0, 0)
  const y = H(x, z) + 0.065
  const { box, local } = frame(x, y, z, angle)
  const dark = 0x364744, steel = 0x83958d, edge = 0xb2b7a9
  // Corrugations continue below the grade on the downhill end.
  for (const [a, b] of [[left, -h], [h, right]]) {
    const size = b - a, mid = (a + b) / 2
    box(mid, 1.05, 0, size, 3.6, 0.102, 0x637973)
    const ribs = Math.round(size / 0.159)
    for (let i = 0; i < ribs; i++)
      box(a + (i + 0.5) * size / ribs, 1.05, 0.065, 0.058, 3.58, 0.048, i % 7 ? steel : 0x778980)
    for (const level of [0.35, 2.48])
      box(mid, level, -0.09, size, 0.092, 0.091, dark)
  }
  for (const u of [left, -3.46, -h - 0.065, h + 0.065, right - 0.04]) {
    box(u, 1.06, 0, 0.137, 3.72, 0.225, dark)
    box(u, 2.931, 0, 0.175, 0.05, 0.255, edge)
  }
  box((right + left) / 2, 2.85, 0, right - left, 0.102, 0.219, dark)
  box(0, 2.59, 0, width, 0.53, 0.134, 0x526760)
  box(0, -0.093, 0, width, 0.192, 0.227, steel)
  box(0, height + 0.048, 0, width, 0.081, 0.2, dark)
  box(0, 2.57, 0.19, 1.99, 0.076, 0.63, steel)
  box(0, 2.54, 0.502, 2.03, 0.085, 0.066, dark)
  box(0, 2.456, 0.21, 0.55, 0.085, 0.16, 0xeae3bd)
  for (const u of [-0.78, 0.78]) rod(local(u, 2.32, 0.08), local(u, 2.54, 0.42), 0.026, dark)

  // A hooded intercom outside and an exit push button inside.
  const panelX = powerEntry.buttonX
  box(panelX, 1.37, 0.126, 0.31, 0.52, 0.097, 0x24322e)
  box(panelX, 1.37, 0.182, 0.274, 0.484, 0.028, 0xb9b8a9)
  box(panelX, 1.645, 0.198, 0.359, 0.046, 0.257, dark)
  for (let i = 0; i < 5; i++) box(panelX, 1.43 + i * 0.023, 0.199, 0.182, 0.011, 0.01, 0x232a27)
  box(panelX, 1.275, -0.107, 0.176, 0.224, 0.103, 0xb8b9ad)
  for (const side of [1, -1]) {
    const d = side > 0 ? 0.195 : -0.158
    const p = t => local(panelX, 1.275, d + side * t)
    rod(p(0), p(0.027), 0.069, 0x262e2d)
    rod(p(0.025), p(0.044), 0.05, side > 0 ? 0xefbd48 : 0x57a773)
  }
  const intercom = surface(192, 56, c => {
    c.fillStyle = '#27332f'
    c.fillRect(0, 0, 192, 56)
    c.fillStyle = '#f2eedb'
    c.font = 'bold 42px Arial'
    c.textAlign = 'center'
    c.fillText('ВЫЗОВ', 96, 43)
  })
  const label = new T.Mesh(new T.PlaneGeometry(0.214, 0.062), new T.MeshLambertMaterial({ map: intercom }))
  label.position.copy(local(panelX, 1.383, 0.2))
  label.rotation.y = -angle
  scene.add(label)
  const lamp = new T.Mesh(new T.BoxGeometry(0.074, 0.024, 0.014), new T.MeshBasicMaterial())
  lamp.position.copy(local(panelX, 1.564, 0.2))
  lamp.rotation.y = -angle
  scene.add(lamp)

  const door = new T.Group()
  door.position.copy(local(h, 0, 0))
  scene.add(door)
  const leaf = new T.Mesh(new T.BoxGeometry(width, height, 0.083), new T.MeshLambertMaterial({ color: 0x50655c }))
  leaf.position.set(-h, height / 2, 0)
  leaf.receiveShadow = true
  door.add(leaf)
  const front = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshLambertMaterial({ map: doorPaint(surface) }))
  front.position.set(-h, height / 2, 0.044)
  front.receiveShadow = true
  door.add(front)
  const fittings = []
  function fitting(x, y, z, w, h, d) {
    fittings.push(new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z))
  }
  for (const side of [1, -1]) {
    for (const level of [0.9, 1.23]) fitting(0.16 - width, level, 0.09 * side, 0.049, 0.056, 0.11)
    fitting(0.16 - width, 1.065, 0.15 * side, 0.047, 0.381, 0.048)
  }
  for (const level of [0.13, 0.73, 2.17]) fitting(-h, level, -0.067, width - 0.085, 0.057, 0.058)
  for (const u of [0.062 - width, -0.062]) fitting(u, height / 2, -0.066, 0.06, height, 0.05)
  const exitSign = surface(336, 106, c => {
    c.fillStyle = '#eeeadd'
    c.fillRect(0, 0, 336, 106)
    c.fillStyle = '#146647'
    c.fillRect(6, 6, 324, 94)
    c.fillStyle = '#fffdf1'
    c.font = 'bold 76px Arial'
    c.textAlign = 'center'
    c.fillText('ВЫХОД', 168, 78)
  })
  const exit = new T.Mesh(new T.PlaneGeometry(0.54, 0.17), new T.MeshLambertMaterial({ map: exitSign }))
  exit.rotation.y = Math.PI
  exit.position.set(-h, 1.61, -0.045)
  door.add(exit)
  for (const level of [0.26, 1.2, 2.05]) fitting(0, level, 0.047, 0.07, 0.164, 0.088)
  const hardware = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ color: 0x283230 }), fittings.length)
  fittings.forEach((matrix, i) => hardware.setMatrixAt(i, matrix))
  door.add(hardware)
  const pad = [[-1.32, -1.8, 0, 0], [1.32, -1.8, 1, 0], [1.32, 3.55, 1, 2], [-1.32, 3.55, 0, 2]]
  paving(gravel, pad.map(([u, w, a, b]) => [...powerPoint(u, w), a, b]), 0.074, new T.Color(0xb1ada0), H)
  return state => {
    door.rotation.y = -angle + powerAngle(state)
    lamp.material.color.setHex(state.powerOpen ? 0x65ff87 : 0xff9138)
  }
}
