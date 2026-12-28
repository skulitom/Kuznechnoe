import { wornGarment } from './garments.js'
import { inventoryGrid, packedCells } from './inventoryGrid.js'
import { carried, pockets } from './items.js'
import { packedGear, space } from './lostPlan.js'

// Follow the visible grid, including custom placements past the quick keys.
// Reading the bag here must never settle keys or change what is in hand.
function inspectable(s, bag) {
  const tools = bag.wornTools()
  const loose = carried(s, bag, false).filter(item => !item.wear)
  const gear = packedGear(s, bag, tools).map(item => ({ ...item, key: bag.slotFor(item.id) }))
  const packed = packedCells(pockets(s, bag, loose.concat(gear)), bag, Object.values(tools))
  const ids = inventoryGrid(packed, space(bag), bag).flatMap(cell => {
    if (!cell || cell.count === 0 && !cell.held) return []
    return cell.slot === 'rests' ? bag.rests() : cell.items.map(item => item.id)
  })
  // Continue down the two wearable columns. A spare hat or pair of
  // binoculars already seen in the grid only needs one inspection page.
  const worn = [
    s.helmet ? 'helmet' : bag.hat, tools.neck,
    bag.layer('coat') ? 'coat' : wornGarment(bag, 'top'), bag.wornPair('hands'),
    bag.layer('legs') ? 'legs' : wornGarment(bag, 'bottom'), bag.wornPair('feet'),
    bag.pack && 'backpack', tools.strap, tools.light, tools.watch, tools.map, tools.belt, tools.hip, tools.ear,
  ]
  return [...new Set(ids.concat(worn.filter(Boolean)))]
}

export function inspectChoice(s, bag, id, step = 0) {
  const items = inspectable(s, bag)
  const index = items.indexOf(id), total = items.length
  const next = index < 0 ? 0 : (index + step % total + total) % total
  return { id: items[next], position: next + 1, total }
}
