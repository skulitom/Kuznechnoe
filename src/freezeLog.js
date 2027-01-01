import { story } from './gameMode.js'
import { textureTransfers } from './sheetUpload.js'

// Times use the wall clock. The simulation caps steps at 100 ms and
// would otherwise hide the very pauses we want to measure.
const limit = 250, capacity = 100
const ms = value => Math.round(value * 10) / 10

// Asking for the uniforms of an already linked program can wait for
// earlier frames. Distinguish that lookup from checking compilation.
function programQuery(gl, key) {
  if (key === undefined) return
  if (key === gl.ACTIVE_UNIFORMS) return 'ACTIVE_UNIFORMS'
  if (key === gl.ACTIVE_ATTRIBUTES) return 'ACTIVE_ATTRIBUTES'
  if (key === gl.LINK_STATUS) return 'LINK_STATUS'
  if (key === 0x91b1) return 'COMPLETION_STATUS_KHR'
}

// A shop door can interrupt an upload. Record the rectangle actually
// sent, including the first row if a few strips had already arrived.
// The short form uses the image's natural size, regardless of CSS.
function callDetails(gl, name, args) {
  // On a phone, reaching a new surface can fetch its positions from
  // the card. A read can wait for the whole drawing queue. Only the
  // three-argument form always fills the entire destination.
  if (name === 'getBufferSubData' && args.length === 3 && ArrayBuffer.isView(args[2])) return { bytes: args[2].byteLength }
  if (name === 'getProgramParameter') {
    const query = programQuery(gl, args[1])
    if (query) return { query }
  }
  if (name !== 'texSubImage2D' || args.length !== 7 && args.length < 9) return
  const image = args[6]
  const columns = args.length === 7 ? image?.videoWidth ?? image?.naturalWidth ?? image?.width : args[4]
  const rows = args.length === 7 ? image?.videoHeight ?? image?.naturalHeight ?? image?.height : args[5]
  const firstRow = args[3]
  if ([columns, rows, firstRow].every(Number.isSafeInteger) && columns > 0 && rows > 0 && firstRow >= 0)
    return { columns, rows, firstRow }
}

// Uploads can run before the first draw or between animation callbacks.
// Observe existing calls on this context only, without querying the
// driver. Record sizes without retaining the buffers or their contents.
function traceTransfers(renderer, now, note) {
  const gl = renderer.getContext?.()
  const restore = []
  function watch(target, name) {
    const call = target[name]
    if (typeof call !== 'function') return
    const own = Object.hasOwn(target, name)
    function timed(...args) {
      const start = now()
      const result = call.apply(this, args)
      const elapsed = now() - start
      if (name === 'bufferData') note(name, elapsed, typeof args[1] === 'number' ? args[1] : args[1]?.byteLength)
      else if (elapsed > 8) note(name, elapsed, undefined, callDetails(gl, name, args))
      return result
    }
    if (!Reflect.set(target, name, timed)) return
    restore.push(() => {
      if (target[name] !== timed) return
      if (own) target[name] = call
      else delete target[name]
    })
  }
  // Writing the canvas dimensions can wait for the browser to
  // finish painting the previous view and the controls above it.
  watch(renderer, 'setDrawingBufferSize')
  if (gl) {
    for (const name of [
      'getParameter', 'getQueryParameter', 'getProgramParameter', 'getUniformLocation',
      'bufferData', 'bufferSubData', 'texStorage2D', 'texImage2D', 'readPixels', 'getBufferSubData',
    ]) watch(gl, name)
    for (const name of ['texSubImage2D', 'generateMipmap']) watch(textureTransfers(gl), name)
  }
  return () => { for (const undo of restore) undo() }
}

// Keep measurements inside the render call. A slow draw can be waiting
// for work from earlier in the frame, so report where the wait was seen.
// Never query the driver or retain a mesh, a shader or an item name.
function traceDraws(renderer, frame, now, mirror) {
  const { info, render, renderBufferDirect: draw } = renderer
  const programs = info.programs.length, textures = info.memory.textures
  frame.shadows = !!(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate)
  // The nested town draw resets Three's counters. Capture them on
  // return, before the rest of the main view adds to them again.
  if (mirror) renderer.render = function (...args) {
    if (renderer.getRenderTarget() !== mirror) return render.apply(this, args)
    const start = now()
    const result = render.apply(this, args)
    const { calls, triangles } = info.render
    frame.reflection = { ms: ms(now() - start), calls, triangles }
    return result
  }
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
    if (mirror) renderer.render = render
    renderer.renderBufferDirect = draw
    frame.programDelta = info.programs.length - programs
    frame.textureDelta = info.memory.textures - textures
  }
}

export function freezeLog(state, now = () => performance.now(), notify, inSettings) {
  const entries = [], recent = []
  // A slow interaction can span several animation callbacks. Browser
  // event timing arrives after presentation, sometimes after the gap
  // was recorded. Keep only times, never an event, target or key.
  const responses = new WeakMap()
  let observer
  function noteResponse({ interactionId, startTime, duration, processingStart, processingEnd }, first) {
    if (!interactionId || startTime < first || duration < limit ||
        processingStart < startTime || processingEnd < processingStart ||
        ![startTime, duration, processingStart, processingEnd].every(Number.isFinite)) return
    function consider(frame, end) {
      const shared = Math.min(end, startTime + duration) - Math.max(frame.sinceStartMs, startTime)
      // Chrome rounds durations to 8 ms. When press and release
      // cover about the same gap, keep the longer response.
      if (shared <= 8) return
      const old = responses.get(frame)
      if (old) {
        const difference = shared - old.overlapMs
        if (Math.abs(difference) <= 8 ? duration <= old.durationMs : difference < 0) return
      }
      responses.set(frame, {
        durationMs: ms(duration), overlapMs: ms(shared),
        queueMs: ms(processingStart - startTime), handlerMs: ms(processingEnd - processingStart),
      })
    }
    if (previous) consider(previous, now())
    for (const e of entries) if (e.kind === 'callback') consider(e, e.sinceStartMs + e.durationMs)
  }
  function watchResponses(first) {
    const Observer = globalThis.PerformanceObserver
    if (!Observer?.supportedEntryTypes?.includes('event')) return
    const ticket = serial
    try {
      observer = new Observer(list => {
        if (ticket !== serial) return
        for (const item of list.getEntries()) noteResponse(item, first)
      })
      observer.observe({ type: 'event', durationThreshold: limit })
    } catch {
      observer?.disconnect()
      observer = undefined
    }
  }
  let longestPlay
  let enabled = false, renderer, start, current, previous, stopTracing, serial = 0, total = 0
  let returnedAt, viaPause = false, enabledInSettings = false
  function reset() {
    observer?.disconnect()
    observer = undefined
    stopTracing?.()
    stopTracing = undefined
    current = previous = null
    recent.length = 0
    returnedAt = undefined
    viaPause = enabledInSettings = false
    serial++
  }
  function transfer(call, elapsed, bytes, details) {
    const frame = current ?? previous
    if (!frame) return
    if (Number.isFinite(bytes)) frame.bufferBytes = (frame.bufferBytes ?? 0) + bytes
    if (elapsed <= (frame.slowCall?.ms ?? 8)) return
    const phase = !current ? 'outside' : current.updateMs == null ? 'update' :
      current.prepareMs == null ? 'prepare' : current.renderMs == null ? 'render' : 'finish'
    frame.slowCall = { call, phase, ms: ms(elapsed), ...details }
    if (Number.isFinite(bytes)) frame.slowCall.bytes = bytes
  }
  function record(frame, kind, duration) {
    if (duration < limit) return
    const event = { ...frame, kind, durationMs: ms(duration) }
    // A shadow or reflection can hold up the browser several callbacks
    // later. Keep a short history without asking the driver to wait.
    if (kind === 'callback') {
      if (responses.has(frame)) responses.set(event, responses.get(frame))
      for (const draw of recent) {
        const ageMs = frame.sinceStartMs - draw.sinceStartMs
        if (ageMs > 10000 || !(draw.shadows || draw.reflection)) continue
        event.priorPasses ??= []
        event.priorPasses.push({
          frame: draw.frame, ageMs, x: draw.x, z: draw.z, heading: draw.heading,
          renderMs: draw.renderMs, shadows: !!draw.shadows, reflection: !!draw.reflection,
        })
      }
    }
    // Keep the worst gameplay pause even if the walk back to Settings
    // fills the log. Prefer a newer example when the times are equal.
    if (!event.settingsOpen && (!longestPlay || event.durationMs >= longestPlay.durationMs)) longestPlay = event
    if (entries.length === capacity) entries.splice(entries[0] === longestPlay ? 1 : 0, 1)
    entries.push(event)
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
      if (previous) {
        record(previous, 'callback', at - start)
        if (previous.calls) {
          if (recent.length === 4) recent.shift()
          recent.push(previous)
        }
      }
      if (!previous) watchResponses(at)
      start = mark = at
      current = { frame: ++frameId, sinceStartMs: Math.round(at), calls: 0 }
      // Sample the dialog itself. Its close event can arrive after the
      // first frame back. Keep the time on that frame even if a draw
      // completes much later, without recording any settings values.
      if (inSettings?.()) current.settingsOpen = true
      else {
        if (previous ? previous.settingsOpen : enabledInSettings) {
          returnedAt = at
          viaPause = false
        } else if (!previous && viaPause) returnedAt = at
        if (returnedAt !== undefined && at - returnedAt < 10000) {
          current.sinceSettingsMs = Math.round(at - returnedAt)
          if (viaPause) current.settingsViaPause = true
        }
      }
    },
    updated() { phase('updateMs') },
    preparing(renderer) {
      stopTracing ??= traceTransfers(renderer, now, transfer)
    },
    submit(features) {
      phase('prepareMs')
      current.watch = !!features?.wrist
      current.particles = !!(features?.shells?.length || features?.poppers?.length)
    },
    trace(renderer, mirror) {
      return traceDraws(renderer, current, now, mirror)
    },
    submitted(info, { width, height }) {
      phase('renderMs')
      current.calls = info.calls
      current.triangles = info.triangles
      // The viewport can change before this draw finishes. Equal pixel
      // counts can frame different streets in landscape and portrait.
      current.renderWidth = width
      current.renderHeight = height
      current.pixels = width * height
    },
    // Reuse an existing fence. Its delay includes the queue
    // and browser polling. It is not the execution time of a shader.
    pending(done) {
      const frame = current, ticket = serial, sent = now()
      done.then(complete => {
        if (ticket !== serial) return
        // A timeout or lost context ends the wait without confirming a draw.
        const sample = complete === false ? { ...frame, completionUnknown: true } : frame
        record(sample, 'draw completion', now() - sent)
      }, () => {})
    },
    pendingDesktop(done) {
      current.queueLimited = true
      profile.pending(done)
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
    // Escape suspends the loop. No callbacks see this Settings dialog.
    resumeFromSettings() {
      if (!enabled) return
      reset()
      viaPause = true
    },
    set(value) {
      enabled = value
      reset()
      // The player can close the panel before the first recorded frame.
      // Only a running game can have a return from Settings.
      enabledInSettings = !!(enabled && renderer && inSettings?.())
    },
    get enabled() { return enabled },
    get active() { return enabled && renderer ? profile : null },
    get recording() { return current ? profile : null },
    get count() { return entries.length },
    // Show the longest interval still in the export. Only the open
    // settings panel needs this, never the normal frame loop.
    get longestMs() {
      return entries.reduce((max, event) => Math.max(max, event.durationMs), 0)
    },
    reset,
    report(build) {
      const events = entries.map(e => responses.has(e) ? { ...e, response: responses.get(e) } : e)
      const report = { version: 1, thresholdMs: limit, renderer, game: story() ? 'tuesday' : 'explore', total, events }
      if (typeof build === 'string' && /^[a-f0-9]{7}$/.test(build)) report.build = build
      return report
    },
  }
}

export function saveFreezeLog(log) {
  // Pages already stamps the document with the revision that loaded
  // this tab. A newer build may have been published during the walk.
  const build = document.head.querySelector('script[src="/stats.js"][data-version]')?.dataset.version
  const blob = new Blob([JSON.stringify(log.report(build), null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'kuznechnoe-freezes.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
