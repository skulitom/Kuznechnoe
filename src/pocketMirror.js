import {
  Armchair, Backpack, Bandage, BicepsFlexed, Binoculars, ChevronRight, CircleCheck, Droplet,
  Flashlight, Footprints, Hand, HardHat, Heart, Hourglass, Leaf, ShieldCheck, Snowflake, Waves,
} from 'lucide'
import { lookOf } from './bodyShape.js'
import { tired } from './climbPlay.js'
import { heldBy } from './fortPlan.js'
import { story } from './gameMode.js'
import { carried } from './items.js'
import { tr } from './language.js'
import { space } from './lostPlan.js'
import { jacketColor } from './partyPlayers.js'
import { helmets } from './powerHousePlan.js'
import { layTime, smartTime } from './remedy.js'
import { shoeNames } from './shoes.js'

export const mirrorTitle = () => tr('Зеркальце', 'Pocket mirror')

export function mirrorButton(icon) {
  return `<button class="mirrorButton" data-app="mirror" aria-keyshortcuts="V">
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      <g transform="rotate(32 24 21)" stroke="#ffc978" stroke-width="1.7">
        <path fill="#20615c" d="M21 30q2 5 0 11a3 3 0 0 0 6 0q-2-6 0-11"/>
        <ellipse cx="24" cy="18" rx="13" ry="15" fill="#20615c"/>
        <ellipse cx="24" cy="18" rx="10" ry="12" fill="#a6d8d5" stroke="#ffe2a6"/>
        <path d="M16 25l10-18m-7 21 10-18" stroke="#fff" stroke-opacity=".68"/>
        <path d="M20 34h8"/>
      </g>
      <path fill="#fff7cb" d="M12 3l1.5 6 5 1-5 1.5-1.5 6-1.5-6L5 10l5.5-1zM39 23l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
    </svg>
    <span><b>${mirrorTitle()}</b><small>${tr('Самочувствие и снаряжение', 'Status and equipment')}</small></span>
    <kbd class="hotkey">V</kbd>${icon(ChevronRight, 16)}
  </button>`
}

const paint = hex => '#' + hex.toString(16).padStart(6, '0')
const hats = {
  pompom: `<circle fill="#ffebc3" cx="50" cy="13" r="6"/>
    <path fill="currentColor" d="M28 39Q27 17 49 16T72 39"/>
    <path fill="#ffebc3" d="M26 35Q50 29 74 35V44Q50 39 26 44Z"/>`,
  ushanka: `<rect x="25" y="16" width="50" height="25" rx="12" fill="currentColor"/>
    <path fill="#674234" d="M24 53q-7-32 5-31l5 10h32l5-10q12-1 5 31l-7 1-1-13H32l-1 13z"/>
    <rect x="33" y="24" width="34" height="17" rx="5" fill="#966b42"/>`,
  cap: `<circle fill="currentColor" cx="50" cy="22" r="4"/>
    <path fill="currentColor" d="M26 42Q18 19 52 21T73 42Z"/>
    <path fill="#132536" opacity=".4" d="M30 42Q55 32 77 41T53 45Z"/>`,
  brim: `<path fill="currentColor" d="M28 40Q28 14 39 16h22q11-2 11 24"/>
    <path fill="#ffebc3" d="M28 33H72V40H28Z"/>
    <path fill="currentColor" d="M13 47q6-10 37-10t37 10q-40-7-74 0"/>`,
}

// Match the coat, hat and complexion friends see, including a borrowed hard hat.
function reflection(slot, helmet, hurt, resting) {
  const { skin, hair, hat } = lookOf(slot)
  return `<svg class="reflection" viewBox="0 0 100 108" aria-hidden="true" color="${paint(jacketColor(slot))}">
    <defs>
      <clipPath id="mirrorGlass"><circle cx="50" cy="51" r="42"/></clipPath>
      <linearGradient id="mirrorBrass" x2=".26" y2="1">
        <stop stop-color="#fee8ae"/><stop offset=".45" stop-color="#db9852"/><stop offset=".7" stop-color="#ffdc87"/><stop offset="1" stop-color="#926339"/>
      </linearGradient>
    </defs>
    <ellipse cx="50" cy="91" rx="30" ry="6" fill="#071b20" opacity=".32"/>
    <rect x="43" y="91" width="14" height="14" rx="5" fill="url(#mirrorBrass)"/>
    <circle cx="50" cy="51" r="48" fill="url(#mirrorBrass)"/>
    <circle cx="50" cy="51" r="45" fill="#21515a" stroke="#153f46"/>
    <circle cx="50" cy="51" r="43" fill="#f8e7ae"/>
    <g clip-path="url(#mirrorGlass)">
      <path fill="#a0dddd" d="M0 0H100V100H0Z"/><circle fill="#fff2be" cx="76" cy="30" r="12"/>
      <path fill="#649a9b" d="M0 46l29 14 54-15 17 2v53H0Z"/>
      <path fill="#2d6569" d="M0 80l18-42 5 15h-2l5 11 39 6 19-20 12 17 4 33H0Z"/>
      <path fill="currentColor" d="M13 98Q13 75 45 72H55Q87 75 87 98"/>
      <path fill="#2b3947" d="M33 70q17-7 34 0l-2 9-15 6-15-6z"/>
      <path stroke="#ffe9aa" stroke-width="2" fill="none" d="M35 76l15 6 15-6M50 82v12"/>
      <rect fill="${paint(hair)}" x="28" y="26" width="44" height="43" rx="16"/>
      <g fill="${paint(skin)}">
        <circle cx="29" cy="56" r="4"/><circle cx="71" cy="56" r="4"/>
        <rect x="30" y="34" width="40" height="41" rx="17"/>
      </g>
      <path d="M37 49l8-2M55 47l8 2" stroke="${paint(hair)}" stroke-width="2" stroke-linecap="round"/>
      <g fill="#282535">${resting ? '<path d="M38 55h7m10 0h7" stroke="#282535" stroke-width="2"/>' :
        '<ellipse cx="42" cy="55" rx="2.3" ry="3.5"/><ellipse cx="58" cy="55" rx="2.3" ry="3.5"/>'}</g>
      <g fill="#fff7db" opacity="${resting ? 0 : .9}"><circle cx="41" cy="54" r=".9"/><circle cx="57" cy="54" r=".9"/></g>
      <ellipse cx="50" cy="60" rx="3" ry="2" fill="#924630" opacity=".42"/>
      <path d="M44 65q6 ${hurt ? -3 : 5} 12 0" stroke="#76432e" stroke-width="2" stroke-linecap="round" fill="none"/>
      ${helmet ? `<path d="M24 39h3a23 23 0 0 1 46 0h3v4H24Z" fill="${paint(helmet.color)}"/>
        <path d="M44 36l1-20h10l1 20M26 40h48" fill="none" stroke="#513627" stroke-opacity=".28" stroke-width="2"/>` : hats[hat]}
      <path fill="#fff" opacity=".24" d="M40 4H52L4 71V53ZM66 4H62L8 79V84Z"/>
    </g>
    <path fill="#fff9ce" d="M12 13l1.5 7 7 2-7 1.5L12 31l-2-7.5L3 22l7-2zM90 68l1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/>
  </svg>`
}

const percent = n => Math.round(n * 100)
const remaining = seconds => ' · ' + Math.ceil(seconds) + tr(' с', 's')
function ailments(s, h) {
  const list = []
  if (h?.recovering) list.push([Hourglass, tr('Перевести дух', 'Catching your breath') + remaining(h.restSeconds)])
  if (h?.bleeding) list.push([Droplet, tr('Порез с кровотечением', 'Bleeding cut'), tr('Присядьте или попросите друга перевязать порез.', 'Sit down or ask a friend to bandage the cut.')])
  else if (h?.cut) list.push([Bandage, h.bandaged ? tr('Порез перевязан', 'Bandaged cut') : tr('Порез', 'Cut')])
  if (h?.bruised) list.push([Armchair, tr('Ушиб', 'Bruised'), tr('Сидя вы быстрее восстановите силы.', 'Sit down to recover faster.')])
  if (s.stuck) {
    const snow = s.stuck === 'snow'
    list.push([snow ? Snowflake : Waves, snow ? tr('В сугробе', 'Stuck in snow') : tr('В трясине', 'Stuck in mud'),
      tr('Присядьте или идите медленно. Помогут ', 'Crouch or walk slowly. Try ') + tr(...shoeNames[snow ? 'felt' : 'rubber']).toLowerCase() + '.'])
  }
  if (s.limp > 0) list.push([Footprints, tr('Хромота', 'Limping') + remaining(s.limp)])
  if (s.arms < tired) list.push([BicepsFlexed, tr('Устали руки', 'Tired arms'), tr('Отдохните на уступе.', 'Rest on a ledge.')])
  if (s.smart > 0) {
    const sore = s.sore === 'graze' ? tr('Ссадина', 'Grazed hand') : tr('Ожог крапивой', 'Nettle sting')
    const tending = s.laying < layTime
    list.push([Leaf, sore + (tending ? '' : remaining(s.smart * smartTime)), tending ?
      tr('Прикладываем подорожник.', 'Applying plantain.') : tr('Приложите лист подорожника.', 'Try a plantain leaf.')])
  }
  if (s.worn?.length) list.push([Leaf, tr('Репьи на одежде', 'Burs on clothes') + ' × ' + s.worn.length,
    tr('Стряхните их на прогулке.', 'Brush them off on your walk.')])
  return list
}

const rangefinder = s => s.sighted && s.binoculars && s.mode === 'walk' && !s.target && story()
function effects(s, bag, helmet) {
  const list = []
  if (helmet) list.push([HardHat, tr('Защита головы', 'Head protection'), tr('Каска смягчает удары камней.', 'Your helmet cushions falling rocks.')])
  if (s.shoes === 'rubber') list.push([Waves, tr('Проходимость', 'Sure footing'), tr('Легче идти вброд. В болоте ноги не вязнут.', 'Wade more easily and avoid getting stuck in bogs.')])
  if (s.shoes === 'felt') list.push([Snowflake, tr('Лёгкий шаг', 'Light step'), tr('Легче идти по снегу и песку.', 'Less drag in snow and sand.')])
  if (s.shoes === 'studs') list.push([Footprints, tr('Сцепление', 'Extra grip'), tr('Подошвы держат на льду и мокром камне.', 'Grip on ice and wet rock.')])
  if (s.padded) list.push([ShieldCheck, tr('Мягкая посадка', 'Soft landing'), tr('Подошвы смягчают падение.', 'Padded soles soften falls.')])
  if (rangefinder(s)) list.push([Binoculars, tr('Дальномер', 'Rangefinder'), tr('Видны расстояния до опор, колец и друзей.', 'See distances to anchors, rings and friends.')])
  if (bag.kerchief?.pocket) list.push([Bandage, tr('Бабушкин платок', 'Grandma’s handkerchief'), tr('Место для бинта', 'Dressing capacity') + ' +1'])
  if (s.tied) list.push([ShieldCheck, tr('На страховке', 'On belay'), tr('Друг держит верёвку.', 'A friend holds your rope.')])
  if (s.onShoulders) list.push([Hand, tr('На плечах у друга', 'Riding on a friend’s shoulders')])
  return list
}

function equipment(s, bag, helmet, used, slot) {
  const hand = carried(s, bag).find(item => item.held)
  const carrying = { log: tr('Бревно', 'Log'), stone: tr('Камень', 'Boulder'), car: tr('Машина', 'Car') }[s.hold]
  const cushion = s.fort?.list && heldBy(s.fort.list, slot) >= 0 && tr('Подушка', 'Cushion')
  const item = carrying || cushion || (s.offer === 'belay' && tr('Страховочная верёвка', 'Belay rope')) || hand?.name || tr('Ничего', 'Empty')
  const list = [[Hand, tr('В руках', 'In hand'), item]]
  if (helmet) list.push([HardHat, tr('На голове', 'Head'), tr('Каска', 'Helmet')])
  if (s.shoes) list.push([Footprints, tr('На ногах', 'Feet'), tr(...shoeNames[s.shoes])])
  list.push([Backpack, bag.pack ? tr('Рюкзак', 'Backpack') : tr('Карманы', 'Pockets'), used + ' / ' + space(bag)])
  if (s.flashlight) list.push([Flashlight, tr('Фонарик', 'Flashlight'), tr('Включён', 'On')])
  if (s.ride) list.push([Snowflake, tr('Еду', 'Riding'), s.ride.disc ? tr('Ледянка', 'Snow disc') : tr('Санки', 'Sled')])
  return list
}

export function pocketMirror({ s, bag, aid, icon, slot, used }) {
  const h = aid?.status(), helmet = helmets[s.helmet - 1]
  const harm = ailments(s, h), buffs = effects(s, bag, helmet)
  const spare = []
  if (s.sighted && !rangefinder(s)) spare.push([Binoculars, tr('Дальномер', 'Rangefinder'), tr('Поднимите бинокль на прогулке.', 'Raise the binoculars on a walk.')])
  if (bag.fitted('felt') && !s.padded) spare.push([ShieldCheck, tr('Мягкая посадка', 'Soft landing'), tr('Наденьте войлочные тапочки.', 'Put on your felt slippers.')])
  const meter = (shape, label, n) => `<div class="mirrorStat">${icon(shape, 15)}${label}<b>${n}%</b></div>
    <progress max="100" value="${n}" aria-label="${label}"></progress>`
  const rows = list => list.map(([shape, label, note]) =>
    `<div>${icon(shape, 17)}<div><b>${label}</b>${note ? `<small>${note}</small>` : ''}</div></div>`).join('')
  const treat = h?.bleeding && h.dressings && s.mode === 'walk' && !s.swimming && !s.climb
  return `<div class="mirrorReadout">
    ${reflection(slot, helmet, h?.health < 100 || s.smart, h?.recovering)}
    <div>
      ${h ? meter(Heart, tr('Здоровье', 'Health'), h.health) : ''}
      ${meter(BicepsFlexed, tr('Сила рук', 'Arm strength'), percent(s.arms ?? 1))}
      ${h ? `<div class="mirrorStat">${icon(Bandage, 15)}${tr('Бинты', 'Dressings')}<b>${h.dressings} / ${aid.capacity}</b></div>` : ''}
    </div>
  </div>
  <h3>${tr('Самочувствие', 'Condition')}</h3>
  <section class="mirrorNotes ${harm.length ? 'ailments' : ''}">
    ${harm.length ? rows(harm) : rows([[CircleCheck, tr('Всё в порядке', 'No ailments')]])}
    ${treat ? `<button data-bandage>${icon(Bandage, 16)}${tr('Перевязать', 'Bandage cut')}</button>` : ''}
    ${h && !h.dressings ? `<small>${tr('Бинты есть в аптеке на Юбилейной, 3.', 'Refill at the pharmacy at 3 Yubileynaya.')}</small>` : ''}
  </section>
  <h3>${tr('Снаряжение', 'Equipped')}</h3>
  <section class="mirrorGear">${equipment(s, bag, helmet, used, slot).map(([shape, label, value]) =>
    `<div>${icon(shape, 17)}<span>${label}</span><b>${value}</b></div>`).join('')}</section>
  <h3>${tr('Бонусы', 'Active benefits')}</h3>
  <section class="mirrorNotes">${buffs.length ? rows(buffs) : `<small>${tr('Сейчас бонусов нет.', 'No active bonuses.')}</small>`}</section>
  ${spare.length ? `<h3>${tr('Неактивные доработки', 'Inactive upgrades')}</h3><section class="mirrorNotes spare">${rows(spare)}</section>` : ''}`
}
