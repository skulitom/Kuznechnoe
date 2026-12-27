import { Backpack, BadgeRussianRuble, MapPin, NotebookPen, Store } from 'lucide'
import { entry, grocerPoint } from './grocerPlan.js'
import { nameOf, tr } from './language.js'
import { lost } from './lostPlan.js'
import { money } from './money.js'
import { places } from './places.js'
import { containerRate } from './pocket.js'
import { discId, sledId } from './sledPlan.js'

const [x, z] = grocerPoint(entry.x, 0)
const grocery = { x, z }
const localShop = () => tr('Продукты у станции', 'Station grocery')

export function moneyBook(bag, icon, bearing, inside) {
  const book = bag.ledger
  const row = (label, value) => `<div><dt>${label}</dt><dd>${money(value)}</dd></div>`
  const amount = bag.returnValue
  const slip = bag.craftGrade('ledger') === 2 ? `<section class="returnSlip">
    <h3>${icon(Store)}${localShop()}<small>${inside ? tr('Вы здесь', 'You’re here') : bearing(grocery)}</small></h3>
    <p>${tr('Сдать все пустые бутылки, банки и жестянки по ', 'Return all empty bottles, jars and tins for ')}${containerRate}${tr(' ₽ за штуку.', ' ₽ each.')}</p>
    <button data-cash-in="${amount}" ${inside && amount ? '' : 'disabled'}>${tr('Сдать', 'Return')} · ${amount / containerRate} × ${containerRate} ₽ = ${amount} ₽</button>
    <p role="status">${!amount ? tr('Нет подходящей тары.', 'No eligible containers.') :
      inside ? tr('Сдавайте только то, что не понадобится для сборки.', 'Keep any you still need for crafting.') :
        tr('Зайдите в магазин и откройте книгу.', 'Open your ledger inside the grocery.')}</p>
  </section>` : ''
  return `<div class="ledgerBook">
    <h3>${icon(BadgeRussianRuble)}${tr('В кошельке', 'Wallet')}<strong>${money(bag.roubles)}</strong></h3>
    <p>${tr('Движение денег с первой записи', 'Wallet activity since you made the ledger')}</p>
    <div class="ledgerTotals"><dl>
      ${row(tr('Получено', 'Earned'), book.earned)}
      ${row(tr('Банкноты', 'Banknotes'), book.banknotes)}
      ${row(tr('Переработка', 'Recycling'), book.recycling)}
      ${row(tr('Сдача тары', 'Container returns'), book.returns)}
      ${row(tr('Возвраты', 'Refunds'), book.refunds)}
    </dl><dl>
      ${row(tr('Потрачено', 'Spent'), book.spent)}
      ${row(tr('Покупки', 'Shopping'), book.shopping)}
      ${row(tr('Одежда', 'Clothing'), book.garments)}
      ${row(tr('Сборы', 'Fees'), book.fees)}
    </dl></div>${slip}
  </div>`
}

// Only public landmarks. Use each place's walking approach and existing
// description, never hidden pickups or the story notebook.
const landmarks = new Set(['church', 'lake', 'station', 'town', 'rail', 'beach', 'stone', 'crossing', 'quarry',
  'pionerskaya', 'vulkan', 'novostroyek', 'sunshop', 'ruins', 'rink', 'pyaterochka', 'volkovskoye',
  'granite-field', 'fountain', 'marsh-bridge', 'stadium', 'school-rock', 'hospital', 'resthouse',
  'fire-station', 'milka', 'hike', 'lovers-rock', 'town-stone', 'reed-lake', 'almaz'])
const entries = places.filter(p => landmarks.has(p.id)).map(place => ({ place, x: place.walk[0], z: place.walk[1] }))
const gear = {
  backpack: ['Рюкзак', 'Backpack', 'У бревна на старом кострище.', 'Leaning on a log by the old campfire.'],
  whistle: ['Свисток', 'Whistle', 'На скамейке у школьного стадиона.', 'On a bench beside the school stadium.'],
  thermos: ['Термос', 'Thermos', 'У стены пляжного домика.', 'By the wall of the beach hut.'],
  [sledId]: ['Санки', 'Sled', 'У торца гаражей, рядом с собакой.', 'At the end of the garages, near the dog.'],
  [discId]: ['Ледянка', 'Snow disc', 'На вершине ближайшей горки.', 'At the top of the nearest sledding hill.'],
}

export function townGuide(s, bag, icon, bearing) {
  const full = bag.craftGrade('guide') === 2
  const distance = item => Math.hypot(item.x - s.x, item.z - s.z)
  const nearest = (a, b) => distance(a) - distance(b)
  const nearby = [...entries].sort(nearest)
  const note = (shape, title, spot, text) => `<article><h3>${icon(shape, 17)}${title}<small>${bearing(spot)}</small></h3><p>${text}</p></article>`
  const landmark = spot => {
    const { place } = spot
    return note(place.icon || MapPin, nameOf(place), spot, tr(place.aboutRu, place.about))
  }
  const first = nearby.slice(0, 3).map(landmark).join('')
  const title = tr('Рядом с вами', 'Nearby landmarks')
  if (!full) return `<h3>${title}</h3><div class="guideEntries">${first}</div>`
  const supplies = note(NotebookPen, localShop(), grocery,
    tr('Школьные тетради ищите на стеллаже у кассы. Там же есть пачки сухариков.', 'Look for school notebooks and packets of croutons on the rack by the till.'))
  const missing = new Set(Object.keys(gear).filter(id => id === 'backpack' ? !bag.hasPack : !bag.portions(id)))
  const equipment = lost.filter(spot => missing.has(spot.id) && (!spot.winter || s.season === 3)).sort(nearest)
    .map(spot => {
      if (!missing.delete(spot.id)) return ''
      const [ru, en, tip, hint] = gear[spot.id]
      return note(Backpack, tr(ru, en), spot, tr(tip, hint))
    }).join('')
  return `<details class="guideSection" open><summary>${title}</summary><div class="guideEntries">${first}</div></details>
    <details class="guideSection" open><summary>${tr('Где искать вещи', 'Where to find gear')}</summary>
      <div class="guideEntries">${equipment}${supplies}</div></details>
    <details class="guideSection"><summary>${tr('Другие места', 'More landmarks')} · ${nearby.length - 3}</summary>
      <div class="guideEntries">${nearby.slice(3).map(landmark).join('')}</div></details>`
}
