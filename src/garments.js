// The cut and dye follow the garments hanging in the front room of Одежда +.
// Keep this order stable. Friends send the position within each rail.
export const topIds = ['teal', 'hoodieOrange', 'stripeKnit', 'puffer']
export const bottomIds = ['jeans', 'trousers']
// A +1 trade-off costs 12 500 ₽. Jeans have no heat penalty and the puffer
// gives two points of cold protection in a single slot.
export const garments = {
  teal: { slot: 'top', name: ['Свитер «Север»', 'Sever sweater'], price: 12_500, color: 0x4a7a86 },
  hoodieOrange: { slot: 'top', name: ['Худи на молнии', 'Zip hoodie'], price: 12_500, color: 0x25262b },
  stripeKnit: { slot: 'top', name: ['Джемпер в полоску', 'Striped jumper'], price: 12_500, color: 0xc9c7c0 },
  puffer: { slot: 'top', name: ['Красный пуховик', 'Red puffer'], price: 50_000, color: 0xc32026 },
  jeans: { slot: 'bottom', name: ['Синие джинсы', 'Blue jeans'], price: 18_750, color: 0x55708f },
  trousers: { slot: 'bottom', name: ['Брюки в цветочек', 'Floral trousers'], price: 12_500, color: 0x2d2f36 },
}

export const originals = {
  top: { id: 'starterJacket', slot: 'top', name: ['Своя куртка', 'Original jacket'], art: 'coat' },
  bottom: { id: 'starterTrousers', slot: 'bottom', name: ['Свои брюки', 'Original trousers'], art: 'legs' },
}

// Personal clothes for the June opening, separate from the shop rails.
export const summerTee = { id: 'summerTee', slot: 'top', name: ['Летняя футболка', 'Summer T-shirt'],
  color: 0xeee8d8, stripe: 0x246284, trim: 0x368ea2 }
export const trainers = { id: 'trainers', color: 0x284866, sole: 0xf3ebd6 }

// The original jacket takes the colour of its player. Once it is out of their
// pockets it keeps that colour, on the ground and on whoever finds it. The
// order is that of the players.
const jacket = (id, color, ...name) => ({ id, slot: 'top', name, art: 'coat', color })
export const jackets = [
  jacket('jacketBlue', 0x278db0, 'Синяя куртка', 'Blue jacket'),
  jacket('jacketAmber', 0xeba331, 'Жёлтая куртка', 'Amber jacket'),
  jacket('jacketPink', 0xc166ad, 'Розовая куртка', 'Pink jacket'),
  jacket('jacketGreen', 0x459b70, 'Зелёная куртка', 'Green jacket'),
]
export const jacketIds = jackets.map(({ id }) => id)
export const jacketFor = slot => jacketIds[slot] ?? jacketIds[0]
export const isJacket = id => id === originals.top.id || jacketIds.includes(id)

// Only the shop rail has prices and thermal bonuses. The other clothes
// belong to the walker or are waiting on the rack at home.
export const allGarments = { ...garments, [originals.top.id]: originals.top, [originals.bottom.id]: originals.bottom, [summerTee.id]: summerTee,
  ...Object.fromEntries(jackets.map(item => [item.id, item])) }
export const outfitIds = { top: [originals.top.id, ...jacketIds, summerTee.id, ...topIds], bottom: [originals.bottom.id, ...bottomIds] }
export const baseLayers = { top: 'baseTop', bottom: 'baseBottom' }
export const baseColors = { top: 0xeee6d8, bottom: 0x343139, socks: 0xd3d6db }

// An omitted choice still means the original outfit in old saves and poses.
// The base layer is part of the body and never receives a pocket or a price.
export function wornGarment(outfit, part) {
  if (outfit[part] !== baseLayers[part]) return outfit[part] ?? originals[part].id
}
