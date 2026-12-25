// The cassettes, in the order in which friends name them to each other, so another one only ever
// goes to the end. The first three belong to the player on the desk. The others are hidden.
export const deckId = 'magnitofon'
export const cassettes = [
  { id: 'tape-guitar', title: ['Гитара у костра', 'Campfire guitar'], color: 0xd9682c, shell: 0x2f3034 },
  { id: 'tape-waltz', title: ['Вальс на озере', 'Lake waltz'], color: 0x2f6f9f, shell: 0xd9d6cc },
  { id: 'tape-dance', title: ['Танцы в клубе', 'Club dance'], color: 0xb23a78, shell: 0x232327 },
  { id: 'tape-kantele', title: ['Кантеле на скале', 'Kantele on the rock'], color: 0x5f7d4e, shell: 0xb59a72 },
  { id: 'tape-train', title: ['Последняя электричка', 'The last train'], color: 0x2c6b52, shell: 0x3a4a44 },
  { id: 'tape-cat', title: ['Колыбельная для кота', 'Lullaby for a cat'], color: 0x4b4f8f, shell: 0xe6d9e4 },
  { id: 'tape-moon', title: ['Луноход', 'Moon rover'], color: 0x1c2446, shell: 0x8e979c },
  { id: 'tape-eight', title: ['Восемь бит', 'Eight bits'], color: 0xc23b32, shell: 0xe0c24a },
  { id: 'tape-rain', title: ['Дождь по крыше', 'Rain on the roof'], color: 0x51707f, shell: 0x55606a },
]
export const own = 3
export const tapeIds = cassettes.map(c => c.id)
export const secretTapes = tapeIds.slice(own)
export const isTape = id => tapeIds.includes(id)
export const tapeNumber = id => tapeIds.indexOf(id)
export const tapeFoods = cassettes.map(({ id, title: [russian, english] }) => [id, [`Кассета «${russian}»`, `“${english}” cassette`], [`кассету «${russian}»`, `“${english}” cassette`]])
