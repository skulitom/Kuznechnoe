import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { photos, places } from '../src/places.js'

const print = file => createHash('sha256').update(readFileSync(file)).digest('hex')

test('the place cards show views of the model and never a real photograph', () => {
  for (const { id, photos: pictures, render } of places) {
    assert.ok(render && pictures.length, id)
    for (const name of pictures) assert.ok(existsSync(`public/photos/${name}.jpg`), name)
  }
  // The photographs are internal: textures for the walls, and references that are not published.
  const real = new Map([
    ...readdirSync('references/photos').map(file => 'references/photos/' + file),
    ...Object.keys(photos).map(name => `public/textures/${name}.jpg`),
  ].map(file => [print(file), file]))
  assert.equal(real.size, 8)
  for (const file of readdirSync('public/photos')) assert.ok(!real.has(print('public/photos/' + file)), file)
})

test('the credits name the authors of the photographs without showing them', async t => {
  globalThis.window = {}
  t.after(() => { delete globalThis.window })
  const { sources } = await import('../src/photos.js'), page = sources()
  assert.ok(!/<img|\/photos\//.test(page.replace(/https?:\/\/[^"]+/g, '')))
  for (const [file] of Object.values(photos)) assert.ok(page.includes(encodeURIComponent(file)), file)
})
