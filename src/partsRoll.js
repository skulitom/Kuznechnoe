import { craftStep, matchesPart, usedContainer } from './craftPlan.js'
import { isRest } from './foodPlan.js'

// Claims are recomputed each time. Nothing leaves the shared empties slot
// until the player actually builds, gives away or returns an item.
export function sortParts(pins, grade, crafts, meals, lent) {
  const spare = new Map()
  for (const [id, n] of meals) if (isRest(id) && !lent.has(id)) spare.set(id, n)
  const reserved = new Map(pins.map(id => [id, []]))
  // Each project's next step gets first pick, then the second pocket
  // of the upgraded roll can hold parts for later steps.
  for (let offset = 1; offset <= grade; offset++) {
    for (const id of pins) {
      const step = craftStep(id, (crafts.get(id) ?? 0) + offset)
      if (!step) continue
      const claim = kind => {
        let part
        for (const [key, n] of spare) {
          if (!matchesPart(key, kind)) continue
          part = key
          if (n === 1) spare.delete(key)
          else spare.set(key, n - 1)
          break
        }
        reserved.get(id).push({ kind, part })
      }
      if (usedContainer(step.base)) claim(step.base)
      claim(step.material)
    }
  }
  return { spare, reserved }
}
