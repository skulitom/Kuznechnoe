// These are appended to the shared item list, so a bear stays the same
// colour in a parcel, on the ground and in another player's hands.
const gift = (kind, color, price, ru, en, accent) => {
  const [name, ask = name.toLowerCase()] = ru.split('/')
  return { kind, color, accent, price, name: [name, en], ask: [ask, en.toLowerCase()] }
}
export const presents = {
  teddy: gift('bear', 0xa66a40, 350, 'Плюшевый мишка/плюшевого мишку', 'Teddy bear', 0xf4d39d),
  'teddy-cream': gift('bear', 0xf3e6cf, 350, 'Белый мишка/белого мишку', 'Polar bear cub', 0xfff8e4),
  'teddy-dark': gift('bear', 0x71442e, 350, 'Бурый мишка/бурого мишку', 'Brown bear cub', 0xddae77),
  'truck-red': gift('truck', 0xd04332, 350, 'Красный грузовик', 'Red toy truck'),
  'truck-blue': gift('truck', 0x317cc3, 350, 'Синий грузовик', 'Blue toy truck'),
  'truck-yellow': gift('truck', 0xffbd2c, 350, 'Жёлтый грузовик', 'Yellow toy truck'),
  'truck-green': gift('truck', 0x228477, 350, 'Зелёный грузовик', 'Green toy truck'),
  'truck-purple': gift('truck', 0xb05289, 350, 'Сиреневый грузовик', 'Purple toy truck'),
  pyramid: gift('rings', 0xe75236, 350, 'Пирамидка/пирамидку', 'Stacking rings'),
  matryoshka: gift('nest', 0xd2342d, 480, 'Матрёшка/матрёшку', 'Nesting doll'),
  'pail-red': gift('pail', 0xd8443c, 190, 'Красное ведёрко с совком', 'Red bucket and spade'),
  'pail-blue': gift('pail', 0x2f75b8, 190, 'Синее ведёрко с совком', 'Blue bucket and spade'),
  'pail-green': gift('pail', 0x4f9a63, 190, 'Зелёное ведёрко с совком', 'Green bucket and spade'),
  'pail-orange': gift('pail', 0xf08a3a, 190, 'Оранжевое ведёрко с совком', 'Orange bucket and spade'),
  'doll-pink': gift('doll', 0xe07fae, 620, 'Кукла в розовом/куклу в розовом', 'Doll in pink', 0xd9a63f),
  'doll-blue': gift('doll', 0x5c9fd0, 620, 'Кукла в голубом/куклу в голубом', 'Doll in blue', 0x6b3f22),
  'doll-yellow': gift('doll', 0xf0c23a, 620, 'Кукла в жёлтом/куклу в жёлтом', 'Doll in yellow', 0xc96a2e),
  'doll-red': gift('doll', 0xd8443c, 620, 'Кукла в красном/куклу в красном', 'Doll in red', 0x3a2620),
  'flowers-red': gift('flowers', 0xd8324a, 540, 'Букет красных роз', 'Red roses'),
  'flowers-pink': gift('flowers', 0xf3aabb, 540, 'Букет розовых роз', 'Pink roses'),
  'flowers-white': gift('flowers', 0xfff8e9, 540, 'Букет белых роз', 'White roses'),
  'flowers-yellow': gift('flowers', 0xf2c83a, 540, 'Букет жёлтых роз', 'Yellow roses'),
}

export const giftNote = {
  bear: ['На шее бант, на лапках стежки. Можно подарить другу', 'A ribbon and four stitched paws. A good present for a friend'],
  truck: ['В песочнице можно построить ворота замка', 'Use the tipper to build a gate in the sandpit'],
  rings: ['Самое маленькое колечко наверху', 'The smallest ring goes on top'],
  nest: ['На деревянном сарафане три цветка', 'Three flowers on a painted wooden dress'],
  pail: ['В песочнице получаются башни с зубцами', 'Mould a tower with battlements in the sandpit'],
  doll: ['Ленты на косичках под цвет платья', 'Hair ribbons to match her dress'],
  flowers: ['Вручите букет другу', 'Give the bouquet to a friend'],
}
