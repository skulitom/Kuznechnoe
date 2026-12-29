import { Color } from 'three'
import { movingPart } from './playgroundPlan.js'
import { paving } from './paving.js'
import { sportsSurface } from './stadiumSurface.js'
import {
  field,
  court,
  school,
  post,
  goalLine,
  goalFrame,
  seats,
  sideNet,
  courtPost,
  courtNet,
  courtRim,
  exercisePosts,
  exerciseRails,
  sportLift,
  touchLine,
  yardLinks,
  yardCircle,
} from './stadiumPlan.js'

export function courtBaskets({ frame, rod }) {
  const white = 0xf5f4e6, iron = 0x405054
  const { at, height, radius, tube } = courtRim
  const hoop = frame(court.x, court.height + sportLift, court.z, court.angle)
  for (const side of [-1, 1]) {
    const q = (x, y, z) => hoop.local(side * x, y, z)
    const t = (x, y, z, w, h, d, color) => hoop.box(side * x, y, z, w, h, d, color)
    t(courtPost, 1.81, 0, 0.16, 3.62, 0.16, 0x235668)
    for (const z of [-0.53, 0.53]) {
      rod(q(courtPost, 2.42, 0), q(10.95, 3.31, z), 0.045, 0x235668)
      rod(q(courtPost, 3.59, 0), q(10.95, 3.69, z), 0.039, 0x235668)
    }
    t(10.91, 3.46, 0, 0.085, 1.11, 1.81, white)
    for (const sign of [-1, 1]) {
      t(10.855, 3.46, 0.86 * sign, 0.03, 1.1, 0.052, iron)
      t(10.855, 3.46 + sign * 0.514, 0, 0.03, 0.05, 1.76, iron)
      t(10.852, 3.29, 0.29 * sign, 0.03, 0.445, 0.042, 0xb5432a)
      t(10.852, 3.29 + sign * 0.213, 0, 0.03, 0.04, 0.6, 0xb5432a)
    }
    t(10.77, height, 0, 0.2, 0.07, 0.12, 0xce461d)
    const ring = (i, y = height, r = radius) =>
      q(at + r * Math.cos((i * Math.PI) / 8), y, r * Math.sin((i * Math.PI) / 8))
    for (let i = 0; i < 16; i++) rod(ring(i), ring(i + 1), tube, 0xe34e1c)
    movingPart(hoop, courtNet(side), [side * at, height, 0], [0, 0, -side], () => {
      for (let i = 0; i < 16; i++)
        for (const d of [-2, 2]) rod(ring(i), ring(i + d, height - .37, .147), .006, white)
    })
  }
}

export function stadium(parts) {
  const { scene, frame, rod, H, strip, footway, apron, gravel, plants, Batch, surface, fences } = parts
  sportsSurface(parts)
  const white = 0xf5f4e6,
    green = 0x29594f
  const { local, box } = frame(field.x, field.height + sportLift, field.z, field.angle)
  const nets = new Batch()
  function web(quad, w, h, color = 0xfffcec) {
    nets.face(quad, color, [0, 0, w, 0, w, h, 0, h])
  }

  const { bar, roof, depth } = goalFrame
  for (const end of [-1, 1]) {
    const p = (x, y, d = 0) => local(x, y, end * (goalLine + d))
    // A shallow roof, swept back stays, and an open mouth on the pitch side.
    for (const x of [-post, post]) {
      rod(p(x, 0), p(x, bar), 0.062, white)
      rod(p(x, bar), p(x, bar, roof), 0.033, white)
      rod(p(x, bar, roof), p(x, 0.04, depth), 0.034, white)
      rod(p(x, 0.04), p(x, 0.04, depth), 0.038, white)
      nets.face([p(x, 0.04), p(x, 0.04, depth), p(x, bar, roof), p(x, bar)], white, [0, 0, 16, 0, 6, 20, 0, 20])
    }
    rod(p(-post, bar), p(post, bar), 0.062, white)
    rod(p(-post, 0.04, depth), p(post, 0.04, depth), 0.038, white)
    rod(p(-post, bar, roof), p(post, bar, roof), 0.021, white)
    web([p(-post, 0, depth), p(post, 0, depth), p(post, bar, roof), p(-post, bar, roof)], 60, 22)
    web([p(-post, bar), p(post, bar), p(post, bar, roof), p(-post, bar, roof)], 60, 6)
    // Ball stops leave a gap behind the goal and room to run around both sides.
    for (let i = -3; i <= 3; i++) {
      rod(p(i * 3.5, -0.05, 4.5), p(i * 3.5, 5.12, 4.5), 0.063, green)
      if (i === 3) continue
      const a = i * 3.5,
        b = a + 3.5
      for (const y of [0.12, 2.52, 5.03]) rod(p(a, y, 4.5), p(b, y, 4.5), 0.029, green)
      web([p(a, 0.12, 4.5), p(b, 0.12, 4.5), p(b, 5.03, 4.5), p(a, 5.03, 4.5)], 23, 33, 0x3e6a63)
    }
    for (const side of [-1, 1]) {
      const x = touchLine * side
      rod(p(x, 0.01), p(x, 1.61), 0.024, white)
      parts.solid.face(
        [p(x, 1.61), p(x + 0.44 * side, 1.48, 0.05), p(x + 0.51 * side, 1.2, 0.09), p(x, 1.25)],
        0xea5822,
      )
    }
  }
  // The green side fence is visible end-on from the rocks.
  const { u, height, runs } = sideNet
  for (const [a, b] of runs) {
    for (let v = a; v <= b; v += 3)
      rod(local(u, -.07, v), local(u, height + .09, v), .059, green)
    for (const y of [.14, height / 2, height])
      rod(local(u, y, a), local(u, y, b), .029, green)
    web([local(u, .14, a), local(u, .14, b), local(u, height, b), local(u, height, a)],
      (b - a) * 9, 31, 0x376356)
  }
  fences?.(nets)
  const netTexture = surface(64, 64, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 3, 64)
    c.fillRect(0, 0, 64, 3)
  })
  const net = nets.finish(scene, netTexture, { transparent: true, depthWrite: false, opacity: 0.88, userData: { net: true } })
  net.renderOrder = 1

  for (const v of seats) {
    for (const w of [-1.43, 1.43]) {
      box(34.62, 0.22, v + w, 0.47, 0.44, 0.088, green)
      box(34.82, 0.58, v + w, 0.064, 0.72, 0.064, green)
    }
    for (const t of [-1, 0, 1]) {
      const tint = [0x995b32, 0xc18044, 0xb46b3c][t + 1]
      box(34.55 + t * 0.17, 0.42, v, 0.15, 0.082, 3.8, tint)
      box(34.77, 0.78 + t * 0.138, v, 0.075, 0.112, 3.8, tint)
    }
  }
  // Exercise bars on the dark pad behind the southern goal.
  for (const [u, v, h, r] of exercisePosts) rod(local(u, 0, v), local(u, h, v), r, green)
  for (const [u, start, end, h, r] of exerciseRails) rod(local(u, h, start), local(u, h, end), r, 0xf0a63b)

  courtBaskets(parts)

  // Keep the drive and the existing paths. Add the last links to the two courts.
  for (const link of yardLinks) strip(footway, link, 1.76, 0.065, 0xd4cfc1, 3)
  const apronAt = (u, v) => school.point(u, v)
  // The pale paved assembly area at the inside corner of the main school. Two sides end under the drive.
  const assembly = [[34, 1.6], [73, 1.6], [73, -4], [64.8, -13], [61.9, -14.9], [58.1, -15.4], [34, -15.4]]
  paving(gravel, assembly.map(([u, v]) => [...apronAt(u, v), u / 5.1, v / 5.1]), 0.05, new Color(0xd9a184), H)
  strip(footway, [apronAt(33.4, -13), apronAt(33.4, 10)], 2.13, 0.061, 0xd2c8b3, 3.55)
  // A circular widening where the paths meet.
  const [cx, cz] = yardCircle
  function polar(i, r) {
    const x = cx + r * Math.cos((i * Math.PI) / 16),
      z = cz + r * Math.sin((i * Math.PI) / 16)
    return [x, H(x, z) + 0.082, z]
  }
  for (let i = 0; i < 32; i++) {
    for (const [a, b] of [
      [0, 1.82],
      [1.82, 3.55],
    ]) {
      const corners = [polar(i, a), polar(i, b), polar(i + 1, b), polar(i + 1, a)]
      apron.face(
        corners,
        0xc6bfae,
        corners.flatMap(([x, , z]) => [x / 4, z / 4]),
      )
    }
  }
  for (const [u, v, h] of [
    [19, 31, 4.8],
    [28, 34, 5.7],
    [38, 18, 4.6],
    [45, 35, 5.8],
    [61, 16, 4.8],
    [71, 20, 5.3],
    [81, 32, 5.4],
    [46, -7, 3.7],
    [58, -7, 3.4],
  ]) {
    const [x, z] = apronAt(u, v)
    plants.trees.push([x, z, h, 2])
    if (v < 0) {
      const planter = frame(x, H(x, z), z, school.angle)
      planter.box(0, -0.032, 0, 2, 0.36, 2, 0x797663)
      planter.box(0, 0.15, 0, 1.78, 0.04, 1.78, 0x594530)
    }
  }
}

// Roof vents follow the rows on the teaching wings and gym in the overhead view.
export function schoolVents(frame, y) {
  const { box } = frame(school.x, y, school.z, school.angle)
  for (const [u, v, n, dx, dz] of [
    [4, -49, 3, 7.1, 0],
    [5.8, -29, 5, 0, 6.2],
    [16, -29, 5, 0, 6.2],
    [26.5, -35, 7, 6.7, 0],
    [79, -25.8, 4, 6.4, 0],
    [90.5, -6.2, 4, 7.3, 0],
  ]) {
    for (let i = 0; i < n; i++) {
      const x = u + i * dx,
        z = v + i * dz
      // From the rock the three low cowls barely clear the parapet.
      const scale = u < 22 ? .55 : 1
      box(x, 0.13 * scale, z, 2.9 * scale, 0.28 * scale, 2.3 * scale, 0x696e71)
      box(x, 0.55 * scale, z, 2.32 * scale, 0.62 * scale, 1.87 * scale, 0xb1b0a2)
      box(x, 0.84 * scale, z, 2.15 * scale, 0.26 * scale, 1.74 * scale, 0x41494a)
      box(x, 1.04 * scale, z, 2.69 * scale, 0.14 * scale, 2.26 * scale, 0xc7c8c4)
    }
  }
}

// The north elevation faces the granite outcrop. The two darker stair
// towers rise above the roofline either side of the peach classroom bays.
export function schoolWing({ L, box, face, bricks, image, eaves, floor, pitch }) {
  const tower = 4.82, brick = 0x755043
  // Continue the school's brick bond through the reveals. Each stair
  // light has its own sill height, unlike the seven classroom stacks.
  const depth = -.16, white = 0xe9e6d9
  const course = (points, tint, l, r, lo, hi) => {
    const a = (lo - floor) * 10 / (eaves - floor), b = (hi - floor) * 10 / (eaves - floor)
    bricks.face(points, tint, [l / 5, a, r / 5, a, r / 5, b, l / 5, b])
  }
  function stack(l, r, tint, u, y, w, h, pane, step) {
    const a = u - w / 2, b = u + w / 2
    const skin = (x, end, low, top) => course(face(x, end, low, top), tint, x, end, low, top)
    skin(l, a, floor, eaves)
    skin(b, r, floor, eaves)
    let low = floor
    for (let j = 0; j < 3; j++) {
      const sill = y + pitch * j, head = sill + h
      skin(a, b, low, sill)
      low = head
      const front = face(a, b, sill, head), back = face(a, b, sill, head, depth)
      course([front[0], back[0], back[3], front[3]], tint, a, a - depth, sill, head)
      course([back[1], front[1], front[2], back[2]], tint, b + depth, b, sill, head)
      image((pane + j * step) % 8, u, sill, w, h, depth)
      box(u, head - .028, -.074, w, .056, .183, 0xbfb8aa)
      box(u, sill - .022, .019, w + .12, .069, .382, 0xcfc8bb)
      box(u, sill - .065, .202, w + .13, .045, .024, 0x978d80)
      if (h < 1) continue
      // Follow the front wing's paired casements and divided stair lights.
      if (w < 1) {
        for (const t of [.36, .68]) box(u, sill + h * t, depth + .024, w, .065, .063, white)
      } else {
        box(u, sill + h * .74, depth + .024, w, .067, .066, white)
        box(u, sill + h * .37, depth + .019, .072, .74 * h, .061, white)
      }
    }
    skin(a, b, low, eaves)
  }
  box(L / 2, eaves + .21, -.08, L - 2 * tower, .51, .22, 0x825249)
  box(L / 2, eaves + .49, -.08, L - 2 * tower, .066, .34, 0x4d4340)
  for (const mid of [tower / 2, L - tower / 2]) {
    box(mid, eaves + .8, -2.46, tower, 1.66, 4.92, brick)
    box(mid, eaves + 1.65, -2.46, tower + .23, .17, 5.15, 0x524848)
    box(mid, eaves + 1.75, -2.46, tower + .24, .05, 5.16, 0xabaeb0)
    stack(mid - tower / 2, mid, brick, mid - .84, 2.27, .88, .96, 3, 1)
    stack(mid, mid + tower / 2, brick, mid + .8, 1.7, .86, 2.13, 5, -1)
  }
  const bay = (L - 2 * tower) / 7
  for (let i = 0; i < 7; i++) {
    const l = tower + i * bay
    stack(l, l + bay, 0xffba85, l + bay / 2, floor + .89, 1.74, 1.85, 2 * i, 1)
  }
  for (const u of [tower, L - tower]) box(u, 6, .124, .136, 11.94, .15, 0x635850)
  box(L / 2, floor + 2 * pitch, .43, L - 2 * tower, .25, 1.04, 0x483f3b)
  box(L / 2, floor + 2 * pitch + .145, .43, L - 2 * tower, .06, 1.05, 0xb6b5b0)
}
