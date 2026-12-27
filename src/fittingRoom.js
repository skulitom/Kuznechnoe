import { ArrowLeft, Check, LockKeyhole, Rotate3D, Wallet } from 'lucide'
import { inClothes } from './clothesPlan.js'
import { equipmentPortrait, garmentArt } from './equipmentPortrait.js'
import { story } from './gameMode.js'
import { bottomIds, garments, topIds } from './garments.js'
import { tr } from './language.js'
import { money } from './money.js'
import { helmets } from './powerHousePlan.js'
import { previewWalker } from './previewWalker.js'
import { resistanceNote } from './resistance.js'
import { canChangeShoes } from './shoes.js'

const originals = {
  top: { slot: 'top', name: ['Своя куртка', 'Original jacket'], art: 'coat' },
  bottom: { slot: 'bottom', name: ['Свои брюки', 'Original trousers'], art: 'legs' },
}

// The shop opens on the hanger under the crosshair. The same wardrobe in
// the phone lets you change anywhere, but only the shop can sell a piece.
export function fittingRoom({ root, s, bag, slot, icon, reduced, garment, gearChanged, leave }) {
  let selected = garment ?? s.top ?? s.bottom ?? 'top'
  const shop = !!garment
  const label = id => tr(...(garments[id] ?? originals[id]).name)
  const heading = shop ? tr('Одежда +', 'Odezhda +') : tr('Гардероб', 'Wardrobe')
  const rail = (part, group, name) => `<fieldset><legend>${name}</legend><div class="rail">
    ${[part, ...group].map(id => `<button data-garment="${id}" aria-label="${label(id)}" title="${label(id)}">
      ${garmentArt(originals[id]?.art ?? id, slot())}
      <span class="stitch"></span></button>`).join('')}
  </div></fieldset>`
  root.innerHTML = `<div class="fittingHead">
      ${shop ? '' : `<button data-unfit aria-label="${tr('Назад', 'Back')}">${icon(ArrowLeft, 19)}</button>`}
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
  const pose = { hat: s.hat, helmet: s.helmet, shoes: s.shoes, padded: s.padded, pack: s.pack }
  const kit = Object.create(bag)
  kit.layer = id => id !== 'coat' && bag.layer(id)
  const mirror = previewWalker({ s: pose, bag: kit, slot, reduced, kind: 'fitting' })
  const figure = root.querySelector('.fittingFigure')
  const action = root.querySelector('[data-dress]')
  const note = root.querySelector('.fittingDetail p')
  const balance = root.querySelector('.balance b')
  const worn = part => bag[part] ?? part
  function show() {
    const item = garments[selected] ?? originals[selected], part = item.slot
    const owned = !!item.art || bag.ownsGarment(selected), on = worn(part) === selected
    const buy = !owned && shop && story()
    const short = buy && item.price > bag.roubles ? money(item.price - bag.roubles) : ''
    if (balance) balance.textContent = money(bag.roubles)
    for (const tile of root.querySelectorAll('[data-garment]')) {
      const id = tile.dataset.garment
      const equipped = worn('top') === id || worn('bottom') === id
      const locked = !originals[id] && !bag.ownsGarment(id)
      const price = locked && shop && story() ? money(garments[id].price) : ''
      tile.setAttribute('aria-label', price ? label(id) + ' · ' + price : label(id))
      tile.setAttribute('aria-pressed', id === selected)
      tile.classList.toggle('priced', !!price)
      tile.classList.toggle('equipped', equipped)
      tile.querySelector('span').innerHTML = equipped ? icon(Check, 12)
        : locked && !shop ? icon(LockKeyhole, 11) : price
    }
    pose.top = s.top
    pose.bottom = s.bottom
    pose[part] = item.art ? undefined : selected
    figure.innerHTML = equipmentPortrait({ s: pose, bag: kit, slot: slot(), helmet: helmets[s.helmet - 1], gear: bag.wornTools() })
    mirror.mount(figure.firstElementChild)
    root.querySelector('.fittingDetail h3').textContent = label(selected)
    root.querySelector('.fittingDetail strong').textContent = story() && !item.art ? tr(...resistanceNote(selected)) : ''
    const available = canChangeShoes(s)
    note.textContent = !owned && !shop ? tr('Магазин «Одежда +» на Юбилейной, 3.', 'Visit Odezhda + at 3 Yubileynaya.')
      : !available ? tr('Переоденься, стоя на земле.', 'Stand on the ground to change clothes.')
      : short ? tr(`Не хватает ${short}. Ищи купюры или сдавай пустую тару.`,
        `You need ${short} more. Find banknotes or recycle empties.`)
      : s.canvas && part === 'top' ? tr('Верх виден без брезентовой куртки. Сними её в инвентаре.', 'Your canvas jacket covers this top. Take it off in Inventory.')
      : buy ? tr('Покупка останется в гардеробе и завтра.', 'Yours to keep, even after midnight.')
      : on ? tr('Выбери другую вещь, чтобы примерить её.', 'Select another piece to try it on.')
      : tr('Можно вернуться к прежней одежде в гардеробе.', 'You can change back in your wardrobe.')
    action.disabled = on || !available || !!short || !owned && !shop
    action.textContent = on ? tr('Надето', 'Wearing') : !owned && !shop ? tr('В магазине', 'In store') + (story() ? ' · ' + money(item.price) : '')
      : buy ? tr('Купить и надеть', 'Buy & wear') + ' · ' + money(item.price)
      : tr('Надеть', 'Wear')
  }

  root.querySelector('[data-unfit]')?.addEventListener('click', leave)
  for (const tile of root.querySelectorAll('[data-garment]')) {
    tile.onclick = () => {
      selected = tile.dataset.garment
      show()
    }
  }
  action.onclick = () => {
    const item = garments[selected] ?? originals[selected]
    const purchase = !item.art && !bag.ownsGarment(selected)
    if (!canChangeShoes(s) || purchase && (!shop || !inClothes(s.x, s.z))) return
    const ok = purchase ? bag.buyGarment(selected) : bag.wearGarment(item.slot, item.art ? null : selected)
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
  return { dispose: mirror.dispose, leave }
}
