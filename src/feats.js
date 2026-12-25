// Notices what somebody is up to, for the achievements that have no button of their own.
// Where a walk has led is in outings.js, which passes on how far it went just now.
import { isMushroom } from './mushroomPlan.js'
import { sledId } from './sledPlan.js'
import { mains } from './powerCut.js'
import { reading } from './posterPlan.js'

const { hypot } = Math

// 30 km/h, and how fast a train of sleds has to go for more than a shove across the yard.
export const fast = 30 / 3.6, rolling = 3
// How far apart two friends have to be before it counts as lost, and how near as found.
export const lost = 400, found = 8
export const seasonWalk = 100, tailWalk = 30
// Nobody covers so much ground between two looks. A friend that far on came over the map.
const leap = 60

export function feats({ s, player, bag, friends, fishing, sledding, campfire, cats, animals }) {
  const walked = [0, 0, 0, 0], others = new Map()
  let followed = 0, leapt = -Infinity, began, gaze

  function alone(moved) {
    if (fishing?.line.stage === 'caught') bag.note('fishes', fishing.line.id)
    if (s.ride?.speed >= fast) bag.unlock('sled')
    if (bag.portions(sledId)) bag.unlock('oldSled')
    if (s.seat?.snow && s.sweep > .8) bag.unlock('angel')
    if (s.seat?.den != null) bag.unlock('den')
    for (const id of bag.cans) bag.note('paint', id)
    for (const id of bag.foods()) if (isMushroom(id)) bag.note('mushrooms', id)
    if (animals()?.held?.kind === 'squirrel') bag.unlock('squirrel')
    if (s.swimming && s.season === 1 && s.timeOfDay === 'night') bag.unlock('whiteSwim')
    if (mains(s) < .5) bag.unlock('dark')
    // A poster has been read after two looks in a row, not in passing.
    const poster = reading(s, player.surface(s.x, s.z) + s.jump)
    if (poster && poster === gaze) bag.hear(poster.name)
    gaze = poster
    // Rare rockets were there to be found before they counted for anything.
    const [rares, all] = bag.progress('rares')
    if (rares) bag.unlock('rare')
    if (rares >= all) bag.unlock('rares')
    if ((walked[s.season] += moved) >= seasonWalk) bag.note('seasons', s.season)
    const cat = moved && !bag.earned.has('catTail') && cats()?.status(s)
    if (cat && cat.visiting && cat.walking && cat.distance < 5 && (followed += moved) >= tailWalk) bag.unlock('catTail')
  }

  function company(now) {
    const list = friends.others, { from } = bag.walk
    // Whoever has come over the map or by a link has not walked back to anybody.
    if (from !== began) others.clear()
    began = from
    for (const slot of others.keys()) if (!list.some(p => p.slot === slot)) others.delete(slot)
    for (const p of list) {
      const far = hypot(p.x - s.x, p.z - s.z), was = others.get(p.slot)
      const parted = far > lost || !!was?.parted && hypot(p.x - was.x, p.z - was.z) < leap
      if (parted && far < found) bag.unlock('reunion')
      others.set(p.slot, { x: p.x, z: p.z, parted: parted && far >= found })
    }
    if (s.onShoulders) leapt = now
    else if (s.swimming && now - leapt < 3) bag.unlock('dive')
    if (s.ride?.speed > rolling && (!s.ride.own || sledding?.status().train.length)) bag.unlock('convoy')
    if (s.seat && list.some(p => p.seatYaw != null && hypot(p.x - s.x, p.z - s.z) < 5) &&
      campfire?.around().some(f => f.lit && hypot(f.x - s.x, f.z - s.z) < 4)) bag.unlock('fireside')
  }

  return {
    // `moved` is in metres, and `now` in seconds since the page was opened.
    step(moved, now) {
      alone(player.onRoof ? 0 : moved)
      company(now)
    },
    status: () => ({ walked: [...walked], followed, parted: [...others].filter(([, o]) => o.parted).map(([slot]) => slot) }),
  }
}
