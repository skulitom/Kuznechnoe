import { ArrowUpRight, Check, CupSoda, House, LockKeyhole, LockKeyholeOpen, Map as MapFold, MapPin, Sunrise } from 'lucide'
import { tr } from './language.js'
import { dayPlan } from './questTracker.js'
import { chipCard, collectionNote, gearNote } from './collection.js'
import { dialId } from './dialPlan.js'
import { mapEquipped, returnStops } from './returnVisit.js'
import { titleOf } from './items.js'
import { mapperId } from './mapperPlan.js'
import { periodName } from './storyClock.js'

export function tickets(s, bag, icon, bearingTo) {
  if (!s.watch || !bag.neural || !bag.portions(mapperId)) return ''
  const rides = returnStops(bag).map(stop => {
    const { id, walk: [x, z] } = stop
    return `<button data-return="${id}" ${s.mode === 'walk' ? '' : 'disabled'}>
      ${icon(id === 'home' ? House : MapPin, 18)}
      <span>${tr(stop.shortRu, stop.name)}<small>${bearingTo({ x, z })}</small></span>${icon(ArrowUpRight, 16)}</button>`
  }).join('')
  const note = !mapEquipped(bag) ? tr('Закрепи карту в снаряжении для телепортации.', 'Equip the map to teleport.')
    : !rides ? tr('Карта запоминает места, куда ты дошёл пешком.', 'Your map remembers places you reach on foot.')
    : tr('Выбери место здесь или на карте. Выйди на улицу, отдохни и освободи руки. Карту можно оставить.',
      'Choose a place here or on the map. Stand outside, rested and empty-handed. You can hold the map.')
  return `<section class="dayRides"><h3>${icon(MapFold, 17)}${tr('Телепортация', 'Teleport')}</h3>
    ${rides ? `<div>${rides}</div>` : ''}<small role="status">${note}</small></section>`
}

export function storageNote(bag) {
  return bag.noted.devices.has(dialId)
    ? tr('Почини часы в приборе с подстанции, чтобы сберечь одну стопку припасов до утра.',
      'Repair the clock in the substation device to keep one stack overnight.')
    : tr('В полночь спишут припасы. Память списать не удалось.',
      'Midnight claims loose supplies. Memory proved harder to confiscate.')
}

function skyline(night) {
  const light = night ? '#fed38a' : '#f4e8c8'
  return `<svg aria-hidden="true" viewBox="0 0 166 78" fill="none">
    <circle cx="104" cy="32" r="25" fill="${night ? '#6e8990' : '#e8a65c'}"/>
    <path fill="#89aaa1" d="M0 66q18-22 50-18t43-1q25-13 42-6t31 16v15H0Z"/>
    <path stroke="#536f6a" stroke-width="1.2" d="M5 27q25 15 54-3t46-4M20 29v36m-6-35h12"/>
    <path d="M37 66V38h26V22h46v44" fill="#527b7a"/>
    <path fill="#376467" d="M58 22h56v4H58zm51 0 22 10v34h-22zM32 37h31v4H32z"/>
    <path d="M70 32h34m-34 9h34m-34 9h34m-34 9h34M43 46h17M43 55h17" stroke="${light}" stroke-dasharray="4 5" stroke-width="4"/>
    <path fill="#244e51" d="M4 67h26l-6-1 7-12h-4l7-12 7 12h-4l6 12h35v-9h8v9h31l9-18h-4l8-17 8 17h-4l8 18h3l-6-1 5-11h-3l7-13 7 13h-3l6 12h5v4H4Z"/>
    <path stroke="#ad5136" stroke-width="2.5" d="M84 65q-31 3-23 9h62q24 0 18-8"/>
  </svg>`
}

export function daySheet(s, bag, icon, bearingTo, bins) {
  const { gear, limit } = s.overnight
  const { day } = s.watch
  const plan = dayPlan(s.discoveries ?? 0, s, bag)
  const safe = bag.protectedItems(limit, gear)
  const supplies = bag.atRisk(gear)
  const lost = supplies.length - safe.length
  const dawn = bag.morning
  const note = dawn && (dawn.lost || dawn.kept.length)
    ? `<div class="lastDawn">${icon(Sunrise, 19)}<span><b>${tr('С утра', 'This morning')}</b>${[
        dawn.kept.length && tr('Сохранено — ', 'Kept ') + dawn.kept.map(titleOf).join(', '),
        dawn.lost && tr('Списано за ночь · ' + dawn.lost,
          dawn.lost === 1 ? 'Midnight claimed one stack' : `Midnight claimed ${dawn.lost} stacks`),
      ].filter(Boolean).join(' · ')}</span></div>` : ''
  const buttons = !limit ? '' : supplies.map(id => {
    const held = safe.includes(id)
    return `<button data-save-stack="${id}" aria-pressed="${held}" ${!held && safe.length >= limit ? 'disabled' : ''}>
      ${icon(held ? LockKeyhole : LockKeyholeOpen, 15)}${titleOf(id)}</button>`
  }).join('')
  const storage = !limit ? storageNote(bag)
    : !supplies.length ? tr('Под замком припасы доживут до утра.', 'Lock a stack to keep it overnight.')
    : !lost ? tr('Всё под замком. Полночь уйдёт с пустыми руками.', 'All supplies locked. Midnight gets nothing.')
    : tr('Замок сохранит припасы. Без защиты · ', 'Lock a stack to keep it. At risk · ') + lost
  return `<section class="daySlip">
      <div><b>${tr('Вторник', 'Tuesday')} · ${tr('День', 'Day')} ${day}</b>
        <strong>${periodName(s.timeOfDay)}</strong></div>
      ${skyline(s.timeOfDay === 'night')}
    </section>
    ${chipCard(s, bag, icon)}
    ${note}
    ${s.timeOfDay === 'morning' && s.tea?.cups.some(Boolean) ? `<div class="lastDawn">${icon(CupSoda, 19)}<span>${tr(
      'На кухне чай. Восстанавливает здоровье на ходу. Рецепт засекречен бабушкой.',
      'Tea on the kitchen table restores health on the move. Grandma has classified the recipe.')}</span></div>` : ''}
    <ol class="dayLeads">${plan.map(row => `<li><b>${tr(...row.text)}</b><small>${tr(...row.detail)}</small></li>`).join('')}</ol>
    ${collectionNote(s, bag, icon, bearingTo, bins)}
    ${tickets(s, bag, icon, bearingTo)}
    <section class="daySaves">
      <h3>${icon(LockKeyhole, 16)}${tr('До утра', 'Overnight')}${limit ? `<span>${safe.length} / ${limit}</span>` : ''}</h3>
      <small>${storage}</small>
      ${buttons ? '<div>' + buttons + '</div>' : ''}
      <small class="dayGear">${gear ? icon(Check, 16) : ''}${gearNote(s)}</small>
    </section>`
}
