// Town details and the forest use one sequence. Independent patches such as
// verge textures restart their own sequence so they cannot shift later trees.
export function sceneryRandom(seed = 34287) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export const rand = sceneryRandom()
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
