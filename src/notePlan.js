import { angle, level, powerHouse, room } from './powerHousePlan.js'
import { powerEntry, powerPoint } from './substationPlan.js'
import { byBed, chalkSnow, copiedChalk, earlierReading, witnessWords } from './observerPlan.js'
import { halfWidth, pitch, stairBay, stairPoint } from './stairPlan.js'

const walls = {
  // A point on the face of the wall and the way it looks.
  board: [-142.8, -252.139, -.0139], bus: [-57.174, -117.326, 2.344], centre: [1043.163, 378.269, -2.1697], forest: [1060.881, 318.234, .9452],
  grocery: [806.228, 1007.452, 2.2175], market: [1320.086, 12.942, .8446], hut: [-805.055, -1537.724, -.2547], shed: [-799.872, -1533.781, -.2553],
  boxes: [1212.316, 86.686, -.3805], landing: [1211.061, 89.282, 2.7611],
  opposite: [...stairPoint(-halfWidth, -1.05), Math.PI / 2 - stairBay.angle],
  tickets: [798.933, 1071.335, 2.1857],
  // Clear of the battery door at 14.2, on the green paint below the whitewash.
  hall: [...powerHouse.point(12.45, 1.95), Math.PI - angle],
  everest: [-60.8286, -263.7483, -.9307],
  duty: [...powerHouse.point(4.78, room.front), Math.PI - angle],
  yard: [...powerPoint(-1.65, -.051), Math.PI - powerEntry.angle],
}
// Battens stand out from the huts.
const proud = new Set(['hut', 'shed', 'forest', 'centre'])
const indoors = new Set(['boxes', 'landing', 'opposite', 'tickets', 'everest', 'duty', 'hall'])

// Where a sheet of paper hangs that is so far to the right along a wall.
export function onWall(wall, along, out = proud.has(wall) ? .036 : .012) {
  const [x, z, face] = walls[wall]
  return { wall, indoors: indoors.has(wall), face, x: x + along * Math.cos(face) + out * Math.sin(face), z: z - along * Math.sin(face) + out * Math.cos(face) }
}

export const sketches = [
  { id: 'air', words: ['ВТ 14 ИЮН · 00481', 'TU 14 JUN · 00481'], ...onWall('landing', .1), step: 16, y: 31.6 },
  { id: 'call', words: ['06:00 · Свет мигнул', '06:00 · Lights flickered'], ...onWall('boxes', -.1, .04), y: 28.5 },
  { id: 'shift', words: ['Ночью путь короче.', 'Shorter by night.'], ...onWall('duty', 0), y: level + 1.52 },
  { id: 'ice', words: ['Пруд на Зелёной.', 'Zelyonaya pond.'], ...onWall('yard', 0), y: 19.385 },
].map(note => ({ ...note, sketch: true, paper: 'squared' }))

// One hand in five places. Slashes mark the breaks in the handwriting.
export const scribbles = [
  { id: 'knock', ...onWall('landing', -.12), step: 32, y: stairBay.sill + 2 * pitch + 1.56,
    words: ['Я спрятал ложку./Всё равно стучит./Два раза.', 'I hid the spoon./It still taps./Twice.'] },
  { id: 'seat', ...onWall('tickets', -1.18), y: 12.5,
    words: ['Я ехал один./Мы оба сидели/на моём месте.', 'I rode alone./We both sat/in my seat.'] },
  { id: 'line', ...onWall('hall', 0), y: level + 1.19,
    words: ['Здесь утро./В трубке ночь./Я там сплю.', 'Morning here./Night on the line./I’m asleep there.'] },
  { id: 'june', ...onWall('shed', .1), y: 45.7,
    words: ['Я сжёг июнь./В пепле опять/четырнадцатое.', 'I burned June./Found the 14th/in the ashes.'] },
  { id: 'count', wall: 'ruins', ...byBed(-.37, 27.52),
    words: ['Ставлю черту./Утром их две./Я сплю один.', 'I cut one line./I wake to two./I sleep alone.'] },
  { id: 'hiss', ...onWall('landing', -.05), step: 32, y: stairBay.sill + 2 * pitch + .8, since: 2,
    words: ['В руинах/шипит радио./Без батареек.', 'In the ruins/the radio hisses./No batteries.'] },
  { id: 'witness', wall: 'ruins', ...byBed(.72, 27.49), since: 3,
    words: ['В шесть/в твоём окне/снова свет.', 'At six/your window/lights up again.'] },
  { id: 'reply', ...onWall('opposite', 0), step: 32, y: stairBay.sill + 2 * pitch + 1.56,
    words: ['Копия уничтожена./Так мне/сказали.', 'Copy destroyed./That’s what/they told me.'] },
].map(note => ({ ...note, scribble: true }))

export const wallWriting = [...sketches, ...scribbles]

// The same rule governs the wall, close-up and prompt. A late visitor can
// find the line about the lit window even before leaving a personal trace.
export function writtenYet(note, s) {
  if (note.id === 'reply') return !!copiedChalk(s)
  return !note.since || s.watch?.day >= note.since || (note.id === 'witness' && !!earlierReading(s))
}

const across = ['Копия на лестнице./Напротив/ложки.', 'Your copy is/on the stairs./Opposite the spoon.']
const snow = ['Ты стёр рисунок./У меня в комнате/пошёл снег.', 'You rubbed it out./It snowed/in my room.']

export function wallWords(note, s) {
  if (note.id === 'count' && copiedChalk(s)) return across
  if (note.id === 'reply' && chalkSnow(s)) return snow
  const first = note.id === 'witness' && earlierReading(s)
  return first ? witnessWords(first) : note.words
}

// Break the words into lines, as large as they fit on the paper.
export function layOut(words, width, height, measure) {
  for (let size = 52; ; size -= 2) {
    const lines = []
    for (const part of words.split('/')) part.split(' ').forEach((word, i) => {
      const next = lines.at(-1) + ' ' + word
      if (i && measure(next, size) <= width) lines[lines.length - 1] = next
      else lines.push(word)
    })
    if (size <= 16 || (lines.length * size * 1.14 <= height && lines.every(line => measure(line, size) <= width))) return { size, lines }
  }
}
