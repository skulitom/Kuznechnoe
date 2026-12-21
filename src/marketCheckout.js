import * as T from 'three'
import { gate, gateOpening } from './marketPlan.js'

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
    c.fillStyle = '#19814a'
    c.fillRect(9, 9, 494, 238)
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
      parts.cylinder(x, 0.224, z, 0.087, 0.083, edge)
      parts.cylinder(x, 0.715, z, 0.057, 1.04, steel)
      parts.cylinder(x, 1.22, z, 0.06, 0.065, dark)
      parts.cylinder(x, 1.183, z, 0.059, 0.023, 0x65de85)
      parts.cylinder(x - 0.041, 0.713, z - 0.026, 0.008, 0.91, chrome)
    }
    for (const y of [0.43, 0.86, 1.13]) {
      parts.box(gate.x + 0.42, y, z, 0.84, 0.044, 0.044, steel)
      parts.box(gate.x + 0.42, y + 0.02, z, 0.84, 0.008, 0.032, chrome)
    }
    const leaf = batch(g)
    const reach = (gate.far - gate.near) / 2 - 0.045
    for (const y of [0.79, 1.106]) {
      leaf.cylinder(0, y, 0, 0.074, 0.102, edge)
      leaf.box(0, y, (s * reach) / 2, 0.042, 0.042, reach, steel)
      leaf.box(-0.019, y + 0.009, (s * reach) / 2, 0.006, 0.015, reach, chrome)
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

export function tillFurniture(parts, surface, atlas, hang) {
  const { box, cylinder, produce, label } = parts
  const { print, item, price, disc } = atlas
  const pos = surface(512, 320, (c) => {
    c.fillStyle = '#e3e6df'
    c.fillRect(0, 0, 512, 320)
    c.fillStyle = '#385684'
    c.fillRect(0, 0, 512, 48)
    c.font = 'bold 27px Arial'
    c.fillStyle = '#f7fff7'
    c.fillText('Пятёрочка', 15, 34)
    c.font = '23px monospace'
    for (const [j, name] of ['БАЙКАЛ 1,5 Л', 'СУХАРИКИ', 'ХЛЕБ'].entries()) {
      if (j === 1) {
        c.fillStyle = '#b7cde3'
        c.fillRect(0, 94, 512, 42)
      }
      c.fillStyle = '#20354a'
      c.fillText(name, 14, 81 + j * 42)
      c.fillText(['89,99', '34,99', '39,99'][j], 408, 81 + j * 42)
    }
    c.fillStyle = '#a1ba9d'
    c.fillRect(0, 245, 512, 75)
    c.fillStyle = '#192e2c'
    c.font = 'bold 34px Arial'
    c.fillText('ИТОГ', 15, 295)
    c.fillText('164,97', 377, 295)
  })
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
  function till({ x, d, width, stock: [n] }) {
    const left = x - width / 2,
      right = x + width / 2
    const till = x - 0.48
    // A rounded metal tray at the exit, with a rubber belt on the aisle side.
    function rounded(y, h, inset, col) {
      const r = 0.116,
        half = 0.455 - inset,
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
    }
    box(left + 0.034, 1.105, d, 0.06, 0.084, 0.65, steel)
    box(right - 0.034, 1.105, d, 0.06, 0.084, 0.65, steel)
    box(x - 0.846, 1.138, d, 0.929, 0.135, 0.032, edge, -0.22)
    box(x - 0.846, 1.211, d, 0.929, 0.01, 0.036, chrome, -0.22)
    box(x + 0.809, 1.079, d, 1.49, 0.018, 0.732, 0x272729)
    for (let i = 1; i < 19; i++) box(x + 0.086 + i * 0.076, 1.089, d, 0.002, 0.002, 0.718, 0x343438)
    box(x + 0.97, 1.114, d, 0.039, 0.047, 0.593, red, 0.12)
    const scanner = x - 0.091
    box(scanner, 1.086, d, 0.466, 0.032, 0.39, dark)
    box(scanner, 1.103, d, 0.359, 0.007, 0.296, 0x531e22)
    box(scanner, 1.11, d, 0.32, 0.011, 0.006, 0xe53d38)
    // A packet at the leading edge of the belt and keys under the cashier's hand.
    box(x + 0.166, 1.165, d + 0.122, 0.14, 0.124, 0.102, 0x945136)
    label(print, x + 0.166, 1.165, d + 0.069, 0.14, 0.124, 0, -1, item('sweet', n))
    box(x - 0.26, 1.108, d + 0.28, 0.16, 0.064, 0.161, dark)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        box(x - 0.313 + i * 0.036, 1.146, d + 0.224 + j * 0.036, 0.031, 0.011, 0.03, i === 3 ? mint : steel)
    // Facing the cashier, a register and receipt printer. Facing the customer,
    // a card reader with a green LCD, raised number pad and coloured buttons.
    box(till, 1.185, d + 0.229, 0.28, 0.2, 0.225, 0x2d2f36)
    cylinder(till, 1.356, d + 0.202, 0.031, 0.43, dark)
    box(till, 1.535, d + 0.22, 0.38, 0.282, 0.055, dark)
    label(pos, till, 1.54, d + 0.25, 0.338, 0.224, 0, 1)
    for (let i = 0; i < 6; i++) box(till, 1.486 + i * 0.012, d + 0.19, 0.164, 0.004, 0.005, 0x47474d)
    box(till - 0.342, 1.184, d + 0.258, 0.216, 0.213, 0.227, 0xdadcce)
    box(till - 0.342, 1.297, d + 0.262, 0.141, 0.009, 0.022, dark)
    box(till - 0.342, 1.323, d + 0.267, 0.079, 0.059, 0.005, 0xfff9ed)
    cylinder(till + 0.1, 1.219, d - 0.387, 0.028, 0.212, dark)
    box(till + 0.1, 1.389, d - 0.396, 0.154, 0.238, 0.082, 0x1e2122)
    box(till + 0.1, 1.442, d - 0.44, 0.126, 0.077, 0.008, 0x9dbbb0)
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
    for (let j = 0; j < 4; j++) {
      const y = 1.15 + j * 0.176
      box(x + 1.107, y, d + 0.29, 0.75, 0.023, 0.235, steel)
      for (let k = 0; k < 5; k++) {
        const u = x + 0.817 + 0.145 * k,
          v = (k + j + n) % 5
        box(u, y + 0.088, d + 0.29, 0.136, 0.151, 0.19, [0xb63c3d, 0x754532, 0xb59768, 0x975780, 0x577742][v])
        for (const dir of [-1, 1]) {
          const kind = dir > 0 ? 'snack' : 'sweet'
          label(print, u, y + 0.088, d + 0.29 + 0.099 * dir, 0.134, 0.152, 0, dir, item(kind, v))
          if (k % 3 === 1) label(print, u, y, d + 0.29 + dir * 0.12, 0.121, 0.04, 0, dir, price(kind, v))
        }
      }
    }
  }
  return { chair, till }
}
const mint = 0x438947
