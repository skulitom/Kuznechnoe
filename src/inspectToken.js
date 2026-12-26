import './inspectToken.css'
import { tr } from './language.js'

const tag = 'M14 61L62 10H160L209 61V187L165 232H56L14 187Z M111 32a11 11 0 1 0 .01 0'
const slot = 'M47 88h127v92l-22 22H69l-22-22Z'
const hammer = 'M-5 42L-4-27H-26L-20-44H17L35-34L12-27H5L4 42Z'
const ear = 'M-14 18C-34-2-17-32 6-27C27-23 31 1 13 12C2 19 10 28-6 27C-12 26-14 22-14 18ZM-12 2C-18-14 0-24 10-14Q22-5 6 4L0 14M-9 11C-13 6-6 3-8-1'

// Two sides of one solid tag. The cover slides up to the brass stop.
function brass(reverse) {
  const name = reverse ? 'inside' : 'outside'
  const sides = `<path fill="#4f2514" fill-rule="evenodd" d="${tag}" transform="translate(0 6)"/>
    <path fill="#975525" fill-rule="evenodd" d="${tag}" transform="translate(0 3)"/>
    <path fill="url(#brass-${name})" fill-rule="evenodd" stroke="#ffefb7" stroke-width="1.7" d="${tag}"/>
    <path d="M21 65L65 17H157L202 65V184L162 225H59L21 184Z" stroke="#6c3a1b" stroke-width="2.1" fill="none"/>
    <path d="M23 68L67 20H155L200 67V182L160 222H61L23 182Z" stroke="#ffe5ac" stroke-width="1.2" fill="none"/>
    <circle cx="111" cy="43" r="14" stroke="#764524" stroke-width="4" fill="none"/>
    <path d="M97 45A14 14 0 0 0 125 45" stroke="#fee2a0" stroke-width="2.5" fill="none"/>`
  const rivets = [41, 181].flatMap(x => [73, 178].map(y => `<g transform="translate(${x} ${y})">
    <circle cy="2" r="4" fill="#fff5c3"/><circle r="4" fill="#774122"/>
    <path d="M-2 2L2-2" stroke="#e7b169" stroke-width="1.7"/></g>`)).join('')
  const pins = [66, 153].flatMap(x => [105, 120, 135, 150, 165].map(y =>
    `<path fill="#f5d281" d="M${x} ${y}h5v6h-5z"/>`)).join('')
  const lid = `<path d="${slot}" stroke="#764121" stroke-width="2" fill="url(#brass-${name})"/>
    <g transform="translate(111 136) rotate(-17) scale(.95)">
      <path d="${ear}" fill="none" stroke="#80502a" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="-38" y="-12" width="10" height="26" rx="5" fill="#7b4321"/>
      <path d="M-52 0h12m-5-5 5 5-5 5" stroke="#7b4321" stroke-width="2" fill="none"/>
    </g>
    <path d="M84 184H138" stroke="#552617" stroke-width="12" stroke-linecap="round"/>
    <path class="tagCatch" d="M84 184H104" stroke="#c14e37" stroke-width="9" stroke-linecap="round"/>`
  const face = reverse ? `<path d="${slot}" fill="#352f27" stroke="#fff2ae" stroke-width="2"/>
    <rect x="58" y="97" width="105" height="80" rx="10" fill="#151f20"/>
    ${pins}
    <g class="tagContacts">
      <rect x="71" y="100" width="82" height="74" rx="9" fill="#355b51" stroke="#b4bc76" stroke-width="1.4"/>
      <path d="M72 110H85L96 120M72 153H86L97 142M152 111H135L126 120M152 164H141L125 148M72 130H95M152 130H119" fill="none" stroke="#abbb74" stroke-width="1.3"/>
      <rect x="93" y="113" width="36" height="47" rx="12" fill="#112829" stroke="#d6bf71" stroke-width="1.7"/>
      <path d="M109 144c0-6 6-8 6-14" stroke-width="2" stroke="#e8edb9" fill="none"/>
      <circle class="tagIndicator" cx="111" cy="137" r="4" fill="#b4ffe8"/>
    </g>
    <g class="tagLid">${lid}</g>` :
    `<g transform="translate(111 114)" fill="#734021" stroke="#ffdfa1" stroke-width="1.1">
      <path d="${hammer}" transform="rotate(46)"/><path d="${hammer}" transform="rotate(-46) scale(-1 1)"/>
    </g>
    <path d="M51 163H171M68 204H154" stroke="#854820" stroke-width="1.8"/>
    <text x="111" y="196" text-anchor="middle" font-family="monospace" font-size="35" letter-spacing="1" font-weight="bold" fill="#5b321e">7–20</text>`
  return `<svg class="tagSide ${name}" viewBox="0 0 222 244" aria-hidden="true">
    <defs><linearGradient id="brass-${name}" x2=".88" y2=".98">
      <stop stop-color="#845126"/><stop offset=".16" stop-color="#f5d277"/><stop offset=".36" stop-color="#ffc66c"/>
      <stop offset=".58" stop-color="#b57335"/><stop offset=".81" stop-color="#e7a14d"/><stop offset="1" stop-color="#865322"/>
    </linearGradient></defs>
    ${sides}${rivets}${face}
    <path d="M39 54l36-30M47 50l8-6M21 101l29-30M39 133l-6 6M196 146l-8 8M98 224l21-14M145 219l25-22" stroke="#ffedc8" stroke-opacity=".5" fill="none"/>
  </svg>`
}

function receipt() {
  return `<div class="tokenSlip" aria-hidden="true">
    <strong>${tr('РОВНОЕ', 'ROVNOYE')}</strong>
    <small>${tr('ГОРНОЕ УПРАВЛЕНИЕ', 'MINE OFFICE')}</small>
    <hr><span>${tr('НАРЯД НА СМЕНУ', 'SHIFT SLIP')}</span>
    <b>№ 7–20</b>
    <span>${tr('ДЕНЬ ВЫДАЧИ', 'DATE OF ISSUE')}</span>
    <em>${tr('ЗАВТРА', 'TOMORROW')}</em>
    <hr><i></i>
  </div>`
}

const profile = `<svg class="tagProfile" viewBox="0 0 380 320" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g stroke="#b4d7c7" stroke-width="2">
    <path fill="#244442" d="M48 317Q123 294 127 263L125 240Q84 192 83 127C82 59 127 17 201 20Q295 21 298 121L294 140L313 177Q316 185 296 187L298 198L293 204L295 212L288 218Q294 247 266 248L231 249L238 282L327 317"/>
    <path d="M85 164Q117 105 208 103Q262 102 297 86M93 192Q135 155 174 157M100 205Q139 180 174 178M246 246L221 236M236 281L232 314M285 147L267 147"/>
    <path d="${ear}" transform="translate(202 163) scale(1.4)"/>
    <path d="M125 262L152 284L232 314M81 302L123 313"/>
  </g>
  <g class="tagGraft">
    <rect x="142" y="142" width="21" height="47" rx="10" fill="#ebb364" stroke="#fbdf98" stroke-width="2"/>
    <path d="M150 152V179" stroke="#335c52" stroke-width="5"/>
    <circle cx="150" cy="163" r="3" fill="#83ffde"/>
  </g>
  <circle class="tagPulse" cx="152" cy="165" r="14" stroke="#85f4dc"/>
  <path class="tagCircuit" d="M151 163L131 130V106L159 78H190L206 62H238L260 84V104L282 126" stroke="#85f4dc" stroke-width="3"/>
</svg>`

const pages = {
  front: {
    title: ['Чужая смена', 'Somebody’s shift'],
    note: ['Принтер на столе выплюнул наряд на смену. Номер совпадает с жетоном. Дата выдачи — завтра.',
      'A shift slip just came out of the printer. Same number as the token. It’s dated tomorrow.'],
    action: ['Перевернуть жетон', 'Turn the token over'],
    button: 'turn-token',
  },
  reverse: {
    title: ['Тонкий шов', 'A hairline seam'],
    note: ['Вместо фамилии выгравировано ухо. Под ним крошечная красная защёлка. Латунь вокруг неё тёплая.',
      'Where a name should be, someone engraved an ear. The brass feels warm around a tiny red catch.'],
    action: ['Сдвинуть защёлку', 'Slide the catch'],
    button: 'open-seal',
  },
  open: {
    title: ['Вкладыш', 'The insert'],
    note: ['Внутри пластинка тоньше бумаги. При повороте головы она тихо щёлкает. На гравировке такая же пластинка за ухом.',
      'A wafer thinner than paper clicks softly when you turn your head. The engraving shows it tucked behind an ear.'],
    action: ['Закрепить за ухом', 'Attach behind ear'],
    button: 'install-chip',
  },
  fitting: {
    title: ['Приём сигнала', 'Acquiring signal'],
    note: ['Проверка слуха. Слышите этот текст?', 'Hearing test. Can you hear this sentence?'],
  },
  linked: {
    title: ['С возвращением', 'Welcome back'],
    note: ['Нейросвязь установлена. В полночь поле телепортации вернёт домой вас и всё, что на вас надето. Содержимое сумки едет за свой счёт.\n\nБлижайший считыватель смены подаёт сигнал из старого телевизора напротив дома.',
      'Neural link established. At midnight the teleport field takes you and your worn gear home. Your bag’s contents must arrange their own transport.\n\nA shift reader is transmitting from the old TV across from home.'],
    action: ['Принято', 'Acknowledge'],
    button: 'token-finish',
  },
}

export function inspectToken(root, installed, reduced = false) {
  if (root.querySelector('[data-token-scene]')) return
  const calm = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
  const scene = document.createElement('dialog')
  scene.setAttribute('aria-labelledby', 'tokenTitle')
  scene.setAttribute('aria-describedby', 'tokenNote')
  scene.classList.toggle('still', calm)
  scene.innerHTML = `<div class="tokenDesk" aria-hidden="true">
      ${receipt()}
      <div class="tokenDisc">${brass(false)}${brass(true)}</div>
      ${profile}
    </div>
    <section class="tokenReading">
      <header>${tr('РОВНОЕ', 'ROVNOYE')} <span>7–20</span></header>
      <div aria-live="polite" aria-atomic="true"><h2 id="tokenTitle"></h2><p id="tokenNote"></p></div>
      <div class="tokenActions"><button class="tokenNext"></button>
        <button data-stow-token>${tr('Убрать', 'Put away')}</button></div>
    </section>`
  const next = scene.querySelector('.tokenNext')
  const stow = scene.querySelector('[data-stow-token]')
  let timer, ready
  function show(state) {
    const page = pages[state]
    scene.dataset.tokenScene = state
    scene.querySelector('h2').textContent = tr(...page.title)
    scene.querySelector('p').textContent = tr(...page.note)
    stow.hidden = state === 'fitting' || state === 'linked'
    next.hidden = !page.action
    if (ready) next.removeAttribute('data-' + ready)
    ready = page.button
    if (ready) {
      next.setAttribute('data-' + ready, '')
      next.textContent = tr(...page.action)
      next.disabled = state === 'reverse' || state === 'open'
      if (next.disabled) {
        scene.focus({ preventScroll: true })
        timer = setTimeout(() => {
          next.disabled = false
          if (document.activeElement === scene) next.focus({ preventScroll: true })
        }, calm ? 260 : 560)
      }
    }
    if (state === 'fitting') timer = setTimeout(() => {
      if (!scene.open) return
      show('linked')
      next.focus()
    }, calm ? 0 : 2550)
  }
  function leave(commit) {
    clearTimeout(timer)
    scene.close()
    scene.remove()
    if (commit) installed()
    else root.querySelector('[data-inspect-token]')?.focus({ preventScroll: true })
  }
  scene.onclick = event => {
    event.stopPropagation()
    if (event.target === stow) return leave(false)
    if (next.hidden || next.disabled) return
    // Examining the object directly is safe. Attaching it always takes
    // the explicit choice below the description.
    const handling = ready === 'turn-token' || ready === 'open-seal'
    if (event.target !== next && !(handling && event.target.closest('.tokenDisc'))) return
    if (ready === 'turn-token') show('reverse')
    else if (ready === 'open-seal') show('open')
    else if (ready === 'install-chip') show('fitting')
    else if (ready === 'token-finish') leave(true)
  }
  scene.oncancel = e => {
    e.preventDefault()
    if (!stow.hidden) leave(false)
    else if (ready === 'token-finish') leave(true)
  }
  scene.onkeydown = e => {
    e.stopPropagation()
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
  }
  scene.onpointerdown = scene.onpointerup = e => e.stopPropagation()
  show('front')
  root.append(scene)
  scene.showModal()
}
