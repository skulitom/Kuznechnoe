import assert from 'node:assert/strict'
import test from 'node:test'
import { makeGallery } from '../src/gallery.js'
import { english, toggleLanguage } from '../src/language.js'

function page(t) {
  globalThis.window = {}
  t.after(() => {
    delete globalThis.window
    if (english) toggleLanguage()
  })
  const view = {}
  view.open = makeGallery({
    dialog(html, kind) {
      assert.equal(kind, 'gallery')
      view.html = html
    },
    btn(id) {
      view[id] = {}
      return `<button id="${id}"></button>`
    },
    el: id => view[id],
  })
  return view
}

test('a single picture uses the place name in the current language and has no arrows', t => {
  const view = page(t), place = { ru: 'Вокзал', name: 'Station', photos: ['station'] }
  view.open(place)
  assert.match(view.html, /alt="Вокзал"/)
  assert.doesNotMatch(view.html, /<button|galleryIndex/)
  toggleLanguage()
  view.open(place)
  assert.match(view.html, /<b>Station<\/b>/)
})

test('the arrows wrap in both directions and each picture gets its own caption', t => {
  const view = page(t)
  window.bundledAssets = { 'photos/train.jpg': 'blob:train' }
  view.open({ photos: ['train', 'station-cash', 'station-winter'] })
  assert.match(view.html, /src="blob:train" alt="Электропоезд ЭТ2МЛ-078"/)
  assert.match(view.html, /id="previous".*id="next"/)
  toggleLanguage()
  view.previous.onclick()
  assert.match(view.html, /Winter evening at the station/)
  assert.match(view.html, /class="galleryIndex">3 \/ 3/)
  view.next.onclick()
  assert.match(view.html, /Electric train ET2ML-078/)
  assert.match(view.html, /class="galleryIndex">1 \/ 3/)
  view.next.onclick()
  assert.match(view.html, /src="\.\/photos\/station-cash\.jpg" alt="Ticket office"/)
})
