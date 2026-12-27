import { Fish, Moon, TreePine } from 'lucide'
import { binKey, channels, marks } from './claimPlan.js'
import { tr } from './language.js'

const icons = [Moon, TreePine, Fish]
const names = [['Месяц', 'Moon'], ['Ёлка', 'Pine'], ['Рыба', 'Fish']]
const symbol = (icon, mark) => icon(icons[marks.indexOf(mark)], 25)
const label = mark => tr(...names[marks.indexOf(mark)])
const file = () => `<button data-fold>${tr('Сложить', 'Fold away')}</button>`
const set = `<svg width="54" height="51" viewBox="0 0 54 51" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
  <path d="M12 45v4m30-4v4M9 1l16 13L39 4M3 14h48v30H3z"/>
  <rect x="7" y="18" width="32" height="21" rx="5"/>
  <path d="M43 32h5m-5 3h5m-5 3h5M12 25l4-3"/><circle cx="45" cy="22" r="3"/>
</svg>`

export function claimLabel(kind) {
  if (kind === 'slip') return tr('Прочитать квитанцию', 'Read the slip')
  if (kind === 'claim') return tr('Заглянуть под крышку', 'Look under the lid')
  return tr('Настроить телевизор', 'Tune the TV')
}

function copy(icon) {
  return `<div class="claimKey">${set}${marks.map((mark, i) =>
    `<span aria-label="${label(mark)}">${symbol(icon, mark)}<b>${channels[i]}</b></span>`).join('')}</div>`
}

export function firstLead(bag) {
  const { stage, mark } = bag.claim
  if (stage === 'slip') return {
    text: ['Карандаш под крышкой?', 'A pencil under the lid?'],
    detail: ['Квитанция за вывоз мусора. Кто-то приписал про карандаш под крышкой бака во дворе.',
      'Someone scribbled on the rubbish collection slip about a pencil under a bin lid in the yard.'],
  }
  if (stage === 'posted') return {
    text: ['Проверить другой бак', 'Try another lid'],
    detail: ['На конверте мой рисунок. На клапане написано «Второй экземпляр в любом другом баке».',
      'I drew on the envelope. The flap said “Duplicate at any other bin.”'],
  }
  if (stage === 'copy') return {
    text: ['Поймать сигнал', 'Find the signal'],
    detail: [`На копии — телевизор у баков напротив дома. Мой рисунок — ${names[marks.indexOf(mark)][0].toLowerCase()}.`,
      `The copy shows the TV by the bins across from home. I drew a ${names[marks.indexOf(mark)][1].toLowerCase()}.`],
  }
  if (stage === 'sent') return {
    text: ['Проверить стол дома', 'Check the desk at home'],
    detail: ['На экране был мой стол у дивана. Рядом с принтером что-то блеснуло.',
      'The screen showed my desk by the sofa bed. Something glinted beside the printer.'],
  }
}

export function claimNote(bag, icon) {
  if (bag.hasToken || bag.claimStage !== 'copy') return ''
  return `<section class="daySaves"><h3>${tr('Копирка', 'Carbon copy')} · ${label(bag.claim.mark)}</h3>${copy(icon)}</section>`
}

export function openClaim({ kind, what, bag, icon, modal, dialog, sound, valid, empties, tidy }) {
  if (!valid()) return
  const source = kind === 'claim' && binKey(what)
  if (kind === 'slip' && !bag.claimStage) bag.fileClaim('read')
  sound('rustle')
  dialog('<section class="claimDesk"></section>', 'collection')
  const root = modal.querySelector('.claimDesk')
  modal.setAttribute('aria-label', claimLabel(kind))
  function sheet(title, paper, note, actions = file()) {
    root.innerHTML = `<h2>${title}</h2>
      <div class="claimPaper"><small>КУЗНЕЧНОЕ &nbsp; · &nbsp; № 7–20</small>${paper}</div>
      <p role="status">${note}</p>
      <div class="claimActions">${actions}</div>
      ${source && empties ? `<button data-empty>${tr('Выбросить пустое', 'Bin the empties')} ×${empties}</button>` : ''}`
    root.querySelector('button').focus({ preventScroll: true })
  }
  function display() {
    const { stage, mark } = bag.claim
    if (kind === 'slip') return sheet(tr('Без подписи', 'Unsigned'),
      `<b>${tr('ВЫВОЗ МУСОРА', 'RUBBISH COLLECTION')}</b>
      <span>05:59 &nbsp; ${tr('Принято', 'Received')}</span><span>06:01 &nbsp; ${tr('Отправлено', 'Posted')}</span>`,
      tr('На полях моим почерком «Карандаш оставил под крышкой бака. Во дворе».',
        'A note in my handwriting. “Left the pencil under the bin lid. In the yard.”'))
    if (kind === 'tune') {
      const choices = channels.map(n => `<button data-channel="${n}">${n}</button>`).join('')
      return sheet(tr('Телевизор без шнура', 'A TV with no cord'), copy(icon),
        tr('Карандаш застрял в ручке настройки. На экране контур моего рисунка.',
          'A pencil is stuck in the tuning knob. The outline of my drawing is on the screen.') +
          ' · ' + label(mark), choices)
    }
    if (!mark) return sheet(tr('Карандаш на бечёвке', 'A pencil on a string'),
      `<b>${tr('НАРИСУЙТЕ ЗНАК', 'MAKE YOUR MARK')}</b><span>${tr('Второй экземпляр в любом другом баке', 'Duplicate at any other bin')}</span>`,
      tr('Под крышкой чистый конверт. Чем его пометить, прежде чем бросить внутрь?',
        'A blank envelope under the lid. What shall I draw before I drop it in?'),
      marks.map(m => `<button data-mark="${m}">${symbol(icon, m)}${label(m)}</button>`).join(''))
    const stamp = `<b>${symbol(icon, mark)}${label(mark)}</b>`
    if (stage === 'posted' && source === bag.claim.source)
      return sheet(tr('Глухой стук', 'A hollow knock'), stamp,
        tr('Конверт упал. Из-под другой крышки кто-то постучал в ответ.',
          'The envelope lands. Something knocks back from under another lid.'))
    if (stage === 'posted') bag.fileClaim('copy', source)
    sheet(tr('Второй экземпляр', 'Duplicate'), stamp + copy(icon),
      tr('Даже след от сломанного грифеля на месте. На обороте нарисован старый телевизор у баков напротив дома.',
        'Even the smudge where the pencil snapped. On the back, the old TV by the bins across from home.'))
  }
  display()
  root.onclick = event => {
    const b = event.target.closest('button')
    if (!b || !root.contains(b)) return
    if (b.hasAttribute('data-fold') || !valid()) return modal.close()
    if (b.hasAttribute('data-empty')) {
      modal.close()
      return tidy()
    }
    if (b.dataset.mark && bag.fileClaim(b.dataset.mark, source)) {
      sound('clunk')
      display()
    } else if (b.dataset.channel) {
      if (!bag.fileClaim('tune', Number(b.dataset.channel))) {
        sound('clink')
        root.querySelector('[role=status]').textContent = tr('Помехи. Мой рисунок', 'Static. My drawing') + ' · ' + label(bag.claim.mark)
        return
      }
      sound('clunk')
      sheet(tr('В прямом эфире', 'Live broadcast'),
        `<b>${set} ${tr('ДОСТАВЛЕНО', 'DELIVERED')}</b><span>${tr('Следующий сеанс — с жетоном', 'Next transmission requires a token')}</span>`,
        tr('На экране мой стол у дивана. Рядом с принтером что-то блеснуло. В отражении я всё ещё сплю.',
          'My desk by the sofa bed. Something glints beside the printer. In the reflection I’m still asleep.'))
    }
  }
}
