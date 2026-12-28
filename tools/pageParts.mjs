import { registerHooks } from 'node:module'

// Call before importing the page. A single-player test only needs to skip CSS.
// Shared walks also use the same test connection for PeerJS and WebSocket.
export function installPageImports(connection) {
  if (connection) Object.assign(globalThis, { TestPeer: connection.Peer, WebSocket: connection.Socket })
  return registerHooks({
    resolve(name, from, next) {
      if (name.endsWith('.css')) return { url: 'data:text/javascript,', shortCircuit: true }
      if (connection && name === 'peerjs') return { url: 'data:text/javascript,export const Peer = globalThis.TestPeer', shortCircuit: true }
      return next(name, from)
    },
  })
}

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
    querySelectorAll: name => parts.has(name) ? [parts.get(name)] : [],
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

export function installWalkPage(connection, windowOptions) {
  installPageImports(connection)
  const document = {
    addEventListener() {}, removeEventListener() {}, hidden: false, body: element(), createElement: element,
    getElementById: id => found.get(id) ?? (['app', 'tools', 'menu'].includes(id) ? element() : null),
  }
  Object.assign(globalThis, {
    document, window: { addEventListener() {}, document, performance, ...windowOptions },
    requestAnimationFrame: run => setTimeout(run, 16), MutationObserver: class { observe() {} },
    location: new URL('http://127.0.0.1/?lang=en'), history: {},
  })
  return document
}
