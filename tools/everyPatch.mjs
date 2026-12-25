// All patches of low plants in the town, by their numbers. The town sets each of them out only when somebody comes near.
export function everyPatch(plants) {
  const found = new Map()
  for (let i = -176; i < 176; i++) for (let j = -176; j < 176; j++) {
    const rows = plants.get(i * 1000 + j)
    if (rows) found.set(i * 1000 + j, rows)
  }
  return found
}
