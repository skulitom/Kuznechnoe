import { panels } from './projection.js'
import { entry, sill } from './ticketPlan.js'
import { ticketHall } from './ticketHall.js'

// Split the photographed facade and its backing at exactly the same reveals.
// The strip under the canopy used to include a second painted-on doorway.
export function platformWall(photo, front, local, box) {
  function section(l, r, low, high) {
    const w = r - l,
      h = high - low
    // At the corners it ends behind the photographs on the side walls.
    const from = Math.max(l, -5.47), to = Math.min(r, 5.47)
    box((from + to) / 2, (low + high) / 2, 3.93, to - from, h, 0.125, 0x895126)
    if (r <= -0.74 && high <= 3.88) {
      for (let y = low; y < high; y += 0.146) {
        const step = Math.min(high - y, 0.146)
        box((l + r) / 2, y + step / 2, 4.028, w, step - 0.005, 0.031, 0x96612f)
      }
    } else {
      photo.add(
        (u, v) => local(l + u * w, high - h * v, 4.02),
        (u, v) => front((l + u * w + 5.5) / 11, (4.64 - high + h * v) / 4.34),
        Math.ceil(w * 3),
        Math.ceil(h * 2),
      )
    }
  }
  const left = entry.x - entry.width / 2,
    right = left + entry.width
  section(-5.5, left, 0.3, 3.88)
  section(left, right, 0.3, sill)
  section(left, right, sill + entry.height, 3.88)
  section(right, -0.74, 0.3, 3.88)
  section(-5.5, -0.74, 3.88, 4.64)
  let start = -0.74
  for (const x of [1.65, 3.93]) {
    section(start, x - 0.59, 0.3, 4.64)
    section(x - 0.59, x + 0.59, 0.3, 1.72)
    section(x - 0.59, x + 0.59, 3.46, 4.64)
    start = x + 0.59
  }
  section(start, 5.5, 0.3, 4.64)
}

// The long track-facing wall, seen from the platform in the summer view.
// The grille patterns differ between the two windows.
export function ticketOffice({ scene, surface, local: p, box, rod, plants, petals }) {
  const sheet = surface(1024, 1024, (c) => {
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    const word = (s, x, y, size, w, color) => {
      c.font = 'bold ' + size + 'px Arial'
      c.textAlign = 'center'
      c.fillStyle = color
      c.fillText(s, x, y, w)
    }
    rect(0, 0, 1024, 1024, '#decfb1')
    rect(4, 4, 1016, 245, '#313e48')
    rect(9, 10, 1006, 234, '#f5ecd5')
    word('К', 137, 203, 204, 210, '#214775')
    word('БИЛЕТНАЯ', 606, 112, 98, 701, '#1f2d38')
    word('КАССА', 606, 217, 99, 662, '#1f2d38')
    rect(0, 267, 537, 757, '#e4e0cf')
    rect(0, 268, 537, 78, '#29426b')
    word('РАСПИСАНИЕ', 268, 326, 51, 469, 'white')
    for (let i = 0; i < 18; i++) {
      const y = 368 + i * 35
      rect(12, y, 513, 2, '#8a8a7e')
      for (let j = 0; j < 6; j++)
        rect(20 + j * 86, y + 11, 31 + 26 * Math.sin(i + j) ** 2, 8, i % 6 === 2 ? '#a33d35' : '#444b54')
    }
    rect(558, 268, 466, 756, '#f4eede')
    word('ОБЪЯВЛЕНИЕ', 792, 361, 52, 406, '#323332')
    for (let j = 0; j < 18; j++) rect(581, 405 + 30 * j, 340 + 66 * Math.cos(j * 0.8) ** 2, 9, '#434447')
  })
  const prints = panels(scene, sheet)
  function notice(x, y, w, h, ox, oy, dx, dy) {
    box(x, y, 4.141, w + 0.023, h + 0.025, 0.039, 0x574636)
    prints.add(
      (s, t) => p(x + w * (s - 0.5), y + h * (0.5 - t), 4.165),
      (s, t) => [ox + dx * s, oy + dy * t],
    )
  }
  notice(entry.x, 3.161, 0.924, 0.242, 1, 1, 1021, 249)
  notice(-4.864, 2.212, 0.502, 0.646, 2, 268, 531, 749)
  for (const x of [-4.998, -4.733]) notice(x, 1.655, 0.222, 0.319, 560, 270, 460, 751)
  prints.finish()
  const white = 0xe4dfcd,
    trim = 0x7d462f,
    wood = 0x613427
  for (const x of [1.65, 3.93]) {
    const bar = (a, b, c, d, r = 0.009) => rod(p(x + a, b, 4.128), p(x + c, d, 4.128), r, white)
    for (let a of [-0.59, 0, 0.59]) box(x + a, 2.586, 4.109, 0.052, 1.787, 0.034, white)
    for (let y of [1.719, 2.59, 3.466]) box(x, y, 4.11, 1.217, 0.047, 0.036, white)
    for (let s of [-1, 1]) {
      if (x < 2)
        for (let h of [1.731, 2.596]) {
          for (let a of [0.115, 0.467]) bar(s * a, h, s * a, h + 0.837)
          bar(s * 0.115, h, s * 0.32, h + 0.837)
          bar(s * 0.32, h + 0.837, s * 0.467, h)
        }
      else {
        for (let j = 0; j < 5; j++)
          bar(s * 0.065, 1.747, s * (j < 3 ? 0.092 + j * 0.23 : 0.57), j < 3 ? 3.41 : 3.011 - (j - 3) * 0.624)
        for (let j = 0; j < 3; j++) bar(s * 0.037, 2.17 + j * 0.515, s * 0.582, 2.466 + j * 0.402)
      }
    }
  }
  // Two closed service leaves next to the ticket door, under a standing-seam canopy.
  box(-1.995, 1.806, 4.088, 2.51, 2.419, 0.092, wood)
  for (let i of [-1, 1]) {
    const x = i === 1 ? -1.394 : -2.58
    box(x, 1.824, 4.155, 1.121, 2.239, 0.061, i === 1 ? 0x9c5434 : 0x582924)
    if (i < 0) for (let j = -4; j <= 4; j++) box(x + j * 0.117, 1.818, 4.194, 0.012, 2.14, 0.016, 0x3b231e)
    rod(p(x + 0.417, 1.761, 4.173), p(x + 0.417, 1.761, 4.264), 0.032, 0x91867b)
  }
  for (const side of [-1, 1])
    box(
      entry.x + side * (entry.width / 2 + 0.05),
      sill + entry.height / 2,
      4.014,
      0.108,
      entry.height,
      0.35,
      trim,
    )
  box(entry.x, sill + entry.height + 0.054, 4.014, 1.425, 0.118, 0.35, trim)
  box(entry.x, sill - 0.015, entry.w, entry.width, 0.052, 0.418, 0x827363)
  box(entry.x, 3.164, 4.078, 0.98, 0.287, 0.092, trim)
  box(-4.865, 1.985, 4.078, 0.586, 1.073, 0.092, 0x573924)
  for (const x of [-3.21, -2.05]) {
    box(x, 3.25, 4.199, 0.131, 0.13, 0.191, wood)
    rod(p(x, 3.135, 4.216), p(x, 3.248, 4.216), 0.058, white)
  }
  // Concrete edging with a low strip of marigolds against the timber skirt.
  for (let k = 0; k < 9; k++) box(-0.462 + 0.643 * k, 0.06, 4.839, 0.634, 0.311, 0.09, 0xc3b9a3)
  box(2.11, 0.02, 4.42, 5.75, 0.23, 0.8, 0x4f4134)
  for (let j = 0; j < 145; j++) {
    const x = -0.717 + j * 0.0392,
      z = 4.48 + 0.269 * Math.cos(j * 2.5),
      h = 0.125 + 0.046 * Math.cos(j * 0.203) + 0.193 * Math.sin(j * 1.373) ** 2
    const v = p(x, 0.134, z)
    plants.grass.push(v.x, v.y, v.z, h)
    if (j % 2 === 0 || x < 0.78) {
      // Heads of petals that turn a little to the light. Like the dandelions they go for the cold months.
      const head = (r, lift, count) => Array.from({ length: count }, (_, i) => p(x + r * Math.cos(2 * Math.PI * i / count), 0.16 + h + lift + 0.3 * r * Math.sin(2 * Math.PI * i / count + j), z + r * Math.sin(2 * Math.PI * i / count)))
      const fan = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]
      petals.face([p(x - 0.006, 0.134, z), p(x + 0.006, 0.134, z), p(x, 0.16 + h, z)], 0x567034, null, [0, 1, 2])
      petals.face(head(0.046, 0, 6), x < 0.78 ? 0xe8a532 : [0xc65a6f, 0xf2ddb2, 0xb4364b][j % 3], null, fan)
      petals.face(head(0.024, 0.014, 6), x < 0.78 ? 0xf2c84c : [0xd98a94, 0xf4e8b0, 0xd06a72][j % 3], null, fan)
    }
  }
  return ticketHall(scene, surface)
}
