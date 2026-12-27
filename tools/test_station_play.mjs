import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { pathTiles } from '../src/pathTiles.js'
import { sampler } from '../src/paving.js'
import { swingSeats } from '../src/playgroundPlan.js'
import { playYard } from '../src/stationGardens.js'
import { playground } from '../src/stationPlots.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'
import { readHeights } from './townData.mjs'

const H = sampler(readHeights()), Batch = batchesFor(H)
const scene = new Scene(), posts = [], props = streetProps(scene, H, posts)
const finish = props.beginBatch(), solid = new Batch(), walks = pathTiles()
for (let i = 0; i < playYard.length; i += 3)
  playground({ ...props, H, solid, walks }, playYard[i], playYard[i + 1], playYard[i + 2])
finish()
solid.finish(scene)

function below(site, u, h, v, reach) {
  const [x, z] = site.point(u, v)
  const ray = new Raycaster(new Vector3(x, H(...site.xz) + h, z), new Vector3(0, -1, 0), 0, reach)
  return ray.intersectObject(scene)[0]?.distance
}

test('swing slats meet the walk surface and the hangers leave both approaches open', () => {
  for (const site of [playYard[1], playYard[4]]) {
    for (const seat of swingSeats) {
      for (const v of [-.11, 0, .11]) {
        const distance = below(site, seat, 2, v, 2)
        assert.ok(Math.abs(2 - distance - .5075) < .001)
      }
      for (const v of [-.35, .35]) assert.equal(below(site, seat, 2, v, 2), undefined)
    }
    assert.equal(below(site, 0, 2, 0, 2), undefined)
  }
})

test('both baskets have a continuous rim and a clear path through the net', () => {
  for (const site of [playYard[2], playYard[5]]) {
    for (let i = 0; i < 40; i++) {
      const a = i * Math.PI / 20
      const drop = r => below(site, r * Math.sin(a), 3, .434 + r * Math.cos(a), .8)
      assert.ok(Math.abs(drop(.216) - .307) < .003)
      assert.equal(drop(.11), undefined)
    }
  }
  // The braces and swing fixtures must not register as new street poles.
  assert.equal(posts.length, 2 * 4)
})

test('the steel slides meet the deck and keep the worn lane above the crossbar', () => {
  for (const site of [playYard[0], playYard[3]]) {
    for (const [u, y] of [[-1.08, 1.3175], [-.76, 1.32], [.325, .8], [1.27, .31576], [1.87, .22056]])
      assert.ok(Math.abs(2 - below(site, u, 2, 0, 2) - y) < .001)
  }
})

test('only the worn ground under each swing stays clear of tufts on the page and in the worker', () => {
  for (const paths of [walks, pathTiles(undefined, walks.ways)]) {
    for (const site of [playYard[1], playYard[4]]) {
      const grass = []
      for (const seat of swingSeats) for (const v of [-.81, 0, .81]) {
        const [x, z] = site.point(seat, v)
        assert.equal(paths.pathSurface(x, z), 'earth')
        grass.push(x, 0, z, .25)
      }
      const [x, z] = site.point(0, 0)
      grass.push(x, 0, z, .25)
      paths.trim(grass)
      assert.deepEqual(grass, [x, 0, z, .25])
    }
  }
})
