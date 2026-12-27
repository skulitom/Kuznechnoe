// The cut and dye follow the garments hanging in the front room of Одежда +.
// Keep this order stable. Friends send the position within each rail.
export const topIds = ['teal', 'hoodieOrange', 'stripeKnit', 'puffer']
export const bottomIds = ['jeans', 'trousers']
export const garments = {
  teal: { slot: 'top', name: ['Свитер «Север»', 'Sever sweater'], price: 10, color: 0x4a7a86 },
  hoodieOrange: { slot: 'top', name: ['Худи на молнии', 'Zip hoodie'], price: 15, color: 0x25262b },
  stripeKnit: { slot: 'top', name: ['Джемпер в полоску', 'Striped jumper'], price: 15, color: 0xc9c7c0 },
  puffer: { slot: 'top', name: ['Красный пуховик', 'Red puffer'], price: 25, color: 0xc32026 },
  jeans: { slot: 'bottom', name: ['Синие джинсы', 'Blue jeans'], price: 20, color: 0x55708f },
  trousers: { slot: 'bottom', name: ['Брюки в цветочек', 'Floral trousers'], price: 10, color: 0x2d2f36 },
}
