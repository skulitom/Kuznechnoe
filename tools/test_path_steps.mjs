import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { westStairs } from '../src/westRoad.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json')))
const raw = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
function flight(start) {
  const [line, width, , , , info] = town.roads.find(([line, , , , , s]) => s && line[0][0] === start)
  const faces = [], tubes = []
  const frame = (x, y, z, a) => ({
    local(u, h, d) {
      return { x: x + u * Math.cos(a) - d * Math.sin(a), y: y + h, z: z + u * Math.sin(a) + d * Math.cos(a), u, d }
    }, box() {},
  })
  const stair = westStairs(H, frame, (...args) => tubes.push(args), {
    face(points, colour, uv) { faces.push({ points, uv }) },
  })
  assert.ok(stair.add(line, width, info))
  const tops = faces.filter(f => f.points.every(p => p.y === f.points[0].y))
  for (const [i, { points: [a, , b] }] of tops.entries()) {
    // The upper corner sits under the bank. Check the walk across the
    // exposed halves and the outgoing path at (968.54, 1036.2).
    const pad = start === 972 && i < 2
    const x = pad && i === 1 ? 968.54 : (a.x + b.x) / 2
    const z = pad ? 1036.2 : (a.z + b.z) / 2
    assert.ok(Math.abs(stair.height(x, z, H(x, z)) - a.y) < .005, [start, x, z])
  }
  return { tops, tubes, faces, width }
}

test('the station return has two slabs and the longer first tread uses the same concrete scale', () => {
  const { tops } = flight(972)
  assert.equal(tops.length, 22)
  assert.ok(tops[0].points[2].u < tops[1].points[0].u)
  for (const { points: [a, , b], uv } of tops.slice(2))
    assert.ok(Math.abs((uv[4] - uv[0]) * 3.4 - b.u + a.u) < .001)
})

test('the timber boards at the raised parking path all sit on the four walked levels', () => {
  const { tops } = flight(1196.1)
  assert.equal(tops.length, 16)
  assert.equal(new Set(tops.map(({ points }) => points[0].y)).size, 4)
  for (const [i, f] of tops.entries()) if (i % 4)
    assert.ok(f.points[0].u > tops[i - 1].points[2].u)
})

test('the west flight has closed handrail returns and post feet fully on the concrete', () => {
  const { tubes, width, faces, tops } = flight(-144)
  const feet = tubes.filter(([, , r]) => r > .07)
  assert.equal(feet.length, 5)
  for (const [foot, , r] of feet) {
    assert.ok(foot.d + r < width / 2)
    assert.ok(tops.some(({ points: [a, , b] }) => a.u < foot.u && foot.u < b.u && a.y === foot.y))
  }
  assert.equal(tubes.filter(([a, b]) => a.y === b.y).length, 2)
  const risers = faces.filter(f => !tops.includes(f))
  assert.equal(risers.length, 2 * tops.length)
  for (let i = 1; i < tops.length; i++) {
    const [body, lip] = risers.slice(2 * i)
    assert.ok(Math.abs(body.points[0].y - tops[i - 1].points[0].y) < .005)
    assert.equal(body.points[2].y, lip.points[0].y)
  }
})
