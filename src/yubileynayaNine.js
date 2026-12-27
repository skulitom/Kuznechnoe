import { streetBrick } from './gagarinaOne.js'
import { pierced } from './shopKit.js'

// 1-528КП-10, 9 Yubileynaya. The shop at the east gable wraps onto
// both long walls. The last mapped shop overlaps the return, while
// the little shop at the other end of the street has its own fascia.
export function shopRuns(shops, bays, L) {
  const runs = []
  for (const [l, r] of shops) {
    let left = l, right = r
    // Stop the trim on a pier, clear of either jamb of the wide displays.
    for (const { u } of bays) {
      if (u < l - .4 || u > r + .4) continue
      left = Math.min(left, u - 1.34)
      right = Math.max(right, u + 1.34)
    }
    const last = runs.at(-1)
    if (last && left <= last[1]) last[1] = Math.max(last[1], right)
    else runs.push([Math.max(0, left), Math.min(L, right)])
  }
  return runs
}

export function yubileynayaNine({
  L, floor, n, pitch, eaves, local, face, solid, bricks, image, roomImage, shadow, box, numberTile,
}) {
  // The stair landings straddle the floor line. Split below their
  // sills so the lower part of the opening isn't filled with brick.
  const tops = Array.from({ length: n }, (_, i) => i === n - 1 ? eaves : floor + pitch * (i + 1) - .34)
  const wall = streetBrick({ local, solid, bricks, L, eaves }, tops)
  const ground = []
  function window({ i, u, pane, sill, width, height, stair, onBalcony, shopWindow }) {
    const top = sill + height
    const slab = floor + i * pitch + .02 + .147 / 2
    // The first divider in the three-light atlas window is at pixel 94,
    // cropped by 2.5 percent on either side (fittings in masonry.js).
    const leaf = onBalcony ? width * (94 - 6.4) / 243.2 : 0
    const d = wall.open(i, u, width, sill, top, onBalcony ? -1 : 0, leaf, slab)
    if (!i) ground.push({ left: u - width / 2, right: u + width / 2, sill, top })
    if (stair) image(3, u, sill, width, height, d, 0xcbd0c9)
    else if (shopWindow) image(16 + pane % 4, u, sill, width, height, d)
    else roomImage(pane, u, sill, width, height, d)

    const frame = shopWindow ? 0x395f4d : 0xb2aca2
    const centre = u + leaf / 2 + (onBalcony ? .025 : 0), span = width - leaf
    box(u, top + .05, .048, width + .31, .1, .11, frame)
    box(centre, sill - .036, (d + .21) / 2, span + (onBalcony ? .05 : .14), .072, .21 - d, 0xc3bfb4)
    shadow(centre, sill - .072, span + .34, .32)
    if (onBalcony) {
      const x = u - span / 2, h = sill - slab
      box(x, slab + h / 2, d + .016, leaf, h, .032, 0xdddcd0)
      box(x, slab + h / 2, d + .038, leaf - .16, h - .16, .02, 0xb6b2a5)
      box(x, slab + .028, d / 2, leaf, .056, -d + .09, 0x867e74)
      box(x + leaf / 2, (slab + top) / 2, d + .023, .053, top - slab, .046, 0xe3e1d8)
      box(x + leaf / 2 - .031, sill + .31, d + .065, .028, .157, .059, 0x766c60)
    }
  }
  function shopEnd() {
    for (const u of [L * .25, L * .75]) {
      const w = 2.31, sill = .98, top = 2.3
      const d = wall.open(0, u, w, sill, top)
      ground.push({ left: u - w / 2, right: u + w / 2, sill, top })
      image(24, u, sill, w, top - sill, d)
      for (const side of [-1, 1])
        box(u + w / 2 * side, (sill + top) / 2, -.012, .076, top - sill, .256, 0x59635a)
      box(u, top + .052, .042, w + .2, .105, .29, 0x305844)
      box(u, sill - .061, .066, w + .25, .122, .412, 0x716956)
      shadow(u, sill - .12, w + .53, .32)
    }
    // The raised berry sign and enamel house plate have solid returns.
    box(L * .25, 2.79, .075, 2.61, .77, .16, 0x662635)
    image(25, L * .25, 2.435, 2.52, .71, .167)
    box(L - .75, 2.625, .055, .78, .616, .122, 0x394e48)
    image(numberTile, L - .75, 2.34, .73, .57, .124)
  }
  function finish(shops) {
    wall.finish()
    // Clip the red bands as well as the backing wall. Keep each course
    // on the same UV origin as it crosses a pier or passes under a sill.
    for (const [l, r] of shops) {
      const openings = ground.filter(g => g.left >= l && g.right <= r)
      for (let y = .52; y < 3.16; y += .271) {
        const holes = openings.filter(g => g.sill < y + .124 && g.top > y)
        pierced(l, r, y, y + .124, holes, (a, b, lo, hi) => {
          const s = a / 10.4, t = b / 10.4, v = lo / 2.1, w = hi / 2.1
          bricks.face(face(a, b, lo, hi, .012), 0xde9780, [s, v, t, v, t, w, s, w])
        })
      }
    }
  }
  return { window, shopEnd, finish }
}
