import * as T from 'three'
import { frameBudget, slowStep } from './frameBudget.js'
import { forgetLostUploads } from './rendererCleanup.js'
import { quickSheets } from './sheetUpload.js'
import { skipHidden, skipStill } from './stillScene.js'

function onCPU(gl) {
  const debug = gl?.getExtension('WEBGL_debug_renderer_info')
  // Windows can fall back to its Basic Render Driver even on a PC with
  // a dedicated card. Match the software devices rejected by check_gpu.
  const software = /llvmpipe|softpipe|swiftshader|software rasterizer|microsoft basic render|lavapipe/i
  return !!debug && software.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
}

// WebGL fixes multisampling when the context is created. Identify the
// renderer on a single pixel before allocating the full drawing buffer.
export function worldContext(canvas) {
  const options = { powerPreference: 'high-performance' }
  const probe = canvas.ownerDocument.createElement('canvas')
  probe.width = probe.height = 1
  const gl = probe.getContext('webgl2', options)
  const antialias = !onCPU(gl)
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return canvas.getContext('webgl2', { ...options, antialias })
}

export function worldRenderer(canvas, resolution = 1) {
  const renderer = new T.WebGLRenderer({ canvas, context: canvas.getContext('webgl2') })
  forgetLostUploads(renderer)
  // Reading the error logs of two hundred programs back from the graphics card holds up the
  // first frame. The site test asks for them, so a broken shader still fails before release.
  renderer.debug.checkShaderErrors = !import.meta.env?.PROD || !!window.checkShaders
  const gl = renderer.getContext(), software = onCPU(gl)
  renderer.software = software
  quickSheets(gl)
  // Keep mipmaps, but avoid repeated texture samples on software drivers.
  if (software) renderer.capabilities.getMaxAnisotropy = () => 1
  const coarse = matchMedia('(pointer:coarse)').matches, small = software || coarse
  const sharpest = () => Math.min(devicePixelRatio, small ? 1.6 : 1.75)
  // Give the canvas its size while the graphics card has nothing else to do. Later on
  // the page would have to wait for everything that has been sent there by then.
  renderer.setDrawingBufferSize(innerWidth, innerHeight, (software ? .55 : sharpest()) * resolution)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.5, 6300)
  // The world frame never moves. Let each animated child update its own
  // transform without forcing every fixed mesh to multiply by identity.
  scene.matrixAutoUpdate = false
  const drawNear = skipStill(scene)
  skipHidden(camera)
  return { renderer, gl, scene, camera, drawNear, small, software, coarse, sharpest, resolution }
}

export function worldLights({ scene, renderer, small, software }) {
  scene.fog = new T.FogExp2(new T.Color(0.69, 0.81, 0.87), 0.00041)
  const ambient = new T.HemisphereLight(0xe4efff, 0xbebdb7, 1.38)
  const sun = new T.DirectionalLight(0xffeac9, 2.72)
  sun.position.set(-580, 530, 300)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 4096)
  Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 10, far: 2250 })
  sun.shadow.normalBias = 0.28
  sun.shadow.bias = -0.00014
  // Three draws the shadows as distances and as colours, and only ever looks at the distances.
  // Let the colours take as little room on the graphics card as they can.
  const { updateMatrices } = sun.shadow
  sun.shadow.updateMatrices = function (light, camera) {
    this.map.texture.format = T.RedFormat
    updateMatrices.call(this, light, camera)
  }
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  scene.add(ambient, sun, sun.target)

  // Reuse the shadow map between changes in light, zoom or the covered area.
  function updateShadows({ x, z, r }, sunMoved, sunRay) {
    const span = r > 520 ? 1040 : r > 175 ? 480 : 205
    if (
      sunMoved ||
      Math.hypot(sun.target.position.x - x, sun.target.position.z - z) > span * 0.36 ||
      span !== sun.shadow.camera.right
    ) {
      sun.target.position.set(x, 0, z)
      Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
    }
    // The shadow depth texture can be reused between small changes in
    // direction. Keep the light on surfaces in step with the sky itself.
    sun.position.copy(sunRay).multiplyScalar(1179).add(sun.target.position)
  }

  return { ambient, sun, updateShadows }
}

// Start measuring only once the world is built. A gap between frames may
// just mean that the camera stopped moving, so count browser frames too.
export function frameSizing({ renderer, camera, software, small, sharpest, resolution = 1 }, lake, afterDraw) {
  let requested, waiting
  let full = sharpest() * resolution
  const budget = frameBudget(full)
  const size = new T.Vector2()
  const pixels = { width: 0, height: 0 }
  let tick = 0, drawnTick = 0, frameTime
  if (!software) requestAnimationFrame(function count(time) {
    tick++
    frameTime = time
    requestAnimationFrame(count)
  })

  let walking = false, lastX, lastZ, lastYaw, lastPitch, lastTime
  let still = 0, recovered = 0, keepLimit = false
  const stallFrames = 5
  let limited = false, slowSteps = 0, smoothSteps = 0, lastSevere = false
  const capWalk = (state, overloaded) => overloaded && state.mode === 'walk' && !state.target
  const aboveCap = () => resolution * .55 > .42
  function willShrink(state, overloaded) {
    return software && !limited && capWalk(state, overloaded) && aboveCap()
  }
  function beginFrame(state = {}, overloaded = false) {
    if (software) {
      // The previous frame has finished by this point in the walk.
      // Resize only at a change of load, never for each camera turn.
      const next = capWalk(state, overloaded)
      if (next !== limited) {
        limited = next
        if (aboveCap()) resize()
      }
      return
    }
    const backedUp = overloaded && (still >= 2 || keepLimit)
    keepLimit = false
    if (requested != null) resize()
    if (tick !== drawnTick) {
      const { mode, target, x, z, yaw, pitch } = state
      const walk = mode === 'walk' && !target, ms = frameTime - lastTime
      let consecutive = tick === drawnTick + 1 && walk === walking, fast = false
      // A desktop may queue several whole scenes while the player
      // stands still. Limit that queue only after two consecutive
      // slow redraws. If two full pictures also took half a second
      // each, keep one in flight until the draw times recover.
      if (!small) {
        const same = walk && walking && x === lastX && z === lastZ && yaw === lastYaw && pitch === lastPitch
        keepLimit = backedUp && walk && ms < 10000 && Math.hypot(x - lastX, z - lastZ) < 2
        // The intervening ticks waited for the last picture. Count
        // that time when measuring a step or turn.
        if (keepLimit) consecutive = true
        if (!same || ms >= 10000) still = recovered = 0
        else if (still < 2) still = consecutive && slowStep(ms) ? still + 1 : 0
        else {
          recovered = ms > 0 && ms < 125 ? recovered + 1 : 0
          if (recovered >= 8) still = recovered = 0
        }
      }
      if (walk && consecutive) {
        // Use the walker's own movement, without head bob, recoil or wind.
        const distance = Math.hypot(x - lastX, z - lastZ)
        const turn = Math.abs((yaw - lastYaw) % (2 * Math.PI))
        const angle = Math.max(Math.min(turn, 2 * Math.PI - turn), Math.abs(pitch - lastPitch))
        // A jump across the map and a stationary redraw break the sample.
        consecutive = distance < 2 && (distance > .0001 || angle > .0001)
        // A run (above the usual 3.8 m/s walk), or about 86 degrees/s.
        fast = consecutive && (distance > .0045 * ms || angle > .0015 * ms)
      }
      // Several long gaps while moving are good evidence the card
      // cannot keep up. Only restore reflections after a sustained
      // run of smooth steps or turns.
      const delayed = walk && consecutive && slowStep(ms)
      if (!small) {
        // Two consecutive steps of a second each already cost more
        // time than five at the ordinary stall threshold. One long
        // pause after a menu, a jump or a tab switch is not enough.
        const severe = delayed && ms >= 1000
        if (slowSteps < stallFrames) {
          // Confirmed slow draws at rest can also trigger lighter water.
          if ((severe && lastSevere) || (still >= 2 && overloaded) || keepLimit) slowSteps = stallFrames
          else slowSteps = delayed ? slowSteps + 1 : 0
        } else if (walk && consecutive) {
          smoothSteps = ms > 0 && ms < 64 ? smoothSteps + 1 : 0
          if (smoothSteps === 90) slowSteps = smoothSteps = 0
        }
        lastSevere = severe
      }
      walking = walk
      lastX = x
      lastZ = z
      lastYaw = yaw
      lastPitch = pitch
      lastTime = frameTime
      if (budget.frame(consecutive, frameTime, fast, delayed && slowSteps >= stallFrames, keepLimit)) {
        if (small) resize()
        else fitView()
      }
      drawnTick = tick
    }
  }

  // Reallocating an antialiased canvas can wait for every outstanding draw.
  // On desktop keep the backing store through turns and stops. Draw into
  // its lower left corner and scale just that rectangle to fill the app.
  function fitView() {
    const { width, height, style } = renderer.domElement
    pixels.width = Math.min(width, Math.max(1, Math.floor(innerWidth * budget.ratio)))
    pixels.height = Math.min(height, Math.max(1, Math.floor(innerHeight * budget.ratio)))
    // Three rounds the viewport here but floors it after an offscreen pass.
    // Keep both conversions on the same physical pixel at fractional DPI.
    renderer.setViewport(0, 0, (pixels.width + .01) / full, (pixels.height + .01) / full)
    style.transformOrigin = 'bottom left'
    style.transform = pixels.width === width && pixels.height === height ? '' :
      `scale(${width / pixels.width}, ${height / pixels.height})`
  }

  // Changing the backing store can wait for a previous draw. Keep
  // the last slider value until the scene can use it. A window resize
  // in the meantime takes the new size and resolution together.
  function requestResolution(scale) {
    if (!afterDraw) return resize(scale)
    if (scale === resolution) {
      requested = waiting = undefined
      return
    }
    requested = scale
    if (!waiting) {
      const previous = afterDraw()
      waiting = previous
      // A rapid reversal or a window resize can leave an older
      // completion outstanding. Only the latest one can release us.
      const release = () => { if (waiting === previous) waiting = undefined }
      previous.then(release, release)
    }
  }
  function resize(scale = requested ?? resolution) {
    requested = waiting = undefined
    // setPixelRatio resizes the canvas too. Change both at once.
    resolution = scale
    full = sharpest() * resolution
    const ratio = software ? Math.min(limited ? .42 : .55, .55 * resolution) : budget.fit(full)
    // Writing even the same canvas dimensions clears and reallocates
    // the backing store. Three keeps the logical size and scale locally.
    // Still set up the lens and viewport on the first visit.
    const scaleOnCard = small || software ? ratio : full
    renderer.getSize(size)
    const resized = size.x !== innerWidth || size.y !== innerHeight
    const scaleOnly = !small && !software && !resized && pixels.width > 0
    if (resized || renderer.getPixelRatio() !== scaleOnCard)
      renderer.setDrawingBufferSize(innerWidth, innerHeight, scaleOnCard)
    else if (pixels.width && pixels.height) return
    if (small || software) {
      pixels.width = renderer.domElement.width
      pixels.height = renderer.domElement.height
    } else fitView()
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    lake.refresh({ scaleOnly })
  }

  return {
    beginFrame, willShrink, resize, requestResolution, pixels,
    get resizing() { return !!waiting },
    get slowAtRest() { return still >= 2 },
    get keepLimit() { return keepLimit },
    get slow() { return slowSteps >= stallFrames },
  }
}
