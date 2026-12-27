import { Fish, Moon, TreePine } from 'lucide'
import { binKey, channels, marks } from './claimPlan.js'
import { tr } from './language.js'
import { carbonLabel, drawPencil, pencilStrip } from './pencil.js'
import { tokenArt } from './tokenArt.js'
import { storyDate } from './storyClock.js'

const icons = [Moon, TreePine, Fish]
const names = [['Месяц', 'Moon'], ['Ёлка', 'Pine'], ['Рыба', 'Fish']]
export const claimSymbol = (icon, mark, size = 25) => icon(icons[marks.indexOf(mark)], size)
const label = mark => tr(...names[marks.indexOf(mark)])
const impression = (icon, mark) => `<b>${claimSymbol(icon, mark)}${label(mark)}</b>`
const file = () => `<button data-fold>${tr('Убрать', 'Put away')}</button>`

// From the lane, the set is on the left. The open bins alternate with closed ones.
const row = [0, 1, 2, 3].map(i => `<g transform="translate(${112 + 41 * i} ${57 - i}) rotate(${-2 + i})">
  <path fill="#ccd3bb" d="M0 0l35 1-4 33-26-1z"/>
  <path d="M5 4l3 26m22-25-3 25M1 9h-3v4h4m32-3h3v4h-3M8 34v4h4v-4m12 0v4h4v-4"/>
  <path fill="${i % 2 ? '#96a7a1' : '#405568'}" d="M0 0l5-6 26 1 4 6z"/>
  ${i % 2 ? '<path d="M0 2l35 1"/>' : '<path fill="#f6eacc" d="M10 0h13v8H10zM11 1l6 4 5-4"/><path stroke="#ad5a25" d="M25 4l-1 9"/>'}
</g>`).join('')

function duplicate(stamp) {
  const scene = tr('Телевизор и коробка у четырёх баков. Печать «Солнышко».',
    'TV and box beside four bins. A Solnishko stamp.')
  return `<div class="claimCopy">${stamp}
    <svg viewBox="0 0 280 124" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" role="img" aria-label="${scene}">
      <g opacity=".6" stroke-width="1.3">
        <path d="M94 84l2-46 87-3m-87 9 111-4 66 2v38M7 103l115-5m13-2 138-3M19 110l32-2m141-7 39-2"/>
        <path d="M100 48l166-5" stroke-linecap="butt" stroke-dasharray="1 4" stroke-width="11"/>
        <path d="M93 40l-8-11 8 2-6-11 7 2-4-15 11 16-6-2 11 11-7-1 7 6m4 0 7-10-5 2 10-15 8 13-5-1 9 10"/>
      </g>
      <g transform="translate(225 21) rotate(4) scale(.95)" stroke="#a54f31" stroke-width="1.3">
        <path stroke-dasharray="2 2" d="M-44-18H44V18H-44Z"/>
        <circle r="14" fill="#f1c24e"/><circle r="16" stroke-dasharray="1 4" stroke-width="2.6"/>
        <path fill="#9c402a" d="M-39-6l78-1V7l-78-1z"/>
        <text y="4" stroke="none" fill="#ffeb94" font-family="sans-serif" font-size="11" font-weight="bold" font-style="italic" text-anchor="middle">СОЛНЫШКО</text>
      </g>
      ${row}
      <path fill="#c5a677" d="M83 86l16-7 20 2 14 14-6 13-35 3z"/>
      <path fill="#f0d2a1" d="M83 86l21 2 15-7 10-8 9 4-11 8 11 9-24 2-10-8-9 9-22-3z"/>
      <path d="M104 88l3 20m-11-23q-9-15 1-15t5 10l-1-7 9 3m-4 1 6-11 9 4-6 10"/>
      <g transform="translate(6 54) rotate(-4)">
        <path fill="#d4b78b" d="M1 0l58 1 15-5 3 41-14 9L2 45z"/>
        <path fill="#f7e4bd" d="M1 0l60-1 2 47L2 45z"/>
        <g transform="translate(62 0) scale(-1 1)">
          <path fill="#b5c7bd" d="M10 6q14-3 30 0 5 1 3 26-1 7-32 5Q2 37 6 11Z"/>
          <path d="M11 16l5-5m-5 10 10-10m28 14h8m-8 4h7m-7 4h7m-7 4h8M8 45v5h6v-5m37 1v5h6v-5"/>
          <circle cx="53" cy="9" r="3"/><circle cx="53" cy="18" r="3"/>
          <path fill="#95b4a0" d="M29-1l3-12 21 1 3 12z"/><path d="M35-5h15"/><circle cx="48" cy="-9" r="2" fill="#eeaf39"/>
        </g>
        <path d="M66 4l2 32m3-34 1 22"/>
        <path stroke="#a4442d" d="M71 25q14 4 1 19t-6 19q13-3 3-7t14 1"/>
        <path d="M71 29q16-2 11 13t8 14m-1-3-2 6"/>
      </g>
    </svg></div>`
}

const bin = () => `<svg width="105" height="82" viewBox="0 0 118 91" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" role="img" aria-label="${tr('Бак с конвертом и карандашом на бечёвке', 'Bin with an envelope and a pencil on a string')}">
  <path d="M12 23l14 54 47 3 19-14 3-44-69-4zM12 23l58 5 25-6M70 28l3 52M13 22l12-8 70 8M23 34l8 35m3-34 7 35m5-34 5 34m8-33 2 32"/>
  <path d="M17 22L11 7l63 1 18 13M16 9l6 12m-1-12 6 11m-1-11 6 11M30 77a5 5 0 1 0 6 1m26 1a5 5 0 1 0 6 1"/>
  <path fill="#faf0d6" stroke="#304967" d="M30 24l27 3-2 17-27-4zM30 25l11 11 16-9"/>
  <path d="M59 28C78 7 95 25 91 34S99 49 106 42"/>
  <g transform="translate(105 36) rotate(13)" stroke="#304967"><path fill="#e6a642" d="M0 0h6v31H0z"/><path fill="#b84031" d="M0 0h6v6H0z"/><path fill="#ffdfa4" d="M0 31l3 8 3-8"/></g>
</svg>`
const room = `<svg viewBox="0 0 214 124" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
  <path d="M0 94H214M13 15h60v55H13zM43 15v55M13 32h60M8 71h70M16 57h54m-40 0a12 12 0 0 1 24 0"/>
  <path d="M0 85h52l20 28H0M10 90h29l8 13H18zM74 86h140m-131 0v37m116-37v37"/>
  <g class="deskBeam" fill="#fffbb5" stroke="none">
    <path opacity=".33" d="M103 34l18-9 58 59h-77z"/>
    <ellipse cx="139" cy="84" rx="39" ry="4" opacity=".6"/>
  </g>
  <path fill="#153e39" d="M143 55V35h39v20m-52 10 5-10h56l5 10v16h-66z"/>
  <path d="M130 65h66m-56 8h43m-33-31h22m-22 6h13M186 74h4"/>
  <path d="M141 73h37l5 17h-47z" fill="#153e39"/>
  <circle cx="185" cy="16" r="11"/><path d="M184 7l1 9v7"/>
  <g class="deskArm" stroke-width="2.6">
    <path d="M98 81 86 49l20-30M103 81 91 49l18-28M84 85l4-5h23l5 5"/>
    <circle cx="88" cy="49" r="4" fill="#153e39"/>
    <path fill="currentColor" d="M102 33q-3-11 5-14t15 4l3 1-24 13z"/>
    <path class="claimFlash" stroke="#fcffd0" stroke-width="4" d="M108 37l16-9"/>
  </g>
  <g class="deskStamp" transform="translate(125 102) rotate(-4)" stroke="none">
    <rect x="-30" y="-12" width="60" height="23" rx="1" fill="#e9edd4"/>
    <text y="5" fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="16">05:59</text>
  </g>
</svg>`

export function claimLabel(kind, stage) {
  if (kind === 'slip') return tr('Прочитать квитанцию', 'Read the slip')
  if (kind === 'claim') return tr('Заглянуть под крышку', 'Look under the lid')
  if (stage === 'pending' || stage === 'return') return tr('Посмотреть на экран', 'Look at the TV screen')
  return tr('Настроить телевизор', 'Tune the TV')
}

export function firstLead(bag, day) {
  const { stage } = bag.claim
  const lead = {
    slip: [['Выяснить смысл загадочного факса', 'Investigate the meaning of the mysterious fax'], ['Принято на две минуты раньше отправки.', 'Received two minutes before it was posted.']],
    posted: [['Выяснить, откуда стучали', 'Find the source of the knock'], ['Постучали под другой крышкой.', 'It came from under another lid.']],
    copy: [['Найти телевизор с рисунка', 'Find the TV in the sketch'], bag.pencil ? ['На другом конце мой рисунок. Даже кривые линии совпали.', 'My drawing came through. Even the wobbles match.'] :
      ['Под другой крышкой тот же знак. А на обороте — рисунок.', 'The same symbol, under a different lid. A sketch on the reverse.']],
    pending: [day > bag.checkedDate ? ['Сверить дату с кадром на экране', 'Compare the date with the broadcast']
      : ['Завтра проверить дату', 'Check the date tomorrow'],
      ['Это же моя настольная лампа. А в углу кадра всё ещё вторник, 14 июня, 05:59.', 'That’s my desk lamp. The picture is stuck at Tue, 14 Jun, 05:59.']],
    return: [['Проверить принтер с экрана', 'Check the printer shown on TV'], ['Дата та же. На экране был мой принтер.', 'Same date. That was my printer on the screen.']],
    sent: bag.knows?.('fold') && bag.tokenOpen
      ? [['Забрать жетон со стола', 'Recover the token from the desk'], ['К вечеру он был у меня. Утром снова звякнуло у принтера.', 'I had it before bed. This morning something clinked by the printer again.']]
      : bag.knows?.('fold') && !bag.linked
      ? [['Осмотреть стол у принтера', 'Look beside the printer'], ['Что-то звякнуло под вторым листом.', 'Something clinked under the second sheet.']]
      : [['Осмотреть стол у принтера', 'Look beside the printer'], ['В углу кадра виден мой стол.', 'My desk was in the corner of the picture.']],
  }[stage]
  return lead && { text: lead[0], detail: lead[1] }
}

export function claimNote(bag, icon) {
  if (bag.hasToken || bag.linked) return ''
  const { stage, mark } = bag.claim
  const art = stage === 'slip' ? bin() : stage === 'posted' && mark ? impression(icon, mark)
    : stage === 'copy' ? duplicate(impression(icon, mark))
    : ['pending', 'return', 'sent'].includes(stage) ? `<div class="claimPrint">${room}<small>05:59</small></div>` : ''
  return art ? `<section class="daySaves"><div class="claimKey">${art}${carbonLabel(bag.pencil)}</div></section>` : ''
}

export function openClaim({ kind, what, bag, day, icon, modal, dialog, sound, valid, empties, tidy, knock, deskLight, switchDesk }) {
  if (!valid()) return
  const source = kind === 'claim' && binKey(what)
  const unread = kind === 'slip' && !bag.claimStage && !bag.fileClaim('read')
  const returned = kind === 'slip' && (bag.claimStage === 'return' ||
    bag.claimStage === 'pending' && bag.checkedDate > 0 && day > bag.checkedDate && marks.includes(bag.claim.mark))
  if (!returned) bag.observeDate(day)
  sound('rustle')
  dialog('<section class="claimDesk"></section>', 'collection')
  const root = modal.querySelector('.claimDesk')
  modal.setAttribute('aria-label', claimLabel(kind, bag.claimStage))
  let drawing
  const signature = carbonLabel(bag.pencil)
  const failed = () => tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Try again.')
  const date = storyDate().toUpperCase()
  const trash = source && empties ? `<button data-empty>${tr('Выбросить пустое', 'Bin the empties')} ×${empties}</button>` : ''
  function sheet(title, paper, note = '') {
    root.innerHTML = `<h2>${title}</h2>
      <div class="claimPaper"><small>${date} &nbsp; · &nbsp; № 7–20</small>${paper}</div>
      <p role="status">${note}</p>
      <div class="claimActions">${file()}</div>${trash}`
    root.querySelector('button').focus({ preventScroll: true })
  }
  let position = -1, lamp, stamp, lastLight
  function syncTube() {
    if (!modal.open || !root.isConnected) return false
    if (lamp) {
      const light = deskLight()
      if (light !== lastLight) {
        lastLight = light
        lamp.disabled = light === null
        lamp.setAttribute('aria-pressed', String(!!light))
        stamp.textContent = light ? '06:01' : '05:59'
      }
    }
    return true
  }
  function tune(mark) {
    root.innerHTML = `<h2>${tr('Телевизор без шнура', 'Unplugged TV')}</h2>
      <div class="claimSet">
        <div class="claimTube"><span aria-hidden="true"></span><small>${date}</small></div>
        <div class="claimFront">
          <button data-tune aria-label="${tr('Повернуть ручку настройки', 'Turn the tuning knob')}"><i></i></button>
          <div class="claimVents"></div><small>7–20</small>
        </div>
      </div><div class="claimCarbon" aria-label="${label(mark)}">${claimSymbol(icon, mark)}${signature}</div>
      <div class="claimActions">${file()}</div>`
    const knob = root.querySelector('[data-tune]')
    function showSymbol() {
      knob.style.setProperty('--turn', (-44 + 44 * position) + 'deg')
      screen.firstChild.innerHTML = claimSymbol(icon, marks[position])
      knob.setAttribute('aria-label', tr('Настройка', 'Tune') + ' · ' + label(marks[position]))
    }
    function showRoom() {
      root.querySelector('[role=status]')?.remove()
      knob.disabled = true
      screen.classList.add('lockedOn')
      screen.insertAdjacentHTML('afterbegin', `<div class="claimPicture">
        <button type="button" data-desk-lamp aria-label="${tr('Настольная лампа', 'Desk lamp')}"></button>${room}</div>`)
      lamp = screen.querySelector('[data-desk-lamp]')
      stamp = screen.querySelector('.deskStamp text')
      syncTube()
      screen.querySelector('small').textContent = date + '  05:59'
      root.querySelector('[data-fold]').focus({ preventScroll: true })
    }
    const screen = root.querySelector('.claimTube')
    if (bag.claimStage !== 'copy') {
      position = marks.indexOf(mark)
      showSymbol()
      showRoom()
      return
    }
    knob.focus({ preventScroll: true })
    const turn = dir => {
      if (!valid() || knob.disabled) return
      position = (position < 0 ? dir === 1 ? 0 : marks.length - 1 : position + dir + marks.length) % marks.length
      showSymbol()
      const locked = bag.fileClaim('tune', channels[position])
      sound(locked ? 'clunk' : 'clink')
      if (locked) showRoom()
      else if (marks[position] === mark) {
        if (!root.querySelector('[role=status]')) root.querySelector('.claimActions').insertAdjacentHTML('beforebegin', '<p role="status"></p>')
        root.querySelector('[role=status]').textContent = failed()
      }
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
        <div class="returnUnder"><div><small>${date}</small><strong>05:59</strong>${stamp}${signature}</div>${tokenArt}</div>
        <button type="button" data-lift-slip aria-label="${name}${mark ? ' · ' + label(mark) : ''}">
          <span>${tr('Отправлено', 'Posted')}<b>06:01</b></span>
          <i aria-hidden="true">${stamp}</i>
        </button></div>`)
      return
    }
    if (kind === 'slip') return sheet(tr('Факс без подписи', 'Unsigned fax'),
      `<div class="claimKey"><span><b>${tr('ВЫВОЗ', 'COLLECTION')}</b>
       <span>05:59 &nbsp; ${tr('Принято', 'Received')}</span><span>06:01 &nbsp; ${tr('Отправлено', 'Posted')}</span></span>${bin()}</div>`, unread ? failed() : '')
    if (kind === 'tune') return tune(mark)
    if (stage === 'pending' || stage === 'return' || stage === 'sent') return sheet(tr('Отпечаток на бумаге', 'Carbon impression'),
      `<div class="claimPrint">${room}<small>05:59</small></div>${signature}`)
    if (!mark) {
      sheet(tr('Карандаш на бечёвке', 'A pencil on a string'),
        `${pencilStrip(icon)}<div class="claimEnvelope">${marks.map(m => `<button data-mark="${m}" title="${label(m)}" aria-label="${label(m)}">${claimSymbol(icon, m)}</button>`).join('')}</div>`)
      drawing = drawPencil(root)
      root.querySelector('[data-mark]').focus({ preventScroll: true })
      return
    }
    const stamp = impression(icon, mark), line = carbonLabel(bag.pencil)
    if (stage === 'posted' && source === bag.claim.source) {
      knock()
      return sheet(tr('Глухой стук', 'A hollow knock'), stamp + line,
        tr('Из-под другой крышки постучали в ответ.', 'A knock answers from under another lid.'))
    }
    if (stage === 'posted' && !bag.fileClaim('copy', source))
      return sheet(tr('Копирка', 'Carbon paper'), stamp, failed())
    sheet(tr('Второй экземпляр', 'Duplicate'), `<div class="claimKey">${duplicate(stamp)}${line}</div>`)
  }
  display()
  root.onclick = event => {
    const b = event.target.closest('button')
    if (!b || !root.contains(b) || b.hasAttribute('data-tune')) return
    if (b.hasAttribute('data-fold') || !valid()) return modal.close()
    if (b === lamp && deskLight() !== null) {
      switchDesk()
      sound('clink')
      return syncTube()
    }
    if (b.hasAttribute('data-lift-slip')) {
      if (!returned || b.disabled) return
      if (!bag.liftSlip(day)) {
        root.querySelector('[role=status]').textContent = tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Try lifting the corner again.')
        return
      }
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
    if (b.dataset.mark) {
      if (!bag.fileClaim(b.dataset.mark, source, drawing)) {
        root.querySelector('[role=status]').textContent = failed()
        return
      }
      sound('clunk')
      display()
    }
  }
  if (kind === 'tune') return syncTube
}
