import { furthest, knotHigh, ropePath, ropeSpot } from './ropePath.js'
import { longestRope, mostRopes, readKnot, readRope, ropeId, writeKnot, writeRope } from './ropePlan.js'

// Ropes that hang down the rocks. Whoever stands at an edge with one in the bag ties it to a tree
// close behind, and everybody can climb it until somebody takes it back at the tree. The host looks
// after them, as after the campfires. A guest asks, and pays at once. What is refused, or never
// answered by an older host, comes back.
const { abs, cos, hypot, sin } = Math
const patience = 2.5
// How far from a tree its rope can be untied, and how near the hands must be to take hold. A friend
// who climbs on a rope from above keeps it `busy`, see belay.js.
const handy = 1.9, close = 1.5

export function ropePlay({ s = {}, player, bag, trees = () => [], faces, friends = () => [], busy = () => false,
  canTie = () => s.food === ropeId, fits = () => true, guest = () => false, send = () => {}, ask = () => false,
  gain = () => {}, spend = () => {}, lose = spend }) {
  const own = new Map(), asked = [], late = []
  let expired = 0
  let away = null, next = 1, revision = 0, stepped = 0, receivedList = false
  const near = (r, p, reach) => hypot(r.x - p.x, r.z - p.z) < reach && abs(r.y - p.y) < 6
  function forget() {
    away = null
    receivedList = false
    expired = 0
    revision++
    late.length = 0
    // A rope that was not tied after all goes back into the bag.
    for (const { tie, release } of asked.splice(0)) {
      release?.()
      if (tie) gain()
    }
  }
  // Late receipts can reclaim a provisional refund. Neither those nor
  // outstanding knots belong to the bag we wake up with.
  function dawn() {
    expired += asked.length + late.length
    late.length = 0
    for (const { release } of asked.splice(0)) release?.()
  }
  function ropes() {
    if (guest()) return away ??= new Map()
    if (away || asked.length || late.length || expired) forget()
    return own
  }
  function apply(deed, pose, tell = send) {
    if (deed.id) {
      const rope = own.get(deed.id)
      if (!rope || !near(rope, pose, 4) || used(rope)) return
      own.delete(deed.id)
      tell('gone ' + deed.id)
    } else {
      if (own.size >= mostRopes || !near(deed, pose, furthest + 3) || [...own.values()].some(r => hypot(r.x - deed.x, r.z - deed.z) < 1) || !fits(deed)) return
      // Rounded as it is sent, so that it hangs in the same place for everybody.
      const rope = readRope(writeRope({ id: next++, ...deed }))
      own.set(rope.id, rope)
      tell(writeRope(rope))
    }
    revision++
    return true
  }
  // Both ways of using one: a deed with an id takes that rope back, any other ties a new one.
  function use(deed, pose = { x: s.x, y: player?.surface(s.x, s.z), z: s.z }) {
    if (!guest()) {
      if (!apply(deed, pose)) return false
      if (deed.id) gain()
      return true
    }
    if (bag?.incoming.has(ropeId) || asked.length > 3 || !ask(writeKnot(deed))) return false
    // A rope on a tree or the initial list proves this host knows ropes.
    // Only an older, silent host needs the provisional refund on a timer.
    asked.push({ tie: !deed.id, left: receivedList || deed.id ? Infinity : patience, release: bag?.reserve(ropeId) })
    return true
  }
  function receive(text) {
    if (typeof text !== 'string') return
    if (expired && (text === 'yes' || text === 'no' || text.startsWith('yes '))) {
      expired--
      return
    }
    if (text === 'yes' || text === 'no') {
      // On a bad line an answer may come after all. By then the rope is back in the bag, and one that
      // hangs on a tree leaves it again.
      const old = late.shift()
      if (old) return void (text === 'yes' && (old.tie ? lose : gain)())
      const act = asked.shift()
      act?.release?.()
      // Tied: it is out of the bag already. Taken: here it is.
      if (act && act.tie === (text === 'no')) gain()
      return
    }
    if (!guest()) return
    // The first word on a new line. Nobody answers there what was asked on the old one.
    if (text === 'all') {
      forget()
      receivedList = true
      ropes()
      return
    }
    // The guest may become the host after any delivered message. Keep
    // the change to the cliff and its payment together through takeover.
    const receipt = text.startsWith('yes ')
    if (receipt) text = text.slice(4)
    const gone = /^gone ([1-9]\d{0,9})$/.exec(text), rope = readRope(text)
    if (gone) ropes().delete(Number(gone[1]))
    else if (rope && (ropes().size < mostRopes || ropes().has(rope.id))) ropes().set(rope.id, rope)
    else return
    revision++
    if (receipt) receive('yes')
  }
  // The host has left, and this player looks after the ropes of the walk from here on.
  function adopt() {
    if (away) {
      // Those of my own town hang there again when the walk is over, see together.js.
      own.clear()
      for (const [id, rope] of away) {
        own.set(id, rope)
        next = Math.max(next, id + 1)
      }
    }
    forget()
  }
  const keep = () => [...own.values()].map(writeRope)
  // A new morning takes down all of them, except where somebody has their hands on one.
  function fresh() {
    for (const [id, rope] of own) if (!used(rope)) own.delete(id)
    revision++
  }

  // Where each of them lies and hangs. Everybody finds that out alone, once for every rope.
  const ways = new Map()
  let known = -1, list = []
  function hung() {
    const all = ropes()
    if (known === revision || !player) return list
    known = revision
    for (const [id, { rope }] of ways) if (all.get(id) !== rope) ways.delete(id)
    for (const [id, rope] of all) if (!ways.has(id)) {
      const trunk = trees(rope.x, rope.z, 0.3)[0]
      ways.set(id, { id, rope, r: trunk?.r ?? 0.12, path: ropePath(rope, { floorAt: player.floor, faces }, trunk?.r) })
    }
    return list = [...ways.values()].filter(way => way.path)
  }
  // Somebody has their hands on it.
  const on = ({ path }, p, y) => y > path.end.y - 1 && y < path.lip.y + 0.6 && path.knots.some(k => abs(k.y - y - 1.4) < 0.4 && hypot(k.x - p.x, k.z - p.z) < 1.1)
  function used(rope) {
    const way = hung().find(w => w.rope === rope)
    return !!way && (!!s.climb && on(way, s, s.climb.y) || friends().some(p => p.grip && on(way, p, p.y)))
  }

  let key, spot
  // The best tree for a rope that falls where the walker looks.
  function around() {
    const now = [s.x.toFixed(1), s.z.toFixed(1), s.yaw.toFixed(1), revision].join(' ')
    if (now === key) return spot
    key = now
    return spot = ropeSpot({ x: s.x, y: player.surface(s.x, s.z), z: s.z, yaw: s.yaw }, { floorAt: player.floor, faces }, trees, longestRope)
  }
  const free = () => s.mode === 'walk' && !s.seat && !s.hang && !s.jump && !s.swimming && !s.onShoulders && !s.ride && !s.hold && !s.binoculars && !player.climbing
  // What E would do here.
  function target() {
    if (!player || !free()) return
    const y = player.surface(s.x, s.z), dx = -sin(s.yaw), dz = -cos(s.yaw)
    for (const way of hung()) {
      if (busy(way.path)) continue
      const { rope, path, id } = way, X = path.lip.x - s.x, Z = path.lip.z - s.z
      // The quarry slopes down to the lip. Allow a step from the high side
      // without extending the reach from below or across the gap.
      const above = y - path.lip.y
      if (hypot(X, Z) < close && above > -1.6 && above < 2 && dx * path.dx + dz * path.dz > 0.2) return { act: 'down', id, path }
      // One step away from it at most.
      if (by(s.x, y, s.z, 1.4) === path && dx * path.dx + dz * path.dz < 0.5) return { act: 'up', id, path }
      const tx = rope.x - s.x, tz = rope.z - s.z, far = hypot(tx, tz)
      if (far < handy && abs(rope.y - knotHigh - y) < 1 && (dx * tx + dz * tz) / (far || 1) > 0.6) return { act: 'untie', id, rope }
    }
    // Keep climbing and retrieving a rope ahead of placing another. Checking
    // stock first also skips the terrain search on walks without a rope.
    if (!canTie() || ropes().size >= mostRopes) return
    const found = around()
    if (found?.rope && !hung().some(({ rope }) => hypot(rope.x - found.rope.x, rope.z - found.rope.z) < 1)) return { act: 'tie', ...found }
  }
  // For a press with the rope in the hand: where it goes, or why not.
  function tie() {
    if (!player || !free()) return
    const what = target()
    return what?.act === 'tie' ? what : { act: around() === 'bare' ? 'bare' : 'level' }
  }
  // Gives back what was done, or why nothing was.
  function act(what) {
    if (!what) return
    if (what.act === 'bare' || what.act === 'level') return what.act
    if (what.act === 'up' || what.act === 'down') return player.takeRope(what.path) && what.act
    if (what.act === 'untie') return use({ id: what.id }) && 'untie'
    if (what.act !== 'tie' || !what.rope || target()?.rope !== what.rope || !use(what.rope)) return
    spend()
    return 'tie'
  }
  // The one that a body can take hold of where it is, whichever way it looks.
  function by(x, y, z, least = 0.9) {
    let best
    for (const { path } of hung()) if (!busy(path)) for (const k of path.knots) if (k.y > y + 0.9 && k.y < y + 2) {
      const d = hypot(k.x - x, k.z - z)
      if (d < least) {
        least = d
        best = path
      }
    }
    return best
  }
  return {
    use, receive, keep, adopt, fresh, dawn, target, tie, act, by,
    requested(text, pose, tell) {
      const deed = readKnot(text)
      return !!deed && !!apply(deed, pose, tell)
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
    // For the hands of climb.js: the knots around a body, and only those of the nearest rope.
    knots(x, y, z, add) {
      let best, least = 1.8
      const each = visit => { for (const k of best.knots) if (k.y > y - 1 && k.y < y + 3.2) visit(k, hypot(k.x - x, k.z - z)) }
      const nearest = hung().filter(({ path: p }) => !busy(p) && x > p.west - 1.8 && x < p.east + 1.8 && z > p.north - 1.8 && z < p.south + 1.8)
      let found
      for (const { path } of nearest) {
        best = path
        each((k, d) => {
          if (d < least) {
            least = d
            found = path
          }
        })
      }
      if (best = found) each((k, d) => { if (d < 1.8) add(k.x, k.y, k.z) })
    },
    // Whether anything has changed since the last step.
    step(dt) {
      ropes()
      for (const act of asked) act.left -= dt
      while (asked[0]?.left <= 0) {
        asked[0].release?.()
        late.push(asked[0])
        if (asked.shift().tie) gain()
      }
      const changed = stepped !== revision
      stepped = revision
      return changed
    },
    status: () => ({ hanging: hung().map(({ rope, path }) => ({ ...rope, edge: [path.lip.x, path.lip.y, path.lip.z].map(v => +v.toFixed(2)), foot: [path.end.x, path.end.y, path.end.z].map(v => +v.toFixed(2)), drop: +path.drop.toFixed(1) })), waiting: asked.length }),
    get ropes() { return [...ropes().values()] },
    get hung() { return hung() },
    get revision() { return revision },
  }
}
