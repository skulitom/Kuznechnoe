import { aboard, bearing, express, railLocal } from './stationPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { depot, planCoordinates } from './plazas.js'

// Transcribed in the order printed on the supplied railway diagram.
// The branch is listed from its junction outwards, so it reads bottom to top.
export const finlandLine = [
  ['Кузнечное', 'Kuznechnoe'],
  ['152 км', '152 km'],
  ['Капеасалми', 'Kapeasalmi'],
  ['Приозерск', 'Priozersk'],
  ['Синево', 'Sinevo'],
  ['Мюллюпельто', 'Myullyupelto'],
  ['Отрадное', 'Otradnoye'],
  ['Суходолье', 'Sukhodolye'],
  ['Громово', 'Gromovo'],
  ['Лосево', 'Losevo'],
  ['Петяярви', 'Petyayarvi'],
  ['79 км', '79 km'],
  ['Сосново', 'Sosnovo'],
  ['69 км', '69 km'],
  ['67 км', '67 km'],
  ['Орехово', 'Orekhovo'],
  ['Лемболово', 'Lembolovo'],
  ['54 км', '54 km'],
  ['Васкелово', 'Vaskelovo'],
  ['47 км', '47 km'],
  ['Грузино', 'Gruzino'],
  ['39 км', '39 km'],
  ['Пери', 'Peri'],
  ['Осельки', 'Oselki'],
  ['Кавголово', 'Kavgolovo'],
  ['Токсово', 'Toksovo'],
  ['Кузьмолово', 'Kuzmolovo'],
  ['Капитолово', 'Kapitolovo'],
  ['Лаврики', 'Lavriki'],
  ['Девяткино', 'Devyatkino'],
  ['Мурино', 'Murino'],
  ['Депо Ручьи', 'Depo Ruchyi'],
  ['Ручьи', 'Ruchyi'],
  ['Пискаревка', 'Piskarevka'],
  ['Кушелевка', 'Kushelevka'],
  ['Финляндский вокзал', 'Finland Station'],
]
export const ladogaLine = [
  ['Ржевка', 'Rzhevka'],
  ['Пост Ковалево', 'Post Kovalevo'],
  ['Ковалево', 'Kovalevo'],
  ['Бернгардовка', 'Berngardovka'],
  ['Всеволожская', 'Vsevolozhskaya'],
  ['Мельничный ручей', 'Melnichny Ruchey'],
  ['Романовка', 'Romanovka'],
  ['Корнево', 'Kornevo'],
  ['Проба', 'Proba'],
  ['Рахья', 'Rakhya'],
  ['Ириновка', 'Irinovka'],
  ['Борисова Грива', 'Borisova Griva'],
  ['Ваганово', 'Vaganovo'],
  ['44 км', '44 km'],
  ['Ладожское Озеро', 'Ladozhskoye Ozero'],
]
const junction = finlandLine.findIndex(([ru]) => ru === 'Пискаревка')
const redInk = new Set(['Кузнечное', 'Приозерск', 'Сосново', 'Васкелово', 'Девяткино',
  'Финляндский вокзал', 'Мельничный ручей', 'Ладожское Озеро'])

// A small travel print in the space above the branch. The train is the red
// six-car set in the scene. Keep the line drawing legible on a carriage wall.
function vignette(c) {
  const ink = '#1e394c', red = '#cd392f', cream = '#fff3db'
  c.save()
  c.translate(188, 75)
  c.beginPath()
  c.arc(105, 105, 103, 0, Math.PI * 2)
  c.clip()
  function path(color, d, stroke = 0) {
    const shape = new Path2D(d)
    if (stroke) {
      c.lineWidth = stroke
      c.strokeStyle = color
      c.stroke(shape)
    } else {
      c.fillStyle = color
      c.fill(shape)
    }
  }
  c.fillStyle = '#c7e1e1'
  c.fillRect(0, 0, 210, 210)
  c.fillStyle = '#ffce76'
  c.beginPath()
  c.arc(136, 59, 39, 0, Math.PI * 2)
  c.fill()
  path(cream, 'M5 47H101L92 44H5 M88 66H204L185 62H130 M137 75H211V73H146')
  path('#68969d', 'M0 76Q51 55 103 87T213 82V149H0')
  for (let j = 0; j < 45; j++) {
    const x = j * 5, y = 107 + 11 * Math.sin(0.04 * x), h = 8 + 16 * Math.cos(1.3 * x) ** 2
    path('#386375', `M${x} ${y - h}l-5 ${h}h10Z`)
  }
  path('#427587', 'M0 104H220V146H0')
  path('#ffd883', 'M85 106H160L112 109H97 M134 112H192L144 115')
  path(ink, 'M0 150L219 133V217H0')
  path('#96b6bd', 'M0 166L217 134V139L0 207')
  path(cream, 'M0 174L217 134V135L0 181 M11 219L214 136L217 137L35 219')
  for (const x of [11, 61, 188]) {
    const y = x === 188 ? 56 : 25
    path(ink, `M${x} ${y}v110m-11 -96h34`, 2)
  }
  path(ink, 'M0 13Q67 59 215 75 M0 36L218 79 M61 40L85 54V31 M85 54L101 73L109 61L96 46M78 29L101 33', 1.6)
  // Foreshortened coaches, cab, destination glass and paired lamps.
  path(ink, 'M92 71L214 110V138L92 161Z')
  path('#e8e5d7', 'M100 82L217 113V132L100 147')
  for (let i = 0; i < 10; i++) {
    const k = 0.84 ** i, x = 230 - 120 * k
    c.fillStyle = i % 3 === 0 ? red : ink
    c.fillRect(x, 122 - (i % 3 === 0 ? 35 : 24) * k, 13 * k, (i % 3 === 0 ? 60 : 31) * k)
  }
  path(ink, 'M23 135L38 83Q43 65 64 65L95 70Q105 72 108 86V154L93 173L24 167Z')
  path(red, 'M21 128L36 88Q41 78 61 78L105 83L92 139V148L22 145Z M26 153L92 157V168L30 164')
  path(ink, 'M36 118L44 88L68 87L61 118Z M67 118L74 87L99 89L91 119Z')
  path('#6094a2', 'M38 116L44 93L63 92Z M69 116L75 92L95 94Z')
  path(cream, 'M27 134H91L87 139H25Z')
  for (const x of [35, 81]) {
    c.fillStyle = '#ffcf6b'
    c.beginPath()
    c.arc(x, 133, 4.5, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

// Both rendering and the interaction prompt use the same wall positions.
export const hallPoster = { x: -5.151, w: 1.82 }
export function carPoster(car, dir) {
  return { x: (dir < 0 ? car.a : car.b) - dir * 0.112, w: dir * 1.03 }
}

export function nearDiagram(s) {
  if (s.mode !== 'walk' || s.seat || s.jump || s.target || Math.abs(s.pitch) > 0.6) return false
  function facing(dx, dw, angle) {
    const d = Math.hypot(dx, dw)
    const yaw = s.yaw + angle
    return d < 2.95 && -(dx * Math.sin(yaw) + dw * Math.cos(yaw)) > 0.94 * d
  }
  const car = aboard(s.x, s.z)
  if (car) {
    const [u, w] = railLocal(s.x, s.z)
    const dir = u < (car.a + car.b) / 2 ? -1 : 1
    const sign = carPoster(car, dir)
    // Only the saloon side has a printed map.
    return (sign.x - u) * dir > 0 && facing(sign.x - u, sign.w + express.w - w, bearing)
  }
  if (inTicketOffice(s.x, s.z)) {
    const [u, w] = planCoordinates(depot, s.x, s.z)
    return u > hallPoster.x && facing(hallPoster.x - u, hallPoster.w - w, depot.angle)
  }
  return false
}

const width = 420, height = 644, scale = 3
export const paperAspect = width / height
function draw(c, en) {
  const paper = '#fffaf0', navy = '#182e42', red = '#bd302c'
  c.save()
  c.scale(scale, scale)
  c.fillStyle = paper
  c.fillRect(0, 0, width, height)
  c.fillStyle = red
  c.fillRect(0, 0, width, 47)
  c.textBaseline = 'middle'
  c.fillStyle = paper
  c.textAlign = 'center'
  c.font = 'bold 21px Arial, sans-serif'
  c.fillText(en ? 'Kuznechnoe   →   St Petersburg' : 'Кузнечное   →   Санкт-Петербург', 210, 25, 384)
  vignette(c)
  c.fillStyle = navy
  c.font = 'bold 12px Arial, sans-serif'
  c.fillText(en ? 'FINLAND STATION  •  ST PETERSBURG' : 'САНКТ-ПЕТЕРБУРГ  •  ФИНЛЯНДСКИЙ ВОКЗАЛ', 292, 297, 222)
  c.textAlign = 'left'
  const top = 66, step = 16, left = 23, right = 226
  const fork = top + junction * step
  const last = top + (finlandLine.length - 1) * step
  c.strokeStyle = navy
  c.lineWidth = 2.7
  c.beginPath()
  c.moveTo(left, top)
  c.lineTo(left, last)
  c.font = 'bold 13.8px Arial, sans-serif'
  c.moveTo(left + 20 + c.measureText(finlandLine[junction][en ? 1 : 0]).width, fork)
  c.lineTo(right - 15, fork)
  c.lineTo(right, fork - 15)
  c.lineTo(right, fork - step * (ladogaLine.length + 1))
  c.stroke()
  function stop(pair, x, y, terminal) {
    c.fillStyle = navy
    c.fillRect(x, y - 1.24, 7, 2.48)
    if (terminal) {
      c.beginPath()
      c.arc(x, y, 4.8, 0, Math.PI * 2)
      c.fillStyle = paper
      c.fill()
      c.stroke()
    }
    c.fillStyle = redInk.has(pair[0]) ? red : navy
    c.font = terminal ? 'bold 15px Arial, sans-serif' : 'bold 13.8px Arial, sans-serif'
    c.fillText(pair[en ? 1 : 0], x + 14, y + 0.65, 169)
  }
  finlandLine.forEach((pair, i) => stop(pair, left, top + i * step, i === 0 || i === finlandLine.length - 1))
  ladogaLine.forEach((pair, i) => stop(pair, right, fork - (i + 2) * step, i === ladogaLine.length - 1))
  c.restore()
}

// The same texture is shared by both ends of every car and the waiting room.
let sheet
export function railSheet(surface) {
  return sheet ??= surface(width * scale, height * scale, c => draw(c, false))
}

export function readDiagram(canvas, en) {
  const lang = en ? 1 : 0
  canvas.lang = en ? 'en' : 'ru'
  canvas.width = width * scale
  canvas.height = height * scale
  draw(canvas.getContext('2d'), en)
  const list = stops => stops.map(pair => pair[lang]).join(', ')
  const branch = en ? 'Branch from Piskarevka' : 'Ветка от Пискаревки'
  canvas.setAttribute('aria-label', list(finlandLine) + '. ' + branch + ' — ' + list(ladogaLine))
}
