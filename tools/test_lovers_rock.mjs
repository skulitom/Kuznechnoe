import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cragPlan } from '../src/cragPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { outcropSurface } from '../src/outcrop.js'
import { outlineDistance } from '../src/outline.js'
import {
  bareRock, deadTree, hearth, lilies, loversBirch, loversBlocked, loversBlocks, loversClearing, loversFaces, loversSites, loversTreeHeight,
  poles, rockPines, summit, wayDistance,
} from '../src/loversRockPlan.js'
import { places } from '../src/places.js'
import { walker } from '../src/walk.js'

const raw = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const town = eastMap(structuredClone(raw))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const crags = cragPlan(loversFaces(H), H)
const cliffTop = (x, z) => crags.level(x, z, H(x, z))
const levels = loversSites(H).map((site) => outcropSurface(site, cliffTop).level)
const floor = (x, z) => levels.reduce((y, level) => level(x, z, y), cliffTop(x, z))
const inside = (x, z) => Math.max(...bareRock.map(({ ring }) => outlineDistance(ring, x, z)))

test('the dome has its surveyed height and falls steeply to the north-east', () => {
  // The survey reads 41 to 42.6 m on the bare top. relief.py had left 37 m.
  assert.ok(H(...summit) > 41 && H(...summit) < 42.7, String(H(...summit)))
  assert.ok(H(744, 440) - H(768, 440) > 7.5)
  // The back towards the path is gentler, and the hill leaves the roads at its foot alone.
  assert.ok(H(735, 455) - H(718, 480) < 7.5)
  assert.ok(Math.abs(H(648, 504) - 22.51) < 0.02 && Math.abs(H(740, 754) - H(739, 742)) < 1.5)
})

test('rock stands through the soil inside its outlines and nowhere else', () => {
  let bare = 0, deep = 0
  for (let x = 650; x < 812; x += 1.7)
    for (let z = 390; z < 584; z += 1.7) {
      const d = inside(x, z), over = floor(x, z) - H(x, z)
      if (d > 2.5) { deep++; bare += over > 0.02 }
      if (d < -8 && !crags.near(x, z)) assert.ok(over < 0.02, `${x}, ${z}: ${over}`)
      if (!crags.near(x, z)) assert.ok(over < 1.5, `${x}, ${z}: ${over}`)
    }
  assert.ok(deep > 700 && bare / deep > 0.93, `${bare} of ${deep}`)
})

test('a walker can climb from the mapped path to the top and look around', () => {
  const s = { mode: 'walk', x: 727.9, z: 499.4, yaw: 0, pitch: 0, season: 1 }
  const p = walker(town, s, true, floor, H)
  p.reset()
  for (const [x, z] of [[727, 489], [724, 477], [729, 464], [735, 455], summit]) {
    for (let i = 0; i < 150 && Math.hypot(x - s.x, z - s.z) > 0.6; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      p.step(0.1, 0, -1, false)
    }
    assert.ok(Math.hypot(x - s.x, z - s.z) < 1.2, `stopped at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} before ${x}, ${z}`)
  }
  // The wall is too steep to walk up.
  Object.assign(s, { x: 764.5, z: 437 })
  p.reset()
  for (let i = 0; i < 120; i++) {
    s.yaw = Math.atan2(s.x - 744, s.z - 446)
    p.step(0.1, 0, -1, false)
  }
  assert.ok(floor(s.x, s.z) < 39.5, `climbed to ${floor(s.x, s.z).toFixed(1)}`)
})

test('nothing stands in the way, and what is built keeps off the rock', () => {
  for (const { x, z, r } of loversBlocks()) assert.ok(wayDistance(x, z) > r + 1 || Math.hypot(x - hearth[0], z - hearth[1]) < 1, [x, z, r])
  for (const p of poles) assert.ok(loversBlocked(p.x, p.z) && inside(p.x, p.z) < 0, [p.x, p.z])
  assert.ok(loversBlocked(deadTree.x, deadTree.z) && rockPines.filter((p) => p[2] > 2).every(([x, z]) => loversBlocked(x, z)))
  assert.ok(!loversBlocked(...summit) && !loversBlocked(...hearth) && inside(...hearth) < 1)
  const found = lilies()
  assert.ok(found.length > 300)
  for (const [x, z] of found) assert.ok(inside(x, z) < 0, [x, z])
})

test('the crowns around the hill stay below the eye and the woods farther off keep their height', () => {
  const eye = floor(...summit) + 1.7
  for (let a = 0; a < 6.28; a += 0.2)
    for (let r = 20; r < 150; r += 10) {
      const x = summit[0] + r * Math.cos(a), z = summit[1] + r * Math.sin(a), ground = H(x, z)
      const top = ground + loversTreeHeight(x, z, 19, ground)
      assert.ok(top < eye - 1.4 || top - ground <= 3.21, `${x.toFixed()}, ${z.toFixed()}: ${top.toFixed(1)}`)
    }
  assert.equal(loversTreeHeight(summit[0] + 230, summit[1], 17, 25), 17)
  assert.ok(!loversBirch(summit[0] + 130, summit[1]) && !loversClearing(summit[0] + 100, summit[1]))
  assert.ok(loversClearing(...summit) && loversClearing(725, 485))
})

test('the place opens at the top, facing the lake', () => {
  const place = places.find((p) => p.id === 'lovers-rock')
  assert.equal(place.ru, 'Скала любви')
  assert.ok(Math.hypot(place.walk[0] - summit[0], place.walk[1] - summit[1]) < 12)
})
