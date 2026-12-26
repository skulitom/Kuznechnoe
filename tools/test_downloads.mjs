import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { unpack } from '../src/dataPack.js'
import { downloads } from '../src/downloads.js'
import { holdScripts } from '../src/pageVersion.js'
import { firstFiles, markFiles, markOf } from './pagesAssets.mjs'
import { assetCache } from './assetCache.mjs'
import { packGeo } from './packedData.mjs'
import { cachedWalls } from './wallCache.mjs'
import { parts } from '../vite.config.js'

const soon = () => new Promise(resolve => setTimeout(resolve))
const location = { href: 'https://example.test/Kuznechnoe/?season=winter#walk=1,2' }

// A store like the browser's, a site with files and a browser cache of what was fetched from it.
function browser(files) {
  const kept = new Map(), recent = new Map(), asked = []
  const store = {
    async match(url) { return kept.get(url)?.clone() },
    async keys() { return [...kept.keys()].map(url => ({ url })) },
    async delete(url) { return kept.delete(url) },
    async put(url, response) { kept.set(url, response) },
  }
  return {
    files, kept, recent, asked, location, crypto: webcrypto,
    caches: { async open() { return store } },
    async fetch(url, options = {}) {
      const path = url.replace('./', '')
      if (options.cache === 'only-if-cached') return new Response(recent.get(path), { status: recent.has(path) ? 200 : 504 })
      asked.push(path)
      recent.set(path, files[path])
      return new Response(files[path])
    },
  }
}
const marksOf = files => Object.fromEntries(Object.entries(files).map(([path, text]) => [path, markOf(Buffer.from(text))]))
const text = async file => (await file).text()

test('builds reuse only intact images made from the same input with the same recipe', async t => {
  const root = mkdtempSync(join(tmpdir(), 'kuznechnoe-'))
  t.after(() => rmSync(root, { recursive: true }))
  const cache = join(root, 'cache'), source = join(root, 'terraces.jpg')
  const texture = join(root, 'textures/terraces.webp'), preview = join(root, 'previews/terraces.webp')
  for (const dir of ['textures', 'previews']) mkdirSync(join(root, dir))
  let calls = 0, checks = 0
  async function build(recipe = 'first') {
    const image = await assetCache(cache, recipe)
    for (const output of [texture, preview]) {
      await image(source, output, input => {
        calls++
        return Buffer.from([recipe, output, input].join(' '))
      }, (input, bytes) => {
        checks++
        assert.equal(bytes.toString(), [recipe, output, input].join(' '))
      })
      assert.equal(readFileSync(output, 'utf8'), [recipe, output, readFileSync(source)].join(' '))
    }
  }
  writeFileSync(source, 'one')
  await build()
  rmSync(texture)
  await build()
  assert.equal(calls, 2)
  assert.equal(checks, 4, 'cache hits run the same checks as new encodings')
  writeFileSync(join(cache, readdirSync(cache)[0]), 'truncated')
  await build()
  assert.equal(calls, 3)
  writeFileSync(source, 'two')
  await build()
  assert.equal(calls, 5)
  await build('second')
  assert.equal(calls, 7)
  assert.equal(readdirSync(cache).length, 2)
})

test('a fresh build directory restores packed geography and picks up edited heights', async t => {
  const root = mkdtempSync(join(tmpdir(), 'geography-'))
  t.after(() => rmSync(root, { recursive: true }))
  const inputs = { height: Buffer.alloc(8), trees: Buffer.alloc(6), greens: Buffer.alloc(5), stonemason: Buffer.alloc(4) }
  for (const build of ['first', 'second', 'edited']) {
    const dir = join(root, build), geo = join(dir, 'geo')
    mkdirSync(geo, { recursive: true })
    if (build === 'edited') inputs.height[2] = 23
    for (const name in inputs) writeFileSync(join(geo, name + '.bin'), inputs[name])
    await packGeo(dir, join(root, 'cache'))
    for (const name in inputs) {
      const packed = readFileSync(join(geo, name + '.packed.bin'))
      assert.deepEqual(Buffer.from(unpack(name, gunzipSync(packed))), inputs[name], name)
    }
  }
})

test('the wall scan survives only while the town, terrain and scanner stay the same', async t => {
  const root = mkdtempSync(join(tmpdir(), 'walls-'))
  t.after(() => rmSync(root, { recursive: true }))
  for (const dir of ['src', 'public/geo', 'tools']) mkdirSync(join(root, dir), { recursive: true })
  const files = ['src/houses.js', 'public/geo/height.bin', 'tools/usedPhotos.mjs', 'tools/wallCache.mjs', 'package-lock.json']
  for (const file of files) writeFileSync(join(root, file), 'a')
  let scans = 0
  const scan = margin => ({ wall: { cells: Uint8Array.of(++scans, margin) } })
  const walls = (margin = 16) => cachedWalls(margin, root, scan)
  const first = await walls()
  assert.deepEqual(await walls(), first)
  for (const file of files) {
    const before = scans
    writeFileSync(join(root, file), 'b')
    const next = await walls()
    assert.equal(scans, before + 1, file)
    assert.deepEqual(await walls(), next)
  }
  assert.equal(scans, 1 + files.length)
  const changed = await walls(48)
  assert.equal(changed.wall.cells[1], 48)
  writeFileSync(join(root, '.cache/walls.bin'), 'partial')
  assert.notDeepEqual(await walls(48), changed)
  await assert.rejects(cachedWalls(16, root, () => { throw Error('unfinished') }), /unfinished/)
  const editing = await cachedWalls(16, root, margin => {
    writeFileSync(join(root, 'src/houses.js'), 'c')
    return scan(margin)
  })
  writeFileSync(join(root, 'src/houses.js'), 'b')
  assert.notDeepEqual(await walls(), editing)
})

test('a later visit fetches only the files that have changed', async () => {
  const web = browser({ 'geo/town.json': 'streets', 'textures/wall.avif': 'bricks', 'textures/spare.webp': 'unused' })
  let page = downloads(marksOf(web.files), ['geo/town.json'], [], web)
  assert.equal(await text(page.get('./geo/town.json')), 'streets')
  assert.equal(await text(page.get('./textures/wall.avif')), 'bricks')
  assert.deepEqual(web.asked, ['geo/town.json', 'textures/wall.avif'], 'the early file is fetched once')
  assert.equal(web.kept.size, 0, 'nothing is stored while the town is built')
  await page.keep(soon)
  assert.equal(web.kept.size, 2)

  web.asked.length = 0
  web.recent.clear()
  web.files['geo/town.json'] = 'more streets'
  page = downloads(marksOf(web.files), ['geo/town.json'], [], web)
  assert.equal(await text(page.get('./geo/town.json')), 'more streets')
  assert.equal(await text(page.get('./textures/wall.avif')), 'bricks')
  assert.deepEqual(web.asked, ['geo/town.json'])
  await page.keep(soon)
  assert.equal(web.kept.size, 2, 'the old streets are gone')
  assert.deepEqual(web.asked, ['geo/town.json'], 'keeping a file never fetches it again')
})

test('a file from before a publication is not kept under the new mark', async () => {
  const web = browser({ 'geo/town.json': 'old' })
  const page = downloads({ 'geo/town.json': markOf(Buffer.from('new')) }, [], [], web)
  await page.get('./geo/town.json')
  await page.keep(soon)
  assert.equal(web.kept.size, 0)
})

test('without a store, or for an unknown file, it is an ordinary download', async () => {
  for (const caches of [undefined, { open: () => Promise.reject(new Error('private')) }]) {
    const web = { ...browser({ 'geo/town.json': 'streets', 'audio/wind.mp3': 'hush' }), caches }
    const page = downloads(marksOf({ 'geo/town.json': 'streets' }), ['geo/town.json'], [], web)
    assert.equal(await text(page.get('./geo/town.json')), 'streets')
    assert.equal(await text(page.get('./audio/wind.mp3')), 'hush')
    await page.keep(soon)
  }
  const web = browser({})
  web.fetch = async () => { throw new Error('offline') }
  const page = downloads({ 'geo/town.json': 'x' }, ['geo/town.json'], [], web)
  await soon()
  await assert.rejects(page.get('./geo/town.json'), /offline/)
})

test('the page carries the marks of the files next to it and begins with the first ones', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'kuznechnoe-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const first = firstFiles(['concrete_wall_004', 'concrete_moss'])
  for (const folder of ['geo', 'textures', 'assets']) mkdirSync(join(dir, folder))
  const scripts = ['assets/groundWorker-1.js', 'assets/paintWorker-2.js']
  for (const path of [...scripts, 'assets/index-3.js', 'assets/tools-4.js', 'assets/town-5.js', 'assets/oldGames-6.js']) writeFileSync(join(dir, path), 'postMessage(1)')
  for (const path of first) writeFileSync(join(dir, path), path + ' itself')
  const run = name => `\n    <script type="module" crossorigin src="./assets/${name}.js"></script>`, fetched = name => `\n    <link rel="modulepreload" crossorigin href="./assets/${name}.js">`
  const style = '\n    <link rel="stylesheet" href="./a.css">'
  const page = '<head>' + run('index-3') + fetched('tools-4') + fetched('town-5') + style + '\n  </head>'
  writeFileSync(join(dir, 'index.html'), page)
  await markFiles(dir, first)
  const made = readFileSync(join(dir, 'index.html'), 'utf8')
  const [whole, script] = made.match(/<script id="downloads">(.*?)<\/script>\s*/s)
  assert.equal(made.replace(whole, ''), '<head>' + run('tools-4') + run('town-5') + run('index-3') + style + fetched('oldGames-6') + '\n  </head>',
    'the parts that others need run first, without waiting for them, and what comes on demand is only fetched')
  // It has to run without anything from its module.
  const web = browser(Object.fromEntries(first.map(path => [path, path + ' itself']))), window = {}
  new Function('window', 'globalThis', script)(window, web)
  await soon()
  assert.deepEqual(web.asked, [...first, ...scripts], 'the workers wait for the land, so their scripts come after it')
  for (const path of first) await window.downloads.get('./' + path)
  await window.downloads.keep(soon)
  assert.equal(web.kept.size, first.length, 'every mark fits its file')
  writeFileSync(join(dir, 'index.html'), page)
  await assert.rejects(markFiles(dir, ['geo/none.bin']), /Not in the build/)
})

test('the script is cut at files that exist, its first part changes what all others use, and its last part knows the version of the page', () => {
  const files = ['node_modules/three/', ...readdirSync('src').map(name => 'src/' + name)]
  for (const [name, place] of Object.entries(parts)) assert.ok(files.some(file => place.test(file)), name)
  // src/pageVersion.js reads the name of the part that it is in. All that the world needs comes in earlier ones.
  const needed = new Set(), look = name => {
    if (needed.has(name)) return
    needed.add(name)
    for (const [, next] of readFileSync('src/' + name, 'utf8').matchAll(/(?:from|import) '\.\/([\w-]+\.js)'/g)) look(next)
  }
  look('world.js')
  assert.ok(needed.has('model.js') && needed.has('residences.js') && !needed.has('pageVersion.js'))
  // What the page imports for its effect alone, such as the quicker Math.hypot, has to run before all other modules.
  for (const [, file] of readFileSync('src/main.js', 'utf8').matchAll(/^import '\.\/([\w-]+\.js)'/gm)) assert.match('src/' + file, parts.three)
})

test('what the next publication takes away has run before that', async t => {
  const ran = [], hooks = registerHooks({ resolve(name, from, next) {
    if (from.parentURL?.endsWith('/pageVersion.js')) ran.push(name)
    return next(name, from)
  } })
  t.after(() => hooks.deregister())
  for (const { reason } of await holdScripts()) assert.ifError(reason)
  // All of ours that the rest of the page only asks for on demand.
  const later = readdirSync('src').filter(name => name !== 'pageVersion.js').flatMap(name => [...readFileSync('src/' + name, 'utf8').matchAll(/\bimport\('(\.[^']+)'\)/g)].map(([, file]) => file))
  assert.deepEqual(ran.sort(), [...new Set(later)].sort())
  assert.match(readFileSync('src/main.js', 'utf8'), /setTimeout\(holdScripts, /)
})
