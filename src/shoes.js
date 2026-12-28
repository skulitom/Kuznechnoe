import { caps, clothesCoords, clothesLevel, clothesPoint, inClothes } from './clothesPlan.js'
import { story } from './gameMode.js'
import { bruiseProtection, resistanceNote } from './resistance.js'

function place(item) {
  const [x, z] = clothesPoint(item.x, item.d)
  return { ...item, at: { x, y: clothesLevel + item.y, z } }
}

export const shoeRack = [
  { id: 'studs', x: .4, d: 7.45, y: .98 },
  { id: 'rubber', x: 1.46, d: 7.8, y: 1.83 },
  { id: 'felt', x: 3.55, d: 7.8, y: 1.4 },
].map(place)

export const layerRack = [
  { id: 'coat', x: 5.8, d: 7.125, y: 1.53 },
  { id: 'hands', x: .87, d: 7.8, y: 1.25 },
  { id: 'legs', x: 2.3, d: 7.8, y: .96 },
].map(item => place({ ...item, layer: true }))

// The middle sun hat and the blue knit on the hooks facing the shoe bench.
export const hatRack = [
  { id: 'brim', x: 3.9, y: 2.225 },
  { id: 'pompom', x: 4.23, y: 1.135 },
].map(item => place({ ...item, d: caps.back, hat: true }))

export const liningWire = 'katushka'
export const linedName = ['Куртка с медной подкладкой', 'Copper-lined jacket']
export const layerNames = {
  coat: ['Брезентовая куртка', 'Canvas jacket'],
  hands: ['Рабочие перчатки', 'Work gloves'],
  legs: ['Гетры', 'Gaiters'],
}
const withPoints = (id, ru, en) => resistanceNote(id).map((note, i) => (i ? en : ru) + ' ' + note)
export const layerNotes = {
  coat: withPoints('coat', `Урон от ушибов при падении −${bruiseProtection}.`, `Reduces bruising from falls by ${bruiseProtection} HP.`),
  hands: withPoints('hands', 'Защита от ссадин, заражения и эффекта «Удар током».', 'Prevent scraped palms, infection and the Shocked effect.'),
  legs: withPoints('legs', 'Крапива больше не жалит. От крапивы поступила жалоба.', 'Nettle stings blocked. The nettles have appealed.'),
}
export const fittingRack = [...shoeRack, ...layerRack, ...hatRack]

// The starter pairs have no price or special protection in either game.
export const starterPairs = { hands: 'starterGloves', feet: 'starterBoots' }
export const isStarterPair = id => id === starterPairs.hands || id === starterPairs.feet || id === 'trainers'

export const shoeNames = {
  street: ['Своя обувь', 'Street shoes'],
  trainers: ['Кеды', 'Canvas trainers'],
  studs: ['Ледоступы', 'Ice grips'],
  rubber: ['Резиновые сапоги', 'Rubber boots'],
  felt: ['Войлочные тапочки', 'Felt slippers'],
}
export const shoeNotes = {
  street: ['Обычная подошва. На льду скользит.', 'Plain soles. Slippery on ice.'],
  trainers: ['Лёгкие кеды на резиновой подошве.', 'Light canvas shoes with rubber soles.'],
  studs: ['На льду и мокрых камнях останавливаются сразу. Пассажира просьба держаться.', 'Stop short on ice and wet rock. Passenger, please hold on.'],
  rubber: ['Болота и мелководье приравнены к тротуарам. На глубине придётся плыть.', 'Bogs and shallows now count as pavement. Deep water still requires swimming.'],
  felt: withPoints('felt', 'Идут поверх снега и песка. Вытирать ноги перед выходом.', 'Stay on top of snow and sand. Please wipe your feet on the way out.'),
}

export function canChangeShoes(s) {
  return s.mode === 'walk' && !s.swimming && !s.jump && !s.hang && !s.climb && !s.onShoulders && !s.ride
}

// Only labelled goods facing the aisle can be tried on.
export function shoeOffer(s, eye, offBy) {
  if (!story() || !canChangeShoes(s) || !inClothes(s.x, s.z)) return
  const [x, d] = clothesCoords(s.x, s.z)
  if (d < caps.back || x < .4 || d > 7.8) return
  let best
  for (const item of fittingRack) {
    if (item.hat ? s.helmet || x < caps.left - .25 || x > caps.right + .25 : d < 5.9) continue
    const at = item.at, distance = Math.hypot(x - item.x, d - item.d, eye() - at.y)
    if (distance > 1.95) continue
    const off = offBy(at)
    if (off > .1 + Math.atan2(.18, distance) || best && best.off <= off) continue
    best = { kind: 'shoes', what: item, at, off }
  }
  return best
}
