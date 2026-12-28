import { Fish, Moon, TreePine } from 'lucide'
import { binKey, channels, marks } from './claimPlan.js'
import { duplicateSketch, lidPaper } from './claimPaper.js'
import { tr } from './language.js'
import { choices } from './offers.js'
import { carbonLabel, drawPencil, pencilStrip } from './pencil.js'
import { tokenArt } from './tokenArt.js'
import { storyDate } from './storyClock.js'

// Before a real feeder has taken this sheet, the set has a channel but
// no image from the other end. Even the time of the room is unknown.
function testPage(icon, mark) {
  const alt = tr('Листок с моей меткой над лотком принтера', 'A sheet with my mark above a printer tray')
  return `<svg viewBox="0 0 214 124" fill="none" stroke="currentColor" stroke-width="2.6"
    stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${alt}">
    <path d="M62 58V42h90v16m-91 2h92l14 17v25H47V77zM48 77h118M66 96h82m-85 0-8 20h104l-10-20"/>
    <path d="M68 69h35m13 0h13M77 105h50"/>
    <circle cx="147" cy="86" r="3" fill="currentColor"/>
    <g class="claimTestPage">
      <path fill="#22483f" d="M72 6h56l13 13v37H72z"/>
      <path d="M129 7v13h10m-33 15h21m-21 10h15"/>
      <g transform="translate(78 21)">${claimSymbol(icon, mark, 24)}</g>
    </g>
  </svg>`
}
const address = filled => tr('Обратный адрес', 'Return address') + (filled ? ' · ' + tr('Дом', 'Home') : '  ____')

const icons = [Moon, TreePine, Fish]
const names = [['Месяц', 'Moon'], ['Ёлка', 'Pine'], ['Рыба', 'Fish']]
export const claimSymbol = (icon, mark, size = 25) => icon(icons[marks.indexOf(mark)], size)
const label = mark => tr(...names[marks.indexOf(mark)])
const impression = (icon, mark) => `<b>${claimSymbol(icon, mark)}${label(mark)}</b>`
const file = () => `<button data-fold>${tr('Убрать', 'Put away')}</button>`

const duplicate = stamp => `<div class="claimCopy">${stamp}${duplicateSketch()}</div>`

const bin = () => `<svg width="105" height="82" viewBox="0 0 118 91" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" role="img" aria-label="${tr('Бак с конвертом и карандашом на бечёвке', 'Bin with an envelope and a pencil on a string')}">
  <path d="M12 23l14 54 47 3 19-14 3-44-69-4zM12 23l58 5 25-6M70 28l3 52M13 22l12-8 70 8M23 34l8 35m3-34 7 35m5-34 5 34m8-33 2 32"/>
  <path d="M17 22L11 7l63 1 18 13M16 9l6 12m-1-12 6 11m-1-11 6 11M30 77a5 5 0 1 0 6 1m26 1a5 5 0 1 0 6 1"/>
  <path fill="#faf0d6" stroke="#304967" d="M30 24l27 3-2 17-27-4zM30 25l11 11 16-9"/>
  <path d="M59 28C78 7 95 25 91 34S99 49 106 42"/>
  <g transform="translate(105 36) rotate(13)" stroke="#304967"><path fill="#e6a642" d="M0 0h6v31H0z"/><path fill="#b84031" d="M0 0h6v6H0z"/><path fill="#ffdfa4" d="M0 31l3 8 3-8"/></g>
</svg>`
// View from the study chair. The field set can only show this after
// this player's marked sheet has been through the real printer.
const room = `<svg viewBox="0 0 214 124" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
  <path opacity=".55" d="M21 62V9h107v32M25 55V14h98v24M71 14v39M25 30h96M17 60h117"/>
  <path d="M28 49h39m-26 0a9 9 0 0 1 18 0M12 6l7 42-8 17M138 7l-6 33 3 14" opacity=".7"/>
  <path d="M10 68h194l9 32H1zM1 106h210m-194 1v17m181-17v17" opacity=".75"/>
  <g fill="#183934">
    <path d="M31 60V43h24v17M21 64l4-10h34l4 10v17H21z"/>
    <path d="M21 64h42m-36 9h29m-26 0-4 14h27l2-14z"/>
    <path d="M33 79h15m-16 4h7"/><circle cx="26" cy="68" r="1" fill="currentColor"/>
    <path d="M80 28h51v39H80z" fill="#18322d" stroke-width="3"/>
    <path d="M86 34h17l-17 14z" stroke="none" fill="#2c5b51"/>
    <path d="M105 68v7m-11 1h23" stroke-width="4"/>
    <ellipse cx="105" cy="24" rx="3" ry="1.7" fill="#18322d"/>
    ${[68, 136].map(x => `<g transform="translate(${x} 56)">
      <rect width="9" height="22"/><circle cx="4.5" cy="15" r="2.5"/><path d="M4.5 5v3"/>
    </g>`).join('')}
    <path d="M82 84h46l4 9H78zM85 88h40" stroke-dasharray="2 1"/>
    <ellipse cx="157" cy="76" rx="10" ry="4"/><ellipse cx="157" cy="74" rx="3" ry="2" fill="#b89355"/>
  </g>
  <g opacity=".6" stroke-width="1.5"><path d="M200 8q-12 22-6 60m1-29 11-12m-10-7-9-5"/>
    <path d="M195 39q1-13 12-13-3 11-12 13zm3-22q-10 5-13-6 9-1 13 6z" fill="#427966"/>
  </g>
  <g class="deskBeam" fill="#fffbb5" stroke="none">
    <path opacity=".32" d="M150 34l18 3 21 53h-50z"/>
    <ellipse cx="164" cy="90" rx="25" ry="4" opacity=".6"/>
  </g>
  <g class="deskArm" stroke-width="2.5">
    <path d="M183 77l-13-34 12-23-17-3M187 77l-13-34 12-25-20-5M174 80q11-6 22 0v2h-22z"/>
    <circle cx="172" cy="43" r="4" fill="#153e39"/>
    <path fill="currentColor" d="M149 33q0-16 12-14t10 17z"/>
    <path class="claimFlash" stroke="#fcffd0" stroke-width="3.5" d="M153 37l14 2"/>
  </g>
  <path d="M72 124v-15q0-12 12-12h41q10 0 10 12v15" fill="#142c2a"/>
  <g class="deskStamp" transform="translate(165 96) rotate(-4)" stroke="none">
    <rect x="-27" y="-11" width="54" height="22" rx="1" fill="#e9edd4"/>
    <text y="5" fill="currentColor" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="16">05:59</text>
  </g>
</svg>`

export function claimUseLabel(id) {
  if (id === 'duplicate') return tr('Подать копию в принтер', 'Feed the duplicate into the printer')
  if (id === 'envelope') return tr('Подписать и отправить', 'Mark and send')
  if (id === 'reply') return tr('Положить на стол', 'Lay on desk')
}

// Taking the sheet, looking it over, and using it at this particular
// fixture are separate decisions. A stowed sheet works at the same place.
export function claimOffer(target, bag) {
  if (!target || target.kind !== 'slip' && target.kind !== 'claim') return target
  const sheet = target.kind === 'slip' ? target.what : lidPaper(bag, target.what)
  if (!sheet || !bag.hasPaper(sheet)) return target
  const use = sheet === 'envelope' || sheet === 'reply' || sheet === 'duplicate' && target.kind === 'slip'
  if (!use) return target
  const base = { ...target, sheet, subject: target.what }
  return choices([{ ...base, intent: sheet }, { ...base, intent: 'inspect' }])
}

// A lid can have a letter and still be an ordinary bin. Keep the pack
// in hand first, and never turn a one-pack gesture into emptying the bag.
export function lidOffer(target, bag, heldPack) {
  const lid = target.what
  const { more = [], ...letter } = claimOffer(target, bag)
  if (!letter.intent) {
    const sheet = lidPaper(bag, lid)
    letter.subject = lid
    letter.intent = sheet ? (bag.hasPaper(sheet) ? 'read-' : 'take-') + sheet : 'look-' + bag.claim.stage
  }
  const list = [letter, ...more]
  const { spare } = bag.partsRoll()
  if (heldPack) {
    if (spare.has(heldPack)) list.unshift({ ...target, kind: 'discard', what: heldPack,
      subject: lid, intent: 'discard-' + heldPack })
  } else if (spare.size) {
    // A recipe pin or a handoff can change even a same-size stack.
    const contents = [...spare].map(([id, n]) => id + '_' + n).join('-')
    const count = [...spare.values()].reduce((a, b) => a + b)
    list.push({ ...target, kind: 'bin', what: true, count, subject: lid, intent: 'tidy-' + contents })
  }
  return choices(list)
}

export function sheetLabel({ intent, sheet }) {
  if (intent !== 'inspect') return claimUseLabel(sheet)
  if (sheet === 'envelope') return tr('Осмотреть конверт', 'Inspect envelope')
  return sheet === 'duplicate' ? tr('Осмотреть копию', 'Inspect duplicate') : tr('Осмотреть ответ', 'Inspect reply')
}

export function claimLabel(kind, stage, what, bag) {
  if (kind === 'slip' && what === 'printout') return bag?.hasPaper(what)
    ? tr('Заменить распечатку', 'Replace printout') : tr('Взять распечатку', 'Take printout')
  if (kind === 'slip' && what === 'duplicate') return claimUseLabel(what)
  if (kind === 'slip' && what === 'reply') {
    if (!bag?.hasPaper(what)) return tr('Взять ответ', 'Take reply')
    return claimUseLabel(what)
  }
  if (kind === 'claim' && bag) {
    const id = lidPaper(bag, what)
    if (id === 'envelope') {
      if (!bag.hasPaper(id)) return tr('Взять конверт', 'Take envelope')
      return claimUseLabel(id)
    }
    if (id === 'duplicate') return bag.hasPaper(id) ? tr('Осмотреть копию', 'Inspect duplicate') : tr('Взять копию', 'Take duplicate')
  }
  if (kind === 'slip' && what === 'fax') return tr('Взять факс', 'Take fax')
  if (kind === 'slip') return tr('Прочитать квитанцию', 'Read the slip')
  if (kind === 'claim') return tr('Заглянуть под крышку', 'Look under the lid')
  if (stage === 'pending' || stage === 'return' || stage === 'tuned') return tr('Посмотреть на экран', 'Look at the TV screen')
  return tr('Настроить телевизор', 'Tune the TV')
}

// A legacy save can contain only the claim. Its old copy showed both faces.
const foldedCopy = bag => bag.hasPaper?.('duplicate') && !bag.paperSeen?.('duplicate', true)

export function firstLead(bag, day) {
  const { stage } = bag.claim
  if (!stage && bag.hasPaper?.('envelope'))
    return { text: ['Разобраться с конвертом', 'Examine the envelope'], detail: ['К баку привязан карандаш.', 'A pencil is tied to the bin.'] }
  if (stage === 'tuned') return { text: ['Попробовать копию в принтере', 'Try the duplicate in a printer'],
    detail: ['На экране листок с моей меткой над лотком. Обратный адрес пустой.',
      'On screen, a sheet with my mark above a printer tray. The return address is blank.'] }
  if (bag.needsFax)
    return { text: bag.hasPaper('fax') ? ['Осмотреть распечатку', 'Examine the printout']
      : ['Проверить лоток', 'Check the printer tray'],
    detail: ['Я вставил копию. Принтер потянул за ней ещё лист.', 'I put the duplicate in. The printer drew in another sheet.'] }
  if (stage === 'posted' && bag.hasPaper?.('duplicate'))
    return { text: ['Осмотреть копию', 'Inspect the duplicate'], detail: ['Под другой крышкой.', 'From another lid.'] }
  if (stage === 'copy' && foldedCopy(bag))
    return { text: ['Заглянуть на оборот копии', 'Check the back of the duplicate'],
      detail: ['Знак мой. А след лапы на загнутом уголке чей?', 'My mark. Whose paw print is on the folded corner?'] }
  if ((stage === 'return' || stage === 'pending') && bag.hasPaper?.('reply'))
    return { text: ['Проверить сгиб у принтера', 'Check the fold at the printer'], detail: ['На ответе мой знак.', 'My mark is on the reply.'] }
  const lead = {
    slip: [['Выяснить смысл загадочного факса', 'Investigate the meaning of the mysterious fax'], ['Принято на две минуты раньше отправки.', 'Received two minutes before it was posted.']],
    posted: [['Выяснить, откуда стучали', 'Find the source of the knock'], ['Постучали под другой крышкой.', 'It came from under another lid.']],
    copy: [['Найти телевизор с рисунка', 'Find the TV in the sketch'], bag.pencil ? ['На другом конце мой рисунок. Даже кривые линии совпали.', 'My drawing came through. Even the wobbles match.'] :
      ['Под другой крышкой тот же знак. А на обороте — рисунок.', 'The same symbol, under a different lid. A sketch on the reverse.']],
    pending: [day > bag.checkedDate ? ['Сверить даты на листках', 'Compare the dates on the slips']
      : ['Завтра проверить дату', 'Check the date tomorrow'],
      ['На бумаге одно и то же число. Какую дату поставит принтер утром?',
        'Both stamps have the same date. What will the printer put on tomorrow’s sheet?']],
    return: [['Проверить лоток ещё раз', 'Check the tray again'], ['Дата та же. Ещё один лист?', 'Same date. Another sheet?']],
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
  const art = stage === 'slip' ? bin() : stage === 'copy' && !foldedCopy(bag) ? duplicate(impression(icon, mark))
    : stage === 'tuned' ? `<div class="claimPrint">${testPage(icon, mark)}<small>${address()}</small></div>`
    : (stage === 'posted' || stage === 'copy') && mark ? impression(icon, mark)
    : bag.knows?.('addressed') && mark ? `<div class="claimAddress">${impression(icon, mark)}<small>${address(true)}</small></div>`
    : ['pending', 'return', 'sent'].includes(stage) ? `<div class="claimPrint">${room}<small>05:59</small></div>` : ''
  return art ? `<section class="daySaves"><div class="claimKey">${art}${carbonLabel(bag.pencil)}</div></section>` : ''
}

export function openClaim({ kind, what, bag, day, icon, modal, dialog, sound, valid, empties, tidy, knock, deskLight, switchDesk, torch }) {
  if (!valid()) return
  const source = kind === 'claim' && binKey(what)
  const returned = kind === 'slip' && (bag.claimStage === 'return' ||
    bag.claimStage === 'pending' && bag.checkedDate > 0 && day > bag.checkedDate && marks.includes(bag.claim.mark))
  if (kind === 'slip' && (!returned || !bag.hasPaper('reply'))) return
  if (!returned) bag.observeDate(day)
  sound('rustle')
  dialog('<section class="claimDesk"></section>', 'collection')
  const root = modal.querySelector('.claimDesk')
  modal.setAttribute('aria-label', claimLabel(kind, bag.claimStage, what, bag))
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
  let position = -1, lamp, stamp, lastLight, lastStamp
  function syncTube() {
    if (!modal.open || !root.isConnected) return false
    if (lamp) {
      const light = deskLight()
      if (light !== lastLight) {
        lastLight = light
        lamp.disabled = light === null
        lamp.setAttribute('aria-pressed', String(!!light))
      }
      const lit = !!(light || torch?.())
      if (lit !== lastStamp) {
        lastStamp = lit
        stamp.parentNode.classList.toggle('posted', lit)
        stamp.textContent = lit ? '06:01' : '05:59'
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
      lastStamp = undefined
      syncTube()
      screen.querySelector('small').textContent = date + '  05:59'
      root.querySelector('[data-fold]').focus({ preventScroll: true })
    }
    const screen = root.querySelector('.claimTube')
    function locked() {
      if (bag.claimStage !== 'tuned') return showRoom()
      root.querySelector('[role=status]')?.remove()
      knob.disabled = true
      screen.classList.add('lockedOn')
      screen.insertAdjacentHTML('afterbegin', `<div class="claimPicture" data-blank-address>${testPage(icon, mark)}</div>`)
      screen.querySelector('small').textContent = address()
      root.querySelector('[data-fold]').focus({ preventScroll: true })
    }
    if (bag.claimStage !== 'copy') {
      position = marks.indexOf(mark)
      showSymbol()
      locked()
      return
    }
    knob.focus({ preventScroll: true })
    const turn = dir => {
      if (!valid() || knob.disabled) return
      position = (position < 0 ? dir === 1 ? 0 : marks.length - 1 : position + dir + marks.length) % marks.length
      showSymbol()
      const matched = bag.fileClaim('tune', channels[position])
      sound(matched ? 'clunk' : 'clink')
      if (matched) locked()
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
    if (kind === 'tune') return tune(mark)
    if (stage === 'tuned') return sheet(address(), `<div class="claimPrint">${testPage(icon, mark)}</div>${signature}`)
    if (bag.knows('addressed') && mark) return sheet(address(true), impression(icon, mark) + signature)
    if (stage === 'pending' || stage === 'return' || stage === 'sent') return sheet(tr('Отпечаток на бумаге', 'Carbon impression'),
      `<div class="claimPrint">${room}<small>05:59</small></div>${signature}`)
    if (!mark && bag.hasPaper('envelope')) {
      sheet(tr('Карандаш на бечёвке', 'A pencil on a string'),
        `${pencilStrip(icon)}<div class="claimEnvelope">${marks.map(m => `<button data-mark="${m}" title="${label(m)}" aria-label="${label(m)}">${claimSymbol(icon, m)}</button>`).join('')}</div>`)
      drawing = drawPencil(root)
      root.querySelector('[data-mark]').focus({ preventScroll: true })
      return
    }
    if (!mark) return modal.close()
    const stamp = impression(icon, mark), line = carbonLabel(bag.pencil)
    if (stage === 'copy') return sheet(tr('Глухой стук', 'A hollow knock'), stamp + line)
    if (stage === 'posted' && source === bag.claim.source) {
      knock()
      return sheet(tr('Глухой стук', 'A hollow knock'), stamp + line,
        tr('Из-под другой крышки постучали в ответ.', 'A knock answers from under another lid.'))
    }
    modal.close()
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
      if (!returned || b.disabled || !bag.hasPaper('reply')) return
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
    if (b.dataset.mark && bag.hasPaper('envelope')) {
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
