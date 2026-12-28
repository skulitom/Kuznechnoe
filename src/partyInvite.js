import { Check } from 'lucide'
import { tr } from './language.js'
import { page } from './pageVersion.js'
import { inviteText } from './walkParty.js'

// The first use of WebRTC holds a page up for seconds in some browsers, and
// loading PeerJS already counts. A page opened from an invite does that while
// it loads, so that joining takes no longer than the network needs.
export const networking = () => Promise.all([import('peerjs'), import('./walkPeer.js')])

export async function loadWalkPeer() {
  const [{ Peer }, { walkPeer }] = await networking()
  return (id, pass, lead) => walkPeer(Peer, id, pass, { page, ...lead })
}

export const inviteNotice = () => tr(
  'Входите, только если доверяете ведущему. При прямом подключении друзья могут видеть IP-адреса друг друга.',
  'Only join a host you trust. Friends on a direct connection can see each other’s IP addresses.',
)

export const networkNotice = () => tr(
  'Друзья находят друг друга через PeerJS, HiveMQ и EMQX и играют напрямую, поэтому могут видеть IP-адреса друг друга. Если сети не дают соединиться напрямую, игра идёт через HiveMQ или EMQX в зашифрованном виде. Приглашайте только тех, кому доверяете.',
  'Friends find each other through PeerJS, HiveMQ and EMQX and play over a direct link, so they may see each other’s IP addresses. If your networks allow no direct link, play goes through HiveMQ or EMQX, encrypted. Invite only people you trust.',
)

export const partyErrors = expired => ({
  // Each says what is wrong and one thing to do about it.
  invalid: tr('Такого приглашения нет. Проверьте ссылку или код.', 'That isn’t a valid invite. Check the link or code.'),
  offline: navigator.onLine === false
    ? tr('Нет интернета. Подключитесь к сети и попробуйте снова.', 'You’re offline. Connect to the internet and try again.')
    : tr('Ваша сеть не пускает к серверам, через которые находят друзей. Попробуйте мобильный интернет.',
        'Your network blocks the servers that friends meet through. Try mobile data.'),
  old: tr('У друга открыта старая версия игры. Попросите друга обновить страницу.', 'Your friend has an older version open. Ask them to reload the page.'),
  full: tr('В группе уже четверо. Попробуйте снова, когда освободится место.', 'All four spots are taken. Try again when someone leaves.'),
  expired: tr(
    'По этой ссылке сейчас никто не гуляет. Попросите друга открыть игру и прислать новую.',
    'Nobody is walking with this invite now. Ask your friend to open the game and send a new one.',
  ),
  direct: tr(
    'Друг найден, но ваши сети не соединяются ни напрямую, ни через сервер. Попробуйте мобильный интернет.',
    'Found your friend, but your networks can’t connect directly or through a server. Try mobile data.',
  ),
  lost: tr('Связь потеряна. Попробуйте подключиться снова.', 'Connection lost. Try joining again.'),
  ended: expired ? tr('Ведущий не вернулся. Прогулка закончилась.', 'The host didn’t come back. The walk is over.') : tr('Ведущий завершил прогулку.', 'The host ended the walk.'),
})

export function wireInvite(field, copy, icon, ticket) {
  field.value = inviteText(location.href, ticket)
  field.onclick = () => field.select()
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value)
      copy.innerHTML = icon(Check, 17) + tr('Скопировано', 'Copied')
    } catch {
      field.focus()
      field.select()
      copy.textContent = tr('Выделено · Ctrl+C', 'Selected · Copy manually')
    }
  }
}
