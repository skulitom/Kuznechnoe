import * as T from 'three'
import { checkout, gate, gateOpening, scanPhase } from './marketPlan.js'
import { classics as goods } from './classicRange.js'

const steel = 0xa8aca9,
  chrome = 0xdadfdc,
  edge = 0x646867,
  dark = 0x24262c,
  red = 0xe43832
const dots = [0xf7f5e6, 0x83bd36, 0x179760]

// Two short leaves share an opening. Keep them folded back against the
// guide rails until the visitor clears the full sweep, in either direction.
export function entranceGate(parent, batch, surface) {
  const plate = surface(512, 256, (c) => {
    c.fillStyle = '#f4f6f1'
    c.fillRect(0, 0, 512, 256)
    const enamel = c.createLinearGradient(0, 0, 0, 256)
    enamel.addColorStop(0, '#36a970')
    enamel.addColorStop(0.34, '#19814a')
    enamel.addColorStop(1, '#0f643e')
    c.fillStyle = enamel
    c.fillRect(9, 9, 494, 238)
    for (const x of [24, 488]) for (const y of [24, 232]) {
      c.fillStyle = '#114637'
      c.beginPath()
      c.arc(x, y + 2, 7, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#c9cfce'
      c.beginPath()
      c.arc(x, y, 6, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#535553'
      c.fillRect(x - 4, y - 1, 8, 2)
    }
    c.fillStyle = 'white'
    c.font = 'bold 96px Arial'
    c.fillText('ВХОД', 34, 163)
    c.fill(new Path2D('M 339 185 L 339 119 L 301 119 L 386 46 L 471 119 L 433 119 L 433 185Z'))
  })
  const parts = batch(parent)
  const pivot = []
  for (const s of [-1, 1]) {
    const z = s > 0 ? gate.near : gate.far
    const g = new T.Group()
    g.position.set(gate.x, 0, -z)
    parent.add(g)
    pivot.push([g, s])
    for (const x of [gate.x, gate.x + 0.84]) {
      parts.cylinder(x, 0.2, z, 0.087, 0.068, edge)
      parts.cylinder(x, 0.236, z, 0.085, 0.009, chrome)
      parts.cylinder(x, 0.255, z, 0.067, 0.034, steel)
      parts.cylinder(x, 0.715, z, 0.057, 1.04, steel)
      parts.cylinder(x, 1.22, z, 0.06, 0.065, dark)
      parts.cylinder(x, 1.254, z, 0.052, 0.009, edge)
      parts.cylinder(x, 1.183, z, 0.059, 0.023, 0x65de85)
      parts.cylinder(x - 0.047, 0.716, z - 0.026, 0.005, 0.89, chrome)
      const outward = x === gate.x ? -1 : 1
      parts.cylinder(x + outward * 0.058, 1.22, z, 0.022, 0.012, edge, 0, Math.PI / 2)
      parts.cylinder(x + outward * 0.065, 1.22, z, 0.016, 0.006, 0x111321, 0, Math.PI / 2)
      parts.cylinder(x + outward * 0.069, 1.225, z, 0.005, 0.003, 0x91a4b2, 0, Math.PI / 2)
    }
    for (const y of [0.43, 0.674, 1.208]) {
      parts.cylinder(gate.x + 0.42, y, z, 0.019, 0.75, steel, 0, Math.PI / 2)
      parts.cylinder(gate.x + 0.42, y + 0.017, z, 0.004, 0.75, chrome, 0, Math.PI / 2)
      for (const u of [0.064, 0.776])
        parts.cylinder(gate.x + u, y, z, 0.026, 0.033, edge, 0, Math.PI / 2)
    }
    const leaf = batch(g)
    // Clear the cap of the second post when the leaf is folded flat.
    const reach = 0.754
    for (const y of [0.79, 1.106]) {
      leaf.cylinder(0, y, 0, 0.074, 0.102, edge)
      leaf.cylinder(0, y, 0, 0.077, 0.073, steel)
      leaf.cylinder(0, y, (s * reach) / 2, 0.021, reach, steel, Math.PI / 2)
      leaf.cylinder(-0.016, y + 0.012, (s * reach) / 2, 0.004, reach, chrome, Math.PI / 2)
      leaf.cylinder(0, y, s * reach, 0.025, 0.046, dark)
      for (const u of [0.199, 0.649]) leaf.box(0, y, s * u, 0.048, 0.073, 0.034, edge)
    }
    leaf.cylinder(0, 0.948, s * reach, 0.021, 0.35, steel)
    leaf.box(0, 0.948, s * 0.424, 0.027, 0.266, 0.545, 0xefeee8)
    leaf.label(plate, -0.016, 0.948, s * 0.424, 0.544, 0.265, -1, 0)
    leaf.label(plate, 0.016, 0.948, s * 0.424, 0.544, 0.265, 1, 0)
    leaf.finish()
  }
  parts.finish()
  return (eye) => {
    const turn = (gateOpening(eye.x, eye.z) * Math.PI) / 2
    for (const [leaf, side] of pivot) leaf.rotation.y = -turn * side
  }
}

const shopping = [
  ['slon', 'treugolnik', 'sgush'],
  ['sgush', 'slon', 'doktor'],
  ['treugolnik', 'alenka', 'slon'],
]
const uv = (x, y, w, h) => [x / 1024, y / 448, w / 1024, h / 448]
// Pack each lane's displays and receipt in one column. Leave the last
// quarter for the shared keypad lettering and carrier bag artwork.
function registerPrint(c) {
  const stock = Object.assign({}, ...Object.values(goods))
  shopping.forEach((keys, i) => {
    const items = keys.map(key => stock[key])
    const total = items.reduce((sum, [, , price]) => sum + price, 0) + ',00'
    c.save()
    c.translate(i * 256, 0)
    c.fillStyle = '#e3e6df'
    c.fillRect(0, 0, 256, 172)
    c.fillStyle = '#385684'
    c.fillRect(0, 0, 256, 31)
    c.fillStyle = '#b7cde3'
    c.fillRect(0, 91, 256, 26)
    c.fillStyle = '#f7fff7'
    c.font = 'bold 16px Arial'
    c.fillText('Пятёрочка', 9, 22)
    c.fillText('Касса 0' + (i + 1), 176, 22)
    c.fillStyle = '#a1ba9d'
    c.fillRect(0, 130, 256, 42)
    c.fillStyle = '#192e2c'
    c.font = 'bold 20px Arial'
    c.fillText('ИТОГ', 9, 158)
    c.fillText(total, 181, 158)
    c.fillStyle = '#b8daca'
    c.fillRect(0, 176, 256, 70)
    c.fillStyle = '#203d35'
    c.font = 'bold 19px monospace'
    c.fillText('К ОПЛАТЕ', 11, 200)
    c.font = 'bold 35px monospace'
    c.fillText(total + ' ₽', 75, 235)
    c.fillStyle = '#fff9ed'
    c.fillRect(0, 250, 200, 198)
    c.fillStyle = '#333737'
    c.font = 'bold 22px Arial'
    c.fillText('Пятёрочка', 40, 278)
    c.font = '15px monospace'
    c.fillText('КАССА 0' + (i + 1), 65, 301)
    items.forEach(([name, , price], j) => {
      c.font = '16px Arial'
      c.fillText(name, 9, 54 + j * 28, 170)
      c.fillText(price + ',00', 192, 54 + j * 28)
      c.font = '14px monospace'
      c.fillText(name, 9, 328 + j * 17, 139)
      c.fillText(price, 159, 328 + j * 17)
    })
    c.fillRect(9, 370, 182, 2)
    c.font = 'bold 19px monospace'
    c.fillText('ИТОГ', 9, 395)
    c.fillText(total, 119, 395)
    for (let j = 0; j < 36; j++) c.fillRect(12 + j * 5, 405, 1 + (j * 7 % 5), 21)
    c.restore()
  })
  c.textAlign = 'center'
  c.font = 'bold 27px Arial'
  const digits = ['123×', '456←', '789↑', '*0#✓']
  digits.forEach((row, j) => [...row].forEach((key, i) => {
    c.fillStyle = i === 3 && j !== 1 ? '#ffffff' : '#1d2529'
    c.fillText(key, 812 + i * 56, 31 + j * 44)
  }))
  c.fillStyle = '#fffcf0'
  c.fillRect(768, 192, 256, 256)
  c.fillStyle = '#ce1c2a'
  c.beginPath()
  c.arc(896, 294, 58, 0, Math.PI * 2)
  c.fill()
  c.font = 'bold 33px Arial'
  c.fillText('Пятёрочка', 896, 395)
  c.fillStyle = 'white'
  c.font = 'italic bold 115px Georgia'
  c.fillText('5', 894, 335)
  c.fillStyle = '#339347'
  c.beginPath()
  c.ellipse(935, 247, 33, 13, -0.53, 0, Math.PI * 2)
  c.fill()
}

export function tillFurniture(parts, surface, atlas, hang, classics) {
  const { box, cylinder, produce, label } = parts
  const { print, disc } = atlas
  const signals = []
  // The same short acknowledgement as the cashier's reach and scan tone.
  // Only change the instance buffer when the light switches on or off.
  function scan(time) {
    for (const signal of signals) {
      const phase = time == null ? -1 : scanPhase(time, signal.lane)
      const lit = phase >= 0 && phase < 0.24
      if (lit === signal.lit) continue
      parts.hide(signal.pieces, !lit)
      signal.lit = lit
    }
  }
  const pos = surface(1024, 448, registerPrint)
  // One shared sheet for the bowed navy fascia, sliding shutter and
  // die-cut loyalty card. Each fascia is wrapped around a curved profile.
  const counterPrint = surface(768, 512, (c) => {
    const enamel = c.createLinearGradient(0, 0, 0, 512)
    for (const [t, colour] of [
      [0, '#1b1931'],
      [0.16, '#292d58'],
      [0.46, '#0c1333'],
      [0.5, '#090d1f'],
      [0.51, '#dedbd3'],
      [0.53, '#938e8a'],
      [1, '#44444a'],
    ])
      enamel.addColorStop(t, colour)
    c.fillStyle = enamel
    c.fillRect(0, 0, 512, 512)
    c.save()
    c.translate(344, 72)
    c.scale(1, 0.43)
    const glint = c.createRadialGradient(0, 0, 0, 0, 0, 131)
    glint.addColorStop(0, '#ffffffba')
    glint.addColorStop(0.39, '#dadde652')
    glint.addColorStop(1, '#dfdffa00')
    c.fillStyle = glint
    c.fillRect(-132, -132, 264, 264)
    c.restore()
    for (let j = 279; j < 509; j += 18) {
      c.fillStyle = '#343336'
      c.fillRect(0, j, 512, 2)
      c.fillStyle = '#adacab'
      c.fillRect(0, j + 2, 512, 2)
    }
    c.fillStyle = '#fffbed'
    c.fillRect(516, 0, 252, 212)
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 8; k++) {
        c.fillStyle = ['#8ebb44', '#e34b4e', '#cdcfba', '#27915d'][(k + j * 3) % 4]
        c.beginPath()
        c.arc(532 + k * 31, 15 + j * 30, 10, 0, 2 * Math.PI)
        c.fill()
      }
    c.fillStyle = '#62942e'
    c.beginPath()
    c.arc(642, 214, 126, 0, 2 * Math.PI)
    c.fill()
    c.fillStyle = '#f5f4eb'
    c.fillRect(516, 124, 252, 60)
    c.fillStyle = '#be1f33'
    c.beginPath()
    c.arc(642, 63, 48, 0, 2 * Math.PI)
    c.fill()
    c.fillRect(526, 193, 232, 47)
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.font = 'italic bold 94px Georgia'
    c.fillText('5', 640, 98)
    c.font = 'bold 26px Arial'
    c.fillText('ВЫРУЧАЙ-КАРТА', 642, 226, 216)
    c.font = 'bold 18px Arial'
    c.fillText('ЖДЁТ ВАС НА КАССЕ', 642, 270, 191)
    c.fillStyle = '#a91125'
    c.font = 'bold 28px Arial'
    c.fillText('Пятёрочка', 642, 163)
  })
  function chair(x, d) {
    cylinder(x, 0.444, d, 0.039, 0.417, 0x1e2222)
    for (let j = 0; j < 5; j++) {
      let a = (j * 2 * Math.PI) / 5
      box(x + 0.114 * Math.cos(a), 0.252, d + 0.114 * Math.sin(a), 0.273, 0.042, 0.05, dark, a)
      cylinder(x + 0.23 * Math.cos(a), 0.212, d + 0.23 * Math.sin(a), 0.03, 0.064, dark)
    }
    produce(x, 0.676, d, 0.245, 0.064, 0.232, 0x252622)
    box(x, 0.838, d + 0.18, 0.073, 0.349, 0.038, dark)
    produce(x, 1.029, d + 0.18, 0.227, 0.193, 0.048, 0x2e3030)
  }
  function carrier(x, d, lane) {
    const logo = uv(772, 196, 248, 248), plain = uv(785, 213, 30, 30)
    if (lane === 2) {
      // A flat stack waiting to be opened.
      for (let j = 0; j < 4; j++)
        box(x + 0.003 * j, 1.081 + 0.007 * j, d, 0.267, 0.007, 0.236, j % 2 ? 0xfaf6eb : 0xe4e2d9)
      parts.panel(pos, [[x - 0.115, 1.107, d - 0.116], [x + 0.133, 1.107, d - 0.116],
        [x + 0.133, 1.107, d + 0.116], [x - 0.115, 1.107, d + 0.116]], logo)
      return
    }
    // The two printed faces sag between the handles. Join their edges
    // with inward gussets and use the very same rim points for the loops.
    const h = lane === 1 ? 0.296 : 0.248
    box(x, 1.079, d, 0.278, 0.006, 0.151, 0xc8c5b9)
    const faces = [-1, 1].map(side => {
      const rows = [0, 0.14, 0.54, 0.88, 1].map(t => Array.from({ length: 9 }, (_, j) => {
        const u = -side * (j / 4 - 1), bulge = Math.sin(t * Math.PI)
        const crease = Math.sin(j * 4 + t * 2 + side) * 0.009
        return [
          x + u * (0.139 + 0.023 * bulge) + 0.014 * (1 - t),
          1.078 + h * (1 - t) - 0.049 * (1 - u * u) * (1 - t) ** 4,
          d + side * (0.076 + 0.018 * bulge + crease),
        ]
      }))
      parts.sheet(pos, rows, { uv: logo, shade: (i, j) => i === 4 ? 0.65 : 0.95 + 0.1 * Math.cos(j * 4 + i) })
      // Use the same diagonals on both skins so a crease cannot poke through the print.
      const lining = rows.map(row => row.map(([x, y, z]) => [x, y, z - side * 0.002]))
      parts.sheet(pos, lining, { uv: plain, shade: i => 0.82 - i * 0.11 })
      return rows
    })
    for (const j of [0, 8]) {
      const side = j ? 1 : -1
      const fold = faces[0].map((row, i) => {
        const a = row[j], b = faces[1][i][8 - j]
        return [a, [a[0] - side * 0.022, a[1], d], b]
      })
      parts.sheet(pos, fold, { uv: plain, shade: (_, k) => k === 1 ? 0.58 : 0.95 })
      const [u, y, start] = faces[0][0][j - side]
      const end = faces[1][0][8 - j + side][2]
      const strap = Array.from({ length: 9 }, (_, k) => {
        const a = k * Math.PI / 8, rise = Math.sin(a)
        return [-1, 1].map(v => [
          u - side * 0.026 * rise + v * 0.019,
          y + 0.105 * rise - 0.011,
          start + (end - start) * (1 - Math.cos(a)) / 2,
        ])
      })
      parts.sheet(pos, strap, { uv: plain })
    }
  }
  function till({ x, d, width, stock: [n] }) {
    const left = x - width / 2,
      right = x + width / 2
    const till = x - 0.48
    // A rounded metal tray at the exit, with a rubber belt on the aisle side.
    function rounded(y, h, inset, col) {
      const r = checkout.radius,
        half = checkout.depth / 2 - inset,
        w = width - 2 * inset
      box(x, y, d, w - r * 2, h, half * 2, col)
      for (const s of [-1, 1]) {
        const u = x + s * (w / 2 - r)
        box(u + (s * r) / 2, y, d, r, h, half * 2 - r * 2, col)
        for (const v of [-1, 1]) cylinder(u, y, d + v * (half - r), r, h, col)
      }
    }
    rounded(0.237, 0.118, 0.08, 0x242524)
    rounded(0.619, 0.686, 0.043, red)
    rounded(0.96, 0.048, 0.017, edge)
    rounded(1.015, 0.091, 0, steel)
    rounded(1.059, 0.012, 0.004, chrome)
    rounded(1.066, 0.012, 0.048, 0x8a8d89)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        for (let k = 0; k < 4 - j; k++) {
          const r = 0.078 - 0.008 * j
          label(
            print,
            left + 0.212 + k * 0.185,
            0.41 + j * 0.18,
            d + side * 0.415,
            2 * r,
            2 * r,
            0,
            side,
            disc,
            dots[(j + k + n) % 3],
          )
        }
      }
      for (let j = 0; j < 3; j++)
        label(
          print,
          left + 0.04,
          0.42 + j * 0.188,
          d + side * 0.116,
          0.17,
          0.17,
          -1,
          0,
          disc,
          dots[(j + n) % 3],
        )
      box(x, 1.098, d + side * 0.422, width - 0.236, 0.076, 0.061, steel)
      box(x, 1.14, d + side * 0.419, width - 0.239, 0.009, 0.049, chrome)
      box(x, 1.011, d + side * 0.456, width - 0.246, 0.014, 0.004, edge)
      box(x, 0.309, d + side * 0.416, width - 0.32, 0.023, 0.021, 0x8e2023)
      // Belt motor access panel, lock and ventilation slots.
      const front = d + side * 0.413
      for (const u of [0.32, 1.31]) box(x + u, 0.628, front, 0.006, 0.61, 0.005, 0x8e2023)
      for (let k = 0; k < 5; k++)
        box(x + 1.097, 0.422 + k * 0.028, front, 0.277, 0.009, 0.006, 0x721821)
      cylinder(x + 0.392, 0.846, front, 0.024, 0.013, steel, Math.PI / 2)
      box(x + 0.392, 0.846, front + side * 0.007, 0.005, 0.024, 0.004, dark)
    }
    box(left + 0.034, 1.105, d, 0.06, 0.084, 0.65, steel)
    box(right - 0.034, 1.105, d, 0.06, 0.084, 0.65, steel)
    box(x - 0.846, 1.138, d, 0.929, 0.135, 0.032, edge, -0.22)
    box(x - 0.846, 1.211, d, 0.929, 0.01, 0.036, chrome, -0.22)
    for (let k = 0; k < 6; k++)
      box(x - 1.093, 1.075, d - 0.086 - k * 0.05, 0.837, 0.006, 0.017, chrome)
    carrier(x - 1.187, d - 0.193, n)
    box(x + 0.809, 1.079, d, 1.49, 0.018, 0.732, 0x272729)
    cylinder(x + 1.55, 1.074, d, 0.022, 0.734, steel, Math.PI / 2)
    for (const s of [-1, 1]) {
      box(x + 0.839, 1.081, d + s * 0.378, 1.396, 0.019, 0.018, chrome)
      box(x + 0.267, 1.116, d + s * 0.389, 0.063, 0.033, 0.007, dark)
      cylinder(x + 0.267, 1.116, d + s * 0.385, 0.009, 0.006, 0xae2938, Math.PI / 2)
    }
    for (let i = 1; i < 19; i++) box(x + 0.086 + i * 0.076, 1.089, d, 0.002, 0.002, 0.718, 0x343438)
    box(x + 0.97, 1.114, d, 0.039, 0.047, 0.593, red, 0.12)
    const scanner = x - 0.091
    box(scanner, 1.086, d, 0.466, 0.032, 0.39, dark)
    box(scanner, 1.103, d, 0.359, 0.007, 0.296, 0x531e22)
    box(scanner, 1.11, d, 0.32, 0.011, 0.006, 0xe53d38)
    cylinder(scanner, 1.102, d - 0.171, 0.006, 0.143, edge, 0, Math.PI / 2)
    const before = parts.mark()
    cylinder(scanner, 1.106, d - 0.171, 0.005, 0.129, 0x72ff9c, 0, Math.PI / 2)
    cylinder(till + 0.147, 1.495, d - 0.438, 0.006, 0.005, 0x72ff9c, Math.PI / 2)
    signals.push({ lane: n - 1, pieces: parts.since(before), lit: true })
    // Shopping at the leading edge of the belt and keys under the cashier's hand.
    for (const [i, key] of shopping[n - 1].entries())
      classics.place(key, x + 0.17 + i * 0.27, 1.089, d + 0.08 - i * 0.1, 0.2 - i * 0.3)
    box(x - 0.26, 1.108, d + 0.28, 0.16, 0.064, 0.161, dark)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        box(x - 0.313 + i * 0.036, 1.146, d + 0.224 + j * 0.036, 0.031, 0.011, 0.03, i === 3 ? mint : steel)
    // Facing the cashier, a register and receipt printer. Facing the customer,
    // a card reader with a green LCD, raised number pad and coloured buttons.
    const column = (n - 1) * 256
    const amount = uv(column + 2, 178, 252, 66)
    box(till, 1.185, d + 0.229, 0.28, 0.2, 0.225, 0x2d2f36)
    cylinder(till, 1.356, d + 0.222, 0.031, 0.235, dark)
    box(till, 1.535, d + 0.22, 0.38, 0.282, 0.055, dark)
    label(pos, till, 1.54, d + 0.25, 0.338, 0.224, 0, 1, uv(column + 2, 2, 252, 168))
    for (let i = 0; i < 6; i++) box(till, 1.445 + i * 0.012, d + 0.19, 0.164, 0.004, 0.005, 0x47474d)
    box(till, 1.595, d + 0.186, 0.283, 0.099, 0.016, 0x14161a)
    label(pos, till, 1.595, d + 0.176, 0.252, 0.067, 0, -1, amount)
    const printer = till - 0.342
    box(printer, 1.183, d + 0.258, 0.216, 0.221, 0.227, 0xdadcce)
    box(printer, 1.246, d + 0.258, 0.218, 0.006, 0.229, edge)
    box(printer, 1.297, d + 0.262, 0.141, 0.009, 0.022, dark)
    cylinder(printer + 0.082, 1.296, d + 0.328, 0.012, 0.009, mint)
    const slip = [[1.387, 0.192], [1.374, 0.222], [1.355, 0.245], [1.328, 0.258], [1.298, 0.262]]
    parts.sheet(pos, slip.map(([y, z]) => [[printer + 0.04, y, d + z], [printer - 0.04, y, d + z]]),
      { uv: uv(column + 2, 252, 196, 194) })
    cylinder(till + 0.1, 1.219, d - 0.387, 0.028, 0.212, dark)
    box(till + 0.1, 1.389, d - 0.396, 0.154, 0.238, 0.082, 0x1e2122)
    box(till + 0.1, 1.442, d - 0.44, 0.133, 0.069, 0.008, 0x0f1014)
    label(pos, till + 0.1, 1.442, d - 0.446, 0.125, 0.049, 0, -1, amount)
    label(pos, till + 0.099, 1.3365, d - 0.45, 0.136, 0.108, 0, -1, uv(784, 0, 224, 176))
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        box(
          till + 0.048 + i * 0.034,
          1.377 - j * 0.027,
          d - 0.444,
          0.027,
          0.02,
          0.009,
          i < 3 ? steel : [red, 0xd9bb44, mint, 0x489443][j],
        )
    // Paired hanging cabinets above each checkout.
    for (const u of [till - 0.81, till]) {
      for (const side of [-1, 1]) {
        cylinder(u + side * 0.327, 3.356, d, 0.014, 1.895, dark)
        produce(u + side * 0.378, 2.296, d, 0.023, 0.318, 0.227, 0x292b44)
        const at = (t, x) => [
          u - side * x,
          1.986 + t * 0.62,
          d + side * (0.119 + 0.108 * Math.sin(t * Math.PI)),
        ]
        for (let i = 0; i < 12; i++) {
          const a = i / 12,
            b = (i + 1) / 12
          parts.panel(
            counterPrint,
            [at(a, -0.38), at(a, 0.38), at(b, 0.38), at(b, -0.38)],
            [0.002, 1 - b, 0.662, 1 / 12],
          )
        }
        box(u, 2.24, d + side * 0.23, 0.097, 0.018, 0.025, dark)
      }
      box(u, 2.296, d, 0.759, 0.62, 0.238, 0x24263a)
    }
    for (const side of [-1, 1]) {
      label(counterPrint, till - 0.77, 2.825, d + side * 0.182, 0.388, 0.523, 0, side, [
        516 / 768,
        0,
        252 / 768,
        342 / 512,
      ])
      cylinder(till - 0.77, 3.658, d + side * 0.182, 0.006, 1.15, dark)
    }
    hang(14 + n, x - 0.23, 2.941, d, 1.24, true)
    // Impulse rack against the inside edge of the belt.
    for (const u of [0.783, 1.431])
      box(x + u, 1.114, d + 0.379, 0.045, 0.05, 0.021, edge)
    for (let j = 0; j < 4; j++) {
      const y = 1.15 + j * 0.176
      box(x + 1.107, y, d + 0.29, 0.75, 0.023, 0.235, steel)
      box(x + 1.107, y + 0.088, d + 0.29, 0.75, 0.153, 0.012, edge)
      for (const dir of [-1, 1])
        classics.row({
          keys: impulse[(j + n + (dir > 0 ? 2 : 0)) % 4].split(' '), x: x + 1.107, y: y + 0.012, d: d + 0.29,
          nx: 0, nd: dir, length: 0.74, front: 0.112, room: 0.15, gain: 0.93,
        })
    }
  }
  return { chair, till, scan }
}
const mint = 0x438947
const impulse = ['alenka vdohnov', 'gematogen spichki zhemchug', 'babaev alenka', 'vdohnov gematogen babaev']
