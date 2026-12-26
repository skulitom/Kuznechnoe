import { Armchair, Bandage, Droplet, Footprints, Heart, Hourglass, Snowflake, Waves } from 'lucide'
import { english, tr } from './language.js'

function condition(h) {
  if (h.recovering) return [Hourglass, tr('Перевести дух', 'Catching your breath')]
  if (h.bleeding) return [Droplet, tr('Кровотечение', 'Bleeding')]
  if (h.bandaged) return [Bandage, tr('Повязка наложена', 'Bandaged')]
  if (h.cut) return [Bandage, tr('Порез', 'Cut')]
  return h.health < 100 ? [Armchair, tr('Ушиб', 'Bruised')] : [Heart, tr('Первая помощь', 'First aid')]
}

function footing(s) {
  return s.stuck === 'snow' ? [Snowflake, tr('Сугроб', 'Deep snow')] : [Waves, tr('Трясина', 'Deep mud')]
}

// One quiet sign, only while there's something to tend to. The whole
// indicator opens the same inventory page as the I key.
export function aidSign(app, s, aid, icon, open) {
  const button = document.createElement('button')
  button.id = 'firstAid'
  button.className = 'glass'
  button.hidden = true
  button.onclick = open
  app.append(button)
  let last
  return () => {
    const h = aid.status()
    const show = s.mode === 'walk' && (s.stuck || h.health < 100 || h.bleeding)
    if (!show) {
      button.hidden = true
      return
    }
    button.hidden = false
    const depth = Math.round(100 * (s.struggle || 0))
    const next = [english, h.health, h.bleeding, h.bandaged, h.restSeconds, s.stuck, depth].join()
    if (next === last) return
    last = next
    const [symbol, label] = condition(h), [surface, ground] = footing(s)
    button.title = [s.stuck && ground, h.health < 100 && label, tr('Инвентарь', 'Inventory')].filter(Boolean).join(' · ')
    button.setAttribute('aria-label', button.title + ' · ' + h.health + '/100')
    button.innerHTML = `${s.stuck ? `<span>${icon(surface, 19)}${icon(Footprints, 17)}<i style="--level:${depth}%"></i></span>` : ''}
      ${h.health < 100 || h.bleeding ? `<span class="${h.bleeding ? 'bleed' : ''}">${icon(symbol, 18)}${h.recovering ? h.restSeconds : h.health}<i style="--level:${h.health}%"></i></span>` : ''}
      <kbd>I</kbd>`
  }
}
