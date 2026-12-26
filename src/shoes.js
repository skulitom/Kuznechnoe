import { clothesCoords, clothesLevel, clothesPoint, inClothes } from './clothesPlan.js'
import { story } from './gameMode.js'

export const shoeRack = [
  { id: 'studs', x: .4, d: 7.45, y: .98 },
  { id: 'rubber', x: 1.46, d: 7.8, y: 1.83 },
  { id: 'felt', x: 3.55, d: 7.8, y: 1.4 },
].map(pair => {
  const [x, z] = clothesPoint(pair.x, pair.d)
  return { ...pair, at: { x, y: clothesLevel + pair.y, z } }
})

export const shoeNames = {
  street: ['Своя обувь', 'Street shoes'],
  studs: ['Ледоступы', 'Ice grips'],
  rubber: ['Резиновые сапоги', 'Rubber boots'],
  felt: ['Войлочные тапочки', 'Felt slippers'],
}
export const shoeNotes = {
  street: ['За другой парой загляните в дальний зал «Одежды +» на Юбилейной, 3.', 'Try the back room of Odezhda + at 3 Yubileynaya for another pair.'],
  studs: ['На льду и мокрых камнях останавливаются сразу. Пассажира просьба держаться.', 'Stop short on ice and wet rock. Passenger, please hold on.'],
  rubber: ['По болоту и мелководью как по тротуару. Вплавь придётся самим.', 'Make a pavement of bogs and shallows. Swimming is still up to you.'],
  felt: ['Идут поверх снега и песка. Вытирать ноги перед выходом.', 'Stay on top of snow and sand. Please wipe your feet on the way out.'],
}

export function canChangeShoes(s) {
  return s.mode === 'walk' && !s.swimming && !s.jump && !s.hang && !s.climb && !s.onShoulders && !s.ride
}

// Only the three labelled pairs on the aisle side of the racks can be tried on.
export function shoeOffer(s, eye, offBy) {
  if (!story() || !canChangeShoes(s) || !inClothes(s.x, s.z)) return
  const [x, d] = clothesCoords(s.x, s.z)
  if (d < 5.9 || x < .4 || d > 7.8) return
  let best
  for (const pair of shoeRack) {
    const at = pair.at, distance = Math.hypot(x - pair.x, d - pair.d, eye() - at.y)
    if (distance > 1.95) continue
    const off = offBy(at)
    if (off > .1 + Math.atan2(.18, distance) || best && best.off <= off) continue
    best = { kind: 'shoes', what: pair, at, off }
  }
  return best
}
