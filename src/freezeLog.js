// Times use the wall clock. The simulation caps steps at 100 ms and
// would otherwise hide the very pauses we want to measure.
const limit = 250, capacity = 100
const ms = value => Math.round(value * 10) / 10

// Keep measurements inside the render call. A slow draw can be waiting
// for work from earlier in the frame, so report where the wait was seen.
// Never query the driver or retain a mesh, a shader or an item name.
function traceDraws(renderer, frame, now) {
  const { info, renderBufferDirect: draw } = renderer
  const programs = info.programs.length, textures = info.memory.textures
  frame.shadows = !!(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate)
  let longest = 8
  renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    const before = info.programs.length, maps = info.memory.textures
    const start = now()
    draw.call(this, camera, scene, geometry, material, object, group)
    const elapsed = now() - start
    if (elapsed > longest) {
      longest = elapsed
      frame.slowDraw = {
        ms: ms(elapsed),
        pass: !scene ? 'shadow' : renderer.getRenderTarget() ? 'offscreen' : 'screen',
        held: !!(material.userData.held || material.userData.late),
        instanced: !!object.isInstancedMesh,
        newProgram: info.programs.length > before,
        newTexture: info.memory.textures > maps,
      }
    }
  }
  return () => {
    renderer.renderBufferDirect = draw
    frame.programDelta = info.programs.length - programs
    frame.textureDelta = info.memory.textures - textures
  }
}

export function freezeLog(state, now = () => performance.now(), notify) {
  const entries = []
  let enabled = false, renderer, start, current, previous, serial = 0, total = 0
  function reset() {
    current = previous = null
    serial++
  }
  function record(frame, kind, duration) {
    if (duration < limit) return
    if (entries.length === capacity) entries.shift()
    entries.push({ ...frame, kind, durationMs: ms(duration) })
    total++
    notify?.(entries.length)
  }
  let mark
  function phase(name) {
    const end = now()
    current[name] = ms(end - mark)
    mark = end
  }
  const profile = {
    begin() {
      const at = now()
      if (previous) record(previous, 'callback', at - start)
      start = mark = at
      current = { frame: ++frameId, sinceStartMs: Math.round(at), calls: 0 }
    },
    updated() { phase('updateMs') },
    submit(features) {
      phase('prepareMs')
      current.watch = !!features?.wrist
      current.particles = !!(features?.shells?.length || features?.poppers?.length)
    },
    trace(renderer) { return traceDraws(renderer, current, now) },
    submitted(info, pixels) {
      phase('renderMs')
      current.calls = info.calls
      current.triangles = info.triangles
      current.pixels = pixels.width * pixels.height
    },
    // Reuse an existing software fence. Its delay includes the queue
    // and browser polling. It is not the execution time of a shader.
    pending(done) {
      const frame = current, ticket = serial, sent = now()
      done.then(() => {
        if (ticket === serial) record(frame, 'draw completion', now() - sent)
      }, () => {})
    },
    end() {
      phase('finishMs')
      const s = state
      Object.assign(current, {
        mode: s.mode, season: s.season, weather: s.weather, time: s.timeOfDay,
        x: Math.round(s.x), z: Math.round(s.z), heading: Math.round(-s.yaw * 180 / Math.PI),
        fov: Math.round(s.fov), pitch: Math.round((s.pitch ?? 0) * 180 / Math.PI),
        tearing: !!s.tear, food: !!s.food, eating: !!s.food && Number.isFinite(s.mealAge),
        moving: !!(previous && (currentX !== s.x || currentZ !== s.z)),
        turning: !!(previous && (yaw !== s.yaw || pitch !== s.pitch)),
        waving: !!s.wave, swimming: !!s.swimming, crouching: !!s.crouch,
        binoculars: !!s.binoculars, flashlight: !!s.flashlight, climbing: !!s.climb,
      })
      currentX = s.x
      currentZ = s.z
      yaw = s.yaw
      pitch = s.pitch
      previous = current
      current = null
    },
  }
  let currentX, currentZ, yaw, pitch, frameId = 0
  return {
    ready(software) { renderer = software ? 'software' : 'standard' },
    set(value) {
      enabled = value
      reset()
    },
    get enabled() { return enabled },
    get active() { return enabled && renderer ? profile : null },
    get recording() { return current ? profile : null },
    get count() { return entries.length },
    reset,
    report() {
      return { version: 1, thresholdMs: limit, renderer, total, events: entries.slice() }
    },
  }
}

export function saveFreezeLog(log) {
  const blob = new Blob([JSON.stringify(log.report(), null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'kuznechnoe-freezes.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
