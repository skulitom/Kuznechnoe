import { mostRopes, readKnot, readRope, writeKnot, writeRope } from './ropePlan.js'

// Ropes that hang in the town. The host looks after them, as after the campfires. A guest asks, and
// pays at once. What is refused, or never answered by an older host, comes back.
const { hypot, abs } = Math
const reach = 3, patience = 2.5
export function ropePlay({ fits = () => true, used = () => false, guest = () => false, send = () => {}, ask = () => false, gain = () => {} }) {
  const own = new Map(), asked = []
  let away = null, next = 1, revision = 0
  const near = (r, p) => hypot(r.x - p.x, r.z - p.z) < reach && (abs(r.y - p.y) < reach || abs(r.y - r.length - p.y) < reach)
  function forget() {
    away = null
    revision++
    // A rope that was not tied after all goes back into the bag.
    for (const { tie } of asked.splice(0)) if (tie) gain()
  }
  function ropes() {
    if (guest()) return away ??= new Map()
    if (away) forget()
    return own
  }
  function apply(deed, pose) {
    if (deed.id) {
      const rope = own.get(deed.id)
      if (!rope || !near(rope, pose) || used(rope)) return
      own.delete(deed.id)
      send('gone ' + deed.id)
    } else {
      if (own.size >= mostRopes || !near(deed, pose) || [...own.values()].some(r => hypot(r.x - deed.x, r.z - deed.z) < 1) || !fits(deed)) return
      const rope = { id: next++, ...deed }
      own.set(rope.id, rope)
      send(writeRope(rope))
    }
    revision++
    return true
  }
  function use(deed, pose) {
    if (!guest()) {
      if (!apply(deed, pose)) return false
      if (deed.id) gain()
      return true
    }
    if (asked.length > 3 || !ask(writeKnot(deed))) return false
    asked.push({ tie: !deed.id, left: patience })
    return true
  }
  function receive(text) {
    if (text === 'yes' || text === 'no') {
      const act = asked.shift()
      // Tied: it is out of the bag already. Taken: here it is.
      if (act && act.tie === (text === 'no')) gain()
      return
    }
    if (!guest()) return
    if (text === 'all') {
      ropes().clear()
      return void revision++
    }
    const gone = /^gone ([1-9]\d{0,9})$/.exec(text), rope = readRope(text)
    if (gone) ropes().delete(Number(gone[1]))
    else if (rope && (ropes().size < mostRopes || ropes().has(rope.id))) ropes().set(rope.id, rope)
    revision++
  }
  // The host has left, and this player looks after the ropes of the walk from here on.
  function adopt() {
    if (away) {
      // Those that hung in my own town before go back into the bag.
      for (const _ of own) gain()
      own.clear()
      for (const [id, rope] of away) {
        own.set(id, rope)
        next = Math.max(next, id + 1)
      }
    }
    forget()
  }
  const keep = () => [...own.values()].map(writeRope)
  return {
    use, receive, keep, adopt,
    requested(text, pose) {
      const deed = readKnot(text)
      return !!deed && !!apply(deed, pose)
    },
    news: () => ['all', ...keep()],
    restore(texts) {
      if (!Array.isArray(texts)) return
      for (const rope of texts.slice(0, mostRopes).map(readRope)) if (rope) {
        own.set(rope.id, rope)
        next = Math.max(next, rope.id + 1)
      }
      revision++
    },
    step(dt) {
      ropes()
      for (const act of asked) act.left -= dt
      while (asked[0]?.left <= 0) if (asked.shift().tie) gain()
    },
    get ropes() { return [...ropes().values()] },
    get revision() { return revision },
  }
}
