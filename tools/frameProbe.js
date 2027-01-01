// Installed by profile_hitches.py only for --diagnostics. Never wait for
// graphics work inside a measured frame or infer GPU time from CPU time.
(gl, now = () => performance.now()) => {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const queries = [], completions = []
  let queryLimit = 512
  let frame, started, last, stamp, pending, drawing
  let inside = false
  const restore = []
  function watch(name, active, count, longest) {
    const call = gl[name], own = Object.hasOwn(gl, name)
    if (!call) return
    function timed(...args) {
      if (!active(...args)) return call.apply(this, args)
      const start = now()
      const value = call.apply(this, args)
      const elapsed = now() - start
      frame[count] = (frame[count] ?? 0) + 1
      frame[longest] = Math.max(frame[longest] ?? 0, elapsed)
      return value
    }
    if (!Reflect.set(gl, name, timed) || gl[name] !== timed) {
      for (const undo of restore) undo()
      throw Error('Cannot trace WebGL ' + name)
    }
    restore.push(() => {
      if (gl[name] !== timed) return
      if (own) gl[name] = call
      else delete gl[name]
    })
  }
  // A linked shader can still wait for earlier GPU work when Three first
  // asks for its uniforms. Count just those calls made while rendering.
  watch('getProgramParameter', (_, key) => drawing && key === gl.ACTIVE_UNIFORMS, 'uniformReads', 'uniformWaitMs')
  // Moving onto a surface can ask for its geometry during the update,
  // before a draw starts. Time the original read without issuing another.
  watch('getBufferSubData', () => inside, 'readbacks', 'readbackWaitMs')
  if (timer) gl.getParameter(timer.GPU_DISJOINT_EXT) // clear an earlier disjoint
  function mark(name) {
    const end = now()
    frame[name] = end - last
    last = end
  }
  return {
    // A walk to the door can exhaust a whole visit's timer allowance.
    // Give the way back and each turn their own budget. Keep the queries
    // until close() so even a long route never polls during play.
    phase() {
      queryLimit = queries.length + 2048
      // Even a draw between two measured legs can delay the next input.
      // Keep its fence without waiting for it here.
      return completions.at(-1)
    },
    begin(time) {
      stamp = time
      frame = { update: 0, prepare: 0, render: 0, finish: 0, gpu: null, calls: 0, triangles: 0 }
      inside = true
      started = last = now()
    },
    updated() { mark('update') },
    submit(features, state) {
      mark('prepare')
      if (state?.mode === 'walk') {
        const { x, z, yaw, pitch, fov } = state
        const tenths = 1800 / Math.PI
        frame.pose = {
          x: Math.round(100 * x) / 100, z: Math.round(100 * z) / 100,
          heading: ((Math.round(-yaw * tenths) % 3600 + 3600) % 3600) / 10,
          pitch: Math.round(pitch * tenths) / 10, fov,
        }
      }
      drawing = true
      if (timer && queries.length < queryLimit) {
        pending = gl.createQuery()
        if (pending) gl.beginQuery(timer.TIME_ELAPSED_EXT, pending)
      }
    },
    // A turn can draw the town twice. Read the nested counters before
    // Three reuses them. Keep one GPU timer around the whole picture.
    trace(renderer, mirror) {
      // Three clears this flag when it updates the map. The browser may
      // only show the delay several callbacks after this submission.
      const map = renderer.shadowMap
      if (map) frame.shadows = !!(map.enabled && map.needsUpdate)
      if (!mirror) return
      const render = renderer.render
      frame.reflection = null
      renderer.render = function (...args) {
        if (renderer.getRenderTarget() !== mirror) return render.apply(this, args)
        const start = now()
        const result = render.apply(this, args)
        const { calls, triangles } = renderer.info.render
        frame.reflection = { ms: now() - start, calls, triangles }
        return result
      }
      return () => { renderer.render = render }
    },
    submitted(info, canvas) {
      drawing = false
      if (pending) {
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        queries.push([pending, frame])
        pending = null
      }
      mark('render')
      frame.calls = info.calls
      frame.triangles = info.triangles
      frame.pixels = canvas.width * canvas.height
      return frame.pose
    },
    // A software draw can outlive several callbacks. Follow the game's
    // own fence, keeping its result with the callback that submitted it.
    pending(done) {
      if (!frame.calls) return
      const row = frame, start = started
      completions.push(done.then(() => {
        const end = now()
        row.drawMs = end - start
        return end
      }, () => { row.drawMs = null }))
    },
    end() {
      inside = false
      mark('finish')
    },
    sample(time) {
      if (!frame || time !== stamp) throw Error('Missing game loop diagnostics for this frame')
      return frame
    },
    async close() {
      for (const undo of restore) undo()
      if (completions.length) await Promise.all(completions)
      if (!timer) return
      // Results are read once, after the last measured interval. Unavailable
      // samples, or a clock reset at any point in the run, leave gpu null.
      const valid = !gl.getParameter(timer.GPU_DISJOINT_EXT)
      for (const [query, row] of queries) {
        if (valid && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE))
          row.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
        gl.deleteQuery(query)
      }
    },
  }
}
