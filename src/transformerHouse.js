import { Color } from 'three'
import { paving } from './paving.js'
import { gableRoof } from './yardRoofs.js'
import { shedDoor } from './yardDoors.js'

// The map gives the brick footprint, one level and reference number.
// The shallow gable, colours and positions of the openings are estimates.
export const transformerId = 147173540
// Two more brick service booths of the same size and one level stand behind Yubileynaya 1
// and south of 8B. No street view shows them, so they take the same shape, without a number.
const southOf8B = 147173541
export const serviceBooths = new Set([transformerId, 183583309, southOf8B])

export function transformerHouses(buildings, tools) {
  const booths = buildings.filter(([id]) => serviceBooths.has(id))
  if (!booths.length) return
  const signs = new tools.Batch()
  for (const [id, ring] of booths) booth(ring, id, signs, tools)
  signs.finish(tools.scene, labels(tools.surface), { alphaTest: 0.5 })
}

function booth(ring, id, signs, { garageBatches, H, frame, rod, solid, apron }) {
  const { stone, cover } = garageBatches
  const numbered = id === transformerId, yard = numbered || id === southOf8B
  const grades = ring.map(([x, z]) => H(x, z))
  const base = Math.max(...grades) + 0.16
  const bottom = Math.min(...grades) - base - 0.3
  const eave = 3.47, rise = 0.94
  const brick = 0xe2dbcf, trim = 0x514a40, steel = id === southOf8B ? 0x646f5e : 0x586765
  const ends = []

  // Seven folded blades in a pressed frame. The blade angle and the
  // downpipe offsets are estimates. All sizes use the same section.
  function vent({ local, box }, u, y, width, depth) {
    const edge = width / 2 - .018
    box(u, y, depth, width, .44, .06, 0x252828)
    for (const s of [-1, 1]) box(u + s * edge, y, depth + .048, .036, .452, .084, steel)
    box(u, y + .215, depth + .05, width + .026, .035, .112, 0x72817b)
    for (let i = -3; i <= 3; i++) {
      const at = (s, h, d) => local(u + s * edge, y + i * .058 + h, depth + d)
      const l = at(-1, -.016, .089), r = at(1, -.016, .089)
      solid.face([l, r, at(1, .027, .029), at(-1, .027, .029)], 0x788883)
      solid.face([l, at(-1, -.028, .089), at(1, -.028, .089), r], steel)
    }
  }
  function plaque({ local, box }, u, v, z, number) {
    const a = number ? 0.32 : 0.136
    const b = number ? 0.108 : 0.136
    const p = (x, y) => local(u + x, v + y, z)
    if (yard) {
      // The enamel plate sits on brick above the doors, on steel below.
      const back = number ? 0 : .08, depth = z - back
      box(u, v, back + depth / 2 - .004, 2 * a + .046, 2 * b + .036, depth, number ? trim : 0xc9c3b0)
      for (const s of [-1, 1]) box(u + s * (a + .009), v, z - .002, .015, .015, .012, 0x625543)
    }
    signs.face([p(-a, -b), p(a, -b), p(a, b), p(-a, b)], 0xffffff, number
      ? [0, 0, 1, 0, 1, 0.333, 0, 0.333]
      : [0, 0.34, 0.66, 0.34, 0.66, 1, 0, 1])
  }

  // Estimates for the two booths in the yards on either side of Yubileynaya 4.
  function doorFittings({ local, box }, width, pair) {
    // A folded zinc cap sheds rain clear of the concrete lintel. Close the
    // ends where the slope meets the darker, turned-down front edge.
    const cap = (s, d, h) => local(s * (width / 2 + .22), h, d)
    const back = s => cap(s, 0, 2.64), lip = s => cap(s, .32, 2.548)
    solid.face([back(-1), lip(-1), lip(1), back(1)], 0x96968a)
    for (const s of [-1, 1]) {
      solid.face([back(s), lip(s), cap(s, 0, 2.548)], 0x67685e, null, [0, 1, 2])
    }
    box(0, 2.531, .314, width + .45, .048, .025, 0x514f49)

    // The overlap strip runs behind the hasp. A bent pull on each leaf
    // clears both the padlock below it and the enamel warning above.
    if (pair) box(0, 1.17, .085, .063, 2.27, .018, 0x404b49)
    for (const x of pair ? [-.149, .149] : [width / 2 - .157]) {
      for (const y of [1.018, 1.218]) box(x, y, .117, .032, .031, .082, trim)
      box(x, 1.118, .158, .031, .23, .03, 0x766e61)
    }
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
      if (yard && i === 0) {
        // Low air intakes opposite the two gate bays, above splash height.
        for (const u of [-1.44, 1.44]) {
          vent(face, u, .74, .85, .029)
          box(u, .488, .079, .986, .061, .178, 0x99958a)
        }
      }
    } else {
      // Fascia and rainwater pipe sit proud of the wall.
      box(0, eave - 0.079, 0.105, w + 0.4, 0.158, 0.21, trim)
      rod(local(a - 0.23, eave - 0.031, 0.25), local(b + 0.23, eave - 0.031, 0.25), 0.064, 0x746f67)
      const u = b - 0.23
      const spout = local(u, 0, .317), out = H(spout.x, spout.z) - base + .171
      const joint = local(u, out + .132, .106)
      rod(joint, local(u, eave - .19, .106), .053, 0x8f887b)
      rod(local(u, eave - .19, .106), local(u, eave - .058, .25), .054, 0x807c71)
      rod(joint, local(u, out, .317), .052, 0x8f887b)
      for (const h of [.54, 2.79]) {
        box(u, h, .065, .172, .042, .127, trim)
        rod(local(u, h - .022, .106), local(u, h + .022, .106), .063, trim)
      }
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
      if (yard) doorFittings(door, width, pair)
      for (const v of pair ? [-0.48, 0.48] : [0]) vent(door, v, 0.45, 0.68, 0.108)
      plaque(door, pair ? 0.41 : 0, 1.47, 0.095, false)
      box(u, 2.524, 0.058, width + 0.49, 0.164, 0.124, 0xbcb7ac)
      // On the lowest corner of the yard the old fixed-depth block hung
      // above its apron. Sink the footing to the same grade as the plinth.
      box(u, (bottom - .052) / 2, .133, width + .135, -.052 - bottom, .287, 0x84796b)
      box(u, -.027, .141, width + .19, .054, .31, 0xb0a797)

      // Concrete landings follow the southward fall into the gravel bay.
      const slab = (s, t) => {
        const v = door.local((s - 0.5) * (width + 0.38), 0, t * 1.54 + 0.04)
        return [v.x, v.z, s * (pair ? 1 : 0.5), t * 0.5]
      }
      paving(apron, [slab(0, 0), slab(1, 0), slab(1, 1), slab(0, 1)], 0.068, new Color(0xb0aaa1), H)
    }
    if (numbered) plaque(face, 0, 2.876, 0.03, true)
  }

  const [east, west] = ends
  const width = ([x, z], [X, Z]) => Math.hypot(X - x, Z - z)
  const half = (width(ring[0], ring[1]) + width(ring[2], ring[3])) / 4
  gableRoof({ cover, solid, rod }, west, east, { half, reach: half + 0.29, rise, over: 0.23, tint: 0x716961, trim, ridge: 0x827971 })
}

function labels(surface) {
  return surface(384, 384, (c) => {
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
}

