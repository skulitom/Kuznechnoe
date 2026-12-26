import * as T from 'three'
import { shopErrands } from './shopErrands.js'
import { shopperView } from './shopperView.js'
import { courtyardGame } from './courtyardGame.js'
import { lakeAngler } from './lakeAngler.js'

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
  let serve, elapsed = 0
  return (s, dt, ctx) => {
    const previous = rounds.people.length
    rounds.step(s, dt, ctx)
    if (!previous && !rounds.people.length) return false
    elapsed += dt
    const close = rounds.people.some(p => Math.hypot(s.x - p.x, s.z - p.z) < 25)
    for (const { root } of views.values()) root.visible = false
    for (const p of rounds.people) {
      const distance = Math.hypot(s.x - p.x, s.z - p.z)
      if (distance > 68 || distance < .48 && !ctx.roof && !s.sunUpper) continue
      let view = views.get(p.id)
      if (!view) {
        view = shopperView(p.id, reduced)
        prepare(view.root)
        scene.add(view.root)
        views.set(p.id, view)
      }
      view.root.visible = true
      if (close || elapsed >= .065 || !previous) view.update(p, elapsed)
    }
    if (rounds.dish && views.has('vera')) serve ??= helping(scene, prepare)
    serve?.(rounds.dish, views.get('vera'), ctx)
    if (close || elapsed >= .065 || !previous) elapsed = 0
    return previous !== rounds.people.length || !elapsed && (!reduced || rounds.people.some(p => p.reply > 0))
  }
}

export function residents(scene, floor, reduced, prepare, clear, drawn, cats) {
  const shop = neighboursByShop(scene, reduced, prepare)
  const school = courtyardGame(scene, floor, reduced, prepare)
  const ponds = lakeAngler(scene, floor, reduced, prepare)
  const context = { day: new Date().getDay(), clear, drawn, cats }
  return (s, dt, player, friends, bag, ambience) => {
    context.surface = player.surface
    context.roof = player.onRoof
    context.others = friends.others
    context.bag = bag
    context.ambience = ambience
    const atShop = shop(s, dt, context)
    const atSchool = school(s, dt, context)
    const fishing = ponds(s, dt, context)
    return atShop || atSchool || fishing
  }
}
