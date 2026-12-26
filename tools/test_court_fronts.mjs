import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Texture, Vector3 } from 'three'
import { courts } from '../src/courts.js'
import { elevations } from '../src/frontage.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
function facade(id, choose = wall => wall.doors.length) {
  const [, ring] = town.buildings.find(([n]) => n === id)
  const wall = elevations(ring, town.architecture[id].entrances).find(choose)
  const boxes = [], rods = [], landings = [], faces = []
  const scene = new Scene()
  const home = courts(scene, { courtwork: new Texture({ width: 3072, height: 3840 }) },
    (a, b, r) => rods.push([a, b, r]), { add: (...args) => landings.push(args) })
  const eaves = home.heights.get(id)
  assert.ok(home.decorate({
    ...wall, id, L: wall.length, base: 0, eaves, local: (...xyz) => new Vector3(...xyz),
    box: (...args) => boxes.push(args), solid: { face: points => faces.push(points) },
    at: () => 0, image() {}, shadow() {}, terrace() {},
  }))
  const { geometry } = home.finish()
  for (const { array } of Object.values(geometry.attributes)) assert.ok(array.every(Number.isFinite))
  for (const [, , , w, h, d] of boxes) assert.ok(w > 0 && h > 0 && d > 0)
  return { boxes, rods, landings, faces, geometry, wall, eaves }
}

test('the two restored lower windows at Sadovaya 3 line up with the rooms above', () => {
  const { boxes, eaves, geometry } = facade(183583310)
  const { position, roomAspect } = geometry.attributes
  const lights = new Map()
  for (let j = 0; j < position.count; j++) if (roomAspect.getX(j) > 0) {
    const key = Math.round(position.getY(j) / 3)
    if (!lights.has(key)) lights.set(key, [])
    lights.get(key).push(position.getX(j))
  }
  const sills = boxes.filter(([, , , , h, d]) => h < .1 && d === .266)
  assert.equal(sills.length, 12)
  for (const [x, y] of sills) {
    assert.ok(lights.get(Math.round((y + .7) / 3)).some(u => Math.abs(u - x) < .01))
    if (y < 3) assert.ok(sills.some(([u, v]) => v > 4 && Math.abs(u - x) < .09))
  }
  assert.equal(boxes.filter(([, y, , w, , d]) => y > eaves + 1 && w > 1.4 && d > 2).length, 3)
})
