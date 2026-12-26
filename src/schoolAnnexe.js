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
    const clay = tint(orange, i % 2 ? 1 : .97)
    box(long / 2, 1.01, .02, long + .04, .05, .07, 0x5c4a40)
    // A dark coping runs round the flat roof.
    box(long / 2, top + .05, -.06, long + .2, .3, .3, 0x4b4643)

    const street = x === 991.8, front = x === 987.1
    const windows = street ? annexeWindows : long > 6 ? [long * .3, long * .7] : []
    // Carry the bond around the reveals. The half-brick setback of the
    // white sashes and the folds of the sill are estimates.
    const span = 1.26, sill = 2.6, h = 1.45, inset = .135
    let start = 0
    for (const u of windows) {
      const l = u - span / 2, r = u + span / 2
      wall(start, l, 1, top, clay)
      wall(l, r, 1, sill, clay)
      wall(l, r, sill + h, top, clay)
      start = r
      wall(l - .06, r + .06, 1.04, sill - .06, tint(brown, 1.12), .025)
      const pane = d => [local(l, sill, d), local(r, sill, d), local(r, sill + h, d), local(l, sill + h, d)]
      const outer = pane(0), inner = pane(-inset)
      solid.face(inner, 0x2a3036)
      for (const k of [1, 3]) {
        const j = (k + 1) % 4, a = k === 1 ? r : l, b = a + (k === 1 ? inset : -inset)
        brick.face([outer[k], inner[k], inner[j], outer[j]], tint(orange, .63),
          [a / 4.16, (outer[k].y - base) / 3.08, b / 4.16, (outer[k].y - base) / 3.08,
           b / 4.16, (outer[j].y - base) / 3.08, a / 4.16, (outer[j].y - base) / 3.08])
      }
      solid.face([outer[2], inner[2], inner[3], outer[3]], 0x625449)
      for (const s of [-1, 1]) box(u + s * (span / 2 - .03), sill + h / 2, -.106, .065, h, .07, 0xd8d6cd)
      for (const y of [.03, h - .03]) box(u, sill + y, -.106, span, .065, .07, 0xd8d6cd)
      box(u + .16, sill + h / 2, -.099, .05, h, .08, 0xd8d6cd)
      solid.face([local(l, sill - .035, .117), local(r, sill - .035, .117), inner[1], inner[0]], 0xc6c1b6)
      box(u, sill - .053, .117, span + .12, .045, .022, 0x9a958a)
    }
    wall(start, long, 1, top, clay)
    if (front) {
      // The drive drops across the red doors. Keep one level threshold,
      // then taper the apron down to the surveyed grade along its outer edge.
      const w = 3.1, u = long / 2, half = w / 2 + .2
      const grade = (v, d) => { const p = local(u + v, 0, d); return H(p.x, p.z) - base }
      const foot = Math.max(grade(-half, 0), grade(half, 0)) + .034
      const apron = s => local(u + s * half, grade(s * half, 1.45) + .03, 1.45)
      const ramp = [apron(-1), apron(1), local(u + half, foot, 0), local(u - half, foot, 0)]
      solid.face(ramp, 0x958c80)
      for (let i = 0; i < 4; i++) {
        const p = ramp[i], q = ramp[(i + 1) % 4]
        solid.face([p, q, q.clone().setY(base + low), p.clone().setY(base + low)], 0x79756d)
      }
      const h = 4.2 - foot
      box(u, foot + h / 2, .03, w + .24, h + .16, .1, 0x6e4a45)
      for (const s of [-1, 1]) {
        const leaf = u + s * w / 4, hinge = u + s * (w / 2 - .02)
        box(leaf, foot + h / 2 + .02, .09, w / 2 - .03, h - .1, .05, s === 1 ? 0xb9736a : 0xb36d64)
        for (const y of [foot + .33, foot + h / 2, 3.8]) box(leaf, y, .13, w / 2 - .12, .07, .04, 0x9d5d55)
        for (const y of [foot + .52, 3.5]) {
          box(hinge - s * .103, y, .127, .296, .118, .023, 0x71453c)
          rod(local(hinge, y - .12, .15), local(hinge, y + .12, .15), .029, 0x5a403b)
        }
        box(leaf, foot + .097, .119, w / 2 - .04, .073, .031, 0x78483f)
      }
      for (const y of [1.5, 1.9]) rod(local(u + .084, y, .11), local(u + .084, y, .206), .019, 0x3d3a38)
      rod(local(u + .084, 1.5, .206), local(u + .084, 1.9, .206), .018, 0x3d3a38)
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
