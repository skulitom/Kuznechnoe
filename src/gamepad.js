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

// Left and right change a focused value. Up and down stay available to
// leave the field. A missing recipient is a prompt, never a destination.
export function adjustField(field, by) {
  if (field.disabled || !by) return false
  if (field.type === 'range') {
    by < 0 ? field.stepDown() : field.stepUp()
    field.dispatchEvent(new Event('input', { bubbles: true }))
  } else if (field.tagName === 'SELECT') {
    const choices = [...field.options].filter(o => o.value && !o.disabled)
    const at = choices.findIndex(o => o.value === field.value)
    const next = at < 0 ? choices.at(by < 0 ? -1 : 0) : choices[at + by]
    if (next) {
      field.value = next.value
      field.dispatchEvent(new Event('change', { bubbles: true }))
    }
  } else return false
  return true
}

// An embedded game may expose the API but block it by Permissions Policy.
// Treat that as a disconnect and avoid triggering a violation every frame.
function standardPads(read = () => navigator.getGamepads?.() ?? []) {
  let pads
  try {
    pads = read()
  } catch (error) {
    if (error.name === 'SecurityError') return null
    throw error
  }
  return Array.from(pads).filter(p => p?.connected && p.mapping === 'standard')
}
// Whether there is one that the game understands. Browsers only tell after its first button.
export const plugged = read => !!standardPads(read)?.length
export function gamepad(read) {
  let index = null, previous = new Map(), held = [], denied = false
  return (listening = true) => {
    const all = denied || !listening ? [] : standardPads(read)
    if (!all?.length) {
      if (!all) denied = true
      // Cancelling input on blur must not throw an item on trigger release.
      const released = listening ? held : []
      held = []
      previous.clear()
      index = null
      return { on: false, move: [0, 0], look: [0, 0], pressed: [], released }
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
    // Finish each press on the pad that started it, even for two A presses
    // in the same frame. A held button on an inactive pad stays inactive.
    const pressed = now.filter(b => !before.includes(b))
    const released = switched ? held : held.filter(b => !now.includes(b))
    // A trigger already down on arrival never started an action here.
    // Its release must not throw or cast for the mouse or a finger.
    if (index == null) held = now.filter(b => b !== 'lt' && b !== 'rt')
    else if (switched) held = pressed
    else held = now.filter(b => held.includes(b) || pressed.includes(b))
    previous = down
    index = pad.index
    return { on: true, switched, move: stick(pad.axes[0], pad.axes[1]), look: stick(pad.axes[2], pad.axes[3], 1.7),
      pressed, released }
  }
}
