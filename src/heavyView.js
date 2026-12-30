import * as T from 'three'
import { english } from './language.js'
import { carAt, hinge, hutTop, ladder, lid, logHome, logLength, plank, tilt, vent } from './heavyPlan.js'
import { trunk } from './hearthView.js'
import { loadView } from './loadView.js'

const { sin, cos, max, min, PI, hypot } = Math
const chance = n => { const v = sin(n * 91.7 + 1.3) * 43758.5453; return v - Math.floor(v) }

function drawn(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const redo = () => {
    paint(canvas.getContext('2d'))
    map.needsUpdate = true
  }
  redo()
  return { map, redo }
}
const words = (g, text, x, y, size, step) => {
  g.font = `${size}px "Segoe Print", "Bad Script", "Comic Sans MS", Georgia, serif`
  g.textAlign = 'center'
  text.split('/').forEach((line, i) => g.fillText(line, x, y + i * step))
}
// What two girls buried in the yard: a flower, sweet wrappers, foil and beads
// under a piece of window glass.
function treasure(g) {
  const c = 128
  g.clearRect(0, 0, 256, 256)
  g.fillStyle = '#2a1e15'
  g.beginPath()
  for (let i = 0; i <= 40; i++) { const a = i * PI / 20, r = 116 + 11 * chance(i % 40); g.lineTo(c + r * cos(a), c + r * sin(a)) }
  g.fill()
  g.save()
  g.beginPath()
  g.moveTo(44, 60); g.lineTo(196, 40); g.lineTo(216, 180); g.lineTo(150, 214); g.lineTo(52, 196)
  g.clip()
  g.fillStyle = '#b9bcc0'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 46; i++) {
    g.fillStyle = ['#e6e8ea', '#8f949a', '#d2d5d8'][i % 3]
    g.beginPath()
    const x = 256 * chance(i), y = 256 * chance(i + 60)
    g.moveTo(x, y); g.lineTo(x + 34 * chance(i + 9) - 8, y + 9); g.lineTo(x + 6, y + 30 * chance(i + 5))
    g.fill()
  }
  for (const [x, y, turn, one, two] of [[86, 92, .4, '#b3263a', '#f1d38a'], [178, 150, -.5, '#2f6f9c', '#f4efe2']]) {
    g.save()
    g.translate(x, y); g.rotate(turn)
    g.fillStyle = one; g.fillRect(-33, -21, 66, 42)
    g.fillStyle = two; g.fillRect(-33, -7, 66, 13)
    g.restore()
  }
  // A cornflower, still blue.
  g.strokeStyle = '#6d7f45'; g.lineWidth = 4
  g.beginPath(); g.moveTo(126, 128); g.quadraticCurveTo(112, 170, 84, 188); g.stroke()
  for (let i = 0; i < 11; i++) {
    g.save()
    g.translate(128, 122); g.rotate(i * 2 * PI / 11)
    g.fillStyle = i % 2 ? '#3f55b5' : '#5a6fd0'
    g.beginPath(); g.ellipse(0, -17, 6, 15, 0, 0, 7); g.fill()
    g.restore()
  }
  g.fillStyle = '#322a63'; g.beginPath(); g.arc(128, 122, 8, 0, 7); g.fill()
  for (let i = 0; i < 9; i++) {
    g.fillStyle = ['#e9e4d8', '#c4372f', '#e2a63b'][i % 3]
    g.beginPath(); g.arc(150 + 42 * chance(i + 3), 74 + 34 * chance(i + 13), 6, 0, 7); g.fill()
  }
  g.fillStyle = '#f4eeda'
  g.save(); g.translate(120, 186); g.rotate(-.07); g.fillRect(-58, -20, 116, 42)
  g.fillStyle = '#4b3a8c'
  words(g, english ? 'Secret. For two./Tell no one!' : 'Секрет. На двоих./Никому!', 0, -3, 14, 17)
  g.restore()
  // The glass itself.
  const shine = g.createLinearGradient(40, 40, 210, 210)
  for (const [at, a] of [[0, .3], [.3, .05], [.46, .34], [.52, .06], [1, .16]]) shine.addColorStop(at, `rgba(225,240,240,${a})`)
  g.fillStyle = shine
  g.fillRect(0, 0, 256, 256)
  g.restore()
}
function cardboard(g) {
  g.fillStyle = '#a98a62'
  g.fillRect(0, 0, 512, 256)
  for (let x = 0; x < 512; x += 9) { g.fillStyle = x % 2 ? '#9d7f5933' : '#c0a07655'; g.fillRect(x, 0, 4, 256) }
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(62,46,31,${.15 + .3 * chance(i)})`
    g.beginPath(); g.ellipse(512 * chance(i + 2), i % 2 ? 226 + 40 * chance(i + 7) : 34 * chance(i + 7), 20 + 50 * chance(i + 4), 14, 0, 0, 7); g.fill()
  }
  g.fillStyle = '#23252b'
  words(g, english ? 'If you can read this, it is out./Thank you! I still have the keys.' : 'Если читаете — значит, выехала./Спасибо! Ключи у меня.', 256, 116, 29, 48)
}
function mud(g) {
  g.clearRect(0, 0, 256, 128)
  for (let i = 0; i < 210; i++) {
    const x = 20 + 216 * chance(i), y = i % 2 ? 36 : 92, r = 7 + 13 * chance(i + 31)
    g.fillStyle = `rgba(${66 + 20 * chance(i + 7) | 0},${52 + 14 * chance(i + 7) | 0},36,.17)`
    g.beginPath(); g.ellipse(x, y + 26 * (chance(i + 17) - .5), r * 1.6, r, 0, 0, 7); g.fill()
  }
}

// A sheet that follows the ground.
function spread(length, width, ground, at, lift) {
  const g = new T.PlaneGeometry(length, width, 10, 5).rotateX(-PI / 2), p = g.attributes.position, c = cos(at.a), t = sin(at.a)
  for (let i = 0; i < p.count; i++) {
    const x = at.x + p.getX(i) * c - p.getZ(i) * t, z = at.z + p.getX(i) * t + p.getZ(i) * c
    p.setXYZ(i, x, ground(x, z) + lift, z)
  }
  g.computeVertexNormals()
  return g
}

export function heavyView(scene, ground, car) {
  const showLoads = loadView(scene, ground)
  const plain = color => new T.MeshLambertMaterial({ color })
  const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const group = (x = 0, y = 0, z = 0, turn = 0) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    g.rotation.y = turn
    scene.add(g)
    return g
  }
  const flat = (geometry, map, more) => {
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false, ...more }))
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  // On the roof of the hut.
  const brick = plain(0x9c6a50), board = plain(0x8d7355), grey = plain(0x9a958c), rope = plain(0xb8a27a)
  const bench = group(plank.x, hutTop, plank.z, -plank.a)
  put(bench, new T.BoxGeometry(plank.width, .045, .29), board, 0, plank.height - .022)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) put(bench, new T.BoxGeometry(.25, .078, .12), brick, side * .56 + .012 * (chance(i) - .5), .04 + i * .081, i % 2 ? .065 : -.065)
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) put(bench, new T.BoxGeometry(.25, .078, .12), brick, side * .56, .04 + i * .081, i % 2 ? -.065 : .065)
  const flue = group(vent.x, hutTop, vent.z, -vent.a)
  put(flue, new T.BoxGeometry(vent.w, vent.h, vent.w), brick, 0, vent.h / 2)
  put(flue, new T.BoxGeometry(vent.w + .13, .05, vent.w + .13), grey, 0, vent.h + .09)
  for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) put(flue, new T.BoxGeometry(.05, .09, .05), grey, u * .19, vent.h + .03, v * .19)
  // A rope ladder. Pulled up it hangs over the edge in a bundle.
  const rungs = 11, low = ground(ladder.x, ladder.z) + .3, top = hutTop - .02, rolled = group(ladder.x, 0, ladder.z, -ladder.yaw)
  const steps = Array.from({ length: rungs }, () => put(rolled, new T.CylinderGeometry(.018, .018, .46, 8).rotateZ(PI / 2), board))
  const cords = [-1, 1].map(side => put(rolled, new T.CylinderGeometry(.009, .009, 1, 5).translate(0, -.5, 0), rope, side * .19, top))
  for (const side of [-1, 1]) {
    const over = put(rolled, new T.CylinderGeometry(.009, .009, .62, 5).rotateX(PI / 2), rope, side * .19, top + .04, -.3)
    over.castShadow = false
  }

  // The stone and what lies under it.
  const base = ground(lid.x, lid.z), secret = drawn(256, 256, treasure)
  flat(spread(.94, .94, ground, { ...lid, a: lid.a + PI / 2 }, .012), secret.map, { color: 0xffffff })
  const slab = new T.IcosahedronGeometry(1, 4), points = slab.attributes.position, shade = new Float32Array(points.count * 3), v = new T.Vector3()
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i)
    const rough = 1 + .06 * sin(v.x * 5 + 2 * v.z) + .05 * sin(v.z * 7 - v.x * 3) + .025 * sin(v.x * 17 + v.z * 23)
    points.setXYZ(i, Math.sign(v.x) * Math.abs(v.x) ** .8 * .57 * rough, .02 + Math.sign(v.y) * Math.abs(v.y) ** .55 * .085 * rough, Math.sign(v.z) * Math.abs(v.z) ** .8 * .46 * rough)
    const tone = .72 + .2 * sin(v.x * 9 + v.z * 13) * sin(v.z * 19) + .16 * chance(Math.round(v.x * 40) + 7 * Math.round(v.z * 40)), moss = max(0, v.y) * max(0, sin(v.x * 4 + 1) * sin(v.z * 5) + .15)
    shade.set([.47 * tone * (1 - .4 * moss), .45 * tone, .42 * tone * (1 - .55 * moss)], i * 3)
  }
  slab.setAttribute('color', new T.BufferAttribute(shade, 3))
  slab.computeVertexNormals()
  const lying = group(lid.x + hinge * cos(lid.a), base + .05, lid.z + hinge * sin(lid.a), -lid.a), flag = put(lying, slab.translate(-hinge, 0, 0), new T.MeshLambertMaterial({ vertexColors: true }))

  // The rut, and what they had put under the wheels.
  const home = carAt(0), sign = drawn(512, 256, cardboard), tracks = drawn(256, 128, mud)
  flat(spread(5.4, 2.5, ground, home, .03), tracks.map)
  const under = { x: home.x + .25 * cos(home.a), z: home.z + .25 * sin(home.a), a: home.a + 1.63 }
  flat(spread(1.5, .75, ground, under, .045), sign.map, { transparent: false, depthWrite: true })
  // Whatever is somewhere else than in the middle of the town counts as something that can move.
  car.position.set(home.x, base, home.z)
  scene.add(car)
  const right = new T.Vector3(), ahead = new T.Vector3(), up = new T.Vector3(), basis = new T.Matrix4()
  const log = put(scene, trunk(logLength, .15), new T.MeshLambertMaterial({ vertexColors: true }), logHome.x, base, logHome.z)
  const from = new T.Vector3(), to = new T.Vector3(), middle = new T.Vector3(), across = new T.Vector3(1, 0, 0), spin = new T.Quaternion(), axis = new T.Quaternion()
  let language = english, go = 0, time, placed = false, roll = 0
  return (state, now, eye, unrolled = 0) => {
    const dt = min(.1, max(0, now - (time ?? now))), soft = k => placed ? 1 - Math.exp(-dt * k) : 1
    time = now
    if (language !== english) {
      language = english
      secret.redo()
      sign.redo()
    }
    const seen = (p, far) => !eye || hypot(p.x - eye.x, p.z - eye.z) < far
    if (state.loads) showLoads(state.loads, seen)
    bench.visible = flue.visible = rolled.visible = seen(ladder, 170)
    for (let i = 0; i < rungs; i++) {
      const y = top - .1 - unrolled * (top - .1 - low) * i / (rungs - 1)
      steps[i].position.set(0, y - (1 - unrolled) * .05 * (i % 4), (1 - unrolled) * .035 * (i % 3))
    }
    for (const cord of cords) cord.scale.y = .28 + unrolled * (top - low - .28)
    lying.visible = seen(lid, 110)
    flag.rotation.z = -tilt * state.stone

    car.visible = seen(home, 260)
    go += (state.car - go) * soft(10)
    if (car.visible) {
      const at = carAt(go), sunk = max(0, 1 - go), c = cos(at.a), t = sin(at.a), y = (u, w) => ground(at.x + c * u - t * w, at.z + t * u + c * w)
      const rear = (y(-1.32, -.78) + y(-1.32, .78)) / 2 - .15 * sunk, front = (y(1.32, -.78) + y(1.32, .78)) / 2 - .05 * sunk
      ahead.set(c * 2.64, front - rear + .16 * state.sway, t * 2.64).normalize()
      right.set(-t * 1.56, (y(0, .78) - y(0, -.78)) + .05 * sunk, c * 1.56).normalize()
      up.crossVectors(right, ahead).normalize()
      right.crossVectors(ahead, up)
      car.quaternion.setFromRotationMatrix(basis.makeBasis(ahead, up, right))
      car.position.set(at.x + c * state.sway * .5, (rear + front) / 2 + .066, at.z + t * state.sway * .5)
    }

    const { x, z, a, fire } = state.log
    log.visible = seen(state.log, 150)
    if (!log.visible) return void (placed = true)
    const lift = fire ? [.3, .3] : state.lift
    for (const [end, p, i] of [[-1, from, 0], [1, to, 1]]) {
      const X = x + end * cos(a) * logLength / 2, Z = z + end * sin(a) * logLength / 2
      p.set(X, ground(X, Z) + .13 + lift[i], Z)
    }
    ahead.subVectors(to, from).normalize()
    const oldX = log.position.x, oldZ = log.position.z
    log.position.lerp(middle.addVectors(from, to).multiplyScalar(.5), log.position.distanceTo(middle) > 3 ? 1 : soft(16))
    // Bark rolls around the long axis only when both ends are on the ground.
    if (lift[0] + lift[1] < .02) roll += ((log.position.z - oldZ) * cos(a) - (log.position.x - oldX) * sin(a)) / .15
    log.quaternion.copy(axis.slerp(spin.setFromUnitVectors(across, ahead), soft(16)))
    log.rotateX(roll)
    log.material.color.setScalar(fire ? .5 : 1)
    placed = true
  }
}
