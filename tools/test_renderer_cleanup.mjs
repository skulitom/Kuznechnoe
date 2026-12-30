import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Texture, WebGLRenderTarget } from 'three'
import { forgetLostUploads } from '../src/rendererCleanup.js'

function display() {
  const onCard = {
    domElement: new EventTarget(), name: 'canvas',
    render(draw) { return draw(this.name) },
    initTexture(texture, release) { texture.addEventListener('dispose', release) },
    setRenderTarget(target, release) { target.addEventListener('dispose', release) },
    initRenderTarget(...args) { this.setRenderTarget(...args) },
    compile(draw) { return draw() },
  }
  forgetLostUploads(onCard)
  return onCard
}

test('reset forgets only the lost renderer’s buffers, copies, textures and targets', () => {
  const a = display(), b = display()
  const shape = new BoxGeometry(), copies = new InstancedMesh(shape, undefined, 2)
  const image = new Texture(), target = new WebGLRenderTarget(12, 12)
  const freed = [], stale = () => assert.fail('released data from the lost context')
  const other = () => freed.push('other'), user = () => freed.push('user')
  shape.addEventListener('dispose', user)
  assert.equal(a.render(name => {
    shape.addEventListener('dispose', user)
    shape.addEventListener('dispose', stale)
    b.render(() => shape.addEventListener('dispose', other))
    copies.addEventListener('dispose', stale)
    return name
  }), 'canvas')
  a.initTexture(image, stale)
  a.initRenderTarget(target, stale)
  a.domElement.dispatchEvent(new Event('webglcontextlost'))
  a.domElement.dispatchEvent(new Event('webglcontextrestored'))
  assert.deepEqual(freed, [])
  a.render(() => shape.addEventListener('dispose', () => freed.push('new')))
  for (const object of [shape, copies, image, target]) object.dispose()
  assert.deepEqual(freed, ['user', 'other', 'new'])
})

test('a failed upload never takes ownership of later disposal listeners', () => {
  const a = display(), image = new Texture()
  let released = 0
  assert.throws(() => a.compile(() => {
    image.addEventListener('dispose', () => assert.fail('stale texture'))
    throw new Error('interrupted')
  }), /interrupted/)
  image.addEventListener('dispose', () => released++)
  a.domElement.dispatchEvent(new Event('webglcontextrestored'))
  image.dispose()
  assert.equal(released, 1)
})
