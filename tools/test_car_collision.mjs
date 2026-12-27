import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carPlan } from '../src/carPlan.js'
import { shell } from '../src/carShape.js'
import { parked } from '../src/eastLayout.js'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const terrain = sampler(readHeights())
const cars = parked.map(([x, z, a, , type, lift]) => carPlan(x, z, a, type, terrain, lift))

test('parked car landings follow the drawn corners, mirrors, tailgates and spare wheels on each slope', () => {
  const shapes = new Map()
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  for (const { body, point, top, plane } of cars) {
    if (!shapes.has(body)) {
      const { position, index } = shell(body)
      const geo = new T.BufferGeometry().setIndex(index).setAttribute('position', new T.Float32BufferAttribute(position, 3))
      shapes.set(body, new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })))
    }
    const { nose, wide, mirror } = body
    const spots = [[nose - .03, .4], [nose - .17, wide * .82], [mirror, wide + .11],
      [.03 - nose, .4], [.27 - nose, .4], [0, .3]]
    if (body.spare) spots.push([-nose - .06, .08])
    for (const [u, w] of spots) for (const v of [w, -w]) {
      ray.ray.origin.set(u, 5, v)
      const [hit] = ray.intersectObject(shapes.get(body))
      assert.ok(hit)
      assert.ok(Math.abs(top(...point(u, v)) - plane(u, v) - hit.point.y) < .04, [u, v, ...point(u, v)])
    }
  }
  assert.equal(shapes.size, 8)
})

test('a walker can cut the empty corner but comes up against the bumper, mirror and spare tyre', () => {
  const s = {}, player = walker(readTown(), s, true, terrain, terrain)
  const { point, body: { wide, nose, mirror }, sine, cosine } = cars[0]
  const walk = (u, w, a, b) => {
    const [x, z] = point(u, w), [X, Z] = point(a, b)
    Object.assign(s, { x, z, yaw: Math.atan2(x - X, z - Z) })
    player.reset()
    player.step(.84, 0, -1, false)
    return [u + (s.x - x) * cosine + (s.z - z) * sine, w - (s.x - x) * sine + (s.z - z) * cosine]
  }
  assert.ok(!player.start(...point(nose + .25, wide + .28), 0).error)
  const [u, w] = walk(nose + .74, wide - .65, nose - .59, wide + .68)
  assert.ok(u < nose - .6 && w > wide + .7)
  assert.ok(Math.abs(walk(nose + 1.5, 0, 0, 0)[0] - nose - .13) < .02)
  const side = v => walk(v, wide + 1.4, v, 0)[1]
  assert.ok(Math.abs(side(mirror) - side(0) - .155) < .02)
  const jeep = cars.find(c => c.body.spare)
  assert.ok(player.start(...jeep.point(-jeep.body.nose - .5, 0), 0).error)
})
