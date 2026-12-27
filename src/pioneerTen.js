// Pionerskaya 10. The metalwork follows 3dfxVoodoo3's DomoPhoto 186296
// (CC BY-SA 4.0). The bare rafters are over the recessed centre only.
const iron = 0x473633
export function pioneerTen({ side, upper, box, local, solid, rod }) {
  const { angle, length: L, doors } = side
  if (L < 3) return
  const bar = (a, b, r, c = iron) => rod(local(...a), local(...b), r, c)

  // Three separate lights behind projecting stops. Leave the two red
  // header courses of the added attic exposed between window groups.
  const groups = L < 15 ? 2 : Math.round(L / 5)
  for (let j = 0; j < groups; j++) {
    const u = L > 10 && L < 15 ? (j ? L - 2.42 : 2.42) : L * (j + .5) / groups
    const y = upper + .838, trim = j % 3 === 2 ? 0x77523c : 0xb5ae98
    box(u, y, .058, 2.22, 1.004, .084, 0x51493d)
    for (let i = 0; i < 3; i++)
      box(u + .682 * (i - 1), y, .098, .636, .814, .024, [0x343b4a, 0x45546b, 0x505461, 0x323644][(i + j) % 4])
    for (const x of [-1.023, -.341, .341, 1.023]) box(u + x, y, .126, .062, .91, .114, trim)
    box(u, y + .439, .119, 2.13, .086, .152, trim)
    box(u, y - .423, .133, 2.13, .062, .121, trim)
    box(u, y - .473, .148, 2.21, .058, .264, 0x878578)
  }
  if (doors.length) {
    // The ledger and the two transverse ties connect all twelve projecting
    // beams. Four iron stays bear on the wall just above the service pipe.
    const span = L - 8.96, mid = L / 2
    box(mid, 4.175, .078, span + .38, .233, .184, 0x51443b)
    for (const z of [1.14, 2.17]) box(mid, 4.099, z, span + .21, .063, .081, 0x59453b)
    for (let i = 0; i < 12; i++) {
      const x = 4.48 + span * i / 11
      box(x, 4.19, 1.16, .118, .142, 2.39, [0x594338, 0x694839, 0x4a3833][i % 3])
      if (i % 4 === 0 || i === 11) {
        box(x, 3.99, .055, .135, .173, .097, iron)
        bar([x, 3.961, .069], [x, 4.124, 1.14], .024)
      }
    }
    return
  }
  if (L >= 15 || Math.cos(angle) <= .9) return

  // Each lower window has a shallow guard. The two upper bays open
  // onto a common deck with a red underside and a folded metal edge.
  const mid = L / 2
  for (const x of [mid - 1.48, mid + 1.48]) guard(x, 1.87, 1.424, .178, 5)
  box(mid, 4.541, .696, 4.53, .178, 1.489, 0x994935)
  box(mid, 4.536, 1.445, 4.55, .197, .059, 0x797568)
  box(mid, 4.596, 1.469, 4.58, .049, .071, 0xa39680)
  for (const k of [-1, 1]) box(mid + k * 2.253, 4.54, .706, .058, .192, 1.475, 0x726b60)
  for (let j = -6; j <= 6; j++) box(mid + j * .352, 4.429, .686, .062, .069, 1.465, iron)
  guard(mid, 4.63, 4.38, 1.342, 15)
  if (side.x < 1190) pioneerDish({ box, local, bar, solid }, 1.06, 4.26, 0xc6c5b9)

  function guard(u, y, width, d, count) {
    const deck = d > 1, left = u - width / 2, step = width / count
    const top = y + (deck ? 1.034 : .814)
    for (const h of [y + .057, top])
      bar([left, h, d], [left + width, h, d], h === top ? .029 : .018)
    for (const x of [left, left + width]) {
      bar([x, top, -.015], [x, top, d], .028)
      if (deck) {
        bar([x, y + .057, 0], [x, y + .057, d], .018)
        for (let j = 1; j < 7; j++) bar([x, y, d * j / 7], [x, top, d * j / 7], .014)
      }
    }
    for (let j = 0; j <= count; j++) {
      const x = left + step * j
      if (j % 5 === 0) {
        bar([x, y - .018, d], [x, top, d], .029)
        box(x, y + .029, d, .081, .076, .085, iron)
      } else {
        // A shallow bow at the foot of each upright.
        const foot = [x, y + .057, d], bend = [x, y + .206, d + .067], neck = [x, y + .367, d]
        bar(foot, bend, .014)
        bar(bend, neck, .014)
        bar(neck, [x, top, d], .014)
      }
      if (j === count) continue
      // Mirror the curls between uprights. The two strips touch at
      // the centre of the bay and share one face in the solid batch.
      const radius = step / 4 - .004
      for (const [h, sign] of [[y + .367, 1], [top, -1]]) {
        const pts = [], triangles = []
        for (const dir of [-1, 1]) {
          const pin = dir === 1 ? x : x + step
          for (let i = 0; i <= 8; i++) {
            const a = i * Math.PI / 5, v = pts.length
            for (const r of [radius - .008, radius + .008])
              pts.push(local(pin + dir * (radius - r * Math.cos(a)), h + sign * (.077 + r * Math.sin(a)), d))
            if (i) triangles.push(v - 2, v - 1, v, v, v - 1, v + 1)
          }
        }
        solid.face(pts, iron, null, triangles)
      }
    }
  }
}

// One dish on the west wing of No. 10, a red one above
// the continuous balcony of No. 14. The arm starts at the low rim.
export function pioneerDish({ box, local, bar, solid }, x, y, colour) {
  const hub = [x, y, .438]
  box(x, y - .147, .047, .163, .416, .125, iron)
  bar([x, y, .064], hub, .036)
  bar([x, y - .289, .064], hub, .023)
  const point = (k, r, back = 0) => {
    const a = k * Math.PI / 8, h = Math.sin(a) * r
    return [x + .39 * Math.cos(a) * r, y + .417 * h, .438 + .094 * r * r - .097 * h - back]
  }
  for (let i = 0; i < 16; i++) {
    const a = local(...point(i, .5)), b = local(...point(i + 1, .5))
    const c = local(...point(i, 1)), e = local(...point(i + 1, 1))
    solid.face([local(...hub), a, b], colour, null, [0, 1, 2])
    solid.face([a, c, e, b], colour)
    solid.face([c, local(...point(i, 1, .029)), local(...point(i + 1, 1, .029)), e], 0x837f73)
  }
  const feed = [x, y - .097, .992]
  bar(point(12, 1), feed, .018)
  bar(feed, [x, y - .014, .917], .047, 0x6c7172)
}
