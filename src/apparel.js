import { allGarments, garments, jacketIds, originals, outfitIds, summerTee, trainers } from './garments.js'
import { hatIds, hatNames, isHat } from './hats.js'
import { heldHelmet } from './powerHousePlan.js'
import { layerNames, layerRack, linedName, shoeNames, shoeRack, starterPairs } from './shoes.js'

// Friends send the index of a held piece. Append new IDs at the end.
export const apparelIds = Object.freeze([
  'pompom', 'ushanka', 'cap', 'brim',
  'starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots',
  'teal', 'hoodieOrange', 'stripeKnit', 'puffer', 'jeans', 'trousers',
  'coat', 'hands', 'legs', 'studs', 'rubber', 'felt',
  'summerTee', 'trainers',
  ...jacketIds,
  'helmet', 'backpack', 'watch', 'light', 'token',
])
// Everything worn or clipped on is a loose thing like any other: it can be
// thrown away, handed over and picked up again by whoever finds it.
export const isApparel = id => apparelIds.includes(id)

// What a walker starts out in.
export const starterClothes = [originals.top.id, originals.bottom.id, starterPairs.hands, starterPairs.feet, summerTee.id, trainers.id, ...jacketIds]
export const starterTools = ['watch', 'light']
// Free to try on in the shop. They belong to the town and go with it at midnight.
export const layerIds = layerRack.map(({ id }) => id), pairIds = shoeRack.map(({ id }) => id)
export const shopClothes = Object.keys(garments)
// These have a number. A walker has just one helmet, backpack and token.
export const countedWear = [...starterClothes, ...shopClothes, ...layerIds, ...pairIds, ...starterTools]
export const isOnlyOne = id => id === 'helmet' || id === 'backpack' || id === 'token'
// Nobody's own jacket lies about, only one in the colour of its owner.
export const looseWear = apparelIds.filter(id => id !== originals.top.id)
export const isLooseWear = id => looseWear.includes(id)
// Clothes of one's own lie where they were left, even after midnight.
export const outlastsNight = id => isHat(id) || starterClothes.includes(id) || shopClothes.includes(id)
const gearPlace = { helmet: 'helmet', backpack: 'back', watch: 'watch', light: 'light', token: 'ear', coat: 'coat', legs: 'legs' }
export const wearPlace = id => isHat(id) ? 'head' : allGarments[id]?.slot ?? gearPlace[id] ??
  (id === starterPairs.hands || id === 'hands' ? 'hands' : id === starterPairs.feet || id === trainers.id || pairIds.includes(id) ? 'feet' : undefined)

const pairNames = {
  starterGloves: ['Шерстяные перчатки', 'Wool gloves'],
  starterBoots: ['Коричневые ботинки', 'Brown boots'],
}
export const gearNames = {
  helmet: ['Каска', 'Helmet'],
  backpack: ['Рюкзак', 'Backpack'],
  watch: ['Наручные часы', 'Wristwatch'],
  light: ['Фонарик', 'Flashlight'],
  token: ['Шахтёрский жетон', 'Miner’s token'],
}
export const apparelName = (id, bag) => id === 'coat' && bag?.fitted?.('coat') ? linedName :
  hatNames[id] ?? allGarments[id]?.name ?? pairNames[id] ?? layerNames[id] ?? shoeNames[id] ?? gearNames[id]

// A held piece still occupies its pocket. Only a spare can be held while
// another copy of the same hat is worn.
export const inPocket = (bag, id) => bag.packed?.(id) > 0

// A jacket is drawn in the colour of its owner, and a helmet by its number.
export const wearCut = (id, slot, s) => id === 'helmet' ? heldHelmet(s) : slot

// Only where someone stands firmly can these be changed.
export const isClothing = id => ['top', 'bottom', 'coat', 'legs', 'hands', 'feet'].includes(wearPlace(id))

const places = [
  ['helmet', 'head'], ['backpack', 'back'], ['token', 'ear'], ['watch', 'watch'], ['light', 'light'],
  ...hatIds.map(id => [id, 'head']),
  ...layerRack.map(({ id }) => [id, id]),
  ...Object.entries(starterPairs).map(([place, id]) => [id, place]),
  ...outfitIds.top.map(id => [id, 'coat']),
  ...outfitIds.bottom.map(id => [id, 'legs']),
  ...shoeRack.map(({ id }) => [id, 'feet']),
  ['trainers', 'feet'],
]
// `worn` previews the clips before a change.
export function packedApparel(bag, worn) {
  const items = []
  for (const [id, wear] of places) {
    const clipped = worn && ['ear', 'watch', 'light'].includes(wear)
    const n = (clipped ? bag.owned?.(id) - Number(worn[wear] === id) : bag.packed?.(id)) || 0
    // A single garment has no number on its tile, two of the same do.
    if (n > 0) items.push({ id, slot: id, wear, count: isHat(id) || n > 1 ? n : null })
  }
  return items
}
