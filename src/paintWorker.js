import './hypot.js'
import { aptekaFloor, aptekaPrint, aptekaSigns } from './aptekaPrint.js'
import { barkMarks } from './barkMarks.js'
import { bendKerbPaint } from './bendRoad.js'
import { branchPaint } from './branchAtlas.js'
import { clothesFloorPrint, clothesPrint, porchPaint } from './clothesPrint.js'
import { dormitoryArt, dormitoryBricks } from './dormitory.js'
import { driveMask } from './driveMask.js'
import { everestPrint } from './everestPrint.js'
import { fabrics } from './flatFabrics.js'
import { slateTile, stationArt, stationBricks, stationConcrete, turfTile } from './fireStation.js'
import { flatPaint } from './flatPaint.js'
import { hospitalArt, hospitalBricks, hospitalRoof } from './hospital.js'
import { fittingsPaint, redBrick, renderFinish, shopGlass } from './photoPaint.js'
import { postFront } from './postOffice.js'
import { restHouseArt, restHouseRoof, silicateBricks } from './restHouse.js'
import { textiles } from './flatTextiles.js'
import { wetPatterns } from './flatTiles.js'
import { floorShade } from './flatShade.js'
import { granite, leafMat, planterPaint } from './fountainPaint.js'
import { gritLayers } from './gritLayers.js'
import { gastronomPrint, terrazzo } from './gastronomPrint.js'
import { grocerFloorPrint, grocerPrint } from './grocerPrint.js'
import { hallFloor, hallNotices } from './hallFloor.js'
import { lampConcrete } from './lampConcrete.js'
import { groceryPrint } from './marketPrint.js'
import { krasnoeFloor, krasnoePrint, krasnoeSigns } from './krasnoePrint.js'
import { printStock } from './marketStock.js'
import { graniteBlocks, milkaFloor, milkaPrint, sandMap } from './milkaPrint.js'
import { pharmacyPrint } from './pharmacyPrint.js'
import { pineRoadPaint } from './pineRoad.js'
import { snowTracks } from './snowTracks.js'
import { stairPaint } from './stairPaint.js'
import { stopArtwork } from './stopArtwork.js'
import { wallPaint } from './substationWall.js'
import { southRoadPaint } from './southRoadPaint.js'
import { barSigns, birchBark, doorPaint, houseFronts, iceTexture, marketSigns, rinkBoards, steelSheets, vergeSand, wagonPaint } from './streetPaint.js'
import { shopPrint, tiledFloor } from './sunPrint.js'
import { sweetShopPrint, sweetShopSigns } from './sweetShopPrint.js'
import { tapePaint } from './tapePaint.js'
import { brownPaint, marksPaint, mosaicPaint, panesPaint, plinthPaint } from './tiledPaint.js'
import { towerWall } from './towerGraffiti.js'
import { towerBoards, towerBricks } from './towerPaint.js'
import { tsentralnayaPaint } from './tsentralnaya.js'
import { umkaFloor } from './umkaPrint.js'
import { coatPaint } from './villageHouses.js'
import { powerPrint, powerSigns } from './powerPrint.js'
import { frontPrint, volcanoPrint } from './volcanoPrint.js'
import { yardPlaster } from './yardPlaster.js'
import { yardShadows } from './yardShadows.js'

// Every painter that is marked with `away` from sheet.js, by the same name.
export const painters = {
  aptekaFloor, aptekaPrint, aptekaSigns, barSigns, bendKerbPaint, birchBark, branchPaint, brownPaint, clothesFloorPrint,
  clothesPrint, coatPaint, doorPaint, dormitoryArt, dormitoryBricks, driveMask, everestPrint, fabrics, fittingsPaint,
  flatPaint, floorShade, frontPrint, gastronomPrint, granite, graniteBlocks, grocerFloorPrint, grocerPrint, groceryPrint, hallFloor,
  hallNotices, hospitalArt, hospitalBricks, hospitalRoof, houseFronts, iceTexture, krasnoeFloor, krasnoePrint,
  krasnoeSigns, lampConcrete, leafMat, marketSigns, marksPaint, milkaFloor, milkaPrint, mosaicPaint, panesPaint,
  pharmacyPrint, pineRoadPaint, planterPaint, plinthPaint, porchPaint, postFront, powerPrint, powerSigns, printStock, redBrick, renderFinish,
  restHouseArt, restHouseRoof, rinkBoards, sandMap, shopGlass, shopPrint, silicateBricks, slateTile, snowTracks,
  southRoadPaint, stairPaint, stationArt, stationBricks, stationConcrete, steelSheets, stopArtwork,
  sweetShopPrint, sweetShopSigns, tapePaint, terrazzo, textiles, tiledFloor, towerBoards, towerBricks, towerWall,
  tsentralnayaPaint, turfTile, umkaFloor, vergeSand, volcanoPrint, wagonPaint, wallPaint, wetPatterns, yardPlaster,
  yardShadows,
}

// These two are worked out as plain numbers instead of drawn.
const numbers = { barkMarks, gritLayers }

// A worker needs the page's help when it first draws, and again for each new
// kind of letter. Do that at the start: soon the page is too busy to answer.
function warmUp() {
  const g = new OffscreenCanvas(64, 64).getContext('2d', { willReadFrequently: true })
  g.filter = 'blur(2px)'
  g.fillRect(8, 8, 9, 9)
  g.filter = 'none'
  for (const family of ['Arial', '"Arial Black"', 'Georgia', '"Courier New"', 'monospace', 'sans-serif'])
    for (const style of ['', 'bold ', 'italic ', 'italic bold ']) {
      g.font = style + '12px ' + family
      g.fillText('Кг Ag 12 ₽№«»–—’•·×°⁰ ←↑→ ŠÜČÝŽýĚé', 0, 20)
    }
  // Marks on the video recorder and its tapes, and their one handwritten label.
  g.font = 'bold 14px Arial'
  g.fillText('★◆◀▶◈ᴴᴱᴬᴰ', 0, 20)
  g.font = 'italic 20px cursive'
  g.fillText('Raks', 0, 20)
  g.getImageData(0, 0, 1, 1)
}

// Open the photographs that came along as files.
async function open(files) {
  const opened = {}
  for (const name in files) opened[name] = { image: await createImageBitmap(files[name]) }
  return opened
}

export async function picture(name, [first, ...rest]) {
  let canvas, upright
  const photos = first?.files && await open(first.files)
  const args = first === undefined ? [] : [photos || first, ...rest]
  // The painter runs just as it does on the page. Draw only the sheet asked for.
  painters[name]((width, height, draw, options) => {
    if (options?.away?.[0] === name) {
      canvas = new OffscreenCanvas(width, height)
      upright = options.upright
      const strokes = draw(canvas.getContext('2d', { willReadFrequently: true }), width, height)
      if (strokes?.next) for (const _ of strokes);
    }
    return {}
  }, ...args)
  for (const name in photos) photos[name].image.close()
  return createImageBitmap(canvas, { imageOrientation: upright ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

async function work({ data: [id, name, args] }) {
  try {
    const worked = numbers[name]?.(...args)
    if (worked) return postMessage([id, worked], [worked.data.buffer])
    const bitmap = await picture(name, args)
    postMessage([id, bitmap], [bitmap])
  } catch (error) {
    // Without a picture the page paints this one itself, instead of waiting.
    console.warn(name, error)
    postMessage([id])
  }
}

if (typeof WorkerGlobalScope !== 'undefined') {
  onmessage = work
  setTimeout(() => {
    warmUp()
    postMessage(['ready'])
  })
}
