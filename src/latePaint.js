import { discard } from './sheetUpload.js'

// Pictures for a room that nobody has entered yet. A painter written as a
// generator may stop after each of its pictures. The canvas is finished in the
// pauses of a walk, or on the spot when the graphics card asks for it first.
const unfinished = new Map()

export function paintLater(texture, strokes) {
  const { source } = texture, canvas = source.data
  unfinished.set(source, strokes)
  Object.defineProperty(source, 'data', {
    configurable: true,
    enumerable: true,
    get() {
      if (unfinished.delete(source)) for (const _ of strokes);
      return canvas
    },
  })
}

// Inspect the source before reading .image, which would finish it immediately.
export const pendingPaint = texture => unfinished.has(texture.source) || elsewhere.has(texture.source)

// The page needs a sheet from a worker only until the graphics card has it. Keep
// the way to paint it instead of up to sixteen megabytes. When the browser loses
// what is on the card, the page paints the sheet once more.
export function letGo(texture, paint) {
  discard(texture.source.data)
  paintOnDemand(texture, paint)
}

// The page has only the way to paint this sheet. Whoever asks for the picture gets it
// painted on the spot.
const elsewhere = new WeakSet()
export function paintOnDemand(texture, paint) {
  const { source } = texture
  const hold = value => {
    elsewhere.delete(source)
    Object.defineProperty(source, 'data', { configurable: true, enumerable: true, writable: true, value })
  }
  elsewhere.add(source)
  Object.defineProperty(source, 'data', {
    configurable: true,
    enumerable: true,
    get() {
      hold(null)
      // Unlike a worker, the page paints from the top down.
      texture.flipY = true
      paint()
      return source.data
    },
    set: hold,
  })
}

// What is left to paint, for all pictures or for the materials of one object.
export const unpainted = () => [...unfinished.values()]
export const strokesFor = texture => unfinished.get(texture?.source)
export function strokesOf({ material }) {
  const found = []
  for (const each of [material].flat()) for (const key of ['map', 'emissiveMap']) {
    const strokes = strokesFor(each?.[key])
    if (strokes) found.push(strokes)
  }
  return found
}
