import { forkBalconies } from './gagarinaFork.js'

// Enclosed balconies on Gagarina 5 and 6. The recessed glass meets the
// side returns and the concrete above, with a projecting sill below it.
export function glazedBay({ box, loggiaWindow, solid, local }, u, w, n, y, d, paint) {
  const left = u - w / 2, right = u + w / 2
  const sill = y + 1.114, head = y + 2.811
  for (const x of [left + .04, right - .04])
    box(x, y + 1.45, d / 2, .08, 2.76, d, 0xb2afa6)
  const pair = w > 5
  if (pair) {
    box(u, (sill + head) / 2, d - .072, .078, head - sill, .14, 0xe0dfd6)
    // Vary the two sides separately. A repeated curtain across the
    // centre post can otherwise make the flats look like one room.
    const style = (n + Math.floor(u)) % 4
    loggiaWindow(u - w / 4, n, w / 2 - .07, sill, head, d - .093, style)
    loggiaWindow(u + w / 4, n, w / 2 - .07, sill, head, d - .093, (style + (n % 2 ? 1 : 3)) % 4)
  } else loggiaWindow(u, n, w - .07, sill, head, d - .093)
  box(u, head + .038, d / 2, w, .097, d + .01, 0x8c8880)
  box(u, sill - .028, d - .049, w, .072, .183, 0xc8c5bb)
  box(u, y + .576, d / 2, w - .152, 1.015, d, paint)
  // Thin joints between the horizontal boards. Only the exposed faces
  // are needed, even on the wide twin loggias facing the fork.
  for (let k = 1; k < 6; k++) {
    const h = y + .07 + k * .169, z = d + .006
    solid.face([local(left + .08, h, z), local(right - .08, h, z),
      local(right - .08, h + .016, z), local(left + .08, h + .016, z)], 0x665f55)
  }
}

const skirts = [0xa8a49a, 0x84918d, 0xd2cabc, 0x878f9c, 0xb4ada2, 0x998372]
const pairs = [
  [0xb1afa4, 0x795448, 0xaca79f, 0x99bca7, 0xd1d2cb],
  [0x8c7561, 0x694a39, 0xb87643, 0xe1ded5, 0x9b4b32],
]

export function series85(data, number, pane, balcony) {
  const { id, x, z, L, doors, box, tube, pipe, entry, forward, eaves, shadow, image, numberTile } = data
  const five = number === 5, six = number === 6
  function loggia(u, w, colours, d = .398) {
    const offset = Math.round(x + u + 2 * z)
    for (let n = 0; n < 5; n++) {
      const y = .585 + n * 2.945
      const paint = colours ? colours[n] : skirts[(offset + n * 5) % skirts.length]
      glazedBay(data, u, w, n, y, d, paint)
      box(u, y, d / 2, w + .074, .15, d + .072, 0x908d85)
      shadow(u, y - .075, w + .38, .36)
    }
    box(u, .585 + 5 * 2.945 - .036, d / 2, w + .092, .12, d + .12, 0x686863)
  }
  const stacks = forkBalconies(id, x, z)
  if (stacks) {
    if (!stacks.length) return
    for (let n = 0; n < 5; n++)
      for (const u of [1.45, 7.51, 9.72, 23.72, 25.88, 31.9]) pane(u, n)
    for (const [j, { u, width, first }] of stacks.entries()) {
      if (!first) {
        loggia(u, width, pairs[j - 1])
        continue
      }
      const finishes = j ? [0, 1, 0, 1, 4] : [0, 1, 4, 0, 4]
      for (let n = 0; n < 5; n++) {
        const open = n >= first && finishes[n] < 4
        pane(u, n, 1.917, open ? (j ? -1 : 1) : 0)
        if (n >= first) balcony(u, n, finishes[n], width)
      }
    }
    return
  }
  // Photo 186305. Preserve the cable runs, the two anchors and the
  // grated basement hood at the foot of the windowless end wall.
  if (six && L < 14 && forward) {
    const mid = L * .814, top = eaves - .119
    if (numberTile != null) {
      box(1.43, 2.36, .031, .79, .595, .072, 0x4d5356)
      image(numberTile, 1.43, 2.08, .75, .56, .075)
    }
    tube([L * .81, top, .183], [L * .806, 1.62, .183], .019)
    for (const h of [8.97, 13.12]) box(L * .66, h, .069, .21, .22, .14, 0x504940)
    tube([L * .706, top, .09], [L * .71, 2.04, .09], .014)
    tube([L * .71, 2.04, .09], [mid, 1.59, .09], .014)
    box(mid, 0.824, 0.645, 2.041, 1.464, 1.291, 0x837e72)
    box(mid, 1.583, 0.685, 2.17, 0.079, 1.37, 0xbbb5a9)
    box(mid + 0.25, 1.13, 1.29, 1.05, 0.618, 0.066, 0x242524)
    for (let j = 0; j < 7; j++) box(mid - 0.23 + j * 0.157, 1.126, 1.34, 0.032, 0.66, 0.03, 0x8c8780)
    tube([L * 0.533, 1.66, 0.11], [mid, 1.66, 0.11], 0.04, 0x4d4743)
    tube([L * 0.533, 1.66, 0.11], [L * 0.533, 0.28, 0.11], 0.039, 0x4d4743)
    return
  }
  // The service end of No. 6 has a shallower stack with a diamond
  // grille across the third floor, followed by the small stair lights.
  if (six && !forward && L > 9 && L < 11 && x > 1010) {
    loggia(1.956, 3.17, [0x68554a, 0xb9b4ad, 0x61716c, 0xd3d0ca, 0x969787], .324)
    for (let n = 0; n < 5; n++) {
      pane(5.24, n, 1.917)
      if (n) pane(8.482, n, .994)
    }
    const y = .585 + 2 * 2.945
    for (let i = 0; i < 4; i++) {
      const l = .45 + i * .753
      for (const s of [-1, 1])
        tube([l, y + 1.96 - .85 * s, .307], [l + .753, y + 1.96 + .85 * s, .307], .014)
    }
    box(8.61, 1.14, 0.074, 1.176, 2.235, 0.122, 0x483430)
    box(8.61, 1.11, 0.14, 1.034, 2.155, 0.035, 0x604549)
    box(8.253, 1.049, .165, .09, .328, .027, 0x382e2d)
    for (const h of [.948, 1.15]) box(8.253, h, .203, .033, .033, .089, 0x8a877b)
    box(8.253, 1.049, .23, .034, .238, .035, 0x9a998d)
    for (const h of [.42, 1.83]) box(9.13, h, .161, .041, .135, .052, 0x796660)
    box(8.61, .052, .131, 1.18, .104, .264, 0x80786e)
    box(8.61, 2.326, 0.092, 1.6, 0.134, 0.171, 0x93918d)
    return
  }
  if (L < 14 && doors.length) {
    // The mapped entrances are close to the returns. The two middle
    // bays continue to ground level between their separate canopies.
    const porch = six ? { w: 1.13, d: 1.449, canopy: 0x554e47 } : { w: 1.22, d: 1.37 }
    for (const { u } of doors) {
      const top = entry(u, 20, porch)
      for (const sign of [-1, 1]) {
        const x = u + sign * (porch.w / 2 + .275)
        box(x, top - .59, .045, .126, .227, .098, 0x504c46)
      }
    }
    const bays = six ? [.79, 3.584, 7.79, 11.41] : [L / 8, L * .375, L * .625, L * .875]
    for (let n = 0; n < 5; n++) {
      for (const [j, u] of bays.entries()) {
        const stair = j === 0 || j === 3
        if (n || !stair) pane(u, n, stair ? .994 : 1.346)
      }
    }
    if (six) {
      tube([0, 3.12, .117], [L, 3.12, .117], .028, 0x4c493f)
      for (const u of [.28, 4.91, 9.03, L - .28]) box(u, 3.12, .068, .05, .082, .136, 0x514d45)
      box(.24, 3.64, .046, .161, .246, .11, 0x4e4c43)
      tube([.24, 3.64, .02], [.24, 4.12, .733], .043)
      box(.24, 4.12, .788, .239, .142, .406, 0x413e39)
      box(.24, 4.044, .788, .191, .024, .328, 0xe5d9bb)
    }
    return
  }
  if (five && L < 14 && forward && L > 10) {
    pipe(L - .305)
    return
  }
  if (five && !forward && L > 11.9 && L < 14) {
    // Recessed anchors, surface pipe and house number on the
    // exposed north gable above the diagonal footpath.
    for (const u of [2.391, 6.172, 10.02])
      for (let k = 1; k <= 5; k++) {
        box(u, k * 2.94 - 0.216, 0.042, 0.103, 0.117, 0.069, 0x4c4339)
        shadow(u, k * 2.94 - 0.206, 0.19, 0.19)
      }
    for (const u of [1.19, 10.76]) {
      tube([u, 0.34, 0.232], [u, 3.26, 0.232], 0.058, 0x807666)
      for (let i = 0; i < 3; i++) box(u, 0.83 + i, 0.149, 0.161, 0.056, 0.189, 0x575449)
    }
    tube([0.05, 3.26, 0.232], [L - 0.08, 3.26, 0.232], 0.056, 0x7e7059)
    tube([1.21, 3.83, 0.021], [1.21, 4.26, 0.872], 0.036)
    box(1.21, 4.22, 0.89, 0.268, 0.124, 0.451, 0x555751)
    box(1.21, 4.144, 0.89, 0.222, 0.057, 0.361, 0xddd7be)
    if (numberTile != null) {
      box(.59, 2.582, .049, .765, .578, .103, 0x244269)
      image(numberTile, .59, 2.312, .72, .54, .108)
    }
    for (const u of [3.29, 8.93]) {
      box(u, 0.351, 0.074, 0.687, 0.253, 0.147, 0x373533)
      for (let i = 0; i < 6; i++) box(u - 0.259 + i * 0.105, 0.35, 0.178, 0.024, 0.258, 0.03, 0x686861)
    }
    return
  }
  if (L < 14) {
    for (let n = 0; n < 5; n++) {
      pane(L * .173, n, .994)
      pane(L * .449, n, 1.917)
    }
    loggia(L * .782, 3.13)
    return
  }
  const modules = Math.round(L / 3.16)
  for (let j = 0; j < modules; j++) {
    const u = (L * (j + .5)) / modules
    if (j % 6 === 3) loggia(u, 2.938)
    else for (let n = 0; n < 5; n++) pane(u, n, 1.917)
  }
}
