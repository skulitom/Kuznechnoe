import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { merge, part } from './foodParts.js'

// The flap and front pocket share one piece of canvas. Its left 368 mm
// face outwards. The plain strip on the right dresses the sides and straps.
function canvas() {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 512
  const g = sheet.getContext('2d')
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 512, 512)
  g.fillStyle = '#416160'
  g.fillRect(0, 0, 368, 210)
  g.fillStyle = '#304949'
  g.fillRect(0, 210, 368, 302)
  // Two rows of stitching inside the piping.
  function seam(x, y, w, h, r) {
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.lineWidth = 6
    g.strokeStyle = '#192e30'
    g.stroke()
    g.setLineDash([4, 3])
    g.lineWidth = 1.6
    g.strokeStyle = '#e8c292'
    g.stroke()
    g.setLineDash([])
  }
  seam(18, 30, 332, 148, 31)
  seam(62, 306, 244, 135, 26)
  seam(72, 315, 224, 116, 20)
  // The orange diamond trail patch, with a snowy pass and a setting sun.
  g.save()
  g.translate(184, 105)
  g.rotate(Math.PI / 4)
  g.fillStyle = '#d27438'
  g.fillRect(-35, -35, 70, 70)
  seam(-35, -35, 70, 70, 3)
  g.restore()
  g.fillStyle = '#ffe8b7'
  g.beginPath()
  g.arc(196, 91, 7, 0, 2 * Math.PI)
  g.fill()
  for (const [x, y, h] of [[178, 87, 32], [199, 98, 21]]) {
    g.beginPath()
    g.moveTo(x - h * .72, y + h)
    g.lineTo(x, y)
    g.lineTo(x + h * .72, y + h)
    g.lineTo(x + 1, y + h * .47)
    g.lineTo(x - 4, y + h)
    g.fill()
  }
  // A faded nap and the warp and weft of the canvas.
  for (let i = 0; i < 512; i += 3) {
    g.fillStyle = i % 2 ? '#151c1920' : '#decba114'
    g.fillRect(i, 0, 1, 512)
    g.fillRect(0, i, 512, 1)
  }
  g.fillStyle = '#fff'
  g.fillRect(476, 0, 36, 36)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// All measurements here are in millimetres in the wearer's chest frame.
const wool = 0x416262, dark = 0x243a3d, leather = 0x874a2c, web = 0xb8996c, brass = 0xd4aa66
function shape(worn) {
  const list = []
  function add(geo, color, front = false) {
    const g = part(geo, color), { position: p, uv, normal } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      if (front) uv.setXY(i, (184 + x) / 512, (y - 88) / 512)
      else if (color === brass) uv.setXY(i, .96, .97)
      else uv.setXY(i, .82 + .00025 * (Math.abs(normal.getX(i)) > .7 ? z - 180 : x), .94 - y / 650)
    }
    list.push(g)
  }
  function pad(color, x, y, z, w, h, d, r, front) {
    const g = r ? new RoundedBoxGeometry(w, h, d, r > 24 ? 2 : 1, r) : new T.BoxGeometry(w, h, d)
    add(g.translate(x, y, z), color, front)
  }
  function cord(color, points, r, n, wide = 1, x = 0) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, n, r, 6).scale(wide, 1, 1).translate(x, 0, 0), color)
  }

  pad(wool, 0, 350, 197, 344, 456, 203, 65)
  pad(dark, 0, 154, 198, 344, 93, 206, 43)
  pad(0x33494a, 0, 488, 222, 354, 168, 166, 45)
  pad(0xffffff, 0, 493, 250, 348, 167, 142, 36, true)
  cord(dark, [[-41, 547, 155], [-32, 591, 164], [0, 599, 165], [32, 591, 164], [41, 547, 155]], 8, 12)
  // Bellows pocket with a brass zip and leather pull.
  pad(0xffffff, 0, 226, 289, 266, 156, 92, 33, true)
  pad(dark, 0, 258, 335, 215, 12, 4, 2)
  pad(web, 0, 258, 337, 205, 3, 2)
  pad(brass, 83, 257, 339, 14, 11, 6, 2)
  pad(leather, 83, 239, 340, 9, 32, 4, 2)
  for (const s of [-1, 1]) {
    // Canvas side pockets, with folded tops and a reinforcing band.
    pad(0x3b5857, 159 * s, 263, 203, 70, 197, 132, 32)
    pad(dark, 159 * s, 337, 203, 74, 22, 133, 11)
    pad(wool, 159 * s, 361, 203, 76, 42, 139, 21)
    const x = 99 * s
    // Flat webbing follows the top of the flap and bends into the buckle.
    cord(web, [[0, 558, 161], [0, 576, 215], [0, 576, 283], [0, 558, 316], [0, 515, 325],
      [0, 439, 325], [0, 392, 311], [0, 366, 308]], 6, 16, 2.8, x)
    pad(leather, x, 354, 301, 30, 112, 15, 6)
    pad(leather, x, 352, 312, 24, 75, 6, 3)
    for (const edge of [-1, 1]) {
      pad(brass, x + edge * 19, 375, 316, 5, 35, 7, 2)
      pad(brass, x, 375 + edge * 16, 316, 40, 5, 7, 2)
    }
    pad(brass, x, 383, 319, 4, 20, 5)
    pad(dark, x, 347, 316, 32, 10, 6)
    for (const y of [326, 367, 397]) add(new T.CylinderGeometry(3, 3, 4, 8).rotateX(Math.PI / 2).translate(x, y, y === 397 ? 319 : 315), y === 367 ? dark : brass)

    if (worn) {
      // Over the shoulder, down the front of the coat and under the arm.
      const path = [[100, 530, 120], [108, 572, 20], [118, 515, -94], [125, 430, -118], [132, 330, -124],
        [150, 235, -114], [193, 160, -66], [213, 145, 30], [170, 160, 130], [135, 163, 174]]
      cord(dark, path.map(([x, y, z]) => [s * x, y, z]), 16.5, 22)
      pad(brass, s * 130, 360, -139, 40, 22, 10, 4)
      pad(wool, s * 130, 360, -145, 29, 11, 4)
    } else pad(dark, x, 370, 88, 50, 370, 30, 12)
  }
  return mergeVertices(merge(list).scale(.001, .001, .001))
}

let material, wornShape, looseShape
export function packModel(worn) {
  material ??= new T.MeshLambertMaterial({ map: canvas(), vertexColors: true, userData: { held: true, unpainted: true } })
  const mesh = new T.Mesh(worn ? wornShape ??= shape(true) : looseShape ??= shape(false), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
