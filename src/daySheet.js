import { bagArt } from './bagArt.js'
import { travelMarks } from './travelMarks.js'
import { periodName, storyDate } from './storyClock.js'
import { claimNote } from './claimDesk.js'
import { railwayNote } from './railwayLead.js'
import { ArrowUpRight, Backpack, CloudRain, Footprints, HardHat, Check, ChevronDown, House, UsersRound, MapPin, MoonStar, Package, Pin, Scan, Sunrise } from 'lucide'
import { tr } from './language.js'
import { dayPlan, feeder, personalFinds } from './questTracker.js'
import { dutyBearing } from './dutyRoute.js'
import { chipCard, collectionNote, gearNote, knowsMail } from './collection.js'
import { inspectionName } from './pocketMirror.js'
import { garmentArt } from './equipmentPortrait.js'
import { dialId, matchingClock } from './dialPlan.js'
import { mapEquipped, returnStops } from './returnVisit.js'
import { titleOf } from './items.js'
import { mapperId } from './mapperPlan.js'
import { copyPaper } from './carbonStop.js'
import { carbonNote } from './shiftCarbon.js'
import { shiftRecord } from './quarryShift.js'
import { routeRecord } from './routeSlip.js'
import { meterSketch } from './postmarkDesk.js'
import { leadSheet, paperLink } from './paperLinks.js'

export function tickets(s, bag, icon, bearingTo, obstacle) {
  if (!s.watch || !bag.neural || !bag.portions(mapperId)) return ''
  const rides = returnStops(bag).map(stop => {
    const { id, walk: [x, z] } = stop
    return `<button data-return="${id}" ${s.mode === 'walk' ? '' : 'disabled'}>
      ${icon(id === 'home' ? House : stop.icon || MapPin, 18)}
      <span>${tr(stop.shortRu, stop.name)}<small>${bearingTo({ x, z })}</small></span>${icon(ArrowUpRight, 16)}</button>`
  }).join('')
  const known = bag.knows?.('map')
  const note = !mapEquipped(bag) ? tr('Закрепи карту, чтобы выбрать знакомое место.', 'Equip the map to choose a familiar place.')
    : tr('Карта запоминает места, куда ты дошёл пешком.', 'Your map remembers places you reach on foot.')
  const title = known ? tr('Телепортация', 'Teleport') : tr('Вернуться по следам', 'Retrace your steps')
  return `<section class="dayRides"><h3>${bagArt({ id: mapperId })}${title}</h3>
    ${rides ? `<div>${rides}</div>${travelMarks(icon, true, obstacle)}` : `<small role="status">${note}</small>`}</section>`
}

function storageNote(s, bag) {
  if (!s.neural) return tr('Связи с жетоном нет.', 'Token offline.')
  if (!bag.knows('carry-loss')) {
    if (!s.overnight.gear || !knowsMail(bag)) return tr('Что в полночь станет с моими карманами?',
      'What will still be in my pockets after midnight?')
    if (!matchingClock(bag)) return tr('К полуночи посылка должна быть в баке. Сверю поутру.',
      'In the bin by midnight. I’ll check the contents in the morning.')
  }
  if (!s.overnight.gear) return tr('В полночь спишут припасы. Память списать не удалось.',
    'Midnight claims loose supplies. Memory proved harder to confiscate.')
  if (matchingClock(bag))
    return tr('У второго места в баке такие же часы, как на приборе с подстанции.',
      'The clock on the second bin slot matches the one on the substation instrument.')
  return knowsMail(bag)
    ? tr('В полночь припасы в сумке спишут. Баки в опись не входят.',
      'Midnight confiscates loose supplies. The bins have diplomatic immunity.')
    : tr('В полночь припасы в сумке спишут. Квитанций не выдаём.',
      'Midnight confiscates loose supplies. No receipts issued.')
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
  function row({ task, text, detail, inspect, paper }, index) {
    const title = tr(...text), pinned = bag.focusLead === String(task)
    const label = tr('Закрепить цель', 'Pin objective')
    const pin = task !== 'token' && (plan.length > 1 || pinned)
      ? `<button type="button" data-focus-lead="${task}" aria-pressed="${pinned}" title="${pinned ? tr('Открепить цель', 'Unpin objective') : label}"
          aria-label="${label} · ${title}">${icon(Pin, 17)}</button>` : ''
    const inspectLink = inspect ? `<button type="button" class="leadInspect" data-examine="${inspect}">
      ${bagArt({ id: inspect }) || icon(Scan, 17)}${inspect === dialId ? tr('Осмотреть прибор', 'Inspect the device')
        : tr('Осмотреть', 'Inspect') + ' · ' + titleOf(inspect)}</button>` : ''
    const sheet = paperLink(paper ?? (!inspect && leadSheet(task, bag)), bag, icon(Scan, 17))
    const art = task === 'post-line' ? meterSketch() : ''
    const way = task === 'post-line' || task === feeder ? `<small>${dutyBearing(s, bearingTo)}</small>` : ''
    // Keep the active instruction, bearings and paper controls in sight.
    const note = `<small>${tr(...detail)}</small>`
    const secondary = index === 1 && !pinned && !way
    const heading = secondary
      ? `<details class="dayRecord" data-record="lead-${task}"><summary><b>${title}</b>${icon(ChevronDown, 16)}</summary>${note}</details>`
      : `<b>${title}</b>${note}`
    return `<li${pin ? ' class="pinnable"' : ''}>${heading}${art}${way}${sheet}${inspectLink}${pin}</li>`
  }
  return `<ol class="dayLeads">${plan.slice(0, 2).map(row).join('')}</ol>
    ${plan.length > 2 ? `<details class="otherLeads">
      <summary>${icon(ChevronDown, 16)}${tr('Другие цели', 'Other leads')} (${plan.length - 2})</summary>
      <ol start="3">${plan.slice(2).map(row).join('')}</ol>
    </details>` : ''}`
}

function nightArt(id, icon) {
  const symbol = id === 'backpack' ? Backpack : id === 'helmet' ? HardHat : id === 'rubber' || id === 'studs' ? Footprints : Package
  return bagArt({ id }) || garmentArt(id, 0, true) || icon(symbol, 22)
}

function lastDawn(dawn, icon) {
  if (!dawn || !dawn.worn?.length && !dawn.kept.length && !dawn.lost) return ''
  const rows = [
    ['worn', tr('На мне', 'Still on me'), dawn.worn],
    ['kept', tr('В почте', 'In the mail'), dawn.kept],
    ['missing', tr('Пропало', 'Missing'), dawn.missing],
  ].filter(([key, , ids]) => ids?.length || key === 'missing' && dawn.lost)
  const count = rows.map(([, label, ids]) => label + ' ' + (ids?.length ?? dawn.lost)).join(' · ')
  return `<details class="dayRecord lastDawn" data-record="morning">
    <summary>${icon(Sunrise, 20)}<span><b>${tr('Сегодня в 06:00', 'This morning · 06:00')}</b>${count}</span>${icon(ChevronDown, 16)}</summary>
    ${rows.map(([key, label, ids]) => `<div class="dawnList" data-dawn="${key}"><b>${label}</b>
      ${ids?.length ? ids.map(id => `<span>${nightArt(id, icon)}${inspectionName(id)}</span>`).join('') :
        tr('В старой описи только число.', 'The old manifest only lists a count.')}</div>`).join('')}
  </details>`
}

function overnight(s, bag, icon) {
  if (!bag.noticedRepeat || !(bag.knows('carry') || bag.delivered)) return ''
  function group(ids, id, label) {
    if (!ids.length) return ''
    const pictures = ids.slice(0, 5).map(id => nightArt(id, icon)).join('')
    return `<details class="dayRecord" data-record="${id}">
      <summary>${label} · ${ids.length}
        <span class="supplyStrip" aria-hidden="true">${pictures}${ids.length > 5 ? '+' + (ids.length - 5) : ''}</span>
        ${icon(ChevronDown, 15)}</summary>
      <small>${ids.map(inspectionName).join(', ')}</small>
    </details>`
  }
  return `<section class="daySaves">
    <h3>${icon(MoonStar, 16)}${tr('До утра', 'Overnight')}</h3>
    ${group(bag.parcels.map(parcel => parcel.id), 'sent', tr('В почте', 'In the mail'))}
    ${group(bag.atRisk(s), 'loose', bag.knows('carry-loss') ? tr('Под списание', 'At risk') : tr('В карманах', 'In my pockets'))}
    <small>${storageNote(s, bag)}</small>
    ${bag.knows('carry-worn') ? `<small class="dayGear">${s.neural ? icon(Check, 16) : ''}${gearNote(s)}</small>` : ''}
  </section>`
}

export function daySheet(s, bag, icon, bearingTo, bins, travelBlock) {
  const obstacle = s.mode === 'walk' && bag.neural && (bag.railway === 3 || mapEquipped(bag)) && travelBlock?.()
  const record = shiftRecord(s, bag, bearingTo) + carbonNote(bag)
  const unclaimed = s.sharedJournal && bag.linked ? personalFinds(s.discoveries, bag) : []
  return `<section class="daySlip">
      <div><b>${storyDate()}</b>
        <strong>${periodName(s.timeOfDay)}</strong></div>
      ${skyline(s.timeOfDay === 'night')}
    </section>
    ${chipCard(s, bag, icon)}
    ${claimNote(bag, icon)}
    ${lastDawn(bag.linked && bag.knows('carry') && bag.morning, icon)}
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
    ${bag.counterfoil && record ? `<details class="dayRecord" data-record="shift">
      <summary>${bagArt({ id: 'counterfoil' })}${tr('Смена · 7–20', 'Shift · 7–20')}${icon(ChevronDown, 16)}</summary>
      ${record}</details>` : record}
    ${copyPaper(s, bag)}
    ${collectionNote(s, bag, icon, bearingTo, bins)}
    ${railwayNote(s, bag, bearingTo, icon, obstacle)}
    ${tickets(s, bag, icon, bearingTo, obstacle)}
    ${overnight(s, bag, icon)}`
}
