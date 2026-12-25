import { BufferAttribute, BufferGeometry, Object3D, Sphere, StaticDrawUsage, Vector3, WebGLRenderTarget } from 'three'
import { breathe, inSlices } from './frameBudget.js'
import { pendingPaint, strokesFor, strokesOf, unpainted } from './latePaint.js'
import { sendSheet } from './sheetUpload.js'

const plain = Object3D.prototype

// Programs are compiled side by side in the background. Asking for a result
// too early holds up the page, so wait until every one of them is finished.
export async function programsReady(programs) {
  // Every question is a trip to the graphics card and back, so ask about one at a time.
  // Look at the finished ones while the others are still on their way.
  let end = performance.now() + 40
  for (const program of [...programs]) {
    while (!program.isReady()) await pause()
    look(program)
    if (performance.now() < end) continue
    await breathe()
    end = performance.now() + 40
  }
}
const pause = () => new Promise(resolve => setTimeout(resolve, 10))
function look(program) {
  program.getUniforms()
  program.getAttributes()
}

// Tell apart what is still hidden among the things that joined the scene after the first `from`.
// `others` stands in for the scene without it.
export function setAside(scene, from = 0) {
  const unseen = object => !object.visible || (object.geometry ? object.isInstancedMesh && !object.count : object.children.every(unseen))
  const hidden = new Set(scene.children.slice(from).filter(unseen))
  return {
    hidden,
    others: {
      traverse: see => { for (const child of scene.children) if (!hidden.has(child)) child.traverse(see) },
      traverseVisible() {},
    },
  }
}

// Three measures a shape when it first looks whether it is in the picture. For the first picture
// that would be all of them at once, so measure the large ones before it, one after the other.
export function* sized(scene, least = 2000) {
  const shapes = new Set()
  scene.traverseVisible(({ geometry: shape, frustumCulled }) => {
    const { position } = shape?.attributes ?? {}
    if (frustumCulled && shape?.boundingSphere === null && position?.count >= least && position.usage === StaticDrawUsage) shapes.add(shape)
  })
  for (const shape of shapes) {
    shape.computeBoundingSphere()
    yield
  }
}

// For a shape that is worked out on approach. Three makes a different program for a shape
// without points, so the one that is needed later would stop the walk. Start with one triangle
// that may turn out to be anywhere, or the real shape would be taken to be as small as this.
export function laterShape() {
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3))
  shape.boundingSphere = new Sphere(undefined, 1e5)
  return shape
}

// The first picture brings along everything in view, more than the graphics card
// can take in one frame. The loading screen stays until that picture is finished,
// so that the walk does not begin with a stop.
export async function drawn(gl, patience = 3000) {
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), late = performance.now() + patience
  if (!mark) return
  gl.flush()
  do await pause()
  while (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < late)
  gl.deleteSync(mark)
}

// A turn opens several streets at once. Get their large painted sheets to
// the GPU while the forest is being built. Leave the room painters asleep
// and let pictures.js handle images that are still decoding.
export function prepareFacades(renderer, scene) {
  const seen = new Set()
  function upload(map) {
    if (!map?.version || seen.has(map) || pendingPaint(map)) return
    seen.add(map)
    const image = map.image
    if (image?.nodeName === 'CANVAS' && image.width * image.height >= 512 * 1024)
      renderer.initTexture(map)
  }
  function visit(material) {
    if (!material || seen.has(material)) return
    seen.add(material)
    upload(material.map)
    upload(material.emissiveMap)
  }
  scene.traverse(({ material }) => {
    if (Array.isArray(material)) material.forEach(visit)
    else visit(material)
  })
}

// A surface is sent to the graphics card when it first comes into view, and
// the walk stops while that happens. Doing it for the whole town at once would
// hold up the loading screen. The first view brings its own surfaces, so send
// the rest during the first moments of the walk, a small portion in each
// frame: draw them into a picture of one pixel, with the rooms and seasonal
// things that are still hidden.
// The rooms do not wait for the streets, because the walk may lead into a shop
// at once. Ask for the programs of all of them first. Then prepare whichever is
// the nearest at the time. Each has its surfaces and the object it stands `at`.
// What has no place, like the things in a pocket, comes last. A room that nobody has come
// near to yet is empty. Then `ahead` holds the steps that are left to furnish it, and `dry`
// tells when the workers have painted what it ordered.
export async function drawLater(renderer, scene, camera, streets, rooms = [], frame = () => new Promise(requestAnimationFrame), now = () => performance.now()) {
  const dot = new WebGLRenderTarget(1, 1), prepared = new Set(), spot = new Vector3()
  // Streets and rooms take turns with the walk, each with a little time in a frame.
  function pace() {
    let began = now()
    return async wait => {
      if (!wait && now() - began < 3) return
      await frame()
      began = now()
    }
  }
  async function send(surfaces, rest) {
    for (const part of portions(surfaces)) {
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
          for (const map of sheetsOf(renderer, material)) {
            if (!map?.version || map.isVideoTexture || map.isRenderTargetTexture || prepared.has(map)) continue
            prepared.add(map)
            const strokes = strokesFor(map)
            if (strokes) await inSlices(strokes)
            await rest()
            for (const _ of sendSheet(renderer, map)) await rest()
          }
        }
      }
      await rest(true)
      drawPart(renderer, scene, camera, part.filter(object => within(scene, object)), dot)
    }
  }
  const gap = ({ at }) => at ? at.getWorldPosition(spot).distanceTo(camera.position) : 1e9
  function* nearest(left = [...rooms]) {
    while (left.length) {
      const gaps = left.map(gap)
      yield left.splice(gaps.indexOf(Math.min(...gaps)), 1)[0]
    }
  }
  async function indoors() {
    const rest = pace(), { programs } = renderer.info, known = new Set(programs), asked = [], needs = new Map(), lit = lightsOf(scene)
    for (const room of nearest()) {
      if (room.ahead) await inSlices(room.ahead())
      for (const object of room.surfaces) {
        await rest()
        renderer.compile(alone(object), camera, lit)
      }
      for (const program of programs) if (!known.has(program)) {
        known.add(program)
        asked.push(program)
      }
      needs.set(room, { count: asked.length, sheets: room.dry?.() })
    }
    let ready = 0
    for (const room of nearest()) {
      const { count, sheets } = needs.get(room)
      for (; ready < count; ready++) {
        let waited = false
        while (!asked[ready].isReady()) {
          await pause()
          waited = true
        }
        await rest(waited)
        look(asked[ready])
      }
      await sheets
      await send(room.surfaces, rest)
    }
  }
  await frame()
  await Promise.all([send(streets(), pace()), rooms.length && indoors()])
  // Goods that are not on any shelf yet.
  for (const strokes of unpainted()) await inSlices(strokes)
  dot.dispose()
}

// A phone has less memory, so each of its rooms waits until somebody comes near. `prepare` the
// next one on the way there, before anybody looks inside. Running there from this far takes ten
// seconds, about as long as a slow phone needs to furnish the largest one in its pauses.
export function roomsAhead(rooms, prepare, reach = 120) {
  const left = new Map(rooms.map(room => [room, room.at.getWorldPosition(new Vector3())]))
  let busy = false
  return ({ x, z }) => {
    if (busy) return
    let room, near = reach
    for (const [each, at] of left) {
      const gap = Math.hypot(at.x - x, at.z - z)
      if (gap < near) [room, near] = [each, gap]
    }
    if (!room) return
    busy = true
    left.delete(room)
    prepare(room).finally(() => { busy = false })
  }
}

// All pictures of a material. Those that its own program asks for are known once that is made.
const sheetsOf = ({ properties }, material) => new Set([material.map, material.emissiveMap,
  ...Object.values(properties?.get(material).uniforms ?? {}).map(({ value }) => value).filter(value => value?.isTexture)])

// The compiler goes through all that hangs on an object. Show it only the object.
export const alone = object => ({ traverse: see => see(object), traverseVisible() {} })

// It also searches the whole town for lights each time. They stay the same while
// the rooms are prepared, so find them once.
export function lightsOf(scene) {
  const lights = []
  scene.traverseVisible(object => { if (object.isLight) lights.push(object) })
  return Object.assign(Object.create(scene), { traverseVisible: see => lights.forEach(see) })
}

// A material takes another program for copies, for coloured copies and for some shapes.
export function programKind(object) {
  const a = object.geometry?.attributes ?? {}
  return [object.isInstancedMesh, !!object.instanceColor, object.isSkinnedMesh, a.color?.itemSize, !!a.normal, !!a.tangent, !!a.uv1].join()
}

// Some materials take other programs from now on. Make those while the walk goes on with the
// old ones, only a few at a time, so that the browser keeps some room for itself. Once the
// last one is there, change over, again a little in each frame.
export async function changePrograms(renderer, scene, camera, wanted, frame = () => new Promise(requestAnimationFrame), now = () => performance.now(), most = Math.max(2, Math.min(8, navigator.hardwareConcurrency / 2))) {
  const { programs } = renderer.info, known = new Set(programs), kinds = new Map(), models = [], lit = lightsOf(scene)
  scene.traverse(object => {
    if (!object.geometry) return
    for (const material of [object.material].flat()) {
      if (!material || !wanted(material)) continue
      const kind = programKind(object), seen = kinds.get(material) ?? []
      if (seen.includes(kind)) continue
      kinds.set(material, [...seen, kind])
      // Three keeps the program with the material, so ask for the new one with a stand-in.
      models.push(Object.create(object, { material: { value: Object.create(material) } }))
    }
  })
  const asked = []
  let began = now()
  async function rest() {
    if (now() - began < 2) return
    await frame()
    began = now()
  }
  async function finish(count) {
    while (asked.length > count) {
      if (!asked[0].isReady()) {
        await frame()
        began = now()
        continue
      }
      look(asked.shift())
      await rest()
    }
  }
  for (const model of models) {
    await finish(most - 1)
    renderer.compile(alone(model), camera, lit)
    for (const program of programs) if (!known.has(program)) {
      known.add(program)
      asked.push(program)
    }
    await rest()
  }
  await finish(0)
  let count = 0
  for (const material of kinds.keys()) {
    material.needsUpdate = true
    if (++count % 6 === 0) await frame()
  }
}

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
