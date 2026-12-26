import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4, PerspectiveCamera, Scene } from 'three'
import { animalView } from '../src/animalView.js'
import { livestock } from '../src/backyardLife.js'
import { henYards, watchdogs } from '../src/backyardPlan.js'
import { dice } from '../src/snakePlan.js'

const ground = () => 5
const near = (a, b) => assert.ok(Math.abs(a - b) < .002, `${a} vs ${b}`)
function field(kind) {
  const s = { mode: 'walk', x: 4, z: 4, yaw: 0, crouch: 0, season: 3, timeOfDay: 'daytime', weather: 'clear', freshSnow: 1 }
  const snowDepth = Object.assign(() => .46 * s.freshSnow, { surface: () => ground() + snowDepth() })
  const trees = { each(x, z, r, visit) { visit(x + 1, z + 1, 12) } }
  const edges = () => [{ id: 'elk', x: 4, z: 54, to: 0, seed: .3 }]
  const life = livestock({ ground, trees, snowDepth, edges, random: dice(5), where: (x, z, k) => k === kind }, { yards: !kind })
  const step = (dt = .03) => life.step(s, dt, [], 1000)
  function approach() {
    step()
    const gap = c => Math.hypot(c.x - s.x, c.z - s.z)
    const [c] = life.list.filter(c => c.kind === kind).sort((a, b) => gap(a) - gap(b))
    s.x += .61 * (c.x - s.x)
    s.z += .61 * (c.z - s.z)
    step()
    return c
  }
  return { life, s, step, approach }
}

test('hare paws sink into a drift while the contact shadow stays on top and higher ground still supports them', () => {
  const { life, step, approach } = field('hare'), hare = approach()
  near(hare.y, 5.46 - .029)
  const scene = new Scene(), camera = new PerspectiveCamera(), draw = animalView(scene, () => {}, false)
  camera.position.set(hare.x, hare.y + 1, hare.z + 3)
  draw({ list: [hare], snowFloor: life.snowFloor }, camera, 0)
  const shadow = scene.children[0].children.find(m => m.isInstancedMesh && m.count)
  const mat = new Matrix4()
  shadow.getMatrixAt(0, mat)
  near(mat.elements[13], 5.46 + .014)
  life.explore({ open: () => true, level: ground, drawn: () => 5.7 })
  step(1)
  near(hare.y, 5.7)
})

test('a squirrel keeps its trunk and hand heights and launches from the snow between them', () => {
  const { s, life, step, approach } = field('squirrel'), c = approach()
  assert.equal(c.mode, 'trunk')
  near(c.y, ground() + c.h)
  Object.assign(c, { goal: .25, h: .44 })
  step()
  assert.equal(c.mode, 'forage')
  near(c.y, 5.46 - .012)
  Object.assign(s, { x: c.x + 1, z: c.z, yaw: Math.PI / 2, food: 'semechki', snowLift: .18 })
  assert.equal(life.feed(s), c)
  near(c.from[1], c.y)
  step(.5)
  step(.1)
  assert.equal(c.mode, 'hand')
  near(c.y, ground() + s.snowLift + 1.15)
})

test('an elk presses deeper into powder than a hare on its way past', () => {
  const { s, step, approach } = field('elk')
  s.timeOfDay = 'morning'
  const elk = approach()
  s.z = elk.z - 9
  for (let i = 0; i < 30; i++) {
    step()
    assert.ok(elk.y > 5.2 && elk.y < 5.32)
  }
  assert.ok(elk.speed > 1)
})

test('hens and scattered grain follow settling snow and thaw, including crumbs already on the ground', () => {
  const { s, life, step } = field(), { run } = henYards[1]
  Object.assign(s, { x: run.x, z: run.z, food: 'semechki', snowLift: .18 })
  step()
  const hen = life.list.find(c => c.kind === 'hen')
  near(hen.y, 5.46)
  Object.assign(s, { x: hen.x + 1, z: hen.z, yaw: Math.PI / 2 })
  assert.equal(life.feed(s)?.kind, 'hen')
  for (const q of life.scraps) near(q.from[1], ground() + s.snowLift + 1.1)
  step(.14)
  assert.ok(life.scraps.length && life.scraps.every(q => q.fall > 0 && q.y > q.to[1]))
  step(.6)
  for (const [season, freshSnow, top] of [[3, 1, 5.46], [3, .5, 5.23], [1, .5, 5]]) {
    Object.assign(s, { season, freshSnow })
    step()
    assert.ok(life.scraps.length)
    for (const q of life.scraps) near(q.y, top + .012)
  }
  near(life.list.find(c => c.kind === 'hen').y, 5)
})

test('a watchdog leaves the kennel boards for snow, then bare earth, while its neighbour stays at the door', () => {
  const { life, s, step } = field()
  const place = watchdogs.find(d => d.kind === 'chain'), [x, z] = place.ring
  Object.assign(s, { x: x + 21, z })
  step()
  const dog = life.list.find(c => c.place === place), behind = life.list.find(c => c.place?.kind === 'hole')
  near(dog.y, 5.06)
  near(behind.y, behind.sill - .15 * behind.size)
  Object.assign(s, { x: x - 6 * Math.sin(place.a), z: z + 6 * Math.cos(place.a) })
  for (let i = 0; i < 120; i++) step()
  assert.equal(dog.mode, 'rush')
  assert.ok(dog.y > 5.34 && dog.y < 5.42)
  s.season = 1
  for (let i = 0; i < 50; i++) step()
  near(dog.y, 5)
})
