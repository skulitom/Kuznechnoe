import { periodName, storyDate } from './storyClock.js'
import { claimNote } from './claimDesk.js'
import { railwayNote } from './railwayLead.js'
import { ArrowUpRight, CloudRain, Check, ChevronDown, House, UsersRound, Map as MapFold, MapPin, Mountain, MoonStar, Pin, Scan, Sunrise } from 'lucide'
import { tr } from './language.js'
import { dayPlan, feeder, personalFinds } from './questTracker.js'
import { dutyBearing } from './dutyRoute.js'
import { chipCard, collectionNote, gearNote } from './collection.js'
import { dialId } from './dialPlan.js'
import { mapEquipped, returnStops } from './returnVisit.js'
import { titleOf } from './items.js'
import { mapperId } from './mapperPlan.js'
import { copyPaper } from './carbonStop.js'
import { carbonNote } from './shiftCarbon.js'
import { shiftRecord } from './quarryShift.js'
import { routeRecord } from './routeSlip.js'
import { meterSketch } from './postmarkDesk.js'
import { leadSheet, paperLink } from './paperLinks.js'

export function tickets(s, bag, icon, bearingTo) {
  if (!s.watch || !bag.neural || !bag.portions(mapperId)) return ''
  const rides = returnStops(bag).map(stop => {
    const { id, walk: [x, z] } = stop
    return `<button data-return="${id}" ${s.mode === 'walk' ? '' : 'disabled'}>
      ${icon(id === 'home' ? House : stop.summit ? Mountain : MapPin, 18)}
      <span>${tr(stop.shortRu, stop.name)}<small>${bearingTo({ x, z })}</small></span>${icon(ArrowUpRight, 16)}</button>`
  }).join('')
  const note = !mapEquipped(bag) ? tr('Закрепи карту в снаряжении для телепортации.', 'Equip the map to teleport.')
    : !rides ? tr('Карта запоминает места, куда ты дошёл пешком.', 'Your map remembers places you reach on foot.')
    : tr('Выбери место здесь или на карте. Выйди на улицу, отдохни и освободи руки. Карту можно оставить.',
      'Choose a place here or on the map. Stand outside, rested and empty-handed. You can hold the map.')
  return `<section class="dayRides"><h3>${icon(MapFold, 17)}${tr('Телепортация', 'Teleport')}</h3>
    ${rides ? `<div>${rides}</div>` : ''}<small role="status">${note}</small></section>`
}

function storageNote(s, bag) {
  if (!s.neural || !s.overnight.gear) return tr('В полночь спишут припасы. Память списать не удалось.',
    'Midnight claims loose supplies. Memory proved harder to confiscate.')
  return bag.noted.devices.has(dialId)
    ? tr('Припасы на завтра сдай в бак. Каждая починка прибора с подстанции добавляет одно место.',
      'Deposit supplies in a bin for tomorrow. Each repair to the substation device adds one more slot.')
    : tr('В полночь припасы в сумке спишут. Баки в опись не входят.',
      'Midnight confiscates loose supplies. The bins have diplomatic immunity.')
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

function leads(s, bag, icon, bearingTo) {
  const plan = dayPlan(s.discoveries ?? 0, s, bag, Infinity)
  function row({ task, text, detail, inspect }) {
    const title = tr(...text), pinned = bag.focusLead === String(task)
    const label = tr('Закрепить цель', 'Pin objective')
    const pin = task !== 'token' && (plan.length > 1 || pinned)
      ? `<button type="button" data-focus-lead="${task}" aria-pressed="${pinned}" title="${pinned ? tr('Открепить цель', 'Unpin objective') : label}"
          aria-label="${label} · ${title}">${icon(Pin, 17)}</button>` : ''
    const inspectLink = inspect ? `<button type="button" class="leadInspect" data-examine="${inspect}">
      ${icon(Scan, 17)}${tr('Осмотреть прибор', 'Inspect the device')}</button>` : paperLink(leadSheet(task, bag), bag, icon(Scan, 17))
    const art = task === 'post-line' ? meterSketch() : ''
    const way = task === 'post-line' || task === feeder ? `<small>${dutyBearing(s, bearingTo)}</small>` : ''
    return `<li${pin ? ' class="pinnable"' : ''}><b>${title}</b><small>${tr(...detail)}</small>${art}${way}${inspectLink}${pin}</li>`
  }
  return `<ol class="dayLeads">${plan.slice(0, 2).map(row).join('')}</ol>
    ${plan.length > 2 ? `<details class="otherLeads">
      <summary>${icon(ChevronDown, 16)}${tr('Другие цели', 'Other leads')} (${plan.length - 2})</summary>
      <ol start="3">${plan.slice(2).map(row).join('')}</ol>
    </details>` : ''}`
}

export function daySheet(s, bag, icon, bearingTo, bins) {
  const unclaimed = s.sharedJournal ? personalFinds(s.discoveries, bag) : []
  const dawn = bag.noticedRepeat && bag.morning
  const note = dawn && (dawn.lost || dawn.kept.length)
    ? `<div class="lastDawn">${icon(Sunrise, 19)}<span><b>${tr('С утра', 'This morning')}</b>${[
        dawn.kept.length && tr('Сохранено — ', 'Kept ') + dawn.kept.map(titleOf).join(', '),
        dawn.lost && tr('Списано за ночь · ' + dawn.lost,
          dawn.lost === 1 ? 'Midnight claimed one stack' : `Midnight claimed ${dawn.lost} stacks`),
      ].filter(Boolean).join(' · ')}</span></div>` : ''
  return `<section class="daySlip">
      <div><b>${storyDate()}</b>
        <strong>${periodName(s.timeOfDay)}</strong></div>
      ${skyline(s.timeOfDay === 'night')}
    </section>
    ${chipCard(s, bag, icon)}
    ${claimNote(bag, icon)}
    ${note}
    ${leads(s, bag, icon, bearingTo)}
    ${bag.neural && bag.dial >= 0 && s.partForecast ? `<section class="dayRides">
      <h3>${icon(CloudRain, 17)}${tr('Местный прогноз', 'Local forecast')}</h3>
      <button type="button" data-examine="${dialId}"><span>${titleOf(s.partForecast.id)}
        <small>${bearingTo(s.partForecast, true)}</small></span>${icon(ArrowUpRight, 16)}</button>
    </section>` : ''}
    ${unclaimed.length ? `<section class="daySaves crewFinds">
      <h3>${icon(UsersRound, 17)}${tr('Находки бригады', 'Crew finds')}</h3>
      <small>${tr('Каждому по экземпляру. Твои ещё на месте.', 'One each. Yours are still there.')}</small>
      ${unclaimed.map(({ id, at }) => `<small><b>${titleOf(id)}</b> · ${at}</small>`).join('')}
    </section>` : ''}
    ${routeRecord(s, bag, bearingTo)}
    ${shiftRecord(s, bag, bearingTo)}
    ${carbonNote(bag)}
    ${copyPaper(s, bag)}
    ${collectionNote(s, bag, icon, bearingTo, bins)}
    ${railwayNote(s, bag, bearingTo)}
    ${tickets(s, bag, icon, bearingTo)}
    ${bag.noticedRepeat && (bag.knows('carry') || bag.delivered) ? `<section class="daySaves">
      <h3>${icon(MoonStar, 16)}${tr('До утра', 'Overnight')}</h3>
      <small>${storageNote(s, bag)}</small>
      ${bag.knows('carry') ? `<small class="dayGear">${s.neural ? icon(Check, 16) : ''}${gearNote(s)}</small>` : ''}
    </section>` : ''}`
}
