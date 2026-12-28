import * as T from 'three'
import { pieId, squares } from './berryPie.js'
import { cookTime, recipes } from './cookPlan.js'
import { feast, hob, jug, serving, stove } from './cooking.js'
import { cooking, saladBowl } from './dishModel.js'
import { food } from './foodPlan.js'
import { foodModel } from './foodModel.js'
import { gloss, merge, part, plain, solid } from './foodParts.js'
import { kitchenSpace, steamer } from './kitchenSpace.js'
import { worktop as top } from './teaPlan.js'

const [x, d] = stove, [kettleX, kettleD] = jug
// The front right ring for your own pot, and the back ones for friends.
const rings = [serving.pot, [x + .13, d + .105], [x - .13, d + .115]], worktop = [serving.kettle, [.6, -4.05], [.52, -4.13]]

const enamel = () => {
  const ear = side => part(new T.TorusGeometry(.017, .0042, 8, 16, Math.PI).rotateZ(-Math.PI / 2 * side).rotateX(Math.PI / 2).translate(side * .0755, .069, 0), 0x2b3f6e)
  return merge([
    solid([[0, 0], [0, .068], [.006, .0745], [.0575, .0762], [.0579, .0762], [.0665, .0764], [.0669, .0764], [.09, .0772], [.0904, .0774], [.0935, .08], [.0955, .0785], [.0915, .0748], [.012, .071], [.01, 0]],
      (a, y, b) => Math.hypot(a, b) > .0773 ? 0x2b3f6e : Math.hypot(a, b) > .0755 && y > .0578 && y < .0666 ? 0x3c62a3 : 0xf5efdd, 44),
    ear(1), ear(-1),
  ])
}

// What is on the cooker at grandma's: your own pot, and those of friends.
export function cookView(scene, reduced) {
  const { flat, kitchen } = kitchenSpace(), shown = [], puffs = steamer(kitchen, reduced, rings.length)
  let pot, supper, steamed = false
  const middle = kitchen.localToWorld(new T.Vector3(x, 1, -d))

  function furnish(dish, slot) {
    const { on } = recipes.get(dish), group = new T.Group(), inside = new T.Group()
    group.add(inside)
    let fill = () => {}, mouth
    if (on === 'kettle') {
      const { group: glass, show } = foodModel(dish), { portions, way } = food(dish), [u, v] = worktop[slot]
      show(portions)
      const low = new T.Box3().setFromObject(glass, true).min.y
      inside.add(glass)
      group.position.set(u, top - low, -v)
      glass.position.x += way === 'bag' ? .0635 : 0
      // The water goes in once it has boiled.
      fill = done => show(way === 'drink' ? portions * T.MathUtils.smoothstep(done, .7, 1) : portions)
      mouth = [0, .09, 0]
    } else {
      const mine = on === 'pan' && !slot, [u, v] = mine ? serving.pan : rings[slot]
      group.position.set(u, hob, -v)
      const { food, height } = cooking(dish)
      const dishMesh = new T.Mesh(food, plain())
      inside.add(dishMesh)
      if (dish === pieId) {
        let pieces = squares
        fill = (done, count = squares) => {
          if (count !== pieces) {
            pieces = count
            dishMesh.geometry = cooking(dish, count).food
          }
          if (!reduced) dishMesh.scale.y = .68 + .32 * T.MathUtils.smoothstep(done, .05, .97)
        }
      }
      if (on === 'pot') group.add(new T.Mesh(pot ??= enamel(), gloss()))
      // Friends bring their own pan.
      else if (!mine) group.add(new T.Mesh(solid([[0, 0], [0, .098], [.046, .117], [.046, .1125], [.0015, .096], [.001, 0]], 0x2a2626, 40), gloss()))
      mouth = [0, height + .02, 0]
    }
    kitchen.add(group)
    return { dish, on, group, inside, fill, mouth, since: 0 }
  }
  function serve() {
    const { bowl, salad, spoon } = saladBowl()
    supper = new T.Group()
    supper.add(new T.Mesh(bowl, gloss()), new T.Mesh(salad, plain()), new T.Mesh(spoon, gloss()))
    supper.position.set(feast.at[0], feast.height + .001, -feast.at[1])
    kitchen.add(supper)
  }
  // Hundreds of pieces make up the winter salad. A visit starting at
  // the flat can make them while loading. Elsewhere leave the table alone.
  function prepare(season, start) {
    if (season === feast.season && !supper && Math.hypot(start.x - middle.x, start.z - middle.z) < 16) serve()
  }
  function draw(mine, others, eye, time, season) {
    const near = !!eye && middle.distanceToSquared(eye) < 16 ** 2
    const festive = season === feast.season && near
    if (festive && !supper) serve()
    if (supper) supper.visible = festive
    const pots = [mine, ...(others ?? []).map(p => p.pot).filter(Boolean)].slice(0, rings.length)
    if (!eye || !pots.some(Boolean)) {
      flat.visible = false
      if (!eye || !shown.length && !festive) return
    }
    if ((festive || pots.some(Boolean)) && !flat.parent) scene.add(flat)
    const steaming = []
    for (let slot = 0; slot < rings.length; slot++) {
      const cook = pots[slot]
      if (shown[slot] && shown[slot].dish !== cook?.dish) {
        shown[slot].group.removeFromParent()
        shown[slot] = null
      }
      if (!cook) continue
      const place = shown[slot] ??= { ...furnish(cook.dish, slot), from: time - (cook.age ?? 0) }
      const { on, group, inside, fill, mouth } = place, done = cook.ready ? 1 : Math.min(.97, (cook.age ?? time - place.from) / cookTime[on])
      fill(done, cook.pieces)
      // A gentle boil.
      if (on !== 'kettle') inside.position.y = cook.ready || reduced ? 0 : .0011 * Math.sin(time * 19) * Math.sin(time * 7.3)
      inside.rotation.y = on === 'pot' && !cook.ready && !reduced ? .05 * Math.sin(time * 1.4) : 0
      if (on === 'kettle' && !cook.ready) steaming.push({ from: [kettleX, top + .2, -kettleD - .06], strong: T.MathUtils.smoothstep(done, .1, .6) })
      if (on !== 'kettle' || done > .75) steaming.push({ from: mouth.map((v, i) => v + group.position.getComponent(i)), strong: cook.ready ? .7 : T.MathUtils.smoothstep(done, 0, .3) })
    }
    while (shown.length && !shown.at(-1)) shown.pop()
    if (!steaming.length && !festive) return
    flat.updateWorldMatrix(false, true)
    flat.visible = near
    if (flat.visible && (steaming.length || steamed)) puffs(steaming, time)
    steamed = steaming.length > 0
  }
  return Object.assign(draw, { prepare })
}
