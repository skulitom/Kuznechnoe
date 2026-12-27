import { food } from './foodPlan.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { mailNotice } from './mailNotice.js'
import { carbonLabel } from './pencil.js'
import { money } from './money.js'
import { dispatchPoint, scalePoint, trail } from './quarryPath.js'
import { ticketFax, ticketLabel } from './benchTicket.js'
import { benchFare, clues, quarryStage } from './questTracker.js'
import { reverseTab } from './shiftCarbon.js'
import { dutyApproach } from './dutyRoute.js'
import { storyDate } from './storyClock.js'

const notches = clues.left | clues.right
export const scaleMarks = bits => bits & (clues.dispatch | notches | clues.developed)
const mark = bits => (bits & notches) === notches ? 'I + II' : bits & clues.left ? 'I' : 'II'
const grams = bits => (bits & clues.left ? 20 : 0) + (bits & clues.right ? 40 : 0)
const mass = bits => ((20000 - grams(bits)) / 1000).toFixed(3) + tr(' кг', ' kg')
const rim = () => tr('Край карьера «Ровное»', 'Rim of Rovnoye quarry')
const scale = () => tr('Весовая', 'Quarry scales')
const substation = () => tr('Счётчик в дежурке', 'Duty room meter')
const number = n => String(n).padStart(2, '0')

export function worksTarget(s, eye, offBy) {
  if (!story() || !s.neural || s.mode !== 'walk' || s.target || s.seat || s.ride || s.jump || s.wave ||
    s.swimming || s.onShoulders || s.hold || s.cast || s.binoculars || s.climb || Math.abs(s.x - scalePoint.x) > 14) return
  const at = Math.abs(s.z - dispatchPoint.z) < 2.4 ? dispatchPoint : scalePoint
  const dx = s.x - at.x, dz = s.z - at.z
  if (dz < .16 || dx * dx + dz * dz > 5.76) return
  const d = Math.hypot(dx, dz, eye() - at.y)
  if (d > 2.4) return
  const off = offBy(at)
  if (off < .09 + Math.atan2(.46, d))
    return { kind: 'quarry', what: at === dispatchPoint ? 'dispatch' : 'scale', at, off }
}

export function worksLabel(kind, bits, bag) {
  if (kind === 'ticket') return ticketLabel()
  if (kind === 'mail') return tr('Прочитать извещение', 'Read collection notice')
  if (kind === 'earnings') return tr('Прочитать отчёт о выплатах', 'Read earnings fax')
  if (kind === 'printer') return tr('Прочитать распечатку', 'Read the printout')
  if (kind === 'meter') return tr('Сопоставить ленты', 'Compare strips')
  if (kind === 'dispatch') return quarryStage(bits, bag)
    ? tr('Прочитать наряд', 'Read the shift order') : tr('Осмотреть ящик', 'Examine the box')
  if (bits & clues.developed && !bag.weighbill) return tr('Снять оттиск', 'Take a rubbing')
  return tr('Взвесить пробу', 'Use the scales')
}

// Bearings go around the lip. A straight heading to the last post runs over the edge.
export function nextPost(s) {
  let index = 0, distance = 35
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const t = Math.min(1, Math.max(0, ((s.x - a.x) * dx + (s.z - a.z) * dz) / (dx * dx + dz * dz)))
    const far = Math.hypot(s.x - a.x - t * dx, s.z - a.z - t * dz)
    if (far >= distance) continue
    distance = far
    index = t === 0 && far > 6 ? i - 1 : i
    if (Math.hypot(s.x - b.x, s.z - b.z) < 5) index = Math.min(i + 1, trail.length - 1)
  }
  return index
}

export function shiftRecord(s, bag, bearingTo) {
  const bits = s.discoveries, stage = quarryStage(bits, bag)
  if (!s.watch || !stage) return ''
  let at, title, text
  if (stage === 'rim') {
    at = dispatchPoint
    title = rim()
    text = tr('Пересадка для рабочих. Наряды в зелёном ящике у камней.', 'Crew transfer. Orders in the green box by the cairn.')
  } else if (stage === 'down' || stage === 'collect') {
    const n = nextPost(s)
    at = trail[n]
    title = !n ? rim() : n === trail.length - 1 ? scale() : tr('Жёлтый столбик ', 'Yellow post ') + number(n)
    text = tr('У обрыва сначала на запад. По столбикам вниз, к весовой.', 'At the rim go west first. Take the marked path down to the scales.')
    if (stage === 'collect') text += ' · ' + mark(bits) + ' / ' + mass(bits)
    if (benchFare(bits, bag) === 'held') text += tr(' · Талон 7–20. От любого бака до весовой, один рейс.',
      ' · Ticket 7–20. Any bin to the scales, one ride.')
    if (stage === 'down' && !bag.signed.has('rovnoye')) text += tr(' Подпись в тетради у ящика позволит купить постоянную остановку.',
      ' Sign the book by the box to buy a permanent stop here.')
  } else if (stage === 'wait') {
    title = scale() + ' · ' + mark(bits)
    text = mass(0) + ' → ' + mass(bits) + tr(' · Повторное взвешивание в 06:00.', ' · Reweigh at 06:00.') +
      tr(' На квитанции номер домашнего факса.', ' My home fax number is on the docket.')
  } else if (stage === 'meter') {
    const way = dutyApproach(s)
    at = way.at
    title = way.title
    text = mark(bits) + ' · ' + mass(bits) + ' → ' + mass(0) + tr(' · Скол исчез. Лента цела.', ' · The cut is gone. The paper remembers.')
  } else if (stage === 'printer') {
    title = tr('Вывод на печать', 'Print job sent')
    text = tr('Обе ленты сошлись на отметке 06:00. Копия ушла на домашний принтер.',
      'Both traces met at 06:00. A copy went to the printer at home.')
  } else {
    title = tr('Накладная · 7–20', 'Waybill · 7–20')
    text = mark(bits) + ' · ' + mass(bits) + ' → ' + mass(0) +
      tr(' · Карьер сдал 18 часов. Дома приняли один вторник.', ' · The quarry shipped 18 hours. Home received one Tuesday.')
  }
  return `<aside class="shiftStub" data-stage="${stage}"><b>${title}</b><span>${text}</span>
    ${at && bearingTo ? '<strong>' + bearingTo(at, true) + '</strong>' : ''}</aside>`
}

function sketch() {
  const points = trail.map(p => [93 + (p.x - dispatchPoint.x) * 2.6 + (dispatchPoint.z - p.z), 29 + (dispatchPoint.z - p.z) * .30])
  return `<svg class="pitSketch" viewBox="0 0 342 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
    <path stroke="#987456" d="M6 46h102l19 13h42l17 13h44l16 15h91M6 51h100l19 13h42l17 13h44l16 15h93"/>
    <path d="M77 24V11h29v13M84 23v-5h9v5m5-5h4M212 72v-21h25v21m-23-17h20m-12 3v11"/>
    <polyline points="${points.join(' ')}" stroke="#a5452b" stroke-width="2.8" stroke-linejoin="round"/>
    ${points.slice(1,-1).map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3.6" stroke-width="1.4" fill="#efb638"/>`).join('')}
    <path d="M49 19H24l5-4m-5 4 5 4M313 49v31m-4-26 4-5 4 5m-8 21 4 5 4-5"/>
    <g fill="currentColor" stroke="none" font-family="monospace" font-weight="bold" font-size="13">
      <text x="8" y="23">${tr('З','W')}</text><text x="117" y="26">7–20</text><text x="257" y="69">−40 ${tr('м','m')}</text>
      <text x="10" y="75">01</text><text x="159" y="103">${number(trail.length-2)}</text>
    </g></svg>`
}

function dispatch(stage) {
  if (!stage) return `<p>${tr('Ящик заперт. В щели застрял кружок билетной бумаги.', 'Locked. A little round punch of ticket paper is caught in the slot.')}</p>`
  return sketch() + `<small>${tr('Уступ №7 · Учёт породы после взрыва', 'Bench 7 · Post-blast rock inventory')}</small><p>${tr('У камней свернуть на запад. По жёлтым столбикам на нижний уступ. Отколоть край контрольной пробы и оставить на весах до утра.',
    'Turn west at the cairn. Follow the yellow posts to the lower bench. Chip one edge of the control block. Leave it on the scales overnight.')}</p>
    <em>${tr('Ночью самосвалы не ходят. Кто расписывается за обратный рейс?', 'No haul trucks run at night. Who keeps signing for the return trip?')}</em>`
}

function block(bits, restored) {
  const left = !restored && bits & clues.left, right = !restored && bits & clues.right
  return `<svg class="controlRock" viewBox="0 0 340 115" aria-hidden="true">
    <defs><pattern id="aggregate" width="17" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(23)">
      <path d="M3 2h4v2H3zm8 5h3v3h-3z" fill="#c4b2a0"/><path d="M4 8h2v3H4zm9-6h2v2h-2z" fill="#424b54"/>
    </pattern></defs>
    <path fill="#223f42" d="M38 86h264l-10 9H48zM98 95h144v11H98z"/>
    <path fill="#386582" d="M45 23H15v53h30l6-8V32Z"/><path fill="#b3462b" d="M295 23h30v53h-30l-6-8V32Z"/>
    <path stroke="#fff0c6" stroke-width="4" d="M29 43v13M306 43v13m8-13v13"/>
    <path fill="#aaa89c" d="M64 32l15-15h181l16 15Z"/>
    <path fill="#777775" stroke="#37474a" stroke-width="2"
      d="M64 32H276V42${right ? 'l-16 7 16 6 -16 7 16 6' : 'v26'}V85H64V63${left ? 'l16-9-16-10' : 'V44'}Z"/>
    <path fill="url(#aggregate)" opacity=".65" d="M65 34H275V42${right ? 'l-16 7 16 6 -16 7 16 6' : 'v26'}V84H65V63${left ? 'l16-9-16-10' : 'V44'}Z"/>
    <g fill="#fff7dc" font-family="monospace" font-weight="bold" font-size="17" text-anchor="middle">
      <path fill="#3b4e50" d="M132 44h76v28h-76z"/><text x="170" y="64">7–20</text>
    </g></svg>`
}

export function spareJaw(bits, others) {
  const cut = bits & notches
  if (!cut || cut === notches || bits & clues.developed) return
  const steady = others.some(p => !p.hid && !p.onShoulders && !p.jumping && !p.climbing &&
    Math.hypot(p.x - scalePoint.x, p.z - scalePoint.z) <= 2.4)
  if (steady) return cut === clues.left ? 'right' : 'left'
}

export function syncSpareJaw(button, bits, others) {
  const ready = spareJaw(bits, others) === button.dataset.chip
  if (button.disabled === !ready && button.textContent) return
  button.disabled = !ready
  button.textContent = ready ? tr('Вдвоём · Вторая проба', 'Together · Cut the other edge') :
    tr('Второй скол · Встаньте у весов вдвоём', 'Second cut · Stand together at the scales')
}

function weighing(bits, bag, shared) {
  if (!(bits & clues.dispatch)) return `<p>${tr('Под стеклом гранит. Обе кнопки заблокированы. Для пуска нужен наряд.', 'Granite under glass. Both jaws locked. Shift order required.')}</p>`
  const ready = !!(bits & clues.developed), chipped = bits & notches
  const live = block(bits, ready) + `<output>${mass(ready ? 0 : bits)}</output>`
  if (!chipped) return live + `<p>${tr('Гранит · Контрольная проба. Выбери, с какого края отколоть кусок.', 'Granite · Control block. Choose which edge to chip.')}</p>
    <div class="jaws"><button data-chip="left">I · ${tr('Слева', 'Left')}</button><button data-chip="right">II · ${tr('Справа', 'Right')}</button></div>`
  if (!ready) return live + `<p>${tr('Скол', 'Cut')} ${mark(bits)} · −${grams(bits)} ${tr('г', 'g')}</p>
    <em>${tr('Зажим опечатан до 06:00. Копия на домашний факс. Откуда у весов мой номер?', 'Clamp sealed until 06:00. Copy to home fax. How did the scales get my number?')}</em>
    ${shared && chipped !== notches ? '<button data-second data-chip="' + (chipped === clues.left ? 'right' : 'left') + '" disabled></button>' : ''}`
  return live + `<div class="scaleLog">
    <div>23:59 · ${mark(bits)}<b>${mass(bits)}</b></div><div>06:00 · ${tr('Цел', 'Intact')}<b>${mass(0)}</b></div>
    <div>${tr('Зажим открывали', 'Clamp opened')}<b>0 ×</b></div></div>
    <p>${tr('Скол исчез. На ленте остался его след. На полях карандашом «Сверить с обратной линией в дежурке подстанции».',
      'The cut is gone. Its trace is still on the roll. Pencilled in the margin, “Check against the return meter in the substation duty room.”')}</p>
    ${bag.weighbill ? '<em>' + (bag.stampCount ? tr('Весовая добавлена на карту. Вниз бесплатно. Сила тяжести подала жалобу.',
      'Scales added to your map. Free descent. Gravity has lodged an objection.') :
      tr('Оттиск снят. Первый штамп горного маршрута откроет остановку у весов.', 'Strip copied. Your first summit stamp adds the scales to your map.')) + '</em>'
      : '<button data-rubbing>' + tr('Снять оттиск', 'Take a rubbing') + '</button>'}`
}

export function matchStep(bits) {
  return (bits & notches) === notches ? 6 : bits & clues.left ? 1 : 5
}

function pulse(bits) {
  return (bits & clues.left ? 'l5 -3 4 -22 4 25 5 0' : '') +
    (bits & clues.right ? 'l4 -30 5 30 3 0 4 -15 4 15' : '')
}

function meter(bits, bag, step) {
  const matched = bag.weighbill >= 2
  const slot = matched ? matchStep(bits) : step
  const x = 56 + 32 * matchStep(bits), y = 56 + 32 * slot
  const line = pulse(bits)
  return `<div class="scaleLog"><div>7–20 · ${mark(bits)}<b>23:59:59</b></div>
    <svg viewBox="0 0 340 110" fill="none" stroke-linejoin="round" stroke-width="3" aria-hidden="true">
      <path d="M0 55H340M${x} 0V110" stroke="#634832" opacity=".5" stroke-dasharray="3 5" stroke-width="1.4"/>
      <path d="M0 41H${x}${line}H340" stroke="#a53e2c"/>
      <path d="M0 41H${y}${line}H340" transform="translate(0 109) scale(1 -1)" stroke="#2a6383"/>
    </svg><div>${tr('Подстанция', 'Substation')}<b>${matched ? '06:00:00' : '––:––:––'}</b></div></div>
    ${matched ? `<p data-aligned>${tr('На весах ещё 23:59:59. Тот же импульс на подстанции уже в 06:00. Идёт из карьера в посёлок. В графе «Получатель» — принтер у твоей кровати.',
        'The scales say 23:59:59. The same pulse reaches town at 06:00, flowing out of the quarry. The delivery address is the printer beside your bed.')}</p>`
      : `<p>${tr('Подведи нижний след под верхний. Сколы должны совпасть.', 'Slide the lower trace under the upper one. Match the notches.')}</p>
      <div class="stripDrive"><button data-shift="-1" ${slot === 0 ? 'disabled' : ''}>${tr('← Влево', '← Left')}</button>
        <b aria-live="polite">${slot + 1} / 7</b>
        <button data-shift="1" ${slot === 6 ? 'disabled' : ''}>${tr('Вправо →', 'Right →')}</button></div>`}`
}

function printout(bits, bag) {
  const signature = carbonLabel(bag.pencil)
  return `<div class="scaleLog endRoll"><div>${tr('Отгрузка · ВТ', 'Sent · TUE')}<b>23:59:59</b></div>
    <div>${tr('Приёмка · ВТ', 'Received · TUE')}<b>06:00:00</b></div>
    <div>${tr('Гранит ·', 'Granite ·')} ${mark(bits)}<b>+${grams(bits)} ${tr('г','g')}</b></div>
    <div>${tr('Карьер «Ровное»', 'Rovnoye quarry')}<b>−18 ${tr('ч', 'h')}</b></div>
    <div>${tr('Кузнечное', 'Kuznechnoe')}<b>+1 ${tr('вторник', 'Tuesday')}</b></div></div>
    <p>${signature ? tr('Бумага ещё тёплая.', 'The paper is still warm.') :
      tr('Внизу — строка твоим почерком. Бумага ещё тёплая.', 'One line at the bottom in your handwriting. The paper is still warm.')}</p>
    <blockquote>${tr('«Если в следующий раз я попрошу поднять меня, сперва спроси, на какую поверхность».',
      '“Next time I ask you to bring me up, ask me which surface first.”')}${signature}</blockquote>`
}

function earningsSheet(bag) {
  const rows = bag.earnings, bonus = bag.earningsBonus
  const total = rows.reduce((sum, row) => sum + row.amount, bonus)
  return `<h2>${tr('Выплаты за вторсырьё', 'Bin earnings')}</h2>
    <div class="returnSlip">
      <strong>${tr('За прошлую смену', 'Last shift')}</strong>
      <div class="returnRows">
        <table>
          <thead><tr><th>${tr('Сдано', 'Item')}</th><th>${tr('Шт. × цена', 'Qty × rate')}</th><th>${tr('Сумма', 'Paid')}</th></tr></thead>
          <tbody>${rows.map(({ id, count, amount }) => {
            const item = food(id)
            return `<tr><th scope="row">${tr(...item.name)}<span>${tr(...food(item.of).name)}</span></th>
              <td>${count}${amount % count ? '' : ' × ' + money(amount / count)}</td><td>${money(amount)}</td></tr>`
          }).join('')}</tbody>
        </table>
      </div>
      ${bonus ? `<div class="returnBonus">${tr('Бонус за день', 'Daily bonus')}<b>${money(bonus)}</b></div>` : ''}
      <div class="returnTotal">${tr('Зачислено', 'Total credited')}<b>${money(total)}</b></div>
    </div>
    <small>${tr('Повторное чтение не оплачивается.', 'Reading this twice does not pay twice.')}</small>`
}

function worksPaper(kind, bits, bag, step, shared, bins, at) {
  if (kind === 'ticket') return ticketFax(bag, mark(bits), mass(bits), bits & clues.left, bits & clues.right)
  if (kind === 'earnings' || kind === 'mail') {
    const town = `<div class="pitPlate">${tr('КУЗНЕЧНОЕ', 'KUZNECHNOE')} · ${storyDate().toUpperCase()}</div>`
    const account = kind === 'earnings' ? earningsSheet(bag) : ''
    const rows = mailNotice(bag, bins, at)
    const notice = rows && `<h2>${tr('Извещение', 'Collection notice')}</h2>${rows}
      <small>${tr('Выдаём из любого другого бака. По одному разу. Даже во вторник.',
        'Collect at any bin except the sender. Once per parcel. Even on Tuesdays.')}</small>`
    return town + (account && notice ? `<div class="pairedSlips"><div>${account}</div><div>${notice}</div></div>` : account || notice)
  }
  const title = kind === 'printer' ? tr('Накладная', 'Waybill') : kind === 'meter' ? substation()
    : kind === 'dispatch' ? tr('Наряд на смену', 'Shift order') : scale()
  const body = kind === 'printer' ? printout(bits, bag) + reverseTab(bag) : kind === 'meter' ? meter(bits, bag, step)
    : kind === 'dispatch' ? dispatch(quarryStage(bits, bag)) : weighing(bits, bag, shared)
  return `<div class="pitPlate">${tr('РОВНОЕ','ROVNOYE')} · 7–20</div><h2>${title}</h2>${body}`
}

export function nextSheet(kind, bits, bag) {
  if (!bag.neural || !bag.hasEarnings && !bag.hasMail) return
  if (kind === 'ticket' || kind === 'printer' && bag.weighbill === 3) return bag.hasEarnings ? 'earnings' : 'mail'
  if (kind !== 'earnings' && kind !== 'mail') return
  if (bag.weighbill === 3) return 'printer'
  if (benchFare(bits, bag) === 'tray') return 'ticket'
}

export function worksSheet(kind, bits, bag, step = 3, shared = false, bins, at) {
  const body = worksPaper(kind, bits, bag, step, shared, bins, at)
  const other = nextSheet(kind, bits, bag)
  return `<section data-works="${kind}" data-cuts="${scaleMarks(bits)}">${body}<p role="status" hidden></p>
    ${other ? `<button data-next-sheet>${other === 'printer' ? tr('Прочитать накладную', 'Read waybill') : worksLabel(other)}</button>` : ''}
    <button data-leave>${tr('Закрыть','Close')}</button></section>`
}
