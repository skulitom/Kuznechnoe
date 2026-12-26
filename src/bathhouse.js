import * as T from 'three'
import { bathAxis, bathFlights, bathId, bathSlabs, middle, high, lower } from './bathPlan.js'
import { elevations } from './frontage.js'
import { doorParts } from './doorParts.js'

// The town name is all that can be made out above the trees. Keep the
// open steelwork visible between the letters and through the О. Outlines
// are in a 10 by 12 grid from the top left of each painted metal face.
function roofLetters(local, solid) {
  const oval = (w, h) => Array.from({ length: 20 }, (_, j) => [5 + w * Math.cos(j * Math.PI / 10), 6 + h * Math.sin(j * Math.PI / 10)])
  const shapes = {
    К: [[0,0],[2.3,0],[2.3,5],[3.3,5],[7,0],[9.8,0],[5.48,5.8],[10,12],[7.15,12],[3.55,7],[2.3,7],[2.3,12],[0,12]],
    У: [[0,0],[2.6,0],[5.25,6.1],[7.55,0],[10,0],[5.9,9.7],[5,11.2],[3.7,12],[1.45,12],[1.45,10],[2.9,10],[3.6,9.7],[4.05,8.95]],
    З: [[.3,3],[1,1.5],[2.4,.4],[4.6,0],[6.9,.22],[8.5,1],[9.3,2.35],[9.3,3.8],[8.7,5],[7.56,5.8],
      [9.05,6.6],[9.8,8],[9.6,9.7],[8.5,11.05],[6.8,11.8],[4.5,12],[2.1,11.5],[.8,10.4],[.1,8.6],[2.45,8.25],
      [3,9.35],[4,9.95],[5.8,10],[7.1,9.45],[7.38,8.2],[6.85,7.4],[5.6,7],[3.8,7],[3.8,5],[5.5,5],[6.65,4.55],
      [7,3.45],[6.65,2.5],[5.6,2],[4,2],[3,2.48],[2.5,3.35]],
    Н: [[0,0],[2.4,0],[2.4,4.8],[7.6,4.8],[7.6,0],[10,0],[10,12],[7.6,12],[7.6,7],[2.4,7],[2.4,12],[0,12]],
    Е: [[0,0],[9.6,0],[9.6,2],[2.4,2],[2.4,4.9],[9.1,4.9],[9.1,7],[2.4,7],[2.4,10],[9.8,10],[9.8,12],[0,12]],
    Ч: [[0,0],[2.4,0],[2.4,4.4],[2.75,5.35],[3.8,5.8],[5.65,5.8],[7.6,5.4],[7.6,0],[10,0],[10,12],[7.6,12],[7.6,7.55],[5.5,7.94],[3.2,7.94],[1.5,7.4],[.43,6.3],[0,4.85]],
    О: oval(5, 6),
  }
  for (const [i, name] of Array.from('КУЗНЕЧНОЕ').entries()) {
    const loops = [shapes[name]]
    if (name === 'О') loops.push(oval(2.62, 3.98).reverse())
    const outlines = loops.map(loop => loop.map(([x, y]) => new T.Vector2(x, 12 - y)))
    const triangles = T.ShapeUtils.triangulateShape(outlines[0], outlines.slice(1)).flat()
    const at = (p, d) => local(8.05 + i * .89 + p.x * .078, 34.73 + p.y * .075, d)
    const points = outlines.flat(), front = -.31, back = -.37
    solid.face(points.map(p => at(p, front)), 0x8d3934, null, triangles)
    solid.face(points.map(p => at(p, back)), 0x653733, null, triangles.slice().reverse())
    for (const loop of outlines) loop.forEach((p, j) => {
      const q = loop[(j + 1) % loop.length]
      solid.face([at(p, back), at(q, back), at(q, front), at(p, front)], 0x682d28)
    })
  }
}

// The two projecting wings, bare brick and roof line are visible from the
// junction. Windows behind the trees and along the rear are inferred.
export function bathhouse({
  data,
  frame,
  rod,
  solid,
  tops,
  apron,
  redWalls,
  glazing,
  atlas,
  steps,
}) {
  const ring = data.buildings.find(([id]) => id === bathId)?.[1]
  if (!ring) return
  const lintel = 0xd7cbbb,
    zinc = 0x898989,
    eave = 34.18
  for (const { x, z, angle, length: L } of elevations(ring, [])) {
    const { local, box } = frame(x, 0, z, angle)
    const front = L > 23,
      wing = L > 7.9 && L < 8.4
    const wall = (a, b, c, d, w = 0) => [local(a, c, w), local(b, c, w), local(b, d, w), local(a, d, w)]
    solid.face(wall(0, L, 24, 27.15), 0x655b53)
    redWalls.face(wall(0, L, 27.12, eave), 0xfffaf9, [0, 0, L / 4.16, 0, L / 4.16, 2.3, 0, 2.3])
    box(L * 0.5, 27.13, 0.025, L, 0.093, 0.106, 0x4d4542)
    box(L * 0.5, eave, -0.05, L + 0.16, 0.242, 0.33, zinc)
    box(L * 0.5, eave - 0.16, 0.025, L, 0.086, 0.094, 0x655959)
    if (L < 4.1) continue
    if (wing) {
      // Square, blind end walls with the bent light fixture near the coping.
      const u = L * 0.43
      rod(local(u, eave, 0), local(u, eave + .53, .06), .032, 0x423d37)
      rod(local(u, eave + .53, .06), local(u, eave + .75, .37), .032, 0x423d37)
      box(u, eave + 0.77, 0.46, 0.203, 0.129, 0.38, 0x30302f)
      box(u, eave + .702, .46, .164, .028, .337, 0xe1d8b6)
      continue
    }
    const count = front ? 11 : Math.round(L / 3.42)
    for (let j = 0; j < count; j++) {
      const u = ((j + 0.5) * L) / count
      const door = front && j === 5
      for (let k = 0; k < 2; k++) {
        if (!k && door) {
          box(u, 27.92, 0.076, 1.87, 2.39, 0.17, 0x312827)
          glazing.face(wall(u - 0.87, u + 0.87, 26.82, 29.03, 0.174), 0xb3a395, atlas.uv(21))
          doorParts(box, u, 26.82, 0.174, 1.74, 2.21, 21)
          box(u, 29.12, 0.09, 2.16, 0.179, 0.28, lintel)
          box(u + 1.18, 28.19, 0.059, 0.41, 0.288, 0.086, 0x1f4356)
          for (let y = 28.14; y < 28.3; y += 0.05) box(u + 1.18, y, 0.109, 0.3, 0.015, 0.024, 0xeae2d7)
          continue
        }
        const width = front ? 1.16 : 1.54,
          y = k ? 30.83 : 27.58,
          height = k ? 1.924 : 1.83
        box(u, y + height / 2, .025, width + .12, height + .095, .071, 0x655651)
        glazing.face(
          wall(u - width / 2, u + width / 2, y, y + height, 0.065),
          k ? 0xece7e2 : 0xbdb6b0,
          atlas.uv((3 * j + k) % 14),
        )
        box(u, y + height + 0.085, 0.038, width + 0.44, 0.171, 0.123, lintel)
        box(u, y - 0.054, 0.089, width + 0.153, 0.097, 0.227, zinc)
        box(u, y + height - 0.503, 0.084, width, 0.054, 0.048, 0xc1bab2)
      }
    }
    if (front || L > 14) {
      // Leave the two outside windows clear of the downpipes.
      const corner = front ? .265 : .53
      for (const u of [corner, L - corner]) {
        rod(local(u, 27.17, 0.157), local(u, 34.05, 0.157), 0.078, 0x756d65)
        rod(local(u, 27.17, 0.157), local(u, 26.99, 0.437), 0.083, 0x66635e)
        for (const y of [27.58, 30.36, 33.34]) box(u, y, 0.147, 0.205, 0.05, 0.21, 0x504640)
      }
    }
    if (!front) continue
    roofLetters(local, solid)
    for (let u = 8; u <= 16; u += 2) {
      box(u, 34.86, -0.405, 0.037, 1.41, 0.039, 0x403531)
      rod(local(u, eave, -1.12), local(u, 35.38, -0.41), 0.026, 0x514641)
    }
    for (const y of [34.77, 35.426]) box(12, y, -0.385, 8.32, 0.033, 0.031, 0x443634)
    for (let j = 0; j < 4; j++) {
      box(4.7 + j * 4.27, eave + 0.36, -18.34, 0.773, 0.82, 0.624, 0x716355)
      box(4.7 + j * 4.27, eave + 0.81, -18.34, 0.945, 0.118, 0.81, 0x544945)
    }
  }
  tops.face(
    ring.map(([x, z]) => [x, eave + 0.031, z]),
    0x827e7b,
    null,
    T.ShapeUtils.triangulateShape(
      ring.map((p) => new T.Vector2(...p)),
      [],
    ).flat(),
  )

  const [x, z, a] = bathAxis,
    { local, box } = frame(x, 0, z, a)
  const tube = (p, q, r = 0.028, tint = 0xe0b04e) => rod(local(...p), local(...q), r, tint)
  function cap(u, v, w, d, y) {
    const l = u - w / 2,
      r = u + w / 2,
      m = v - d / 2,
      n = v + d / 2
    box(u, y - 0.656, v, w, 1.29, d, 0x78726d)
    box(u, y - 0.06, v, w + 0.024, 0.107, d + 0.016, 0xb2aaa0)
    apron.face(
      [local(l, y, m), local(l, y, n), local(r, y, n), local(r, y, m)],
      w < 1 ? 0xa79688 : 0xb7b4ae,
      [l / 2, m / 2, l / 2, n / 2, r / 2, n / 2, r / 2, m / 2],
    )
    steps.add(local(u, 0, v), a, w, d, y)
  }
  bathSlabs(cap)
  for (const [start, end, v, width, n, base, top] of bathFlights) {
    for (const s of [-1, 1]) {
      const w = v + s * (width / 2 - 0.042)
      if (v && Math.sign(v) !== s) continue
      const bar = (t, h) => [start + (end - start) * t, base + t * (top - base) + h, w]
      for (let j = 0; j <= 3; j++) {
        // The rail slopes continuously, the sockets sit on individual treads.
        const t = j / 3, step = Math.min(n, 1 + Math.floor(n * t))
        const foot = (step / n - t) * (top - base)
        tube(bar(t, foot - .047), bar(t, .964), .037)
        tube(bar(t, foot), bar(t, foot + .059), .046, 0x947146)
        tube(bar(t, .927), bar(t, .979), .048, 0xd09b40)
      }
      tube(bar(0, 0.965), bar(1, 0.965), 0.044)
      tube(bar(0, 0.49), bar(1, 0.49), 0.021)
    }
  }
  // Irregular granite set in mortar on either side of the main stair.
  let seed = 253
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const s of [-1, 1]) {
    cap(9.255, s * 5.865, 4.27, 8.84, high)
    box(7.176, 25.71, s * 5.865, 0.137, 2.02, 8.86, 0x615d58)
    for (let row = 0; row < 6; row++) {
      let v = 1.456
      const y = middle + 0.034 + 0.246 * row
      while (v < 10.23) {
        const w = Math.min(10.27 - v, 0.242 + 0.41 * random()),
          h = 0.208 + 0.041 * random()
        const pts = [
          [0.015, 0.13 + 0.29 * random()],
          [0.03 + 0.24 * random(), 0.013],
          [0.65 + random() * 0.32, 0],
          [1, 0.13 + 0.33 * random()],
          [0.89 + 0.11 * random(), 0.77 + 0.21 * random()],
          [0.48 + 0.28 * random(), 1],
          [0.19 * random(), 0.86 + 0.14 * random()],
        ].map(([i, j]) => local(7.09 - 0.052 * random(), y + j * h, s * (v + i * w)))
        const centre = local(6.989, y + h * 0.53, s * (v + 0.47 * w))
        const color = new T.Color(
          [0x897975, 0xada299, 0x958985, 0x7e7572, 0x999488][Math.floor(random() * 5)],
        )
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i],
            q = pts[(i + 1) % pts.length]
          solid.face([p, q, centre], color.clone().multiplyScalar(0.75 + random() * 0.56), null, [0, 1, 2])
        }
        v += w + 0.009
      }
    }
    for (let j = 0; j < 8; j++)
      box(7.116, high - .063, s * (1.445 + (j + .5) * 1.105), .302, .142, 1.094, [0xbdb4a4, 0xb0a998, 0xb9ae9d][j % 3])
    for (let j = 0; j <= 5; j++) {
      const v = s * (2.13 + 1.584 * j)
      tube([7.298, high - 0.01, v], [7.298, high + 0.892, v], 0.035)
    }
    for (const dy of [0.406, 0.893])
      tube([7.298, high + dy, s * 2.13], [7.298, high + dy, s * 10.04], dy > 0.6 ? 0.038 : 0.023)
    tube([7.298, high + 0.89, s * 2.13], [11.39, high + 0.963, s * 1.404], 0.036)
    for (let i = 0; i < 8; i++)
      box(0.78 + i * 0.435, lower + 0.115 + i * 0.139, s * 3.803, 0.442, 0.463, 0.128, 0x756b62)
    // Keep the crest and the two wing returns anchored to the terrace.
    for (let j = 0; j < 3; j++) {
      const v = s * (6.9 + j * 1.14)
      box(10.15, high + 0.199, v, 0.984, 0.498, 1.102, j % 2 ? 0x54796c : 0x637d54)
      box(10.15, high + 0.46, v, 1.056, 0.071, 1.143, 0xb0a99e)
      box(10.15, high + 0.508, v, 0.923, 0.033, 1.014, 0x453b32)
    }
  }
  box(0.68, lower + 0.084, 0, 0.2, 0.214, 7.56, 0x978e81)
  // The flower bed rises to the edge of the terrace, and people may walk over its soil.
  for (let i = 0; i < 8; i++) {
    box(0.97 + i * 0.412, lower + 0.047 + i * 0.14, 0, 0.431, 0.261 + i * 0.037, 7.48, 0x45362c)
    steps.add(local(0.97 + i * 0.412, 0, 0), a, 0.431, 7.48, lower + 0.178 + i * 0.158)
  }
}
