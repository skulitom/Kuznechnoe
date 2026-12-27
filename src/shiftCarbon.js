import { tr } from './language.js'
import { completeSet, imprintDigits, punchOrder } from './imprintPlan.js'
import { money } from './money.js'
import { stampPrice } from './pocket.js'

const symbols = {
  watch: '<circle cx="16" cy="16" r="12"/><path d="M16 5v2m0 18v2M5 16h2m18 0h2M16 10v6l5 3"/>',
  karta: '<path d="M2 10Q7 2 16 6t14 2M2 14l4-3m21 11 3-4M2 25q6-3 11 1t17-1M10 23l4-11 9-3-4 11Z"/><path d="m10 23 6-7 7-7-4 11Z" fill="currentColor"/>',
  pogoda: '<path d="M9 18H7a5 5 0 0 1 0-10 8 8 0 0 1 15 0 5.1 5.1 0 1 1 2 10h-2"/><path d="m15 12-4 9h4l-2 8 8-12h-4l2-5Z" fill="currentColor"/>',
}
const names = {
  watch: ['Часы', 'Clock'], karta: ['Стрелка на карте', 'Map needle'], pogoda: ['Гроза', 'Storm'],
}
function glyph(id) {
  return `<svg role="img" aria-label="${tr(...names[id])}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${symbols[id]}</svg>`
}

// The same three holes on the paper and the rubbing, offset for each die.
function holes(id) {
  const pins = { karta: [5, 13, 37], pogoda: [5, 29, 37], watch: [13, 21, 29] }
  return `<svg class="pinHoles" aria-hidden="true" viewBox="0 0 42 6" fill="currentColor">${pins[id]
    .map(x => `<circle cx="${x}" cy="3" r="1.8"/>`).join('')}</svg>`
}

function stamps(bag, position) {
  const aligned = position !== undefined
  return `<div class="rubbings">${punchOrder.map((id, i) => {
    if (!bag.tracings?.includes(id)) return aligned ? '<span aria-hidden="true"></span>' : ''
    const d = imprintDigits.get(id), mark = glyph(id) + '<b>' + d + '</b>'
    if (!aligned) return '<span>' + mark + '</span>'
    if (position < 0) return '<span>' + holes(id) + mark + '</span>'
    const label = tr('Пробить', 'Punch') + ' · ' + tr(...names[id]) + ' · ' + d
    return `<button data-punch="${d}" aria-label="${label}" aria-describedby="punchFeed" ${position === i ? 'aria-current="step"' : ''}>${holes(id)}${mark}</button>`
  }).join('')}</div>`
}

export function reverseTab(bag) {
  if (bag.weighbill !== 3) return ''
  const label = bag.counterfoil ? tr('Открыть корешок', 'Read counterfoil') : tr('На обороте', 'On the reverse')
  return `<button class="carbonTab" data-carbon-roll>${label}<span>${punchOrder.map(glyph).join('')}</span></button>`
}

const hint = () => tr('На копирке вмятины от табличек. Осмотреть предмет в инвентаре · R',
  'The plates left dents in the carbon paper. Inspect an item in Inventory · R')

export function carbonNote(bag) {
  if (!bag.tracingCount && bag.weighbill !== 3) return ''
  const order = bag.weighbill === 3
  const heading = bag.counterfoil ? tr('Корешок · Подъём № 7', 'Counterfoil · Lift 7') : tr('Оттиски · 7–20', 'Rubbings · 7–20')
  const text = bag.counterfoil ? tr('Клеть не двигалась. Из карьера подняли весь посёлок. За лишнего пассажира вернули ',
    'The cage never moved. The whole village came up out of the pit. Excess fare refunded · ') + money(stampPrice)
    : !order ? tr('Под скрещёнными молотками выбито «7–20».', 'Under the crossed hammers, a tiny “7–20”.')
    : completeSet(bag.tracings) ? tr('Оттиски подходят к накладной. Корешок остался в принтере у дивана.',
      'The rubbings fit the waybill. Its counterfoil is still in the printer by the sofa bed.') : hint()
  return `<section class="carbonNote"><b>${heading}</b>
    ${order && !bag.counterfoil ? '<span class="carbonOrder">' + punchOrder.map(glyph).join('') + '</span>' : ''}
    ${stamps(bag)}<small>${text}</small></section>`
}

function counterfoil() {
  return `<div class="scaleLog endRoll" data-impression>
    <div>${tr('Клеть № 7', 'Cage 7')}<b>23:59:59</b></div>
    <div>${tr('Ход клети', 'Cage travel')}<b>0.00 ${tr('м', 'm')}</b></div>
    <div>${tr('Поднято', 'Load raised')}<b>${tr('Кузнечное', 'Kuznechnoe')}</b></div>
    <div>${tr('Ход поверхности', 'Surface travel')}<b>↑ 40.05 ${tr('м', 'm')}</b></div>
    <div>${tr('Прибытие', 'Arrival')}<b>06:00:00</b></div>
    <div>${tr('Возврат проезда', 'Fare refunded')}<b>+${money(stampPrice)}</b></div></div>
    <p>${tr('Карандашом на полях, в две руки.', 'Two hands have written in the margin.')}</p>
    <blockquote>${tr('«А если завтра не поднимать?»', '“What if we leave it down tomorrow?”')}<br>
    ${tr('«Пробовали. Сверху стучат».', '“Tried it. They knock from above.”')}</blockquote>`
}

export function reversePage(bag, digits = '', rejected) {
  const all = completeSet(bag.tracings)
  const feed = all ? digits.length : -1
  const current = punchOrder[feed]
  const status = rejected ? tr('Отверстия не совпали. Принтер пожертвовал ещё одним бланком.',
    'The holes didn’t line up. The printer has donated another form.') : ''
  const press = `<div class="punchCard">
    <div class="punchGuide">${punchOrder.map((id, i) => {
      const ink = digits[i] ? digits[i] === imprintDigits.get(id) ? 'inked' : 'smudged' : ''
      return `<span class="${i === feed ? 'feeding' : ink}">${glyph(id)}<b>${digits[i] || ''}</b>${holes(id)}</span>`
    }).join('')}</div>
    ${stamps(bag, feed)}
    ${all ? '' : '<small>' + hint() + '</small>'}
    <div class="punchStatus" id="punchFeed" aria-live="polite">${status}${current ? ` <span>${tr('Под прессом', 'Under the punch')} · ${tr(...names[current])}</span>` : ''}</div>
    </div>`
  return `<section data-works="printer"><div class="pitPlate">7–20 · ${tr('ЭКЗ. 2', 'COPY 2')}</div>
    <h2>${tr('Корешок накладной', 'Waybill counterfoil')}</h2>
    ${bag.counterfoil ? counterfoil() : press}
    <p role="status" hidden></p>
    <div class="carbonActions"><button data-face>${tr('На лицевую', 'Turn over')}</button>
    <button data-leave>${tr('Закрыть', 'Close')}</button></div></section>`
}
