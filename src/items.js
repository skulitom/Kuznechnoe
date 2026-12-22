import { Apple, Binoculars, Bomb, Candy, Cherry, Cookie, Croissant, CupSoda, Flower, Grape, Ham, IceCreamCone, Leaf, Milk, PartyPopper, Rocket, Snowflake, Sparkles, SprayCan } from 'lucide'
import { crackerIds, crackerKinds } from './crackerPlan.js'
import { food, left } from './foodPlan.js'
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

// A picture for each kind of food from the shops, by its place on the shelves.
const shelves = [
  [IceCreamCone, '#bfe6f5', 'lasunka vafli sovcup stakan leningrad lakomka kopeek fruktovoe'],
  [Croissant, '#e2a257', 'borodinsky darnitsky nareznoy kirpich bublik vatrushka bulochka pirozhok sloyka cheburek pryanik'],
  [Apple, '#8fce5d', 'semerenko aport mandarin lemon tomato cucumber'],
  [Ham, '#f2918a', 'druzhba volna yantar viola rossiysky gollandsky kosichka doktor lyubit molochnaya servelat krab'],
  [Milk, '#eef3f7', 'treugolnik steklo kefirchik prosto domik petmol piskar finkefir ryazhenka snezhok smetana tvorog massa chudo rastishka syrok aleksandrov sgush varenka kakao'],
  [Candy, '#f08bb8', 'alenka babaev vdohnov mishka shapochka belochka karakum korovka klyuchik barbaris ptichka zefir limon halva gematogen'],
].flatMap(([shape, colour, ids]) => ids.split(' ').map(id => [id, [shape, colour]]))
const pictures = new Map(shelves)
export function foodItem(id, bag) {
  const { name, way, portions } = food(id), rest = left(id, bag.portions(id)), amount = bag.amount(id)
  const [shape, colour] = pictures.get(id) ?? (way === 'drink' ? [CupSoda, '#ffb04d'] : [Cookie, '#e8bd72'])
  return { id, shape, colour, name: tr(...name), count: amount > 1 ? amount : null, rest, portions, food: true,
    use: (way === 'drink' ? tr('Можно выпить.', 'Good to drink.') : tr('Можно съесть.', 'Good to eat.')) +
      (rest < portions ? ' ' + tr(`Осталось ${rest} из ${portions}.`, `${rest} of ${portions} left.`) : '') }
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
  const slot = 'finds', key = bag.slotFor(slot)
  const shopping = bag.foods().map(id => ({ ...foodItem(id, bag), slot, key, held: s.food === id }))
  return Object.keys(count).flatMap(id => {
    const slot = isFind(id) ? 'finds' : id
    const inHand = isFind(id) ? s.finds === id : held === id
    // The last sparkler is still in the hand while it burns.
    const here = count[id] || inHand || (id === 'rockets' && s.planted?.length)
    if (!here) return []
    const [shape, name, use, colour] = kinds[id]
    return [{ id, slot, key: bag.slotFor(slot), shape, name: tr(...name), use: tr(...use), colour,
      count: stacks(id) ? count[id] : null, held: inHand }]
  }).concat(shopping).sort((a, b) => slotKeys.indexOf(a.key) - slotKeys.indexOf(b.key))
}
