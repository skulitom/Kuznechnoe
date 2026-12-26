import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { sampler } from '../src/paving.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'
import { transformerHouses, serviceBooths } from '../src/transformerHouse.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())

test('the three brick booths have supported sills and spouts discharging above the lane', () => {
  const footings = [], spouts = [], vents = []
  class Batch { face() {} finish() {} }
  const frame = (x, y, z, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle)
    const local = (u, h, d) => new Vector3(x + c * u - s * d, y + h, z + s * u + c * d)
    function box(u, h, d, w, height, depth, color) {
      if (color !== 0x84796b) return
      for (const k of [-1, 1]) {
        const v = local(u + k * w / 2, h - height / 2, d + depth / 2)
        assert.ok(v.y < H(v.x, v.z))
      }
      footings.push([w, height])
    }
    return { local, box }
  }
  transformerHouses(town.buildings, {
    frame, H, Batch, surface() {}, garageBatches: { stone: new Batch(), metal: new Batch(), cover() {} },
    apron: { vertices: [], uv: [], colours: [], index: [] },
    rod(a, b, r) { if (r === .052 && b.y < H(b.x, b.z) + 2) spouts.push(b.y - H(b.x, b.z)) },
    solid: { face(pts, colour) { if (colour === 0x788883) vents.push(pts) } },
  })
  assert.equal(footings.length, serviceBooths.size * 3)
  assert.equal(spouts.length, serviceBooths.size * 2)
  assert.ok(spouts.every(h => h > .14 && h < .21))
  assert.equal(vents.length, (serviceBooths.size * 11 + 4) * 7)
  for (const [a, b, c] of vents) assert.ok(c.y > b.y && a.y === b.y && a.distanceTo(b) > .6)
})

test('the two courtyard booths have backed signs, pulls clear of the steel and hoods shedding rain past them', () => {
  const Batch = batchesFor(H)
  for (const id of [147173540, 147173541]) {
    const building = town.buildings.find(([n]) => n === id), ring = building[1]
    const base = Math.max(...ring.map(p => H(...p))) + .16
    const scene = new Scene(), posts = [], props = streetProps(scene, H, posts), solid = new Batch()
    const garageBatches = { stone: new Batch(), metal: new Batch(), cover() {} }
    transformerHouses([building], { ...props, garageBatches, scene, H, Batch, solid, apron: new Batch(), surface() {} })
    assert.equal(posts.length, 2 * 4, 'only the two downpipes catch a walker')
    solid.finish(scene)
    garageBatches.metal.finish(scene)
    props.finish()
    const surfaces = scene.children.filter(o => o.isMesh)
    // Depths of all the faces between the lane and the brick.
    const depths = (side, u, y) => {
      const [x, z] = ring[side], [X, Z] = ring[(side + 1) % 4]
      const { local } = props.frame((x + X) / 2, base, (z + Z) / 2, Math.atan2(Z - z, X - x))
      const eye = local(u, y, 1)
      const ray = new Raycaster(eye, local(u, y, 0).sub(eye).normalize(), 0, 1)
      return ray.intersectObjects(surfaces).map(hit => 1 - hit.distance)
    }
    for (const [side, centre] of [[2, -1.44], [2, 1.44], [3, 0]]) {
      const pair = side === 2
      const [plate, backing, leaf] = depths(side, centre + (pair ? .41 : 0) + .03, 1.47)
      assert.ok(plate > backing && plate - backing < .006 && backing > leaf)
      const [lip] = depths(side, centre, 2.53)
      for (const offset of pair ? [-.15, .15] : [.45]) {
        const [handle, steel] = depths(side, centre + offset, 1.13)
        assert.ok(handle - steel > .07 && lip > handle + .1)
      }
    }
    for (const u of [-1.44, 1.44]) {
      const [blade] = depths(0, u, .74)
      assert.ok(blade > .06 && depths(0, u, .49)[0] > blade)
    }
  }
})
