import { allGarments, jacketIds, originals, outfitIds, summerTee, trainers, wornGarment } from './garments.js'
import { hatIds, hatNames, isHat } from './hats.js'
import { layerNames, layerRack, linedName, shoeNames, shoeRack, starterPairs } from './shoes.js'

// Friends send the index of a held piece. Append new IDs at the end.
export const apparelIds = Object.freeze([
  'pompom', 'ushanka', 'cap', 'brim',
  'starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots',
  'teal', 'hoodieOrange', 'stripeKnit', 'puffer', 'jeans', 'trousers',
  'coat', 'hands', 'legs', 'studs', 'rubber', 'felt',
  'summerTee', 'trainers',
  ...jacketIds,
])
export const isApparel = id => apparelIds.includes(id)

// What a walker starts out in. These are loose things like any other: they
// can be thrown away, handed over and picked up again by whoever finds them.
export const starterClothes = [originals.top.id, originals.bottom.id, starterPairs.hands, starterPairs.feet, summerTee.id, trainers.id, ...jacketIds]
export const isStarterWear = id => isHat(id) || starterClothes.includes(id)
// Nobody's own jacket lies about, only one in the colour of its owner.
export const looseWear = [...hatIds, ...starterClothes.filter(id => id !== originals.top.id)]
export const isLooseWear = id => looseWear.includes(id)
export const wearPlace = id => isHat(id) ? 'head' : allGarments[id]?.slot ??
  (id === starterPairs.hands ? 'hands' : id === starterPairs.feet || id === trainers.id ? 'feet' : undefined)

const pairNames = {
  starterGloves: ['Шерстяные перчатки', 'Wool gloves'],
  starterBoots: ['Коричневые ботинки', 'Brown boots'],
}
export const apparelName = (id, bag) => id === 'coat' && bag?.fitted?.('coat') ? linedName :
  hatNames[id] ?? allGarments[id]?.name ?? pairNames[id] ?? layerNames[id] ?? shoeNames[id]

// A held piece still occupies its pocket. Only a spare can be held while
// another copy of the same hat is worn.
export function inPocket(bag, id) {
  if (isStarterWear(id)) return bag.packed?.(id) > 0
  const part = allGarments[id]?.slot
  if (part) return bag.ownsGarment?.(id) && wornGarment(bag, part) !== id
  if (layerNames[id]) return bag.hasLayer?.(id) && !bag.layer(id)
  return bag.hasPair?.(id) && bag.shoes !== id
}

const places = [
  ...hatIds.map(id => [id, 'head']),
  ...layerRack.map(({ id }) => [id, id]),
  ...Object.entries(starterPairs).map(([place, id]) => [id, place]),
  ...outfitIds.top.map(id => [id, 'coat']),
  ...outfitIds.bottom.map(id => [id, 'legs']),
  ...shoeRack.map(({ id }) => [id, 'feet']),
  ['trainers', 'feet'],
]
export function packedApparel(bag) {
  const items = []
  for (const [id, wear] of places) {
    // A single garment has no number on its tile, two of the same do.
    if (!inPocket(bag, id)) continue
    const n = isStarterWear(id) ? bag.packed(id) : 1
    items.push({ id, slot: id, wear, count: wear === 'head' || n > 1 ? n : null })
  }
  return items
}
