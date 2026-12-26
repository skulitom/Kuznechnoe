// Enough of a browser for tests of whole pages: elements that take whatever is done to them, and are found again by their id.
export const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })

// Only suites that draw onto a canvas need these globals.
export function installCanvas() {
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
}

export const found = new Map()
export function element() {
  const names = new Set(), parts = new Map(), own = {
    style: { setProperty() {} }, dataset: {}, hidden: false, open: false, textContent: '', value: '', innerHTML: '', getContext: () => paint,
    classList: { add: n => names.add(n), remove: n => names.delete(n), contains: n => names.has(n), toggle: (n, on = !names.has(n)) => on ? names.add(n) : names.delete(n) },
    querySelector: name => parts.get(name) ?? (parts.set(name, element()), parts.get(name)),
  }
  const it = new Proxy(own, {
    get(_, key) {
      if (key === 'children') own.children ??= [element(), element()]
      if (key === 'parentNode') own.parentNode ??= element()
      return key in own ? own[key] : () => {}
    },
    set(_, key, value) {
      own[key] = value
      if (key === 'id') found.set(value, it)
      if (key === 'innerHTML') for (const [, id] of value.matchAll(/ id="(\w+)"/g)) found.set(id, element())
      return true
    },
  })
  return it
}
