import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { sledHigh, sledLong, sledWide } from './sledPlan.js'

// Bright pine slats on a frame of bent, enamelled steel. Nose to -Z.
const slats = [0xb84635, 0xdda737, 0x48865b, 0xb44035], blue = 0x396797
const across = sledWide / 4, board = across - .013, length = sledLong - .13
export const cordColor = 0xb9a27c
export const knots = [-1, 1].map(s => new T.Vector3(s * .115, .2, -.455))

// Four separate boards, a strip of chipped enamel and the lay of the rope.
// Leave the far right white for parts coloured entirely by their vertices.
function finish() {
  if (typeof document === 'undefined') return null
  const sheet = document.createElement('canvas'), g = sheet.getContext('2d')
  sheet.width = 512
  sheet.height = 768
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 512, 768)
  let seed = 419
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function stroke(x, y, dx, dy, width, ink, bend = 0) {
    g.lineWidth = width
    g.strokeStyle = ink
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(x + dx / 2 + bend, y + dy / 2, x + dx, y + dy)
    g.stroke()
  }
  slats.forEach((color, i) => {
    g.save()
    g.translate(80 * i, 0)
    g.beginPath()
    g.rect(0, 0, 80, 768)
    g.clip()
    g.fillStyle = '#' + color.toString(16)
    g.fillRect(0, 0, 80, 768)
    // The paint has thinned at the rounded edges and flaked off in splinters.
    for (const x of [4, 76]) {
      stroke(x, 0, 0, 768, 6, '#ffe1ad57')
      for (let k = 0; k < 70; k++) {
        const y = rand() * 768, h = 3 + rand() ** 3 * 59, w = rand() ** 2 * 7
        stroke(x, y, 0, h, w + 1, '#64321c8a')
        stroke(x, y, 0, h - 1, w, '#d6ab73', rand() * 5 - 2.5)
      }
    }
    for (const y of [4, 764]) for (let k = 0; k < 60; k++) {
      stroke(rand() * 80, y, 0, (y < 384 ? 1 : -1) * rand() ** 3 * 14, 1 + 3 * rand(), '#deb47dbe')
    }
    const x = 20 + rand() * 40, y = 120 + rand() * 528
    for (let k = 1; k < 6; k++) {
      g.beginPath()
      g.ellipse(x, y, k * 1.4, k * k * 2.6, .02, 0, Math.PI * 2)
      g.lineWidth = k === 1 ? 2 : .9
      g.strokeStyle = '#52291655'
      g.stroke()
    }
    for (let k = 0; k < 340; k++) {
      stroke(rand() * 80, rand() * 850 - 82, rand() * 3 - 1.5, 10 + 195 * rand() ** 2, .5 + 1.5 * rand(),
        k % 2 ? '#55291335' : '#ffe6ac2d', 7 * rand() - 3.5)
    }
    for (let k = 0; k < 42; k++) {
      stroke(rand() * 80, rand() * 768, rand() * 18 - 9, 2 + 30 * rand() ** 3, .5 + rand(), '#ffd291a3')
    }
    g.restore()
  })
  g.fillStyle = '#' + blue.toString(16)
  g.fillRect(320, 0, 80, 768)
  for (let i = 0; i < 290; i++) {
    const x = 325 + 70 * rand(), y = 768 * rand(), h = 1 + rand() ** 4 * 17
    stroke(x, y, 1, h, 2.5, '#31353793')
    stroke(x, y, 1, h, 1.3, i % 5 ? '#afbbc0bc' : '#98543a')
  }
  g.fillStyle = '#' + cordColor.toString(16)
  g.fillRect(400, 0, 64, 768)
  for (let y = -48; y < 768; y += 10) {
    stroke(400, y, 64, 40, 3.2, '#70482a')
    stroke(400, y + 4, 64, 40, 2, '#efd8ac')
    stroke(400, y + 7, 64, 40, .8, '#8d6e48')
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

let material
function paint(g, color, strip, span = 760) {
  material ??= new T.MeshPhongMaterial({ map: finish(), vertexColors: true, specular: 0x242321, shininess: 24, userData: { late: true, unpainted: true } })
  const { position, uv } = g.attributes, colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const tint = new T.Color(material.map && strip != null ? 0xffffff : color)
  for (let i = 0; i < position.count; i++) {
    colors.setXYZ(i, tint.r, tint.g, tint.b)
    if (strip == null) uv.setXY(i, .96, .5)
    else if (strip < 320) {
      // Fold the grain back down the painted sides, keeping the wear on the top lip.
      const depth = Math.max(0, .005 - position.getY(i))
      const x = position.getX(i) * (1 - 2 * depth / board), z = position.getZ(i) * (1 - 2 * depth / length)
      uv.setXY(i, (strip + 40 + 72 * x / board) / 512, .5 - 760 * z / length / 768)
    } else uv.setXY(i, (strip + 8 + (strip === 400 ? 48 : 64) * uv.getY(i)) / 512, (4 + span * uv.getX(i)) / 768)
  }
  return g.setAttribute('color', colors)
}

function tube(points, bends, radius, rope = false) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, rope ? 'catmullrom' : 'centripetal', .4)
  const g = new T.TubeGeometry(path, bends, radius, rope ? 6 : 8)
  return rope ? paint(g, cordColor, 400, Math.min(760, path.getLength() * 1000)) : paint(g, blue, 320)
}

function shoe(x) {
  // The flat steel strip follows the first part of the bend up the nose.
  const g = new T.BoxGeometry(.022, .012, .15, 1, 1, 5).translate(x, .006, -.325)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) > -.27) p.setZ(i, sledLong / 2 - .02)
    else p.setY(i, p.getY(i) + 2.6 * Math.max(0, -.29 - p.getZ(i)) ** 2)
  }
  g.computeVertexNormals()
  return paint(g, 0x889298)
}

function frame() {
  const w = sledWide / 2 - .02, end = sledLong / 2, parts = [], hoops = [-.19, .27]
  for (const s of [-1, 1]) {
    const x = s * w
    parts.push(shoe(x), tube([[x, .022, end - .024], [x, .022, .2], [x, .022, -.24], [x, .022, -.285],
      [x, .026, -.337], [x, .046, -.392], [x, .082, -.432], [x, .126, -.45], [x, .168, -.449],
      [x, .206, -.424], [x, .225, -.386], [x, .225, -.326], [x, .225, -.277]], 40, .011))
    // Pressed end plugs and welded collars where the uprights meet the rails.
    for (const z of [end - .023, -.277]) {
      parts.push(paint(new T.CylinderGeometry(.0115, .0115, .006, 10).rotateX(Math.PI / 2).translate(x, z > 0 ? .022 : .225, z), 0x434949))
    }
    for (const z of hoops) {
      parts.push(paint(new T.CylinderGeometry(.0115, .0125, .016, 8).rotateX(-.24).translate(x, .035, z + .047), 0x345474))
    }
  }
  for (const z of hoops) {
    parts.push(tube([[-w, .022, z + .05], [-w, .18, z + .01], [-.144, .212, z], [-.12, .225, z],
      [-.09, .225, z], [.09, .225, z], [.12, .225, z], [.144, .212, z], [w, .18, z + .01], [w, .022, z + .05]], 28, .0095))
  }
  parts.push(tube([[-w, .2, -.432], [-.115, .2, -.455], [0, .2, -.462], [.115, .2, -.455], [w, .2, -.432]], 16, .008))
  for (const { x, y, z } of knots) {
    for (const off of [-.004, .004]) {
      parts.push(paint(new T.TorusGeometry(.011, .0042, 5, 12).rotateY(Math.PI / 2).translate(x + off, y, z), cordColor, 400, 70))
    }
  }
  slats.forEach((color, i) => {
    const x = (i - 1.5) * across
    const plank = new RoundedBoxGeometry(board, .017, length, 1, .0035)
    parts.push(mergeVertices(paint(plank, color, 80 * i)).translate(x, sledHigh - .0085, .035))
    for (const z of hoops) {
      // Dished washers, slotted heads and the nuts below the seat.
      parts.push(paint(new T.CylinderGeometry(.008, .0085, .0007, 10).translate(x, sledHigh + .0002, z), 0x4c4940))
      parts.push(paint(new T.CylinderGeometry(.0047, .006, .0016, 10).translate(x, sledHigh + .001, z), 0xa6a595))
      parts.push(paint(new T.PlaneGeometry(.008, .0015).rotateX(-Math.PI / 2).rotateY(i * 2.4 + z * 4).translate(x, sledHigh + .002, z), 0x292722))
      parts.push(paint(new T.CylinderGeometry(.006, .006, .007, 6).translate(x, .214, z), 0x686763))
    }
  })
  return mergeGeometries(parts)
}

let whole
export function sledModel() {
  if (!whole) {
    whole = frame()
    whole.computeBoundingSphere()
    whole.computeBoundingBox()
  }
  return new T.Mesh(whole, material)
}

// The loop in the fist and the cord leading back to the sled.
let loop
export function cordModel() {
  if (!loop) {
    const parts = [
      tube([[0, .035, 0], [.012, .075, -.012], [.004, .1, -.03], [-.016, .08, -.026], [-.008, .035, -.004]], 24, .0052, true),
      tube([[0, .04, 0], [0, 0, 0], [0, -.05, .004], [.006, -.13, .05], [.012, -.22, .16], [.02, -.32, .34], [.03, -.42, .6]], 24, .0052, true),
    ]
    // Waxed thread binds the cut end back onto the standing part.
    for (let i = 0; i < 4; i++) {
      parts.push(paint(new T.TorusGeometry(.008, .0015, 5, 12).rotateX(Math.PI / 2).scale(1.36, 1, .82)
        .translate(-.004, .034 + i * .0027, -.003), i % 2 ? 0x87392a : 0xa34a32))
    }
    loop = mergeGeometries(parts)
  }
  return new T.Mesh(loop, material)
}
