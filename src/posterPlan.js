// A strip, a trail clue or finding the cat opens its album entry. The poster
// only says what the owner knows.
import { onWall } from './notePlan.js'
import { inStairs, stairBay, stairPoint } from './stairPlan.js'
import { eyeHeight } from './walk.js'

const { abs, cos, floor, hypot, min, sin } = Math
// A sheet and one of its strips on paper of 340 by 480, and half the sheet in metres.
export const paper = [340, 480], strips = 7, tear = 76
export const sheetHalf = [.15, .15 * paper[1] / paper[0]], stripSize = [1 / strips, tear / paper[1]]
// The same crooked hand every time.
export const chance = n => { const v = sin(n * 91.7 + 5.1) * 43758.5453; return v - floor(v) }

// The cat, its name in Russian, whether it is a she, the wall, how far to the right along it, the height of the middle,
// and what the owner has written. Every one hangs far from where that cat sits.
const list = `
Zaychik | Зайчик | he | bus .78 28.1 | Кремовый, воспитанный. Билета у него нет, а место у окна есть. | Cream, well brought up. Has no ticket, but always gets a window seat.
Pugovka | Пуговка | she | hut -.52 45.72 | Абрикосовая, тихая. Пока не шевелится, её принимают за плюшевую. | Apricot, quiet. As long as she keeps still, people take her for a stuffed one.
Tishka | Тишка | he | everest .46 26.76 | Серый, домашний. Вышел за дверь и почему-то пошёл не вниз, а вверх. | Grey, used to a home. Went out of the door and turned up the stairs instead of down.
Volt | Вольт | he | forest -1.12 20.98 | Чёрный, как сажа. Спит только там, где тепло и что-то гудит. | Black as soot. Only sleeps where it is warm and something hums.
Vintik | Винтик | he | board .3 30.42 | Пятнистый. Не отходит от телевизора. Включать не обязательно. | Patchy. Never leaves the television. You need not switch it on.
Kirpich | Кирпич | he | centre -1.1 21.3 | Рыжий, как кирпич. Высоты не боится, а воды не любит. Там, где он сидит, её давно нет. | Red as a brick. Not afraid of heights, but hates water. There has been none for years where he sits.
Ozornik | Озорник | he | grocery .02 12.5 | Шоколадный. Дразнит собак. Всегда сверху. | Chocolate brown. Teases dogs. Always from above.
Ryska | Рыська | she | market -.36 21.62 | С кисточками на ушах. Ушла в горы. Обещала расписаться в тетради. | Tufted ears. Has gone up into the hills. Promised to sign the notebook.
Ugolyok | Уголёк | he | landing .42 28.5 | Чёрный с рыжим. Ушёл на запах колбасок. Ждёт у костра, который давно погас. | Black and ginger. Followed the smell of sausages. Waits by a campfire that went out long ago.`

export const posters = list.trim().split('\n').map((line, i) => {
  const [name, called, sex, place, ru, en] = line.split(' | '), [wall, along, y] = place.split(' '), she = sex === 'she'
  return { name, called: [called, name], words: [ru, en], title: she ? ['Пропала кошка', 'Missing cat'] : ['Пропал кот', 'Missing cat'],
    found: she ? ['Нашлась!', 'Found!'] : ['Нашёлся!', 'Found!'], y: Number(y), tilt: (chance(i + 40) - .5) * .09,
    // Some strips are gone already. These still hang there, in the order in which they go.
    left: [3, 2, 4, 1, 5, 0, 6].filter(k => chance(i * 11 + k) >= .3), ...onWall(wall, Number(along)) }
})
export const posterOf = name => posters.find(p => p.name === name)

// A second copy on the locked utility door left of the entrance to 4 Novostroyek.
// The face of the door is .157 m out from the wall. Both copies use the same art and strips.
const [x, z] = stairPoint(-.91, .169)
export const sheets = [...posters, { ...posterOf('Tishka'), wall: 'porch', indoors: false,
  x, z, y: stairBay.sill + 1.47, face: -stairBay.angle }]

// A point on a sheet: -1 to 1 from left to right and from the bottom up, and how far off the wall.
export function spotOn({ x, y, z, face, tilt }, u, v, out = 0) {
  const [w, h] = sheetHalf, a = u * w * cos(tilt) - v * h * sin(tilt), b = u * w * sin(tilt) + v * h * cos(tilt)
  return [x + a * cos(face) + out * sin(face), y + b, z - a * sin(face) + out * cos(face)]
}
// The middle of a strip, across the sheet.
export const stripAt = k => (2 * k + 1) / strips - 1

// Friends always leave one for you, and yours is the next.
const theirs = (p, taken) => min(taken, p.left.length - 1)
export const nextStrip = (p, taken = 0) => p.left[theirs(p, taken)]
export const tornCount = (p, mine, taken = 0) => theirs(p, taken) + Number(mine)
export const tornOff = (p, mine, taken) => p.left.slice(0, tornCount(p, mine, taken))

// The one somebody stands in front of and looks at, near enough to reach the strips. `feet` is how
// high they stand above the sea.
const reach = 1.6
// The landing and porch posters are within a friend's reach of the same doorstep.
const sameSide = (p, x, z) => p.wall === 'landing' ? inStairs(x, z) : p.wall !== 'porch' || !inStairs(x, z)
export function within(s, feet) {
  const eye = feet + eyeHeight(s)
  return sheets.find(p => {
    const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
    if (far > reach || abs(p.y - eye) > 1.3 || dx * sin(p.face) + dz * cos(p.face) > -.4 * far) return false
    if (!sameSide(p, s.x, s.z)) return false
    const level = -dx * sin(s.yaw) - dz * cos(s.yaw)
    // The picture or the strips below it.
    return [p.y, p.y - sheetHalf[1]].some(y => level * cos(s.pitch) - (y - eye) * sin(s.pitch) > .93 * hypot(far, y - eye))
  })
}
// Once the hand is on the sheet the walker can look around, but cannot
// take the strip through the wall or walk away with it still attached.
const beside = (p, x, z) => hypot(p.x - x, p.z - z) < reach + .6 && sameSide(p, x, z)
export function stillReaches(p, s, feet) {
  return beside(p, s.x, s.z) && abs(p.y - feet - eyeHeight(s)) < 1.4 &&
    (s.x - p.x) * sin(p.face) + (s.z - p.z) * cos(p.face) >= 0
}
// The one that a friend has their hand on.
export const hangsBy = ({ x, y, z }) => sheets.find(p => beside(p, x, z) && abs(p.y - y - 1.5) < 1.4)
