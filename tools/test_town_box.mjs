// The planting asks about the places in the town only inside a box around it. A new place out of
// that box, or a wider margin, would be passed over in silence: trees would stand on it.
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { inTown } from '../src/landscape.js'
import { eastMap, woodlandRoad } from '../src/eastRidge.js'
import { hillPaths } from '../src/lookout.js'
import { pavedYards } from '../src/litterPlan.js'
import { yardTracks } from '../src/novYards.js'
import { sampler } from '../src/paving.js'
import { railReeds } from '../src/railReedPlan.js'
import { roadIndex } from '../src/roads.js'
import { shopWalks } from '../src/shopApproaches.js'

const words = (name, Kind) => { const b = readFileSync(new URL('../public/geo/' + name, import.meta.url)); return new Kind(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const data = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))))
const H = sampler(words('height.bin', Int16Array)), trees = words('trees.bin', Uint16Array)
const known = {
  data, H, wetland: railReeds(data), easternTracks: roadIndex(data.roads.filter(([line]) => woodlandRoad(line))),
  roads: roadIndex([...data.roads, ...hillPaths, ...yardTracks, ...shopWalks, ...pavedYards(data)]),
}

// Every tree of the survey, a grid over the whole map, and a closer look along the sides of the box.
const places = []
for (let i = 0; i < trees.length; i += 3) places.push([trees[i] / 10 - 2800, trees[i + 1] / 10 - 2800, (trees[i + 2] & 255) / 10])
for (let x = -2800; x <= 2800; x += 14) for (let z = -2800; z <= 2800; z += 14) places.push([x, z, 25.5])
for (let d = 0; d < 9; d++) {
  for (let x = -409; x < 2119; x += 2) places.push([x, -740 - d, 25.5], [x, 1320 + d, 25.5])
  for (let z = -749; z < 1329; z += 2) places.push([-400 - d, z, 25.5], [2110 + d, z, 25.5])
}
const beyond = places.filter(([x, z]) => !inTown(x, z)), within = places.filter(([x, z]) => inTown(x, z))

// The tests in the brackets after `inTown(x, z) &&`, as they stand in the file, one by one.
async function group(file) {
  const text = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''), start = text.indexOf('inTown(x, z) && (') + 17
  const parts = ['']
  for (let i = start, depth = 0; depth >= 0; i++) {
    depth += { '(': 1, ')': -1 }[text[i]] ?? 0
    if (!depth && text.startsWith('||', i)) { parts.push(''); i++ } else if (depth >= 0) parts[parts.length - 1] += text[i]
  }
  const names = { ...known }
  for (const [, list, from] of text.matchAll(/^import \{([^}]+)\} from '\.\/([^']+)'/gm)) for (const item of list.split(',')) {
    const [name, alias = name] = item.trim().split(' as ')
    if (new RegExp(`\\b${alias}\\(`).test(parts.join())) names[alias] = (await import('../src/' + from))[name]
  }
  return parts.map(part => [part.trim(), new Function(...Object.keys(names), 'x', 'z', 'h', 'return ' + part.trim()).bind(null, ...Object.values(names))])
}

for (const [file, count] of [['landscape.js', 60], ['world.js', 12]])
  test(`what ${file} asks only in the town is never true outside of it`, async () => {
    const tests = await group(file)
    assert.ok(tests.length > count, `${tests.length} tests found`)
    for (const [name, ask] of tests) {
      assert.equal(beyond.find(place => ask(...place)), undefined, name)
      // A test that is never true at all would prove nothing here.
      assert.ok(within.some(place => ask(...place)), 'never asked for: ' + name)
    }
  })
