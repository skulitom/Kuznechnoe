// A gamepad with the standard layout. Sticks give a direction and how far they
// are pushed, buttons say once that they went down or came up.
const order = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right']
const rest = .16
// Worn sticks never quite come back to the middle. A bend above one is finer there.
export function stick(x = 0, y = 0, bend = 1) {
  const size = Math.hypot(x, y)
  if (size <= rest) return [0, 0]
  const out = Math.min(1, (size - rest) / (1 - rest)) ** bend / size
  return [x * out, y * out]
}
// Whether there is one that the game understands. Browsers only tell after its first button.
export const plugged = (read = () => navigator.getGamepads?.() ?? []) => Array.from(read()).some(p => p?.connected && p.mapping === 'standard')
export function gamepad(read = () => navigator.getGamepads?.() ?? []) {
  let index = null, previous = new Map()
  return () => {
    const all = Array.from(read()).filter(p => p?.connected && p.mapping === 'standard')
    const held = previous.get(index) ?? []
    if (!all.length) {
      previous.clear()
      index = null
      return { on: false, move: [0, 0], look: [0, 0], pressed: [], released: held }
    }
    // A fresh press can take over. With buttons held on two controllers,
    // looking only at what is down would swap them on every frame.
    const down = new Map()
    for (const p of all) down.set(p.index, order.filter((_, i) => p.buttons[i]?.pressed || p.buttons[i]?.value > .5))
    const fresh = p => {
      const before = previous.get(p.index)
      return before && down.get(p.index).some(button => !before.includes(button))
    }
    const active = all.find(p => p.index === index)
    const pad = active && fresh(active) ? active : all.find(fresh) ?? active ?? all[0]
    const now = down.get(pad.index), before = previous.get(pad.index) ?? now
    const switched = index != null && pad.index !== index
    previous = down
    index = pad.index
    return { on: true, switched, move: stick(pad.axes[0], pad.axes[1]), look: stick(pad.axes[2], pad.axes[3], 1.7),
      pressed: now.filter(b => !before.includes(b) && !held.includes(b)), released: held.filter(b => !now.includes(b)) }
  }
}
