import * as T from 'three'
import { furniture, screen } from './flatPlan.js'

// Two rows of sleeves, including home recordings, with tapes laid across
// the ends. The lettering and equipment share one locally drawn texture.
const tapes = [
  'Незнайка на Луне', 'Долина папоротников', 'Aladdin', 'Черепашки-ниндзя',
  '', 'Сейлормун', 'Русалочка 2', 'Красавица и Чудовище', 'Земля до начала времён',
  'Анаконда', 'Вулкан', 'Вид на жительство', 'Мистер Магу', 'Аэроплан!',
  'Королева слонов', 'Матч-реванш', 'Все собаки попадают в рай 2', 'Прогулки с динозаврами',
  'Спаун', 'Русалочка', 'Путешествия Гулливера', 'Пиноккио', 'В августе 44-го',
  'Обыкновенное чудо', 'Я люблю неприятности', 'Подземный мир', 'Весна на Заречной улице',
  'Принцесса Лебедь', 'Молодость', 'Успеть до полуночи', 'Тайна третьей планеты',
  'Необыкновенный мир', 'Вуди-спортсмен', 'Волга Волга',
]
const cases = [
  '#152555', '#ebc536', '#272447', '#f0a541', '#18181c', '#7c6194', '#007da2',
  '#ddd9cb', '#40224a', '#252734', '#701d25', '#f7ebd6', '#ddd2b8', '#e7e6da',
  '#c49876', '#79b2dc', '#2371b3', '#545055', '#201e27', '#283e86',
]
const uv = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024]
function artwork(surface) {
  return surface(1024, 1024, g => {
    function fill(x, y, w, h, color) {
      g.fillStyle = color
      g.fillRect(x, y, w, h)
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    tapes.forEach((name, i) => {
      const k = i % cases.length
      g.save()
      g.translate(i % 20 * 50, Math.floor(i / 20) * 256)
      fill(0, 0, 50, 256, cases[k])
      if (name) {
        const ink = [1, 3, 7, 11, 12, 13, 14, 15].includes(k) ? '#8d2132' : i % 2 ? '#fff6e2' : '#ffc353'
        fill(6, 8, 38, 39, ink)
        fill(8, 10, 34, 35, i % 3 ? '#27354c' : '#bb4f2c')
        g.fillStyle = '#f3db9a'
        g.font = 'bold 22px Georgia'
        g.fillText(i % 2 ? '★' : '◆', 25, 28)
        g.fillStyle = ink
        g.font = '900 14px Arial'
        g.fillText(i === 7 ? 'RAKS' : 'VHS', 25, 233)
        g.translate(26, 135)
        g.rotate(-Math.PI / 2)
        g.font = i === 7 ? 'italic 20px cursive' : i % 3 ? '900 23px Arial' : 'bold italic 25px Georgia'
        g.fillText(i % 3 && i !== 7 ? name.toUpperCase() : name, 0, 0, 163)
      }
      g.restore()
    })

    // Tinted, curved CRT glass with a soft reflection of the study window.
    fill(0, 512, 660, 512, '#11151a')
    const glass = g.createRadialGradient(345, 730, 32, 320, 750, 378)
    glass.addColorStop(0, '#454f55')
    glass.addColorStop(0.85, '#23282f')
    glass.addColorStop(1, '#11141b')
    g.beginPath()
    g.roundRect(13, 526, 614, 460, 45)
    g.fillStyle = glass
    g.fill()
    g.save()
    g.clip()
    g.transform(1, -0.07, -0.13, 1, 40, 5)
    for (const x of [124, 218]) fill(x, 520, 89, 151, '#bed6e015')
    g.restore()
    fill(668, 520, 78, 490, '#323337')
    for (let y = 522; y < 1009; y += 7)
      for (let x = 670; x < 746; x += 7) fill(x, y, 4, 4, '#111215')

    fill(762, 520, 260, 146, '#29282a')
    g.fillStyle = '#cfc1ac'
    g.font = 'bold 14px Arial'
    g.fillText('◀◀ REW          PLAY ▶', 892, 542)
    g.font = 'bold 24px Arial'
    g.fillStyle = '#c2e2e0'
    g.fillText('◈ DIAMOND ᴴᴱᴬᴰ', 892, 592)
    g.font = 'bold 15px Arial'
    g.fillStyle = '#ead4a1'
    g.fillText('PAL / MESECAM  ·  NTSC', 892, 619)
    g.fillText('VHS     SVR-35D', 892, 641)
    fill(760, 700, 260, 100, '#111718')
    g.fillStyle = '#83ebc4'
    g.font = 'bold 52px monospace'
    g.fillText('0:00:00', 890, 749)
    // Cabinet nameplate, flower still life and a small floral transfer.
    fill(762, 802, 256, 52, '#232327')
    g.font = 'bold 38px Georgia'
    g.fillStyle = '#eee9e2'
    g.fillText('SONY', 890, 829)
    function dab(x, y, w, h, angle, color) {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
      g.fill()
    }
    fill(760, 861, 123, 161, '#a59c74')
    fill(760, 970, 123, 52, '#736146')
    dab(829, 993, 55, 17, 0.11, '#dccda4')
    dab(811, 965, 20, 25, 0, '#853e17')
    dab(818, 964, 14, 22, 0.2, '#583216')
    dab(812, 946, 22, 6, 0, '#392316')
    for (let i = 0; i < 95; i++) {
      const angle = i * 2.4, r = 48 * Math.sqrt(i / 95)
      const u = 817 + r * Math.sin(angle), v = 906 + 0.74 * r * Math.cos(angle)
      dab(u, v, 4, 11, angle, i % 2 ? '#4f6635' : '#334a31')
      if (i % 3) dab(u, v, 6, 5, angle, ['#e6c991', '#f5e2af', '#46558a', '#af4834'][i % 4])
    }
    fill(892, 861, 130, 160, '#fffbec')
    for (let i = 0; i < 4; i++) {
      const u = 914 + i % 2 * 58, v = 888 + i * 34
      for (let j = 0; j < 7; j++) {
        const a = j * 0.9
        dab(u + 14 * Math.cos(a), v + 14 * Math.sin(a), 11, 5, a, '#39212c')
      }
      dab(950, v, 19, 6, i % 2 ? 0.68 : -0.68, '#482633')
    }
  })
}

const walnut = 0x522c21, black = 0x1d1b20, cream = 0xf1e6d5
const half = Math.PI / 2

function cabinetTop({ box, rod, cylinder, oval, label }, map, x, y, d) {
  // Potted branches in a patterned ceramic planter.
  cylinder(x, y + 0.01, d, 0.113, 0.018, cream)
  cylinder(x, y + 0.099, d, 0.092, 0.161, cream)
  cylinder(x, y + 0.181, d, 0.084, 0.008, walnut)
  for (let i = -2; i <= 2; i++) {
    const a = i * Math.PI / 5
    label(map, x + 0.09 * Math.sin(a), y + 0.1, d - 0.09 * Math.cos(a), 0.055, 0.153,
      Math.sin(a), -Math.cos(a), uv(896, 866, 122, 150))
  }
  for (let i = 0; i < 13; i++) {
    const dx = Math.cos(2.4 * i) * 0.27, dd = Math.sin(2.4 * i) * 0.138
    const dy = 0.37 + 0.27 * Math.sin(i * 7) ** 2
    rod(x + dx * 0.13, y + 0.18, d + dd * 0.13, dx, dy, dd, 0.002, 0x55562d)
    for (let k = 0; k < 6; k++) {
      const t = 1 - k * 0.049, sign = k % 2 ? 1 : -1
      oval(x + dx * (t + 0.13) + sign * 0.023, y + 0.18 + dy * t, d + dd * (t + 0.13),
        0.035, 0.011, 0.018, k % 3 ? 0x35592c : 0x697c39, i, sign * 0.6)
    }
  }
  const rabbit = x - 0.35
  oval(rabbit, y + 0.073, d, 0.052, 0.079, 0.046, 0xa5a9ad)
  oval(rabbit, y + 0.162, d, 0.051, 0.046, 0.049, 0xa5a9ad)
  oval(rabbit, y + 0.155, d - 0.048, 0.016, 0.009, 0.008, black)
  for (const s of [-1, 1]) {
    oval(rabbit + s * 0.022, y + 0.227, d, 0.014, 0.042, 0.013, cream, 0, -s * 0.25)
    oval(rabbit + s * 0.017, y + 0.177, d - 0.044, 0.006, 0.007, 0.005, black)
    oval(rabbit + s * 0.028, y + 0.021, d - 0.022, 0.025, 0.018, 0.038, cream)
    box(x - 0.186, y + 0.012, d + s * 0.035, 0.159, 0.022, 0.044, black, s * 0.09)
  }
  cylinder(x + 0.233, y + 0.013, d - 0.07, 0.091, 0.021, cream)
  for (let k = 0; k < 8; k++)
    box(x + 0.233 + 0.052 * Math.cos(k), y + 0.035 + k * 0.002, d - 0.07 + 0.049 * Math.sin(k),
      0.043, 0.024, 0.02, [0xb71639, 0x259dd6, cream][k % 3], k)
}

function studyCorner({ box, rod, cylinder, label, face, top }, map) {
  const [l, a, r, b] = furniture.sideTable
  const x = (l + r) / 2, d = (a + b) / 2
  for (const u of [l + 0.032, r - 0.032])
    for (const v of [a + 0.032, b - 0.032]) box(u, 0.303, v, 0.023, 0.606, 0.023, black)
  box(x, 0.618, d, r - l, 0.03, b - a, cream)
  box(r - 0.021, 0.858, d + 0.04, 0.027, 0.451, 0.356, walnut)
  label(map, r - 0.037, 0.858, d + 0.04, 0.323, 0.417, -1, 0, uv(763, 864, 117, 155))
  for (let i = 0; i < 2; i++) {
    const u = x - 0.108 + i * 0.104
    cylinder(u, 0.655, d - 0.067, 0.039, 0.044, black)
    rod(u, 0.662, d - 0.055, 0.08, 0, -0.109, 0.012, black)
    cylinder(u + 0.08, 0.656, d - 0.164, 0.033, 0.044, black)
    rod(u + 0.08, 0.638, d - 0.164, -0.061, 0, -0.082, 0.003, black)
    rod(u + 0.019, 0.638, d - 0.246, -0.051, 0, 0, 0.003, black)
  }
  const cloth = 0x989192
  box(l + 0.097, 0.64, b - 0.13, 0.217, 0.015, 0.182, cloth)
  box(l - 0.005, 0.559, b - 0.13, 0.013, 0.151, 0.182, cloth)
  for (const offset of [0.072, 0.083, 0.182]) {
    box(l + 0.097, 0.649, b - offset, 0.217, 0.003, 0.004, cream)
    box(l - 0.013, 0.566, b - offset, 0.003, 0.164, 0.004, cream)
  }
  const [start, front, end, back] = furniture.laptop
  const seat = (start + end) / 2, mid = (front + back) / 2
  for (const u of [start + 0.024, end - 0.024])
    for (const v of [front + 0.026, back - 0.026]) box(u, 0.216, v, 0.024, 0.433, 0.024, walnut)
  box(seat, 0.443, mid, end - start, 0.042, back - front, 0xa1673b)
  box(seat, 0.606, back - 0.02, end - start, 0.289, 0.031, walnut)
  box(seat, 0.473, mid - 0.042, 0.295, 0.02, 0.21, black)
  box(seat, 0.572, mid + 0.065, 0.295, 0.198, 0.017, black)
  face('painting', seat, 0.572, mid + 0.054, 0.27, 0.173, 0, -1, 0xc0efff)
  for (let i = 0; i < 5; i++) box(seat, 0.485, mid + 0.026 - i * 0.022, 0.26, 0.004, 0.016, 0x434450)
  box(seat, 0.486, mid - 0.104, 0.069, 0.004, 0.051, 0x434450)
  box(seat, 1.03, -0.687, 0.08, 0.076, 0.024, cream)
  cylinder(seat, 1.03, -0.715, 0.022, 0.049, black, half)
  rod(seat, 1.03, -0.737, -0.14, -0.21, -0.008, 0.004, black)
  rod(seat - 0.14, 0.82, -0.745, 0, -0.349, -0.125, 0.004, black)
  top('rug', 4.992, 0.014, -2.046, 1.747, 1.764, 0xe58c7a)
}

function remotes(kit, x, y, d) {
  // Lay the remotes crosswise, just in front of the cartoon tapes.
  for (const layer of [0, 1]) {
    const a = half + (layer ? 0.1 : -0.08)
    const level = y + layer * 0.027
    const key = (u, v, w, l, color) =>
      kit.box(x + u * Math.cos(a) - v * Math.sin(a), level + 0.024,
        d + layer * 0.01 + u * Math.sin(a) + v * Math.cos(a), w, 0.006, l, color, a)
    kit.box(x, level + 0.011, d + layer * 0.01, 0.056, 0.022, 0.151, layer ? 0xccc3ac : 0x22212a, a)
    key(-0.016, 0.062, 0.012, 0.011, 0xbe2e2b)
    for (let i = 0; i < 4; i++)
      key(i * 0.013 - 0.0195, -0.024, 0.009, 0.009, [0xe53d30, 0x65ba63, 0xf3c447, 0x4095c6][i])
    for (let i = -1; i <= 1; i++) {
      for (let j = 0; j < 4; j++) key(i * 0.016, 0.045 - j * 0.015, 0.012, 0.01, 0x33374a)
      key(i * 0.016, -0.059, 0.012, 0.027, 0x272635)
    }
  }
}


export function tvCabinet(kit, surface) {
  const { box, label, panel, top, cylinder, oval } = kit
  const { x, y, width, height } = screen
  const d = screen.d + 0.005
  const [l, front, r, back] = furniture.tvStand
  const middle = (front + back) / 2
  const map = artwork(surface)
  const print = (u, v, depth, w, h, rect) => label(map, u, v, depth, w, h, 0, -1, rect)
  studyCorner(kit, map)
  cabinetTop(kit, map, x + 0.034, 1.252, middle)

  // The upper cabinet is open to the wall. Its two side towers are shallower
  // than the bowed shelves under the set.
  box(x, 0.028, middle, 0.906, 0.055, 0.421, walnut)
  box(x, 0.366, back - 0.011, r - l - 0.028, 0.612, 0.022, 0x311c16)
  for (const h of [0.071, 0.695, 1.25]) {
    box(x, h - 0.012, middle + 0.035, r - l, 0.024, back - front - 0.061, walnut)
    for (const s of [-1, 1])
      box(x + s * 0.217, h - 0.013, front + 0.04, 0.446, 0.022, 0.087, walnut, s * 0.156)
    top('cherry', x, h + 0.0015, middle + 0.033, r - l - 0.004, back - front - 0.068, 0xb99882)
  }
  for (const side of [-1, 1]) {
    const u = x + side * 0.368
    for (const offset of [0.27, 0.456]) {
      box(x + side * offset, 0.372, middle + 0.037, 0.022, 0.602, 0.41, walnut)
      box(x + side * offset, 0.961, middle + 0.075, 0.024, 0.531, 0.329, walnut)
    }
    for (const h of [0.244, 0.434, 0.953])
      box(u, h, middle + 0.075, 0.175, 0.019, 0.326, walnut)
    for (let i = 0; i < 5; i++) {
      const h = 0.17 + Math.sin(i * 7) ** 2 * 0.066
      const color = [0x812830, cream, 0x171820, 0x43566e, 0xccad84][i]
      box(u - 0.063 + 0.031 * i, 0.697 + h / 2, middle + 0.036, 0.029, h, 0.188, color)
      if (side < 0) box(u - 0.063 + 0.031 * i, 0.963 + h / 2, middle + 0.033, 0.029, h, 0.18, color)
      for (const level of [0.072, 0.254])
        box(u, level + 0.015 + 0.03 * i, middle + 0.009, 0.15, 0.029, 0.214, side > 0 ? black : color)
    }
  }
  oval(x + 0.363, 1.022, middle, 0.067, 0.061, 0.052, 0x763c32)
  oval(x + 0.363, 1.098, middle, 0.051, 0.056, 0.049, 0xbb7454)
  for (const v of [0.345, 0.381]) oval(x + v, 1.105, middle - 0.044, 0.007, 0.009, 0.006, black)
  for (const h of [0.276, 0.499]) box(x, h, middle + 0.01, 0.519, 0.019, 0.392, walnut)
  for (let i = 0; i < tapes.length; i++) {
    const sleeve = uv(i % 20 * 50 + 3, Math.floor(i / 20) * 256 + 4, 44, 248)
    const color = cases[i % cases.length]
    if (i < 32) {
      const left = i < 9, count = left ? i : (i - 9) % 12
      const u = left ? l + 0.037 + count * 0.0175 : x + 0.228 - count * 0.03
      const face = front + (left ? 0.114 : 0.065) + 0.014 * Math.sin(i * 1.92)
      const h = 0.183 + Math.cos(i * 1.7) * 0.008, w = left ? 0.017 : 0.029
      const v = (left ? 0.444 : i < 21 ? 0.286 : 0.072) + h / 2
      box(u, v, face + 0.062, w, h, 0.124, color)
      print(u, v, face - 0.0015, w - 0.001, h - 0.002, sleeve)
    } else {
      const u = x - 0.186, v = i === 32 ? 0.286 : 0.072
      for (let j = 0; j < 4; j++)
        box(u, v + 0.016 + j * 0.032, front + 0.147, 0.125, 0.032, 0.197,
          [0x23603c, 0x23232a, color, 0xaba392][j])
      const a = u - 0.061, b = u + 0.061
      panel(map, [[b, v + 0.065, front + 0.047], [b, v + 0.095, front + 0.047],
        [a, v + 0.095, front + 0.047], [a, v + 0.065, front + 0.047]], sleeve)
    }
  }
  box(l + 0.104, 0.433, front + 0.057, 0.174, 0.021, 0.094, walnut)
  remotes(kit, l + 0.104, 0.445, front + 0.057)
  for (let i = 0; i < 6; i++)
    box(x + 0.363, 0.461 + 0.033 * i, middle + 0.012, 0.146, 0.031, 0.212, i === 2 ? 0x771c28 : black)
  const glass = new T.MeshBasicMaterial({ color: 0x75635e, transparent: true, opacity: 0.2, depthWrite: false })
  for (const side of [-1, 1]) {
    label(glass, x + side * 0.129, 0.279, front + 0.026, 0.255, 0.411, 0, -1)
    cylinder(x + side * 0.028, 0.368, front + 0.012, 0.013, 0.028, 0xd9a16a, half)
  }

  // Tape slot, transport keys and vacuum fluorescent counter on the SVR-35D.
  box(x, 0.565, d + 0.166, 0.462, 0.112, 0.332, 0x29282a)
  box(x - 0.057, 0.589, d - 0.003, 0.227, 0.042, 0.009, 0x101014)
  box(x - 0.057, 0.59, d - 0.009, 0.219, 0.031, 0.005, 0x343339)
  print(x - 0.057, 0.538, d - 0.002, 0.094, 0.037, uv(764, 704, 252, 92))
  print(x + 0.141, 0.563, d - 0.002, 0.164, 0.092, uv(765, 523, 254, 140))
  for (const u of [-0.198, 0.11, 0.178]) box(x + u, 0.586, d - 0.006, 0.043, 0.01, 0.012, 0x141418)

  // A deep, tapered CRT case with a recessed tube and lower speaker grille.
  box(x, 0.715, middle, 0.398, 0.036, 0.321, black)
  box(x, y - 0.014, d + 0.231, 0.405, 0.337, 0.296, 0x26262a)
  box(x, y - 0.014, d + 0.057, 0.496, 0.402, 0.109, 0x313136)
  box(x, y, d + 0.001, width + 0.018, height + 0.018, 0.009, 0x161618)
  print(x, y, screen.d, width, height, uv(10, 523, 620, 466))
  print(x, y - 0.18, d, 0.056, 0.012, uv(766, 805, 248, 46))
  for (const side of [-1, 1])
    print(x + side * 0.232, y, d, 0.016, 0.306, uv(672, 525, 31, 478))
  box(x, y - 0.203, d - 0.001, 0.288, 0.014, 0.011, black)
  for (let i = 0; i < 5; i++) box(x - 0.112 + i * 0.022, y - 0.203, d - 0.008, 0.017, 0.006, 0.006, 0x404046)
  cylinder(x + 0.168, y - 0.198, d - 0.003, 0.004, 0.009, 0xff4126, half)
}
