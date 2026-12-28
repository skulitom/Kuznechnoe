// A pencil on its side catches the impressions from the sheet that used
// to be above this one. Coordinates are in the page, independent of zoom.
export const impressions = {
  school: [['lid', 52, 105], ['feet', 169, 44], ['shore', 285, 100]],
  okunovka: [['shore', 53, 45], ['lid', 165, 106], ['bell', 285, 55]],
  church: [['dome', 55, 91], ['pencil', 150, 42], ['house', 281, 108]],
  south: [['house', 50, 50], ['pencil', 187, 112], ['dome', 276, 44]],
  west: [['cup', 54, 111], ['frost', 186, 43], ['quarry', 281, 94]],
  pit: [['quarry', 54, 49], ['mitten', 143, 105], ['lake', 280, 48]],
}

const finished = new WeakMap()
export const completeTrace = (top, paper) => finished.has(paper) && finished.get(paper) === top

export function graphite(id) {
  if (!Object.hasOwn(impressions, id)) return
  const clues = impressions[id]
  const found = new Set()
  let last
  const sheet = {
    has: i => found.has(i),
    get count() { return found.size },
    lift() { last = undefined },
    stroke(x, y) {
      if (![x, y].every(Number.isFinite) || x < 0 || x > 340 || y < 0 || y > 154) {
        sheet.lift()
        return false
      }
      // Include the line under a fast drag. Lifting the pencil breaks it.
      const [a, b] = last ?? [x, y], dx = x - a, dy = y - b
      last = [x, y]
      const before = found.size
      for (const [i, [, u, v]] of clues.entries()) {
        const t = Math.max(0, Math.min(1, ((u - a) * dx + (v - b) * dy) / (dx * dx + dy * dy || 1)))
        if (Math.hypot(u - a - t * dx, v - b - t * dy) < 26) found.add(i)
      }
      if (found.size === clues.length) finished.set(sheet, id)
      return found.size > before
    },
  }
  return sheet
}
