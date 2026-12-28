import { ClipboardPaste, Link2 } from 'lucide'
import { readInvite } from './crewSave.js'
import { gameOfCode } from './gameMode.js'
import { tr } from './language.js'
import { partyErrors } from './partyInvite.js'

export function inviteField(icon, id) {
  // A closed Together dialog can still be in the page behind the pause
  // menu. Keep each description and paste action with its own form.
  const title = id === 'joinCode'
  const target = title ? 'joinTarget' : 'walkTarget'
  return `<div class="joinField">
    <input id="${id}" spellcheck="false" inputmode="url" autocomplete="off" autocapitalize="off"
      aria-label="${tr('Ссылка или код приглашения', 'Invite link or code')}" maxlength="2048" required
      placeholder="https://…  ·  K2-…" aria-describedby="${target}">
    ${globalThis.navigator?.clipboard?.readText ? `<button type="button" class="pasteInvite" id="${title ? 'pasteInvite' : 'pasteWalk'}">${icon(ClipboardPaste, 16)}${tr('Вставить', 'Paste')}</button>` : ''}
  </div>
  <div class="joinTarget" id="${target}" role="status">${icon(Link2, 16)}<span></span></div>`
}

// The title and the walk use the same preview. Inspecting an invitation
// never navigates or opens a connection. Only the submit handler can join.
export function wireJoin(form, code, accept, join) {
  const target = form.querySelector('.joinTarget')
  const paste = form.querySelector('.pasteInvite')
  const modal = form.closest('dialog')
  const hint = tr('Попросите приглашение у ведущего.', 'Get an invite from the host.')
  function update(report = false, message = '') {
    const token = readInvite(code.value)
    const story = token && gameOfCode(token.code) === 'tuesday'
    const invalid = !token && report
    code.setAttribute('aria-invalid', String(invalid))
    target.classList.toggle('problem', invalid)
    target.classList.toggle('valid', !!token)
    target.querySelector('span').textContent = message || (token
      ? story ? tr('Снова вторник', 'Tuesday Again') + (token.crew ? tr(' · Лобби', ' · Lobby') : '')
        : tr('Просто гулять', 'Explore')
      : invalid ? partyErrors().invalid : hint)
    accept.querySelector('span').textContent = token?.crew ? tr('Войти в лобби', 'Join lobby')
      : token ? tr('Присоединиться к прогулке', 'Join walk') : tr('Присоединиться', 'Join')
    return token
  }
  // Clipboard permission can take a while. Let another Paste or a manual
  // edit supersede it, even if the field ends up with its old value again.
  let revision = 0
  code.oninput = e => {
    revision++
    accept.disabled = false
    update(e.inputType === 'insertFromPaste')
  }
  code.onblur = () => update(!!code.value.trim())
  if (paste) paste.onclick = async () => {
    const request = ++revision, before = code.value
    accept.disabled = true
    let text
    try { text = await navigator.clipboard.readText() } catch { /* Leave manual paste available. */ }
    if (!code.isConnected || request !== revision || modal && !modal.open) return
    accept.disabled = false
    if (code.value !== before) return
    const focus = [paste, code, document.body].includes(document.activeElement)
    if (focus) code.focus()
    if (text && text.length <= code.maxLength && readInvite(text)) {
      code.value = text.trim()
      update()
    } else {
      if (focus) code.select()
      update(false, code.value ? tr('Не удалось вставить. Код не изменён.', 'Couldn’t paste. Code unchanged.')
        : tr('Вставьте ссылку или код вручную.', 'Paste the invite link or code here.'))
    }
  }
  form.onsubmit = e => {
    e.preventDefault()
    if (accept.disabled === true) return
    const token = update(true, code.value.trim() ? '' : hint)
    if (!token) return code.focus()
    join(token)
  }
  update()
}
