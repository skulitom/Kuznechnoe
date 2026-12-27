import { slotOf } from './pocket.js'

// The bag lists one entry per kind, in inventory order. Reading it directly
// also keeps inspecting an item from assigning any new quick keys.
export function inspectChoice(bag, id, step = 0) {
  const slot = slotOf(id)
  const items = slot === id ? [id] : slot === 'rests' ? bag.rests()
    : slot === 'papers' ? bag.papers.filter(item => slotOf(item) === slot)
    : bag.foods().filter(item => slotOf(item) === slot)
  const index = items.indexOf(id), total = items.length
  if (index < 0) return { id, position: 1, total: 1 }
  const next = (index + step + total) % total
  return { id: items[next], position: next + 1, total }
}
