import * as T from 'three'
import { asset, binary } from './assets.js'
import { picturePlan, pictures } from './pictures.js'
import { cutouts, landscapeTextures, maskPath, paints, photographs, sizes, texturePath, townTextures } from './sceneAssets.js'

// Only the map and the two height grids block the first terrain work. The
// statue and survey are required later. Meadows can grow without July data.
export function landFiles(townData, fetching) {
  const geography = Promise.all([townData, binary('height'), binary('far')].map(fetching))
  const [statue, woodland, july] = [binary('stonemason'), binary('trees'), binary('greens').catch(() => null)].map(fetching)
  // Observe failures now, then report them when the relevant stage awaits the file.
  for (const file of [statue, woodland, july]) file.catch(() => {})
  return { geography, statue, woodland, july }
}

// Give materials their textures immediately. Only the stages that need to
// read pixels wait for them. Everything else can arrive during construction.
export function worldPictures({ software, coarse, memory, fetching }) {
  const { limit, decoded } = picturePlan(software, coarse, memory)
  const images = pictures(limit, fetching)
  const sources = images.batch(), town = images.batch(), geology = images.batch(), land = images.batch()
  const assets = {}
  function texture(name, group) {
    const tex = assets[name] = group.load(asset(texturePath(name)), decoded(name))
    if (townTextures.includes(name) || landscapeTextures.includes(name)) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = 4
    }
    // Set these before the first opportunity to upload, even for a wall
    // that won't be built for several more turns.
    if (sizes[name]) {
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 8
      tex.userData.size = sizes[name]
    }
  }
  for (const name of paints) texture(name, sources)
  assets.geology = geology.load(asset(maskPath('geology')))
  for (const name of [...photographs, ...cutouts, ...townTextures]) if (!assets[name]) texture(name, town)
  for (const name of landscapeTextures) if (!assets[name]) texture(name, land)
  const grass = land.load(asset(texturePath('ground')))
  const coast = land.load(asset(maskPath('shore')))
  const cover = land.load(asset(maskPath('cover')))
  assets.haul = land.load(asset(maskPath('haul')))
  // These masks only use the red channel. Geology needs all three.
  for (const map of [coast, cover, assets.haul]) map.format = T.RedFormat

  // Start the shop labels last. Only a visit beginning in the market has
  // to wait for them. The progress bar counts just the required pictures.
  const paint = sources.ready(), walls = town.ready(), rock = geology.ready(), ground = land.ready()
  const required = [paint, walls, rock, ground]
  const goods = images.batch(Promise.allSettled(required))
  for (const name of ['lemonade', 'korochki']) {
    const photo = assets[name] = goods.load(asset('textures/' + name + '.jpg'), !software && !coarse)
    photo.colorSpace = T.SRGBColorSpace
    photo.anisotropy = 8
  }

  return {
    assets, grass, coast, cover,
    // Even a single painter on a software desktop can wait for each
    // wall photo separately. The page itself needs every source up front.
    async forTown(painting) {
      await paint
      if (!painting?.open) await walls
    },
    async forForest(alone) {
      await rock
      if (alone) await ground
    },
    uploadOne: renderer => images.uploadSome(renderer, [], 1),
    async upload(renderer) {
      await Promise.all(required)
      await images.upload(renderer)
    },
    async stock(renderer) {
      await goods.ready()
      await images.upload(renderer)
    },
  }
}
