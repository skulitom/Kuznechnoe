import { yardCars } from './shopPlan.js'
import { cellKey } from './spatialBatches.js'
import { carPlan } from './carPlan.js'
import * as T from 'three'
import { preparedDetail } from './cellMeshes.js'
import { parked } from './eastLayout.js'
import { tipper } from './stationGardens.js'
import { lorries } from './stationRoadsPlan.js'
import { Numbers } from './numbers.js'

// The orange three-axle truck between the two timber sheds. Axles are
// placed from the local grade, including the slight fall towards the drive.
function parkedTipper({ frame, H, rod, shade }, { xz: [x, z], angle }) {
  const y = H(x, z)
  const { local: p, box } = frame(x, y, z, angle)
  const tyre = 0x272729, steel = 0x39393a, glass = 0x37474c, red = 0xb4391b
  shade(x, z, 4.46, 1.25, 2.12, angle)
  box(0, 0.92, 0, 6.94, 0.39, 1.86, steel)
  for (const u of [-2.54, -1.18, 2.25]) {
    rod(p(u, 0.5, -1), p(u, 0.5, 1), 0.124, steel)
    for (const k of [-1, 1]) {
      const q = p(u, 0, k)
      const h = H(q.x, q.z) - y + 0.531
      const hub = (a, b, r, c) => rod(p(u, h, k * a), p(u, h, k * b), r, c)
      hub(u < 0 ? 0.49 : 0.82, 1.19, 0.545, tyre)
      hub(1.18, 1.21, 0.324, 0x696561)
      hub(1.20, 1.24, 0.247, steel)
      hub(1.23, 1.27, 0.131, 0x7e7d78)
      shade(q.x, q.z, 0.69, 0.91, 0.36, angle)
    }
  }
  box(2.38, 1.66, 0, 2.16, 1.04, 2.34, red)
  box(2.36, 2.48, 0, 2.09, 0.71, 2.27, glass)
  box(2.36, 2.91, 0, 2.23, 0.164, 2.39, 0xd14a23)
  box(3.47, 0.97, 0, 0.19, 0.27, 2.42, steel)
  for (let i = 0; i < 5; i++) box(3.47, 1.24 + i * 0.092, 0, 0.062, 0.054, 1.53, tyre)
  box(3.42, 2.46, 0, 0.049, 0.76, 0.036, steel)
  box(-1.22, 1.34, 0, 4.52, 0.21, 2.27, 0x6d4436)
  for (const k of [-1, 1]) {
    box(3.575, 0.99, k * 0.96, 0.048, 0.164, 0.29, 0xe2d3bc)
    box(2.27, 1.15, k * 1.08, 1.39, 0.14, 0.34, steel)
    for (const u of [1.41, 1.96, 3.36]) box(u, 2.49, k * 1.109, 0.105, 0.74, 0.135, red)
    box(2.71, 1.65, k * 1.181, 1.36, 0.85, 0.035, 0xcb421c)
    box(2.18, 1.96, k * 1.206, 0.23, 0.064, 0.037, steel)
    rod(p(3.29, 2.75, k * 1.13), p(3.4, 2.69, k * 1.39), 0.026, steel)
    box(3.39, 2.48, k * 1.39, 0.088, 0.39, 0.21, tyre)
    box(-1.24, 1.98, k * 1.127, 4.51, 1.12, 0.11, red)
    for (let i = 0; i < 6; i++) box(-3.39 + i * 0.871, 1.98, k * 1.19, 0.131, 1.15, 0.1, 0xc94a20)
    box(-1.24, 2.55, k * 1.13, 4.59, 0.102, 0.19, 0x884630)
    box(-1.24 + 2.21 * k, 2.01, 0, 0.13, 1.19, 2.28, 0xa33419)
    box(-3.51, 1.14, 0.92 * k, 0.08, 0.17, 0.28, 0xb52a20)
  }
}

// Reuse the full body and tyre vertices at a distance. Each wheel has
// twenty slices of eight profile quads, ordered from the tread to the hub.
// Join alternate slices, keeping the tread, sidewall and hub colours.
export function wheelOutline(index, start) {
  const slice = 8 * 4
  for (let j = 0; j < 20; j += 2) {
    const p = start + j * slice
    for (const [from, to] of [[0, 2], [3, 3], [4, 7]]) {
      const a = p + from * 4, b = p + to * 4 + 1
      index.push(a, b, b + slice + 1)
      if (to !== 7) index.push(a, b + slice + 1, a + slice + 3)
    }
  }
}

// Section lofts for the cars in the July photographs. No number plates
// or logos from the source pictures. All wheel centres are fitted to
// the local four-point ground plane, including the sloping apron at No. 7.
// One of them can also be drawn by itself, to be pushed about.
export function parkedCars({ scene, season, Batch, H, frame, rod, shade, assets, cars = parked }) {
  if (cars === parked) for (const lorry of [tipper, ...lorries]) parkedTipper({ frame, H, rod, shade }, lorry)
  const lots = new Map()
  const rubber = 0x202126,
    trim = 0x2b2e31,
    chrome = 0x999fa3
  for (const [x, z, angle, paint, type] of cars) {
    const key = cellKey(x, z, 128)
    if (!lots.has(key)) lots.set(key, { panels: new Batch(), glazing: new Batch(), wheels: [] })
    const { panels, glazing, wheels } = lots.get(key)
    const {
      hatch, offroad, wagon, crossover, suv, van, short, width, roof, wheel, r, sill, deck,
      back, crown, front, hood, stretch, plane,
    } = carPlan(x, z, angle, type, H)
    const { local } = frame(x, 0, z, angle)
    const at = (u, h, w) => local(u * stretch, plane(u, w) + h, w)
    const facet = (arr, col) =>
      panels.face(
        arr.map(([u, h, w]) => at(u, h, w)),
        col,
      )
    const line = (a, b, r, col) => rod(at(...a), at(...b), r, col)
    const shades = new Map()
    const scale = (k) => {
      if (!shades.has(k)) shades.set(k, new T.Color(paint).multiplyScalar(k))
      return shades.get(k)
    }
    const profile = (u) => {
      const nose = Math.max(0, u - 1.22),
        tail = Math.max(0, -u - (hatch ? 1.68 : 1.815))
      const round = crossover ? Math.max(0, Math.abs(u) - 1.923) ** 2 : 0
      const v =
        width - 1.148 * round - (hatch ? 0.239 : 0.087) * nose ** 2 - (hatch ? 0.472 : 0.519) * tail ** 2
      const h = deck - 0.58 * round - (hatch ? 0.23 : 0.173) * nose ** 1.8 - 0.087 * tail
      const lower = sill + 0.77 * round + 0.061 * (nose + tail)
      const arch = Math.abs(Math.abs(u) - wheel) * (hatch ? 0.824 : 1)
      const edge = r + 0.043
      const y = arch < edge ? r + Math.sqrt(edge * edge - arch * arch) : lower
      return { h, v, y, lower }
    }
    // The wheel wells are true openings. A dark return surrounds each tyre.
    const half = (u, s) => {
      const { h, v, y, lower } = profile(u)
      if (crossover)
        return [
          [u, lower, 0.611 * s],
          [u, y, (v - 0.046) * s],
          [u, y + 0.037, (v - 0.012) * s],
          [u, y + (h - y) * 0.38, (v + 0.007) * s],
          [u, h - 0.17, (v + 0.018) * s],
          [u, h - 0.096, (v + 0.013) * s],
          [u, h - 0.039, (v - 0.003) * s],
          [u, h, (v - 0.052) * s],
          [u, h + 0.023, (v - 0.116) * s],
          [u, h + 0.032, 0],
        ]
      return [
        [u, lower, 0.623 * s],
        [u, y, (v - 0.044) * s],
        [u, y + 0.036, (v - (hatch ? 0.012 : 0)) * s],
        [u, h - (hatch ? 0.092 : 0.062), (v + 0.007) * s],
        [u, h, (v - 0.039) * s],
        [u, h + 0.029, (v - 0.133) * s],
        [u, h + 0.038, 0],
      ]
    }
    const stations = [-2.21, -2.14, -2.04, -1.924, -0.781, -0.26, 0.69, 0.878, 1.799, 1.917, 2.056, 2.192]
    if (crossover) stations.push(-2.18, -2.1, -1.99, -1.89, 1.955, 2.015, 2.11, 2.161)
    for (const s of [-1, 1]) {
      const u = wheel * s
      const inv = hatch ? 1 / 0.824 : 1
      stations.push(u - (r + 0.044) * inv, u + (r + 0.044) * inv)
      for (let j = 0; j <= 12; j++) stations.push(u + (r + 0.04299) * inv * Math.cos((Math.PI * j) / 12))
    }
    stations.sort((a, b) => a - b)
    // Four faces meet in most corners. Put each of them in place only once.
    const rib = (u, s) => half(u, s).map(([a, h, w]) => at(a, h, w))
    for (const s of [-1, 1]) {
      let prev = rib(stations[0], s)
      for (const u of stations.slice(1)) {
        const next = rib(u, s)
        for (let i = 0; i < next.length - 1; i++) {
          const col =
            crossover && i > 1
              ? scale([0.46, 0.82, 1.08, 1.21, 1.12, 1.09, 1][i - 2])
              : hatch && i === 2
                ? scale(0.822)
                : i === 0
                  ? rubber
                  : i === 1
                    ? trim
                    : i === 2
                      ? scale(0.95)
                      : i === 3
                        ? scale(1.23)
                        : i === 4
                          ? scale(1.08)
                          : paint
          const p = [prev[i], next[i], next[i + 1], prev[i + 1]]
          panels.face(s > 0 ? p : p.reverse(), col)
        }
        prev = next
      }
      const u = s < 0 ? stations[0] : stations.at(-1)
      const { h, v, lower } = profile(u)
      const end = (l, b, r, t, off, col) =>
        facet(
          [
            [u + s * off, b, l],
            [u + s * off, b, r],
            [u + s * off, t, r],
            [u + s * off, t, l],
          ],
          col,
        )
      end(-v + 0.035, lower, v - 0.035, h + 0.016, 0, paint)
      for (let k = 0; k < (crossover ? 9 : 6); k++) {
        const l = half(u, -1),
          a = half(u, 1)
        facet([l[k], l[k + 1], a[k + 1], a[k]], paint)
      }
      end(-v + 0.021, lower + 0.024, v - 0.021, lower + 0.209, 0.021, trim)
      end(-v + 0.021, lower + 0.075, v - 0.021, lower + 0.178, 0.026, scale(0.795))
      if (s === 1) {
        end(-0.382, h - 0.263, 0.382, h - 0.029, 0.035, rubber)
        for (let j = 0; j < 4; j++)
          end(-0.351, h - 0.214 + j * 0.052, 0.351, h - 0.199 + j * 0.052, 0.043, chrome)
      }
      const saloon = s < 0 && type === 'car'
      // Saloons carry a recessed plate below a lip across the boot.
      // Keep registration marks blank in both editions.
      const plate = saloon ? h - 0.286 : lower + 0.144
      if (saloon) {
        end(-0.375, h - 0.315, 0.375, h - 0.123, 0.026, scale(0.605))
        end(-0.349, h - 0.304, 0.349, h - 0.147, 0.036, scale(0.796))
        end(-0.673, h - 0.116, 0.673, h - 0.093, 0.045, chrome)
        end(-0.31, h - 0.162, 0.31, h - 0.124, 0.046, trim)
        end(-0.68, h - 0.411, 0.68, h - 0.394, 0.03, scale(0.59))
        end(-0.592, lower + 0.081, 0.592, lower + 0.154, 0.036, rubber)
        for (const k of [-1, 1]) {
          line([u - 0.026, h - 0.105, 0.382 * k], [u - 0.019, h - 0.398, 0.47 * k], 0.008, scale(0.47))
          end(k * 0.65, lower + 0.099, k * 0.731, lower + 0.133, 0.04, 0x892329)
        }
      }
      end(-0.271, plate, 0.271, plate + 0.132, 0.049, trim)
      end(-0.254, plate + 0.012, 0.254, plate + 0.12, 0.053, 0xbababc)
      for (const flank of [-1, 1]) {
        const a = flank * (v - 0.034),
          b = flank * 0.421
        if (saloon) {
          const lens = (i, y) => [u - 0.045, h - 0.105 + 0.128 * y - 0.066 * i, flank * (0.354 + i * 0.423)]
          facet([lens(0, 0), lens(1, 0), lens(1, 1), lens(0, 0.64)], 0x772324)
          for (let j = 0; j < 3; j++) {
            const l = lens(0.08, 0.03 + 0.23 * j),
              r = lens(0.91, 0.09 + 0.29 * j)
            l[0] -= 0.012
            r[0] -= 0.012
            line(l, r, 0.013, j === 1 ? 0xc27962 : 0xb02424)
          }
          line([u - 0.037, h - 0.153, 0.375 * flank], [u - 0.037, h - 0.202, a], 0.028, scale(0.75))
          continue
        }
        end(a, h - 0.243, b, h - 0.037, 0.032, s === 1 ? chrome : 0x98241b)
        end(a * 0.975, h - 0.202, b * 1.066, h - 0.073, 0.038, s === 1 ? 0xd4d8d5 : 0xbf3728)
        end(a * 0.956, h - 0.126, a * 0.826, h - 0.083, 0.041, s === 1 ? 0xe0a349 : 0xc7b6a7)
        line([u + s * 0.035, h - 0.021, a], [u + s * 0.035, h - 0.021, b], 0.012, chrome)
        const [lo, hi] = s > 0 ? [1.953, 2.173] : [-2.173, -1.94]
        const outer = (profile(lo).v + (crossover ? 0.024 : 0.012)) * flank
        facet(
          [
            [lo, h - 0.18, outer],
            [hi, h - 0.18, (profile(hi).v + 0.021) * flank],
            [hi, h - 0.055, (profile(hi).v + 0.012) * flank],
            [lo, h - 0.055, outer],
          ],
          s > 0 ? 0xaab2b9 : 0xa22321,
        )
      }
    }
    if (crossover) {
      // Rear wiper, a projecting spoiler, a dark lower valance and the
      // horizontal trim across the tailgate of the courtyard cars.
      const rear = (x, y, w, z, col) =>
        facet(
          [
            [-x, y, -w],
            [-x, y, w],
            [-x, y + z, w],
            [-x, y + z, -w],
          ],
          col,
        )
      rear(2.24, 0.296, 0.689, 0.099, trim)
      rear(2.245, 0.708, 0.446, 0.039, chrome)
      rear(2.248, 0.666, 0.167, 0.044, rubber)
      line([-2.009, 1.104, 0.026], [-1.971, 1.152, -0.503], 0.016, rubber)
      line([-1.7, 1.661, -0.684], [-1.7, 1.661, 0.684], 0.049, paint)
      line([-1.747, 1.644, -0.307], [-1.747, 1.644, 0.307], 0.019, 0x912626)
      for (const side of [-1, 1]) {
        line([-1.568, 1.642, 0.646 * side], [-1.754, 1.67, 0.648 * side], 0.042, paint)
        line([-2.241, 0.341, side * 0.451], [-2.243, 0.341, side * 0.656], 0.021, 0x982829)
        for (let j = 0; j < 6; j++) {
          const lens = (i, h) => [-2.207 + i * 0.071, h, side * (profile(-2.207 + i * 0.071).v + 0.019)]
          facet(
            [
              lens(j, 0.791 + j * 0.022),
              lens(j, 0.948 + j * 0.003),
              lens(j + 1, 0.951 + j * 0.003),
              lens(j + 1, 0.813 + j * 0.022),
            ],
            j === 1 ? 0xc2897d : 0x962b2c,
          )
        }
        line([-0.81, 0.36, side * 0.907], [0.814, 0.36, side * 0.907], 0.022, trim)
      }
    }
    if (offroad) {
      for (const side of [-1, 1]) {
        // The wraparound lenses continue up the rear pillars.
        const lens = (height, depth) => [-2.212 + (height - 0.682) * 0.198, height, side * depth]
        for (const [lo, hi, tint] of [
          [0.672, 0.757, 0x822c24],
          [0.757, 0.826, 0xd4c6a9],
          [0.826, 1.232, 0xb7272e],
          [1.232, 1.285, 0x812026],
        ]) {
          facet([lens(lo, 0.615), lens(hi, 0.615), lens(hi, 0.838), lens(lo, 0.87)], tint)
          facet(
            [lens(lo, 0.87), lens(hi, 0.838), [-1.938, hi, 0.909 * side], [-1.938, lo, 0.912 * side]],
            tint,
          )
        }
        line([-2.211, 0.533, side * 0.826], [-2.17, 0.538, side * 0.274], 0.051, trim)
        line([-2.154, 1.151, side * 0.848], [-2.059, 1.24, side * 0.858], 0.026, 0xd04447)
      }
      // Covered spare wheel on the tailgate, with a rolled edge, a
      // mounting boss behind the tyre, tall lights and a low tow hitch.
      const rim = (t, depth, radius) => [-2.19 - depth, 1.053 + Math.sin(t) * radius, radius * Math.cos(t)]
      const rings = [
        [0.054, 0.073],
        [0.095, 0.351],
        [0.121, 0.396],
        [0.342, 0.396],
        [0.363, 0.381],
        [0.415, 0.356],
        [0.436, 0.317],
        [0.44, 0.015],
      ]
      for (let j = 0; j < 32; j++) {
        const a = (Math.PI * j) / 16,
          b = (Math.PI * (j + 1)) / 16
        for (let k = 1; k < rings.length; k++) {
          const prev = rings[k - 1],
            next = rings[k]
          facet(
            [rim(a, ...prev), rim(b, ...prev), rim(b, ...next), rim(a, ...next)],
            k === 4 ? 0x53585b : k < 4 ? rubber : 0x252d30,
          )
        }
      }
      line([-2.16, 0.438, 0], [-2.58, 0.345, 0], 0.054, trim)
      line([-2.58, 0.345, 0], [-2.58, 0.429, 0], 0.034, chrome)
      for (const side of [-1, 1]) {
        const tail = side * 0.796
        line([-2.12, 0.714, tail], [-2.01, 1.146, tail], 0.071, 0x9a2026)
        line([-2.12, 0.724, tail], [-2.093, 0.816, tail], 0.074, 0xc4bfbd)
        line([-2.014, 1.106, tail], [-1.933, 1.146, tail], 0.062, 0xce3d39)
      }
    }
    // Roof, glazing and metal pillars. Van and estate bodies extend to
    // the tailgate. Saloons have a separate boot lid.
    const mid = hatch ? -0.295 : van || short ? -0.288 : -0.431
    const top = (u, s) => [u, roof - (hatch ? 0.076 : 0.091), s * (width - (hatch ? 0.176 : 0.208))]
    const low = (u, s) => [u, deck + 0.011, s * (width - 0.052)]
    for (const s of [-1, 1]) {
      const q = top(crown, s),
        p = top(front, s),
        l = low(back, s),
        f = low(hood, s)
      const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
      const panel = (q, p, f, l) => {
        const x = hatch ? 2 : crossover ? 4 : 0
        const bands = [0, 0.14, 0.55, 0.933, 1],
          colours = [0x323b45, 0x4c5968, 0x394045, 0x2c313a]
        for (let i = 0; i < 4; i++) {
          let t = bands[i],
            u = bands[i + 1]
          glazing.face(
            [mix(q, l, t), mix(p, f, t), mix(p, f, u), mix(q, l, u)].map((v) => at(...v)),
            colours[i],
            [x, 1 - t, x + 1, 1 - t, x + 1, 1 - u, x, 1 - u],
          )
        }
      }
      if (hatch) {
        // A curved quarter light and the rounded shoulder of the rear hatch.
        const arc = [l, mix(l, q, 0.39), mix(l, q, 0.73), q]
        arc[1][0] -= 0.083
        arc[2][0] -= 0.071
        for (let i = 1; i < arc.length; i++) {
          line(arc[i - 1], arc[i], 0.069, paint)
          facet([arc[i - 1], arc[i], mix(l, q, i / 3), mix(l, q, (i - 1) / 3)], paint)
        }
        const hinge = (u) => mix(q, p, u)
        const sill = (u) => mix(l, f, u)
        panel(hinge(0.051), hinge(0.949), sill(0.96), sill(0.029))
        for (const [v, w] of [
          [q, l],
          [p, f],
        ]) {
          const across = v === q ? p : q
          const lower = w === l ? f : l
          facet([v, w, mix(w, lower, 0.049), mix(v, across, 0.065)], paint)
        }
      } else if (van) {
        // Steel rear side panels and a sliding door. Leave a quarter
        // light behind the cab without glazing under the solid paint.
        const end = top(-1.14, s),
          base = low(-1.14, s)
        facet([l, base, end, q], paint)
        panel(end, p, f, base)
        line(q, l, 0.087, paint)
        line(base, end, 0.067, paint)
        for (const t of [0.13, 0.84]) line(mix(q, l, t), mix(end, base, t), 0.019, scale(0.73))
        line(low(-0.465, s), top(-0.462, s), 0.069, paint)
      } else {
        panel(q, p, f, l)
        line(q, l, van ? 0.084 : 0.081, paint)
      }
      if (offroad) {
        const edge = s * (width + 0.01)
        line([-1.917, 0.528, edge], [1.926, 0.528, edge], 0.054, 0x5b666a)
        line([-1.95, 0.743, edge], [1.927, 0.743, edge], 0.028, trim)
        line([-2.081, 1.01, 0.826 * s], [-2.019, 1.287, 0.799 * s], 0.056, 0x932125)
        line([-2.08, 0.516, 0.795 * s], [-2.31, 0.488, 0.799 * s], 0.072, 0x48494e)
        line([-0.83, 1.043, s * 0.85], [-0.826, 1.84, s * 0.693], 0.041, trim)
      }
      if (hatch) {
        // Body-colour reveals and a narrower piece of glass behind the rear door.
        line(mix(q, l, 0.26), mix(q, p, 0.15), 0.061, paint)
        line(mix(q, l, 0.125), mix(q, p, 0.081), 0.052, paint)
        line(mix(p, f, 0.28), mix(p, q, 0.154), 0.051, paint)
        line(mix(p, f, 0.2), mix(p, q, 0.085), 0.064, paint)
        line(mix(q, l, 0.16), mix(q, p, 0.106), 0.045, paint)
        line(mix(q, p, 0.87), mix(p, f, 0.16), 0.037, paint)
        line(mix(q, l, 0.07), mix(q, p, 0.048), 0.046, paint)
        line([-1.018, 0.48, s * 0.882], [1.017, 0.48, s * 0.882], 0.036, 0x252527)
        line([0.862, deck + 0.164, s * 0.908], [0.823, deck + 0.181, s * 1.082], 0.085, scale(1.27))
        line([0.803, deck + 0.185, s * 1.083], [0.789, deck + 0.19, s * 0.988], 0.062, 0x29343b)
        line(
          [-0.8, deck + 0.052, s * (width - 0.059)],
          [-0.79, roof - 0.068, s * (width - 0.198)],
          0.019,
          trim,
        )
        line([-1.971, 0.733, s * 0.895], [-1.858, 1.005, s * 0.873], 0.035, 0xaa3a33)
        for (let j = 0; j < 7; j++) {
          // Wrap the swept lens and its amber indicator around the wing.
          const lens = (i, f) => {
            const u = 1.74 + 0.06 * i
            const { h, v } = profile(u)
            return [u, h - 0.184 + f * 0.157, s * (v + 0.028 - f * 0.023)]
          }
          facet([lens(j, 0), lens(j + 1, 0), lens(j + 1, 1), lens(j, 1)], j < 2 ? 0xcf9848 : 0xdbdcda)
          line(lens(j, 0.688), lens(j + 1, 0.688), 0.014, 0xffffff)
        }
        line([-1.794, sill + 0.196, s * 0.909], [-2.116, sill + 0.17, s * 0.849], 0.036, trim)
        line([1.793, sill + 0.192, s * 0.849], [2.139, sill + 0.162, s * 0.745], 0.039, trim)
      }
      if (!hatch && !suv) {
        // Wrap the headlamps round the front wings. Shape the rear
        // quarter window and the stamped crease above the sill.
        for (let j = 0; j < 6; j++) {
          const lamp = (k, v) => {
            const u = 1.745 + 0.074 * k,
              h = profile(u).h
            return [u, h - 0.184 + 0.147 * v, s * (profile(u).v + 0.014 - 0.017 * v)]
          }
          facet([lamp(j, 0), lamp(j + 1, 0), lamp(j + 1, 1), lamp(j, 1)], j === 0 ? 0xc38c54 : 0xcbd1d1)
          line(lamp(j, 0.47), lamp(j + 1, 0.47), 0.012, 0xeeeeea)
        }
        line(mix(q, p, 0.27), mix(l, f, 0.18), 0.022, trim)
        line(mix(q, l, 0.36), mix(q, p, 0.16), 0.063, paint)
        line([-1.06, 0.431, s * (width + 0.005)], [0.972, 0.431, s * (width + 0.005)], 0.018, scale(0.68))
        for (const x of [-1.07, 0.945]) {
          line([x, 0.617, s * (width + 0.01)], [x + 0.078, 0.892, s * (width + 0.01)], 0.008, scale(0.32))
        }
      }
      line(p, f, 0.038, paint)
      line(q, p, hatch ? 0.057 : 0.039, paint)
      line(l, f, 0.019, chrome)
      line(low(mid, s), top(mid, s), hatch ? 0.037 : 0.053, hatch ? paint : trim)
      if (suv && !short && !hatch && !van) line(low(crown + 0.381, s), top(crown + 0.294, s), 0.047, trim)
      if (van) {
        const side = s * (width + 0.018)
        line([-1.92, 0.54, side], [1.73, 0.54, side], 0.054, trim)
        line([-1.12, 0.55, side], [-1.12, deck - 0.014, side], 0.009, scale(0.42))
        line([-1.87, deck - 0.064, side], [-0.44, deck - 0.064, side], 0.019, trim)
      }
      facet([q, p, [front, roof, 0], [crown, roof, 0]], scale(1.46))
      if (hatch) {
        line([-0.18, roof - 0.02, 0], [-0.345, roof + 0.251, 0], 0.008, 0x34312b)
        for (const u of [crown + 0.074, front - 0.065]) {
          line([u, roof - 0.069, s * 0.519], [u, roof + 0.074, s * 0.519], 0.026, trim)
          line([u, roof + 0.056, -0.58], [u, roof + 0.056, 0.58], 0.021, chrome)
        }
        line([crown + 0.074, roof + 0.06, s * 0.525], [front - 0.065, roof + 0.06, s * 0.525], 0.013, trim)
      }
      const seam = (u, y) => [u, y, s * (profile(u).v + 0.013)]
      if (crossover) {
        const k = (u, h) => [u, h, s * (width + (h < 0.38 ? 0.005 : 0.017))]
        for (const u of [mid, 0.932]) {
          line(k(u, 0.344), k(u, deck - 0.077), 0.009, scale(0.33))
          line(k(u, deck - 0.077), [u, deck + 0.026, s * (width - 0.034)], 0.007, scale(0.37))
        }
        for (const u of [-wheel, wheel]) {
          const arch = (a) => [
            u + 0.394 * Math.cos(a),
            r + 0.394 * Math.sin(a),
            s * (profile(u + 0.394 * Math.cos(a)).v + 0.013),
          ]
          for (let j = 0; j < 16; j++)
            line(arch((j * Math.PI) / 16), arch(((j + 1) * Math.PI) / 16), 0.034, trim)
        }
        line(k(-0.94, 0.315), k(0.95, 0.315), 0.04, trim)
        line(k(-0.91, 0.39), k(0.921, 0.39), 0.014, chrome)
        line(k(-0.958, deck - 0.197), k(0.964, deck - 0.197), 0.012, scale(1.24))
        line([0.889, deck + 0.171, s * 1.066], [0.733, deck + 0.169, s * 1.071], 0.081, scale(1.19))
        line([0.72, deck + 0.15, s * 1.035], [0.72, deck + 0.144, s * 1.099], 0.041, trim)
      }
      if (!hatch) line(seam(-0.934, sill + 0.17), seam(0.947, sill + 0.17), 0.03, trim)
      if (!hatch) line(seam(-0.976, deck - 0.133), seam(0.959, deck - 0.133), 0.009, scale(1.65))
      for (const u of [mid - 0.37, 0.545])
        line(seam(u, deck - 0.138), seam(u, deck - 0.084), 0.008, scale(0.556))
      const mirror = [0.858, deck + 0.18, (width + 0.105) * s]
      line([0.86, deck + 0.104, s * (width - 0.023)], mirror, 0.029, trim)
      line([0.84, deck + 0.196, s * (width + 0.052)], mirror, 0.069, paint)
      line([1.042, deck + 0.11, s * (width - 0.064)], mirror, 0.029, trim)
      for (const u of short ? [mid] : [mid, crown + 0.193]) {
        line(
          [u + 0.068, deck - 0.148, s * (width + 0.019)],
          [u + 0.223, deck - 0.148, s * (width + 0.019)],
          0.022,
          chrome,
        )
      }
      line([mid, deck + 0.016, (width - 0.04) * s], [mid, deck - 0.065, (width + 0.012) * s], 0.007, trim)
      line([mid, deck - 0.065, (width + 0.012) * s], [mid, sill + 0.045, (width + 0.012) * s], 0.008, trim)
      line([-0.712, sill + 0.068, width * s], [0.714, sill + 0.068, width * s], 0.017, trim)
      if (suv && !van && !hatch) {
        for (const u of [crown + 0.162, front - 0.157])
          line([u, roof - 0.044, 0.57 * s], [u, roof + 0.069, 0.57 * s], 0.022, trim)
        line([crown + 0.129, roof + 0.069, 0.57 * s], [front - 0.121, roof + 0.069, 0.57 * s], 0.022, trim)
      }
      for (const u of [-wheel, wheel]) {
        // Use a round tyre profile instead of the low-sided utility rods.
        const spoke = (j, radius, depth) => [
          u + (radius * Math.cos(j)) / (hatch ? 0.824 : 1),
          r + radius * Math.sin(j),
          s * (width + depth),
        ]
        const tyre = [panels.index.length, panels.vertices.length / 3]
        let last
        for (let j = 0; j <= 20; j++) {
          const a = (j * Math.PI) / 10
          const ring = [
            [0.86, -0.218],
            [1, -0.166],
            [1, -0.032],
            [0.92, 0.015],
            [0.668, 0.021],
            [0.625, 0.035],
            [0.56, 0.029],
            [0.48, 0.011],
            [0, 0.01],
          ].map(([v, w]) => spoke(a, v * r, w))
          if (j)
            for (let i = 0; i < ring.length - 1; i++)
              facet(
                [last[i], last[i + 1], ring[i + 1], ring[i]],
                [trim, rubber, 0x26272b, 0x292b30, 0x666770, chrome, 0x797e87, 0x353638][i],
              )
          last = ring
        }
        wheels.push([...tyre, panels.index.length])
        for (let j = 0; j < (short ? 5 : 7); j++) {
          const a = (j * 2 * Math.PI) / (short ? 5 : 7)
          line(spoke(a, 0.037, 0.044), spoke(a + 0.047, 0.56 * r, 0.036), 0.025, chrome)
        }
        line(spoke(0, 0, 0.018), spoke(0, 0, 0.073), 0.078, 0x858a92)
        const p = at(u, 0, 0.78 * s)
        shade(p.x, p.z, 0.68, 0.931, 0.397, angle)
      }
    }
    for (const [u, v, c] of [
      [back, crown, 0x323d49],
      [hood, front, 0x5c6e7c],
    ]) {
      glazing.face(
        [low(u, -1), low(u, 1), top(v, 1), top(v, -1)].map((a) => at(...a)),
        c,
        hatch || crossover || type === 'car' ? [4, 0, 5, 0, 5, 1, 4, 1] : [0, 0, 1, 0, 1, 1, 0, 1],
      )
      panels.face([at(...top(v, 1)), at(...top(v, -1)), at(v, roof, 0)], paint, null, [0, 1, 2])
      line(top(v, -1), top(v, 1), 0.029, paint)
      line(low(u, -1), low(u, 1), 0.031, trim)
    }
    shade(x, z, 3.45, 1.42, 1.93, angle)
    for (const u of [-1.32, 1.32]) {
      const p = at(u, 0, 0)
      shade(p.x, p.z, 1.372, 0.782, 1.591, angle)
    }
  }
  // A thin cap on the roof and bonnet, with melt along the rounded
  // shoulders. Keep vertical bodywork and the windscreen free of snow.
  function weather(shader, glass) {
    shader.uniforms.winterPaint = season
    shader.uniforms.grit = { value: assets.rocky_gravel }
    shader.vertexShader =
      'varying vec3 body; varying float incline;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      body=position;
      incline=abs(normal.y);
    `,
      )
    shader.fragmentShader =
      'varying vec3 body; varying float incline; uniform sampler2D grit;uniform vec3 winterPaint;\n' +
      shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        `
      #include <alphamap_fragment>
      if(winterPaint.z>.01){
        float frost=texture2D(grit,body.xz*1.7+vec2(.33,.25)*body.y).g;
        float flakes=texture2D(grit,body.zy*2.63).r;
        float film=smoothstep(.93,1.02,incline+.46*(frost-.202));
        float dust=smoothstep(.356,.62,frost+.43*flakes);
        float edge=${glass ? 'smoothstep(.78,.976,vMapUv.y)*.445 + (1.-smoothstep(.049,.103,vMapUv.y))*.852' : '0.'};
        float salt=.092*dust+film*.817+edge*(.301+1.12*frost);
        // Windblown snow on horizontal surfaces leaves streaks in the
        // glass. Sand builds up below door trim and on the wheel arches.
        vec2 bay=body.xz-vec2(${yardCars[0][0].toFixed(3)},${yardCars[0][1].toFixed(3)});
        if(dot(bay,bay)<6.25){
          float mud=1.-smoothstep(27.46,28.22,body.y+.124*(flakes-.2));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.124,.106,.083)*(.73+frost),mud*.39);
          salt*=.81;
        }
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.78,.808,.844)*(.764+.635*frost),clamp(salt,0.,1.)*winterPaint.z);
      }`,
      )
  }
  const glass = new T.MeshLambertMaterial({ map: assets.foliage, vertexColors: true, side: T.DoubleSide })
  glass.onBeforeCompile = (s) => {
    weather(s, true)
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      float crown=texture2D(map,vMapUv*vec2(.332,.201)+vec2(.1,.016)).a;
      float light=smoothstep(.385,1.,vMapUv.y)*(.221-.165*crown);
      diffuseColor.rgb=diffuseColor.rgb*(.5-.24*crown)+vec3(.545,.651,.725)*(light+.067);
      if(vMapUv.x>3.5){
        vec2 pos=vec2(.18+.246*fract(vMapUv.x),.029+.22*vMapUv.y);
        float branch=texture2D(map,pos).a;
        float twig=texture2D(map,vec2(.54+.19*fract(vMapUv.x),.06+.2*vMapUv.y)).a;
        diffuseColor.rgb*=.57+.31*vMapUv.y-.389*branch-.158*twig;
        diffuseColor.rgb+=vec3(.023,.033,.048)*smoothstep(.59,.89,vMapUv.y)*(1.-branch);
      }else if(vMapUv.x>1.5){
        float t=texture2D(map,vec2(.29+.186*fract(vMapUv.x),.601+.289*vMapUv.y)).a;
        diffuseColor.rgb=diffuseColor.rgb*.145+vec3(.018,.026,.027)*(.69-t*.61);
      }
    `,
    )
  }
  const paint = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 46,
    specular: 0x383c41,
  })
  paint.userData.streetObjects = true
  paint.onBeforeCompile = (s) => weather(s, false)
  for (const { panels, glazing, wheels } of lots.values()) {
    const mesh = panels.finish(scene, null, {}, true, paint)
    const { array } = mesh.geometry.index, outline = new Numbers(array.constructor)
    // From afar the tyres are simpler, and all the rest stays as it is.
    let copied = 0
    for (const [from, corner, to] of [...wheels, [array.length]]) {
      const body = array.subarray(copied, from), at = outline.room(body.length)
      outline.array.set(body, at)
      if (to) wheelOutline(outline, corner)
      copied = to
    }
    preparedDetail(mesh, 0.105, new T.BufferAttribute(outline.used, 1))
    glazing.finish(scene, null, {}, true, glass)
  }
}
