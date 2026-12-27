import { FramebufferTexture, Matrix4, Scene } from 'three'
import { drawFirstRoom } from './warmUp.js'

// On a slow software renderer the view across a whole town can take
// longer than raising a hand. Keep a recent picture entirely on the GPU.
// Only an arm fixed to the lens can move independently of that view.
export function gestureView(renderer, scene, camera, ambient, sun) {
  const front = new Scene(), pose = new Matrix4(), lens = new Matrix4()
  // These objects stay in the town. Updating the camera also places the
  // hands, and the two lights already have their world transforms.
  front.matrixWorldAutoUpdate = false
  front.children.push(ambient, sun, camera)
  let picture, taken = -Infinity, weather, season, hour, flash, heavy = false
  let raised = false
  const dense = () => renderer.info.render.triangles > 1_400_000
  function reset() {
    taken = -Infinity
    heavy = raised = false
  }
  renderer.domElement.addEventListener?.('webglcontextrestored', reset)

  // Compile the textured background and the actual watch and glove on
  // one pixel behind the loading screen, with the same fog and lights.
  function* warm(hands) {
    const sample = new FramebufferTexture(1, 1)
    front.fog = scene.fog
    front.background = sample
    try {
      renderer.copyFramebufferToTexture(sample)
      yield* drawFirstRoom(renderer, front, camera, hands)
    } finally {
      front.background = picture ?? null
      sample.dispose()
    }
  }

  function save(state, time, width, height) {
    if (!picture || picture.image.width !== width || picture.image.height !== height) {
      picture?.dispose()
      picture = new FramebufferTexture(width, height)
      front.background = picture
    }
    renderer.copyFramebufferToTexture(picture)
    pose.copy(camera.matrixWorld)
    lens.copy(camera.projectionMatrix)
    weather = state.weather
    season = state.season
    hour = state.timeOfDay
    flash = state.flashlight
    taken = time
  }

  function draw(state, time, active, allowed, overloaded = false) {
    const { width, height } = renderer.domElement
    if (!allowed || !width || !height || state.nightVision || state.shocked || state.handoff ||
        active && camera.children.filter(o => o.visible).length !== 1) {
      reset()
      return renderer.render(scene, camera)
    }
    // With multi-second draws, lowering a hand can be as costly as
    // raising it. Restore the clean picture once, then let subsequent
    // scene updates draw normally. Never cover a newly equipped prop.
    const lowering = overloaded && raised && !active && !camera.children.some(o => o.visible)
    raised = active
    if ((!active && !lowering) || !heavy) {
      renderer.render(scene, camera)
      heavy = dense()
      taken = -Infinity
      // Never bake a carried object into the next hand gesture.
      if (heavy && !active && !camera.children.some(o => o.visible))
        save(state, time, width, height)
      return
    }
    camera.updateMatrixWorld()
    const same = pose.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix) &&
      weather === state.weather && season === state.season && hour === state.timeOfDay &&
      flash === state.flashlight && picture?.image.width === width && picture.image.height === height
    // A step or a turn always gets a new full picture. Even while
    // standing still, refresh the distant landscape during a long wave.
    const refresh = !same || time < taken || time - taken > (overloaded ? 1.5 : .55)
    if (refresh && lowering) {
      renderer.render(scene, camera)
      heavy = dense()
      taken = -Infinity
      if (heavy) save(state, time, width, height)
      return
    }
    const { autoReset } = renderer.info
    if (refresh) {
      const visible = camera.visible
      try {
        camera.visible = false
        renderer.render(scene, camera)
      } finally {
        camera.visible = visible
      }
      heavy = dense()
      save(state, time, width, height)
    }
    front.fog = scene.fog
    try {
      if (refresh) renderer.info.autoReset = false
      renderer.render(front, camera)
    } finally {
      renderer.info.autoReset = autoReset
    }
  }
  return { draw, warm }
}
