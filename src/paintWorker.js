import { driveMask } from './driveMask.js'
import { everestPrint } from './everestPrint.js'
import { fabrics } from './flatFabrics.js'
import { textiles } from './flatTextiles.js'
import { wetPatterns } from './flatTiles.js'
import { floorShade } from './flatShade.js'
import { granite, planterPaint } from './fountainPaint.js'
import { gastronomPrint } from './gastronomPrint.js'
import { grocerFloorPrint, grocerPrint } from './grocerPrint.js'
import { hallFloor } from './hallFloor.js'
import { groceryPrint } from './marketPrint.js'
import { milkaPrint, sandMap } from './milkaPrint.js'
import { pharmacyPrint } from './pharmacyPrint.js'
import { stairPaint } from './stairPaint.js'
import { stopArtwork } from './stopArtwork.js'
import { wallPaint } from './substationWall.js'
import { tiledFloor } from './sunPrint.js'
import { brownPaint, marksPaint, mosaicPaint, panesPaint, plinthPaint } from './tiledPaint.js'
import { frontPrint, volcanoPrint } from './volcanoPrint.js'
import { yardShadows } from './yardShadows.js'

// Every painter that is marked with `away` from sheet.js, by the same name.
export const painters = {
  fabrics, textiles, wetPatterns,
  brownPaint, marksPaint, mosaicPaint, panesPaint, plinthPaint,
  driveMask, everestPrint, floorShade, frontPrint, gastronomPrint, granite, grocerFloorPrint,
  groceryPrint, grocerPrint, hallFloor, milkaPrint, pharmacyPrint, planterPaint, sandMap,
  stairPaint, stopArtwork, tiledFloor, volcanoPrint, wallPaint, yardShadows,
}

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
  g.getImageData(0, 0, 1, 1)
}

async function picture(name, args) {
  let canvas
  // The painter runs just as it does on the page. Draw only the sheet asked for.
  painters[name]((width, height, draw, options) => {
    if (options?.away?.[0] === name) {
      canvas = new OffscreenCanvas(width, height)
      const strokes = draw(canvas.getContext('2d', { willReadFrequently: true }), width, height)
      if (strokes?.next) for (const _ of strokes);
    }
    return {}
  }, ...args)
  return createImageBitmap(canvas, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
}

async function work({ data: [id, name, args] }) {
  try {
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
