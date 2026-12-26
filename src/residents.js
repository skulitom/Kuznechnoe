import * as T from 'three'
import { shopErrands } from './shopErrands.js'
import { shopperView } from './shopperView.js'
import { courtyardGame } from './courtyardGame.js'
import { lakeAngler } from './lakeAngler.js'
import { residentSignals } from './residentSignals.js'

// From the palm to the gravel in a short arc. The cat only gets to
// investigate once it lands. It never enters anybody's inventory.
function helping(scene, prepare) {
  const morsel = new T.Mesh(new T.IcosahedronGeometry(.054, 1), new T.MeshLambertMaterial({ color: 0xc5784a }))
  morsel.scale.y = .64
  morsel.name = 'Ryzhik’s breakfast'
  prepare(morsel)
  scene.add(morsel)
  const palm = new T.Vector3(), ground = new T.Vector3()
  let last
  return (dish, vera, ctx) => {
    morsel.visible = !!dish && !dish.gone && !dish.eaten
    if (!morsel.visible) return
    if (last !== dish) {
      last = dish
      vera.hand.getWorldPosition(palm)
      const y = ctx.surface(dish.x, dish.z)
      ground.set(dish.x, (ctx.drawn(dish.x, y, dish.z) ?? y + .06) + .034, dish.z)
    }
    const t = Math.min(1, dish.age / .4)
    morsel.position.lerpVectors(palm, ground, t)
    morsel.position.y += .785 * t * (1 - t)
    if (t === 1 && !dish.landed) {
      dish.landed = true
      ctx.cats.explore({ dish })
    }
  }
}

function neighboursByShop(scene, reduced, prepare) {
  const rounds = shopErrands(reduced), views = new Map()
  let serve
  return (s, dt, ctx) => {
    const previous = rounds.people.length
    rounds.step(s, dt, ctx)
    if (!previous && !rounds.people.length) return false
    let changed = false
    for (const view of views.values()) {
      if (view.root.visible && !rounds.people.includes(view.person)) {
        view.root.visible = false
        changed = true
      }
    }
    for (const p of rounds.people) {
      const distance = Math.hypot(s.x - p.x, s.z - p.z)
      let view = views.get(p.id)
      if (distance > 68 || distance < .48 && !ctx.roof && !s.sunUpper) {
        if (view?.root.visible) {
          view.root.visible = false
          changed = true
        }
        continue
      }
      if (!view) {
        view = shopperView(p.id, reduced)
        view.elapsed = 0
        prepare(view.root)
        scene.add(view.root)
        views.set(p.id, view)
      }
      // A returning neighbour must be placed on this frame, even at
      // the edge of the view where we sample the stride less often.
      const entering = !view.root.visible || view.person !== p
      view.elapsed += dt
      if (!entering && distance >= 25 && view.elapsed < .065) continue
      if (reduced && !entering && !p.reply && !view.reply && view.winter === p.winter) continue
      view.person = p
      view.root.visible = true
      view.update(p, view.elapsed)
      view.elapsed = 0
      view.reply = p.reply
      view.winter = p.winter
      changed = true
    }
    if (rounds.dish && views.has('vera')) serve ??= helping(scene, prepare)
    serve?.(rounds.dish, views.get('vera'), ctx)
    return changed
  }
}

export function residents(scene, floor, reduced, prepare, clear, drawn, cats) {
  const shop = neighboursByShop(scene, reduced, prepare)
  const school = courtyardGame(scene, floor, reduced, prepare)
  const ponds = lakeAngler(scene, floor, reduced, prepare)
  const signals = residentSignals(clear, floor)
  const context = { day: new Date().getDay(), clear, drawn, cats, notice: signals.notice }
  function step(s, dt, player, friends, bag, ambience) {
    context.surface = player.surface
    context.roof = player.onRoof
    context.others = friends.others
    context.led = friends.led
    context.bag = bag
    context.ambience = ambience
    signals.begin(s, player.onRoof)
    const atShop = shop(s, dt, context)
    const atSchool = school(s, dt, context)
    const fishing = ponds(s, dt, context)
    signals.end()
    return atShop || atSchool || fishing
  }
  return Object.assign(step, { disturb: signals.disturb, wave: signals.wave, whistle: signals.whistle })
}
