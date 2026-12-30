import { Check, Rotate3D, Wallet } from 'lucide'
import { inClothes } from './clothesPlan.js'
import { equipmentPortrait, garmentArt } from './equipmentPortrait.js'
import { story } from './gameMode.js'
import { allGarments, bottomIds, garments, jacketIds, originals, summerTee, topIds } from './garments.js'
import { tr } from './language.js'
import { roomToDress } from './lostPlan.js'
import { money } from './money.js'
import { helmets } from './powerHousePlan.js'
import { previewWalker } from './previewWalker.js'
import { resistanceNote } from './resistance.js'
import { canChangeShoes } from './shoes.js'

export function fittingRoom({ root, s, bag, slot, icon, reduced, garment, gearChanged }) {
  let selected = garment
  const garmentFor = id => allGarments[id] ?? originals[id]
  const label = id => tr(...garmentFor(id).name)
  const personal = part => {
    const pieces = bag.ownsGarment(originals[part].id) ? [part] : []
    if (part === 'top') pieces.push(...[...jacketIds, summerTee.id].filter(id => bag.ownsGarment(id)))
    return pieces
  }
  const heading = tr('Одежда +', 'Odezhda +')
  const rail = (part, group, name) => `<fieldset><legend>${name}</legend><div class="rail">
    ${[...personal(part), ...group].map(id => `<button data-garment="${id}" aria-label="${label(id)}" title="${label(id)}">
      ${garmentArt(originals[id]?.art ?? id, slot())}
      <span class="stitch"></span></button>`).join('')}
  </div></fieldset>`
  root.innerHTML = `<div class="fittingHead">
      <h2>${heading}</h2>
      ${story() ? `<span class="balance">${icon(Wallet, 16)} <b></b></span>` : ''}
    </div>
    <div class="fittingBody">
      <section class="fittingMirror">
        <div class="fittingFigure"></div>
        <small>${icon(Rotate3D, 15)}${tr('Потяни, чтобы повернуть', 'Drag to rotate')}</small>
      </section>
      <div class="fittingChoices">
        ${rail('top', topIds, tr('Верх', 'Tops'))}
        ${rail('bottom', bottomIds, tr('Брюки', 'Trousers'))}
        <div class="fittingDetail" aria-live="polite">
          <div><h3></h3><strong></strong></div>
          <p></p>
        </div>
        <button data-dress></button>
      </div>
    </div>`

  // Never change the real walker, the wallet or a friend's view while
  // browsing. Show the fabric underneath protective canvas in the mirror.
  const pose = { hat: s.hat, helmet: s.helmet, shoes: s.shoes, padded: s.padded, pack: s.pack,
    bareHands: s.bareHands, socks: s.socks }
  const kit = Object.create(bag)
  kit.layer = id => id !== 'coat' && bag.layer(id)
  const mirror = previewWalker({ s: pose, bag: kit, slot, reduced, kind: 'fitting' })
  const figure = root.querySelector('.fittingFigure')
  const action = root.querySelector('[data-dress]')
  const note = root.querySelector('.fittingDetail p')
  const balance = root.querySelector('.balance b')
  const worn = part => bag[part] ?? part
  function show() {
    const item = garmentFor(selected), part = item.slot
    const owned = !!originals[selected] || bag.ownsGarment(selected), on = worn(part) === selected
    const buy = !owned && story()
    const short = buy && item.price > bag.roubles ? money(item.price - bag.roubles) : ''
    if (balance) balance.textContent = money(bag.roubles)
    for (const tile of root.querySelectorAll('[data-garment]')) {
      const id = tile.dataset.garment
      const equipped = worn('top') === id || worn('bottom') === id
      const locked = !originals[id] && !bag.ownsGarment(id)
      const price = locked && story() ? money(garments[id].price) : ''
      tile.setAttribute('aria-label', price ? label(id) + ' · ' + price : label(id))
      tile.setAttribute('aria-pressed', id === selected)
      tile.classList.toggle('priced', !!price)
      tile.classList.toggle('equipped', equipped)
      tile.querySelector('span').innerHTML = equipped ? icon(Check, 12) : price
    }
    pose.top = s.top
    pose.bottom = s.bottom
    pose[part] = originals[selected] ? undefined : selected
    figure.innerHTML = equipmentPortrait({ s: pose, bag: kit, slot: slot(), helmet: helmets[s.helmet - 1], gear: bag.wornTools() })
    mirror.mount(figure.firstElementChild)
    root.querySelector('.fittingDetail h3').textContent = label(selected)
    root.querySelector('.fittingDetail strong').textContent = story() && garments[selected] ? tr(...resistanceNote(selected)) : ''
    const available = canChangeShoes(s)
    const room = roomToDress(s, bag, part, item.id ?? selected)
    note.textContent = !available ? tr('Переоденься, стоя на земле.', 'Stand on the ground to change clothes.')
      : short ? tr(`Не хватает ${short}.`, `You need ${short} more.`) +
        (bag.knows('bin') ? tr(' За пустую тару в баках платят.', ' The bins pay for empties.') :
          bag.craftGrade('ledger') === 2 ? tr(' У станции принимают тару.', ' The station grocery takes empties.') : '')
      : !room ? tr('Освободи место в карманах для снятой вещи.', 'Free a pocket for the clothes you’re taking off.')
      : s.canvas && part === 'top' ? tr('Верх виден без брезентовой куртки. Сними её в инвентаре.', 'Your canvas jacket covers this top. Take it off in Inventory.')
      : buy ? tr('Покупка останется у тебя и на следующий день.', 'Yours to keep, tomorrow as well.')
      : on ? tr('Выбери другую вещь, чтобы примерить её.', 'Select another piece to try it on.')
      : tr('Переодеться можно в инвентаре.', 'You can change clothes in Inventory.')
    action.disabled = on || !available || !room || !!short
    action.textContent = on ? tr('Надето', 'Wearing')
      : buy ? tr('Купить и надеть', 'Buy & wear') + ' · ' + money(item.price)
      : tr('Надеть', 'Wear')
  }

  for (const tile of root.querySelectorAll('[data-garment]')) {
    tile.onclick = () => {
      selected = tile.dataset.garment
      show()
    }
  }
  action.onclick = () => {
    const item = garmentFor(selected)
    const purchase = !item.art && !bag.ownsGarment(selected)
    if (!canChangeShoes(s) || purchase && !inClothes(s.x, s.z)) return
    if (!roomToDress(s, bag, item.slot, item.id ?? selected)) return show()
    const ok = purchase ? bag.buyGarment(selected) : bag.wearGarment(item.slot, item.id ?? selected)
    show()
    if (!ok) {
      note.textContent = tr('Покупку не удалось сохранить. Деньги остались у тебя.', 'Could not save the purchase. No money was taken.')
      return
    }
    gearChanged?.(purchase && story() ? 'coins' : 'rip')
    root.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  }
  show()
  root.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
  return { dispose: mirror.dispose }
}
