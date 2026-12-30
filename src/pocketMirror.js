import { apparelName, isApparel } from './apparel.js'
import { tokenArt } from './collection.js'
import { craftArt } from './craftArt.js'
import { craftStep, projectIds } from './craftPlan.js'
import {
  PanelsTopLeft, Navigation, PackageOpen, Search, FlagTriangleRight, Fish, CookingPot, ShoppingBasket,
  Backpack, Bandage, BicepsFlexed, Binoculars, BookOpen, Check, Crosshair, PawPrint, ChevronDown, CircleCheck, Coffee, Droplet, Ear, Flower2,
  Flashlight, Footprints, Hand, HardHat, Heart, HeartCrack, Hourglass, IceCreamCone, Leaf, MapPinned, Thermometer, Wallet, Watch, ShieldCheck, Shirt, Snowflake, Sun, Waves,
} from 'lucide'
import { effectName, temperatureSign, timedSigns } from './aidView.js'
import { armSaving, hastePercent, reliefSeconds, restSeconds, tankHP } from './ailments.js'
import { lookOf } from './bodyShape.js'
import { tired } from './climbPlay.js'
import { bagArt } from './bagArt.js'
import { clips } from './wornTools.js'
import { equipmentPortrait, garmentArt } from './equipmentPortrait.js'
import { heldBy } from './fortPlan.js'
import { story } from './gameMode.js'
import { allGarments, garments, outfitIds, summerTee, wornGarment } from './garments.js'
import { hatColor, hatIds, hatNotes, wornHat } from './hats.js'
import { baseResistance, outdoorMinimum, resistance, resistanceNote, protectionChange, sprintPenalty } from './resistance.js'
import { carried, titleOf } from './items.js'
import { deckId } from './tapeList.js'
import { tr } from './language.js'
import { packedGear, space } from './lostPlan.js'
import { jacketColor } from './partyPlayers.js'
import { heldHelmet, helmets } from './powerHousePlan.js'
import { layTime, smartTime } from './remedy.js'
import { canChangeShoes, layerNotes, shoeNames, shoeNotes, shoeRack, starterPairs } from './shoes.js'

export const mirrorTitle = () => tr('Зеркальце', 'Pocket mirror')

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
function reflection(slot, hat, helmet, hurt, resting, top) {
  const { skin, hair } = lookOf(slot)
  return `<svg class="reflection" viewBox="0 0 100 108" aria-hidden="true" color="${paint(allGarments[top]?.color ?? jacketColor(slot))}">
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
      ${top === summerTee.id ? `<path fill="${paint(summerTee.stripe)}" d="M33 71Q50 91 67 71ZM16 84h68v4H16Z"/>
        <path stroke="${paint(summerTee.trim)}" stroke-width="2" d="M22 91h56"/>` :
        `<path fill="#2b3947" d="M33 70q17-7 34 0l-2 9-15 6-15-6z"/>
        <path stroke="#ffe9aa" stroke-width="2" fill="none" d="M35 76l15 6 15-6M50 82v12"/>`}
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
        <path d="M44 36l1-20h10l1 20M26 40h48" fill="none" stroke="#513627" stroke-opacity=".28" stroke-width="2"/>`
        : hat ? `<g color="${paint(hatColor(hat))}">${hats[hat]}</g>` : ''}
      <path fill="#fff" opacity=".24" d="M40 4H52L4 71V53ZM66 4H62L8 79V84Z"/>
    </g>
    <path fill="#fff9ce" d="M12 13l1.5 7 7 2-7 1.5L12 31l-2-7.5L3 22l7-2zM90 68l1 5 5 1-5 1-1 5-1-5-5-1 5-1z"/>
  </svg>`
}

const effectAdvice = {
  infected: [
    `Заражение вдвое замедляет заживление. Без лечения через минуту начнётся лихорадка. Брусника или морс сократят заражение на ${reliefSeconds} с. Телепортация раздвоит вас. Поможет заземление на подстанции.`,
    `The mysterious virus halves healing. Untreated, it causes fever after a minute. Lingonberries or berry mors cut ${reliefSeconds}s off the timer. Teleporting splits you in two.`,
  ],
  poisoned: ['Трясина отнимает 1 ед. здоровья в секунду до 35. Минеральная вода снимает отравление.',
    'Bog poisoning drains 1 HP per second down to 35 HP. Mineral water clears it.'],
  brokenBone: [
    `После падения скорость снижена на 30%. Молоко или кефир ускорят заживление на ${reliefSeconds} с.`,
    `The fall slows you by 30%. Milk or kefir shortens recovery by ${reliefSeconds}s.`,
  ],
  shocked: ['Хватка ослабла вдвое. Фонарик барахлит. Телепортация раздвоит вас. Поможет заземление на подстанции.',
    'Grip and arm recovery are halved. Your flashlight may cut out. Teleporting splits you in two. Ground yourself at the substation.'],
  splintered: ['Карта доставила вас дважды. Присядьте на скамейку, чтобы быстрее прийти в себя. Затем вы увидите аномалии и снова сможете телепортироваться.',
    'The map delivered you twice. Sit on a bench to recover faster. Then you can see anomalies and teleport again.'],
  ringingEars: ['После близкого взрыва звуки приглушены. Слух вернётся сам. Ушанка вдвое сокращает время восстановления.',
    'A nearby blast muffled your hearing. It will clear on its own. An ushanka halves recovery time.'],
  soaked: ['Быстрее мёрзнете и остываете. Удар током отнимет 8 ед. здоровья. Обсохните в помещении или у костра.',
    'You get cold faster but also shed excess heat faster. A shock costs 8 HP. Dry off indoors or by a campfire.'],
  dehydrated: ['После долгого бега в жару силы рук возвращаются вдвое медленнее. Выпейте воды, сока или чаю.',
    'Sprinting in the sun has halved arm recovery. Drink water, juice or tea.'],
  dazed: ['После падения или близкого взрыва нельзя бежать и быстро карабкаться. Каска защищает от ошеломления.',
    'A hard fall or close blast knocked you off balance. You can still walk and climb slowly. A helmet prevents this.'],
  entangled: ['Репьи замедляют вас на 40%. Снимите их с одежды или искупайтесь.',
    'Burdock slows you by 40%. Pull off the burs or go for a swim.'],
  contaminated: ['Максимум здоровья падает до 80. Через порез можно заразиться. Выйдите из прохода и подождите или примите душ дома. Защитит куртка с медной подкладкой.',
    'Maximum HP can drop to 80. Bleeding cuts can get infected. Leave the aisle and wait or shower at home. A copper-lined jacket protects you.'],
  disoriented: ['После поворота ручки станка компас сбился. Сверяйтесь с картой, пока стрелка не придёт в норму.',
    'Turning the workshop dial threw off your compass. You can still trust the map.'],
  feverish: ['Из-за лихорадки вы острее чувствуете жару и холод. На подъём уходит на 25% больше сил. Помогут брусника или морс.',
    'Fever makes you more sensitive to heat and cold. Climbing takes 25% more effort. Try lingonberries or berry mors.'],
  haste: [`Шоколад или кофе ускоряют ходьбу и бег на ${hastePercent}%.`, `Chocolate or coffee boosts walking and running speed by ${hastePercent}%.`],
  strongArms: [`После сытного обеда на подъём уходит на ${armSaving}% меньше сил.`,
    `A protein-rich meal cuts climbing stamina use by ${armSaving}%.`],
  nightVision: ['Черника или травяной чай помогают различать детали в темноте.',
    'Blueberries or herbal tea help you see detail in the dark.'],
  lightfoot: ['После земляники или малины шаги тише. К птицам и зверям можно подойти ближе.',
    'Strawberries or raspberries soften your steps. You can get closer to wildlife.'],
  secondWind: [`Отдохните ${restSeconds} с на скамейке или в кровати. Силы рук возвращаются вдвое быстрее.`,
    `Rest on a bench or bed for ${restSeconds}s. Arm stamina recovers twice as fast.`],
  grounded: ['Заземление на подстанции защищает от ударов током. На провода под напряжением лезть нельзя.',
    'The substation grounding pulse blocks shocks. Live equipment is still off limits.'],
  attuned: ['Разверните синюю петлю из копирки. Ищите следы на перроне, у весов в карьере и у мастерской.',
    'Approach a loop of carbon paper and unfold it. Look on the platform, by the quarry scales and outside the Fold.'],
  tank: [`Пельмени или рыба с костра дают ${tankHP} временных ед. здоровья. Они расходуются первыми.`,
    `Pelmeni or campfire fish give ${tankHP} temporary HP. These absorb damage first.`],
}
const remaining = seconds => ' · ' + Math.ceil(seconds) + tr(' с', 's')
function ailments(s, h) {
  const list = []
  if (h?.recovering) list.push([Hourglass, tr('Перевести дух', 'Catching your breath') + remaining(h.restSeconds),
    tr('Перерыв оформлен. По окончании — 35 ед. здоровья.', 'Emergency break approved. Return with 35 HP.')])
  if (h?.bleeding) list.push([Droplet, effectName('bleeding'),
    tr('Присядьте или перевяжите порез. На бегу кровь идёт сильнее. Гематоген вдвое сократит оставшееся время кровотечения.',
      'Sit down or ask a friend to bandage the cut. Running increases blood loss. Hematogen halves the remaining bleeding time.')])
  else if (h?.bandaged) list.push([Bandage, tr('Порез перевязан', 'Bandaged cut'),
    tr('Кровотечение остановлено. Бинт выполнил план.', 'Bleeding stopped. The dressing met its quota.')])
  else if (h?.cut) list.push([Bandage, tr('Порез', 'Cut')])
  if (h?.bruised) list.push([HeartCrack, tr('Ушиб', 'Bruised'), h.recovering || h.cut
    ? tr('Сидя силы вернутся быстрее.', 'Sit down to recover faster.')
    : tr('Сидя силы вернутся быстрее. Скамейки числятся медоборудованием.', 'Sit down to recover faster. Benches qualify as medical equipment.')])
  if (s.stuck) {
    const snow = s.stuck === 'snow'
    list.push([snow ? Snowflake : Waves, snow ? tr('В сугробе', 'Stuck in snow') : tr('В трясине', 'Stuck in mud'),
      s.poleGrade === 2 ? tr('Нажмите прыжок, чтобы оттолкнуться посохом.', 'Press Jump to push free with your pole.') :
      tr('Присядьте или идите медленно. Помогут ', 'Crouch or walk slowly. Try ') + tr(...shoeNames[snow ? 'felt' : 'rubber']).toLowerCase() + '.'])
  }
  if (s.limp > 0) list.push([Footprints, tr('Хромота', 'Limping') + remaining(s.limp)])
  if (s.arms < tired) list.push([BicepsFlexed, tr('Устали руки', 'Tired arms'), tr('Отдохните на уступе.', 'Rest on a ledge.')])
  if (s.smart > 0) {
    const sore = s.sore === 'graze' ? tr('Ссадина', 'Grazed hand') : effectName('stung')
    const tending = s.laying < layTime
    list.push([Leaf, sore + (tending ? '' : remaining(s.smart * smartTime)), tending ?
      tr('Прикладываем подорожник.', 'Applying plantain.') : story() && s.sore === 'sting' ?
      tr('Хватка и восстановление сил рук слабее на 25%. Приложите лист подорожника. Гетры защищают от крапивы.',
        'Grip and arm recovery are down 25%. Apply a plantain leaf. Gaiters prevent stings.') :
      tr('Приложите лист подорожника.', 'Try a plantain leaf.')])
  }
  if (s.worn?.length && !h?.effects?.entangled) list.push([Flower2, tr('Репьи на одежде', 'Burs on clothes') + ' × ' + s.worn.length,
    tr('Стряхните их на прогулке.', 'Brush them off on your walk.')])
  return list
}

const rangefinder = s => s.sighted && s.binoculars && s.mode === 'walk' && !s.target && story()
const craftIcon = { light: Flashlight, pouch: Backpack, pole: Footprints, tracker: PawPrint, signal: PawPrint, laser: Crosshair, ledger: Wallet, guide: BookOpen,
  organizer: PanelsTopLeft, finder: Navigation, wraps: Hand, pads: ShieldCheck, sling: Backpack,
  roll: PackageOpen, viewer: Search, flask: Droplet, bite: Fish, beacon: FlagTriangleRight, diary: PawPrint,
  cleats: Footprints, creel: ShoppingBasket, cookbook: CookingPot, fins: Waves, guard: CookingPot, scope: Binoculars }
function characterBenefits(s, bag, helmet) {
  const list = []
  for (const id of projectIds) {
    const step = craftStep(id, bag.craftGrade?.(id))
    if (id === 'cleats' && !s.cleatsGrade) continue
    if (step && (id !== 'light' || s.flashlight) && (id !== 'laser' || s.laserOn) && (id !== 'viewer' || s.viewerGrade)) list.push([craftIcon[id],
      tr(...step.name), tr(...step.effect)])
  }
  if (helmet) list.push([HardHat, tr('Защита головы', 'Head protection'), gearNote('helmet')])
  if (s.shoes === 'rubber') list.push([Waves, tr('Проходимость', 'Sure footing'), tr('Легче идти вброд. В болоте ноги не вязнут.', 'Wade more easily and avoid getting stuck in bogs.')])
  if (s.shoes === 'felt') list.push([Snowflake, tr('Лёгкий шаг', 'Light step'), gearNote('felt')])
  if (s.shoes === 'studs') list.push([Footprints, tr('Сцепление', 'Extra grip'), tr('Подошвы держат на льду и мокром камне.', 'Grip on ice and wet rock.')])
  if (s.padded) list.push([ShieldCheck, tr('Мягкая посадка', 'Soft landing'), tr('Подошвы смягчают падение.', 'Padded soles soften falls.')])
  for (const [id, shape] of [['coat', Shirt], ['hands', Hand], ['legs', ShieldCheck]]) {
    if (bag.layer(id)) list.push([shape, gearName(id, bag), gearNote(id, bag)])
  }
  if (rangefinder(s)) list.push([Binoculars, tr('Дальномер', 'Rangefinder'), tr('Видны расстояния до опор, колец и друзей.', 'See distances to anchors, rings and friends.')])
  if (bag.visits?.pocket) list.push([Bandage, tr('Бинты · +1', 'Dressings · +1'),
    tr('Бабушка показала, как сложить бинты, чтобы влез ещё один.', 'Grandma showed me how to fold the dressings to fit a spare.')])
  if (s.tied) list.push([ShieldCheck, tr('На страховке', 'On belay'), tr('Друг держит верёвку.', 'A friend holds your rope.')])
  if (s.onShoulders) list.push([Hand, tr('На плечах у друга', 'Riding on a friend’s shoulders')])
  return list
}

function equipment(s, bag, used, slot, items) {
  const hand = items.find(item => item.held)
  const carrying = { log: tr('Бревно', 'Log'), stone: tr('Камень', 'Boulder'), car: tr('Машина', 'Car') }[s.hold]
  const cushion = s.fort?.list && heldBy(s.fort.list, slot) >= 0 && tr('Подушка', 'Cushion')
  const item = carrying || cushion || (s.offer === 'belay' && tr('Страховочная верёвка', 'Belay rope')) || hand?.name || tr('Ничего', 'Empty')
  const heldArt = hand && item === hand.name && bagArt(hand)
  const list = [[Hand, tr('В руках', 'In hand'), item, heldArt]]
  list.push([Backpack, bag.pack ? tr('Рюкзак', 'Backpack') : tr('Карманы', 'Pockets'), used + ' / ' + space(bag)])
  if (s.flashlight) list.push([Flashlight, tr('Фонарик', 'Flashlight'), tr('Включён', 'On')])
  if (s.ride) list.push([Snowflake, tr('Еду', 'Riding'), s.ride.disc ? tr('Ледянка', 'Snow disc') : tr('Санки', 'Sled')])
  return list
}

function gearArt(helmet, shoes) {
  const boot = { rubber: '#718762', felt: '#e6c4a0', studs: '#b6734b', street: '#ad704b' }[shoes]
  const art = {
    head: `<path fill="${helmet && paint(helmet.color)}" d="M5 24a15 15 0 0 1 30 0l3 1v3Q20 31 2 28v-3z"/>
      <path d="M16 21l1-14h6l1 14M6 24h28" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
      <path d="M6 29q11 10 29 0" fill="#3c342b"/>`,
    back: `<rect x="15" y="2" width="10" height="7" rx="3" fill="none" stroke="#e3ba7e" stroke-width="3"/>
      <rect x="3" y="20" width="34" height="15" rx="4" fill="#b18a54"/>
      <rect x="7" y="6" width="26" height="32" rx="7" fill="#548880"/>
      <rect x="8" y="6" width="24" height="12" rx="5" fill="#89b4a0"/>
      <rect x="11" y="23" width="18" height="12" rx="3" fill="#326261"/>
      <path d="M12 15v6m16-6v6m-8 4v4" stroke="#ffce81" stroke-width="3"/>`,
    feet: `<g transform="rotate(-11 20 21)">
      <path d="M5 8h17v12q2 4 9 5 6 1 6 7H4Z" fill="${boot}"/>
      <path d="M4 32h33v4H4z" fill="#54392f"/>
      <path d="M4 8h19m-7 9h6m-6 4h6m-4 4h7" stroke="${shoes === 'rubber' ? '#ffca64' : '#fff3d4'}" stroke-width="2.5"/>
      ${shoes === 'studs' ? '<path d="M8 37h4m13 0h4" stroke="#e0dcd7" stroke-width="3"/>' : ''}
    </g>`,
  }
  return id => `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${art[id]}</svg>`
}

const basic = {
  starterGloves: [apparelName('starterGloves'), ['Мягкая шерсть, полосатые манжеты.', 'Soft wool with striped cuffs.']],
  starterBoots: [apparelName('starterBoots'), shoeNotes.street],
  token: [['Шахтёрский жетон', 'Miner’s token'], ['Латунь · 7–20', 'Brass · 7–20']],
  watch: [['Наручные часы', 'Wristwatch'], ['Показывают время.', 'Shows the current time.']],
  light: [['Фонарик', 'Flashlight'], ['Закрепите фонарик и нажмите F.', 'Clip it on and press F to use.']],
  helmet: [['Каска', 'Helmet'], ['Смягчает удары камней.', 'Cushions falling rocks.']],
  backpack: [['Рюкзак', 'Backpack'], ['В рюкзаке ещё десять мест для вещей.', 'Your backpack adds ten spaces for items.']],
}
const lined = (id, bag) => id === 'coat' && bag?.fitted('coat')
const gearName = (id, bag) => tr(...(apparelName(id, bag) ?? craftStep(id, bag?.craftGrade?.(id))?.name ?? basic[id][0]))
export const inspectionName = id => isApparel(id) || basic[id] ? gearName(id) : titleOf(id)
function gearNote(id, bag) {
  if (allGarments[id]) return story() && garments[id] ? tr(...resistanceNote(id)) : ''
  if (id === 'helmet' && story()) return tr('Смягчает удары камней и защищает от ошеломления.', 'Cushions falling rocks and keeps you from getting dazed.')
  if (lined(id, bag)) return tr(...resistanceNote(bag.hatchMask === 3 ? 'balanced' : 'lined')) + ' · ' +
    tr('Смягчает падения и защищает от загрязнения.', 'Cushions falls and prevents contamination.')
  return tr(...(craftStep(id, bag?.craftGrade?.(id))?.effect ?? basic[id]?.[1] ?? layerNotes[id] ?? shoeNotes[id] ?? hatNotes[id]))
}

const lightArt = (id, bag) => id === 'light' && bag.craftGrade?.(id) && craftArt(id, bag.craftGrade(id))

// Use the same art on either side of the inventory. The helmet keeps the
// colour of the particular one the player borrowed.
export function gearCells(s, bag, slot) {
  return packedGear(s, bag).map(entry => {
    const { id, wear } = entry
    const art = id === 'token' ? tokenArt : lightArt(id, bag) || garmentArt(id, slot, bag.hasLayer(id)) || gearArt(helmets[s.packedHelmet - 1], id)(wear)
    const item = { ...entry, name: gearName(id, bag), use: gearNote(id, bag), art, key: bag.slotFor(id), held: id === s.apparel }
    return { ...item, items: [item] }
  })
}

function wardrobe({ s, bag, slot, icon, hat, helmet, hurt, resting, portraitReady }) {
  const empty = tr('Пусто', 'Empty'), draw = gearArt(helmet, bag.shoes)
  const gear = bag.wornTools(), available = clips()
  const walking = s.mode === 'walk' ? '' : 'disabled'
  const putButton = (id, name = '', off = walking) => `<button data-put="${id}" ${off}>${tr('Положить', 'Drop')}${name}</button>`
  function accessory(place, label, shape, hint = '') {
    const id = gear[place], wrist = place === 'watch', torch = place === 'light'
    const name = tool => basic[tool] ? gearName(tool, bag) : titleOf(tool)
    const choices = available[place].filter(tool => tool !== id && (tool === 'lens' ? bag.lenses : basic[tool] ? bag.owned(tool) : bag.amount(tool)))
    const pick = choices.map(tool => `<button data-clip="${tool}">${tr('Закрепить · ', 'Equip · ')}${name(tool)}</button>`)
    if (id) pick.push(`<button data-clip="">${tr('Снять', 'Unclip')}</button>`)
    if (basic[id]) pick.push(putButton(id))
    let use = ''
    if (id === 'light') {
      use = `<button data-light aria-pressed="${!!s.flashlight}">${s.flashlight ? tr('Выключить', 'Switch off') : tr('Включить', 'Switch on')}</button>`
      if (bag.craftGrade?.('laser')) use += `<button data-laser aria-pressed="${!!s.laserOn}" ${walking}>${s.laserOn ? tr('Убрать указку', 'Stow laser') : tr('Взять указку', 'Use laser')}</button>`
      hint = gearNote(id, bag)
    } else if (id === 'lens') {
      hint = tr('Нажмите колёсико мыши или B.', 'Middle-click or press B.')
      use = `<button data-use="lens" ${walking}>${s.binoculars ? tr('Опустить', 'Lower') : tr('Посмотреть', 'Look through')}</button>`
    } else if (id && !basic[id]) {
      if (id === 'whistle') {
        hint = tr('Нажмите колёсико мыши, чтобы свистнуть.', 'Middle-click to whistle.')
        use = `<button data-eat="whistle" ${walking}>${tr('Свистнуть', 'Whistle')}</button>`
      }
      if (wrist || place === 'map') use = `<button data-use="${wrist ? 'dial' : 'map'}" ${walking}>${wrist ? tr('Открыть прогноз', 'Open forecast') : tr('Открыть карту', 'Open map')}</button>`
    }
    const inspect = id && !basic[id] ? `<button data-inspect="${id}">${wrist ? tr('Детали прибора', 'Device parts') : tr('Об этом предмете', 'Item actions')}</button>` : ''
    const face = wrist && id ? `<button type="button" class="watchFace" data-use="wrist"
      title="${tr('Поднять руку', 'Raise wrist')}" ${walking} data-watch></button>` : ''
    const controls = pick.length ? `${face}<div class="mirrorPairs">${use}${inspect}${pick.join('')}</div>` : ''
    const art = id && (lightArt(id, bag) || garmentArt(id, slot, torch && !!s.flashlight) || bagArt({ id }))
    return [place, shape, label, id && name(id), hint, controls, art, id]
  }
  function compare(from, to) {
    if (!story()) return ''
    const { cold, heat } = protectionChange(from, to)
    const badge = (amount, shape, label) => !amount ? '' : `<i class="${amount > 0 ? 'plus' : 'minus'}"
      role="img" aria-label="${label} ${amount > 0 ? '+' : ''}${amount}">${icon(shape, 14)}${amount > 0 ? '+' : ''}${amount}</i>`
    return cold || heat ? `<small class="gearDelta">${badge(cold, Snowflake, tr('Мороз', 'Cold'))}${badge(heat, Sun, tr('Жара', 'Heat'))}</small>` : ''
  }
  function clothing(id, label, shape, part) {
    const free = canChangeShoes(s), on = part && bag.layer(id)
    const layer = part && bag.hasLayer(id) ? `<button data-layer="${id}" ${free ? '' : 'disabled'}>${on ? tr('Снять', 'Take off') : tr('Надеть · ', 'Put on · ') + gearName(id, bag)}</button>` : ''
    // Canvas and gaiters can cover a garment. Boots and gloves swap as pairs.
    const owned = part ? outfitIds[part].filter(piece => bag.ownsGarment(piece)) :
      [starterPairs[id]].filter(piece => bag.wears(piece) || bag.packed(piece))
    if (id === 'feet') owned.push(...['trainers', ...shoeRack.map(pair => pair.id)].filter(bag.hasPair))
    if (id === 'hands' && bag.hasLayer(id)) owned.push(id)
    const current = part ? wornGarment(bag, part) : bag.wornPair(id), equipped = on ? id : current
    const picture = piece => garmentArt(piece, slot, bag.hasLayer(piece)) || gearArt(helmet, piece)(id)
    const pieces = current ? [current, ...owned.filter(piece => piece !== current)] : owned
    const choices = !pieces.length ? '' : `<div class="outfitChoices">${pieces.map(piece => {
      const worn = piece === current
      const bonus = compare(current, worn ? null : piece)
      const action = worn ? tr('Снять · ', 'Take off · ') : ''
      const control = part ? `data-outfit="${part}" data-piece="${piece}"` : id === 'feet' ? `data-shoes="${piece}"`
        : piece === 'hands' ? 'data-layer="hands"' : `data-clip="${worn ? '' : piece}"`
      return `<button ${control} aria-pressed="${worn}" ${free ? '' : 'disabled'}>
        ${picture(piece)}<span>${action}${gearName(piece, bag)}${bonus}</span>${worn ? icon(Check, 14) : ''}</button>`
    }).join('')}</div>`
    const drops = [on && id, current].filter(Boolean)
    const put = drops.length ? `<div class="mirrorPairs">${drops.map(piece =>
      putButton(piece, on ? ' · ' + gearName(piece, bag) : '', free ? '' : 'disabled')).join('')}</div>` : ''
    const item = equipped && gearName(equipped, bag)
    const art = equipped && picture(equipped)
    const note = pieces.length && !free ? tr('Переоденься, стоя на земле.', 'Stand on the ground to change clothes.')
      : equipped && (on || !part && equipped !== starterPairs[id]) && gearNote(equipped, bag)
    return [id, shape, label, item, note, layer + choices + put, art, equipped]
  }
  function equipment(place, shape, label, id, owned, worn, tip) {
    const action = owned ? `<button data-clip="${worn ? '' : id}">${worn ? tr('Снять', 'Take off') : tr('Надеть · ', 'Put on · ') + gearName(id)}</button>` : ''
    const mounted = place === 'back' && worn && bag.receiver
    const receiver = mounted ? `<button data-inspect="${deckId}">♫ · ${tr('Приёмник', 'Receiver')}</button>` : ''
    const controls = worn ? `<div class="mirrorPairs">${receiver}${action}${putButton(id)}</div>` : action
    return [place, shape, label, worn && (gearName(id) + (mounted ? ' ♫' : '')), owned ? gearNote(id) : story() ? '' : tip, controls, null, worn && id]
  }
  function headwear() {
    const label = tr('Голова', 'Head')
    if (helmet) return equipment('head', HardHat, label, 'helmet', true, helmet)
    const choices = hatIds.filter(id => id !== hat && bag.hats(id))
    if (heldHelmet(s)) choices.push('helmet')
    const actions = hat ? [
      `<button data-clip="">${tr('Снять', 'Take off')}</button>`,
      putButton(hat),
    ] : []
    for (const id of choices) actions.push(`<button data-clip="${id}" title="${gearNote(id)}">${tr('Надеть · ', 'Put on · ')}${gearName(id)}</button>`)
    const note = hat ? gearNote(hat) : !story() && !choices.length && tr('На старой подстанции можно взять каску.', 'Look for a helmet at the old substation.')
    return ['head', HardHat, label, hat && gearName(hat), note, actions.length ? `<div class="mirrorPairs">${actions.join('')}</div>` : '',
      hat && garmentArt(hat), hat]
  }
  const rows = [
    headwear(),
    clothing('coat', tr('Верх', 'Top'), Shirt, 'top'),
    clothing('hands', tr('Руки', 'Hands'), Hand),
    clothing('legs', tr('Ноги', 'Legs'), ShieldCheck, 'bottom'),
    clothing('feet', tr('Обувь', 'Feet'), Footprints),
    accessory('neck', tr('Шея', 'Neck'), Binoculars, tr('Для бинокля или свистка.', 'Hang binoculars or a whistle here.')),
    equipment('back', Backpack, tr('Спина', 'Back'), 'backpack', bag.hasPack, bag.pack, tr('Поищите рюкзак у старого костра.', 'Look for a backpack by the old campfire.')),
    accessory('light', tr('Фонарь', 'Light'), Flashlight),
    accessory('watch', tr('Часы', 'Watch'), Watch),
    story() ? accessory('map', tr('Карта', 'Map'), MapPinned) :
      ['pocket', Wallet, tr('Карман', 'Pocket'), null, ''],
    ...(bag.tokenOpen ? [['ear', Ear, tr('Ухо', 'Ear'), gear.ear && gearName('token'), '',
      bag.hasToken ? `<div class="mirrorPairs">${gear.ear ? `<button data-clip="">${tr('Снять', 'Unclip')}</button>${putButton('token')}` :
        bag.linked ? `<button data-clip="token">${tr('Закрепить', 'Equip')}</button>` :
          `<button data-examine="token">${tr('Осмотреть', 'Inspect')} · R</button>`}</div>` : '',
      tokenArt, gear.ear]] : []),
  ]
  const label = tr('Экипировка', 'Wearables')
  const keys = { neck: gear.neck === 'lens' ? 'B' : '', watch: 'T', light: 'F', map: 'M', back: bag.receiver ? 'P' : '' }
  return `<div class="mirrorHeading"><b>${label}</b><span>${rows.filter(row => row[3]).length} / ${rows.length}</span></div>
    <section class="mirrorWardrobe" aria-label="${label}">
      ${portraitReady ? '<svg class="equipmentPortrait"></svg>' : equipmentPortrait({ s, bag, slot, helmet, hurt, resting, gear })}
      ${rows.map(([id, shape, place, item, note, actions = '', picture, tool]) =>
        `<details class="mirrorWear" name="mirror" data-wear="${id}">
          <summary class="${item ? 'worn' : 'vacant'}" ${tool ? `data-equipped="${tool}"` : ''}
            aria-label="${place} · ${item || empty}" title="${item || empty}">
            ${tool && keys[id] ? `<kbd class="hotkey">${keys[id]}</kbd>` : ''}
            <span>${place}</span>${item ? picture || draw(id) : icon(shape, 28)}<b>${item || empty}</b>
            ${item ? icon(Check, 12) : ''}
          </summary>
          <div class="wearInfo"><b>${place} · ${item || empty}</b>${note ? `<small>${note}</small>` : ''}${actions}<small role="status"></small></div>
        </details>`).join('')}
    </section>`
}

function effectStrip(icon, harm, temporary) {
  if (!harm.length && !temporary.length) return `<span class="noEffects">${icon(CircleCheck, 19)}${tr('Нет активных эффектов', 'No active effects')}</span>`
  const tiles = (list, tone) => list.map(([shape, label, note]) =>
    `<span class="effect ${tone}" role="img" aria-label="${label}"${note ? ` aria-description="${note.replaceAll('"', '&quot;')}"` : ''}>${icon(shape, 23)}</span>`).join('')
  return `<span class="effectStrip">${tiles(harm, 'harm')}${tiles(temporary, 'benefit')}</span>`
}

export function pocketMirror({ s, bag, aid, icon, slot, used, items = carried(s, bag), portraitReady }) {
  const h = aid?.status(), helmet = helmets[s.helmet - 1], hat = wornHat(s, slot)
  const harm = ailments(s, h), temporary = []
  const { cold, heat, exposure, affected, minimum } = resistance(s, hat)
  const coldLabel = tr('Мороз', 'Cold'), heatLabel = tr('Жара', 'Heat')
  const t = s.thermal, load = Math.abs(t?.strain ?? 0)
  const temperature = temperatureSign(t?.strain ?? 0, h?.exposure, affected && exposure)
  if (temperature) {
    const [shape, title, cause] = temperature
    const relief = cause === 'cold' ? tr('Чай или костёр помогут отогреться.', 'Tea or a campfire will warm you up.')
      : tr('Мороженое или прохладный напиток помогут остыть.', 'Ice cream or a cold drink will cool you down.')
    const effect = load >= 80 ? tr('Бег недоступен.', 'Too exhausted to sprint.')
      : load >= 50 ? tr('Тяжело бежать.', 'Running is a struggle.')
      : affected ? tr(`Скорость бега −${sprintPenalty} м/с.`, `Sprint speed −${sprintPenalty} m/s.`) : ''
    const advice = affected && t?.zone ? tr('Вернитесь за порог.', 'Step back over the sill.') : ''
    harm.unshift([shape, title, [effect, advice, relief].filter(Boolean).join(' ')])
  }
  if (t?.drink) temporary.push([t.drink === 'cold' ? Coffee : IceCreamCone, t.drink === 'cold' ? tr('Согревает', 'Warmed up') : tr('Освежает', 'Cooled down'),
    t.drink === 'cold' ? tr('Мороз +1 после горячего.', 'Cold +1 from a hot meal or drink.') : tr('Жара +1 после холодного.', 'Heat +1 from a cold treat or drink.')])
  const conditions = t?.zone ? (t.zone === 'cold' ? tr('Промышленный холод', 'Extreme cold') : tr('Промышленный жар', 'Extreme heat')) +
      ' · ' + (affected ? tr('Нет изоляции', 'Unshielded') : tr('Изоляция исправна', 'Insulated'))
    : !t ? tr(`База ${baseResistance} + одежда. На улице нужно ${outdoorMinimum} от мороза зимой или от жары летом.`,
      `Base ${baseResistance} + worn gear. Outdoors you need ${outdoorMinimum} cold in winter or ${outdoorMinimum} heat in summer.`)
    : t.fire && exposure === 'cold' ? tr('У костра тепло.', 'Warm by the fire.')
    : minimum ? tr('Сейчас нужно', 'Needed here') + ' · ' + (exposure === 'cold' ? coldLabel : heatLabel) + ' ' + minimum
    : tr('Комфортная температура.', 'Comfortable temperature.')
  if (h?.foodRecovery) temporary.unshift([Heart, tr('Восстановление на ходу', 'Walking recovery') + ' · ' + h.foodRecovery + tr(' ед. здоровья', ' HP'),
    tr('Сытное блюдо заменяет меньший запас. При кровотечении восстановление приостановлено.',
      'A heartier meal replaces a smaller reserve. Bleeding pauses recovery.')])
  for (const { id, shape, benefit } of timedSigns) {
    const seconds = h?.effects?.[id]
    if (!seconds) continue
    const extra = id === 'tank' ? ' · +' + h.bonusHealth + tr(' ед. здоровья', ' HP') : ''
    const label = effectName(id) + remaining(seconds) + extra
    const row = [shape, label, tr(...effectAdvice[id])]
    if (benefit) temporary.push(row)
    else harm.push(row)
  }
  const benefits = [...temporary, ...characterBenefits(s, bag, helmet)]
  if (t) for (const id of [s.top, s.bottom]) {
    if (garments[id]) benefits.push([Thermometer, tr(...garments[id].name), tr(...resistanceNote(id))])
  }
  if (hat) benefits.push([Thermometer, gearName(hat), gearNote(hat)])
  const maxHealth = h?.maxHealth ?? 100
  const hurt = h?.health < maxHealth || s.smart, resting = h?.recovering
  const spare = []
  if (s.sighted && !rangefinder(s)) spare.push([Binoculars, tr('Дальномер', 'Rangefinder'), tr('Поднимите бинокль на прогулке.', 'Raise the binoculars on a walk.')])
  if (bag.fitted('felt') && !s.padded) spare.push([ShieldCheck, tr('Мягкая посадка', 'Soft landing'), tr('Наденьте войлочные тапочки.', 'Put on your felt slippers.')])
  // The small notches show protection relative to the current requirement.
  const scale = (shape, value, kind) => {
    const need = exposure === kind ? minimum : 0
    const length = Math.max(8, value, need)
    return `<span>${icon(shape, 16)}<i style="--score:${Math.max(0, value) / length}">
      ${need ? `<b style="--threshold:${need / length}"></b>` : ''}</i></span>`
  }
  const stat = (shape, label, value, points, max = 100) => `<span class="mirrorStat" title="${label}">${icon(shape, 15)}<span>${label}</span><b>${value}</b>
    ${points == null ? '' : `<progress max="${max}" value="${points}" aria-label="${label}"></progress>`}</span>`
  const rows = list => list.map(([shape, label, note]) =>
    `<div>${icon(shape, 17)}<div><b>${label}</b>${note ? `<small>${note}</small>` : ''}</div></div>`).join('')
  const arms = Math.round((s.arms ?? 1) * 100), gear = equipment(s, bag, used, slot, items)
  const treat = h?.bleeding && h.dressings && s.mode === 'walk' && !s.swimming && !s.climb
  return `${wardrobe({ s, bag, slot, icon, hat, helmet, hurt, resting, portraitReady })}
    <details class="mirrorStatus" name="mirror">
      <summary aria-keyshortcuts="V">
        ${reflection(slot, hat, helmet, hurt, resting, s.canvas ? undefined : s.top)}
        <span class="mirrorHeadline"><b class="effectsTitle">${tr('Эффекты', 'Status effects')}</b><b class="mirrorTitle">${mirrorTitle()}</b>
          <kbd class="hotkey">V</kbd>${icon(ChevronDown, 16)}
        </span>
        ${effectStrip(icon, harm, temporary)}
        <span class="mirrorStats">
          ${h ? stat(Heart, tr('Здоровье', 'Health'), h.health + ' / ' + maxHealth + (h.bonusHealth ? ' +' + h.bonusHealth : ''), h.health, maxHealth) : ''}
          ${stat(BicepsFlexed, tr('Сила рук', 'Arm strength'), arms + ' / 100', arms)}
          ${h ? stat(Bandage, tr('Бинты', 'Dressings'), h.dressings + ' / ' + aid.capacity) : ''}
        </span>
      </summary>
      <div class="statusPane"><div class="cardWindow"><div class="cardFlow">
      <h3>${tr('Самочувствие', 'Condition')}</h3>
      <section class="mirrorNotes ${harm.length ? 'ailments' : ''}">
        ${harm.length ? rows(harm) : rows([[CircleCheck, tr('Всё в порядке', 'No ailments')]])}
        ${h?.health < maxHealth && !h.foodRecovery ? `<small>${tr('Чтобы восстановить силы на ходу, перекусите или выпейте чаю.', 'A snack or a cup of tea helps you recover as you walk.')}</small>` : ''}
        ${h && h.dressings < aid.capacity ? `<small>${tr('Пополнить бинты можно у кассы в аптеке на Юбилейной, 3.', 'Refill at the pharmacy counter, 3 Yubileynaya.')}</small>` : ''}
      </section>
      <h3>${tr('Устойчивость', 'Resistance')}</h3>
      <section class="mirrorNotes"><div class="thermalScale" aria-hidden="true">${scale(Snowflake, cold, 'cold')}${scale(Sun, heat, 'heat')}</div>
        ${rows([[Thermometer, `${coldLabel} ${cold} · ${heatLabel} ${heat}`, conditions]])}</section>
      <h3>${tr('Снаряжение', 'Equipped')}</h3>
      <section class="mirrorGear">${gear.map(([shape, label, value, art]) =>
        `<div>${art || icon(shape, 17)}<span>${label}</span><b>${value}</b></div>`).join('')}
      </section>
      <h3>${tr('Бонусы', 'Active benefits')}</h3>
      <section class="mirrorNotes">${benefits.length ? rows(benefits) : `<small>${tr('Сейчас бонусов нет.', 'No active bonuses.')}</small>`}</section>
      ${spare.length ? `<h3>${tr('Неактивные доработки', 'Inactive upgrades')}</h3><section class="mirrorNotes spare">${rows(spare)}</section>` : ''}
      </div></div></div>
    </details>
    ${treat ? `<button data-bandage>${icon(Bandage, 16)}${tr('Перевязать порез', 'Bandage cut')}</button>` : ''}`
}
