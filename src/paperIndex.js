import { Hand, RotateCcw, Undo2 } from 'lucide'
import { bagArt } from './bagArt.js'
import { tr } from './language.js'
import { comparisonId, loopSites } from './loopIds.js'
import { comparisonFor } from './loopNotes.js'
import { isPaper, paperNames, paperSlot } from './paperPlan.js'

// The index uses only the names and small inventory drawings. Generating
// every page here would draw canvases and could reveal an unread clue.
const sections = [
  [['Почта', 'Post'], ['envelope', 'duplicate', 'reply', 'mail', 'receipt', 'postmarks']],
  [['Билеты и маршруты', 'Travel'], ['freight', 'railTicket', 'luggageTag', 'summitCopy', 'summitSketch', 'summitPass']],
  [['Смена', 'Shift'], ['earnings', 'workOrder', 'rubbing', 'benchTicket', 'meterStrip', 'waybill', 'counterfoil', 'carbonCopy']],
  [['Оттиски', 'Prints'], ['coupons', 'impressions']],
  [['Коты', 'Cats'], ['ownerNote', ...Object.keys(paperNames).filter(id => id.startsWith('strip'))]],
]
const town = ['В городе', 'Around town']

export function paperGroups(ids) {
  const remaining = new Set(ids.filter(id => isPaper(id) && paperSlot(id) === 'papers'))
  const groups = sections.map(([label, members]) => [label, members.filter(id => remaining.delete(id))])
  groups.push([town, [...remaining]])
  return groups.filter(([, members]) => members.length)
}

// A new reverse can appear on a sheet the player has read already.
export function doubleSided(id, bag) {
  if (id === 'postmarks') return !!bag.postmarks.night
  if (id === 'earnings') return bag.earnings.length > 4
  if (id === 'impressions') return loopSites.some(site => bag.knows(comparisonId(site)) && comparisonFor(site, bag))
  return id === 'duplicate' || id === 'waybill' || id === 'counterfoil' || id.startsWith('strip')
}

export function unreadFace(id, bag) {
  if (!bag.paperSeen(id)) return 'front'
  if (!bag.paperSeen(id, true) && doubleSided(id, bag)) return 'back'
}

export const folderTitle = () => tr('Бумаги', 'Papers')

export function paperIndex(bag, held, icon, { current, walking } = {}) {
  const groups = paperGroups(bag.papers)
  let total = 0, unread = 0
  function row(id) {
    total++
    const name = tr(...paperNames[id]), face = unreadFace(id, bag)
    if (face) unread++
    const hint = face === 'front' ? tr('Не прочитано', 'Unread') : tr('Не прочитан оборот', 'Unread back')
    const mark = face ? `<i data-unread="${face}" title="${hint}" role="img" aria-label="${hint}">${face === 'back' ? icon(RotateCcw, 15) : ''}</i>` : ''
    const inHand = id === held
    const hand = inHand ? tr('Убрать', 'Put away') : tr('Взять в руку', 'Hold')
    return `<div data-variant="${id}">
      <button type="button" data-examine="${id}" ${current === id ? 'aria-current="true"' : ''}
        aria-label="${tr('Осмотреть', 'Inspect')} · ${name}${face ? ' · ' + hint : ''}">
        ${bagArt({ id })}<span>${name}</span>${mark}
      </button>
      ${current ? '' : `<button type="button" data-hold="${id}" aria-pressed="${inHand}"
        title="${hand}" aria-label="${hand} · ${name}" ${walking ? '' : 'disabled'}>${icon(inHand ? Undo2 : Hand, 18)}</button>`}
    </div>`
  }
  const list = groups.map(([label, members]) => `<section><h3>${tr(...label)}</h3>${members.map(row).join('')}</section>`).join('')
  return `<section class="paperIndex" aria-label="${folderTitle()}">
    <div class="paperHeading">${bagArt({ id: 'papers' })}<b>${folderTitle()} · ${total}</b>
      ${unread ? `<button type="button" data-filter-papers aria-pressed="false">${tr('Новые', 'Unread')} · ${unread}</button>` : ''}
    </div>
    <div class="paperRows">${list}</div>
  </section>`
}

export function filterPapers(button) {
  const onlyUnread = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(onlyUnread))
  const rows = button.closest('.paperIndex').querySelector('.paperRows')
  for (const group of rows.children) {
    for (const row of group.querySelectorAll('[data-variant]'))
      row.hidden = onlyUnread && !row.querySelector('[data-unread]')
    group.hidden = !group.querySelector('[data-variant]:not([hidden])')
  }
  rows.scrollTop = 0
}
