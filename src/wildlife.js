import { flockful } from './feedPlan.js'

// Every group advances even when a redraw has already been requested. The
// clock on the wall keeps calls and movements in time for people walking together.
export function wildlife({ s, world, friends, ambience, bag, seeds, wild, player, cycling }) {
  if (!world) return () => {
    s.petting = undefined
    return false
  }
  const { cats, snakes, glowworms, crickets, insects, dragonflies, birds, animals } = world
  const none = []
  let residentsChanged = false
  return function step(dt, time, lastFrame) {
    const { others } = friends, { software } = world, elapsed = time - lastFrame
    const petting = cats.petting, purring = cats.purring
    const catsMoved = cats.step(s, dt, others, !friends.led)
    if (cats.about) ambience.expectCats()
    for (const word of cats.words ?? none) ambience.meow(word)
    s.petting = cats.stroked
    // Resolve nearby footfalls even on software WebGL. Save the slower
    // refresh budget for distant cats and small changes of pose.
    // Going indoors can be the last change for a while. Remember it
    // even when this tick is too close to the previous paint.
    if (world.residents?.(s, dt, player, friends, bag, ambience, cycling?.taken())) residentsChanged = true
    let dirty = residentsChanged && elapsed > (software ? 85 : 16)
    if (dirty) residentsChanged = false
    if (catsMoved && elapsed > (software ? 85 : 28)) dirty = true
    if (dirty && world.frames?.deferBackground(85)) dirty = false
    if (catsMoved && (petting || cats.closeMotion)) dirty = true
    if (cats.purring !== purring) {
      if (cats.purring) ambience.purr(cats.purring.nature)
      else ambience.stopPurr()
    }
    if (world.fox?.step(s, dt, others) && elapsed > (software ? 62 : 16) && !world.frames?.deferBackground(62)) dirty = true
    if (snakes.step(s, dt, others)) dirty = true
    if (snakes.noticed) bag.unlock('snake')
    if (glowworms.step(s, dt, others) && !software && elapsed > 28) dirty = true
    if (crickets.step(s, dt, others, Date.now() / 1000) && !software && (crickets.close || elapsed > 28)) dirty = true
    for (const voice of crickets.sounds ?? none) ambience.chirp(voice)
    if (insects.step(s, dt, others, wild) && !software && (insects.close || elapsed > 28)) dirty = true
    if (dragonflies.step(s, dt, others) && !software && (dragonflies.close || elapsed > 28)) dirty = true
    const prowling = cats.prowling
    if (birds.step(s, dt, others, Date.now() / 1000, prowling) && !software && (birds.close || elapsed > 28)) dirty = true
    ambience.birds(birds)
    if (seeds.handfuls && birds.feeding(s.x, s.z) >= flockful) bag.unlock('pigeons')
    if (animals.step(s, dt, others, Date.now() / 1000, friends.drops, prowling) && !software && (animals.close || elapsed > 28)) dirty = true
    if (animals.close) ambience.expectWoodland?.()
    for (const sound of animals.sounds ?? none) ambience.forage(sound.name, sound, .5 + .5 * Math.random())
    for (const voice of animals.voices ?? none) {
      ambience.yard(voice)
      if (voice.kind === 'dog') {
        // Even with the sound turned down the birds hear the watchdog.
        const bark = { ...voice, kind: 'bark', radius: voice.shut ? 4 : 9 }
        birds.disturb(bark)
        crickets.disturb(bark)
      }
    }
    for (const id of animals.cleared ?? none) friends.clear(id)
    if (birds.mirrored) world.ripple(time)
    return dirty
  }
}
