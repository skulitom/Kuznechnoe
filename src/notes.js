import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace } from 'three'
import { english } from './language.js'
import { story } from './gameMode.js'
import { wallWriting, wallWords, writtenYet } from './notePlan.js'
import { chalkSnow, copiedChalk, earlierReading } from './observerPlan.js'
import { sketch } from './noteSketch.js'
import { scribble } from './wallScribble.js'

const { ceil, cos, hypot, sin } = Math
const wide = 320, high = 240, across = 4
export const hand = size => `${size}px "Segoe Print", "Bad Script", "Comic Sans MS", Georgia, serif`

function paper(g, id, caption) {
  g.fillStyle = '#f4f3ea'
  g.fillRect(0, 0, wide, high)
  g.lineWidth = 1
  g.strokeStyle = '#9fb8d288'
  g.beginPath()
  for (let k = 9; k < wide; k += 15) { g.moveTo(k, 0); g.lineTo(k, high) }
  for (let k = 11; k < high; k += 15) { g.moveTo(0, k); g.lineTo(wide, k) }
  g.stroke()
  g.font = 'italic ' + hand(30)
  sketch(g, id, caption)
  g.fillStyle = '#d9cf9a9c'
  g.fillRect(wide / 2 - 34, 0, 68, 17)
}

function paint(g, note, i, s) {
  g.save()
  g.translate(i % across * wide, Math.floor(i / across) * high)
  g.beginPath()
  g.rect(0, 0, wide, high)
  g.clip()
  const words = wallWords(note, s)[Number(english)]
  if (note.scribble) {
    g.clearRect(0, 0, wide, high)
    scribble(g, note.id, words, s?.wallChalk, note.id === 'reply' && chalkSnow(s))
  } else paper(g, note.id, words)
  g.restore()
}

// Use the identical strokes and line breaks at reading distance.
export function wallDetail(note, s) {
  const page = document.createElement('canvas')
  page.width = wide * 3
  page.height = high * 3
  const g = page.getContext('2d')
  g.scale(3, 3)
  paint(g, note, 0, s)
  return page
}

// The lower edge of a sheet lifts a little. Writing stays flush with the wall.
function sheet(note, i, down) {
  const position = [], normal = [], uv = [], index = []
  const w = note.scribble ? .42 : .19, h = w * high / wide, tilt = sin(i * 17 + 2) * .046
  const c = cos(note.face), s = sin(note.face)
  // Keep the edge of the paper out of the transparent part of the next cell.
  const inset = note.scribble ? .46 : .498
  for (const [v, curl] of [[1, 0], [-.2, .001], [-1, .009]]) for (const u of [-1, 1]) {
    const out = note.scribble ? 0 : curl
    const a = u * w * cos(tilt) - v * h * sin(tilt), b = u * w * sin(tilt) + v * h * cos(tilt)
    position.push(note.x + a * c + out * s, note.y + b, note.z - a * s + out * c)
    normal.push(s, 0, c)
    uv.push((i % across + .5 + u * inset) / across, 1 - (Math.floor(i / across) + .5 - v * inset) / down)
    if (v < 1 && u > 0) { const n = position.length / 3 - 1; index.push(n - 3, n - 1, n - 2, n - 2, n - 1, n) }
  }
  const geo = new BufferGeometry()
  for (const [name, data, size] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2]]) geo.setAttribute(name, new BufferAttribute(new Float32Array(data), size))
  return geo.setIndex(index)
}

// Written the first time somebody comes near one, a sheet at a time.
export function notesView(scene, still) {
  const pages = story() ? wallWriting : [], down = ceil(pages.length / across)
  const count = pages.findIndex(note => note.id === 'count')
  let canvas, g, map, meshes, written = 0, language, seenReading, seenChalk, seenCopy, snowy
  const inRange = (note, s) => hypot(note.x - s.x, note.z - s.z) < (note.indoors ? 26 : 55) && writtenYet(note, s)
  function write(s) {
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.width = wide * across
      canvas.height = high * down
      g = canvas.getContext('2d')
    }
    paint(g, pages[written], written, s)
    if (++written < pages.length) return
    if (map) return void (map.needsUpdate = true)
    map = Object.assign(new CanvasTexture(canvas), { colorSpace: SRGBColorSpace, anisotropy: 8, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter })
    const ink = { transparent: true, depthWrite: false, alphaTest: .08 }
    const outside = new MeshLambertMaterial({ map }), inside = new MeshBasicMaterial({ map, color: 0xe8e6e0 })
    const chalk = new MeshLambertMaterial({ map, ...ink }), pencil = new MeshBasicMaterial({ map, ...ink })
    // Written after the town is finished, it still needs the light of the hour and the torch.
    for (const m of [outside, chalk]) m.userData.streetObjects = m.userData.late = true
    meshes = pages.map((note, i) => {
      const material = note.scribble ? (note.indoors ? pencil : chalk) : (note.indoors ? inside : outside)
      const mesh = new Mesh(sheet(note, i, down), material)
      mesh.visible = inRange(note, s)
      scene.add(mesh)
      return mesh
    })
  }
  function remaining(s) {
    if (language !== english) {
      language = english
      written = 0
    }
    // The last row is shared by the two walls. Update it in one upload
    // when a drawing changes or dawn brings a reply. Keep the opening
    // preparation and language switches spread over several frames.
    const first = earlierReading(s), copy = copiedChalk(s), snow = chalkSnow(s)
    if (seenReading !== first || seenChalk !== s.wallChalk || seenCopy !== copy || snowy !== snow) {
      seenReading = first
      seenChalk = s.wallChalk
      seenCopy = copy
      snowy = snow
      if (written === pages.length) {
        for (let i = count; i < pages.length; i++) if (pages[i].id !== 'hiss') paint(g, pages[i], i, s)
        map.needsUpdate = true
      } else written = Math.min(written, count)
    }
    return written < pages.length
  }
  function update(s) {
    let near = false
    pages.forEach((note, i) => {
      const seen = inRange(note, s)
      near ||= seen
      if (meshes) meshes[i].visible = seen
    })
    if (s.mode !== 'walk' || !near) return
    do if (remaining(s)) write(s)
    while (still && written < pages.length)
  }
  // All the pages share one texture. Write them a page at a time, but
  // only submit the nearby indoor sheets with the opening room.
  function* prepare(s) {
    const nearby = note => note.indoors && inRange(note, s)
    if (s.mode !== 'walk' || !pages.some(nearby)) return []
    while (remaining(s)) {
      write(s)
      if (written < pages.length) yield
    }
    return meshes.filter((_, i) => nearby(pages[i]))
  }
  return Object.assign(update, { prepare })
}
