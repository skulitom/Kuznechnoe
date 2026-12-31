import { FramebufferTexture, Matrix4, Scene } from 'three'
import { pickupTime } from './carryMotion.js'
import { drawFirstRoom } from './warmUp.js'

// A hand drawn on top of a saved picture loses the street's depth.
// Check the middle of the reach and both wrists against the same walls
// as a walking player. Close to an obstruction draw them together.
export function roomForBite(state, player, eye) {
  if (!player?.blockedAt || state.seat || state.climb || state.bob || state.jump || state.skyShift) return false
  const c = Math.cos(state.yaw), s = Math.sin(state.yaw)
  const x = state.x - s * .55, z = state.z - c * .55
  const blocked = side => player.blockedAt(x + c * side, z - s * side, eye - .35)
  return !blocked(0) && !blocked(.33) && !blocked(-.33)
}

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
  let raised = false, empty = false
  const dense = () => renderer.info.render.triangles > 1_400_000
  function reset() {
    taken = -Infinity
    heavy = raised = empty = false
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

  const still = () => pose.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix)
  function rememberView() {
    pose.copy(camera.matrixWorld)
    lens.copy(camera.projectionMatrix)
  }

  function save(state, time, width, height) {
    if (!picture || picture.image.width !== width || picture.image.height !== height) {
      picture?.dispose()
      picture = new FramebufferTexture(width, height)
      front.background = picture
    }
    renderer.copyFramebufferToTexture(picture)
    rememberView()
    weather = state.weather
    season = state.season
    hour = state.timeOfDay
    flash = state.flashlight
    taken = time
  }

  function draw(state, time, active, allowed, overloaded = false, bite = 0, hasSnack, lift = Infinity) {
    const { width, height } = renderer.domElement
    const expected = active ? 1 : bite
    if (!allowed || !width || !height || state.nightVision || state.shocked || state.handoff || active && bite ||
        expected && camera.children.filter(o => o.visible).length !== expected) {
      reset()
      return renderer.render(scene, camera)
    }
    // With multi-second draws, lowering a hand can be as costly as
    // raising it. Restore the clean picture once, then let subsequent
    // scene updates draw normally. Never cover a newly equipped prop.
    const lowering = overloaded && raised && !active && !camera.children.some(o => o.visible)
    const wasEmpty = empty
    empty = false
    raised = active
    // Even a smaller street view can slow down a long bite animation.
    if (!bite && ((!active && !lowering) || !heavy)) {
      renderer.render(scene, camera)
      heavy = dense()
      taken = -Infinity
      // Never bake a carried object into the next hand gesture.
      // For lighter views, wait until the camera has settled. Keep
      // the clean view for the first lift, without copying every turn.
      if (!active && !camera.children.some(o => o.visible)) {
        empty = true
        if (heavy || wasEmpty && still() && hasSnack?.()) save(state, time, width, height)
        else rememberView()
      }
      return
    }
    camera.updateMatrixWorld()
    const same = still() &&
      weather === state.weather && season === state.season && hour === state.timeOfDay &&
      flash === state.flashlight && picture?.image.width === width && picture.image.height === height
    // The hand can still be below the screen on the first draw.
    // Use the ordinary gesture limit during the lift. Refresh the
    // street once the hand settles, and more often during a bite.
    const holding = bite && !Number.isFinite(state.mealAge)
    const lifting = holding && lift < pickupTime
    const maxAge = lifting ? .55 : bite ? .28 : overloaded ? 1.5 : .55
    const refresh = !same || time < taken || holding && !lifting && !wasEmpty || time - taken > maxAge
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
