import assert from 'node:assert/strict'
import test from 'node:test'
import { Line3, Matrix4, Vector3 } from 'three'
import { readHeights, readTown } from './townData.mjs'
import { dormitory } from '../src/dormitory.js'
import { byFront, canopy, lobby, turnOfFront } from '../src/ladozhskayaPlan.js'
import { sampler } from '../src/paving.js'
import { streetProps } from '../src/streetProps.js'

// Look at the finished batches in metres along and out of the front wall.
const H = sampler(readHeights()), [x, z] = byFront(0, 0)
const inverse = new Matrix4().makeRotationY(-turnOfFront).setPosition(x, H(1217.2, -432.3), z).invert()
const local = p => p.clone().applyMatrix4(inverse)
const close = (a, b) => Math.abs(a - b) < .0001
const { frame } = streetProps(null, H, [])
const boxes = [], rods = [], faces = [], roofs = [], sheets = {}
class Batch {
  rows = []
  face(points) { this.rows.push(points.map(local)) }
  finish() {
    const rows = this.rows
    return { set name(name) { sheets[name] = rows }, material: { userData: {} }, geometry: { setAttribute() {} } }
  }
}
dormitory({
  data: readTown(), H, Batch, scene: {}, surface() {}, plants: { meadow: [] },
  frame(...args) {
    const f = frame(...args)
    return { ...f, lamp() {}, box(u, y, w, width, height, depth, tint) {
      boxes.push({ centre: local(f.local(u, y, w)), width, height, depth, tint })
    } }
  },
  rod(a, b, radius) { rods.push({ line: new Line3(local(a), local(b)), radius }) },
  solid: { face(points, tint) { faces.push({ corners: points.map(local), tint }) } },
  tops: { face(points) { roofs.push(points.map(local)) }, roof: { awning() {} } },
  apron: { vertices: [], colours: [], index: [], uv: [] },
})
const details = sheets['dormitory details']
const fitted = (p, line) => p.distanceTo(line.closestPointToPoint(p, true, new Vector3())) < .001

test('the rising canopy sides seal against the roof all the way to the brick', () => {
  const roof = roofs.find(quad => close(quad[0].z, canopy.deep + .32))
  const returns = details.filter(quad => close(quad[0].y, canopy.low) && !close(quad[0].z, quad[1].z))
  assert.equal(returns.length, 4)
  for (const quad of returns) {
    const edge = quad[0].x < canopy.to ? new Line3(roof[0], roof[3]) : new Line3(roof[1], roof[2])
    assert.ok(fitted(quad[2], edge) && fitted(quad[3], edge))
  }
})

test('the hinged leaf clears the sill and turns back beside the open entrance', () => {
  const leaf = details.find(quad => quad.every(p => p.z > lobby.deep && p.x > lobby.from && p.x < lobby.to))
  const sill = boxes.find(b => b.tint === 0x715945)
  assert.ok(leaf.every(p => p.y > sill.centre.y + sill.height / 2 && p.z < lobby.deep + .4))
  assert.ok(leaf[0].x > (lobby.from + lobby.to) / 2 + .35)
  assert.ok(close(leaf[0].distanceTo(leaf[1]), .92))
})

test('all eight balcony doors and windows occupy holes behind the inner masonry', () => {
  const back = sheets['dormitory brick'].filter(quad => quad.every(p => close(p.z, -1.3)))
  const lights = sheets['dormitory windows'].filter(quad => quad.every(p => close(p.z, -1.43)))
  assert.equal(lights.length, 16)
  assert.equal(back.length, 8 * 7)
  for (const [a, , b] of lights) {
    assert.ok(!back.some(([l, , r]) => l.x < b.x - .001 && r.x > a.x + .001 && l.y < b.y - .001 && r.y > a.y + .001))
    assert.ok(boxes.some(({ centre, height }) => close(centre.x, (a.x + b.x) / 2) && close(centre.y + height / 2, a.y)))
  }
})

test('the washing and its pegs follow each line between the two hooks', () => {
  const cords = rods.filter(r => r.radius === .006), pegs = boxes.filter(b => b.tint === 0xa98561)
  const folds = faces.filter(f => f.tint.isColor)
  assert.equal(cords.length, 6 * 2 * 8)
  assert.ok(pegs.length >= 12)
  assert.equal(folds.length, pegs.length * 3)
  for (const p of [...pegs.map(b => b.centre), ...folds.flatMap(f => f.corners.slice(2))])
    assert.ok(cords.some(r => fitted(p, r.line)))
})

test('the two ladders reach the rear wall and every rung joins both stiles', () => {
  const sides = rods.filter(r => r.radius === .023)
  const rungs = rods.filter(r => r.radius === .018)
  assert.equal(sides.length, 4)
  assert.equal(rungs.length, 14)
  for (const { line } of sides) assert.ok(close(line.end.z - .02, -1.3))
  for (const { line } of rungs) for (const p of [line.start, line.end]) assert.ok(sides.some(r => fitted(p, r.line)))
})
