import * as T from 'three'
import { dishModel } from './dishModel.js'
import { food } from './foodPlan.js'
import { steamer } from './kitchenSpace.js'
import { jacketColor } from './partyPlayers.js'
import { boilTime, breakfastAt, breakfastDishes, breakfastPlaces, full, hot, kettleAt, matAt, mealAt, places, spans, steaming, tableTop, teapotAt, worktop } from './teaPlan.js'

const { sin, cos, min, max, atan2, PI } = Math
const china = 0xf5f1e6, enamel = 0xf6efd9, black = 0x3b3c40, silver = 0xb9bdc0, half = PI / 2

// The porcelain teapot of the set, with its spout towards the couch by the
// window. Everything is drawn where it stands, for the light of the room.
const [tx, td] = teapotAt, [kx, kd] = kettleAt, table = tableTop, bench = worktop
function drawPot({ lathe, tube, oval }) {
  lathe(tx, table, td, [[0.031, 0.126], [0.04, 0.121], [0.06, 0.104], [0.0745, 0.08], [0.0755, 0.054], [0.066, 0.025], [0.05, 0.006], [0.045, 0]], china, { segments: 32 })
  tube([[tx - 0.058, table + 0.045, td], [tx - 0.084, table + 0.056, td], [tx - 0.099, table + 0.078, td], [tx - 0.113, table + 0.104, td], [tx - 0.136, table + 0.122, td]], [0.017, 0.0145, 0.0115, 0.009, 0.0075], china, { segments: 12 })
  tube([[tx + 0.06, table + 0.1, td], [tx + 0.082, table + 0.11, td], [tx + 0.104, table + 0.105, td], [tx + 0.115, table + 0.083, td], [tx + 0.105, table + 0.057, td], [tx + 0.07, table + 0.036, td]], 0.0062, china, { segments: 10 })
  for (let i = 0; i < 10; i++) oval(tx + 0.0745 * sin(i * 0.628 + 0.3), table + 0.078 + 0.011 * (i % 3 - 1), td + 0.0745 * cos(i * 0.628 + 0.3), 0.011, 0.009, 0.011, [0xc65b6a, 0x7c9a57, 0x8d6aa0][i % 3])
}
function drawLid({ lathe }) {
  lathe(tx, table, td, [[0, 0.161], [0.011, 0.157], [0.0125, 0.151], [0.007, 0.145], [0.012, 0.141], [0.03, 0.135], [0.0385, 0.127], [0.036, 0.122], [0, 0.122]], china, { segments: 28 })
  lathe(tx, table, td, [[0.0392, 0.1285], [0.0392, 0.1262]], 0xc9a24e, { segments: 28 })
}
const tip = new T.Vector3(-0.136, 0.122, 0)

// The cordless kettle, and the stand it goes back to.
function drawKettle({ lathe, tube }) {
  lathe(kx, bench, kd, [[0, 0.225], [0.03, 0.221], [0.05, 0.212], [0.057, 0.196], [0.065, 0.11], [0.082, 0.032], [0.085, 0.022], [0.084, 0.012], [0, 0.012]], enamel, { segments: 32 })
  lathe(kx, bench, kd, [[0, 0.235], [0.012, 0.232], [0.012, 0.218]], black, { segments: 14 })
  tube([[kx, bench + 0.163, kd - 0.046], [kx, bench + 0.18, kd - 0.064], [kx, bench + 0.202, kd - 0.084]], [0.021, 0.017, 0.012], enamel, { segments: 12 })
  tube([[kx, bench + 0.192, kd + 0.048], [kx, bench + 0.2, kd + 0.08], [kx, bench + 0.192, kd + 0.108], [kx, bench + 0.16, kd + 0.12], [kx, bench + 0.1, kd + 0.116], [kx, bench + 0.064, kd + 0.098], [kx, bench + 0.056, kd + 0.074]], 0.0098, enamel, { segments: 10 })
}
function drawStand({ lathe }) {
  lathe(kx, bench, kd, [[0, 0.012], [0.08, 0.012], [0.087, 0.008], [0.088, 0]], black, { segments: 32 })
}
const lip = new T.Vector3(0, 0.206, 0.087)

// A glass in its holder, the same as in the hand. The one there is lit by the
// sky, and would be black on a table under the lamp. Its handle is to the
// right of whoever sits at that place.
const breakfasts = [{ cup: breakfastAt, meal: mealAt, mat: matAt }, ...breakfastPlaces.map(({ cup, meal }, slot) => ({
  cup, meal, slot, thread: jacketColor(slot), mat: [(cup[0] + meal[0]) / 2, (cup[1] + meal[1]) / 2],
}))]
const settings = [...places, ...breakfasts.map(p => p.cup)], handles = [2.6, -0.6, -2, 1.1, 2.9, -1.1, -2.16, 1, -.23, -2.05]
const drawGlass = i => ({ lathe }) => {
  const [x, d] = settings[i]
  lathe(x, table, d, [[0.0345, 0.115], [0.0338, 0.06], [0.03, 0.008], [0, 0.007]], 0xdcebe9, { glass: true, segments: 28 })
  lathe(x, table, d, [[0.0348, 0.1155], [0.0348, 0.1135]], 0xeef4f2, { glass: true, segments: 28 })
}
const drawHolder = i => ({ lathe, tube, rod }) => {
  const [x, d] = settings[i], on = (a, y, out) => [x + out * sin(a), table + y, d - out * cos(a)]
  if (settings[i] === breakfastAt) saucer(lathe, breakfastAt, .062)
  lathe(x, table, d, [[0.0355, 0.014], [0.0365, 0.006], [0.0385, 0.004], [0.036, 0]], silver, { segments: 28 })
  lathe(x, table, d, [[0.0362, 0.061], [0.0368, 0.058], [0.036, 0.052]], silver, { segments: 28 })
  for (let k = 0; k < 16; k++) for (const lean of [-1, 1]) {
    const [a, b] = [on(k * PI / 8, 0.012, 0.0356), on((k + lean) * PI / 8, 0.054, 0.0364)]
    rod(...a, ...b.map((v, j) => v - a[j]), 0.0009, 0x9da2a6)
  }
  tube([[0.056, 0.036], [0.064, 0.05], [0.058, 0.063], [0.042, 0.066], [0.022, 0.056], [0.011, 0.036]].map(([y, out]) => on(3.7 + handles[i], y, out)), 0.0027, silver, { segments: 7, metal: true })
}
const drawTea = i => ({ lathe }) => lathe(settings[i][0], table, settings[i][1], [[0, 0.1], [0.0325, 0.1], [0.0318, 0.06], [0.0282, 0.0085], [0, 0.0085]], 0x782a08, { segments: 28 })

// The little linen mat stays put. One of its flowers was darned in blue.
function drawMat({ box }) {
  const [x, d] = matAt, red = 0xae423c
  box(x, table, d, .28, .0008, .34, 0xf5dba9)
  const stitch = (u, v, w, h, color = red) => box(x + u, table + .0006, d + v, w, .0004, h, color)
  for (const s of [-1, 1]) {
    stitch(.131 * s, 0, .007, .34)
    stitch(.122 * s, 0, .003, .34)
    stitch(0, .16 * s, .255, .005)
  }
  for (let i = -3; i <= 3; i++) {
    const v = i * .045, color = i === -1 ? 0x344e8a : red
    for (const s of [-1, 1]) {
      stitch(-.103, v + s * .009, .008, .009, color)
      stitch(-.103 + s * .009, v, .009, .008, color)
    }
  }
}

// A pair of little matching doilies joined by a strip of linen. The narrow
// waist leaves room for the candle's saucer and a mushroom from Grandma.
function runner({ lathe, box }, { cup, meal, mat, thread }) {
  const dx = meal[0] - cup[0], dd = meal[1] - cup[1], length = Math.hypot(dx, dd)
  box(mat[0], table, mat[1], length, .0006, .032, thread, atan2(dd, dx))
  for (const [[x, d], r] of [[cup, .043], [meal, .064]]) {
    lathe(x, table, d, [[0, .0004], [r - .009, .0004]], 0xf5dba9)
    lathe(x, table, d, [[r - .009, .0004], [r, .0004], [r, 0]], thread)
    for (let i = 0; i < 20; i++) {
      const a = PI * i / 10
      box(x + cos(a) * (r - .0045), table + .0006, d + sin(a) * (r - .0045), .002, .0004, .006, china, a)
    }
  }
}

// A napkin folded into a fan marks this player's place, even after breakfast.
function napkin({ sheet, glaze }, { cup, meal, thread }) {
  const a = atan2(meal[1] - cup[1], meal[0] - cup[0])
  const fold = (y, width) => Array.from({ length: 11 }, (_, i) => {
    const u = .051 + (i % 2 ? -.006 : .006), v = (i - 5) * width / 5
    return [cup[0] + u * cos(a) - v * sin(a), table + y - 6 * v * v, cup[1] + u * sin(a) + v * cos(a)]
  })
  const hem = fold(.121, .041), shade = (_, i) => i % 2 ? .62 : 1
  sheet(glaze, [fold(.137, .048), hem], { color: thread, shade })
  sheet(glaze, [hem, fold(.002, .01)], { color: china, shade })
}

const linen = place => kit => {
  const { meal, thread } = place, { box } = kit
  if (thread) runner(kit, place)
  else drawMat(kit)
  for (const [u, v] of [[.009, -.013], [.016, -.018], [-.022, .006]])
    box(meal[0] + u, table + .0006, meal[1] + v, .005, .0004, .004, 0xb9692b)
}

// One wet rim, down to the same two drops. A thin wash dries darker at
// the edges and shows through the linen just beyond the saucer.
function teaRings(light) {
  const n = 96, pixels = new Uint8ClampedArray(n * n * 4).fill(255)
  for (let i = 0; i < n * n; i++) {
    const x = i % n - n / 2, y = Math.floor(i / n) - n / 2, a = atan2(y, x)
    const r = Math.hypot(x, y) + .45 * sin(5 * a) + .24 * cos(13 * a)
    const wet = .63 + .22 * sin(2 * a) + .13 * cos(7 * a) + .08 * sin(23 * a)
    const edge = max(0, 1 - Math.abs(r - 35) / (2 + 2.6 * wet))
    const drips = max(0, 3.3 - Math.hypot(x - 3, y + 42), 2 - Math.hypot(x - 11, y + 41))
    pixels[i * 4 + 3] = 255 * max(wet * edge + (r < 35 ? .1 : 0), min(.68, drips))
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), n, n)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const stain = new T.MeshBasicMaterial({ map, color: 0x833d16, transparent: true, depthWrite: false })
  light(stain)
  const rings = new T.InstancedMesh(new T.PlaneGeometry(.096, .096).rotateX(-half), stain, 3)
  rings.name = 'tea rings'
  for (const [i, [x, d]] of [[2.527, -4.308], [2.538, -4.334], [2.529, -4.359]].entries())
    rings.setMatrixAt(i, new T.Matrix4().makeTranslation(x, table + .0009, -d))
  rings.computeBoundingSphere()
  return rings
}

function saucer(lathe, [x, d], r) {
  lathe(x, table, d, [[0, .003], [r * .68, .003], [r - .003, .013], [r, .012], [r * .7, .001], [0, .001]], china, { segments: 28 })
  lathe(x, table, d, [[r - .003, .0135], [r, .0125], [r, .01]], 0x344e8a, { segments: 28 })
}
// A full portion of the dish the player will pick up. The hand holds it by
// the rim. On the table the centre of the plate belongs over the doily.
function breakfastModel(id, light) {
  const { portions } = food(id), { group, show } = dishModel(id, portions)
  show(portions)
  const bounds = new T.Box3().setFromObject(group)
  bounds.getCenter(group.position).negate()
  group.position.y = -bounds.min.y
  return flatPieces(group, light)
}

// Bake the pose and shading of a held object into the flat's coordinates.
// Only the visible stage belongs on the table or inside a drawer.
export function flatPieces(group, light) {
  const pieces = []
  group.updateMatrixWorld(true)
  group.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    // The flat lights its own surfaces. Give the dish the same shaded relief
    // as the tableware without changing the model or materials in the hand.
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    const { normal, color } = geometry.attributes
    const tint = color ?? new T.BufferAttribute(new Float32Array(3 * normal.count).fill(1), 3)
    for (let i = 0; i < normal.count; i++) {
      const v = .72 + .28 * normal.getY(i) + .17 * normal.getX(i) + .14 * normal.getZ(i)
      tint.setXYZ(i, v * tint.getX(i), v * tint.getY(i), v * tint.getZ(i))
    }
    geometry.setAttribute('color', tint)
    const material = new T.MeshBasicMaterial({ color: mesh.material.color, map: mesh.material.map, side: mesh.material.side, vertexColors: true })
    light(material)
    pieces.push({ geometry, material })
  })
  return pieces
}

const ease = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const at = ([x, d], y) => new T.Vector3(x, y, -d)
const above = (to, { x, y, z }, up) => to.set(x, y + up, z)
const home = { kettle: at(kettleAt, worktop), pot: at(teapotAt, tableTop) }
const spout = new T.Vector3(), rim = new T.Vector3(), turned = new T.Vector3()

// Moves a vessel from its place until its mouth is over `over`, and tips it.
function tilt(vessel, from, mouth, over, { go, tip: lean, yaw, axis, angle, arc }) {
  vessel.rotation.set(0, yaw * go, 0)
  vessel.rotation[axis] = angle * lean
  turned.copy(mouth).applyEuler(vessel.rotation)
  vessel.position.copy(from).lerp(turned.negate().add(over), go)
  vessel.position.y += arc * sin(PI * go)
}
function stream(jet, on, from, low) {
  jet.visible = !!on
  if (!on) return
  jet.position.copy(from)
  jet.scale.y = max(0.01, from.y - low)
}

// The tea things in the kitchen, as everybody on the walk left them. `draw`
// makes the fittings of the flat inside a group.
export function teaThings(root, draw, light) {
  // A piece drawn at its place, in a group that turns about its foot.
  function piece(paint, foot) {
    const moving = new T.Group(), inner = new T.Group(), kit = draw(inner)
    paint(kit)
    kit.finish()
    inner.position.copy(foot).negate()
    moving.rotation.order = 'YXZ'
    moving.position.copy(foot)
    moving.add(inner)
    return moving
  }
  const teapot = piece(drawPot, home.pot), lid = piece(drawLid, home.pot), jug = piece(drawKettle, home.kettle), stand = piece(drawStand, home.kettle)
  lid.position.set(0, 0, 0)
  teapot.add(lid)
  const lamp = piece(({ oval }) => oval(kx + 0.086, bench + 0.008, kd, 0.006, 0.006, 0.006, 0xff7a2a), home.kettle)
  lamp.visible = false
  root.add(teapot, jug, stand, lamp)
  const puffs = steamer(root, false, places.length + breakfastPlaces.length + 2), glasses = settings.map(() => null)
  const laid = breakfasts.map(() => ({ plates: {} })), meals = new Map()
  let jets, rings, look = 0, steamed = false
  function pour() {
    const jet = (color, opacity) => {
      const mesh = new T.Mesh(new T.CylinderGeometry(0.0026, 0.0034, 1, 8).translate(0, -0.5, 0), new T.MeshBasicMaterial({ color, opacity, transparent: true }))
      root.add(mesh)
      return mesh
    }
    return { water: jet(0xe6f1f4, 0.6), brew: jet(0x9c3d0a, 0.88) }
  }
  function glassAt(i) {
    const foot = at(settings[i], tableTop + 0.001), stood = piece(drawHolder(i), foot)
    const glass = piece(drawGlass(i), foot), drink = piece(drawTea(i), foot)
    glass.position.set(0, 0, 0)
    drink.position.set(0, 0, 0)
    glass.add(drink)
    stood.add(glass)
    root.add(stood)
    return { stood, glass, drink }
  }
  function plateAt(dish, { meal, slot }) {
    if (!meals.has(dish)) meals.set(dish, breakfastModel(dish, light))
    const plate = new T.Group(), scale = slot == null ? .88 : .54
    plate.position.copy(at(meal, tableTop + .001))
    plate.userData.dish = dish
    // The room shader reads flat coordinates from the instance transform.
    // Share geometry and materials across the table, even as seats clear.
    const onMat = new T.Matrix4().makeScale(scale, max(.78, scale), scale).setPosition(plate.position)
    for (const { geometry, material } of meals.get(dish)) {
      const piece = new T.InstancedMesh(geometry, material, 1)
      piece.setMatrixAt(0, onMat)
      piece.position.copy(plate.position).negate()
      plate.add(piece)
    }
    root.add(plate)
    return plate
  }
  function serve(tea, steam) {
    const dish = breakfastDishes.includes(tea.dish) ? tea.dish : breakfastDishes[1]
    const group = tea.settings, solo = !group && tea.placemat ? tea.breakfast : null
    const laidOut = group ? group.some(left => left != null) : solo != null
    if (laidOut && !rings) root.add(rings = teaRings(light))
    if (rings) {
      rings.visible = laidOut
      rings.count = min(3, max(1, tea.day ?? 1))
    }
    breakfasts.forEach((place, index) => {
      const { slot, cup } = place, dishes = laid[index], i = places.length + index
      const left = slot == null ? solo : group?.[slot]
      const mine = left != null && slot != null && slot === tea.mySlot
      if (left != null && !dishes.mat) {
        dishes.mat = piece(linen(place), at(place.mat, tableTop))
        root.add(dishes.mat)
      }
      if (mine && !dishes.fan) {
        dishes.fan = piece(kit => napkin(kit, place), at(place.mat, tableTop))
        root.add(dishes.fan)
      }
      if (left & 2 && dishes.plate?.userData.dish !== dish) {
        if (dishes.plate) dishes.plate.visible = false
        dishes.plate = dishes.plates[dish] ??= plateAt(dish, place)
      }
      if (dishes.mat) dishes.mat.visible = left != null
      if (dishes.fan) dishes.fan.visible = mine
      if (dishes.plate) dishes.plate.visible = !!(left & 2)
      if (left & 1) {
        const { stood } = glasses[i] ??= glassAt(i)
        stood.visible = true
        if (tea.poured < steaming) steam.push({ from: [cup[0], tableTop + .11, -cup[1]], strong: .85 * min(1, (steaming - tea.poured) / 40), wide: .6 })
      } else if (glasses[i]) glasses[i].stood.visible = false
    })
  }
  return (tea, time) => {
    const { act } = tea, span = act && spans[act.act], age = act?.age ?? 0, steam = []
    const flowing = span && age > span.flow[0] && age < span.flow[1], run = span ? ease(age, ...span.flow) : 0
    if (act) jets ??= pour()

    // The kettle comes over to the table, fills the pot and goes back.
    const filling = act?.act === 'brew'
    above(spout, home.pot, 0.245)
    tilt(jug, home.kettle, lip, spout, { go: filling ? ease(age, 0, 0.85) * (1 - ease(age, 2.45, span.time)) : 0, tip: filling ? ease(age, 0.75, 1.05) * (1 - ease(age, 2.2, 2.5)) : 0, yaw: half, axis: 'x', angle: 0.8, arc: 0.22 })
    const aside = filling ? ease(age, 0.35, 0.7) * (1 - ease(age, 2.5, 2.9)) : 0
    lid.position.set(0.05 * aside, 0.06 * sin(PI * aside) + 0.035 * aside, -0.115 * aside)
    lamp.visible = tea.boil !== null && !hot(tea)

    // The pot goes to one glass at a time.
    const pouring = act?.act === 'pour', cup = pouring ? at(places[act.place], tableTop) : home.pot
    if (pouring) look = atan2(cup.z - home.pot.z, home.pot.x - cup.x)
    above(rim, cup, 0.17)
    tilt(teapot, home.pot, tip, rim, { go: pouring ? ease(age, 0, 0.5) * (1 - ease(age, 1.45, span.time)) : 0, tip: pouring ? ease(age, 0.35, 0.62) * (1 - ease(age, 1.32, 1.56)) : 0, yaw: look, axis: 'z', angle: 0.72, arc: 0.05 })
    if (jets) {
      stream(jets.water, filling && flowing, spout, tableTop + 0.06 + 0.05 * run)
      stream(jets.brew, pouring && flowing, rim, tableTop + 0.012 + 0.08 * run)
    }

    serve(tea, steam)
    tea.cups.forEach((some, i) => {
      if (!some) {
        if (glasses[i]) glasses[i].stood.visible = false
        return
      }
      const { stood, drink } = glasses[i] ??= glassAt(i), now = pouring && act.place === i
      stood.visible = true
      stood.scale.setScalar(now ? 0.4 + 0.6 * ease(age, 0, 0.25) : 1)
      drink.scale.y = max(0.01, (now ? run : 1) * some / full)
      const warm = now ? run : min(1, (steaming - tea.since[i]) / 40)
      if (warm > 0) steam.push({ from: [places[i][0], tableTop + 0.11, -places[i][1]], strong: 0.85 * warm, wide: 0.6 })
    })
    // The upper rim moves a few millimetres. The holder stays on its mark.
    const tiltGlass = tea.jolt ? -tea.jolt / .114 : 0
    for (const cup of glasses) if (cup && cup.glass.rotation.z !== tiltGlass) cup.glass.rotation.z = tiltGlass
    if (tea.boil !== null) {
      const heat = tea.boil < boilTime ? ease(tea.boil, 1, boilTime) : max(0.35, 1 - (tea.boil - boilTime) / 40)
      steam.push({ from: [home.kettle.x, home.kettle.y + 0.215, home.kettle.z + 0.08], strong: 1.7 * heat, wide: 1.25 })
    }
    if (tea.pot && !pouring && tea.brewed < steaming) steam.push({ from: [home.pot.x - 0.13, home.pot.y + 0.125, home.pot.z], strong: 0.7 * min(1, (steaming - tea.brewed) / 40), wide: 0.5 })
    if (steam.length || steamed) puffs(steam, time)
    steamed = steam.length > 0
  }
}
