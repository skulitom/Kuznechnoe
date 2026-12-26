// The duty office and signal post on the bank by the southern end of the platform, as it was in the 1980s: one
// storey of plaster with a brick parapet, a flat roof and the name of the station on three sides. The colours
// and the wall towards the yards are estimates, as the photographs are black and white and show the other sides.
import * as T from 'three'
import { bearing, datum, railPoint } from './stationPlan.js'
import { bed, bench, bowls, canopy, door, duty, dutyTrees, flight, flightLine, handrail, treads, windows } from './dutyPlan.js'
import { dandelion } from './treePlacement.js'
import { coatPicture, mason, pieces } from './villageHouses.js'
import { onTrim } from './spatialBatches.js'

const { PI, cos, sin } = Math
const plaster = 0xd9d3c4, brown = 0x3a2a20, pale = 0xe4e0d4, pipe = 0x9aa09c

// Three pairs of nets, clear glass for the high lights, and below them
// the board with the name. The curtain positions and weave are estimates.
function picture(c, w, h) {
  const span = w / 4, height = h * .7
  for (let i = 0; i < 4; i++) {
    const x = span * i, g = c.createLinearGradient(x, 0, x + span * .4, height)
    for (const [k, tone] of [[0, '#52626a'], [.42, '#222d33'], [1, '#33424a']]) g.addColorStop(k, tone)
    c.fillStyle = g
    c.fillRect(x, 0, span, height)
    if (i === 3) continue
    const left = [.3, .16, .48][i], right = [.74, .62, .59][i]
    for (let j = 0; j < span; j++) {
      if (j > left * span && j < right * span) continue
      const fold = cos(j * (.87 + i * .08)), hem = height - 12 + 2 * fold
      c.fillStyle = 'rgba(222,216,200,' + (.55 + .16 * fold) + ')'
      c.fillRect(x + j, 0, 1, hem)
      c.fillStyle = '#efe8ce88'
      c.fillRect(x + j, hem - 3, 1, 3)
    }
  }
  c.fillStyle = '#2b2b2a'
  c.fillRect(0, h * .72, w, h * .28)
  c.fillStyle = '#efece0'
  c.fillRect(5, h * .72 + 5, w - 10, h * .28 - 10)
  c.fillStyle = '#22221f'
  c.font = `bold ${h * .21}px Arial`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const name = 'КУЗНЕЧНОЕ'
  for (let i = 0; i < name.length; i++) c.fillText(name[i], w * (.1 + .8 * i / 8), h * .867, w * .078)
}

export function dutyPost({ H, frame, rod, solid, tops, plants, petals, garageBatches, Batch, surface, scene, roadLookup }) {
  let seed = 90173
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const a = bearing + duty.turn, base = datum + duty.floor, { long, deep, wall, high } = duty
  const walls = new Batch(), panes = new Batch(), rooms = []
  const main = frame(duty.x, base, duty.z, a)
  const side = (u, w, turn) => { const p = main.local(u, 0, w); return frame(p.x, base, p.z, a + turn) }
  const quad = (f, l, r, lo, hi, w = 0) => [f.local(l, lo, w), f.local(r, lo, w), f.local(r, hi, w), f.local(l, hi, w)]
  const corners = (l, r, lo, hi) => [[l, lo], [r, lo], [r, hi], [l, hi]]
  const inset = .15, coping = 0x8b867c
  let curtain = 0

  const track = side(0, deep / 2, 0), yard = side(0, -deep / 2, PI), north = side(-long / 2, 0, PI / 2), south = side(long / 2, 0, -PI / 2)
  for (const [f, span, holes] of [
    [track, long, windows.track.map(([u, ...o]) => [u - long / 2, ...o])],
    [yard, long, windows.yard.map(([u, ...o]) => [u - long / 2, ...o])],
    [north, deep, windows.north.map(([u, ...o]) => [deep / 2 - u, ...o])],
    [south, deep, [...windows.south, door].map(([u, ...o]) => [u - deep / 2, ...o])],
  ]) {
    for (const [l, r, lo, hi] of pieces(span, wall, holes)) walls.face(quad(f, l, r, lo, hi), plaster, corners(l, r, lo, hi).flatMap(([x, y]) => [x / 7.2, .503 + .494 * y / 3.6]))
    walls.face(quad(f, -span / 2, span / 2, wall, high, .02), 0xd4cdbe, mason('brick', corners(-span / 2, span / 2, 0, high - wall)))
    solid.face(quad(f, -span / 2, span / 2, -1.6, .05, .04), 0xa8a59b)
    f.box(0, high + .03, -.06, span + .24, .1, .4, coping)
    for (const [u, w, lo, hi] of holes) {
      const l = u - w / 2, r = u + w / 2
      for (const [p, q] of [[[l, lo], [l, hi]], [[l, hi], [r, hi]], [[r, hi], [r, lo]], [[r, lo], [l, lo]]])
        solid.face([f.local(...p, 0), f.local(...q, 0), f.local(...q, -inset), f.local(...p, -inset)], pale)
      if (!lo) {
        // Timber door in the deep south reveal. The joinery and fittings
        // are inferred, keeping the width and height in the old views.
        f.box(u, hi / 2, -inset + .03, w, hi, .07, 0x4b3a2e)
        for (const x of [l + .045, r - .045]) f.box(x, hi / 2, -.055, .09, hi, .115, brown)
        f.box(u, hi - .045, -.055, w - .18, .09, .115, brown)
        f.box(u, .046, -.013, w - .18, .07, .22, 0x746e60)
        for (const k of [-1, 1]) for (const [y, h] of [[.56, .68], [1.53, 1.01]]) {
          const x = u + k * w * .185
          f.box(x, y, -.08, w * .31, h, .025, brown)
          f.box(x, y, -.063, w * .31 - .043, h - .043, .023, 0x604d3c)
        }
        const pull = r - .147
        f.box(pull, 1.04, -.072, .07, .32, .036, 0x867a66)
        for (const y of [.97, 1.15]) rod(f.local(pull, y, -.057), f.local(pull, y, .025), .012, 0x9f9985)
        rod(f.local(pull, .97, .025), f.local(pull, 1.15, .025), .015, 0xc1b89d)
        continue
      }
      const tall = hi - lo > 1, lit = tall && f !== yard && rand() > .4 ? .94 + .05 * rand() : .4 * rand()
      const tile = tall ? curtain++ % 3 : 3, a = tile / 4 + .008, b = (tile + 1) / 4 - .008
      panes.face(quad(f, l, r, lo, hi, -inset), 0xffffff, [a, .31, b, .31, b, .99, a, .99])
      rooms.push(-.4, -.4, lit, .4, -.4, lit, .4, .4, lit, -.4, .4, lit)
      const bar = (u, y, w, h) => f.box(u, y, -inset + .03, w, h, .07, brown)
      for (const k of [l + .04, r - .04]) bar(k, (lo + hi) / 2, .08, hi - lo)
      for (const k of [lo + .04, hi - .04]) bar(u, k, w, .08)
      if (tall) bar(u, hi - .66, w, .07)
      else for (let k = 1, n = Math.round(w / .5); k < n; k++) bar(l + w * k / n, (lo + hi) / 2, .06, hi - lo)
      f.box(u, lo - .03, .04, w + .12, .05, .2, 0xb9b8b0)
    }
  }
  tops.face([[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, w]) => main.local(u * (long / 2 - .1), high - .05, w * (deep / 2 - .1))), 0x4b4945)
  main.box(-long / 2 + 3.4, high + .6, -deep / 2 + 1.7, 1.25, 1.35, .74, 0x8a5b48)
  main.box(-long / 2 + 3.4, high + 1.31, -deep / 2 + 1.7, 1.37, .1, .86, 0x6f6a61)
  for (const [u, w] of [[-6.4, 1.8], [3.1, -1.4]]) {
    rod(main.local(u, high - .1, w), main.local(u, high + .5, w), .12, 0x7f7d76)
    main.box(u, high + .55, w, .4, .06, .4, 0x5d5b56)
  }
  rod(main.local(-long / 2 + 5.2, high, -2.6), main.local(-long / 2 + 5.2, high + 4.2, -2.6), .03, 0x6d6c67)

  // Black letters on white boards, high on the parapet by the two corners near the tracks.
  const board = (f, u, y = wall + .36, w = 1.42, h = .4) => {
    f.box(u, y, .06, w + .06, h + .06, .07, 0x33322f)
    panes.face(quad(f, u - w / 2, u + w / 2, y - h / 2, y + h / 2, .1), 0xffffff, [0, .002, 1, .002, 1, .278, 0, .278])
    rooms.push(...Array(4).fill([.5, .5, 0]).flat())
  }
  board(track, long / 2 - 1.05)
  board(south, -deep / 2 + .95)
  board(north, deep / 2 - 1.05)

  // The way in: a concrete canopy, a step, a sheet screen against the wind and a bench under the windows.
  const mid = (canopy.from + canopy.to) / 2 - deep / 2, wide = canopy.to - canopy.from
  south.box(mid, 3.18, canopy.out / 2, wide, .17, canopy.out, 0xb5b0a4)
  tops.face([[-1, 0], [-1, 1], [1, 1], [1, 0]].map(([u, w]) => south.local(mid + u * wide / 2, 3.275, w * canopy.out)), 0x8d897f)
  // A folded edge covers the joint between the roofing and the slab.
  south.box(mid, 3.24, canopy.out, wide + .06, .078, .046, 0x716e65)
  for (const sign of [-1, 1]) south.box(mid + sign * wide / 2, 3.24, canopy.out / 2, .046, .078, canopy.out, 0x807e76)
  const way = door[0] - deep / 2
  south.box(way, -.3, .72, 2.3, .62, 1.44, 0xa39e93)
  const shield = way + 1.42
  south.box(shield, 1.05, .8, .038, 2.3, 1.55, 0x3d4442)
  for (const w of [.06, 1.55]) rod(south.local(shield, -.6, w), south.local(shield, 2.3, w), .035, 0x4d5451)
  for (const y of [.08, 2.19]) south.box(shield, y, .8, .064, .062, 1.55, 0x626a65)
  for (const w of [.55, 1.05]) south.box(shield, 1.13, w, .052, 2.1, .026, 0x525b56)
  const seat = side(long / 2 + bench.out, deep / 2 - bench.at, -PI / 2)
  for (const u of [-.8, .8]) {
    seat.box(u, .272, -.027, .052, .05, .49, 0x3a3936)
    rod(seat.local(u, -.3, .2), seat.local(u, .3, .2), .025, 0x3a3936)
    rod(seat.local(u, -.3, -.2), seat.local(u, .74, -.3), .025, 0x3a3936)
  }
  for (let i = 0; i < 4; i++) seat.box(0, .31, -.17 + .12 * i, 2, .035, .1, 0x8f7a58)
  for (let i = 0; i < 3; i++) seat.box(0, .45 + .13 * i, -.24 - .02 * i, 2, .1, .03, 0x8f7a58)

  // ----- Concrete steps up the bank between pipe rails -----
  const [ox, oz] = railPoint(0, 0), rail = frame(ox, datum, oz, bearing), { u, half } = flight
  for (const [from, to, y] of treads) {
    const down = Math.max(.35, y + .05)
    rail.box(u, y - down / 2 - .012, -(from + to) / 2, 2 * half, down, to - from, 0x9d978a)
    tops.face([[-half, from], [half, from], [half, to], [-half, to]].map(([k, out]) => rail.local(u + k, y, -out)), 0xbdb7a9)
  }
  const { off, posts } = handrail
  for (const k of [-off, off]) {
    for (const out of posts) rod(rail.local(u + k, flightLine(out) - .35, -out), rail.local(u + k, flightLine(out) + .95, -out), .028, pipe)
    for (let i = 1; i < posts.length; i++) rod(rail.local(u + k, flightLine(posts[i - 1]) + .95, -posts[i - 1]), rail.local(u + k, flightLine(posts[i]) + .95, -posts[i]), .031, pipe)
  }

  // ----- Limewashed kerbs, bowls of flowers and a bed on the bank -----
  const spot = (u, w) => { const [x, z] = railPoint(u, w); return frame(x, H(x, z), z, bearing) }
  for (let k = -long / 2 + .3; k < long / 2; k += .62) main.laid(k, .12, deep / 2 + .62, .5, .3, .14, 0xe6e2d6)
  for (const [u, w] of bowls) {
    const { local } = spot(u, w)
    for (const [from, to, r] of [[-.15, .12, .3], [.1, .24, .46], [.22, .42, .56]]) rod(local(0, from, 0), local(0, to, 0), r, 0xdcd8cc)
    rod(local(0, .4, 0), local(0, .43, 0), .49, 0x46382b)
    for (let i = 0; i < 9; i++) { const p = local(.4 * sin(2.4 * i) * Math.sqrt(i / 9), .42, .4 * cos(2.4 * i) * Math.sqrt(i / 9)); plants.meadow.push(p.x, p.y - .02, p.z, .16 + .12 * rand()); if (i % 2) dandelion(petals, p.x, p.y, p.z, i, 1.1) }
  }
  const [[l, r], [back, front]] = [bed.u, bed.w]
  for (let u = l; u <= r; u += .3) for (const w of [back, front]) spot(u, w).box(0, .06, 0, .24, .18, .12, 0xe9e5da, .5 * (rand() - .5))
  for (let w = back; w <= front; w += .3) for (const u of [l, r]) spot(u, w).box(0, .06, 0, .12, .18, .24, 0xe9e5da, .5 * (rand() - .5))
  for (let i = 0; i < 90; i++) {
    const [x, z] = railPoint(l + .2 + (r - l - .4) * rand(), back + .2 + (front - back - .4) * rand())
    plants.meadow.push(x, H(x, z) - .02, z, .18 + .2 * rand())
    if (i % 3 === 0) dandelion(petals, x, H(x, z) + .06, z, i, 1.1)
  }
  // Mown grass on the slope, longer by the rails, and the trees behind.
  for (let i = 0; i < 1500; i++) {
    const u = 122 + 82 * rand(), w = -2.6 - 22 * rand() ** 1.2, [x, z] = railPoint(u, w)
    if (Math.abs(u - flight.u) < 1.1 && w > -13.4 || u > 134.4 && u < 158.8 && w < -12.4 || roadLookup.blocked(x, z, null, .2)) continue
    plants.meadow.push(x, H(x, z) - .03, z, .13 + .3 * rand() ** 2 + (w > -5 ? .12 : 0))
  }
  for (const [u, w, h, kind] of dutyTrees) plants.trees.push([...railPoint(u, w), h, kind])

  walls.finish(scene, coatPicture(scene, surface), {}, true).name = 'duty office walls'
  const glazing = panes.finish(scene, surface(256, 256, picture), onTrim)
  glazing.name = 'duty office windows'
  glazing.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glazing.material.userData.homeWindows = 'photo'
}
