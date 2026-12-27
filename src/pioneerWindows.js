// Pionerskaya 10, 12 and 14. Positions and original timber frames from
// DomoPhoto 186296–98 (3dfxVoodoo3, CC BY-SA 4.0). The backs are estimates.
const stone = 0xd4cec2, timber = 0x593d31, white = 0xe6e4d9
export function pioneerWindows({ ten, twelve, end, L, front, angle, box, glaze }) {
  const openings = []
  // Each opening owns a single pane of glass for the lighting pass. The
  // mullions sit on the painted meeting rails, behind the plaster return.
  function sash(u, sill, w, h, trim = white, transom = false, deck) {
    const left = u - w / 2, right = u + w / 2, head = sill + h
    const n = sill < 4 ? 0 : 1
    const opening = { left, right, sill: deck ?? sill, head, u, n }
    openings.push(opening)
    glaze(opening, sill)
    const tall = head - opening.sill, y = head - tall / 2
    const posts = w > 1.8 ? [.29, .71] : [.5]
    for (const x of [left + .029, right - .029, ...posts.map(t => left + w * t)])
      box(x, y, -.095, .071, tall, .063, trim)
    for (const v of [sill + .029, head - .029])
      box(u, v, -.091, w, .062, .074, trim)
    if (transom) box(u, head - h * .285, -.084, w, .061, .082, trim)
    if (deck != null) {
      // A full-height leaf behind the guard. Only the fixed lights have
      // a sill, leaving the threshold level with the balcony deck.
      const width = w * posts[0], door = left + width / 2
      box(u, (deck + sill) / 2, -.102, w, sill - deck, .055, trim)
      box(door, (deck + sill) / 2, -.073, width - .125, sill - deck - .122, .026, trim === timber ? 0x412f26 : 0xbdb7a8)
      box(door, deck + .034, -.021, width, .068, .22, 0x92867b)
      box(left + width - .067, deck + 1.025, -.037, .024, .147, .079, 0x544b3f)
      box(u + width / 2, sill - .041, .052, w - width, .082, .237, stone)
    } else if (ten) {
      box(u, sill - .054, .142, 1.51, .108, .264, stone)
    } else {
      box(u, sill - .047, .13, w + .32, .094, .26, stone)
      box(u, sill - .141, .079, w + .18, .11, .16, 0xa29889)
      if (twelve) box(u, sill - .159, .111, w + .24, .046, .186, 0xc2bdaf)
    }
  }

  if (L < 3) return openings
  if (twelve && front) {
    for (const [u, w] of [[2.35, 1.26], [6.12, 1.2], [9.32, 1.23], [12.76, 1.24], [16.15, 1.16]])
      sash(u, 4.73, w, 1.67, white, u !== 9.32)
    for (const [u, w] of [[2.41, 1.29], [6.16, 1.2], [12.86, 1.34], [16.25, 1.2]])
      sash(u, 1.65, w, 1.63, white, true)
  } else if (twelve && end) {
    sash(5.22, 4.65, 1.23, 1.7, 0xb7b6a9, true)
    sash(5.27, 1.63, 1.24, 1.61, 0xc8c6b8, true)
  } else if (!ten && front) {
    // The left apartment still has dark wood, the right one white frames.
    sash(3.41, 5.16, 2.23, 1.87, timber, true, 4.3595)
    sash(7.59, 5.16, 1.31, 1.87, timber, true)
    sash(11.89, 5.16, 1.36, 1.87)
    sash(16.21, 5.16, 2.24, 1.87, white, true, 4.3595)
    for (const [u, w] of [[3.29, 1.48], [6.74, 1.41], [13.65, 1.49], [17.22, 1.39]]) {
      sash(u, 1.77, w, 2.01)
      box(u, .53, .055, .31, .348, .08, 0x958b7e)
      box(u, .53, .097, .212, .254, .033, 0x4f423b)
    }
  } else if (!ten && end) {
    sash(5.86, 5.31, 1.37, 2.1, timber, true)
    sash(9.46, 5.33, 1.32, 2.1)
    sash(5.81, 1.64, 1.36, 1.99)
    sash(9.44, 1.64, 1.34, 1.99)
  } else {
    const short = L < 15, wing = ten && short && Math.cos(angle) > .9
    for (let level = 0; level < 2; level++) {
      const count = front ? 4 + level : wing ? 2 : short ? 1 : Math.round(L / 3.48)
      const gap = front && !level ? 2.72 : 0
      for (let j = 0; j < count; j++) {
        const u = wing ? L / 2 + (j ? 1.48 : -1.48) : gap + (L - gap * 2) * (.5 + j) / count
        const door = wing && level && j === 0
        const sill = (ten ? 1.87 : twelve ? 1.65 : 1.77) + level * (ten ? 3.15 : twelve ? 3.08 : 3.39)
        sash(u, sill, ten ? 1.306 : 1.32, 1.74, white, twelve || wing, door ? 4.63 : undefined)
      }
    }
  }
  return openings
}
