import { isDevice } from './foodPlan.js'
import { isPart } from './partPlan.js'
import { partySize } from './partyPlayers.js'
import { deckId, isTape } from './tapeList.js'
import { canPickUp, isThing } from './tossPlan.js'

const placed = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)
const player = slot => Number.isInteger(slot) && slot >= 0 && slot < partySize

// Only confirmed, intact possessions that have landed. Windfalls and the
// old standing rockets have no owner. Story gear keeps its own clues.
function settled(id, item, slot) {
  const k = item?.k
  return Number.isSafeInteger(id) && id > 0 && placed(item) && player(item.by) &&
    isThing(k) && !isDevice(k) && !isPart(k) && k !== deckId && !isTape(k) &&
    item.b === undefined && !item.g && !item.held && (item.age ?? 0) >= (item.time ?? 0) &&
    canPickUp(item, slot)
}

// A player number can change hands. Keep the visit that produced each
// throw out of the shared object, the town save and the public row ID.
export function finderWalk({ party, visit, online }) {
  const owners = new WeakMap()
  let session = {}
  return {
    get session() { return session },
    reset() { session = {} },
    visit(slot) { return online(slot) && visit(slot) },
    dropped(item) {
      if (item?.by === undefined) return
      const group = party()
      // Guests see their own throw under a temporary key before the host
      // confirms it. A replayed drop with their number belongs to someone else.
      const local = group.schedulesBlasts || group.drops.get(-item.s - 1) === item
      owners.set(item, item.by === group.slot ? local : visit(item.by))
    },
    owns(item, owner) {
      const group = party()
      if (item.by !== group.slot) return !!owner && owners.get(item) === owner
      // A town save restored on this computer precedes any visitors.
      return owners.has(item) ? owners.get(item) === true : group.schedulesBlasts
    },
  }
}

// Each row refers to one visit or one physical item. The UI holds only an
// opaque key. Every read checks the live walk, including the click itself.
export function makeFinder({ s, bag, friends }) {
  let issued = new Map(), serial = 0, selected, ground, session, self, active
  const stop = () => { selected = null }
  function walk() {
    const group = friends()
    const next = group?.finder?.session ?? group
    if (session !== next || ground !== group?.drops || self !== group?.slot || active !== group?.active) {
      stop()
      issued.clear()
      session = next
      ground = group?.drops
      self = group?.slot
      active = group?.active
    }
    if (!group || !ground || !player(self) || !Number.isFinite(s.x) || !Number.isFinite(s.z) || !bag.craftGrade('finder')) {
      stop()
      issued.clear()
      return
    }
    return group
  }
  function visitor(group, p) {
    if (!placed(p) || p.slot === self || !player(p.slot) || s.hid || p.hid || s.busy === 'away' || p.busy === 'away' ||
        group.waiting || group.active === false || bag.craftGrade('finder') !== 2) return
    return group.finder ? group.finder.visit(p.slot) : p
  }
  function read(group, row) {
    const { id, slot, visit, item, key, k } = row
    let at
    if (slot !== self) {
      at = group.others?.find(p => p.slot === slot)
      if (!visit || visitor(group, at) !== visit) return null
    }
    if (item) {
      if (ground.get(key) !== item || item.by !== slot || item.k !== k || !settled(key, item, self) ||
          group.finder && !group.finder.owns(item, visit)) return null
      at = item
    }
    const { x, y, z } = at, distance = Math.hypot(x - s.x, z - s.z)
    return { id, slot, x, y, z, distance, ...(item ? { kind: 'drop', k, count: item.n ?? 1 } :
      { kind: 'friend', name: group.nameOf?.(slot) ?? String(slot + 1) }) }
  }
  function list() {
    const group = walk(), entries = []
    if (!group) return entries
    const next = new Map(), guests = new Map()
    function add(slot, visit, item, key) {
      const target = item ?? visit, old = issued.get(target), k = item?.k
      const row = old && old.visit === visit && old.slot === slot && old.key === key && old.k === k ?
        old : { id: 'f' + ++serial, slot, visit, item, key, k }
      const entry = read(group, row)
      if (!entry) return
      next.set(target, row)
      entries.push(entry)
    }
    for (const p of group.others ?? []) {
      const visit = visitor(group, p)
      if (!visit) continue
      guests.set(p.slot, visit)
      add(p.slot, visit)
    }
    for (const [key, item] of ground) {
      if (item?.by === self || guests.has(item?.by)) add(item.by, guests.get(item.by), item, key)
    }
    issued = next
    if (selected && next.get(selected.item ?? selected.visit) !== selected) stop()
    return entries.sort((a, b) => (b.kind === 'friend') - (a.kind === 'friend') || a.distance - b.distance)
  }
  function follow(id) {
    const group = walk()
    if (group) for (const row of issued.values()) {
      if (row.id !== id) continue
      if (!read(group, row)) {
        issued.delete(row.item ?? row.visit)
        if (selected === row) stop()
        return false
      }
      selected = row
      return true
    }
    return false
  }
  function current() {
    if (!selected) return null
    const group = walk()
    if (!selected) return null
    const entry = read(group, selected)
    if (!entry) {
      issued.delete(selected.item ?? selected.visit)
      stop()
    }
    return entry
  }
  return { list, follow, stop, current, slot: () => friends()?.slot ?? 0 }
}
