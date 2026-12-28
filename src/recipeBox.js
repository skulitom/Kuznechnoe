import { Bookmark, ChevronDown, Coffee, CookingPot, MapPin, Utensils } from 'lucide'
import { apteka, entry as pharmacyDoor } from './aptekaPlan.js'
import { bagArt } from './bagArt.js'
import { batches, pieId } from './berryPie.js'
import { cookTime, recipes } from './cookPlan.js'
import { craftArt } from './craftArt.js'
import { count, food } from './foodPlan.js'
import { gastronom, entry as groceryDoor } from './gastronomPlan.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { axis, shopPosition } from './marketPlan.js'
import { money } from './money.js'
import { shopPoint } from './shopPlan.js'
import { doorX } from './sunPlan.js'

const vessel = { kettle: Coffee, pot: CookingPot, pan: Utensils }
const shop = (title, [x, z]) => ({ title, x, z })
// Shop interiors are built on approach. Point to the door of a known
// stockist even if the player has never loaded its shelves.
const corner = shop(['Солнышко', 'Solnishko'], shopPoint(doorX, 0))
const market = shop(['Пятёрочка', 'Pyaterochka'], shopPosition(axis, 0))
const pharmacy = shop(apteka.title, apteka.point(pharmacyDoor.x, 0))
const grocery = shop(gastronom.title, gastronom.point(groceryDoor.x, 0))

function supply({ dish, goods, needs }, icon, bearing, bag) {
  if (dish === 'home-mushrooms') return `<p class="cookSource">${icon(MapPin, 14)}${tr(
    'В лесу летом и осенью. Нужен 1 съедобный гриб.', 'Find 1 edible mushroom in the woods in summer or autumn.')}</p>`
  if (dish === pieId) {
    const hints = []
    if (bag.stackSize('blueberries') < needs.blueberries) hints.push(tr(
      'Ищите чернику под соснами. Летом её больше.', 'Look under pines. Blueberries are thickest in summer.'))
    if (!bag.portions('muka')) {
      const way = bearing(corner)
      hints.push(`${titleOf('muka')} · ${money(food('muka').price)} · ${tr(...corner.title)}${way ? ' · ' + way : ''}`)
    }
    return `<p class="cookSource">${icon(MapPin, 14)}<span>${hints.join('<br>')}</span></p>`
  }
  const item = goods.map(food).reduce((best, next) => next.price < best.price ? next : best)
  const place = item.id === 'romashka' ? pharmacy : ['beet', 'cabbage', 'pepper'].includes(item.id) ? grocery : market
  const way = bearing(place)
  return `<p class="cookSource">${icon(MapPin, 14)}<span>${titleOf(item.id)} · ${money(item.price)}<br>
    ${tr(...place.title)}${way ? ' · ' + way : ''}</span></p>`
}

// Dry boxes are used one portion at a time. An opened tin or a fresh
// vegetable goes in whole, even when there is only a mouthful left.
export function kitchenYield(bag, id) {
  const n = bag.portions(id)
  return food(id).way === 'cook' ? n : count(id, n)
}

export function recipeBox(bag, icon, bearing) {
  const grade = bag.craftGrade('cookbook')
  const cards = [...recipes.values()].map(recipe => {
    if (recipe.needs) return { ...recipe, servings: batches(bag, recipe.needs) * recipe.makes }
    const owned = recipe.goods.filter(id => bag.portions(id))
    const servings = owned.reduce((n, id) => n + kitchenYield(bag, id), 0)
    return { ...recipe, owned, servings }
  })
  function card(recipe) {
    const { dish, goods, on, owned, servings } = recipe
    const marked = bag.markedDish === dish
    const items = servings && !recipe.needs ? owned : goods
    const label = marked ? tr('Убрать закладку', 'Remove bookmark') : tr('Отметить', 'Bookmark')
    const bookmark = grade === 2 ? `<button data-dish="${dish}" aria-pressed="${marked}"
      title="${label}" aria-label="${label} · ${titleOf(dish)}">${icon(Bookmark, 18)}</button>` : ''
    const material = recipe.needs ? items.map(id =>
      `<li>${bagArt({ id })}${titleOf(id)} · ${bag.stackSize(id)}/${recipe.needs[id]}</li>`).join('')
      : items.map(id => `<li>${bagArt({ id })}${titleOf(id)}${servings ? ' × ' + kitchenYield(bag, id) : ''}</li>`).join('')
    return `<article>
      <details data-recipe="${dish}">
        <summary>${bagArt({ id: dish })}<span>${titleOf(dish)}
          <small>${icon(vessel[on], 15)}${cookTime[on]}${tr(' с', ' s')}
            ${servings ? `<b>${tr('Порций', 'Servings')} · ${servings}</b>` : ''}</small></span>${icon(ChevronDown, 15)}
        </summary>
        ${recipe.needs ? `<p>${tr('С черникой в руке · четыре куска', 'Hold the berries · four slices')}</p>`
          : items.length > 1 ? `<p>${tr('Любой из ', 'Any one of ')}${items.length}</p>` : ''}
        <ul>${material}</ul>
        ${!servings && grade === 2 ? supply(recipe, icon, bearing, bag) : ''}
      </details>
      ${bookmark}
    </article>`
  }
  const marked = cards.find(c => c.dish === bag.markedDish)
  function group(ready, label) {
    const list = cards.filter(c => c !== marked && !!c.servings === ready)
    return list.length ? `<h3>${label}<small>${list.length}</small></h3>
      <div class="recipeCards">${list.map(card).join('')}</div>` : ''
  }
  return `<div class="fieldTool recipeBox">
    <div class="toolIntro">${craftArt('cookbook', grade)}<p>${tr(
      'Готовьте на кухне в доме 4 по улице Новостроек. Продукт в руке всегда идёт в дело первым.',
      'Use the stove at 4 Novostroyek. An ingredient in your hand always comes first.')}
      ${grade === 2 ? tr('С пустыми руками плита ждёт продукты для отмеченного блюда. Можно отметить одно.',
        'Bookmark one dish. With empty hands, the stove waits for that dish’s ingredients.') : ''}</p></div>
    <p role="status"></p>
    ${marked ? `<h3>${icon(Bookmark, 16)}${tr('Закладка', 'Bookmark')}<small>${marked.servings ?
      tr('Можно приготовить', 'Ready to cook') : tr('Нужны продукты', 'Missing ingredients')}</small></h3>
      <div class="recipeCards">${card(marked)}</div>` : ''}
    ${group(true, tr('Можно приготовить', 'Ready to cook'))}
    ${group(false, tr('Нужны продукты', 'Missing ingredients'))}
  </div>`
}
