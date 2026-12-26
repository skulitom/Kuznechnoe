import { hutEnd, onHut, trackSide } from './heavyPlan.js'
import { angle, level, powerHouse, room } from './powerHousePlan.js'
import { powerEntry, powerPoint } from './substationPlan.js'

// Handwritten notes, small adverts and price cards about the town. Some answer
// one another from the other end of it, and they name nobody.
//
// Each line is an id, the paper it is on, the words in Russian and in English,
// the wall, how far to the right along it, and the height of its middle. A new
// line starts at /, and _ keeps two words together.
const walls = {
  // A point on the face of the wall and the way it looks.
  board: [-142.8, -252.139, -.0139], bus: [-57.174, -117.326, 2.344], centre: [1043.163, 378.269, -2.1697], forest: [1060.881, 318.234, .9452],
  grocery: [806.228, 1007.452, 2.2175], market: [1320.086, 12.942, .8446], hut: [-805.055, -1537.724, -.2547], shed: [-799.872, -1533.781, -.2553],
  counter: [1190.734, 58.023, -.3666], boxes: [1212.316, 86.686, -.3805], landing: [1211.061, 89.282, 2.7611],
  tickets: [799.016, 1071.276, 2.1857], hutEnd: [...Object.values(onHut(1.35, -6.25)), hutEnd], vent: [...Object.values(onHut(-.98, 1.9)), trackSide],
  everest: [-60.8286, -263.7483, -.9307],
  duty: [...powerHouse.point(4.78, room.front), Math.PI - angle],
  yard: [...powerPoint(-1.65, -.051), Math.PI - powerEntry.angle],
}
// Battens stand out from the huts.
const proud = new Set(['hut', 'shed', 'forest', 'centre'])
const indoors = new Set(['counter', 'boxes', 'landing', 'tickets', 'everest', 'duty'])
const list = `
shed-keys | squared | Потерял ключи от сарая. Сарай тоже не могу найти. | Lost: keys to my shed. Can’t find the shed either. | board -.76 30.88
accordion | lined | Отдам баян в хорошие руки. Соседи доплатят. | Accordion, free to good hands. The neighbours will pay you. | board -.2 30.42
garage | plain | Продам гараж./Самовывоз. | Garage for sale. Buyer collects. | board .36 30.87
chess | squared | Ищу партнёра по шахматам. Проигрываю с достоинством. | Chess partner wanted. I lose with dignity. | board .8 30.41
bus | lined | Автобус придёт. Проверено в 2009 году. | The bus will come. Tested in 2009. | bus -.42 28
bus-came | plain | Пришёл!/Не тот. | It came!/Wrong one. | centre -.5 21.3
mushrooms | squared | Грибов здесь нет. Можете не искать./— Грибник | No mushrooms here. Don’t bother looking./— Mushroom picker | forest -.45 20.95
rucksack | plain | Ушёл за грибами. Рюкзак оставил у костра. Назад не ждите. | Gone for mushrooms. Rucksack is by the campfire. Don’t wait up. | forest .06 20.98
whistle | lined | Забыл свисток на скамейке у стадиона. Нашли — свистите, приду./— Физрук | Left my whistle on a bench by the stadium. Blow it and I’ll come./— PE teacher | centre .06 21.34
five-minutes | plain | Ушла на_5_минут. Вернулась 3_минуты назад. | Gone for 5 minutes. Got back 3 minutes ago. | grocery -1.35 12.55
shed-found | squared | Найден сарай. Заперт. Ключей при нём не было. | Found: one shed. Locked. No keys on it. | grocery -.72 12.48
trolley | card | Тележка №_7 едет налево. Мы её любим и такой. | Trolley No. 7 pulls to the left. We love her anyway. | market -1.0 21.62
kitten | lined | Взяли у вас рыжего котёнка. Диван теперь тоже его. | We took your ginger kitten. The sofa is his now, too. | market .3 21.58
rockets | card | Ракеты бесплатно. Тишина — по договорённости. | Rockets free. Silence by arrangement. | counter .16 31.76
pie | card | Вчерашний пирожок 15_₽./Сегодняшний — завтра. | Yesterday’s pie: 15_₽./Today’s pie: tomorrow. | counter .16 28.9
singer | squared | Тому, кто поёт в ванной: второй куплет не такой./— Сосед снизу | To whoever sings in the bath: that is not the second verse./— Downstairs | boxes -.8 28.5
singer-back | lined | Соседу снизу: спасибо, выучил. Подпевайте, там на два голоса. | Downstairs: thank you, I have learnt it. Do join in, it is for two voices. | landing .1 31.6
accordion-back | plain | Кто взял баян: играете хорошо. Попробуйте днём. | To the new owner of the accordion: you play well. Try it by day. | landing -.1 28.6
umbrella | lined | Найден зонт. Дождя с тех пор не было. Не забирайте. | Umbrella found. It has not rained since. Please do not collect it. | tickets -1.12 12.5
oars | squared | Кто взял лодку: верните вёсла. Кто взял вёсла: зачем? | Whoever has the boat: bring back the oars. Whoever has the oars: why? | hut .12 45.8
water | plain | Вода тёплая./В термосе. | The water is warm./In the flask. | shed .1 45.7
chess-back | plain | Шахматисту с достоинством: ваш ход. Жду с мая. | To the dignified chess player: your move. Waiting since May. | everest 0 26.9
roof | plain | Наверху хорошо. В одиночку не залезть, проверено. | It is nice up there. Not a chance on your own, we tried. | hutEnd 0 13.95
front-row | card | Первый ряд. Поезда по_расписанию, облака — без. | Front row. Trains on schedule, clouds whenever. | vent 0 17.24
garage-back | squared | Куплю гараж./С доставкой. | Wanted: garage. Must be delivered. | everest .02 26.62`

// Where a sheet of paper hangs that is so far to the right along a wall.
export function onWall(wall, along, out = proud.has(wall) ? .036 : .012) {
  const [x, z, face] = walls[wall]
  return { wall, indoors: indoors.has(wall), face, x: x + along * Math.cos(face) + out * Math.sin(face), z: z - along * Math.sin(face) + out * Math.cos(face) }
}
export const notes = list.trim().split('\n').map(line => {
  const [id, paper, ru, en, place] = line.split(' | '), [wall, along, y] = place.split(' ')
  return { id, paper, words: [ru, en].map(text => text.replaceAll('_', '\u00a0')), y: Number(y), ...onWall(wall, Number(along)) }
})

export const sketches = [
  { id: 'air', words: ['Антенна у баков.', 'Aerial by the bins.'], ...onWall('landing', .1), y: 31.6 },
  { id: 'call', words: ['Звонили с подстанции.', 'The substation called.'], ...onWall('boxes', -.1, .04), y: 28.5 },
  { id: 'shift', words: ['Ночью путь короче.', 'Shorter by night.'], ...onWall('duty', 0), y: level + 1.52 },
  { id: 'ice', words: ['Пруд на Зелёной.', 'Zelyonaya pond.'], ...onWall('yard', 0), y: 19.385 },
].map(note => ({ ...note, sketch: true, paper: 'squared' }))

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
