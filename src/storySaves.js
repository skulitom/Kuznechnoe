import { Check, Copy, NotebookTabs, Plus, UserRound, UsersRound } from 'lucide'
import { tr } from './language.js'
import { crew } from './gameMode.js'
import { openCrew } from './crewSave.js'
import { copyStory, menuSaves, saveClock } from './menuSaves.js'
import { saveEntry, slotName, stillListed, unavailableSave, wireRemoval } from './saveList.js'

function details(slot, watch = slot) {
  const { at, together } = slot
  const mode = together ? tr('Вместе', 'Together') : tr('В одиночку', 'Solo')
  const stamp = at && new Date(at).toLocaleString(tr('ru', 'en'), { dateStyle: 'medium', timeStyle: 'short' })
  return `<b>${slotName(slot)}</b>
    ${watch?.day ? `<strong>${saveClock(watch)}</strong>` : ''}
    <small>${mode}${stamp ? ' · ' + tr('Сохранено ', 'Saved ') + stamp : ''}</small>`
}

export function storySaves(options, notice = '') {
  const { dialog, modal, icon, watch, save, active, guest, multiplayer } = options
  const title = '<h2>' + icon(NotebookTabs, 24) + tr('Сохранения', 'Story saves') + '</h2>'
  const list = menuSaves(), current = list.find(row => row.id === crew)
  const playing = { ...current, id: crew, together: active || current?.together, at: !guest && current?.at }
  const canCopy = !active && !guest && !current?.together
  const row = story => saveEntry(story,
    `<button class="saveRow" data-resume="${story.id}" data-together="${story.together}">
      ${icon(story.together ? UsersRound : UserRound, 19)}
      <span class="saveInfo">${details(story)}</span>
    </button>`, icon)
  const saved = list.filter(row => row.id !== crew)
  dialog(title + `<div class="storyCard">
    <div>${tr('Сейчас', 'Playing')}</div>
    <span class="saveInfo">${details(playing, watch)}</span>
    <div class="saveActions">
      <button id="saveStory" class="pill accent" aria-live="polite">${icon(Check, 17)}${tr('Сохранить', 'Save now')}</button>
      ${canCopy ? '<button id="copyStory" class="pill quiet">' + icon(Copy, 17) + tr('Сохранить копию', 'Save a copy') + '</button>' : ''}
    </div>
    ${notice ? '<div role="status">' + notice + '</div>' : ''}
  </div>
  <small>${guest ? tr('Здесь остаются ваши вещи и находки. Мир сохраняется у ведущего. Чтобы продолжить, откройте новое приглашение.',
    'Your bag and discoveries stay here. The host saves the world. Use their next invite to continue.') :
    canCopy ? tr('Игра сохраняется автоматически в этом браузере. Копия останется в отдельной ячейке, пока вы её не загрузите.',
      'This story autosaves in this browser. A copy stays separate until you load it.') :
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
    const ok = save()
    button.textContent = ok ? tr('Сохранено', 'Saved here') : tr('Не удалось сохранить', 'Save unavailable')
    if (ok && !guest) {
      playing.at = Math.max(playing.at || 0, Date.now())
      modal.querySelector('.storyCard').querySelector('.saveInfo').innerHTML = details(playing, watch)
    }
  }
  if (active) return
  const copy = modal.querySelector('#copyStory')
  if (copy) copy.onclick = () => {
    const id = save() && copyStory()
    if (!id) {
      copy.textContent = tr('Не удалось создать копию', 'Couldn’t save a copy')
      return
    }
    storySaves(options, tr('Копия сохранена · ', 'Copy saved · ') + slotName({ id }))
    modal.querySelector('#saveStory').focus()
  }
  wireRemoval(modal, saved, () => {
    storySaves(options, tr('Сохранение удалено', 'Save deleted'))
    modal.querySelector('#saveStory').focus()
  })
  modal.querySelector('#newSolo').onclick = () => openCrew()
  if (multiplayer) modal.querySelector('#newCrew').onclick = () => openCrew(null, true)
  for (const choice of modal.querySelectorAll('.saveRow')) {
    choice.onclick = () => {
      const id = choice.dataset.resume, together = choice.dataset.together === 'true'
      if (stillListed(id, together)) return openCrew(id, together)
      storySaves(options, unavailableSave())
      modal.querySelector('#saveStory').focus()
    }
  }
}
