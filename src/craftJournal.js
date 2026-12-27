import { Backpack, BadgeRussianRuble, Circle, CircleCheck, MapPin, NotebookPen, Store } from 'lucide'
import { bagArt } from './bagArt.js'
import { craftArt } from './craftArt.js'
import { fishPrices, mixedBonus } from './fishMarket.js'
import { titleOf } from './items.js'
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

export function creelView(bag, icon, bearing, inside, selected = []) {
  const grade = bag.craftGrade('creel')
  const amount = bag.fishQuote(selected)
  const mixed = selected.length === 3
  const option = id => {
    const n = bag.lent.has(id) ? 0 : bag.portions(id)
    const chosen = selected.includes(id), disabled = !n || mixed && !chosen
    return `<button data-fish="${id}" aria-pressed="${chosen}" ${disabled ? 'disabled' : ''}>
      ${bagArt({ id })}<span><b>${titleOf(id)}</b><small>${tr('С собой', 'In bag')} · ${n}</small></span>
      <strong>${money(fishPrices[id])}</strong>${icon(chosen ? CircleCheck : Circle, 17)}
    </button>`
  }
  const selection = !selected.length ? tr('Выберите рыбу', 'Select a fish') :
    !amount ? tr('Выберите 1 или 3 вида', 'Choose 1 or 3 species') :
    mixed ? tr('Рыбное ассорти', 'Mixed order') + ' · +' + money(mixedBonus) : titleOf(selected[0])
  return `<div class="fieldTool creelTool">
    <div class="toolIntro">${craftArt('creel', grade)}<p>${tr('Выберите одну рыбу из рюкзака. Продать её можно в магазине у станции.',
      'Sell a fish from your bag at the station grocery.')}
      ${grade === 2 ? tr('За 3 разных вида сразу получите ещё ', 'For 3 different species together, earn an extra ') + money(mixedBonus) + '.' : ''}</p></div>
    <h3>${icon(Store, 18)}${localShop()}<small>${inside ? tr('Вы здесь', 'You’re here') : bearing(grocery)}</small></h3>
    <div class="marketRows">${Object.keys(fishPrices).map(option).join('')}</div>
    <div class="marketTotal">
      <div><b>${selection}</b><small>${tr('В кошельке', 'Wallet')} · ${money(bag.roubles)}</small></div>
      <button data-sell-fish="${amount}" ${inside && amount ? '' : 'disabled'}>${tr('Продать', 'Sell')}${amount ? ' · ' + money(amount) : ''}</button>
    </div>
    <p role="status">${inside ? '' : tr('Зайдите в магазин для продажи.', 'Go inside the grocery to sell.')}</p>
  </div>`
}

export function moneyBook(bag, icon, bearing, inside) {
  const book = bag.ledger
  const row = (label, value) => `<div><dt>${label}</dt><dd>${money(value)}</dd></div>`
  const amount = bag.returnValue, kept = bag.keptEmpties(true)
  const slip = bag.craftGrade('ledger') === 2 ? `<section class="returnSlip">
    <h3>${icon(Store)}${localShop()}<small>${inside ? tr('Вы здесь', 'You’re here') : bearing(grocery)}</small></h3>
    <p>${tr('Сдать пустые бутылки, банки и жестянки по ', 'Return empty bottles, jars and tins for ')}${containerRate}${tr(' ₽ за штуку.', ' ₽ each.')}
      ${kept ? tr('В пенале', 'Kept for crafting') + ' · ' + kept : ''}</p>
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
      ${row(tr('Продажа рыбы', 'Fish sales'), book.fish)}
      ${row(tr('Возвраты', 'Refunds'), book.refunds)}
      ${book.received ? row(tr('От друзей', 'From friends'), book.received) : ''}
    </dl><dl>
      ${row(tr('Потрачено', 'Spent'), book.spent)}
      ${row(tr('Покупки', 'Shopping'), book.shopping)}
      ${row(tr('Одежда', 'Clothing'), book.garments)}
      ${row(tr('Сборы', 'Fees'), book.fees)}
      ${book.sent ? row(tr('Друзьям', 'To friends'), book.sent) : ''}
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
// Details a walker can check against the town itself. Keep the text free
// of hidden cats, narrative objectives and undiscovered map pins.
const localNotes = {
  station: ['Здесь заканчивается электрифицированный участок пути. За северным переездом провода исчезают.',
    'The electric line ends at Kuznechnoe. Watch the overhead wires disappear beyond the northern crossing.'],
  quarry: ['В центре посёлка от толчка до грохота взрыва проходит около шести секунд.',
    'In the centre of town you can count about six seconds between the tremor and the sound of a blast.'],
  sunshop: ['В сумерках у магазина один рыжий кот любит свернуться клубком в пустой коробке.',
    'At dusk a ginger cat sometimes curls up in a discarded box outside the shop.'],
  novostroyek: ['Зимним вечером поглядите на окна четвёртого дома. Иногда за тёплым стеклом мелькает чей-то силуэт.',
    'On winter evenings, watch the lit windows at No. 4. Sometimes a shadow passes behind the glass.'],
  beach: ['Когда после утренней грозы над Окунёвкой выходит солнце, повернитесь к нему спиной. Над водой бывает двойная радуга.',
    'When the sun comes out after a morning storm, turn your back to it. Sometimes two rainbows span Okunovka.'],
  milka: ['В витрине у окна среди камней на песке стоит жёлтая миска. Рядом два костюма, взрослый и детский.',
    'Look for a yellow bowl among the stones in the window display. The costumes beside it are sized for a woman and a girl.'],
  'lovers-rock': ['Вершина всего в 42 метрах над уровнем моря. Попробуйте разглядеть с неё купол церкви.',
    'The summit is just 42 metres above sea level. See if you can pick out the church dome from here.'],
  hike: ['За табличкой посмотрите под ноги. Через сырые места поперёк тропы уложены берёзовые жерди.',
    'Look down after the hanging sign. Birch poles laid across the trail carry walkers over the wet ground.'],
}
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
  const note = (shape, title, spot, text, aside) => `<article><h3>${icon(shape, 17)}${title}<small>${bearing(spot)}</small></h3><p>${text}</p>${aside ? `<p class="guideAside">${tr(...aside)}</p>` : ''}</article>`
  const landmark = spot => {
    const { place } = spot
    return note(place.icon || MapPin, nameOf(place), spot, tr(place.aboutRu, place.about), localNotes[place.id])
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
