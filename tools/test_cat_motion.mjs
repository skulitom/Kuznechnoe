import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { catPaths } from '../src/catPaths.js'
import { offPath } from '../src/sharedCats.js'
import { dice } from '../src/synth.js'

const home = cats[0], dt = 1 / 60
const walker = { mode: 'walk', x: home.x + 3, z: home.z + 2.5, yaw: 0, pitch: .5, season: 1 }
const street = () => neighbourhoodCats(new T.Scene(), () => 0, undefined, dice(5))
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('a visiting cat steps down from the paving as it rejoins its path', () => {
  const cats = street()
  cats.explore({ open: () => true, level: () => .3, drawn: () => .3 })
  let visited = false, back = 0
  for (let i = 0; i < 90 / dt; i++) {
    const last = cats.at(0)
    cats.step(walker, dt)
    const at = cats.at(0)
    assert.ok(Math.abs(at.y - last.y) < .05, 'step height ' + (at.y - last.y))
    if (cats.status(walker).visiting) visited = true
    else if (visited && ++back === 30) {
      assert.ok(Math.abs(at.y - .36 - home.lift) < .005, 'both paws settle on the street')
      return
    }
  }
  assert.fail('expected a visit and return')
})

const guest = { ...walker, x: home.x, z: home.z + 5 }
const [first] = catPaths(cats).get(home.name)
const road = (at, rest = 0) => [0, 0, 1, at, rest, 400, 1, 0, 0]
const away = metres => [...road(0, 18), offPath + Math.round(10 * (home.x + metres)), offPath + Math.round(10 * home.z)]

function follow(cats, row, seconds, joining = false) {
  for (let i = 0; i < seconds / dt; i++) {
    const last = cats.at(0)
    if (i % 12 === 0) cats.hear([row], guest, joining)
    assert.equal(apart(cats.at(0), last), 0, 'a new position is a destination')
    cats.step(guest, dt, [], false)
    const step = apart(cats.at(0), last)
    assert.ok(step <= 3.6 * dt, 'single step ' + step)
  }
}

test('visible cats walk the last few centimetres back onto the street', () => {
  const cats = street()
  cats.step(guest, dt, [], false)
  cats.hear([away(0)], guest)
  follow(cats, road(2, 10), 3)
  assert.ok(!cats.status(guest).visiting)
  assert.ok(Math.abs(apart(cats.at(0), home) - .2) < .005)
})

test('repeated corrections never teleport a cat in view, on or off its path', () => {
  for (const row of [road(85, 20), away(22)]) {
    const cats = street()
    cats.step(guest, dt, [], false)
    follow(cats, row, 15)
    const goal = row.length > 9 ? { x: home.x + 22, z: home.z } : first.path.getPointAt(8.5 / first.length)
    assert.ok(apart(cats.at(0), goal) < .4)
  }
})

test('joining a walk gives each cat one starting place, even across several messages', () => {
  const cats = street()
  cats.hear([road(0)], guest, true)
  follow(cats, away(4), 2, true)
  const progress = apart(cats.at(0), home)
  assert.ok(progress > 1 && progress < 4)
})

test('street cats brake smoothly at tight turns and rests, and walk through gentle bends', () => {
  for (const fps of [30, 60, 120]) {
    const cats = street(), s = { ...walker, x: 0, z: 0, season: 3, weather: 'snow', timeOfDay: 'night' }
    cats.step(s, 0)
    let last = cats.locations(), speeds = last.map(() => 0), crossed = false
    for (let i = 0; i < 48 * fps; i++) {
      cats.step(s, 1 / fps)
      const now = cats.locations()
      now.forEach((c, k) => {
        const speed = fps * apart(c, last[k])
        assert.ok(Math.abs(speed - speeds[k]) < 8 / fps, `${c.name} at ${fps} fps: ${speeds[k]} to ${speed}`)
        speeds[k] = speed
      })
      if (apart(now[0], first.path.points.at(-1)) < .1) {
        crossed = true
        assert.ok(speeds[0] > .35, 'no pause at the forecourt')
      }
      last = now
    }
    assert.ok(crossed)
  }
})

test('slow shared walks keep moving between rounded position updates', () => {
  const cats = street()
  for (let i = 0; i < 6 / dt; i++) {
    if (i % 12 === 0) cats.hear([[...road(0), offPath + Math.round(10 * (home.x + .25 * i * dt)), offPath + Math.round(10 * home.z)]], guest, i === 0)
    const last = cats.at(0)
    cats.step(guest, dt, [], false)
    if (i > 2 / dt) {
      const pace = apart(last, cats.at(0)) / dt
      assert.ok(pace > .15 && pace < .35, 'pace ' + pace)
    }
  }
})
