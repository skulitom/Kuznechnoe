import { tr } from './language.js'

const wine = '#9e3029', blue = '#294e61', gold = '#b87c28'
function hem(y) {
  return `<g transform="translate(12 ${y})" stroke="${wine}">
    <path d="M0 -6h264M0 6h264" stroke-dasharray="2 2"/>
    ${Array.from({ length: 22 }, (_, i) => `<path transform="translate(${i * 12} 0)" d="M0 0l6 -4 6 4 -6 4zM4 0h4" stroke="${i % 2 ? wine : blue}"/>`).join('')}
  </g>`
}
const glass = `<path d="M-9 0h18l-2 19h-14zM-7 6h14M-7 15h14M-6 10l3 2 3 -2 3 2 3 -2"/>
  <path d="M-4 -4l-2 -4 4 -4 -2 -5M3 -4l-2 -4 4 -4 -2 -5" stroke="${gold}"/>`
const pane = `<path d="M-23 4v-38h46V4zM0 -34V4M-23 -22h46M-28 5h56" stroke="${blue}"/>
  <path d="M-23 -33l11 9 -10 11 9 16M23 -33l-11 9 10 11 -9 16" stroke="${wine}"/>`

function embroidery({ tea, mark, inside }, reverse) {
  const second = tea ? `<g transform="translate(183 65)">${glass}</g>` : ''
  const pattern = mark || inside ? `<g transform="translate(23 44)">
    <path d="M0 0h16v8h11v8h12v8h13v8h12M0 9h9v8h11v8h12v8h12v8h20" stroke="${blue}"/>
    <path d="M0 46h27l7 5h23M18 0l8 -7h25l6 7 -6 7H27z" stroke="${gold}"/>
    <text x="38" y="3.5" fill="${wine}" stroke="none" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">7–20</text>
  </g>` : ''
  const reflection = inside && reverse ? `<g transform="translate(236 69) rotate(180) scale(.78)">${pane}
    <path d="M-14 12h28M-9 12v8M9 12v8M-8 6h4v4h-4zM4 6h4v4H4z" stroke="${wine}"/></g>`
    : `<path d="M213 89v-25l9 -10 -9 -9 -9 9 9 10M213 76l14 -12M213 81l-12 -9M245 89v-39l9 -10 -9 -9 -9 9 9 10M245 73l-14 -12M245 63l11 -8" stroke="${gold}"/>`
  return `<svg viewBox="0 0 288 120" aria-hidden="true" fill="none" stroke-width="1.7" stroke-linejoin="round">
    ${hem(13)}${hem(107)}
    <g transform="${reverse ? 'translate(288 0) scale(-1 1)' : ''}" stroke="${wine}" ${reverse ? 'stroke-dasharray="4 1"' : ''}>
      <g transform="translate(144 62)">${pane}</g>
      <path d="M86 85h116M94 88h100M104 88v9M184 88v9"/>
      <g transform="translate(105 65)">${glass}</g>${second}${reflection}
      ${reverse ? '<path d="M26 87L94 85 106 65 122 28 142 87 165 28 200 84 247 89" stroke-width="1"/><path d="M20 80l10 10 -10 0 10 -10zM240 80l10 10 -10 0 10 -10z" stroke-dasharray="none" stroke-width="2.5"/>' : ''}
    </g>
    ${reverse ? '' : pattern}
  </svg>`
}

function words(c, reverse, spare) {
  if (reverse) {
    if (c.inside) return tr('Видишь нашу кухню на изнанке? Я тебе и на карте дорожку домой подшила. Прямо к подъезду.',
      'See our kitchen on the back? I stitched a way home into your map, too. Right to the front steps.')
    if (c.days && !c.mark) return tr('За все эти вторники мне ещё среду должны.', 'They still owe me a Wednesday for all these Tuesdays.')
    if (c.mark) return tr('У карьера есть будка с такой же меткой. Там я первый раз увидела изнанку.',
      'There’s a little box by the quarry with that same mark. That’s where I first saw the other side.')
    return tr('Бабушка завязывает узелок на память. На изнанке уже два.', 'Grandma ties a knot to remember. There are already two on the back.')
  }
  if (c.inside && c.tea && spare) return tr('Я на каждого по стакану налила. А тот, с краю, уже стоял, когда я встала.',
    'I poured one glass each. The one at the edge was there when I got up.')
  if (c.pocket) return tr('Второй карман выверни. Я тебе туда третий вшила. Нас так на Ровном учили.',
    'Turn your second pocket inside out. I sewed a third one in there. They taught us that at Rovnoye.')
  if (c.tea) return tr('Во дворе у синего кольца крюк лежит. Принеси, покажи. Там узелок мой.',
    'There’s a hook near the blue ring in the yard. Bring it here, let me see. That’s my knot.')
  if (c.mark || c.inside) return tr('Знаю я этот шов. Ставь чайник. Стакан себе налей, у меня свой.',
    'I know that stitch. Put the kettle on. Pour yourself a glass, I’ve got mine.')
  return tr('Поставь на кухне чайник, ладно? Принеси свой стакан. У меня ещё не остыл.',
    'Put the kettle on in the kitchen, dear. Bring your glass. Mine’s still warm.')
}

export function kerchiefCard(c, spare = false) {
  if (!c) return ''
  const side = back => `<div class="linen"${back ? ' hidden' : ''}>${embroidery(c, back)}<p>${words(c, back, spare)}</p></div>`
  return `<section class="item kerchief">
    <div class="selvage"><b>${tr('Бабушкин платок', 'Grandma’s handkerchief')}</b><small>${tr('ВТ', 'TUE')} × ${c.days + 1}</small></div>
    ${side(false)}${side(true)}
    <div class="itemActions"><button data-kerchief aria-pressed="false">${tr('Перевернуть', 'Turn over')}</button>
      ${c.pocket ? `<small>${tr('Место для бинта', 'Dressing capacity')} +1</small>` : ''}</div>
  </section>`
}

export function turnCloth(button) {
  const cloth = button.closest('.kerchief')
  const [face, back] = cloth.querySelectorAll('.linen')
  face.hidden = !face.hidden
  back.hidden = !face.hidden
  button.setAttribute('aria-pressed', String(face.hidden))
  cloth.scrollIntoView({ block: 'nearest' })
}
