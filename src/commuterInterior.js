import * as T from 'three'
import { carPoster, paperAspect, railSheet } from './railDiagram.js'
import { bearing, railPoint, railLocal, datum, deck, express, coaches, doorway, stepRun, stepRise, stepStart } from './stationPlan.js'
import { whiteNight } from './summerNight.js'
import { cabinMaterial, fittings, fixtures, saloonSeats } from './coachFittings.js'

const enamel = 0xeadfca, steel = 0xb9babb, rubber = 0x23242a, blue = 0x263c57

// Printed glass safety dots, narrow vision panels and the metal kick plates.
function slidingLeaf(c) {
  c.fillStyle = '#1c324e'
  c.fillRect(0, 0, 512, 1536)
  const path = new Path2D()
  path.roundRect(66, 126, 380, 743, 47)
  c.strokeStyle = '#0e1620'
  c.lineWidth = 35
  c.stroke(path)
  c.globalCompositeOperation = 'destination-out'
  c.fill(path)
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = '#ffcf21'
  c.beginPath()
  c.ellipse(256, 408, 70, 56, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#101f2c'
  c.fillRect(0, 0, 18, 1536)
  c.fillRect(494, 0, 18, 1536)
  c.fillStyle = '#9c9fa0'
  c.fillRect(18, 1350, 476, 181)
  c.fillStyle = '#c3cdcf'
  c.fillRect(247, 933, 19, 189)
  c.fillStyle = '#f1f3f3'
  c.fillRect(248, 937, 5, 180)
}

function printSheet(c) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (let i = 0; i < coaches.length; i++) {
    const y = i * 112
    c.fillStyle = '#181b21'
    c.fillRect(0, y, 833, 104)
    c.fillStyle = '#e52919'
    c.font = 'bold 80px monospace'
    c.fillText('САНКТ-ПЕТЕРБУРГ', 415, y + 57, 794)
    for (let h = 0; h < 104; h += 6) {
      c.fillStyle = '#10110e99'
      c.fillRect(0, y + h, 833, 1.8)
    }
    c.fillStyle = '#135589'
    c.font = 'bold italic 108px Arial'
    c.fillText('0' + (i + 1), 926, y + 61)
  }
  // No-smoking and exit signs occupy the lower right of this sheet.
  c.lineWidth = 19
  c.strokeStyle = '#bb2e2a'
  c.beginPath()
  c.arc(626, 838, 110, 0, Math.PI * 2)
  c.stroke()
  c.fillStyle = '#242626'
  c.fillRect(546, 865, 136, 23)
  c.fillRect(694, 865, 12, 23)
  c.strokeStyle = '#bb2e2a'
  c.beginPath()
  c.moveTo(550, 759)
  c.lineTo(703, 917)
  c.stroke()
  c.fillStyle = '#ae2d27'
  c.font = 'bold 36px Arial'
  c.fillText('НЕ КУРИТЬ', 626, 983)
  c.font = 'bold 56px Arial'
  c.fillText('ВЫХОД', 896, 764)
}

function coachShell(car, kit, marks, glazing, racks) {
  const { lo, hi, a, b, bays, rows } = car
  const { box, rod, put } = kit
  const m = (a + b) / 2, len = b - a, bay = len / bays
  box(m, -0.112, 0, len, 0.224, 3.1, 0x8c8177)
  for (const side of [-1, 1]) {
    const z = 1.519 * side
    box(m, 0.4, z, len, 0.8, 0.062, enamel)
    box(m, 2.339, z, len, 0.458, 0.062, enamel)
    box(m, 0.062, 1.474 * side, len, 0.124, 0.04, 0x79736b)
    box(m, 0.768, 1.464 * side, len, 0.046, 0.07, 0xc4bcae)
    for (let j = 0; j <= bays; j++) {
      const edge = j === 0 || j === bays
      const strip = bay - 1.51, x = a + bay * j
      box(x + (edge ? (j ? -1 : 1) * strip / 4 : 0), 1.455, z, edge ? strip / 2 : strip, 1.31, 0.062, enamel)
      if (!edge) {
        box(x - 0.105, 1.452, side * 1.486, 0.006, 1.312, 0.004, 0xbbae9c)
        if (j % 3 === 1) {
          const h = 1.736
          marks.face([[x + side * 0.078, h + 0.1, side * 1.484], [x - side * 0.078, h + 0.1, side * 1.484],
            [x - side * 0.078, h - 0.1, side * 1.484], [x + side * 0.078, h - 0.1, side * 1.484]],
            0xffffff, [0.49, 0.325, 0.74, 0.325, 0.74, 0, 0.49, 0])
        }
      }
      if (j === bays) break
      const u = x + 0.5 * bay
      put('seal', u, 1.455, side * 1.554, rubber)
      box(u, 1.677, side * 1.544, 1.417, 0.064, 0.114, rubber)
      box(u, 1.684, side * 1.48, 1.391, 0.018, 0.019, 0x6c7074)
      box(u, 1.733, side * 1.482, 0.332, 0.021, 0.063, rubber)
      glazing.face([[u - 0.71, 0.84, side * 1.553], [u + 0.71, 0.84, side * 1.553],
        [u + 0.71, 2.07, side * 1.553], [u - 0.71, 2.07, side * 1.553]], 0x77b3cb)
      // Perforated luggage rack with bent triangular brackets and coat hooks.
      const edgeZ = side * 0.984
      racks.face([[x, 2.153, z], [x, 2.153, edgeZ], [x + bay, 2.153, edgeZ], [x + bay, 2.153, z]],
        0xfff1db, [0, 0, 0, 1, 4, 1, 4, 0])
      const sx = x + 0.094
      rod([sx, 2.356, side * 1.477], [sx, 2.16, edgeZ], 0.019, blue)
      box(sx, 2.211, side * 1.46, 0.045, 0.31, 0.037, blue)
      box(sx, 2.157, side * 1.23, 0.041, 0.039, 0.508, blue)
      rod([sx, 2.065, side * 1.465], [sx, 2.089, side * 1.381], 0.009, steel)
    }
    rod([a, 2.156, side * 0.983], [b, 2.156, side * 0.983], 0.025, steel)
    rod([a, 2.177, side * 0.983], [b, 2.177, side * 0.983], 0.009, blue)
    for (const row of rows) box(row.u, 0.008, side * 0.95, 0.54, 0.008, 0.75, 0x433f39)
  }
  // Continuous coved ceiling with shallow recesses and double strip lights.
  const l = hi - lo
  box(m, 2.615, 0, l, 0.082, 1.62, 0xe8e2d5)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const angle = t => Math.PI * t / 16
      const y = t => 2.248 + 0.328 * Math.cos(angle(t)), z = t => 0.8 + 0.722 * Math.sin(angle(t))
      const dy = y(i) - y(i + 1), dz = z(i + 1) - z(i)
      box(m, (y(i) + y(i + 1)) / 2 + 0.021, side * (z(i) + z(i + 1)) / 2,
        l, 0.043, Math.hypot(dy, dz) + 0.004, 0xede6d7, side * Math.atan2(dy, dz))
    }
    box(m, 2.541, side * 0.62, l, 0.063, 0.15, 0x99958b)
    put('tube', m, 2.49, side * 0.62, 0xfffff7, l, 1, 1)
    for (let j = 1; j < 7; j++) box(lo + j * l / 7, 2.489, side * 0.62, 0.046, 0.096, 0.118, 0x757879)
    for (let j = 0; j < 6; j++) box(m, 2.571, side * (0.195 + j * 0.022), len, 0.01, 0.009, 0xbab5a9)
  }
  saloonSeats(kit, car)
}

function vestibules(car, kit, marks, posters) {
  const { box, rod } = kit
  const { lo, hi, a, b, number } = car
  for (const [i, door] of car.doors.entries()) {
    const dir = i ? 1 : -1, end = i ? hi : lo, x = i ? b : a
    const cab = i ? car.last : car.first
    const { u, open, low } = door
    const sign = (U, w, y, width, height, left, top, right, bottom) => {
      const pt = (j, k) => [U, y + height * k / 2, w + dir * j * width / 2]
      marks.face([pt(-1, 1), pt(1, 1), pt(1, -1), pt(-1, -1)], 0xffffff,
        [left, 1 - top, right, 1 - top, right, 1 - bottom, left, 1 - bottom])
    }
    for (const side of [-1, 1]) {
      box(x, 1.066, side * 1.052, 0.163, 2.132, 0.94, enamel)
      box(x, 1.066, side * 0.582, 0.18, 2.132, 0.027, blue)
      box(x, 0.052, side * 1.056, 0.171, 0.104, 0.922, 0x6c6964)
    }
    box(x, 2.363, 0, 0.158, 0.472, 3.028, enamel)
    box(x, 2.121, 0, 0.184, 0.062, 1.179, blue)
    sign(x - dir * 0.086, 0, 2.356, 1.35, 0.143, 0, (number - 1) * 112 / 1024, 1, ((number - 1) * 112 + 104) / 1024)
    const poster = carPoster(car, dir), height = 0.9, width = height * paperAspect
    box(x - dir * 0.094, 1.53, poster.w, 0.025, height + 0.04, width + 0.04, blue)
    const corner = (j, k) => [poster.x, 1.53 + k * height / 2, poster.w + dir * j * width / 2]
    posters.face([corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], 0xffffff,
      [0, 1, 1, 1, 1, 0, 0, 0])
    box(x - dir * 0.102, 1.329, -dir * 0.898, 0.062, 0.125, 0.11, 0xfece30)
    box(x - dir * 0.137, 1.329, -dir * 0.898, 0.015, 0.067, 0.063, 0xbd372d)
    if (cab) {
      box(end, 1.299, 0, 0.101, 2.6, 3.121, 0xd4cdc0)
      box(end - dir * 0.067, 1.065, 0, 0.052, 2.13, 0.849, blue)
      box(end - dir * 0.099, 1.383, 0, 0.048, 0.668, 0.466, 0x192a36)
      box(end - dir * 0.118, 0.94, 0.265, 0.06, 0.046, 0.15, steel)
    } else {
      for (const side of [-1, 1]) {
        box(end, 1.28, side * 1.045, 0.093, 2.56, 0.936, 0x918c80)
        box(end + dir * 0.105, 1.1, side * 0.595, 0.21, 2.2, 0.051, rubber)
      }
      box(end, 2.35, 0, 0.094, 0.45, 1.212, 0x918c80)
      box(end + dir * 0.106, 2.138, 0, 0.212, 0.057, 1.19, rubber)
      box(end + dir * 0.105, -0.054, 0, 0.21, 0.108, 1.255, steel)
      for (let k = 1; k <= 4; k++) box(end + dir * k * 0.045, 0.002, 0, 0.01, 0.006, 1.13, rubber)
    }
    const steps = open && low
    const cut = steps ? stepStart + stepRun * 4 - express.w : -1.549
    box(u, -0.105, (1.549 + cut) / 2, 2.32, 0.21, 1.549 - cut, 0x797a76)
    box(u, 0.004, 0, 2.319, 0.008, 1.131, 0x65645f)
    if (steps) {
      for (let j = 0; j < 4; j++) {
        const z = stepStart + j * stepRun - express.w, y = (j - 4) * stepRise
        box(u, y - stepRise / 2, z + stepRun / 2, doorway, stepRise, stepRun, 0x696b69)
        box(u, y + 0.005, z + 0.024, doorway, 0.01, 0.044, 0xeac345)
      }
      for (const k of [-1, 1]) box(u + k * 0.985, -0.464, (cut - 1.55) / 2,
        0.35, 0.928, 1.55 + cut, 0x53575b)
    } else if (open) box(u, -0.038, -1.735, doorway, 0.076, 0.39, steel)
    if (open) box(u, 0.008, cut + 0.034, doorway, 0.015, 0.065, 0xf7d149)
    for (const side of [-1, 1]) {
      box(u, 2.37, side * 1.493, 2.32, 0.348, 0.11, enamel)
      for (const k of [-1, 1]) {
        box(u + k * 0.985, 1.099, side * 1.513, 0.35, 2.198, 0.068, 0xc3bfb5)
        const grip = u + k * 0.756
        rod([grip, steps ? 0.087 : 0.41, side * 1.358], [grip, 1.791, side * 1.358], 0.023, steel)
        for (const y of [steps ? 0.1 : 0.422, 1.783])
          rod([grip, y, side * 1.358], [grip + k * 0.104, y, side * 1.504], 0.019, steel)
        if (side < 0 && open) continue
        box(u + 0.406 * k, 1.096, side * 1.51, 0.795, 2.19, 0.065, 0xa1a292)
        box(u + 0.406 * k, 1.378, side * 1.474, 0.471, 1.023, 0.019, rubber)
        box(u + 0.406 * k, 1.378, side * 1.462, 0.401, 0.945, 0.011, 0x3b5159)
      }
    }
    if (open) marks.face([[u - 0.208, 2.416, -1.433], [u + 0.208, 2.416, -1.433],
      [u + 0.208, 2.271, -1.433], [u - 0.208, 2.271, -1.433]], 0xffffff, [0.75, 0.315, 1, 0.315, 1, 0.202, 0.75, 0.202])
  }
}

export function commuterInterior(scene, surface, Batch) {
  const group = new T.Group()
  const [x, z] = railPoint(0, express.w)
  group.position.set(x, datum + deck, z)
  group.rotation.y = -bearing
  group.name = 'ЭД4М-0384'
  scene.add(group)
  const daylight = { value: 1 }, material = cabinMaterial(daylight)
  const shapes = fittings(), marks = new Batch(), racks = new Batch(), glass = new Batch(), posters = new Batch()
  // Keep the windows dark at map distances without drawing hundreds of seats.
  const distant = new T.Group()
  distant.position.copy(group.position)
  distant.rotation.copy(group.rotation)
  scene.add(distant)
  const shade = new T.MeshLambertMaterial({ color: 0x273849 })
  const saloons = coaches.map(car => {
    const saloon = new T.Group(), kit = fixtures()
    coachShell(car, kit, marks, glass, racks)
    vestibules(car, kit, marks, posters)
    const detail = kit.finish(saloon, shapes, material)
    group.add(saloon)
    const shell = new T.Mesh(shapes.box, shade)
    shell.position.set((car.lo + car.hi) / 2, 1.12, 0)
    shell.scale.set(car.hi - car.lo, 2.47, 2.956)
    distant.add(shell)
    return { saloon, shell, detail }
  })
  function print(batch, map, options) {
    const mesh = batch.finish(group)
    mesh.material.dispose()
    mesh.material = new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true, ...options })
    mesh.material.userData.cabin = true
  }
  print(marks, surface(1024, 1024, printSheet), { alphaTest: 0.5 })
  print(posters, railSheet(surface))
  print(glass, null, { transparent: true, opacity: 0.128, depthWrite: false })
  print(racks, surface(256, 256, c => {
    c.fillStyle = '#f7f7ef'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#767670'
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        c.beginPath()
        c.arc(i * 16 + 5 + (j % 2) * 6, j * 16 + 8, 3.9, 0, Math.PI * 2)
        c.fill()
      }
  }))
  const mat = new T.MeshBasicMaterial({ map: surface(512, 1536, slidingLeaf), alphaTest: 0.4, side: T.DoubleSide })
  mat.userData.cabin = true
  const doors = new T.InstancedMesh(new T.PlaneGeometry(0.582, 2.1).rotateY(Math.PI / 2), mat, coaches.length * 4)
  group.add(doors)
  const matrix = new T.Matrix4()
  const openings = new Float64Array(coaches.length * 2).fill(-1)
  // Fully open before reaching the threshold, close again behind the player.
  // Distance drives the leaves so a quick turn or a shared walk link is seamless.
  return (camera, state, lens) => {
    const [u, w] = railLocal(camera.x, camera.z)
    group.visible = false
    // Keep the whole carriage detailed if even its near end is close,
    // accounting for zoom and drawing-buffer resolution.
    const range = 13 * lens
    const across = Math.max(0, Math.abs(w - express.w) - 1.7)
    for (let i = 0; i < saloons.length; i++) {
      const { saloon, shell, detail } = saloons[i]
      const car = coaches[i]
      saloon.visible = Math.abs(u - (car.a + car.b) / 2) < 116 && Math.abs(w) < 87 && camera.y < 60
      shell.visible = !saloon.visible
      if (saloon.visible) {
        group.visible = true
        const along = Math.max(0, car.lo - u, u - car.hi)
        detail(along * along + across * across > range * range)
      }
    }
    if (!group.visible) return
    daylight.value = whiteNight(state) ? 0.28 : state.timeOfDay === 'night' ? 0.06 : state.timeOfDay === 'daytime' ? 1 : 0.52
    let changed = false
    for (let i = 0; i < coaches.length; i++) {
      const car = coaches[i]
      for (let j = 0; j < 2; j++) {
        const at = j ? car.b : car.a, pair = i * 2 + j
        const dist = Math.hypot(u - at, w - express.w, (camera.y - datum - deck - 1.65) * 0.5)
        const t = T.MathUtils.smoothstep(dist, 1.27, 3.68)
        if (openings[pair] === t) continue
        openings[pair] = t
        changed = true
        let index = pair * 2
        for (const side of [-1, 1])
          doors.setMatrixAt(index++, matrix.makeTranslation(at, 1.05, side * (0.887 - t * 0.596)))
      }
    }
    if (changed) doors.instanceMatrix.needsUpdate = true
  }
}
