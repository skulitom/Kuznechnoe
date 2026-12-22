import { clerk } from './sunPlan.js'
import { shopPoint } from './shopPlan.js'
import { fixtures, shopPosition } from './marketPlan.js'

// Shirts and aprons that a bur can cling to when there is no friend around.
// Heights are above the floor that they stand or sit on.
export function staffClothes() {
  const [x, z] = shopPoint(clerk[0], -clerk[1])
  return [
    { x, z, r: .27, low: .55, high: 1.46, upper: false },
    ...fixtures.filter(f => f.kind === 'chair').map(f => {
      const [x, z] = shopPosition(f.x, f.d)
      return { x, z, r: .24, low: .74, high: 1.36 }
    }),
  ]
}
