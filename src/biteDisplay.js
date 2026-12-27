import { tr } from './language.js'

// Only the angler's own rod can signal. A friend may be fishing right
// alongside, and a nibble sounds like a splash from either float.
export function biteDisplay(root) {
  root.innerHTML = '<kbd></kbd><b></b><i aria-hidden="true"><span></span><span></span><span></span></i>'
  const button = root.querySelector('kbd'), action = root.querySelector('b')
  return (fishing, hand) => {
    const cue = fishing?.cue
    if (!cue) {
      if (!root.hidden) root.hidden = true
      return
    }
    const pad = hand === 'pad', touch = hand === 'touch'
    let key, label
    if (cue === 'strike') {
      key = pad ? 'RT' : touch ? tr('Коснитесь', 'Tap') : tr('ЛКМ', 'Click')
      label = tr('Подсечь!', 'Strike!')
    } else if (cue === 'ease') {
      key = pad ? tr('Отпустите RT', 'Release RT') : tr('Отпустите', 'Release')
      label = tr('Ослабить леску', 'Ease off')
    } else {
      key = pad ? tr('Держите RT', 'Hold RT') : touch ? tr('Держите', 'Hold') : tr('Держите ЛКМ', 'Hold LMB')
      label = tr('Тянуть', 'Reel in')
    }
    const ticks = String(fishing.tension)
    if (root.dataset.cue !== cue) root.dataset.cue = cue
    if (root.dataset.tension !== ticks) root.dataset.tension = ticks
    if (button.textContent !== key) button.textContent = key
    if (action.textContent !== label) action.textContent = label
    if (root.hidden) root.hidden = false
  }
}
