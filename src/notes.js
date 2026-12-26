import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { english } from './language.js'
import { story } from './gameMode.js'
import { layOut, notes, sketches } from './notePlan.js'
import { sketch } from './noteSketch.js'

const { ceil, cos, hypot, sin } = Math
const wide = 320, high = 240, across = 5
export const hand = size => `${size}px "Segoe Print", "Bad Script", "Comic Sans MS", Georgia, serif`
// The same scrap of paper every time.
const chance = n => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }

function paint(g, note, i) {
  const { paper, words } = note, x = i % across * wide, y = Math.floor(i / across) * high, card = paper === 'card'
  g.save()
  g.beginPath()
  g.rect(x, y, wide, high)
  g.clip()
  g.translate(x, y)
  g.fillStyle = { squared: '#f4f3ea', lined: '#f7f1df', plain: '#f3ecd6', card: '#fff3b0' }[paper]
  g.fillRect(0, 0, wide, high)
  g.lineWidth = 1
  g.strokeStyle = '#9fb8d288'
  g.beginPath()
  if (paper === 'squared') for (let k = 9; k < wide; k += 15) { g.moveTo(k, 0); g.lineTo(k, high) }
  if (paper === 'squared' || paper === 'lined') for (let k = 11; k < high; k += paper === 'lined' ? 29 : 15) { g.moveTo(0, k); g.lineTo(wide, k) }
  g.stroke()
  if (paper === 'lined') { g.fillStyle = '#cf6f6a99'; g.fillRect(26, 0, 1.5, high) }
  if (card) { g.strokeStyle = '#c2352b'; g.lineWidth = 7; g.strokeRect(7, 7, wide - 14, high - 14) }
  if (note.sketch) {
    g.font = 'italic ' + hand(30)
    sketch(g, note.id, words[Number(english)])
  } else writeWords(g, i, paper, card, words)
  // A strip of tape, or a pin on the boards.
  g.fillStyle = note.wall === 'board' ? '#b8342c' : '#d9cf9a9c'
  g.beginPath()
  if (note.wall === 'board') g.arc(wide / 2, 13, 7, 0, 7)
  else g.rect(wide / 2 - 34, 0, 68, 17)
  g.fill()
  g.restore()
}

function writeWords(g, i, paper, card, words) {
  const left = paper === 'lined' ? 36 : 20, room = wide - left - 18
  const measure = (text, size) => { g.font = hand(size); return g.measureText(text).width }
  const { size, lines } = layOut(words[Number(english)], room, high - 52, measure), step = Math.min(size * 1.32, (high - 44) / lines.length)
  g.font = hand(size)
  g.textBaseline = 'middle'
  g.fillStyle = card ? '#1f2328' : ['#27356f', '#2b2f3a', '#3b2f78'][i % 3]
  lines.forEach((line, n) => {
    g.save()
    g.translate(left + (card ? (room - g.measureText(line).width) / 2 : 5 * chance(i + n * 7)), high / 2 + 5 + (n - (lines.length - 1) / 2) * step)
    g.rotate((chance(i * 3 + n) - .55) * .045)
    g.fillText(line, 0, 0)
    g.restore()
  })
}

// The lower edge of a sheet lifts a little from the wall.
function sheet(list, down) {
  const position = [], normal = [], uv = [], index = []
  for (const { note, i } of list) {
    const w = note.sketch ? .19 : note.paper === 'card' ? .16 : .15, h = w * high / wide, tilt = (chance(i + 40) - .5) * .11, [c, s] = [cos(note.face), sin(note.face)]
    for (const [k, v, out] of [[0, 1, 0], [1, -.2, .001], [2, -1, .009]]) for (const u of [-1, 1]) {
      const a = u * w * cos(tilt) - v * h * sin(tilt), b = u * w * sin(tilt) + v * h * cos(tilt)
      position.push(note.x + a * c + out * s, note.y + b, note.z - a * s + out * c)
      normal.push(s, 0, c)
      uv.push((i % across + (u + 1) / 2) / across, 1 - (Math.floor(i / across) + (1 - v) / 2) / down)
      if (k && u > 0) { const n = position.length / 3 - 1; index.push(n - 3, n - 1, n - 2, n - 2, n - 1, n) }
    }
  }
  const geo = new BufferGeometry()
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
  return geo.setIndex(index)
}

// Written the first time somebody comes near one, a sheet at a time.
export function notesView(scene, still) {
  const pages = story() ? sketches : notes, down = ceil(pages.length / across)
  const walls = new Map()
  pages.forEach((note, i) => {
    const key = note.wall + Math.round(note.y / 2.4)
    walls.set(key, [...walls.get(key) ?? [], { note, i }])
  })
  const groups = [...walls.values()]
  let canvas, g, map, meshes, written = 0, language
  const inRange = (note, x, z) => hypot(note.x - x, note.z - z) < (note.indoors ? 26 : 55)
  function write(x, z) {
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.width = wide * across
      canvas.height = high * down
      g = canvas.getContext('2d')
    }
    paint(g, pages[written], written)
    if (++written < pages.length) return
    if (map) return void (map.needsUpdate = true)
    map = Object.assign(new CanvasTexture(canvas), { colorSpace: SRGBColorSpace, anisotropy: 8, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    const outside = new MeshLambertMaterial({ map }), inside = new MeshBasicMaterial({ map, color: 0xe8e6e0 })
    // Written after the town is finished, it still needs the light of the hour and the torch.
    outside.userData.streetObjects = outside.userData.late = true
    meshes = groups.map(list => {
      const mesh = new Mesh(sheet(list, down), list[0].note.indoors ? inside : outside)
      mesh.visible = inRange(list[0].note, x, z)
      scene.add(mesh)
      return mesh
    })
  }
  function remaining() {
    if (language !== english) {
      language = english
      written = 0
    }
    return written < pages.length
  }
  function update({ x, z, mode }) {
    let near = false
    groups.forEach(([{ note }], i) => {
      const seen = inRange(note, x, z)
      near ||= seen
      if (meshes) meshes[i].visible = seen
    })
    if (mode !== 'walk' || !near) return
    do if (remaining()) write(x, z)
    while (still && written < pages.length)
  }
  // All the pages share one texture. Write them a page at a time, but
  // only submit the nearby indoor sheets with the opening room.
  function* prepare({ x, z, mode }) {
    const nearby = ([{ note }]) => note.indoors && inRange(note, x, z)
    if (mode !== 'walk' || !groups.some(nearby)) return []
    while (remaining()) {
      write(x, z)
      if (written < pages.length) yield
    }
    return meshes.filter((_, i) => nearby(groups[i]))
  }
  return Object.assign(update, { prepare })
}
