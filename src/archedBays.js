import { innerDoor } from './terraceBalconies.js'

// 1 Ladozhskaya, facing Pionerskaya. Two pairs on each wing and one
// in the setback. Keep the eight open balconies and their planter boxes.
// The individual enclosures and door positions are estimates.
const spacing = 3.14, span = spacing - .12, edge = 1.04
const grey = 0x82848b, chalk = 0xd0d0cc, metal = 0x64615e

// The underside returns to the slab along a curve. Stop both the
// glazing and the slab behind it so no straight edge cuts across it.
// Fan each half out from the top corner, and share vertices along the
// soffit to keep the changing normal smooth in the light.
const front = [5, 12, 11], soffit = []
for (let i = 0; i < 10; i++) {
  front.push(i, i + 1, i < 5 ? 11 : 12)
  soffit.push(i, i + 11, i + 12, i, i + 12, i + 1)
}
function arch({ local, solid }, u, y) {
  const point = (i, h, d) => local(u + span * (i / 10 - .5), y + h, d)
  const arc = d => Array.from({ length: 11 }, (_, i) => point(i, -.72 + .61 * (1 - (i / 5 - 1) ** 2), d))
  const lip = arc(1.21)
  solid.face([...lip, point(0, .85, 1.21), point(10, .85, 1.21)], chalk, null, front)
  solid.face([...lip, ...arc(edge)], 0x777879, null, soffit)
  solid.face([point(0, .0795, edge), point(10, .0795, edge), point(10, .85, edge), point(0, .85, edge)], 0x908b82)
}

function planter({ box, solid, local }, u, y, sign) {
  const mid = u - sign * .32
  box(mid, y + 1.004, 1.11, 1.93, .18, .263, 0x744e3d)
  box(mid, y + 1.10, 1.11, 2, .036, .293, 0x9f6a4b)
  // Pairs of bent leaves come up through the rim at different heights.
  for (let i = -4; i <= 4; i++) {
    const x = mid + i * .212, h = .22 + .08 * Math.cos(i * 2 + y)
    for (const s of [-1, 1]) {
      const p = (a, b, d) => local(x + a * s, y + 1.102 + h * b, 1.11 + d * s)
      solid.face([p(0, 0, 0), p(.14, .42, .07), p(.18, .91, .144), p(.025, .71, .06)],
        s === 1 ? 0x667337 : 0x434e28)
    }
  }
}

export function archedBays(data) {
  const { L, x, z, floor, pitch, n, local, face, solid, at, box, tiled } = data
  const { window, loggiaWindow } = tiled.panels(data)
  const door = { local, solid, box, ...tiled.brickWindows(data) }
  const pairs = L > 20 ? 2 : 1, width = L / pairs, roof = floor + n * pitch
  const openings = []
  for (let k = 0; k < pairs; k++) {
    const mid = width * (k + .5)
    // Continuous webs meet the underside of the cap and follow the bank
    // down to the low end of the eastern wing.
    for (const u of [mid - spacing, mid, mid + spacing]) {
      const foot = Math.min(at(u, 0), at(u, 1.225)) - .24, top = roof - .0795
      box(u, (top + foot) / 2, .61, .12, top - foot, 1.23, 0xb4b4ac)
    }
    for (const sign of [-1, 1])
      box(mid + sign * 3.41, (roof + floor) / 2, .132, .49, roof - floor, .36, grey)
    box(mid, roof, .62, 6.49, .159, 1.284, chalk)
    for (let j = 0; j < n; j++) {
      const y = floor + j * pitch
      box(mid, y, edge / 2, 2 * spacing, .159, edge, 0x938e87)
      box(mid, y + .882, 1.107, 2 * spacing, .064, .315, metal)
      for (const sign of [-1, 1]) {
        const u = mid + sign * 4.84, sill = y + .86, head = sill + 1.56
        // End the exposed floor band at the pier, clear of the door behind it.
        const band = width / 2 - 3.41, strip = mid + sign * (3.41 + band / 2)
        if (j < 2) box(strip, y + .16, .054, band, .19, .101, grey)
        else solid.face(face(strip - band / 2, strip + band / 2, y + .065, y + .255, .024), grey)
        const hole = { u, n: j, left: u - 1.09, right: u + 1.09, sill, head }
        openings.push(hole)
        window(hole)
        // The centre light occupies 42% of the shared three-light sash.
        // Only the lower two floors need physical relief over the paint.
        if (j < 2) for (const side of [-1, 1])
          box(u + side * .21 * 2.18, (sill + head) / 2, -.092, .056, head - sill, .058, 0xd8d3c6)

        const center = mid + sign * spacing / 2
        arch(data, center, y)
        if ((j * 3 + k * 2 + sign + Math.floor(j / 3) + pairs) % 5 === 0) {
          innerDoor(door, center, span, y, pitch, j, sign)
          planter(data, center, y, sign)
        } else {
          // Timber and replacement frames. Set the projecting bars on
          // the painted divisions of each three-, four- or five-light cell.
          const cell = (Math.floor(x + z) + 2 * k + j + (sign + 1) / 2) % 4
          const lights = [4, 5, 3, 5][cell], trim = cell === 1 ? 0x856450 : 0xd2d1c6
          const low = y + .914, high = y + pitch - .0795
          loggiaWindow(center, j, span, low, high, .979, cell)
          for (let i = 1; i < lights; i++)
            box(center + (i / lights - .5) * span, (high + low) / 2, 1.003,
              cell === 1 ? .075 : .055, high - low, .064, trim)
        }
      }
    }
  }
  panelsAround(data, openings, 4 * pairs)
}

// The staircases project into the courtyard. Use each short return as
// a full panel so that its seam meets the corner of the projecting wall.
function panelsAround({ tiled, concrete, face, L, floor, eaves, pitch }, openings, panels) {
  tiled.around(0, L, floor + .025, eaves, openings, (l, r, a, b) => {
    const s = panels * l / L, t = panels * r / L, lo = (a - floor) / pitch, hi = (b - floor) / pitch
    concrete.face(face(l, r, a, b), 0xe2e5e5, [s, lo, t, lo, t, hi, s, hi])
  })
}

export function panelYard(data, bays) {
  const { L, n, pitch, floor, box, tiled } = data
  const { window } = tiled.panels(data), openings = []
  for (const { u, wide, stair } of bays) {
    // Paired landing casements over each of the four entrances. Keep
    // the painted green stair behind them clear of apartment silhouettes.
    const w = stair ? 1.19 : wide ? 2.13 : 1.58
    for (let i = stair ? 1 : 0; i < n; i++) {
      const sill = floor + i * pitch + (stair ? -.28 : .84)
      const head = sill + (stair ? 1.25 : 1.59)
      const left = u - w / 2, right = u + w / 2
      const opening = { left, right, u, sill, head, n: i, stair, landing: stair ? i % 2 : null }
      openings.push(opening)
      window(opening)
      if (stair) {
        box(left + w * .32, (sill + head) / 2, -.086, .064, head - sill, .074, 0xd4d0bf)
        box(u, head + .048, .036, w + .22, .096, .105, 0xa3a7a2)
      }
    }
  }
  panelsAround(data, openings, Math.max(1, Math.round(L / 3.16)))
}
