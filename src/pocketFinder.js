import { isDevice } from './foodPlan.js'
import { atBeacon, beaconAt } from './beacon.js'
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
  const marks = new Map()
  let session = {}
  return {
    marks, shared: null,
    receiveBeacon(at, slot) {
      const visitor = this.visit(slot)
      if (!at || !visitor) return marks.delete(slot)
      // Repeating the invitation for a newcomer leaves existing dials alone.
      const old = marks.get(slot)
      if (old?.visitor === visitor && old.at.tag === at.tag &&
          old.at.x === at.x && old.at.y === at.y && old.at.z === at.z) return
      marks.set(slot, { at, visitor })
    },
    get session() { return session },
    reset() {
      session = {}
      marks.clear()
      this.shared = null
    },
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
export function makeFinder({ s, bag, friends, level }) {
  let issued = new Map(), serial = 0, selected, ground, session, self, active
  let marks = new WeakMap()
  const stop = () => { selected = null }
  function walk() {
    const group = friends()
    const next = group?.finder?.session ?? group
    if (session !== next || ground !== group?.drops || self !== group?.slot || active !== group?.active) {
      stop()
      issued.clear()
      marks = new WeakMap()
      session = next
      ground = group?.drops
      self = group?.slot
      active = group?.active
    }
    if (!group || !ground || !player(self) || !Number.isFinite(s.x) || !Number.isFinite(s.z)) {
      stop()
      issued.clear()
      return
    }
    return group
  }
  function visitor(group, p, invited = false) {
    if (!placed(p) || p.slot === self || !player(p.slot) || s.hid || p.hid || s.busy === 'away' || p.busy === 'away' ||
        group.waiting || group.active === false || !invited && bag.craftGrade('finder') !== 2) return
    return group.finder ? group.finder.visit(p.slot) : p
  }
  function read(group, row) {
    if (!bag.craftGrade('finder')) return null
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
    if (!group || !bag.craftGrade('finder')) return entries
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
    if (selected && !selected.special && next.get(selected.item ?? selected.visit) !== selected) stop()
    return entries.sort((a, b) => (b.kind === 'friend') - (a.kind === 'friend') || a.distance - b.distance)
  }
  function resolve(row) {
    if (!row) return null
    const group = walk()
    if (!group) return null
    if (row.special) {
      if (selected !== row) return null
      const target = s.mode === 'walk' && row.special()
      if (!target) stop()
      return target || null
    }
    const target = row.item ?? row.visit
    if (issued.get(target) !== row) return null
    const entry = read(group, row)
    if (!entry) {
      issued.delete(target)
      if (selected === row) stop()
    }
    return entry
  }
  function follow(id) {
    if (typeof id === 'string' && id.startsWith('b')) {
      const special = () => beacons().find(b => b.id === id)
      if (!special()) return false
      selected = { special }
      return true
    }
    for (const row of issued.values()) if (row.id === id && resolve(row)) {
      selected = row
      return true
    }
    return false
  }
  function followMeal(name) {
    if (s.mode !== 'walk' || !walk()) return false
    const meal = bag.catTrust?.meal(name)
    if (!meal || !Number.isFinite(meal.x) || !Number.isFinite(meal.z)) return false
    const { x, z } = meal, id = 'm' + ++serial
    const special = () => bag.craftGrade('diary') === 2 && bag.seen.has(name) &&
      bag.catTrust.meal(name) === meal && meal.x === x && meal.z === z &&
      { kind: 'meal', name, x, z, distance: Math.hypot(x - s.x, z - s.z), id }
    if (!special()) return false
    selected = { special }
    return true
  }
  function beacons() {
    const group = walk(), entries = []
    if (!group || s.mode !== 'walk') return entries
    function add(at, slot, shared) {
      if (!marks.has(at)) marks.set(at, 'b' + ++serial)
      entries.push({ ...at, id: marks.get(at), kind: 'beacon', slot, name: group.nameOf?.(slot) ?? String(slot + 1),
        shared, distance: Math.hypot(at.x - s.x, at.z - s.z) })
    }
    if (bag.craftGrade('beacon') && bag.beacon) add(bag.beacon, self, group.finder?.shared === bag.beacon)
    for (const [slot, { at, visitor: who }] of group.finder?.marks ?? []) {
      if (visitor(group, group.others?.find(p => p.slot === slot), true) === who) add(at, slot, true)
    }
    return entries
  }
  const standing = () => s.mode === 'walk' && !s.target && !s.jump && !s.seat && !s.hang && !s.climb && !s.press &&
    !s.onShoulders && !s.swimming && !s.ride
  const here = tag => standing() && beaconAt({ tag, x: s.x, z: s.z, y: level?.(s.x, s.z) })
  const canMarkBeacon = () => !!(bag.craftGrade('beacon') && here('meet'))
  function canShareBeacon() {
    const group = walk()
    return !!(group?.active && group.finder && bag.craftGrade('beacon') === 2 && bag.beacon && standing() &&
      atBeacon(bag.beacon, here('meet')) && group.others?.some(p => visitor(group, p, true)))
  }
  function shareBeacon() {
    if (!canShareBeacon()) return false
    const group = friends()
    if (!group.beacon(bag.beacon)) return false
    group.finder.shared = bag.beacon
    return true
  }
  function unshareBeacon() {
    const group = friends()
    if (!group?.finder?.shared || !group.beacon(null)) return false
    group.finder.shared = null
    return true
  }
  function replace(at) {
    if (!bag.craftGrade('beacon') || !bag.saveBeacon(at)) return false
    unshareBeacon()
    return true
  }
  function markBeacon(tag) {
    const at = here(tag)
    return !!at && replace(at)
  }
  const clearBeacon = () => !!bag.beacon && replace(null)
  const guest = () => friends()?.active && !friends().schedulesBlasts
  return { list, follow, followMeal, stop, guest, current: () => resolve(selected), slot: () => friends()?.slot ?? 0,
    beacons, canMarkBeacon, canShareBeacon, markBeacon, clearBeacon, shareBeacon, unshareBeacon }
}
