import { widen } from './mouseLook.js'
import { slideDoor } from './marketPlan.js'
import { swingSunDoors } from './sunPlan.js'
import { swingTicketDoor } from './ticketPlan.js'
import { grocerDoor } from './grocerPlan.js'
import { shopDoors } from './openShops.js'
import { advancePowerDoor } from './substationPlan.js'
import { stairDoor, apartmentDoor } from './stairPlan.js'
import { advanceWindows } from './casements.js'
import { settleLamps } from './flatLamps.js'
import { advanceHouse } from './powerHousePlan.js'
import { aboard } from './stationPlan.js'

export function walkFrame({
  s, reduced, surfaces, player, friends, ambience, bag, teacher, outing, dialLevel,
  heavy, snowmen, belaying, sledding, cycling, playground, helping, climbing, stepped, groundStep,
}) {
  // Even while standing still, every door needs its turn before the walker tests the gaps.
  function surroundings(dt, moving) {
    const others = friends.others
    let changed = widen(s, dt, moving, reduced)
    if (slideDoor(s, dt, reduced, others)) changed = true
    if (swingSunDoors(s, dt, reduced, others)) changed = true
    if (swingTicketDoor(s, dt, reduced, others)) changed = true
    if (grocerDoor.advance(s, dt, reduced, others)) changed = true
    if (shopDoors.advance(s, dt, reduced, others)) changed = true
    if (advancePowerDoor(s, dt, reduced, others)) changed = true
    if (stairDoor.advance(s, dt, reduced, others)) changed = true
    if (apartmentDoor.advance(s, dt, reduced, others)) changed = true
    if (advanceWindows(s, dt, reduced, others)) changed = true
    if (settleLamps(s)) changed = true
    if (advanceHouse(s, dt, reduced, others, ambience.forage, dialLevel?.())) changed = true
    return changed
  }

  function footfall(pace, landing, brush = 0) {
    if (!landing) bag.step()
    const stand = player.stand()
    if (!player.onRoof) groundStep?.(pace, landing, stand)
    ambience.footfall(pace, landing, stand, friends.sound, player.onRoof, brush)
  }

  return (dt, x, z, fast, duck) => {
    let changed = surroundings(dt, x || z)
    if (s.hold) [x, z] = heavy.steer(x, z)
    else if (snowmen.rolling) [x, z] = snowmen.steer(x, z)
    if (s.offer === 'belay') [x, z] = belaying.steer(x, z)
    // Hands need the faces of whatever stands close by.
    surfaces.prepareNear(s.x, s.z)
    // Riders pump with the movement controls. A spectator still sees the
    // boards turn and coast without sending a stream of idle positions.
    const seated = !!s.seat?.play, pushing = !!s.nudge
    if (playground?.step(dt, x, z)) {
      changed = true
      if (seated || pushing) friends.moved()
    }
    if (seated) x = z = 0
    const ride = s.seat?.cycle ? cycling : sledding?.active && sledding
    if (ride) {
      if (ride.drive(dt, x, z, fast)) {
        changed = true
        friends.moved()
      }
      x = z = 0
    }
    // Whoever holds a hand down kneels, and gets up to walk.
    if (helping.step(dt, -z, !!(x || z))) changed = true
    if (player.step(dt, x, z, fast && !s.hold && !snowmen.rolling, footfall, duck || s.offer === 'hand', friends.others, friends.slot)) {
      changed = true
      friends.moved()
    }
    teacher.step(dt, x, z, fast, duck)
    if (!bag.earned.has('train') && aboard(s.x, s.z) && !player.onRoof) bag.unlock('train')
    if (climbing.step(dt)) changed = true
    stepped()
    if (s.swimming) bag.unlock('swim')
    outing.step(dt)
    return changed
  }
}
