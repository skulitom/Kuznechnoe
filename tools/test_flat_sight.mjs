import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { WebGLRenderLists } from 'three/src/renderers/webgl/WebGLRenderLists.js'
import { cullCells } from '../src/cellMeshes.js'
import { flatDepth, flatStep, openings, rooms, windowSpans } from '../src/flatPlan.js'
import { flatSight } from '../src/flatSight.js'
import { exteriorScenery, ridgeCulling } from '../src/ridgeCulling.js'
import { cullByBox } from '../src/spatialBatches.js'
import { halfWidth, rise, stairBay, stairLights, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'
import { skipStill } from '../src/stillScene.js'

function point(u, d, y = 1.62) {
  const [x, z] = stairPoint(u + halfWidth, -flatDepth - d)
  return new T.Vector3(x, stairBay.sill + flatStep * rise + y, z)
}
const camera = () => new T.PerspectiveCamera(73, 16 / 9, .12, 4300)

function wallBoxes() {
  const scene = new T.Scene(), update = stairwell(scene, () => new T.Texture())
  update(point(4.75, 4.9), { season: 3, timeOfDay: 'night' }, 0)
  return squareBoxes(update.furnish.at.wallBoxes)
}

function squareBoxes(walls) {
  // Keep just the square-on boxes, in the coordinates of the actual model.
  const matrix = new T.Matrix4(), boxes = []
  walls.geometry.computeBoundingBox()
  for (let i = 0; i < walls.count; i++) {
    walls.getMatrixAt(i, matrix)
    if ([1, 2, 4, 6, 8, 9].every(k => !matrix.elements[k])) boxes.push(walls.geometry.boundingBox.clone().applyMatrix4(matrix))
  }
  return boxes
}

test('every rejected direction from a furnished room meets the opaque boxes of the flat', () => {
  const boxes = wallBoxes()
  const lens = camera(), flat = flatSight(), ray = new T.Ray()
  for (const name of Object.keys(rooms)) {
    const [l, a, r, b] = rooms[name], u = (l + r) / 2, d = (a + b) / 2
    assert.ok(flat.update(point(u, d), lens))
    let hidden = 0
    for (let i = 0; i < 180; i++) {
      const x = Math.cos(i * Math.PI / 90), z = Math.sin(i * Math.PI / 90)
      // Start near the edge of the area for which these answers still hold.
      const from = u + .08, depth = d - .08
      const far = point(from + 100 * x, depth + 100 * z)
      if (!flat.hidden(new T.Box3(far, far))) continue
      hidden++
      for (const pitch of [-1, 0, 1]) {
        ray.origin.set(from, 1.62, -depth)
        ray.direction.set(x, pitch, -z).normalize()
        assert.ok(boxes.some(box => ray.intersectsBox(box)), name + ' at ' + i)
      }
    }
    assert.ok(hidden >= 20, name)
  }
})

test('the hall keeps the entrance and every window through both ends of the walk', () => {
  const lens = camera(), flat = flatSight()
  const edges = [[0, -.5], [0, .5], ...Object.values(windowSpans).flatMap(({ from, to }) => [from, to])]
  for (const [u, d] of [[1.58, .1], [2.58, .15], [4.5, .03], [1.7, 1.01]]) {
    lens.position.copy(point(u, d))
    assert.ok(flat.update(lens.position, lens))
    for (const edge of edges) {
      const end = point(...edge)
      lens.lookAt(end)
      lens.updateMatrixWorld()
      assert.ok(!flat.closed(lens))
      const far = lens.position.clone().lerp(end, 150)
      assert.ok(!flat.hidden(new T.Box3(far, far)), 'an open path to ' + edge)
    }
    const plaster = point(u + 100, d)
    assert.ok(flat.hidden(new T.Box3(plaster, plaster)))
    assert.ok(!flat.hidden(new T.Box3(point(u + 1, d), point(u + 1, d))))
  }
})

const onStairs = (u, d, h) => point(u - halfWidth, d - flatDepth, h - flatStep * rise)

test('the stairs keep the courtyard, all nine windows and the open door from the landing', () => {
  const lens = camera(), flat = flatSight()
  lens.position.copy(onStairs(-.7, 5.59, flatStep * rise + 1.61))
  assert.ok(flat.update(lens.position, lens))
  lens.lookAt(onStairs(-halfWidth, 5.59, flatStep * rise + 1.61))
  lens.updateMatrixWorld()
  assert.ok(flat.closed(lens))
  for (const target of [
    point(0, -.5), point(0, .5), onStairs(1.24, .07, 1),
    ...stairLights.flatMap(({ half, low, high }) => [onStairs(-half, .1, low), onStairs(half, .1, high)]),
  ]) {
    lens.lookAt(target)
    lens.updateMatrixWorld()
    assert.ok(!flat.closed(lens))
    const beyond = lens.position.clone().lerp(target, 100)
    assert.ok(!flat.hidden(new T.Box3(beyond, beyond)))
  }
  for (const edge of [onStairs(halfWidth - .1, 4, 3), onStairs(.7, .2, 1), onStairs(0, 5, 15.65)]) {
    flat.update(edge, lens)
    assert.ok(!flat.active)
  }
})

test('only the landing with the flat entrance has a view through that door', () => {
  const lens = camera(), flat = flatSight(), centre = flatStep * rise + 1.62
  for (const y of [1.62, 10.62]) {
    const eye = onStairs(-.7, flatDepth, y), ahead = onStairs(100, flatDepth, y)
    assert.ok(flat.update(eye, lens))
    assert.ok(flat.active)
    assert.ok(flat.hidden(new T.Box3(ahead, ahead)))
    const through = eye.clone().lerp(onStairs(halfWidth, flatDepth, centre), 50)
    assert.ok(!flat.hidden(new T.Box3(through, through)), 'keep the view on a slope through the doorway')
    assert.ok(!flat.hidden(new T.Box3().setFromPoints([ahead, through])), 'the batch can span several storeys')
    assert.ok(!flat.update(onStairs(-.7, flatDepth, y + .1), lens))
    assert.ok(flat.update(onStairs(-.7, flatDepth, y + .3), lens), 'a climb changes the bounds')
  }
})

test('the apartment door frames a second opening before a view reaches the street', () => {
  const flat = flatSight(), lens = camera()
  lens.fov = 7
  lens.updateProjectionMatrix()
  for (const u of [-.8, .8]) {
    lens.position.copy(point(u, -.05))
    assert.ok(flat.update(lens.position, lens))
    const past = point(-Math.sign(u) * 120, -.05)
    lens.lookAt(past)
    lens.updateMatrixWorld()
    assert.ok(flat.hidden(new T.Box3(past, past)), 'an open door still faces a solid wall')
    assert.ok(flat.closed(lens))
    const near = point(-u, -.05)
    assert.ok(!flat.hidden(new T.Box3(near, near)), 'keep the other side of the door itself')
    const pane = point(rooms.cactus[2], 1.55)
    lens.lookAt(pane)
    lens.updateMatrixWorld()
    assert.ok(!flat.closed(lens))
    const far = lens.position.clone().lerp(pane, 100)
    assert.ok(!flat.hidden(new T.Box3(far, far)), 'keep the street through the window past the hall')
  }
  assert.ok(flat.update(point(.05, -.05), lens))
  assert.ok(!flat.active, 'the near plane can cross the jamb')
})

test('every view rejected on a flight or landing hits actual stair concrete or plaster', () => {
  const scene = new T.Scene(), update = stairwell(scene, () => new T.Texture())
  scene.updateMatrixWorld(true)
  const hall = update.furnish.at.parent
  const boxes = squareBoxes(hall.children.find(o => o.geometry?.type === 'BoxGeometry'))
  const plaster = hall.children.find(o => o.geometry?.type === 'BufferGeometry')
  const lens = camera(), flat = flatSight(), caster = new T.Raycaster(), ray = new T.Ray()
  for (const [u, d, h] of [[.7, 1, 1.6], [.8, 3, 2.2], [-1.04, 5.83, 1.21], [-.5, 5.6, 6], [-.8, 3, 12.5]]) {
    flat.update(onStairs(u, d, h), lens)
    assert.ok(flat.active)
    const x = u + .079, depth = d - .086
    lens.position.copy(onStairs(x, depth, h))
    assert.ok(!flat.update(lens.position, lens), 'reuse while stepping round the corner')
    let hidden = 0
    for (let i = 0; i < 180; i++) {
      const dx = Math.cos(i * Math.PI / 90), dd = Math.sin(i * Math.PI / 90)
      for (const pitch of [-2, -.6, -.12, 0, .12, .6, 2]) {
        const far = onStairs(x + dx * 100, depth + dd * 100, h + pitch * 100)
        lens.lookAt(far)
        lens.updateMatrixWorld()
        if (!flat.hidden(new T.Box3(far, far)) && !flat.closed(lens)) continue
        if (!pitch) hidden++
        ray.origin.set(x, h, -depth)
        ray.direction.set(dx, pitch, -dd).normalize()
        if (boxes.some(box => ray.intersectsBox(box))) continue
        caster.set(lens.position, ray.direction.clone().transformDirection(hall.matrixWorld))
        assert.ok(caster.intersectObject(plaster).length, `unobstructed from ${u},${d},${h} at ${i}`)
      }
    }
    assert.ok(hidden > 20)
  }
})

test('the courtyard directly under the study window can hide behind the sill without hiding the flat or stairs', () => {
  const lens = camera(), flat = flatSight()
  flat.update(point(5.08, -1.33), lens)
  const seen = here => !flat.hidden(new T.Box3(here, here))
  assert.ok(!seen(point(4.98, -8.5, -3.8)), 'a passer-by under the sill')
  assert.ok(seen(point(4.98, -8.5)), 'straight out of the window')
  for (const [l, a, r, b] of Object.values(rooms)) {
    for (const u of [l, r]) for (const d of [a, b]) for (const height of [0, 2.68]) {
      assert.ok(seen(point(u, d, height)), 'keep the whole flat')
    }
  }
  for (const height of [.05, 1.5, 9, 15]) assert.ok(seen(onStairs(-1, 5, height)), 'keep the stairwell')
  const batch = new T.Box3().setFromPoints([point(4.98, -8.5, -3.8), point(4.98, -4.2, .3)])
  assert.ok(!flat.hidden(batch), 'keep a group reaching back into the room')
})

test('the sill and lintel hide the street when looking just below or above the study window', () => {
  const lens = camera(), flat = flatSight()
  lens.fov = 2
  lens.updateProjectionMatrix()
  lens.position.copy(point(4.98, -1.33))
  flat.update(lens.position, lens)
  for (const h of [.35, 2.66]) {
    const wall = point(4.98, -4.38, h), far = lens.position.clone().lerp(wall, 30)
    lens.lookAt(wall)
    lens.updateMatrixWorld()
    assert.ok(flat.closed(lens), 'view at ' + h)
    assert.ok(flat.hidden(new T.Box3(far, far)), 'street at ' + h)
  }
})

test('all corners of the five panes stay open after a stride, including a step up or down', () => {
  const lens = camera(), flat = flatSight()
  lens.fov = 2
  lens.updateProjectionMatrix()
  for (const [name, { from, to, sill, head }] of Object.entries(windowSpans)) {
    const [l, a, r, b] = rooms[name], u = (l + r) / 2, d = (a + b) / 2
    for (const eye of [.66, 1.62, 2.08]) {
      flat.update(point(u, d, eye), lens)
      for (const offset of [-.118, .118]) for (const end of [from, to]) for (const h of [sill, head]) {
        const here = point(u, d, eye + offset), edge = point(...end, h)
        assert.equal(flat.update(here, lens), false)
        lens.position.copy(here)
        lens.lookAt(edge)
        lens.updateMatrixWorld()
        assert.ok(!flat.closed(lens), name)
        const far = here.clone().lerp(edge, 150)
        assert.ok(!flat.hidden(new T.Box3(far, far)), name)
      }
    }
  }
})

test('both jambs of every window stay in view, even after moving toward a corner', () => {
  const lens = camera(), flat = flatSight()
  for (const [name, { from, to }] of Object.entries(windowSpans)) {
    const [l, a, r, b] = rooms[name], u = (l + r) / 2, d = (a + b) / 2
    flat.update(point(u, d), lens)
    for (const side of [-1, 1]) for (const end of [from, to]) {
      const here = point(u + .11 * side, d)
      assert.equal(flat.update(here, lens), false)
      lens.position.copy(here)
      lens.lookAt(point(...end))
      lens.updateMatrixWorld()
      assert.ok(!flat.closed(lens), name)
      const far = here.clone().lerp(point(...end), 150)
      assert.ok(!flat.hidden(new T.Box3(far, far)), name)
    }
  }
})

test('room walls affect only the walking camera and expire on moving or clipping a wall', () => {
  const scene = new T.Scene(), lens = camera(), sun = new T.DirectionalLight()
  const eye = lens.position.copy(point(4.75, 4.9)), far = point(125, 4.9)
  const box = new T.Box3().setFromCenterAndSize(far, new T.Vector3(1, 4, 1))
  const mesh = new T.Mesh()
  mesh.matrixAutoUpdate = false
  cullByBox(mesh, box)
  scene.add(mesh)
  lens.lookAt(far)
  lens.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
  sun.shadow.getFrustum().copy(frustum)
  let target = null
  const update = ridgeCulling(scene, { getRenderTarget: () => target }, sun, new Int16Array(201 ** 2))
  const draw = camera => update(eye, 720, 1, camera)
  draw()
  assert.ok(mesh.intersectsFrustum(frustum))
  draw(lens)
  assert.ok(!mesh.intersectsFrustum(frustum) && update.land.hidden(box, mesh))
  assert.ok(mesh.intersectsFrustum(sun.shadow.getFrustum()))
  target = {}
  assert.ok(mesh.intersectsFrustum(frustum))
  assert.equal(update.land.revision, 0)
  target = null
  assert.ok(!update.land.hidden(new T.Box3(eye, eye), mesh))
  const revision = update.land.revision
  eye.copy(point(4.85, 4.9))
  draw(lens)
  assert.equal(update.land.revision, revision)
  eye.copy(point(5, 4.9))
  draw(lens)
  assert.notEqual(update.land.revision, revision)
  lens.near = 1
  draw(lens)
  assert.ok(mesh.intersectsFrustum(frustum), 'the near plane could cut the plaster')
  lens.near = .12
  draw(lens)
  assert.ok(!mesh.intersectsFrustum(frustum))
  draw()
  assert.ok(mesh.intersectsFrustum(frustum), 'no furniture yet')
})

test('a view sealed by walls skips only outdoor draw calls, including nested and split meshes', () => {
  const scene = new T.Scene(), lens = camera(), sun = new T.DirectionalLight()
  const terrain = new T.Mesh(), group = new T.Group(), tree = new T.Mesh(), lake = new T.Mesh(), creek = new T.LineSegments()
  tree.material = new T.MeshPhysicalMaterial({ transmission: 1 })
  lake.material.transparent = true
  // One long road, cut into cells after the snapshot.
  const xyz = new Float32Array(24002 * 9)
  xyz.fill(500, xyz.length / 2)
  terrain.geometry.setAttribute('position', new T.BufferAttribute(xyz, 3))
  terrain.matrixAutoUpdate = false
  group.add(tree, lake, creek)
  const attached = new T.Mesh(), wall = new T.Mesh()
  wall.material.userData.cabin = true
  lens.add(attached)
  scene.add(terrain, group, lens, wall)
  const exterior = exteriorScenery(scene)
  assert.equal(cullCells(scene), 2)
  const table = new T.Mesh(), vase = new T.Mesh(), pane = new T.Mesh()
  pane.material.transparent = true
  vase.material = tree.material
  group.add(table, vase, pane)
  let target = null
  const renderer = { renderLists: WebGLRenderLists(), shadowMap: { enabled: true, needsUpdate: true }, getRenderTarget: () => target }
  const update = ridgeCulling(scene, renderer, sun, new Int16Array(201 ** 2), [], exterior)
  skipStill(scene)(renderer, update.land)
  const all = [terrain, terrain.children[0], attached, creek, table, wall, tree, vase, lake, pane]
  const indoors = [attached, table, wall, vase, pane]
  function draw(camera = lens) {
    scene.updateMatrixWorld()
    scene.onBeforeRender(renderer, scene, camera)
    const list = renderer.renderLists.get(scene, 0)
    list.init()
    for (const mesh of all) list.push(mesh, mesh.geometry, mesh.material, 0, 0, null, camera)
    list.finish()
    scene.onAfterRender(renderer, scene, camera)
    assert.ok(all.every(mesh => mesh.visible), 'the shadow pass still sees the whole scene')
    return [...list.opaque, ...list.transmissive, ...list.transparent].map(item => item.object)
  }
  lens.position.copy(point(4.75, 4.9))
  const wallAhead = point(6.37, 4.65, 1.25)
  lens.lookAt(wallAhead)
  update(lens.position, 720, 1, lens)
  assert.deepEqual(draw(), indoors)
  target = {}
  assert.deepEqual(draw(), all, 'offscreen pass')
  target = null
  assert.deepEqual(draw(camera()), all, 'another camera')
  for (const door of [point(3.22, 5.35), point(4.37, 6.8)]) {
    lens.lookAt(door)
    assert.deepEqual(draw(), all, 'a turn without changing the eye or the land revision')
    lens.lookAt(wallAhead)
    assert.deepEqual(draw(), indoors)
  }
  update(lens.position)
  assert.deepEqual(draw(), all, 'the walls have not been drawn yet')
})

test('the study door frames the hall, with a possible glimpse of the landing near the jamb', () => {
  const lens = camera(), flat = flatSight()
  for (const [u, d] of [[3.8, -2.72], [5.08, -1.33], [4.3, -1.81]]) {
    lens.position.copy(point(u, d))
    flat.update(lens.position, lens)
    lens.lookAt(point(4.57, -.62))
    lens.updateMatrixWorld()
    assert.ok(flat.closed(lens))
    lens.lookAt(point(4.98, -4.38))
    lens.updateMatrixWorld()
    assert.ok(!flat.closed(lens))
  }
  lens.position.copy(point(5.89, -1.11))
  assert.ok(flat.update(lens.position, lens))
  lens.lookAt(point(0, .49))
  lens.updateMatrixWorld()
  assert.ok(!flat.closed(lens))
})

test('lines from the study door to other windows cross solid plaster even with every door open', () => {
  const boxes = wallBoxes(), ray = new T.Ray()
  const door = openings.find(g => !g.vertical && g.at === rooms.computer[3] && g.a > rooms.computer[0])
  for (const name of ['cactus', 'living', 'balcony']) {
    const { from, to } = windowSpans[name]
    for (let i = 0; i <= 40; i++) {
      ray.origin.set(door.a + (door.b - door.a) * i / 40, 1.62, -door.at)
      for (let j = 0; j <= 80; j++) {
        ray.direction.set(from[0] + (to[0] - from[0]) * j / 80, 1.62, -from[1] - (to[1] - from[1]) * j / 80)
        const distance = ray.direction.distanceTo(ray.origin)
        ray.direction.sub(ray.origin).normalize()
        const hit = new T.Vector3()
        assert.ok(boxes.some(box => ray.intersectBox(box, hit) && hit.distanceTo(ray.origin) < distance - .1), name)
      }
    }
  }
})

test('a view through the study window skips distant shop stock behind the jambs', () => {
  const scene = new T.Scene(), lens = camera(), sun = new T.DirectionalLight()
  let target = null
  const cull = ridgeCulling(scene, { getRenderTarget: () => target }, sun, new Int16Array(201 ** 2), [], exteriorScenery(scene))
  lens.position.copy(point(5.08, -1.33))
  lens.lookAt(point(4.98, -4.38))
  lens.updateMatrixWorld()
  cull(lens.position, 720, 1, lens)
  const shelves = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
  const rack = new T.Group()
  scene.add(rack)
  rack.add(shelves)
  rack.position.set(1189, 29, 59)
  rack.updateMatrixWorld()
  const hidden = cull.land.hiddenScenery(lens)
  assert.ok(!hidden.has(shelves), 'unknown extents stay visible')
  shelves.computeBoundingSphere()
  assert.ok(shelves.intersectsFrustum(new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))))
  assert.ok(hidden.has(shelves))
  assert.ok(!hidden.has(new T.Mesh()), 'a late arrival has no sphere yet')
  shelves.frustumCulled = false
  assert.ok(!hidden.has(shelves))
  shelves.frustumCulled = true
  shelves.intersectsFrustum = () => true
  assert.ok(!hidden.has(shelves))
  delete shelves.intersectsFrustum
  rack.position.copy(point(4.98, -45))
  rack.updateMatrixWorld()
  assert.ok(!hidden.has(shelves), 'the street through the window stays visible')
  rack.position.copy(point(2, 3))
  rack.updateMatrixWorld()
  assert.ok(!hidden.has(shelves), 'the rest of the flat stays visible')
  assert.equal(cull.land.hiddenScenery(camera()), null)
  target = {}
  assert.equal(cull.land.hiddenScenery(lens), null)
  target = null
  cull(lens.position)
  assert.equal(cull.land.hiddenScenery(lens), null)
})
