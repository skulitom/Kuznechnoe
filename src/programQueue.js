import { Box3, Matrix4, Sphere, Vector3 } from 'three'
import { breathe } from './frameBudget.js'
import { alone, calm, lightsOf, look, pause, programKind } from './warmUp.js'

// The town takes some two hundred and fifty programs on the graphics card, and its rooms another
// seventy. Making them keeps a computer with four cores busy for longer than the page needs to
// build the town, while the first picture shows only a good half of them. So those come first. The
// others are asked for while few are being made, also after the visit has begun. Until its programs
// are there, a thing is left out of the picture. Drawing it anyway would stop the page until then.
export function programQueue(renderer, camera, lit, cores = navigator.hardwareConcurrency || 4, rest = pause) {
  const gl = renderer.getContext()
  // Each material on each kind of thing: how soon it is needed, and its programs once they have been
  // asked for. Zero stands for the first picture, and whatever a picture had to do without comes before that.
  // Keep checking materials for the whole walk. A spent effect or an old
  // visitor must not stay in memory just because we saw it once.
  const known = new WeakMap(), waiting = new Set(), missed = new Set()
  const seen = new WeakSet(), making = new Set(), lanes = Math.max(4, cores)
  let left = [], asked = [], sorted = true, loading = true, going = false

  // `when` works out how soon a thing is needed.
  function add(object, when, onScreen = false) {
    // A thing without a shape takes another program, which nobody needs. It is asked for once it has one.
    if (!shaped(object)) return
    const kind = programKind(object)
    let soon
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!known.has(material)) known.set(material, new Map())
      const kinds = known.get(material)
      let entry = kinds.get(kind)
      if (entry && (entry.ready || entry.programs || entry.when <= 0)) continue
      soon ??= when(object)
      if (!entry) {
        kinds.set(kind, entry = { material, object, when: soon })
        waiting.add(material)
        left.push(entry)
      }
      entry.when = Math.min(entry.when, soon)
      sorted = false
    }
    if (!loading && !going && left.length) finish(onScreen)
  }
  // Whether a thing can be drawn without waiting.
  const there = ({ material }) => material.isMaterial ? !waiting.has(material) : !material.some(one => waiting.has(one))

  function note(some) {
    for (const program of some) if (!seen.has(program)) {
      seen.add(program)
      making.add(program)
    }
  }
  function ready(entry) {
    entry.ready = true
    entry.programs = null
    if (missed.delete(entry) && !loading) self.news = true
    if ([...known.get(entry.material).values()].every(({ ready }) => ready)) waiting.delete(entry.material)
  }
  // Look over what has been finished in the meantime. That happens about in the order in which they were
  // asked for, so it is enough to ask about the oldest ones. Each question may be a trip to the graphics card.
  function settle(end) {
    let open = 0
    for (const program of making) {
      if (open === lanes || performance.now() > end) break
      // One that nobody uses any more never gets ready.
      if (program.usedTimes === 0) making.delete(program)
      else if (program.isReady()) {
        look(program)
        making.delete(program)
      } else open++
    }
    asked = asked.filter(entry => {
      if (entry.programs.some(program => making.has(program))) return true
      ready(entry)
      return false
    })
  }
  function next(reserve) {
    if (!sorted) left.sort((a, b) => a.when - b.when)
    sorted = true
    // Leave some of the computer to the visit once it has begun, but less while something is lacking.
    const few = Math.max(2, Math.min(8, cores / 2)), most = loading ? lanes : missed.size > 0 ? Math.max(few, cores - 1) : few
    if (making.size < most || loading && left[0]?.when <= 0 ||
        making.size < Math.min(reserve, most + 1) && left[0]?.when <= priority) return left.shift()
  }
  // The thing wears only this material for a moment. A copy made with Object.create would leave it alone, but
  // the browser reads whatever others are made from more slowly, and each picture reads every thing again.
  function compile({ material, object }) {
    const previous = !loading && renderer.properties.get(material)?.currentProgram
    const own = object.material
    object.material = material
    try { renderer.compile(alone(object), camera, lit) } finally { object.material = own }
    // Three leaves the newly requested program on the material. A mesh
    // already in view can then read its uniforms before the queue does.
    // Make Three select the right program again on the next real draw.
    const props = renderer.properties.get(material)
    if (previous && props.currentProgram !== previous) material.needsUpdate = true
    return [...props.programs.values()]
  }
  // Ask for the next ones, for a few milliseconds.
  function ask(time = 20) {
    const end = performance.now() + time
    // The ground, the shadows and the views of the trees ask for programs of their own.
    note(renderer.info.programs)
    settle(end)
    submit(end)
  }
  // Linking is asynchronous. A new material often shares a program
  // already checked for another mesh, so it can be in the next frame
  // without a trip to the graphics card to ask about it again.
  function submit(end, reserve = 0) {
    let any = false, entry
    while (performance.now() < end && (entry = next(reserve))) {
      entry.programs = compile(entry)
      entry.object = null
      note(entry.programs)
      if (entry.programs.some(program => making.has(program))) asked.push(entry)
      else ready(entry)
      any = true
    }
    if (any) gl.flush()
  }
  // Everything for the first picture has been asked for, and it can be drawn as far as it goes. What
  // others have asked for has to be there.
  async function begin(all = false) {
    // On a software driver even reading a finished program can block on
    // the entire preceding frame. Drain outstanding work before the walk,
    // while there is no street draw competing with these requests.
    if (all) {
      ask()
      while (left.length || making.size || asked.length) {
        await rest()
        ask()
      }
      // The opening update can add animals and plants that already
      // have a matching program. Give them the usual chance to join
      // this picture before the guard asks for another whole scene.
      initialProgramsReady = true
      return
    }
    do {
      ask()
      await breathe()
    } while (left.some(({ when }) => when <= 0))
    const own = new Set(asked.flatMap(({ programs }) => programs)), theirs = [...making].filter(program => !own.has(program))
    while (theirs.some(program => making.has(program))) {
      await rest()
      ask()
    }
  }
  // Whatever that picture lacked is there now. Returns whether there was anything.
  async function complete() {
    const some = missed.size > 0
    while (missed.size > 0) {
      await rest()
      ask()
    }
    loading = false
    finish()
    return some
  }
  // The others in the pauses of the visit, and later whatever joins it. This does not wait for frames,
  // because slow ones would hold it up and a page in the background gets none. Nor does it ask about programs
  // while the graphics card is busy with something else.
  async function finish(onScreen = false) {
    if (going) return
    going = true
    try {
      if (onScreen) {
        // A first sighting comes from inside renderer.render. Let Three
        // restore its draw state before compiling. Send the request now,
        // but only check the result after the current picture is through.
        await Promise.resolve()
        if (!self.whole) submit(performance.now() + 2)
      }
      while (left.length > 0 || asked.length > 0) {
        await calm(gl, rest)
        ask(2)
      }
    } catch (error) {
      // Rather a walk that stops for a moment than a thing that never turns up.
      self.whole = true
      throw error
    } finally { going = false }
  }
  // A new cat, visitor or item often uses an existing program with
  // fresh uniforms. Record the object here but let its lighting, maps
  // and geometry settle before asking Three which program it needs.
  const newcomers = new Set()
  let priority = 0, initialProgramsReady = false
  function arrived(object) {
    if ((!loading || initialProgramsReady) && !self.whole && object.material?.isMaterial &&
        !known.has(object.material) && newcomers.size < 128) newcomers.add(object)
  }
  function beforeDraw() {
    if (!newcomers.size) return
    const end = performance.now() + 1.5
    // Leave the rest to the usual guard if a whole room appears
    // at once. Submit only, without polling the card for a result.
    // After a turn, try this street before objects from the last one
    // that never came into view. Actual holes in a picture come first.
    const now = --priority
    let fresh = false
    for (const object of newcomers) {
      if (self.whole || performance.now() >= end) break
      if (!object.material?.visible || known.has(object.material) || !shaped(object)) continue
      add(object, () => now, true)
      fresh = true
    }
    newcomers.clear()
    // A previous street can still be linking. A new coat may share
    // an already checked program. Allow one extra link to find out,
    // within the same time budget. Keep that limit across frames.
    if (fresh) submit(end, making.size + 1)
  }
  function lacks(material, object) {
    // Many newly visible objects share a program. Ask only for a missing
    // combination, including when a familiar object changes material.
    const kind = programKind(object)
    let entry = known.get(material)?.get(kind)
    if (!entry) {
      add(object, () => -1, true)
      entry = known.get(material)?.get(kind)
    }
    if (!entry || entry.ready) return false
    if (!missed.has(entry)) {
      missed.add(entry)
      entry.when = -Infinity
      sorted = false
    }
    return true
  }
  // Another material that looks nearly the same and can be drawn already. Without it there would be a hole in the ground.
  function standIn({ standIns }, object) {
    const kind = programKind(object)
    return standIns?.find(other => known.get(other)?.get(kind)?.ready)
  }
  // From now on pictures of the scene do without what is not there yet. Whatever else changes the drawing
  // has to come before this.
  function guard(scene) {
    const { renderBufferDirect: draw } = renderer
    renderer.renderBufferDirect = (camera, where, geometry, material, object, group) => {
      if (where === scene) {
        if (!shaped(object)) return
        if (!self.whole && lacks(material, object)) material = standIn(material, object)
      }
      if (material) draw(camera, where, geometry, material, object, group)
    }
  }
  // A graphics card that has lost everything makes it all again while it draws.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    left = []
    asked = []
    for (const some of [making, waiting, missed]) some.clear()
    newcomers.clear()
    self.whole = true
  })
  // `news` tells that something has come since the last picture that it lacked. A `whole` picture lacks
  // nothing, however long the page has to wait for it.
  const self = { news: false, whole: false, arrived, beforeDraw, add, there, ask, begin, complete, finish, guard }
  return self
}

const shaped = ({ geometry }) => !!geometry?.attributes.position

// Without KHR_parallel_shader_compile asking for a program's uniforms can
// stop the page. Submit the outdoor programs in small batches during loading,
// including the view behind the walker. Leave the answers for queue.begin().
export function visiblePrograms(renderer, camera, scene, prepare) {
  const known = new WeakMap(), lit = lightsOf(scene)
  // Small stand-ins can go first. Their real meshes share the same material
  // and program kind, so the subsequent scene walks skip those requests.
  return function* (roots = [scene], includeHidden = false) {
    const pending = roots.slice().reverse()
    let sent = false, visited = 0
    while (pending.length) {
      if (++visited % 128 === 0) yield
      const object = pending.pop()
      // A change of weather can reveal these meshes in one frame. Link
      // their programs now, leaving their buffers and visibility alone.
      // The last pass also finds samples kept hidden until the first
      // approach. A later mesh can reuse their program without a readback.
      if (!includeHidden && !object.visible && !object.userData.warmForWeather) continue
      for (let i = object.children.length - 1; i >= 0; i--) pending.push(object.children[i])
      if (!object.material || !shaped(object)) continue
      const kind = programKind(object)
      let fresh = false
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (!known.has(material)) known.set(material, new Set())
        const kinds = known.get(material)
        if (kinds.has(kind)) continue
        kinds.add(kind)
        fresh = true
      }
      if (!fresh) continue
      prepare(object)
      renderer.compile(alone(object), camera, lit)
      sent = true
      yield
    }
    if (sent) renderer.getContext().flush()
  }
}

// Tells how soon a thing is needed. `places` are where the visit begins and where it is likely to go on.
// What stands ahead there is needed at once, and so is what looks large from there, whichever way the
// visitor turns. The rest follows by size: how many times half its own size it is away. What is still hidden
// often turns up when somebody comes close, so whatever is near takes its turn among those. If nobody knows a
// place, anything may be in the first picture.
const large = 15, last = 1e6
export function firstView(places, aspect) {
  // A little wider than the lens.
  const ahead = Math.atan(aspect), views = places.map(({ x, z, yaw, pitch = 0, r = 0, mode }) => {
    const ax = -Math.sin(yaw), az = -Math.cos(yaw), back = mode === 'walk' ? 0 : r, level = back * Math.cos(pitch)
    return { x: x - level * ax, z: z - level * az, ax, az, up: back * Math.sin(pitch) }
  })
  return object => {
    if (!views.length) return 0
    if (object.isInstancedMesh && !object.count) return last
    let hidden = false
    for (let o = object; o; o = o.parent) hidden ||= !o.visible
    const { center, radius } = around(object)
    // Nobody knows where these are going to be.
    if (!object.frustumCulled || radius < 0) return hidden ? last : 0
    return Math.min(...views.map(({ x, z, ax, az, up }, later) => {
      const dx = center.x - x, dz = center.z - z, away = Math.hypot(dx, dz, up) / Math.max(radius, .1)
      if (hidden) return later + large + away
      return later + (away < large || Math.abs(Math.atan2(dx * az - dz * ax, dx * ax + dz * az)) < ahead ? 0 : away)
    }))
  }
}

// About where a thing is, and how large. Its shape may still grow while the town is being built. So
// this does not ask three.js, which would take the answer for good, and looks at some of the points.
const ball = new Sphere(), box = new Box3(), spot = new Vector3(), copy = new Matrix4()
function around(object, some = 12) {
  const { geometry, instanceMatrix } = object, known = instanceMatrix ? object.boundingSphere : geometry.boundingSphere
  object.updateWorldMatrix(true, false)
  if (known) return ball.copy(known).applyMatrix4(object.matrixWorld)
  const { position } = geometry.attributes, copies = instanceMatrix ? object.count : 1
  box.makeEmpty()
  for (let n = 0; n < some && position?.count; n++) {
    spot.fromBufferAttribute(position, Math.floor(n * position.count / some))
    if (instanceMatrix) spot.applyMatrix4(copy.fromArray(instanceMatrix.array, 16 * Math.floor(n * copies / some)))
    box.expandByPoint(spot.applyMatrix4(object.matrixWorld))
  }
  return box.getBoundingSphere(ball)
}
