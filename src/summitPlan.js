import { cleanName, readName, writeName } from './names.js'
import { periods, skies } from './conditions.js'

// The high points of this map. Each has a cairn of flat stones, a tin box in it and a notebook in the box.
// They were looked for in the terrain and the cliffs of the game: bare rock or open ground, away from the
// houses, with a view, spread over the whole map. No top here has only a hard way up. Four stand right
// behind a wall of ten to sixteen metres, where the short way is the rock and the long way a path.
// Names are those of the map or of the game. Where there is none, it says what the place is.
export const tops = [
  { id: 'school', x: 964, z: -541.5, name: ['Скала около школы', 'Rock above the school'] },
  { id: 'lovers', x: 735.5, z: 450.5, name: ['Скала любви', 'Lovers’ Rock'] },
  { id: 'church', x: 1579.5, z: 461.5, name: ['Скала с видом на храм', 'Church overlook'] },
  { id: 'kuznechnoye', x: 1108, z: 903.5, name: ['Скала у озера Кузнечного', 'Rock by Lake Kuznechnoye'] },
  { id: 'south', x: 680, z: 1896, name: ['Скала над Заозёрной улицей', 'Rock above Zaozyornaya Street'] },
  { id: 'highest', x: -508, z: -1088.5, name: ['Самая высокая точка', 'The highest point'] },
  { id: 'okunovka', x: -804, z: -1248, name: ['Скала над Окунёвкой', 'Rock above Okunovka'] },
  { id: 'rovnoye', x: 587.5, z: -1323, name: ['Край карьера «Ровное»', 'Rim of Rovnoye quarry'] },
  { id: 'cliff', x: 1193, z: -1498, name: ['Обрыв за карьером', 'Cliff beyond the quarry'] },
  { id: 'west', x: -1521, z: -1776.5, name: ['Обрыв над западным озером', 'Cliff above the western lake'] },
  { id: 'pit', x: -1479.5, z: -738.5, name: ['Западный карьер, верхний край', 'Western quarry, upper rim'] },
  { id: 'southwest', x: -1492.5, z: 712, name: ['Голая скала на юго-западе', 'Bare rock in the southwest'] },
]
export const topOf = id => tops.find(top => top.id === id)
// How far round it the pile stops a walker, and from how far a hand gets to the tin.
export const cairnRadius = .5, reach = 1.9

// What others are supposed to have left in the notebooks: made up for this game, and so are the people.
// They walk from top to top and answer one another. Year, month, day, hour and minute, then who and what.
export const oldEntries = {
  school: [
    [2024, 5, 14, 12, 10, ['6 «Б»', 'Class 6B'], ['Нас 23. Вид хороший, звонок слышно.', '23 of us. Good view. You can hear the bell from here.']],
    [2024, 5, 14, 12, 25, ['24-й', 'Number 24'], ['Я тут с утра. Смотрел, как вы меня считаете.', 'I have been here since morning, watching you count.']],
    [2025, 7, 12, 10, 20, ['Костя', 'Kostya'], ['Один, с термосом. Отсюда на Скалу любви.', 'On my own, with a thermos. Next stop, Lovers’ Rock.']],
    [2025, 7, 12, 10, 45, ['Аня и Гриша', 'Anya and Grisha'], ['Здесь чья-то крышка от термоса. Ещё тёплая. Догоняем.', 'Somebody left a thermos lid here. Still warm. We are going after them.']],
  ],
  lovers: [
    [2025, 2, 14, 16, 40, ['Л. и В.', 'L. and V.'], ['−11, ветер. Любовь есть, ног не чувствуем.', '−11 and windy. Love is fine. Cannot feel our feet.']],
    [2025, 7, 12, 11, 30, ['Костя', 'Kostya'], ['За мной двое идут и машут. Прибавил шагу.', 'Two people are following me and waving. Walking faster.']],
    [2025, 7, 12, 11, 50, ['Аня и Гриша', 'Anya and Grisha'], ['Это мы машем. Крышкой.', 'That was us. Waving your lid.']],
  ],
  church: [
    [2024, 11, 2, 9, 30, ['Оля и Тимур', 'Olya and Timur'], ['Туман. Вид придумали сами. Получилось неплохо.', 'Fog. We made up the view ourselves. It came out well.']],
    [2025, 5, 3, 13, 5, ['Лена', 'Lena'], ['Карандаш ушёл. Кто встретит, скажите, что его тут ждут.', 'The pencil has left. If you meet it, say that we miss it here.']],
  ],
  kuznechnoye: [
    [2024, 8, 9, 15, 0, ['Оля, Тимур и папа', 'Olya, Timur and Dad'], ['Занесли арбуз, 9 кг. Вниз несём корки, 2 кг.', 'Carried a watermelon up, 9 kg. Carrying the rind down, 2 kg.']],
    [2025, 7, 12, 13, 15, ['Костя', 'Kostya'], ['Кажется, оторвался. Сел пить чай. Нет крышки.', 'I think I lost them. Sat down for tea. No lid.']],
  ],
  south: [
    [2025, 5, 4, 17, 20, ['Оля и Тимур', 'Olya and Timur'], ['Карандаш здесь. Говорит, тут вид лучше.', 'The pencil is here. It says the view is better.']],
    [2025, 9, 7, 12, 40, ['М. П.', 'M. P.'], ['Следующим: наверху дует, садитесь за камни. Обед улетел.', 'To the next ones: sit behind the stones, it is windy up here. My lunch blew away.']],
  ],
  highest: [
    [2024, 9, 2, 11, 15, ['М. П.', 'M. P.'], ['Мне 70, и вершине 70. Я к ней пришёл, она ко мне ни разу. 1:0.', 'I am 70 and so is the hill. I came to see it, it never came to see me. 1–0.']],
    [2025, 6, 21, 14, 30, ['Дима', 'Dima'], ['Вид: берёза. Хорошая.', 'The view: a birch. A good one.']],
    [2025, 9, 2, 11, 5, ['М. П.', 'M. P.'], ['Мне 71. Вершина отстаёт.', '71 now. The hill is falling behind.']],
  ],
  okunovka: [
    [2025, 7, 13, 9, 5, ['Аня и Гриша', 'Anya and Grisha'], ['Не догнали. Крышка на пляже, у стены домика. Вдруг придёт искупаться.', 'Never caught up. The lid is on the beach, by the wall of the hut, in case he comes for a swim.']],
    [2025, 7, 13, 18, 40, ['Костя', 'Kostya'], ['Крышку нашёл, спасибо! Сразу прикрутил, чтобы не забыть. Где термос, не знаю.', 'Found the lid, thank you! Screwed it on at once so as not to forget it. No idea where the thermos is.']],
  ],
  rovnoye: [
    [2025, 6, 17, 14, 2, ['Дима и Рустам', 'Dima and Rustam'], ['В 14:00 бахнуло. Мы ни при чём.', 'There was a bang at 14:00. It was not us.']],
    [2025, 6, 24, 12, 50, ['Дима и Рустам', 'Dima and Rustam'], ['Лена, нет.', 'Lena, no.']],
  ],
  cliff: [
    [2025, 6, 17, 14, 20, ['Лена и Вадик', 'Lena and Vadik'], ['Залезли по стене. Слышали «бах». Дима, это вы?', 'Came up the wall. Heard a bang. Dima, was that you?']],
    [2025, 6, 25, 11, 10, ['Лена и Вадик', 'Lena and Vadik'], ['Сегодня поднялись в обход. Оказывается, так тоже можно было.', 'Walked round today. It turns out that was possible all along.']],
  ],
  west: [
    [2024, 10, 6, 13, 0, ['Рустам', 'Rustam'], ['Ваш лось был и здесь. Не расписался.', 'Your moose has been here too. It did not sign.']],
    [2025, 1, 11, 12, 10, ['Рустам', 'Rustam'], ['−18. Чай замёрз, пока писал слово «чай».', '−18. The tea froze while I was writing the word “tea”.']],
  ],
  pit: [
    [2025, 1, 11, 14, 35, ['Рустам', 'Rustam'], ['−20. Пишу в варежках. Почерк не мой.', '−20. Writing in mittens. This is not my handwriting.']],
    [2025, 8, 23, 16, 0, ['Аня и Гриша', 'Anya and Grisha'], ['Положили по камню. Тур теперь выше Гриши, если Гриша сядет.', 'Added a stone each. The cairn is taller than Grisha now, if Grisha sits down.']],
  ],
  southwest: [
    [2024, 10, 5, 17, 30, ['Оля, Тимур и папа', 'Olya, Timur and Dad'], ['Видели лося. Лось видел нас. Разошлись.', 'Saw a moose. The moose saw us. We went our separate ways.']],
    [2025, 8, 24, 13, 25, ['Аня и Гриша', 'Anya and Grisha'], ['Лося нет. Вид есть. Берегите карандаш, он тут один.', 'No moose. Plenty of view. Look after the pencil, it is the only one.']],
  ],
}

// Somebody signed in this game: the top, the minutes on their own clock, the season, sky and time of day, how
// many stood there and the hand it is written in. Everything a friend sends is checked here.
const form = /^(old )?([a-z]{3,12}) (\d{8}) ([0-3])([0-5])([0-3]) ([1-4]) ([0-9a-z]) (\[.{0,120}\])$/su
export const writeEntry = ({ top, at, season, sky, time, crowd, hand, name }) =>
  `${top} ${at} ${season}${sky}${time} ${crowd} ${hand} ${writeName(name)}`
export function readEntry(text) {
  const parts = typeof text === 'string' && form.exec(text), name = parts && readName(parts[9])
  if (!parts || !topOf(parts[2]) || name === undefined) return
  const [season, sky, time, crowd] = parts.slice(4, 8).map(Number)
  return { top: parts[2], at: +parts[3], season, sky, time, crowd, hand: parts[8], name, old: !!parts[1] }
}
// The clock on the wall where it was signed, so that everybody reads the same time.
export const wallClock = (now = new Date()) => Math.floor(now.getTime() / 60000) - now.getTimezoneOffset()
export const makeEntry = ({ top, state, crowd = 1, hand = '0', name = '', at = wallClock() }) => ({
  top, at, season: state.season, sky: Math.max(0, skies.indexOf(state.weather)), time: Math.max(0, periods.indexOf(state.timeOfDay)),
  crowd: Math.max(1, Math.min(4, crowd)), hand, name: cleanName(name),
})

// One line about the day, from what was sent. Nobody has to think of something on a windy top.
const crowds = [['', ''], ['', ''], ['Вдвоём. ', 'Two of us. '], ['Втроём. ', 'Three of us. '], ['Вчетвером. ', 'Four of us. ']]
const words = {
  thunderstorm: ['Гроза. Пишу быстро.', 'Thunderstorm. Writing fast.'],
  rain: ['Дождь. Страница мокрая, подпись настоящая.', 'Rain. The page is wet, the signature is real.'],
  snow: ['Снег. Ручка пишет через раз.', 'Snow. The pen works every other word.'],
  mist: ['Туман. Вид где-то рядом.', 'Mist. The view is around here somewhere.'],
  night: ['Темно. Подпись на ощупь.', 'Dark. Signed by feel.'],
  morning: ['Утро. Дальше только завтрак.', 'Morning. Nothing left but breakfast.'],
  evening: ['Вечер. Пора вниз, но не сразу.', 'Evening. Time to go down, but not at once.'],
  overcast: ['Пасмурно. Всё равно хорошо.', 'Overcast. Good all the same.'],
  winter: ['Мороз и солнце. Пальцы против.', 'Frost and sun. My fingers disagree.'],
  clear: ['Ясно. Вид на месте.', 'Clear. The view is where it should be.'],
}
export function remark({ season, sky, time, crowd }) {
  const kind = skies[sky], day = words[['thunderstorm', 'rain', 'snow', 'mist'].includes(kind) ? kind
    : periods[time] !== 'daytime' ? periods[time] : kind === 'clear' && season === 3 ? 'winter' : kind]
  return [0, 1].map(k => crowds[crowd][k] + day[k])
}

// The notebooks of one town, in the order people signed. The same line twice counts once, and a full
// page loses its oldest line.
export const mostPerTop = 8
export function notebooks() {
  let list = []
  return {
    get list() { return list },
    at: id => list.filter(entry => entry.top === id),
    add(entry) {
      const text = writeEntry(entry)
      if (list.some(other => writeEntry(other) === text)) return false
      list.push(entry)
      if (list.filter(other => other.top === entry.top).length > mostPerTop) list.splice(list.findIndex(other => other.top === entry.top), 1)
      return true
    },
    // Whether it was there.
    drop(entry) {
      const text = writeEntry(entry), before = list.length
      list = list.filter(other => writeEntry(other) !== text)
      return list.length < before
    },
    clear() { list = [] },
  }
}

// The stones of one pile, from the bottom up: where each lies, how it is turned and tilted and how big it
// is. The same for everybody, from the place in the list. The tin stands under the last flat stone.
const { sin, cos, PI } = Math
function dice(seed) {
  let a = seed * 7919 + 101
  return () => (a = a * 16807 % 2147483647) / 2147483647
}
export function stonesOf(index) {
  const random = dice(index + 1), stones = [], full = index % 3 !== 1
  let y = 0
  for (const [count, radius, long, deep, tall] of [[7, .34, .36, .27, .15], [6, .27, .34, .25, .13], ...(full ? [[5, .22, .32, .24, .12]] : []), [4, .16, .3, .23, .11], [3, .1, .26, .21, .1]]) {
    const turn = random() * PI
    // One in the middle, so that nobody looks through the pile.
    stones.push({ x: 0, y: y + tall / 2, z: 0, yaw: random() * PI, lean: 0, way: 0, w: radius * 1.5, h: tall * .92, d: radius * 1.4, hue: random() })
    for (let i = 0; i < count; i++) {
      const a = turn + (i + .3 * (random() - .5)) / count * 2 * PI, r = radius * (.92 + .16 * random()), h = tall * (.78 + .34 * random())
      stones.push({ x: r * sin(a), y: y + h / 2, z: r * cos(a), yaw: a + PI / 2 + .35 * (random() - .5), lean: .05 + .1 * random(), way: a, w: long * (.85 + .35 * random()), h, d: deep * (.85 + .3 * random()), hue: random() })
    }
    y += tall * .93
  }
  const tin = { x: 0, y: y + .045, z: 0, yaw: random() * PI, w: .2, h: .09, d: .135, colour: index % 4 }
  const lid = { x: .012, y: y + .09 + .035, z: -.008, yaw: tin.yaw + .4 * (random() - .5), lean: .03, way: random() * 6, w: .3 + .05 * random(), h: .07, d: .24, hue: random() }
  const last = { x: -.03, y: y + .16 + .025, z: .02, yaw: random() * PI, lean: .06, way: random() * 6, w: .15, h: .055, d: .12, hue: random() }
  return { stones: [...stones, lid, last], tin, height: y + .215 }
}
