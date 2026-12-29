// These are appended to the shared item list, so a bear stays the same
// colour in a parcel, on the ground and in another player's hands.
const gift = (kind, color, price, ru, en, accent) => {
  const [name, ask = name.toLowerCase()] = ru.split('/')
  return { kind, color, accent, price, name: [name, en], ask: [ask, en.toLowerCase()] }
}
// The same ink, lettering and titles are used for the wall of toys, the
// inventory and a present in a player's hand. Keep the order for old saves.
const block = (letter, color) => ({
  ...gift('block', color, 70, `Кубик «${letter}»`, `Letter block · ${letter}`),
  ask: [`кубик «${letter}»`, `letter block · ${letter}`], letter,
})
export const blocks = {
  'block-u': block('У', 0xd8443c), 'block-m': block('М', 0x2f75b8),
  'block-k': block('К', 0xe9ab2e), 'block-a': block('А', 0x4f9a63),
  'block-b': block('Б', 0xd8443c), 'block-yo': block('Ё', 0x2f75b8),
  'block-zh': block('Ж', 0xe9ab2e), 'block-ya': block('Я', 0x4f9a63),
}
const boxed = (title, color, accent, price, ru, en, kind = 'box') =>
  ({ ...gift(kind, color, price, ru, en, accent), title })
export const boxes = {
  'toy-lotto': boxed('лото', 0xc9453a, 0xffe9b8, 490, 'Русское лото', 'Russian lotto'),
  'toy-kit': boxed('конструктор', 0x2f6c9c, 0xf6d14b, 790, 'Конструктор', 'Building set'),
  'toy-mosaic': boxed('мозаика', 0x3f9562, 0xffffff, 390, 'Мозаика/мозаику', 'Mosaic kit'),
  'toy-domino': boxed('домино', 0x2c2f38, 0xf6f1e2, 350, 'Домино', 'Dominoes'),
  'toy-puzzle': boxed('пазлы', 0xe59a2f, 0xffffff, 420, 'Пазлы', 'Jigsaw puzzle'),
  'toy-clay': boxed('пластилин', 0x7b4fa3, 0xffe58a, 190, 'Пластилин', 'Modelling clay'),
  'toy-paints': boxed('краски', 0xd85a87, 0xffffff, 260, 'Акварельные краски', 'Watercolours'),
  'toy-pencils': boxed('карандаши', 0x3c8fb5, 0xffe58a, 240, 'Цветные карандаши', 'Coloured pencils'),
  'book-tales': boxed('сказки', 0x8a3d2c, 0xf7d77c, 520, 'Книга сказок/книгу сказок', 'Fairy tales', 'book'),
  'book-abc': boxed('азбука', 0x2f7d5c, 0xffd9a0, 370, 'Азбука/азбуку', 'Alphabet book', 'book'),
  'book-colour': boxed('раскраска', 0xf0c23a, 0xa53a2e, 160, 'Раскраска/раскраску', 'Colouring book', 'book'),
}
// Untie one balloon at a time, in the order they stand by the window.
export const balloons = {
  'balloon-red': gift('balloon', 0xd8323a, 120, 'Красный воздушный шарик', 'Red balloon'),
  'balloon-yellow': gift('balloon', 0xf2c63a, 120, 'Жёлтый воздушный шарик', 'Yellow balloon'),
  'balloon-blue': gift('balloon', 0x3f86c8, 120, 'Синий воздушный шарик', 'Blue balloon'),
  'balloon-green': gift('balloon', 0x5fae5a, 120, 'Зелёный воздушный шарик', 'Green balloon'),
  'balloon-pink': gift('balloon', 0xe87aa8, 120, 'Розовый воздушный шарик', 'Pink balloon'),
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
  ...blocks, ...boxes, ...balloons,
}

export const giftNote = {
  balloon: ['Подбросьте другу. Шарик медленно опускается, его легко поймать', 'Lob it to a friend. The balloon floats down slowly for an easy catch'],
  bear: ['На шее бант, на лапках стежки. Можно подарить другу', 'A ribbon and four stitched paws. A good present for a friend'],
  truck: ['В песочнице можно построить ворота замка', 'Use the tipper to build a gate in the sandpit'],
  rings: ['Самое маленькое колечко наверху', 'The smallest ring goes on top'],
  nest: ['На деревянном сарафане три цветка', 'Three flowers on a painted wooden dress'],
  pail: ['В песочнице получаются башни с зубцами', 'Mould a tower with battlements in the sandpit'],
  doll: ['Ленты на косичках под цвет платья', 'Hair ribbons to match her dress'],
  block: ['Из кубиков можно сложить слово или башню', 'Line up letters or build a tower'],
  box: ['Коробка с яркой крышкой. Можно подарить другу', 'A boxed set to give to a friend'],
  book: ['Книга из «Умки». Можно подарить другу', 'A book from Umka to give to a friend'],
  flowers: ['Вручите букет другу', 'Give the bouquet to a friend'],
}
