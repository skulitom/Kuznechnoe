// Notices where a walk has led and who came along, for the achievements that
// have no button of their own.
import { story } from './gameMode.js'
import { places } from './places.js'
import { firX, firZ } from './plazas.js'
import { mast } from './mastPlan.js'
import { ledge } from './eastRidge.js'
import { pitEdge, ruinsLocal } from './forestPlan.js'
import { bogLake } from './volkovskoye.js'
import { inRing } from './edgeField.js'
import { findPond } from './forestPondPlan.js'
import { quarryDistance } from './quarry.js'
import { partySize } from './partyPlayers.js'
import { camps } from './firePlan.js'
import { crossedDrive } from './substationPlan.js'

const { hypot, max, min } = Math

// The top of the map, just off the road to Okunovka. The height readout rounds,
// so a hill counts from the moment it says 60.
export const summit = [-508, -1088]
export const highGround = 59.5
export const apart = 300
const centre = [1114.65, -158.95], shore = [-823, -1540]
const swimGoal = 300, strollGoal = 100, blastRange = 600
// Look four times a second. Anything farther than a sprint could take you in
// that time was a trip over the map, not a walk, and shows on the next frame.
const every = .25, leap = 12

const round = v => Math.round(v * 10) / 10
const circle = ([x, z], r) => (a, b) => hypot(a - x, b - z) - r
function bank(ring, r) {
  return (x, z) => {
    let odd = false, best = Infinity
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[j], dx = bx - ax, dz = bz - az
      if (az > z !== bz > z && x < dx * (z - az) / dz + ax) odd = !odd
      const t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      best = min(best, hypot(ax + dx * t - x, az + dz * t - z))
    }
    return odd ? -r : best - r
  }
}

// Metres still to go to each spot, and how far away the walk there has to start.
export function hikes(data) {
  const lakes = data.lakes ?? [], pond = findPond(lakes)
  // The open water. Leave out the little pools between the pines.
  const pools = lakes.filter(bogLake).filter(([, ring]) => ring.length > 40).map(([, ring]) => bank(ring, 9))
  return [
    { id: 'summit', gap: circle(summit, 8), away: 100 },
    // Walls line the edge of the pit and can hold you up right there.
    { id: 'ruins', gap: (x, z) => pitEdge(...ruinsLocal(x, z)) - .5, away: 15 },
    { id: 'overlook', gap: circle(ledge, 5), away: 10 },
    { id: 'mast', gap: circle([mast.x, mast.z], 13), away: 25 },
    { id: 'almaz', gap: circle([-846, -2651.4], 45), away: 500 },
    ...(pond ? [{ id: 'pond', gap: bank(pond[1], 9), away: 25 }] : []),
    ...(pools.length ? [{ id: 'bog', gap: (x, z) => min(...pools.map(gap => gap(x, z))), away: 25 }] : []),
  ]
}
const landmarks = places.map(p => {
  const spots = [p.walk, p.otherWalk?.walk].filter(Boolean).map(at => circle(at, 20))
  return { id: p.id, gap: (x, z) => min(...spots.map(gap => gap(x, z))), away: 15 }
})

const rings = camps.map((at, id) => ({ id, gap: circle(at, 4), away: 15 }))

// `also` hears how far somebody has walked since the last look, and when that was.
export function outings({ s, player, bag, data, friends, snow, quarry, also = () => {} }) {
  const spots = hikes(data), [top] = spots
  let clock = 0, swum = 0, strolled = 0, now = 0, mine = -Infinity, theirs = -Infinity, offered

  // Where this walk began and where it is now. It goes on after a refresh, but
  // the map, a link or a jump to a friend starts another one.
  const gone = () => bag.walk ? hypot(s.x - bag.walk.at[0], s.z - bag.walk.at[1]) : Infinity
  function track() {
    const { x, z } = s, walk = bag.walk, moved = gone()
    if (moved > leap) {
      bag.walk = { from: [round(x), round(z)], at: [round(x), round(z)], via: [] }
      return 0
    }
    if (moved < .1) return 0
    if (s.neural && !s.ride && !s.jump && !bag.knows('west-gate') && crossedDrive(s, walk.at)) bag.learn('west-gate')
    walk.at = [round(x), round(z)]
    return moved
  }
  const arrived = ({ gap, away }) => gap(s.x, s.z) <= 0 && gap(...bag.walk.from) >= away

  function explore(moved) {
    const { x, z } = s, { from, via } = bag.walk
    for (const spot of spots) if (!bag.earned.has(spot.id) && arrived(spot)) bag.unlock(spot.id)
    if (story() || !bag.earned.has('places')) for (const spot of landmarks) if (!bag.visited.has(spot.id) && arrived(spot)) bag.visit(spot.id)
    if (!bag.earned.has('rings')) for (const ring of rings) if (!bag.noted.rings.has(ring.id) && arrived(ring)) bag.note('rings', ring.id)
    if (!bag.earned.has('trek')) {
      for (const [name, at] of [['centre', centre], ['shore', shore]])
        if (!via.includes(name) && hypot(x - at[0], z - at[1]) < 45) via.push(name)
      if (via.length === 2) bag.unlock('trek')
    }
    if (!player.onRoof && hypot(x - from[0], z - from[1]) > 100 && player.surface(x, z) >= highGround) {
      if (s.timeOfDay === 'morning') bag.unlock('sunrise')
      if (!bag.hills.some(([a, b]) => hypot(a - x, b - z) < apart)) bag.climb(round(x), round(z))
    }
    // A lorry or a stack of slabs holds people as well, but it is no roof.
    if (player.onRoof && !bag.earned.has('roof') && data.buildings.some(([, ring]) => inRing(ring, x, z))) bag.unlock('roof')
    if (s.onIce) bag.unlock('ice')
    if (s.swimming) swum += moved
    else if (!s.wading) swum = 0
    if (swum >= swimGoal) bag.unlock('farSwim')
    if (s.weather === 'thunderstorm' && hypot(x - shore[0], z - shore[1]) < 45) bag.unlock('storm')
    if (s.event === 'new-year' && hypot(x - firX, z - firZ) < 12) bag.unlock('newYear')
    if (quarry?.event && quarryDistance(x, z) < blastRange) bag.unlock('quarry')
  }

  function company(moved) {
    const { others } = friends
    if (!others.length) {
      strolled = 0
      return
    }
    if (others.length + 1 >= partySize) bag.unlock('four')
    const feet = player.surface(s.x, s.z) + s.jump
    const near = (p, r) => hypot(p.x - s.x, p.z - s.z, p.y - feet) < r
    if (others.some(p => near(p, 8))) strolled += moved
    if (strolled >= strollGoal) bag.unlock('together')
    if (s.wave) mine = now
    if (friends.waving) theirs = now
    if (Math.abs(mine - theirs) < 8) bag.unlock('waves')
    if (s.seat && others.some(p => p.seatYaw != null && near(p, 2.5))) bag.unlock('sideBySide')
    if (s.onShoulders || (s.crouch > .3 && others.some(p => p.onShoulders && (s.immersion > .03 || p.y > feet + .5) && hypot(p.x - s.x, p.z - s.z) < .75))) bag.unlock('shoulders')
    if (s.flip) bag.unlock('flip')
    if (snow?.bursts.some(b => b.mine && b.hit)) bag.unlock('snowball')
    // Whoever held out the flame shares the credit. The other one knows already.
    if (others.some(p => p.slot === offered && p.sparkTime > 0)) bag.unlock('spark')
    offered = friends.sparkTarget?.slot
    if (arrived(top) && others.some(p => top.gap(p.x, p.z) < 20)) bag.unlock('roped')
  }

  return {
    // Told at once when the map or a link sets the walker down somewhere.
    land() {
      if (gone() > leap) track()
    },
    step(dt) {
      now += dt
      if (s.mode !== 'walk') return
      if ((clock += dt) < every && gone() <= leap) return
      clock = 0
      const moved = track()
      explore(moved)
      company(moved)
      also(moved, now)
    },
    status: () => ({ from: bag.walk?.from ?? null, via: bag.walk?.via ?? [], swum, strolled }),
  }
}
