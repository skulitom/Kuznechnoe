import { dryStrip, highMeadow, pinePaths } from './ridgeClearings.js'
import { cutThroughs } from './pioneerGreen.js'
import { mapStadium } from './stadiumSurface.js'
import { basin, potRings, courtPaving, beds } from './fountainPlan.js'
import { yardLane, yardTracks, yardFences, novSheds, workshopRows } from './novYards.js'
import { stopPad, stopBay, stopShelter, townSign, stopPole } from './entrancePlan.js'
import { mast, radioHut, hutPath, brickHouse, brickPath, workshop, yardEntry, blueStop, platform, layBy } from './mastPlan.js'
import { walks, seats, press, blueBooth } from './retailPlan.js'
import { fairDrive, fairPaving, counters, kioskId, pavilions } from './fairPlan.js'
import { highTrack, woodlandRoad, turnToRock, ledge, pineBasin, pineTrail } from './eastRidge.js'
import { joinMarsh } from './railMarsh.js'
import { streamWidth } from './streams.js'
import { market, marketApron, storeShed, serviceApron, docks, centre, stairways, platformRadius, flags } from './novostroyekPlan.js'
import { paths as bankPaths, ascents } from './novostroyekAscent.js'
import { pondHuts, pondPaths, pondFences } from './forestPondPlan.js'
import { gardenHouses, workshops, greenBox } from './railPlots.js'
import { gardenRoofs } from './stationGardens.js'
import { gardens } from './allotmentPlan.js'
import { hillPaths } from './lookout.js'
import { forestTracks, footprint, isSpur } from './forestPlan.js'
import { patches as shorePatches } from './shoreAccess.js'
import { beachPlan } from './beach.js'
import { bounds } from './walk.js'
import { clamp } from './landscape.js'
import { streetName, tr } from './language.js'
function hillshade(H) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 1400
  const ctx = sheet.getContext('2d')
  const pixels = ctx.createImageData(1400, 1400)
  // Directional relief, lit from the northwest. The map shares the walking grid.
  for (let row = 0; row < 1400; row++)
    for (let col = 0; col < 1400; col++) {
      const x = col * 4 - 2798,
        z = row * 4 - 2798
      const dx = (H(x + 4, z) - H(x - 4, z)) / 8,
        dz = (H(x, z + 4) - H(x, z - 4)) / 8
      const i = (row * 1400 + col) * 4
      const s = clamp((dx + dz) * 0.8, -0.52, 0.52)
      pixels.data[i] = s > 0 ? 255 : 20
      pixels.data[i + 1] = s > 0 ? 253 : 46
      pixels.data[i + 2] = s > 0 ? 224 : 63
      pixels.data[i + 3] = Math.abs(s) * 137
    }
  ctx.putImageData(pixels, 0, 0)
  return sheet
}
function roadLabels(roads) {
  const labels = []
  for (const [line, width, , name] of roads) {
    if (width < 4 || !name) continue
    let length = 0
    const offsets = [0]
    for (let i = 1; i < line.length; i++) {
      length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
      offsets.push(length)
    }
    function sample(d) {
      const i = offsets.findIndex((v) => v >= d)
      const a = line[i - 1],
        b = line[i],
        t = (d - offsets[i - 1]) / (offsets[i] - offsets[i - 1])
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    const count = Math.max(1, Math.round(length / 570))
    for (let j = 0; j < count; j++) {
      const d = (length * (j + 0.5)) / count
      const r = Math.min(37, d * 0.65)
      const [x, z] = sample(d),
        a = sample(d - r),
        b = sample(d + r)
      let angle = Math.atan2(b[1] - a[1], b[0] - a[0])
      if (Math.cos(angle) < 0) angle += Math.PI
      labels.push([name, x, z, angle, length / count, width])
    }
  }
  return labels.sort((a, b) => b[5] - a[5] || b[4] - a[4])
}
export function atlas(canvas, data, H) {
  const labels = roadLabels(data.roads)
  const shore = beachPlan(data.beach)
  let relief
  const c = canvas.getContext('2d')
  const view = { x: 175, z: -304, scale: 1 }
  function home() {
    view.x = 175
    view.z = -302
    view.scale = Math.max(0.105, Math.min((innerWidth - 100) / 2800, (innerHeight - 265) / 3200))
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
  function zoom(s, x = innerWidth / 2, y = innerHeight / 2) {
    const [a, b] = unproject(x, y)
    view.scale = clamp(view.scale * s, 0.09, 6)
    const [X, Z] = unproject(x, y)
    view.x += a - X
    view.z += b - Z
  }
  const rockAccess = [turnToRock, ledge]
  const paths = new Map()
  function path(line) {
    if (!paths.has(line)) {
      let p = new Path2D()
      for (const [x, z] of line) p.lineTo(x, z)
      paths.set(line, p)
    }
    return paths.get(line)
  }
  function draw(state, locate, friend) {
    const d = Math.min(devicePixelRatio, 2),
      s = view.scale
    if (canvas.width !== Math.floor(innerWidth * d) || canvas.height !== Math.floor(innerHeight * d)) {
      canvas.width = innerWidth * d
      canvas.height = innerHeight * d
    }
    view.x = clamp(view.x, -2200, 2200)
    view.z = clamp(view.z, -2200, 2200)
    c.setTransform(d, 0, 0, d, 0, 0)
    c.fillStyle = '#d8e4cd'
    c.fillRect(0, 0, innerWidth, innerHeight)
    c.translate(innerWidth / 2, innerHeight * 0.48)
    c.scale(s, s)
    c.translate(-view.x, -view.z)
    c.lineJoin = c.lineCap = 'round'
    const fill = (p, color) => {
      c.fillStyle = color
      c.fill(path(p))
    }
    const stroke = (p, color, w) => {
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke(path(p))
    }
    const colors = [
      '',
      '#a1c19d',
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
    fill(pineBasin, '#b5c994')
    fill(highMeadow, '#d9dda3')
    relief ??= hillshade(H)
    c.drawImage(relief, -2800, -2800, 5600, 5600)
    for (const [, p, holes] of data.lakes.map(joinMarsh)) {
      fill(p, '#78b8d2')
      stroke(p, '#5aaac8', 0.7 / s)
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
      fill(
        marketApron.map(([x, z]) => market.point(x, z)),
        '#ddd6ce',
      )
      fill(serviceApron.map(([x, z]) => market.point(x, z)), '#ccc7c0')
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
    for (const [line, w, dirt] of data.roads) {
      if (w < 2 && s < 0.22) continue
      let size = Math.max(w, (w >= 5 ? 2.85 : 1.1) / s)
      if (w >= 5) stroke(line, '#b9af98', size + 1.3 / s)
      if (fairDrive(line) && s > .52) continue
      if (isSpur(line)) continue
      if (highTrack(line)) {
        c.setLineDash([4.9 / s, 3.1 / s])
        stroke(line, '#956f49', Math.max(1.62 / s, 1.85))
        stroke(rockAccess, '#956f49', Math.max(1.3 / s, 1.21))
        c.setLineDash([])
        continue
      }
      const turnout = line[0][0] === -814.8 && line[0][1] === -1589.6
      stroke(line, dirt || yardLane(line) || woodlandRoad(line) || turnout ? '#f6e3bf' : '#fffff5', size)
    }
    if (s > 0.52) {
      for (const path of pondPaths) stroke(path, '#f6e3bf', 1.47)
      if (s > 1.6) {
        for (const { point, w } of pondFences) stroke([point(-w / 2, 0), point(w / 2, 0)], '#928a73', 0.8 / s)
      }
      for (const path of cutThroughs) stroke(path, '#f6e3bf', 1.03)
      for (const ring of stopBay) fill(ring, '#fffef2')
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
      c.fillRect(stopPole.x-2/s,stopPole.z-2/s,4/s,4/s)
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
        angle,
      } of shore.fence) {
        c.beginPath()
        c.strokeStyle = '#386683'
        c.lineWidth = 1.4 / s
        c.moveTo(x, z)
        c.lineTo(x + len * Math.cos(angle), z + len * Math.sin(angle))
        c.stroke()
      }
      if (s > 1.8) {
        for (const [x, z] of data.beach.bench) {
          c.fillStyle = '#976c46'
          c.fillRect(x - 1, z - 0.28, 2, 0.56)
        }
        for (const [x, z] of data.beach.dressing_room) {
          c.fillStyle = '#3180b1'
          c.fillRect(x - 1.12, z - 0.8, 2.24, 1.6)
        }
        for (const [x, z] of data.beach.beachvolleyball) {
          c.save()
          c.translate(x, z)
          c.rotate(0.251)
          c.fillStyle = '#f5e0b5'
          c.fillRect(-8, -4, 16, 8)
          c.fillStyle = '#997e4c'
          c.fillRect(-0.13, -4.6, 0.26, 9.2)
          c.restore()
        }
      }
    }
    if (s > 0.62) {
      for (const path of bankPaths) stroke(path, '#b79c7f', 1.05)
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
        ...gardens, ...gardenRoofs, ...gardenHouses, ...workshops, greenBox, ...novSheds, ...pondHuts, storeShed,
      ]) {
        fill(ring, tunnel ? '#cad4cd' : '#a59081')
        stroke(ring, '#8d8175', 0.55 / s)
      }
    if (s > 1)
      for (const { wall, mid, width, depth } of docks) {
        const l = mid - width / 2, r = mid + width / 2
        fill([wall.point(l, 0), wall.point(l, depth), wall.point(r, depth), wall.point(r, 0)], '#998f83')
      }
    if (s > 0.18)
      for (const [id, p] of data.buildings) {
        if (id === kioskId) {
          for (const k of pavilions) fill(k.ring, '#968171')
          continue
        }
        fill(p, '#b6a798')
        stroke(p, '#a08f7c', 0.55 / s)
      }
    for (const [p, high] of data.lines)
      if (high) {
        c.setLineDash([3 / s, 3 / s])
        stroke(p, '#8f887a', 0.95 / s)
        c.setLineDash([])
      }
    stroke(data.route, '#fffef0', 6 / s)
    stroke(data.route, '#d97831', 3.2 / s)
    c.setLineDash([1 / s, 13 / s])
    stroke(data.route, '#fff4ca', 1.7 / s)
    c.setLineDash([])
    if (s > 0.4) {
      c.textAlign = 'center'
      c.fillStyle = '#55584c'
      c.strokeStyle = '#fffef2'
      c.lineWidth = 3 / s
      c.font = '500 ' + 12 / s + 'px "Onest Variable",sans-serif'
      const used = []
      for (const [name, x, z, a, length] of labels) {
        const t = streetName(name)
        const [u, v] = point(x, z)
        if (u < 0 || v < 0 || u > innerWidth || v > innerHeight || length * s < t.length * 7.5) continue
        if (used.some(([left, top]) => Math.hypot(u - left, v - top) < 115)) continue
        used.push([u, v])
        c.save()
        c.translate(x, z)
        c.rotate(a)
        c.strokeText(t, 0, 0)
        c.fillText(t, 0, 0)
        c.restore()
      }
    }
    if (state.picking) {
      const { west, east, north, south } = bounds
      c.beginPath()
      c.rect(-50000, -50000, 100000, 100000)
      c.rect(west, north, east - west, south - north)
      c.fillStyle = 'rgba(9,34,37,.45)'
      c.fill('evenodd')
      c.setLineDash([5 / s, 5 / s])
      c.lineWidth = 2 / s
      c.strokeStyle = '#245552'
      c.stroke()
      c.setLineDash([])
    }
    if (locate) {
      c.beginPath()
      c.arc(state.x, state.z, 6 / s, 0, Math.PI * 2)
      c.fillStyle = '#156b83'
      c.fill()
      c.lineWidth = 2 / s
      c.strokeStyle = 'white'
      c.stroke()
    }
    if (friend) {
      c.save()
      c.translate(friend.x, friend.z)
      c.scale(1 / s, 1 / s)
      const name = tr('Друг', 'Friend')
      c.font = '650 12px "Onest Variable", sans-serif'
      const width = c.measureText(name).width + 18
      c.fillStyle = '#152d30'
      c.beginPath()
      c.roundRect(-width / 2, -42, width, 23, 11)
      c.fill()
      c.fillStyle = 'white'
      c.textAlign = 'center'
      c.fillText(name, 0, -26)
      c.rotate(-friend.yaw)
      c.beginPath()
      c.moveTo(0, -14)
      c.lineTo(10, 9)
      c.lineTo(0, 6)
      c.lineTo(-10, 9)
      c.closePath()
      c.fillStyle = '#d86325'
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = 'white'
      c.stroke()
      c.restore()
    }
  }
  return { point, unproject, view, zoom, home, draw }
}
