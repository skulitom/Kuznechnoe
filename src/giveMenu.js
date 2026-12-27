import { tr } from './language.js'
import { money } from './money.js'
import { titleOf } from './items.js'

export function giveMenu(k, balance, friends) {
  const cash = k === 'roubles'
  const title = cash ? tr('Передать деньги', 'Give roubles') : tr('Передать · ', 'Give · ') + titleOf(k)
  const empty = !friends.length ? tr('Подойдите к другу на расстояние до 3 м.', 'Stand within 3 m of a friend.')
    : cash && !balance ? tr('В кошельке пока пусто.', 'Your wallet is empty.') : ''
  const heading = '<h3>' + title + '</h3>'
  if (empty) return heading + '<p role="status">' + empty + '</p>'
  // Keep the original visit alongside the slot. A friend may leave while this is open.
  const choices = friends.map(({ slot, name, distance }) => {
    const other = friends.some(f => f.slot !== slot && f.name === name)
    const label = other ? name + ' (#' + (slot + 1) + ')' : name
    return `<option value="${slot}">${label} · ${distance.toFixed(1)} ${tr('м', 'm')}</option>`
  }).join('')
  const amounts = [50, 100, 500, 1000].filter(n => n <= balance)
  return `<form data-handoff autocomplete="off">
    ${heading}
    <label>${tr('Кому', 'To')}<select name="recipient">${choices}</select></label>
    ${cash ? `<label>${tr('Сумма', 'Amount')}<span>${tr('Есть ', 'Available ')}${money(balance)}</span>
      <input name="amount" inputmode="numeric" maxlength="16" placeholder="₽" required pattern="[0-9]+"></label>
      <div class="giveAmounts">${amounts.map(n => `<button type="button" data-amount="${n}">${money(n)}</button>`).join('')}</div>` : ''}
    <p role="status"></p>
    <button type="submit" class="take" ${cash ? 'disabled' : ''}>${tr('Передать', 'Give')}</button>
  </form>`
}

export function wireGift(form, k, friends, balance, give, close) {
  if (!form) return
  const { recipient, amount } = form.elements
  const submit = form.querySelector('[type=submit]'), status = form.querySelector('[role=status]')
  const value = () => /^[0-9]+$/.test(amount.value) ? Number(amount.value) : 0
  function update() {
    const n = value()
    submit.disabled = !Number.isSafeInteger(n) || n < 1 || n > balance
    status.textContent = !amount.value || !submit.disabled ? '' : n > balance ?
      tr('Недостаточно денег.', 'Not enough roubles.') : tr('Укажите целое число рублей.', 'Enter a whole number of roubles.')
    submit.textContent = tr('Передать', 'Give') + (submit.disabled ? '' : ' ' + money(n))
  }
  if (amount) {
    amount.oninput = update
    for (const b of form.querySelectorAll('[data-amount]')) b.onclick = () => {
      amount.value = b.dataset.amount
      update()
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    const friend = friends.find(p => p.slot === Number(recipient.value))
    if (!form.isConnected || submit.disabled || !friend) return
    submit.disabled = true
    if (give(friend.slot, k, amount && value(), friend.visit)) close()
    else {
      status.textContent = tr('Не удалось передать. Проверьте, что друг рядом.', 'Couldn’t give this. Check your friend is still nearby.')
      submit.disabled = false
    }
  }
  ;(friends.length === 1 && amount || recipient).focus({ preventScroll: true })
}
