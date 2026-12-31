// Going up a rope that a friend holds from above: who holds it, who ties in, and how every fall ends on it.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { belayPlay, knotOf, knotsOn, room, stance, tight, waist } = await import('../src/belay.js')
const { climbView } = await import('../src/climbView.js')
const { signs } = await import('../src/pals.js')
const { ropePath } = await import('../src/ropePath.js')
const { ropePlay } = await import('../src/ropes.js')
const { writeRope } = await import('../src/ropePlan.js')
const { ropeShape, ropeView, tautView } = await import('../src/ropeView.js')
const { trailWalker } = await import('../src/trailWalker.js')
const { walker } = await import('../src/walk.js')
const { dressPosition, passOn, position, poseActions, readPosition } = await import('../src/walkParty.js')

const { abs, cos, hypot, max, min, PI, sin } = Math
const none = -Infinity
// A cliff that faces +z, `tall` metres high, with an edge for the fingers every 45 cm. Between the
// heights in `bare` it has none.
function cliff(tall = 9, { bare = [0, 0] } = {}) {
  const quads = [], quad = (a, b, c, d) => quads.push([a, b, c], [a, c, d])
  quad([-20, tall, .02], [20, tall, .02], [20, tall, -20], [-20, tall, -20])
  for (let y = 0; y < tall - 1e-6; y += .45) {
    const up = min(tall, y + .45), mid = up - .12
    quad([-20, y, .02], [20, y, .02], [20, mid, .02], [-20, mid, .02])
    const out = up > bare[0] && up < bare[1] ? .02 : .08
    quad([-20, mid, out], [20, mid, out], [20, up, out], [-20, up, out])
    if (out > .02) quad([-20, up, out], [20, up, out], [20, up, .02], [-20, up, .02])
  }
  const level = (x, z) => z <= .02 ? tall : 0
  return { tall, level, faces(x0, y0, z0, x1, y1, z1, add) {
    for (const [a, b, c] of quads) if (min(a[1], b[1], c[1]) <= y1 && max(a[1], b[1], c[1]) >= y0 && min(a[2], b[2], c[2]) <= z1 && max(a[2], b[2], c[2]) >= z0) add(...a, ...b, ...c, 3)
  }, floorAt: (x, z, y) => tall <= y && z <= .02 ? tall : z > .02 && y >= 0 ? 0 : none }
}
const knotted = { id: 1, x: 0, z: -3, yaw: PI, length: 30 }
// Friends round one rope, each with a page of their own. What they see of each other has been over the
// wire. There can be `more` ropes at other trees along the same edge.
function party(rock, ...places) {
  const wire = [], tied = [0, ...rock.more ?? []].map((x, i) => ({ ...knotted, id: i + 1, x, y: rock.tall + .75 }))
  const pages = places.map((at, slot) => {
    const s = { mode: 'walk', season: 1, weather: 'clear', pitch: .5, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity, immersion: 0, crouch: 0, ...at }
    const me = { slot, s, news: [], marks: [], sounds: [], held: [] }, friends = () => pages.filter(o => o !== me).map(o => ({ ...o.pose(), ...o.seen?.(), slot: o.slot }))
    let ropes, belay
    me.player = walker({ buildings: [], lakes: [], roads: [] }, s, false, rock.level, rock.level, [], null, { chance: () => .999, rock: { near: () => true, faces: rock.faces, wet: () => 0, tell: kind => me.news.push(kind),
      ropes: (...v) => s.tied ? belay.knots(...v) : ropes.knots(...v), ropeBy: (...v) => s.tied ? belay.stop(...v) : ropes.by(...v),
      belay: { stop: (...v) => belay.stop(...v), caught: () => belay.caught(), draws: (...v) => belay.draws(...v) } } })
    me.player.start(at.x, at.z, at.yaw, false, true)
    Object.assign(s, { pitch: .5, ...at })
    me.pose = () => readPosition(JSON.stringify(position(s, me.player)))
    me.friends = friends
    me.ropes = ropes = ropePlay({ s, player: me.player, trees: x => [{ x, z: -3, foot: rock.tall, r: .14 }], faces: rock.faces, friends, busy: path => belay.busy(path) })
    ropes.restore(tied.map(writeRope))
    me.belay = belay = belayPlay({ s, player: me.player, ropes: () => ropes, faces: rock.faces, friends, slot: () => slot, mark: (who, kind) => me.marks.push([who, kind]), sign: (what, to) => wire.push([what, to, slot]),
      sound: kind => me.sounds.push(kind), held: (...v) => me.held.push(v) })
    me.height = () => me.player.surface(s.x, s.z) + s.jump
    me.walk = [0, 0, false, false]
    return me
  })
  const run = (time, until = () => false) => {
    let t = 0
    for (; t < time && !until(); t += 1 / 60) {
      for (const me of pages) {
        const [right, back, fast, duck] = me.walk
        me.player.step(1 / 60, ...me.belay.steer(right, back), fast, undefined, duck)
        me.ropes.step(1 / 60)
        me.belay.step(1 / 60)
      }
      for (const [what, to, from] of wire.splice(0)) pages[to].belay.met({ ...pages[from].pose(), slot: from })
    }
    return t
  }
  return { pages, run }
}
const side = { x: 1.3, z: -.4, yaw: PI / 2 + .3 }, foot = { x: .3, z: .9, yaw: 0 }
// One holds the rope from the edge, and the other has tied in at the foot.
function roped(rock = cliff(), more = {}) {
  const all = party(rock, side, { ...foot, ...more }), [top, low] = all.pages
  all.run(.1)
  assert.equal(top.belay.use(), 'belay')
  all.run(.1)
  assert.equal(low.belay.use(), 'tie')
  all.run(.1)
  return { ...all, top, low }
}
const onRope = me => !!me.s.climb?.rope

const near = (a, b, d, note) => assert.ok(hypot(a.x - b.x, a.y - b.y, a.z - b.z) < d, `${note ?? ''} ${JSON.stringify([a, b])}`)

test('a tight rope runs straight from the edge to the waist, and out round what sticks out', () => {
  const smooth = cliff(9), path = ropePath({ ...knotted, y: 9.75 }, smooth)
  assert.ok(abs(path.dz - 1) < .02 && abs(path.dx) < .1, 'over an edge that faces +z')
  const me = { x: 1.2, y: 2, z: .56 }, knot = knotOf(path, me), line = tight(path, knot, smooth.faces)
  assert.ok(abs(knot.y - 2 - waist) < 1e-9 && knot.z < me.z)
  near(line[0], path.lip, .001)
  near(line.at(-1), knot, .001)
  // A shelf that stands out 1.4 m keeps the rope away from the wall below it. A tree does not.
  for (const [kind, out] of [[3, true], [4, false]]) {
    const shelf = (...at) => {
      smooth.faces(...at)
      at.at(-1)(-20, 6, 1.4, 20, 6, 1.4, 20, 5.4, 1.4, kind)
      at.at(-1)(-20, 6, 1.4, 20, 5.4, 1.4, -20, 5.4, 1.4, kind)
    }
    const round = tight(path, knot, shelf)
    assert.equal(round.some(p => p.z > 1.35 && p.y > 5 && p.y < 6.4), out, `kind ${kind}`)
    assert.ok(round.every((p, i) => !i || p.y < round[i - 1].y), 'always downwards')
  }
  // Every 40 cm a knot, counted from the climber.
  const knots = knotsOn(line, 2)
  assert.ok(knots.filter(k => k.y < knot.y).length >= 4 && knots.every(k => k.y < 9.2))
  const above = knots.filter(k => k.y >= knot.y - 1e-6).sort((a, b) => a.y - b.y)
  above.slice(1).forEach((k, i) => assert.ok(abs(hypot(k.x - above[i].x, k.y - above[i].y, k.z - above[i].z) - .4) < .06))
  // Near the edge there is little room to the side, and further below more.
  const { aside, deep } = stance(path, me)
  assert.ok(abs(abs(aside) - 1.2) < .3 && deep > 5)
  assert.ok(room(path, { ...me, y: 7 }) < room(path, me) && room(path, { ...me, x: 9 }) < 0)
})

test('a diagonal step or two controls together cannot hurry the friend holding the rope', () => {
  const { top } = roped()
  const pace = hypot(...top.belay.steer(0, -1))
  assert.ok(0 < pace && pace < 1)
  for (const [x, z] of [[1, -1], [0, -2], [2, -2], [.3, -.4]]) {
    const [right, back] = top.belay.steer(x, z)
    assert.ok(abs(hypot(right, back) - pace * min(1, hypot(x, z))) < 1e-9)
    assert.ok(abs(right * z - back * x) < 1e-9)
    assert.equal(top.s.offer, 'belay')
  }
})

test('one friend holds the rope at the edge, and the other ties in at the foot', () => {
  const { pages: [top, low], run } = party(cliff(), side, foot)
  run(.1)
  assert.equal(low.belay.target(), undefined, 'nobody holds it yet')
  const offer = top.belay.target()
  assert.equal(offer?.act, 'belay')
  assert.equal(offer.friend.slot, 1)
  top.belay.use(offer)
  run(.1)
  assert.equal(top.pose().up, 'belay')
  assert.equal(top.belay.target()?.act, 'rest')
  const tie = low.belay.target()
  assert.equal(tie?.act, 'tie')
  assert.equal(tie.friend.slot, 0)
  assert.deepEqual([low.marks.at(-1), low.sounds.at(-1)], [[0, 'rope'], 'cord'], 'who has a rope, and it can be heard where it hangs')
  assert.equal(low.belay.use(tie), 'tie')
  run(.1)
  assert.equal(low.pose().up, 'tied')
  assert.equal(low.belay.target()?.act, 'untie')
  assert.deepEqual(top.marks.at(-1), [1, 'rope'])
  // Both pages agree about who holds whom, and so would a third.
  for (const me of [top, low]) assert.deepEqual(me.belay.status().ropes, [{ rope: 1, by: 0, top: true, climber: 1 }])
  // The host passes both on as they are, and pages of today know no other words for it.
  for (const me of [top, low]) assert.equal(readPosition(passOn(JSON.stringify(position(me.s, me.player)))).up, me.pose().up)
  assert.ok(signs.includes('held'))
  assert.equal(readPosition(JSON.stringify({ ...JSON.parse(JSON.stringify(position(low.s, low.player))), up: 'flying' }))?.up, undefined)
  low.belay.use()
  run(.1)
  assert.ok(!low.s.tied && !low.pose().up)
})

test('nobody is asked to hold a rope from the wrong place, for nobody, or with hands that are busy', () => {
  const act = (a, b, change = () => {}) => {
    const { pages: [top, low], run } = party(cliff(), a, b)
    change(top.s, low.s)
    run(.05)
    return top.belay.target()?.act
  }
  assert.equal(act(side, foot), 'belay')
  assert.equal(act({ ...side, x: .3, z: -.3 }, foot), undefined, 'at the edge itself there is the rope to climb down')
  assert.equal(act({ ...side, x: 5 }, foot), undefined, 'too far from the rope')
  assert.equal(act({ ...side, yaw: -PI / 2 }, foot), undefined, 'the back turned to it')
  assert.equal(act(side, { ...foot, z: 14 }), undefined, 'nobody at the foot')
  assert.equal(act(side, { x: 2.2, z: -1, yaw: 0 }), undefined, 'both on top')
  assert.equal(act(side, foot, s => { s.seat = { x: 1.3, z: -.4, y: 9 } }), undefined)
})

test('whoever is tied in goes up the rope, never the bare rock', () => {
  const { top, low, run } = roped()
  low.walk = [0, -1, false, false]
  let highest = 0, longest = 0
  const took = run(20, () => {
    assert.ok(!low.s.climb || onRope(low), 'the hands stay on the rope')
    longest = max(longest, JSON.stringify(position(low.s, low.player)).length)
    highest = max(highest, low.height())
    return !low.s.tied
  })
  assert.ok(took < 13, `${took}`)
  assert.ok(longest < 420, `a pose fits into its message: ${longest}`)
  assert.ok(highest > 8.9 && !low.s.climb)
  assert.equal(low.sounds.at(-1), 'cord', 'the knot comes undone')
  run(.2)
  assert.ok(top.marks.some(([who, kind]) => who === 1 && kind === 'top'))
  assert.equal(top.pose().up, 'belay', 'the rope stays in the hands for the next one')
})

test('a fall ends on the rope, where the arms rest until the climb goes on', () => {
  const { top, low, run } = roped()
  low.walk = [0, -1, false, false]
  run(6)
  low.s.arms = .3
  const before = low.height()
  low.walk = [0, 0, false, true]
  run(.05)
  assert.ok(!low.s.climb && low.s.jump > 3, 'let go')
  low.walk = [0, 0, false, false]
  run(1, () => onRope(low))
  assert.ok(onRope(low) && before - low.height() < 1.1, `${before - low.height()}`)
  assert.ok(!low.s.landing && !low.s.hurt)
  run(.1)
  // Both ends feel it, and the friend above learns who hangs there.
  assert.ok(top.marks.some(([who, kind]) => who === 1 && kind === 'held'))
  assert.equal(top.held.length, 1)
  assert.equal(top.held[0][1], false)
  assert.ok(top.sounds.includes('cord') && top.belay.kick()?.pitch > 0)
  const hangs = low.height()
  run(2.6)
  assert.equal(low.belay.strung()[0].climber.fists.length, 2, 'both hands on the rope')
  assert.ok(low.s.arms > .85 && abs(low.height() - hangs) < .05, `${low.s.arms}`)
  assert.equal(top.belay.kick(), null)
  // And on up the rope.
  low.walk = [0, -1, false, false]
  run(1.2)
  assert.ok(onRope(low) && low.height() > hangs + .5)
  run(14, () => !low.s.tied)
  assert.ok(low.height() > 8.9)
})

test('tired arms, a slip and a blank stretch end on the rope as well, and it lets a friend down', () => {
  const { low, run } = roped()
  low.walk = [0, -1, false, false]
  run(5)
  low.s.arms = .01
  run(2, () => onRope(low))
  assert.ok(onRope(low), 'nobody falls with empty arms')
  run(.6)
  assert.ok(low.s.climb && low.height() > 2)
  // Down with S, hand under hand, as far as the ground.
  low.s.arms = 1
  run(1)
  low.walk = [0, 1, false, false]
  const took = run(12, () => !low.s.climb)
  assert.ok(took < 9 && low.height() < .1, `${took} ${low.height()}`)
  // A wall without a single edge for the fingers still goes, on the rope.
  const blank = roped(cliff(9, { bare: [2.4, 9] }))
  blank.low.walk = [0, -1, false, false]
  const up = blank.run(40, () => !blank.low.s.tied)
  assert.ok(blank.low.height() > 8.9, `${up} ${blank.low.height()}`)
})

test('friends see and hear that a climber has no strength left', () => {
  const { top, low, run } = roped(cliff(14))
  low.walk[1] = -1
  run(4, () => low.height() > 3)
  low.walk[1] = 0
  run(1)
  assert.ok(low.s.climb && !low.pose().weak)
  top.marks.length = top.sounds.length = 0
  // On an edge like these they would come back at once.
  const worn = () => { low.s.arms = .2 }
  run(.2, worn)
  assert.equal(low.pose().weak, true)
  // It goes through a host as well, and only to whoever holds on to something.
  assert.equal(readPosition(passOn(JSON.stringify(low.pose()))).weak, true)
  assert.ok(!readPosition(JSON.stringify({ ...low.pose(), climbing: false })).weak)
  const weak = () => top.marks.filter(([who, kind]) => who === 1 && kind === 'weak').length, pants = () => top.sounds.filter(kind => kind === 'pant').length
  assert.deepEqual([weak(), pants()], [1, 1])
  run(4, worn)
  assert.ok(low.s.climb, 'still on the wall')
  assert.ok(pants() > 2 && weak() === pants(), 'their number shows it for as long as it lasts')
  // One boot shakes, and the other stands still. Nothing shakes where motion is reduced.
  const shakes = (weak, reduced, grip = [0, -20, 143, -48, 30, 187, -48, -10, 42, -48, 20, 9, -48]) => {
    const pose = { ...low.pose(), grip, weak, slot: 1 }, figure = trailWalker(reduced), feet = [[], []]
    for (let i = 0; i < 120; i++) {
      figure.update(pose, 1 / 60, 1, undefined, false, false, 0, null, Infinity, null, 0)
      figure.root.updateMatrixWorld(true)
      if (i > 60) figure.limbs.forEach(({ foot }, k) => feet[k].push(foot.getWorldPosition(new T.Vector3()).y))
    }
    return feet.map(ys => max(...ys) - min(...ys)).sort((a, b) => a - b)
  }
  const [still, sewing] = shakes(true, false)
  assert.ok(sewing > .015 && sewing < .05, `${sewing}`)
  assert.ok(still < .004, `${still}`)
  // On nearly straight legs there is less room for it.
  const [firm, straight] = shakes(true, false, [0, -20, 143, -48, 30, 187, -48, -10, 7, -48, 20, 7, -48])
  assert.ok(firm < .004 && straight > .008 && straight < .05, `${firm}, ${straight}`)
  assert.ok(shakes(undefined, false)[1] < .004)
  assert.ok(shakes(true, true)[1] < .004)
})

test('the rope lets nobody get far to the side, up on it and at its foot', () => {
  const { low, run } = roped()
  low.walk = [0, -1, false, false]
  run(3)
  // A run along the wall ends in a swing back.
  low.walk = [1, 0, true, false]
  let out = 0
  run(4, () => { out = max(out, abs(low.s.x)); assert.ok(onRope(low)) })
  assert.ok(out < 4, `${out}`)
  low.walk = [0, 0, false, false]
  run(3)
  assert.ok(abs(low.s.x) < .8, `${low.s.x}`)
  // Whoever drops off the wall beside it hangs on it at once.
  Object.assign(low.s, { climb: null, x: .1, z: .7, jump: 5 })
  const from = low.height()
  run(3, () => onRope(low))
  assert.ok(onRope(low), `slid to ${low.height()}`)
  assert.ok(from - low.height() < 1.6, `${from} ${low.height()}`)
})

test('careful steps at the edge, and nobody walks off while a friend is up on the rock', () => {
  const { top, low, run } = roped()
  // Straight at the edge: it is watched, and nobody steps over it.
  top.s.yaw = PI
  top.walk = [0, -1, false, false]
  run(1.5)
  assert.ok(top.height() > 8.9 && top.pose().up === 'belay' && top.s.z < .1, `${top.s.z}`)
  low.walk = [0, -1, false, false]
  run(2.5)
  low.walk = [0, 0, false, false]
  assert.ok(low.s.climb)
  top.walk = [0, 1, false, false]
  run(4)
  assert.ok(top.pose().up === 'belay' && hypot(top.s.x, top.s.z) < 4.6, `${top.s.x} ${top.s.z}`)
  assert.ok(top.sounds.includes('cord') && top.marks.some(([who, kind]) => who === 1 && kind === 'held'), 'the rope pulls at the hands')
  // E lets go all the same. Then nobody holds the climber.
  assert.equal(top.belay.use(), 'rest')
  run(2)
  assert.ok(!low.s.tied && low.s.climb && !top.s.guard)
  low.walk = [0, 0, false, true]
  run(.1)
  low.walk = [0, 0, false, false]
  run(2)
  assert.ok(low.height() < .1, 'and a fall ends on the ground')
  // With nobody on the rock, walking away is enough.
  const other = party(cliff(), side, foot), [me] = other.pages
  other.run(.1)
  me.belay.use()
  me.walk = [0, 1, false, false]
  other.run(3)
  assert.ok(!me.s.offer && !me.s.guard)
})

test('no bump, no block and no edge makes whoever holds the rope let go of it', () => {
  // Rough ground behind the edge: a bump of 30 cm, a hole as deep as a man, and a high block.
  const rock = cliff(), bumpy = (x, z) => rock.level(x, z) + (z > .02 ? 0 : x > 1.7 && x < 2.2 ? .3 : x < .9 && x > .4 ? -1.7 : z < -1.6 && x > .9 ? 2.6 : 0)
  const uneven = { ...rock, level: bumpy, floorAt: (x, z, y) => bumpy(x, z) <= y ? bumpy(x, z) : none }
  for (const [name, x, z] of [['over the bump', 1, 0], ['into the hole', -1, 0], ['over the edge', 0, 1], ['up the block', 0, -1]]) {
    const { top, low, run } = roped(uneven)
    low.walk[1] = -1
    run(3)
    assert.ok(low.s.climb, 'on the rock')
    low.walk[1] = 0
    top.s.yaw = 0
    top.walk = [x, z, false, false]
    let least = 99, out = 0
    run(2.5, () => {
      least = min(least, top.height())
      out = max(out, top.s.x)
      return !top.s.guard
    })
    assert.ok(top.pose().up === 'belay' && low.s.tied, name)
    assert.ok(least > 8.95, `${name}: ${least}`)
    if (x > 0) assert.ok(out > 2.2, `over it and on, ${out}`)
    // Space does not help either, as long as the friend is up there.
    assert.equal(top.belay.clings(), true)
    top.player.jump()
    run(.5)
    assert.ok(top.pose().up === 'belay' && top.height() < 9.4, name)
  }
  // Nor do bent knees at the edge, which usually lead down over it.
  const low = roped()
  low.top.s.yaw = PI
  low.low.walk[1] = -1
  low.run(3)
  low.low.walk[1] = 0
  low.top.walk = [0, -1, false, true]
  low.run(3)
  assert.ok(low.top.pose().up === 'belay' && !low.top.s.climb && low.low.s.tied)
  // With nobody on the rock both hands are free for a jump.
  const { top, run } = roped()
  assert.equal(top.belay.clings(), false)
  top.player.jump()
  run(.2)
  assert.ok(!top.s.offer && top.height() > 9.5)
})

test('whoever loses the rope hears about it', () => {
  const { top, low, run } = roped()
  low.walk[1] = -1
  run(3)
  // Somebody has put them down elsewhere.
  Object.assign(top.s, { x: 14, z: -4 })
  run(.1)
  assert.ok(!top.s.offer)
  assert.ok(top.marks.some(([who, kind]) => who === 1 && kind === 'slack') && top.sounds.includes('slip'))
  assert.deepEqual(top.marks.at(-1), [1, null], 'and the rope at their number is gone')
})

test('steep rock that cannot be stood on ends on the rope too', () => {
  // The upper part is a slab of 72 degrees without any holds.
  const rock = cliff(), slab = (x, z) => z <= .02 ? 9 : z < 2.4 ? 9 - 3 * z : 0
  const { low, run } = roped({ ...rock, level: slab, floorAt: (x, z, y) => slab(x, z) <= y ? slab(x, z) : none, faces: () => {} }, { z: 2.7 })
  Object.assign(low.s, { x: .1, z: .7, jump: .2 })
  const from = low.height()
  run(3, () => onRope(low))
  assert.ok(onRope(low), `slid to ${low.height()}`)
  assert.ok(from - low.height() < 1.6, `${from} ${low.height()}`)
})

test('a fall beside rock that faces another way than the edge ends on the rope too', () => {
  // Round a corner: the wall beside the climber is turned by 75 degrees.
  const rock = cliff(), turn = 75 * PI / 180, c = cos(turn), k = sin(turn), put = (a, y, b) => [b * k + a * c - .25, y, b * c - a * k + .5]
  const corner = { ...rock, faces: (x0, y0, z0, x1, y1, z1, add) => rock.faces(-99, y0, -99, 99, y1, 99, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => add(...put(ax, ay, az), ...put(bx, by, bz), ...put(cx, cy, cz), kind)) }
  const { low, run } = roped(corner)
  Object.assign(low.s, { x: .15, z: .75, yaw: turn, jump: 6 })
  run(3, () => onRope(low))
  assert.ok(onRope(low), `down to ${low.height()}`)
  assert.ok(low.height() > 4, `${low.height()}`)
})

test('whoever holds the rope hears that the friend is up, although their body is seen a little later', () => {
  const { top, low, run } = roped(), past = []
  low.seen = () => past[0]
  low.walk = [0, -1, false, false]
  run(30, () => {
    const { x, y, z, climbing, jumping } = low.pose()
    past.push({ x, y, z, climbing, jumping })
    if (past.length > 14) past.shift()
    if (!low.s.tied) low.walk[1] = 0
    return !low.s.tied && !past[0].climbing && !past[0].jumping
  })
  assert.ok(low.height() > 8.9)
  run(.1)
  assert.ok(top.marks.some(([who, kind]) => who === 1 && kind === 'top'))
})

test('two climbers reach for one rope before either sees the other tie in', () => {
  for (const chosen of [1, 2]) {
    const { pages, run } = party(cliff(), side, { ...foot, x: 0, z: .75 }, { ...foot, x: 0, z: 1.45 })
    const [top, a, b] = pages, changed = poseActions()
    run(.1)
    assert.equal(top.belay.use(), 'belay')
    run(.1)
    changed(top.s, top.player)
    // Each climber has already tied in locally. The holder sees just
    // one of those actions first, then the other one arrives too.
    a.seen = b.seen = () => ({ up: undefined })
    assert.equal(a.belay.use(), 'tie')
    assert.equal(b.belay.use(), 'tie')
    run(.2)
    delete pages[chosen].seen
    run(.1)
    assert.equal(top.belay.status().ropes[0].climber, chosen)
    delete pages[3 - chosen].seen
    run(2)
    assert.deepEqual(pages.filter(p => p.s.tied).map(p => p.slot), [chosen])
    for (const me of pages) assert.equal(me.belay.status().ropes[0].climber, chosen)
    assert.ok(changed(top.s, top.player))
    const pose = readPosition(passOn(JSON.stringify(position(top.s, top.player))))
    assert.equal(pose.upTo, chosen)
    assert.equal(pages[chosen].belay.use(), 'untie')
    run(.2)
    assert.ok(changed(top.s, top.player))
    assert.equal(top.pose().upTo, undefined)
    assert.equal(pages[3 - chosen].belay.use(), 'tie')
    run(.2)
    for (const me of pages) assert.equal(me.belay.status().ropes[0].climber, 3 - chosen)
  }
})

test('two teams side by side keep their own ropes', () => {
  const { pages: [a, b, c, d], run } = party({ ...cliff(), more: [3] }, { x: -1.3, z: -.4, yaw: -PI / 2 - .3 }, foot, { x: 4.3, z: -.4, yaw: PI / 2 + .3 }, { x: 3.2, z: .9, yaw: 0 })
  run(.1)
  a.belay.use()
  c.belay.use()
  run(.1)
  b.belay.use()
  d.belay.use()
  run(.1)
  const teams = [{ rope: 1, by: 0, top: true, climber: 1 }, { rope: 2, by: 2, top: true, climber: 3 }]
  const check = when => { for (const me of [a, b, c, d]) assert.deepEqual(me.belay.status().ropes, teams, when) }
  check('at the foot')
  // At the foot the climbers walk past each other, and their ropes cross.
  b.walk = [1, 0, false, false]
  d.walk = [-1, 0, false, false]
  run(3, () => b.s.x > d.s.x + .4)
  assert.ok(b.s.x > d.s.x, `they have changed sides, ${b.s.x} ${d.s.x}`)
  check('crossed')
  // Everybody goes up on the own one all the same.
  b.walk = d.walk = [0, -1, false, false]
  run(4, () => check('on the way up'))
  assert.ok(onRope(b) && onRope(d) && b.s.x < d.s.x, `${b.s.x} ${d.s.x}`)
  // Someone who already hangs on a rope needs no other.
  a.belay.use()
  run(.1)
  assert.notEqual(a.belay.target()?.friend?.slot, 3)
})

test('a rope that is long enough can be held from the foot of the rock', () => {
  const at = { x: 2.2, z: 2.2, yaw: PI / 4 }, { pages: [low, climbs], run } = party(cliff(9), at, foot)
  run(.1)
  const offer = low.belay.target()
  assert.equal(offer?.act, 'belay')
  low.belay.use(offer)
  run(.1)
  assert.equal(climbs.belay.use(), 'tie')
  run(.1)
  assert.deepEqual(climbs.belay.status().ropes, [{ rope: 1, by: 0, top: false, climber: 1 }])
  climbs.walk = [0, -1, false, false]
  run(5)
  climbs.walk = [0, 0, false, true]
  run(.1)
  climbs.walk = [0, 0, false, false]
  run(1)
  assert.ok(onRope(climbs))
  assert.equal(low.held[0][1], true, 'from below')
  // Thirty metres do not go up and down a rock of sixteen.
  const tall = party(cliff(16), at, foot)
  tall.run(.1)
  assert.equal(tall.pages[0].belay.target(), undefined)
})

test('a third friend sees it all, and uses another rope', () => {
  const { pages: [top, low, third], run } = party(cliff(), side, foot, { x: -.9, z: .9, yaw: -PI / 2 })
  run(.1)
  assert.ok(third.ropes.target(), 'a free rope')
  top.belay.use()
  run(.1)
  low.belay.use()
  run(.1)
  assert.equal(third.ropes.target(), undefined, 'a friend hangs on that one')
  assert.equal(third.belay.target(), undefined)
  assert.deepEqual(third.belay.status().ropes, [{ rope: 1, by: 0, top: true, climber: 1 }])
  assert.ok(third.belay.holds(1) && third.belay.strung()[0].climber.slot === 1)
  // Both hands of the friend at the edge lie on the rope, in reach of the shoulders.
  const pose = { ...top.pose(), slot: 0 }, hands = third.belay.hands(pose)
  assert.equal(hands.length, 2)
  for (const h of hands) near(h, { x: pose.x, y: pose.y + 1.35, z: pose.z }, .75)
  assert.equal(third.belay.hands({ ...low.pose(), slot: 1 }), null)
})

test('the climber sees the rope go slack when the friend above opens the map', () => {
  const { top, low } = roped()
  const last = position(top.s, top.player)
  assert.equal(last.up, 'belay')
  assert.equal(last.upTo, 1)
  for (const upTo of [-1, '1', .5, 4]) assert.equal(readPosition(JSON.stringify({ ...last, upTo })).up, undefined)
  top.s.mode = 'map'
  top.pose = () => readPosition(passOn(JSON.stringify(dressPosition(last, top.s))))
  for (let i = 0; i < 40; i++) {
    top.belay.step(.05)
    low.belay.step(.05)
  }
  assert.equal(top.s.offer, null)
  assert.equal(top.pose().up, undefined)
  assert.equal(top.pose().upTo, undefined)
  assert.equal(low.s.tied, null)
  assert.deepEqual(low.belay.strung(), [])
})

test('nothing is left over when a walk ends, and nobody waits for ever', () => {
  const { top, low, run } = roped()
  low.belay.cancel()
  top.belay.cancel()
  assert.ok(!low.s.tied && !top.s.offer && !top.s.guard)
  run(.2)
  assert.deepEqual(top.belay.strung(), [])
  // Hands that do something else are no longer drawn on the rope.
  const again = roped()
  again.run(.2)
  assert.equal(again.top.s.guard.length, 2)
  again.top.s.offer = 'five'
  again.run(.1)
  assert.ok(!again.top.s.guard && again.top.s.offer === 'five')
  // The friend who wanted to climb goes home.
  const other = party(cliff(), side, foot), [me, friend] = other.pages
  other.run(.1)
  me.belay.use()
  friend.walk = [0, 1, true, false]
  other.run(3)
  assert.equal(me.s.offer, 'belay')
  other.run(8)
  assert.equal(me.s.offer ?? null, null)
})

test('the tight rope goes through both hands, over the edge and down to the climber', () => {
  const rock = cliff(), { top, low, run } = roped(rock), scene = new T.Scene(), show = tautView(scene, rock.faces)
  low.walk = [0, -1, false, false]
  run(4)
  const draw = me => show(me.belay.strung(), p => p, me.belay.hands), mesh = () => scene.children.find(o => o.name === 'tight rope')
  const drawn = () => {
    const { position: at } = mesh().geometry.attributes, count = mesh().geometry.drawRange.count, index = mesh().geometry.index, seen = new Set()
    for (let i = 0; i < count; i++) seen.add(index.getX(i))
    return [...seen].map(i => new T.Vector3().fromBufferAttribute(at, i))
  }
  for (const me of [top, low]) {
    draw(me)
    const points = drawn(), { path, climber } = me.belay.strung()[0]
    assert.ok(points.length > 100 && points.every(p => Number.isFinite(p.x + p.y + p.z)))
    for (const to of [...me.belay.hands(me === top ? undefined : low.friends()[0]), path.lip, knotOf(path, climber)]) assert.ok(points.some(p => p.distanceTo(new T.Vector3(to.x, to.y, to.z)) < .06), JSON.stringify(to))
    // It never runs through the rock.
    assert.ok(points.every(p => p.y > rock.level(p.x, p.z) - .05 || p.z > -.05))
  }
  const same = mesh()
  run(.5)
  draw(top)
  assert.equal(mesh(), same, 'the same rope moves on')
  top.belay.cancel()
  draw(top)
  assert.equal(mesh(), undefined)
  // The part that hung down the rock is gone as long as a friend has it at the waist.
  const view = ropeView(scene), [way] = top.ropes.hung, eye = new T.Vector3(0, 10, 2)
  view([way], eye, 1)
  view([way], eye, 30)
  const hung = scene.children.at(-1).geometry, whole = hung.drawRange.count
  view([way], eye, 31, [way.id])
  assert.ok(hung.drawRange.count < whole && hung.drawRange.count > 0)
  view([way], eye, 32)
  assert.equal(hung.drawRange.count, whole)
})

test('the hands of the one who holds are seen from inside and on the figure', () => {
  const { top, low, run } = roped(), scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 100), show = climbView(scene)
  run(.3)
  const { s } = top
  assert.equal(s.guard.length, 2)
  for (const h of s.guard) near(h, { x: s.x, y: top.height() + 1.2, z: s.z }, .75)
  camera.position.set(s.x, top.height() + 1.77, s.z)
  camera.lookAt(s.x - 1, top.height() + .4, s.z + .2)
  camera.updateMatrixWorld()
  show(null, null, camera, 0, null, null, s.guard)
  scene.updateMatrixWorld(true)
  const group = scene.children[0]
  assert.ok(group.visible)
  let hands = 0
  group.traverseVisible(o => {
    if (!o.isMesh) return
    const at = o.getWorldPosition(new T.Vector3())
    assert.ok(Number.isFinite(at.x + at.y + at.z))
    if (s.guard.some(h => at.distanceTo(new T.Vector3(h.x, h.y, h.z)) < .16)) hands++
  })
  assert.ok(hands >= 2, `${hands}`)
  show(null, null, camera, 0, null)
  assert.ok(!group.visible)
  // A friend's figure reaches for the same two places.
  const pose = { ...top.pose(), slot: 0 }, figure = trailWalker(0), both = low.belay.hands(pose).map(h => new T.Vector3(h.x, h.y, h.z))
  for (let i = 0; i < 90; i++) figure.update(pose, 1 / 60, 0, undefined, false, false, 0, null, Infinity, null, 0, both)
  figure.root.updateMatrixWorld(true)
  for (const at of both) {
    let least = Infinity
    figure.root.traverse(o => { least = min(least, o.getWorldPosition(new T.Vector3()).distanceTo(at)) })
    assert.ok(least < .16, `${least}`)
  }
})
