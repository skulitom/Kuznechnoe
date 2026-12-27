import { freightPaper } from './freightRide.js'
import { boardingStub } from './benchTicket.js'
import { carbonLabel } from './pencil.js'
import { tokenArt } from './tokenArt.js'
import { ArrowRight, Check, Compass, Moon, Package, Flashlight, Stamp, Sunrise, Trash2, Zap } from 'lucide'
import { bagArt } from './bagArt.js'
import { binKey } from './claimPlan.js'
import { titleOf } from './items.js'
import { money } from './money.js'
import { recyclingRate, cleanupBonus, cleanupGoal } from './pocket.js'
import { expressAvailable, flashAvailable } from './feeder.js'
import { food } from './foodPlan.js'
import { foldedPostmark, meterSketch } from './postmarkDesk.js'
import { clues, followPostmark, unmarkedMail } from './questTracker.js'
import { stampDesk } from './routeSlip.js'
import { tr } from './language.js'

export { binKey, tokenArt }

const canRetrieve = (parcel, key) => parcel.ready ? key !== parcel.source : key === parcel.source

export function quantity(id, n) {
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

export function chipCard(s, bag, icon) {
  if (!s.watch || !bag.hasToken) return ''
  if (bag.neural) return `<div class="chipActive">${icon(Compass, 17)}
    <span>${tr('7–20 · Компас', '7–20 · Compass')}</span>${icon(Check, 16)}</div>`
  return `<section class="chipCard">${tokenArt}<div>
    <small>${tr('РОВНОЕ · 7–20', 'ROVNOYE · 7–20')}</small>
    <b>${tr('Шахтёрский жетон', 'Miner’s token')}</b>
    <p>${bag.tokenOpen ? tr('Крышка сдвинута. Под ней тонкая пластинка.', 'The cover has slid back. A thin insert sits inside.')
      : tr('Латунь. На ребре тонкая щель.', 'Brass. A thin seam runs around the edge.')}</p>
    <button data-inspect-token ${s.mode === 'walk' ? '' : 'disabled'}>${tr('Осмотреть жетон', 'Examine token')}${icon(ArrowRight, 16)}</button>
    </div></section>`
}

export function gearNote(s) {
  return s.neural ? tr('Жетон надет. Снаряжение в описи.', 'Token worn. Equipment on the manifest.')
    : tr('В полночь снаряжение исчезнет.', 'Gear resets at midnight.')
}

export function collectionNote(s, bag, icon, bearingTo, bins = []) {
  if (!s.neural || !s.overnight.gear) return ''
  const { gear, limit } = s.overnight
  const parcels = bag.parcels, capacity = bag.binCapacity(limit, gear)
  const row = (label, info, parcel) => {
    const b = collectionStop(bins, s, parcel)
    const place = !parcel ? tr('Бак', 'Bin') : parcel.ready ? tr('Получить', 'Collect') : tr('Вернуть', 'Recall')
    return `<div class="collectionNote">${icon(Package, 19)}<div><b>${label}</b>
      <small>${info}</small>${b ? `<small>${place} · №${String(b.i + 1).padStart(3, '0')} · ${bearingTo(b)}</small>` : ''}</div></div>`
  }
  const sent = parcels.map(p => row(titleOf(p.id) + ' ' + quantity(p.id, p.count),
    p.nightOnly ? tr('Только ночью · Выдача в 06:00 в другом баке.', 'Night only · Collect at a different bin at 06:00.')
      : p.ready ? tr('Доставлено во все остальные баки. Забрать можно один раз.', 'Delivered to all other bins. Collect once.')
      : tr('Выдача в другом баке с 06:00. До отправки можно вернуть.', 'Delivery at 06:00 to a different bin. Recall before pickup.'), p))
  if (parcels.length < capacity) {
    const fast = expressAvailable(s, bag)
    const label = fast ? tr('Линия карьера · 7–20', 'Quarry line · 7–20') : tr('Ночной сбор', 'Night collection')
    sent.push(row(label + ' · ' + parcels.length + '/' + capacity,
      fast ? tr('Срочная почта работает. Один груз уйдёт без очереди.', 'Express available. One stack can travel immediately.')
        : bag.delivered ? tr('На отправке и выдаче разные номера баков.', 'Dispatch and collection have different bin numbers.')
        : tr('Выемка в 23:59 · Выдача в 06:00', 'Pickup 23:59 · Delivery 06:00')))
  }
  if (s.benchFare === 'held') sent.unshift(row(tr('Обратный талон', 'Return ticket'),
    tr('Один рейс до весовой.', 'One ride to the quarry scales.')))
  if (bag.flashCell) sent.unshift(row(tr('Фонарь · Заряд 1', 'Flashlight · 1 charge'),
    bag.expressUsed ? tr('Срочный рейс уже был. Заряд остался.', 'Express has run. Charge held in reserve.')
      : s.feederOn ? tr('Линия под током. Заряд про запас.', 'Line live. Charge held in reserve.')
        : flashAvailable(s, bag) ? tr('Срочная почта без тока.', 'Express post without mains power.')
          : tr('Закрепи фонарь на одежде.', 'Clip on the flashlight.')))
  const marks = bag.postmarks
  if (marks.night && !marks.express) {
    if (!bag.knows('post-line')) sent.unshift(foldedPostmark(marks.night))
    // When the lead is active the same sketch sits beside its bearing.
    else if (s.discoveries & clues.meter || !followPostmark(s, bag, marks))
      sent.unshift(`<div class="collectionNote" data-stamp-back tabindex="-1">
        <div><b>${tr('Старая подстанция · Срочная почта', 'Old substation · Express mail')}</b>${meterSketch()}</div></div>`)
  } else if (unmarkedMail(bag, marks) && !parcels.length) {
    sent.unshift(`<div class="collectionNote">${icon(Stamp, 19)}<div><b>${tr('Старый корешок', 'Old parcel stub')}</b>
      <small>${tr('Посылка получена. На месте штампа — обрывок бумаги.',
        'Collected. A torn scrap of paper where the postmark should be.')}</small></div></div>`)
  }
  return freightPaper(s, bag, bins, bearingTo) + sent.join('')
}

export function postmarkButton(bag, icon) {
  const { night, express } = bag.postmarks
  if (!night && !express) return ''
  const label = night && express ? tr('Сравнить штампы', 'Compare postmarks') : tr('Посмотреть штамп', 'Check postmark')
  return `<button type="button" data-check-post>${icon(Stamp, 17)} ${label}
    <span>${express ? icon(Zap, 16) : ''}${night ? icon(Moon, 16) : ''}</span></button>`
}

function sorting(fast, held, icon, flash) {
  const soon = fast ? tr('Срочно', 'Express') : tr('Первым рейсом', 'First pickup')
  return `<div class="binSort" role="group" aria-label="${tr('Отправление', 'Dispatch')}">
    <label><input type="radio" name="pickup" value="first" ${held ? '' : 'checked'}>${icon(Zap, 16)}${soon}</label>
    <label><input type="radio" name="pickup" value="night" ${held ? 'checked' : ''}>${icon(Moon, 16)}${tr('Только ночью', 'Night only')}</label>
    ${flash ? `<label><input type="radio" name="pickup" value="flash">${icon(Flashlight, 16)}${tr('Вспышка', 'Flash')}</label>` : ''}
  </div>`
}

function timetable(icon, empty) {
  const examples = empty ? ['alenka', 'bely', 'rezistory'].map(id => bagArt({ id })).join('') : ''
  return `<div class="binTimetable">
    ${examples ? `<span class="binExamples" aria-hidden="true">${examples}</span>` : ''}
    <span>${icon(Moon, 17)}<b>23:59</b></span>
    <i></i>${icon(ArrowRight, 17)}
    <span>${icon(Sunrise, 18)}<b>06:00</b></span>
  </div>`
}

export function collectionPanel(b, bag, icon, empties, s, together = false, paid, reserved) {
  const { gear, limit } = s.overnight
  const capacity = bag.binCapacity(limit, gear)
  if (!capacity) return ''
  const source = binKey(b), parcels = bag.parcels
  const kept = bag.keptEmpties()
  const supplies = bag.atRisk().filter(id => bag.canDeposit(id, limit, gear))
  const fast = expressAvailable(s, bag)
  const flash = flashAvailable(s, bag)
  // The crew can power the line before a newcomer sees their first lid.
  // Keep a night receipt within reach and preserve an explicit pickup choice.
  const hold = reserved ?? (together && (!fast || !bag.receipt && !parcels.length))
  const choice = !bag.expressUsed && supplies.length > 0
  const item = (id, count) => (bagArt({ id }) || icon(Package, 26)) +
    `<b>${titleOf(id)} <small>${quantity(id, count)}</small></b>`
  const stored = parcels.map(p => {
    const action = p.ready ? tr('Получить', 'Collect') : tr('Вернуть', 'Take back')
    const wait = p.ready ? tr('В любом другом баке', 'Any other bin') : tr('Утром', 'After dawn')
    return `<div class="parcelLine">${item(p.id, p.count)}${p.nightOnly ? `<span class="nightHold" title="${tr('Только ночью', 'Night only')}">${icon(Moon, 16)}</span>` : ''}
      ${canRetrieve(p, source) ? `<button data-reclaim="${p.id}">${action}${icon(ArrowRight, 16)}</button>` : `<small>${wait}</small>`}
      ${flash && !p.ready && !p.nightOnly ? `<button data-use-flash="${p.id}">${icon(Flashlight, 16)}${tr('Вспышка · Отправить срочно', 'Flash · Send express')}</button>` : ''}</div>`
  })
  return `<section class="collectionPanel">
    <div class="collectionStamp">${icon(Stamp, 21)} ${tr('Ночная смена', 'Night shift')} · ${String(b.i + 1).padStart(3, '0')}${carbonLabel(bag.pencil)}</div>
    <h2>${together ? tr('Мои посылки', 'My parcels') : tr('Пункт сбора', 'Collection point')} <small>${parcels.length} / ${capacity}</small></h2>
    ${together ? `<small>${tr('Бак общий. Места, посылки и рубли у каждого свои.', 'Shared bin. Separate slots, parcels and roubles.')}</small>` : ''}
    ${bag.bay ? `<small class="binBay">${tr('Камера хранения · +1 место', 'Left luggage · +1 slot')}</small>` : ''}
    ${s.benchFare === 'held' ? boardingStub() : ''}
    ${postmarkButton(bag, icon)}
    ${!bag.receipt && !parcels.length ? timetable(icon, !supplies.length) : ''}
    <p>${tr('До отправки можно забрать здесь. После — в любом другом баке. Бак один. Отверстий много.',
      'Take it back here before pickup. Collect at any other bin after delivery. One bin. Many openings.')}</p>
    <div class="sendStacks">${stored.join('')}</div>
    <div class="binRefund">${icon(Trash2, 17)} <span>${tr('За пустую упаковку', 'Per empty')} · ${money(recyclingRate)}
      <small>${tr('Бонус за день', 'Daily bonus')} · ${bag.recycled}/${cleanupGoal} · +${money(cleanupBonus)}${bag.recycled === cleanupGoal ? ' ✓' : ''}</small>
      ${kept ? `<small>${tr('В пенале', 'Kept for crafting')} · ${kept}</small>` : ''}</span>
      ${empties ? `<button data-tidy>${tr('Сдать', 'Recycle')} ×${empties} · +${money(bag.recyclingPay(empties))}</button>` : ''}</div>
    ${choice ? sorting(fast, hold, icon, flash) + `<small class="binSchedule">
      <span>${fast ? tr('Линия карьера · 7–20. Один груз без очереди.', 'Quarry line · 7–20. One stack skips the queue.') :
        tr('Выемка в полночь или раньше, если дадут ток.', 'Pickup at midnight or sooner if the power comes on.')}</span>
      <span>${tr('Выемка в 23:59 · Выдача в 06:00', 'Pickup 23:59 · Delivery 06:00')}</span>
      ${flash ? `<span>${tr('Срочно · Один заряд фонаря. Выдача сразу в другом баке.',
        'Express · Uses one flashlight charge. Collect immediately at a different bin.')}</span>` : ''}</small>` : ''}
    ${supplies.length ? `<div class="sendStacks">${supplies.map(id => `<button data-send-stack="${id}">${item(id, bag.stackSize(id))}
      <span>${tr('Сдать', 'Send')}${icon(ArrowRight, 16)}</span></button>`).join('')}</div>`
      : parcels.length < capacity ? `<p>${tr('Принеси еду, находки или радиодетали.', 'Bring food, foraged supplies or loose radio parts.')}</p>` : ''}
    ${stampDesk(s, bag, paid)}
    <small role="status" data-failure></small></section>`
}
