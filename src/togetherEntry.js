import { ArrowRight, ChevronRight, UserRoundPlus, UsersRound } from 'lucide'
import { inviteField } from './inviteField.js'
import { tr } from './language.js'
import { inviteNotice, networkNotice } from './partyInvite.js'

// A new story always opens a separate save. Inviting from here keeps
// the current world. State the distinction before either action is taken.
export function togetherEntry({ icon, name, story, shared, invited, error }) {
  const choice = (id, shape, title, note) => `<button class="hostChoice" id="${id}">
    ${icon(shape, 21)}<span>${title}<small>${note}</small></span>${icon(ChevronRight, 16)}
  </button>`
  const host = choice('hostWalk', UserRoundPlus,
    !story ? tr('Пригласить друзей', 'Invite friends')
      : shared ? tr('Продолжить вместе', 'Continue together') : tr('Пригласить в эту игру', 'Invite into this story'),
    story ? tr('Продолжите эту историю. У каждого свой рюкзак.', 'Keep this save. Everyone has their own bag.')
      : tr('До 4 игроков. Погода и время общие.', 'Up to 4 players. Weather and time are shared.'))
  const start = story ? choice('newCrew', UsersRound, tr('Новая игра вместе', 'New game together'),
    tr('Отдельное сохранение и лобби на 2–4 игроков.', 'Open a lobby for 2–4 with a new save.')) : ''
  return `${error ? `<p class="pairError" role="alert">${error}</p>` : ''}
    <div class="togetherEntry">
      <div>
        <label class="ownName">${tr('Ваше имя для друзей', 'Your name for friends')}${name}</label>
        ${invited ? '' : host + start}
      </div>
      <form id="inviteForm" novalidate>
        <label for="invitation">${invited ? tr('Вас пригласили на прогулку', 'You’re invited for a walk') : tr('Есть приглашение?', 'Have an invite?')}</label>
        ${inviteField(icon, 'invitation')}
        <button id="joinWalk" class="pill ${invited ? 'accent' : 'quiet'}"><span></span>${icon(ArrowRight, 17)}</button>
      </form>
      ${invited ? `<button id="hostWalk" class="pill quiet">${icon(UserRoundPlus, 17)}${tr('Начать свою прогулку', 'Start a different walk')}</button>` : ''}
      <div class="networkInfo">
        <small>${invited ? inviteNotice() : tr('Играйте с теми, кому доверяете. При прямой связи друзья могут видеть IP-адреса друг друга.',
          'Play with people you trust. A direct connection can reveal your IP address to other players.')}</small>
        <details><summary>${tr('Как устроено подключение', 'How friends connect')}</summary>${networkNotice()}</details>
      </div>
    </div>`
}
