import assert from 'node:assert/strict'
import { test } from 'node:test'

// Load the module afresh, as a page opened at this address would.
let visits = 0
async function open(address, saved) {
  const store = new Map(saved ? [['kuznechnoe.language', saved]] : [])
  const page = { location: { href: address, search: new URL(address).search } }
  Object.assign(globalThis, {
    location: page.location,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    history: { state: { depth: 2 }, replaceState(state, _, url) {
      assert.deepEqual(state, { depth: 2 }, 'the Back button keeps its place')
      page.location.href = String(url)
      page.location.search = new URL(url).search
    } },
  })
  const language = await import('../src/language.js?visit=' + ++visits)
  return { language, store, get address() { return page.location.href } }
}
test.after(() => { for (const k of ['location', 'localStorage', 'history']) delete globalThis[k] })
const site = 'https://example.test/Kuznechnoe/'

test('the plain address is Russian, whatever the browser speaks', async () => {
  const { language, address } = await open(site + '#walk=1,2,3')
  assert.equal(language.english, false)
  assert.equal(address, site + '#walk=1,2,3')
})

test('a link with lang=en opens in English without changing the saved choice', async () => {
  for (const saved of [undefined, 'ru']) {
    const page = await open(site + '?lang=en&season=winter#walk=1,2,3', saved)
    assert.equal(page.language.english, true)
    assert.equal(page.language.tr('Карта', 'Map'), 'Map')
    assert.equal(page.store.get('kuznechnoe.language'), saved)
    assert.equal(page.address, site + '?lang=en&season=winter#walk=1,2,3')
  }
  assert.equal((await open(site + '?lang=fr')).language.english, false)
})

test('the address follows the language on screen, so copied links open the same way', async () => {
  const page = await open(site + '?season=winter#walk=1,2,3', 'en')
  assert.equal(page.language.english, true)
  assert.equal(page.address, site + '?season=winter&lang=en#walk=1,2,3')
  page.language.toggleLanguage()
  assert.equal(page.address, site + '?season=winter#walk=1,2,3')
  assert.equal(page.store.get('kuznechnoe.language'), 'ru')
  page.language.toggleLanguage()
  assert.equal(page.address, site + '?season=winter&lang=en#walk=1,2,3')
})
