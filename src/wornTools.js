import { story } from './gameMode.js'
import { dialId } from './dialPlan.js'
import { mapperId } from './mapperPlan.js'
import { layerRack, shoeRack } from './shoes.js'

// Things whose return actually depends on wearing them. Don't credit the
// token with the starter kit, the wardrobe or a borrowed tape player.
export const nightGear = ['backpack', 'helmet', 'whistle', mapperId, dialId,
  ...layerRack.map(item => item.id), ...shoeRack.map(item => item.id)]

// A clip holds one actual item. A spare pair of binoculars still needs
// a pocket and can have its own number.
export const inPockets = (id, worn, lenses) => !worn.includes(id) || id === 'lens' && lenses > 1

// Only equipment that works while worn belongs here. Old belt and hip
// entries can be ignored because the pocket already owns those items.
export const clips = () => ({
  neck: ['lens', 'whistle'],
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
    if (id === null || options[place].includes(id)) chosen[place] = id
  }
  function resolve(selection, incoming = []) {
    const available = id => owns(id) || incoming.includes(id)
    const gear = {}
    for (const [place, id] of Object.entries(selection)) if (id && available(id)) gear[place] = id
    for (const place of places) {
      if (Object.hasOwn(selection, place)) continue
      const id = options[place].find(available)
      if (id) gear[place] = id
    }
    return gear
  }
  // A new accessory can use a free slot, never eject something into a full bag.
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
    const next = { ...chosen, [place]: id }
    if (accept && !accept(worn(), resolve(next))) return false
    chosen = next
    save()
    return true
  }
  return { worn, clip, beforePickup, saved: () => Object.keys(chosen).length ? { clips: { ...chosen } } : {} }
}
