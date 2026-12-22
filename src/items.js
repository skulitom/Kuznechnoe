import { Binoculars, Bomb, Cherry, Flower, Grape, Leaf, PartyPopper, Rocket, Snowflake, Sparkles, SprayCan } from 'lucide'
import { crackerIds, crackerKinds } from './crackerPlan.js'
import { findOrder, isFind } from './foragePlan.js'
import { tr } from './language.js'
import { heldItem, slotKeys } from './pocket.js'
import { cans } from './sprayPlan.js'

// One line on what each thing does. The words suit a click and a tap alike.
const kinds = {
  lens: [Binoculars, ['Бинокль', 'Binoculars'], ['Приближает вид. Нажмите ещё раз, чтобы опустить.', 'Brings the view closer. Press again to lower them.']],
  rockets: [Rocket, ['Ракеты', 'Rockets'], ['Поставьте на улице и подожгите фитиль.', 'Stand one outside, then light its fuse.']],
  sparklers: [Sparkles, ['Бенгальские огни', 'Sparklers'], ['Зажгите и удерживайте, чтобы рисовать на снегу.', 'Light one, then hold to draw on snow.']],
  snowball: [Snowflake, ['Снежок', 'Snowball'], ['Прицельтесь и бросьте. Растает после зимы.', 'Aim and throw. It melts after winter.']],
  petards: [PartyPopper, crackerKinds.petards.name, ['Чиркните о коробок и бросьте.', 'Strike it on the box, then throw.']],
  owls: [Bomb, crackerKinds.owls.name, ['Подожгите фитиль и бросьте.', 'Light the fuse, then throw.']],
  berries: [Cherry, ['Земляника', 'Strawberries'], ['Можно съесть.', 'Good to eat.'], '#ff7466'],
  blueberries: [Grape, ['Черника', 'Blueberries'], ['Можно съесть.', 'Good to eat.'], '#6f8dff'],
  raspberries: [Cherry, ['Малина', 'Raspberries'], ['Можно съесть.', 'Good to eat.'], '#f0559a'],
  burs: [Leaf, ['Репьи', 'Burs'], ['Бросьте в друга, и репей прицепится.', 'Throw one at a friend and it sticks.'], '#9ac46a'],
  clocks: [Flower, ['Одуванчики', 'Dandelions'], ['Подуйте, и семена разлетятся.', 'Blow, and the seeds fly off.'], '#f4f1e2'],
  ...Object.fromEntries(cans.map(({ id, paint, name }) => [id, [SprayCan, name,
    ['Удерживайте и ведите по стене. Баллончик останется до перезагрузки страницы.', 'Hold and sweep along a wall. The can is yours until you reload the page.'],
    '#' + paint.toString(16).padStart(6, '0')]])),
}

// Everything on the player, in the order of the number keys. What was gathered
// shares one number, so each kind follows the last under the same key.
export function carried(s, bag) {
  const held = heldItem(s)
  const count = {
    lens: 1,
    rockets: bag.rockets,
    sparklers: bag.sparklers,
    snowball: s.hasSnowball ? 1 : 0,
    ...Object.fromEntries(crackerIds.map(id => [id, bag.crackers(id)])),
    ...Object.fromEntries(cans.map(({ id }) => [id, bag.cans.has(id) ? 1 : 0])),
    ...Object.fromEntries(findOrder.map(id => [id, s[id] || 0])),
  }
  const stacks = id => ['rockets', 'sparklers'].includes(id) || crackerIds.includes(id) || isFind(id)
  return Object.keys(count).flatMap(id => {
    const slot = isFind(id) ? 'finds' : id
    const inHand = isFind(id) ? s.finds === id : held === id
    // The last sparkler is still in the hand while it burns.
    const here = count[id] || inHand || (id === 'rockets' && s.planted?.length)
    if (!here) return []
    const [shape, name, use, colour] = kinds[id]
    return [{ id, slot, key: bag.slotFor(slot), shape, name: tr(...name), use: tr(...use), colour,
      count: stacks(id) ? count[id] : null, held: inHand }]
  }).sort((a, b) => slotKeys.indexOf(a.key) - slotKeys.indexOf(b.key))
}
