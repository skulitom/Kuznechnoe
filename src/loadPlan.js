import { crates } from './tsentralnayaPlan.js'
import { garagePaint } from './allotmentPlan.js'
import { novSheds } from './novYards.js'
import { shopAngle, shopPoint } from './shopPlan.js'
import { grocerAngle, grocerPoint } from './grocerPlan.js'

const barrow = (code, id, x, z, a) => [code, id, 'barrow', x, z, 1.6, .62, .65, a]
const delivery = (code, id, x, z, a) => [code, id, 'crate', x, z, 1.12, .78, .81, a]

// Stable codes in saves and over the wire. The first group used to be scenery
// baked into Tsentralnaya, the water barrels into the Novostroyek sheds.
export const loadHomes = [
  ...crates.map((row, i) => [i, 'crate' + i, 'crate', ...row]),
  [2, 'gardenChair', 'chair', -3.4, -209.9, .46, .46, .93, .7],
  [3, 'gardenTable', 'table', -2.4, -211.2, 1, .7, .69, .6],
  barrow(4, 'gardenBarrow', .4, -210.4, 1.1),
  // Keep the full drum and tyres on the garden side of the fence, clear of each other.
  [5, 'drum', 'drum', -.65, -208.45, 1, .58, .58, .5],
  ...[[-6.3, -205.6], [-5.45, -205.1], [-8.9, -207.1]].map(([x, z], i) => [6 + i, 'tyre' + i, 'tyre', x, z, .72, .72, .18, 0]),
  ...novSheds.filter(g => g.lean && g.i % 3 === 1 && garagePaint(g) === null)
    .map(({ i, point, w, d, a }) => [i, 'barrel' + i, 'barrel', ...point(w / 2 - .19, d / 2 + .67), .55, .55, .85, a, i % 2 ? 0x476464 : 0x724337]),
  // At the ends of the two shop fronts, clear of the doors and bicycle racks.
  barrow(9, 'shopBarrow', ...shopPoint(17.1, 1.25), shopAngle),
  barrow(10, 'grocerBarrow', ...grocerPoint(10.35, -1.2), grocerAngle),
  delivery(11, 'shopCrate', ...shopPoint(2.1, 1.2), shopAngle),
  delivery(12, 'grocerCrate', ...grocerPoint(.78, -1), grocerAngle),
].map(([code, id, kind, x, z, width, depth, h, turn, tint]) => ({ code, id, kind, x, z, width, depth, h, turn, tint }))
