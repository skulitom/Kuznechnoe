import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import { granitePlate } from '../src/granitePlate.js'
import { english, toggleLanguage } from '../src/language.js'
import { clues } from '../src/questTracker.js'

test.afterEach(() => { if (english) toggleLanguage() })

const pixels = (svg, area) => sharp(Buffer.from(svg)).extract(area).ensureAlpha().raw().toBuffer()

test('each section keeps the clamp and carries only its own scene and clock', () => {
  for (const en of [false, true]) {
    if (en) toggleLanguage()
    const [quarry, train, dawn] = [0, 1, 2].map(cut => granitePlate(cut))
    for (const face of [quarry, train, dawn]) {
      assert.match(face, /viewBox="0 0 600 420"/)
      assert.match(face, en ? />BENCH 7</ : />УСТУП 7</)
      assert.match(face, />7–20</)
      assert.doesNotMatch(face, /<script|<button|href=|url\([^#]|NaN/)
    }
    assert.match(quarry, />23:59</)
    assert.match(quarry, /#bbe7ef/)
    assert.match(quarry, /#e6a871/)
    assert.match(train, />23:59:59</)
    assert.match(train, en ? /Gravel wagons/ : /Вагоны со щебнем/)
    assert.match(train, en ? /yellow glove/ : /рукавиц/)
    assert.doesNotMatch(quarry + train, /06:00|>14<|TUESDAY|ВТОРНИК/)
    assert.match(dawn, />06:00</)
    assert.match(dawn, />14</)
    assert.match(dawn, en ? />TUESDAY</ : />ВТОРНИК</)
    assert.doesNotMatch(dawn, /23:59/)
  }
})

test('the original weighing controls both the mass and the independently chipped edges', async () => {
  const { left, right } = clues
  const samples = [0, left, right, left | right].map(bits => granitePlate(0, bits))
  for (const [i, weight] of ['20.000', '19.980', '19.960', '19.940'].entries())
    assert.ok(samples[i].includes('>' + weight + ' кг<'))
  const blocks = await Promise.all(samples.map(svg => pixels(svg, { left: 218, top: 178, width: 164, height: 30 })))
  // Allow a little antialiasing at the outline, but a missing chip must
  // expose a substantial number of pixels on the correct edge.
  const changed = (block, x) => block.filter((n, i) => {
    const dx = Math.floor(i / 4) % 164 - x
    return dx >= 0 && dx < 16 && Math.abs(n - blocks[0][i]) > 20
  }).length > 100
  assert.deepEqual(blocks.map(block => changed(block, 0)), [false, true, false, true])
  assert.deepEqual(blocks.map(block => changed(block, 148)), [false, false, true, true])
  toggleLanguage()
  assert.match(granitePlate(0, left | right | clues.developed), />19\.940 kg</)
  for (const cut of [1, 2]) assert.equal(granitePlate(cut), granitePlate(cut, left | right))
})

test('only the dawn cut leaves the entire drawing surface smooth and opaque', async () => {
  for (const cut of [0, 1, 2]) {
    const surface = await pixels(granitePlate(cut), { left: 135, top: 287, width: 330, height: 78 })
    assert.equal(surface.every((n, i) => n === surface[i % 4]), cut === 2)
    assert.equal(surface[3], 255)
  }
})

test('the last cut can hold a pencil and blank dies without disclosing a room', () => {
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    const blank = granitePlate(2, 0, false, 'moon')
    assert.match(blank, en ? /Unaddressed envelope/ : /Конверт без адреса/)
    assert.doesNotMatch(blank, /Home fax|Домашний факс|TUESDAY|ВТОРНИК|>14</)
    assert.match(blank, />06:00</)
    assert.equal(blank, granitePlate(2, 0, false, 'fish'))
    const mine = granitePlate(2, 0, true, 'moon')
    assert.match(mine, en ? /Home fax/ : /Домашний факс/)
    assert.notEqual(mine, granitePlate(2, 0, true, 'fish'))
  }
})
