import { ArrowUp, Check, FlagTriangleRight, House, LockKeyhole, PackageOpen, Save, Tent, UserRound, UsersRound } from 'lucide'
import { itemPicture } from './craftMaterials.js'
import { catLandmark } from './catTrack.js'
import { craftArt } from './craftArt.js'
import { kindName, quickItems, shared, titleOf } from './items.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { itemLabel } from './stackView.js'
import { album, slotKeys } from './pocket.js'

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const metres = n => Math.round(n) + tr(' м', ' m')
const keyName = id => shared(id) ? kindName(id) : titleOf(id)
const setName = n => tr('Набор ', 'Set ') + n

export function organizerView(s, bag, icon, replace = 0) {
  const held = new Map(quickItems(s, bag).map(item => [item.slot, item]))
  const capacity = bag.craftGrade('organizer'), ready = bag.keyPicks()
  // The picture on a saved card belongs to that set, even when the hand
  // or the other set shows a different item from the same pocket.
  const choice = (slot, picks) => {
    const place = held.get(slot), id = picks.get(slot)
    const item = id ? place?.items.find(i => i.id === id) : place
    if (!id || slot === 'papers') return { item, name: keyName(slot), picture: item?.id ?? slot }
    const of = food(id)?.of
    const name = item ? itemLabel(item) : titleOf(id) + (of ? ' · ' + titleOf(of) : '')
    return { item, name, picture: id }
  }
  const strip = (keys, picks) => `<div class="keyStrip">${[...slotKeys].map(key => {
    const slot = Object.keys(keys).find(k => keys[k] === key)
    const { item, name, picture } = slot ? choice(slot, picks) : {}
    const changed = item && (item.key !== key || picks.has(slot) && picks.get(slot) !== ready.get(slot))
    const mark = slot && !item ? 'keyMissing' : changed ? 'keyChanged' : ''
    const note = !item ? tr(' · Нет с собой', ' · Missing') : changed ? tr(' · Сменится', ' · Will change') : ''
    const label = escape(slot ? name + note : tr('Пусто', 'Unassigned'))
    const art = item?.art || itemPicture(picture) || (item ? icon(item.shape, 24) : '')
    return `<div class="${mark}" data-picture="${picture ?? ''}" title="${label}" aria-label="${key} · ${label}">
      <kbd>${key}</kbd>${art || (slot ? icon(PackageOpen, 22) : '')}</div>`
  }).join('')}</div>`
  const now = Object.fromEntries([...held].filter(([, i]) => i.key).map(([id, i]) => [id, i.key]))
  const empty = !Object.keys(now).length
  const card = n => {
    const stored = bag.keySet(n), picks = bag.keyPicks(n)
    const active = stored && bag.activeKeySet === n
    const missing = Object.keys(stored || {}).map(slot => choice(slot, picks)).filter(i => !i.item)
    const changing = stored && replace === n
    return `<article class="keySet">
      <h3>${setName(n)}<kbd>${n === 1 ? '[' : ']'}</kbd>${active ? `<small>${icon(Check, 15)}${tr('Выбран', 'Selected')}</small>` : ''}</h3>
      ${stored ? strip(stored, picks) : `<p>${tr('Здесь можно сохранить текущие клавиши.', 'Save your current number keys here.')}</p>`}
      ${missing.length ? `<p>${tr('Нет с собой · ', 'Missing · ')}${escape(missing.map(i => i.name).join(', '))}</p>` : ''}
      <div class="keyActions">
        ${changing ? `<button data-keep-keys="${n}">${tr('Отмена', 'Cancel')}</button>` :
          stored ? `<button data-recall-keys="${n}">${tr('Применить', 'Apply')}</button>` : ''}
        <button data-save-keys="${n}" ${empty ? 'disabled' : ''} ${changing ? 'data-replace' : ''}>${icon(Save, 16)}
          ${changing ? tr('Подтвердить замену', 'Confirm overwrite') : stored ? tr('Заменить', 'Overwrite') : tr('Сохранить', 'Save')}</button>
      </div></article>`
  }
  return `<div class="fieldTool">
    <div class="toolIntro">${craftArt('organizer', capacity)}<p>${tr('Набор запоминает предмет для каждой цифры. Стрелки показывают, что изменится.',
      'Each set remembers the ready item on each key. Arrows show what will change.')}
      ${capacity === 2 ? tr('Если вещь вернётся, она снова займёт свою клавишу.', 'Returning items recover their saved key.') : ''}</p></div>
    <h3>${tr('Текущие клавиши', 'Current keys')}</h3>${strip(now, ready)}
    ${Array.from({ length: capacity }, (_, i) => card(i + 1)).join('')}
    <p role="status">${empty ? tr('Сначала назначьте цифру в инвентаре.', 'Assign a number key in Inventory first.') : ''}</p>
  </div>`
}

const flags = { meet: FlagTriangleRight, camp: Tent, home: House }
const label = tag => tag === 'meet' ? tr('Встреча', 'Meet here') : tag === 'camp' ? tr('Привал', 'Camp') : tr('Дом', 'Home')
function nameOf(entry) {
  if (entry.kind === 'beacon') return label(entry.tag) + ' · ' + entry.name
  if (entry.kind === 'meal') return tr(album[entry.name][0], entry.name) + tr(' · Кормление', ' · Feeding spot')
  return entry.kind === 'friend' ? entry.name : titleOf(entry.k)
}
const angle = (s, entry) => Math.atan2(entry.x - s.x, s.z - entry.z) + s.yaw
function targetRow(s, icon, entry, active, owner, symbol) {
  const { id, count } = entry
  const here = entry.distance < 1
  return `<button data-track="${id}" aria-pressed="${active?.id === id}">
    <i>${entry.kind === 'drop' && itemPicture(entry.k) || icon(symbol, 21)}</i>
    <span><b>${escape(nameOf(entry))}${count > 1 ? ' × ' + count : ''}</b>
      <em>${entry.kind === 'beacon' ? icon(entry.shared ? UsersRound : LockKeyhole, 14) : ''}${owner} · ${escape(catLandmark(entry))}</em></span>
    <strong>${here ? tr('Рядом', 'Nearby') : metres(entry.distance)}</strong>
    <u style="transform:rotate(${here ? 0 : angle(s, entry)}rad)">${here ? icon(Check, 18) : icon(ArrowUp, 20)}</u>
  </button>`
}
const stopButton = active => active ?
  `<button data-stop-track>${tr('Закончить поиск', 'Stop tracking')} · ${escape(nameOf(active))}</button>` : ''

export function finderView(s, bag, icon, finder) {
  const grade = bag.craftGrade('finder'), active = finder?.current()
  const all = s.mode === 'walk' ? finder?.list() ?? [] : []
  const row = entry => {
    const { kind, slot } = entry
    const mine = kind === 'drop' && slot === finder.slot()
    const owner = kind === 'friend' ? tr('Друг', 'Friend') : mine ? tr('Ваша вещь', 'Yours') : tr('Игрок ', 'Player ') + (slot + 1)
    return targetRow(s, icon, entry, active, owner, kind === 'friend' ? UserRound : PackageOpen)
  }
  const empty = s.mode !== 'walk' ? tr('Перейдите в прогулку.', 'Switch to Walk to use the finder.') :
    grade === 2 ? tr('Пока нет друзей и оброненных вещей.', 'No friends or dropped items to find right now.') :
      tr('У вас нет оброненных вещей.', 'You haven’t left anything behind.')
  const group = (title, items) => items.length ? `<h3>${title}<small>${items.length}</small></h3>
    <div class="finderRows">${items.map(row).join('')}</div>` : ''
  return `<div class="fieldTool">
    <div class="toolIntro">${craftArt('finder', grade)}<p>${tr('Выберите цель. Стрелка указывает прямо на неё. Путь в обход стен и воды выбирайте сами.',
      'Choose a target. The arrow points straight through walls and water.')}</p></div>
    ${stopButton(active)}
    ${all.length ? group(tr('Друзья', 'Friends'), all.filter(e => e.kind === 'friend')) +
      group(tr('Оброненные вещи', 'Dropped items'), all.filter(e => e.kind === 'drop')) : `<p role="status">${empty}</p>`}
  </div>`
}

// A temporary dial for one chosen target. No projection through scenery.
export function finderDial(root, icon) {
  root.innerHTML = `<i>${icon(ArrowUp, 25)}</i><div><b></b><span></span></div>`
  const arrow = root.firstElementChild, name = root.querySelector('b'), range = root.querySelector('span')
  return (s, entry, height) => {
    if (!entry) {
      if (!root.hidden) root.hidden = true
      return
    }
    const near = entry.distance < 1
    const rise = height === undefined ? 0 : Math.round(entry.y - height)
    const level = Math.abs(rise) >= 2 ? ' · ' + (rise > 0 ? '↑ ' : '↓ ') + metres(Math.abs(rise)) : ''
    const text = (near ? tr('Рядом', 'Nearby') : metres(entry.distance)) + level
    const label = nameOf(entry)
    if (name.textContent !== label) name.textContent = label
    if (range.textContent !== text) range.textContent = text
    arrow.classList.toggle('arrived', near)
    if (!near) arrow.style.transform = `rotate(${angle(s, entry).toFixed(3)}rad)`
    if (root.hidden) root.hidden = false
  }
}
export function beaconView(s, bag, icon, finder) {
  const grade = bag.craftGrade('beacon'), entries = finder.beacons(), active = finder.current()
  const own = entries.find(entry => entry.slot === finder.slot())
  const canMark = finder.canMarkBeacon()
  const canShare = grade === 2 && own && finder.canShareBeacon()
  const mark = tag => `<button data-mark="${tag}" ${canMark ? '' : 'disabled'}>${icon(flags[tag], 16)}${label(tag)}</button>`
  const controls = grade ? `<article class="keySet">
    <h3>${own ? tr('Перенести флажок сюда', 'Move flag here') : tr('Отметить это место', 'Mark this spot')}</h3>
    <div class="keyActions">${Object.keys(flags).map(mark).join('')}</div>
    ${canMark ? '' : `<p>${tr('Встаньте на землю в режиме прогулки.', 'Stand on the ground in Walk mode.')}</p>`}
  </article>` : ''
  const share = grade === 2 ? `<button data-flag="share" ${canShare ? '' : 'disabled'}>${own?.shared ?
    tr('Пригласить ещё раз', 'Invite again') : tr('Поделиться', 'Share with friends')}</button>
    ${own?.shared ? `<button data-flag="unshare">${tr('Скрыть', 'Stop sharing')}</button>` : ''}` : ''
  const row = entry => targetRow(s, icon, entry, active, entry !== own ? tr('Друг', 'Friend') :
    own.shared ? tr('Видно друзьям', 'Shared') : tr('Только вам', 'Private'), flags[entry.tag])
  return `<div class="fieldTool flagTool">
    <div class="toolIntro">${craftArt('beacon', grade || 2)}<p>${tr('Выберите флажок, чтобы идти по стрелке.',
      'Select a flag to follow the arrow.')} ${grade ? tr('Можно сохранить одно место. Новый флажок заменяет старый.',
      'You can save one spot. A new flag replaces the last one.') : tr('Свой флажок не нужен.', 'You don’t need a flag of your own.')}</p></div>
    ${active?.kind === 'beacon' ? stopButton(active) : ''}
    <div class="finderRows">${entries.map(row).join('')}</div>
    ${own ? `<div class="keyActions">${share}<button data-flag="clear">${tr('Убрать флажок', 'Clear flag')}</button></div>
    ${grade === 2 && !canShare ? `<p>${tr('Чтобы пригласить друзей, встаньте у флажка во время совместной прогулки.',
      'To invite friends, stand at your flag during a shared walk.')}</p>` : ''}` : ''}
    ${controls}
    <p role="status">${grade || entries.length ? '' : tr('Сейчас нет общих флажков.', 'No shared flags right now.')}</p>
  </div>`
}
