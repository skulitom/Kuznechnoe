import { dormId, dormPorch } from './crossroads.js'
import { cornerCanopy } from './westLayout.js'

// The steps at the south end of No. 11 are a cut into the lawn, separate
// from the three stairwell entrances on the long side of the building.
export function bankSteps(at, add) {
  const u = 9.49, toe = 5.22, count = 5, run = 0.43
  const bottom = at(u, toe)
  const top = at(u, 0.3) + 0.07
  const rise = (top - bottom) / count
  for (let i = 0; i < count; i++)
    add(u, toe - (i + 0.5) * run, run, bottom + (i + 1) * rise)
  const depth = toe - count * run
  add(u, depth / 2, depth, top)
  return { u, toe, depth, top, bottom }
}

function southEnd({ box, local, at, terrace, image, shadow, base, side, rod, steps, solid }) {
  const iron = 0x383937, blue = 0x427381
  const bank = bankSteps(at, (u, w, d, y) => {
    box(u, y - 0.21, w, 1.74, 0.42, d, 0x74726b)
    if (d < 1) box(u, y - 0.021, w + d / 2, 1.772, 0.05, 0.056, 0xb4afa4)
    steps.add(local(u, 0, w), side.angle, 1.74, d, base + y)
  })
  // The upper path turns under the awning to the yard entrances.
  const end = bank.u - 0.87
  terrace((end - 1.84) / 2, 0, end + 1.84, 2.13)
  for (const edge of [bank.u - 0.92, bank.u + 0.92]) {
    const low = local(edge, bank.bottom + 0.13, bank.toe)
    const high = local(edge, bank.top + 0.06, bank.depth)
    rod(low, high, 0.068, 0x928e80)
  }
  for (const x of [2.28, 11.73]) {
    box(x, 0.68, 0.045, 0.61, 0.29, 0.052, 0x2d3133)
    for (let i = -3; i <= 3; i++) box(x + i * 0.081, 0.68, 0.084, 0.016, 0.29, 0.03, iron)
  }
  const u = 6.54
  for (let i = 0; i < 3; i++) {
    const sill = 1.37 + 2.96 * i
    image([9, 12, 10][i], u, sill, 2.05, 1.55)
    box(u, sill - 0.04, 0.095, 2.19, 0.076, 0.21, 0xbab5a6)
    if (i === 1) image(3, u - 1.45, sill - 0.71, 0.77, 2.26)
  }
  const mid = u - 0.37
  shadow(mid, 3.56, 3.92, 2.13)
  box(mid, 3.55, 0.56, 3.38, 0.17, 1.2, 0x85827e)
  for (const sign of [-1, 1]) {
    const end = mid + sign * 1.61
    box(end, 4.11, 0.55, 0.065, 0.91, 1.12, 0x385765)
    box(end, 4.68, 0.56, 0.042, 0.046, 1.16, iron)
    rod(local(end, 3.65, 1.12), local(end, 4.7, 1.12), 0.03, iron)
    rod(local(end, 3.43, 0.92), local(end, 2.98, 0.04), 0.043, iron)
  }
  box(mid, 4.1, 1.12, 3.2, 0.91, 0.068, blue)
  for (let i = 1; i < 21; i++)
    box(mid - 1.61 + 3.22 * i / 21, 4.15, 1.16, 0.028, 1.06, 0.026, 0x30464b)
  box(mid, 4.68, 1.14, 3.29, 0.043, 0.049, iron)

  // Sheet roof wrapping the yard corner, open underneath.
  const outer = 2.65
  const p = (x, w) => local(x, 2.97 - 0.16 * w, w)
  solid.face([p(-0.71, 0), p(3.74, 0), p(3.74, outer), p(-0.71, outer)], 0x686967)
  box(1.515, 2.5, outer, 4.48, 0.16, 0.078, 0x783e30)
  for (let x = -0.68; x < 3.76; x += 0.44) rod(p(x, 0), p(x, outer), 0.023, 0x82847f)
  shadow(1.74, 2.93, 4.1, 2.65)
  for (const x of cornerCanopy.posts) {
    const w = cornerCanopy.depth
    rod(local(x, at(x, w) - 0.09, w), p(x, w), cornerCanopy.radius, iron)
    rod(local(x, 2.03, w), p(x, w - 0.74), 0.031, iron)
    rod(p(x, 0), p(x, outer), 0.052, iron)
  }
}

// Pale arched surround, recessed dark glass and a grille on the red brick
// vestibule. Keep the door aligned with its mapped entrance node.
function vestibule({ side, box, local, image, rod, solid, bricks, terrace }) {
  const { u, width, depth } = dormPorch(side)
  const door = side.doors[0].u
  const l = u - width / 2, r = u + width / 2
  const wall = (a, b, length) => {
    const pts = [a(-0.67), b(-0.67), b(3.25), a(3.25)]
    const n = length / 5.08
    bricks.face(pts, 0xa85439, [0, 0, n, 0, n, 3.3, 0, 3.3])
  }
  wall(y => local(l, y, depth), y => local(r, y, depth), width)
  for (const x of [l, r]) {
    wall(y => local(x, y, 0), y => local(x, y, depth), depth)
    const a = local(u, 3.99, -0.03), b = local(u, 3.99, depth + 0.25)
    const eave = w => local(x < u ? x - 0.24 : x + 0.24, 3.22, w)
    solid.face([a, b, eave(depth + 0.25), eave(-0.03)], 0xb4b9b5)
    solid.face([local(u, 3.99, depth), local(u, 3.24, depth), local(x, 3.24, depth)], 0x904536, null, [0, 1, 2])
    rod(b, eave(depth + 0.25), 0.076, 0xd6d2bf)
    for (let i = 0; i <= 9; i++) {
      const w = i * 0.33
      rod(local(u, 3.99, w), eave(w), 0.023, 0x858985)
    }
  }
  // The arch faces the highway, perpendicular to the entrance.
  const center = depth / 2, cream = 0xcebfab
  const here = (s, y, out = 0.05) => local(l - out, y, center + s)
  const point = a => here(0.53 * Math.cos(a), 2.25 + 0.53 * Math.sin(a))
  box(l - 0.05, 1.55, center, 0.059, 1.4, 1.06, 0x293336)
  for (let i = 0; i < 12; i++) {
    const a = point(i * Math.PI / 12), b = point((i + 1) * Math.PI / 12)
    solid.face([a, b, here(0, 2.25)], 0x293336, null, [0, 1, 2])
    rod(a, b, 0.074, cream)
  }
  for (const w of [center - 0.53, center + 0.53]) box(l - 0.05, 1.55, w, 0.14, 1.41, 0.14, cream)
  box(l - 0.09, 0.83, center, 0.19, 0.114, 1.29, cream)
  for (let i = -2; i <= 2; i++) {
    const s = i * 0.175
    rod(here(s, 0.85, 0.11), here(s, 2.25 + Math.sqrt(0.53 ** 2 - s ** 2), 0.11), 0.029, 0x82796e)
  }
  box(l - 0.11, 1.89, center, 0.034, 0.056, 1.06, cream)
  const z = depth + 0.045
  image(22, door, -0.08, 1.39, 2.41, z)
  box(door, 2.43, z + 0.36, 1.79, 0.11, 0.99, 0x56544b)
  terrace(door, 0, 1.83, depth + 1.18)
  for (const x of [1.93, 5.25, 9.53, 12.86]) {
    image(4, x, 4.25, 1.46, 1.54)
    if (x < l || x > r) image(1, x, 1.15, 1.46, 1.52)
  }
}

function roadside({ side, image, box, terrace }) {
  const door = side.doors[0].u
  for (let i = 0; i < 10; i++) {
    const x = side.length - 1.99 - 3.35 * i
    for (let n = 0; n < 2; n++) {
      const y = 1.15 + n * 3.01
      if (i < 3 || i > 5) {
        for (let k = 0; k < 10; k++)
          box(x, y + 0.08 + 0.163 * k, 0.021, 3.35, 0.151, 0.029, k % 2 ? 0x809080 : 0x889888)
      }
      if (!n && Math.abs(x - door) < 1.7) continue
      image((i * 5 + n) % 8, x, y, i % 3 ? 1.6 : 2.18, 1.62)
      box(x, y - 0.04, 0.092, i % 3 ? 1.73 : 2.31, 0.072, 0.2, 0xc4c2b9)
    }
  }
  image(21, door, 0.15, 1.54, 2.37)
  box(door, 2.59, 0.81, 2.53, 0.18, 1.74, 0x6a675f)
  terrace(door, 0, 2.37, 2.47)
}

export function cornerHome(ctx) {
  const { id, side } = ctx
  if (id === cornerCanopy.id && side.length < 16 && Math.cos(side.angle) > 0) southEnd(ctx)
  else if (id === dormId && side.doors.length && side.length < 16) vestibule(ctx)
  else if (id === dormId && side.doors.length && Math.cos(side.angle) < 0) roadside(ctx)
  else return false
  return true
}
