// Keep original artwork in public/ for the editing tools. Only the built
// scene uses WebP. The product photos and data masks stay in their native formats.
// The town is built with these. The other textures can arrive later.
export const townTextures = [
  'concrete_wall_004', 'foliage', 'concrete_moss',
  'brickwork', 'courtwork', 'eastwork', 'terraces', 'schoolwork', 'endwall',
  'pioner10', 'pioner12', 'pioner14', 'pioner13', 'pioner3',
]
export const landscapeTextures = [
  'grass_ground', 'gravel_road', 'asphalt_02', 'rocky_gravel',
  'forrest_ground_01', 'rock_pitted_mossy', 'rock_pitted_mossy_n', 'lichen_rock',
]

// The painters cut pieces out of these. The graphics card never needs them.
export const cutouts = ['school']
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

// A software renderer can spend most of a first turn decoding and uploading
// a few large walls. On a desktop with room for them, start those alongside
// the terrain. At most 17 MP await upload and 54 MP of walls stay resident.
// Phones and machines with unknown memory keep the on-demand path.
export function picturePlan(software, coarse, memory) {
  if (software) {
    const early = new Set()
    if (!coarse && memory >= 8) {
      let left = 54e6
      for (const name of photographs) {
        const [w, h] = sizes[name], pixels = w * h
        if (pixels < 8e6 || pixels > 17e6 || pixels > left) continue
        early.add(name)
        left -= pixels
      }
    }
    return { limit: early.size ? 17 : 0, decoded: name => early.has(name) }
  }
  return {
    limit: coarse ? 17 : 72,
    decoded: name => !cutouts.includes(name) && !(coarse && (townTextures.includes(name) || photographs.includes(name))),
  }
}

// These have an AVIF that is smaller and still closer to the original than the
// WebP is (tools/pack_pictures.mjs). The build lists those that are up to date.
const avif = import.meta.env?.AVIF ?? []
// These few stay JPEG, with every pixel that a wall shows as it was.
const whole = ['pioner13', 'town', 'station', 'train']
export function texturePath(name, packed = import.meta.env?.PROD, modern = avif) {
  if (packed && pieces[name]) return 'textures/' + name + '-pieces.webp'
  const path = name === 'ground' ? 'geo/ground' : 'textures/' + name
  if (packed && !whole.includes(name)) return path + (modern.includes(name) ? '.avif' : '.webp')
  return path + (name === 'foliage' ? '.png' : '.jpg')
}
// Maps of the land are not photographs. They keep every pixel.
export const masks = ['shore', 'cover', 'haul', 'geology']
export const maskPath = (name, packed = import.meta.env?.PROD) => 'geo/' + name + (packed ? '.webp' : '.png')

// Only these parts of a picture are cut out: left, top, width and height. The
// published site has nothing but the parts, side by side with a gap between them.
export const pieces = {
  school: [
    [624, 149, 53, 62], [722, 132, 50, 65], [805, 122, 54, 63], [629, 263, 51, 57],
    [728, 249, 50, 62], [810, 239, 58, 65], [476, 180, 42, 58], [546, 165, 49, 53],
  ],
}
export const pieceAt = (name, i) => pieces[name].slice(0, i).reduce((x, [, , width]) => x + width + 8, 0)
export function piece(name, i, image) {
  const [x, y, width, height] = pieces[name][i], strip = pieceAt(name, pieces[name].length) - 8
  return image.width === strip ? [pieceAt(name, i), 0, width, height] : [x, y, width, height]
}
