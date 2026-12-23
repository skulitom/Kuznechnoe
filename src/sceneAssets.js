// Keep original artwork in public/ for the editing tools. Only the built
// scene uses WebP. The product photos and data masks stay in their native formats.
// The town is built with these. The other textures can arrive later.
export const townTextures = [
  'concrete_wall_004', 'foliage', 'concrete_moss',
  'brickwork', 'courtwork', 'eastwork', 'terraces', 'schoolwork', 'endwall',
  'pioner10', 'pioner12', 'pioner14', 'pioner13', 'pioner3',
]
export const landscapeTextures = [
  'grass_ground', 'gravel_road', 'asphalt_02', 'rocky_gravel', 'aerial_sand',
  'forrest_ground_01', 'spruces', 'rock_pitted_mossy', 'rock_pitted_mossy_n', 'lichen_rock',
]

// The painters cut pieces out of these. The graphics card never needs them.
export const cutouts = ['school', 'spruces']
// The width and height of each photograph that is laid over walls, so that the
// walls can go up while it is still on its way.
export const sizes = {
  town: [960, 586], station: [960, 720], train: [960, 720], courtwork: [3072, 3840], schoolwork: [3072, 3840],
  terraces: [3072, 2880], endwall: [1200, 980], eastwork: [4096, 3072], pioner10: [1500, 1000],
  pioner12: [1500, 1000], pioner14: [1500, 1000], pioner13: [1500, 1000], pioner3: [1500, 1000],
  brickwork: [3072, 2880],
}
// The page's own painters draw with these, so they have to be there first.
export const paints = ['concrete_wall_004', 'concrete_moss', 'town']
// Photographs of houses and trains, laid over the walls as they are.
export const photographs = Object.keys(sizes)

export function texturePath(name, packed = import.meta.env?.PROD) {
  const path = name === 'ground' ? 'geo/ground' : 'textures/' + name
  if (packed && name !== 'pioner13') return path + '.webp'
  return path + (name === 'spruces' || name === 'foliage' ? '.png' : '.jpg')
}

// The grid is one channel of signed centimetres. Tree records are triples
// of unsigned words. Addition modulo 65536 restores both exactly.
export const channels = { height: 1, trees: 3 }

export function restoreGrid(bytes, stride) {
  const length = bytes.length / 2
  if (!Number.isInteger(length / stride)) throw new Error('Incomplete terrain data')
  const result = new Uint16Array(length)
  for (let i = 0, k = 0; i < stride; i++) {
    let previous = 0
    for (let j = i; j < length; j += stride, k++) {
      previous = (previous + bytes[k] + (bytes[k + length] << 8)) & 65535
      result[j] = previous
    }
  }
  return result.buffer
}
