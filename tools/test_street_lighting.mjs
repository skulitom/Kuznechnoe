import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { lampField, terrainLight } from '../src/streetLighting.js'

const lamp = (x, y, z, angle = 0, size = 1, flood = false) => ({ bulb: new T.Vector3(x, y, z), angle, size, flood })
// The crop starts at (-160, -160), putting the overlap on a four-tile corner.
const fixtures = [
  lamp(-130, 8, -130), lamp(-96.1, 15, -96.1, .8), lamp(-95, 32, -96, .2),
  lamp(-37, 60, -20, -1, 1, true), lamp(94, 150, 118, 2, .7),
]

// Linear texture sampling in pixel coordinates. Texel centres sit at half metres.
function sample(field, x, z) {
  const { width, height, data } = field.map.image, { box } = field
  const clamp = (v, n) => Math.max(.5, Math.min(n - .5, v))
  x = clamp(x - box.x, box.z)
  z = clamp(z - box.y, box.w)
  if (field.packed) {
    const a = Math.floor(x / 32), b = Math.floor(z / 32), key = 2 * (b * width + a)
    if (!data[key + 1]) return [0, 0]
    x = 34 * data[key] + 1 + (x - a * 32)
    z = 34 * data[key + 1] + 1 + (z - b * 32)
  }
  const i = Math.floor(x - .5), j = Math.floor(z - .5), u = x - .5 - i, v = z - .5 - j
  const at = (a, b, c) => data[2 * (Math.min(height - 1, b) * width + Math.min(width - 1, a)) + c]
  const row = (b, c) => (1 - u) * at(i, b, c) + u * at(i + 1, b, c)
  return [0, 1].map(c => (1 - v) * row(j, c) + v * row(j + 1, c))
}

test('lamp strength and height match a plain field through all four sides and corners', () => {
  const plain = lampField(fixtures), packed = lampField(fixtures, true)
  assert.deepEqual(packed.box, plain.box)
  assert.equal(packed.map.format, T.RGFormat)
  assert.equal(packed.map.minFilter, T.LinearFilter)
  assert.equal(packed.map.magFilter, T.LinearFilter)
  assert.equal(packed.map.generateMipmaps, false)
  assert.equal(sample(plain, -96, -96)[0], 255)
  assert.ok(sample(plain, -96, -96)[1] > 0)
  const compare = (x, z) => {
    const expected = sample(plain, x, z), actual = sample(packed, x, z)
    for (let c = 0; c < 2; c++) assert.ok(Math.abs(actual[c] - expected[c]) < 1e-9, [x, z, c])
  }
  for (let seam = -160; seam <= 160; seam += 32) for (const offset of [-.49, -.01, 0, .01, .49]) {
    for (let at = -160; at <= 160; at++) {
      compare(seam + offset, at + .23)
      compare(at + .23, seam + offset)
    }
  }
  for (const [x, z] of [[-96, -96], [-128, -128], [-29.1, -26], [94.5, 118.5], [-300, -500], [800, 118.5]]) compare(x, z)
})

test('terrain samples identical bytes inside and outside the crop and shares bank attributes', () => {
  const positions = [], terrain = new T.BufferGeometry(), bank = new T.BufferGeometry()
  for (let x = -165; x <= 145; x++) for (let z = -165; z <= 152; z++) positions.push(x + .01, 0, z + .99)
  terrain.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  bank.setAttribute('position', terrain.attributes.position)
  terrainLight(terrain, lampField(fixtures))
  const expected = terrain.attributes.streetLight
  const field = lampField(fixtures, true)
  terrainLight(terrain, field)
  terrainLight(bank, field)
  assert.deepEqual(terrain.attributes.streetLight.array, expected.array)
  assert.equal(terrain.attributes.streetLight, bank.attributes.streetLight)
})

test('far-apart lamps need only their tiles and a small table, and the gaps stay dark', () => {
  const field = lampField([...fixtures, lamp(-2300, 8, 2020), lamp(2310, 9, -2090)], true)
  assert.ok(field.map.image.data.byteLength < 2 * field.box.z * field.box.w / 100)
  for (const [x, z] of [[0, 0], [1200, -1500], [2310, 2020], [-1e4, 1e4]]) assert.deepEqual(sample(field, x, z), [0, 0])
  assert.ok(sample(field, -2300, 2020)[0] > 150)
  assert.ok(sample(field, 2310, -2090)[0] > 150)
  assert.deepEqual(sample(lampField([], true), 0, 0), [0, 0])
})

test('the lamp tile addresses and light share one sampler on roads and objects', () => {
  const { prepare } = outdoorMaterials(atmosphere())
  for (const kind of ['pavement', 'streetObjects', 'terrain']) {
    const material = new T.MeshLambertMaterial()
    material.userData[kind] = true
    prepare(material)
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <colorspace_fragment>' }
    material.onBeforeCompile(shader)
    const samplers = shader.fragmentShader.match(/uniform sampler2D streetMap;/g) ?? []
    assert.equal(samplers.length, kind === 'terrain' ? 0 : 1)
    assert.equal(shader.fragmentShader.includes('texelFetch(streetMap,'), kind !== 'terrain')
  }
})
