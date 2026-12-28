import { ArrowLeft, ArrowRight, ClipboardPaste, Link2 } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { joinInvite, readInvite } from './crewSave.js'
import { gameOfCode } from './gameMode.js'
import { tr } from './language.js'
import { cleanName, longest } from './names.js'
import { inviteNotice, partyErrors } from './partyInvite.js'

// This screen works before the town, the renderer or any network peer exists.
export function menuJoin(body, icon) {
  body.innerHTML = `<section class="joinPage" aria-labelledby="joinTitle">
    <button id="menuBack">${icon(ArrowLeft, 17)}${tr('Назад', 'Back')}</button>
    <h1 id="joinTitle">${tr('К друзьям', 'Join friends')}</h1>
    <form id="joinFriend" novalidate>
      <label for="joinCode">${tr('Ссылка или код приглашения', 'Invite link or code')}</label>
      <div class="joinField">
        <input id="joinCode" spellcheck="false" inputmode="url" autocomplete="off" autocapitalize="off"
          maxlength="2048" required placeholder="https://…  ·  K2-…" aria-describedby="joinTarget">
        ${navigator.clipboard?.readText ? `<button type="button" id="pasteInvite">${icon(ClipboardPaste, 16)}${tr('Вставить', 'Paste')}</button>` : ''}
      </div>
      <div id="joinTarget" role="status">${icon(Link2, 16)}<span></span></div>
      <label for="joinName">${tr('Ваше имя для друзей', 'Your name for friends')}</label>
      <input id="joinName" maxlength="${longest}" autocomplete="nickname" spellcheck="false"
        placeholder="${tr('Ваше имя', 'Your name')}">
      <p>${inviteNotice()}</p>
      <button id="acceptInvite" type="submit"><span></span>${icon(ArrowRight, 19)}</button>
    </form>
  </section>`
  const $ = q => body.querySelector(q)
  const name = $('#joinName'), code = $('#joinCode'), target = $('#joinTarget')
  const paste = $('#pasteInvite')
  name.value = cleanName(readPreference('name'))
  const hint = tr('Попросите приглашение у ведущего.', 'Get an invite from the host.')
  function update(report = false, message = '') {
    const token = readInvite(code.value)
    const story = token && gameOfCode(token.code) === 'tuesday'
    const invalid = !token && report
    code.setAttribute('aria-invalid', String(invalid))
    target.className = invalid ? 'problem' : token ? 'valid' : ''
    target.querySelector('span').textContent = message || (token
      ? story ? tr('Снова вторник', 'Tuesday Again') + (token.crew ? tr(' · Лобби', ' · Lobby') : '')
        : tr('Просто гулять', 'Explore')
      : invalid ? partyErrors().invalid : hint)
    $('#acceptInvite span').textContent = token?.crew ? tr('Войти в лобби', 'Join lobby')
      : token ? tr('Присоединиться к прогулке', 'Join walk') : tr('Присоединиться', 'Join')
    return token
  }
  code.oninput = e => update(e.inputType === 'insertFromPaste')
  code.onblur = () => update(!!code.value.trim())
  if (paste) paste.onclick = async () => {
    const before = code.value
    let text
    try { text = await navigator.clipboard.readText() } catch { /* Leave manual paste available. */ }
    if (!code.isConnected || code.value !== before) return
    code.focus()
    if (text && text.length <= code.maxLength && readInvite(text)) {
      code.value = text.trim()
      update()
    } else {
      code.select()
      if (!code.value) update(false, tr('Вставьте ссылку или код вручную.', 'Paste the invite link or code here.'))
    }
  }
  $('#joinFriend').onsubmit = e => {
    e.preventDefault()
    if (!update(true, code.value.trim() ? '' : hint)) return code.focus()
    savePreference('name', cleanName(name.value))
    joinInvite(code.value)
  }
  update()
  code.focus({ preventScroll: true })
}
