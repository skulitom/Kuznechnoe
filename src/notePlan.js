import { angle, level, powerHouse, room } from './powerHousePlan.js'
import { powerEntry, powerPoint } from './substationPlan.js'
import { pitch, stairBay } from './stairPlan.js'

const walls = {
  // A point on the face of the wall and the way it looks.
  board: [-142.8, -252.139, -.0139], bus: [-57.174, -117.326, 2.344], centre: [1043.163, 378.269, -2.1697], forest: [1060.881, 318.234, .9452],
  grocery: [806.228, 1007.452, 2.2175], market: [1320.086, 12.942, .8446], hut: [-805.055, -1537.724, -.2547], shed: [-799.872, -1533.781, -.2553],
  boxes: [1212.316, 86.686, -.3805], landing: [1211.061, 89.282, 2.7611],
  tickets: [798.933, 1071.335, 2.1857],
  // Clear of the battery door at 14.2, on the green paint below the whitewash.
  hall: [...powerHouse.point(12.45, 1.95), Math.PI - angle],
  everest: [-60.8286, -263.7483, -.9307],
  duty: [...powerHouse.point(4.78, room.front), Math.PI - angle],
  yard: [...powerPoint(-1.65, -.051), Math.PI - powerEntry.angle],
}
// Battens stand out from the huts.
const proud = new Set(['hut', 'shed', 'forest', 'centre'])
const indoors = new Set(['boxes', 'landing', 'tickets', 'everest', 'duty', 'hall'])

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

// One hand, four places. Slashes mark the breaks in the handwriting.
export const scribbles = [
  { id: 'knock', ...onWall('landing', -.12), step: 32, y: stairBay.sill + 2 * pitch + 1.56,
    words: ['Я спрятал ложку./Всё равно стучит./Два раза.', 'I hid the spoon./It still taps./Twice.'] },
  { id: 'seat', ...onWall('tickets', -1.18), y: 12.5,
    words: ['Я ехал один./Мы оба сидели/на моём месте.', 'I rode alone./We both sat/in my seat.'] },
  { id: 'line', ...onWall('hall', 0), y: level + 1.19,
    words: ['Здесь утро./В трубке ночь./Я там сплю.', 'Morning here./Night on the line./I’m asleep there.'] },
  { id: 'june', ...onWall('shed', .1), y: 45.7,
    words: ['Я сжёг июнь./В пепле опять/четырнадцатое.', 'I burned June./Found the 14th/in the ashes.'] },
].map(note => ({ ...note, scribble: true }))

export const wallWriting = [...sketches, ...scribbles]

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
