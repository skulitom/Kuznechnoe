import { ArrowDownToLine, Backpack, Check, CircleDot, Moon, Package, X } from 'lucide'
import { bagArt } from './bagArt.js'
import { claimSymbol } from './claimDesk.js'
import { quantity } from './collection.js'
import { titleOf } from './items.js'
import { tr } from './language.js'
import { storyDate } from './storyClock.js'

export function packTagControl({ panel, bag, mark, icon, pullLuggage, updateFacts, clink }) {
  const stage = panel.querySelector('.inspectStage')
  const title = tr('Багажная бирка', 'Luggage tag')
  stage.insertAdjacentHTML('beforeend', `<button type="button" data-pack-tag hidden aria-label="${title}" title="${title} · E"
    aria-keyshortcuts="E" aria-haspopup="dialog"><span>${mark ? claimSymbol(icon, mark, 20) : '№'}<b>7–20</b></span></button>`)
  const tab = stage.lastElementChild
  const dock = panel.querySelector('.traceDock'), status = dock.querySelector('[role=status]')
  const waiting = bag.luggage.length && bag.neural && bag.pack && !bag.luggageUsed
  let menu, covered, seen = false
  function position(rect, paper = false) {
    tab.hidden = !paper && !rect
    if (rect) {
      for (const prop of ['left', 'top', 'width', 'height']) tab.style[prop] = rect[prop] + '%'
    } else tab.removeAttribute('style')
    if (status.dataset.delivered) return
    dock.hidden = tab.hidden
    if (tab.hidden) return
    status.textContent = (waiting ? tr('Бирка звенит', 'The tag is ringing') : title) + ' · E'
    if (!seen) {
      seen = true
      if (waiting) clink?.()
      if (bag.learn(waiting ? 'tag-ring' : 'bag-tag', true)) updateFacts()
    }
  }
  const active = () => tab.isConnected && !tab.hidden && panel.closest('dialog')?.open
  function dismiss() {
    if (!menu) return
    menu.remove()
    menu = null
    for (const sibling of covered) sibling.inert = false
    if (active()) tab.focus({ preventScroll: true })
  }
  function open() {
    if (menu || !active() || stage.inert) return
    const parcels = bag.luggage
    const lock = !bag.neural ? tr('Без жетона на ухе бирка молчит.', 'The tag is silent without the token in your ear.')
      : !bag.pack ? tr('Рюкзак должен быть на плечах.', 'Put the backpack on first.')
      : bag.luggageUsed ? tr('Бирка остыла до утра.', 'The tag has gone cold until morning.')
      : !parcels.length ? tr('Ночная почта ничего не доставила.', 'Nothing waiting from the night post.') : ''
    const offer = bag.knows('freight')
      ? tr('Одна посылка в день. Обратный рейс в коробке — только при получении у бака.',
        'One parcel per day. Collect at a bin for a ride back in the box.')
      : tr('Одна посылка в день. Тару выдаём только у бака.',
        'One parcel per day. Boxes available only at the bin.')
    const check = (shape, name, ok) => `<span ${ok ? 'data-equipped-tag' : ''}>
      ${icon(shape, 17)}${name}${ok ? icon(Check, 14) : ''}</span>`
    menu = document.createElement('div')
    menu.className = 'combineShade'
    menu.setAttribute('role', 'dialog')
    menu.setAttribute('aria-modal', 'true')
    menu.setAttribute('aria-label', title)
    menu.innerHTML = `<section class="tagSlip">
      <div class="tagHead">${mark ? claimSymbol(icon, mark) : icon(Package, 24)}<b>${tr('Ночная почта', 'Night post')}</b>
        <button type="button" data-close-tag aria-label="${tr('Закрыть', 'Close')}">${icon(X, 20)}</button></div>
      <div class="tagChecks">
        ${check(CircleDot, tr('Жетон', 'Token'), bag.neural)}
        ${check(Backpack, tr('Рюкзак', 'Backpack'), bag.pack)}
        ${check(Moon, tr('Сегодня', 'Today'), !bag.luggageUsed)}
      </div>
      ${!lock ? `<div class="tagTimes"><span>${storyDate(true)} · 23:59</span> → <span>${storyDate(true)} · 06:00</span></div>` : ''}
      <p role="status" ${bag.luggageUsed ? 'data-luggage-used' : ''}>${lock || offer}</p>
      <div class="tagParcels">${lock ? '' : parcels.map(({ id, count }) => `<button type="button" data-pull-luggage="${id}">
        ${bagArt({ id }) || icon(Package, 28)}<span>${titleOf(id)} <small>${quantity(id, count)}</small></span>
        ${icon(ArrowDownToLine, 20)}</button>`).join('')}</div>
    </section>`
    covered = [...panel.children].filter(node => !node.inert)
    for (const node of covered) node.inert = true
    panel.append(menu)
    menu.onclick = e => {
      e.stopPropagation()
      if (!menu || !menu.contains(e.target)) return
      if (e.target === menu || e.target.closest('[data-close-tag]')) return dismiss()
      const row = e.target.closest('[data-pull-luggage]')
      if (!row || !active()) return
      const id = row.dataset.pullLuggage
      const error = pullLuggage(id)
      if (error) {
        menu.querySelector('[role=status]').textContent = error
        return
      }
      dismiss()
      status.dataset.delivered = id
      status.textContent = titleOf(id) + tr(' · Выдано. Ваш рюкзак теперь вокзал.', ' · Collected. Your backpack is now a station.')
      updateFacts()
    }
    menu.querySelector('[data-close-tag]').focus({ preventScroll: true })
  }
  tab.onclick = open
  return {
    position,
    key(k) {
      if (!menu && (k !== 'e' || !active() || stage.inert)) return false
      if (!menu) open()
      else if (['e', 'escape', 'r'].includes(k)) dismiss()
      else return !['tab', 'enter', ' '].includes(k)
      return true
    },
    dispose() {
      dismiss()
      tab.remove()
      delete status.dataset.delivered
    },
  }
}
