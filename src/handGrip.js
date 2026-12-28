import { fingers, makeReady, padOf, palmBones, palmFace, posedDigit, toBone } from './handShape.js'

// How the hand closes round things. Everything held is described by the
// distance to its surface, measured on the thing itself where it matters
// (`touch` comes from `gripFit.js`). The fingers bend, joint by joint, until they touch
// it, and the thumb is brought to a spot of its own. The frame of a held thing
// has Y up and -Z away from the one who holds it; the right hand comes from +X.
const { PI, abs, cos, hypot, max, min, round, sign, sin } = Math
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = a => {
  const l = hypot(...a)
  return a.map(v => v / l)
}

// Shapes, by their distance.
const rod = (r, to = 9) => (x, y, z) => {
  const out = hypot(x, z) - r, over = y - to
  return over <= 0 ? out : out <= 0 ? over : hypot(out, over)
}
const block = (w, h, d, at = [0, 0, 0], round = .002) => (x, y, z) => {
  const a = abs(x - at[0]) - w + round, b = abs(y - at[1]) - h + round, c = abs(z - at[2]) - d + round
  return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - round
}
// The outline of some points from above, as the ones that stick out furthest in
// each of so many directions, and how far a spot is from it.
const directions = Array.from({ length: 32 }, (_, i) => [cos(i * PI / 16), sin(i * PI / 16)])
function outline(points) {
  const ring = []
  for (const [u, v] of directions) {
    let most = -9, best
    for (const p of points) {
      const far = p[0] * u + p[1] * v
      if (far > most) {
        most = far
        best = p
      }
    }
    if (!ring.length || hypot(best[0] - ring.at(-1)[0], best[1] - ring.at(-1)[1]) > .002) ring.push(best)
  }
  const n = ring.length, sides = new Float64Array(5 * n), middle = [0, 1].map(i => ring.reduce((sum, p) => sum + p[i], 0) / n), size = max(...ring.map(p => hypot(p[0] - middle[0], p[1] - middle[1])))
  ring.forEach(([x, z], i) => {
    const [a, b] = ring[(i + 1) % n], long = hypot(a - x, b - z) || 1
    sides.set([x, z, (a - x) / long, (b - z) / long, long], 5 * i)
  })
  const gap = (x, z) => {
    // Far away it does not have to be exact.
    const off = hypot(x - middle[0], z - middle[1]) - size
    if (off > .03) return off
    let inside = -9, out = 9
    for (let i = 0; i < 5 * n; i += 5) {
      const p = x - sides[i], q = z - sides[i + 1], u = sides[i + 2], v = sides[i + 3], t = min(sides[i + 4], max(0, p * u + q * v)), a = p - t * u, b = q - t * v
      inside = max(inside, p * v - q * u)
      out = min(out, a * a + b * b)
    }
    return inside < 0 && n > 2 ? inside : Math.sqrt(out)
  }
  return { ring, gap, size }
}
// Something upright by its outline at each height, a little of it at a time.
const layer = .006
function column(touch) {
  const rings = new Map(), at = k => {
    if (!rings.has(k)) {
      const points = [-1, 0, 1].flatMap(i => touch.slice((k + i) * layer)).flat()
      rings.set(k, points.length ? outline(points) : null)
    }
    return rings.get(k)
  }
  const solid = (x, y, z) => {
    let k = round(y / layer), off = 0
    // Above and below it there is only its nearest end.
    while (k && !at(k)) {
      k -= sign(k)
      off += layer
    }
    const gap = at(k)?.gap(x, z) ?? .1
    return off ? hypot(off, max(0, gap)) : gap
  }
  return { solid, at }
}
// One side of something as far as the fingers go, up to its right edge: how far
// near or far (`way`) it reaches at a spot, and how steep it is there.
function surface(touch, right, way) {
  const lines = new Map(), at = k => {
    if (!lines.has(k)) {
      // The thumb is on what is right there. The fingers lie straight along the
      // whole underside.
      const line = touch.side(k * layer, .013, way > 0 ? -.05 : -.15, right + .002, way)
      lines.set(k, line ? Float64Array.from({ length: 45 }, (_, i) => line(-.05 + .002 * i)) : null)
    }
    return lines.get(k)
  }
  const reach = (x, y) => {
    let k = round(y / layer)
    while (k && !at(k)) k -= sign(k)
    const line = at(k) ?? at(-2) ?? at(2)
    if (!line) return [way * .004, 1]
    const to = min(42.99, max(1, (x + .05) / .002)), i = to | 0, step = line[i + 1] - line[i]
    return [line[i] + step * (to - i), hypot(1, (line[i + 2] - line[i - 1]) / .006)]
  }
  // The last height with anything there, going up (1) or down (-1).
  const end = way => {
    let k = 0
    while (abs(k) < 16 && at(k + way)) k += way
    return k * layer
  }
  return { reach, end }
}
// Where a line that comes in towards the middle meets the surface, and the way
// the surface faces there.
function meet(solid, [x, y, z], [u, v, w]) {
  let t = 0
  for (let i = 0; i < 40 && t < .3; i++) {
    const gap = solid(x + t * u, y + t * v, z + t * w)
    if (gap < 2e-4) break
    t += gap
  }
  const p = [x + t * u, y + t * v, z + t * w], e = .0015, slope = k => solid(...p.map((c, i) => c + e * (i === k))) - solid(...p.map((c, i) => c - e * (i === k)))
  const out = [slope(0), 0, slope(2)]
  return { at: p, faces: hypot(...out) ? unit(out).map(c => -c) : [u, v, w] }
}
const pipe = r => (x, y, z) => hypot(x, y) - r

// Lay the palm on something: which spot of the hand goes where, the way the
// palm faces and the way the fingers run.
const hollow = [.001, .074, palmFace]
function lay({ spot = hollow, at, faces, fingers: way }) {
  const n = unit(faces), z = n.map(v => -v), k = dot(way, z), y = unit(way.map((v, i) => v - k * z[i])), x = cross(y, z)
  const turn = p => [0, 1, 2].map(i => x[i] * p[0] + y[i] * p[1] + z[i] * p[2]), move = turn(spot).map((v, i) => at[i] - v)
  const turnInto = q => [dot(q, x), dot(q, y), dot(q, z)]
  return { x, y, z, move, turnInto, into: p => turnInto(p.map((v, i) => v - move[i])) }
}

// How close a finger bone comes to touching.
function gapOf({ a, d, r }, solid) {
  let gap = 1
  for (const t of [0, .25, .5, .75, 1]) gap = min(gap, solid(a[0] + t * d[0], a[1] + t * d[1], a[2] + t * d[2]) - r)
  return gap
}
function nearest(bones, x, y, z) {
  let gap = 1
  for (const b of bones) gap = min(gap, toBone(b, x, y, z))
  return gap
}
// Fingers lie side by side, unless they are asked to spread.
const beside = fingers.map(f => -.9 * f.lean)
// How far fingers and thumbs bend: least and most, at each joint.
export const limits = {
  finger: { low: [-.3, 0, -.12, -.3], high: [1.5, 1.8, 1.1, .3], rest: [.5, .6, .35, 0], stiff: [.12, .12, .2, .9] },
  thumb: { low: [-.75, -.35, -.2, -.25, -.3], high: [.75, 1.3, 1.9, .85, .8], rest: [.05, .5, .9, .2, .12], stiff: [.1, .08, .06, .3, .5] },
}
// Close one finger from the root to the tip. `press` lets the wool give.
function close(i, side, solid, { ready: open = [-.12, .16, .1], most = [1.38, 1.8, 1.1], press = .0012 } = {}) {
  const angles = [...open, side], ready = makeReady({ fingers: [], thumb: [0, 0, 0, 0, 0] })
  ready.fingers[i] = angles
  const both = (x, y, z) => min(solid(x, y, z), nearest(palmBones, x, y, z))
  for (let j = 0; j < 3; j++) {
    const touching = () => posedDigit(i, ready).some((b, k) => k >= j && gapOf(b, k ? both : solid) < -press)
    for (let step = .12; step > .004;) {
      angles[j] += step
      if (angles[j] <= most[j] && !touching()) continue
      angles[j] -= step
      step /= 2.5
    }
  }
  return angles
}
// Bring the pad of a finger or the thumb to a spot, facing it. Small steps in
// one joint after another, as long as they help.
function reach(digit, pose, { at, faces, rest, avoid, flat = 1 }, start) {
  const range = limits[digit === 4 ? 'thumb' : 'finger'], wish = rest ?? range.rest, angles = [...start ?? wish]
  const ready = { ...pose, fingers: [...pose.fingers], thumb: digit === 4 ? angles : pose.thumb }
  if (digit < 4) ready.fingers[digit] = angles
  let best = Infinity
  const cost = () => {
    if (digit === 4) ready.root = makeReady(ready).root
    const pad = padOf(digit, ready)
    let sum = ((pad.at[0] - at[0]) ** 2 + (pad.at[1] - at[1]) ** 2 + (pad.at[2] - at[2]) ** 2) * 4e4 + flat * (1 - dot(pad.face, faces)) * 1.6
    angles.forEach((a, k) => { sum += range.stiff[k] * (a - wish[k]) ** 2 })
    // Only what is already better than before is worth measuring further.
    if (sum >= best) return sum
    for (const b of posedDigit(digit, ready)) sum += 9e4 * min(0, gapOf(b, avoid) + .0012) ** 2
    return sum
  }
  best = cost()
  for (let step = .32; step > .006; step *= .5) for (let round = 0, better = true; better && round < 14; round++) {
    better = false
    for (let k = 0; k < angles.length; k++) for (const way of [1, -1]) {
      const was = angles[k]
      angles[k] = min(range.high[k], max(range.low[k], was + way * step))
      const now = cost()
      if (now < best - 1e-7) {
        best = now
        better = true
        break
      }
      angles[k] = was
    }
  }
  return { angles, cost: best }
}

// The way from the wrist to the elbow in your own view.
const elbow = [.46, -.6, .65]
// The same for a glove that lies on its back, as under a plate.
const lying = ([x, y, z]) => [x, -z, y]
// Solve a whole grip. `wrap` names the fingers that close on their own, `to`
// gives the others a spot in the frame of the thing.
function grip({ solid, hand, wrap = [0, 1, 2, 3], to = {}, thumb, sides = beside, closing = {}, set = {}, arm = elbow }) {
  // A grip tests thousands of points against the item. Change coordinates
  // directly so each sample needs no intermediate vectors.
  const place = lay(hand), { x, y, z, move } = place
  const local = (a, b, c) => solid(
    x[0] * a + y[0] * b + z[0] * c + move[0],
    x[1] * a + y[1] * b + z[1] * c + move[1],
    x[2] * a + y[2] * b + z[2] * c + move[2],
  )
  const pose = { fingers: fingers.map((_, i) => [.3, .4, .25, sides[i]]), thumb: [0, .4, .7, .2, .2] }
  for (const i in set) pose.fingers[i] = [...set[i], sides[i]]
  for (const i of wrap) pose.fingers[i] = close(i, sides[i], local, closing)
  const target = spot => ({ ...spot, at: place.into(spot.at), faces: place.turnInto(unit(spot.faces)) })
  const around = skip => {
    const ready = makeReady(pose), others = [0, 1, 2, 3].filter(i => i !== skip && (skip === 4 || abs(i - skip) > 1 || !(i in to))).flatMap(i => posedDigit(i, ready))
    return (x, y, z) => min(local(x, y, z), skip === 4 ? nearest(others, x, y, z) : 1)
  }
  for (const i in to) pose.fingers[i] = reach(+i, pose, { ...target(to[i]), avoid: around(+i) }, pose.fingers[i]).angles
  // Another way to begin, in case the first one gets stuck.
  const goal = { ...target(thumb), avoid: around(4) }, first = reach(4, pose, goal), second = first.cost > 1 && reach(4, pose, goal, [-.3, .9, 1.2, .1, .1])
  pose.thumb = (second.cost < first.cost ? second : first).angles
  return { pose, place, arm, solid }
}

const around = (r, degrees, y) => {
  const a = degrees * PI / 180
  return [r * cos(a), y, -r * sin(a)]
}
// How thick something is that finger and thumb, or the whole fist, close on at
// the origin.
function thickness(touch, y, most, usual) {
  const near = touch?.side(y, .008, -.011, .011, 1), far = touch?.side(y, .008, -.011, .011, -1)
  const r = near && far ? min(near(0), -far(0)) : 0
  return r > .001 && r < most ? r : usual
}
// A stick or a handle in the fist, upright, with the thumb over the fingers. It
// crosses the palm at a slant, as sticks do.
const fist = (solid, r, x = 0, z = 0, y = 0) => grip({
  solid, hand: { at: [x + r * .96, y + .004, z + r * .28], faces: [-.96, .04, -.26], fingers: [-.26, .4, -.88] },
  thumb: { at: [x + (r + .0275) * cos(3.7), y + .02, z - (r + .0275) * sin(3.7)], faces: [.8, -.12, -.6], flat: .5 },
})

// Between the finger and the thumb. The other fingers stay curled behind it.
const pinch = (solid, r, x = 0, z = 0, y = 0) => grip({
  solid, hand: { spot: [-.03, .118, -.058], at: [x, y + .002, z], faces: [-.9, -.2, -.28], fingers: [-.38, .62, -.68] },
  wrap: [], to: { 0: { at: [x, y + .003, z - r], faces: [0, 0, 1], rest: [.75, .7, .35, -.05], flat: .6 } },
  set: { 1: [.95, .95, .5], 2: [1.05, 1.1, .55], 3: [1.1, 1.2, .6] }, thumb: { at: [x, y - .002, z + r], faces: [0, 0, -1] },
})

// Each of these solves one way of holding.
export const grips = {
  fist(touch) {
    const r = thickness(touch, 0, .0145, .009)
    return fist(rod(r), r)
  },
  // Hanging from a bar, or lifting something by its edge. The arm goes straight
  // on from the hand.
  bar: (touch, r = .0165) => grip({
    solid: rod(r), hand: { spot: [0, .08, palmFace], at: [r * .96, 0, r * .28], faces: [-.96, 0, -.26], fingers: [-.26, .1, -.96] },
    thumb: { at: around(r + .0275, 225, .03), faces: [.7, -.2, -.68], flat: .5 }, arm: [.24, 0, 1],
  }),
  // Round a bottle, a cup, a carton or an apple, along its own outline.
  wrap(touch, low = false) {
    const { solid, at } = column(touch), points = [-5, -3, 0, 3].flatMap(k => at(k)?.ring ?? []), xs = points.map(p => p[0]), zs = points.map(p => p[1])
    const right = max(...xs), left = min(...xs), near = max(...zs), far = min(...zs), wide = (right - left) / 2, deep = (near - far) / 2, r = min(wide, deep), x = right - wide, z = near - deep
    // It ends at the top, or below the cap of a mushroom. A thin stem is pinched
    // there.
    let up = 0, down = 0
    const spreads = k => at(k + 2)?.size > 1.5 * at(k).size
    while (up < 9 && at(up + 1) && !spreads(up)) up++
    while (down > -5 && at(down - 1)) down--
    const top = up * layer, cap = spreads(up)
    if (r < .0145) return cap ? pinch(solid, r, x, z, min(0, top - .012)) : fist(solid, r, x, z)
    // The more it is like a box, the straighter the thumb lies on its front.
    const ring = at(4)?.ring ?? points, area = abs(ring.reduce((sum, [a, b], i) => sum + a * ring[(i + 1) % ring.length][1] - b * ring[(i + 1) % ring.length][0], 0)) / 2
    const square = area > 3.55 * wide * deep, turn = (266 - max(0, 1 - r / .034) * 40) * PI / 180
    // Something low is held between the fingers and the thumb near its top.
    // A thermos cap is only a few centimetres tall. Pinch the lower
    // band, keeping a clear rim for drinking and touching another glass.
    const y = low ? .008 : min(.022, top - (cap ? .018 : .006))
    const spot = square ? meet(solid, [x + wide * .12, y, near + .06], [0, 0, -1]) : meet(solid, [x + .15 * cos(turn), y, z - .15 * sin(turn)], [-cos(turn), 0, sin(turn)])
    return grip({
      solid, hand: { at: [right - wide * .02, low ? -.041 : min(-.012, top - (cap ? .052 : .04)), z + deep * .14], faces: [-1, .02, -.14], fingers: [-.2, .34, -.92] },
      // A finger that misses a small apple stays beside the others.
      closing: down < -4 ? {} : { most: [.95, 1.1, .65] }, thumb: spot,
    })
  },
  // The water pistol sits upright, with the index finger inside the guard.
  trigger() {
    const handle = block(.014, .044, .017, [0, -.008, .008], .006)
    return grip({
      solid: (x, y, z) => handle(x, y, z + y * .16),
      hand: { at: [.014, -.021, .014], faces: [-.98, .02, -.2], fingers: [-.22, .07, -.96] },
      wrap: [1, 2, 3], sides: [0, -.27, -.08, .04],
      to: { 0: { at: [0, .018, -.03], faces: [0, 0, 1], rest: [.5, 1, .4, 0] } },
      thumb: { at: [-.012, .01, .021], faces: [.25, 0, -.97] },
    })
  },
  // Three fingers hold the tin and the first rests on the nozzle.
  tin(touch, r, [x, y, z]) {
    const body = rod(r, y - .034), cap = rod(.0085, y)
    return grip({
      solid: (a, b, c) => min(body(a, b, c), cap(a - x, b, c - z)),
      hand: { at: [r * .98, -.004, r * .11], faces: [-1, -.46, -.11], fingers: [-.05, 1.1, -.9] },
      wrap: [1, 2, 3], to: { 0: { at: [x + .001, y, z + .001], faces: [0, -1, 0], rest: [.1, .95, .5, 0] } },
      thumb: { at: around(r, 262, .012), faces: [.14, 0, -.99] },
    })
  },
  // Finger and thumb hold something no thicker than a pencil.
  pinch(touch) {
    const r = thickness(touch, 0, .012, .002)
    return pinch(rod(r), r)
  },
  // By the edge of a packet, a bar or a slice: the fingers lie flat behind it
  // and the thumb in front. It counts as endless, so that no finger curls over.
  // A plate or a pie lies on the fingers, which then point away from the walker.
  edge(touch, flat = false, clearance = 0) {
    const side = min(.036, max(.012, touch.reach(-.03, .012))), near = surface(touch, side, 1), far = surface(touch, side, -1)
    const solid = (x, y, z) => {
      const [front, a] = near.reach(x, y), [back, b] = far.reach(x, y), over = x - side
      // On a thin sheet even the usual millimetre of compression lets
      // the wool poke through the ink. Leave that room on the far side.
      const off = max((z - front) / a, (back - clearance - z) / b)
      return over > 0 ? hypot(over, max(0, off)) : max(over, off)
    }
    const front = near.reach(0, -.01)[0], behind = min(...[.01, -.012, -.034].map(y => far.reach(side - .014, y)[0])), deep = (front - behind) / 2, thick = deep > .034
    // Something narrow lies across them.
    const across = flat && far.end(1) < .05
    return grip({
      solid, closing: { ready: [-.3, .1, .06] }, thumb: meet(solid, [thick ? -.004 : .003, thick ? .006 : flat ? -.022 : -.02, front + .05], [0, 0, -1]),
      hand: flat
        ? { spot: [0, .106, -.0137], at: [side - .012, across ? -.016 : -.004, behind - .001], faces: [-.2, -.1, .97], fingers: across ? [-.95, .2, -.1] : [-.72, .68, -.08] }
        : thick
          ? { spot: [0, .078, palmFace], at: [side + .001, -.012, behind + deep - .012], faces: [-1, 0, .06], fingers: [-.1, .3, -.95] }
          : { spot: [0, .108 - .5 * max(0, deep - .008), -.0137 - .3 * max(0, deep - .008)], at: [side - .002, -.03, behind - .001], faces: [-.34, 0, .94], fingers: [-.92, .16, -.33] },
      arm: flat ? lying(elbow) : elbow,
    })
  },
  // A loaf is too thick for that. It lies on the whole hand, with the thumb at
  // its end.
  under(touch) {
    const side = min(.036, touch.reach(-.02, .02)), far = surface(touch, side, -1), edge = far.end(-1), beyond = far.end(1), x = side - .028, low = far.reach(x, 0)[0]
    const solid = (a, b, c) => {
      const [back, slope] = far.reach(a, b), out = [a - side, edge - b, b - beyond, (back - c) / slope]
      return hypot(...out.map(v => max(0, v))) + min(0, max(...out))
    }
    return grip({
      solid, hand: { at: [x, -.004, low - .001], faces: [0, 0, 1], fingers: [-.62, .78, 0] }, closing: { ready: [-.2, .05, .04], most: [.9, .9, .6] },
      thumb: { at: [side, .004, low + .03], faces: [-1, 0, 0] }, arm: lying(elbow),
    })
  },
  // The open hand under something the size of a snowball, or under a bowl that
  // stands away from the middle.
  ball: (touch, r = .079, x = 0, y = 0) => grip({
    solid: (a, b, c) => hypot(a - x, b - y, c) - r, hand: { at: [x, y - r, .012], faces: [0, 1, -.15], fingers: [0, .15, -1] },
    sides: [.04, .01, -.02, -.05], closing: { most: [.75, .85, .5] }, thumb: { at: [x + r * .93, y - r * .3, -r * .22], faces: [-.93, .3, .22] },
  }),
  // Slide the fingers under the base of the thermos cup. Keep the wrist
  // below the glove that will wrap around it from the other side.
  serve: () => ({
    pose: { fingers: [[.2, .24, .12, -.04], [.22, .25, .12, 0], [.25, .26, .14, .03], [.3, .28, .16, .08]], thumb: [.12, .3, .72, .12, .14] },
    place: lay({ at: [0, -.063, .064], faces: [0, 1, .32], fingers: [0, .32, -1] }), arm: elbow,
  }),
  // Fingers support a folded garment from underneath, with the thumb
  // hooked over its edge. Every cut rests on the same plane at y = -.035.
  fold: () => ({
    pose: { fingers: [[.078, .058, .048, -.081], [.059, .058, .04, -.018], [.067, .05, .04, .045], [.103, .05, .048, .126]], thumb: [.75, .76, .97, .85, .67] },
    place: lay({ at: [.004, -.036, .004], faces: [0, 1, 0], fingers: [-.62, 0, -.78] }), arm: elbow,
  }),
  // A hollow palm for berries.
  cup: () => ({
    pose: { fingers: [[.42, .5, .3, 0], [.46, .52, .32, 0], [.5, .56, .34, 0], [.56, .6, .36, .02]], thumb: [.12, .62, .75, .12, .2] },
    place: lay({ at: [0, -.053, 0], faces: [0, 1, 0], fingers: [0, 0, -1] }), arm: elbow,
  }),
  // A loose fist on its side, with the thumb on top. Its end is tucked behind the
  // first finger, and springs out from there.
  flick: () => ({
    pose: { fingers: [[.7, 1.3, .7, .1], [1, 1.15, .55, 0], [1.05, 1.2, .6, 0], [1.15, 1.25, .65, .05]], thumb: [.16, .66, 1.88, .83, .78] },
    place: lay({ at: [0, -.02, 0], faces: [-.86, -.3, .4], fingers: [-.5, .35, -.8] }), arm: unit([.5, -.42, .76]),
  }),
  // Round the outside of a barrel that points ahead: the fingers over the top,
  // the first one nearest the eye, and the thumb below.
  barrel: (touch, r) => grip({
    solid: pipe(r), hand: { at: [r * .97, -r * .18, -.002], faces: [-.98, .18, 0], fingers: [.18, .98, 0] },
    thumb: { at: [r * cos(-1.2), r * sin(-1.2), .046], faces: [-cos(-1.2), -sin(-1.2), 0] }, arm: [.44, -.89, .11],
  }),
  // A lighter in the fist, with the thumb on its wheel.
  lighter: (touch, up) => grip({
    solid: block(.012, .036, .0065, [0, up, 0]), hand: { at: [.0115, up - .012, .002], faces: [-.95, 0, -.2], fingers: [-.24, .34, -.9] },
    thumb: { at: [-.004, up + .056, .001], faces: [0, -1, 0], rest: [-.2, .4, .9, .3, .3] },
  }),
  // A pocket box between the thumb and the fingers.
  box: (touch, wide, tall, deep, up) => grip({
    solid: block(.2, .2, deep, [0, up, 0]), hand: { spot: [0, .104, -.0137], at: [wide * .8, up - tall * .72, -deep - .001], faces: [-.32, 0, .94], fingers: [-.85, .4, -.3] },
    closing: { ready: [-.3, .1, .06] }, thumb: { at: [wide * .25, up - tall * .55, deep], faces: [0, 0, -1] },
  }),
}
