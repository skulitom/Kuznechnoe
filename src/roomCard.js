import { sampleWagon } from './wagonNumbers.js'
import { claimStamp } from './claimPaper.js'
import { tr } from './language.js'
import { carbonLabel } from './pencil.js'

const front = sheet => `
  <g stroke="#214963" stroke-linejoin="round" stroke-linecap="round" fill="none">
    <g stroke-width="2.2">
      <path d="M45 47h58v7H45zm7-1V24l7-12h31l7 12v22M63 12v-4h23v4M53 27h43M66 53l-9 9m25-9 9 9M43 62h63"/>
      <circle cx="62" cy="41" r="4"/><circle cx="87" cy="41" r="4"/>
      <path d="M57 18h34M121 39h139M137 33l-9 6 9 6M248 33l9 6-9 6" stroke-dasharray="8 5"/>
      <path d="M55 141h238v6H55zm9 6v49h46v-49m-46 17h46m-46 15h46m167-49v11m6 7v45"/>
      <path d="M64 141v-26h47v26m-42-26V96h33v19m-32 15h33m-32-2v8m31-8v8"/>
      <path d="M142 125V81h57v44zm5-5V86h47v34M168 126v8h6v-8m-17 13 2-4h23l2 4"/>
      <path d="M119 141v-24h15v24m73 0v-24h15v24"/>
      <circle cx="126.5" cy="131" r="4"/><circle cx="214.5" cy="131" r="4"/>
      <ellipse cx="240" cy="137" rx="10" ry="3"/><ellipse cx="240" cy="133" rx="4" ry="2"/>
      <path d="M263 140l6-5h12l6 5m-12-5-13-30 18-25 8 6-19 20 10 29m2-55-11-7-12 8m-5-12 9 18-26 4z"/>
      <path d="M254 144v20q0 21-18 21h-51q-13 0-13-13v-18" stroke="#b84830" stroke-width="3"/>
      <g transform="translate(${sheet.place === 'in' ? '161 165' : '137 189'})">
        <path fill="#416278" d="M-22-41q22-5 44 0v26h-44zm0 30h44l5 8h-54z"/>
        <path d="M0-14v28m0-2 24 7m-24-7-24 7m24-7-15-4m15 4 15-4M0 12v12" stroke-width="4"/>
        <circle cx="24" cy="20" r="3"/><circle cx="-24" cy="20" r="3"/><circle cy="25" r="3"/>
        <circle cx="15" cy="8" r="3"/><circle cx="-15" cy="8" r="3"/>
      </g>
    </g>
    <g fill="#214963" font-family="monospace" stroke="none">
      <text x="275" y="46" font-size="21" letter-spacing="2">14.VI</text>
      <text x="398" y="160" font-size="18" text-anchor="middle">${tr('Новостроек, 4', '4 Novostroyek')}</text>
      <text x="398" y="193" font-size="15" text-anchor="middle" letter-spacing="3">${sampleWagon}</text>
    </g>
    <g transform="rotate(-8 400 76)" stroke="#ad382b">
      <path d="M331 62h150v49H331z" stroke-width="3"/>
      <text x="406" y="100" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="39" fill="#ad382b">05:58</text>
    </g>
    <path d="M46 222h426" stroke-dasharray="3 4"/>
  </g>
  <svg x="55" y="231" width="201" height="51" color="#1d4061">${carbonLabel(sheet.line)}</svg>
  <g transform="translate(391 252) rotate(6)" fill="#a4372c">
    <path stroke="#a4372c" fill="none" d="M-65-23H65V23H-65Z" stroke-width="3"/>
    <path stroke="#a4372c" fill="none" d="M-60-18H60V18H-60Z" stroke-dasharray="3 2"/>
    <text text-anchor="middle" font-size="29" y="10" font-family="monospace" font-weight="bold">7–20</text>
  </g>`

// The waybill belongs to the stone. The handwriting on the back belongs
// to whoever registered the address, even if they just chose a stamp.
// Deliveries predating the envelope still have the scratch from the wagon.
function back(sheet, words, stamp, pencil) {
  const tea = sheet.place === 'out'
  const mark = tea ? `<g stroke="#94522b" opacity=".35" fill="none" transform="translate(414 192) rotate(20)">
    <circle r="63" stroke-width="5" stroke-dasharray="13 3 37 2 163 8 99 70"/>
    <circle r="66" cx="-1" stroke-width="1.5"/>
    <circle r="5" cx="12" cy="74" stroke-width="2.5"/><circle r="3" cx="4" cy="83"/>
    <path d="M-89 20q12 8 14 28m-1-20 12-25 8 76" stroke-width="2" opacity=".6"/>
    ${[1, 2].filter(n => n <= sheet.sugar).map(n =>
      `<rect x="${2 - n * 27}" y="-${n * 7}" width="20" height="20" rx="2" stroke-width="3" stroke-dasharray="9 2 3 2" transform="rotate(${n === 1 ? 8 : -19})"/>`).join('')}
    </g>` : `<g fill="#605f7c" opacity=".27">
      ${[0,1,2].map(i => `<g transform="translate(${346 + i * 45} ${241 - i * 47}) rotate(16) scale(${i%2?-1:1} 1)">
        <ellipse rx="21" ry="12"/><circle cx="-16" cy="-20" r="6"/>
        <circle cx="-4" cy="-21" r="4.7"/><circle cx="6" cy="-19" r="4.1"/>
        <circle cx="14" cy="-15" r="3.3"/><circle cx="21" cy="-10" r="2.9"/>
      </g>`).join('')}
    </g>`
  return `<g stroke="#6487ad" stroke-width="1.1" opacity=".36">
      ${[64,105,146,187,228,269].map(y => `<path d="M32 ${y}h456"/>`).join('')}
    </g>
    <path stroke="#c47450" stroke-width="1.6" opacity=".6" d="M66 6v289"/>
    <g transform="translate(520 0) scale(-1 1)" opacity=".125">${front(sheet)}</g>
    ${mark}
    <g transform="rotate(-3 248 140)" font-family="Georgia,serif" font-style="italic" font-size="34" fill="#234465">
      ${words.map((line, i) => `<text x="${88 + i * 32}" y="${words.length === 1 ? 139 : 99 + 44 * i}">${line}</text>`).join('')}
    </g>
    <g class="returnSignature" transform="rotate(-4 190 204)">
      ${stamp}
      <svg x="${stamp ? 143 : 112}" y="184" width="155" height="39" color="#254971">${carbonLabel(stamp ? pencil : sheet.line)}</svg>
    </g>`
}

export function replyCard(sheet, turned, bag) {
  const stamp = turned && claimStamp(bag?.claim?.mark, 107, 204, .7)
  const tea = sheet.place === 'out'
  const words = !tea ? [tr('Я на цыпочках.', 'Just me.'), tr('Спи.', 'Go back to sleep.')]
    : sheet.sugar === 2 ? [tr('Тебе по-прежнему два?', 'Still two sugars?')]
      : sheet.sugar === 1 ? [tr('Тебе один, да?', 'Just the one sugar?')]
        : sheet.sugar === 0 ? [tr('Всё так же без сахара?', 'Still no sugar?')]
          : [tr('Тебе налить?', 'Tea?')]
  const signature = stamp ? tr(' Мой штемпель с конверта.', ' My stamp from the envelope.') : tr(' Моя подпись.', ' My signature.')
  const desc = turned ? words.join(' ') + signature
    : tr(`Вагон ${sampleWagon}. Новостроек, 4. Моя пометка. `, `Wagon ${sampleWagon}. 4 Novostroyek. My mark. `) +
      (tea ? tr('Кресло отодвинуто.', 'The chair is out.') : tr('Колесо на проводе.', 'A castor on the wire.')) + ' 14.VI · 05:58 · 7–20'
  return `<svg viewBox="0 0 520 300" role="img" aria-label="${desc}" xmlns="http://www.w3.org/2000/svg">
    <path fill="#fff1c9" d="M4 5L487 4l29 32-2 259H6Z"/>
    <path fill="#e6cf98" d="M487 4v33l29-1Z"/>
    <path fill="none" stroke="#c5a374" d="M32 6v289M488 38v257"/>
    <path stroke="#755338" opacity=".42" stroke-linecap="round" stroke-width="9" stroke-dasharray=".1 26"
      d="M18 19v267M502 49v245"/>
    <path stroke="#b17749" opacity=".25" stroke-width="3" d="M265 5l-2 290"/>
    <path stroke="#fff" opacity=".65" stroke-width="3" d="M268 5l-2 290"/>
    ${turned ? back(sheet, words, stamp, bag?.pencil) : front(sheet)}
  </svg>`
}

export function openReply({ dialog, modal, bag, valid, sound, recorded, leave }) {
  let sheet = bag.roomPrint, turned = sheet.seen
  const title = tr('На спинке кресла', 'Clipped to the chair')
  dialog(`<h2>${title}</h2>
    <button data-turn-reply></button>
    <button data-fold-reply>${tr('Согнуть по линии к прессу', 'Fold back to the siding')}</button>
    <span role="status"></span>`, 'roomCard')
  modal.setAttribute('aria-label', title)
  const flip = modal.querySelector('[data-turn-reply]'), fold = modal.querySelector('[data-fold-reply]')
  const status = modal.querySelector('[role=status]')
  function show() {
    const label = tr('Перевернуть', 'Turn over')
    flip.innerHTML = replyCard(sheet, turned, bag) + `<span>↻ ${label}</span>`
    fold.hidden = !turned
    status.textContent = ''
    sound('rustle')
  }
  function current() {
    return modal.open && modal.contains(flip) && sheet === bag.roomPrint && valid()
  }
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !current()) return
    if (!['KeyR', 'KeyF', 'ArrowLeft', 'ArrowRight'].includes(e.code)) return
    e.preventDefault()
    e.stopPropagation()
    if (e.repeat) return
    if (e.code === 'KeyR') modal.close()
    else flip.click()
  }
  flip.onkeydown = fold.onkeydown = key
  flip.setAttribute('aria-keyshortcuts', 'F ArrowLeft ArrowRight')
  flip.onclick = () => {
    if (!current()) return
    if (!turned && !sheet.seen) {
      if (!bag.openRoom(sheet)) {
        status.textContent = tr('Нет места для записи. Попробуй ещё раз.', 'Couldn’t save the reply. Try again.')
        return
      }
      sheet = bag.roomPrint
      recorded()
    }
    turned = !turned
    show()
    flip.focus({ preventScroll: true })
  }
  fold.onclick = () => {
    if (!current() || !turned) return
    const error = leave()
    if (error) status.textContent = error
  }
  show()
  flip.focus({ preventScroll: true })
}
