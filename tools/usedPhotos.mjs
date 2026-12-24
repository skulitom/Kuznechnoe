// Which parts of the house photographs are shown. The town is built here once,
// with nobody painting, and every wall and painter tells what it takes.
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { approaches, routePlants } from '../src/okunovka.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { sizes } from '../src/sceneAssets.js'
import { unpainted } from '../src/latePaint.js'

export const cell = 32
const read = name => new Uint8Array(readFileSync(new URL('../public/geo/' + name, import.meta.url))).buffer

// Stands in for the page. A canvas accepts everything and only notes the pictures it gets.
function stage(note) {
  const pixels = new Uint8ClampedArray(4 * 4096 * 4096)
  const own = { data: pixels, drawImage: note, createPattern: note, then: undefined, [Symbol.toPrimitive]: () => 1, [Symbol.iterator]: function* () {} }
  const blank = new Proxy(function () {}, { get: (_, key) => key in own ? own[key] : blank, set: () => true, apply: () => blank, construct: () => blank })
  const canvas = () => ({ nodeName: 'CANVAS', width: 300, height: 150, style: {}, getContext: () => blank })
  const things = { document: { createElement: canvas }, OffscreenCanvas: canvas, Path2D: blank, Image: canvas, matchMedia: () => ({ matches: false }) }
  const before = Object.keys(things).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  for (const key in things) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: things[key] })
  return () => { for (const [key, old] of before) if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key] }
}

// For each photograph the squares of 32 pixels that are used, with `margin` pixels around them.
// Building the town takes a while, so `visit` may look at the finished one too.
export async function usedParts(margin, visit) {
  const used = {}, seen = new Map()
  for (const name in sizes) {
    const [width, height] = sizes[name], wide = Math.ceil(width / cell), high = Math.ceil(height / cell)
    used[name] = { wide, high, cells: new Uint8Array(wide * high) }
  }
  function mark(name, corners) {
    const { wide, high, cells } = used[name], xs = corners.map(p => p[0]), ys = corners.map(p => p[1])
    const least = (v, most) => Math.max(0, Math.min(most - 1, Math.floor(v / cell)))
    for (let y = least(Math.min(...ys) - margin, high); y <= least(Math.max(...ys) + margin, high); y++)
      for (let x = least(Math.min(...xs) - margin, wide); x <= least(Math.max(...xs) + margin, wide); x++)
        if (!cells[y * wide + x] && near(corners, x * cell - margin, y * cell - margin, cell + 2 * margin)) cells[y * wide + x] = 1
  }
  const leave = stage((image, x, y, width, height, ...place) => {
    const name = seen.get(image)
    if (name in sizes) mark(name, place.length === 4 ? [[x, y], [x + width, y], [x + width, y + height], [x, y + height]] : [[0, 0], [sizes[name][0], 0], sizes[name], [0, sizes[name][1]]])
  })
  try {
    const { town } = await import('../src/model.js')
    const data = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))), H = sampler(new Int16Array(read('height.bin')))
    const roads = roadIndex(data.roads), scene = new T.Scene()
    const assets = new Proxy({ stonemason: read('stonemason.bin') }, {
      get(all, name) {
        if (!(name in all) && typeof name === 'string') {
          const [width, height] = sizes[name] ?? [1024, 1024]
          all[name] = new T.Texture({ width, height })
          all[name].userData.size = [width, height]
          seen.set(all[name], name).set(all[name].image, name)
        }
        return all[name]
      },
    })
    const works = approaches(data, H), plants = routePlants(data, H, roads)
    const built = await town(scene, data, H, { value: new T.Vector3() }, assets, roads, works, plants, { value: 0 })
    // Rooms that wait for a visitor are painted here too, while the stand-ins are there.
    for (const strokes of unpainted()) for (const _ of strokes);
    scene.traverse(({ geometry, material }) => {
      for (const { map, emissiveMap } of [material ?? []].flat()) for (const name of new Set([map, emissiveMap].map(m => seen.get(m)))) {
        if (!(name in sizes)) continue
        const { uv } = geometry.attributes, order = geometry.index?.array, [width, height] = sizes[name]
        const corner = i => { const n = order ? order[i] : i; return [uv.getX(n) * width, (1 - uv.getY(n)) * height] }
        for (let i = 0; i < (order?.length ?? uv.count); i += 3) mark(name, [corner(i), corner(i + 1), corner(i + 2)])
      }
    })
    visit?.({ ...built, scene, data, H, works, plants })
  } finally { leave() }
  return used
}

// Does this square touch the shape? Look for a line between them along each side of the shape.
function near(corners, left, top, size) {
  const square = [[left, top], [left + size, top], [left + size, top + size], [left, top + size]]
  return corners.every(([x, y], i) => {
    const [u, v] = corners[(i + 1) % corners.length], nx = v - y, ny = x - u
    const span = points => { const d = points.map(p => (p[0] - x) * nx + (p[1] - y) * ny); return [Math.min(...d), Math.max(...d)] }
    const [a, b] = span(corners), [c, d] = span(square)
    return a === b && c === d || c <= b && d >= a
  })
}
