import { FrontSide } from 'three'
import { club, mail, clubPoint, hallSign, speedSign, cornerSign } from './plazas.js'
import { humpSigns, childrenSign } from './gagarinaPlan.js'
import { signs as pioneerSigns, spot } from './pionerskayaPlan.js'
import { signs as youthSigns, spot as youthSpot } from './molodyozhnayaPlan.js'
import { signs as jubileeSigns, spot as jubileeSpot, crossing } from './yubileynayaPlan.js'
import { warnings } from './schoolLane.js'
import { yieldPost } from './eastStores.js'
import { crossingPosts } from './centrePlan.js'
import { bendPriority, railSigns } from './railBendPlan.js'
import { crossingSigns, prioritySigns } from './novostroyekRoadPlan.js'
import { truckWarning, blueMarker } from './mastPlan.js'
import { signs as schoolSigns } from './shkolnayaPlan.js'
import { front as station, stationPoint, yieldSign } from './fireStationPlan.js'
import { yieldSign as stationYield } from './stationRoadsPlan.js'

// Distances along Yubileynaya. Centre each set of bars and its signs
// on the local road bearing so the outside stripe clears the shoulder.
export const zebras = [[219.6, true], [361.3, false], [crossing, true]].map(([s, bright]) => {
  const [x, z, angle] = jubileeSpot(s, 0)
  return [x, z, bright, angle]
})
export const cushion = [1205.18, 0, -134.86, 0.365]

const white = '#f8f8f1', ink = '#121519', red = '#c9211c', blue = '#073a8d'
const warning = [[100, 0], [200, 174], [0, 174]]
const giveWay = [[0, 0], [200, 0], [100, 174]]
const priority = [[100, 0], [200, 100], [100, 200], [0, 100]]

// One sheet for all the printing. Coordinates are in 200-unit cells with
// a gutter on every edge to keep adjacent colours out of the mipmaps.
const cell = 216, pad = 8, columns = 4
const designs = {
  crossing: { tile: 0 },
  brightCrossing: { tile: 1 },
  children: { tile: 2 },
  cushion: { tile: 3 },
  forty: { tile: 4, circle: true },
  advance: { tile: 5, polygon: warning, height: 174 },
  yield: { tile: 6, polygon: giveWay, height: 174 },
  priority: { tile: 7, polygon: priority },
  right: { tile: 8, height: 64 },
  junction: { tile: 9, height: 160 },
  trucks: { tile: 10, height: 117 },
  verge: { tile: 11 },
  near150: { tile: 12, height: 100 },
  near200: { tile: 13, height: 100 },
  closed: { tile: 14, circle: true },
  noTrucks: { tile: 15, circle: true },
}
function origin(tile) {
  return [(tile % columns) * cell + pad, Math.floor(tile / columns) * cell + pad]
}

function artwork(c) {
  function path(d, colour = ink) {
    c.fillStyle = colour
    c.fill(new Path2D(d))
  }
  function disk(x, y, radius, colour = ink) {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, radius, 0, 2 * Math.PI)
    c.fill()
  }
  function panel(x, y, width, height, r, colour) {
    c.fillStyle = colour
    c.beginPath()
    c.roundRect(x, y, width, height, r)
    c.fill()
  }
  function start(design, colour = white) {
    c.setTransform(2, 0, 0, 2, ...origin(design.tile).map((n) => n * 2))
    c.fillStyle = colour
    c.fillRect(-pad, -pad, cell, cell)
  }
  function fluorescent() {
    panel(1, 1, 198, 198, 6, '#d8e622')
    for (const [x, y] of [[6, 36], [6, 164], [194, 36], [194, 164], [36, 6], [164, 6], [36, 194], [164, 194]]) {
      disk(x, y, 1.45, '#969c44')
      disk(x, y - 0.42, 1, '#e9e993')
    }
  }
  function blueField(border = 5) {
    panel(0, 0, 200, 200, 7, white)
    panel(border, border, 200 - 2 * border, 200 - 2 * border, 7, blue)
    path('M100 15 L15 169 H185 Z', white)
  }
  // Draw the walking profile and three foreshortened stripes as separate
  // filled shapes. The camera sees the opposite handedness from the rear.
  function walker() {
    disk(95, 51, 9)
    path('M96 63 Q102 58 108 62 L125 77 L127 98 Q125 104 120 100 L117 82 L107 76 L111 100 L86 122 L81 152 Q75 160 71 153 L75 118 L94 96 L90 72 Q89 67 96 63 Z')
    path('M87 76 L89 89 L75 104 Q68 108 68 100 L80 85 L83 79 Z')
    path('M111 107 L137 149 Q139 156 129 156 L102 116 Z')
    path('M37 169 L48 148 H60 L54 169 Z M92 169 L95 148 H105 L108 169 Z M148 169 L140 148 H152 L164 169 Z')
  }
  start(designs.crossing)
  blueField()
  walker()
  start(designs.brightCrossing, '#929681')
  fluorescent()
  c.translate(25, 25)
  c.scale(0.75, 0.75)
  blueField(2.5)
  walker()

  start(designs.cushion)
  blueField()
  path('M36 151 H47 C70 151 73 120 100 120 S130 151 153 151 H164 V160 H36 Z')
  start(designs.forty, red)
  disk(100, 100, 82, white)
  c.fillStyle = ink
  c.textAlign = 'center'
  c.font = 'bold 118px Arial'
  c.fillText('40', 99, 141, 128)

  function triangle() {
    path('M100 6 L195 171 H5 Z', red)
    path('M100 38 L168 155 H32 Z', white)
  }
  start(designs.advance)
  triangle()
  path('M51 136 H61 C76 136 75 107 100 107 S124 136 139 136 H149 V144 H51 Z')
  start(designs.children, '#929681')
  fluorescent()
  c.translate(6, 15)
  c.scale(0.94, 0.94)
  triangle()
  disk(99, 72, 7.5)
  disk(76, 97, 6)
  path('M95 86 Q101 78 109 82 L120 85 L126 97 Q126 103 121 100 L116 91 L111 90 L119 108 L137 106 Q144 109 140 115 L114 118 L107 111 L111 124 L104 145 Q99 150 96 144 L101 124 L95 99 L87 106 L83 101 Z')
  path('M66 109 L76 105 L84 100 L88 105 L83 111 L91 124 L85 126 L94 131 Q96 137 90 137 L78 130 L67 146 Q61 148 61 142 L70 129 L67 129 L71 114 L62 123 Q56 125 57 120 Z')

  start(designs.yield)
  path('M5 3 H195 L100 168 Z', red)
  path('M35 20 H165 L100 133 Z', white)
  start(designs.priority)
  path('M100 4 L196 100 L100 196 L4 100 Z')
  path('M100 8 L192 100 L100 192 L8 100 Z', white)
  path('M100 24 L176 100 L100 176 L24 100 Z', '#ffbd16')
  for (const d of [designs.right, designs.junction]) {
    start(d)
    panel(3, 3, 194, d.height - 6, 6, ink)
    panel(6, 6, 188, d.height - 12, 4, white)
    if (d === designs.right) path('M20 26 H124 L114 13 L181 32 L114 51 L124 38 H20 Z')
    else path('M24 69 H176 V82 H86 V141 H61 V82 H24 Z')
  }
  // The middle lines are approximate. The small blue plate is too worn
  // in the panorama to resolve a route number or a destination.
  start(designs.trucks, '#555750')
  panel(3, 3, 194, 111, 1, '#e3e1d4')
  c.fillStyle = '#302f2a'
  for (const [text, y, size] of [
    ['ОСТОРОЖНО!', 26, 23], ['РАБОТАЮТ', 52, 24], ['АВТОСАМОСВАЛЫ', 74, 17], ['БелАЗ', 106, 34],
  ]) {
    c.font = 'bold ' + size + 'px Arial'
    c.fillText(text, 100, y, 184)
  }
  start(designs.verge, '#4e7b9b')
  panel(9, 14, 182, 121, 3, '#c8c9b8')
  for (let i = 0; i < 17; i++) panel(19 + (i * 47) % 121, 32 + (i * 23) % 82, 37, 7, 1, '#808984')
  panel(24, 159, 57, 8, 2, '#d7d6ca')
  panel(108, 159, 59, 8, 2, '#d7d6ca')
  for (const d of [designs.closed, designs.noTrucks]) {
    start(d, red)
    disk(100, 100, 80, white)
  }
  // A lorry in profile: the body, the cab with its window and two wheels.
  path('M45 74 H112 V118 H45 Z M116 84 H137 L151 101 V118 H116 Z')
  path('M121 89 H134 L143 101 H121 Z', white)
  for (const x of [66, 133]) {
    disk(x, 121, 12, white)
    disk(x, 121, 9)
  }
  // Distance plates: the hazard lies this far ahead.
  for (const [d, text] of [[designs.near150, '150 м'], [designs.near200, '200 м']]) {
    start(d)
    panel(3, 3, 194, 94, 6, ink)
    panel(6, 6, 188, 88, 4, white)
    c.fillStyle = ink
    c.font = 'bold 47px Arial'
    c.fillText(text, 100, 67, 112)
    for (const x of [25, 175]) path(`M${x} 20 l10 20 h-7 v38 h-6 v-38 h-7 Z`)
  }
}

// Round the corners of the actual metal outline, including triangular
// boards. All outlines run clockwise in sheet coordinates (+y down).
function outline({ circle, height = 200, polygon }) {
  if (circle) return Array.from({ length: 48 }, (_, i) => {
    const a = i * Math.PI / 24
    return [100 + 100 * Math.cos(a), 100 + 100 * Math.sin(a)]
  })
  const corners = polygon || [[0, 0], [200, 0], [200, height], [0, height]]
  return corners.flatMap(([x, y], i) => {
    const towards = (offset) => {
      const [u, v] = corners[(i + offset + corners.length) % corners.length]
      const scale = 6 / Math.hypot(u - x, v - y)
      return [(u - x) * scale, (v - y) * scale]
    }
    const [ax, ay] = towards(-1), [bx, by] = towards(1)
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [
      x + ax * (1 - t) ** 2 + bx * t ** 2,
      y + ay * (1 - t) ** 2 + by * t ** 2,
    ])
  })
}

export function roadSigns({ scene, H, frame, rod, surface, solid, Batch }) {
  const faces = new Batch()
  const width = cell * columns, height = cell * 4
  const atlas = surface(width * 2, height * 2, artwork)

  // A pair of clips holds each panel clear of the post. Only pedestrian
  // crossings carry a second, opposite-facing plate on the same post.
  function post([x, z], angle, top, lean = 0) {
    const { local } = frame(x, H(x, z), z, angle)
    rod(local(0, -0.16, 0), local(top * lean, top, 0), 0.04, 0x868781)
    return (design, y, size, roll = 0, paired = false, mirrored = false) => {
      const [u, v] = origin(design.tile)
      const h = design.height || 200
      const points = [[100, h / 2], ...outline(design)]
      const uv = points.flatMap(([a, b]) => [(u + (mirrored ? 200 - a : a)) / width, 1 - (v + b) / height])
      const cos = Math.cos(roll), sin = Math.sin(roll)
      const at = (a, b, depth) => local(y * lean + a * cos - b * sin, y + b * cos + a * sin, depth)
      for (const side of paired ? [1, -1] : [1]) {
        for (const offset of [-1, 1]) {
          const dy = offset * size * h / 1000
          const span = size * (design.polygon?.length === 3 ? 0.11 : 0.19)
          rod(at(-span, dy, side * 0.052), at(span, dy, side * 0.052), 0.021, 0x646765)
        }
        const layer = (depth) => points.map(([a, b]) =>
          at((a - 100) * size / 200, (h / 2 - b) * size / 200, side * depth))
        const front = layer(0.094), back = layer(0.071)
        const indices = []
        for (let i = 1; i < points.length; i++) {
          const j = i + 1 === points.length ? 1 : i + 1
          if (side > 0) indices.push(0, j, i)
          else indices.push(0, i, j)
          solid.face([front[i], front[j], back[j], back[i]], 0x979994)
        }
        faces.face(front, 0x808080, uv, indices)
        solid.face(back, 0x878c8c, null, [...indices].reverse())
      }
    }
  }
  for (const [x, z, bright, zebraAngle] of zebras) {
    const { local } = frame(x, 0, z, zebraAngle)
    for (const side of [-1, 1]) {
      const p = local(-side * 3, 0, side * 3.59)
      const mount = post([p.x, p.z], zebraAngle + side * Math.PI / 2, 3.48)
      mount(bright ? designs.brightCrossing : designs.crossing, 3.21, bright ? 1.1 : 0.88,
        bright && side > 0 ? 0.105 : 0, true)
    }
  }
  for (const { x, z, a } of [...crossingPosts, ...railSigns, ...crossingSigns])
    post([x, z], a, 3.28)(designs.brightCrossing, 2.965, 0.982, 0, true)
  // The Gagarina crossing runs across the side street.
  post(clubPoint(...cornerSign), club.angle + Math.PI, 3.17)(designs.brightCrossing, 2.88, 1.08, 0, true)
  // Above it, Gagarina gives way to Yubileynaya.
  post(clubPoint(...cornerSign), club.angle, 4.08)(designs.yield, 3.77, 0.83)
  for (const [x, z, a] of humpSigns) post([x, z], a, 3.02)(designs.cushion, 2.71, 0.72)
  {
    const mount = post(childrenSign, childrenSign[2], 4.44)
    mount(designs.children, 3.3, 0.9)
    mount(designs.advance, 4.13, 0.76)
  }
  post(clubPoint(...speedSign), club.angle - Math.PI / 2, 3.14)(designs.forty, 2.88, 0.82)
  post(clubPoint(...hallSign), 0.366, 2.96, 0.043)(designs.children, 2.653, 0.944, -0.043)
  for (const point of warnings) {
    const mount = post(point, 0.37, 4.26)
    mount(designs.children, 2.691, 0.93)
    mount(designs.advance, 4.056, 0.936)
    for (const y of [2.04, 3.351]) mount(designs.right, y, 0.933)
  }
  const p = frame(...cushion).local(1.14, 0, 3.57)
  post([p.x, p.z], cushion[3] + Math.PI / 2, 3.09)(designs.cushion, 2.87, 0.85)
  post(mail.sign, -0.51, 3.08)(designs.cushion, 2.82, 0.82)
  const junction = post([1465.86, -77.38], 2.63, 3.17)
  junction(designs.priority, 2.95, 1.09)
  junction(designs.junction, 2.035, 0.736)
  post([1476.92, -59.86], 1.1, 3.17)(designs.priority, 2.95, 1.09)
  const bend = post([bendPriority.x, bendPriority.z], bendPriority.a, 3.17)
  bend(designs.priority, 2.95, 0.94)
  bend(designs.junction, 2.1, 0.68)
  for (const { x, z, a } of prioritySigns) {
    const mount = post([x, z], a, 3.24)
    mount(designs.priority, 2.95, 0.96)
    mount(designs.junction, 2.1, 0.68)
  }
  // The gravel approach sees the red triangle. The highway sees its back.
  post(yieldPost, Math.PI - 0.5, 2.44)(designs.yield, 2.145, 0.91)
  post([stationYield.x, stationYield.z], stationYield.a, 2.9)(designs.yield, 2.56, 0.9)
  // Sadovaya gives way to Pionerskaya beside the fire station.
  const lane = post(stationPoint(...yieldSign), station.a + Math.PI, 3.32)
  lane(designs.yield, 2.98, 0.9)
  lane(designs.junction, 2.2, 0.72)
  // On Pionerskaya, Molodyozhnaya and Yubileynaya each sign looks back down the street, on along it, or
  // across it from the left.
  const back = Math.PI / 2, turns = [{ west: back, east: -back }, { south: back, north: -back, east: 0 }, { west: back, east: -back }]
  for (const [i, [signs, at]] of [[pioneerSigns, spot], [youthSigns, youthSpot], [jubileeSigns, jubileeSpot]].entries())
    for (const { s, off, faces, top, plates, paired } of signs) {
      const [x, z, angle] = at(s, off)
      const mount = post([x, z], angle + turns[i][faces], top)
      for (const [name, y, size] of plates) mount(designs[name === 'left' ? 'right' : name], y, size, 0, paired, name === 'left')
    }
  for (const [x, z, a, kind] of schoolSigns)
    if (kind !== 'pass') kind === 'yield' ? post([x, z], a, 2.7)(designs.yield, 2.35, .92) : post([x, z], a, 3.28)(designs.brightCrossing, 2.965, .982, 0, true)
  post(truckWarning, 1.81, 3.1, 0.032)(designs.trucks, 2.76, 1.38, -0.04)
  post(blueMarker, 1.93, 2.84)(designs.verge, 2.67, 0.48, 0.051)

  // Reflective printing remains readable in shade. The scene still applies
  // daylight, fog and the player's flashlight to the whole sheet.
  faces.finish(scene, atlas, { side: FrontSide, emissive: 0xfffbed, emissiveMap: atlas, emissiveIntensity: 0.83 })
}
