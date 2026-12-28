import { story } from './gameMode.js'
import { benches, following, road } from './haulRoute.js'
import { tr } from './language.js'
import { knowsRecorder, knowsRoute } from './questTracker.js'
import { surveyPoint } from './surveyPlan.js'
import { topOf } from './summitPlan.js'

const line = points => points.map(([x, z]) => ({ x, z }))
// The address on the receipt is a bearing. The reverse is a rubbing
// of the actual rounds. Keep the line in the gap beside the school gate.
const fromShop = line([
  [1185.89, 112.987], [1186.8, 95], [1087.5, 64.4], [1033.2, 19.5],
  [1066.3, -69.3], [1067.3, -78.5], [1056, -98.6], [1056.3, -108.4], [1084.1, -180.9],
  [981.3, -219.4], [1047.4, -395.3], [1037.7, -400.5], [1034, -402], [1035, -414],
  [1034, -419], [1027, -430], [990, -469], [973, -488], [962, -496],
])
const up = line([[943, -508], [957.5, -548], [962, -548]])
export const schoolRun = [...fromShop, ...up, topOf('school')]
const bend = { x: 844, z: -555.9 }
const stadium = [...line([[846.12, -425.32], [868.38, -519.11]]), bend]
const lane = [fromShop.at(-1), ...line([[926.8, -505.7], [921, -515.6]]), bend]
const aroundStaff = [...line([[953, -1518], [954, -1520]]), surveyPoint]
const slope = [{ x: 1000, z: -1488 }, ...aroundStaff]
const haul = [bend, ...line([[762.5, -594.8], [760.75, -600], [813.4, -699.1],
  [848.8, -755.3], [916, -899], [906.8, -903.8], [875.1, -912.8], [842.7, -940.9]]),
  ...road.slice(0, 3).reverse(), ...benches.slice(1, 5).reverse(), ...aroundStaff]
export const stadiumRun = [...stadium.slice(0, -1), ...haul]
export const haulRun = [...lane.slice(0, -1), ...haul]

export function collectionInk(s, bag) {
  if (!story() || !bag.neural || !bag.paperSeen?.('receipt', true)) return false
  return s.paper === 'receipt' || !knowsRecorder(s.discoveries) && !knowsRoute(s.discoveries)
}

function stop(at) {
  const i = schoolRun.indexOf(at)
  if (i < 0) {
    if (aroundStaff.includes(at)) return tr('Самописец', 'Recorder')
    if (benches.includes(at)) return tr('Уступ карьера', 'Quarry bench')
    if (road.includes(at)) return tr('Карьерная дорога', 'Haul road')
    if (at === stadium[1] || at === bend) return tr('За воротами', 'Far goal')
    return tr('Тропа за школой', 'School trail')
  }
  if (i <= 3) return tr('От магазина', 'Shop lane')
  if (i <= 7) return tr('Гагарина', 'Gagarina')
  if (i === 8) return tr('Юбилейная', 'Yubileynaya')
  if (i === 9) return tr('Баня', 'Bathhouse')
  if (i === 10) return tr('Пионерская', 'Pionerskaya')
  if (i <= 14) return tr('Калитка', 'School gate')
  if (i <= 18) return tr('За школой', 'Behind school')
  return tr('Скала у школы', 'School rock')
}

export function collectionTurn(s) {
  const { x, z } = s
  if (!(x > 698 && x < 1230 && z > -1560 && z < 145)) return
  const hill = schoolRun.at(-1)
  if (Math.hypot(x - hill.x, z - hill.z) <= 1.45) return { at: hill, title: stop(hill) }
  if (Math.hypot(x - surveyPoint.x, z - surveyPoint.z) < 1.6) return
  if (x > 953 && z < -1475) {
    const last = following(s, slope, 12, 1.6)
    if (last) return { at: last.at, title: stop(surveyPoint) }
  }
  const town = following(s, schoolRun, 36, 1.45, 2)
  // The two paths out of the drive diverge slowly. Prefer the hill
  // until the walker has actually turned west towards the stadium.
  const west = following(s, haulRun, 28, 1.6)
  const pitch = following(s, stadiumRun, 28, 1.6)
  const path = !west || pitch && pitch.distance < west.distance ? pitch : west
  const way = town && (!path || town.distance <= path.distance + 1.75) ? town : path
  return way && { at: way.at, title: stop(way.at) }
}

// Laying the slip on the glass fits the whole drawing. Opening the map
// normally still centres on the player at street scale.
export function collectionFrame(width, height) {
  const points = [...schoolRun, ...haulRun, ...stadium]
  const xs = points.map(at => at.x), zs = points.map(at => at.z)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...zs), bottom = Math.max(...zs)
  const space = height < 420 ? 65 : 90
  const scale = Math.max(.05, Math.min((width - 150) / (right - left), (height - 2 * space) / (bottom - top)))
  return { x: (left + right) / 2, z: (top + bottom) / 2 - .02 * height / scale, scale }
}

// Ink sits on top of the dark glass. It reveals no ground, pins or
// unvisited streets. The same line fits the full map and the portable.
export function drawCollection(c, scale, small = false) {
  c.save()
  c.lineJoin = c.lineCap = 'round'
  function route(points, colour, width) {
    c.beginPath()
    for (const p of points) c.lineTo(p.x, p.z)
    c.strokeStyle = '#142e37dc'
    c.lineWidth = (width + 2.1) / scale
    c.stroke()
    c.strokeStyle = colour
    c.lineWidth = width / scale
    c.setLineDash([6 / scale, 3 / scale])
    c.stroke()
    c.setLineDash([])
  }
  const post = '#ffe4a6', blue = '#80e2d5'
  route(stadium, blue, 1.85)
  route(haulRun, blue, 1.85)
  route(schoolRun, post, 2.5)
  function seal({ x, z }, n, colour) {
    c.save()
    c.translate(x, z)
    const radius = small ? 10 : 13
    c.scale(1 / scale, 1 / scale)
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.fillStyle = colour
    c.fill()
    c.strokeStyle = '#142e37'
    c.lineWidth = 2
    c.stroke()
    c.fillStyle = '#142e37'
    c.font = 'bold ' + radius + 'px monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(n, 0, .75)
    c.restore()
  }
  seal(schoolRun.at(-1), '24', post)
  seal(surveyPoint, '7', blue)
  c.restore()
}
