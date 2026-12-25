import { birdGeometry, birdShapes } from './birdView.js'
import { forageShapes } from './forageModel.js'
import { insectShapes } from './insectView.js'
import { numbers } from './unshaped.js'

// Small plants and animals, by the names under which the page asks for them. Each has thousands of points, and nobody
// sees them from afar.
export function littleShapes() {
  const shapes = {}, add = (name, shape) => { shapes[name] = { ...numbers(shape), userData: shape.userData } }
  for (const name in forageShapes) add(name, forageShapes[name]())
  for (const name in insectShapes) add(name, insectShapes[name]())
  for (const name of birdShapes) add(name, birdGeometry(name))
  return shapes
}
