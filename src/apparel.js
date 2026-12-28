import { allGarments, outfitIds, wornGarment } from './garments.js'
import { hatIds, hatNames, isHat } from './hats.js'
import { layerNames, layerRack, linedName, shoeNames, shoeRack, starterPairs } from './shoes.js'

// Friends send the index of a held piece. Append new IDs at the end.
export const apparelIds = Object.freeze([
  'pompom', 'ushanka', 'cap', 'brim',
  'starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots',
  'teal', 'hoodieOrange', 'stripeKnit', 'puffer', 'jeans', 'trousers',
  'coat', 'hands', 'legs', 'studs', 'rubber', 'felt',
  'summerTee', 'trainers',
])
export const isApparel = id => apparelIds.includes(id)

const pairNames = {
  starterGloves: ['Шерстяные перчатки', 'Wool gloves'],
  starterBoots: ['Коричневые ботинки', 'Brown boots'],
}
export const apparelName = (id, bag) => id === 'coat' && bag?.fitted?.('coat') ? linedName :
  hatNames[id] ?? allGarments[id]?.name ?? pairNames[id] ?? layerNames[id] ?? shoeNames[id]

// A held piece still occupies its pocket. Only a spare can be held while
// another copy of the same hat is worn.
export function inPocket(bag, id) {
  if (isHat(id)) return bag.hats?.(id) > 0
  const part = allGarments[id]?.slot
  if (part) return bag.ownsGarment?.(id) && wornGarment(bag, part) !== id
  if (id === starterPairs.hands || id === starterPairs.feet)
    return bag.originalPairs && bag.wornPair(id === starterPairs.hands ? 'hands' : 'feet') !== id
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
    if (inPocket(bag, id)) items.push({ id, slot: id, wear, count: wear === 'head' ? bag.hats(id) : null })
  }
  return items
}
