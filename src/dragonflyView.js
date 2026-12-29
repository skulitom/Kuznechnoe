import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dragonflies } from './dragonflyPlan.js'
import { egg, hair, outline } from './insectView.js'
import { paintLater } from './latePaint.js'
import { outsideView, viewSlope } from './spatialBatches.js'

const { PI, abs, cos, hypot, max, min, sin } = Math

// The right wings from above. One unit is the length of a wing, from the body to its tip and towards the
// head. Dragonflies have broad hind wings, damselflies two pairs on thin stalks.
const broad = {
  fore: [[0, .03], [.12, .05], [.45, .062], [.8, .055], [.95, .03], [1, -.015], [.97, -.07], [.85, -.12], [.6, -.148], [.3, -.135], [.1, -.09], [0, -.03]],
  hind: [[0, .035], [.1, .055], [.45, .06], [.8, .045], [.95, .015], [.99, -.035], [.93, -.1], [.75, -.175], [.5, -.22], [.25, -.245], [.09, -.23], [.02, -.15], [0, -.05]],
}
const thin = { fore: [[0, .012], [.15, .016], [.35, .034], [.7, .046], [.93, .034], [1, -.004], [.96, -.062], [.8, -.1], [.5, -.092], [.3, -.06], [.15, -.022], [0, -.01]] }
thin.hind = thin.fore
const full = { fore: [[0, .02], [.2, .075], [.5, .11], [.8, .095], [.96, .035], [1, -.045], [.93, -.15], [.7, -.215], [.4, -.2], [.15, -.1], [0, -.02]] }
full.hind = full.fore
// The skin of the wings, the veins, the mark near the tip, and what is painted besides.
const glass = 'rgba(214,224,230,.17)', dark = 'rgba(44,36,30,.62)'
const wings = {
  hawker: { shape: broad, skin: 'rgba(206,140,56,.5)', vein: 'rgba(126,66,22,.75)', mark: '#8a4a1c' },
  emerald: { shape: broad, skin: glass, vein: dark, mark: '#2b2622', root: 'rgba(196,140,52,.4)' },
  chaser: { shape: broad, skin: glass, vein: 'rgba(56,40,26,.66)', mark: '#17120f', front: 'rgba(214,146,44,.72)', node: true, corner: 'rgba(38,22,12,.94)' },
  whiteface: { shape: broad, skin: glass, vein: dark, mark: '#f1efe6', corner: 'rgba(30,22,18,.8)' },
  youngDarter: { shape: broad, skin: 'rgba(226,218,186,.2)', vein: 'rgba(104,74,40,.6)', mark: '#b98a4a', root: 'rgba(232,178,58,.3)' },
  yellowWinged: { shape: broad, skin: 'rgba(230,212,160,.2)', vein: 'rgba(128,74,30,.62)', mark: '#b4552c', root: 'rgba(240,176,38,.85)', wide: .42 },
  redDarter: { shape: broad, skin: glass, vein: 'rgba(92,40,26,.62)', mark: '#8c3a26', root: 'rgba(214,132,50,.35)' },
  blackDarter: { shape: broad, skin: glass, vein: dark, mark: '#1b1817' },
  redEyed: { shape: thin, skin: glass, vein: dark, mark: '#4a433c' },
  bluet: { shape: thin, skin: glass, vein: dark, mark: '#3a3632' },
  spreadwing: { shape: thin, skin: glass, vein: dark, mark: '#211e1c' },
  demoiselle: { shape: full, skin: 'rgba(17,33,88,.95)', vein: 'rgba(64,122,214,.55)', deep: true },
}
const side = 256, high = 96, unit = 236
const pixel = (x, y) => [8 + x * unit, 30 - y * unit]

function* paintings(g) {
  for (const [row, { id }] of dragonflies.entries()) for (const pair of ['fore', 'hind']) {
    yield
    g.save()
    g.translate(pair === 'hind' ? side : 0, row * high)
    g.beginPath()
    g.rect(0, 0, side, high)
    g.clip()
    paintWing(g, wings[id], pair)
    g.restore()
  }
}
function paintWing(g, { shape, skin, vein, mark, root, wide = .2, front, node, corner, deep }, pair) {
  const line = outline(shape[pair]), narrow = shape === thin
  const path = () => {
    g.beginPath()
    line.forEach(({ x, y }, i) => g[i ? 'lineTo' : 'moveTo'](...pixel(x, y)))
    g.closePath()
  }
  const strip = (points, width, colour) => {
    g.strokeStyle = colour
    g.lineWidth = width
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...pixel(x, y)))
    g.stroke()
  }
  // Where the front and the back edge of the wing are, at a distance from the body.
  const edges = x => {
    let top = -1, low = 1
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length]
      if (p.x > x === q.x > x) return
      const y = p.y + (q.y - p.y) * (x - p.x) / (q.x - p.x)
      top = max(top, y)
      low = min(low, y)
    })
    return top < low ? [0, 0] : [top, low]
  }
  path()
  g.fillStyle = skin
  g.fill()
  g.save()
  path()
  g.clip()
  const soft = (colour, reach) => {
    const [x, y] = pixel(0, -.03), shade = g.createRadialGradient(x, y, 0, x, y, reach * unit)
    shade.addColorStop(0, colour)
    shade.addColorStop(.6, colour)
    shade.addColorStop(1, colour.replace(/[\d.]+\)$/, '0)'))
    g.fillStyle = shade
    g.fillRect(0, 0, side, high)
  }
  if (root) soft(root, pair === 'hind' ? wide : wide * .7)
  if (deep) soft('rgba(38,84,176,.5)', .8)
  if (corner && pair === 'hind') {
    g.fillStyle = corner
    g.beginPath()
    for (const [x, y] of [[-.02, .02], [.12, -.03], [.1, -.13], [.05, -.2], [-.02, -.16]]) g.lineTo(...pixel(x, y))
    g.fill()
  }
  // Long veins from the root to the hind edge, and a net of short ones between them.
  const fine = deep ? 1 : .8
  for (let i = 1; i < 7; i++) strip(Array.from({ length: 12 }, (_, k) => {
    const x = .02 + .96 * (k / 11) * (1 - .055 * i), [top, low] = edges(x)
    return [x, top + (low - top) * (i / 7) ** (1.5 - .5 * k / 11)]
  }), fine * (i < 3 ? 1.5 : 1), vein)
  for (let i = 0; i < (narrow ? 26 : 38); i++) {
    const x = (narrow ? .2 : .06) + (narrow ? .78 : .92) * i / (narrow ? 26 : 38), [top, low] = edges(x), slant = .012 * sin(i * 2.4)
    strip([[x, top], [x + slant, (top + low) / 2], [x - .02 + slant, low]], .55, vein)
  }
  // The front edge is the strongest vein.
  if (front) strip(Array.from({ length: 9 }, (_, k) => [.02 + .5 * k / 8, edges(.02 + .5 * k / 8)[0] - .018]), 8, front)
  strip(Array.from({ length: 14 }, (_, k) => [.01 + .95 * k / 13, edges(.01 + .95 * k / 13)[0] - .004]), 2.6, vein)
  if (node) {
    g.fillStyle = '#17120f'
    g.beginPath()
    g.ellipse(...pixel(.5, edges(.5)[0] - .022), 7.5, 5.5, 0, 0, 2 * PI)
    g.fill()
  }
  if (mark) strip([.855, .885, .915].map(x => [x, edges(x)[0] - .014]), 5.5, mark)
  g.restore()
  path()
  g.strokeStyle = vein
  g.lineWidth = 1.5
  g.stroke()
}
// Like the wings of butterflies they are painted in the pauses of the walk.
function wingSheet() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 2 * side
  canvas.height = dragonflies.length * high
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // By the page itself. The graphics card would first have to learn how, and the walk would wait.
  paintLater(map, paintings(canvas.getContext('2d', { willReadFrequently: true })))
  return map
}

// Colours of the body: the thorax, the head, the eyes and the tail, from its root (0) to its tip (1) and
// from its sides (0) to its back (1).
const ring = (t, n, share) => t * n % 1 > 1 - share
const skins = {
  hawker: { thorax: 0x7a5233, head: 0x8a6a40, eyes: 0x53637e, tail: (t, up) => t < .04 ? 0x5b86c0 : up < .5 && ring(t + .03, 9, .32) ? 0x5c8fd0 : 0x643d26 },
  emerald: { thorax: 0x48552f, head: 0x3c6a3c, eyes: 0x2c9a48, tail: t => t < .06 ? 0x6a7a3a : 0x24382a },
  chaser: { thorax: 0x7c6440, head: 0xa38a4e, eyes: 0x5a4634, tail: (t, up) => t > .62 ? 0x17130f : up < .35 ? 0xc99a3c : 0x80603a },
  whiteface: { thorax: 0x201c1b, head: 0xf1efe4, eyes: 0x1d1512, tail: t => t > .1 && t < .5 ? 0xbccbd6 : 0x181719 },
  youngDarter: { thorax: 0xb28f45, head: 0xc6a25a, eyes: 0x8a5c3a, tail: (t, up) => up < .3 && t > .1 ? 0x2a2118 : 0xd6a03a },
  yellowWinged: { thorax: 0xa8763a, head: 0xd09a4a, eyes: 0x8c4a2c, tail: (t, up) => up < .2 && t > .2 ? 0x5a3018 : 0xdd8a2c },
  redDarter: { thorax: 0x7a4a2e, head: 0xb0653a, eyes: 0x7a3022, tail: (t, up) => up < .15 && ring(t, 8, .2) ? 0x3a1712 : 0xb93a22 },
  blackDarter: { thorax: 0x2b2522, head: 0x4a3f34, eyes: 0x2a1c18, tail: (t, up) => up < .4 && ring(t, 8, .25) && t < .7 ? 0x9a7a34 : 0x151417 },
  redEyed: { thorax: 0x6f93b4, head: 0x2a2a2e, eyes: 0xa53222, tail: t => t > .88 ? 0x5fb2e4 : t < .08 ? 0x86a8c4 : 0x2c343d },
  bluet: { thorax: 0x5bb3e6, head: 0x2f6f9c, eyes: 0x2a5a84, tail: t => t > .78 && t < .95 ? 0x5fbcf0 : ring(t, 8, .3) ? 0x16181c : 0x54b0e4 },
  spreadwing: { thorax: 0x4d8f6c, head: 0x5f98b4, eyes: 0x3f7fb4, tail: t => t > .86 || t < .06 ? 0xa4c6dc : 0x2f7256 },
  demoiselle: { thorax: 0x15625c, head: 0x14403e, eyes: 0x1a1210, tail: t => t > .93 ? 0x1c8f96 : 0x166f86 },
}
// How thick the tail is along its length, half of it across.
const tails = {
  hawker: t => .036 + .02 * max(0, 1 - t / .1) - .012 * sin(PI * min(1, t / .32)), emerald: t => .021 + .02 * sin(PI * min(1, max(0, t - .25) / .75)) ** .8 + .022 * max(0, 1 - t / .12),
  chaser: t => .058 * (1 - .72 * t ** 1.5), whiteface: t => .023 + .022 * sin(PI * min(1, max(0, t - .42) / .58)) + .012 * max(0, 1 - t / .1),
}
const darter = t => .027 + .008 * sin(PI * t) + .014 * max(0, 1 - t / .12) - .012 * max(0, t - .85) / .15

// One unit is the length of the body. The wings are in the middle, the head towards +z.
export function dragonflyBody({ id, narrow }) {
  const { thorax, head, eyes, tail } = skins[id], pieces = []
  const root = narrow ? -.05 : -.07, end = narrow ? -.875 : -.79, thick = narrow ? t => .0165 + .004 * max(0, t - .8) / .2 : tails[id] ?? darter
  const flat = id === 'chaser' ? .7 : 1, around = narrow ? 5 : 7, rings = narrow ? 24 : 27
  // The tail hangs through a little.
  const at = t => [root + (end - root) * t, (narrow ? .01 : .02) - .03 * t * t]
  const position = [], normal = [], colour = [], c = new T.Color()
  for (let k = 0; k < rings; k++) for (let i = 0; i < around; i++) {
    const corner = (n, m) => {
      const t = n / rings, a = 2 * PI * m / around, r = thick(t) * (n === rings ? .5 : 1), [z, y] = at(t)
      return [[cos(a) * r, y + sin(a) * r * flat, z], [cos(a), sin(a), 0]]
    }
    const quad = [[k, i], [k + 1, i], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k, i + 1]].map(p => corner(...p))
    c.set(tail((k + .5) / rings, max(0, sin(2 * PI * (i + .5) / around))))
    for (const [p, n] of quad) position.push(...p), normal.push(...n), colour.push(c.r, c.g, c.b)
  }
  const g = new T.BufferGeometry()
  for (const [name, list] of Object.entries({ position, normal, color: colour })) g.setAttribute(name, new T.Float32BufferAttribute(list, 3))
  pieces.push(g)
  const stripes = narrow && id !== 'demoiselle' ? (x, y) => y > .02 && abs(x) < .02 ? 0x1b1f22 : thorax : () => thorax
  if (narrow) pieces.push(egg([0, .005, .01], [.034, .043, .068], stripes, 8), egg([0, .012, .097], [.045, .022, .02], head, 6))
  else pieces.push(egg([0, .005, 0], [.06, .07, .105], thorax, 8), egg([0, -.012, .15], [.036, .036, .038], head, 6))
  for (const s of [-1, 1]) {
    pieces.push(narrow ? egg([s * .05, .014, .097], [.02, .023, .022], eyes, 6) : egg([s * .029, .014, .138], [.041, .043, .034], eyes, 7))
    for (const [from, to] of [[.07, .14], [.03, .05], [0, -.06]]) pieces.push(hair([s * .03, -.03, from], [s * .1, narrow ? -.06 : -.11, to], .005, 0x17130f))
  }
  for (const piece of pieces) for (const name of ['uv', 'wing']) piece.deleteAttribute(name)
  return mergeGeometries(pieces)
}

// Four flat wings of one unit each, two triangles apiece. The picture cuts out their shape.
export function wingGeometry() {
  const position = [], uv = [], wing = [], left = -8 / unit, right = (side - 8) / unit, top = 30 / unit, low = (30 - high) / unit
  for (const s of [-1, 1]) for (const pair of [0, 1])
    for (const [u, v] of s > 0 ? [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]] : [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
      position.push(left + (right - left) * u, 0, top + (low - top) * v)
      uv.push((u + pair) / 2, v)
      wing.push(s, pair)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('wing', new T.Float32BufferAttribute(wing, 2))
  return g
}
// `pose` is how far the fore and the hind wings are up, how far they reach forward or back over the tail,
// and how much of them shows: beating wings are half a blur. `cut` is the row in the picture and the
// length of a wing for a body of one unit.
function wingMaterial(map) {
  const material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, transparent: true, depthWrite: false })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'dragonfly-wing'
  material.onBeforeCompile = shader => {
    shader.vertexShader = `
      attribute vec2 wing,cut;
      attribute vec4 pose;
      varying float vVeil;
    ` + shader.vertexShader
      .replace('#include <uv_vertex>', `
        #include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = vec2(uv.x, 1. - (cut.x + uv.y) / ${dragonflies.length}.);
        #endif`)
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        float lift = mix(pose.x, pose.y, wing.y);
        objectNormal = vec3(-wing.x * sin(lift), cos(lift), 0.);`)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vVeil = pose.w;
        vec2 along = position.xz * cut.y;
        along = vec2(along.x * cos(pose.z) - along.y * sin(pose.z), along.y * cos(pose.z) + along.x * sin(pose.z));
        transformed = vec3(wing.x * (.022 + along.x * cos(lift)), .045 + along.x * sin(lift), mix(.05, -.03, wing.y) + along.y);`)
    shader.fragmentShader = 'varying float vVeil;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      diffuseColor.a *= vVeil;
      if (diffuseColor.a < .02) discard;`)
  }
  return material
}

// A dry stem, one metre high and three or four millimetres thick, with the stump of a leaf. It bows a
// little on its way to the top. A green one has leaves all the way up.
export function stemGeometry(green) {
  const pieces = [], bow = [[-.12, -.012], [.35, .022], [.7, .022], [1, 0]]
  bow.slice(1).forEach(([y, x], i) => pieces.push(hair([bow[i][1], bow[i][0], 0], [x, y, 0], .0021 - .0004 * i, green ? [0x55703a, 0x5c7a3a, 0x668a3c][i] : [0x7a6a44, 0x948254, 0xa6935f][i])))
  const leaf = (y, turn, long, wide, rise, tint) => {
    const g = new T.BufferGeometry(), a = [cos(turn), sin(turn)], at = (d, w, h) => [a[0] * d - a[1] * w, y + h, a[1] * d + a[0] * w]
    const points = [at(0, 0, 0), at(long * .45, wide, rise), at(long * .45, -wide, rise), at(long, 0, rise * 1.1)]
    const faces = [0, 1, 2, 2, 1, 3], c = new T.Color(tint)
    g.setAttribute('position', new T.Float32BufferAttribute(faces.flatMap(i => points[i]), 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(faces.flatMap(() => [0, 1, 0]), 3))
    g.setAttribute('color', new T.Float32BufferAttribute(faces.flatMap(() => [c.r, c.g, c.b]), 3))
    pieces.push(g)
  }
  if (green) for (let i = 0; i < 7; i++) leaf(.32 + .1 * i + (i === 6 ? .055 : 0), 2.4 * i, i === 6 ? .06 : .11 - .006 * i, .02, .02, i % 2 ? 0x5d8a36 : 0x6d9a40)
  else leaf(.42, 1, .16, .003, -.05, 0x97845a)
  for (const piece of pieces) for (const name of ['uv', 'wing']) piece.deleteAttribute(name)
  return mergeGeometries(pieces)
}
// A lily leaf of one unit from its middle to its rim, with its notch.
export function padGeometry() {
  const position = [], n = 13
  for (let i = 0; i < n; i++) {
    const rim = k => [sin(.22 + (2 * PI - .44) * k / n), 0, cos(.22 + (2 * PI - .44) * k / n)]
    position.push(...rim(i), ...rim(i + 1), 0, 0, .12)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  return g
}

// From some steps away the stems get a little thicker, like those who sit on them. The leaves on them do not.
function stemMaterial() {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'dragonfly-stem'
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        float away = distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0., .5, 0., 1.)).xyz);
        transformed.xz += normal.xz * (1. - step(.9, normal.y)) * .0013 * clamp(away - 1.5, 0., 5.);
      #endif`)
  }
  return material
}
// The sky lies on a lily leaf here just as it does on those that the water shader draws around it.
function leafMaterial() {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'dragonfly-leaf'
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float low = 1. - abs(dot(normalize(vViewPosition), normal));
      outgoingLight += mix(horizon, vec3(dot(horizon, vec3(.33))), .4) * (.035 + .12 * pow(low, 4.));
      #include <opaque_fragment>`)
  }
  return material
}

const mostStems = 160, mostPads = 180
export function dragonflyView(scene) {
  const group = new T.Group()
  group.name = 'dragonflies'
  scene.add(group)
  function batch(name, geometry, material, count) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.name = name
    mesh.count = 0
    mesh.visible = mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const skin = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), stem = stemMaterial(), leaf = leafMaterial()
  skin.userData.unpainted = true
  const bodies = Object.fromEntries(dragonflies.map(d => [d.id, batch('body', dragonflyBody(d), skin, d.few)])), shape = wingGeometry()
  const count = dragonflies.reduce((n, d) => n + d.few, 0), fans = batch('wings', shape, wingMaterial(wingSheet()), count)
  fans.pose = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  fans.cut = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(T.DynamicDrawUsage)
  shape.setAttribute('pose', fans.pose)
  shape.setAttribute('cut', fans.cut)
  const stems = batch('stalks', stemGeometry(false), stem, mostStems), greens = batch('leaves', stemGeometry(true), stem, 60), pads = batch('leaves', padGeometry(), leaf, mostPads)
  const row = new Map(dragonflies.map((d, i) => [d.id, i]))

  const matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3(), forward = new T.Vector3(), tone = new T.Color()
  let drawn, summer
  // The seats change only when somebody has walked a few steps.
  function furnish(seats, warm) {
    if (seats === drawn && warm === summer) return
    drawn = seats
    summer = warm
    for (const mesh of [stems, greens, pads]) mesh.count = 0
    for (const { sort, x, y, z, high, turn: way, lean, size: wide } of seats) {
      if (sort === 'bare') continue
      const mesh = sort === 'pad' ? pads : sort === 'leaf' ? greens : stems
      // The dry stems stand in the snow too.
      if (sort !== 'stalk' && !warm || mesh.count === mesh.instanceMatrix.count) continue
      const n = mesh.count++
      if (sort === 'pad') {
        const light = way * 5 % 1
        matrix.compose(at.set(x, y, z), turn.setFromEuler(tilt.set(0, way, 0)), size.set(wide, 1, wide))
        mesh.setColorAt(n, tone.setRGB(.05 + .03 * light, .094 + .032 * light, .028 + .006 * light))
      } else matrix.compose(at.set(x, y, z), turn.setFromEuler(tilt.set(lean, way, 0)), size.set(1, high, 1))
      mesh.setMatrixAt(n, matrix)
    }
    for (const mesh of [stems, greens, pads]) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  const none = []
  // Leaves to sit on are only needed in July.
  function draw(life, season, camera) {
    const list = life?.list ?? none
    furnish(life?.seats ?? none, season === 1)
    const eye = camera.position, slope = list.length ? viewSlope(camera, forward) : 0
    for (const id in bodies) bodies[id].count = 0
    fans.count = 0
    for (const b of list) {
      if (outsideView(b.x - eye.x, b.z - eye.z, forward, slope, .4)) continue
      const { sort } = b, body = bodies[sort.id], d = hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z)
      if (body.count === body.instanceMatrix.count) continue
      // Far ones are drawn a little larger, or they would vanish.
      const s = b.size * sort.length * (sort.narrow ? 1 + min(1.6, max(0, d - 1.4) * .2) : 1 + min(.9, max(0, d - 2) * .1))
      matrix.compose(at.set(b.x, b.y, b.z), turn.setFromEuler(tilt.set(-b.pitch, b.yaw, b.roll)), size.setScalar(s))
      body.setMatrixAt(body.count++, matrix)
      fans.setMatrixAt(fans.count, matrix)
      fans.pose.setXYZW(fans.count, b.fore, b.hind, b.sweep, b.mode === 'sit' ? 1 : sort.id === 'demoiselle' ? .9 : .6)
      fans.cut.setXY(fans.count++, row.get(sort.id), sort.span / 2 / sort.length)
    }
    for (const mesh of [...Object.values(bodies), fans]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
    if (fans.visible) fans.pose.needsUpdate = fans.cut.needsUpdate = true
  }
  // Three allocates instance colours on the first lily pad. Include
  // them in its program even when the walk starts far from water.
  function prepare() {
    if (!pads.instanceColor) pads.setColorAt(0, tone)
    return [bodies[dragonflies[0].id], fans, stems, pads]
  }
  return Object.assign(draw, { prepare })
}
