import { Armchair, Bandage, Droplet, Footprints, Heart, Hourglass, Snowflake, Waves } from 'lucide'
import { english, tr } from './language.js'
import { shoeNames } from './shoes.js'

function condition(h) {
  if (h.recovering) return [Hourglass, tr('Перевести дух', 'Catching your breath')]
  if (h.bleeding) return [Droplet, tr('Кровотечение', 'Bleeding')]
  if (h.bandaged) return [Bandage, tr('Повязка наложена', 'Bandaged')]
  if (h.cut) return [Bandage, tr('Порез', 'Cut')]
  return h.health < 100 ? [Armchair, tr('Ушиб', 'Bruised')] : [Heart, tr('Первая помощь', 'First aid')]
}

function footing(s) {
  return s.stuck === 'snow' ? [Snowflake, tr('Сугроб', 'Deep snow'), 'felt'] : [Waves, tr('Трясина', 'Deep mud'), 'rubber']
}

export function careCard(s, aid, icon) {
  if (!aid) return ''
  const h = aid.status(), [symbol, label] = condition(h)
  const [surface, ground, pair] = footing(s)
  const advice = h.recovering ? tr('Передохните.', 'Take a breather.') :
    h.bleeding ? tr('Перевяжите порез или присядьте отдохнуть. Можно попросить друга о перевязке. На бегу кровь идёт сильнее.', 'Bandage the cut or sit down to rest. You can also face a friend to ask for help. Running makes it bleed faster.') :
    h.health < 100 ? tr('Сидя вы быстрее придёте в себя.', 'Sit down to recover faster.') : ''
  const action = s.mode === 'walk' && h.bleeding && h.dressings && !s.swimming && !s.climb
  return `<section class="item care">
    ${s.stuck ? `<div class="entry">${icon(surface, 24)}<div><b>${ground}</b>
      <small>${tr('Идите медленно или присядьте, чтобы выбраться.', 'Walk slowly or crouch to work free.')} ${tr('Помогут', 'Try')} · ${tr(...shoeNames[pair])}</small></div></div>` : ''}
    <div class="entry">${icon(symbol, 24)}<div><b>${label} · ${h.health}/100</b>
    ${advice ? `<small>${advice}</small>` : ''}
    <small>${tr('Бинты', 'Dressings')} × ${h.dressings}${h.dressings < (aid.capacity ?? 2) ? tr(' · Пополнить у кассы в аптеке на Юбилейной, 3', ' · Refill at the pharmacy counter, 3 Yubileynaya') : ''}</small></div></div>
    ${action ? `<div class="itemActions"><button data-bandage>${icon(Bandage, 16)}${tr('Перевязать', 'Bandage cut')}</button></div>` : ''}
  </section>`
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
