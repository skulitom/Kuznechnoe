import { collectionInk, drawCollection } from './collectionRun.js'
import { mapperId, mapperSpot } from './mapperPlan.js'
import { syncMappers } from './mapperModel.js'
import { mapperScreen } from './mapperScreen.js'
import { trodden } from './trodden.js'
import { walkedFog } from './walkedFog.js'

// The map of the story. It writes down where its walker and the friends on the walk have been, from
// the first minute on, whether anybody has found the device yet or not. After linking, one map
// lets the whole crew read it. Friends who meet put their maps together. `friends` are
// those on the map, without anybody who hides, and `company` is everybody on the walk.
const { hypot } = Math
export function mapperPlay({ s, data, bag, friends = () => [], company = friends, things = () => [], model = { sync: syncMappers } }) {
  const record = trodden(), screen = mapperScreen(data, record), fog = walkedFog(record)
  const onGlass = () => collectionInk(s, bag) ? drawCollection : undefined
  let saving = 5, resting = 0, near = false
  function step(dt, time) {
    s.mapper = bag.portions(mapperId) > 0
    if (s.mode === 'walk') record.mark(s.x, s.z)
    const others = friends()
    for (const p of others) record.mark(p.x, p.z, p.slot + 1)
    if ((saving -= dt) < 0) {
      saving = 5
      record.save()
    }
    if (s.mode !== 'walk') return s.mode === 'map' && fog.show()
    // The picture is only drawn while somebody can see one.
    if ((resting -= dt) > 0 && !screen.replaying) return false
    const gap = .1 - resting
    resting = .1
    near = s.food === mapperId || company().some(p => (p.food === mapperId || p.busy === 'map') && hypot(p.x - s.x, p.z - s.z) < 12) || things().some(i => i.k === mapperId && hypot(i.x - s.x, i.z - s.z) < 12)
    // The one that nobody has picked up yet blinks as well.
    const waits = bag.neural && !bag.noted.devices.has(mapperId) && hypot(mapperSpot.x - s.x, mapperSpot.z - s.z) < 60
    return model.sync({ canvas: screen.canvas, fresh: near && screen.draw(s, others, screen.replaying ? dt : gap, onGlass()) }, time) && (near || waits)
  }
  return {
    step,
    picture() {
      // The device can be inspected straight from its strap before it
      // has ever been visible to the world camera.
      const fresh = screen.draw(s, friends(), 0, onGlass())
      if (fresh) model.sync({ canvas: screen.canvas, fresh }, 0)
      return screen.canvas
    },
    // Whoever has just picked one up sees the way there drawn again, from the first step.
    found() {
      bag.note('devices', mapperId)
      s.mapper = true
      screen.replay()
    },
    get at() { return bag.neural && (s.mapper || company().some(p => p.mapper)) },
    known: record.known,
    fog: () => {
      fog.show()
      return { paint: fog.paint, known: record.known, overlay: onGlass() }
    },
    get squares() { return record.order.length },
    save: record.save, news: record.news, merge: record.merge,
  }
}
