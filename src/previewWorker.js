import './hypot.js'
import './quickShapes.js'
import * as T from 'three'
import { play } from './gameMode.js'
import { english, toggleLanguage } from './language.js'
import { controlRect, visiblePlate } from './inspectFace.js'
import { dressedWalker } from './previewFigure.js'
import { inspectModel, applyInspectionBitmap } from './inspectModel.js'

// Some of the original label painters use HTML canvases. Their 2D drawing
// calls work on an offscreen sheet here as well.
const worker = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope
if (worker) self.document = {
  createElement(name) {
    if (name !== 'canvas') throw new Error('Unexpected element in preview: ' + name)
    return new OffscreenCanvas(300, 150)
  },
}

let screen, renderer
const views = {}
function makeView(item) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 30)
  const key = new T.DirectionalLight(0xffefd9, 2.35), rim = new T.DirectionalLight(0xc5f4ff, 2.2)
  const side = item ? 1 : -1
  key.position.set(-3 * side, 5, 4 * side)
  rim.position.set(4 * side, 3, -2 * side)
  const fill = new T.HemisphereLight(0xfff8ee, 0xc7d2eb, 1.9)
  scene.add(fill, key, rim)
  camera.position.set(0, item ? 0 : 1.5, side * 5)
  camera.lookAt(0, item ? 0 : 1, 0)
  return { scene, camera, key, fill }
}

function render({ kind, game, english: en, subject, width, height, yaw, pitch = 0, zoom = 1, panX = 0, panY = 0, lit }) {
  if (!renderer) {
    screen = new OffscreenCanvas(width, height)
    renderer = new T.WebGLRenderer({ canvas: screen, alpha: true, antialias: true })
    renderer.debug.onShaderError = () => { throw new Error('Preview shader failed') }
  }
  if (renderer.getContext().isContextLost()) throw new Error('Preview context lost')
  play(game)
  if (en !== english) toggleLanguage()
  const item = kind === 'item', view = views[kind] ??= makeView(item)
  const { scene, camera } = view
  // A low beam picks out raised edges as the object turns. Reuse the
  // same light rig and shader programs, leaving the portrait alone.
  if (item) {
    if (lit) view.key.position.set(-6, 1, 1.6)
    else view.key.position.set(-3, 5, 4)
    view.key.intensity = lit ? 4.1 : 2.35
    view.fill.intensity = lit ? 1.15 : 1.9
  }
  const signature = JSON.stringify(item ? [subject, game, en] : subject)
  let previous
  if (!item && view.figure && view.signature !== signature) {
    view.figure.update(subject)
    view.signature = signature
  } else if (signature !== view.signature) {
    const figure = item ? inspectModel(subject) : dressedWalker(subject)
    if (!figure) return null
    if (item) {
      const size = new T.Box3().setFromObject(figure.root, true).getSize(new T.Vector3())
      figure.root.scale.setScalar(2 / Math.max(size.x, size.y, size.z))
    }
    previous = view.figure
    previous?.root.removeFromParent()
    scene.add(figure.root)
    view.figure = figure
    if (item) {
      view.plate = view.tag = null
      figure.root.traverse(o => {
        if (o.userData.imprint || o.userData.reel || o.userData.stitches) view.plate = o
        if (o.userData.inspectFace) view.tag = o
      })
    }
    view.signature = signature
  }
  const aspect = width / height
  const h = item ? 1.2 / (zoom * Math.min(1, aspect)) : Math.max(1.1, .46 / aspect), w = h * aspect
  Object.assign(camera, { left: -w * (1 + 2 * panX), right: w * (1 - 2 * panX), top: h * (1 + 2 * panY), bottom: -h * (1 - 2 * panY) })
  camera.updateProjectionMatrix()
  view.figure.root.rotation.set(pitch, yaw, 0, 'XYZ')
  if (screen.width !== width || screen.height !== height) renderer.setSize(width, height, false)
  // Render a replacement before releasing the last user of its shaders.
  try {
    renderer.render(scene, camera)
    return screen.transferToImageBitmap()
  } finally {
    previous?.dispose()
  }
}

if (worker) self.onmessage = ({ data }) => {
  try {
    if (data.image) {
      applyInspectionBitmap(data.subject, data.image)
      if (views.item) views.item.signature = null
    }
    const bitmap = render(data)
    const item = data.kind === 'item' && views.item
    if (bitmap && (item?.plate || item?.tag)) {
      self.postMessage({ bitmap, visible: visiblePlate(item.plate, item.camera), tag: controlRect(item.tag, item.camera) }, [bitmap])
    } else self.postMessage(bitmap, bitmap ? [bitmap] : [])
  } catch (error) {
    console.warn('Could not draw preview', error)
    self.postMessage(null)
  }
}
