// What a climb feels like: edges under the fingers, tired arms, falls, sounds and the way down.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { climbable } from '../src/climbable.js'
import { climbGain, climbKinds, climbLevel, climbSound, climbTakes } from '../src/climbAudio.js'
import { climbPlay, tired } from '../src/climbPlay.js'
import { climbView } from '../src/climbView.js'
import { bark } from '../src/cragField.js'
import { bends, buckles, dipAt, felt, landing, sore, sprawls } from '../src/falling.js'
import { play } from '../src/gameMode.js'
import { graniteField } from '../src/granite.js'
import { surfaces } from '../src/surfaces.js'
import { keepOnCard } from '../src/onCard.js'
import { eyeHeight, walker } from '../src/walk.js'

// A wall of bark that faces +z: edges every half metre up to `tall`, level ground in front and on top.
function cliff(tall, { back = -20 } = {}) {
  const faces = (x0, y0, z0, x1, y1, z1, add) => {
    for (let y = 0; y < tall; y += .5) {
      const out = -.05 * y, top = Math.min(tall, y + .5)
      add(-9, y, out, 9, y, out, 9, top, out, bark)
      add(-9, y, out, 9, top, out, -9, top, out, bark)
      const far = top === tall ? back : out - .025
      add(-9, top, out, 9, top, out, 9, top, far, bark)
      add(-9, top, out, 9, top, far, -9, top, far, bark)
    }
  }
  const level = (x, z) => Math.abs(x) < 9 && z < 0 && z > back ? Math.min(tall, Math.ceil(-z / .025) * .5) : 0
  return { faces, level, near: (x, z) => Math.abs(x) < 12 && Math.abs(z) < 12 }
}
function visitor(tall, at = {}, options = {}) {
  const rock = cliff(tall), news = [], s = { x: 0, z: 1.2, yaw: 0, pitch: 0, season: 1, weather: 'clear', mode: 'walk', ...at }
  const p = walker({ buildings: [], lakes: [], roads: [] }, s, options.reduced ?? true, rock.level, () => 0, [], null, {
    rock: { near: rock.near, faces: rock.faces, wet: () => 0, tell: (kind, limb) => news.push([kind, limb]) }, chance: () => .999, ...options.walker,
  })
  const go = (seconds, right, back, { run = false, crouch = false, until = () => false } = {}) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      p.step(1 / 60, right, back, run, undefined, crouch)
      if (until()) return true
    }
    return false
  }
  return { s, p, go, news, kinds: () => news.map(([kind]) => kind) }
}

test('a landing bends the knees, makes them give way or lays the walker on the back', () => {
  // The speed after a free fall in this game.
  const speed = height => Math.sqrt(2 * 18.5 * height)
  assert.deepEqual([landing(7.4).dip, landing(7.4).limp, landing(7.4).flat], [0, 0, false])
  assert.ok(landing(speed(3)).dip > 0 && !landing(speed(3)).limp)
  assert.ok(landing(speed(5)).limp > 3 && landing(speed(5)).bent > 0 && !landing(speed(5)).flat)
  assert.ok(landing(speed(9)).flat)
  assert.ok(bends < buckles && buckles < sprawls)
  // Moss and snow take a part of it.
  assert.ok(felt(20, .11) < 14 && landing(speed(8), .11).limp < landing(speed(8)).limp)
  assert.ok(!landing(speed(8), .11).flat && landing(speed(8)).flat)
  assert.equal(dipAt(0), 0)
  assert.ok(Math.abs(dipAt(.07) - 1) < 1e-9 && dipAt(.4) < .1 && dipAt(1) === 0)
  assert.deepEqual([sore(0), sore(2), sore(9), sore()], [0, .5, 1, 0])
})

test('knee pads shorten only the new limp by three or six seconds, including after a sprawl', () => {
  const fall = (height, padGrade, old = 0) => {
    const { s, go, kinds } = visitor(height, { z: -2, yaw: Math.PI, padGrade })
    s.limp = old
    assert.ok(go(5, 0, -1, { run: true, until: () => kinds().some(k => k === 'thud' || k === 'flat') }))
    assert.equal(!!s.seat?.fallen, height === 9)
    return s.limp
  }
  for (const height of [6, 9]) {
    const plain = fall(height)
    assert.ok(plain > 6)
    for (const grade of [1, 2]) assert.ok(Math.abs(fall(height, grade) - (plain - 3 * grade)) < .001)
  }
  assert.ok(fall(9, 2, 16) > 11, 'a second landing cannot shorten an earlier limp')
  for (const speed of [0, buckles, buckles + .01, 16, 25]) for (const sink of [0, .12]) {
    const plain = landing(speed, sink)
    assert.deepEqual(landing(speed, sink, 2), { ...plain, limp: Math.max(0, plain.limp - 6) })
    assert.deepEqual(landing(speed, sink, 3), plain)
  }
})

test('whoever falls far lies there for a moment, gets up, limps, and walks it off', () => {
  const { s, p, go, kinds } = visitor(9, { z: -2, yaw: Math.PI })
  assert.equal(p.surface(s.x, s.z), 9)
  // Off the edge.
  assert.ok(go(4, 0, -1, { run: true, until: () => !!s.seat }), 'never landed')
  assert.ok(s.seat.lying && s.seat.fallen && s.z > 0)
  assert.ok(kinds().includes('rush') && kinds().includes('flat'))
  assert.ok(kinds().indexOf('rush') < kinds().indexOf('flat'))
  // Nobody gets up in the first second.
  const { x, z } = s
  go(.8, 0, -1)
  assert.ok(s.seat && Math.hypot(s.x - x, s.z - z) < .6)
  assert.ok(eyeHeight(s) < .6)
  assert.ok(go(2, 0, -1, { until: () => !s.seat }), 'stayed on the ground')
  assert.ok(s.limp > 3)
  const pace = () => {
    const from = s.z
    go(1, 0, -1)
    return Math.abs(s.z - from)
  }
  go(.5, 0, -1)
  const slow = pace()
  s.limp = 0
  go(.5, 0, -1)
  const free = pace()
  assert.ok(slow < .85 * free, [slow, free])
  assert.ok(Math.abs(eyeHeight(s) - 1.77) < .01)
})

test('a jump on the spot and a step off a kerb leave no trace', () => {
  const { s, p, go, kinds } = visitor(3)
  p.jump()
  go(1.2, 0, 0)
  assert.equal(eyeHeight(s), 1.77)
  assert.ok(!s.limp && !s.seat && !kinds().length)
})

test('careful steps over an edge turn round and climb down, other steps do not', () => {
  // Crouching and walking on.
  const careful = visitor(6, { z: -1, yaw: Math.PI })
  assert.ok(careful.go(3, 0, -1, { crouch: true, until: () => !!careful.s.climb }), 'did not take hold')
  // The key is still down. Only the next press opens the hands.
  careful.go(1, 0, 0, { crouch: true })
  careful.go(.2, 0, 0)
  assert.ok(careful.s.climb, 'let go again')
  assert.ok(Math.cos(careful.s.yaw) > .8, 'does not face the wall')
  assert.ok(careful.go(20, 0, 1, { until: () => !careful.s.climb && !careful.s.jump }))
  assert.ok(!careful.s.limp && !careful.s.seat)
  assert.equal(careful.p.surface(careful.s.x, careful.s.z), 0)
  const dropped = visitor(6, { z: -1, yaw: Math.PI })
  dropped.go(3, 0, -1, { crouch: true, until: () => !!dropped.s.climb })
  dropped.go(.2, 0, 0)
  dropped.go(.1, 0, 0, { crouch: true })
  assert.ok(!dropped.s.climb && dropped.s.jump > 0)
  // Upright over the edge.
  const hasty = visitor(6, { z: -1, yaw: Math.PI })
  hasty.go(3, 0, -1)
  assert.ok(!hasty.s.climb && hasty.kinds().includes('thud'))
})

test('a stick that is only pushed a little finds the edge as well', () => {
  for (const [side, push] of [[0, -.8], [0, -.5], [0, -.3], [0, -.12], [.3, -.3]]) {
    const gentle = visitor(6, { z: -.6, yaw: Math.PI })
    assert.ok(gentle.go(12, side, push, { crouch: true, until: () => !!gentle.s.climb || gentle.s.jump > .5 }), `never came to the edge at ${push}`)
    assert.ok(gentle.s.climb, `fell at a push of ${push}`)
  }
  // Whoever comes that way still pushes on. That must not take them straight back up.
  for (const [push, run] of [[-1, false], [-.4, false], [-1, true]]) {
    const { s, go } = visitor(6, { z: -1, yaw: Math.PI })
    const on = until => go(12, 0, push, { run, crouch: true, until })
    assert.ok(on(() => !!s.climb))
    const { y } = s.climb
    on(() => !s.climb)
    assert.ok(s.climb && Math.abs(s.climb.y - y) < .3, `went back up at a push of ${push}`)
    // A thumb that rolls to the side goes along the wall, and the next push up climbs.
    const { x } = s
    go(.8, 1, -.1)
    assert.ok(s.climb && Math.abs(s.x - x) > .1, 'does not go sideways')
    assert.ok(go(4, 0, -1, { until: () => !s.climb }), 'the next push does not climb')
  }
  // Along the edge is not over it.
  const along = visitor(6, { z: -.35, yaw: Math.PI })
  along.go(1, .5, -.02, { crouch: true })
  assert.ok(!along.s.climb && !along.s.jump)
})

test('the hands stay where the top begins while the body goes over it', () => {
  const { s, p, go } = visitor(3, {}, { reduced: false })
  p.jump()
  let pressed = 0, last = -1, climbed = false
  go(14, 0, -1, { until: () => {
    if (s.climb) climbed = true
    if (!s.press) return climbed && !s.climb && !p.climbing && p.surface(s.x, s.z) === 3
    pressed++
    assert.ok(Math.abs(s.press.y - 3) < .02 && Math.abs(s.press.z + .125) < .1, [s.press.y, s.press.z])
    assert.ok(s.press.t >= last && s.press.t <= 1)
    assert.ok(s.press.level && s.press.rise.every(h => Math.abs(h) < .02))
    last = s.press.t
    return false
  } })
  assert.ok(pressed > 10, pressed)
  assert.equal(s.press, null)
  assert.equal(p.surface(s.x, s.z), 3)
  assert.equal(s.crouch, 0)
})

test('a hat never multiplies climbing effort, even in cold or heat', () => {
  function effort(season, hat, more) {
    const { s, p, go } = visitor(6, { season, hat, timeOfDay: 'daytime', ...more })
    p.jump()
    assert.ok(go(6, 0, -1, { until: () => s.climb && s.jump > 1.5 }))
    const before = s.arms
    go(.3, 0, -1)
    assert.ok(s.climb && before > s.arms)
    return before - s.arms
  }
  for (const season of [1, 3]) {
    const bare = effort(season, null)
    for (const hat of ['pompom', 'ushanka', 'cap', 'brim']) assert.equal(effort(season, hat), bare)
    assert.equal(effort(season, 'ushanka', { helmet: 1 }), bare)
  }
  for (const more of [{ timeOfDay: 'night' }, { weather: 'rain' }])
    assert.equal(effort(1, 'pompom', more), effort(1, null, more))
  assert.equal(effort(2, 'cap'), effort(2, null))
})

test('stings and shocks weaken handholds and slow recovery only in the story', t => {
  t.after(() => play('explore'))
  function climb(condition) {
    const { s, p, go } = visitor(8, condition)
    s.arms = .4
    go(1, 0, 0)
    const recovery = s.arms - .4
    s.arms = 1
    p.jump()
    assert.ok(go(6, 0, -1, { until: () => s.climb && s.jump > 1.5 }))
    return { recovery, grip: s.climb.hold }
  }
  const sting = { sore: 'sting', smart: .6 }
  play('tuesday')
  const healthy = climb({}), stung = climb(sting), shocked = climb({ shocked: 3 })
  assert.ok(Math.abs(stung.recovery - healthy.recovery * .75) < 1e-9)
  assert.ok(Math.abs(shocked.recovery - healthy.recovery * .5) < 1e-9)
  assert.ok(shocked.grip < stung.grip && stung.grip < healthy.grip)
  assert.deepEqual(climb({ ...sting, shocked: 3 }), shocked)
  assert.deepEqual(climb({ sore: 'graze', smart: 1 }), healthy)
  play('explore')
  assert.deepEqual(climb(sting), healthy)
})

test('only ground sprints count towards thirst, and a dazed walker can still steer and jump', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { s, p, go } = visitor(8, {}, { walker: { rock: null } })
  const run = { run: true }
  go(1, 0, -1, run)
  assert.equal(s.sprinting, false, 'pushing against a wall')
  go(.5, 1, 0, run)
  assert.equal(s.sprinting, true)
  go(.5, 1, 0, { ...run, crouch: true })
  assert.equal(s.sprinting, false)
  go(.5, 1, 0, run)
  assert.equal(s.sprinting, true)
  go(.1, 0, 0, run)
  assert.equal(s.sprinting, false)
  s.dazed = 5
  go(.5, 0, 1, run)
  assert.equal(s.sprinting, false)
  assert.ok(Math.abs(p.velocity().z - 3.8) < .01)
  p.jump()
  go(.2, 0, 1, run)
  assert.ok(s.jump > 0)
  s.dazed = 0
  go(.1, 0, 1, run)
  assert.equal(s.sprinting, false, 'in midair')
  go(1, 0, 1, run)
  assert.equal(s.sprinting, true)
  play('explore')
  const free = visitor(8, { dazed: 5 })
  free.go(.5, 0, 1, run)
  assert.ok(free.p.velocity().z > 7.9)
})

test('Strong Arms and Second Wind affect climbing effort and recovery alongside ailments', t => {
  t.after(() => play('explore'))
  function climb(condition, run = false) {
    const { s, p, go } = visitor(8, condition)
    s.arms = .4
    go(1, 0, 0)
    const recovery = s.arms - .4
    s.arms = 1
    p.jump()
    assert.ok(go(6, 0, -1, { until: () => s.climb && s.jump > 1.5 }))
    const from = s.arms
    go(.6, 0, -1, { run })
    return { recovery, effort: from - s.arms, grip: s.climb.hold, height: s.jump }
  }
  play('tuesday')
  const healthy = climb({}), thirsty = climb({ dehydrated: 45 })
  assert.ok(Math.abs(thirsty.recovery - healthy.recovery * .5) < 1e-9)
  assert.equal(thirsty.grip, healthy.grip)
  assert.equal(climb({ shocked: 4, dehydrated: 45 }).recovery, thirsty.recovery)
  assert.ok(healthy.effort > 0)
  assert.ok(Math.abs(climb({ feverish: 30 }).effort - healthy.effort * 1.25) < 1e-9)
  const rested = climb({ secondWind: 30, strongArms: 45 })
  assert.ok(Math.abs(rested.effort - healthy.effort * .7) < 1e-9)
  assert.ok(Math.abs(rested.recovery - healthy.recovery * 2) < 1e-9)
  assert.equal(rested.grip, healthy.grip)
  const sick = climb({ secondWind: 30, dehydrated: 45, strongArms: 45, feverish: 30 })
  assert.ok(Math.abs(sick.effort - healthy.effort * .7 * 1.25) < 1e-9)
  assert.equal(sick.recovery, healthy.recovery)
  assert.deepEqual(climb({ dazed: 5 }, true), healthy)
  assert.ok(climb({}, true).height > healthy.height)
  play('explore')
  assert.deepEqual(climb({ secondWind: 30, strongArms: 45, dehydrated: 45, feverish: 30, dazed: 5 }, true), climb({}, true))
})

test('a comfortable seat restores tired arms and Second Wind doubles recovery there too', t => {
  t.after(() => play('explore'))
  play('tuesday')
  const { s, p } = visitor(8)
  s.arms = .1
  s.seat = { comfortable: true }
  p.step(.5, 0, 0, false)
  assert.ok(Math.abs(s.arms - .25) < 1e-9)
  s.secondWind = 30
  p.step(.5, 0, 0, false)
  assert.ok(Math.abs(s.arms - .55) < 1e-9)
  s.seat = { fallen: true }
  p.step(.5, 0, 0, false)
  assert.ok(Math.abs(s.arms - .55) < 1e-9)
})

test('Strong Arms reduces both the cost and minimum stamina for a climbing leap', t => {
  t.after(() => play('explore'))
  play('tuesday')
  const { s, p, go, kinds } = visitor(8)
  p.jump()
  assert.ok(go(6, 0, -1, { until: () => s.climb && s.jump > 1.5 }))
  s.arms = .1
  p.jump()
  assert.equal(kinds().at(-1), 'weak')
  s.strongArms = 45
  p.jump()
  assert.equal(kinds().at(-1), 'leap')
  assert.ok(Math.abs(s.arms - (.1 - .12 * .7)) < 1e-9)
})

test('own hands and boots are drawn on the holds and hidden everywhere else', () => {
  const scene = new T.Scene(), draw = climbView(scene), camera = new T.PerspectiveCamera(), group = scene.getObjectByName('climbing')
  const { s, p, go } = visitor(6)
  p.jump()
  assert.ok(go(6, 0, -1, { until: () => s.climb && s.jump > 1.5 }))
  go(1, 0, 0)
  camera.position.set(s.x, s.climb.y + 1.7, s.z)
  draw(s.climb, null, camera, 0)
  assert.ok(group.visible)
  scene.updateMatrixWorld(true)
  // Every hold has a hand or a boot on it.
  const spots = []
  group.traverse(o => { if (o.isGroup && o !== group && o.visible) spots.push(o.getWorldPosition(new T.Vector3())) })
  for (const { x, y, z } of s.climb.limbs) assert.ok(spots.some(at => at.distanceTo(new T.Vector3(x, y, z)) < .06), [x, y, z])
  draw(null, null, camera, 0)
  assert.equal(group.visible, false)
  // Over the edge only the arms are left, and they leave as well.
  const press = { x: 0, y: 6, z: 0, nx: 0, nz: 1, rise: [0, 0], level: true, t: .3 }
  draw(null, press, camera, 1)
  assert.ok(group.visible)
  const seen = () => group.children.filter(o => o.visible).length
  const early = seen()
  draw(null, { ...press, t: .9 }, camera, 1)
  assert.ok(early >= 6 && seen() === 0, [early, seen()])
})

test('boulders hand over the triangles that boots stand on', () => {
  const stones = [[0, 0, 2.2], [3.5, 1, 1.4], [-4, -2, 3]].map(([x, z, size], i) =>
    [new T.Matrix4().makeRotationY(i).scale(new T.Vector3(size, size * .9, size)).setPosition(x, 0, z)])
  const field = graniteField(new T.Scene(), { outcrops: [] }, () => 0, {}, {}, { blocked: () => false }, stones)
  let found = 0
  for (let i = 0; i < 500; i++) {
    const x = -8 + 14 * ((i * .618) % 1), z = -6 + 10 * ((i * .7549) % 1), y = field(x, z, 0)
    if (y < .05) continue
    let best = -Infinity
    field.faces(x, y - .4, z, x, y + .4, z, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => {
      assert.equal(kind, 1)
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (Math.abs(det) < 1e-9) return
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) best = Math.max(best, ay + u * (by - ay) + v * (cy - ay))
    })
    assert.ok(Math.abs(best - y) < 1e-4, [x, z, y, best])
    found++
  }
  assert.ok(found > 60, found)
  // Each triangle once, also where a stone lies across several squares, and none from far away.
  const seen = new Set()
  field.faces(-8, -9, -8, 8, 9, 8, (...c) => {
    const key = c.map(v => typeof v === 'number' ? v.toFixed(5) : v).join()
    assert.ok(!seen.has(key))
    seen.add(key)
  })
  assert.ok(seen.size > 100)
  let far = 0
  field.faces(40, -9, 40, 48, 9, 48, () => far++)
  assert.equal(far, 0)
})

test('discovering footholds leaves distant walls and room furniture on the graphics card', () => {
  const scene = new T.Scene(), reads = []
  let buffer
  const gl = {
    getParameter: () => buffer,
    bindBuffer(target, bound) { buffer = bound },
    getBufferSubData(target, offset, into) { reads.push(buffer.name); into.set(buffer.data) },
  }
  const add = (name, x, indoors) => {
    const mesh = new T.Mesh(new T.BoxGeometry(), indoors ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial())
    if (indoors) mesh.position.x = x
    else mesh.geometry.translate(x, 0, 0)
    mesh.name = name
    scene.add(mesh)
    return mesh.geometry.attributes.position
  }
  add('wall', 0)
  add('counter', 100, true)
  add('shed', 200)
  const changed = add('changed', 300)
  keepOnCard(gl, scene, 1)
  for (const mesh of scene.children) {
    const { position } = mesh.geometry.attributes
    buffer = { name: mesh.name, data: position.array }
    position.onUploadCallback()
  }
  // Replacing an uploaded attribute also replaces its type.
  changed.array = new Uint32Array(changed.count * 3)
  const drawn = surfaces(scene)
  const visit = x => {
    while (!drawn.prepareNear(x, 0, 32, 0));
    assert.equal(drawn.collect(x - 1, -1, -1, x + 1, 1, 1).count, 12)
  }
  visit(0)
  assert.deepEqual(reads, ['wall'])
  drawn.refresh()
  visit(100)
  assert.deepEqual(reads, ['wall', 'counter'])
  while (!drawn.prepare(0));
  assert.deepEqual(reads, ['wall', 'counter', 'shed'])
  assert.equal(drawn.size, 3)
})

test('hands find what is drawn close by, and never the same rock twice', () => {
  const scene = new T.Scene()
  const add = (x, z, material) => {
    const g = new T.BoxGeometry(2, 3, 2).translate(x, 1.5, z), mesh = new T.Mesh(g, material)
    scene.add(mesh)
    return mesh
  }
  add(0, 0, new T.MeshLambertMaterial())
  add(400, 0, new T.MeshLambertMaterial())
  add(3, 0, new T.MeshLambertMaterial({ userData: { rock: true } }))
  const drawn = surfaces(scene), own = { near: (x, z) => Math.hypot(x - 3, z) < 3, faces: (a, b, c, d, e, f, add) => add(3, 0, 0, 4, 0, 0, 3, 1, 0, 1) }
  const { near, faces } = climbable([own], drawn)
  const count = (x, z) => {
    let all = 0, rock = 0
    faces(x - 1.5, 0, z - 1.5, x + 1.5, 3, z + 1.5, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => {
      all++
      if (kind) rock++
    })
    return [all, rock]
  }
  assert.ok(near(3, 0) && !near(0, 0))
  // Nothing is known until somebody comes close.
  assert.deepEqual(count(0, 0), [1, 1])
  for (let i = 0; i < 99 && !drawn.prepareNear(0, 0, 32, 5); i++);
  assert.deepEqual(count(0, 0), [13, 1])
  // The drawn block at 3, 0 is rock, which its own list has already given.
  assert.deepEqual(count(5, 0), [1, 1])
  assert.deepEqual(count(400, 0), [1, 1])
  for (let i = 0; i < 99 && !drawn.prepareNear(400, 0, 32, 5); i++);
  assert.deepEqual(count(400, 0), [13, 1])
  // A room that is furnished during the walk joins when it is told of, and what was known stays.
  add(400, 5, new T.MeshLambertMaterial())
  for (let i = 0; i < 99 && !drawn.prepareNear(400, 0, 32, 5); i++);
  assert.deepEqual(count(400, 5), [1, 1])
  drawn.refresh()
  assert.deepEqual([drawn.measured(400, 0), ...count(400, 0)], [false, 13, 1])
  for (let i = 0; i < 99 && !drawn.prepareNear(400, 0, 32, 5); i++);
  assert.deepEqual([drawn.measured(400, 0), ...count(400, 0), ...count(400, 5)], [true, 13, 1, 13, 1])
})

const context = {
  sampleRate: 48000,
  createBuffer(channels, length, rate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { numberOfChannels: channels, length, sampleRate: rate, duration: length / rate, getChannelData: i => data[i] }
  },
}
test('the sounds of a climb are clean, short and quieter from afar', () => {
  for (const kind of climbKinds) for (let take = 0; take < climbTakes(kind); take++) {
    const buffer = climbSound(context, kind, take), wave = buffer.getChannelData(0)
    let peak = 0
    for (const v of wave) peak = Math.max(peak, Math.abs(v))
    assert.ok(peak > .05 && peak <= 1, [kind, take, peak])
    assert.ok(Math.abs(wave[0]) < 1e-3 && Math.abs(wave.at(-1)) < 1e-3, kind)
    assert.ok(buffer.duration < 2.5, kind)
    assert.ok(climbGain[kind] === undefined || climbGain[kind] > 0)
    assert.ok(climbLevel(kind, 1) > climbLevel(kind, 20) && climbLevel(kind, 1) < 1)
  }
  assert.ok(climbLevel('thud', 15) > climbLevel('toe', 15))
})

test('a climber hears hands, boots and breath, and is only told the keys', () => {
  const s = { x: 0, z: 0, jump: 0, arms: 1, climb: null }, heard = [], hints = [], strained = []
  let edge
  const player = { climbing: false, surface: () => 0, velocity: () => ({ x: 0, z: 0 }), edgeBelow: () => edge, climbDown: () => !!edge }
  const play = climbPlay({ s, player, sound: kind => heard.push(kind), hint: id => hints.push(id), strain: () => strained.push(1), live: () => heard.push('live') })
  assert.equal(play.arms, null)
  s.climb = { lift: 1, side: 0 }
  play.tell('grab')
  play.tell('hold', { hand: true })
  play.tell('foot', { hand: false })
  play.tell('hold', { hand: true, bark: true })
  assert.deepEqual(heard.splice(0), ['hold', 'hold', 'toe', 'bark'])
  assert.deepEqual(hints.splice(0), ['climb'])
  s.jump = 4
  play.step(.1)
  assert.equal(play.arms, 1)
  assert.equal(play.height, 4)
  s.arms = tired - .1
  let breaths = 0
  for (let t = 0; t < 10; t += .1) play.step(.1)
  breaths = heard.filter(kind => kind === 'pant').length
  assert.ok(breaths > 3 && breaths < 12, breaths)
  assert.ok(Math.abs(play.arms - (tired - .1)) < .01)
  // Arms that will not do it: breath, and a ring that shakes.
  for (const [kind, sound] of [['weak', 'pant'], ['spent', 'pant'], ['fall', 'slip'], ['hang', 'cord'], ['live', 'live']]) {
    heard.length = 0
    play.tell(kind)
    assert.deepEqual(heard, [sound], kind)
  }
  assert.equal(strained.length, 3)
  // On the ground the mark stays until the arms have rested.
  Object.assign(s, { climb: null, jump: 0, arms: .5 })
  play.step(.1)
  assert.equal(play.arms, .5)
  assert.equal(play.height, 0)
  s.arms = 1
  play.step(.1)
  assert.equal(play.arms, null)
  // Whoever only walks against a wall does not ask for a way up.
  heard.length = 0
  s.smooth = 1
  play.step(.1)
  assert.ok(!heard.includes('slip'))
  s.jump = .5
  play.step(.1)
  play.step(.1)
  assert.equal(heard.filter(kind => kind === 'slip').length, 1, 'the hands slide off')
  assert.deepEqual(hints, [])
  assert.ok(!play.edge() && !play.down())
  edge = {}
  assert.ok(play.edge() && play.down())
})
