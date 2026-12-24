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
  let index = null, held = null
  return () => {
    const all = Array.from(read()).filter(p => p?.connected && p.mapping === 'standard')
    const down = p => new Set(order.filter((_, i) => p.buttons[i]?.pressed || p.buttons[i]?.value > .5))
    const pad = all.find(p => p.index !== index && down(p).size) ?? all.find(p => p.index === index) ?? all[0]
    if (!pad) {
      const released = [...held ?? []]
      index = held = null
      return { on: false, move: [0, 0], look: [0, 0], pressed: [], released }
    }
    const now = down(pad), before = pad.index === index && held ? held : now
    index = pad.index
    held = now
    return { on: true, move: stick(pad.axes[0], pad.axes[1]), look: stick(pad.axes[2], pad.axes[3], 1.7),
      pressed: [...now].filter(b => !before.has(b)), released: [...before].filter(b => !now.has(b)) }
  }
}
