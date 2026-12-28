import { plotSheds, unmapped } from './zelyonayaPlan.js'
import { lakeSheds, lakeUnmapped } from './zaozyornayaPlan.js'
import { dryStrip, pinePaths } from './ridgeClearings.js'
import { thicket } from './churchThicket.js'
import { markerColor } from './partyPlayers.js'
import { cutThroughs } from './pioneerGreen.js'
import { shopBays, shopWalks } from './shopApproaches.js'
import { pavedYards } from './litterPlan.js'
import { mapStadium } from './stadiumSurface.js'
import { basin, potRings, courtPaving, beds } from './fountainPlan.js'
import { yardLane, yardTracks, yardFences, novSheds, workshopRows } from './novYards.js'
import { stopPad, stopBay, stopShelter, townSign, stopPole } from './entrancePlan.js'
import { centreRoofs, centreFences, centrePlatforms, waysideCross } from './centrePlan.js'
import { mast, radioHut, hutPath, brickHouse, brickPath, workshop, yardEntry, blueStop, platform, layBy } from './mastPlan.js'
import { walks, seats, press, blueBooth } from './retailPlan.js'
import { fairDrive, fairPaving, counters, kioskId, pavilions } from './fairPlan.js'
import { woodlandRoad, pineTrail } from './eastRidge.js'
import { openSand, pineBasin, sedgeHollow } from './hollowPlan.js'
import { joinMarsh } from './railMarsh.js'
import { streamWidth } from './streams.js'
import { market, marketApron, marketLawns, outsideMarket, storeShed, serviceApron, docks, centre, stairways, platformRadius, flags } from './novostroyekPlan.js'
import { bankWalks, replacedLink, ascents } from './novostroyekAscent.js'
import { pondHuts, pondPaths, pondFences } from './forestPondPlan.js'
import { gardenHouses, workshops, greenBox } from './railPlots.js'
import { gardenRoofs } from './stationGardens.js'
import { gardens } from './allotmentPlan.js'
import { hillPaths } from './lookout.js'
import { forestTracks, footprint, isSpur, ridge, ridgeCaps, trunks, pitOutline } from './forestPlan.js'
import { patches as shorePatches } from './shoreAccess.js'
import { beachPlan, benchAngle, hutAngle, netAngle, winterBeach } from './beach.js'
import { slabs } from './beachStone.js'
import { openOutlines } from './outskirts.js'
import { later } from './almazPlan.js'
import { clamp } from './scenery.js'
import { tr } from './language.js'
import { inSlices } from './frameBudget.js'
import { mapContext, roadIndex, visibleLines } from './mapLayout.js'
import { houseNumber, mapText } from './mapText.js'
import { tops } from './summitPlan.js'
import { terrainHalf, terrainSize, tilesAcross } from './terrainGrid.js'

// Directional relief, lit from the northwest, with a pixel for every `step` metres. The map shares
// the walking grid. Reading a height from that takes a while, and two million of them seconds, so
// there are pauses in between. Neighbouring pixels share their samples.
export function* hillshade(H, step, size = terrainSize / step, left = 0, top = 0) {
  const data = new Uint8ClampedArray(4 * size * size)
  function* heights(row, line = new Float64Array(size + 2)) {
    for (let i = 0; i < line.length; i++) {
      line[i] = H((left + i - .5) * step - terrainHalf, (top + row + .5) * step - terrainHalf)
      if (i % 200 === 199) yield
    }
    return line
  }
  let north,
    here = yield* heights(-1),
    south = yield* heights(0)
  for (let row = 0; row < size; row++) {
    const spare = north
    north = here
    here = south
    south = yield* heights(row + 1, spare)
    for (let col = 0; col < size; col++) {
      const dx = (here[col + 2] - here[col]) / (2 * step),
        dz = (south[col + 1] - north[col + 1]) / (2 * step)
      const i = (row * size + col) * 4
      const s = clamp((dx + dz) * 0.8, -0.52, 0.52)
      data[i] = s > 0 ? 255 : 20
      data[i + 1] = s > 0 ? 253 : 46
      data[i + 2] = s > 0 ? 224 : 63
      data[i + 3] = Math.abs(s) * 137
    }
    yield
  }
  return data
}

// The overview is useful immediately while panning. Fill in its detail only
// where somebody is looking, keeping the finished squares for the next visit.
// Each square samples one pixel beyond every edge for the same slopes as
// a single, complete survey. Paint onto one sheet so filtering crosses joins.
export function mapRelief(canvas, H, redraw) {
  const step = 4, size = terrainSize / step / tilesAcross
  const ready = new Set(), wanted = []
  let sheet, waiting, resume
  const shown = () => canvas.hidden && new Promise(resolve => { resume = resolve })
  function* detail() {
    if (sheet.width !== size * tilesAcross) {
      // Keep the overview under any newly revealed squares until they finish.
      const coarse = sheet
      sheet = document.createElement('canvas')
      sheet.width = sheet.height = size * tilesAcross
      mapContext(sheet, canvas).drawImage(coarse, 0, 0, sheet.width, sheet.height)
      yield
    }
    const c = mapContext(sheet, canvas)
    while (wanted.length) {
      const id = wanted.pop()
      if (ready.has(id)) continue
      const x = id % tilesAcross * size, y = Math.floor(id / tilesAcross) * size
      const pixels = yield* hillshade(H, step, size, x, y)
      c.putImageData(new ImageData(pixels, size), x, y)
      ready.add(id)
      yield
    }
  }
  async function shade() {
    waiting = true
    if (!sheet) {
      const pixels = await inSlices(hillshade(H, 32), shown)
      sheet = document.createElement('canvas')
      sheet.width = sheet.height = terrainSize / 32
      mapContext(sheet, canvas).putImageData(new ImageData(pixels, sheet.width), 0, 0)
      redraw()
    }
    await inSlices(detail(), shown)
    waiting = false
    redraw()
  }
  const tile = p => clamp(Math.floor((p + terrainHalf) / (size * step)), 0, tilesAcross - 1)
  return (left, top, right, bottom) => {
    // Leave room for small movements and the filter at the edge of the screen.
    // A large pan replaces the queue, after at most one unfinished square.
    resume?.()
    resume = null
    if (ready.size < tilesAcross ** 2) {
      const west = tile(left - 64), east = tile(right + 64), north = tile(top - 64), south = tile(bottom + 64)
      wanted.length = 0
      for (let row = north; row <= south; row++) for (let col = west; col <= east; col++) {
        const id = row * tilesAcross + col
        if (!ready.has(id)) wanted.push(id)
      }
      if (wanted.length && !waiting) shade()
    }
    return sheet
  }
}

// `redraw` is called when there is more to show than before.
export function atlas(canvas, data, H, redraw = () => {}) {
  const { runs, streets } = roadIndex(data.roads)
  const numbers = data.buildings.filter(b => b[5] && !later.has(b[0])).map(b => houseNumber(b[1], b[5])).filter(Boolean)
  const lakes = data.lakes.map(joinMarsh)
  const shore = beachPlan(data.beach)
  // The street map can be used before the hills have been surveyed.
  let peaks = []
  function heights(sample) {
    H = sample
    peaks = tops.map(top => ({ ...top, high: Math.round(H(top.x, top.z)) }))
  }
  if (H) heights(H)
  let relief, open
  const c = mapContext(canvas)
  const view = {}
  let overview
  function home() {
    // Frame the beach (z = -1533) and station (z = 1070) between the search bar and dock.
    const small = innerWidth <= 760
    const short = innerHeight <= 540
    const top = short ? (innerWidth <= 710 ? 165 : 124) : small ? 185 : 155
    const bottom = short ? 89 : small ? 105 : 110
    view.scale = Math.max(.05, Math.min((innerWidth - 100) / 2290, (innerHeight - top - bottom) / 2604))
    view.x = small && !short ? 300 : 236
    view.z = -231.5 - ((top - bottom) / 2 + innerHeight * .02) / view.scale
    overview = { ...view }
  }
  function resize() {
    // Reframe after device rotation only while looking at the whole map.
    if (view.x === overview.x && view.z === overview.z && view.scale === overview.scale) home()
  }
  function constrain() {
    view.x = clamp(view.x, -2200, 2200)
    view.z = clamp(view.z, -2780, 2780)
  }
  home()
  const point = (x, z) => [
    (x - view.x) * view.scale + innerWidth / 2,
    (z - view.z) * view.scale + innerHeight * 0.48,
    0,
  ]
  const unproject = (x, y) => [
    view.x + (x - innerWidth / 2) / view.scale,
    view.z + (y - innerHeight * 0.48) / view.scale,
  ]
  // Keep a place in sight, between the search field and the card below it.
  function reveal(x, z, top, bottom) {
    const [u, v] = point(x, z)
    if (u > 70 && u < innerWidth - 70 && v > top + 45 && v < bottom - 15) return
    view.x = x
    view.z = z + (innerHeight * .48 - (top + bottom) / 2 - 15) / view.scale
  }
  function zoom(s, x = innerWidth / 2, y = innerHeight * .48) {
    const [a, b] = unproject(x, y)
    view.scale = clamp(view.scale * s, 0.05, 6)
    const [X, Z] = unproject(x, y)
    view.x += a - X
    view.z += b - Z
  }
  const paths = new WeakMap()
  function path(line) {
    if (!paths.has(line)) {
      let p = new Path2D()
      for (const [x, z] of line) p.lineTo(x, z)
      paths.set(line, p)
    }
    return paths.get(line)
  }
  function textWidth(text, size) {
    c.font = '650 ' + size + 'px "Onest Variable", sans-serif'
    return c.measureText(text).width
  }
  // Metres of the map onto a canvas over the whole window.
  function onto(c, d) {
    c.setTransform(d, 0, 0, d, 0, 0)
    c.translate(innerWidth / 2, innerHeight * 0.48)
    c.scale(view.scale, view.scale)
    c.translate(-view.x, -view.z)
    c.lineJoin = c.lineCap = 'round'
  }
  function draw(state, layout) {
    const d = Math.min(devicePixelRatio, 2),
      s = view.scale
    if (canvas.width !== Math.floor(innerWidth * d) || canvas.height !== Math.floor(innerHeight * d)) {
      canvas.width = innerWidth * d
      canvas.height = innerHeight * d
    }
    const [left, top] = unproject(0, 0), [right, bottom] = unproject(innerWidth, innerHeight)
    // Leave a pixel for antialiasing, plus the reach of each stroke or shadow.
    const edge = 1 / s
    const visible = visibleLines(left - edge, top - edge, right + edge, bottom + edge)
    const { focus } = layout
    c.setTransform(d, 0, 0, d, 0, 0)
    c.fillStyle = '#dce7d6'
    c.fillRect(0, 0, innerWidth, innerHeight)
    onto(c, d)
    const fill = (p, color, pad) => {
      if (!visible(p, pad)) return
      c.fillStyle = color
      c.fill(path(p))
    }
    const stroke = (p, color, w) => {
      if (!visible(p, w / 2)) return
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke(path(p))
    }
    const colors = [
      '',
      '#9dbf9e',
      '#c4d7a9',
      '#c0d9bc',
      '#dbd7c7',
      '#cec8bd',
      '#dfdace',
      '#f0ecdc',
      '#d4e4b5',
      '#bada9f',
      '#aad4a6',
      '#f7d491',
      '#dad1bf',
    ]
    for (const [k, p] of data.areas) fill(p, colors[k])
    if (data.infill) fill(dryStrip, '#ddca9e')
    fill(pineBasin, '#cfd3a2')
    fill(sedgeHollow, '#b5c994')
    fill(openSand, '#ddca9e')
    fill(thicket, '#c4d7a9')
    if (H) {
      relief ??= mapRelief(canvas, H, redraw)
      const sheet = relief(left, top, right, bottom)
      if (sheet) c.drawImage(sheet, -terrainHalf, -terrainHalf, terrainSize, terrainSize)
    }
    for (const [, p, holes] of lakes) {
      fill(p, '#8dc9dd')
      stroke(p, '#60a6c1', 0.94 / s)
      for (let hole of holes) fill(hole, '#a3c297')
    }
    for (const [i, p] of data.streams.entries()) {
      const [kind, buried] = data.waterways[i]
      if (!buried) stroke(p, '#74b4ca', Math.max(2 * streamWidth(kind), 0.75 / s))
    }
    if (data.beach && s > 0.62) {
      c.fillStyle = '#e4d4b5'
      for (const [x, z, rx, rz] of shorePatches) {
        c.beginPath()
        c.ellipse(x, z, rx, rz, 0, 0, 2 * Math.PI)
        c.fill()
      }
    }
    if (s > 0.62) {
      for (const bay of shopBays) fill(bay.ring, bay.asphalt ? '#ddd6ce' : '#e3d7bf')
      const shopRing = ring => ring.map(([u, v]) => market.point(u, v))
      fill(shopRing(serviceApron), '#ccc7c0')
      fill(shopRing(marketApron), '#ddd6ce')
      for (const lawn of marketLawns) fill(shopRing(lawn), '#99bf83')
      fill(
        [
          [0, 0],
          [4.69, 0],
          [4.69, 4],
          [0, 4],
        ].map(([x, z]) => market.point(x, z)),
        '#98ae7d',
      )
      for (const f of stairways) stroke([centre, f.point(f.length, 0)], '#eee9dd', f.width)
      const circle = (r) =>
        Array.from({ length: 36 }, (_, i) => [
          centre[0] + r * Math.cos((i * Math.PI) / 18),
          centre[1] + r * Math.sin((i * Math.PI) / 18),
        ])
      fill(circle(platformRadius), '#e9e0d8')
      fill(circle(1.16), '#855842')
      fill(flags.ring, '#786457')
    }
    if (s > 0.34) {
      c.setLineDash([3.4 / s, 2.3 / s])
      for (const trail of pinePaths) stroke(trail, '#85613e', Math.max(1.45 / s, 2.2))
      stroke(pineTrail, '#866849', Math.max(1.4 / s, 1.3))
      c.setLineDash([])
    }
    // A separate casing pass keeps intersections open.
    for (const [line, w] of data.roads) {
      if (w < 4 || isSpur(line) || (s > .52 && fairDrive(line))) continue
      if (s > .62 && !outsideMarket(line)) continue
      const width = Math.max(w, (w >= 5 ? 3.3 : 1.65) / s)
      stroke(line, w >= 5 ? '#b9ae92' : '#cdc8b5', width + 1.7 / s)
    }
    for (const [route, w, dirt] of data.roads) {
      if (w < 2 && s < 0.22) continue
      const line = s > .62 ? outsideMarket(route) : route
      if (!line) continue
      if (s > .62 && replacedLink(line[0])) continue
      const size = Math.max(w, (w >= 5 ? 3.3 : w >= 4 ? 1.65 : 1.05) / s)
      if (fairDrive(line) && s > .52) continue
      if (isSpur(line)) continue
      const turnout = line[0][0] === -814.8 && line[0][1] === -1589.6
      stroke(line, dirt || yardLane(line) || woodlandRoad(line) || turnout ? '#f6e3bf' : '#fffff5', size)
    }
    if (s > 0.52) {
      for (const path of pondPaths) stroke(path, '#f6e3bf', 1.47)
      if (s > 1.6) {
        for (const { point, w } of pondFences) stroke([point(-w / 2, 0), point(w / 2, 0)], '#928a73', 0.8 / s)
      }
      for (const path of cutThroughs) stroke(path, '#f6e3bf', 1.03)
      for (const [path, width] of shopWalks) stroke(path, '#f6e3bf', width)
      if (s > 1.6) for (const [path, width] of pavedYards(data)) stroke(path, '#ddd6ce', width)
      for (const ring of stopBay) fill(ring, '#fffef2')
      for (const { apron, pad, stop } of centrePlatforms) {
        for (const bay of apron) fill(bay, '#a8a4a0')
        fill(pad.ring, '#d4cfc6')
        fill(stop.ring, '#457761')
      }
      if (s > 1.6) {
        const { x, z } = waysideCross
        stroke([[x, z - 1.6], [x, z + 1.6]], '#926534', 0.5)
        stroke([[x - 1.18, z - 0.54], [x + 1.18, z - 0.54]], '#926534', 0.5)
      }
      for (const p of centreFences) stroke([p.point(-p.w / 2, 0), p.point(p.w / 2, 0)], '#958565', 0.26)
      for (const p of centreRoofs) fill(p.ring, '#b29475')
      fill(stopPad.ring, '#d4cfc6')
      fill(stopShelter.ring, '#457761')
      fill(layBy, '#fffef2')
      fill(platform.ring, '#d4cfc6')
      fill(blueStop.ring, '#4a7da1')
      stroke(brickPath, '#f6e3bf', 1.07)
      stroke(yardEntry, '#f6e3bf', 5.43)
      stroke(hutPath, '#f6e3bf', 2.87)
      for (const f of [brickHouse, radioHut, workshop]) fill(f.ring, f === brickHouse ? '#c08b6c' : '#b2aaa1')
      stroke([...mast.ring, mast.ring[0]], '#744534', Math.max(.29, 1/s))
      for (let i = 0; i < 2; i++) stroke([mast.ring[i], mast.ring[i+2]], '#744534', Math.max(.29, 1/s))
      stroke([townSign.point(-1.37,0),townSign.point(1.37,0)], '#766452', Math.max(.28,1/s))
      c.fillStyle='#295894'
      for (const p of [stopPole, ...centrePlatforms.map(o => o.pole)]) c.fillRect(p.x - 2 / s, p.z - 2 / s, 4 / s, 4 / s)
      for(const p of walks) fill(p.ring,'#e2ddd4')
      for(const p of seats) fill(p.ring,'#835f48')
      for(const p of [press,blueBooth]) fill(p.ring, p===press?'#ae5a45':'#68869a')
      for (const ring of fairPaving) fill(ring, '#ddd6ce')
      for (const stall of counters) fill(stall.ring, '#ad6740')
      for (const ring of courtPaving) fill(ring, '#f5f0e9')
      for (const ring of beds) fill(ring, '#9ea47a')
      fill(basin, '#935953')
      stroke([...basin, basin[0]], '#684640', 0.24)
      for (const ring of potRings) fill(ring, '#45648b')
    }
    if (s > 0.52) {
      // Show the actual walking width at close range. Use screen-sized
      // dashes so the inferred centreline stays broken at maximum zoom.
      for (const [line, w] of yardTracks) stroke(line, '#f6e3bf', w)
      c.save()
      c.lineCap = 'butt'
      c.setLineDash([5.4 / s, 3.4 / s])
      for (const [line, w] of yardTracks)
        stroke(line, '#926f48', Math.min(2.2 / s, Math.max(w * 0.5, 1.4 / s)))
      c.restore()
    }
    if (s > 1.4)
      for (const { point, w } of yardFences(data))
        stroke([point(-w / 2, 0), point(w / 2, 0)], '#88755f', 0.95 / s)
    if (s > 1) {
      fill(pitOutline, '#d3cdbb')
      c.save()
      c.translate(ridge.x, ridge.z)
      c.rotate(ridge.angle)
      // Use the same rounded outline as the hillside. Secrets stay unmarked.
      for (const color of ['#8b9183', '#b6b6a8']) {
        c.fillStyle = color
        for (const [u, v, a, b] of ridgeCaps) {
          c.beginPath()
          c.ellipse(u, v, a, b, 0, 0, Math.PI * 2)
          c.fill()
        }
        c.translate(-.35, -.55)
      }
      c.restore()
      if (s > 2) {
        c.fillStyle = '#538364'
        for (const [x, z, r] of trunks) {
          c.beginPath()
          c.arc(x, z, 5 * r, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
    for (const [line, w] of [...forestTracks, ...hillPaths]) {
      if (w < 3 && s < 0.55) continue
      if (w < 2) c.setLineDash([3.4 / s, 2.3 / s])
      stroke(line, w < 2 ? '#866849' : '#f6e3bf', Math.max(w, 1.4 / s))
      c.setLineDash([])
    }
    if (s > 0.92) for (const [points, w] of footprint) stroke(points, '#7f7974', Math.max(w, 1.18 / s))
    if (s > 1 && data.beach) {
      for (const {
        start: [x, z],
        len,
        angle, winter,
      } of shore.fence) {
        if (winter != null && winter !== (state.season === 3)) continue
        c.beginPath()
        c.strokeStyle = '#386683'
        c.lineWidth = 1.4 / s
        c.moveTo(x, z)
        c.lineTo(x + len * Math.cos(angle), z + len * Math.sin(angle))
        c.stroke()
      }
      if (s > 1.8) {
        const winter = state.season === 3
        const fittings = winter ? winterBeach : data.beach
        function mark([x, z], a, width, depth, colour) {
          c.save()
          c.translate(x, z)
          c.rotate(a)
          c.fillStyle = colour
          c.fillRect(-width / 2, -depth / 2, width, depth)
          c.restore()
        }
        for (const p of data.beach.beachvolleyball) {
          mark(p, netAngle, 8, 16, '#f5e0b5')
          if (!winter) mark(p, netAngle, 9.3, 0.26, '#997e4c')
        }
        for (const { ring } of slabs) fill(ring, '#615b55')
        for (const [x, z, a = benchAngle(x, z)] of fittings.bench)
          mark([x, z], a, winter ? 2.4 : 2.04, winter ? 0.42 : 0.492, '#976c46')
        for (const [x, z, a = hutAngle] of fittings.dressing_room)
          mark([x, z], a, winter ? 1.76 : 2.27, winter ? 1.49 : 1.59, winter ? '#a54735' : '#3180b1')
      }
    }
    if (s > 0.62) {
      for (const [path, width] of bankWalks) stroke(path, '#b79c7f', width)
      for (const { point, len, count, run, width } of ascents) {
        stroke([point(0, 0), point(len, 0)], '#e6e0d4', width)
        if (s > 3)
          for (let i = 0; i < count; i++)
            stroke([point(i * run, -width / 2), point(i * run, width / 2)], '#88755f', 0.95 / s)
      }
    }
    mapStadium(c, s)
    for (const [p, platform, main] of data.rails) {
      let w = Math.max(main ? 3 : 1.6, (main ? 2.45 : 1.25) / s)
      if (!visible(p, w / 2)) continue
      stroke(p, platform ? '#848787' : '#697374', w)
      c.setLineDash([5 / s, 5 / s])
      stroke(p, '#faf9ec', w * 0.52)
      c.setLineDash([])
    }
    if (s > 0.33)
      for (const { ring, point, bays, w, d } of workshopRows) {
        fill(ring, '#998579')
        if (s > 1)
          for (let i = 1; i < bays; i++) {
            const u = w * (i / bays - 0.5)
            stroke([point(u, -d / 2), point(u, d / 2)], '#cfbfb1', 0.85 / s)
          }
      }
    if (s > 0.66)
      for (const { ring, tunnel } of [
        ...plotSheds, ...unmapped.map(([, ring]) => ({ ring })), ...lakeSheds, ...lakeUnmapped.map(([, ring]) => ({ ring })), ...gardens, ...gardenRoofs, ...gardenHouses, ...workshops, greenBox, ...novSheds, ...pondHuts, storeShed,
      ]) {
        fill(ring, tunnel ? '#cad4cd' : '#a59081')
        stroke(ring, '#8d8175', 0.55 / s)
      }
    if (s > 1)
      for (const { wall, mid, width, depth } of docks) {
        const l = mid - width / 2, r = mid + width / 2
        fill([wall.point(l, 0), wall.point(l, depth), wall.point(r, depth), wall.point(r, 0)], '#998f83')
      }
    if (s > 0.125)
      for (const [id, p, type] of data.buildings) {
        if (later.has(id)) continue
        if (id === kioskId) {
          for (const k of pavilions) fill(k.ring, '#968171')
          continue
        }
        if (!visible(p, Math.max(1.15, .35 / s))) continue
        const business = type === 'retail' || type === 'commercial'
        const civic = type === 'train_station' || type === 'school' || type === 'kindergarten' || type === 'church'
        if (s > .68) {
          c.save()
          c.translate(.9, 1.15)
          fill(p, '#65544342', 1.15)
          c.restore()
        }
        fill(p, civic ? '#a5bdc8' : business ? '#e4aa82' : '#cbbaaa')
        if (s > .25) stroke(p, civic ? '#789aa7' : '#a99584', .7 / s)
      }
    for (const [p, high] of data.lines)
      if (high) {
        c.setLineDash([3 / s, 3 / s])
        stroke(p, '#8f887a', 0.95 / s)
        c.setLineDash([])
      }
    if (!layout.fog) {
      stroke(data.route, '#fffef0', 6 / s)
      stroke(data.route, '#d97831', 3.2 / s)
      c.setLineDash([1 / s, 13 / s])
      stroke(data.route, '#fff4ca', 1.7 / s)
      c.setLineDash([])
    }
    if (focus?.lines) {
      for (const line of focus.lines) stroke(line, '#168cbe99', 7 / s)
    }

    // Blend the outer edge of the data into the paper beyond the survey.
    for (const side of [-1, 1]) {
      for (const axis of [0, 1]) {
        if (side * (side > 0 ? (axis ? bottom : right) : (axis ? top : left)) < 2360) continue
        const edge = axis ? [0, 2360 * side, 0, 2795 * side] : [2360 * side, 0, 2795 * side, 0]
        const wash = c.createLinearGradient(...edge)
        wash.addColorStop(0, '#dce7d600')
        wash.addColorStop(1, '#dce7d6')
        c.fillStyle = wash
        c.fillRect(left, top, right - left, bottom - top)
      }
    }
    // The device of the story leaves out what nobody has walked through.
    layout.fog?.paint(c)
    if (s < .36 || layout.fog) {
      const grid = !layout.fog || s < .2 ? 500 : s < 1 ? 100 : 50
      c.lineWidth = (layout.fog ? 1 : .7) / s
      c.strokeStyle = layout.fog ? '#8fe0d01f' : '#224c551c'
      c.beginPath()
      for (let x = Math.ceil(left / grid) * grid; x < right; x += grid) {
        c.moveTo(x, top)
        c.lineTo(x, bottom)
      }
      for (let z = Math.ceil(top / grid) * grid; z < bottom; z += grid) {
        c.moveTo(left, z)
        c.lineTo(right, z)
      }
      c.stroke()
    }
    layout.fog?.overlay?.(c, s)
    c.save()
    c.setTransform(d, 0, 0, d, 0, 0)
    mapText(c, point, s, runs.filter(run => visible(run.line)), numbers, peaks, layout)
    c.restore()
    if (state.picking) {
      // Leave out one open piece after another, so that they may overlap.
      open ||= openOutlines().map(ring => {
        const path = new Path2D()
        for (const p of ring) path.lineTo(...p)
        path.closePath()
        const rest = new Path2D(path)
        rest.rect(-50000, -50000, 100000, 100000)
        return { path, rest }
      })
      c.save()
      for (const { rest } of open) c.clip(rest, 'evenodd')
      c.fillStyle = 'rgba(9,34,37,.45)'
      c.fillRect(-50000, -50000, 100000, 100000)
      c.setLineDash([5 / s, 5 / s])
      c.lineWidth = 4 / s
      c.strokeStyle = '#245552'
      for (const { path } of open) c.stroke(path)
      c.restore()
    }
  }
  // Where I am, and where friends are, over whatever has been drawn on the map.
  // `mine` is the colour of my number on a walk together. Then my arrow wears it like my lines do.
  // On the dark screen of the story it is red, like on the small one.
  function people(c, d, origin, friends, mine, dark) {
    const s = view.scale
    onto(c, d)
    if (origin) {
      c.save()
      c.translate(origin.x, origin.z)
      c.scale(1 / s, 1 / s)
      c.rotate(-origin.yaw)
      const beam = c.createRadialGradient(0, 0, 5, 0, 0, 46)
      beam.addColorStop(0, dark ? '#ffc98a9c' : '#006699bf')
      beam.addColorStop(1, dark ? '#ffc98a00' : '#00669900')
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 46, -2.2, -.94)
      c.fillStyle = beam
      c.fill()
      c.beginPath()
      c.moveTo(0, -14)
      c.lineTo(10, 10)
      c.lineTo(0, 6)
      c.lineTo(-10, 10)
      c.closePath()
      c.fillStyle = mine ?? (dark ? '#e2502f' : '#056aa0')
      c.fill()
      c.lineWidth = 2.5
      c.strokeStyle = mine ? '#152d30' : 'white'
      c.stroke()
      c.restore()
    }
    // Keep each number legible when the group gathers, with a short line
    // back to the actual location for markers moved away from a neighbour.
    const used = origin ? [point(origin.x, origin.z)] : []
    for (const friend of friends) {
      const [x, z] = point(friend.x, friend.z)
      const offsets = [[0, 0], [-31, -21], [31, -21], [0, -46], [0, 37], [-33, 23], [33, 23]]
      const [dx, dz] = offsets.find(([a, b]) => used.every(([u, v]) => Math.hypot(x + a - u, z + b - v) > 31)) || [0, 0]
      used.push([x + dx, z + dz])
      c.save()
      c.translate(friend.x, friend.z)
      c.scale(1 / s, 1 / s)
      c.strokeStyle = '#152d30'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(dx, dz)
      c.stroke()
      c.translate(dx, dz)
      c.save()
      c.rotate(-friend.yaw)
      c.beginPath()
      c.moveTo(0, -19)
      c.lineTo(7, -9)
      c.arc(0, 0, 12, -0.92, Math.PI + 0.92)
      c.closePath()
      c.fillStyle = markerColor(friend.slot)
      c.fill()
      c.stroke()
      c.restore()
      c.fillStyle = '#152d30'
      c.font = '750 13px "Onest Variable", sans-serif'
      c.textAlign = 'center'
      c.fillText(friend.slot + 1, 0, 5)
      c.restore()
    }
  }
  return { point, unproject, view, reveal, zoom, home, resize, draw, onto, people, constrain, textWidth, streets, heights }
}
