import * as T from 'three'
import { dandelion } from './treePlacement.js'
import { avenueTree } from './avenue.js'
import { paving } from './paving.js'
import { arcade, walks, stairs, seats, frontTrees, bins, press, blueBooth, doorsAt, glazing, shopWindows } from './retailPlan.js'
import { pierced } from './shopKit.js'

// Street-facing ground floor below four storeys of brick apartments.
// The transoms and the ornamental panels are continuous along the front. The
// two entrances break through the raised shop windows. Panes and doorways in
// `gaps` belong to a shop that can be walked into, which glazes them itself.
export function shoppingFront({ box, shadow, tube, image }, length, gaps = []) {
  const mullion = 0x657371, { ledge, low, transom, top } = glazing, tall = top - ledge
  pierced(0, length, 0.01, 3.764, gaps, (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, 0.149, r - l, hi - lo, 0.157, 0x72675b))
  for (const [l, r] of [
    [0, 14.76],
    [54.42, length],
  ]) {
    const w = r - l,
      u = (r + l) / 2
    box(u, 2.56, 0.218, w - 0.02, 2.55, 0.09, 0x433f38)
    for (let j = 0; j < 4; j++) {
      const h = 1.24 + j * 0.663
      box(u, h, 0.302, w, 0.289, 0.268, 0xd1bb85)
      box(u, h - 0.168, 0.275, w, 0.045, 0.291, 0x635a45)
      for (let t = l + 0.36; t < r; t += 0.377) box(t, h + 0.313, 0.276, 0.019, 0.355, 0.024, 0x282621)
    }
    box(u, 0.746, 0.235, w, 0.702, 0.212, 0x786f5e)
  }
  for (const u of [9.93, 12.2, 52.7]) {
    box(u, 1.937, 0.565, 0.923, 0.546, 0.431, 0xc4bca9)
    for (let k = 0; k < 8; k++) box(u - 0.264 + k * 0.068, 1.937, 0.786, 0.039, 0.416, 0.017, 0x67635d)
  }
  box(34.59, 3.96, 0.903, 40.17, 0.217, 2.14, 0x938365)
  box(34.59, 3.857, 1.951, 40.24, 0.09, 0.109, 0x474239)
  shadow(34.59, 3.845, 39.64, 0.821)
  for (const [j, { left, right }] of shopWindows.entries()) {
    const u = (left + right) / 2, w = right - left, open = gaps.some(g => g.left < u && g.right > u)
    if (!open) {
      box(u, (low + top) / 2, 0.247, w, top - low, 0.179, 0x424843)
      image(8 + (j % 6), u, low, w - 0.047, transom - low, 0.347, 0x8c9896)
      box(u, (transom + top) / 2, 0.342, w - 0.06, top - transom - 0.03, 0.012, 0x59696c)
    }
    // Blue paint is left on the frames to the right of the second door.
    const paint = u > 42 ? 0x4f7fa0 : mullion
    for (const s of [-1, 1]) box(u + s * w / 2, (ledge + top) / 2, 0.386, 0.055, tall, 0.09, paint)
    for (const h of [ledge + 0.03, low, transom, top]) box(u, h, 0.386, w, 0.062, 0.1, paint)
    box(u, (ledge + low) / 2, 0.31, w, low - ledge, 0.05, u > 42 ? 0xd9aa52 : 0x9eaaac)
    box(u, ledge - 0.06, 0.36, w, 0.12, 0.5, 0xb7b1a2)
    // Upright bars guard the lower panels.
    if (u < 42) for (let k = Math.ceil(w / 0.24), i = 1; i < k; i++) box(left + i * w / k, (ledge + low) / 2, 0.432, 0.014, low - ledge, 0.014, 0x5f5a50)
  }
  for (const [i, u] of doorsAt.entries()) {
    const open = gaps.some(g => g.left < u && g.right > u), wide = 1.867, paint = i ? 0xcfc9be : 0xa89a83
    // A plastered surround, 2.74 m across, with the name board above.
    for (const s of [-1, 1]) box(u + s * (wide / 2 + 0.219), 1.96, 0.3, 0.438, 3.5, 0.2, paint)
    box(u, 3.555, 0.3, wide, 0.39, 0.2, i ? 0x424843 : 0x3c4240)
    box(u, 3.345, 0.31, wide, 0.05, 0.22, paint)
    if (!open) {
      box(u, 1.948, 0.408, wide, 2.274, 0.147, 0x262824)
      box(u + 0.407, 1.916, 0.515, 0.878, 2.192, 0.08, 0x494640)
      box(u + 0.305, 2.279, 0.562, 0.234, 0.368, 0.016, 0xe9e9db)
      box(u + 0.085, 1.876, 0.602, 0.049, 0.366, 0.095, 0xcdc7b9)
      box(u, 3.2, 0.36, wide, 0.24, 0.1, 0x59696c)
      for (const side of [-1, 1]) box(u + side * 0.932, 1.947, 0.475, 0.085, 2.356, 0.154, 0xbabab1)
    }
    for (const side of [-1, 1]) {
      box(u + side * 3.298, 0.32, 1.589, 0.27, 1.015, 3.204, 0x95928c)
      box(u + side * 3.298, 0.844, 1.589, 0.33, 0.086, 3.251, 0xb6b4ae)
      if (i) continue
      const x = u + side * 2.722
      for (const v of [1.46, 2.971]) tube([x, 0.321, v], [x, v < 2 ? 1.652 : 1.117, v], 0.029, 0x483b32)
      tube([x, 1.652, 1.46], [x, 1.117, 2.971], 0.037, 0x47392b)
    }
  }
}

// Tiny illustrated covers behind the two red display cases. Print the
// fourteen variants once, then vary order and height on each shelf.
function periodicals({ surface, Batch, scene }) {
  const batch = new Batch()
  const map = surface(896, 368, (c) => {
    for (let i = 0; i < 14; i++) {
      c.save()
      c.translate((i % 7) * 128, Math.floor(i / 7) * 184)
      const paper = ['#dbdac5', '#92a8b1', '#e2bc7d', '#dad5b9', '#acccc6', '#d5e0c4', '#ca7573'][i % 7]
      const ink = ['#a92225', '#235b79', '#674035', '#1f624a', '#bb3c21', '#325f96', '#6f3b51'][(i * 3) % 7]
      c.fillStyle = paper
      c.fillRect(0, 0, 128, 184)
      c.fillStyle = ink
      c.fillRect(2, 3, 124, 38)
      c.fillStyle = '#fff8dd'
      c.font = i % 2 ? 'italic bold 38px Georgia' : 'bold 35px Arial'
      c.textAlign = 'center'
      c.fillText(['Дача', 'Дом', 'Кроссворд', 'Авто', 'Сад', 'Уют', 'ТЕЛЕ'][i % 7], 64, 33, 113)
      if (i % 3 === 0) {
        for (let k = 0; k < 12; k++)
          for (let j = 0; j < 10; j++) {
            c.fillStyle = (k * 7 + j * 3) % 11 < 3 ? ink : '#eee8dc'
            c.fillRect(10 + k * 9, 48 + j * 9, 8, 8)
          }
      } else if (i % 3 === 1) {
        c.fillStyle = '#7093a7'
        c.fillRect(6, 47, 116, 99)
        c.fillStyle = '#5d7039'
        c.fillRect(6, 112, 116, 34)
        c.fillStyle = '#ddc3a2'
        c.fillRect(21, 85, 88, 48)
        c.fillStyle = ink
        c.beginPath()
        c.moveTo(13, 88)
        c.lineTo(58, 57)
        c.lineTo(93, 57)
        c.lineTo(117, 88)
        c.fill()
        for (let j = 0; j < 3; j++) c.fillRect(27 + 28 * j, 95, 14, j === 2 ? 38 : 21)
      } else {
        for (let j = 0; j < 66; j++) {
          c.fillStyle = ['#d46942', '#436730', '#354f26', '#f3c662', '#a73d28', '#79904d'][j % 6]
          c.beginPath()
          c.arc(20 + ((j * 41 + i) % 86), 58 + ((j * 43 + i) % 74), 6 + (j % 9), 0, Math.PI * 2)
          c.fill()
        }
      }
      c.fillStyle = ink
      for (let j = 0; j < 5; j++) c.fillRect(7, 150 + 6 * j, 82 - ((j * 11) % 24), 3)
      c.fillStyle = '#fcf5e6'
      c.fillRect(98, 150, 24, 27)
      c.fillStyle = '#312e29'
      for (let j = 0; j < 7; j++) c.fillRect(100 + j * 3, 153, 1 + (j % 2), 20)
      c.restore()
    }
    const reflection = c.createLinearGradient(0, 0, 87, 368)
    reflection.addColorStop(0, '#ffffff10')
    reflection.addColorStop(0.54, '#c9dded29')
    reflection.addColorStop(1, '#2c374849')
    c.fillStyle = reflection
    c.fillRect(0, 0, 896, 368)
  })
  return {
    row(at, w, v) {
      const n = Math.floor(w / 0.194)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < n; i++) {
          const l = w * (i / n - 0.5),
            r = l + w / n - 0.009,
            h = 0.877 + 0.289 * j
          const k = (i * 5 + j * 3 + n) % 14,
            u = (k % 7) / 7,
            b = Math.floor(k / 7) * 0.5
          const edge = h + 0.267 + 0.014 * Math.sin(i + j * 5)
          batch.face([at(l, h, v), at(r, h, v), at(r, edge, v), at(l, edge, v)], 0xffffff, [
            u + 0.002,
            b + 0.006,
            u + 0.141,
            b + 0.006,
            u + 0.141,
            b + 0.494,
            u + 0.002,
            b + 0.494,
          ])
        }
    },
    finish() {
      batch.finish(scene, map)
    },
  }
}
function booths(ctx, sign) {
  const { frame, H, tops, rod } = ctx
  const black = 0x34393b
  for (const f of [press, blueBooth]) {
    const papers = f === press
    const { x, z, w, d, a } = f
    const { box: b, local: p } = frame(x, H(x, z) + 0.082, z, a)
    const trim = papers ? 0x984038 : 0x4b667c
    const colour = papers ? 0x9b9c9c : 0xe6e0d1
    b(0, 0.901, 0, w, 2.806, d, colour)
    b(0, -0.118, 0, w + 0.071, 0.613, d + 0.062, 0x6a6763)
    for (const side of [-1, 1])
      for (let i = 0; i < 28; i++) {
        b(
          side * (w / 2 + 0.002),
          1.243,
          d * (i / 28 - 0.483),
          0.023,
          2.124,
          0.024,
          papers ? 0x7b8082 : 0xbbb9ae,
        )
        b(
          w * (i / 28 - 0.483),
          1.243,
          side * (d / 2 + 0.007),
          0.024,
          2.124,
          0.023,
          papers ? 0x7b8082 : 0xbbb9ae,
        )
      }
    b(0, 2.421, 0, w + 0.316, 0.372, d + 0.31, papers ? trim : 0xd2cdbf)
    b(0, 2.634, 0, w + 0.394, 0.05, d + 0.384, black)
    if (papers)
      for (let i = 0; i < 22; i++) b(i * 0.119 - 1.25, 2.421, d / 2 + 0.162, 0.057, 0.362, 0.014, 0x87372d)
    const corner = (k, l) => p(k * (w / 2 + 0.17), 2.664, l * (d / 2 + 0.17))
    const ridge = p(0, papers ? 2.68 : 3.22, 0)
    for (const side of [-1, 1]) {
      for (const [l, r] of [
        [corner(-side, side), corner(side, side)],
        [corner(side, side), corner(side, -side)],
      ]) {
        tops.face([l, r, ridge], papers ? 0x59534e : 0x344960, null, [0, 1, 2])
        if (!papers) rod(l, ridge, 0.031, trim)
      }
    }
    b(papers ? -0.858 : 0.731, 1.082, d / 2 + 0.044, 0.731, 2.212, 0.067, papers ? 0x9ca1a1 : 0x285185)
    b(papers ? -0.59 : 0.484, 1.081, d / 2 + 0.115, 0.043, 0.223, 0.108, black)
    const x0 = papers ? 0.356 : -0.578
    const front = d / 2 + 0.105
    b(x0, 1.484, front - 0.039, 1.255, 1.23, 0.088, black)
    b(x0, 2.139, front + 0.051, 1.414, 0.147, 0.326, trim)
    b(x0, 0.842, front, 1.291, 0.076, 0.161, trim)
    for (const k of [-1, 1]) b(x0 + 0.635 * k, 1.49, front, 0.045, 1.26, 0.059, trim)
    const side = (u, y, v) => p(papers ? w / 2 + v : -w / 2 - v, y, papers ? -u : u)
    if (papers) {
      const rack = periodicals(ctx)
      rack.row((u, y, v) => p(u + x0, y, v), 1.193, front + 0.011)
      b(w / 2 + 0.054, 1.476, 0, 0.102, 1.234, 2.963, trim)
      b(w / 2 + 0.171, 2.13, 0, 0.41, 0.138, 3.153, trim)
      rack.row(side, 2.901, 0.11)
      rack.finish()
      sign(side, 0, 2.426, 0.169, 2.642, 0.296, 'ПРЕССА', '#984038', '#eee7cd', 'bold 91px Arial', 2)
    } else {
      sign(p, x0, 1.491, front + 0.018, 1.141, 1.09, 'ВЫПЕЧКА', '#562f1e', '#fff', 'poster')
      for (const u of [-0.906, 0.906])
        sign(side, u, 1.427, 0.05, 1.682, 1.47, 'ПИРОЖКИ', '#562f1e', '#fff', 'poster')
    }
  }
}

export function retailCourt(ctx, sign) {
  const { frame, H, asphalt, rod, plants, petals } = ctx
  booths(ctx, sign)
  for (const path of walks)
    paving(
      asphalt,
      path.ring.map(([x, z]) => [x, z, x / 5, z / 5]),
      0.076,
      new T.Color(0x928d87),
      H,
    )
  for (const [i, s] of stairs.entries()) {
    const { box } = frame(s.x, s.top, s.z, s.a)
    const d = i % 5 ? 0.344 : s.d
    box(0, -0.663, (s.d - d) / 2, s.w, 1.326, d, 0x8e8279)
    box(0, -0.028, s.d / 2 - 0.034, s.w + 0.013, 0.061, 0.098, 0xb5a799)
  }
  const { local } = frame(arcade.x, H(arcade.x, arcade.z), arcade.z, arcade.a)
  sign(local, 8.2, 3.087, 0.472, 2.42, 0.457, 'ПАРИКМАХЕРСКАЯ', '#dfb336', '#642825', 'bold 83px Arial', 2)
  for (const [i, seat] of seats.entries()) {
    const { box: b, local: p } = frame(seat.x, H(seat.x, seat.z) + 0.074, seat.z, seat.a + i * Math.PI)
    for (const s of [-1, 1]) {
      const u = s * 0.964
      for (const v of [-0.19, 0.19]) b(u, 0.156, v, 0.051, 0.679, 0.056, 0x3e3e3d)
      b(u, 0.52, 0, 0.057, 0.045, 0.546, 0x313231)
      rod(p(u, 0.411, -0.19), p(u, 0.977, -0.285), 0.028, 0x3a3532)
    }
    for (let j = 0; j < 4; j++) {
      b(0, 0.464, j * 0.125 - 0.187, 2.22, 0.048, 0.111, 0x695343)
      b(0, 0.628 + j * 0.096, -0.21 - 0.014 * j, 2.224, 0.082, 0.039, 0x694b3b)
    }
  }
  for (const bin of bins) {
    const b = frame(bin.x, H(bin.x, bin.z), bin.z, bin.a).box
    b(0, 0.319, 0, 0.441, 0.612, 0.416, 0x558269)
    b(0, 0.627, 0, 0.463, 0.035, 0.448, 0x416251)
    b(0, 0.648, 0, 0.379, 0.02, 0.374, 0x302c22)
  }
  let seed = 130259
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const { x, z } of frontTrees) avenueTree(frame(x, H(x, z), z, arcade.a).local, random, rod, plants)
  for (const [left, right, near, far] of [
    [25.6, 39.15, 6.9, 13.92],
    [25.6, 39.15, 16.95, 22.53],
    [5.37, 13.54, 12.26, 21.3],
  ]) {
    for (let j = 0; j < 370; j++) {
      const [x, z] = arcade.point(left + random() * (right - left), near + random() * (far - near))
      const h = H(x, z)
      plants.flowers.push(x, h - 0.04, z, 0.192 + 0.162 * random())
      plants.grass.push(x, h - 0.04, z, 0.22 + 0.133 * random())
      if (j % 3 !== 1) dandelion(petals, x, h, z, j)
    }
    if (left < 10) continue
    for (const [u, v, du, dv] of [
      [left, near, 0, far - near],
      [right, near, 0, far - near],
      [left, near, right - left, 0],
      [left, far, right - left, 0],
    ]) {
      const n = Math.ceil(du + dv)
      for (let j = 0; j < n; j++) {
        const [x, z] = arcade.point(u + (du * (j + 0.5)) / n, v + (dv * (j + 0.5)) / n)
        frame(x, H(x, z), z, arcade.a).box(
          0,
          0.021,
          0,
          du ? du / n - 0.004 : 0.12,
          0.278,
          dv ? dv / n - 0.004 : 0.12,
          0x8b857b,
        )
      }
    }
  }
}
