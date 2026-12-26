import { Check, NotebookTabs, Plus, UserRound, UsersRound } from 'lucide'
import { tr } from './language.js'
import { crew } from './gameMode.js'
import { openCrew } from './crewSave.js'
import { menuSaves } from './menuSaves.js'

function details(slot, watch = slot) {
  const { id, at, together } = slot
  const name = id ? '№ ' + id.slice(-4).toUpperCase() : tr('Первая история', 'Original story')
  const mode = together ? tr('Вместе', 'Together') : tr('В одиночку', 'Solo')
  const stamp = at && new Date(at).toLocaleString(tr('ru', 'en'), { dateStyle: 'medium', timeStyle: 'short' })
  return `<b>${name}</b>
    ${watch?.day ? `<strong>${tr('День ', 'Day ')}${watch.day} · ${watch.time}</strong>` : ''}
    <small>${mode}${stamp ? ' · ' + tr('Сохранено ', 'Saved ') + stamp : ''}</small>`
}

export function storySaves({ dialog, modal, icon, watch, save, active, guest, multiplayer }) {
  const title = '<h2>' + icon(NotebookTabs, 24) + tr('Сохранения', 'Story saves') + '</h2>'
  const list = menuSaves(), current = list.find(row => row.id === crew)
  const playing = { ...current, id: crew, together: active || current?.together, at: !guest && current?.at }
  const row = story =>
    `<button class="saveRow" data-resume="${story.id}" data-together="${story.together}">
      ${icon(story.together ? UsersRound : UserRound, 19)}
      <span class="saveInfo">${details(story)}</span>
    </button>`
  const saved = list.filter(row => row.id !== crew)
  dialog(title + `<div class="storyCard">
    <div>${tr('Сейчас', 'Playing')}</div>
    <span class="saveInfo">${details(playing, watch)}</span>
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
    const ok = save()
    button.textContent = ok ? tr('Сохранено', 'Saved here') : tr('Не удалось сохранить', 'Save unavailable')
    if (ok && !guest) {
      playing.at = Date.now()
      modal.querySelector('.storyCard').querySelector('.saveInfo').innerHTML = details(playing, watch)
    }
  }
  if (active) return
  modal.querySelector('#newSolo').onclick = () => openCrew()
  if (multiplayer) modal.querySelector('#newCrew').onclick = () => openCrew(null, true)
  for (const choice of modal.querySelectorAll('.saveRow')) {
    choice.onclick = () => openCrew(choice.dataset.resume, choice.dataset.together === 'true')
  }
}
