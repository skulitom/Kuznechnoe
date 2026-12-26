import * as T from 'three'
import { gloss, merge, part, solid } from './foodParts.js'
import { story } from './gameMode.js'
import { hookSpots, plates, practiceRings, strandSites, wireEnds, wireSpots } from './strandSites.js'

const { PI, sin, cos } = Math
const pearl = 0xfff8dc, ink = 0x161630, lilac = 0xb99df5, gold = 0xffb756, pink = 0xff4384, aqua = 0x35fff2
const ring = (r, t, color) => part(new T.TorusGeometry(r, t, 4, 20), color)
const band = (r, t, color) => part(new T.RingGeometry(r - t, r + t, 28), color)
const bead = (x, y, z, r, color) => part(r < .08 ? new T.OctahedronGeometry(r) : new T.SphereGeometry(r, 14, 8), color).translate(x, y, z)
const bar = (w, h, d, color) => part(new T.BoxGeometry(w, h, d), color)

// The two halves pass through the same plane in opposite directions.
function tusk(a, tint) {
  const g = new T.TorusGeometry(.34, .07, 6, 22, PI * 1.28)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), t = u * PI * 1.28, h = .075 * sin(PI * u) ** .65 * (1.5 - u)
    const r = .31 + u * .14 + h * cos(uv.getY(i) * PI * 2)
    position.setXYZ(i, r * cos(t), r * sin(t), .1 * sin(2 * t) + h * sin(uv.getY(i) * PI * 2))
  }
  g.computeVertexNormals()
  return part(g, (x, y, z) => z < -.07 ? ink : y < 0 ? tint : pearl).rotateZ(a)
}

function crown(site, pole, ground, skin, glow, facing = false) {
  const { x, y, z, act } = site, anchor = act === 'anchor', manual = act === 'a' || act === 'b'
  const hue = manual ? gold : anchor || act === 'latch' ? aqua : pink
  const tint = hue === pink ? lilac : 0x91eadd
  const size = anchor ? 1.38 : pole ? 1.18 : manual ? .72 : .85
  const turn = !facing && (anchor || manual) ? PI / 2 : 0
  const place = g => g.scale(size, size, size).rotateY(turn).translate(x, y, z)
  skin.push(place(tusk(.34, tint)), place(tusk(.34 + PI, tint)), place(ring(.246, .027, ink)))
  glow.push(place(ring(.246, .013, hue).translate(0, 0, .025)), place(ring(.246, .013, hue).translate(0, 0, -.025)))
  const teeth = manual ? (act === 'a' ? 1 : 2) : hue === aqua ? 7 : 3
  for (let i = 0; i < teeth; i++) {
    const a = manual ? (i - (teeth - 1) / 2) * .45 : i * 2 * PI / teeth
    glow.push(place(bead(.53 * sin(a), .53 * cos(a), 0, manual ? .074 : .036, manual ? gold : hue)))
  }
  if (!manual && !pole) return
  const h = y - ground(x, z)
  skin.push(solid([[0, 0], [.02, .32], [.1, .29], [.16, .11], [h * .58, .034], [h - .46, .072], [h - .37, 0]],
    (u, v) => v < .1 ? ink : v < .17 ? tint : pearl, 7).translate(x, y - h, z))
  for (const [level, r] of [[.085, .32], [.18, .17], [.23, .13]])
    glow.push(ring(r, .014, hue).rotateX(PI / 2).translate(x, y - h + level, z))
}

function pupil(color) {
  return merge([
    bead(0, 0, 0, .17, ink), band(.124, .029, color).translate(0, 0, .143),
    band(.071, .012, gold).translate(0, 0, .163),
    bead(0, 0, .17, .043, pearl).scale(.34, 1.12, 1),
    bead(.045, .042, .167, .012, pearl),
  ])
}

// A single and a double contact on the post repeat the marks on the two switches.
function contacts(scene, ground, light) {
  const { x, y, z } = wireEnds[0], trails = [], lamps = []
  for (const site of strandSites.filter(p => p.act === 'a' || p.act === 'b')) {
    const a = site.act === 'a', bulbs = []
    for (const u of a ? [-.23] : [.17, .29]) bulbs.push(bead(u, -.72, 0, .048, gold))
    const lamp = new T.Mesh(merge(bulbs), light)
    lamp.position.set(x, y, z)
    scene.add(lamp)
    lamps.push(lamp)
    for (let u = Math.sign(site.x - x); Math.abs(u) < Math.abs(site.x - x); u += Math.sign(u))
      trails.push(bead(x + u, ground(x + u, z) + .17, z, .026, gold))
  }
  const p = wireSpots[0]
  for (let i = 1; i < 10; i++) {
    const X = p.x + (x - p.x) * i / 10, Z = p.z + (z - p.z) * i / 10
    trails.push(bead(X, ground(X, Z) + .34, Z, .043, pink))
  }
  const path = new T.Mesh(merge(trails), light)
  scene.add(path)
  return s => {
    path.visible = !s.strandPower
    lamps[0].visible = !s.strandA && !s.strandPower
    lamps[1].visible = !s.strandB && !s.strandPower
  }
}

function tread(w, d, turn) {
  const half = w / 2, ends = d / 2 - .022
  const sides = new T.Shape()
  sides.moveTo(-half + .14, -ends)
  for (const s of [1, -1]) {
    sides.lineTo(s * (half - .14), -s * ends)
    sides.lineTo(s * (half - .015), s * (.17 - ends))
    sides.lineTo(s * (half - .015), s * (ends - .17))
    sides.lineTo(s * (half - .14), s * ends)
  }
  const edge = new T.ExtrudeGeometry(sides, { depth: .094, bevelSegments: 1, bevelSize: .011, bevelThickness: .013 })
  const deck = part(edge, (x, y, z) => z < .02 ? lilac : Math.abs(x) > half - .11 ? pearl : ink)
  const inlay = [band(.238, .019, pink).scale(2.32, 1, 1).rotateX(-PI / 2)]
  for (const side of [-1, 1]) {
    inlay.push(bar(.027, .012, d - .07, aqua).translate(side * (half - .168), -.004, 0))
    for (const tip of [-1, 1]) inlay.push(
      bar(.031, .009, .175, turn ? gold : pearl).rotateY(-tip * .58).translate(side * .73 + tip * .05, 0, .06),
    )
  }
  return [deck.rotateX(-PI / 2).translate(0, -.111, 0), merge(inlay)]
}

// Each tread has an eyelid of its own. The load-bearing part never moves.
function bridge(deck, light, reduced) {
  const skin = [], inlays = [], shapes = new Map()
  for (const { x, y, z, w, d } of plates) {
    const a = w >= d ? 0 : -PI / 2, deep = Math.min(w, d)
    if (!shapes.has(deep)) shapes.set(deep, tread(Math.max(w, d), deep, w === d))
    const [tile, trim] = shapes.get(deep)
    skin.push(tile.clone().rotateY(a).translate(x, y, z))
    inlays.push(trim.clone().rotateY(a).translate(x, y, z))
  }
  const pupils = new T.InstancedMesh(merge([
    band(.143, .021, gold).rotateX(-PI / 2), bar(.046, .016, .189, pearl),
  ]), light, plates.length)
  deck.add(new T.Mesh(merge(skin), gloss()), new T.Mesh(merge(inlays), light), pupils)
  const mat = new T.Matrix4(), turn = new T.Matrix4().makeRotationY(-PI / 2)
  return (s, t) => {
    deck.visible = !!s.strandPower
    if (!deck.visible) return
    for (const [i, { x, y, z, w, d }] of plates.entries()) {
      const blink = reduced ? 1 : 1 - .97 * Math.max(0, cos(t * 1.8 - .31 * i)) ** 24
      const wide = w >= d, gaze = .24 * Math.tanh((wide ? s.x - x : s.z - z) / 2)
      mat.makeScale(1, 1, blink)
      if (!wide) mat.premultiply(turn)
      mat.setPosition(x + (wide ? gaze : 0), y + .005, z + (wide ? 0 : gaze))
      pupils.setMatrixAt(i, mat)
    }
    pupils.instanceMatrix.needsUpdate = true
  }
}

// A dotted line starts in the same glance as the handle, then climbs to the eye.
// The two views are far apart, so one crown can look back from either of them.
function practice(scene, ground, light) {
  const skin = [], glow = [], trails = []
  const face = new T.Group(), eye = new T.Mesh(pupil(aqua), light)
  crown({ act: 'anchor', x: 0, y: 0, z: 0 }, false, ground, skin, glow, true)
  face.add(new T.Mesh(merge(skin), gloss()), new T.Mesh(merge(glow), light), eye)
  scene.add(face)
  return (site, s, height, blink) => {
    face.visible = !!site
    const index = practiceRings.indexOf(site)
    for (const [i, dots] of trails.entries()) if (dots) dots.visible = i === index
    if (!site) return
    if (!trails[index]) {
      const start = hookSpots[index], y = ground(start.x, start.z) + start.up + start.tall
      const dots = []
      for (let i = 1; i < 11; i++) {
        const u = (i / 11) ** 1.55
        dots.push(bead(start.x + u * (site.x - start.x), y + u * (site.y - y) + .46 * sin(PI * u),
          start.z + u * (site.z - start.z), .036 + .026 * u, aqua))
      }
      trails[index] = new T.Mesh(merge(dots), light)
      scene.add(trails[index])
    }
    face.position.copy(site)
    face.lookAt(s.x, height, s.z)
    eye.scale.y = blink
  }
}

export function strandMarkers(scene, ground, prepare, reduced) {
  let group, showBridge, showContacts, showPractice, light
  const eyes = []
  function signals() {
    if (light) return light
    light = new T.MeshBasicMaterial({ vertexColors: true })
    prepare(light)
    prepare(gloss())
    return light
  }
  function build() {
    signals()
    group = new T.Group()
    const skin = [], glow = [], deck = new T.Group()
    group.add(deck)
    const pupils = { anchor: pupil(aqua), wire: pupil(pink), a: pupil(gold) }
    pupils.latch = pupils.anchor
    pupils.b = pupils.a
    for (const site of strandSites) {
      const { x, y, z, act } = site
      const eye = new T.Mesh(pupils[act], light)
      eye.position.set(x, y, z)
      const parent = site.powered ? deck : group
      parent.add(eye)
      eyes.push({ site, eye })
      const shell = site.powered ? [] : skin, trim = site.powered ? [] : glow
      crown(site, x === wireEnds[0].x, ground, shell, trim)
      if (site.powered) deck.add(new T.Mesh(merge(shell), gloss()), new T.Mesh(merge(trim), light))
    }
    group.add(new T.Mesh(merge(skin), gloss()), new T.Mesh(merge(glow), light))
    showContacts = contacts(group, ground, light)
    showBridge = bridge(deck, light, reduced)
    scene.add(group)
  }
  const blink = (t, { x, z }) => reduced ? 1 : 1 - .9 * Math.max(0, cos(1.43 * t + x + z)) ** 80
  return (s, time, eyeY) => {
    const here = story() && s.mode === 'walk'
    const visible = here && Math.hypot(s.x - 430, s.z + 99) < 96
    const site = here && practiceRings.find(p => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 48 ** 2)
    const height = eyeY ?? ((visible || site) && ground(s.x, s.z) + 1.65 + (s.jump || 0))
    if (site && !showPractice) showPractice = practice(scene, ground, signals())
    showPractice?.(site, s, height, site && blink(time, site))
    if (group) group.visible = visible
    if (!visible) return
    if (!group) build()
    const t = reduced ? 0 : time
    showContacts(s)
    showBridge(s, t)
    for (const { site, eye } of eyes) {
      const { act } = site
      if (site.powered && !s.strandPower) continue
      const shut = act === 'wire' ? s.strandPower : act === 'a' ? s.strandA || s.strandPower :
        act === 'b' ? s.strandB || s.strandPower : act === 'latch' && s.strandLatch
      eye.lookAt(s.x, height, s.z)
      eye.scale.y = shut ? .14 : blink(t, site)
    }
  }
}
