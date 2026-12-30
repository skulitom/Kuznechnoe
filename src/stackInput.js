// Only defer a tap when there is actually a choice. A hold must never
// draw (or stow) first: changing hands can stop a task or change Q.
export function stackPress({ delay = 250, schedule = setTimeout, clear = clearTimeout } = {}) {
  let pending
  function cancel(key) {
    // A pointer can be cancelled after a key or bumper has taken over.
    if (key !== undefined && pending?.key !== key) return
    if (pending?.timer != null) clear(pending.timer)
    pending = null
  }
  function start(key, tap, hold, frameTime) {
    cancel()
    if (!hold) return tap()
    const press = { key, tap }
    pending = press
    const open = () => {
      if (pending !== press) return
      pending = null
      hold()
    }
    // A controller is sampled once per frame. On a slow frame it may
    // already be up when a timer fires. Process releases before checking.
    if (frameTime == null) press.timer = schedule(open, delay)
    else Object.assign(press, { after: frameTime + delay, open })
  }
  function frame(now) {
    if (pending?.open && now >= pending.after) pending.open()
  }
  function release(key) {
    if (!pending || pending.key !== key) return
    const { tap } = pending
    cancel()
    tap()
  }
  return { start, release, frame, cancel }
}

// Include an empty hand between the last slot and the first. Stepping
// *inside* a stack wraps without leaving that slot or putting it away.
export function stepAlong(items, by, empty = false) {
  const n = items.length + Number(empty)
  if (!n) return
  const at = items.findIndex(i => i.held)
  return items[((at + by) % n + n) % n]
}

// Horizontal movement reads across rows, vertical movement keeps the
// column where possible. A final short row must still be reachable.
export function choiceIndex(at, count, columns, direction) {
  const last = count - 1
  if (direction === 'home') return 0
  if (direction === 'end') return last
  if (direction === 'left') return Math.max(0, at - 1)
  if (direction === 'right') return Math.min(last, at + 1)
  if (direction === 'up' && at >= columns) return at - columns
  if (direction === 'down' && Math.floor(at / columns) < Math.floor(last / columns)) return Math.min(last, at + columns)
  return at
}
