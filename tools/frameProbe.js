// Installed by profile_hitches.py only for --diagnostics. Never wait for
// graphics work inside a measured frame or infer GPU time from CPU time.
(gl, now = () => performance.now()) => {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const queries = []
  let frame, last, stamp, pending
  if (timer) gl.getParameter(timer.GPU_DISJOINT_EXT) // clear an earlier disjoint
  function mark(name) {
    const end = now()
    frame[name] = end - last
    last = end
  }
  return {
    begin(time) {
      stamp = time
      frame = { update: 0, prepare: 0, render: 0, finish: 0, gpu: null, calls: 0, triangles: 0 }
      last = now()
    },
    updated() { mark('update') },
    submit() {
      mark('prepare')
      if (timer && queries.length < 512) {
        pending = gl.createQuery()
        if (pending) gl.beginQuery(timer.TIME_ELAPSED_EXT, pending)
      }
    },
    submitted(info, canvas) {
      if (pending) {
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        queries.push([pending, frame])
        pending = null
      }
      mark('render')
      frame.calls = info.calls
      frame.triangles = info.triangles
      frame.pixels = canvas.width * canvas.height
    },
    end() { mark('finish') },
    sample(time) {
      if (!frame || time !== stamp) throw Error('Missing game loop diagnostics for this frame')
      return frame
    },
    close() {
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
