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

// Only the shop rail has prices and thermal bonuses. Original clothes
// belong to every walker, even in a save made before the wardrobe.
export const allGarments = { ...garments, [originals.top.id]: originals.top, [originals.bottom.id]: originals.bottom }
export const outfitIds = { top: [originals.top.id, ...topIds], bottom: [originals.bottom.id, ...bottomIds] }
export const baseLayers = { top: 'baseTop', bottom: 'baseBottom' }
export const baseColors = { top: 0xeee6d8, bottom: 0x343139, socks: 0xd3d6db }

// An omitted choice still means the original outfit in old saves and poses.
// The base layer is part of the body and never receives a pocket or a price.
export function wornGarment(outfit, part) {
  if (outfit[part] !== baseLayers[part]) return outfit[part] ?? originals[part].id
}
