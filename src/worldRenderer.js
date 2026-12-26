import * as T from 'three'
import { frameBudget } from './frameBudget.js'
import { quickSheets } from './sheetUpload.js'
import { skipHidden, skipStill } from './stillScene.js'

export function worldRenderer(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // Reading the error logs of two hundred programs back from the graphics card holds up the
  // first frame. The site test asks for them, so a broken shader still fails before release.
  renderer.debug.checkShaderErrors = !import.meta.env?.PROD || !!window.checkShaders
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  quickSheets(gl)
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const coarse = matchMedia('(pointer:coarse)').matches, small = software || coarse
  const sharpest = () => Math.min(devicePixelRatio, small ? 1.6 : 1.75)
  // Give the canvas its size while the graphics card has nothing else to do. Later on
  // the page would have to wait for everything that has been sent there by then.
  renderer.setDrawingBufferSize(innerWidth, innerHeight, software ? 0.55 : sharpest())
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.5, 6300)
  // The world frame never moves. Let each animated child update its own
  // transform without forcing every fixed mesh to multiply by identity.
  scene.matrixAutoUpdate = false
  const drawNear = skipStill(scene)
  skipHidden(camera)
  return { renderer, gl, scene, camera, drawNear, small, software, coarse, sharpest }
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
      sun.position.copy(sunRay).multiplyScalar(1179).add(sun.target.position)
      Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
    }
  }

  return { ambient, sun, updateShadows }
}

// Start measuring only once the world is built. A gap between frames may
// just mean that the camera stopped moving, so count browser frames too.
export function frameSizing({ renderer, camera, software, sharpest }, lake) {
  const budget = frameBudget(sharpest())
  let tick = 0, drawnTick = 0, frameTime
  if (!software) requestAnimationFrame(function count(time) {
    tick++
    frameTime = time
    requestAnimationFrame(count)
  })

  function beginFrame() {
    if (tick !== drawnTick) {
      if (budget.frame(tick === drawnTick + 1, frameTime)) resize()
      drawnTick = tick
    }
  }

  function resize() {
    // setPixelRatio resizes the canvas too. Change both at once.
    renderer.setDrawingBufferSize(innerWidth, innerHeight, software ? 0.55 : budget.fit(sharpest()))
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    lake.refresh()
  }

  return { beginFrame, resize }
}
