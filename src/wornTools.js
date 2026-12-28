import { story } from './gameMode.js'
import { dialId } from './dialPlan.js'
import { mapperId } from './mapperPlan.js'
import { ropeId } from './ropePlan.js'
import { hookId, wireId } from './strandTools.js'

// A clip holds one actual item. A spare pair of binoculars still needs
// a pocket and can have its own number.
export const inPockets = (id, worn, lenses) => !worn.includes(id) || id === 'lens' && lenses > 1

export const clips = () => ({
  neck: ['lens', 'whistle'],
  belt: story() ? [hookId, ropeId, wireId, 'thermos'] : [ropeId],
  hip: story() ? [wireId, ropeId, hookId, 'thermos'] : [ropeId],
  watch: story() ? ['watch', dialId] : ['watch'],
  light: ['light'],
  ...(story() && { map: [mapperId] }),
})

export const hasLight = bag => bag.wornTools().light === 'light'

export function toolClips(saved, owns, save) {
  const options = clips()
  const places = Object.keys(options)
  const tools = new Set(Object.values(options).flat())
  let chosen = {}
  for (const place of places) {
    const id = saved?.[place]
    if (id === null || (options[place].includes(id) && !Object.values(chosen).includes(id))) chosen[place] = id
  }
  function resolve(selection, incoming = []) {
    const available = id => owns(id) || incoming.includes(id)
    const gear = {}
    for (const [place, id] of Object.entries(selection)) if (id && available(id)) gear[place] = id
    for (const place of places) {
      if (Object.hasOwn(selection, place)) continue
      const id = options[place].find(id => available(id) && !Object.values(gear).includes(id))
      if (id) gear[place] = id
    }
    return gear
  }
  // A new tool can use a free loop, never eject something into a full bag.
  // Preview the same arrangement before pickup that we will save afterwards.
  function worn(incoming = []) {
    const current = resolve(chosen)
    return incoming.some(id => tools.has(id)) ? resolve({ ...chosen, ...current }, incoming) : current
  }
  function beforePickup(id) {
    if (!tools.has(id) || owns(id)) return
    const before = { ...chosen }, next = resolve(chosen, [id])
    for (const [place, tool] of Object.entries(resolve(chosen))) {
      if (next[place] !== tool) chosen[place] = tool
    }
    return () => { chosen = before }
  }
  function clip(place, id, accept) {
    if (!places.includes(place) || id !== null && (!options[place].includes(id) || !owns(id))) return false
    const current = worn(), next = { ...chosen }
    // Explicitly stowing a tool must not make it spring up on a
    // neighbouring clip. Preserve that clip, even if it is empty.
    for (const other of places) {
      if (other === place) continue
      if (id && current[other] === id) next[other] = current[place] ?? null
      else if (options[other].includes(current[place])) next[other] = current[other] ?? null
    }
    next[place] = id
    if (accept && !accept(current, resolve(next))) return false
    chosen = next
    save()
    return true
  }
  return { worn, clip, beforePickup, saved: () => Object.keys(chosen).length ? { clips: { ...chosen } } : {} }
}
