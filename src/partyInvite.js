import { Check, Copy, QrCode, Share2, X } from 'lucide'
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

// Links to a local file or the host's own computer won't open on a
// friend's phone. The Friends edition can still use the raw ticket.
export const localAddress = () => /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|0\.0\.0\.0)$/.test(location.hostname)
const shareable = () => /^https?:$/.test(location.protocol) && !localAddress()
const copyLabel = () => location.protocol === 'file:' ? tr('Скопировать код', 'Copy code') : tr('Скопировать ссылку', 'Copy link')
const copyText = icon => icon(Copy, 16) + `<span>${copyLabel()}</span><span>${tr('Копировать', 'Copy')}</span>`
const el = id => document.getElementById(id)

export function inviteBar(icon) {
  const share = tr('Поделиться приглашением', 'Share invite')
  const scan = tr('Показать QR-код', 'Show QR code')
  return `<div class="inviteBar">
    <input id="inviteLink" aria-label="${tr('Приглашение', 'Invitation')}" readonly spellcheck="false">
    <button id="copyInvite" title="${copyLabel()}" aria-live="polite">${copyText(icon)}</button>
    ${typeof globalThis.navigator?.share === 'function' ? `<button id="shareInvite" aria-label="${share}" title="${share}">${icon(Share2, 18)}</button>` : ''}
    ${shareable() ? `<button id="showInviteQR" aria-haspopup="dialog" aria-label="${scan}" title="${scan}">${icon(QrCode, 19)}</button>` : ''}
  </div>`
}

export function closeInviteQR() {
  const qr = el('inviteQR')
  if (qr?.open) qr.close()
}

// A separate native dialog keeps the code still while the roster changes.
// The private invitation never goes to an external QR service.
async function showCode(field, icon, link) {
  const qr = document.createElement('dialog')
  qr.id = 'inviteQR'
  qr.setAttribute('aria-labelledby', 'scanTitle')
  qr.innerHTML = `<button aria-label="${tr('Закрыть', 'Close')}" autofocus>${icon(X, 19)}</button>
    <h2 id="scanTitle">${tr('Играть вместе', 'Play together')}</h2>
    <div role="img" aria-label="${tr('QR-код приглашения', 'Invitation QR code')}"></div>
    <p>${tr('Наведите камеру телефона на код, затем откройте ссылку. Показывайте код только друзьям.',
      'Scan with your phone’s camera, then open the link. Only show this code to friends.')}</p>`
  const parent = field.closest('dialog')
  const close = () => qr.close()
  qr.querySelector('button').onclick = close
  qr.onkeydown = e => e.stopPropagation()
  qr.onclick = e => {
    if (e.target !== qr) return
    const b = qr.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close()
  }
  qr.onclose = () => {
    parent?.removeEventListener('close', close)
    qr.remove()
  }
  parent?.addEventListener('close', close)
  document.body.append(qr)
  qr.showModal()
  try {
    const { renderSVG } = await import('uqr')
    if (qr.open) qr.querySelector('div').innerHTML = renderSVG(link, { ecc: 'M', border: 4 })
  } catch {
    qr.querySelector('div').remove()
    qr.querySelector('p').textContent = tr('Не удалось открыть QR-код. Скопируйте ссылку.', 'QR code unavailable. Copy the link instead.')
  }
}

export function wireInvite(icon, ticket) {
  const field = el('inviteLink'), copy = el('copyInvite'), share = el('shareInvite'), qr = el('showInviteQR')
  const link = inviteText(location.href, ticket)
  const original = copyText(icon)
  field.value = link
  field.onclick = () => field.select()
  let action = 0
  function feedback(id, copied) {
    if (action !== id || !field.isConnected || field.value !== link || field.closest('[hidden], dialog:not([open])')) return
    if (copied) copy.innerHTML = icon(Check, 17) + tr('Скопировано', 'Copied')
    else if ([field, copy, share, document.body].includes(document.activeElement)) {
      field.focus()
      field.select()
      copy.textContent = tr('Выделено', 'Selected')
    } else copy.textContent = tr('Не удалось', 'Copy failed')
    setTimeout(() => {
      if (action === id && field.value === link) copy.innerHTML = original
    }, 2500)
  }
  copy.innerHTML = original
  copy.onclick = async () => {
    const id = ++action
    try {
      await navigator.clipboard.writeText(link)
      feedback(id, true)
    } catch { feedback(id, false) }
  }
  if (share) share.onclick = async () => {
    const id = ++action
    copy.innerHTML = original
    try {
      await navigator.share(shareable() ? { url: link } : { text: ticket })
    } catch (error) {
      if (error?.name !== 'AbortError') feedback(id, false)
    }
  }
  if (qr) qr.onclick = () => showCode(field, icon, link)
}
