import { Object3D, WebGLRenderTarget } from 'three'
import { inSlices } from './frameBudget.js'
import { strokesOf, unpainted } from './latePaint.js'

const plain = Object3D.prototype

// Programs are compiled side by side in the background. Asking for a result
// too early holds up the page, so wait until every one of them is finished.
export async function programsReady(programs) {
  let left = programs
  while ((left = left.filter(program => !program.isReady())).length) await pause()
  programs.forEach(look)
}
const pause = () => new Promise(resolve => setTimeout(resolve, 10))
function look(program) {
  program.getUniforms()
  program.getAttributes()
}

// A surface is sent to the graphics card when it first comes into view, and
// the walk stops while that happens. Doing it for the whole town at once would
// hold up the loading screen. The first view brings its own surfaces, so send
// the rest during the first moments of the walk, a small portion in each
// frame: draw them into a picture of one pixel, with the rooms and seasonal
// things that are still hidden. A stage of `rooms` has its pictures painted and
// its programs compiled first.
export async function drawLater(renderer, scene, camera, stages, frame = () => new Promise(requestAnimationFrame), now = () => performance.now()) {
  const dot = new WebGLRenderTarget(1, 1)
  const prepared = new Set()
  await frame()
  let began = now()
  const rest = async () => {
    if (now() - began < 3) return
    await frame()
    began = now()
  }
  for (const { rooms, surfaces } of stages) {
    if (rooms) for (const strokes of unpainted()) await inSlices(strokes)
    for (const part of portions(surfaces())) {
      for (const strokes of part.flatMap(strokesOf)) await inSlices(strokes)
      // Drawing one triangle still uploads every pixel of a new map.
      // A single group can contain several large shop or woodland sheets.
      // Give input and drawing a turn between expensive transfers.
      for (const object of part) {
        if (!within(scene, object)) continue
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of materials) {
          if (prepared.has(material)) continue
          prepared.add(material)
          for (const map of [material.map, material.emissiveMap]) {
            if (!map?.version || map.isVideoTexture || map.isRenderTargetTexture || prepared.has(map)) continue
            await rest()
            renderer.initTexture(map)
            prepared.add(map)
          }
        }
      }
      if (rooms) {
        const known = new Set(renderer.info.programs)
        for (const object of part) {
          await rest()
          renderer.compile(alone(object), camera, scene)
        }
        for (const program of renderer.info.programs.filter(program => !known.has(program))) {
          while (!program.isReady()) {
            await pause()
            began = -Infinity
          }
          await rest()
          look(program)
        }
      }
      await frame()
      drawPart(renderer, scene, camera, part.filter(object => within(scene, object)), dot)
    }
  }
  dot.dispose()
}

// The compiler goes through all that hangs on an object. Show it only the object.
const alone = object => ({ traverse: see => see(object), traverseVisible() {} })

// Everything with a shape in these objects, except what is in `known`, which then holds it too.
export function surfacesOf(roots, known = new Set()) {
  const found = []
  for (const root of roots) root.traverse(object => {
    if (!object.geometry?.attributes.position || known.has(object)) return
    known.add(object)
    found.push(object)
  })
  return found
}

// The closest first, because the walk may turn around at once.
export function nearestFirst(surfaces, { x, z }) {
  const gap = object => {
    const sphere = object.boundingSphere ?? object.geometry.boundingSphere
    if (!sphere) return 0
    const { center, radius } = sphere, m = object.matrixWorld.elements
    return Math.hypot(m[0] * center.x + m[8] * center.z + m[12] - x, m[2] * center.x + m[10] * center.z + m[14] - z) - radius
  }
  return surfaces.map(object => [gap(object), object]).sort((a, b) => a[0] - b[0]).map(([, object]) => object)
}

// What is sent to the graphics card together.
export function portions(surfaces, most = 24, points = 12000) {
  const parts = []
  let count = Infinity
  for (const object of surfaces) {
    const size = object.geometry.attributes.position.count
    if (count + size > points || parts.at(-1).length >= most) {
      parts.push([])
      count = 0
    }
    parts.at(-1).push(object)
    count += size
  }
  return parts
}

function within(scene, object) {
  while (object && object !== scene) object = object.parent
  return !!object
}

// Show the renderer nothing but these objects for one drawing, then put
// everything back. The lights stay, because the programs depend on their number.
export function drawPart(renderer, scene, camera, part, target) {
  const undo = [], before = renderer.getRenderTarget()
  const set = (object, key, value) => {
    const own = Object.hasOwn(object, key), old = object[key]
    object[key] = value
    undo.push(() => { if (own) object[key] = old; else delete object[key] })
  }
  for (const object of part) {
    // Send the full shape, not the shorter list of faces for a distant view.
    if (object.onBeforeShadow !== plain.onBeforeShadow) {
      object.onBeforeShadow()
      set(object, 'onBeforeShadow', plain.onBeforeShadow)
      set(object, 'onBeforeRender', plain.onBeforeRender)
    }
    // Three sends the entire buffer even for one triangle of one copy, so
    // don't draw the others. Grouped shapes need every material's turn.
    const shape = object.geometry
    // Drawing measures a group once and for all, so measure every copy first.
    if (object.isInstancedMesh && object.count > 1) {
      if (!object.boundingSphere) object.computeBoundingSphere()
      set(object, 'count', 1)
    }
    if (shape.isInstancedBufferGeometry && shape.instanceCount > 1) set(shape, 'instanceCount', 1)
    if (object.isMesh && !shape.groups.length && shape.drawRange.count > 3) set(shape.drawRange, 'count', 3)
    set(object, 'visible', true)
    set(object, 'frustumCulled', false)
    set(object.layers, 'mask', camera.layers.mask)
    if (object.children.length) set(object, 'children', [])
  }
  set(scene, 'children', [...scene.children.filter(({ isLight }) => isLight), ...part])
  set(scene, 'matrixWorldAutoUpdate', false)
  set(renderer.shadowMap, 'needsUpdate', false)
  try {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  } finally {
    renderer.setRenderTarget(before)
    for (const back of undo.reverse()) back()
  }
}
