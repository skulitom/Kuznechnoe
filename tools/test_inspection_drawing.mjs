import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import { imprintDigits } from '../src/imprintPlan.js'
import { inspectionDrawing } from '../src/inspectionDrawing.js'

test('the three backup pictures draw the matching plates without a browser or external resources', async () => {
  for (const [id, digit] of imprintDigits) {
    const svg = inspectionDrawing(id)
    assert.ok(svg.includes('>7–20</text>'))
    assert.ok(svg.includes('>' + digit + '</text>'))
    assert.doesNotMatch(svg, /<script|href=|\bid=|url\(/i)
    const { width, height } = await sharp(Buffer.from(svg)).metadata()
    assert.deepEqual([width, height], [360, 360])
  }
  for (const id of ['__proto__', 'light', 'rocket', null]) assert.equal(inspectionDrawing(id), '')
})

test('the red contacts can also be found without a 3D context or a tracing', async () => {
  const svg = inspectionDrawing('nitka')
  assert.doesNotMatch(svg, /<script|href=|7–20|url\(/i)
  const { data } = await sharp(Buffer.from(svg)).extract({ left: 116, top: 144, width: 128, height: 60 }).raw().toBuffer({ resolveWithObject: true })
  assert.ok(data.includes(Buffer.from([160, 42, 33, 255])))
  assert.ok(data.includes(Buffer.from([38, 73, 72, 255])))
})

test('the back of the canvas jacket keeps its copper patch and both enamel stitches in the paper view', async () => {
  const plain = inspectionDrawing('coat')
  const wired = inspectionDrawing('coat', { lined: true, hatchMask: 1 })
  const finished = inspectionDrawing('coat', { lined: true, hatchMask: 3 })
  assert.doesNotMatch(plain, /#8ccbdd|#e8652d|7–20/)
  assert.match(wired, /#8ccbdd/)
  assert.doesNotMatch(wired, /#e8652d/)
  assert.match(finished, /#e8652d/)
  assert.ok(wired.length > plain.length)
  const { info } = await sharp(Buffer.from(finished)).png().toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height], [360, 360])
})
