import * as T from 'three'

// How far it is to whatever can be seen in some direction: a wall, a branch, a
// cat, a friend. Draw one pixel the way the walk is drawn and read its depth.
// Only the last pass, packing the depth into bytes, needs its own program.
export function sightline(renderer, scene, camera, { hidden = [] } = {}) {
  const eye = new T.PerspectiveCamera(.06, 1, .12, camera.far)
  const seen = new T.WebGLRenderTarget(1, 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  seen.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const packed = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const page = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  page.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: { depth: { value: seen.depthTexture } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    // 24 bits, eight to a channel.
    fragmentShader: `uniform highp sampler2D depth;
      void main() {
        highp float d = min(texelFetch(depth, ivec2(0), 0).r, .99999994) * 256.;
        highp float high = floor(d); d = fract(d) * 256.;
        highp float middle = floor(d); d = fract(d) * 256.;
        gl_FragColor = vec4(high, middle, floor(d), 255.) / 255.;
      }`,
    depthTest: false, depthWrite: false,
  })))
  // Submit this with the town's other programs. Compiling it during a
  // click would also wait for everything already queued on the card.
  const before = renderer.getRenderTarget()
  try {
    renderer.initRenderTarget(seen)
    renderer.setRenderTarget(packed)
    renderer.compile(page, flat)
  } finally {
    renderer.setRenderTarget(before)
  }
  // The town further off than this is behind the haze, and then there is only sky.
  const horizon = 3000

  function distance(from, to) {
    eye.position.copy(from)
    eye.lookAt(to)
    return draw(eye, true)
  }
  // The one-pixel target can also prepare a wider view without asking
  // the card for its depth. Leave both hands and mirrors out of that too.
  function draw(lens, read) {
    const { shadowMap } = renderer, target = renderer.getRenderTarget(), stale = shadowMap.needsUpdate
    // Your own hands and the mirrors in the water stay out of it.
    const away = [camera, ...hidden].filter(object => object.visible)
    for (const object of away) object.visible = false
    shadowMap.needsUpdate = false
    try {
      renderer.setRenderTarget(seen)
      renderer.render(scene, lens)
      if (!read) return
      renderer.setRenderTarget(packed)
      renderer.render(page, flat)
      // Each request owns its four bytes. Let the GPU finish the queued
      // scene in the background, restoring the walk before the next frame.
      return renderer.readRenderTargetPixelsAsync(packed, 0, 0, 1, 1, new Uint8Array(4)).then(unpack, () => null)
    } finally {
      renderer.setRenderTarget(target)
      shadowMap.needsUpdate = stale
      for (const object of away) object.visible = true
    }
  }
  function unpack(bytes) {
    if (!bytes) return null
    const depth = ((bytes[0] * 256 + bytes[1]) * 256 + bytes[2]) / 2 ** 24
    const { near, far } = eye, metres = near * far / (far - depth * (far - near))
    return metres < horizon ? metres : Infinity
  }
  return Object.assign(distance, { prepare: lens => draw(lens, false) })
}
