// As much of a page as src/talk.js and src/together.js ask for, so that they run in Node.
import { registerHooks } from 'node:module'

registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) })

class Heard {
  ears = []
  addEventListener(type, hear) { this.ears.push([type, hear]) }
  fire(type, more) {
    const e = Object.assign({ target: this, stopped: false, preventDefault() {}, stopPropagation() { e.stopped = true }, stopImmediatePropagation() { e.stopped = true } }, more)
    for (const hear of [this['on' + type], ...this.ears.filter(([t]) => t === type).map(([, f]) => f)]) if (!e.stopped) hear?.(e)
    return e
  }
}
const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? text => ({ width: 8 * text.length }) : () => {}, set: () => true })

export class Tag extends Heard {
  children = []
  own = ''
  id = ''
  value = ''
  title = ''
  hidden = false
  dataset = {}
  // Where it is on the screen, once a test has said so: left, top, right, bottom.
  box = null
  constructor(name) {
    super()
    this.tagName = name.toUpperCase()
    const classes = new Set()
    this.classList = { contains: c => classes.has(c), add: c => classes.add(c), remove: c => classes.delete(c), toggle: (c, on = !classes.has(c)) => (on ? classes.add(c) : classes.delete(c), on) }
    this.style = { setProperty: (key, value) => { this.style[key] = value } }
  }
  getContext() { return paint }
  set className(names) { for (const name of names.split(' ')) this.classList.add(name) }
  get firstChild() { return this.children[0] }
  get textContent() { return this.own + this.children.map(c => c.textContent ?? c).join('') }
  set textContent(text) {
    this.children = []
    this.own = String(text)
  }
  set innerHTML(html) {
    this.children = []
    const open = [this]
    for (const [, end, name, more, text] of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)) {
      if (text) open.at(-1).children.push(text)
      else if (end) open.pop()
      else {
        const tag = new Tag(name)
        for (const [, key, value = ''] of more.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) tag.setAttribute(key, value)
        open.at(-1).append(tag)
        // Self-closing SVG paths in a portrait have no children.
        if (name !== 'input' && !more.trimEnd().endsWith('/')) open.push(tag)
      }
    }
  }
  setAttribute(key, value) {
    if (key === 'class') this.className = value
    else if (key.startsWith('data-')) this.dataset[key.slice(5)] = value
    else if (key === 'hidden') this.hidden = true
    else this[key] = value
  }
  append(...tags) {
    for (const tag of tags) {
      if (tag instanceof Tag) tag.parentNode = this
      this.children.push(tag)
    }
  }
  prepend(...tags) {
    const rest = this.children
    this.children = []
    this.append(...tags, ...rest)
  }
  replaceChildren(...tags) {
    this.children = []
    this.append(...tags)
  }
  put(at, tags) {
    const { parentNode } = this, all = parentNode.children, i = all.indexOf(this) + at
    parentNode.replaceChildren(...all.slice(0, i), ...tags, ...all.slice(i))
  }
  before(...tags) { this.put(0, tags) }
  after(...tags) { this.put(1, tags) }
  remove() { this.parentNode.children = this.parentNode.children.filter(c => c !== this) }
  contains(tag) { return !!tag && (tag === this || this.contains(tag.parentNode)) }
  matches(names) { return names.split(',').map(n => n.trim()).some(n => n[0] === '#' ? this.id === n.slice(1) : n[0] === '.' ? this.classList.contains(n.slice(1)) : this.tagName === n.toUpperCase()) }
  closest(names) { return this.matches(names) ? this : this.parentNode?.closest(names) ?? null }
  querySelectorAll(names) { return this.children.flatMap(c => c instanceof Tag ? [...c.matches(names) ? [c] : [], ...c.querySelectorAll(names)] : []) }
  querySelector(names) { return this.querySelectorAll(names)[0] ?? null }
  // With `clean` nothing of the interface is drawn.
  get seen() { return !this.hidden && !(this.parentNode === app && page.body.classList.contains('clean')) && (this.parentNode?.seen ?? true) }
  getBoundingClientRect() {
    const [left, top, right, bottom] = this.seen && this.box || [0, 0, 0, 0]
    return { left, top, right, bottom }
  }
  focus() { if (this.seen) page.activeElement = this }
  blur() {
    page.activeElement = page.body
    this.fire('blur')
  }
}

export const app = new Tag('main'), status = new Tag('div')
app.id = 'app'
status.id = 'status'
export const page = globalThis.document = Object.assign(new Heard(), {
  body: new Tag('body'), hidden: false, createElement: name => new Tag(name), getElementById: id => id === 'app' ? app : app.querySelector('#' + id), hasFocus: () => true,
})
page.body.append(app)
globalThis.location = { protocol: 'https:', hostname: 'example.org', href: 'https://example.org/', hash: '' }
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
globalThis.MutationObserver = class { observe() {} }
globalThis.getComputedStyle = () => ({ top: '34px' })
globalThis.innerWidth = 1280
globalThis.innerHeight = 720

// An empty page with nothing but the line in which the game speaks.
export function newPage() {
  globalThis.window = new Heard()
  page.body.classList.remove('clean')
  Object.assign(page, { ears: [], hidden: false, activeElement: page.body, pointerLockElement: null })
  Object.assign(status, { hidden: true, box: null })
  app.replaceChildren(status)
}
newPage()
