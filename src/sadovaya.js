import { oldPlaster } from './pionerskaya.js'
import { photoPlane } from './projection.js'
import { reveal } from './tiledPlan.js'

// Sadovaya 3, DomoPhoto 186259 (3dfxVoodoo3, CC BY-SA 4.0). The shop signs
// and the enamel number plate use their original cell in the court atlas.
const metal = 0x514d4b, ivory = 0xd9d3c4
const finish = { tint: 0xe9b978, bare: 0xb7946e }

export function sadovaya(side) {
  const { L, doors, box, eaves, art, wall, at, terrace, shadow, local, solid, concrete, tiled, tube, pipe, rod } = side
  const end = L < 16, front = doors.length > 0
  const openings = [], glaze = tiled.plasterWindows(side)
  function sash(u, sill, w, h, kind) {
    const fanlight = kind === 'fanlight', single = kind === 'single'
    const left = u - w / 2, right = u + w / 2, head = sill + h
    const opening = { u, left, right, sill, head, n: sill < 3 ? 0 : 1, single: single || fanlight }
    openings.push(opening)
    glaze(opening, sill)
    // The outer frame sits against the return, leaving just two faces of
    // each rail exposed. The central post stops below the fanlight.
    const d = .048 - reveal
    const trim = (a, b, x, y) => solid.face([local(a, x, d), local(b, x, d), local(b, y, d), local(a, y, d)], ivory)
    for (const [edge, inner] of [[left, left + .058], [right, right - .058]]) {
      trim(edge, inner, sill, head)
      solid.face([local(inner, sill, d), local(inner, head, d), local(inner, head, -reveal), local(inner, sill, -reveal)], ivory)
    }
    for (const [edge, inner] of [[sill, sill + .058], [head, head - .058]]) {
      trim(left + .058, right - .058, edge, inner)
      solid.face([local(left, inner, d), local(right, inner, d), local(right, inner, -reveal), local(left, inner, -reveal)], ivory)
    }
    const meeting = fanlight ? head - .47 : head
    if (fanlight) box(u, meeting, .027 - reveal, w - .116, .069, .065, ivory)
    if (!single) box(u, (meeting + sill) / 2, .023 - reveal, .063, meeting - sill, .059, ivory)
    box(u, sill - .037, .13, w + .278, .074, .266, ivory)
    box(u, sill - .124, .079, w + .127, .105, .164, 0xbba67f)
  }

  if (front) {
    sash(2.37, 4.69, 1.085, 1.455, 'fanlight')
    sash(6.35, 4.69, 1.055, 1.455, 'fanlight')
    for (const [u, w] of [[9.63, 1.056], [12.8, 1.085], [16.42, 1.035], [19.63, 1], [22.58, 1.05], [25.8, 1.023]])
      sash(u, 4.69, w, 1.455, u === 9.63 || u === 19.63 ? 'single' : 'pair')
    for (const u of [12.84, 16.43, 22.62, 25.85]) sash(u, 1.37, 1.045, 1.42)
  } else {
    // Continue the existing estimates for the yard and end elevations.
    const count = end ? 2 : 8
    for (let i = 0; i < count; i++)
      for (let n = 0; n < 2; n++) sash((i + .5) * L / count, .84 + n * 3.14, 1.21, 1.67)
  }
  oldPlaster(finish, { L, low: .585, high: eaves, local, concrete, solid, tiled, openings })

  box(L / 2, eaves - 0.232, 0.107, L, 0.118, 0.311, 0xd5b68b)
  // The stone cheeks seen above the cornice in 186259 have sloping
  // flashing at the foot. Carry them back into the hip, closing the sides.
  for (const u of end ? [L / 2] : [L * .24, L * .508, L * .76]) {
    const lintel = eaves + 1.06
    box(u, eaves + .545, -1.98, 1.31, 1.01, 2.46, 0x8b7b67)
    box(u, lintel, -1.98, 1.46, .112, 2.63, 0x66625e)
    box(u, lintel - .058, -.687, 1.45, .122, .084, 0x8d8980)
    box(u, eaves + .64, -.746, .744, .566, .06, 0x403b35)
    for (let i = 0; i < 5; i++) box(u, eaves + .422 + .108 * i, -.703, .73, .045, .065, 0x68625b)
    box(u, eaves + .288, -.75, 1.46, .081, .34, 0x61584e)
  }
  if (!front) {
    // The dishes and their wall brackets clear the moving sashes.
    for (const u of end ? [L - 0.62] : [.7, 6.57, 10.84, 17.32, 21.29]) {
      const y = 3.32 + 0.826 * Math.sin(u)
      tube([u, y - 0.37, 0.012], [u, y, 0.468], 0.034)
      tube([u, y, 0.365], [u + 0.066, y + 0.077, 0.457], 0.349, 0xe2e0da)
      tube([u, y - 0.239, 0.464], [u + 0.089, y + 0.072, 0.722], 0.018)
    }
    pipe(0.249)
    return
  }

  // Flaking paint exposes the brickwork beneath two dormers. Follow its
  // outline in narrow strips to leave the window reveals clear.
  const sample = photoPlane([236, 270], [1402, 408], [1402, 705], [236, 724])
  function peeling(rows) {
    const count = rows.length - 1
    function point(s, t) {
      const [y, l, r] = rows[Math.round(t * count)]
      return [l + s * (r - l), y]
    }
    art.add((s, t) => local(...point(s, t), .012), (s, t) => {
      const [u, y] = point(s, t)
      const [x, v] = sample(u / L, (eaves - .17 - y) / (eaves - .34))
      return [1536 + x, 2880 + v]
    }, 2, count)
  }
  peeling([[6.71, 12.81, 15.24], [6.38, 13.26, 15.17], [6.18, 13.45, 15.08],
    [5.73, 13.55, 14.74], [5.19, 13.61, 14.58], [4.98, 13.69, 14.42], [4.64, 13.7, 13.97]])
  peeling([[6.71, 17.93, 21.12], [6.46, 18.14, 21.42], [6.22, 18.36, 21.32]])
  peeling([[6.22, 18.36, 19.06], [5.86, 18.67, 18.95]])
  peeling([[6.22, 20.21, 21.32], [6.02, 20.45, 21.24], [5.98, 20.7, 20.86]])

  // Crop each board separately so no part of the old wall shows through.
  function board(u, y, w, h, l, t, r, b) {
    box(u, y, .034, w + .044, h + .044, .07, ivory)
    wall(7, [[l, t], [r, t], [r, b], [l, b]], u - w / 2, w, y - h / 2, y + h / 2, .073, 1, 1)
  }
  board(.86, 2.61, .96, .302, 263, 548, 321, 568)
  board(1.46, 2.12, .29, .393, 319, 579, 337, 603)
  board(4.03, 2.27, 1.009, 1.517, 441, 532, 497, 621)
  board(5.23, 2.27, .932, 1.517, 511, 534, 560, 622)

  // Brown rolling shutters. Each blade laps over the one below, leaving a
  // dark narrow edge under the fold. The smaller one sits on a stone sill.
  for (const [u, w, bottom, top] of [[2.41, 1.435, .14, 2.96], [6.36, 1.115, 1.36, 2.97]]) {
    const l = u - w / 2, r = u + w / 2
    for (const x of [l, r]) box(x, (bottom + top) / 2, .085, .063, top - bottom, .129, 0x40332c)
    box(u, top, .106, w + .16, .118, .182, 0x49372c)
    box(u, bottom, .092, w + .079, .069, .126, metal)
    if (bottom > 1) box(u, bottom - .064, .129, w + .226, .085, .273, ivory)
    const count = Math.round((top - bottom) / .095), rise = (top - bottom) / count
    for (let j = 0; j < count; j++) {
      const y = bottom + j * rise
      const blade = (a, b, c, d, color) => solid.face([local(l, y + a, b), local(r, y + a, b), local(r, y + c, d), local(l, y + c, d)], color)
      blade(0, .064, .017, .09, 0x281d1c)
      blade(.017, .09, rise, .064, j % 3 ? 0x48372f : 0x493933)
    }
  }
  for (const [i, u] of [2.41, 9.61, 19.83].entries()) {
    const y = Math.max(0.065, at(u, 1.15) + 0.06)
    terrace(u, 0, 1.92, 2.96)
    if (i > 0) {
      box(u, y - .087, .103, 1.4, .174, .225, 0x878073)
      box(u, y + 1.032, .061, 1.32, 2.12, .135, 0x673b2c)
      box(u, y + 1.039, 0.133, 1.135, 2.056, 0.03, 0x492a25)
      for (const h of [.93, 1.14]) tube([u + .419, y + h, .13], [u + .419, y + h, .264], .021, 0x9d8868)
      tube([u + .419, y + .93, .264], [u + .419, y + 1.14, .264], .022, 0xb69e78)
      for (const h of [.38, 1.79]) box(u - .549, y + h, .156, .059, .149, .046, metal)
    }
    const top = i === 0 ? 3.09 : 2.58
    const point = (n, w) => local(u - 1.01 + n * 0.2525, top + 0.486 * Math.sin((n * Math.PI) / 8) - 0.214 * w, w)
    if (!i)
      for (const n of [2, 4, 6]) rod(local(u, top - .214, 1), point(n, 1), .019, metal)
    for (let j = 0; j < 8; j++) {
      solid.face([point(j, 0), point(j, 1), point(j + 1, 1), point(j + 1, 0)], i ? 0x60543f : 0x824a27)
      rod(point(j, 1), point(j + 1, 1), 0.032, metal)
    }
    for (const v of [u - 1, u + 1]) {
      tube([v, top, .015], [v, top - .214, 1], .029)
      tube([v, top - .85, .025], [v, top, .025], .032)
      const bracket = j => [v, top - .858 + .666 * Math.sin(j * Math.PI / 12), .922 - .866 * Math.cos(j * Math.PI / 12)]
      for (let j = 0; j < 6; j++) tube(bracket(j), bracket(j + 1), .021)
    }
    tube([u - 1, top - .214, 1], [u + 1, top - .214, 1], .026)
    shadow(u, top, 2.44, 1.45)
  }
  tube([4.64, 3.35, .18], [20.55, 3.35, .18], .034, 0xdbccad)
  tube([20.55, 3.35, .18], [20.55, 3.35, 0], .034, 0xdbccad)
  for (const x of [4.64, 8.71, 18.7]) {
    tube([x, .4, .18], [x, 3.35, .18], .029, 0xc6ae81)
    tube([x, .4, 0], [x, .4, .18], .029, 0xc6ae81)
    for (const h of [.71, 2.81]) box(x, h, .103, .089, .042, .198, metal)
  }
  pipe(L - 0.12)
}
