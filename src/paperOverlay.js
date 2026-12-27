// The offset lives in the drawing, independent of screen size, pan and
// magnification. Keep both registration marks on the page while dragging.
export function paperOverlay({ start, bounds, tolerance, step }, matched, record) {
  const clamp = (n, limit) => Math.min(limit, Math.max(-limit, n))
  const directions = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }
  let [x, y] = matched ? [0, 0] : start
  let failed = false
  function move(dx, dy) {
    if (matched || !Number.isFinite(dx) || !Number.isFinite(dy)) return
    x = clamp(x + dx, bounds[0])
    y = clamp(y + dy, bounds[1])
    failed = false
    if (Math.hypot(x, y) > tolerance) return
    if (record()) {
      matched = true
      x = y = 0
    } else failed = true
  }
  return {
    get state() { return { x, y, matched, failed } },
    drag(dx, dy, scale) {
      if (matched || !(scale > 0)) return false
      move(dx / scale, dy / scale)
      return true
    },
    key(k) {
      if (k === 'home' || k === '0') {
        x = start[0]
        y = start[1]
        matched = failed = false
      } else if (Object.hasOwn(directions, k)) move(...directions[k])
      else return false
      return true
    },
  }
}
