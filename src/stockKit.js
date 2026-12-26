import { classicStock } from './classicShelves.js'
import { caseGlass } from './caseGlass.js'
import { batch } from './shopBatch.js'
import { stall } from './wares.js'

// Everything needed to furnish one shop, put on show once `fit` is done, in steps.
export function* stockKit(group, surface, glass, printing, arm, name, fit) {
  const parts = batch(group, { sides: 14, ball: [12, 8] }), print = printing(surface, parts)
  const shop = stall(group, arm), classics = classicStock(group, surface, parts, name)
  yield
  yield* fit({ ...parts, print, classics, ...caseGlass(glass, print), shop }) ?? []
  yield* classics.steps()
  yield* parts.steps()
}
