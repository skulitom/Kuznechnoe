import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { hiders } from './hiders.js'
import { english, tr } from './language.js'
import { layOut } from './notePlan.js'
import { hand } from './notes.js'
import { catPortrait } from './phoneArt.js'
import { chance, paper, posters, sheets, spotOn, strips, tear, tornCount } from './posterPlan.js'

const { ceil, cos, floor, hypot, sin } = Math
const [wide, high] = paper, across = 5, down = ceil(posters.length / across)
const join = high - tear, stub = high + 4, stubHeight = 10, stride = stub + stubHeight + 2
const inks = ['#27356f', '#3a2b2b', '#7a2320', '#24503f']
const artwork = poster => posters.findIndex(p => p.name === poster.name)

// A strip with the name on it, written from the bottom up.
export function paintStrip(g, poster, end = 0) {
  const i = artwork(poster)
  g.fillStyle = ['#efede2', '#f1ebd6', '#f7efbf'][i % 3]
  g.fillRect(1, -1, wide / strips - 2, tear - end)
  g.save()
  g.translate(wide / strips / 2, tear / 2)
  g.rotate(-Math.PI / 2)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = hand(15)
  g.fillStyle = inks[i % inks.length]
  g.fillText(tr(...poster.called), 0, 1)
  g.restore()
}
// Keep the ragged ends in a narrow row below the intact artwork. Tearing
// a strip then needs no new painting or texture upload.
function paint(g, poster, i, portrait, found) {
  const ink = inks[i % inks.length], middle = wide / 2
  g.save()
  g.beginPath()
  g.rect(i % across * wide, floor(i / across) * stride, wide, stride)
  g.clip()
  g.translate(i % across * wide, floor(i / across) * stride)
  g.clearRect(0, 0, wide, stride)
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
  for (const k of poster.left) {
    g.save()
    g.translate(k * wide / strips, join)
    paintStrip(g, poster, 3 * chance(i + k))
    g.translate(0, stub - join)
    g.fillStyle = ['#fbfaf4', '#fbf8ec', '#fdf9dc'][i % 3]
    g.beginPath()
    g.moveTo(1, -1)
    for (let n = 0; n <= 6; n++) g.lineTo(1 + n * (wide / strips - 2) / 6, 3 + 6 * chance(i * 7 + k * 3 + n))
    g.lineTo(wide / strips - 1, -1)
    g.fill()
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

// Taped at the top, so the strips lift from the wall. The intact strips
// and ragged ends are in tear order on either side of the poster body.
// Sliding the draw range by one quad trades one strip for its own end.
function sheet(poster, i) {
  const position = [], normal = [], uv = [], index = [], [c, s] = [cos(poster.face), sin(poster.face)]
  const fold = .8 * high
  function quad(left, right, top, bottom, source = top) {
    const n = position.length / 3
    for (const y of [top, bottom]) for (const x of [left, right]) {
      const out = y <= fold ? .002 * y / fold : .002 + .01 * (y - fold) / (high - fold)
      position.push(...spotOn(poster, 2 * x - 1, 1 - 2 * y / high, out))
      normal.push(s, 0, c)
      uv.push((i % across + x) / across, 1 - (floor(i / across) + (source + y - top) / stride) / down)
    }
    index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
  }
  for (const k of poster.left) quad(k / strips, (k + 1) / strips, join, high)
  quad(0, 1, 0, fold)
  quad(0, 1, fold, join)
  const count = index.length
  for (const k of poster.left) quad(k / strips, (k + 1) / strips, join, join + stubHeight, stub)
  const geo = new BufferGeometry()
  geo.setDrawRange(0, count)
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
  return geo.setIndex(index)
}

// Drawn the first time somebody comes near one, a poster at a time, and again when a cat is found.
export function postersView(scene, still) {
  const cats = posters.map(p => hiders.find(c => c.name === p.name)), drawn = posters.map(() => null)
  const copies = posters.map(() => []), missing = posters.map(() => 0)
  let portraits, g, map, meshes
  function open() {
    portraits = cats.map(({ coat }) => {
      const image = new Image()
      image.src = 'data:image/svg+xml,' + encodeURIComponent(catPortrait(coat).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('width="52" height="46"', 'width="320" height="280"'))
      return image
    })
    const canvas = Object.assign(document.createElement('canvas'), { width: wide * across, height: stride * down })
    g = canvas.getContext('2d', { willReadFrequently: true })
  }
  const nearby = (poster, x, z) => hypot(poster.x - x, poster.z - z) < (poster.indoors ? 26 : 55)
  function show(x, z) {
    map = Object.assign(new CanvasTexture(g.canvas), { colorSpace: SRGBColorSpace, anisotropy: 8, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    const outside = new MeshLambertMaterial({ map, alphaTest: .5 }), inside = new MeshBasicMaterial({ map, alphaTest: .5, color: 0xe8e6e0 })
    // Put up after the town is finished, they still need the light of the hour and the torch.
    outside.userData.streetObjects = outside.userData.late = true
    meshes = sheets.map(poster => {
      const i = artwork(poster), geometry = sheet(poster, i)
      geometry.drawRange.start = 6 * missing[i]
      copies[i].push(geometry)
      const mesh = new Mesh(geometry, poster.indoors ? inside : outside)
      // The visibility pass ran before these meshes existed.
      mesh.visible = nearby(poster, x, z)
      scene.add(mesh)
      return mesh
    })
  }
  function paintOne(i, { petted, heard, taken, tishkaReported }) {
    const { name } = posters[i]
    const found = name === 'Tishka' && tishkaReported != null ? tishkaReported : !!petted?.has(name)
    const gone = tornCount(posters[i], !!heard?.has(name), taken?.get(name))
    if (gone !== missing[i]) {
      missing[i] = gone
      for (const geometry of copies[i]) geometry.drawRange.start = 6 * gone
    }
    const look = `${english} ${found}`
    if (drawn[i] === look) return false
    drawn[i] = look
    paint(g, posters[i], i, portraits[i], found)
    if (map) map.needsUpdate = true
    return true
  }
  // Start the portraits while the flat is furnished. If they are late,
  // leave the sheet to the usual walk without delaying the first picture.
  function prepare({ mode, x, z }, state, street = false) {
    if (mode !== 'walk' || !sheets.some(p => p.indoors && nearby(p, x, z))) return
    if (!g) open()
    return finish(x, z, state, street)
  }
  function* finish(x, z, state, street) {
    if (!portraits.every(image => image.complete)) return []
    if (!map) {
      for (let i = 0; i < posters.length; i++) {
        paintOne(i, state)
        yield
      }
      show(x, z)
    }
    const samples = meshes.filter((mesh, i) => sheets[i].indoors && mesh.visible)
    // All exterior papers share one lit material, distinct from the
    // landing's. Warm a single copy without revealing a distant poster.
    const outside = street && meshes.find((_, i) => !sheets[i].indoors)
    if (outside) samples.push(outside)
    return samples
  }
  function update(state) {
    const { x, z, mode } = state
    let near = false
    sheets.forEach((poster, i) => {
      const seen = nearby(poster, x, z)
      near ||= seen
      if (meshes) meshes[i].visible = seen
    })
    if (mode !== 'walk' || !near) return
    if (!g) open()
    if (!portraits.every(image => image.complete)) return
    for (let i = 0; i < posters.length; i++) if (paintOne(i, state) && !still) break
    if (!map && drawn.every(Boolean)) show(x, z)
  }
  return Object.assign(update, { prepare })
}
