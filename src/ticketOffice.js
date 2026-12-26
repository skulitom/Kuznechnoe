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
      // Continue the vertical skirt and the thin red rail in station.jpg
      // through the part of the photograph replaced by the open doorway.
      const line = 1.7
      if (low < line) {
        const boards = Math.round(w / .15), tall = Math.min(high, line) - low
        for (let i = 0; i < boards; i++)
          box(l + w * (i + .5) / boards, low + tall / 2, 4.011, w / boards - .006, tall, .056, [0x895125, 0x905426, 0x925b2d][i % 3])
        if (high > line) box((l + r) / 2, line, 4.046, w, .056, .081, 0x642e1f)
      }
      // Each course starts at the same height either side of the door.
      for (let y = line; y < high; y += .146) {
        const a = Math.max(y, low), b = Math.min(y + .146, high)
        if (b > a + .005) box((l + r) / 2, (a + b) / 2, 4.013, w, b - a - .005, .059, 0x96612f)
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

// Beside the ticket office, one dark plank door with the remains of paper
// notices and one red panelled door. The ironwork is estimated.
export function serviceDoors(box, rod, p, prints) {
  const oak = 0x613427, iron = 0x392923
  box(-1.995, 1.806, 4.088, 2.51, 2.419, .092, oak)
  box(-1.995, 2.986, 4.157, 2.51, .08, .09, oak)
  for (const x of [-2.58, -1.394]) {
    const dark = x < -2
    box(x, 1.824, 4.155, 1.121, 2.239, .061, dark ? 0x582924 : 0x894129)
    if (dark) {
      for (let i = -4; i <= 4; i++) box(x + i * .117, 1.25, 4.187, .009, 1.08, .011, iron)
      prints.add((u, v) => p(x + (u - .5) * 1.117, 2.94 - v * 1.15, 4.19), (u, v) => [563 + 455 * u, 620 + 399 * v])
    } else {
      for (const [y, h] of [[1.16, .64], [2.23, 1.12]]) {
        box(x, y, 4.189, .88, h, .019, oak)
        box(x, y, 4.201, .826, h - .052, .017, 0x9c5434)
      }
    }
    for (const y of [1.02, 2.61]) {
      box(x - .521, y, 4.2, .096, .089, .026, iron)
      rod(p(x - .56, y - .072, 4.21), p(x - .56, y + .072, 4.21), .019, 0x786557)
    }
    const pull = x + .477
    box(pull, 1.735, 4.2, .065, .29, .031, iron)
    for (const y of [1.66, 1.86]) rod(p(pull, y, 4.21), p(pull, y, 4.28), .014, 0x91867b)
    rod(p(pull, 1.66, 4.28), p(pull, 1.86, 4.28), .017, 0xb0a18d)
    box(x, .692, 4.166, 1.17, .04, .175, 0x67402d)
  }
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
    word('ОБЪЯВЛЕНИЕ', 792, 332, 39, 406, '#323332')
    for (let j = 0; j < 14; j++) rect(581, 357 + 16 * j, 340 + 66 * Math.cos(j * .8) ** 2, 4, '#434447')
    // Torn paper on the middle leaf. Keep the grain and missing corners
    // on this sheet, so the scraps need no geometry of their own.
    rect(558, 614, 466, 410, '#582924')
    for (let i = -4; i <= 4; i++) rect(789 + i * 47.66, 614, 4, 410, '#392923')
    for (const [x, y, w, h] of [[623, 719, 76, 52], [747, 673, 94, 85], [893, 704, 68, 125], [696, 798, 106, 95], [852, 884, 83, 45]]) {
      for (let j = 0; j < w; j += 3) {
        const edge = Math.min(w - j, j), tear = Math.sin(3.7 * j + x)
        const left = Math.max(0, 17 - edge * .6 + 9 * tear)
        rect(x + j, y + tear * 4, 3, left, '#d8c7ac')
        rect(x + j, y + h - left * .65, 3, left * .7, '#bda78a')
      }
    }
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
  for (const x of [-4.998, -4.733]) notice(x, 1.655, 0.222, 0.319, 560, 270, 460, 336)
  serviceDoors(box, rod, p, prints)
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
