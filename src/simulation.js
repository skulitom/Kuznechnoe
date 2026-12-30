import { afterStorm } from './sky.js'
import { settleSnow } from './snowCover.js'
import { powered } from './powerCut.js'
import { mouthful } from './foragePlan.js'
import { eatTime, throwTime } from './forage.js'
import { blowTime } from './dandelion.js'
import { stokeTime } from './campfire.js'
import { layTime } from './remedy.js'
import { advanceKitchen } from './kitchenStore.js'
import { advanceChairs } from './chairPlan.js'
import { advanceDrapes } from './drapes.js'
import { yardGate } from './yardGate.js'

// Keep the last find in hand until its animation finishes.
function emptyHand(s) {
  if (!s.finds || s[s.finds]) return false
  return !(s.eating < eatTime || s.burThrow < throwTime || s.blowing < blowTime ||
    s.fling < Infinity || s.stoking < stokeTime || s.laying < layTime)
}

// Every system gets its turn even when the view is already dirty. Check the
// current mode after each step, since the map can close partway through a tick.
export function simulation(game, page) {
  const { s, world, friends, ambience, sledding, petards, fireworkShow, wild, campfire } = game
  const scene = () => s.mode === 'walk' || s.mode === 'aerial'
  const speak = key => ambience.speak?.(key)

  return function step(dt, time, now, lastFrame) {
    let dirty = scene() && !!world?.frames?.backgroundDue
    // Friends sit where their sleds are now. Read their positions and the
    // current host's scheduling authority only after the network update.
    if ((sledding.step(dt) || world?.powdery) && scene()) dirty = true
    ambience.sleds(sledding.sleds)
    friends.update(dt, now)
    page.syncSleep(friends.question)
    if (game.stirWater(dt, time)) dirty = true
    if (settleSnow(s, dt) && scene()) dirty = true
    if (afterStorm(s, dt) && scene()) dirty = true
    const schedule = friends.schedulesBlasts
    if (game.storm.step(dt, schedule) && scene()) dirty = true
    const lit = powered(s)
    if (game.outage.step(dt)) {
      dirty = true
      if (lit && !powered(s)) page.blackOut()
      else if (!lit && powered(s)) page.restorePower()
    }
    if (fireworkShow.step(dt, schedule) && scene()) dirty = true
    if (petards.step(dt) && scene()) dirty = true

    if (page.nibbling && mouthful[s.finds] && wild.use()) dirty = true
    if (game.points.step(dt) && scene()) dirty = true
    // Refresh the solid supports after the cart, log and car have moved.
    if (game.heavy.step(dt) && scene()) dirty = true
    if (game.tosses.step(dt) && scene()) dirty = true
    if (game.pals.step(dt)) dirty = true
    if (game.angels.step(dt)) dirty = true
    game.summits.step(dt)
    if (game.mapper) {
      if (game.mapper.step(dt, time / 1000)) dirty = true
      page.syncMap()
    }
    if (game.strands?.step(dt)) dirty = true
    game.climbs.step(dt)
    if (game.snowmen.step(dt)) dirty = true

    if (game.kitchen.step(dt) && s.mode === 'walk') dirty = true
    if (game.tea.step(dt) && s.mode === 'walk') dirty = true
    if (game.music.step(dt, now) && s.mode === 'walk') dirty = true
    page.syncDeck()
    if (game.fort.step(dt)) dirty = true
    game.fixtures?.step(dt)
    if (advanceKitchen(s, dt, game.reduced, friends.others)) dirty = true
    if (advanceChairs(s, dt, game.reduced, friends.others)) dirty = true
    if (advanceDrapes(s, dt, game.reduced)) dirty = true
    if (yardGate.advance(s, dt, game.reduced, friends.others)) dirty = true
    if (game.plumbing.step(dt) && s.mode === 'walk') dirty = true
    if (game.meals.step(dt) && scene()) dirty = true
    if (game.seeds.step(dt)) dirty = true
    if (game.toys.step(dt) && scene()) dirty = true
    if (game.poppers.step(dt) && scene()) dirty = true
    if (s.use && (s.use.left -= dt) <= 0) s.use = null
    if (game.fishing.step(dt) && scene()) dirty = true
    if ((game.ropes.step(dt) || world?.unrolling) && s.mode !== 'map') dirty = true
    if (game.belaying.step(dt) && s.mode !== 'map') dirty = true
    if (game.loose.step(dt) && scene()) dirty = true
    if (world?.sloshing && s.mode === 'walk') dirty = true
    if (world?.news && (scene() || s.mode === 'photo' && page.compareModel)) dirty = true

    if (game.remedy.step(dt) && s.mode === 'walk') dirty = true
    if (game.paperwork.step(dt)) dirty = true
    if (wild.step(dt) && scene()) dirty = true
    if (campfire.step(dt) && scene()) dirty = true
    ambience.hearth(campfire.nearest())
    if (game.fluff.step(dt) && scene()) dirty = true
    // A borrowed leaf has a previous selection to restore, even after the
    // last one is spent. Clearing it here would erase that hand history.
    if (emptyHand(s) && page.borrowed !== s.finds) page.putInHand(null)

    if (game.quarry.step(dt, schedule && !page.covered) && !game.reduced) dirty = true
    if (world?.puddles?.step(dt, s.mode === 'walk' && !game.reduced)) dirty = true
    if (world?.grass?.step(dt, s, game.player, friends.others, game.reduced)) dirty = true
    if (game.strands) {
      const shot = game.quarry.event
      const beforeSound = !!shot && shot.elapsed < shot.air
      if (s.quarryPulse !== beforeSound) {
        s.quarryPulse = beforeSound
        dirty = true
      }
    }
    if (world?.groundLife?.step(dt, s.mode === 'walk', s)) dirty = true
    const cats = world?.cats?.roaming
    if (game.snow.step(dt, friends.others, cats) && s.mode === 'walk') dirty = true
    if (game.treads.step(dt, friends.others, cats) && s.mode === 'walk') dirty = true
    if (game.spray?.step(dt)) dirty = true
    if (world?.ship.step(s, dt)) dirty = true
    if (world?.freight?.step(s, dt, ambience, page.flying) && scene() && time - lastFrame >= (world.software ? 80 : 15)) {
      if (!world.frames || world.freight.nearby() || !world.frames.deferBackground(80)) dirty = true
    }
    if (game.grandma?.step(dt)) dirty = true
    if (world?.picker && world.picker.step(s, dt, friends.slot, friends.others, ambience.forage, speak)) dirty = true
    if (game.stepWildlife(dt, time, lastFrame)) dirty = true
    if (s.mode === 'walk') ambience.update(time * .001, game.player.onRoof, friends.others, petards.live, fireworkShow.shells, game.player.iceSpeed)
    if (world?.tv.on) world.tv.update(s, !ambience.enabled, page.tapeFailed)
    return dirty
  }
}
