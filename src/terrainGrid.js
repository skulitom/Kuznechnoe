// Metres in the world, cells between height samples, and tiles in a row.
// Adjacent tiles both own the samples along their shared edge.
export const terrainSize = 5600, terrainHalf = terrainSize / 2
export const tilesAcross = 14, surveyCells = 1400

// The survey has 1,401 samples across. Smaller grids use the same tile layout.
export function tileGrid(dim) {
  const n = (dim - 1) / tilesAcross
  return { n, points: (n + 1) ** 2, cell: terrainSize / (dim - 1) }
}

// Tile order is the same in the worker, the ground shader and the grove maps.
export function tileOrigin(tile, span) {
  return { west: tile % tilesAcross * span, north: Math.floor(tile / tilesAcross) * span }
}

export function tileBounds() {
  const span = terrainSize / tilesAcross
  return Array.from({ length: tilesAcross ** 2 }, (_, tile) => {
    const { west, north } = tileOrigin(tile, span)
    return [west - terrainHalf, west + span - terrainHalf, north - terrainHalf, north + span - terrainHalf]
  })
}
