import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bakedDisplay } from '../src/loaves.js'
import { packages, wrappedBox } from '../src/packShapes.js'
import { batch } from '../src/shopBatch.js'
import { drawnRooms } from '../src/rooms.js'
import { surfaces } from '../src/surfaces.js'
import { aimedWare, offered, stall, takeWare } from '../src/wares.js'

test('picking up a shelf model takes its print and shaped parts, leaving tickets and neighbours', () => {
  const room = new T.Group(), parts = batch(room), paper = new T.Texture(), cloth = new T.Texture()
  const sales = [], kit = { ...parts, shop: { offer(...args) { sales.push(args.at(-1).take) } } }
  const ticket = x => parts.label(paper, x, .9, 3, .05, .03, 0, -1)
  const body = new T.BoxGeometry(), top = new T.ConeGeometry(1, 1, 6).toNonIndexed()
  ticket(0)
  for (const x of [1, 2]) {
    offered(kit, 'aport', [x, 1, 3], [.1, .2, .1], () => {
      parts.shape(body, x, 1.05, 3, .1, .1, .1, 0xff0000)
      parts.shape(top, x, 1.15, 3, .05, .1, .05)
      parts.label(paper, x, 1.04, 2.94, .07, .06, 0, -1)
      parts.sheet(cloth, [[[x, 1, 3], [x + .1, 1, 3]], [[x, 1.1, 3], [x + .1, 1.1, 3]]])
    })
    ticket(x)
  }
  parts.finish()
  assert.equal(room.children.length, 3)
  const [solid, labels, sheets] = room.children.map(mesh => mesh.geometry)
  assert.ok(solid.attributes.color.getX(0) > 0)
  assert.equal(solid.attributes.color.getY(0), 0)
  solid.computeBoundingBox()
  assert.ok(solid.boundingBox.min.distanceTo(new T.Vector3(.95, 1, -3.05)) < 1e-5)
  const n = body.index.count + top.attributes.position.count
  const original = [solid, labels, sheets].map(g => g.index.array.slice())
  for (const i of [1, 0, 1]) {
    sales[i](true)
    sales[i](true)
    for (const [j, [g, from, length]] of [[solid, n * i, n], [labels, 6 + 12 * i, 6], [sheets, 6 * i, 6]].entries()) {
      assert.deepEqual(g.index.array, original[j].slice().fill(0, from, from + length))
    }
    sales[i](false)
    assert.deepEqual([solid, labels, sheets].map(g => g.index.array), original)
  }
  sales[0](true)
  sales[1](true)
  sales[0](false)
  assert.deepEqual(solid.index.array, original[0].slice().fill(0, n))
  sales[1](false)
  assert.deepEqual([solid, labels, sheets].map(g => g.index.array), original)
})

test('the boards in a shop stop the pointer but a purchased box leaves no invisible wall', () => {
  const room = new T.Group()
  room.position.x = 520
  const kit = { ...batch(room), shop: stall(room, 3) }
  const pack = (id, x, d) => offered(kit, id, [x, .9, d], [.14, .2, .14],
    () => kit.box(x, 1, d, .14, .2, .14, 0xffffff))
  pack('alenka', 0, 2)
  pack('korovka', 1, 2)
  pack('kurabye', 1, 1)
  // A shelf over both aisles and a divider in the second one, edge on.
  kit.box(.5, 1.25, 1.55, 2, .04, .8, 0xffffff)
  kit.box(1.18, 1, 1.45, .55, .4, .04, 0xffffff, Math.PI / 2)
  kit.finish()
  room.updateMatrixWorld()
  const aim = (x, y, slack) => aimedWare({ x: 520 + x, y, z: 0 }, 0, Math.atan2(y - 1, 2), slack)
  assert.equal(aim(0, 1.77)?.ware.id, undefined)
  assert.equal(aim(0, 1.1)?.ware.id, 'alenka')
  const front = aim(1, 1)
  assert.equal(front?.ware.id, 'kurabye')
  takeWare(front)
  assert.equal(aim(1, 1)?.ware.id, 'korovka')
  assert.equal(aimedWare({ x: 521.6, y: 1, z: 0 }, Math.atan2(.6, 2), 0)?.ware.id, undefined)
  assert.equal(aim(1, 1.77, 0)?.ware.id, undefined)
})

test('an exposed packet can face away, but only the front gets help on near misses', () => {
  const room = new T.Group()
  room.position.x = 730
  const kit = { ...batch(room), shop: stall(room, 3) }
  for (const x of [0, 1]) offered(kit, 'alenka', [x, .9, 1], [.12, .2, .04],
    () => kit.box(x, 1, 1, .12, .2, .04, 0xffffff), { angle: Math.PI })
  kit.shop.offer('stakan', 2, .9, 1, [.12, .2, .04], { angle: Math.PI, refill: 1.5 })
  kit.box(1, 1, .85, .45, .6, .01, 0xffffff)
  kit.finish()
  room.updateMatrixWorld()
  const fromBack = x => aimedWare({ x: 730 + x, y: 1, z: 0 }, 0, 0)?.ware
  const fromFront = x => aimedWare({ x: 730 + x, y: 1, z: -2 }, Math.PI, 0)?.ware
  assert.equal(fromBack(0), kit.shop.goods[0])
  assert.equal(fromBack(.073), undefined)
  assert.equal(fromFront(.073), kit.shop.goods[0])
  assert.equal(fromBack(1), undefined)
  assert.equal(fromFront(1), kit.shop.goods[1])
  assert.equal(fromBack(2), undefined)
  assert.equal(fromFront(2), kit.shop.goods[2])
})

test('a near miss cannot bring a whole packet through the thin back of a shelf', () => {
  const room = new T.Group()
  room.position.x = 610
  const kit = { ...batch(room), shop: stall(room, 3) }
  for (const x of [0, 1]) offered(kit, 'alenka', [x, .9, 1], [.12, .2, .04],
    () => kit.box(x, 1, 1, .12, .2, .04, 0xffffff))
  kit.box(0, 1, .965, .45, .6, .01, 0xffffff)
  kit.finish()
  room.updateMatrixWorld()
  for (const x of [0, .073, -.073]) {
    assert.equal(aimedWare({ x: 610 + x, y: 1, z: 0 }, 0, 0)?.ware.id, undefined)
    assert.equal(aimedWare({ x: 611 + x, y: 1, z: 0 }, 0, 0)?.ware.id, 'alenka')
  }
})

test('the folded carton keeps the side table off the bevel and the seam behind the spout', () => {
  const paper = new T.Mesh(wrappedBox({ flap: true }), new T.MeshBasicMaterial())
  const at = (x, y, z, dx, dy, dz) => new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz)).intersectObject(paper)[0]
  for (const side of [-1, 1]) {
    const edge = at(.49 * side, .5, 2, 0, 0, -1)
    assert.ok(edge.point.z < .5 && edge.point.z > .46)
    assert.ok(edge.uv.x >= 0 && edge.uv.x <= 1)
    const label = at(side, .5, 0, -side, 0, 0)
    assert.ok(label.uv.x > 2 && label.uv.x < 3)
  }
  const top = z => at(0, 2, z, 0, -1, 0).point.y
  assert.equal(top(.09), 1)
  assert.ok(top(-.2) > 1 && top(-.2) < 1.002)
  const hidden = wrappedBox({ panel: false, back: true })
  assert.equal(hidden.index.count, 36)
  for (const u of hidden.attributes.uv.array) assert.ok(u >= 0 && u <= 1)
})

test('a carton keeps its target through sorting, purchase and restocking', () => {
  const store = packages(new T.Group(), 'cartons', new T.Texture())
  const carton = x => store.add('box', {
    x, y: 1, d: 3, scale: [.1, .2, .1], angle: .3, gain: 1, gloss: .1, tint: 0xffffff, uv: [0, 0, 1, 1],
  })
  const right = [carton(2)], target = store.target(right)
  carton(1)
  store.finish({ box: wrappedBox() }, null, true)
  assert.equal(right[0][1], 1)
  const hit = x => target.pick(new T.Vector3(x, 1.1, 0), new T.Vector3(0, 0, -1))
  assert.ok(target.bounds.containsPoint(new T.Vector3(2, 1.1, -3)))
  assert.equal(hit(1), Infinity)
  const first = hit(2)
  assert.ok(first > 2.9 && first < 3)
  store.hide(right, true)
  assert.equal(hit(2), Infinity)
  store.hide(right, false)
  assert.equal(hit(2), first)
})

test('a printed body and a solid handle are one target, separate from the next print on the sheet', () => {
  const room = new T.Group(), parts = batch(room), paper = new T.Texture()
  const sales = [], kit = { ...parts, shop: { offer(...args) { sales.push(args.at(-1)) } } }
  for (const x of [0, .2]) {
    offered(kit, 'puzyri', [x, 1, 3], [.1, .2, .1], () => {
      parts.panel(paper, [[x - .05, 1, 3], [x + .05, 1, 3], [x + .05, 1.1, 3], [x - .05, 1.1, 3]])
      parts.cylinder(x, 1.16, 3, .01, .08, 0xffffff)
    }, { loose: true })
  }
  parts.finish()
  const [a, b] = sales
  const hit = (item, x, y = 1.04) => item.pick(new T.Vector3(x, y, 0), new T.Vector3(0, 0, -1))
  assert.ok(a.bounds.containsPoint(new T.Vector3(.04, 1.04, -3)))
  assert.ok(Math.abs(hit(a, .04) - 3) < 1e-9)
  assert.ok(hit(a, 0, 1.16) < 3)
  assert.equal(hit(a, .2), Infinity)
  a.take(true)
  assert.equal(hit(a, .04), Infinity)
  assert.ok(Math.abs(hit(b, .2) - 3) < 1e-9)
  a.take(false)
  assert.ok(Math.abs(hit(a, .04) - 3) < 1e-9)
})

test('at the Everest counter a visible pastry wins over the empty corner of the next bun', () => {
  const room = new T.Group(), kit = { ...batch(room), shop: stall(room, 3.3) }
  const pie = (kind, x, d) => offered(kit, kind, [x, 1.01, d], [.165, .095, .15],
    () => bakedDisplay(kit, kind, x, 1, d), { open: true })
  pie('vatrushka', 2.86, 8.8165)
  pie('vatrushka', 3.16, 8.8165)
  pie('bulochka', 3.16, 9.1455)
  kit.finish()
  const [back, front, bun] = kit.shop.goods
  const aim = (x, y, d, target = back) => {
    const dx = x - target.x, dz = -d - target.z
    return aimedWare({ x, y, z: -d }, Math.atan2(dx, dz), Math.atan2(y - 1.022, Math.hypot(dx, dz)), 0)
  }
  assert.equal(aim(3.7164, 1.1, 9.3887)?.ware.id, back.id)
  assert.equal(aim(5.16, 1.77, 8.8165)?.ware, back)
  assert.equal(aim(5.16, 1.77, 8.8165, front)?.ware, front)
  takeWare(aim(3.7164, 1.1, 9.3887))
  assert.ok(back.gone && !front.gone && !bun.gone)
})

test('a biscuit hanging over a tilted tray is still the one under the pointer', () => {
  const room = new T.Group()
  room.position.x = 100
  const kit = { ...batch(room), shop: stall(room) }, cube = new T.BoxGeometry()
  offered(kit, 'kurabye', [0, 1, 1], [.18, .06, .14],
    () => kit.shape(cube, 0, 1.01, 1, .16, .04, .14, 0xffffff, 0, -.3))
  offered(kit, 'korovka', [0, .95, 1.2], [.18, .09, .14],
    () => kit.shape(cube, 0, .995, 1.2, .16, .09, .14))
  kit.finish()
  room.updateMatrixWorld()
  const eye = { x: 100, y: .99, z: 0 }
  assert.equal(aimedWare(eye, 0, 0, 0)?.ware.id, 'kurabye')
  const beside = { ...eye, x: 100.12, y: 1.02 }
  assert.equal(aimedWare(beside, 0, 0, 0), undefined)
  assert.equal(aimedWare(beside, 0, 0)?.ware.id, 'kurabye')
})

test('a direct hit skips the covered row but still checks a loose handful around the camera', () => {
  const room = new T.Group(), shop = stall(room)
  room.position.x = 320
  room.updateMatrixWorld()
  const size = [.1, .1, .1], eye = { x: 320, y: 1, z: 0 }
  const aim = () => aimedWare(eye, 0, 0)?.ware
  shop.offer('kurabye', 0, .95, 1, size)
  let checked = 0
  shop.offer('korovka', 0, .95, 1.3, size, {
    bounds: new T.Box3(new T.Vector3(-.1, .9, -1.4), new T.Vector3(.1, 1.1, -1.2)),
    pick() { checked++; return 1.25 },
  })
  assert.equal(aim(), shop.goods[0])
  assert.equal(checked, 0)
  // For an eye inside the box the ray exits behind the first hit, but
  // an individual piece inside that box may be closer.
  shop.offer('korovka', 0, .95, .5, size, {
    bounds: new T.Box3(new T.Vector3(-.1, .9, -1.1), new T.Vector3(.1, 1.1, .1)),
    pick: () => .4,
  })
  assert.equal(aim(), shop.goods[2])
  shop.goods[0].gone = shop.goods[2].gone = true
  assert.equal(aim(), shop.goods[1])
  assert.equal(checked, 1)
})

test('aiming at a handful only checks the triangles of pieces under the pointer', t => {
  const room = new T.Group(), cube = new T.BoxGeometry()
  room.position.x = 250
  const kit = { ...batch(room), shop: stall(room) }
  offered(kit, 'kurabye', [0, .97, 1], [.7, .06, .06], () => {
    for (let n = -3; n <= 3; n++) kit.shape(cube, .1 * n, 1, 1, .06, .06, .06)
  })
  kit.finish()
  room.updateMatrixWorld()
  const triangles = t.mock.method(T.Ray.prototype, 'intersectTriangle')
  for (const x of [249.7, 250, 250.3]) {
    assert.equal(aimedWare({ x, y: 1, z: 0 }, 0, 0, 0)?.ware.id, 'kurabye')
    assert.ok(triangles.mock.callCount() <= cube.index.count / 3)
    triangles.mock.resetCalls()
  }
})

for (const when of ['while building', 'before measuring', 'before the first throw', 'after a throw']) {
  test(`buying ${when} leaves both kinds of shelf goods solid again on return`, () => {
    const scene = new T.Scene(), room = new T.Group(), parts = batch(room)
    room.position.z = 1
    scene.add(room)
    const cube = new T.BoxGeometry(1, 1, 1, 4, 4, 4)
    function pack(x) {
      parts.shape(cube, x, 1, 3, .25, .25, .25, 0xffffff)
      parts.box(x, 1, 4, .25, .25, .25, 0xffffff)
    }
    pack(-8)
    const mark = parts.mark()
    pack(5)
    const sale = parts.since(mark)
    const buy = time => { if (when === time) parts.hide(sale, true) }
    buy('while building')
    parts.finish()
    buy('before measuring')
    const index = surfaces(scene)
    index.prepare(Infinity)
    const rooms = drawnRooms(index), area = rooms.columns(0, 2), items = [{}, {}]
    function check(full) {
      for (const [i, z] of [-2, -3].entries()) {
        const top = full ? 1.125 : undefined
        assert.equal(rooms.touch(items[i], 5, 2, z, 0, -1, 0, 2)?.y, top)
        assert.equal(area.down(5, 2, z), top)
        assert.equal(area.down(-8, 2, z), 1.125)
      }
    }
    buy('before the first throw')
    if (when === 'after a throw') check(true)
    buy('after a throw')
    check(false)
    parts.hide(sale, false)
    check(true)
  })
}
