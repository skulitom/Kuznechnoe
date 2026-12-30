import { isApparel, isStarterWear } from './apparel.js'
import { giveMenu, wireGift } from './giveMenu.js'
import { previewWalker } from './previewWalker.js'
import { fittingRoom } from './fittingRoom.js'
import { beaconView, finderView, organizerView } from './fieldTools.js'
import { creelView } from './craftJournal.js'
import { craftBook, flaskView, rollView } from './craftBook.js'
import { ingredientClue, refreshCraft, showCraftResult } from './craftInteractions.js'
import { flaskOptions } from './flask.js'
import { notebook } from './notebook.js'
import './fieldNotebook.css'
import './phone.css'
import './inventory.css'
import './daySheet.css'
import './fittingRoom.css'
import './craftBook.css'
import './fieldTools.css'
import { animateGrid, gridPositions, inventoryGrid, inventoryDrag, nextCell, sizeCards, placeMenu, inspectionTarget, keepFormFocus } from './inventoryGrid.js'
import { guide } from './inventoryGuide.js'
import { indexButton, indexState, showIndex } from './inventoryIndex.js'
import { moveButton, movingSlot } from './inventoryMove.js'
import { choiceIndex } from './stackInput.js'
import { daySheet } from './daySheet.js'
import { paperBearing } from './routeSlip.js'
import { isPaper } from './paperPlan.js'
import { filterPapers, folderTitle, paperIndex, unreadFace } from './paperIndex.js'
import './collection.css'
import { canFit, dies, fitLabels, improvements } from './retrofit.js'
import { dayContext, objectivesTitle } from './questTracker.js'
import { showWatch, storyDate } from './storyClock.js'
import { gearCells, pocketMirror } from './pocketMirror.js'
import { isHat, wornHat } from './hats.js'
import { clips, nightGear } from './wornTools.js'
import { blastCooldown } from './quarry.js'
import { garmentArt } from './equipmentPortrait.js'
import { itemPicture } from './craftMaterials.js'
import { shoeNames, canChangeShoes } from './shoes.js'
import { allGarments, wornGarment } from './garments.js'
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
  Hammer,
  Wallpaper,
  Sparkles,
  Gamepad2,
  LockKeyhole,
  LockKeyholeOpen,
  AudioLines,
  Eye,
  EyeOff,
  Search,
  X,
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
  Bookmark,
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
  ListChecks,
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
import { albumCats as cats, cats as streetCats, visitors, outNow } from './cats.js'
import { signalRange } from './catSignal.js'
import { tishkaSeen } from './tishkaCase.js'
import { tishkaNote } from './tishkaNotes.js'
import { catLandmark, catTrack } from './catTrack.js'
import './catTrack.css'
import { badges, chapters, riddles, sealed } from './badges.js'
import { posterOf } from './posterPlan.js'
import { album, rumours, slotKey, slotKeys, themes } from './pocket.js'
import { carried, kindName, packedCells, pockets, verbOf } from './items.js'
import { frontItem, itemLabel, layers, portionLabel, portions, stackLabel, stackPicture } from './stackView.js'
import { fitIds } from './fitPlan.js'
import { food } from './foodPlan.js'
import { dialId } from './dialPlan.js'
import { socketRows } from './dialMenu.js'
import { mapperId } from './mapperPlan.js'
import { isPart } from './partPlan.js'
import { cassettes, deckId, isTape, tapeNumber } from './tapeList.js'
import { changeGarment, changeWear, space, usedPockets } from './lostPlan.js'
import { secrets } from './secrets.js'
import { tr, english } from './language.js'
import { money } from './money.js'
import { lakeWallpaper, catPortrait, graniteScene, quarryScene } from './phoneArt.js'
import { quarryDistance } from './quarry.js'
import { Mushroom } from './mushroomIcon.js'
import { Sled } from './sledIcon.js'
import { tops } from './summitPlan.js'
import { sketchLead } from './summitSketch.js'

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

export function makePhone({ modal, dialog, icon: drawIcon, inspectItem, turnStamp, craft, toggleLaser, toggleViewer, flaskAction, finder, atGrocer, returnContainers, sellFish, reduced, quietUI = () => reduced, aid, returnTo, travelBlock, handleCopy, rideInParcel, bins, slot = () => 0, bench, retrofit, fitDial, openDial, bag, s, toggleFlashlight, flashlightButton, gearChanged, raiseWrist, useLens, toggleItem, putDown, handoff, consume, music, playMusic, changeTape, fitPart, rocketAction, aimedRocket, catLocations, callCat, quarry, level, showOnMap, openMap, mapped = () => true, preview = previewWalker({ s, bag, slot, reduced }) }) {
  let page, basePage, reading, timer, catTab, chosen, chosenAt = 0
  let unlocked = false, planning = false
  // The same Lucide shapes recur in slots, actions and the live mirror.
  // Cache only the immutable SVG, never item labels, counts or state.
  const icons = new WeakMap()
  function icon(shape, size = 19) {
    let sizes = icons.get(shape)
    if (!sizes) icons.set(shape, sizes = new Map())
    if (!sizes.has(size)) sizes.set(size, drawIcon(shape, size))
    return sizes.get(size)
  }
  const isOpen = () => modal.open && modal.classList.contains('phone')
  const text = (pair) => tr(pair[0], pair[1])
  const amount = n => n.toLocaleString(english ? 'en-US' : 'ru-RU')
  const appCount = (count, total) => total ? `${count}<small> / ${total}</small>` : count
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
    return words ? text(words) : at ? tr('Видели рядом: ', 'Last seen near: ') + catLandmark(at) : ''
  }
  // How far it is and in which direction, for somebody on foot.
  function bearingTo(point, precise = false) {
    const { x, z } = point
    const dx = x - s.x, dz = z - s.z, metres = Math.hypot(dx, dz)
    if (metres <= 2) return tr('Рядом', 'Nearby')
    const distance = amount(Math.round(metres)) + tr(' м', ' m')
    if (s.watch && !s.neural) return distance
    const heading = (Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8
    return distance + ' · ' + winds()[heading] + (precise ? ' ' + paperBearing(s, point) : '')
  }
  // Only replace the readout when it changes. Leave numbered pockets and any drag in progress alone.
  let lastMirror, cardSize, fitting
  const detail = node => node?.dataset.wear ? '[data-wear="' + node.dataset.wear + '"]' : '.mirrorStatus'
  function reflect(items = carried(s, bag), used = usedPockets(s, bag, items)) {
    // A refused pickup can free a pocket without changing any tile.
    // Leave the grid and the player's focus in place during a drag.
    const bar = modal.querySelector('.packMeter progress')
    if (bar && bar.getAttribute('value') !== String(used)) {
      bar.setAttribute('value', used)
      bar.nextElementSibling.textContent = used + ' / ' + space(bag)
      lastBag.meter = null
    }
    const panel = modal.querySelector('.inventoryMirror')
    if (!panel) return
    const html = pocketMirror({ s, aid, bag, icon, slot: slot(), used, items, portraitReady: preview.ready })
    if (lastMirror === html) return preview.refresh()
    lastMirror = html
    const opened = panel.querySelector('details[open]'), active = document.activeElement
    let focus
    if (panel.contains(active)) {
      if (active.matches('canvas.equipmentPortrait')) focus = 'canvas.equipmentPortrait'
      else if (active.matches('summary')) focus = detail(active.closest('details')) + ' summary'
      else if (active.dataset.shoes) focus = '[data-shoes="' + active.dataset.shoes + '"]'
      else if (active.closest('.mirrorWear')) {
        const row = active.closest('.mirrorWear')
        const key = ['clip', 'layer', 'piece', 'light', 'inspect', 'use', 'examine', 'put'].find(k => active.hasAttribute('data-' + k))
        focus = detail(row) + (key ? ' [data-' + key + '="' + active.getAttribute('data-' + key) + '"]' : ' summary')
      } else focus = '[data-bandage]'
    }
    const list = panel.parentNode, top = list.scrollTop, offset = panel.scrollTop
    panel.innerHTML = html
    for (const tile of panel.querySelectorAll('.mirrorWear summary[data-equipped]')) {
      const info = tile.nextElementSibling
      if (!isHat(tile.dataset.equipped)) info.querySelector('b').insertAdjacentHTML('afterend', fieldNote(true, tile.dataset.equipped))
      const actions = info.querySelector('.mirrorPairs') ?? info
      actions.insertAdjacentHTML('beforeend', examineButton(tile.dataset.equipped))
    }
    preview.mount(panel.querySelector('svg.equipmentPortrait'))
    showWatch(panel, s, bag)
    const restore = opened && panel.querySelector(detail(opened))
    if (restore) restore.open = true
    panel.scrollTop = offset
    list.scrollTop = top
    if (focus) (panel.querySelector(focus + ':not(:disabled)') ?? panel.querySelector('.mirrorStatus summary'))?.focus({ preventScroll: true })
  }
  const context = () => [dayContext(s, bag), s.tea?.cups.some(Boolean), s.tea?.breakfast].join()
  let lastFinder
  function updateFinder() {
    const body = modal.querySelector('.craftJournal')
    if (!body) return
    const view = reading === 'beacon' ? beaconView : finderView
    const html = view(s, bag, icon, finder)
    if (lastFinder === html) return
    const top = body.scrollTop
    const button = document.activeElement
    const key = ['data-track', 'data-stop-track', 'data-flag', 'data-mark'].find(attr => button?.hasAttribute(attr))
    body.innerHTML = lastFinder = html
    body.scrollTop = top
    if (key) body.querySelector(`[${key}="${button.getAttribute(key)}"]`)?.focus({ preventScroll: true })
  }
  let shownContext
  const tick = (items, used) => {
    if (modal.querySelector('[data-inspection]')) return
    if (page === 'craft' && (reading === 'finder' || reading === 'beacon')) return updateFinder()
    if (page === 'craft' && !reading && !bag.craftGrade('beacon') &&
        !!finder?.beacons?.().length !== !!modal.querySelector('.craftLinks [data-read=beacon]')) return refresh()
    if (page === 'craft' && reading === 'flask') {
      // The tap or fire can go out while another player is here.
      const options = flaskOptions(s, bag)
      for (const b of modal.querySelectorAll('[data-flask]')) b.disabled = !options[b.dataset.flask]
      return
    }
    showWatch(modal, s, bag)
    if (page === 'home' && !items) {
      const tile = modal.querySelector('[data-app="inventory"] span')
      if (tile) {
        const count = appCount(usedPockets(s, bag, carried(s, bag, false)), space(bag))
        if (tile.innerHTML !== count) tile.innerHTML = count
      }
      return
    }
    if (page === 'inventory') {
      const slip = modal.querySelector('.daySlip')
      if (slip) {
        if (shownContext !== context()) return refresh()
      }
      return reflect(items, used)
    }
    const fire = modal.querySelector('[data-blast]')
    if (fire) {
      fire.style.setProperty('--wait', Math.min(1, quarry.cooldown / blastCooldown) + 'turn')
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
      let label = haunt(cat.name, positions)
      hint.hidden = !label || (!!spot && !cat.hidden)
      if (spot) label = bearingTo(spot)
      const line = spot ? way.lastElementChild : hint
      if (line.textContent !== label) line.textContent = label
      const tracker = way.nextElementSibling
      if (tracker) {
        const clue = walking ? catTrack(s, bag, cat, positions, level) : ''
        tracker.hidden = !clue
        if (tracker.lastElementChild.textContent !== clue) tracker.lastElementChild.textContent = clue
      }
    }
    const out = modal.querySelector('[data-out]')
    if (out) out.hidden = !stranger
  }
  function achievements() {
    const covers = [Footprints, Gamepad2, Leaf, Tent, MountainSnow, UsersRound, Cat]
    const entry = id => {
      const words = badges[id], done = bag.earned.has(id), count = !done && bag.progress(id)
      const hint = !done && riddles[id] ? text(riddles[id]) : tr(words[2], words[3])
      return `<details class="medalTile ${done ? 'earned' : ''}${fresh.has(id) ? ' fresh' : ''}" data-badge="${id}">
        <summary><i>${icon(badgeIcons[id], 23)}</i><b>${text(words)}${sealed.has(id) ? `<u title="${tr('Было тайным', 'Was a secret')}">${icon(Sparkles, 13)}</u>` : ''}</b>
        ${done ? `<span aria-label="${tr('Получено', 'Unlocked')}" role="img">${icon(Check, 15)}</span>`
        : count?.[0] ? `<small>${amount(count[0])} / ${amount(count[1])}</small>
          <progress value="${count[0]}" max="${count[1]}" aria-label="${count[0]} / ${count[1]}"></progress>` : ''}</summary>
        <p>${hint}</p></details>`
    }
    // Chapters have fixed cover art. Hidden achievements contribute a count only.
    return `<p class="chapterNote">${tr('Нажмите на медаль, чтобы узнать больше. «?» — тайные достижения.', 'Select a medal for details. “?” marks a secret.')}</p>
      ${chapters.map(({ name, note, ids }, index) => {
        const earned = ids.filter(id => bag.earned.has(id)).length
        const shown = ids.filter(bag.revealed), left = ids.length - shown.length
        return `<details class="medalBook" ${shown.some(id => fresh.has(id)) ? 'open' : ''}>
          <summary>${icon(covers[index] || Trophy, 22)}<b>${text(name)}
            <progress max="${ids.length}" value="${earned}" aria-label="${text(name)}"></progress></b>
            <span>${earned} / ${ids.length}</span>${icon(ChevronLeft, 16)}</summary>
          ${note ? `<p class="chapterNote">${text(note)}</p>` : ''}
          <div class="medalGrid">${shown.map(entry).join('')}</div>
          ${left ? `<div class="secrets" role="img" aria-label="${tr('Тайные', 'Secret')}: ${left}">${'<i aria-hidden="true">?</i>'.repeat(left)}</div>` : ''}
        </details>`
      }).join('')}`
  }
  function catAlbum() {
    const pending = !bag.knowsRecipe('signal') && tishkaSeen(bag)
    catTab ??= pending ? 'hiders' : visitors.some(cat => outNow(cat, s)) ? 'visitors' : 'locals'
    const guests = catTab === 'visitors', hidden = catTab === 'hiders'
    const range = catTab === 'locals' && signalRange(bag.craftGrade('signal'))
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
        <button class="catWay" data-find="${name}" title="${tr('Показать на карте', 'Show on the map')}" hidden>${icon(MapPinned, 13)}<em></em></button>
        ${!seen && bag.craftGrade('tracker') ? `<div class="catTrack" hidden>${icon(PawPrint, 13)}<em></em></div>` : ''}</div>
        ${range && seen && streetCats.some(cat => cat.name === name) ? `<button class="catCall" data-signal-cat="${name}"
          aria-label="${tr('Позвать', 'Call')} · ${tr(ru, name)}" ${s.mode === 'walk' ? '' : 'disabled'}>${icon(Signal, 14)}${tr('Позвать', 'Call')}</button>` : ''}
        ${clue && seen ? `<div class="visitWhen">${icon(clue[2], 16)}${text(clue)}</div>` : ''}
      </div>`
    })
    return `<div class="catSwitch">
      ${[['locals', PawPrint, tr('Местные', 'Locals')], ['visitors', MoonStar, tr('Гости', 'Visitors')], ...missing ? [['hiders', Search, tr('Пропавшие', 'Missing')]] : []]
        .map(([id, shape, label]) => `<button data-cats="${id}" aria-pressed="${id === catTab}">${icon(shape, 15)}${label}</button>`).join('')}
    </div>
    ${hidden ? tishkaNote(bag) : group.some(c => !bag.seen.has(c.name)) ? `<div class="visitCount">${tr('Погладьте кошку, чтобы добавить её в альбом', 'Pet a cat to add it to your album')}</div>` : ''}
    ${range ? `<div class="visitCount">${tr('Сигнальный свисток', 'Signal whistle')} · ${range}${tr(' м', ' m')}</div>` : ''}
    ${guests ? `<div class="visitCount" data-out hidden><b>${tr('Сейчас на улице кто-то незнакомый', 'Somebody you have not met is out now')}</b></div>` : ''}
    ${catTab === 'locals' && group.some(c => !haunt(c.name)) ? `<div class="visitCount">${icon(PawPrint, 15)}${tr('Ищите незнакомых кошек в посёлке.', 'Look for unfamiliar cats around town.')}</div>` : ''}
    <div class="album${guests ? ' visitors' : hidden ? ' hiders' : ''}">${cards.join('')}</div>
    <div class="tip">${icon(hidden && more ? Search : Heart, 15)}${hidden && more ? tr('Кто-то ещё не вернулся домой. Отрывайте листочки с объявлений и слушайте, кто мяукает', 'Somebody else has not come home. Tear a strip off the posters and listen for a meow')
      : `${tr('Поглажено', 'Petted')} · ${bag.petted.size} / ${all.length}`}</div>`
  }
  function secretList() {
    const complete = bag.found.size === secrets.length
    return secrets.map(secret => {
      const found = bag.found.has(secret.id)
      const detail = found ? text(secret.story) : s.watch && secret.id === 'granite'
        ? tr('На граните под соснами вырезан круг с тремя лучами.', 'A circle with three spokes, cut into the granite under the pines.')
        : text(secret.hint)
      return `${secret.id === 'granite' ? graniteScene(found) : ''}
      <div class="entry ${found ? 'earned' : ''}">
        <i>${icon(found ? Rocket : Mountain, 23)}</i>
        <div><b>${text(found ? secret.name : secret.clue)}</b>
        <small>${detail}</small></div>
      </div>`
    }).join('') + (s.watch && !complete ? '' : `<div class="tip">${icon(Sparkles, 17)}${complete ? tr(
      'Когда свечение погаснет, нажмите на знак ещё раз.',
      'Press the mark again after the glow fades.',
    ) : tr(
      'Осмотрите место на прогулке. Рядом с находкой появится подсказка.',
      'Explore on foot. A prompt appears when you reach something unusual.',
    )}</div>`)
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
      const height = metres(level(top.x, top.z))
      const mapLabel = tr('На карте', 'On the map') + ' · ' + text(top.name)
      return `<div class="entry top ${done ? 'earned' : ''}"><i class="ridge">${icon(done ? NotebookPen : MountainSnow, 19)}<b>${height}</b></i>
        <div><b>${text(top.name)}</b><small>${done ? `<strong>${tr('Подписано', 'Signed')} ✓ </strong>` : ''}${walking ? `<span data-top="${top.id}"></span>` : ''}${sketchLead(top.id, bag)}</small></div>
        ${mapped() ? `<button data-peak="${top.id}" title="${mapLabel}" aria-label="${mapLabel}">${icon(MapPinned, 19)}</button>` : ''}</div>`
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
    return `<div class="deckFace${deck.on ? ' rolling' : ''}" data-tape-index="${deck.tape}">
      ${key('-1', SkipBack, tr('Предыдущая кассета', 'Previous cassette'), list.length ? still : 'disabled')}
      ${key('0', deck.on ? Square : Play, deck.on ? tr('Остановить', 'Stop') : tr('Включить', 'Play'), still)}
      ${key('1', SkipForward, tr('Следующая кассета', 'Next cassette'), list.length ? still : 'disabled')}
      <span><b>${text(cassettes[deck.tape].title)}</b><small>${deck.on ? tr('играет', 'playing') : tr('остановлен', 'stopped')}<span class="hotkey"> · P</span></small></span>
    </div>${deck.fit === null ? '' : `<div class="deckFace fitted">${itemPicture(fitIds[deck.fit]) || icon(CircuitBoard, 19)}<span>${text(food(fitIds[deck.fit]).name)}</span>
      <button data-fit="" ${still}>${tr('Вынуть', 'Take out')}</button></div>`}`
  }
  function workshop() {
    const id = bench?.()
    if (!id) return ''
    const glass = id === 'lens', fitted = bag.fitted(id)
    const ready = canFit(bag, id)
    const title = glass ? tr('Бинокль', 'Binoculars') : tr(...shoeNames.felt)
    const missing = glass ? tr('Принесите бинокль.', 'Bring binoculars.') :
      tr('Принесите тапочки из «Одежды +» на Юбилейной, 3.', 'Bring slippers from Odezhda + at 3 Yubileynaya.')
    const label = tr(...fitLabels[id])
    return `<section class="item">
      <div class="entry"><div class="benchPreview">${glass ? itemPicture('lens') : garmentArt('felt', slot(), fitted)}
      ${icon(fitted ? Check : glass ? Target : Snowflake, 17)}</div><div><b>${title} · 7–20</b>
      <small>${tr(...(fitted ? improvements : dies)[id])}</small>${ready || fitted ? '' : `<small>${missing}</small>`}</div></div>
      ${ready && !fitted ? `<div class="itemActions"><button data-retrofit="${id}">${label}</button></div>` : ''}
    </section>`
  }
  let entries = []
  function fieldNote(worn, id) {
    if (!nightGear.includes(id) || !s.neural || !s.watch || !bag.knows('carry-worn')) return ''
    return `<small class="fieldState">${worn
      ? tr('Со мной до утра', 'Stays with me overnight')
      : tr('Надень до полуночи, чтобы сохранить.', 'Equip to carry through midnight.')}</small>`
  }
  function examineButton(id, compact = false) {
    if (!inspectItem) return ''
    const label = tr('Осмотреть', 'Inspect')
    return `<button data-examine="${id}" aria-keyshortcuts="R" class="${compact ? 'lay' : ''}"
      title="${label} · R" aria-label="${label}">${icon(Search, 16)}${compact ? '' : label + '<span class="hotkey"> · R</span>'}</button>`
  }
  // Local tape actions already refresh through deckTip. Compare against
  // the controls we actually drew for delayed replies and the end of a swap.
  const deckState = () => s.deck?.mine ? [music()?.handy(), s.deck.on, s.deck.tape, s.deck.fit].join() : ''
  let shownDeck
  function syncDeck() {
    if (page === 'inventory' && isOpen() && shownDeck !== deckState()) refresh()
  }
  let lastBag, keyboardPick, guided, moving, cancelDrag
  function inventory(used, items) {
    shownDeck = deckState()
    if (planning) {
      shownContext = context()
      return { html: `<div class="inventoryMirror"></div>
        <section class="inventoryBag daySheet" aria-label="${objectivesTitle()}">
          ${daySheet(s, bag, icon, bearingTo, bins?.(), travelBlock)}
        </section>` }
    }
    entries = pockets(s, bag, items.filter(i => !i.wear)).concat(gearCells(s, bag, slot()))
    const keyed = matchMedia('(pointer: fine)').matches
    const packed = packedCells(entries, bag)
    if (!entries.some(i => i.slot === chosen)) chosen = (!chosen && entries.find(i => i.held) || packed[Math.min(chosenAt, packed.length - 1)])?.slot
    chosenAt = Math.max(0, packed.findIndex(i => i.slot === chosen))
    const paint = item => item.colour ? `style="--paint:${item.colour}"` : ''
    const tile = (key, item) => {
      if (!item) return key ? `<div class="slot" data-key="${key}"><kbd>${key}</kbd></div>` : '<div class="slot"></div>'
      const { slot, shape, held } = item
      const front = frontItem(item), mixed = item.items.length > 1
      const count = mixed ? front.count : item.count
      const folder = slot === 'papers'
      const fresh = (folder || slot === 'fax') && item.items.some(i => unreadFace(i.id, bag))
      const name = (folder ? folderTitle() : mixed ? stackLabel(item) : itemLabel(item)) +
        (count === null ? '' : ', ' + count) + portionLabel(front) +
        (held ? tr(' · В руке', ' · In hand') : '') + (fresh ? tr(' · Не прочитано', ' · Unread') : '')
      const hint = key && mixed ? tr('Зажмите ' + key + ' на прогулке для выбора', 'Hold ' + key + ' on a walk to choose') : ''
      return `<button class="slot ${held ? 'held' : ''}" ${key ? `data-key="${key}"` : ''} data-item="${slot}" ${mixed ? `data-front="${item.id}"` : ''} aria-haspopup="dialog" aria-keyshortcuts="R Shift+F10 M" ${item.wear ? 'data-wear-only' : ''}
        aria-pressed="false" title="${hint ? name + ' · ' + hint : name}" aria-label="${name}">${key ? `<kbd>${key}</kbd>` : ''}
        <u ${paint(item)}>${item.art || itemPicture(folder ? slot : item.id) || icon(shape, 25)}</u>
        <b class="slotName">${folder ? folderTitle() : front.source || front.name}</b>
        ${layers(item, icon)}${held ? `<i class="slotHand" aria-hidden="true">${icon(Hand, 13)}</i>` : ''}
        ${fresh ? '<i data-unread="front"></i>' : ''}${count === null ? '' : `<span>${count}</span>`}${portions(front)}</button>`
    }
    const title = bag.pack ? tr('Рюкзак', 'Backpack') : tr('Карманы', 'Pockets')
    const capacity = space(bag), grid = inventoryGrid(packed, capacity, bag)
    const cells = grid.map((item, i) => {
      const key = item ? item.key : slotKeys[i]
      return tile(keyed ? key : null, item)
    })
    const bench = workshop()
    const wallet = !s.watch ? '' : s.mode === 'walk' && handoff?.()?.active
      ? `<button class="giveMoney" data-give="roubles" aria-label="${tr('Передать деньги', 'Give roubles')} · ${money(bag.roubles)}" title="${tr('Передать деньги', 'Give roubles')}">${icon(HeartHandshake, 16)}<span class="roubles">${money(bag.roubles)}</span></button>`
      : `<span class="roubles">${money(bag.roubles ?? 0)}</span>`
    const meter = `<div class="packMeter">${icon(Backpack, 20)}<b>${title}</b>
          <progress value="${used}" max="${capacity}" aria-label="${title}"></progress><span>${used} / ${capacity}</span>
          ${wallet}
          ${craft ? `<button data-craft>${icon(Hammer, 15)}${tr('Сборка', 'Craft')}${freshRecipes.size ?
            `<small data-new-recipes>${freshRecipes.size}</small>` : ''}</button>` : ''}
        </div>`
    const footer = bench ? `<div class="fieldNotes">${bench}</div>` : '<div class="slotGuide"></div>'
    return { title, grid, cells, meter, footer, saved: bag.saved, get html() {
      return `<div class="inventoryMirror"></div>
        <section class="inventoryBag" aria-label="${title}">
          ${meter}<div class="slots">${cells.join('')}</div>${footer}
        </section>`
    } }
  }
  // Keep the live grid and portrait in place on moves, key assignments and
  // incoming items. A different bag or a page change needs a fresh layout.
  function updateGrid(root, before, after, landed) {
    if (!before?.cells || !after?.cells || before.title !== after.title || before.saved !== after.saved) return false
    const grid = root.querySelector('.slots')
    if (!grid) return false
    closeActions(false)
    const moved = before.cells.length !== after.cells.length || before.cells.some((html, i) => html !== after.cells[i])
    const positions = moved && !quietUI() && gridPositions(grid)
    if (before.meter !== after.meter) grid.previousElementSibling.outerHTML = after.meter
    if (before.footer !== after.footer) grid.nextElementSibling.outerHTML = after.footer
    const cells = grid.children
    if (before.cells.length !== after.cells.length) grid.innerHTML = after.cells.join('')
    else after.cells.forEach((html, i) => {
      if (html !== before.cells[i]) cells[i].outerHTML = html
    })
    select(chosen)
    animateGrid(grid, positions, landed)
    return true
  }
  // Generate only the actions for the requested cell, on demand.
  function itemActions(place, variant, selectionOnly = false) {
    const disabled = s.mode === 'walk' ? '' : 'disabled'
    const worn = Object.values(bag.wornTools())
    const { slot: chosen, items: group } = place
    if (chosen === 'papers') return paperIndex(bag, s.paper, icon, { walking: !disabled })
    const paint = item => item.colour ? `style="--paint:${item.colour}"` : ''
    const planted = s.planted.length, aimed = planted && aimedRocket()
    const action = (data, label, key, off = disabled) =>
      `<button ${data} ${off}>${label}${key ? `<span class="hotkey"> · ${key}</span>` : ''}</button>`
    const hold = item => `<button class="take" data-hold="${item.id}" ${disabled}>${item.held
      ? s.sparkTime && item.id === 'sparklers' ? tr('Потушить', 'Put out') : tr('Убрать', 'Put away')
      : tr('Взять в руку', 'Take in hand')}${item.key ? `<span class="hotkey"> · ${item.key}</span>` : ''}</button>`
    const give = k => {
      const exchange = handoff?.()
      return !disabled && !isPaper(k) && exchange?.active && exchange.available(k)
        ? action(`data-give="${k}"`, icon(HeartHandshake, 16) + tr('Передать', 'Give')) : ''
    }
    const extras = {
      lens: () => [action('data-use="lens"', s.binoculars ? tr('Опустить', 'Lower') : tr('Посмотреть', 'Look through'), 'B')],
      [dialId]: () => [action('data-use="dial"', tr('Открыть', 'Open'))],
      [mapperId]: () => [action('data-use="map"', tr('Открыть', 'Open'), 'M')],
      rockets: () => [
        ...(aimed ? [action('data-rocket="hold"', tr('Забрать эту', 'Take this one back'), 'X')] : []),
        ...(planted ? [action('data-rocket="collect"', tr('Собрать стоящие · ', 'Collect standing · ') + planted)] : []),
      ],
    }
    // Only the selected variant owns action buttons. Choosing another picture
    // doesn't equip, drop or give anything, even when the list changes remotely.
    if (group.length > 1) {
      const pick = group.find(i => i.id === variant) ?? frontItem(place)
      const remembered = bag.rememberedItem(chosen)
      const ready = group.find(i => i.id === remembered) ?? group[0]
      const current = ready.id === pick.id
      const makeFirst = current ? tr('Выбран для быстрого доступа', 'Ready for quick access') : tr('Выбрать для быстрого доступа', 'Make ready for quick access')
      const shortcut = place.key && matchMedia('(pointer: fine)').matches ? `<kbd>${place.key}</kbd>` : ''
      const selection = `<section class="stackFront">
          <u aria-hidden="true" ${paint(pick)}>${itemPicture(pick.id) || icon(pick.shape, 34)}</u>
          <b>${itemLabel(pick)}</b>
          <button data-set-front="${pick.id}" aria-pressed="${current}" aria-label="${makeFirst}" title="${makeFirst}">
            ${icon(Bookmark, 16)}${current ? tr('Выбрано', 'Ready') : tr('Выбрать', 'Set ready')}${shortcut}
          </button></section>
          <div><button data-hold="${pick.id}" aria-pressed="${pick.held}" ${disabled}>${icon(Hand, 16)}${pick.held ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')}</button>
          ${isTape(pick.id) && s.deck?.mine ? action(`data-tape="${tapeNumber(pick.id)}"`, icon(Plug, 16) + tr('Вставить', 'Put in'), '', disabled || (music()?.handy() ? '' : 'disabled')) : ''}
          ${isPart(pick.id) && s.deck?.mine ? `<button data-fit="${pick.id}" aria-label="${tr('Вставить', 'Put in')}" title="${tr('Вставить', 'Put in')}" ${disabled || (music()?.handy() ? '' : 'disabled')}>${icon(Plug, 17)}</button>` : ''}
          ${examineButton(pick.id, true)}${give(pick.id)}
          <button data-put="${pick.id}" aria-label="${tr('Положить', 'Put down')}" title="${tr('Положить', 'Put down')}" ${disabled}>${icon(ArrowDownToLine, 17)}</button></div>`
      if (selectionOnly) return selection
      const tip = chosen === 'tapes' && s.deck?.mine ? tr('Магнитофон может остаться в рюкзаке.', 'The player can stay in the bag.') : ''
      return `<div class="stackPicker">
        <div class="stackTitle"><b>${kindName(chosen)}</b>${layers(place, icon)}${tip ? `<small>${tip}</small>` : ''}</div>
        <div class="stackChoices">${group.map(i =>
          `<button data-variant="${i.id}" aria-pressed="${pick === i}" ${paint(i)}>
          ${stackPicture(i, icon)}${ready === i ? `<em title="${tr('Быстрый доступ', 'Quick access')}">${icon(Bookmark, 13)}</em>` : ''}</button>`).join('')}</div>
        <div class="stackSelection" aria-live="polite">
          ${selection}
        </div></div>`
    }
    return group.map(item => {
      if (item.id === 'token' && !bag.linked) return `<div class="item"><div class="entry">${item.art}
        <div><b>${item.name}</b><small>${item.use}</small></div></div>
        <div class="itemActions">${examineButton(item.id)}</div></div>`
      if (item.wear) {
        const hat = isHat(item.id), loose = isStarterWear(item.id)
        const same = hat ? item.id === wornHat(s, slot()) : loose && bag.wears(item.id)
        const limited = same || (hat ? s.helmet : ['coat', 'hands', 'legs', 'feet'].includes(item.wear) && !canChangeShoes(s))
        const note = !hat ? fieldNote(false, item.id) : s.helmet ? `<small>${tr('Сначала снимите каску.', 'Take off your helmet first.')}</small>` : ''
        return `<div class="item"><div class="entry">${item.art}
          <div><b>${item.name}</b><small>${item.use}</small>${note}</div>
        </div><div class="itemActions"><button class="${isApparel(item.id) ? '' : 'take'}" data-clip="${item.id}" data-equip="${item.wear}" ${limited ? 'disabled' : ''}>
          ${same ? tr('Уже надето', 'Already equipped') : tr('Надеть', 'Equip')}</button>
          ${isApparel(item.id) ? hold(item) : ''}
          ${loose ? give(item.id) + action(`data-put="${item.id}"`, tr('Положить', 'Drop')) : ''}${examineButton(item.id)}</div></div>`
      }
      const none = item.count === 0 && !item.held, verb = verbOf(item.id, bag), deck = item.id === deckId
      const pouring = item.id === 'thermos' && bag.thermosReserved
      const put = pouring ? tr('Передаём чай…', 'Sending tea…') : deck ? tr('Поставить', 'Put down') : tr('Положить', 'Put down')
      const clip = !worn.includes(item.id) && Object.entries(clips()).find(([, options]) => options.includes(item.id))?.[0]
      return `<div class="item">
      <div class="entry" ${paint(item)}>${itemPicture(item.id) || icon(item.shape, 32)}
        <div><b>${itemLabel(item)}${item.count === null ? '' : ' × ' + item.count}</b>
          ${worn.includes(item.id) ? `<small class="onWalker">${tr('На себе · Место в сумке не требуется', 'Equipped · Uses no bag space')}</small>` : ''}
          <small>${item.use}</small>${clip ? fieldNote(false, item.id) : ''}
        ${item.id === 'lens' && s.sighted ? `<small>7–20 · ${tr(...improvements.lens)}</small>` : ''}</div>
      </div>${deck ? player(disabled) : item.id === dialId ? socketRows(bag, icon, disabled) : ''}
      <div class="itemActions">
        ${none || deck && bag.receiver ? '' : hold(item)}
        ${none ? '' : examineButton(item.id) + give(item.id)}
        ${verb ? action(`data-eat="${item.id}"`, verb) : ''}
        ${isPart(item.id) && s.deck?.mine ? action(`data-fit="${item.id}"`, tr('Вставить', 'Put in'), '', disabled || (music()?.handy() ? '' : 'disabled')) : ''}
        ${none || isPaper(item.id) || deck && bag.receiver ? '' : action(`data-put="${item.id}"`, put, '', pouring ? 'disabled' : disabled)}
        ${(extras[item.id]?.() ?? []).join('')}
        ${clip ? action(`data-clip="${item.id}" data-equip="${clip}"`, tr('Закрепить', 'Equip'), '', '') : ''}
      </div>

    </div>`
    }).join('')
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
      <button class="cheatAction" data-blast><i class="quarryTimer" aria-hidden="true">${icon(AudioLines, 19)}</i><span></span></button>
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
  const freshRecipes = new Set()
  function read() {
    if (page === 'achievements') fresh.clear()
    if (page === 'craft' && !reading) freshRecipes.clear()
  }
  function render(view, focus, garment, landed) {
    cancelDrag?.()
    stopMoving(false)
    fitting?.dispose()
    fitting = undefined
    if (view !== page) read()
    if (view !== 'inventory') {
      if (page === 'inventory') preview.hide()
      planning = false
    }
    const previous = view === 'inventory' && page === view && modal.querySelector('.inventoryMirror')
    if (!previous) lastMirror = undefined
    page = view
    if (view !== 'craft') reading = undefined

    const root = modal.querySelector('.screen')
    const items = view === 'inventory' || view === 'home' ? carried(s, bag) : null
    const kinds = items ? usedPockets(s, bag, items) : 0
    const before = lastBag
    lastBag = view === 'inventory' ? inventory(kinds, items) : undefined
    if (previous && updateGrid(root, before, lastBag, landed)) {
      tick(items, kinds)
      if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
      return
    }
    const bagTop = previous && modal.querySelector('.inventoryBag').scrollTop
    const panelTop = previous && previous.scrollTop
    const records = planning ? [...root.querySelectorAll('details.dayRecord[open]')].map(el => el.dataset.record) : []
    const moreOpen = planning && root.querySelector('.otherLeads[open]')
    const apps = {
      achievements: [tr('Достижения', 'Achievements'), Trophy, bag.earned.size, Object.keys(badges).length],
      cats: [tr('Кошки', 'Cats'), Cat, bag.seen.size, bag.knownCats().length],
      secrets: [tr('Секреты', 'Secrets'), Orbit, bag.found.size, secrets.length],
      inventory: [tr('Инвентарь', 'Inventory'), Backpack, kinds, space(bag)],
      ...(s.watch && bag.linked && { notebook: [tr('Открытия', 'Discoveries'), NotebookPen, ''] }),
      summits: [tr('Вершины', 'Summits'), FlagTriangleRight, bag.signed.size, tops.length],
    }
    const home = view === 'home'
    if (home && s.watch && root.dataset.page !== 'home') bag.observeDate?.(s.watch.day)
    root.dataset.page = view
    root.classList.toggle('phoneMotion', !quietUI())
    root.classList.toggle('craftMotion', view === 'craft' && !quietUI())
    if (view === 'craft') {
      lastFinder = null
      const filtered = root.querySelector('[data-ready-only][aria-pressed=true]')
      root.innerHTML = craftBook(s, bag, icon, reading, bearingTo, atGrocer?.(), finder, freshRecipes)
      if (filtered) root.querySelector('[data-ready-only]:enabled')?.setAttribute('aria-pressed', 'true')
      const target = (focus && root.querySelector(focus)) || root.querySelector('[data-craft-back]')
      if (basePage === 'craft') {
        root.querySelector('[data-craft-back]').setAttribute('aria-label', tr('К прилавку', 'Back to the counter'))
        root.querySelector('.returnSlip')?.scrollIntoView({ block: 'nearest' })
      }
      target.focus({ preventScroll: true })
      return
    }
    if (view === 'wardrobe') {
      fitting = fittingRoom({ root, s, bag, slot, icon, reduced: quietUI(), garment, gearChanged })
      return
    }
    // After visiting Home, even an app first opened by a shortcut goes back here.
    if (home) basePage = view
    const cheatTitle = tr('Читы', 'Cheats')
    const title = home ? tr('Кузнечное', 'Kuznechnoe') : view === 'cheats' ? cheatTitle : view === 'wallpaper' ? tr('Обои', 'Wallpaper') : apps[view][0]
    const steps = amount(bag.steps)
    const content = home
      ? `
      ${lakeWallpaper(bag.wallpaper)}
      <div class="phoneIntro"><h2>${title}</h2>
        <div class="phoneClock"><time></time>${s.watch ? '<b>' + storyDate() + '</b>' : ''}</div>
        <span>${icon(Footprints, 16)} ${tr('Шаги', 'Steps')} · ${steps}
          <button data-app="wallpaper" title="${tr('Обои', 'Wallpaper')}" aria-label="${tr('Обои', 'Wallpaper')}">${icon(Wallpaper, 16)}</button></span>
      </div>
      <div class="apps">${Object.entries(apps).filter(([id]) => apps.notebook || id !== 'summits')
        .map(
          ([id, [name, shape, count, total]]) =>
            `<button data-app="${id}"${id === 'achievements' && fresh.size ? ' class="fresh"' : ''}><i>${icon(shape, 26)}</i>
          <span>${appCount(count, total)}</span><b>${name}</b></button>`,
        )
        .join('')}
      </div>
      ${apps.notebook ? '' : `<button class="cheatApp topsApp" data-app="summits"><i>${icon(FlagTriangleRight, 21)}</i>
        <b>${apps.summits[0]}</b><span>${bag.signed.size}<small> / ${tops.length}</small></span>
      </button>`}
      <button class="cheatApp" data-app="cheats"><i>${icon(Gamepad2, 21)}</i>
        <b>${cheatTitle}</b>${icon(unlocked ? LockKeyholeOpen : LockKeyhole, 16)}
      </button>`
      : `${view === 'wallpaper' ? lakeWallpaper(bag.wallpaper) : ''}<div class="phoneTitle">
         <button data-app="home" aria-label="${tr('Назад', 'Back')}">${icon(ChevronLeft, 22)}</button>
         <h2>${planning ? objectivesTitle() : title}</h2>
         ${view === 'inventory' && !planning ? indexButton(icon) : ''}
         ${view === 'inventory' && s.watch && s.overnight ? `<button data-today aria-pressed="${planning}" aria-label="${planning ? title : objectivesTitle()}">
           ${planning ? icon(Backpack, 16) + title : icon(ListChecks, 16) + objectivesTitle()}</button>` : ''}
       </div>
       <div class="phoneList" tabindex="0" aria-label="${title}">
         ${
           view === 'notebook' ? notebook(s, bag, icon) : view === 'cheats' ? cheats() : view === 'wallpaper' ? wallpapers() : view === 'inventory'
             ? lastBag.html
             : `
           <div class="meter"><progress value="${apps[view][2]}" max="${apps[view][3]}"></progress>
           ${apps[view][2]} / ${apps[view][3]}</div>
           ${view === 'cats' ? catAlbum() : view === 'secrets' ? secretList() : view === 'summits' ? summitLog() : achievements()}`
         }
       </div>`
    root.innerHTML = `<div class="phoneStatus"><time></time><span></span>${icon(Signal, 15)}${icon(BatteryFull, 19)}</div>
      ${content}
      ${bag.saved ? '' : `<div class="unsaved">${bag.changedElsewhere
          ? tr('Сохранение изменилось. Прогресс в этой вкладке не записан.', 'Save changed. Progress in this tab is unsaved.')
          : tr('Прогресс только на эту сессию', 'Progress kept for this session only')}</div>`}
      <button class="gesture" data-app="${home ? 'close' : 'home'}"
        aria-label="${home ? tr('Закрыть', 'Close') : tr('Домой', 'Home')}"></button>`
    if (previous) {
      root.querySelector('.inventoryMirror').replaceWith(previous)
      for (const id of records) root.querySelector(`details.dayRecord[data-record="${id}"]`)?.setAttribute('open', '')
      if (moreOpen) root.querySelector('.otherLeads')?.setAttribute('open', '')
      previous.scrollTop = panelTop
      root.querySelector('.inventoryBag').scrollTop = bagTop
    }
    if (lastBag?.cells) select(chosen)
    tick(items, kinds)
    if (view === 'inventory') sizeInventory(root)
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
    if (view === 'achievements') root.querySelector('.medalTile.fresh')?.scrollIntoView({ block: 'center' })
  }
  function menuPanel(content, id, name, movable = false) {
    return `<section class="itemMenu" data-actions="${id}" role="dialog" aria-label="${name}">
      <button class="closeActions" data-close-actions aria-label="${tr('Закрыть', 'Close')}">${icon(X, 17)}</button>
      ${movable ? moveButton(id, icon) : ''}
      <div class="cardWindow"><div class="cardFlow">${content}</div></div>
    </section>`
  }
  function cell(id) {
    if (id === 'roubles') return modal.querySelector('.giveMoney')
    if (id === deckId && bag.receiver) return modal.querySelector('.mirrorWear summary[data-equipped="backpack"]')
    return modal.querySelector(`[data-item="${id}"]`) ?? modal.querySelector(`.mirrorWear summary[data-equipped="${id}"]`)
  }
  function sizeInventory(root) {
    const menu = modal.querySelector('.itemMenu')
    if (menu?.dataset.actions) placeMenu(menu, cell(menu.dataset.actions))
    sizeCards(root)
  }
  function select(id) {
    chosen = id
    const previous = modal.querySelector('.slot[aria-pressed=true]')
    const target = id && modal.querySelector(`.slot[data-item="${id}"]`)
    if (previous !== target) {
      previous?.setAttribute('aria-pressed', 'false')
      target?.setAttribute('aria-pressed', 'true')
    }
    const bar = modal.querySelector('.slotGuide')
    if (!bar) return
    const item = target && entries.find(i => i.slot === id)
    if (guided === item && bar.childElementCount) return
    guided = item
    bar.innerHTML = guide(item, icon, { walking: s.mode === 'walk', inspect: !!inspectItem })
  }
  function closeActions(focus = true) {
    const menu = modal.querySelector('.itemMenu')
    if (!menu) return false
    const target = cell(menu.dataset.actions ?? chosen) ?? modal.querySelector('[data-bag-index]')
    menu.remove()
    if (focus) target?.focus({ preventScroll: true })
    return true
  }
  const indexOrigins = new WeakMap()
  function dismissItem() {
    const origin = indexOrigins.get(modal.querySelector('.itemMenu'))
    if (!origin) return closeActions()
    findItem(origin)
    return true
  }
  function findItem(state) {
    if (!lastBag?.grid || planning) return
    cancelDrag?.()
    const root = modal.querySelector('.screen')
    stopMoving(false)
    closeActions(false)
    root.querySelector('details[open]')?.removeAttribute('open')
    showIndex(root, lastBag.grid, icon, (id, item) => {
      const origin = { ...indexState(modal), typing: false, at: item }
      closeActions(false)
      select(id)
      const menu = showActions(id, item)
      if (menu) indexOrigins.set(menu, origin)
    }, closeActions, state)
  }
  function openActions(tile) {
    if (!tile) return
    closeActions(false)
    const id = tile.dataset.item || tile.dataset.equipped
    select(id)
    if (tile.matches('summary')) {
      tile.closest('details').open = true
      tile.focus({ preventScroll: true })
      return
    }
    showActions(id)
  }
  function showActions(id, variant) {
    const place = entries.find(i => i.slot === id)
    // A live exchange may have removed the exact choice while its
    // actions were open. Return to the bag or results, never a replacement.
    if (!place || planning || variant && !place.items.some(item => item.id === variant)) return
    const root = modal.querySelector('.screen')
    root.querySelector('details[open]')?.removeAttribute('open')
    root.querySelector('.inventoryBag').insertAdjacentHTML('beforeend', menuPanel(itemActions(place, variant), id, place.name, cell(id)?.classList.contains('slot')))
    sizeInventory(root)
    const menu = root.querySelector('.itemMenu')
    const sheet = id === 'papers' && variant && menu.querySelector(`.paperRows [data-examine="${variant}"]`)
    const first = sheet || menu.querySelector('.stackChoices [aria-pressed=true]') || menu.querySelector('.paperRows [data-examine]') || menu.querySelector('.cardFlow button:enabled') || menu.querySelector('button')
    first.focus({ preventScroll: true })
    if (sheet || first.dataset.variant) first.scrollIntoView({ block: 'nearest' })
    return menu
  }
  function showGift(k) {
    const exchange = handoff?.()
    if (!exchange?.active || !exchange.available(k)) return
    const id = k === 'roubles' ? k : chosen
    const root = modal.querySelector('.screen')
    closeActions(false)
    root.querySelector('.inventoryBag').insertAdjacentHTML('beforeend',
      menuPanel(giveMenu(k, icon), id, tr('Передать другу', 'Give to a friend')))
    const menu = root.querySelector('.itemMenu')
    menu.classList.add('giveMenu')
    keepFormFocus(menu, closeActions)
    const form = menu.querySelector('form')
    const update = wireGift(form, k, exchange, bag, () => modal.close())
    sizeInventory(root)
    if (!menu.contains(document.activeElement)) menu.querySelector('button').focus({ preventScroll: true })
    // Refresh only this form, and only while the card is open.
    const nearby = setInterval(() => {
      if (!form.isConnected || !isOpen()) clearInterval(nearby)
      else update()
    }, 250)
  }
  function examine(id) {
    if (!id || !inspectItem) return
    closeActions()
    inspectItem(id)
  }
  function applyWear(place, id, pos, part) {
    if (place === 'ear' && id === 'token' && !bag.linked) {
      examine('token')
      return false
    }
    const row = modal.querySelector(`[data-wear="${place}"]`)
    if (!row) return false
    // The canvas jacket and gaiters share a tile with the outfit underneath.
    // Only the item being replaced should move into the vacated square.
    const visible = row.querySelector('summary').dataset.equipped
    const outfit = part || allGarments[id]?.slot || (!id && allGarments[visible]?.slot)
    const previous = outfit ? wornGarment(bag, outfit) : allGarments[visible] ? undefined : visible
    if (id === previous) return true
    const changed = part ? changeGarment(s, bag, part, id) : changeWear(s, bag, place, id)
    if (!changed) {
      const message = row.querySelector('[role=status]')
      if (message && row.open) {
        message.textContent = place === 'back' && !id
          ? tr('Освободите место в карманах для рюкзака и его содержимого.', 'Make room in your pockets for the backpack and everything in it.')
          : tr('Нет места. Сначала освободите ячейку в сумке.', 'Bag full. Free a space before taking this off.')
      }
      return false
    }
    // A second copy keeps its square. A helmet covers the hat without packing it.
    const stacked = isStarterWear(id) && bag.packed(id)
    if (id && !stacked) bag.releaseCell(id)
    if (previous && pos != null && !stacked && id !== 'helmet') bag.moveCells([previous, pos])
    if (place === 'light') flashlightButton?.()
    const pair = place === 'hands' || place === 'feet'
    // The returned item can land under this popover, including after
    // visiting Objectives. Leave its square open for dragging and Inspect.
    if (outfit || !id) row.open = false
    gearChanged?.(outfit || pair ? 'rip' : undefined)
    planning = false
    chosen = id ?? previous
    const top = modal.querySelector('.phoneList').scrollTop
    render('inventory', detail(row) + ' summary')
    modal.querySelector('.phoneList').scrollTop = top
    if (!quietUI()) modal.querySelector(detail(row) + ' summary')?.animate?.([
      { transform: 'scale(.92)', boxShadow: 'inset 0 0 0 2px var(--highlight)' },
      { transform: 'none', boxShadow: 'inset 0 0 0 0 transparent' },
    ], { duration: 260, easing: 'ease-out' })
    return true
  }
  const position = tile => Array.prototype.indexOf.call(tile.parentElement.children, tile)
  function drop(from, to, dragged = false) {
    const source = from.closest('[data-wear]')?.dataset.wear, dest = to.closest('[data-wear]')?.dataset.wear
    const id = from.dataset.item || from.dataset.equipped
    if (dest) return applyWear(dest, id, source ? undefined : position(from))
    if (source) {
      if (to.dataset.item && !!allGarments[id] !== !!allGarments[to.dataset.item]) return
      return applyWear(source, to.dataset.item ?? null, position(to))
    }
    const cells = Array.from(from.parentElement.children, tile => tile.dataset.item)
    bag.moveInGrid(cells, position(from), position(to))
    chosen = id
    render('inventory', `[data-item="${id}"]`, undefined, dragged ? id : undefined)
  }
  function startMoving(id) {
    const source = cell(id)
    if (!source?.matches('.slot[data-item]')) return
    cancelDrag?.()
    closeActions(false)
    select(id)
    moving = movingSlot(source, icon)
  }
  function stopMoving(focus = true) {
    if (!moving) return false
    const { source } = moving
    moving.stop()
    moving = undefined
    if (focus) source.focus({ preventScroll: true })
    return true
  }
  function finishMove(to) {
    const { source, grid } = moving
    const same = !to || to === source || to.parentElement !== grid || !source.isConnected
    stopMoving(same)
    if (!same) drop(source, to)
  }
  function open(view = 'home', garment) {
    if (view === 'wardrobe' && !garment) return
    if (isOpen()) return render(view, view === 'inventory' ? '.slot[aria-pressed=true]' : undefined, garment)
    if (modal.open) return
    const counter = view === 'creel' || view === 'ledger'
    if (counter || view === 'cookbook') {
      reading = view
      view = 'craft'
    }
    basePage = view === 'craft' && !counter ? 'inventory' : view
    planning = false
    // Start from what is in your hand.
    chosen = undefined
    chosenAt = 0
    dialog(`<div class="screen"></div>`, 'phone')
    const root = modal.querySelector('.screen')
    cardSize?.disconnect()
    if (typeof ResizeObserver !== 'undefined') {
      cardSize = new ResizeObserver(() => sizeInventory(root))
      cardSize.observe(root)
    }
    render(view, view === 'inventory' ? '.slot[aria-pressed=true]' : undefined, garment)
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
    const tiles = '.slot[data-item], .mirrorWear summary[data-equipped]'
    root.oncontextmenu = e => {
      if (page !== 'inventory') return
      e.preventDefault()
      if (!stopMoving() && !planning) openActions(e.target.closest(tiles))
    }
    root.addEventListener('pointermove', e => {
      if (e.movementX || e.movementY) keyboardPick = false
    })
    root.addEventListener('pointerdown', e => {
      keyboardPick = false
      if (moving && !e.target.closest('.placing, .moveMeter')) stopMoving(false)
      if (!e.target.closest('.itemMenu, [data-bag-index]')) closeActions(false)
    }, true)
    root.addEventListener('focusin', e => {
      if (moving && e.target.closest('.placing, .moveMeter')) return
      stopMoving(false)
      if (!e.target.closest('.itemMenu, [data-bag-index]')) closeActions(false)
      if (e.target.matches('.slot[data-item]') && e.target.dataset.item !== chosen) select(e.target.dataset.item)
    })
    cancelDrag = inventoryDrag(root, (from, to) => drop(from, to, true))
    root.addEventListener('toggle', event => {
      if (event.target.matches('.mirrorStatus, .mirrorWear')) sizeCards(root)
      if (event.target.matches('.craftAction details')) {
        if (event.target.open) ingredientClue(event.target.closest('[data-project]'))
        else event.target.classList.remove('restored')
      }
    }, true)
    root.onclick = (event) => {
      if (moving) return finishMove(event.target.closest('.slot'))
      const b = event.target.closest('button')
      if (!b || b.closest('.cardNav')) return
      if (b.hasAttribute('data-bag-index')) {
        if (root.querySelector('.bagIndex')) return closeActions()
        return findItem({ typing: matchMedia('(pointer: fine)').matches })
      }
      if (b.dataset.moveSlot) return startMoving(b.dataset.moveSlot)
      if (b.dataset.barActions) return openActions(cell(b.dataset.barActions))
      if (b.dataset.barInspect) return examine(b.dataset.barInspect)
      if (b.dataset.barHold) {
        modal.close()
        return toggleItem(b.dataset.barHold)
      }
      if (b.dataset.setFront) {
        if (b.getAttribute('aria-pressed') === 'true') return
        bag.rememberItem(b.dataset.setFront)
        return refresh()
      }
      if (b.dataset.variant) {
        if (b.getAttribute('aria-pressed') === 'true') {
          if (event.detail === 2 && event.pointerType !== 'touch') b.closest('.stackPicker').querySelector('[data-hold]:enabled')?.click()
          return
        }
        const picker = b.closest('.stackPicker')
        const place = entries.find(i => i.slot === picker.closest('.itemMenu').dataset.actions)
        if (!place?.items.some(i => i.id === b.dataset.variant)) return refresh()
        picker.querySelector('[data-variant][aria-pressed=true]').setAttribute('aria-pressed', 'false')
        b.setAttribute('aria-pressed', 'true')
        picker.querySelector('.stackSelection').innerHTML = itemActions(place, b.dataset.variant, true)
        if (!quietUI()) b.querySelector('svg')?.animate([{ transform: 'translateY(3px) scale(.9)' }, { transform: 'none' }], { duration: 180 })
        return
      }
      if (b.hasAttribute('data-filter-papers')) return filterPapers(b)
      if (b.hasAttribute('data-craft')) return render('craft')
      if (b.hasAttribute('data-craft-back')) return basePage === 'craft' ? modal.close() : back()
      if (b.dataset.ingredient) return ingredientClue(b.closest('[data-project]'), b)
      if (b.hasAttribute('data-ready-only')) {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))
        root.querySelector('.craftBody').scrollTop = 0
        return
      }
      if (b.hasAttribute('data-laser')) {
        if (toggleLaser()) modal.close()
        return
      }
      if (b.hasAttribute('data-viewer')) {
        if (toggleViewer()) modal.close()
        return
      }
      if (b.hasAttribute('data-cleats')) {
        if (s.mode !== 'walk') return
        const ok = bag.wearCleats(!s.cleatsGrade)
        const card = b.closest('article')
        refresh()
        const status = root.querySelector('.craftBody [role=status]')
        if (!ok) status.textContent = tr('Не удалось сохранить изменения.', 'Couldn’t save changes.')
        else status.textContent = s.cleatsGrade ? tr('Ледоступы надеты.', 'Cleats fitted.') : tr('Ледоступы сняты.', 'Cleats removed.')
        root.querySelector(card ? '[data-project=cleats] [data-cleats]' : '.craftLinks [data-cleats]')?.focus({ preventScroll: true })
        return
      }
      if (reading === 'cookbook' && b.dataset.dish) {
        const { dish } = b.dataset
        const ok = bag.markDish(bag.markedDish === dish ? null : dish)
        refresh()
        const body = root.querySelector('.craftJournal')
        if (!ok) body.querySelector('[role=status]').textContent = tr('Не удалось сохранить изменения.', 'Couldn’t save changes.')
        const target = body.querySelector(`[data-dish="${dish}"]`)
        if (ok) target?.querySelector('svg')?.classList.add('toolChanged')
        target?.focus({ preventScroll: true })
        target?.closest('article').scrollIntoView({ block: 'nearest' })
        return
      }
      if (reading === 'creel' && (b.dataset.fish || b.hasAttribute('data-sell-fish'))) {
        const body = root.querySelector('.craftJournal'), top = body.scrollTop
        const selected = [...body.querySelectorAll('[data-fish][aria-pressed=true]')].map(option => option.dataset.fish)
        const id = b.dataset.fish
        if (id) {
          const next = selected.includes(id) ? selected.filter(key => key !== id) :
            bag.craftGrade('creel') === 1 ? [id] : [...selected, id]
          body.innerHTML = creelView(bag, icon, bearingTo, atGrocer(), next)
          body.querySelector(`[data-catch="${id}"]`)?.classList.add('toolChanged')
        } else {
          const paid = sellFish(selected, Number(b.dataset.sellFish))
          body.innerHTML = creelView(bag, icon, bearingTo, atGrocer())
          if (paid) body.querySelector('.marketTotal small').classList.add('toolChanged')
          body.querySelector('[role=status]').textContent = paid ? tr('Получено ', 'Received ') + money(paid) :
            tr('Проверьте улов, место и сохранение.', 'Check your catch, location and save.')
        }
        body.scrollTop = top
        const next = body.querySelector(id ? `[data-fish="${id}"]` : '[data-fish]:enabled')
        const target = next || root.querySelector('[data-craft-back]')
        target.focus({ preventScroll: true })
        return
      }
      if (reading === 'roll' && b.dataset.pinProject) {
        const body = root.querySelector('.craftJournal'), top = body.scrollTop
        const id = b.dataset.pinProject
        const ok = bag.pinProject(id, b.getAttribute('aria-pressed') !== 'true')
        body.innerHTML = rollView(bag, icon)
        if (!ok) body.querySelector('[role=status]').textContent = tr('Не удалось сохранить изменения.', 'Couldn’t save changes.')
        body.scrollTop = top
        const target = body.querySelector(`[data-pin-project="${id}"]`)
        if (ok) target?.querySelector('svg:last-child')?.classList.add('toolChanged')
        target?.focus({ preventScroll: true })
        target?.scrollIntoView({ block: 'nearest' })
        return
      }
      if (reading === 'flask' && b.dataset.flask) {
        const action = b.dataset.flask, hot = bag.flask?.kind === 'hot'
        const ok = flaskAction(action)
        const body = root.querySelector('.craftJournal')
        body.innerHTML = flaskView(s, bag, icon)
        if (ok) body.querySelector('.canteen').classList.add('toolChanged')
        const status = body.querySelector('[role=status]')
        if (!ok) status.textContent = tr('Проверьте место и сохранение.', 'Check your position and save.')
        else if (action === 'drink') status.textContent = hot ?
          tr('Защита от холода +1 · 60 с', 'Cold resistance +1 · 60 s') :
          tr('Защита от жары +1 · 60 с', 'Heat resistance +1 · 60 s')
        const next = body.querySelector('[data-flask]:enabled') ?? root.querySelector('[data-craft-back]')
        next.focus({ preventScroll: true })
        return
      }
      if (b.dataset.read) {
        reading = b.dataset.read
        return render('craft')
      }
      if (reading === 'beacon' && (b.dataset.mark || b.dataset.flag)) {
        const { mark, flag } = b.dataset
        const ok = mark ? finder.markBeacon(mark) : flag === 'share' ? finder.shareBeacon() :
          flag === 'unshare' ? finder.unshareBeacon() : flag === 'clear' && finder.clearBeacon()
        updateFinder()
        if (ok && mark) root.querySelector('.flagTool .toolIntro svg').classList.add('toolChanged')
        const status = root.querySelector('.flagTool [role=status]')
        if (!ok) status.textContent = tr('Не удалось изменить флажок. Попробуйте ещё раз.', 'Couldn’t update the flag. Try again.')
        else if (flag === 'share') status.textContent = tr('Приглашение отправлено.', 'Invitation sent.')
        return
      }
      if (reading === 'diary' && (b.dataset.meal || b.hasAttribute('data-stop-track'))) {
        if (b.dataset.meal) {
          if (finder.followMeal(b.dataset.meal)) return modal.close()
        } else finder.stop()
        return refresh()
      }
      if ((reading === 'finder' || reading === 'beacon') && (b.dataset.track || b.hasAttribute('data-stop-track'))) {
        if (b.dataset.track) {
          if (finder.follow(b.dataset.track)) return modal.close()
        } else finder.stop()
        return updateFinder()
      }
      if (reading === 'organizer' && (b.dataset.saveKeys || b.dataset.recallKeys || b.hasAttribute('data-keep-keys'))) {
        const save = !!b.dataset.saveKeys, n = Number(b.dataset.saveKeys || b.dataset.recallKeys || b.dataset.keepKeys)
        const body = root.querySelector('.craftJournal'), top = body.scrollTop
        const confirm = save && bag.keySet(n) && !b.hasAttribute('data-replace')
        const row = () => body.querySelectorAll(save
          ? `.keySet:has([data-save-keys="${n}"]) .keyStrip > div` : '.fieldTool > .keyStrip > div')
        const before = [...row()].map(cell => cell.dataset.picture)
        let message = '', ok = false
        if (!b.dataset.keepKeys && !confirm) {
          carried(s, bag)
          ok = save ? bag.saveKeySet(n) : bag.recallKeySet(n)
          message = !ok ? tr('Не удалось сохранить изменения.', 'Couldn’t save changes.') :
            save ? tr('Набор сохранён.', 'Set saved.') : tr('Клавиши назначены.', 'Shortcuts applied.')
        }
        body.innerHTML = organizerView(s, bag, icon, confirm ? n : 0)
        if (ok) row().forEach((cell, i) => {
          if (cell.dataset.picture && cell.dataset.picture !== before[i]) cell.classList.add('toolChanged')
        })
        body.querySelector('[role=status]').textContent = message
        body.scrollTop = top
        const key = save || b.dataset.keepKeys ? 'save' : 'recall'
        body.querySelector(`[data-${key}-keys="${n}"]`)?.focus({ preventScroll: true })
        return
      }
      if (b.hasAttribute('data-cash-in')) {
        // Another player can hand you a container while the book is open.
        const paid = bag.returnValue === Number(b.dataset.cashIn) && returnContainers()
        refresh()
        if (paid) root.querySelector('.ledgerBook strong')?.classList.add('toolChanged')
        const status = root.querySelector('.returnSlip [role=status]')
        if (status) status.textContent = paid ? tr('Получено ', 'Received ') + money(paid)
          : tr('Проверьте тару и место сдачи.', 'Check the containers and your location.')
        return
      }
      if (b.dataset.make) {
        const { make, grade, part, base } = b.dataset
        const made = craft(make, Number(grade), part, base)
        if (!made) {
          refresh()
          root.querySelector('.craftStamp')?.remove()
          const status = root.querySelector('.craftBody [role=status]')
          status.textContent = tr('Не удалось собрать. Проверьте материалы и сохранение.', 'Couldn’t craft that. Check your materials and save.')
          status.scrollIntoView({ block: 'nearest' })
          return
        }
        showCraftResult(root, make, Number(grade), icon)
        if (root.querySelector('[data-ready-only][aria-pressed=true]')) {
          const more = root.querySelector(`[data-make="${make}"]:enabled`)
          const focus = more || root.querySelector('[data-ready-only]')
          focus.focus({ preventScroll: true })
          if (more) more.scrollIntoView({ block: 'nearest' })
          else root.querySelector('.craftBody').scrollTop = 0
        } else if (['laser', 'organizer', 'finder', 'roll', 'flask', 'viewer', 'beacon', 'diary', 'cleats', 'cookbook', 'creel'].includes(make)) {
          // The action appears in the card heading, above the old Craft button.
          const use = root.querySelector(`[data-project=${make}] :is([data-laser], [data-read], [data-viewer], [data-cleats])`)
          use?.focus({ preventScroll: true })
          use?.scrollIntoView({ block: 'center', inline: 'nearest' })
        }
        return
      }
      if (b.type === 'submit' && b.form) return
      if (b.hasAttribute('data-close-actions')) return dismissItem()
      if (b.dataset.give) return showGift(b.dataset.give)
      if (b.dataset.examine) return examine(b.dataset.examine)
      if (b.hasAttribute('data-inspect-token')) return examine('token')
      if (b.hasAttribute('data-today')) {
        planning = !planning
        if (planning && s.watch) bag.observeDate?.(s.watch.day)
        render('inventory', '[data-today]')
        root.querySelector('.phoneList').scrollTop = root.querySelector('.inventoryBag').scrollTop = 0
        return
      }
      if (b.hasAttribute('data-turn-stamp')) {
        if (!isOpen() || !planning || !root.contains(b) || !turnStamp?.()) return
        refresh()
        const back = root.querySelector('[data-stamp-back], .meterSketch')
        if (back) {
          const more = back.closest('details')
          if (more) more.open = true
          back.focus({ preventScroll: true })
          back.scrollIntoView({ block: 'nearest' })
        }
        return
      }
      if (b.hasAttribute('data-focus-lead')) {
        const key = b.dataset.focusLead
        if (!bag.focusOn(bag.focusLead === key ? '' : key)) {
          const line = b.closest('li')
          if (!line.querySelector('[role=alert]')) line.insertAdjacentHTML('beforeend',
            `<small role="alert">${tr('Не удалось сохранить цель.', 'Couldn’t save the objective.')}</small>`)
          return
        }
        render('inventory')
        const target = root.querySelector(`.dayLeads [data-focus-lead="${key}"]`) ??
          root.querySelector('.dayLeads [data-focus-lead]') ?? root.querySelector('[data-today]')
        target.focus({ preventScroll: true })
        if (!quietUI() && bag.focusLead === key) target.classList.add('freshPin')
        target.closest('li')?.scrollIntoView({ block: 'nearest' })
        return
      }
      if (b.dataset.copyStop) return handleCopy(b)
      if (b.hasAttribute('data-freight-ride')) {
        const problem = rideInParcel()
        if (problem) b.closest('.freightLabel').querySelector('[data-freight-status]').textContent = problem
        return
      }
      if (b.dataset.return) {
        const problem = returnTo?.(b.dataset.return, b.hasAttribute('data-rail') ? 'rail' : 'phone')
        if (problem) b.closest('.dayRides').querySelector('[role=status]').textContent = problem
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
      if (b.dataset.tishkaAnswer) {
        if (bag.answerTishka(b.dataset.tishkaAnswer)) return render('cats', '[data-whistle-recipe]')
        root.querySelector('[data-tishka] [role=status]').textContent = b.dataset.tishkaAnswer === 'wool' ?
          tr('Не удалось сохранить ответ. Попробуйте ещё раз.', 'Couldn’t save your reply. Try again.') :
          tr('Что осталось на перилах? Попробуйте ещё раз.', 'What caught on the railing? Try again.')
        return
      }
      if (b.hasAttribute('data-whistle-recipe')) {
        render('craft', '[data-project="signal"]')
        return root.querySelector('[data-project="signal"]')?.scrollIntoView({ block: 'start' })
      }
      if (b.dataset.signalCat) {
        const reason = callCat(b.dataset.signalCat)
        if (!reason) return modal.close()
        root.querySelector('.callProblem')?.remove()
        const status = document.createElement('small')
        status.className = 'callProblem'
        status.setAttribute('role', 'status')
        status.textContent = reason
        b.after(status)
        return status.scrollIntoView({ block: 'nearest' })
      }
      if (b.hasAttribute('data-call-album')) catTab = 'locals'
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
        if (b.dataset.front || item === 'papers' || event.pointerType === 'touch' || !event.detail || !matchMedia('(pointer: fine)').matches) return openActions(b)
        root.querySelector('details[open]')?.removeAttribute('open')
        select(item)
        if (event.detail === 2) {
          const entry = entries.find(i => i.slot === item)
          if (entry?.wear) return applyWear(entry.wear, item)
          const first = entry?.items[0]
          if (first && (first.count !== 0 || first.held) && s.mode === 'walk') {
            modal.close()
            toggleItem(first.id)
          }
        }
        return
      }
      if (b.hasAttribute('data-light')) {
        toggleFlashlight()
        return reflect()
      }
      if (b.dataset.inspect) {
        if (planning) {
          planning = false
          render('inventory')
        }
        select(b.dataset.inspect)
        return showActions(b.dataset.inspect)
      }
      if (b.hasAttribute('data-clip')) return applyWear(b.dataset.equip || b.closest('.mirrorWear').dataset.wear, b.dataset.clip || null)
      if (b.dataset.piece) {
        const { outfit, piece } = b.dataset
        return applyWear(b.closest('.mirrorWear').dataset.wear, wornGarment(bag, outfit) === piece ? null : piece, undefined, outfit)
      }
      if (b.dataset.layer) return applyWear(b.dataset.layer, bag.layer(b.dataset.layer) ? null : b.dataset.layer)
      if (b.hasAttribute('data-bandage')) {
        if (aid?.bandage()) reflect()
        return
      }
      if (b.dataset.retrofit) {
        retrofit(b.dataset.retrofit)
        return refresh()
      }
      if (b.dataset.shoes) return applyWear('feet', b.dataset.shoes === bag.wornPair('feet') ? null : b.dataset.shoes)
      if (b.dataset.put) {
        putDown(b.dataset.put, !!b.closest('.itemMenu'))
        return refresh()
      }
      if (b.dataset.music) {
        b.dataset.music === '0' ? playMusic() : changeTape(Number(b.dataset.music))
        return syncDeck()
      }
      if (b.dataset.tape) {
        changeTape(1, Number(b.dataset.tape))
        return syncDeck()
      }
      if (b.dataset.socket !== undefined) {
        const before = bag.dial
        fitDial(b.dataset.socket || undefined)
        refresh()
        if (!quietUI() && bag.dial > before) modal.querySelector(`[data-part-seat="${b.dataset.socket}"]`)?.classList.add('seated')
        return
      }
      if (use === 'wrist') {
        if (!bag.wornTools().watch || s.mode !== 'walk') return
        modal.close()
        return raiseWrist()
      }
      if (use === 'dial') {
        modal.close()
        return openDial()
      }
      if (b.dataset.fit !== undefined) {
        fitPart(b.dataset.fit || undefined)
        return syncDeck()
      }
      if (b.dataset.eat) {
        modal.close()
        return consume(b.dataset.eat)
      }
      if (b.dataset.hold) {
        if (b.closest('.stackPicker') && !carried(s, bag, false).some(i => i.id === b.dataset.hold)) return refresh()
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
      if (!theme) return
      bag.theme(theme)
      const scroll = root.querySelector('.phoneList').scrollTop
      render(page, `[data-theme="${theme}"]`)
      root.querySelector('.phoneList').scrollTop = scroll
      root.querySelector(':focus')?.scrollIntoView({ block: 'nearest' })
    }
  }
  // Something has changed hands while the page is open.
  function refresh() {
    if (!isOpen() || modal.querySelector('[data-inspection]')) return
    if (page === 'craft') return refreshCraft(modal.querySelector('.screen'), render)
    if (page !== 'inventory') return
    const list = modal.querySelector('.phoneList'), from = list.contains(document.activeElement) && document.activeElement
    const [key, value] = from && Object.entries(from.dataset).find(([key]) => ['music', 'put', 'tape', 'item', 'hold', 'shoes', 'return', 'socket', 'fit', 'app'].includes(key)) || [], { scrollTop } = list
    const index = indexState(modal)
    const gift = modal.querySelector('.giveMenu')
    const face = modal.querySelector('.deckFace[data-tape-index]')
    const previous = modal.querySelector('.itemMenu')
    const actions = previous?.dataset.actions
    const variant = modal.querySelector('.stackChoices [aria-pressed=true]')?.dataset.variant
    render('inventory')
    if (index) return findItem(index)
    if (gift) {
      modal.querySelector('.inventoryBag').append(gift)
      sizeInventory(modal.querySelector('.screen'))
      modal.querySelector('.phoneList').scrollTop = scrollTop
      if (from && gift.contains(from)) from.focus({ preventScroll: true })
      return
    }
    const menu = actions && showActions(actions, variant)
    const origin = indexOrigins.get(previous)
    if (origin) {
      if (!menu) return findItem(origin)
      indexOrigins.set(menu, origin)
    }
    if (face && !quietUI()) {
      const playing = modal.querySelector('.deckFace.rolling')
      if (playing && (!face.classList.contains('rolling') || face.dataset.tapeIndex !== playing.dataset.tapeIndex)) {
        playing.classList.add('started')
      }
    }
    const now = modal.querySelector('.phoneList')
    now.scrollTop = scrollTop
    if (!from) return
    if (from.dataset.focusLead) {
      now.querySelector(`[data-focus-lead="${from.dataset.focusLead}"]`)?.focus({ preventScroll: true })
      return
    }
    if (from.matches('.otherLeads summary')) {
      now.querySelector('.otherLeads summary')?.focus({ preventScroll: true })
      return
    }
    const target = key && (menu || now).querySelector(`[data-${key}="${value}"]:enabled`)
    // If fitting replaced the button, leave focus on the new menu's first action.
    if (target || !menu) (target || now.querySelector('.slot[aria-pressed=true]'))?.focus({ preventScroll: true })
  }
  function renumber(id, digit) {
    const source = cell(id)
    if (!source?.matches('.slot[data-item]') || source.hasAttribute('data-wear-only') && !isApparel(id)) return
    const dest = source.parentElement.children[slotKeys.indexOf(digit)]
    if (dest && dest !== source) drop(source, dest)
  }
  function navigateBag(e, menu) {
    if (planning || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
    const variant = e.target.closest?.('.stackChoices button[data-variant]')
    const tile = !menu && e.target.closest?.('.slot[data-item]')
    if (!(variant || tile)) return
    if (variant && e.key === 'Enter') {
      e.preventDefault()
      if (!e.repeat) {
        if (variant.getAttribute('aria-pressed') !== 'true') variant.click()
        menu.querySelector('[data-hold]:enabled')?.click()
      }
      return true
    }
    if (!/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key)) return
    e.preventDefault()
    keyboardPick = true
    const way = e.key.replace('Arrow', '').toLowerCase()
    if (tile) {
      const grid = [...tile.parentNode.children].map(b => b.dataset.item ? b : null)
      nextCell(grid, tile, way)?.focus({ preventScroll: true })
    } else {
      const grid = variant.parentElement, buttons = [...grid.querySelectorAll('[data-variant]')]
      const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const next = buttons[choiceIndex(buttons.indexOf(variant), buttons.length, columns, way)]
      next.focus({ preventScroll: true })
      next.scrollIntoView({ block: 'nearest' })
      if (next.getAttribute('aria-pressed') !== 'true') next.click()
    }
    return true
  }
  function number(e) {
    if (page !== 'inventory' || modal.querySelector('[data-inspection]')) return
    if (e.isComposing || e.target?.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)) return
    const menu = modal.querySelector('.itemMenu')
    // A browser can blur a field without closing the form.
    if (menu?.matches('.bagIndex, .giveMenu') && e.key !== 'Escape') return
    if (moving) return moving.key(e, finishMove)
    if (!planning && e.code === 'Slash' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      if (!e.repeat) findItem({ typing: true })
      return
    }
    if (e.code === 'KeyM' && !e.altKey && !e.ctrlKey && !e.metaKey && !planning &&
        (menu?.querySelector('[data-move-slot]') || e.target.closest?.('.slot[data-item]'))) {
      e.preventDefault()
      if (!e.repeat) startMoving(menu?.dataset.actions ?? chosen)
      return
    }
    if (navigateBag(e, menu)) return
    if (e.key === 'Escape' && (cancelDrag?.() || dismissItem())) {
      e.preventDefault()
      return
    }
    if (!planning && !e.ctrlKey && !e.metaKey && !e.altKey && ['BracketLeft', 'BracketRight'].includes(e.code)) {
      const n = e.code === 'BracketLeft' ? 1 : 2
      if (!bag.keySet(n)) return
      e.preventDefault()
      if (!e.repeat) {
        closeActions(false)
        carried(s, bag)
        bag.recallKeySet(n)
        render('inventory')
      }
      return
    }
    if (e.code === 'KeyV' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      if (!e.repeat) {
        closeActions(false)
        if (planning) {
          planning = false
          render('inventory')
        }
        const status = modal.querySelector('.mirrorStatus')
        status.open = !status.open
        status.querySelector('summary').focus({ preventScroll: true })
        sizeCards(modal)
      }
      return
    }
    // What the letters do on a walk they do here, with what is picked out.
    if (planning) return
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat, digit = slotKey(e)
    if (plain && (e.key === 'ContextMenu' || e.key === 'F10' && e.shiftKey)) {
      const tile = e.target?.closest?.('.slot[data-item], .mirrorWear summary[data-equipped]') ?? cell(chosen)
      if (tile) {
        e.preventDefault()
        openActions(tile)
      }
      return
    }
    if (plain && e.code === 'KeyR' && inspectItem) {
      e.preventDefault()
      if (!menu && modal.querySelector('[data-inspect-token]:enabled:is(:hover,:focus-visible)')) return examine('token')
      const variant = (!keyboardPick ? menu?.querySelector('[data-variant]:hover') : null) ?? menu?.querySelector('[data-variant]:focus-within') ?? menu?.querySelector('.stackChoices [aria-pressed=true]')
      if (menu?.dataset.actions === 'papers' && !variant) return
      const tile = menu ? null : (keyboardPick ? null : modal.querySelector('.slot[data-item]:hover, .mirrorWear summary[data-equipped]:hover'))
        ?? e.target?.closest?.('.slot[data-item], .mirrorWear summary[data-equipped]') ?? modal.querySelector('.mirrorWear[open] summary')
      return examine(inspectionTarget(entries, menu?.dataset.actions ?? chosen, tile?.dataset, variant?.dataset.variant))
    }
    if (plain && e.code === 'KeyP') {
      playMusic()
      syncDeck()
    }
    if (!digit) return
    e.preventDefault()
    if (!menu?.querySelector('.stackPicker') && !e.repeat && chosen && !e.target?.closest?.('.mirrorWear') && modal.querySelector('.slot[aria-pressed=true]'))
      renumber(chosen, digit)
  }
  function close() {
    if (!timer || isOpen()) return
    cancelDrag?.()
    cancelDrag = undefined
    read()
    // Reopening the phone must not mark later discoveries as read.
    stopMoving(false)
    page = guided = undefined
    keyboardPick = false
    clearInterval(timer)
    lastBag = lastMirror = undefined
    cardSize?.disconnect()
    preview.hide()
    fitting?.dispose()
    fitting = undefined
    timer = null
  }
  const deep = () => isOpen() && (planning || !!moving || page !== basePage || !!modal.querySelector('.itemMenu'))
  function back() {
    if (!deep()) return false
    if (page === 'craft') {
      if (reading) {
        const book = reading
        reading = undefined
        render('craft', `[data-read="${book}"]`)
      } else render('inventory', '[data-craft]')
      return true
    }
    if (stopMoving() || dismissItem()) return true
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
    openStack(slot) {
      open('inventory')
      openActions(cell(slot))
    },
    close,
    back,
    won: id => fresh.add(id),
    trailChanged() {
      catTab = 'hiders'
      if (page === 'cats' && isOpen()) render('cats', '[data-cats="hiders"]')
    },
    learnedRecipes(ids) {
      for (const id of ids) freshRecipes.add(id)
      if (isOpen() && (page === 'inventory' || page === 'craft')) queueMicrotask(refresh)
    },
    get deep() {
      return deep()
    },
    number,
    cancelDrag: () => cancelDrag?.(),
    refresh,
    syncDeck,
    isOpen,
    get page() {
      return isOpen() ? page : null
    },
  }
}
