import { Fish, Moon, TreePine } from 'lucide'
import { binKey, channels, marks } from './claimPlan.js'
import { tr } from './language.js'
import { tokenArt } from './tokenArt.js'
import { storyDate } from './storyClock.js'

const icons = [Moon, TreePine, Fish]
const names = [['Месяц', 'Moon'], ['Ёлка', 'Pine'], ['Рыба', 'Fish']]
export const claimSymbol = (icon, mark, size = 25) => icon(icons[marks.indexOf(mark)], size)
const label = mark => tr(...names[marks.indexOf(mark)])
const file = () => `<button data-fold>${tr('Убрать', 'Put away')}</button>`

// A carbon impression on the underside of the envelope.
const set = `<svg width="76" height="65" viewBox="0 0 66 54" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true">
  <path d="M12 45v4m30-4v4M9 1l16 13L39 4M3 14h48v30H3z"/>
  <rect x="7" y="18" width="32" height="21" rx="5"/>
  <path d="M43 32h5m-5 3h5m-5 3h5M12 25l4-3M51 38q12 0 11 9t-5 0v-7m-2-6v-4m4 4v-4m-5 4h6v6h-6z"/><circle cx="45" cy="22" r="3"/>
</svg>`
const bin = `<svg width="105" height="82" viewBox="0 0 118 91" stroke="#304967" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" aria-hidden="true">
  <path d="M12 23l14 54 47 3 19-14 3-44-69-4zM12 23l58 5 25-6M70 28l3 52M13 22l12-8 70 8M23 34l8 35m3-34 7 35m5-34 5 34m8-33 2 32"/>
  <path d="M17 22L11 7l63 1 18 13M16 9l6 12m-1-12 6 11m-1-11 6 11M30 77a5 5 0 1 0 6 1m26 1a5 5 0 1 0 6 1"/>
  <path d="M47 22C52-6 96 7 84 33S108 68 106 42"/>
  <g transform="translate(103 40) rotate(13)"><path fill="#e6a642" d="M0 0h6v31H0z"/><path fill="#b84031" d="M0 0h6v6H0z"/><path d="M0 31l3 8 3-8"/></g>
</svg>`
const room = `<svg viewBox="0 0 214 124" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
  <path d="M0 94H214M12 14h66v56H12zM45 14v56M12 32h66M7 71h76M16 57h58m-43 0a12 12 0 0 1 24 0"/>
  <path d="M0 85h64l20 28H0M14 90h29l8 13H22zM94 86h120m-111 0v37m96-37v37"/>
  <path d="M137 55V34h43v21m-57 10 5-10h60l5 10v16h-70zM123 65h70m-59 8h44m-33-32h23m-23 6h13M184 74h3"/>
  <path d="M136 73h38l5 17h-48z" fill="#153e39"/>
  <circle cx="188" cy="16" r="12"/><path d="M187 6l1 10v7"/>
  <path class="claimFlash" d="M110 58v22m-11-11h22m-19-8 16 16m0-16-16 16" stroke="#fcffd0"/>
</svg>`

export function claimLabel(kind) {
  if (kind === 'slip') return tr('Прочитать квитанцию', 'Read the slip')
  if (kind === 'claim') return tr('Заглянуть под крышку', 'Look under the lid')
  return tr('Настроить телевизор', 'Tune the TV')
}

export function firstLead(bag) {
  const { stage } = bag.claim
  const lead = {
    slip: [['Выяснить смысл загадочного факса', 'Investigate the meaning of the mysterious fax'], ['Принято на две минуты раньше отправки.', 'Received two minutes before it was posted.']],
    posted: [['Выяснить, откуда стучали', 'Find the source of the knock'], ['Постучали под другой крышкой.', 'It came from under another lid.']],
    copy: [['Найти телевизор с рисунка', 'Find the TV in the sketch'], ['На копии даже грифель сломался в том же месте.', 'Even the broken pencil stroke came through.']],
    pending: [['Сверить дату после сна', 'Compare the date after waking'], ['На экране восходит солнце. Часы стоят на 05:59.', 'Sunrise in the window. The clock is stuck at 05:59.']],
    sent: bag.knows?.('fold') && !bag.linked
      ? [['Осмотреть стол у принтера', 'Look beside the printer'], ['Что-то звякнуло под вторым листом.', 'Something clinked under the second sheet.']]
      : [['Проверить принтер с экрана', 'Check the printer shown on TV'], ['В углу кадра виден мой принтер.', 'My printer was in the corner of the picture.']],
  }[stage]
  return lead && { text: lead[0], detail: lead[1] }
}

export function claimNote(bag, icon) {
  if (bag.hasToken) return ''
  const { stage, mark } = bag.claim
  const art = stage === 'slip' ? bin : stage === 'copy' ? claimSymbol(icon, mark) + set
    : ['pending', 'sent'].includes(stage) ? `<div class="claimPrint">${room}<small>05:59</small></div>` : ''
  return art ? `<section class="daySaves"><div class="claimKey">${art}</div></section>` : ''
}

export function openClaim({ kind, what, bag, day, icon, modal, dialog, sound, valid, empties, tidy, knock }) {
  if (!valid()) return
  const source = kind === 'claim' && binKey(what)
  if (kind === 'slip' && !bag.claimStage) bag.fileClaim('read')
  const returned = kind === 'slip' && bag.claimStage === 'pending' && bag.checkedDate > 0 && day > bag.checkedDate
  if (!returned) bag.observeDate(day)
  sound('rustle')
  dialog('<section class="claimDesk"></section>', 'collection')
  const root = modal.querySelector('.claimDesk')
  modal.setAttribute('aria-label', claimLabel(kind))
  const date = storyDate().toUpperCase()
  const trash = source && empties ? `<button data-empty>${tr('Выбросить пустое', 'Bin the empties')} ×${empties}</button>` : ''
  function sheet(title, paper, note = '') {
    root.innerHTML = `<h2>${title}</h2>
      <div class="claimPaper"><small>${date} &nbsp; · &nbsp; № 7–20</small>${paper}</div>
      <p role="status">${note}</p>
      <div class="claimActions">${file()}</div>${trash}`
    root.querySelector('button').focus({ preventScroll: true })
  }
  let position = -1
  function tune(mark) {
    root.innerHTML = `<h2>${tr('Телевизор без шнура', 'Unplugged TV')}</h2>
      <div class="claimSet">
        <div class="claimTube"><span aria-hidden="true"></span><small>${date}</small></div>
        <div class="claimFront">
          <button data-tune aria-label="${tr('Повернуть ручку настройки', 'Turn the tuning knob')}"><i></i></button>
          <div class="claimVents"></div><small>7–20</small>
        </div>
      </div><div class="claimCarbon" aria-label="${label(mark)}">${claimSymbol(icon, mark)}</div>
      <div class="claimActions">${file()}</div>`
    const knob = root.querySelector('[data-tune]')
    knob.focus({ preventScroll: true })
    const turn = dir => {
      if (!valid() || knob.disabled) return
      position = (position < 0 ? dir === 1 ? 0 : marks.length - 1 : position + dir + marks.length) % marks.length
      knob.style.setProperty('--turn', (-44 + 44 * position) + 'deg')
      const screen = root.querySelector('.claimTube')
      screen.firstChild.innerHTML = claimSymbol(icon, marks[position])
      knob.setAttribute('aria-label', tr('Настройка', 'Tune') + ' · ' + label(marks[position]))
      const locked = bag.fileClaim('tune', channels[position])
      sound(locked ? 'clunk' : 'clink')
      if (!locked) return
      knob.disabled = true
      screen.classList.add('lockedOn')
      screen.insertAdjacentHTML('afterbegin', room)
      screen.querySelector('small').textContent = date + '  05:59'
      root.querySelector('[data-fold]').focus({ preventScroll: true })
    }
    knob.onclick = () => turn(1)
    knob.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      turn(e.key === 'ArrowRight' ? 1 : -1)
    }
  }
  function display() {
    const { stage, mark } = bag.claim
    if (returned) {
      const name = tr('Отогнуть уголок', 'Lift the folded corner')
      const stamp = mark ? claimSymbol(icon, mark) : '7–20'
      sheet(tr('Второй лист', 'Second sheet'), `<div class="returnFold">
        <div class="returnUnder"><div><small>${date}</small><strong>05:59</strong>${stamp}</div>${tokenArt}</div>
        <button type="button" data-lift-slip aria-label="${name}${mark ? ' · ' + label(mark) : ''}">
          <span>${tr('Отправлено', 'Posted')}<b>06:01</b></span>
          <i aria-hidden="true">${stamp}</i>
        </button></div>`)
      return
    }
    if (kind === 'slip') return sheet(tr('Факс без подписи', 'Unsigned fax'),
      `<div class="claimKey"><span><b>${tr('ВЫВОЗ', 'COLLECTION')}</b>
       <span>05:59 &nbsp; ${tr('Принято', 'Received')}</span><span>06:01 &nbsp; ${tr('Отправлено', 'Posted')}</span></span>${bin}</div>`)
    if (kind === 'tune') return tune(mark)
    if (stage === 'pending' || stage === 'sent') return sheet(tr('Отпечаток на бумаге', 'Carbon impression'),
      `<div class="claimPrint">${room}<small>05:59</small></div>`)
    if (!mark) return sheet(tr('Карандаш на бечёвке', 'A pencil on a string'),
      `<div class="claimEnvelope">${marks.map(m => `<button data-mark="${m}" title="${label(m)}" aria-label="${label(m)}">${claimSymbol(icon, m)}</button>`).join('')}</div>`)
    const stamp = `<b>${claimSymbol(icon, mark)}${label(mark)}</b>`
    if (stage === 'posted' && source === bag.claim.source)
      return sheet(tr('Глухой стук', 'A hollow knock'), stamp,
        tr('Из-под другой крышки постучали в ответ.', 'A knock answers from under another lid.'))
    if (stage === 'posted') bag.fileClaim('copy', source)
    sheet(tr('Второй экземпляр', 'Duplicate'), `<div class="claimKey">${stamp}${set}</div>`)
  }
  display()
  root.onclick = event => {
    const b = event.target.closest('button')
    if (!b || !root.contains(b) || b.hasAttribute('data-tune')) return
    if (b.hasAttribute('data-fold') || !valid()) return modal.close()
    if (b.hasAttribute('data-lift-slip')) {
      if (!returned || !bag.observeDate(day, true)) return modal.close()
      sound('clink')
      b.parentElement.classList.add('unfolded')
      b.disabled = true
      root.querySelector('[role=status]').textContent = tr('Та же дата. Под бумагой звякнул металл.', 'Same date. Something metal clinks under the paper.')
      root.querySelector('[data-fold]').focus({ preventScroll: true })
      return
    }
    if (b.hasAttribute('data-empty')) {
      modal.close()
      return tidy()
    }
    if (b.dataset.mark && bag.fileClaim(b.dataset.mark, source)) {
      sound('clunk')
      knock()
      display()
    }
  }
}
