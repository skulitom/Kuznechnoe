// The list of what the family remembers: every row has a source, a status and its pictures.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const read = name => readFileSync(new URL(`../docs/${name}`, import.meta.url), 'utf8')
const page = read('memories.md'), rows = page.split('\n').filter(l => l.startsWith('| **')).map(l => l.split(' | ').map(c => c.replace(/^\| | \|$/g, '').trim()))

test('every memory names its source and says whether it is built', () => {
  assert.ok(rows.length > 40, `${rows.length}`)
  for (const [what, source, status] of rows) {
    assert.match(source, /remembered|photo|guess|asked for/i, what)
    assert.match(status, /^(built|can't be built: .+|open: .+)$/, what)
  }
  const count = kind => rows.filter(r => r[2].startsWith(kind)).length
  assert.ok(page.includes(`**${count('built')} of ${rows.length} rows are built, ${count("can't")} can't be built, ${count('open')} are still open.**`), 'the numbers at the top')
})

test('what is built has been checked, works with friends and has its pictures', () => {
  const used = new Set()
  for (const [what, , status, friends, checked, pictures] of rows) {
    if (status !== 'built') continue
    assert.ok(friends && checked, what)
    const name = pictures.match(/src="(memories\/[a-z0-9-]+\.webp)"/)?.[1]
    assert.ok(name && existsSync(new URL('../docs/' + name, import.meta.url)), what)
    assert.ok(!used.has(name), `${name} is shown once`)
    used.add(name)
  }
  assert.deepEqual(readdirSync(new URL('../docs/memories/', import.meta.url)).map(f => 'memories/' + f).filter(f => !used.has(f)), [], 'no picture is left over')
})

test('every link leads to a spot in the town', () => {
  const links = [...page.matchAll(/\]\((https:[^)]+)\)/g)].map(m => new URL(m[1]))
  assert.ok(links.length > 40)
  for (const { hash, searchParams } of links) {
    const [lat, lon] = hash.slice('#walk='.length).split(',').map(Number)
    assert.ok(Math.abs((lon - 29.86) * 53890) < 2800 && Math.abs((61.123 - lat) * 111430) < 2800, hash)
    assert.ok(['spring', 'summer', 'autumn', 'winter'].includes(searchParams.get('season')), hash)
  }
})
