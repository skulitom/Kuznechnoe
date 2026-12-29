import { tr } from './language.js'
import { money } from './money.js'
import { ArrowRight, Coins, Gift } from 'lucide'
import { markerColor } from './partyPlayers.js'
import { itemPicture } from './craftMaterials.js'
import { titleOf } from './items.js'

export function giveMenu(k, icon = () => '') {
  const cash = k === 'roubles'
  const title = cash ? tr('Передать деньги', 'Give roubles') : tr('Передать · ', 'Give · ') + titleOf(k)
  return `<form data-handoff autocomplete="off" tabindex="-1">
    <h3><span class="givePath" aria-hidden="true">
      ${cash ? icon(Coins, 26) : itemPicture(k) || icon(Gift, 25)}${icon(ArrowRight, 15)}<b data-destination>?</b>
    </span>${title}</h3>
    <label>${tr('Кому', 'To')}<span data-nearby></span><select name="recipient" required></select></label>
    ${cash ? `<label>${tr('Сумма', 'Amount')}<span data-balance></span>
      <input name="amount" inputmode="numeric" maxlength="16" placeholder="₽" required pattern="[0-9]+"></label>
      <div class="giveAmounts">${[50, 100, 500, 1000].map(n => `<button type="button" data-amount="${n}">${money(n)}</button>`).join('')}</div>` : ''}
    <p role="status"></p>
    <button type="submit" class="take" disabled>${tr('Передать', 'Give')}</button>
  </form>`
}

const same = (a, b) => a && a.slot === b.slot && a.visit === b.visit

// Keep the list still as walkers pass each other. A slot can be reused by
// somebody else, so remember the actual visit even while out of reach.
export function giftChoices(previous, nearby, selected) {
  const staying = previous.map(p => nearby.find(f => same(p, f))).filter(Boolean)
  const friends = staying.concat(nearby.filter(p => !staying.includes(p)))
  return { friends, friend: friends.find(f => same(selected, f)) }
}

function label(friend, friends) {
  const { slot, name, distance } = friend
  const other = friends.some(f => f.slot !== slot && f.name === name)
  const metres = distance.toFixed(1).replace('.', tr(',', '.'))
  return name + (other ? ' (#' + (slot + 1) + ')' : '') + ' · ' + metres + tr(' м', ' m')
}

export function wireGift(form, k, exchange, bag, close) {
  const { recipient, amount } = form.elements
  const submit = form.querySelector('[type=submit]'), status = form.querySelector('[role=status]')
  const wallet = form.querySelector('[data-balance]'), amounts = form.querySelectorAll('[data-amount]')
  const count = form.querySelector('[data-nearby]'), destination = form.querySelector('[data-destination]')
  const value = () => /^[0-9]+$/.test(amount.value) ? Number(amount.value) : 0
  let friends = [], selected, balance, failed = false
  function choices() {
    const nearby = exchange.active ? exchange.nearby() : []
    // Only preselect on open. After a departure another player must be chosen explicitly.
    if (selected === undefined) selected = nearby[0] ?? null
    const result = giftChoices(friends, nearby, selected)
    const { friend } = result
    if (friends.length !== nearby.length) count.textContent = nearby.length ? tr('Рядом ', 'Nearby ') + nearby.length : ''
    friends = result.friends
    const options = friends.map(f => [String(f.slot), label(f, friends)])
    if (!friend) options.unshift(['', friends.length ? tr('Выберите друга', 'Choose a friend') : tr('Никого рядом', 'Nobody nearby')])
    for (const [i, [slot, name]] of options.entries()) {
      const option = recipient.options[i]
      if (!option) {
        const entry = document.createElement('option')
        entry.value = slot
        entry.text = name
        recipient.add(entry)
      } else {
        if (option.value !== slot) option.value = slot
        if (option.text !== name) option.text = name
      }
    }
    if (recipient.length > options.length) recipient.length = options.length
    if (recipient.disabled !== !friends.length) recipient.disabled = !friends.length
    const slot = friend ? String(friend.slot) : ''
    if (destination.dataset.slot !== slot) {
      destination.dataset.slot = slot
      destination.textContent = friend ? friend.slot + 1 : '?'
      destination.style.backgroundColor = friend ? markerColor(friend.slot) : ''
    }
    if (recipient.value !== slot) recipient.value = slot
    return friend
  }
  function update() {
    const focused = document.activeElement
    const friend = choices()
    const available = exchange.available(k)
    if (amount && balance !== bag.roubles) {
      balance = bag.roubles
      wallet.textContent = tr('Есть ', 'Available ') + money(balance)
      for (const b of amounts) b.hidden = +b.dataset.amount > balance
    }
    const n = amount && value()
    const valid = !amount || Number.isSafeInteger(n) && n > 0 && n <= balance
    const disabled = !friend || !valid || !available
    if (submit.disabled !== disabled) submit.disabled = disabled
    const text = tr('Передать', 'Give') + (amount && valid ? ' ' + money(n) : '')
    if (submit.textContent !== text) submit.textContent = text
    const message = !friends.length ? tr('Подойдите к другу на расстояние до 3 м.', 'Stand within 3 m of a friend.')
      : !friend ? selected ? tr('Друг больше не рядом.', 'Your friend is no longer nearby.') : tr('Выберите получателя.', 'Select a recipient.')
      : !available ? tr('Предмет недоступен.', 'Item unavailable.')
      : amount && !balance ? tr('В кошельке пока пусто.', 'Your wallet is empty.')
      : amount && amount.value && !valid ? n > balance ? tr('Недостаточно денег.', 'Not enough roubles.') : tr('Введите целое число рублей.', 'Enter a whole number of roubles.')
      : failed ? tr('Не удалось передать. Попробуйте ещё раз.', 'Couldn’t give this. Try again.')
      : amount && valid ? tr('Останется ', 'Remaining ') + money(balance - n) : ''
    if (status.textContent !== message) status.textContent = message
    // A walker leaving can disable the focused recipient or submit button.
    // Keep the next keystroke on the form, away from the backpack underneath.
    if (form.contains(focused) && (focused.disabled || focused.hidden)) form.focus({ preventScroll: true })
    return friend
  }
  recipient.onchange = () => {
    selected = friends.find(p => String(p.slot) === recipient.value) ?? null
    failed = false
    update()
  }
  if (amount) {
    amount.oninput = () => { failed = false; update() }
    for (const b of amounts) b.onclick = () => {
      amount.value = b.dataset.amount
      amount.oninput()
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (!form.isConnected || submit.disabled) return
    const friend = update()
    if (!friend || submit.disabled) return
    const retry = submit === document.activeElement
    submit.disabled = true
    if (exchange.give(friend.slot, k, amount && value(), friend.visit)) close()
    else {
      failed = true
      update()
      if (retry) form.focus({ preventScroll: true })
    }
  }
  update()
  const focus = friends.length <= 1 && amount || recipient
  if (!focus.disabled) focus.focus({ preventScroll: true })
  return update
}
