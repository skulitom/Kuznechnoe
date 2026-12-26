import { rareKinds } from './burstPlan.js'
import { story } from './gameMode.js'

const { floor } = Math

// Rare rockets, in the order of the shapes in burstPlan.js. Friends are sent the place in
// this list, so another one is only ever added at the end.
const rares = [
  ['raketa-iva', 'Золотая ива', 'Golden Willow'],
  ['raketa-sverchok', 'Сверчок', 'Cricket'],
  ['raketa-hrizantema', 'Хризантема', 'Chrysanthemum'],
  ['raketa-buket', 'Букет', 'Bouquet'],
  ['raketa-snezhinka', 'Снежинка', 'Snowflake'],
].slice(0, rareKinds)
export const rareIds = rares.map(([id]) => id)
export const isRare = id => rareIds.includes(id)
export const rareNumber = id => rareIds.indexOf(id) + 1
export const rareFoods = rares.map(([id, russian, english]) => [id, [`Ракета «${russian}»`, `${english} rocket`], [`ракету «${russian}»`, `${english} rocket`]])

// Where they are hidden: x, z and the way that they lean. Each five in a row are far apart,
// and some of them are never far from the town.
export const hides = [
  // In the old foundation, against a boulder below the cliffs, by two rocks in the forest
  // and beside an anthill under a spruce at the water.
  [1095, 217.8, 2.36], [764.8, 441.9, 4.71], [-1189.5, -638.5, 4.71], [1963.5, -326.3, 3.14], [1194.9, 840.2, 3.14],
  // In the old water tower, behind a hut on the shore, by two more rocks and behind garages.
  [1091.3, -454.3, 2.36], [1094.87, 454.46, 5.5], [-1297.5, 1303.8, 3.93], [1601.5, 581.4, 1.57], [-329.3, -719, .79],
  // Behind workshops, by rocks near two campfires, under a cliff by the lake and behind a shed.
  [1260.3, 286, 3.93], [1404.2, -477.8, 1.57], [-837.37, -1270.69, 1.57], [1265.3, -1004.5, 3.14], [460.4, 1299.5, 2.36],
]

// Five of the places have a rocket each day, one of every kind. They are other places than
// the day before, and everybody on the walk has the same ones.
export function rareSpots(day) {
  const spots = rareIds.map((_, k) => {
    const n = rareIds.length, [x, z, a] = hides[(day * n + k) % hides.length]
    return { id: rareIds[(k + floor(day * n / hides.length)) % n], x, z, a, tip: .3, up: 0, tall: .4, day }
  })
  if (story()) spots.push({ id: 'raketa-snezhinka', x: 560, z: -135, a: 2.9, tip: .12, up: 0, tall: .4, day, winter: true })
  return spots
}
