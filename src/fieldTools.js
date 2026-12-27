import { ArrowUp, Check, PackageOpen, Save, UserRound } from 'lucide'
import { bagArt } from './bagArt.js'
import { catLandmark } from './catTrack.js'
import { craftArt } from './craftArt.js'
import { kindName, pockets, shared, titleOf } from './items.js'
import { tr } from './language.js'
import { slotKeys } from './pocket.js'

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const metres = n => Math.round(n) + tr(' м', ' m')
const keyName = id => id === 'rests' ? tr('Пустые упаковки', 'Empties') : shared(id) ? kindName(id) : titleOf(id)
const setName = n => tr('Набор ', 'Set ') + n

export function organizerView(s, bag, icon, replace = 0) {
  const held = new Map(pockets(s, bag).map(item => [item.slot, item]))
  const capacity = bag.craftGrade('organizer')
  const strip = keys => `<div class="keyStrip">${[...slotKeys].map(key => {
    const id = Object.keys(keys).find(k => keys[k] === key)
    const item = held.get(id)
    const label = id ? keyName(id) + (item ? '' : tr(' · Нет с собой', ' · Missing')) : tr('Пусто', 'Unassigned')
    const art = item && (item.art || bagArt(item) || icon(item.shape, 24))
    return `<div class="${id && !item ? 'keyMissing' : ''}" title="${escape(label)}" aria-label="${key} · ${escape(label)}">
      <kbd>${key}</kbd>${art || (id ? icon(PackageOpen, 22) : '')}</div>`
  }).join('')}</div>`
  const now = Object.fromEntries([...held].filter(([, i]) => i.key).map(([id, i]) => [id, i.key]))
  const empty = !Object.keys(now).length
  const card = n => {
    const stored = bag.keySet(n)
    const active = stored && bag.activeKeySet === n
    const missing = Object.keys(stored || {}).filter(id => !held.has(id))
    const changing = stored && replace === n
    return `<article class="keySet">
      <h3>${setName(n)}<kbd>${n === 1 ? '[' : ']'}</kbd>${active ? `<small>${icon(Check, 15)}${tr('Выбран', 'Selected')}</small>` : ''}</h3>
      ${stored ? strip(stored) : `<p>${tr('Здесь можно сохранить текущие клавиши.', 'Save your current number keys here.')}</p>`}
      ${missing.length ? `<p>${tr('Нет с собой · ', 'Missing · ')}${escape(missing.map(keyName).join(', '))}</p>` : ''}
      <div class="keyActions">
        ${changing ? `<button data-keep-keys="${n}">${tr('Отмена', 'Cancel')}</button>` :
          stored ? `<button data-recall-keys="${n}">${tr('Применить', 'Apply')}</button>` : ''}
        <button data-save-keys="${n}" ${empty ? 'disabled' : ''} ${changing ? 'data-replace' : ''}>${icon(Save, 16)}
          ${changing ? tr('Подтвердить замену', 'Confirm overwrite') : stored ? tr('Заменить', 'Overwrite') : tr('Сохранить', 'Save')}</button>
      </div></article>`
  }
  return `<div class="fieldTool">
    <div class="toolIntro">${craftArt('organizer', capacity)}<p>${tr('Назначьте цифры в инвентаре и сохраните набор здесь. В инвентаре нажмите клавишу рядом с названием набора.',
      'Arrange your number keys in Inventory and save a set here. To apply it in Inventory, press the key beside its name.')}
      ${capacity === 2 ? tr('Если вещь вернётся, она снова займёт свою клавишу.', 'When a missing item returns, it gets its saved key back.') : ''}</p></div>
    <h3>${tr('Текущие клавиши', 'Current keys')}</h3>${strip(now)}
    ${Array.from({ length: capacity }, (_, i) => card(i + 1)).join('')}
    <p role="status">${empty ? tr('Сначала назначьте цифру в инвентаре.', 'Assign a number key in Inventory first.') : ''}</p>
  </div>`
}

const nameOf = entry => entry.kind === 'friend' ? entry.name : titleOf(entry.k)
const angle = (s, entry) => Math.atan2(entry.x - s.x, s.z - entry.z) + s.yaw
export function finderView(s, bag, icon, finder) {
  const grade = bag.craftGrade('finder'), active = finder?.current()
  const all = s.mode === 'walk' ? finder?.list() ?? [] : []
  const row = entry => {
    const { id, kind, count, slot } = entry
    const mine = kind === 'drop' && slot === finder.slot()
    const owner = kind === 'friend' ? tr('Друг', 'Friend') : mine ? tr('Ваша вещь', 'Yours') : tr('Игрок ', 'Player ') + (slot + 1)
    const here = entry.distance < 1
    return `<button data-track="${id}" aria-pressed="${active?.id === id}">
      <i>${icon(kind === 'friend' ? UserRound : PackageOpen, 21)}</i>
      <span><b>${escape(nameOf(entry))}${count > 1 ? ' × ' + count : ''}</b>
        <em>${owner} · ${escape(catLandmark(entry))}</em></span>
      <strong>${here ? tr('Рядом', 'Nearby') : metres(entry.distance)}</strong>
      <u style="transform:rotate(${here ? 0 : angle(s, entry)}rad)">${here ? icon(Check, 18) : icon(ArrowUp, 20)}</u>
    </button>`
  }
  const empty = s.mode !== 'walk' ? tr('Перейдите в прогулку.', 'Switch to Walk to use the finder.') :
    grade === 2 ? tr('Пока нет друзей и оброненных вещей.', 'No friends or dropped items to find right now.') :
      tr('У вас нет оброненных вещей.', 'You haven’t left anything behind.')
  const group = (title, items) => items.length ? `<h3>${title}<small>${items.length}</small></h3>
    <div class="finderRows">${items.map(row).join('')}</div>` : ''
  return `<div class="fieldTool">
    <div class="toolIntro">${craftArt('finder', grade)}<p>${tr('Выберите цель. Стрелка указывает прямо на неё. Путь в обход стен и воды выбирайте сами.',
      'Choose a target. The arrow points straight to it. Look for a way around walls and water.')}</p></div>
    ${active ? `<button data-stop-track>${tr('Закончить поиск', 'Stop tracking')} · ${escape(nameOf(active))}</button>` : ''}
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
