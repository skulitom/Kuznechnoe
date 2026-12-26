import { ArrowRight, Check, Compass, Package, Stamp, Trash2 } from 'lucide'
import { bagArt } from './bagArt.js'
import { titleOf } from './items.js'
import { crew } from './gameMode.js'
import { expressAvailable } from './feeder.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { mapperId } from './mapperPlan.js'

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
  <g transform="rotate(12 71 59)">
    <rect x="63" y="41" width="26" height="35" rx="6" fill="#397366" stroke="#183e39" stroke-width="2"/>
    <path stroke="#fbe4a7" stroke-width="3" d="M64 48h7m-7 6h7m-7 6h7m-7 6h7m10-18h7m-7 6h7m-7 6h7m-7 6h7"/>
    <rect x="70" y="47" width="12" height="23" rx="2" fill="#213936"/><circle cx="76" cy="53" r="2" fill="#97f3cd"/>
  </g></svg>`

export function chipCard(s, bag, icon) {
  if (!s.watch || !bag.noted.devices.has(mapperId)) return ''
  if (bag.neural) return `<div class="chipActive">${icon(Compass, 17)}
    <span>${tr('Нейрочип · Компас и метки включены', 'Neural chip · Compass and pointing online')}</span>${icon(Check, 16)}</div>`
  return `<section class="chipCard">${token}<div>
    <small>${tr('ТАБЕЛЬНАЯ · 7–20', 'SHIFT OFFICE · 7–20')}</small>
    <b>${tr('Шахтёрский жетон', 'Miner’s token')}</b>
    <p>${tr('Нейрочип в жетоне крепится за ухом. Добавляет компас и метки там, куда показывают друзья.',
      'A neural chip clips behind your ear. It adds a compass and marks the spots your friends point to.')}</p>
    <button data-install-chip ${s.mode === 'walk' ? '' : 'disabled'}>${tr('Установить чип', 'Install chip')}${icon(ArrowRight, 16)}</button>
    </div></section>`
}

export function gearNote(s) {
  if (s.overnight.gear) return crew
    ? tr('Снаряжение бригады числится на смене. В полночь его не заберут.', 'Crew gear is still on shift. Midnight leaves it alone.')
    : tr('Снаряжение числится на смене. В полночь его не заберут.', 'Your gear is still on shift. Midnight leaves it alone.')
  return s.neural ? tr('Отметься у старого телевизора напротив дома, чтобы сберечь снаряжение.',
    'Register at the old TV across from home to keep your gear.')
    : tr('Снаряжение заберут в полночь. Присмотрись к старому телевизору у баков.',
      'Gear resets at midnight. Take a closer look at the old TV by the bins.')
}

export function collectionNote(s, bag, icon, bearingTo, bins = []) {
  if (!s.neural || !s.overnight.gear) return ''
  const parcel = bag.parcel
  const b = collectionStop(bins, s, parcel)
  const fast = expressAvailable(s, bag), early = parcel?.ready && bag.expressUsed
  const label = !parcel && fast ? tr('Линия карьера · 7–20', 'Quarry line · 7–20') : !parcel ? tr('Ночной сбор', 'Night collection') : titleOf(parcel.id)
  const info = !parcel && fast ? tr('Первое отправление уйдёт сразу. Забери его в любом другом баке.',
    'Your first stack travels immediately. Collect it at any other bin.')
    : early ? tr('Прибыло досрочно. Забери в другом баке.', 'Delivered early. Claim it at any other bin.')
    : !parcel ? tr('Сдай в бак один вид припасов. Утром забери из любого другого.', 'Leave one stack in a bin. Collect it from any other bin next morning.')
    : parcel.ready ? tr('Доставлено во все остальные баки. Забрать можно один раз.', 'Delivered to all other bins. Collect once.')
    : tr('До утра можно забрать здесь. Потом — в любом другом баке.', 'Recall at the original bin today. Collect at any other bin after dawn.')
  return `<div class="collectionNote">${icon(Package, 19)}<div><b>${label}</b>
    <small>${info}</small>${b ? `<small>${tr('Бак', 'Bin')} · ${bearingTo(b)}</small>` : ''}</div></div>`
}

export function collectionPanel(b, bag, icon, empties, s) {
  const source = binKey(b), parcel = bag.parcel, here = parcel?.source === source
  const mayCollect = parcel && canRetrieve(parcel, source)
  const supplies = !parcel && bag.atRisk(true).filter(bag.canDeposit)
  const fast = expressAvailable(s, bag)
  const info = parcel ? parcel.ready
    ? here ? tr('Этот бак уже был отправителем. Обратись в любой другой.', 'This bin was the sender. Apply at any other bin.')
      : bag.expressUsed ? tr('Линия карьера · 7–20. Опоздание составило минус одну ночь.',
        'Quarry line · 7–20. Your parcel is one night early.')
      : tr('Получено завтра. Подпись вчерашняя.', 'Delivery confirmed tomorrow. Signed yesterday.')
    : here ? tr('Отправится в полночь. До отправки можно забрать.', 'Leaves at midnight. You can still take it back.')
      : tr('Ещё в пути. До утра отправление можно забрать у первого бака.', 'In transit. Until dawn, recall it at the original bin.')
    : fast ? tr('Линия карьера · 7–20. Одно срочное отправление. Сразу забери его из любого другого бака.',
      'Quarry line · 7–20. One immediate delivery. Send a stack and collect it at any other bin now.')
    : tr('Оставь одну стопку до утра. Заберёшь в любом другом баке. Мусорный бак у нас один. Отверстий много.',
      'Send one stack overnight. Collect it from any other bin. The town has one bin and a remarkable number of openings.')
  const item = id => (bagArt({ id }) || icon(Package, 26)) +
    `<b>${titleOf(id)} <small>${quantity(id, parcel?.count ?? bag.stackSize(id))}</small></b>`
  return `<section class="collectionPanel">
    <div class="collectionStamp">${icon(Stamp, 21)} ${tr('Ночная смена', 'Night shift')} · ${String(b.i + 1).padStart(3, '0')}</div>
    <h2>${tr('Пункт сбора', 'Collection point')}</h2>
    <p>${info}</p>
    ${parcel ? `<div class="parcelLine">${item(parcel.id)}</div>
      ${mayCollect ? `<button data-reclaim>${parcel.ready ? tr('Получить', 'Collect') : tr('Вернуть в сумку', 'Take back')}${icon(ArrowRight, 18)}</button>` : ''}`
      : supplies.length ? `<div class="sendStacks">${supplies.map(id => `<button data-send-stack="${id}">${item(id)}
        <span>${fast ? tr('Срочно', 'Send now') : tr('Сдать', 'Send')}${icon(ArrowRight, 16)}</span></button>`).join('')}</div>`
        : `<p>${tr('Принимаем еду, находки и свободные радиодетали. Сними замок в инвентаре, если припасы защищены.',
          'Accepts food, foraged supplies and loose radio parts. Unlock protected stacks in Inventory first.')}</p>`}
    ${empties ? `<button data-tidy>${icon(Trash2, 17)}${tr('Выбросить пустое', 'Discard empties')} · ${empties}</button>` : ''}
    <small role="status"></small></section>`
}
