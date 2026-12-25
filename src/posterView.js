import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { hiders } from './hiders.js'
import { english, tr } from './language.js'
import { layOut } from './notePlan.js'
import { hand } from './notes.js'
import { catPortrait } from './phoneArt.js'
import { posters } from './posterPlan.js'

const { ceil, cos, floor, hypot, sin } = Math
const wide = 340, high = 480, across = 5, down = ceil(posters.length / across), strips = 7, tear = 76
// The same crooked hand every time.
const chance = n => { const v = sin(n * 91.7 + 5.1) * 43758.5453; return v - floor(v) }
const inks = ['#27356f', '#3a2b2b', '#7a2320', '#24503f']

// A coloured drawing of the cat, the name, what the owner knows, and strips to tear off.
function paint(g, poster, i, portrait, found) {
  const ink = inks[i % inks.length], middle = wide / 2
  g.save()
  g.beginPath()
  g.rect(i % across * wide, floor(i / across) * high, wide, high)
  g.clip()
  g.translate(i % across * wide, floor(i / across) * high)
  g.clearRect(0, 0, wide, high)
  g.fillStyle = ['#f6f4ea', '#f8f2de', '#fdf6c9'][i % 3]
  g.fillRect(0, 0, wide, high - tear)
  g.strokeStyle = '#9fb8d255'
  g.lineWidth = 1
  g.beginPath()
  if (i % 3 === 0) for (let k = 12; k < wide; k += 16) { g.moveTo(k, 0); g.lineTo(k, high - tear); g.moveTo(0, k); g.lineTo(wide, k) }
  g.stroke()
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  // A line of writing, never quite level, and no wider than the sheet.
  const write = (text, size, y, colour, bold = '') => {
    g.save()
    g.translate(middle, y)
    g.rotate((chance(i * 5 + y) - .5) * .045)
    do g.font = bold + hand(size--)
    while (g.measureText(text).width > wide - 34)
    g.fillStyle = colour
    g.fillText(text, 0, 0)
    g.restore()
  }
  write(tr(...poster.title).toUpperCase(), 40, 38, '#b22d23', 'bold ')
  g.save()
  g.translate(middle, 132)
  g.rotate((chance(i + 3) - .5) * .12)
  // A white cat needs an outline on white paper.
  g.shadowColor = '#3a2b2b'
  g.shadowBlur = 4
  g.drawImage(portrait, -80, -70, 160, 140)
  g.shadowColor = 'transparent'
  // Strokes of the crayon.
  g.globalCompositeOperation = 'soft-light'
  g.strokeStyle = '#ffffffb0'
  g.lineWidth = 2
  g.beginPath()
  for (let k = -110; k < 100; k += 7) { g.moveTo(k, 72); g.lineTo(k + 42 + 8 * chance(k), -72) }
  g.stroke()
  g.restore()
  write(tr(...poster.called), 38, 226, ink, 'bold ')
  const measure = (text, size) => { g.font = hand(size); return g.measureText(text).width }
  const { size, lines } = layOut(poster.words[Number(english)], wide - 44, 136, measure), step = Math.min(size * 1.3, 142 / lines.length)
  lines.forEach((line, n) => write(line, Math.min(size, 27), 324 + (n - (lines.length - 1) / 2) * step, ink))
  // Some strips are gone already. Where they were, the wall shows.
  for (let k = 0; k < strips; k++) {
    if (chance(i * 11 + k) < .3) continue
    g.save()
    g.translate(k * wide / strips, high - tear)
    g.fillStyle = ['#efede2', '#f1ebd6', '#f7efbf'][i % 3]
    g.fillRect(1, -1, wide / strips - 2, tear - 3 * chance(i + k))
    g.translate(wide / strips / 2, tear / 2)
    g.rotate(-Math.PI / 2)
    g.font = hand(15)
    g.fillStyle = ink
    g.fillText(tr(...poster.called), 0, 1)
    g.restore()
  }
  g.fillStyle = '#d9cf9ab0'
  g.fillRect(middle - 40, 0, 80, 15)
  if (found) {
    g.translate(middle, 325)
    g.rotate(-.2)
    g.strokeStyle = g.fillStyle = '#d0342be0'
    g.lineWidth = 6
    g.font = 'bold ' + hand(52)
    const room = g.measureText(tr(...poster.found)).width / 2 + 16
    g.strokeRect(-room, -40, 2 * room, 78)
    g.fillText(tr(...poster.found), 0, 2)
  }
  g.restore()
}

// Taped at the top, so the strips lift from the wall.
function sheet(poster, i) {
  const position = [], normal = [], uv = [], index = [], w = .15, h = w * high / wide, tilt = (chance(i + 40) - .5) * .09, [c, s] = [cos(poster.face), sin(poster.face)]
  for (const [k, v, out] of [[0, 1, 0], [1, -.6, .002], [2, -1, .012]]) for (const u of [-1, 1]) {
    const a = u * w * cos(tilt) - v * h * sin(tilt), b = u * w * sin(tilt) + v * h * cos(tilt)
    position.push(poster.x + a * c + out * s, poster.y + b, poster.z - a * s + out * c)
    normal.push(s, 0, c)
    uv.push((i % across + (u + 1) / 2) / across, 1 - (floor(i / across) + (1 - v) / 2) / down)
    if (k && u > 0) { const n = position.length / 3 - 1; index.push(n - 3, n - 1, n - 2, n - 2, n - 1, n) }
  }
  const geo = new BufferGeometry()
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
  return geo.setIndex(index)
}

// Drawn the first time somebody comes near one, a poster at a time, and again when a cat is found.
export function postersView(scene, still) {
  const cats = posters.map(p => hiders.find(c => c.name === p.name)), drawn = posters.map(() => null)
  let portraits, g, map, meshes
  function open() {
    portraits = cats.map(({ coat }) => {
      const image = new Image()
      image.src = 'data:image/svg+xml,' + encodeURIComponent(catPortrait(coat).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="52" height="46"', 'width="320" height="280"'))
      return image
    })
    const canvas = Object.assign(document.createElement('canvas'), { width: wide * across, height: high * down })
    g = canvas.getContext('2d')
  }
  function show() {
    map = Object.assign(new CanvasTexture(g.canvas), { colorSpace: SRGBColorSpace, anisotropy: 8, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    const outside = new MeshLambertMaterial({ map, alphaTest: .5 }), inside = new MeshBasicMaterial({ map, alphaTest: .5, color: 0xe8e6e0 })
    // Put up after the town is finished, they still need the light of the hour and the torch.
    outside.userData.streetObjects = outside.userData.late = true
    meshes = posters.map((poster, i) => {
      const mesh = new Mesh(sheet(poster, i), poster.indoors ? inside : outside)
      scene.add(mesh)
      return mesh
    })
  }
  return function update({ x, z, mode, petted }) {
    let near = false
    posters.forEach((poster, i) => {
      const seen = hypot(poster.x - x, poster.z - z) < (poster.indoors ? 26 : 55)
      near ||= seen
      if (meshes) meshes[i].visible = seen
    })
    if (mode !== 'walk' || !near) return
    if (!g) open()
    if (!portraits.every(image => image.complete)) return
    for (let i = 0; i < posters.length; i++) {
      const found = !!petted?.has(posters[i].name), look = `${english} ${found}`
      if (drawn[i] === look) continue
      drawn[i] = look
      paint(g, posters[i], i, portraits[i], found)
      if (map) map.needsUpdate = true
      if (!still) break
    }
    if (!map && drawn.every(Boolean)) show()
  }
}
