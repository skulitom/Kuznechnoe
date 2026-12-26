import assert from 'node:assert/strict'
import test from 'node:test'
import { footing } from '../src/footing.js'
import { spot, pavements, trails, wicketPath, gapPath } from '../src/molodyozhnayaPlan.js'
import { footpath, spot as pioneer, wornPath, lawnPath, schoolApproach } from '../src/pionerskayaPlan.js'
import { readTown } from './townData.mjs'

const data = readTown(), ground = footing(data)
const under = ([x, z]) => ground({ x, z, season: 1 }, false, { raised: .05 })

test('the gravel by No. 8 ends at the paved junction and the four pavements stay hard', () => {
  for (const s of [3, 11, 20, 38]) for (const off of [-1, 0, 1]) assert.equal(under(spot(s, off)), 'gravel')
  for (const s of [44, 55, 72, 180]) assert.equal(under(spot(s, 0)), 'asphalt')
  for (const p of pavements) assert.equal(under(spot((p.from + p.to) / 2, p.off)), 'asphalt')
})

test('the school walk changes from pavement to gravel to earth, then crosses a hard drive', () => {
  const [points, width] = data.roads.find(([line, w]) => schoolApproach(line, w))
  const { gravel, turn } = schoolApproach(points, width)
  assert.equal(under(pioneer(footpath.to - 1, footpath.off)), 'asphalt')
  for (const p of gravel.slice(1)) assert.equal(under(p), 'gravel')
  for (const p of turn.slice(1, -1)) assert.equal(under(p), 'earth')
  assert.equal(under(turn.at(-1)), 'asphalt')
  assert.equal(under(wicketPath.at(-1)), 'asphalt')
})

test('the meadow, sports ground, wicket and both shortcuts have earth underfoot', () => {
  for (const way of [...trails, gapPath, wicketPath.slice(1, -1),
    wornPath.slice(1).map(p => pioneer(...p)), lawnPath.map(p => pioneer(...p))])
    for (const p of way) assert.equal(under(p), 'earth', p.join())
  const [x, z] = wicketPath[2]
  assert.equal(ground({ x, z, season: 1 }, false, { on: 'stone' }), 'stone')
})
