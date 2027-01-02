import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { firstView, programQueue, visiblePrograms } from '../src/programQueue.js'
import { calm, changePrograms, programKind } from '../src/warmUp.js'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { play } from '../src/gameMode.js'
import { eaves } from '../src/eaves.js'
import { driftingLeaves } from '../src/forestFloor.js'
import { snowDrifts } from '../src/snowDrifts.js'
import { footsteps, pawSteps } from '../src/snowView.js'

// A graphics card that makes two programs at a time, in the order in which it is asked for them. Each material takes
// one program for single things and another one for copies.
function pretendCard() {
  let kept = new Map()
  const asked = [], drawn = []
  const programOf = (material, object) => kept.get(material)?.programs.get(object.isInstancedMesh ? 'copies' : 'single')
  const card = {
    // Some are not ready before the test says so.
    held: new Set(), asked, drawn, info: { programs: [] }, domElement: new EventTarget(),
    properties: { get: material => kept.get(material) },
    // It takes in what it was sent at once, unless the test says how many pauses that takes.
    behind: 0,
    getContext: () => ({
      TIMEOUT_EXPIRED: 'later', flush() {}, deleteSync() {},
      fenceSync: () => ({}),
      clientWaitSync: () => card.behind > 0 ? (card.behind--, 'later') : 'now',
    }),
    make(name, work = 1) {
      const program = {
        name, work, looked: 0,
        isReady() {
          assert.equal(card.behind, 0, 'the question waits for everything that was sent before')
          return program.work <= 0 && !card.held.has(name)
        },
        getUniforms() { assert.ok(program.isReady(), 'nobody asks a program that is still being made'); program.looked++ },
        getAttributes() {},
      }
      asked.push(name)
      this.info.programs.push(program)
      return program
    },
    compile(root) {
      root.traverse(object => {
        assert.ok(Object.hasOwn(object, 'geometry'), 'whatever others are made from is drawn more slowly')
        const { material } = object
        if (!kept.has(material)) kept.set(material, { programs: new Map() })
        const { programs } = kept.get(material), kind = object.isInstancedMesh ? 'copies' : 'single'
        if (!programs.has(kind)) programs.set(kind, this.make(material.name + (kind === 'copies' ? ' copies' : '')))
      })
    },
    // Three starts with new lists after that.
    lose() {
      kept = new Map()
      this.info = { programs: [] }
      this.domElement.dispatchEvent(new Event('webglcontextrestored'))
    },
    work(times = 1) {
      for (; times > 0; times--) for (const program of this.info.programs.filter(p => !p.isReady() && p.usedTimes !== 0).slice(0, 2)) program.work--
    },
    renderBufferDirect(camera, scene, geometry, material, object) {
      const program = programOf(material, object)
      assert.ok(card.stops || !scene || program?.isReady(), 'drawing would stop the page')
      if (program) program.work = 0
      drawn.push(material.name)
    },
  }
  return card
}
const thing = (name, copies = 0) => {
  const material = Object.assign(new T.MeshBasicMaterial(), { name })
  return copies ? new T.InstancedMesh(new T.BoxGeometry(), material, copies) : new T.Mesh(new T.BoxGeometry(), material)
}
// Everything is drawn once, and the names of what was drawn come back.
const scene = new T.Scene()
function picture(card, things, where = scene) {
  card.drawn.length = 0
  for (const object of things) for (const material of [object.material].flat()) card.renderBufferDirect(null, where, object.geometry, material, object, null)
  return card.drawn.join()
}
// The pauses of the visit come when the test says so.
function visit(t) {
  // The simulated GPU and frame budget share one clock. A busy test
  // runner must not turn a single tick into a slow frame or a timeout.
  let clock = 0, waiting = []
  t.mock.method(performance, 'now', () => clock)
  return {
    rest: () => new Promise(resolve => { waiting.push(resolve) }),
    async next() {
      clock++
      const some = waiting
      waiting = []
      for (const go of some) go()
      await new Promise(setImmediate)
      return some.length > 0
    },
  }
}

test('terrain samples link before the survey without submitting the same program for every tile', () => {
  const street = new T.Scene(), camera = new T.PerspectiveCamera()
  const samples = [thing('north'), thing('south')]
  const tiles = samples.flatMap(sample => [sample.clone(), sample.clone()])
  for (const parallel of [false, true]) {
    const card = pretendCard(), submitted = [], { compile } = card
    card.compile = root => { submitted.push(root); compile.call(card, root) }
    const queue = programQueue(card, camera, street, 4)
    const link = visiblePrograms(card, camera, street, () => {})
    function send(objects) {
      if (parallel) {
        for (const object of objects) queue.add(object, () => 0)
        queue.ask(Infinity)
      } else Array.from(link(objects))
    }
    street.clear()
    send(samples)
    assert.deepEqual(card.asked, ['north', 'south'])
    assert.ok(card.info.programs.every(program => !program.looked))
    street.add(...tiles)
    send(parallel ? tiles : undefined)
    assert.equal(submitted.length, 2)
    assert.ok(card.info.programs.every(program => !program.looked))
  }
})

test('a renderer without parallel compilation starts both directions in steps without asking for results', () => {
  const card = pretendCard(), scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const street = thing('street'), row = new T.InstancedMesh(street.geometry, street.material, 2)
  const shop = new T.Group(), empty = thing('not built')
  shop.visible = false
  shop.add(thing('shelf'))
  empty.geometry = new T.BufferGeometry()
  street.position.z = 30
  row.position.z = -30
  scene.add(street, street.clone(), row, shop, empty)
  const dressed = [], link = visiblePrograms(card, camera, scene, object => dressed.push(object))
  const steps = link()
  assert.equal(steps.next().done, false)
  assert.deepEqual(card.asked, ['street'])
  assert.equal(steps.next().done, false)
  assert.deepEqual(card.asked, ['street', 'street copies'])
  assert.ok(steps.next().done)
  assert.ok(link().next().done)
  assert.deepEqual(dressed, [street, row])
  shop.visible = true
  empty.geometry = street.geometry
  assert.equal([...link()].length, 2)
  assert.deepEqual(card.asked, ['street', 'street copies', 'shelf', 'not built'])
  assert.ok(card.info.programs.every(program => program.looked === 0))
})

test('the final fallback pass links hidden samples once before the first visit', () => {
  const card = pretendCard(), scene = new T.Scene(), prepared = []
  const rock = thing('rock'), reeds = thing('reeds'), room = new T.Group()
  const empty = thing('unfinished')
  empty.geometry = new T.BufferGeometry()
  rock.visible = room.visible = false
  room.add(reeds, reeds.clone())
  scene.add(rock, room, empty)
  const link = visiblePrograms(card, null, scene, object => prepared.push(object))
  assert.equal([...link()].length, 0)
  assert.equal([...link([scene], true)].length, 2)
  assert.deepEqual(prepared, [rock, reeds])
  assert.equal(rock.visible, false)
  assert.equal(room.visible, false)
  assert.ok(card.info.programs.every(program => program.looked === 0))

  // A new patch uses the same material and layout as the hidden sample.
  scene.add(reeds.clone())
  rock.visible = room.visible = true
  assert.equal([...link()].length, 0)
  empty.geometry = rock.geometry
  assert.equal([...link([scene], true)].length, 1)
  assert.deepEqual(card.asked, ['rock', 'reeds', 'unfinished'])
})

test('a dry summer start prepares hidden seasonal effects once without showing them', () => {
  const card = pretendCard(), scene = new T.Scene(), prepared = []
  eaves(scene, null, null, true)
  assert.equal(scene.children.length, 0, 'still weather has no drips to prepare')
  eaves(scene, null, null, false)
  driftingLeaves(scene, {}, {}, {})
  snowDrifts(scene, null, null, {})
  footsteps(scene, {}, { material: new T.MeshBasicMaterial() })
  pawSteps(scene, {})
  const effects = scene.children.slice()
  const hidden = thing('unopened shop')
  hidden.visible = false
  scene.add(hidden)
  const link = visiblePrograms(card, null, scene, object => prepared.push(object))
  assert.equal([...link()].length, 5)
  assert.deepEqual(prepared, effects)
  assert.ok(scene.children.every(o => !o.visible))
  for (const effect of effects) effect.visible = true
  assert.equal([...link()].length, 0)
})

test('a batch stops at its time limit and resumes with the next program', t => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4)
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const compile = card.compile.bind(card)
  card.compile = root => { compile(root); now += 10 }
  for (const name of ['wall', 'door', 'roof']) queue.add(thing(name), () => 0)
  queue.ask()
  assert.deepEqual(card.asked, ['wall', 'door'])
  queue.ask()
  assert.deepEqual(card.asked, ['wall', 'door', 'roof'])
})

// When checking order and readiness, let the card decide how much work fits
// in a batch. A pause on a busy test machine must not cut that batch short.
test('the programs of the first picture come before the others, and the large things before the small', () => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4)
  const add = (name, when) => queue.add(thing(name), () => when)
  add('mushroom', 1e6)
  add('fence', 90)
  for (let i = 0; i < 6; i++) add('house ' + i, 0)
  add('tower', 20)
  queue.ask(Infinity)
  const houses = Array.from({ length: 6 }, (_, i) => 'house ' + i)
  assert.deepEqual(card.asked, houses, 'all of the first, and the others have to wait')
  card.work()
  queue.ask(Infinity)
  assert.deepEqual(card.asked, houses, 'four are still in the making')
  card.work()
  queue.ask(Infinity)
  assert.deepEqual(card.asked.slice(6), ['tower', 'fence'])
  // One that turns up late still goes first.
  add('gate', 0)
  queue.ask(Infinity)
  assert.deepEqual(card.asked.slice(8), ['gate'])
  card.work(3)
  queue.ask(Infinity)
  assert.deepEqual(card.asked.slice(9), ['mushroom'])
  assert.ok(card.info.programs.slice(0, 9).every(({ looked }) => looked === 1), 'each is looked over once, as soon as it is there')
})

test('a thing that turns out to be needed at first moves up, and none is asked for twice', () => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4), wall = thing('wall'), far = thing('far'), other = new T.Mesh(wall.geometry, wall.material)
  for (let i = 0; i < 4; i++) queue.add(thing('house ' + i), () => 0)
  queue.add(far, () => 30)
  queue.add(wall, () => 50)
  let looked = 0
  queue.add(other, () => { looked++; return 0 })
  queue.add(wall, () => { looked++; return 70 })
  queue.ask(Infinity)
  assert.deepEqual(card.asked.slice(4), ['wall'])
  assert.equal(looked, 1, 'what is needed at once cannot be needed any sooner')
  card.work(9)
  queue.ask(Infinity)
  queue.add(wall, () => assert.fail())
  // Copies of the same take another program.
  queue.add(new T.InstancedMesh(wall.geometry, wall.material, 2), () => 0)
  queue.ask(Infinity)
  assert.deepEqual(card.asked.slice(5), ['far', 'wall copies'])
})

test('the first picture is drawn as far as it goes, and whatever it lacked is there before the visit begins', async t => {
  const card = pretendCard(), ground = card.make('ground', 12), queue = programQueue(card, null, null, 4)
  const houses = Array.from({ length: 8 }, (_, i) => thing('house ' + i)), hidden = thing('hidden'), surprise = thing('surprise')
  for (const house of houses) queue.add(house, () => 0)
  for (const other of [hidden, surprise]) queue.add(other, () => 1e6)
  queue.guard(scene)
  for (const name of ['house 7', 'surprise']) card.held.add(name)
  const clock = setInterval(() => card.work(), 4), { MessageChannel } = globalThis
  // An open channel would keep the test running.
  globalThis.MessageChannel = undefined
  t.after(() => {
    clearInterval(clock)
    globalThis.MessageChannel = MessageChannel
  })
  // One of a thing that is gone again before it was there.
  Object.assign(card.make('scaffold', Infinity), { usedTimes: 0 })
  await queue.begin()
  assert.ok(ground.isReady(), 'nothing can stand in for the ground')
  queue.arrived(thing('another room'))
  queue.beforeDraw()
  assert.ok(!card.asked.includes('another room'), 'keep the partial opening focused on the first view')
  const before = picture(card, [...houses, surprise])
  assert.ok(before.startsWith('house 0') && !before.includes('house 7') && !before.includes('surprise'), before)
  assert.ok(queue.there(houses[0]) && !queue.there(houses[7]))
  // Shadows and other scenes have programs of their own.
  assert.equal(picture(card, [thing('shade')], null), 'shade')
  card.held.clear()
  assert.equal(await queue.complete(), true)
  assert.equal(picture(card, [...houses, surprise]), [...houses.map(({ material }) => material.name), 'surprise'].join())
  assert.equal(queue.news, false, 'the caller draws again anyway')
  assert.equal(await queue.complete(), false)
})

test('after the start only a few are made at a time, whatever comes into view goes first, and a picture follows', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 6, rest), things = Array.from({ length: 9 }, (_, i) => thing('thing ' + i))
  const making = () => card.info.programs.filter(p => !p.isReady()).length
  things.forEach((it, i) => queue.add(it, () => 20 + i))
  queue.guard(scene)
  await queue.complete()
  await next()
  await next()
  assert.deepEqual([card.asked.length, making()], [3, 3], 'half of six processors')
  assert.equal(picture(card, things.slice(6)), '')
  await next()
  assert.deepEqual([card.asked.length, making()], [5, 5], 'they make haste while something is lacking')
  let told = 0
  for (let i = 0; i < 40; i++) {
    if (i % 2) card.work()
    await next()
    if (queue.news) {
      told++
      queue.news = false
    }
  }
  assert.deepEqual(card.asked, [0, 1, 2, 6, 7, 8, 3, 4, 5].map(i => 'thing ' + i))
  assert.ok(told >= 1 && told <= 3, 'only when something has come that a picture lacked')
  assert.equal(picture(card, things).split(',').length, 9)
  assert.equal(await next(), false, 'nobody asks for more pauses')
})

test('during the visit nobody asks about programs while the graphics card has much to take in', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest), post = thing('post')
  await queue.complete()
  card.behind = 7
  queue.add(post, () => 5)
  for (let i = 0; i < 7; i++) {
    await next()
    assert.deepEqual(card.asked, [], 'a street is on its way')
  }
  await next()
  assert.deepEqual(card.asked, ['post'])
  card.work()
  await next()
  assert.ok(queue.there(post))
})

test('a graphics card counts as calm once it gets through everything at once, and one that never does is asked in the end', async () => {
  let clock = 0, late = 0, marks = 0
  const now = () => clock, rest = async () => { clock += 10 }
  const gl = { TIMEOUT_EXPIRED: 0, flush() {}, deleteSync() {}, fenceSync: () => (marks++, {}), clientWaitSync: () => late-- > 0 ? 0 : 1 }
  await calm(gl, rest, now)
  assert.deepEqual([clock, marks], [10, 1])
  late = 9
  await calm(gl, rest, now)
  assert.deepEqual([clock, marks], [10 + 100 + 10, 3], 'after a long wait more may have come, so it looks again')
  await calm({ ...gl, clientWaitSync: () => clock % 60 ? 0 : 1 }, rest, now)
  assert.ok(clock >= 1120 && clock < 1300, clock)
  // One that is lost gives no marks.
  const before = clock
  await calm({ ...gl, fenceSync: () => null }, rest, now)
  assert.equal(clock, before + 10)
})

test('whatever nobody has asked for yet comes first when it turns up in a picture', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest), shelf = thing('shelf'), wall = thing('wall')
  queue.guard(scene)
  queue.add(wall, () => 0)
  await queue.complete()
  await next()
  card.work()
  await next()
  assert.equal(picture(card, [wall, shelf]), 'wall', 'somebody has walked into a shop')
  await next()
  assert.deepEqual(card.asked, ['wall', 'shelf'])
  assert.ok(!queue.there(shelf) && !queue.news)
  card.work()
  await next()
  assert.ok(queue.there(shelf) && queue.news)
  assert.equal(picture(card, [wall, shelf]), 'wall,shelf')
  // It asks again as soon as there is something else.
  queue.add(thing('cat'), () => 5)
  await next()
  assert.deepEqual(card.asked, ['wall', 'shelf', 'cat'])
})

test('after the queue drains, a new action links outside the draw and checks the answer only once the frame finishes', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const wall = thing('wall'), food = thing('ice cream'), strip = thing('strip')
  queue.guard(scene)
  queue.add(wall, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  await queue.complete()
  assert.equal(await next(), false)
  for (const item of [food, strip]) {
    queue.news = false
    const before = card.asked.length
    assert.equal(picture(card, [wall, item, item]), 'wall')
    assert.equal(card.asked.length, before, 'never compile inside a render')
    card.behind = 3
    await Promise.resolve()
    assert.equal(card.asked.length, before + 1)
    const program = card.info.programs.at(-1)
    assert.equal(program.name, item.material.name)
    for (let i = 0; i < 3; i++) {
      await next()
      assert.equal(program.looked, 0)
      assert.equal(queue.news, false)
    }
    card.work()
    await next()
    assert.equal(program.looked, 1)
    assert.ok(queue.news && queue.there(item))
    assert.equal(picture(card, [wall, item]), 'wall,' + item.material.name)
    assert.equal(await next(), false)
  }
})

test('a visible pane keeps its checked program while another use of its glass is linking', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const pane = thing('glass'), shelf = new T.Mesh(pane.geometry.clone().deleteAttribute('normal'), pane.material)
  // Three stores the current program on the material. Compiling sets it
  // even when nothing has been drawn yet. Changing vertex normals alone
  // does not prompt Three to look for a different program at draw time.
  const props = { programs: new Map() }, key = g => g.attributes.normal ? 'window' : 'case'
  card.properties.get = () => props
  card.compile = root => root.traverse(({ geometry }) => {
    const slot = key(geometry)
    props.currentProgram = card.make(slot)
    props.programs.set(slot, props.currentProgram)
  })
  card.renderBufferDirect = (camera, scene, geometry, material) => {
    if (props.version !== material.version) {
      props.currentProgram = props.programs.get(key(geometry))
      props.version = material.version
    }
    assert.equal(props.currentProgram.looked, 1, 'drawing must not ask the driver for unchecked uniforms')
    card.drawn.push(props.currentProgram.name)
  }
  queue.guard(scene)
  queue.add(pane, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  await queue.complete()
  assert.equal(picture(card, [pane, shelf]), 'window')
  await Promise.resolve()
  assert.equal(props.currentProgram.name, 'case')
  assert.equal(props.currentProgram.looked, 0)
  assert.equal(picture(card, [pane, shelf]), 'window')
  card.work()
  await next()
  assert.ok(queue.there(shelf) && queue.news)
})

test('a new material using a checked program can appear next frame even on a busy card', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const first = thing('paper'), second = thing('other paper')
  queue.guard(scene)
  queue.add(first, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  await queue.complete()
  const linked = card.properties.get(first.material).programs, compile = card.compile
  card.compile = root => {
    compile.call(card, root)
    card.properties.get(second.material).programs = linked
    card.info.programs.pop()
  }
  card.behind = 10
  assert.equal(picture(card, [second]), '')
  await Promise.resolve()
  assert.equal(await next(), false, 'no extra fence or polling')
  assert.equal(card.behind, 10)
  assert.ok(queue.news && queue.there(second))
  assert.equal(card.info.programs[0].looked, 1)
  card.behind = 0
  assert.equal(picture(card, [second]), 'other paper')
})

test('the opening update can add a second coat without redrawing the street and its reflection', async t => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4, async () => card.work())
  visit(t)
  queue.guard(scene)
  queue.arrived(thing('hidden room'))
  queue.add(thing('first coat'), () => 0)
  await queue.begin(true)
  const first = card.info.programs[0]
  const dog = thing('dog')
  const calls = []
  card.make = name => { calls.push(name); return first }
  card.behind = 10
  queue.arrived(dog)
  queue.beforeDraw()
  assert.deepEqual(calls, ['dog'])
  assert.equal(card.behind, 10, 'do not poll a busy card before drawing')
  assert.equal(first.looked, 1)
  card.behind = 0
  assert.equal(picture(card, [dog]), 'dog')
  assert.equal(await queue.complete(), false)
})

test('a new program discovered in the opening update still waits for a complete picture', async t => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4, async () => card.work())
  visit(t)
  queue.guard(scene)
  await queue.begin(true)
  const late = thing('new shape')
  queue.arrived(late)
  queue.beforeDraw()
  assert.deepEqual(card.asked, ['new shape'])
  assert.equal(picture(card, [late]), '')
  assert.equal(await queue.complete(), true)
  assert.equal(picture(card, [late]), 'new shape')
  assert.equal(card.info.programs[0].looked, 1)
})

test('a newly attached coat can use its checked program in the first picture', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const first = thing('hare'), second = thing('dog')
  queue.guard(scene)
  queue.add(first, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  await queue.complete()
  // The second coat needs its own uniforms, with the very same program.
  const program = card.info.programs[0]
  let calls = 0
  card.make = () => { calls++; return program }
  card.behind = 10
  second.visible = false
  queue.arrived(second)
  queue.arrived(new T.Mesh(second.geometry, second.material))
  assert.equal(calls, 0, 'light the coat before selecting its program')
  queue.beforeDraw()
  await Promise.resolve()
  assert.equal(calls, 1)
  assert.equal(await next(), false)
  assert.equal(card.behind, 10)
  assert.equal(program.looked, 1)
  card.behind = 0
  second.visible = true
  assert.equal(picture(card, [second]), 'dog')
  assert.equal(queue.news, false, 'nothing missing from this picture')
})

test('new coats can share a checked program while a previous street fills the queue', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 6, rest)
  const hare = thing('hare'), dog = thing('dog'), cat = thing('cat')
  queue.guard(scene)
  queue.add(hare, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  const checked = card.info.programs[0], { make } = card
  for (const name of ['wall', 'road', 'glass', 'distant']) queue.add(thing(name), () => 10)
  await queue.complete()
  await next()
  assert.deepEqual(card.asked, ['hare', 'wall', 'road', 'glass'])
  card.behind = 8
  card.make = name => ['dog', 'cat'].includes(name) ? checked : make.call(card, name)
  queue.arrived(dog)
  queue.arrived(cat)
  queue.beforeDraw()
  assert.ok(queue.there(dog) && queue.there(cat))
  assert.equal(card.asked.length, 4, 'the spare slot is not for distant work')
  queue.arrived(thing('fence'))
  queue.arrived(thing('sign'))
  queue.beforeDraw()
  assert.deepEqual(card.asked.slice(4), ['fence'], 'at most one extra link')
  queue.arrived(thing('road sign'))
  queue.beforeDraw()
  assert.deepEqual(card.asked.slice(4), ['fence'], 'another picture does not open another slot')
  assert.equal(card.behind, 8, 'no wait or poll')
  assert.equal(checked.looked, 1)
  card.behind = 0
  assert.equal(picture(card, [dog, cat]), 'dog,cat')
  card.work(2)
  await next()
  assert.deepEqual(card.asked.slice(4), ['fence', 'road sign', 'sign', 'distant'])
  card.work(2)
  await next()
})

test('after a turn, missed objects come before new ones and unseen leftovers come last', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  queue.guard(scene)
  await queue.complete()
  const old = thing('old'), missed = thing('missed'), dog = thing('dog')
  for (const mesh of [thing('road'), thing('wall'), old, missed]) queue.arrived(mesh)
  queue.beforeDraw()
  assert.deepEqual(card.asked, ['road', 'wall'])
  queue.arrived(dog)
  queue.beforeDraw()
  assert.deepEqual(card.asked, ['road', 'wall', 'dog'])
  assert.equal(picture(card, [missed]), '')
  queue.arrived(thing('cat'))
  queue.beforeDraw()
  assert.deepEqual(card.asked, ['road', 'wall', 'dog', 'missed'])
  card.work(2)
  await next()
  await next()
  assert.deepEqual(card.asked.slice(4), ['cat', 'old'])
  card.work()
  await next()
  assert.equal(picture(card, [dog, missed, old]), 'dog,missed,old')
})

test('checking new arrivals yields to the picture after a costly submission', async t => {
  let clock = 0
  const card = pretendCard(), queue = programQueue(card, null, null, 4)
  const first = thing('shelf'), second = thing('boxes'), { compile } = card
  t.mock.method(performance, 'now', () => clock)
  card.compile = root => { compile.call(card, root); clock += 5 }
  queue.guard(scene)
  await queue.complete()
  queue.arrived(first)
  queue.arrived(second)
  queue.beforeDraw()
  assert.deepEqual(card.asked, ['shelf'])
  assert.equal(picture(card, [first, second]), '')
  await Promise.resolve()
  assert.deepEqual(card.asked, ['shelf', 'boxes'])
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [first, second]), 'shelf,boxes')
})

test('an unchecked arrival still waits for the real program outside the render', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const item = thing('ice cream'), absent = thing('absent')
  queue.guard(scene)
  queue.arrived(absent)
  await queue.complete()
  queue.arrived(item)
  queue.arrived(thing('not ready'))
  queue.beforeDraw()
  assert.ok(!card.asked.includes('absent'), 'no backlog from loading')
  const program = card.info.programs[0]
  assert.equal(program.name, 'ice cream')
  assert.equal(picture(card, [item]), '')
  assert.equal(program.looked, 0)
  await Promise.resolve()
  card.work()
  await next()
  assert.ok(queue.news && queue.there(item))
  assert.equal(picture(card, [item]), 'ice cream')
  assert.equal(program.looked, 1)
  queue.arrived(thing('lost'))
  card.lose()
  queue.beforeDraw()
  assert.ok(!card.asked.includes('lost'))
})

test('each material of a thing and each kind of thing waits for its own program', async () => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4), wall = thing('wall'), row = new T.InstancedMesh(wall.geometry, wall.material, 3), house = thing('door')
  house.material = [wall.material, house.material]
  queue.add(wall, () => 0)
  queue.guard(scene)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  queue.add(row, () => 0)
  queue.add(house, () => 0)
  assert.equal(picture(card, [wall, row, house]), 'wall,wall', 'the wall and the wall of the house')
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [wall, row, house]), 'wall,wall,wall,door')
  // Copies of the door that nobody has asked for.
  const doors = new T.InstancedMesh(house.geometry, house.material[1], 2)
  assert.equal(picture(card, [doors]), '')
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [doors]), 'door')
})

test('turning back to an object with a new material waits for the new program', () => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4), house = thing('plaster')
  queue.guard(scene)
  queue.add(house, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [house]), 'plaster')
  const old = house.material
  house.material = thing('stone').material
  assert.equal(picture(card, [house]), '')
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [house]), 'stone')
  house.material = old
  assert.equal(picture(card, [house]), 'plaster')
  assert.deepEqual(card.asked, ['plaster', 'stone'])
})

test('a surface drawn for the first time during a change to night still has a ready program', async () => {
  const card = pretendCard(), camera = new T.PerspectiveCamera(), street = new T.Scene()
  const wall = thing('wall'), { material } = wall, materials = outdoorMaterials(atmosphere(), false)
  street.add(wall)
  materials.prepare(material)
  sceneOutput(card, materials.prepare, materials.variant).attach(street)
  const key = m => m.customProgramCacheKey()
  const shader = m => {
    const source = { ...T.ShaderLib.basic, uniforms: {} }
    m.onBeforeCompile(source, card)
    return source.fragmentShader
  }
  const day = key(material), queue = programQueue(card, camera, street, 4)
  // Compiled and queued for a background upload, but not drawn yet.
  queue.add(wall, () => 0)
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.ok(queue.there(wall))
  let night, frames = 0, dayDraws = 0
  card.compile = root => root.traverse(({ material: copy }) => {
    assert.notEqual(copy, material)
    assert.match(shader(copy), /groundMist\(/)
    night = card.make(key(copy), 3)
    assert.notEqual(night.name, day)
  })
  // Three looks up the key again on first use and reads uniforms synchronously.
  card.renderBufferDirect = (camera, scene, shape, m) => {
    if (key(m) !== day) night.getUniforms()
    else {
      dayDraws++
      assert.doesNotMatch(shader(m), /groundMist\(/)
    }
  }
  queue.guard(street)
  const change = materials.mistPrograms()
  await changePrograms(card, street, camera, change, async () => {
    frames++
    picture(card, [wall], street)
    card.work()
  }, () => 0, 2)
  assert.equal(frames, 3)
  assert.equal(dayDraws, frames, 'the street stays in sight throughout')
  assert.equal(key(material), night.name)
  assert.match(shader(material), /groundMist\(/)
  picture(card, [wall], street)
  assert.equal(night.looked, 2)
  assert.equal(materials.mistPrograms(), undefined)
})

test('night programs wait for queued draws and leave concurrent room programs alone', async t => {
  // Only the fake driver advances the fence, even on a busy test runner.
  t.mock.method(performance, 'now', () => 0)
  const card = pretendCard(), street = new T.Scene(), camera = new T.PerspectiveCamera()
  street.add(thing('brick'), thing('glass'), thing('sign'))
  const night = [], gl = card.getContext(), { fenceSync } = gl
  card.properties = new WeakMap()
  let room, fences = 0
  card.getContext = () => gl
  gl.fenceSync = () => { fences++; return fenceSync() }
  card.compile = root => root.traverse(({ material }) => {
    // Force a frame between batches, as the first one is still linking.
    const program = card.make(material.name, night.length ? 0 : 1)
    card.properties.set(material, { programs: new Map([[material.name, program]]) })
    night.push(program)
  })
  card.behind = 3
  await changePrograms(card, street, camera, () => true, async () => {
    assert.ok(!room, 'only the first program needs another frame')
    night[0].work = 0
    room = card.make('door', 0)
    card.behind = 2
  }, () => 0, 2)
  assert.equal(fences, 3, 'one fence for both ready results, another after a frame or more submissions')
  assert.equal(room.looked, 0)
  assert.deepEqual(night.map(program => program.looked), [1, 1, 1])
})

test('mist can finish after a context reset without asking the old programs for uniforms', async () => {
  for (const restored of [true, false]) {
    const card = pretendCard(), street = new T.Scene(), materials = outdoorMaterials(atmosphere(), false)
    const brick = thing('brick'), sign = thing('sign')
    street.add(brick, sign)
    for (const m of [brick.material, sign.material]) materials.prepare(m)
    let lost = false
    const gl = card.getContext()
    gl.isContextLost = () => lost
    card.getContext = () => gl
    card.compile = () => {
      const old = card.make('mist', 0)
      old.isReady = () => assert.fail('stale program')
    }
    let clock = 0
    await changePrograms(card, street, new T.PerspectiveCamera(), materials.mistPrograms(), async () => {
      if (restored) card.lose()
      else lost = true
    }, () => clock += 3, 2)
    assert.deepEqual(card.asked, ['mist'])
    for (const m of [brick.material, sign.material]) {
      assert.equal(materials.variant(m), '-mist')
      assert.equal(m.version, 1)
    }
  }
})

test('a material arriving while the new programs are in flight keeps its first key', () => {
  const street = new T.Scene(), materials = outdoorMaterials(atmosphere(), false)
  sceneOutput({}, materials.prepare, materials.variant).attach(street)
  const change = materials.mistPrograms()
  const parcel = thing('parcel')
  parcel.material.userData.late = true
  street.add(parcel)
  const key = parcel.material.customProgramCacheKey(), source = { ...T.ShaderLib.basic, uniforms: {} }
  parcel.material.onBeforeCompile(source, {})
  change.enable()
  assert.equal(parcel.material.customProgramCacheKey(), key)
  assert.match(source.fragmentShader, /groundMist\(/)
})

test('each combination of shader inputs has its own program kind', () => {
  const kinds = new Set()
  for (const itemSize of [0, 3, 4]) for (let flags = 0; flags < 64; flags++) {
    const attributes = { color: itemSize ? { itemSize } : null, normal: flags & 1, tangent: flags & 2, uv1: flags & 4 }
    kinds.add(programKind({ geometry: { attributes }, isInstancedMesh: !!(flags & 8), instanceColor: flags & 16, isSkinnedMesh: !!(flags & 32) }))
  }
  assert.equal(kinds.size, 3 * 64)
})

test('a moving part and its rigid surround can use the same material without sharing a program', () => {
  const still = thing('tin'), press = thing('button')
  press.material = still.material
  const morph = press.geometry.morphAttributes
  morph.position = [press.geometry.attributes.position.clone()]
  const card = pretendCard(), link = visiblePrograms(card, null, scene, () => {})
  const prepared = []
  card.compile = root => root.traverse(o => prepared.push(o))
  Array.from(link([still, press, still, press]))
  assert.deepEqual(prepared, [still, press])
  const keys = new Set([programKind(still), programKind(press)])
  morph.position.push(morph.position[0])
  keys.add(programKind(press))
  morph.normal = morph.position
  keys.add(programKind(press))
  morph.color = morph.position
  keys.add(programKind(press))
  assert.equal(keys.size, 5)
})

test('the ground has no hole while one of its programs is still being made', async t => {
  const { rest, next } = visit(t), card = pretendCard(), queue = programQueue(card, null, null, 4, rest)
  const [near, far, other] = ['near', 'far', 'other'].map(name => thing(name)), grounds = [far.material, near.material]
  for (const material of grounds) material.standIns = grounds
  card.held.add('far')
  queue.guard(scene)
  queue.add(near, () => 0)
  queue.add(far, () => 0)
  queue.add(other, () => 0)
  assert.equal(picture(card, [near, far, other]), '', 'nothing is ready yet')
  queue.ask(Infinity)
  card.work(3)
  queue.ask(Infinity)
  assert.equal(picture(card, [near, far, other]), 'near,near,other')
  let whole = false
  queue.complete().then(() => { whole = true })
  await next()
  assert.ok(!whole, 'the first picture still waits for the right one')
  card.held.clear()
  await next()
  await next()
  assert.ok(whole)
  assert.equal(picture(card, [near, far, other]), 'near,far,other')
})

test('a thing that has no shape yet is asked for only once it has one, and is not drawn before', async () => {
  const card = pretendCard(), queue = programQueue(card, null, null, 4), angel = thing('snow'), wall = thing('wall'), { geometry } = angel
  queue.guard(scene)
  angel.geometry = new T.BufferGeometry()
  queue.add(angel, () => 0)
  queue.add(wall, () => 0)
  queue.ask(Infinity)
  assert.deepEqual(card.asked, ['wall'])
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [angel, wall]), 'wall')
  queue.whole = true
  assert.equal(picture(card, [angel, wall]), 'wall', 'three.js would make a program for it on the spot')
  queue.whole = false
  angel.geometry = geometry
  queue.add(angel, () => 0)
  assert.ok(!queue.there(angel))
  assert.equal(picture(card, [angel, wall]), 'wall')
  queue.ask(Infinity)
  card.work()
  queue.ask(Infinity)
  assert.equal(picture(card, [angel, wall]), 'snow,wall')
})

test('a whole picture waits for its programs, and a graphics card that lost them all makes them while it draws', async t => {
  const { rest, next } = visit(t)
  for (const change of [(card, queue) => { queue.whole = true }, card => card.lose()]) {
    const card = pretendCard(), queue = programQueue(card, null, null, 4, rest), things = ['one', 'two', 'three'].map(name => thing(name)), late = thing('late')
    for (const it of things) queue.add(it, () => 0)
    queue.guard(scene)
    queue.ask(Infinity)
    assert.equal(picture(card, things), '')
    change(card, queue)
    card.stops = true
    assert.equal(picture(card, things), 'one,two,three')
    // The rooms still get theirs in the pauses.
    const pauses = async () => { for (let i = 0; i < 4; i++) {
      card.work()
      await next()
    } }
    await Promise.all([queue.complete(), pauses()])
    queue.add(late, () => 0)
    assert.equal(queue.there(late), false)
    await pauses()
    assert.equal(queue.there(late), true)
  }
})

test('what stands ahead or looks large from where the visit begins is needed first', () => {
  const box = new T.BoxGeometry(2, 2, 2).toNonIndexed()
  const at = (x, z, size = 1) => {
    const it = new T.Mesh(box.clone())
    it.position.set(x, 0, z)
    it.scale.setScalar(size)
    return it
  }
  // Looking north, along the negative z. A link to a place says no more than this.
  const walk = { mode: 'walk', x: 100, z: 200, yaw: 0 }, soon = firstView([walk], 1.6), last = 1e6
  assert.equal(soon(at(100, -900)), 0, 'far ahead')
  assert.equal(soon(at(170, 150)), 0, 'at the edge of the view')
  assert.equal(soon(at(100, 210)), 0, 'right behind')
  assert.equal(soon(at(100, 500, 30)), 0, 'a tower behind')
  const shed = soon(at(100, 300)), barn = soon(at(100, 300, 2)), stone = soon(at(100, 300, .1))
  assert.ok(barn > 15 && barn < shed && shed < stone, [barn, shed, stone].join())
  const room = new T.Group().add(at(0, 0))
  room.position.set(100, 0, 190)
  assert.equal(soon(room.children[0]), 0, 'it stands where its group stands')
  room.visible = false
  const inside = soon(room.children[0]), elsewhere = soon(Object.assign(at(100, 300), { visible: false }))
  assert.ok(inside > 15 && inside < barn && elsewhere > shed && elsewhere < stone, [inside, elsewhere].join())
  const anywhere = Object.assign(at(100, 300), { frustumCulled: false })
  assert.equal(soon(anywhere), 0, 'nobody knows where it is')
  anywhere.visible = false
  assert.equal(soon(anywhere), last)
  // Many copies stand somewhere else than their shape.
  const trees = new T.InstancedMesh(box.clone(), undefined, 40)
  for (let i = 0; i < 40; i++) trees.setMatrixAt(i, new T.Matrix4().makeTranslation(100 + i / 10, 0, 1500))
  assert.ok(soon(trees) > 15)
  for (let i = 0; i < 40; i++) trees.setMatrixAt(i, new T.Matrix4().makeTranslation(100 + 100 * (i % 2), 0, 1500 - 40 * i))
  assert.equal(soon(trees), 0)
  trees.count = 0
  assert.equal(soon(trees), last)
  assert.equal(soon(new T.Mesh()), 0, 'an empty shape may turn out to be anywhere')
  assert.equal(trees.boundingSphere, null, 'three.js still has to measure them when they are complete')
  const hill = at(100, 300)
  soon(hill)
  assert.equal(hill.geometry.boundingSphere, null)
  // From above the eye is behind the place that it looks at, and high up.
  const eye = { mode: 'aerial', x: 100, z: 200, yaw: 0, pitch: .5, r: 700 }, above = firstView([eye], 1.6)
  assert.equal(above(at(100, 210)), 0)
  assert.equal(above(at(100, 700)), 0)
  assert.ok(above(at(100, 900)) > 100)
  // From there somebody may go on to a walk at another place.
  const next = { mode: 'walk', x: 100, z: 2000, yaw: 0 }, both = firstView([eye, next], 1.6)
  assert.deepEqual([both(at(100, 210)), both(at(100, 1900)), both(at(100, 2010))], [0, 1, 1])
  assert.equal(both(at(100, 2300)), 1 + firstView([next], 1.6)(at(100, 2300)))
  // Without a place anything may be in the picture.
  assert.equal(firstView([], 1.6)(Object.assign(at(0, 0), { visible: false })), 0)
})

test('software finishes even offscreen program checks before the opening walk', async () => {
  const card = pretendCard(), ground = card.make('ground', 3)
  let pauses = 0
  const queue = programQueue(card, null, null, 4, async () => {
    assert.ok(++pauses < 30, 'loading should finish')
    card.work()
  })
  queue.whole = true
  const street = Array.from({ length: 12 }, (_, i) => thing('street ' + i))
  street.forEach((mesh, i) => queue.add(mesh, () => i ? 1e6 : 0))
  await queue.begin(true)
  assert.equal(ground.looked, 1)
  assert.equal(card.asked.length, 13)
  assert.ok(street.every(queue.there))
  assert.ok(card.info.programs.every(p => p.looked === 1))
  const before = pauses
  await queue.finish()
  assert.equal(await queue.complete(), false)
  assert.equal(pauses, before, 'no leftover polling alongside the first frame')
})

test('night vision follows the walker and expires without changing a program or the lake', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const scene = new T.Scene(), output = sceneOutput({})
  const compile = () => {
    const mat = new T.MeshLambertMaterial()
    scene.add(new T.Mesh(new T.BoxGeometry(), mat))
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    mat.onBeforeCompile(shader)
    return { mat, shader }
  }
  output.attach(scene)
  const { mat, shader } = compile()
  const key = mat.customProgramCacheKey(), version = mat.version
  const { nightSight, toScreen } = shader.uniforms
  const walk = { mode: 'walk', timeOfDay: 'night', season: 2, nightVision: 30 }
  const level = overrides => {
    output.updateSight({ ...walk, ...overrides })
    return nightSight.value
  }
  assert.equal(nightSight.value, 0)
  assert.equal(level(), 1)
  assert.equal(compile().shader.uniforms.nightSight, nightSight)
  assert.match(shader.fragmentShader, /if \(toScreen\)\s*\{\s*if \(nightSight > 0\.\)/)
  scene.onBeforeRender({ getRenderTarget: () => ({}) })
  assert.equal(toScreen.value, false)
  scene.onAfterRender()
  assert.equal(toScreen.value, true)
  assert.equal(level({ season: 1 }), .5)
  assert.equal(level({ nightVision: 1 }), .5)
  for (const state of [{ nightVision: 0 }, { mode: 'photo' }, { target: {} }, { timeOfDay: 'daytime' }])
    assert.equal(level(state), 0)
  play('explore')
  assert.equal(level(), 0)
  assert.equal(mat.customProgramCacheKey(), key)
  assert.equal(mat.version, version)
})
