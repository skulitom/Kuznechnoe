import { club, planCoordinates, opening } from './plazas.js'
import { walks } from './retailPlan.js'
import { cushion, zebras } from './roadSigns.js'
import { hasKerb } from './yubileynayaPlan.js'
import * as T from 'three'
import { railPoint, datum, deck, bearing, nameBoards, yardFrames } from './stationPlan.js'
import { paving } from './paving.js'
import { roadIndex } from './roads.js'
import { onTrim } from './spatialBatches.js'

// Approximate details on the four town streets. Distances follow each
// centreline in metres. Signed lateral offsets put inlets by the kerbs.
const ironwork = new Map([
  ['Юбилейная улица', [
    [75, 1.48], [81, 2.58, true], [116, -2.58, true], [146, -1.22],
    [190, 1.13], [246, -2.58, true], [266, -1.43], [319, 2.58, true],
    [341, 1.28], [373, -2.58, true], [404, -1.7], [449, 1.03], [488, 2.58, true],
  ]],
  ['Пионерская улица', [[27, 1.61], [92, -1.56], [146, .87], [181, -2.98, true], [186, -1.46], [235, 2.98, true]]],
  ['улица Гагарина', [[26, 1.43], [66, -1.27], [150, 1.62], [196, -1.25], [255, 1.16]]],
  ['Молодёжная улица', [[57, -1.64], [72, -2.52, true], [104, 1.42], [156, 1.26], [204, -1.74]]],
])

export function streetCovers(roads, lookup) {
  const covers = []
  for (const [line, width, dirt, name] of roads) {
    const layout = ironwork.get(name)
    if (!layout || dirt) continue
    let distance = 0
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1]
      const dx = line[i][0] - x, dz = line[i][1] - z
      const length = Math.hypot(dx, dz)
      for (const [at, side, drain = false] of layout) {
        const s = at - distance
        if (s < .6 || s > length - .6 || Math.abs(side) + (drain ? .22 : .47) > width / 2) continue
        const X = x + (dx * s - dz * side) / length
        const Z = z + (dz * s + dx * side) / length
        if (!lookup.blocked(X, Z, line, 1.1)) covers.push({ x: X, z: Z, angle: Math.atan2(dz, dx), drain })
      }
      distance += length
    }
  }
  return covers
}

function ironAtlas(c) {
  // Raised ribs catch a lighter edge above a recessed, darker casting.
  c.translate(128, 128)
  function disc(r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.fill()
  }
  for (const [r, tint] of [[116,'#564d44'], [110,'#1f201d'], [105,'#867767'], [99,'#36312d'],
    [95,'#191918'], [90,'#8b8172'], [87,'#45403b']]) disc(r, tint)
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16)
    c.fillStyle = '#252220'
    c.fillRect(25, -3, 59, 8)
    c.fillStyle = '#857d70'
    c.fillRect(25, -3, 59, 4)
  }
  for (const r of [26, 44, 62, 81]) {
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.strokeStyle = '#312c27'
    c.lineWidth = 7
    c.stroke()
    c.strokeStyle = '#938675'
    c.lineWidth = 3
    c.stroke()
  }
  for (const side of [-1, 1]) {
    c.fillStyle = '#18181a'
    c.fillRect(side * 70 - 5, -9, 10, 18)
  }
  c.translate(256, 0)
  for (const [r, tint] of [[121,'#514a40'], [115,'#171614'], [109,'#807466'], [103,'#262521']]) {
    c.fillStyle = tint
    c.fillRect(-r, -r, r * 2, r * 2)
  }
  for (let i = -95; i <= 95; i += 19) {
    c.fillStyle = '#716a61'
    c.fillRect(i - 5, -98, 8, 196)
    c.fillStyle = '#a59984'
    c.fillRect(i - 5, -98, 2, 196)
  }
  c.fillStyle = '#625c54'
  c.fillRect(-100, -6, 200, 12)
}

// The lower half of the castings sheet holds four depths of wear
// across a zebra. The two tracks of each lane cut into the paint first.
function streetAtlas(c) {
  c.save()
  ironAtlas(c)
  c.restore()
  let seed = 1859
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 4; i++) {
    const y = 256 + i * 64
    c.fillStyle = '#e1dfd5'
    c.fillRect(2, y + 3, 508, 58)
    for (let k = 0; k < 1800; k++) {
      const x = rand() * 512, v = rand() * 56 + 4
      const wheel = Math.abs(Math.abs(i * .81 + (v - 32) * .39 / 56 - 1.44) - .79)
      const rub = Math.max(0, 1 - wheel / .38)
      if (rand() < .035 + .23 * rub) c.clearRect(x, y + v, 1 + 7 * rand(), 1 + 2 * rand())
      else {
        c.fillStyle = rand() < rub ? '#49463e55' : '#756d601f'
        c.fillRect(x, y + v, 2 + rand() * 13, 1.7)
      }
    }
    for (let x = 0; x < 512; x += 4) {
      c.clearRect(x, y + 3, 4, rand() * 3)
      c.clearRect(x, y + 58 + rand() * 3, 4, 3)
    }
  }
}

export function streetStripes(batch, frame, H) {
  const white = new T.Color(0xffffff)
  for (const [x, z, , angle] of zebras) {
    const { local } = frame(x, 0, z, angle)
    for (let j = -3; j <= 3; j++) {
      const bar = [[-1,-1], [-1,1], [1,1], [1,-1]].map(([u, v]) => {
        const p = local(u * 1.8, 0, j * .81 + v * .195)
        const across = j < 0 ? -v : v
        return [p.x, p.z, .5 + .497 * (j < 0 ? -u : u), (224 - 64 * Math.abs(j) - 29 * across) / 512]
      })
      paving(batch, bar, .112, white, H)
    }
  }
}

function streetIron({ scene, roads, roadLookup, H, Batch, surface, assets, season, frame }) {
  const batch = new Batch()
  for (const { x, z, angle, drain } of streetCovers(roads, roadLookup)) {
    const a = Math.cos(angle), b = Math.sin(angle)
    const points = [[-1,-1], [-1,1], [1,1], [1,-1]].map(([u, v]) => {
      const i = u * (drain ? .34 : .47), j = v * (drain ? .22 : .47)
      return [x + a*i - b*j, z + b*i + a*j, (drain ? .75 : .25) + .249*u, .75 + .249*v]
    })
    paving(batch, points, .099, new T.Color(0xffffff), H)
  }
  streetStripes(batch, frame, H)
  const mesh = batch.finish(scene, surface(512, 512, streetAtlas), { alphaTest: .5 })
  mesh.material.userData.pavement = true
  mesh.material.onBeforeCompile = s => {
    s.uniforms.season = season
    s.uniforms.aggregate = { value: assets.rocky_gravel }
    s.fragmentShader = 'uniform vec3 season; uniform sampler2D aggregate;\n' +
      s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        bool paint = vMapUv.y < .5;
        vec2 p = vMapUv * 2. - vec2(0., 1.);
        float patina = texture2D(aggregate, p * 2.3).g;
        diffuseColor.rgb *= paint ? .77 + .62 * patina : .65 + 1.58 * patina;
        // Snow catches in recesses and wears off the raised ribs first.
        float crust = patina + .65 * texture2D(aggregate, p * .45).g - .48 * diffuseColor.g;
        float cover = .13 + .84 * smoothstep(.29,.54,crust);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.82,.87), season.z * (paint ? .87 : cover));
      `)
  }
}

// The July 2013 boards have a cream enamel panel suspended in an open
// frame. Keep both sides legible with outward faces and one lit atlas for
// the nameboards and the smaller warnings at right angles to them.
function boardPaint(c) {
  c.fillStyle = '#edead9'
  c.fillRect(0, 0, 1024, 208)
  const name = 'КУЗНЕЧНОЕ'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 239px Arial'
  for (let i = 0; i < name.length; i++) {
    const x = 72 + i * 110
    c.fillStyle = '#a59f8b'
    c.fillText(name[i], x + 2, 114, 86)
    c.fillStyle = '#353638'
    c.fillText(name[i], x, 111, 86)
  }
  for (const x of [10, 1014, 180, 401, 622, 842]) {
    for (const y of x === 10 || x === 1014 ? [100] : [8, 194]) {
      c.fillStyle = '#ad9373'
      c.fillRect(x - 3, y, 6, 9)
      c.fillStyle = '#5d584e'
      c.fillRect(x - 3, y, 6, 5)
    }
  }
  c.save()
  c.translate(4, 214)
  c.scale(.61, .61)
  c.textBaseline = 'alphabetic'
  c.fillStyle = '#1b5085'
  c.fillRect(0, 0, 384, 476)
  c.fillStyle = '#b4dce4'
  c.fillRect(9, 9, 366, 327)
  c.textAlign = 'center'
  c.font = 'bold 34px Arial'
  c.fillStyle = '#193a54'
  c.fillText('НЕ СТОЙТЕ', 192, 56)
  c.fillText('У КРАЯ', 192, 95)
  c.fillText('ПЛАТФОРМЫ', 192, 133)
  c.fillStyle = '#294461'
  c.fillRect(134, 164, 126, 121)
  c.fillRect(39, 293, 308, 14)
  c.fillStyle = '#e36649'
  c.fillRect(134, 239, 126, 33)
  c.fillStyle = '#f2f0d1'
  for (const x of [144, 204]) c.fillRect(x, 178, 46, 44)
  c.fillStyle = 'white'
  c.fillText('ОПАСНО ДЛЯ', 192, 394)
  c.fillText('ЖИЗНИ!', 192, 440)
  c.restore()
}

export function stationBoards({ Batch, frame, rod, scene, surface, tops }) {
  const faces = new Batch()
  // The first two corners follow the bottom edge seen by the passenger.
  function panel(bottomLeft, bottomRight, height, u, v, w, h) {
    const up = new T.Vector3(0, height, 0)
    const l = u / 1024, r = (u + w) / 1024, top = 1 - v / 512, bottom = 1 - (v + h) / 512
    faces.face(
      [bottomLeft, bottomRight, bottomRight.clone().add(up), bottomLeft.clone().add(up)],
      0xffffff, [l, bottom, r, bottom, r, top, l, top],
    )
  }
  for (const u of nameBoards) {
    const [x, z] = railPoint(u, -2.45)
    const { box, local } = frame(x, datum + deck, z, bearing)
    const white = 0xeee9d6, centre = 2.6
    for (const side of [-1, 1]) {
      const post = side * 1.17
      rod(local(post, -0.17, 0), local(post, centre - .43, 0), .05, white)
      rod(local(post, .17, 0), local(post, .235, 0), .053, 0x983f32)
      box(0, centre + side * .456, 0, 3.69, .047, .094, white)
      box(1.812 * side, centre, 0, .066, .885, .094, white)
      panel(local(-1.783 * side, centre - .368, side * .031),
        local(1.783 * side, centre - .368, side * .031), .736, 2, 3, 1020, 198)
    }
    // Thin spacers leave daylight above and below the lettering.
    for (let i = 1; i < 9; i++) box((i - 4.5) * .386, centre, 0, .055, .88, .05, white)
    tops.face([
      local(-1.85, centre + .485, -.076), local(-1.85, centre + .485, .076),
      local(1.85, centre + .485, .076), local(1.85, centre + .485, -.076),
    ], white)
    const shift = u < 20 ? 4.64 : -13
    rod(local(shift, 0, 0), local(shift, 2.25, 0), .028, 0x78736c)
    for (const d of [-1, 1]) {
      panel(local(shift + d * .032, 1.624, d * .26),
        local(shift + d * .032, 1.624, -d * .26), .655, 5, 215, 232, 288)
    }
  }
  const atlas = surface(1024, 512, boardPaint)
  atlas.wrapS = atlas.wrapT = T.ClampToEdgeWrapping
  const boards = faces.finish(scene, atlas, { side: T.FrontSide, ...onTrim }, true)
  boards.material.userData.streetObjects = true
}

// Small street-level details visible around Yubileynaya and Novostroyek.
export function streetDetails(context) {
  const { H, frame, rod, cable, roads, roadLookup, solid } = context
  streetIron(context)
  stationBoards(context)
  const [main, width] = roads.find(([, , , name]) => name === 'Юбилейная улица')
  // The kerb stops where the rounded corner of a side road begins, and right beside a walk.
  const shared = new Set(main.map(String)), corners = roadIndex(roads.filter(([line, wide]) => line !== main && wide >= 3.4 && line.some(p => shared.has(String(p)))))
  // Individual kerbstones follow the grade at BOTH ends, including the
  // long descent from the square. Keep the gaps at every intersecting path.
  const kerb = (x, z, angle, offset, len) => {
    const { local } = frame(x, 0, z, angle)
    const count = Math.ceil(len / 1.2)
    for (const side of [-1, 1]) {
      const at = (u) => local(u, 0, offset * side)
      const edge = (u) => {
        const p = at(u),
          top = H(p.x, p.z) + 0.203
        return [
          [-0.12, -0.31],
          [-0.12, -0.025],
          [-0.095, 0],
          [0.108, 0],
          [0.108, -0.31],
        ].map(([d, h]) => local(u, top + h, (offset + d) * side))
      }
      for (let j = 0; j < count; j++) {
        const p = at(((j + 0.5) * len) / count)
        if ((side === 1 && x > 1453 && z > -86) || !hasKerb(p.x, p.z)) continue
        const [u, w] = planCoordinates(club, p.x, p.z)
        if (w < 49 && u > opening[0] - 0.36 && u < opening[1] + 0.36) continue
        if (roadLookup.blocked(p.x, p.z, main, 1.1) || corners.blocked(p.x, p.z, null, 2.3)) continue
        if (p.x > 1281 && p.x < 1322 && walks.some((path) => path.contains(p.x, p.z, 0.38))) continue
        const a = edge((j * len) / count + 0.006),
          b = edge(((j + 1) * len) / count - 0.006)
        const colours = [0x958f83, 0xc8c4b7, j % 5 ? 0xbab6a8 : 0xb1afa5, 0x958f83]
        for (let k = 0; k < 4; k++) solid.face([a[k], b[k], b[k + 1], a[k + 1]], colours[k])
        for (const end of [a, b]) solid.face([end[0], end[1], end[3], end[4]], 0x726d61)
      }
    }
  }
  for (let i = 1; i < main.length; i++) {
    const [x, z] = main[i - 1],
      [u, v] = main[i]
    if (u < 981.4) continue // Wider, unmarked turning bay at the bathhouse.
    kerb(x, z, Math.atan2(v - z, u - x), width / 2 + 0.14, Math.hypot(v - z, u - x))
  }
  // Narrow modular speed cushion on the approach to No. 5.
  const hump = frame(...cushion)
  const humpPoint = (u, v, h) => {
    const p = hump.local(u, 0, v)
    p.y = H(p.x, p.z) + 0.111 + h
    return p
  }
  for (let j = 0; j < 42; j++) {
    const a = j * 0.126 - 2.646,
      b = a + 0.122
    for (const side of [-1, 1]) {
      const point = (v, t) => humpPoint(side * t * 0.216, v, 0.052 * (1 - t * t))
      const toe = v => humpPoint(side * .216, v, -.063)
      solid.face([toe(a), toe(b), point(b, 1), point(a, 1)], 0x383632)
      if (!j || j === 41) {
        const v = j ? b : a
        solid.face([humpPoint(0, v, -.063), point(v, 0), point(v, 1 / 3), point(v, 2 / 3),
          point(v, 1), toe(v)], 0x413f3a, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
      }
      for (let k = 0; k < 3; k++)
        solid.face(
          [point(a, k / 3), point(b, k / 3), point(b, (k + 1) / 3), point(a, (k + 1) / 3)],
          j % 2 && k < 2 ? 0xe1bd5b : 0x413f3a,
        )
    }
  }
  // Catenary frames across the parallel sidings and platform tracks.
  for (let i = 1; i < 5 + yardFrames.length; i++) {
    const span = yardFrames[i - 5]
    const [x, z] = span ? railPoint(span[0], 21.94) : [584 + i * 30, 830 + i * 42.5]
    const { box, local } = frame(x, span ? datum : H(x, z), z, bearing)
    const end = span ? span[2] - 21.94 : 24
    for (const side of [-16, end]) {
      const p = local(0, 0, side)
      const foot = H(p.x, p.z) - p.y - 0.34
      box(0, (11 + foot) / 2, side, 0.246, 11 - foot, 0.246, 0x96948c)
    }
    for (let h of [8.8, 10]) box(0, h, (end - 16) / 2, 0.158, 0.092, end + 16.8, 0x595955)
    for (let j = -16; j < end - 1.05; j += 2) {
      rod(local(0, 8.8, j), local(0, 10, j + 1), 0.058, 0x646463)
      rod(local(0, 10, j + 1), local(0, 8.8, j + 2), 0.058, 0x646463)
    }
    if (i >= 5) {
      const metal = 0x48463e
      rod(local(0, 7.84, -16), local(0, 7.44, -20.57), 0.036, metal)
      rod(local(0, 7.86, -18.05), local(0, 9.05, -19.93), 0.046, metal)
      rod(local(0, 6.11, -16), local(0, 7.86, -18.05), 0.05, metal)
      box(0, 10.61, -16.71, 0.087, 0.087, 2.154, metal)
      for (let d = -17.67; d < -16.11; d += 0.392) box(0, 10.77, d, 0.08, 0.258, 0.093, metal)
      for (let j = -16; j < end - 1.05; j += 2) {
        rod(local(0, 8.8, j), local(0, 10, j), 0.025, metal)
        rod(local(0, 8.8, j + 1), local(0, 10, j + 1), 0.025, metal)
      }
      for (let w of [-18.17, -11.95, -6.24, -0.83, 4.57, 9.95, 15.4, 20.81]) {
        const a = local(0, 7.92, w)
        rod(local(0, 8.812, w + 0.54), a, 0.03, metal)
        for (let h of [7.927, 8.016, 8.113]) box(0, h, w, 0.136, 0.066, 0.138, metal)
        if (i - 5 < yardFrames.length - 1)
          for (let j = 0; j < 8; j++) {
            const line = (t) => local(52 * t, 7.835 - 2.874 * t * (1 - t), w)
            cable(line(j / 8), line((j + 1) / 8), metal)
            cable(line(j / 8), local(j * 6.5, 6.796, w), metal)
            // The mapped through line already has its own contact wire.
            if (w !== 4.57) cable(local(j * 6.5, 6.796, w), local((j + 1) * 6.5, 6.796, w), metal)
          }
      }
      continue
    }
    for (let j = -13; j < 24; j += 5.4) {
      box(0, 7.89, j, 0.12, 1.85, 0.12, 0x514e4a)
      if (i < 10) cable(local(0, 7, j), local(52, 7, j))
    }
  }
}
