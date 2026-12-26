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
