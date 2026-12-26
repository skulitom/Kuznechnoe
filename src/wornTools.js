import { story } from './gameMode.js'
import { ropeId } from './ropePlan.js'
import { hookId, wireId } from './strandTools.js'

// A clip points to an item in the bag. Moving it never creates an extra
// copy or changes the number key. A missing tool cannot be used from here.
export const clips = () => ({
  neck: ['lens', 'whistle'],
  belt: story() ? [hookId, ropeId, wireId] : [ropeId],
  hip: story() ? [wireId, ropeId, hookId] : [ropeId],
})

export function toolClips(saved, owns, save) {
  const options = clips()
  const places = Object.keys(options)
  const chosen = {}
  for (const place of places) {
    const id = saved?.[place]
    if (id === null || (options[place].includes(id) && !Object.values(chosen).includes(id))) chosen[place] = id
  }
  function worn() {
    const gear = {}
    for (const [place, id] of Object.entries(chosen)) if (id && owns(id)) gear[place] = id
    for (const place of places) {
      if (Object.hasOwn(chosen, place)) continue
      const id = options[place].find(id => owns(id) && !Object.values(gear).includes(id))
      if (id) gear[place] = id
    }
    return gear
  }
  function clip(place, id) {
    if (!places.includes(place) || id !== null && (!options[place].includes(id) || !owns(id))) return false
    const current = worn()
    // Explicitly stowing a tool must not make it spring up on a
    // neighbouring clip. Preserve that clip, even if it is empty.
    for (const other of places) {
      if (other === place) continue
      if (id && current[other] === id) chosen[other] = current[place] ?? null
      else if (options[other].includes(current[place])) chosen[other] = current[other] ?? null
    }
    chosen[place] = id
    save()
    return true
  }
  return { worn, clip, saved: () => Object.keys(chosen).length ? { clips: { ...chosen } } : {} }
}
