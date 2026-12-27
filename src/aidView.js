import {
  Armchair, Bandage, Bone, Compass, Droplet, DropletOff, Droplets, Dumbbell, EarOff, FastForward, Feather, Flame,
  Footprints, Heart, Hourglass, Infinity as InfinityIcon, Lasso, Leaf, Magnet, MoonStar, Orbit,
  Radiation, ShieldPlus, Skull, Snowflake,
  Split, ThermometerSnowflake, ThermometerSun, Virus, Waves, Wind, Zap,
} from 'lucide'
import { english, tr } from './language.js'

const effectNames = {
  infected: ['Заражение', 'Infected'],
  poisoned: ['Отравление', 'Poisoned'],
  brokenBone: ['Перелом', 'Broken bone'],
  bleeding: ['Порез с кровотечением', 'Bleeding cut'],
  frozen: ['Обморожение', 'Frozen'],
  burned: ['Ожог', 'Burned'],
  shocked: ['Удар током', 'Shocked'],
  splintered: ['Раздвоение', 'Splintered'],
  ringingEars: ['Звон в ушах', 'Ringing ears'],
  soaked: ['Промокли', 'Soaked'],
  stung: ['Ожог крапивой', 'Nettle sting'],
  dehydrated: ['Обезвоживание', 'Dehydrated'],
  dazed: ['Ошеломление', 'Dazed'],
  entangled: ['Запутались', 'Entangled'],
  contaminated: ['Загрязнение', 'Contaminated'],
  disoriented: ['Потеря ориентации', 'Disoriented'],
  feverish: ['Лихорадка', 'Feverish'],
  haste: ['Ускорение', 'Haste'],
  strongArms: ['Сильные руки', 'Strong Arms'],
  nightVision: ['Ночное зрение', 'Night Vision'],
  lightfoot: ['Лёгкий шаг', 'Lightfoot'],
  secondWind: ['Второе дыхание', 'Second Wind'],
  grounded: ['Заземление', 'Grounded'],
  attuned: ['В резонансе', 'Attuned'],
  tank: ['Танк', 'Tank'],
}
export const effectName = id => tr(...effectNames[id])

// Injuries first. Tank sits beside the remaining temporary HP.
export const timedSigns = [
  { id: 'poisoned', shape: Skull },
  { id: 'infected', shape: Virus },
  { id: 'brokenBone', shape: Bone },
  { id: 'shocked', shape: Zap },
  { id: 'splintered', shape: Split },
  { id: 'ringingEars', shape: EarOff },
  { id: 'soaked', shape: Droplets },
  { id: 'dehydrated', shape: DropletOff },
  { id: 'dazed', shape: Orbit },
  { id: 'entangled', shape: Lasso },
  { id: 'contaminated', shape: Radiation },
  { id: 'disoriented', shape: Compass },
  { id: 'feverish', shape: ThermometerSun },
  { id: 'haste', shape: FastForward, benefit: true },
  { id: 'strongArms', shape: Dumbbell, benefit: true },
  { id: 'nightVision', shape: MoonStar, benefit: true },
  { id: 'lightfoot', shape: Feather, benefit: true },
  { id: 'secondWind', shape: Wind, benefit: true },
  { id: 'grounded', shape: Magnet, benefit: true },
  { id: 'attuned', shape: InfinityIcon, benefit: true },
  { id: 'tank', shape: ShieldPlus, benefit: true },
]

export function temperatureSign(strain, injury, risk) {
  const load = Math.abs(strain)
  const side = load >= 10 ? strain < 0 ? 'cold' : 'heat' : risk || injury
  if (!side) return
  const severe = load >= 80 || injury === side
  if (side === 'cold') return [ThermometerSnowflake, severe ? effectName('frozen') : tr('Замерзаете', 'Freezing'), side]
  return [Flame, severe ? effectName('burned') : tr('Перегрев', 'Overheating'), side]
}

function condition(h) {
  if (h.recovering) return [Hourglass, tr('Перевести дух', 'Catching your breath')]
  if (h.bleeding) return [Droplet, effectName('bleeding')]
  if (h.bandaged) return [Bandage, tr('Повязка наложена', 'Bandaged')]
  if (h.cut) return [Bandage, tr('Порез', 'Cut')]
  return h.bruised ? [Armchair, tr('Ушиб', 'Bruised')] : [Heart, tr('Здоровье', 'Health')]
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
  const veil = document.createElement('div')
  veil.id = 'exposureEdge'
  veil.setAttribute('aria-hidden', 'true')
  veil.hidden = true
  app.append(veil, button)
  let last
  return () => {
    const h = aid.status()
    const strain = s.thermal?.strain ?? 0, load = Math.abs(strain)
    const maxHealth = h.maxHealth ?? 100
    const showHealth = h.health < maxHealth || maxHealth < 100 || h.bleeding
    const stung = s.sore === 'sting' && s.smart > 0
    const show = s.mode === 'walk' && (load >= 10 || s.stuck || showHealth || stung || h.effects)
    veil.hidden = !show || load <= 20
    if (!show) {
      button.hidden = true
      return
    }
    button.hidden = false
    const depth = Math.round(100 * (s.struggle || 0))
    const next = [english, h.health, maxHealth, h.bleeding, h.bandaged, h.cut, h.restSeconds, h.exposure, h.bruised, s.stuck, depth, stung,
      Math.trunc(strain), h.bonusHealth, h.effects && Object.keys(h.effects)].join()
    if (next === last) return
    last = next
    const [symbol, label] = condition(h), [surface, ground] = footing(s)
    const [shape, feel, warning] = temperatureSign(strain, h.exposure) ?? []
    const active = timedSigns.filter(sign => h.effects?.[sign.id])
    if (stung) active.unshift({ id: 'stung', shape: Leaf })
    const icons = active.map(sign => {
      const mark = icon(sign.shape, active.length > 2 ? 14 : 18)
      return sign.benefit ? mark : `<span class="bleed">${mark}</span>`
    }).join('')
    const extra = h.bonusHealth ? ' +' + h.bonusHealth : ''
    if (!veil.hidden) {
      veil.className = warning
      veil.style.opacity = ((load - 20) / 100).toFixed(2)
    }
    button.title = [feel, s.stuck && ground, showHealth && label, ...active.map(sign => effectName(sign.id)),
      tr('Инвентарь', 'Inventory')].filter(Boolean).join(' · ')
    button.setAttribute('aria-label', button.title + ' · ' + h.health + '/' + maxHealth + extra)
    button.innerHTML = `${s.stuck ? `<span>${icon(surface, 19)}${icon(Footprints, 17)}<i style="--level:${depth}%"></i></span>` : ''}
      ${showHealth ? `<span class="${h.bleeding ? 'bleed' : ''}">${icon(symbol, 18)}${h.recovering ? h.restSeconds : h.health}<i style="--level:${100 * h.health / maxHealth}%"></i></span>` : ''}
      ${warning ? `<span class="${warning}">${icon(shape, 18)}<i style="--level:${load}%"></i></span>` : ''}
      ${active.length ? `<span>${icons}${extra}</span>` : ''}
      <kbd>I</kbd>`
  }
}
