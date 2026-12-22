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
export const pendingPaint = texture => unfinished.has(texture.source)

// What is left to paint, for all pictures or for the materials of one object.
export const unpainted = () => [...unfinished.values()]
export function strokesOf({ material }) {
  const found = []
  for (const each of [material].flat()) for (const key of ['map', 'emissiveMap']) {
    const strokes = unfinished.get(each?.[key]?.source)
    if (strokes) found.push(strokes)
  }
  return found
}
