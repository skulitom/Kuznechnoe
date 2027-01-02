import { BufferAttribute, BufferGeometry, ColorManagement, MeshBasicMaterial, NoToneMapping, Object3D, PerspectiveCamera, Scene, Sphere, StaticDrawUsage, Vector3, Vector4, WebGLRenderTarget } from 'three'
import { breathe, inSlices, inTurns } from './frameBudget.js'
import { pendingPaint, strokesFor, strokesOf, unpainted } from './latePaint.js'
import { alreadyDrawn } from './sameAgain.js'
import { sendSheet } from './sheetUpload.js'

const plain = Object3D.prototype

export const pause = () => new Promise(resolve => setTimeout(resolve, 10))

// Give room builders first use of a wait for the graphics card. Any
// remaining time can go to the ground, a few milliseconds at a time.
// Keep the iterator between waits, without draining it at the end.
export async function meanwhile(wait, later, rest, ground, pause = breathe) {
  let waiting = true
  const over = () => { waiting = false }
  wait.then(over, over)
  for (const make of later) for (const _ of make.ahead()) {
    await rest()
    if (!waiting) return wait
  }
  if (ground) {
    await Promise.resolve()
    function* spare() {
      while (waiting && !ground.next().done) yield
    }
    await inTurns(spare(), pause, 4)
  }
  return wait
}

// Programs are compiled side by side in the background. Asking for a result
// too early holds up the page, so do it only when they are finished.
export function look(program) {
  program.getUniforms()
  program.getAttributes()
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
// Match the future attributes too. A change in vertex colours would
// otherwise leave the bed out of the first picture and require another draw.
export function laterShape(attributes = {}) {
  const shape = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3))
  for (const [name, size] of Object.entries(attributes))
    shape.setAttribute(name, new BufferAttribute(new Float32Array(3 * size), size))
  shape.boundingSphere = new Sphere(undefined, 1e5)
  return shape
}

// The first picture brings along everything in view, more than the graphics card
// can take in one frame. The loading screen stays until that picture is finished,
// so that the walk does not begin with a stop. A readback needs to know
// whether the card actually finished, even when a timeout ends the wait.
export async function drawn(gl, patience = 3000, rest = pause) {
  // A job can start after the loss event. Chromium may still hand out a
  // placeholder fence then, which the restored context cannot use.
  const mark = !gl.isContextLost?.() && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!mark) {
    await rest()
    return false
  }
  const late = performance.now() + patience
  // The canvas can lose and regain its context during a single pause.
  // The old fence is invalid even if the card is already drawing again.
  let lost = false
  const forget = () => { lost = true }
  gl.canvas?.addEventListener('webglcontextlost', forget)
  try {
    gl.flush()
    do {
      await rest()
      if (lost || gl.isContextLost?.()) return false
      const state = gl.clientWaitSync(mark, 0, 0)
      if (state !== gl.TIMEOUT_EXPIRED) return state === gl.ALREADY_SIGNALED || state === gl.CONDITION_SATISFIED
    } while (performance.now() < late)
    return false
  } finally {
    gl.canvas?.removeEventListener('webglcontextlost', forget)
    if (!lost && !gl.isContextLost?.()) gl.deleteSync(mark)
  }
}

// A slow desktop can take over a minute to finish the opening view and
// stall again on the next draw. For a solo walk held on the loading
// screen, let that first fence finish and request one more covered draw.
// Count the wait inside the render call too. Uploads can block there
// before the browser even lets us place the fence.
// A lost context or a stuck driver must never start another wait.
export async function waitForOpening(gl, { coarse, firstRoom, heldView, openingAt, onSubmit }, rest) {
  const held = !coarse && heldView?.mode === 'walk'
  const limit = firstRoom || !coarse ? 60000 : 3000
  const start = openingAt ?? performance.now()
  const fence = drawn(gl, held ? 150000 : limit, rest)
  onSubmit?.(fence)
  const done = await fence
  return held && done && performance.now() - start >= limit
}

// Between checks on the opening picture, measure the same ground
// the walker's hands and feet will need. Start the normal timer first
// so this work can use the wait without extending it.
export function measureStreet(surfaces, { x, z }, rest = pause) {
  let ready = false
  return () => {
    const waiting = rest()
    if (!ready) ready = surfaces.prepareNear(x, z)
    return waiting
  }
}

// A question to the graphics card is only answered after everything it was sent before. During the walk
// that may be a whole street, and the page would stand still until then. So wait for a moment in which
// it gets through all of it at once. One that is always busy has to be asked anyway in the end.
export async function calm(gl, rest = pause, now = () => performance.now(), patience = 1000) {
  const late = now() + patience
  let sent
  do {
    sent = now()
    await drawn(gl, patience, rest)
  } while (now() - sent > 40 && now() < late)
}

// A turn opens several streets at once. Get their large painted sheets to
// the GPU while the forest is being built. Leave the room painters asleep
// and let pictures.js handle images that are still decoding.
function facades(scene) {
  const seen = new Set(), sheets = []
  function upload(map) {
    if (!map?.version || seen.has(map) || pendingPaint(map)) return
    seen.add(map)
    const image = map.image
    if (image?.nodeName === 'CANVAS' && image.width * image.height >= 512 * 1024)
      sheets.push(map)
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
  return sheets
}

export function prepareFacades(renderer, scene) {
  for (const map of facades(scene)) renderer.initTexture(map)
}

// On a desktop drawing in software, the painted walls otherwise arrive
// together on the first turn. Spend a bounded amount on the largest sheets,
// one per existing loading pause. Leave room for the photographs and terrain.
export function* largeFacades(renderer, scene, pixels = 24e6) {
  const area = ({ image }) => image.width * image.height
  for (const map of facades(scene).sort((a, b) => area(b) - area(a))) {
    const size = area(map)
    if (size < 2e6) break
    if (size > pixels) continue
    renderer.initTexture(map)
    pixels -= size
    yield
  }
}

// A surface is sent to the graphics card when it first comes into view, and
// the walk stops while that happens. Doing it for the whole town at once would
// hold up the loading screen. The first view brings its own surfaces, so send
// the rest during the first moments of the walk, a small portion in each
// frame: draw them into a picture of one pixel, with the rooms and seasonal
// things that are still hidden.
// The rooms do not wait for the streets, because the walk may lead into a shop
// at once. Start sending a nearby room while the others are still being furnished.
// Each time, pick the closest of those built so far. Each has its surfaces and the
// object it stands `at`. What has no place, like the things in a pocket, comes last. A room
// that nobody has come near to yet is empty. Then `ahead` holds the steps that are left to
// furnish it, and `dry` tells when the workers have painted what it ordered.
export async function drawLater(renderer, scene, camera, queue, streets, rooms = [], eye = () => camera.position, frame = () => new Promise(requestAnimationFrame), now = () => performance.now()) {
  const dot = new WebGLRenderTarget(1, 1), prepared = new Set(), spot = new Vector3()
  // Two independent requests for the next frame would both get the same one.
  // Share the time for sheets and reserve separate refreshes for geometry.
  // Fast calls can queue an entire atlas before the clock notices.
  // Share four roughly one-megabyte strips across both queues.
  let began, strips = 0, turn = Promise.resolve()
  const full = () => strips >= 4 || now() - began >= 3
  async function rest() {
    turn = turn.then(() => frame())
    await turn
    began = now()
    strips = 0
  }
  // The street and room queues can reach the same material during an
  // upload. Binding a half-sent sheet would force every remaining row
  // through at once, so both queues wait for the same last strip.
  const uploads = new Map()
  async function upload(map) {
    const strokes = strokesFor(map)
    if (strokes) await inSlices(strokes)
    if (full()) await rest()
    for (const _ of sendSheet(renderer, map)) {
      strips++
      if (full()) await rest()
    }
  }
  // A linked program can still take time on its first actual draw. A
  // handful of tiny meshes can start several such programs together.
  // Start at most one new program per turn across both upload queues.
  const started = new Set()
  async function send(surfaces, moved) {
    let sent = 0
    for (const batch of portions(surfaces)) {
      // A turn can reveal a whole block while earlier batches are in flight.
      // Count it as visited even when the camera got there first.
      sent += batch.length
      const part = batch.filter(object => !alreadyDrawn(renderer, object) && within(scene, object))
      if (!part.length) continue
      for (const strokes of part.flatMap(strokesOf)) await inSlices(strokes)
      // Drawing one triangle still uploads every pixel of a new map.
      // A single group can contain several large shop or woodland sheets.
      // Give input and drawing a turn between expensive transfers.
      for (const object of part) {
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of materials) {
          if (prepared.has(material)) continue
          for (const map of sheetsOf(renderer, material)) {
            if (!uploadable(map)) continue
            if (!uploads.has(map)) uploads.set(map, upload(map))
            await uploads.get(map)
          }
          prepared.add(material)
        }
      }
      for (let i = 0; i < part.length;) {
        await rest()
        const unseen = [], before = started.size
        for (; i < part.length; i++) {
          const object = part[i]
          // A turn may already have reached this object during the transfer.
          if (alreadyDrawn(renderer, object) || !within(scene, object)) continue
          // The groups of a single mesh have to go together.
          const { material } = object
          const key = Array.isArray(material) ? material : renderer.properties?.get(material)?.currentProgram
          if (key && !started.has(key)) {
            if (started.size > before) break
            started.add(key)
          }
          unseen.push(object)
        }
        if (unseen.length) drawPart(renderer, scene, camera, unseen, dot)
        // A jump can overtake the middle of a batch too.
        if (moved?.()) return part.slice(i).concat(surfaces.slice(sent))
      }
    }
  }
  function gap({ at }) {
    const { x, z } = eye()
    return at ? Math.hypot(at.getWorldPosition(spot).x - x, spot.z - z) : 1e9
  }
  function* nearest(left = [...rooms]) {
    while (left.length) {
      const gaps = left.map(gap)
      yield left.splice(gaps.indexOf(Math.min(...gaps)), 1)[0]
    }
  }
  // Only things with programs of their own can be drawn. Come back for the others.
  async function outdoors() {
    // A block away, a different street may be just behind the walker.
    // Keep the order through turns and small steps, then reconsider only
    // the unsent part, including anything whose program has arrived since.
    let { x, z } = eye()
    function moved() {
      const here = eye()
      return (here.x - x) ** 2 + (here.z - z) ** 2 >= 32 ** 2
    }
    for (let left = streets(); left.length > 0;) {
      const some = [], others = []
      for (const object of left) {
        if (!alreadyDrawn(renderer, object)) (queue.there(object) ? some : others).push(object)
      }
      if (!some.length && !others.length) break
      if (!some.length) {
        await frame()
        if (!moved()) continue
      }
      const remaining = some.length ? await send(some, moved) : []
      if (remaining) {
        ;({ x, z } = eye())
        left = nearestFirst(remaining.concat(others), { x, z })
      } else left = others
    }
  }
  const built = [], sheets = new Map()
  let wake
  async function furnish() {
    for (const room of nearest()) {
      if (room.ahead) await inSlices(room.ahead())
      // From the middle of a room to its walls it is some five metres.
      for (const object of room.surfaces) queue.add(object, () => gap(room) / 5)
      sheets.set(room, room.dry?.())
      built.push(room)
      wake?.()
      wake = null
    }
  }
  async function indoors() {
    for (let i = 0; i < rooms.length; i++) {
      if (!built.length) await new Promise(resolve => { wake = resolve })
      const room = nearest(built).next().value
      while (!room.surfaces.every(queue.there)) await frame()
      await sheets.get(room)
      await send(room.surfaces)
      room.sent?.()
    }
  }
  await frame()
  began = now()
  await Promise.all([outdoors(), furnish(), indoors()])
  // Goods that are not on any shelf yet.
  for (const strokes of unpainted()) await inSlices(strokes)
  dot.dispose()
}

// An ordinary walk may start without furnishing the flat. In that case
// neither its landing nor the posters and notes there need a lookup.
export function flatAtStart(rooms, furnish, prepare) {
  if (!prepare) return {}
  const home = rooms.find(room => room.make === furnish)
  if (!home) return {}
  const { x, z } = home.at.getWorldPosition(new Vector3())
  return { home, here: { mode: 'walk', x, z } }
}

// A walk can start at the door, before there has been a frame to look ahead.
// Use the same horizontal distance for a room above or below street level.
export function roomAtStart({ at, reach }, { mode, x, z }, extra = 0) {
  if (mode !== 'walk' || !at) return false
  const spot = at.getWorldPosition(new Vector3())
  return Math.hypot(spot.x - x, spot.z - z) < reach + extra
}

// Queuing a shop's programs does not upload its stock. On desktop keep
// the shelves out of sight until drawLater finishes the room, unless
// somebody steps inside. The flat still opens for a walk from home.
export function queueRoomAtStart(room, queue, { near, mode, small, flat }) {
  // Collect even the distant rooms before the street list takes their geometry.
  const { surfaces } = room
  if (!near && small) return
  // Desktop has already built these models. Link their programs behind
  // the loading screen, after the ones needed for the opening view.
  // The buffer uploads can still follow the walker in drawLater.
  for (const object of surfaces) queue.add(object, () => near ? 0 : 1)
  if (near && mode === 'walk' && (small || room.make === flat)) room.sent?.()
}

// The first step inside can demand a whole sheet, even if drawLater
// has sent a few strips. Send nearby stock while loading. A jump across
// town can also beat the painters, so finish the deferred artwork for
// those shops too. Leave their other pictures and geometry in the queue.
export function* stockAtStart(renderer, rooms, home, start) {
  if (start.mode !== 'walk') return
  const sent = new Set()
  for (const room of rooms) {
    if (room === home || !room.sent) continue
    const near = roomAtStart(room.make, start)
    for (const { material } of room.surfaces) for (const item of [material].flat()) {
      for (const map of sheetsOf(renderer, item)) {
        if (!uploadable(map) || sent.has(map)) continue
        const strokes = strokesFor(map)
        if (!near && !strokes) continue
        sent.add(map)
        if (renderer.properties?.get(map)?.__version === map.version) continue
        if (strokes) yield* strokes
        yield* sendSheet(renderer, map)
        yield
      }
    }
  }
}

// Finish pending canvas work in idle slices before showing the shelves.
// The software walk can then sample geometry without triggering paint.
// Direct entry can still consume the rest of a sheet immediately.
export function* paintRoom(surfaces, renderer) {
  const sheets = new Set()
  for (const { material } of surfaces) for (const item of [material].flat()) {
    for (const map of [item?.map, item?.emissiveMap]) {
      const strokes = strokesFor(map)
      if (!strokes || sheets.has(map)) continue
      sheets.add(map)
      yield* strokes
      // Only upload fresh paint. Reading an unrelated, released source
      // would repaint the whole sheet. The walker may have used it while
      // we yielded, in which case the renderer already has this version.
      if (renderer && map.version && strokesFor(map)) {
        yield* sendSheet(renderer, map)
        yield
      }
    }
  }
}

// Linking alone leaves the first buffer transfers and shader execution to
// the first view of a room. After a software frame finishes, use only spare
// time for one small upload. A new game frame always takes priority.
const spare = () => new Promise(done => requestIdleCallback(done, { timeout: 100 }))
export function roomUploads(renderer, scene, camera, frames, idle = spare, finish = drawn) {
  const gl = renderer.getContext(), dot = new WebGLRenderTarget(1, 1)
  function ready(object) {
    const { material } = object
    if (!material?.isMaterial || !within(scene, object) || alreadyDrawn(renderer, object)) return false
    // Three uses the working colour space and no tone mapping for a plain
    // target. Never request a different program or force a late sheet here.
    const linked = renderer.properties.get(material)
    if (!linked.currentProgram || linked.outputColorSpace !== ColorManagement.workingColorSpace ||
        linked.toneMapping !== NoToneMapping) return false
    for (const map of sheetsOf(renderer, material)) {
      if (map?.version && renderer.properties.get(map).__version !== map.version) return false
    }
    return true
  }
  // Keep one upload in flight without holding up the next room's builders.
  let tail = Promise.resolve()
  async function send(surfaces, versions) {
    for (const batch of portions(surfaces, 8, 6000, 256 * 1024)) {
      // A new game frame can start between the fence and the idle
      // callback. Give this batch one more chance, then move on.
      for (let attempt = 0; attempt < 2; attempt++) {
        await frames.shown()
        const deadline = await idle()
        if (gl.isContextLost()) return
        if (frames.shown() || deadline.timeRemaining() < 3) continue
        const part = batch.filter(o => versions.get(o.material) === o.material?.version && ready(o))
        if (!part.length) break
        drawPart(renderer, scene, camera, part, dot)
        await finish(gl)
        break
      }
    }
  }
  return surfaces => {
    const versions = new Map(surfaces.map(({ material }) => [material, material?.version]))
    const sent = tail.then(() => send(surfaces, versions))
    // One failed preview should leave the next room and normal entry alone.
    tail = sent.catch(() => {})
    return sent
  }
}

// A phone has less memory, so each of its rooms waits until somebody comes near. `prepare` the
// next one on the way there, before anybody looks inside. Running there from this far takes ten
// seconds, about as long as a slow phone needs to furnish the largest one in its pauses.
export function roomsAhead(rooms, prepare, reach = 120) {
  const left = new Map(rooms.map(room => [room, room.at.getWorldPosition(new Vector3())]))
  let busy = false
  return ({ x, z }, limit = reach) => {
    if (busy) return
    let room, near = Math.min(reach, limit)
    for (const [each, at] of left) {
      const gap = Math.hypot(at.x - x, at.z - z)
      if (gap < near) [room, near] = [each, gap]
    }
    if (!room) return
    left.delete(room)
    // The opening draw can cover a room after this list was made. It
    // still needs the signal to open, but preparing it again would
    // discard the walker's measurements of the street and furniture.
    if (room.warmed) {
      room.sent?.()
      return
    }
    busy = true
    prepare(room).finally(() => { busy = false })
  }
}

// All pictures of a material. Those that its own program asks for are known once that is made.
const sheetsOf = ({ properties }, material) => new Set([material.map, material.emissiveMap,
  ...Object.values(properties?.get(material).uniforms ?? {}).map(({ value }) => value).filter(value => value?.isTexture)])
const uploadable = map => map?.version && !map.isVideoTexture && !map.isRenderTargetTexture

// The compiler goes through all that hangs on an object. Show it only the object.
export const alone = object => ({ traverse: see => see(object), traverseVisible() {} })

// It also searches the whole town for lights each time. They stay the same while
// the rooms are prepared, so find them once.
export function lightsOf(scene) {
  const lights = []
  scene.traverseVisible(object => { if (object.isLight) lights.push(object) })
  return Object.assign(Object.create(scene), { traverseVisible: see => lights.forEach(see) })
}

// A turn can bring hundreds of shapes into view at once. Pack the six
// switches below the colour width so a lookup needs no arrays or strings.
export function programKind(object) {
  const a = object.geometry?.attributes ?? {}
  const kind = (a.color?.itemSize ?? 0) * 64 + (object.isInstancedMesh ? 32 : 0) +
    (object.instanceColor ? 16 : 0) + (object.isSkinnedMesh ? 8 : 0) +
    (a.normal ? 4 : 0) + (a.tangent ? 2 : 0) + (a.uv1 ? 1 : 0)
  // A spray can with a moving button shares its material with a capped
  // can. Three builds a separate program for each morph layout.
  const morph = object.geometry?.morphAttributes
  const targets = morph && (morph.position ?? morph.normal ?? morph.color)
  if (!targets && !object.morphTexture) return kind
  return kind + 512 * ((targets?.length ?? 0) * 16 + (object.morphTexture ? 8 : 0) +
    (morph?.color ? 4 : 0) + (morph?.normal ? 2 : 0) + (morph?.position ? 1 : 0))
}

// Some materials take other programs from now on. Make those while the walk goes on with the
// old ones, only a few at a time, so that the browser keeps some room for itself. Once the
// last one is there, change over, again a little in each frame.
export async function changePrograms(renderer, scene, camera, change, frame = () => new Promise(requestAnimationFrame), now = () => performance.now(), most = Math.max(2, Math.min(8, navigator.hardwareConcurrency / 2))) {
  const { wanted, submit, enable } = typeof change === 'function' ? { wanted: change } : change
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
  const asked = [], gl = renderer.getContext?.()
  // Three replaces its program list on restoration. Let it compile the
  // new materials as it draws, without querying a discarded program.
  const stale = () => renderer.info.programs !== programs || gl?.isContextLost?.()
  let began = now()
  async function rest() {
    if (now() - began < 2) return
    await frame()
    began = now()
  }
  // A frame can leave the whole street ahead of the question about a
  // program. Wait for its fence as in programQueue, then check all
  // available answers in one slice before submitting another batch.
  async function finish(count) {
    while (asked.length > count) {
      if (gl) {
        await calm(gl, pause, now, 100)
        began = now()
      }
      if (stale()) return
      do {
        const program = asked[0]
        if (program.usedTimes !== 0) {
          if (!program.isReady()) break
          look(program)
        }
        asked.shift()
      } while (asked.length && now() - began < 2)
      if (asked.length > count || now() - began >= 2) {
        await frame()
        began = now()
      }
    }
  }
  for (const model of models) {
    await finish(most - 1)
    if (stale()) break
    const start = programs.length
    const compile = () => renderer.compile(alone(model), camera, lit)
    if (submit) submit(compile)
    else compile()
    // Rooms may also have submitted programs during a pause. Include
    // both sides of the stand-in, without polling unrelated programs.
    const linked = renderer.properties?.get(model.material)?.programs
    for (const program of linked?.values() ?? programs.slice(start)) if (!known.has(program)) {
      known.add(program)
      asked.push(program)
    }
    await rest()
  }
  await finish(0)
  // A precompiled material can still be drawn for the first time during
  // warm-up. Three asks for its current cache key on that first draw.
  enable?.()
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
  const world = new Sphere()
  const gap = object => {
    const sphere = object.boundingSphere ?? object.geometry.boundingSphere
    if (!sphere) return 0
    const { center, radius } = world.copy(sphere).applyMatrix4(object.matrixWorld)
    return Math.hypot(center.x - x, center.z - z) - radius
  }
  return surfaces.map(object => [gap(object), object]).sort((a, b) => a[0] - b[0]).map(([, object]) => object)
}

// A single triangle can upload a whole street. Count the actual arrays,
// including indices and copies, but charge shared vertex buffers only once.
// A phone may already have released an array. Reading it back would block.
function bufferBytes({ geometry, instanceMatrix, instanceColor }, seen) {
  function cost(holder) {
    if (!holder || seen.has(holder) || holder.numberSize) return 0
    seen.add(holder)
    return holder.array?.byteLength ?? 0
  }
  const { attributes, index } = geometry
  let weight = cost(index) + cost(instanceMatrix) + cost(instanceColor)
  for (const key in attributes) weight += cost(attributes[key].data ?? attributes[key])
  return weight
}

// A turn can expose many new terrain tiles at once. On a desktop
// these buffers would all be sent on later frames anyway. Move the
// terrain and the heaviest street meshes ahead of the first walk.
function firstBuffers(streets, least = 256 * 1024) {
  const seen = new Set()
  return streets.filter(object => {
    const { geometry, material } = object
    if (!geometry.drawRange.count || !geometry.attributes.position.count || !material?.visible) return false
    const size = bufferBytes(object, seen)
    return size >= least || size > 0 && material.userData.terrain
  })
}

// Upload these arrays without also drawing every street material and
// texture. The normal queue can still prepare those in distance order.
export function* sendBuffers(renderer, camera, streets) {
  const stage = new Scene(), basic = new MeshBasicMaterial(), dot = new WebGLRenderTarget(1, 1)
  try {
    for (const part of portions(firstBuffers(streets), 128, Infinity, 4 * 1024 * 1024)) {
      drawPart(renderer, stage, camera, part, dot, basic)
      yield
    }
  } finally {
    basic.dispose()
    dot.dispose()
  }
}

export function portions(surfaces, most = 24, points = 12000, bytes = 512 * 1024) {
  const parts = [], seen = new Set()
  let count = 0, used = 0, part
  for (const object of surfaces) {
    const { position } = object.geometry.attributes
    const size = seen.has(position.data ?? position) ? 0 : position.count
    const weight = bufferBytes(object, seen)
    if (!part || count + size > points || used + weight > bytes || part.length >= most) {
      parts.push(part = [])
      count = used = 0
    }
    part.push(object)
    count += size
    used += weight
  }
  return parts
}

function within(scene, object) {
  while (object && object !== scene) object = object.parent
  return !!object
}

// A local group of rocks or plants may have space for hundreds of
// copies but none near the opening view. An empty buffer cannot draw.
function spareCopy(object) {
  return object.isInstancedMesh && object.count === 0 && object.instanceMatrix.count > 0
}

// Linking does not make a software driver execute the shader. Prefer
// a small visible example, but some programs belong only to groups
// that stay hidden until the walker reaches a different part of town.
export function firstDraws(renderer, scene, skip) {
  const chosen = new Map()
  scene.traverse(object => {
    const { geometry, material } = object
    if (!geometry?.attributes.position?.count || !material?.visible || skip.has(object) ||
        object.count === 0 && !spareCopy(object) || geometry.instanceCount === 0 || !geometry.drawRange.count) return
    const program = renderer.properties.get(material).currentProgram
    if (!program) return
    let visible = object.count !== 0
    for (let node = object; node && visible; node = node.parent) visible = node.visible
    const size = geometry.attributes.position.count + (object.count ?? 0)
    const known = chosen.get(program)
    if (!known || visible && !known.visible || visible === known.visible && size < known.size)
      chosen.set(program, { size, object, visible })
  })
  return Array.from(chosen.values(), entry => entry.object)
}

// A software driver can defer most of its work until the first real
// draw. Use one pixel of the canvas behind the loading screen so even
// the colour format and multisampling match the walk. Restore the view
// between batches in case the window changes size while loading.
export function* drawFirstRoom(renderer, scene, camera, surfaces) {
  const viewport = new Vector4(), scissor = new Vector4()
  for (const part of portions(surfaces)) {
    for (const strokes of part.flatMap(strokesOf)) yield* strokes
    const target = renderer.getRenderTarget(), clipped = renderer.getScissorTest()
    renderer.getViewport(viewport)
    renderer.getScissor(scissor)
    // Three rounds for setViewport but floors on a change of target.
    const pixel = 1.01 / renderer.getPixelRatio()
    try {
      renderer.setRenderTarget(null)
      renderer.setViewport(0, 0, pixel, pixel)
      renderer.setScissor(0, 0, pixel, pixel)
      renderer.setScissorTest(true)
      drawPart(renderer, scene, camera, part, null)
    } finally {
      renderer.setViewport(viewport)
      renderer.setScissor(scissor)
      renderer.setScissorTest(clipped)
      renderer.setRenderTarget(target)
    }
    yield
  }
}

// Show the renderer nothing but these objects for one drawing, then put
// everything back. The lights stay, because the programs depend on their number.
export function drawPart(renderer, scene, camera, part, target, basic) {
  const undo = [], before = renderer.getRenderTarget()
  const set = (object, key, value) => {
    const own = Object.hasOwn(object, key), old = object[key]
    object[key] = value
    undo.push(() => { if (own) object[key] = old; else delete object[key] })
  }
  function show(object) {
    // Only a real material needs its view hooks and full shadow index.
    if (basic) {
      set(object, 'material', basic)
      set(object, 'onBeforeRender', plain.onBeforeRender)
      set(object, 'onAfterRender', plain.onAfterRender)
    } else if (object.onBeforeShadow !== plain.onBeforeShadow) {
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
    } else if (!target && spareCopy(object)) {
      // Only the hidden loading pixel may borrow a copy. Keep Three
      // from measuring the whole group by that one placeholder.
      if (!object.boundingSphere) set(object, 'boundingSphere', new Sphere())
      set(object, 'count', 1)
    }
    if (shape.isInstancedBufferGeometry && shape.instanceCount > 1) set(shape, 'instanceCount', 1)
    if (basic) set(shape, 'drawRange', { start: 0, count: 3 })
    else if (object.isMesh && !shape.groups.length && shape.drawRange.count > 3) set(shape.drawRange, 'count', 3)
    set(object, 'visible', true)
    set(object, 'frustumCulled', false)
    set(object.layers, 'mask', camera.layers.mask)
    if (object.children.length) set(object, 'children', [])
  }
  try {
    for (const object of part) show(object)
    set(scene, 'children', [...scene.children.filter(({ isLight }) => isLight), ...part])
    set(scene, 'matrixWorldAutoUpdate', false)
    set(renderer.shadowMap, 'needsUpdate', false)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  } finally {
    for (const back of undo.reverse()) back()
    renderer.setRenderTarget(before)
  }
}

// A street can have materials whose first real pixels are still expensive
// after a one-triangle draw. Sample them while the loading screen is up.
export function drawBehind(renderer, scene, camera, mirrors, bothSides = false) {
  const behind = new PerspectiveCamera(92, 2.5, camera.near, camera.far)
  behind.layers.mask = camera.layers.mask
  const direction = camera.getWorldDirection(new Vector3())
  behind.position.setFromMatrixPosition(camera.matrixWorld)
  behind.rotation.y = Math.atan2(direction.x, direction.z)
  const viewport = renderer.getViewport(new Vector4())
  const hide = [camera, ...mirrors].filter(object => object.visible)
  try {
    for (const object of hide) object.visible = false
    renderer.setViewport(0, 0, 160, 64)
    // Two wide pictures centred 120 degrees either side of the pillow
    // cover the door and window, including their real fragment shaders.
    if (bothSides) {
      behind.rotation.y -= Math.PI / 3
      renderer.render(scene, behind)
      behind.rotation.y += 2 * Math.PI / 3
    }
    renderer.render(scene, behind)
    // A portrait view sees only a narrow strip in front. The first steps
    // can uncover new road surfaces between that strip and the side views.
    if (bothSides && camera.aspect < 1) {
      behind.rotation.y += 2 * Math.PI / 3
      renderer.render(scene, behind)
    }
  } finally {
    renderer.setViewport(viewport)
    for (const object of hide) object.visible = true
  }
}
