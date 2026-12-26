import './phone.css'
import './inventory.css'
import './daySheet.css'
import { daySheet, tickets } from './daySheet.js'
import { chipCard, collectionNote, gearNote } from './collection.js'
import './collection.css'
import { improvements } from './retrofit.js'
import { kerchiefCard, turnCloth } from './kerchief.js'
import { dayContext } from './questTracker.js'
import { showWatch } from './storyClock.js'
import { pocketMirror } from './pocketMirror.js'
import { bagArt } from './bagArt.js'
import { shoeNames, canChangeShoes } from './shoes.js'
import { winds } from './compass.js'
import {
  Signal,
  BatteryFull,
  Trophy,
  Cat,
  Carrot,
  Orbit,
  Rocket,
  Mountain,
  Backpack,
  PawPrint,
  MoonStar,
  Snowflake,
  CloudSnow,
  CloudRain,
  CloudFog,
  Sunrise,
  Heart,
  Footprints,
  Check,
  Waves,
  TrainFront,
  Armchair,
  ChevronLeft,
  Wallpaper,
  Sparkles,
  Gamepad2,
  LockKeyhole,
  LockKeyholeOpen,
  AudioLines,
  Eye,
  EyeOff,
  Search,
  Building,
  LifeBuoy,
  ThermometerSnowflake,
  Cherry,
  Utensils,
  CloudLightning,
  TreePine,
  Medal,
  CassetteTape,
  MountainSnow,
  Route,
  Construction,
  CookingPot,
  FlameKindling,
  Church,
  RadioTower,
  Fish,
  Trees,
  Pickaxe,
  MapPinned,
  UsersRound,
  Hand,
  Sofa,
  ChevronsUp,
  RotateCcw,
  Flame,
  Link,
  PartyPopper,
  ShieldCheck,
  HeartHandshake,
  Grab,
  Undo2,
  MoveUp,
  ArrowDownToLine,
  Play,
  Square,
  SkipBack,
  SkipForward,
  Building2,
  NotebookPen,
  BookOpenCheck,
  PenLine,
  FlagTriangleRight,
  Radio,
  Leaf,
  FishSymbol,
  Wind,
  Feather,
  Castle,
  Bath,
  Target,
  Trash2,
  Milk,
  SprayCan,
  Boxes,
  Squirrel,
  Bird,
  Dog,
  ZapOff,
  CalendarDays,
  Gem,
  CupSoda,
  HandGrab,
  Link2,
  Tent,
  MapPinCheck,
  Droplets,
  Glasses,
  Crown,
  Ham,
  HandMetal,
  Moon,
  CircuitBoard,
  Plug,
} from 'lucide'
import { albumCats as cats, visitors, outNow } from './cats.js'
import { badges, chapters, riddles, sealed } from './badges.js'
import { posterOf } from './posterPlan.js'
import { places } from './places.js'
import { album, rumours, slotKey, slotKeys, themes } from './pocket.js'
import { kindName, pockets, titleOf, verbOf } from './items.js'
import { fitIds } from './fitPlan.js'
import { food } from './foodPlan.js'
import { dialId } from './dialPlan.js'
import { socketRows } from './dialMenu.js'
import { mapperId } from './mapperPlan.js'
import { isPart } from './partPlan.js'
import { cassettes, deckId, isTape, tapeNumber } from './tapeList.js'
import { changeClip, kinds as inPockets, space } from './lostPlan.js'
import { secrets } from './secrets.js'
import { tr, english, labelOf } from './language.js'
import { lakeWallpaper, catPortrait, graniteScene, quarryScene } from './phoneArt.js'
import { quarryDistance } from './quarry.js'
import { Mushroom } from './mushroomIcon.js'
import { Sled } from './sledIcon.js'
import { tops } from './summitPlan.js'

// Lucide has no snake.
const Snake = [['path', { d: 'M3 20h10.5a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7H15' }], ['path', { d: 'M15 4h2.2a2 2 0 0 1 0 4H15z' }], ['path', { d: 'M19.2 6H21' }]]
export const badgeIcons = {
  steps: Footprints,
  pet: Heart,
  cats: PawPrint,
  visitors: MoonStar,
  train: TrainFront,
  swim: Waves,
  bench: Armchair,
  secret: Sparkles,
  roof: Building,
  farSwim: LifeBuoy,
  ice: ThermometerSnowflake,
  berries: Cherry,
  snake: Snake,
  plantain: Leaf,
  snacks: Utensils,
  kitchen: CookingPot,
  radio: Radio,
  campfire: FlameKindling,
  storm: CloudLightning,
  newYear: TreePine,
  farSteps: Medal,
  summit: Mountain,
  hills: MountainSnow,
  sunrise: Sunrise,
  trek: Route,
  ruins: Construction,
  overlook: Church,
  mast: RadioTower,
  pond: Fish,
  bog: Trees,
  quarry: Pickaxe,
  places: MapPinned,
  offGround: Grab,
  tenMetres: MoveUp,
  quarryWall: Building2,
  wetRock: CloudRain,
  downClimb: ArrowDownToLine,
  caught: Undo2,
  safeHands: ShieldCheck,
  lentHand: HeartHandshake,
  threeTops: NotebookPen,
  allTops: BookOpenCheck,
  samePen: PenLine,
  together: UsersRound,
  waves: Hand,
  sideBySide: Sofa,
  shoulders: ChevronsUp,
  flip: RotateCcw,
  snowball: Snowflake,
  spark: Flame,
  roped: Link,
  four: PartyPopper,
  fish: Fish,
  fishes: FishSymbol,
  sled: Wind,
  oldSled: Sled,
  angel: Feather,
  snowman: Carrot,
  den: Castle,
  clean: Bath,
  farBin: Target,
  tidy: Trash2,
  glass: Milk,
  paint: SprayCan,
  tapes: CassetteTape,
  rare: Rocket,
  rares: Boxes,
  mushrooms: Mushroom,
  pigeons: Bird,
  squirrel: Squirrel,
  dog: Dog,
  whiteSwim: Moon,
  dark: ZapOff,
  seasons: CalendarDays,
  almaz: Gem,
  rings: Tent,
  five: HandMetal,
  clink: CupSoda,
  seek: Eye,
  catch: HandGrab,
  convoy: Link2,
  fireside: FlameKindling,
  reunion: MapPinCheck,
  dive: Droplets,
  peek: Search,
  hiders: Glasses,
  allCats: Crown,
  catTreat: Ham,
  catTail: Cat,
}

const visitClues = {
  night: ['Ночь', 'Night', MoonStar],
  winter: ['Зима', 'Winter', Snowflake],
  rain: ['Дождь или гроза', 'Rain or thunderstorm', CloudRain],
  mist: ['Туман', 'Mist', CloudFog],
  morning: ['Утро', 'Morning', Sunrise],
  snowNight: ['Ночь и снег', 'Night + snow', CloudSnow],
}

export function makePhone({ modal, dialog, icon, aid, returnTo, installed, bins, slot = () => 0, bench, retrofit, fitDial, openDial, bag, s, toggleFlashlight, useLens, toggleItem, putDown, consume, music, playMusic, changeTape, fitPart, rocketAction, aimedRocket, catLocations, quarry, level, showOnMap, openMap, mapped = () => true, listen, hearing = () => true }) {
  let page, basePage, resumeLook, timer, catTab, chosen, chosenAt = 0
  let unlocked = false, planning = false
  const isOpen = () => modal.open && modal.classList.contains('phone')
  const text = (pair) => tr(pair[0], pair[1])
  const amount = n => n.toLocaleString(english ? 'en-US' : 'ru-RU')
  // Where a cat is just now, for those who have met it. Nyusha never leaves her flat, nor does a
  // hidden cat its hiding place.
  const spotOf = (name, out) => {
    const home = cats.find(c => c.name === name), stays = name === 'Nyusha' || home.hidden
    const at = bag.seen.has(name) && (out.find(c => c.name === name) ?? (stays ? home : null))
    return at && { x: at.x, z: at.z, name: [album[name][0], name] }
  }
  // Where a cat lives. About one that you have not met there is only what people say.
  const haunt = (name, out = []) => {
    if (bag.seen.has(name)) return tr(...album[name].slice(1))
    const words = posterOf(name)?.words ?? rumours[name], at = !words && out.find(c => c.name === name)
    return words ? text(words) : at ? tr('Видели рядом: ', 'Last seen near: ') + labelOf(nearest(at)) : tr('Бродит где-то по посёлку', 'Somewhere about the town')
  }
  const nearest = ({ x, z }) => {
    const far = ({ walk }) => Math.hypot(walk[0] - x, walk[1] - z)
    return places.reduce((best, place) => far(place) < far(best) ? place : best)
  }
  // How far it is and in which direction, for somebody on foot.
  function bearingTo({ x, z }) {
    const dx = x - s.x, dz = z - s.z, metres = Math.hypot(dx, dz)
    const heading = (Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8
    return metres <= 2 ? tr('Рядом', 'Nearby') : amount(Math.round(metres)) + tr(' м', ' m') + (s.watch && !s.neural ? '' : ' · ' + winds()[heading])
  }
  // Only replace the readout when it changes. Leave numbered pockets,
  // a drag in progress and the current side of the cloth alone.
  let lastMirror
  const detail = node => node?.dataset.wear ? '[data-wear="' + node.dataset.wear + '"]' : '.mirrorStatus'
  function reflect() {
    const panel = modal.querySelector('.inventoryMirror')
    if (!panel) return
    const html = pocketMirror({ s, aid, bag, icon, slot: slot(), used: inPockets(s, bag).length })
    if (lastMirror === html) return
    lastMirror = html
    const opened = panel.querySelector('details[open]'), active = document.activeElement
    let focus
    if (panel.contains(active)) {
      if (active.matches('summary')) focus = detail(active.closest('details')) + ' summary'
      else if (active.dataset.shoes) focus = '[data-shoes="' + active.dataset.shoes + '"]'
      else if (active.closest('.mirrorWear')) {
        const row = active.closest('.mirrorWear')
        const key = ['clip', 'layer', 'light', 'draw', 'inspect', 'use', 'mirror-cloth'].find(k => active.hasAttribute('data-' + k))
        focus = detail(row) + (key ? ' [data-' + key + '="' + active.getAttribute('data-' + key) + '"]' : ' summary')
      } else focus = '[data-bandage]'
    }
    const list = panel.parentNode, top = list.scrollTop, offset = panel.scrollTop
    panel.innerHTML = html
    showWatch(panel, s)
    const restore = opened && panel.querySelector(detail(opened))
    if (restore) restore.open = true
    panel.scrollTop = offset
    list.scrollTop = top
    if (focus) (panel.querySelector(focus + ':not(:disabled)') ?? panel.querySelector('.mirrorStatus summary'))?.focus({ preventScroll: true })
  }
  const context = () => [dayContext(s, bag), s.tea?.cups.some(Boolean)].join()
  let shownContext
  const tick = () => {
    showWatch(modal, s)
    if (page === 'inventory') {
      if (listen) for (const button of modal.querySelectorAll('[data-listen]')) button.disabled = !hearing()
      const slip = modal.querySelector('.daySlip')
      if (slip) {
        if (shownContext !== context()) return refresh()
        const face = slip.querySelector('strong')
        if (face.textContent !== s.watch.time) face.textContent = s.watch.time
      }
      return reflect()
    }
    const fire = modal.querySelector('[data-blast]')
    if (fire) {
      fire.disabled = !!quarry.cooldown || s.mode !== 'walk'
      fire.querySelector('span').textContent = quarry.cooldown
        ? tr('Подождите ', 'Wait ') + quarry.cooldown + tr(' с', 's')
        : s.mode === 'walk' ? tr('Вызвать взрыв', 'Trigger blast') : tr('Перейдите в прогулку', 'Switch to Walk')
    }
    if (page === 'summits' && s.mode === 'walk') for (const spot of modal.querySelectorAll('[data-top]')) {
      const top = tops.find(top => top.id === spot.dataset.top), label = bearingTo(top)
      if (spot.textContent !== label) spot.textContent = label
    }
    if (page !== 'cats') return
    const walking = s.mode === 'walk' && catLocations
    const positions = walking ? catLocations(s) : []
    let stranger = false
    for (const cat of cats) {
      const hint = modal.querySelector(`[data-cat="${cat.name}"]`)
      if (!hint) continue
      const here = outNow(cat, s)
      if (cat.when) {
        hint.closest('.portrait').classList.toggle('out', here && bag.seen.has(cat.name))
        stranger ||= here && !bag.seen.has(cat.name)
      }
      const spot = walking && spotOf(cat.name, positions), way = hint.nextElementSibling
      way.hidden = !spot
      way.disabled = !mapped()
      hint.hidden = !!spot && !cat.hidden
      let label = haunt(cat.name, positions)
      if (spot) label = bearingTo(spot)
      const line = spot ? way.lastElementChild : hint
      if (line.textContent !== label) line.textContent = label
    }
    const out = modal.querySelector('[data-out]')
    if (out) out.hidden = !stranger
  }
  function achievements() {
    const entry = id => {
      const words = badges[id], done = bag.earned.has(id), count = !done && bag.progress(id), riddle = !done && riddles[id]
      return `<div class="entry ${done ? 'earned' : ''}${fresh.has(id) ? ' fresh' : ''}" data-badge="${id}">
        <i>${icon(badgeIcons[id], 22)}</i>
        <div><b>${text(words)}${sealed.has(id) ? `<u title="${tr('Было тайным', 'Was a secret')}">${icon(Sparkles, 13)}</u>` : ''}</b><small>${riddle ? text(riddle) : tr(words[2], words[3])}</small>
        ${count?.[0] ? `<progress value="${count[0]}" max="${count[1]}" aria-label="${count[0]} / ${count[1]}"></progress>` : ''}</div>
        ${done ? `<span aria-label="${tr('Получено', 'Unlocked')}" role="img">${icon(Check, 18)}</span>`
          : count?.[0] ? `<em aria-hidden="true">${amount(count[0])}<small>/ ${amount(count[1])}</small></em>` : ''}
      </div>`
    }
    // The secret ones only show how many are left. What they are comes out when they happen.
    const secret = left => left ? `<div class="secrets" role="img" aria-label="${tr('Тайные', 'Secret')}: ${left}">${'<i aria-hidden="true">?</i>'.repeat(left)}</div>` : ''
    return `<p class="chapterNote">${tr('За каждым «?» стоит тайное достижение. Оно откроется, когда случится', 'Behind every “?” is a secret achievement. It opens when it happens')}</p>
    ${chapters.map(({ name, note, ids }) => `<h3 class="chapter">${text(name)}
      <span>${ids.filter(id => bag.earned.has(id)).length} / ${ids.length}</span></h3>
      ${note ? `<p class="chapterNote">${text(note)}</p>` : ''}${ids.filter(bag.revealed).map(entry).join('')}${secret(ids.filter(id => !bag.revealed(id)).length)}`).join('')}`
  }
  function catAlbum() {
    catTab ??= visitors.some(cat => outNow(cat, s)) ? 'visitors' : 'locals'
    const guests = catTab === 'visitors', hidden = catTab === 'hiders'
    const all = bag.knownCats(), group = all.filter(c => (c.hidden ? 'hiders' : c.when ? 'visitors' : 'locals') === catTab)
    const missing = all.some(c => c.hidden), more = missing && all.length < cats.length
    const cards = group.map(({ name, coat, when }) => {
      const seen = bag.seen.has(name)
      const [ru] = album[name]
      const heart = seen
        ? `<span role="img" aria-label="${tr('Поглажен', 'Petted')}">${icon(Heart, 14)}</span>` : ''
      const clue = when && visitClues[when]
      return `<div class="portrait ${seen ? 'met' : ''}">
        ${catPortrait(seen || hidden ? coat : 'unknown')}
        <div>${seen || hidden ? `<b>${tr(ru, name)}${heart}</b>` : ''}
        <small data-cat="${name}">${haunt(name)}</small>
        <button class="catWay" data-find="${name}" title="${tr('Показать на карте', 'Show on the map')}" hidden>${icon(MapPinned, 13)}<em></em></button></div>
        ${clue && seen ? `<div class="visitWhen">${icon(clue[2], 16)}${text(clue)}</div>` : ''}
      </div>`
    })
    return `<div class="catSwitch">
      ${[['locals', PawPrint, tr('Местные', 'Locals')], ['visitors', MoonStar, tr('Гости', 'Visitors')], ...missing ? [['hiders', Search, tr('Пропавшие', 'Missing')]] : []]
        .map(([id, shape, label]) => `<button data-cats="${id}" aria-pressed="${id === catTab}">${icon(shape, 15)}${label}</button>`).join('')}
    </div>
    ${hidden ? '' : group.some(c => !bag.seen.has(c.name)) ? `<div class="visitCount">${tr('Погладьте кошку, чтобы добавить её в альбом', 'Pet a cat to add it to your album')}</div>` : ''}
    ${guests ? `<div class="visitCount" data-out hidden><b>${tr('Сейчас на улице кто-то незнакомый', 'Somebody you have not met is out now')}</b></div>` : ''}
    <div class="album${guests ? ' visitors' : hidden ? ' hiders' : ''}">${cards.join('')}</div>
    <div class="tip">${icon(hidden && more ? Search : Heart, 15)}${hidden && more ? tr('Кто-то ещё не вернулся домой. Отрывайте листочки с объявлений и слушайте, кто мяукает', 'Somebody else has not come home. Tear a strip off the posters and listen for a meow')
      : `${tr('Поглажено', 'Petted')} · ${bag.petted.size} / ${all.length}`}</div>`
  }
  function secretList() {
    const complete = bag.found.size === secrets.length
    return secrets.map(secret => {
      const found = bag.found.has(secret.id)
      return `${secret.id === 'granite' ? graniteScene(found) : ''}
      <div class="entry ${found ? 'earned' : ''}">
        <i>${icon(found ? Rocket : Mountain, 23)}</i>
        <div><b>${text(found ? secret.name : secret.clue)}</b>
        <small>${text(found ? secret.story : secret.hint)}</small></div>
      </div>`
    }).join('') + `<div class="tip">${icon(Sparkles, 17)}${complete ? tr(
      'Когда свечение погаснет, нажмите на знак ещё раз.',
      'Press the mark again after the glow fades.',
    ) : tr(
      'Осмотрите место на прогулке. Рядом с находкой появится подсказка.',
      'Explore on foot. A prompt appears when you reach something unusual.',
    )}</div>`
  }
  // The climbing log: what was really climbed, and the tops with a notebook, the nearest first.
  function summitLog() {
    const walking = s.mode === 'walk', { wall, up, high, fall } = bag.climbs
    const metres = v => (v < 10 ? Math.round(10 * v) / 10 : Math.round(v)).toLocaleString(english ? 'en-US' : 'ru-RU') + tr(' м', ' m')
    const marks = [[wall, tr('самая высокая стена', 'highest wall')], [up, tr('по скалам всего', 'climbed altogether')],
      [high, tr('выше всего пешком', 'highest on foot')], [fall, tr('самое большое падение', 'longest fall')]]
    const far = ({ x, z }) => Math.hypot(x - s.x, z - s.z), list = walking ? [...tops].sort((a, b) => far(a) - far(b)) : tops
    return `<div class="climbs">${marks.map(([value, name]) => `<div><b>${value ? metres(value) : '—'}</b><small>${name}</small></div>`).join('')}</div>
    ${list.map(top => {
      const done = bag.signed.has(top.id)
      return `<div class="entry top ${done ? 'earned' : ''}"><i>${icon(done ? NotebookPen : FlagTriangleRight, 20)}</i>
        <div><b>${text(top.name)}</b><small>${tr('высота ', 'height ')}${metres(level(top.x, top.z))}${done ? tr(' · подпись\u00a0есть', ' · signed') : ''}${walking ? `<br><span data-top="${top.id}"></span>` : ''}</small></div>
        ${mapped() ? `<button data-peak="${top.id}">${icon(MapPinned, 15)}${tr('На карте', 'On the map')}</button>` : ''}</div>`
    }).join('')}
    <div class="tip">${icon(NotebookPen, 17)}${tr('На каждой вершине стоит тур, в нём коробка с тетрадью. Распишитесь и положите на место.', 'Every top has a cairn with a tin in it, and a notebook in the tin. Sign it and put it back.')}</div>`
  }
  function wallpapers() {
    return `<div class="palettes">${bag.availableThemes().map(id => {
        const active = id === (bag.wallpaper || 'default')
        return `<button data-theme="${id}" aria-pressed="${active}">
          <i style="background:${themes[id][2]}">${active ? icon(Check, 16) : ''}</i>
          ${text(themes[id])}</button>`
      }).join('')}</div>`
  }
  // The cassette player has its own keys here, so it can be stopped without taking it out.
  function player(disabled) {
    const deck = s.deck, list = music()?.choices() ?? [], still = disabled || (music()?.handy() ? '' : 'disabled')
    const key = (data, shape, label, off) => `<button data-music="${data}" aria-label="${label}" title="${label}" ${off}>${icon(shape, 19)}</button>`
    return `<div class="deckFace">
      ${key('-1', SkipBack, tr('Предыдущая кассета', 'Previous cassette'), list.length ? still : 'disabled')}
      ${key('0', deck.on ? Square : Play, deck.on ? tr('Остановить', 'Stop') : tr('Включить', 'Play'), still)}
      ${key('1', SkipForward, tr('Следующая кассета', 'Next cassette'), list.length ? still : 'disabled')}
      <span><b>${text(cassettes[deck.tape].title)}</b><small>${deck.on ? tr('играет', 'playing') : tr('остановлен', 'stopped')}<span class="hotkey"> · P</span></small></span>
    </div>${deck.fit === null ? '' : `<div class="deckFace fitted">${icon(CircuitBoard, 19)}<span>${text(food(fitIds[deck.fit]).name)}</span>
      <button data-fit="" ${still}>${tr('Вынуть', 'Take out')}</button></div>`}`
  }
  // Ten numbered pockets, like the number row, and after them whatever has no number. A touchscreen
  // has no number row, so there it only shows what you carry.
  function workshop() {
    const id = bench?.()
    if (!id) return ''
    const glass = id === 'lens', fitted = bag.fitted(id)
    const canFit = glass ? bag.lenses > 0 : bag.hasPair('felt')
    const title = glass ? tr('Бинокль', 'Binoculars') : tr(...shoeNames.felt)
    const missing = glass ? tr('Принесите бинокль.', 'Bring binoculars.') :
      tr('Принесите тапочки из «Одежды +» на Юбилейной, 3.', 'Bring slippers from Odezhda + at 3 Yubileynaya.')
    const label = glass ? tr('Нанести шкалу', 'Etch the lenses') : tr('Подшить сугробы', 'Sew in the snowdrifts')
    return `<section class="item">
      <div class="entry">${icon(fitted ? Check : Plug, 24)}<div><b>${title} · 7–20</b>
      <small>${tr(...improvements[id])}</small>${canFit || fitted ? '' : `<small>${missing}</small>`}</div></div>
      ${canFit && !fitted ? `<div class="itemActions"><button data-retrofit="${id}">${label}</button></div>` : ''}
    </section>`
  }
  function inventory(used) {
    if (planning) {
      shownContext = context()
      return `<div class="inventoryMirror"></div>
        <section class="inventoryBag daySheet" aria-label="${tr('На сегодня', 'Today')}">
          ${daySheet(s, bag, icon, bearingTo, bins?.())}
        </section>`
    }
    const places = pockets(s, bag), keyed = matchMedia('(pointer: fine)').matches, walking = s.mode === 'walk'
    const disabled = walking ? '' : 'disabled'
    // Number keys follow the tool even while it is clipped to the walker.
    // Spare binoculars still share a single cell in the bag.
    const worn = Object.values(bag.wornTools())
    const packed = places.flatMap(item => {
      if (!worn.includes(item.id)) return [item]
      if (item.id !== 'lens' || bag.lenses <= 1) return []
      return [{ ...item, count: bag.lenses - 1, held: false, key: undefined }]
    })
    if (!places.some(i => i.slot === chosen)) chosen = (!chosen && places.find(i => i.held) || packed[Math.min(chosenAt, packed.length - 1)])?.slot
    chosenAt = Math.max(0, packed.findIndex(i => i.slot === chosen))
    const paint = item => item.colour ? `style="--paint:${item.colour}"` : ''
    const limit = s.overnight?.limit
    const safe = limit ? bag.protectedItems(limit, s.overnight.gear) : []
    const keep = (id, compact = false) => {
      if (!limit || !bag.canMark(id) || s.overnight.gear && bag.equipment(id)) return ''
      const marked = safe.includes(id), full = !marked && safe.length === limit
      const title = marked ? tr('Достать из тайника', 'Remove protection') : full ? tr('Тайник полон', 'Storage full') : tr('Сохранить до утра', 'Keep overnight')
      return `<button class="protect ${compact ? 'lay' : ''}" data-protect="${id}" aria-pressed="${marked}"
        title="${title}" aria-label="${title} · ${titleOf(id)}" ${full ? 'disabled' : ''}>
        ${icon(marked ? LockKeyhole : LockKeyholeOpen, 16)}${compact ? '' : title}</button>`
    }
    const tile = (key, item) => {
      if (!item) return key ? `<div class="slot" data-key="${key}"><kbd>${key}</kbd></div>` : '<div class="slot"></div>'
      const { slot, shape, count, held } = item, name = item.name + (count === null ? '' : ', ' + count)
      return `<button class="slot ${held ? 'held' : ''}" ${key ? `data-key="${key}"` : ''} data-item="${slot}"
        aria-pressed="${slot === chosen}" title="${name}" aria-label="${name}">${key ? `<kbd>${key}</kbd>` : ''}
        ${item.items.some(i => safe.includes(i.id)) ? `<i class="protected">${icon(LockKeyhole, 13)}</i>` : ''}
        <u ${paint(item)}>${bagArt(item) || icon(shape, 25)}</u>${count === null ? '' : `<span>${count}</span>`}</button>`
    }
    const planted = s.planted.length, aimed = planted && aimedRocket()
    const action = (data, label, key, off = disabled) =>
      `<button ${data} ${off}>${label}${key ? `<span class="hotkey"> · ${key}</span>` : ''}</button>`
    const extras = {
      lens: () => [action('data-use="lens"', s.binoculars ? tr('Опустить', 'Lower') : tr('Посмотреть', 'Look through'), 'B')],
      [dialId]: () => [action('data-use="dial"', tr('Открыть', 'Open'))],
      [mapperId]: () => [action('data-use="map"', tr('Открыть', 'Open'), 'M')],
      rockets: () => [
        ...(aimed ? [action('data-rocket="hold"', tr('Забрать эту', 'Take this one back'), 'X')] : []),
        ...(planted ? [action('data-rocket="collect"', tr('Собрать стоящие · ', 'Collect standing · ') + planted)] : []),
      ],
    }
    const place = places.find(i => i.slot === chosen), group = place?.items ?? []
    // Several of a kind under one number: a line for each.
    const kinds = group.length > 1 ? `<div class="item">
      <div class="entry" ${paint(place)}>${icon(place.shape, 32)}
        <div><b>${kindName(chosen)}</b><small>${chosen !== 'tapes' ? keyed ? tr('Нажимайте цифру ещё раз, чтобы взять следующее.', 'Press the number again for the next one.') : tr('Выберите, что взять в руку.', 'Choose what to take in hand.')
          : s.deck?.mine ? tr('Вставьте любую: магнитофон может остаться в рюкзаке.', 'Put any of them in. The player can stay in the bag.') : tr('Их можно послушать на магнитофоне.', 'Play them on the cassette player.')}</small></div>
      </div>
      <div class="groceries">${group.map(i => `<div ${paint(i)}>${icon(i.shape, 20)}
        <span>${i.name}${i.count === null ? '' : ' × ' + i.count}${i.taste ? `<small>${i.taste}</small>` : ''}</span>
        ${isTape(i.id) && s.deck?.mine ? `<button data-tape="${tapeNumber(i.id)}" ${disabled || (music()?.handy() ? '' : 'disabled')}>${tr('Вставить', 'Put in')}</button>`
          : `<button data-hold="${i.id}" aria-pressed="${i.held}" ${disabled}>${i.held ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')}</button>`}
        ${isPart(i.id) && s.deck?.mine ? `<button class="lay" data-fit="${i.id}" aria-label="${tr('Вставить', 'Put in')}" title="${tr('Вставить', 'Put in')}" ${disabled || (music()?.handy() ? '' : 'disabled')}>${icon(Plug, 17)}</button>` : ''}
        ${keep(i.id, true)}
        <button class="lay" data-put="${i.id}" aria-label="${tr('Положить', 'Put down')}" title="${tr('Положить', 'Put down')}" ${disabled}>${icon(ArrowDownToLine, 17)}</button></div>`).join('')}</div>
    </div>` : ''
    const card = group.length > 1 ? '' : group.map(item => {
      const none = item.count === 0 && !item.held, verb = verbOf(item.id, bag), deck = item.id === deckId
      return `<div class="item">
      <div class="entry" ${paint(item)}>${bagArt(item) || icon(item.shape, 32)}
        <div><b>${item.name}${item.count === null ? '' : ' × ' + item.count}</b>
          ${worn.includes(item.id) ? `<small class="onWalker">${tr('На себе · Место в сумке не требуется', 'Equipped · Uses no bag space')}</small>` : ''}
          <small>${item.use}</small>
        ${item.id === 'lens' && s.sighted ? `<small>7–20 · ${tr(...improvements.lens)}</small>` : ''}</div>
      </div>${deck ? player(disabled) : item.id === dialId ? socketRows(bag, icon, disabled) : ''}
      <div class="itemActions">
        ${none ? '' : `<button class="take" data-hold="${item.id}" ${disabled}>${item.held
          ? s.sparkTime && item.id === 'sparklers' ? tr('Потушить', 'Put out') : tr('Убрать', 'Put away')
          : tr('Взять в руку', 'Take in hand')}${item.key ? `<span class="hotkey"> · ${item.key}</span>` : ''}</button>`}
        ${verb ? action(`data-eat="${item.id}"`, verb) : ''}
        ${isPart(item.id) && s.deck?.mine ? action(`data-fit="${item.id}"`, tr('Вставить', 'Put in'), '', disabled || (music()?.handy() ? '' : 'disabled')) : ''}
        ${none ? '' : action(`data-put="${item.id}"`, deck ? tr('Поставить', 'Put down') : tr('Положить', 'Put down'), item.held ? 'Z' : '')}
        ${(extras[item.id]?.() ?? []).join('')}
        ${keep(item.id)}
      </div>
      ${item.id === mapperId ? tickets(s, bag, icon, bearingTo) : ''}
    </div>`
    }).join('')
    const loose = keyed ? packed.filter(i => !i.key) : packed
    const note = !walking ? tr('Предметы можно взять в руки на прогулке.', 'You can take items in hand on a walk.')
      : keyed ? tr('Чтобы сменить цифру, перетащите предмет в другую ячейку или нажмите новую.', 'To change an item’s number, drag it to another slot or press the new number.') : ''
    const title = bag.pack ? tr('Рюкзак', 'Backpack') : tr('Карманы', 'Pockets')
    const capacity = space(bag)
    const cells = keyed ? Array.from(slotKeys).filter(key => !worn.includes(bag.itemAt(key)))
      .map(key => tile(key, packed.find(i => i.key === key))) : []
    cells.push(...loose.map(i => tile('', i)))
    if (keyed) while (cells.length < slotKeys.length) cells.push(tile(''))
    return `<div class="inventoryMirror"></div>
      <section class="inventoryBag" aria-label="${title}">
        <div class="packMeter">${icon(Backpack, 20)}<b>${title}</b>
          <progress value="${used}" max="${capacity}" aria-label="${title}"></progress><span>${used} / ${capacity}</span>
        </div>
        ${!bag.neural ? chipCard(s, bag, icon) : ''}
        ${workshop()}
        <div class="slots ${keyed ? '' : 'loose'}">${cells.join('')}</div>
        ${card}${kinds}
        ${!packed.length && !place ? '<div class="emptyBag">' + tr('Здесь появятся ваши находки.', 'Things you pick up will appear here.') + '</div>' : ''}
        ${bag.neural ? chipCard(s, bag, icon) : ''}
        ${bag.parcel ? collectionNote(s, bag, icon, bearingTo, bins?.()) : ''}
        ${s.overnight ? `<div class="overnight">${icon(LockKeyhole, 16)}<div>
          <b>${tr('До утра', 'Overnight')}</b><small>${gearNote(s)}</small>
          <small>${limit ? tr('Тайник', 'Storage') + ' ' + safe.length + ' / ' + limit +
            (safe.length ? ' · ' + safe.map(titleOf).join(', ') : ' · ' + tr('Выберите припасы и нажмите на замок.', 'Select supplies and tap the lock.'))
            : tr('В полночь припасы исчезнут. Почините часы в приборе на подстанции.', 'Loose supplies vanish at midnight. Repair the clock at the substation to keep a stack.')}</small></div></div>` : ''}
        ${note && `<small class="slotHint">${note}</small>`}
        ${kerchiefCard(bag.kerchief, !!s.tea?.cups.at(-1), listen)}
      </section>`
  }
  function cheats() {
    const km = (quarryDistance(s.x, s.z) / 1000).toLocaleString(english ? 'en-US' : 'ru-RU', { maximumFractionDigits: 1 })
    const delay = s.mode === 'walk' && Math.round(quarryDistance(s.x, s.z) / 343)
    return `<div class="cheatPanel">${quarryScene()}
      ${unlocked ? `
      <div class="cheatHeading"><strong>${tr('Карьер «Ровное»', 'Rovnoye quarry')}</strong>
        ${s.mode === 'walk' ? `<span>${km}${tr(' км', ' km')}</span>` : ''}</div>
      <p>${tr(`Сначала дрогнет земля${delay ? `, а звук дойдёт примерно через ${delay} с` : ', потом дойдёт звук'}. Рядом с домами задребезжат стёкла. Взрыв услышат и другие участники прогулки.`,
        `The ground trembles first${delay ? ` and the sound arrives about ${delay} s later` : ', then the sound arrives'}. Windows rattle near buildings. Friends on this walk hear the blast too.`)}</p>
      <button class="cheatAction" data-blast>${icon(AudioLines, 19)}<span></span></button>
      <button class="relock" data-relock>${icon(LockKeyhole, 15)}${tr('Заблокировать', 'Lock cheats')}</button>` : `
      <div class="cheatHeading"><strong>${tr('Введите пароль', 'Enter password')}</strong>${icon(LockKeyhole, 19)}</div>
      <p>${tr('Доступ к читам сохранится до перезагрузки игры.', 'Cheats stay unlocked until you reload the game.')}</p>
      <form autocomplete="off">
        <div class="cheatField">
          <input type="password" aria-label="${tr('Пароль', 'Password')}" aria-describedby="cheatError"
            placeholder="${tr('Пароль', 'Password')}" autocomplete="off" spellcheck="false" autocapitalize="characters" maxlength="32">
          <button type="button" data-reveal aria-label="${tr('Показать пароль', 'Show password')}" aria-pressed="false">${icon(Eye, 19)}</button>
        </div>
        <div role="alert" id="cheatError"></div>
        <button class="cheatAction" type="submit">${icon(LockKeyholeOpen, 17)}${tr('Разблокировать', 'Unlock')}</button>
      </form>`}
    </div>`
  }

  // Achievements that nobody has read about yet. The walk only shows a picture of them.
  const fresh = new Set()
  const read = () => { if (page === 'achievements') fresh.clear() }
  function render(view, focus) {
    if (view !== page) read()
    if (view !== 'inventory') planning = false
    const previous = view === 'inventory' && page === view && modal.querySelector('.inventoryMirror')
    const bagTop = previous && modal.querySelector('.inventoryBag').scrollTop
    const panelTop = previous && previous.scrollTop
    if (!previous) lastMirror = undefined
    page = view

    const kinds = inPockets(s, bag).length
    const apps = {
      achievements: [tr('Достижения', 'Achievements'), Trophy, bag.earned.size, Object.keys(badges).length],
      cats: [tr('Кошки', 'Cats'), Cat, bag.seen.size, bag.knownCats().length],
      secrets: [tr('Секреты', 'Secrets'), Orbit, bag.found.size, secrets.length],
      inventory: [tr('Инвентарь', 'Inventory'), Backpack, kinds, space(bag)],
      summits: [tr('Вершины', 'Summits'), FlagTriangleRight, bag.signed.size, tops.length],
    }
    const root = modal.querySelector('.screen')
    root.dataset.page = view
    const home = view === 'home'
    // After visiting Home, even an app first opened by a shortcut goes back here.
    if (home) basePage = view
    const cheatTitle = tr('Читы', 'Cheats')
    const title = home ? tr('Кузнечное', 'Kuznechnoe') : view === 'cheats' ? cheatTitle : view === 'wallpaper' ? tr('Обои', 'Wallpaper') : apps[view][0]
    const steps = amount(bag.steps)
    const content = home
      ? `
      ${lakeWallpaper(bag.wallpaper)}
      <div class="phoneIntro"><h2>${title}</h2>
        <span>${icon(Footprints, 16)} ${tr('Шаги', 'Steps')} · ${steps}
          <button data-app="wallpaper" title="${tr('Обои', 'Wallpaper')}" aria-label="${tr('Обои', 'Wallpaper')}">${icon(Wallpaper, 16)}</button></span>
      </div>
      <div class="apps">${Object.entries(apps).filter(([id]) => id !== 'summits')
        .map(
          ([id, [name, shape, count, total]]) =>
            `<button data-app="${id}"${id === 'achievements' && fresh.size ? ' class="fresh"' : ''}><i>${icon(shape, 26)}</i>
          <span>${count}${total ? `<small> / ${total}</small>` : ''}</span><b>${name}</b></button>`,
        )
        .join('')}
      </div>
      <button class="cheatApp topsApp" data-app="summits"><i>${icon(FlagTriangleRight, 21)}</i>
        <b>${apps.summits[0]}</b><span>${bag.signed.size}<small> / ${tops.length}</small></span>
      </button>
      <button class="cheatApp" data-app="cheats"><i>${icon(Gamepad2, 21)}</i>
        <b>${cheatTitle}</b>${icon(unlocked ? LockKeyholeOpen : LockKeyhole, 16)}
      </button>`
      : `${view === 'wallpaper' ? lakeWallpaper(bag.wallpaper) : ''}<div class="phoneTitle">
         <button data-app="home" aria-label="${tr('Назад', 'Back')}">${icon(ChevronLeft, 22)}</button>
         <h2>${planning ? tr('На сегодня', 'Today') : title}</h2>
         ${view === 'inventory' && s.watch && s.overnight ? `<button data-today aria-pressed="${planning}">
           ${planning ? icon(Backpack, 16) + title : icon(CalendarDays, 16) + tr('На сегодня', 'Today')}</button>` : ''}
       </div>
       <div class="phoneList" tabindex="0" aria-label="${title}">
         ${
           view === 'cheats' ? cheats() : view === 'wallpaper' ? wallpapers() : view === 'inventory'
             ? inventory(kinds)
             : `
           <div class="meter"><progress value="${apps[view][2]}" max="${apps[view][3]}"></progress>
           ${apps[view][2]} / ${apps[view][3]}</div>
           ${view === 'cats' ? catAlbum() : view === 'secrets' ? secretList() : view === 'summits' ? summitLog() : achievements()}`
         }
       </div>`
    root.innerHTML = `<div class="phoneStatus"><time></time><span></span>${icon(Signal, 15)}${icon(BatteryFull, 19)}</div>
      ${content}
      ${bag.saved ? '' : `<div class="unsaved">${tr('Прогресс только на эту сессию', 'Progress kept for this session only')}</div>`}
      <button class="gesture" data-app="${home ? 'close' : 'home'}"
        aria-label="${home ? tr('Закрыть', 'Close') : tr('Домой', 'Home')}"></button>`
    if (previous) {
      root.querySelector('.inventoryMirror').replaceWith(previous)
      previous.scrollTop = panelTop
      root.querySelector('.inventoryBag').scrollTop = bagTop
    }
    tick()
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
    if (view === 'achievements') root.querySelector('.entry.fresh')?.scrollIntoView({ block: 'center' })
  }
  function open(view = 'home') {
    if (isOpen()) return render(view, view === 'inventory' ? '.slot[aria-pressed=true]' : undefined)
    if (modal.open) return
    basePage = view
    planning = false
    // Start from what is in your hand.
    chosen = undefined
    chosenAt = 0
    resumeLook = !!document.pointerLockElement
    if (resumeLook) document.exitPointerLock()
    dialog(`<div class="screen"></div>`, 'phone')
    const root = modal.querySelector('.screen')
    render(view, view === 'inventory' ? '.slot[aria-pressed=true]' : undefined)
    clearInterval(timer)
    timer = setInterval(tick, 1000)
    root.onsubmit = (e) => {
      e.preventDefault()
      if (page !== 'cheats' || unlocked) return
      const input = e.target.querySelector('input')
      if (input.value !== 'QWERTYPOI') {
        input.setAttribute('aria-invalid', 'true')
        root.querySelector('#cheatError').textContent = tr('Неверный пароль', 'Incorrect password')
        input.focus()
        input.select()
        return
      }
      unlocked = true
      render('cheats', '[data-app="home"]')
    }
    root.oninput = () => {
      root.querySelector('input')?.removeAttribute('aria-invalid')
      const error = root.querySelector('#cheatError')
      if (error) error.textContent = ''
    }
    // Drag an item to another pocket to swap their numbers.
    let drag, lastPick = -Infinity
    const pocketUnder = e => document.elementsFromPoint(e.clientX, e.clientY).find(n => n !== drag.tile && n.matches('.slot[data-key], [data-equipped][data-key]'))
    const mark = over => root.querySelectorAll('.slot, [data-equipped]').forEach(n => n.classList.toggle('over', n === over))
    root.onpointerdown = (e) => {
      const tile = e.target.closest('.slot[data-item]')
      if (!tile || e.button || e.pointerType === 'touch') return
      drag = { tile, x: e.clientX, y: e.clientY }
    }
    root.onpointermove = (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y
      if (!drag.moving && Math.hypot(dx, dy) < 6) return
      if (!drag.moving) {
        drag.moving = true
        drag.tile.setPointerCapture(e.pointerId)
        drag.tile.classList.add('dragging')
      }
      drag.tile.style.translate = `${dx}px ${dy}px`
      mark(pocketUnder(e))
    }
    root.onpointerup = root.onpointercancel = (e) => {
      if (drag?.moving) {
        const { tile } = drag, over = e.type === 'pointerup' && pocketUnder(e)
        if (over) renumber(tile.dataset.item, over.dataset.key)
        else {
          tile.classList.remove('dragging')
          tile.style.translate = ''
          mark()
        }
      }
      drag = null
    }
    root.onclick = (event) => {
      const wear = event.target.closest('.mirrorWear summary')
      if (wear) {
        const row = wear.parentElement
        requestAnimationFrame(() => {
          if (row.open) row.querySelector('.wearInfo').scrollIntoView({ block: 'nearest' })
        })
        return
      }
      const b = event.target.closest('button')
      if (!b) return
      if (b.type === 'submit' && b.form) return
      if (b.hasAttribute('data-install-chip')) {
        if (s.mode !== 'walk' || !bag.installChip()) return
        installed?.()
        planning = true
        render('inventory', '[data-today]')
        root.querySelector('.phoneList').scrollTop = root.querySelector('.inventoryBag').scrollTop = 0
        return
      }
      if (b.hasAttribute('data-today')) {
        planning = !planning
        render('inventory', '[data-today]')
        root.querySelector('.phoneList').scrollTop = root.querySelector('.inventoryBag').scrollTop = 0
        return
      }
      if (b.dataset.return) {
        const problem = returnTo?.(b.dataset.return)
        if (problem) b.closest('.dayRides').querySelector('[role=status]').textContent = problem
        return
      }
      if (b.dataset.saveStack) {
        if (bag.mark(b.dataset.saveStack, s.overnight.limit, s.overnight.gear)) refresh()
        return
      }
      if (b.hasAttribute('data-reveal')) {
        const input = root.querySelector('input')
        const reveal = input.type === 'password'
        input.type = reveal ? 'text' : 'password'
        b.setAttribute('aria-pressed', String(reveal))
        b.innerHTML = icon(reveal ? EyeOff : Eye, 19)
        input.focus()
        return
      }
      if (b.hasAttribute('data-relock')) {
        unlocked = false
        return render('cheats', 'input')
      }
      if (b.hasAttribute('data-blast')) {
        if (unlocked && quarry.trigger()) modal.close()
        else tick()
        return
      }
      if (b.dataset.find) {
        // It may have gone home just now.
        const spot = spotOf(b.dataset.find, catLocations(s))
        return spot ? showOnMap(spot) : tick()
      }
      if (b.dataset.cats) {
        catTab = b.dataset.cats
        return render('cats', `[data-cats="${catTab}"]`)
      }
      const { app, item, use, theme } = b.dataset
      if (app === 'close') return modal.close()
      if (app) {
        const focus = app === 'cheats' && !unlocked ? 'input' : '[data-app="home"]'
        render(app, app === 'home' ? `[data-app="${page}"]` : focus)
        return
      }
      if (item) {
        // The page is drawn again after the first click, so there is no dblclick.
        const twice = item === chosen && event.timeStamp - lastPick < 400
        lastPick = event.timeStamp
        chosen = item
        if (twice) return root.querySelector('.take:enabled, .groceries [data-hold]:enabled')?.click()
        const { scrollTop } = root.querySelector('.phoneList')
        render('inventory', `[data-item="${item}"]`)
        // On a low screen what can be done with it is further down.
        root.querySelector('.phoneList').scrollTop = scrollTop
        return root.querySelector('.phoneList .slots + .item')?.scrollIntoView({ block: 'nearest' })
      }
      if (b.dataset.protect) {
        if (bag.mark(b.dataset.protect, s.overnight?.limit, s.overnight?.gear)) refresh()
        return
      }
      if (b.hasAttribute('data-light')) {
        toggleFlashlight()
        return reflect()
      }
      if (b.dataset.inspect) {
        planning = false
        chosen = b.dataset.inspect
        const selector = '.inventoryBag .itemActions [data-hold="' + chosen + '"]'
        render('inventory', selector)
        root.querySelector(selector)?.closest('.item')?.scrollIntoView({ block: 'nearest' })
        return
      }
      if (b.hasAttribute('data-clip')) {
        const row = b.closest('.mirrorWear')
        const id = b.dataset.clip || null
        if (!changeClip(s, bag, row.dataset.wear, id)) {
          const message = row.querySelector('[role=status]')
          message.textContent = tr('Нет места. Сначала освободите ячейку в сумке.', 'Bag full. Free a space before taking this off.')
          message.scrollIntoView({ block: 'nearest' })
          return
        }
        planning = false
        chosen = id ?? b.closest('details').querySelector('summary').dataset.equipped
        const top = root.querySelector('.phoneList').scrollTop
        render('inventory', detail(row) + (id ? ' [data-clip="' + id + '"]' : ' summary'))
        root.querySelector('.phoneList').scrollTop = top
        return
      }
      if (b.dataset.draw) {
        if (bag.wornTools()[b.closest('.mirrorWear').dataset.wear] !== b.dataset.draw) return
        modal.close()
        return toggleItem(b.dataset.draw)
      }
      if (b.dataset.layer) {
        if (canChangeShoes(s) && bag.toggleLayer(b.dataset.layer)) reflect()
        return
      }
      if (b.hasAttribute('data-mirror-cloth')) {
        if (planning) {
          planning = false
          render('inventory')
        }
        const card = root.querySelector('.kerchief')
        card?.scrollIntoView({ block: 'nearest' })
        card?.querySelector('[data-kerchief]')?.focus({ preventScroll: true })
        return
      }
      if (b.hasAttribute('data-kerchief')) return turnCloth(b)
      if (b.dataset.listen) return hearing() && listen?.(b.dataset.listen, b)
      if (b.hasAttribute('data-bandage')) {
        if (aid?.bandage()) reflect()
        return
      }
      if (b.dataset.retrofit) {
        retrofit(b.dataset.retrofit)
        return refresh()
      }
      if (b.dataset.shoes) {
        if (!canChangeShoes(s) || !bag.wear(b.dataset.shoes)) return
        return reflect()
      }
      if (b.dataset.put) {
        putDown(b.dataset.put)
        return refresh()
      }
      if (b.dataset.music) {
        b.dataset.music === '0' ? playMusic() : changeTape(Number(b.dataset.music))
        return refresh()
      }
      if (b.dataset.tape) {
        changeTape(1, Number(b.dataset.tape))
        return refresh()
      }
      if (b.dataset.socket !== undefined) {
        fitDial(b.dataset.socket || undefined)
        return refresh()
      }
      if (use === 'dial') {
        modal.close()
        return openDial()
      }
      if (b.dataset.fit !== undefined) {
        fitPart(b.dataset.fit || undefined)
        return refresh()
      }
      if (b.dataset.eat) {
        modal.close()
        return consume(b.dataset.eat)
      }
      if (b.dataset.hold) {
        modal.close()
        return toggleItem(b.dataset.hold)
      }
      if (use === 'map') {
        modal.close()
        return openMap()
      }
      if (use === 'lens') {
        useLens()
        modal.close()
        return
      }
      if (b.dataset.peak) return showOnMap(tops.find(top => top.id === b.dataset.peak))
      if (b.dataset.rocket) {
        modal.close()
        return rocketAction(b.dataset.rocket)
      }
      if (theme) bag.theme(theme)
      const scroll = root.querySelector('.phoneList').scrollTop
      render(page, `[data-theme="${theme}"]`)
      root.querySelector('.phoneList').scrollTop = scroll
      root.querySelector(':focus')?.scrollIntoView({ block: 'nearest' })
    }
  }
  // Something has changed hands while the page is open.
  function refresh() {
    if (!isOpen()) return
    if (page !== 'inventory') return
    const list = modal.querySelector('.phoneList'), from = list.contains(document.activeElement) && document.activeElement
    const [key, value] = from && Object.entries(from.dataset).find(([key]) => ['music', 'put', 'tape', 'item', 'hold', 'shoes', 'protect', 'return', 'saveStack', 'app'].includes(key)) || [], { scrollTop } = list
    render('inventory')
    const now = modal.querySelector('.phoneList')
    now.scrollTop = scrollTop
    if (from) (key && now.querySelector(`[data-${key === 'saveStack' ? 'save-stack' : key}="${value}"]:enabled`) || now.querySelector('.slot[aria-pressed=true]'))?.focus({ preventScroll: true })
  }
  function renumber(id, digit) {
    bag.assignSlot(id, digit)
    chosen = id
    render('inventory', `[data-item="${id}"], [data-equipped="${id}"]`)
  }
  function number(e) {
    if (page !== 'inventory') return
    if (e.code === 'KeyV' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      if (!e.repeat) {
        if (planning) {
          planning = false
          render('inventory')
        }
        const status = modal.querySelector('.mirrorStatus')
        status.open = !status.open
        status.querySelector('summary').focus({ preventScroll: true })
        status.scrollIntoView({ block: 'nearest' })
      }
      return
    }
    // What the letters do on a walk they do here, with what is picked out.
    if (planning) return
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat, digit = slotKey(e)
    if (plain && e.code === 'KeyZ') modal.querySelector('.itemActions [data-put]:enabled')?.click()
    if (plain && e.code === 'KeyP') {
      playMusic()
      refresh()
    }
    if (!digit) return
    e.preventDefault()
    const target = e.target?.closest?.('.mirrorWear[open]')?.querySelector('[data-equipped]')?.dataset.equipped ?? chosen
    if (!e.repeat && target) renumber(target, digit)
  }
  function close() {
    if (!timer || isOpen()) return false
    read()
    clearInterval(timer)
    timer = null
    return resumeLook
  }
  const deep = () => isOpen() && (planning || page !== basePage)
  function back() {
    if (!deep()) return false
    if (planning) {
      planning = false
      render('inventory', '[data-today]')
      return true
    }
    render('home', `[data-app="${page}"]`)
    return true
  }
  return {
    open,
    close,
    back,
    won: id => fresh.add(id),
    get deep() {
      return deep()
    },
    number,
    refresh,
    isOpen,
    get page() {
      return isOpen() ? page : null
    },
  }
}
