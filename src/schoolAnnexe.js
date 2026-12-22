// The low brick annexe on the drive from Molodyozhnaya to the school. Its street side and the
// doors come from the street view of 29 August 2019, its brick colours from the one of 2025.
// The walls behind it are estimates.
export const annexeId = 1302596861
const top = 5.7
// Four windows on the street side: metres from its south corner.
export const annexeWindows = [1.75, 4.6, 7.45, 10.3]

export function schoolAnnexe(ring, { H, frame, brick, solid, tops, rod, Color }) {
  const base = H(993.8, -367)
  const orange = [2.5, 3.5, 1.9], brown = [.56, 1.5, 2.6]
  const tint = (c, k = 1) => new Color(...c.map((v) => v * k))
  for (const [i, [x, z]] of ring.entries()) {
    const [X, Z] = ring[(i + 1) % ring.length], long = Math.hypot(X - x, Z - z)
    const side = frame(x, base, z, Math.atan2(Z - z, X - x)), { local, box } = side
    const low = Math.min(H(x, z), H(X, Z), H((x + X) / 2, (z + Z) / 2)) - base - .4
    const wall = (a, b, from, to, c, out = 0) => brick.face(
      [local(a, from, out), local(b, from, out), local(b, to, out), local(a, to, out)], c,
      [a / 4.16, from / 3.08, b / 4.16, from / 3.08, b / 4.16, to / 3.08, a / 4.16, to / 3.08])
    wall(0, long, low, 1, tint(brown))
    wall(0, long, 1, top, tint(orange, i % 2 ? 1 : .97))
    box(long / 2, 1.01, .02, long + .04, .05, .07, 0x5c4a40)
    // A dark coping runs round the flat roof.
    box(long / 2, top + .05, -.06, long + .2, .3, .3, 0x4b4643)

    const street = x === 991.8, front = x === 987.1
    const windows = street ? annexeWindows : long > 6 ? [long * .3, long * .7] : []
    for (const u of windows) {
      const w = 1.26, sill = 2.6, h = 1.45
      wall(u - w / 2 - .06, u + w / 2 + .06, 1.04, sill - .06, tint(brown, 1.12), .025)
      solid.face([local(u - w / 2, sill, .03), local(u + w / 2, sill, .03), local(u + w / 2, sill + h, .03), local(u - w / 2, sill + h, .03)], 0x2a3036)
      for (const s of [-1, 1]) box(u + s * (w / 2 - .03), sill + h / 2, .05, .065, h, .07, 0xd8d6cd)
      for (const y of [.03, h - .03]) box(u, sill + y, .05, w, .065, .07, 0xd8d6cd)
      box(u + .16, sill + h / 2, .05, .05, h, .06, 0xd8d6cd)
      box(u, sill - .04, .09, w + .12, .045, .2, 0xb7b3a9)
    }
    if (front) {
      // Faded red metal doors, nearly as high as the wall, for a lorry to back up to.
      const w = 3.1, h = 4.2, u = long / 2
      box(u, h / 2, .03, w + .24, h + .16, .1, 0x6e4a45)
      for (const s of [-1, 1]) {
        box(u + s * w / 4, h / 2 + .02, .09, w / 2 - .03, h - .1, .05, 0xb9736a)
        for (const y of [.35, h / 2, h - .4]) box(u + s * w / 4, y, .13, w / 2 - .12, .07, .04, 0x9d5d55)
        for (const y of [.6, h - .7]) rod(local(u + s * (w / 2 - .02), y - .12, .13), local(u + s * (w / 2 - .02), y + .12, .13), .028, 0x5a403b)
      }
      rod(local(u + .06, 1.5, .14), local(u + .06, 1.9, .14), .018, 0x3d3a38)
      box(u, .04, .75, w + .5, .14, 1.4, 0x8f8a80)
    }
    if (street) {
      const pipe = long - .2
      rod(local(pipe, .3, .1), local(pipe, top - .1, .1), .05, 0x8b8d89)
      rod(local(pipe, .3, .1), local(pipe, .12, .34), .05, 0x8b8d89)
    }
  }
  const roof = ring.map(([x, z]) => frame(x, base, z, 0).local(0, top + .06, 0))
  tops.face(roof, 0x77756f, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
}
