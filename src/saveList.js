import { Trash2 } from 'lucide'
import { tr } from './language.js'
import { menuSaves, prepareDeletion, saveClock } from './menuSaves.js'

export const slotName = row => row.id ? '№ ' + row.id.slice(-4).toUpperCase() : tr('Первая история', 'Original story')

// Another window can remove a save or change whether it hosts a group.
// A newer clock is fine. Only the choice the player made must still exist.
export const stillListed = (id, together) => menuSaves().some(row => row.id === id && row.together === together)
export const unavailableSave = () => tr('Этот вариант больше недоступен. Список сохранений обновлён.',
  'This option is no longer available. The save list has been updated.')

// Loading and removing a save are separate buttons, including on touch screens.
export function saveEntry(row, load, icon) {
  const label = tr('Удалить ', 'Delete ') + slotName(row) + ' · ' + saveClock(row)
  return `<div class="saveEntry">
    ${load}
    <button class="eraseSave" data-erase="${row.id}" aria-label="${label}" title="${label}">${icon(Trash2, 18)}</button>
  </div>`
}

export function wireRemoval(root, rows, refresh, playing) {
  let cancel
  for (const button of root.querySelectorAll('.eraseSave')) {
    button.onclick = () => {
      cancel?.()
      const request = prepareDeletion(button.dataset.erase)
      const row = request?.row ?? rows.find(r => r.id === button.dataset.erase)
      const active = row.id === playing
      const entry = button.parentNode, load = entry.querySelector('button')
      const prompt = document.createElement('div')
      prompt.className = 'erasePrompt'
      const question = tr('Удалить ', 'Delete ') + slotName(row) + ' · ' + saveClock(row) + '?'
      prompt.setAttribute('role', 'group')
      prompt.setAttribute('aria-label', question)
      prompt.innerHTML = `<strong>${question}</strong>
        <small>${active ? tr('Игра закроется. ', 'This will end your game. ') : ''}${tr('Отменить удаление нельзя.', 'This can’t be undone.')}</small>
        <div><button class="keepSave">${tr('Отмена', 'Cancel')}</button>
        <button class="confirmErase">${active ? tr('Удалить и выйти', 'Delete and exit') : tr('Удалить', 'Delete')}</button></div>`
      entry.replaceChildren(prompt)
      const back = prompt.querySelector('.keepSave')
      back.onclick = cancel = () => {
        entry.replaceChildren(load, button)
        cancel = null
        button.focus()
      }
      prompt.onkeydown = e => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopPropagation()
        cancel()
      }
      const confirm = prompt.querySelector('.confirmErase')
      confirm.onclick = () => {
        if (confirm.disabled) return
        const result = request?.remove()
        if (result !== 'deleted') {
          const message = prompt.querySelector('small')
          message.setAttribute('role', 'alert')
          if (result === 'changed') {
            message.textContent = tr('Сохранение изменилось. Отмени удаление и выбери его заново.',
              'This save changed. Cancel and select it again.')
            confirm.disabled = true
            back.focus()
          } else message.textContent = tr('Не удалось удалить сохранение.', 'Couldn’t delete this save.')
          return
        }
        refresh(row.id)
      }
      back.focus()
    }
  }
}
