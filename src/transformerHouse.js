import { Color } from 'three'
import { paving } from './paving.js'
import { shedDoor } from './yardDoors.js'

// The map gives the brick footprint, one level and reference number.
// The shallow gable, colours and positions of the openings are estimates.
export const transformerId = 147173540

export function transformerHouse(ring, { garageBatches, H, frame, rod, solid, scene, Batch, surface, apron }) {
  const { stone, cover } = garageBatches
  const grades = ring.map(([x, z]) => H(x, z))
  const base = Math.max(...grades) + 0.16
  const bottom = Math.min(...grades) - base - 0.3
  const eave = 3.47, rise = 0.94
  const brick = 0xe2dbcf, trim = 0x514a40, steel = 0x586765
  const signs = new Batch()
  const ends = []

  function vent({ box }, u, y, width, depth) {
    box(u, y, depth, width, 0.44, 0.046, 0x252828)
    for (let i = -3; i <= 3; i++)
      box(u, y + i * 0.058, depth + 0.034, width - 0.048, 0.034, 0.042, steel)
  }
  function plaque({ local }, u, v, z, number) {
    const a = number ? 0.32 : 0.136
    const b = number ? 0.108 : 0.136
    const p = (x, y) => local(u + x, v + y, z)
    signs.face([p(-a, -b), p(a, -b), p(a, b), p(-a, b)], 0xffffff, number
      ? [0, 0, 1, 0, 1, 0.333, 0, 0.333]
      : [0, 0.34, 0.66, 0.34, 0.66, 1, 0, 1])
  }

  // Follow the mapped ring so positive depth faces out. The gables continue the
  // same brick courses and meet the roof at the midpoint of each end.
  for (const [i, [x, z]] of ring.entries()) {
    const [X, Z] = ring[(i + 1) % ring.length]
    const angle = Math.atan2(Z - z, X - x)
    const w = Math.hypot(X - x, Z - z)
    const face = frame((x + X) / 2, base, (z + Z) / 2, angle)
    const { local, box } = face
    const a = -w / 2, b = w / 2
    const p = (u, y) => local(u, y, 0)
    solid.face([p(a, bottom), p(b, bottom), p(b, 0), p(a, 0)], 0x81796e)
    const wall = [p(a, 0), p(b, 0), p(b, eave), p(a, eave)]
    const indices = [0, 1, 2, 0, 2, 3]
    if (i % 2 === 0) {
      const peak = p(0, eave + rise)
      wall.push(peak)
      indices.push(3, 2, 4)
      ends.push(peak)
      vent(face, 0, eave + 0.07, 0.81, 0.029)
    } else {
      // Fascia and rainwater pipe sit proud of the wall.
      box(0, eave - 0.079, 0.105, w + 0.4, 0.158, 0.21, trim)
      rod(local(a - 0.23, eave - 0.031, 0.25), local(b + 0.23, eave - 0.031, 0.25), 0.064, 0x746f67)
      const u = b - 0.23
      rod(local(u, 0.07, 0.106), local(u, eave - 0.12, 0.106), 0.053, 0x8f887b)
      rod(local(u, eave - 0.12, 0.106), local(u, eave, 0.25), 0.054, 0x807c71)
      for (const h of [0.54, 2.79]) box(u, h, 0.09, 0.135, 0.039, 0.167, trim)
      vent(face, -1.45, 2.84, 1.03, 0.031)
      vent(face, 1.45, 2.84, 1.03, 0.031)
    }
    const uv = [0, 0, w / 4.68, 0, w / 4.68, eave / 3.35, 0, eave / 3.35]
    if (wall.length === 5) uv.push(w / 9.36, (eave + rise) / 3.35)
    stone.face(wall, brick, uv, indices)
    if (i !== 2 && i !== 3) continue
    // The west end faces the short spur. The south wall faces the drive.
    const pair = i === 2
    for (const u of pair ? [-1.44, 1.44] : [0]) {
      const t = p(u, 0)
      const door = frame(t.x, base, t.z, angle)
      const width = pair ? 2.02 : 1.21
      shedDoor(door, garageBatches, width, 2.33, steel, i)
      for (const v of pair ? [-0.48, 0.48] : [0]) vent(door, v, 0.45, 0.68, 0.108)
      plaque(door, pair ? 0.41 : 0, 1.47, 0.095, false)
      box(u, 2.524, 0.058, width + 0.49, 0.164, 0.124, 0xbcb7ac)
      box(u, -0.082, 0.141, width + 0.19, 0.16, 0.31, 0x999184)

      // Concrete landings follow the southward fall into the gravel bay.
      const slab = (s, t) => {
        const v = door.local((s - 0.5) * (width + 0.38), 0, t * 1.54 + 0.04)
        return [v.x, v.z, s * (pair ? 1 : 0.5), t * 0.5]
      }
      paving(apron, [slab(0, 0), slab(1, 0), slab(1, 1), slab(0, 1)], 0.068, new Color(0xb0aaa1), H)
    }
    plaque(face, 0, 2.876, 0.03, true)
  }

  const [east, west] = ends
  const axis = east.clone().sub(west).normalize()
  // Allow for slightly different gable widths and seat the corrugations
  // on a dark soffit so the upper brick course cannot poke through.
  const ridgeA = west.clone().addScaledVector(axis, -0.23)
  const ridgeB = east.clone().addScaledVector(axis, 0.23)
  ridgeA.y += 0.043
  ridgeB.y += 0.043
  for (const sign of [-1, 1]) {
    const lip = ridgeA.clone()
    lip.x -= axis.z * 3.31 * sign
    lip.z += axis.x * 3.31 * sign
    lip.y -= rise * 3.31 / 3.02
    const farLip = lip.clone().sub(ridgeA).add(ridgeB)
    const underside = [ridgeA, ridgeB, farLip, lip].map(v => {
      const p = v.clone()
      p.y -= 0.031
      return p
    })
    solid.face(underside, trim)
    cover(ridgeA, ridgeB, lip, 0x716961)
    for (const start of [ridgeA, ridgeB]) {
      const end = lip.clone().sub(ridgeA).add(start)
      rod(start, end, 0.052, trim)
    }
  }
  rod(ridgeA, ridgeB, 0.079, 0x827971)

  const labels = surface(384, 384, (c) => {
    c.fillStyle = '#292721'
    c.fillRect(0, 256, 384, 128)
    c.fillStyle = '#eee9d8'
    c.fillRect(7, 263, 370, 114)
    c.fillStyle = '#292721'
    c.font = 'bold 84px Arial'
    c.textAlign = 'center'
    c.fillText('ТП-69', 192, 348)
    c.beginPath()
    c.moveTo(126, 24)
    c.lineTo(239, 225)
    c.lineTo(13, 225)
    c.closePath()
    c.lineWidth = 17
    c.lineJoin = 'round'
    c.strokeStyle = '#22201b'
    c.fillStyle = '#efbe29'
    c.fill()
    c.stroke()
    c.fillStyle = '#221e18'
    c.fill(new Path2D('M128 74H157L121 130L154 118L119 201L95 178L112 183L126 143L91 154Z'))
  })
  signs.finish(scene, labels, { alphaTest: 0.5 })
}

