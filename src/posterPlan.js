// Handwritten posters about the cats that hide. The phone says nothing about such a cat until
// somebody has read its poster or found it, and the poster only says what the owner knows.
import { onWall } from './notePlan.js'
import { eyeHeight } from './walk.js'

const { abs, cos, hypot, sin } = Math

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
Ryska | Рыська | she | market -1.02 21.62 | С кисточками на ушах. Ушла в горы. Обещала расписаться в тетради. | Tufted ears. Has gone up into the hills. Promised to sign the notebook.
Ugolyok | Уголёк | he | landing .42 28.5 | Чёрный с рыжим. Ушёл на запах колбасок. Ждёт у костра, который давно погас. | Black and ginger. Followed the smell of sausages. Waits by a campfire that went out long ago.`

export const posters = list.trim().split('\n').map(line => {
  const [name, called, sex, place, ru, en] = line.split(' | '), [wall, along, y] = place.split(' '), she = sex === 'she'
  return { name, called: [called, name], words: [ru, en], title: she ? ['Пропала кошка', 'Missing cat'] : ['Пропал кот', 'Missing cat'],
    found: she ? ['Нашлась!', 'Found!'] : ['Нашёлся!', 'Found!'], y: Number(y), ...onWall(wall, Number(along)) }
})
export const posterOf = name => posters.find(p => p.name === name)

// The one somebody stands in front of and reads. `feet` is how high they stand above the sea.
export function reading(s, feet) {
  return posters.find(p => {
    const dx = p.x - s.x, dz = p.z - s.z, dy = p.y - feet - eyeHeight(s), far = hypot(dx, dz)
    if (far > 2.6 || abs(dy) > 1.3 || dx * sin(p.face) + dz * cos(p.face) > -.4 * far) return false
    const level = -dx * sin(s.yaw) - dz * cos(s.yaw)
    return level * cos(s.pitch) - dy * sin(s.pitch) > .93 * hypot(far, dy)
  })
}
