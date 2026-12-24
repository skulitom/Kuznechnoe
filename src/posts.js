// Lamp posts, the masts of the railway, poles for wires and the feet of pylons. For whoever walks into
// one they are round like a trunk, and they are found in squares of eight metres.
const size = 8, body = .2

export function postField() {
  const cells = new Map(), key = (i, j) => i * 4096 + j, cell = v => Math.floor(v / size)
  return {
    add(x, z, thick) {
      const k = key(cell(x), cell(z))
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push([x, z, thick + body])
    },
    round(x, z, visit) {
      for (let i = cell(x - 1); i <= cell(x + 1); i++) for (let j = cell(z - 1); j <= cell(z + 1); j++)
        for (const [a, b, r] of cells.get(key(i, j)) ?? []) visit(a, b, r)
    },
    get all() { return [...cells.values()].flat() },
  }
}
