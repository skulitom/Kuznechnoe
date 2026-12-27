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
  top: { slot: 'top', name: ['Своя куртка', 'Original jacket'], art: 'coat' },
  bottom: { slot: 'bottom', name: ['Свои брюки', 'Original trousers'], art: 'legs' },
}
