import { ArrowLeft, ArrowRight } from 'lucide'
import { readPreference, savePreference } from './conditions.js'
import { joinInvite } from './crewSave.js'
import { inviteField, wireJoin } from './inviteField.js'
import { tr } from './language.js'
import { cleanName, longest } from './names.js'
import { inviteNotice } from './partyInvite.js'

// This screen works before the town, the renderer or any network peer exists.
export function menuJoin(body, icon) {
  body.innerHTML = `<section class="joinPage" aria-labelledby="joinTitle">
    <button id="menuBack">${icon(ArrowLeft, 17)}${tr('Назад', 'Back')}</button>
    <h1 id="joinTitle">${tr('К друзьям', 'Join friends')}</h1>
    <form id="joinFriend" novalidate>
      <label for="joinCode">${tr('Ссылка или код приглашения', 'Invite link or code')}</label>
      ${inviteField(icon, 'joinCode')}
      <label for="joinName">${tr('Ваше имя для друзей', 'Your name for friends')}</label>
      <input id="joinName" maxlength="${longest}" autocomplete="nickname" spellcheck="false"
        placeholder="${tr('Ваше имя', 'Your name')}">
      <p>${inviteNotice()}</p>
      <button id="acceptInvite" type="submit"><span></span>${icon(ArrowRight, 19)}</button>
    </form>
  </section>`
  const $ = q => body.querySelector(q)
  const name = $('#joinName'), code = $('#joinCode')
  name.value = cleanName(readPreference('name'))
  wireJoin($('#joinFriend'), code, $('#acceptInvite'), token => {
    savePreference('name', cleanName(name.value))
    joinInvite(token.ticket)
  })
  code.focus({ preventScroll: true })
}
