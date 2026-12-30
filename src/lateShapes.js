import { bustDetail, bustGeometry } from './graniteBust.js'
import { beachGranite } from './beachGranite.js'
import { ridgeShapes } from './ridgeShapes.js'
import { numbers } from './unshaped.js'

// The shapes that the page wants last, for the meshes of the same names.
export const lateShapes = (H, shoreHeight) => ({
  ...ridgeShapes(H),
  slabs: numbers(beachGranite(shoreHeight)),
  bust: numbers(bustGeometry(), bustDetail),
})
