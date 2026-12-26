import { ArrowRight, Check, Compass, Package, Stamp, Trash2 } from 'lucide'
import { bagArt } from './bagArt.js'
import { titleOf } from './items.js'
import { recyclingRate } from './pocket.js'
import { expressAvailable } from './feeder.js'
import { food } from './foodPlan.js'
import { stampDesk } from './routeSlip.js'
import { tr } from './language.js'

// Coordinates survive reordering the list of openings.
export const binKey = ({ x, z }) => Math.round(x * 100) + ',' + Math.round(z * 100)

const canRetrieve = (parcel, key) => parcel.ready ? key !== parcel.source : key === parcel.source

function quantity(id, n) {
  const size = food(id)?.portions || 1
  const full = Math.floor(n / size), rest = n % size
  return rest ? (full ? full + ' + ' : '') + rest + '/' + size : '×' + full
}

export function collectionStop(bins, s, parcel) {
  let best, nearest = Infinity
  for (const b of bins) {
    if (parcel && !canRetrieve(parcel, binKey(b))) continue
    const d = (s.x - b.x) ** 2 + (s.z - b.z) ** 2
    if (d < nearest) {
      best = b
      nearest = d
    }
  }
  return best
}

// A perforated brass check, stamped on the face with the crossed hammers.
const token = `<svg viewBox="0 0 96 90" aria-hidden="true" class="mineToken">
  <g transform="rotate(-12 46 45)" stroke-linejoin="round">
    <path fill="#744726" stroke="#251e18" stroke-width="3" d="M14 26 34 8h30l19 19v45L67 84H26L12 68Z"/>
    <path fill="#daa352" stroke="#f5d493" stroke-width="2" d="M14 23 33 6h28l19 18v44L65 80H27L12 64Z"/>
    <path fill="none" stroke="#966332" d="M18 25 35 11h24l16 15v40l-12 9H28L17 61Z"/>
    <path fill="#efc372" d="M19 26 36 12h22l9 9-49 37Z"/>
    <circle cx="46" cy="18" r="6" stroke="#f4d394" fill="#724823"/>
    <circle cx="46" cy="19" r="4" fill="#1c3233"/>
    <path stroke="#724521" stroke-width="4" d="m30 31 31 23M61 31 31 54"/>
    <path stroke="#724521" stroke-width="7" d="m25 38 10-13m32 13L56 25"/>
    <path stroke="#f6d897" stroke-width="1.2" d="m38 35 23 17M54 35l-9 6"/>
    <text font-family="monospace" font-weight="bold" font-size="14" x="46" y="70" text-anchor="middle" fill="#60391a">7–20</text>
  </g>
</svg>`

export function chipCard(s, bag, icon) {
  if (!s.watch || !bag.hasToken) return ''
  if (bag.neural) return `<div class="chipActive">${icon(Compass, 17)}
    <span>${tr('Нейросвязь · Компас и метки включены', 'Neural AI · Compass and pointing online.')}</span>${icon(Check, 16)}</div>`
  return `<section class="chipCard">${token}<div>
    <small>${tr('РОВНОЕ · 7–20', 'ROVNOYE · 7–20')}</small>
    <b>${tr('Шахтёрский жетон', 'Miner’s token')}</b>
    <p>${tr('Принтер выдал талон на завтра. На нём тот же номер.', 'The printer issued a slip for tomorrow. Same number.')}</p>
    <button data-inspect-token ${s.mode === 'walk' ? '' : 'disabled'}>${tr('Осмотреть жетон', 'Examine token')}${icon(ArrowRight, 16)}</button>
    </div></section>`
}

export function gearNote(s) {
  return s.neural ? tr('Поле телепортации чипа охватывает надетые вещи. Содержимое сумки остаётся за пределами поля.',
    'The chip’s teleport field covers worn gear. Your bag’s contents are outside it.')
    : tr('В полночь снаряжение исчезнет.', 'Gear resets at midnight.')
}

export function collectionNote(s, bag, icon, bearingTo, bins = []) {
  if (!s.neural || !s.overnight.gear) return ''
  const { gear, limit } = s.overnight
  const parcels = bag.parcels, capacity = bag.binCapacity(limit, gear)
  const row = (label, info, parcel) => {
    const b = collectionStop(bins, s, parcel)
    return `<div class="collectionNote">${icon(Package, 19)}<div><b>${label}</b>
      <small>${info}</small>${b ? `<small>${tr('Бак', 'Bin')} · ${bearingTo(b)}</small>` : ''}</div></div>`
  }
  const sent = parcels.map(p => row(titleOf(p.id) + ' ' + quantity(p.id, p.count),
    p.ready ? tr('Доставлено во все остальные баки. Забрать можно один раз.', 'Delivered to all other bins. Collect once.')
      : tr('До утра можно забрать здесь. Потом — в любом другом баке.', 'Recall at the original bin today. Collect at any other bin after dawn.'), p))
  if (parcels.length < capacity) {
    const fast = expressAvailable(s, bag)
    const label = fast ? tr('Линия карьера · 7–20', 'Quarry line · 7–20') : tr('Ночной сбор', 'Night collection')
    sent.push(row(label + ' · ' + parcels.length + '/' + capacity,
      fast ? tr('Первое отправление уйдёт сразу. Забери его в любом другом баке.', 'Your first stack travels immediately. Collect it at any other bin.')
        : tr('Сдай припасы в бак. Утром забери из любого другого.', 'Leave supplies in a bin. Collect them from any other bin next morning.')))
  }
  return sent.join('')
}

export function collectionPanel(b, bag, icon, empties, s, together = false, paid) {
  const { gear, limit } = s.overnight
  const capacity = bag.binCapacity(limit, gear)
  if (!capacity) return ''
  const source = binKey(b), parcels = bag.parcels
  const supplies = bag.atRisk().filter(id => bag.canDeposit(id, limit, gear))
  const fast = expressAvailable(s, bag)
  const item = (id, count) => (bagArt({ id }) || icon(Package, 26)) +
    `<b>${titleOf(id)} <small>${quantity(id, count)}</small></b>`
  const stored = parcels.map(p => {
    const action = p.ready ? tr('Получить', 'Collect') : tr('Вернуть', 'Take back')
    const wait = p.ready ? tr('В любом другом баке', 'Any other bin') : tr('Утром', 'After dawn')
    return `<div class="parcelLine">${item(p.id, p.count)}
      ${canRetrieve(p, source) ? `<button data-reclaim="${p.id}">${action}${icon(ArrowRight, 16)}</button>` : `<small>${wait}</small>`}</div>`
  })
  return `<section class="collectionPanel">
    <div class="collectionStamp">${icon(Stamp, 21)} ${tr('Ночная смена', 'Night shift')} · ${String(b.i + 1).padStart(3, '0')}</div>
    <h2>${together ? tr('Мои посылки', 'My parcels') : tr('Пункт сбора', 'Collection point')} <small>${parcels.length} / ${capacity}</small></h2>
    ${together ? `<small>${tr('Бак общий. Места, посылки и рубли у каждого свои.', 'Shared bin. Separate slots, parcels and roubles.')}</small>` : ''}
    <p>${fast ? tr('Линия карьера · 7–20. Первое отправление сразу появится в любом другом баке.',
      'Quarry line · 7–20. Your next stack will arrive at every other bin immediately.')
      : tr('До полуночи можно забрать здесь. Утром — в любом другом баке. Бак у нас один. Отверстий много.',
        'Take it back here before midnight or collect it at any other bin after dawn. One bin. Many openings.')}</p>
    <div class="sendStacks">${stored.join('')}</div>
    <div class="binRefund">${icon(Trash2, 17)} <span>${tr('За пустую упаковку', 'Per empty')} · ${recyclingRate} ₽</span>
      ${empties ? `<button data-tidy>${tr('Сдать', 'Recycle')} ×${empties} · +${empties * recyclingRate} ₽</button>` : ''}</div>
    ${supplies.length ? `<div class="sendStacks">${supplies.map(id => `<button data-send-stack="${id}">${item(id, bag.stackSize(id))}
      <span>${fast ? tr('Срочно', 'Send now') : tr('Сдать', 'Send')}${icon(ArrowRight, 16)}</span></button>`).join('')}</div>`
      : parcels.length < capacity ? `<p>${tr('Принеси еду, находки или радиодетали.', 'Bring food, foraged supplies or loose radio parts.')}</p>` : ''}
    ${stampDesk(s, bag, paid)}
    <small role="status" data-failure></small></section>`
}
