import { streetBrick } from './gagarinaOne.js'
import { shoppingFront } from './retailCourt.js'
import { photoWall } from './projection.js'
import { pierced } from './shopKit.js'
import { doorParts } from './doorParts.js'

// 1 Yubileynaya. The taller ground floor separates the shops from four
// floors of brick apartments. The lintels, landing lights and service grilles
// follow DomoPhoto 186260 (3dfxVoodoo3, CC BY-SA 4.0, see licenses.txt).
const course = 4.04, pitch = 2.94, iron = 0x514e48
export function tradingBlock(ctx, skin) {
  const { L, box, local, doors, pipe, entry, shadow, tube, image, gaps, eaves, brickWindow, stairWindow, at } = ctx
  const wall = streetBrick(ctx, [course + pitch, course + pitch * 2, course + pitch * 3, eaves], course)
  function bay(u, stair = false) {
    const width = stair ? 2.16 : 1.54
    for (let n = 0; n < 4; n++) {
      const floor = course + pitch * n, sill = floor + (stair ? .31 : .84), head = floor + 2.42
      const d = wall.open(n, u, width, sill, head)
      if (stair) {
        // The highest landing has a glazed fanlight. On the three lower
        // landings the head is boarded over above the same two mullions.
        const split = head - .63
        stairWindow(u, n, width, sill, split, d)
        if (n === 3) stairWindow(u, 0, width, split, head, d)
        else box(u, (split + head) / 2, d + .02, width, head - split, .041, 0xc5c5bf)
        for (const sign of [-1, 1])
          box(u + sign * width * .18, (sill + split) / 2, d + .033, .074, split - sill, .067, 0xdbdcd3)
        box(u, split, d + .041, width, .077, .093, 0xdadcd4)
      } else brickWindow(u, n, width, sill, head, d)
      box(u, head + .08, .029, width + .38, .16, .094, 0xaaa69b)
      box(u, sill - .035, (d + .186) / 2, width + .15, .07, .186 - d, 0xbfbdb5)
      shadow(u, sill - .07, width + .35, .265)
    }
  }
  function run(from, to, count) {
    for (let j = 0; j < count; j++) bay(from + (j + .5) * (to - from) / count)
  }
  // The shop in sweetShop.js supplies its own door and six windows.
  box(L / 2, course, .132, L, .189, .264, 0x857e76)
  if (!doors.length) {
    if (L >= 14) shoppingFront(ctx, L, gaps)
    run(0, L, L < 14 ? 4 : 23)
  } else {
    let from = 0
    for (const [i, { u }] of doors.entries()) {
      run(from, u - 1.613, i ? 5 : 2)
      bay(u, true)
      from = u + 1.613
      pipe(u - 1.794)
      box(u, 16.497, -4.36, .272, 1.411, 5.36, 0xb8b9b1)
      box(u, 17.214, -4.36, .361, .072, 5.5, 0x575656)
      const top = entry(u, 21, { d: 1.86, w: 1.526, threshold: .664, canopy: 0x565d5f })
      const level = top - 2.389, grip = level + .964
      for (const dir of [-1, 1]) {
        const x = u + dir * .997, low = at(x, 2.961)
        // Both rails land on the step, with the outer post set into
        // the paving. Square pickets fit between the rails.
        box(x, (level + top) / 2, 1.797, .067, top - level, .067, iron)
        for (const y of [level + .052, grip]) box(x, y, .954, .049, .049, 1.686, iron)
        tube([x, grip, 1.797], [x, low + 1.04, 2.961], .026, iron)
        box(x, low + .47, 2.961, .065, 1.14, .065, iron)
        for (let j = 0; j < 9; j++) box(x, level + .508, .232 + j * .175, .026, .912, .026, iron)
      }
    }
    run(from, L, 2)
  }
  wall.finish()

  // The back of the shop has full-height displays at the east and
  // barred high windows by the delivery entrance at the west.
  const holes = [...gaps]
  if (doors.length) {
    const photo = photoWall(skin, local)
    const service = L - 3.14
    box(service, 1.202, .192, 1.876, 2.564, .193, 0xedeae1)
    image(21, service, .163, 1.57, 2.134, .296)
    doorParts(box, service, .163, .296, 1.57, 2.134, 21)
    // The shallow pitched hood stays underneath both neighbouring grilles.
    box(service, .032, .30, 1.84, .262, .61, 0x88837d)
    box(service, 2.406, .618, 2.244, .078, 1.32, iron)
    const ridge = local(service, 2.647, 1.308)
    for (const sign of [-1, 1]) {
      const x = service + sign * 1.143, edge = local(x, 2.445, 1.308)
      ctx.solid.face([local(service, 2.647, 0), ridge, edge, local(x, 2.445, 0)], 0x565d5f)
      ctx.solid.face([ridge, edge, local(service, 2.445, 1.308)], 0x403f3d, null, [0, 1, 2])
    }
    for (let j = 0; j < 22; j++) {
      const u = (j + .5) * L / 22
      if (doors.some(d => Math.abs(u - d.u) < 2.46)) continue
      const grille = u > 42, width = grille ? 1.72 : 2.78
      const sill = grille ? 2.73 : .72, top = grille ? 3.34 : 3.454
      holes.push({ left: u - width / 2, right: u + width / 2, sill, top })
      if (grille) photo(5, [[1351, 597], [1402, 596], [1402, 613], [1351, 614]], u - width / 2, width, sill, top, -.064, 1, 1)
      else image(16 + j % 4, u, sill, width, top - sill, -.064, 0x999e9d)
      const trim = grille ? iron : 0x586462
      for (const sign of [-1, 1]) box(u + sign * width / 2, (sill + top) / 2, .027, .07, top - sill, .195, trim)
      box(u, top, .027, width + .07, .07, .195, trim)
      box(u, sill, .066, width + .132, .08, .27, 0xb8b2a7)
    }
  }
  pierced(0, L, -.316, course, holes, (l, r, lo, hi) =>
    box((l + r) / 2, (lo + hi) / 2, .029, r - l, hi - lo, .062, 0xddd6c7))
  // Keep the raised bands out of the door leaves and glazing.
  if (!gaps.length) {
    const breaks = [...holes, ...doors.map(({ u }) => ({ left: u - .91, right: u + .91, top: 3.3 }))]
    for (let i = 0; i < 4; i++) {
      const y = .62 + .833 * i
      const cuts = breaks.filter(b => (b.sill ?? 0) < y + .058 && b.top > y - .058)
      pierced(0, L, y - .058, y + .058, cuts, (l, r, lo, hi) =>
        box((l + r) / 2, (lo + hi) / 2, .094, r - l, hi - lo, .194, 0xa5a19b))
    }
  }
}
