import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Texture, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { choose } from '../src/offers.js'
import { railwayTarget, ticketTrays } from '../src/railwayLead.js'
import { stationPoint } from '../src/railwayPath.js'
import {
  onSamovarSide, samovarAt, samovarGlass, samovarStamp, samovarTap, samovarTarget, samovarYaw,
} from '../src/samovarPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { ticketHall } from '../src/ticketHall.js'
import { hallLevel, ticketBlocked } from '../src/ticketPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const here = (u = .67, w = .25) => ({ mode: 'walk', bob: 0, stairStep: 0, ...stationPoint(u, w) })
const fittings = [samovarTap, samovarStamp, samovarGlass]

test('the base and glass rest on the window shelf with the tap inside the existing collision margin', () => {
  const room = new Scene()
  ticketHall(room, () => new Texture())
  room.updateMatrixWorld()
  for (const [at, radius] of [[samovarAt, .118], [samovarGlass, .068]]) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + samovarYaw
      const from = new Vector3(at.x + radius * Math.sin(a), samovarAt.y + .12, at.z + radius * Math.cos(a))
      const [shelf] = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(room)
      assert.ok(Math.abs(shelf.point.y - samovarAt.y) < .0001)
    }
  }
  assert.ok(ticketBlocked(samovarTap.x, samovarTap.z, {}))
  const forward = new Vector3(Math.sin(samovarYaw), 0, Math.cos(samovarYaw))
  assert.ok(new Vector3().subVectors(samovarTap, samovarAt).dot(forward) > .21)
})

test('travellers can stand together and aim at the fitting they want even with a ticket waiting', () => {
  const town = readTown(), { H } = walkingTerrain(readHeights(), town)
  const s = { ...here(), season: 3, weather: 'clear' }, player = walker(town, s, true, H)
  const bag = { neural: true, issued: true, railway: 0 }
  const places = [here(), here(-.4, .08), here(1.7, .25)]
  for (const place of places) {
    Object.assign(s, place)
    const { x, z } = s
    assert.deepEqual(player.start(x, z, 0), { x, z })
    assert.equal(player.surface(x, z), hallLevel)
    for (const other of places) if (other !== place) assert.ok(Math.hypot(x - other.x, z - other.z) > 1)
    const eye = () => player.surface(x, z) + eyeHeight(s)
    const to = p => new Vector3(p.x - x, p.y - eye(), p.z - z)
    for (const at of [...fittings, ticketTrays[0]]) {
      const aim = to(at), offBy = p => aim.angleTo(to(p))
      const target = choose([() => samovarTarget(s, eye, offBy), () => railwayTarget(s, bag, eye, offBy)])
      assert.equal(target.at, at)
      if (at.tray) assert.equal(target.kind, 'railway')
      else {
        assert.equal(target.kind, 'samovar')
        assert.equal(target.what, at === samovarGlass ? 'glass' : 'tap')
      }
    }
  }
})

test('a light reaches farther than a hand but cannot shine from the staff room, through a wall or off the roof', () => {
  const friend = (u, w) => ({ ...stationPoint(u, w), torch: true, y: hallLevel })
  assert.ok(onSamovarSide(friend(.67, 2.65)))
  assert.ok(!onSamovarSide(friend(.67, 2.78)))
  assert.ok(!onSamovarSide(friend(.67, -2.3)))
  assert.ok(!onSamovarSide(friend(-.8, -2)))
  assert.ok(!onSamovarSide({ ...friend(.67, .25), roof: true }))
  assert.ok(!onSamovarSide({ ...friend(.67, .25), y: hallLevel + 4 }))
  const aim = s => samovarTarget(s, () => hallLevel + 1.77, () => 0)
  assert.equal(aim(here(.67, 2.65)), undefined)
  assert.equal(aim(here(.67, -2.3)), undefined)
  assert.equal(samovarTarget(here(), () => hallLevel + 5, () => 0), undefined)
})

test('the ticket still wins a glancing shot past the tap from the left end of the shelf', () => {
  const s = here(-.7, -.28), eye = () => hallLevel + eyeHeight(s)
  const to = p => new Vector3(p.x - s.x, p.y - eye(), p.z - s.z)
  const tray = ticketTrays[0], aim = to(tray), offBy = p => aim.angleTo(to(p))
  assert.ok(offBy(samovarTap) < .08)
  assert.equal(samovarTarget(s, eye, offBy), undefined)
  assert.equal(railwayTarget(s, { neural: true, issued: true }, eye, offBy).at, tray)
})

test('the tap is available from the first visit in story mode and a close aim distinguishes the glass', () => {
  const aim = (s, offBy) => samovarTarget(s, () => hallLevel + 1.77, offBy)
  assert.equal(aim(here(), () => .072).what, 'tap')
  assert.equal(aim(here(), p => p === samovarGlass ? .04 : .05).what, 'glass')
  assert.equal(aim(here(), p => p === samovarGlass ? .072 : .3), undefined)
  for (const change of [{ mode: 'map' }, { seat: {} }, { seatMotion: true }, { target: {} },
    { jump: .1 }, { climb: {} }, { onShoulders: true }, { hold: true }, { binoculars: {} }])
    assert.equal(aim({ ...here(), ...change }, () => 0), undefined)
  play('explore')
  assert.equal(aim(here(), () => 0), undefined)
})
