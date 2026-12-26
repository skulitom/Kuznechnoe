import * as T from 'three'
import { letGo, paintLater } from './latePaint.js'

let shop
// Lend the workers of a paint shop to the town. Without them, or once the shop
// is closed, the page paints everything itself.
export const paintWith = help => { shop = help }
export const hasPainters = () => !!shop

export function surface(width, height, draw, { away, ...options } = {}) {
  const map = new T.Texture()
  function paint() {
    const cv = document.createElement('canvas')
    cv.width = width
    cv.height = height
    // Paint in memory. A canvas on the GPU puts the painting off until the
    // texture is needed, and then the page waits for all of it.
    const strokes = draw(cv.getContext('2d', { willReadFrequently: true, ...options }), width, height)
    map.image = cv
    map.needsUpdate = true
    if (strokes?.next) paintLater(map, strokes)
    // The graphics card has it from then on, and the page can paint it again. On a phone the
    // sheets of all the rooms would take 350 MB.
    if (away) map.onUpdate = () => letGo(map, paint)
  }
  if (!away || !shop?.order(map, away, paint)) paint()
  map.anisotropy = 8
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
