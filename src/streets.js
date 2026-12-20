import { club, clubPoint, hallSign, planCoordinates, opening, speedSign, cornerSign } from './plazas.js'
import { walks } from './retailPlan.js'
import { warnings } from './schoolLane.js'
import * as T from 'three'
import { railPoint, datum, deck, bearing, nameBoards } from './stationPlan.js'
import { paving } from './paving.js'

// Small street-level details visible around Yubileynaya and Novostroyek.
export function streetDetails({ scene, H, frame, rod, cable, surface, roads, roadLookup, solid, tops }) {
  const makeSign = (width, height, draw) =>
    new T.MeshBasicMaterial({
      map: surface(width, height, draw),
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.25,
    })
  const pedestrian = makeSign(144, 144, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 144, 144)
    c.fillStyle = '#1547a2'
    c.fillRect(4, 4, 136, 136)
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(72, 12)
    c.lineTo(12, 124)
    c.lineTo(132, 124)
    c.fill()
    c.strokeStyle = '#1e292f'
    c.lineWidth = 6
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(87, 76)
    c.lineTo(77, 67)
    c.lineTo(65, 62)
    c.lineTo(60, 75)
    c.lineTo(49, 81)
    c.moveTo(74, 66)
    c.lineTo(68, 86)
    c.lineTo(83, 106)
    c.moveTo(68, 86)
    c.lineTo(54, 106)
    c.stroke()
    c.fillStyle = '#1c2528'
    c.beginPath()
    c.arc(76, 52, 7, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 5; j++) c.fillRect(32 + 17 * j, 111, 11, 5)
  })
  const station = makeSign(1024, 240, (c) => {
    c.fillStyle = '#dfddd2'
    c.fillRect(0, 12, 1024, 216)
    c.fillStyle = '#171715'
    c.font = 'bold 206px Arial'
    c.textAlign = 'center'
    c.fillText('КУЗНЕЧНОЕ', 512, 192, 993)
  })
  const danger = makeSign(384, 476, (c) => {
    c.fillStyle = '#1b5085'
    c.fillRect(0, 0, 384, 476)
    c.fillStyle = '#b4dce4'
    c.fillRect(9, 9, 366, 327)
    c.textAlign = 'center'
    c.font = 'bold 34px Arial'
    c.fillStyle = '#193a54'
    c.fillText('НЕ СТОЙТЕ', 192, 56)
    c.fillText('У КРАЯ', 192, 95)
    c.fillText('ПЛАТФОРМЫ', 192, 133)
    c.fillStyle = '#294461'
    c.fillRect(134, 164, 126, 121)
    c.fillRect(39, 293, 308, 14)
    c.fillStyle = '#e36649'
    c.fillRect(134, 239, 126, 33)
    c.fillStyle = '#f2f0d1'
    for (const x of [144, 204]) c.fillRect(x, 178, 46, 44)
    c.fillStyle = 'white'
    c.fillText('ОПАСНО ДЛЯ', 192, 394)
    c.fillText('ЖИЗНИ!', 192, 440)
  })
  function sign(pos, angle, w, h, mat) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat)
    m.position.copy(pos)
    m.rotation.y = angle
    scene.add(m)
  }
  // School warning boards and the advance warning for the raised
  // crossing. The second pair also has right-pointing direction plates.
  const schoolWarning = (bump) =>
    makeSign(192, 192, (c) => {
      if (!bump) {
        c.fillStyle = '#d5e431'
        c.fillRect(0, 0, 192, 192)
      }
      c.lineJoin = c.lineCap = 'round'
      c.beginPath()
      c.moveTo(96, 16)
      c.lineTo(12, 163)
      c.lineTo(180, 163)
      c.closePath()
      c.fillStyle = '#f2f1e9'
      c.fill()
      c.strokeStyle = '#f4f3eb'
      c.lineWidth = 17
      c.stroke()
      c.strokeStyle = '#b92927'
      c.lineWidth = 12
      c.stroke()
      c.strokeStyle = c.fillStyle = '#292a2c'
      if (bump) {
        c.beginPath()
        c.moveTo(42, 142)
        c.lineTo(56, 142)
        c.bezierCurveTo(72, 140, 72, 116, 96, 116)
        c.bezierCurveTo(120, 116, 120, 140, 136, 142)
        c.lineTo(150, 142)
        c.lineTo(150, 148)
        c.lineTo(42, 148)
        c.fill()
      } else
        for (const [x, y, k] of [
          [100, 75, 1],
          [79, 99, 0.69],
        ]) {
          c.save()
          c.translate(x, y)
          c.scale(k, k)
          c.beginPath()
          c.arc(-7, 0, 6.7, 0, Math.PI * 2)
          c.fill()
          c.lineWidth = 8
          c.beginPath()
          c.moveTo(-20, 21)
          c.lineTo(1, 11)
          c.lineTo(18, 16)
          c.lineTo(23, 25)
          c.moveTo(0, 13)
          c.lineTo(8, 34)
          c.lineTo(28, 46)
          c.lineTo(39, 45)
          c.moveTo(8, 34)
          c.lineTo(-6, 43)
          c.lineTo(-8, 63)
          c.stroke()
          c.restore()
        }
    })
  const arrow = makeSign(216, 70, (c) => {
    c.fillStyle = '#f1efe6'
    c.fillRect(0, 0, 216, 70)
    c.fillStyle = '#232225'
    c.fillRect(28, 28, 121, 13)
    c.beginPath()
    c.moveTo(130, 11)
    c.lineTo(194, 35)
    c.lineTo(130, 58)
    c.fill()
  })
  const children = schoolWarning(false)
  const [wx, wz] = clubPoint(...hallSign)
  const warning = frame(wx, H(wx, wz), wz, 0.366)
  rod(warning.local(0, -0.14, 0), warning.local(0.14, 3.07, 0), 0.04, 0x868680)
  sign(warning.local(0.115, 2.653, 0.056), -0.366, 0.944, 0.944, children)
  for (const [i, [x, z]] of warnings.entries()) {
    const { local, box } = frame(x, H(x, z), z, 0.37)
    box(0, i ? 2.1 : 1.47, 0, 0.065, i ? 4.34 : 3.2, 0.065, 0x898581)
    sign(local(0, 2.691, 0.077), -0.37, 0.93, 0.93, children)
    if (i) {
      sign(local(0, 4.056, 0.077), -0.37, 0.936, 0.936, schoolWarning(true))
      for (const y of [2.04, 3.351]) sign(local(0, y, 0.077), -0.37, 0.933, 0.298, arrow)
    }
  }
  for (const u of nameBoards) {
    const [x, z] = railPoint(u, -2.45)
    const { box, local } = frame(x, datum + deck, z, bearing)
    const white = 0xdad9cd
    for (const i of [-1.17, 1.17]) rod(local(i, -0.17, 0), local(i, 2.11, 0), 0.05, white)
    for (const side of [-1, 1]) {
      box(0, 2.38 + side * 0.454, 0, 3.69, 0.058, 0.098, white)
      box(1.812 * side, 2.38, 0, 0.066, 0.889, 0.098, white)
      sign(local(0, 2.38, side * 0.039), side > 0 ? -bearing : Math.PI - bearing, 3.57, 0.827, station)
    }
    for (let i = -5; i <= 5; i++) box(i * 0.317, 2.38, 0, 0.027, 0.898, 0.053, white)
    tops.face(
      [
        local(-1.85, 2.872, -0.083),
        local(-1.85, 2.872, 0.083),
        local(1.85, 2.872, 0.083),
        local(1.85, 2.872, -0.083),
      ],
      white,
    )
    const shift = u < 20 ? 4.64 : -13
    rod(local(shift, 0, 0), local(shift, 2.25, 0), 0.028, 0x78736c)
    for (const d of [-1, 1])
      sign(local(shift + d * 0.032, 1.951, 0), (d * Math.PI) / 2 - bearing, 0.52, 0.655, danger)
  }
  const [main, width] = roads.find(([, , , name]) => name === 'Юбилейная улица')
  // Individual kerbstones follow the grade at BOTH ends, including the
  // long descent from the square. Keep the gaps at every intersecting path.
  const kerb = (x, z, angle, offset, len) => {
    const { local } = frame(x, 0, z, angle)
    const count = Math.ceil(len / 1.2)
    for (const side of [-1, 1]) {
      const at = (u) => local(u, 0, offset * side)
      const edge = (u) => {
        const p = at(u),
          top = H(p.x, p.z) + 0.203
        return [
          [-0.12, -0.31],
          [-0.12, -0.025],
          [-0.095, 0],
          [0.108, 0],
          [0.108, -0.31],
        ].map(([d, h]) => local(u, top + h, (offset + d) * side))
      }
      for (let j = 0; j < count; j++) {
        const p = at(((j + 0.5) * len) / count)
        if (side === 1 && x > 1453 && z > -86) continue
        const [u, w] = planCoordinates(club, p.x, p.z)
        if (w < 49 && u > opening[0] - 0.36 && u < opening[1] + 0.36) continue
        if (roadLookup.blocked(p.x, p.z, main, 1.1)) continue
        if (p.x > 1281 && p.x < 1322 && walks.some((path) => path.contains(p.x, p.z, 0.38))) continue
        const a = edge((j * len) / count + 0.006),
          b = edge(((j + 1) * len) / count - 0.006)
        const colours = [0x958f83, 0xc8c4b7, j % 5 ? 0xbab6a8 : 0xb1afa5, 0x958f83]
        for (let k = 0; k < 4; k++) solid.face([a[k], b[k], b[k + 1], a[k + 1]], colours[k])
        for (const end of [a, b]) solid.face([end[0], end[1], end[3], end[4]], 0x726d61)
      }
    }
  }
  for (let i = 1; i < main.length; i++) {
    const [x, z] = main[i - 1],
      [u, v] = main[i]
    if (u < 981.4) continue // Wider, unmarked turning bay at the bathhouse.
    kerb(x, z, Math.atan2(v - z, u - x), width / 2 + 0.14, Math.hypot(v - z, u - x))
  }
  // At Gagarina, the zebra runs across the side street. The 40 board
  // faces west along the approach, between the two limewashed trees.
  const speed = makeSign(144, 144, (c) => {
    c.beginPath()
    c.arc(72, 72, 64, 0, 2 * Math.PI)
    c.fillStyle = '#f7f5ef'
    c.fill()
    c.lineWidth = 10
    c.strokeStyle = '#c72c22'
    c.stroke()
    c.fillStyle = '#222328'
    c.font = 'bold 73px Arial'
    c.textAlign = 'center'
    c.fillText('40', 72, 98)
  })
  const fluorescent = makeSign(16, 16, (c) => {
    c.fillStyle = '#deeb3a'
    c.fillRect(0, 0, 16, 16)
  })
  for (const p of [speedSign, cornerSign]) {
    const [x, z] = clubPoint(...p),
      y = H(x, z),
      round = p === speedSign
    const angle = -club.angle + (round ? Math.PI / 2 : 0)
    rod(new T.Vector3(x, y - 0.15, z), new T.Vector3(x, y + 3.18, z), 0.041, 0x888a83)
    const face = (d) => new T.Vector3(x + d * Math.sin(angle), y + 2.88, z + d * Math.cos(angle))
    if (!round) {
      sign(face(0.05), angle, 1.08, 1.08, fluorescent)
      sign(face(0.042), angle + Math.PI, 0.85, 0.85, pedestrian)
    }
    sign(face(0.065), angle, 0.85, 0.85, round ? speed : pedestrian)
  }
  for (let i = 0; i < 7; i++) {
    const u = 35.43 + i * 0.81
    const quad = [
      [u, 39.3],
      [u, 42.45],
      [u + 0.368, 42.45],
      [u + 0.368, 39.3],
    ]
    paving(
      solid,
      quad.map((q) => [...clubPoint(...q), 0, 0]),
      0.113,
      new T.Color(0xa7a297),
      H,
    )
  }
  for (const [x, z] of [
    [1148, -157],
    [1280.3, -106.33],
    [1038, -198],
  ]) {
    const { box, local } = frame(x, H(x, z), z, 0.356)
    for (const side of [-1, 1]) {
      box(-side * 3, 1.39, side * 3.59, 0.094, 2.83, 0.094, 0x77756b)
      const direction = side > 0 ? 1.215 : 1.215 + Math.PI
      if (x === 1148) {
        sign(local(-side * 3, 3.21, side * 3.59), direction, 1.1, 1.1, fluorescent)
        sign(local(-side * 3.02, 3.21, side * 3.59), direction + Math.PI, 0.88, 0.88, pedestrian)
      }
      sign(local(-side * 2.98, 3.21, side * 3.59), direction, 0.88, 0.88, pedestrian)
    }
    for (let j = -2.5; j <= 2.51; j += 0.81) {
      const points = [
        [-1.8, -0.195],
        [-1.8, 0.195],
        [1.8, 0.195],
        [1.8, -0.195],
      ].map(([u, v]) => {
        const p = local(u, 0, j + v)
        return [p.x, p.z, 0, 0]
      })
      paving(solid, points, 0.112, new T.Color(0xe5e0cf), H)
    }
  }
  // Narrow modular speed cushion on the approach to No. 5.
  const hump = frame(1205.18, 0, -134.86, 0.365)
  const humpPoint = (u, v, h) => {
    const p = hump.local(u, 0, v)
    p.y = H(p.x, p.z) + 0.111 + h
    return p
  }
  for (let j = 0; j < 42; j++) {
    const a = j * 0.126 - 2.646,
      b = a + 0.122
    for (const side of [-1, 1]) {
      const point = (v, t) => humpPoint(side * t * 0.216, v, 0.052 * (1 - t * t))
      for (let k = 0; k < 3; k++)
        solid.face(
          [point(a, k / 3), point(b, k / 3), point(b, (k + 1) / 3), point(a, (k + 1) / 3)],
          j % 2 && k < 2 ? 0xe1bd5b : 0x413f3a,
        )
    }
  }
  const bump = makeSign(128, 128, (c) => {
    c.fillStyle = '#faf7e8'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#164b9b'
    c.fillRect(4, 4, 120, 120)
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(64, 12)
    c.lineTo(118, 111)
    c.lineTo(10, 111)
    c.fill()
    c.fillStyle = '#202129'
    c.beginPath()
    c.ellipse(64, 97, 39, 17, 0, Math.PI, Math.PI * 2)
    c.fill()
  })
  const base = humpPoint(1.14, 3.57, -0.18)
  const tip = base.clone()
  tip.y += 2.94
  rod(base, tip, 0.038, 0x757475)
  const plate = tip.clone()
  plate.x -= 0.064
  plate.z -= 0.024
  sign(plate, -1.936, 0.85, 0.85, bump)
  // Catenary frames across the parallel sidings and platform tracks.
  for (let i = 1; i <= 10; i++) {
    // Bring the support beyond the island tip, clear of the walking line.
    const [x, z] = i < 5 ? [584 + i * 30, 830 + i * 42.5] : railPoint(19.92 + (i - 6) * 52, 21.94)
    const { box, local } = frame(x, i < 5 ? H(x, z) : datum, z, bearing)
    for (const side of [-16, 24]) box(0, 5, side, 0.246, 12, 0.246, 0x96948c)
    for (let h of [8.8, 10]) box(0, h, 4, 0.158, 0.092, 40.8, 0x595955)
    for (let j = -16; j < 24; j += 2) {
      rod(local(0, 8.8, j), local(0, 10, j + 1), 0.058, 0x646463)
      rod(local(0, 10, j + 1), local(0, 8.8, j + 2), 0.058, 0x646463)
    }
    if (i >= 5) {
      const metal = 0x48463e
      rod(local(0, 7.84, -16), local(0, 7.44, -20.57), 0.036, metal)
      rod(local(0, 7.86, -18.05), local(0, 9.05, -19.93), 0.046, metal)
      rod(local(0, 6.11, -16), local(0, 7.86, -18.05), 0.05, metal)
      box(0, 10.61, -16.71, 0.087, 0.087, 2.154, metal)
      for (let d = -17.67; d < -16.11; d += 0.392) box(0, 10.77, d, 0.08, 0.258, 0.093, metal)
      for (let j = -16; j < 24; j += 2) {
        rod(local(0, 8.8, j), local(0, 10, j), 0.025, metal)
        rod(local(0, 8.8, j + 1), local(0, 10, j + 1), 0.025, metal)
      }
      for (let w of [-18.17, -11.95, -6.24, -0.83, 4.57, 9.95, 15.4, 20.81]) {
        const a = local(0, 7.92, w)
        rod(local(0, 8.812, w + 0.54), a, 0.03, metal)
        for (let h of [7.927, 8.016, 8.113]) box(0, h, w, 0.136, 0.066, 0.138, metal)
        if (i !== 10)
          for (let j = 0; j < 8; j++) {
            const line = (t) => local(52 * t, 7.835 - 2.874 * t * (1 - t), w)
            cable(line(j / 8), line((j + 1) / 8), metal)
            cable(line(j / 8), local(j * 6.5, 6.796, w), metal)
            cable(local(j * 6.5, 6.796, w), local((j + 1) * 6.5, 6.796, w), metal)
          }
      }
      continue
    }
    for (let j = -13; j < 24; j += 5.4) {
      box(0, 7.89, j, 0.12, 1.85, 0.12, 0x514e4a)
      if (i < 10) cable(local(0, 7, j), local(52, 7, j))
    }
  }
}
