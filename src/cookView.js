import * as T from 'three'
import { cookTime, recipes } from './cookPlan.js'
import { jug, stove } from './cooking.js'
import { cooking } from './dishModel.js'
import { food } from './foodPlan.js'
import { foodModel } from './foodModel.js'
import { gloss, merge, part, plain, solid } from './foodParts.js'
import { flatDepth, flatStep } from './flatPlan.js'
import { halfWidth, rise, stairBay } from './stairPlan.js'

const [x, d] = stove, [kettleX, kettleD] = jug
// The front right ring for your own pot, and the back ones for friends.
const rings = [[x + .13, d - .115], [x + .13, d + .105], [x - .13, d + .115]], worktop = [[.6, -3.93], [.6, -4.05], [.52, -4.13]]
const hob = .932, top = .91, frying = [x - .13, d - .1]

const enamel = () => {
  const ear = side => part(new T.TorusGeometry(.017, .0042, 8, 16, Math.PI).rotateZ(-Math.PI / 2 * side).rotateX(Math.PI / 2).translate(side * .0755, .069, 0), 0x2b3f6e)
  return merge([
    solid([[0, 0], [0, .068], [.006, .0745], [.0575, .0762], [.0579, .0762], [.0665, .0764], [.0669, .0764], [.09, .0772], [.0904, .0774], [.0935, .08], [.0955, .0785], [.0915, .0748], [.012, .071], [.01, 0]],
      (a, y, b) => Math.hypot(a, b) > .0773 ? 0x2b3f6e : Math.hypot(a, b) > .0755 && y > .0578 && y < .0666 ? 0x3c62a3 : 0xf5efdd, 44),
    ear(1), ear(-1),
  ])
}
function softDot() {
  const n = 32, data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot(i % n - 15.5, Math.floor(i / n) - 15.5) / 15.5
    data.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 1.6], i * 4)
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// What is on the cooker at grandma's: your own pot, and those of friends.
export function cookView(scene, reduced) {
  const flat = new T.Group(), kitchen = new T.Group(), shown = []
  let steam, pot
  flat.position.set(stairBay.x, stairBay.sill, stairBay.z)
  flat.rotation.y = -stairBay.angle
  kitchen.position.set(halfWidth, flatStep * rise, -flatDepth)
  flat.add(kitchen)
  const middle = new T.Vector3(x, 1, -d)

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
      const mine = on === 'pan' && !slot, [u, v] = mine ? frying : rings[slot]
      group.position.set(u, hob, -v)
      const { food, height } = cooking(dish)
      inside.add(new T.Mesh(food, plain()))
      if (on === 'pot') group.add(new T.Mesh(pot ??= enamel(), gloss()))
      // Friends bring their own pan.
      else if (!mine) group.add(new T.Mesh(solid([[0, 0], [0, .098], [.046, .117], [.046, .1125], [.0015, .096], [.001, 0]], 0x2a2626, 40), gloss()))
      mouth = [0, height + .02, 0]
    }
    kitchen.add(group)
    return { dish, on, group, inside, fill, mouth, since: 0 }
  }
  function puffs(list, time) {
    if (!steam) {
      const map = softDot()
      steam = Array.from({ length: 18 }, () => {
        const puff = new T.Sprite(new T.SpriteMaterial({ map, color: 0xf3efe6, transparent: true, opacity: 0, depthWrite: false }))
        kitchen.add(puff)
        return puff
      })
    }
    let i = 0
    for (const { from: [a, b, c], strong } of list) for (let k = 0; k < 6 && i < steam.length; k++, i++) {
      const f = reduced ? (k + .5) / 6 : (time * .42 + k / 6 + a) % 1, sway = Math.sin(k * 2.4 + 5 * f + (reduced ? 0 : time * .3))
      steam[i].visible = true
      steam[i].position.set(a + .022 * sway * (.4 + f), b + .24 * f, c + .018 * Math.cos(k * 3.1 + 4 * f) * (.4 + f))
      steam[i].scale.setScalar(.055 + .12 * f)
      steam[i].material.opacity = strong * .44 * Math.sin(Math.PI * f) ** 1.2
    }
    for (; i < steam.length; i++) steam[i].visible = false
  }
  return (mine, others, eye, time) => {
    const pots = [mine, ...(others ?? []).map(p => p.pot).filter(Boolean)].slice(0, rings.length)
    if (!eye || !pots.some(Boolean)) {
      flat.visible = false
      if (!eye || !shown.length) return
    }
    if (pots.some(Boolean) && !flat.parent) scene.add(flat)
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
      fill(done)
      // A gentle boil.
      if (on !== 'kettle') inside.position.y = cook.ready || reduced ? 0 : .0011 * Math.sin(time * 19) * Math.sin(time * 7.3)
      inside.rotation.y = on === 'pot' && !cook.ready && !reduced ? .05 * Math.sin(time * 1.4) : 0
      if (on === 'kettle' && !cook.ready) steaming.push({ from: [kettleX, top + .2, -kettleD - .06], strong: T.MathUtils.smoothstep(done, .1, .6) })
      if (on !== 'kettle' || done > .75) steaming.push({ from: mouth.map((v, i) => v + group.position.getComponent(i)), strong: cook.ready ? .7 : T.MathUtils.smoothstep(done, 0, .3) })
    }
    while (shown.length && !shown.at(-1)) shown.pop()
    if (!steaming.length) return
    flat.updateWorldMatrix(false, true)
    flat.visible = kitchen.localToWorld(spot.copy(middle)).distanceTo(eye) < 16
    if (flat.visible) puffs(steaming, time)
  }
}
const spot = new T.Vector3()
