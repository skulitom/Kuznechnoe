import * as T from 'three'
import { looseMaterial, plantainLeaf } from './forageModel.js'
import { jacketColor } from './partyPlayers.js'
import { layTime, letGo, lookTime, pressAt } from './remedy.js'
import { openHand, sleeveView } from './wave.js'

const ease = T.MathUtils.smoothstep

// Your own left hand comes up, bare: pink from the nettles or scuffed from a
// stumble, and then with a plantain leaf across it.
export function soreView(camera) {
  const hand = openHand(true), { sleeve, jacket } = sleeveView(camera, hand)
  hand.scale.x = -1
  const pink = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xdd7461, transparent: true, depthWrite: false })
  const pale = new T.MeshLambertMaterial({ userData: { held: true }, color: 0xe3a58c, transparent: true, depthWrite: false })
  const bump = (parent, material, x, y, r, high, z = .0238) => {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 14, 8), material)
    mesh.scale.set(r, r * .92, high)
    mesh.position.set(x, y, z)
    parent.add(mesh)
  }
  const flush = pink.clone()
  // Pale little weals, each on its own flush.
  const weals = new T.Group()
  for (const [x, y, r] of [[-.024, .082, .0066], [-.004, .066, .0078], [.02, .078, .006], [.009, .05, .0062], [-.027, .053, .0054], [.028, .058, .0056], [-.012, .046, .0048], [.024, .043, .004]]) {
    bump(weals, pink, x, y, r * 1.7, .0016)
    bump(weals, pale, x, y, r * .95, .0023)
  }
  // Fine scratches side by side, as after a slip on stones.
  const scuff = new T.Group()
  for (const [x, y, r] of [[.004, .062, .019], [-.008, .067, .014], [.015, .056, .013]]) bump(scuff, flush, x, y, r, .0012)
  for (let i = 0; i < 7; i++) {
    const line = new T.Mesh(new T.CapsuleGeometry(.0009, .015 + .012 * Math.abs(Math.sin(i * 2.3)), 3, 6), pink)
    line.position.set(-.016 + .0072 * i, .062 + .006 * Math.sin(i * 1.7), .0252)
    line.rotation.z = -.5 + .05 * Math.sin(i * 3.1)
    scuff.add(line)
  }
  const leaf = new T.Mesh(plantainLeaf(), looseMaterial())
  leaf.scale.setScalar(.84)
  leaf.rotation.set(-.04, 0, -.98)
  hand.add(weals, scuff, leaf)
  sleeve.visible = false
  return (s, slot, reduced) => {
    const laying = !!s && s.laying < layTime, age = laying ? s.laying : s?.ache, end = laying ? layTime : lookTime
    sleeve.visible = !!s
    if (!s) return
    jacket.color.setHex(jacketColor(slot))
    weals.visible = s.sore !== 'graze'
    scuff.visible = !weals.visible
    pink.opacity = .62 * Math.min(1, 1.2 * s.smart)
    flush.opacity = .24 * Math.min(1, 1.2 * s.smart)
    pale.opacity = Math.min(1, 1.2 * s.smart)
    const on = laying ? ease(age, pressAt - .12, pressAt + .1) : 0
    leaf.visible = on > 0
    leaf.position.set(-.052, .034, .0315 + .03 * (1 - on))
    const lift = reduced ? 1 : ease(age, 0, .38) * (1 - ease(age, end - .42, end))
    // Shaken once or twice, the way everybody does.
    const shake = laying || reduced ? 0 : Math.sin(age * 31) * ease(age, .34, .46) * (1 - ease(age, .85, 1.15))
    const press = laying && !reduced ? ease(age, pressAt - .1, pressAt + .12) * (1 - ease(age, letGo - .3, letGo)) : 0
    const h = .5 / camera.projectionMatrix.elements[5], narrow = 1 - ease(camera.aspect, .52, .94), size = h * Math.min(3.1, camera.aspect * 3.9)
    sleeve.scale.setScalar(size)
    sleeve.position.set(h * (camera.aspect * (-.2 - .06 * narrow) + .02 * shake), h * (-1.86 + 1.14 * lift + .1 * narrow - .02 * press), -.5)
    sleeve.rotation.set(-.3, .22, -.42 + .13 * shake)
    hand.rotation.set(.12, 0, -.1 + .16 * shake)
  }
}
