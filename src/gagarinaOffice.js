import { officeDoor, officePorch } from './gagarinaCourt.js'
import { doorParts } from './doorParts.js'
import { pierced } from './shopKit.js'

// Gagarina 5A, DomoPhoto 186304. Keep the two rows of office windows,
// the narrow stair-end lights and the steel stair up to the service door.
// The red tint follows the masonry between the windows in the photograph.
export function gagarinaOffice({
  L, angle, base, local, forward, eaves, bricks, solid, image, box, shadow, entry, pipe, tube, numberTile,
}, steps) {
  const holes = [[], []], depth = -.16
  function opening(n, u, w, sill, top) {
    const l = u - w / 2, r = u + w / 2
    holes[n].push({ left: l, right: r, sill, top })
    function reveal(a, b, c, d, colour) {
      solid.face([local(a, b, 0), local(c, d, 0), local(c, d, depth), local(a, b, depth)], colour)
    }
    reveal(l, sill, l, top, 0xb59884)
    reveal(r, top, r, sill, 0xb59884)
    reveal(l, top, r, top, 0x826353)
    reveal(r, sill, l, sill, 0xc9c4b8)
    box(u, top + .055, .051, w + .32, .11, .129, 0xbcb5a8)
  }
  // The same casement module along both wings with half-drawn and
  // lowered blinds. Use the ordinary glazing atlas so the office glass
  // catches the sky without the silhouettes of the apartment windows.
  const blinds = [1, 0, 3, 1, 6, 1, 3, 0, 1, 1, 6]
  function window(j, n, u, w, sill, top) {
    const style = blinds[(j + n * 4 + (forward ? 0 : 6)) % blinds.length]
    opening(n, u, w, sill, top)
    image(style + (w > 1.5 ? 8 : 0), u, sill, w, top - sill, depth)
    box(u, sill - .038, .019, w + .14, .076, .36, 0xc6c3bb)
    shadow(u, sill - .076, w + .42, .39)
  }
  if (L > 14) {
    const door = officeDoor(L)
    for (let j = 0; j < 15; j++) {
      const u = 3.39 + j * (L - 6.44) / 14
      for (let n = 0; n < 2; n++) {
        if (!n && forward && Math.abs(u - door) < 2.14) continue
        const sill = 1.246 + n * 3.17
        window(j, n, u, 2.012, sill, sill + 1.917)
      }
    }
    if (forward) {
      entry(door, 22, officePorch)
      if (numberTile != null) {
        box(door - 1.5, 2.18, .026, .792, .602, .06, 0x3e4650)
        image(numberTile, door - 1.5, 1.898, .752, .564, .064)
      }
    }
    pipe(.317)
  } else if (forward) {
    for (const [j, u] of [1.54, 3.83, 6.14].entries()) {
      window(j, 0, u, 1.32, .93, 3.15)
      if (j !== 1) window(j, 1, u, 1.32, 4.154, 6.32)
    }
    const landing = 3.9355
    opening(1, 3.83, 1.28, landing, 6.34)
    image(21, 3.83, landing, 1.28, 6.34 - landing, depth)
    doorParts(box, 3.83, landing, depth, 1.28, 6.34 - landing, 21)
    outsideStair({ angle, base, local, box, tube }, steps)
  } else {
    for (const [j, u] of [2.5, 6, 9.5].entries()) {
      window(j, 0, u, 1.917, 1.271, 2.761)
      window(j, 1, u, 1.917, 4.216, 5.706)
    }
  }
  // A common origin keeps the mortar courses level through the piers
  // and around the corners, even where the window heights differ.
  for (let n = 0; n < 2; n++) {
    pierced(0, L, n ? 3.55 : .585, n ? eaves : 3.55, holes[n], (l, r, a, b) => {
      const quad = [local(l, a, 0), local(r, a, 0), local(r, b, 0), local(l, b, 0)]
      const s = l / 10.4, t = r / 10.4, y = a / 2.1, top = b / 2.1
      bricks.face(quad, 0xd08c72, [s, y, t, y, t, top, s, top])
    })
  }
}

// Keep the stair, landing and roof ladder in the positions used by
// eastLayout.js and ladders.js.
function outsideStair({ angle, base, local, box, tube }, steps) {
  for (let i = 0; i < 19; i++) {
    const a = 8.67 - i * 0.233,
      y = 0.16 + i * 0.208
    // The landing takes the place of the top tread.
    if (i < 18) box(a, y, 0.599, 0.244, 0.063, 1.09, 0x785034)
    steps.add(local(a, 0, 0.599), angle, 0.234, 1.092, base + y + 0.0315)
    if (i % 3 === 0) box(a, y + 0.497, 1.126, 0.037, 0.966, 0.039, 0x755838)
  }
  for (const z of [0.043, 1.114]) tube([8.78, 0.025, z], [4.51, 3.788, z], 0.067, 0x705034)
  tube([8.69, 1.132, 1.12], [4.33, 4.945, 1.12], 0.036, 0xc7a439)
  box(3.87, 3.874, 0.576, 1.47, 0.123, 1.172, 0x746351)
  steps.add(local(3.87, 0, 0.576), angle, 1.47, 1.172, base + 3.9355)
  for (let i = 0; i < 5; i++) box(3.23 + i * 0.245, 4.41, 1.114, 0.042, 0.971, 0.037, 0xc7a439)
  box(3.86, 4.911, 1.114, 1.444, 0.056, 0.044, 0xc7a439)
  for (const a of [3.21, 4.08]) {
    tube([a, 4.01, 1.248], [a, 8.347, 1.248], 0.033)
    tube([a, 8.347, 1.248], [a, 8.664, 0.874], 0.033)
    tube([a, 8.664, 0.874], [a, 7.34, -0.27], 0.033)
  }
  for (let i = 0; i < 13; i++)
    tube([3.21, 4.134 + i * 0.32, 1.226], [4.08, 4.134 + i * 0.32, 1.226], 0.018)
  // Return the handrail to the wall at the closed end of the landing.
  box(3.131, 4.911, .56, .044, .056, 1.128, 0xc7a439)
  for (const d of [.23, .54, .85]) box(3.131, 4.41, d, .041, .971, .036, 0x8d6f3c)
}
