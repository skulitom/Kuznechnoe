import { Check, NotebookTabs, Plus, UserRound, UsersRound } from 'lucide'
import { tr } from './language.js'
import { crew } from './gameMode.js'
import { hosted, openCrew } from './crewSave.js'
import { questRows } from './questTracker.js'

const next = bits => questRows(bits).find(row => !row.done)?.text ?? tr('Дела сделаны', 'All caught up')
export function storySaves({ dialog, modal, icon, journal, save, active, guest, multiplayer }) {
  const title = '<h2>' + icon(NotebookTabs, 24) + tr('Сохранения', 'Story saves') + '</h2>'
  const list = hosted()
  const current = crew ? '№ ' + crew.slice(-4).toUpperCase() : tr('Основная игра', 'Main story')
  const row = ({ id, at, bits, together }) =>
    `<button class="saveRow" data-resume="${id}" data-together="${!!together}">
      ${icon(together ? UsersRound : UserRound, 19)}
      <span>${id ? next(bits) : tr('Основная игра', 'Main story')}<small>${
        id ? '№ ' + id.slice(-4).toUpperCase() + ' · ' + new Date(at).toLocaleString(tr('ru', 'en'), { dateStyle: 'medium', timeStyle: 'short' })
          : tr('Ваш первый мир', 'Your original save')}</small></span>
    </button>`
  const saved = [...(crew ? [{ id: '' }] : []), ...list.filter(r => r.id !== crew)]
  dialog(title + `<div class="storyCard">
    <div>${tr('Сейчас', 'Playing')} · ${current}</div>
    <b>${next(journal.bits)}</b>
    <button id="saveStory" class="pill quiet">${icon(Check, 17)}${tr('Сохранить', 'Save now')}</button>
  </div>
  <small>${guest ? tr('Здесь остаются ваши вещи и находки. Мир сохраняется у ведущего. Чтобы продолжить, откройте новое приглашение.',
    'Your bag and discoveries stay here. The host saves the world. Use their next invite to continue.') :
    tr('Мир сохраняется в этом браузере. У каждого свой рюкзак. Ведущий отправляет новое приглашение при каждом запуске.',
      'This browser saves the world. Each player keeps their own bag. The host sends a fresh invite each time you play together.')}</small>
  ${active ? '<p>' + tr('Чтобы сменить мир, выйдите из прогулки.', 'Leave the walk to switch saves.') + '</p>' :
    `<div class="pairActions">
      <button id="newSolo" class="pill accent">${icon(Plus, 17)}${tr('Новая игра', 'New solo story')}</button>
      ${multiplayer ? '<button id="newCrew" class="pill quiet">' + icon(UsersRound, 17) + tr('Начать вместе', 'Start together') + '</button>' : ''}
    </div>
    ${saved.length ? '<h3>' + tr('Продолжить', 'Continue') + '</h3><div class="storyList">' + saved.map(row).join('') + '</div>' : ''}`}`, 'together saves')
  const button = modal.querySelector('#saveStory')
  button.onclick = () => {
    button.textContent = save() ? tr('Сохранено', 'Saved here') : tr('Не удалось сохранить', 'Save unavailable')
  }
  if (active) return
  modal.querySelector('#newSolo').onclick = () => openCrew()
  if (multiplayer) modal.querySelector('#newCrew').onclick = () => openCrew(null, true)
  for (const choice of modal.querySelectorAll('[data-resume]')) {
    choice.onclick = () => openCrew(choice.dataset.resume, choice.dataset.together === 'true')
  }
}
