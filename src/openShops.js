import { clothes } from './clothesPlan.js'
import { pharmacy } from './pharmacyPlan.js'
import { umka } from './umkaPlan.js'
import { milka } from './milkaPlan.js'
import { everestShop } from './everestPlan.js'
import { gastronom } from './gastronomPlan.js'
import { volcano } from './volcanoPlan.js'
import { apteka } from './aptekaPlan.js'
import { krasnoe } from './krasnoePlan.js'
import { sweetShop } from './sweetShopPlan.js'
import { oldTower } from './waterTowerPlan.js'
import { powerHouse } from './powerHousePlan.js'

// Rooms that share one plan of walls, doors and floors. The walker, the
// sounds and the light all ask this list, so a new shop only adds itself.
export const openShops = [clothes, pharmacy, umka, milka, everestShop, gastronom, volcano, apteka, krasnoe, sweetShop, oldTower, powerHouse]
export const shopAt = (x, z) => openShops.find(shop => shop.inside(x, z))

const doors = openShops.flatMap(shop => shop.doors)
export const doorSounds = doors.map(({ name, sound }) => ({ kind: sound, open: name + 'Open', at: name + 'Swing' }))
// Doors that customers find standing open.
export const standingOpen = Object.fromEntries(doors.filter(door => door.standing)
  .flatMap(({ name, standing }) => [[name + 'Open', true], [name + 'Swing', 1], [name + 'Out', standing === 'out']]))
export const shopDoors = {
  action(s) {
    for (const door of doors) {
      const choice = door.action(s)
      if (choice) return choice
    }
  },
  use: s => doors.some(door => door.use(s)),
  advance: (s, dt, reduced, others) => doors.reduce((moved, door) => door.advance(s, dt, reduced, others) || moved, false),
}
