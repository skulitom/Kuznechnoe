import * as T from 'three'
import { emptyCarton, fronts } from './flatKitchen.js'
import { foodModel } from './foodModel.js'
import { kitchenPickup, kitchenStores, slide, swing } from './kitchenStore.js'
import { flatPieces } from './teaView.js'

const birch = 0xd6ac77, edge = 0xb78550, brass = 0xbf8d47, steel = 0xbec5c9
const tray = .716, shelf = .335

// Make a box behind each of the original drawer faces. The rear of the box
// stays on its runners even when the drawer is out to its stop.
function drawer({ box, top, rod, oval, cylinder }, d, cutlery) {
  box(.405, tray - .006, d, .464, .012, .218, edge)
  top('oak', .405, tray + .0005, d, .46, .21)
  box(.18, .767, d, .014, .102, .196, birch)
  for (const side of [-1, 1]) {
    box(.405, .767, d + side * .1035, .464, .102, .011, birch)
    box(.397, .731, d + side * .111, .433, .015, .004, steel)
    for (const x of [.2, .593]) rod(x, .731, d + side * .113, 0, 0, side * .001, .003, 0x777475)
  }
  if (cutlery) {
    // A cutlery insert, with the teaspoons to one side of the foil.
    for (const side of [-1, 1]) box(.47, .734, d + side * .047, .32, .035, .005, 0xe5ce9e)
    for (const offset of [-.072, .071]) {
      const u = d + offset
      box(.5, .722, u, .124, .006, .009, steel)
      oval(.556, .722, u, .023, .004, .008, steel)
      oval(.428, .724, u, .026, .007, .016, steel)
      oval(.428, .73, u, .021, .003, .012, 0x99a5b1)
    }
  } else {
    // The tub sits in front of a folded striped towel and a stack of lids.
    for (let i = 0; i < 3; i++)
      box(.295, .727 + i * .019, d, .192 - .005 * i, .019, .17, i === 1 ? 0x789b92 : 0xd4cfb7)
    for (const x of [.35, .362]) box(x, .775, d, .006, .002, .17, 0x628886)
    for (let i = 0; i < 3; i++) cylinder(.44, .72 + .006 * i, d + .044, .037, .006, [0xa05343, 0xb4813c, 0x859480][i])
  }
}

function cupboard({ box, lathe, rod }, d) {
  box(.379, shelf - .009, d, .494, .018, .262, birch)
  box(.628, shelf - .009, d, .004, .018, .262, edge)
  for (const side of [-1, 1]) for (const x of [.185, .584])
    rod(x, shelf - .022, d + side * .131, 0, 0, -side * .014, .004, brass)
  // A tall tin behind the carton. Below, enamel bowls nest together,
  // each with its own rolled blue rim.
  lathe(.328, shelf, d, [[0, .006], [.075, .006], [.079, .161], [.081, .161], [.078, 0]], 0x818d7a)
  for (const y of [.009, .154]) lathe(.328, shelf + y, d, [[.0815, .005], [.0815, 0]], steel)
  for (let i = 0; i < 3; i++) {
    const y = .128 + i * .025
    lathe(.517, y, d, [[0, .006], [.053, .006], [.093, .084], [.097, .084], [.077, .037], [.056, 0], [0, 0]], 0xede9d1)
    lathe(.517, y, d, [[.092, .082], [.093, .086], [.097, .086], [.099, .081], [.096, .078]], 0x31577a)
  }
}

// Reuse the actual empty packs with their prints and foil, in the same size
// and condition in the kitchen as in the hand. Stand each on its support.
function packageModel(store, draw, light) {
  const { group } = foodModel(store.item)
  group.rotation.y = store.hinge ? Math.PI / 2 - .08 : -.22
  const [x, , d] = kitchenPickup(store)
  const centre = x - (store.hinge ? 0 : slide)
  const bounds = new T.Box3().setFromObject(group, true)
  bounds.getCenter(group.position).negate()
  group.position.x += centre
  group.position.y = (store.hinge ? shelf : tray + .001) - bounds.min.y
  group.position.z -= d
  const pack = new T.Group()
  for (const { geometry, material } of flatPieces(group, light)) pack.add(new T.Mesh(geometry, material))
  // The open tub in the hand is just a printed sleeve. Looking down into
  // the drawer, there must be a cream-coloured base beneath its open rim.
  if (store === kitchenStores[1]) {
    const kit = draw(pack)
    kit.cylinder(centre, tray + .002, d, .0393, .002, 0xfaf6ea)
    kit.finish()
  }
  return pack
}

export function kitchenStoreModel(root, draw, light) {
  const carton = new T.Group(), paper = draw(carton)
  emptyCarton(paper)
  paper.finish()
  root.add(carton)
  const stores = kitchenStores.map((store, index) => {
    const { x, y, d, height, width, hinge } = store
    const moving = new T.Group(), front = new T.Group(), inside = new T.Group()
    const kit = draw(front), wood = fronts(kit)
    // The cabinetmaker's widths include a 5 mm gap between fronts.
    if (hinge) {
      wood.door(x, y, d, height, width + .005, 1, true)
      for (const h of [y - .19, y + .19]) {
        kit.cylinder(x + .011, h, hinge, .004, .052, brass)
        kit.box(x - .012, h, hinge + .025, .002, .041, .045, brass)
      }
      moving.position.set(x + .011, 0, -hinge)
      front.position.copy(moving.position).negate()
      root.add(inside)
    } else {
      wood.drawer(x, y, d, height, width + .005)
      moving.add(inside)
    }
    kit.finish()
    moving.add(front)
    root.add(moving)

    // Make the interior just once on first opening, and hide it while shut.
    // The game owns travel, so reversing, loading or snapping to a stop
    // leaves the handle, collision and visible contents in the same pose.
    inside.visible = false
    let pack
    return state => {
      const at = state[store.at] ?? 0
      if (hinge) moving.rotation.y = -swing * at
      else moving.position.x = slide * at
      inside.visible = at > 0
      if (!inside.visible) return
      if (!inside.children.length) {
        const inner = draw(inside)
        if (hinge) cupboard(inner, d)
        else drawer(inner, d, index === 0)
        inner.finish()
      }
      if (!pack && !state[store.taken]) {
        pack = packageModel(store, draw, light)
        inside.add(pack)
      }
      if (pack) pack.visible = !state[store.taken]
    }
  })
  return state => {
    carton.visible = !state.cartonTaken
    for (const show of stores) show(state)
  }
}
