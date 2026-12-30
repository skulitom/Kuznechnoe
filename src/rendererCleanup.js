import { BufferGeometry, InstancedMesh, RenderTarget, Texture } from 'three'

// Three installs disposal callbacks when it first sends a resource to a
// renderer. A restored renderer builds fresh caches, but the old callbacks
// still try to delete buffers and framebuffers on the new context.
let recording
for (const { prototype } of [BufferGeometry, InstancedMesh, Texture, RenderTarget]) {
  const { addEventListener } = prototype
  prototype.addEventListener = function (type, listener) {
    if (recording && type === 'dispose' && !this.hasEventListener(type, listener)) recording(this, listener)
    return addEventListener.call(this, type, listener)
  }
}

export function forgetLostUploads(renderer) {
  // A model can be off the scene during a reset. Keep only weak references
  // so loading a new stretch of town can still free the previous one.
  const owners = new Set(), callbacks = new WeakMap()
  const gone = new FinalizationRegistry(ref => owners.delete(ref))
  function record(owner, listener) {
    let list = callbacks.get(owner)
    if (!list) {
      callbacks.set(owner, list = new Set())
      const ref = new WeakRef(owner)
      owners.add(ref)
      gone.register(owner, ref, ref)
    }
    list.add(listener)
  }
  // A texture or geometry may serve two renderers. Follow the synchronous
  // upload that installs the callback, including nested shadow passes.
  for (const name of ['render', 'initTexture', 'initRenderTarget', 'setRenderTarget', 'compile']) {
    const draw = renderer[name]
    renderer[name] = function (...args) {
      const previous = recording
      recording = record
      try { return draw.apply(this, args) } finally { recording = previous }
    }
  }
  // Before Three starts using the new context. Include uploads attempted
  // while the card was unavailable. No GL objects need deleting here.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    for (const ref of owners) {
      gone.unregister(ref)
      const owner = ref.deref()
      if (!owner) continue
      for (const listener of callbacks.get(owner)) owner.removeEventListener('dispose', listener)
      callbacks.delete(owner)
    }
    owners.clear()
  }, true)
}
