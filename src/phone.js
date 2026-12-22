import './phone.css'
import {
  Signal,
  BatteryFull,
  Trophy,
  Cat,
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
  Archive,
  Waves,
  TrainFront,
  Binoculars,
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
  SprayCan,
  PartyPopper,
  Bomb,
  Cherry,
} from 'lucide'
import { albumCats as cats, visitors, outNow } from './cats.js'
import { album, badges, heldItem, slotKeys, themes } from './pocket.js'
import { secrets } from './secrets.js'
import { cans } from './sprayPlan.js'
import { crackerIds, crackerKinds } from './crackerPlan.js'
import { findOrder, mouthful } from './foragePlan.js'
import { tr, english } from './language.js'
import { lakeWallpaper, catPortrait, graniteScene, quarryScene } from './phoneArt.js'
import { quarryDistance } from './quarry.js'

const badgeIcons = {
  steps: Footprints,
  pet: Heart,
  cats: PawPrint,
  visitors: MoonStar,
  train: TrainFront,
  swim: Waves,
  bench: Armchair,
  secret: Sparkles,
}

const visitClues = {
  night: ['Ночь', 'Night', MoonStar],
  winter: ['Зима', 'Winter', Snowflake],
  rain: ['Дождь или гроза', 'Rain or thunderstorm', CloudRain],
  mist: ['Туман', 'Mist', CloudFog],
  morning: ['Утро', 'Morning', Sunrise],
  snowNight: ['Ночь и снег', 'Night + snow', CloudSnow],
}

export function makePhone({ modal, dialog, icon, bag, s, useLens, toggleItem, rocketAction, aimedRocket, catLocations, quarry }) {
  let page, resumeLook, timer, catTab
  let unlocked = false
  const isOpen = () => modal.open && modal.classList.contains('phone')
  const text = (pair) => tr(pair[0], pair[1])
  const tick = () => {
    const now = new Date()
    const clock = modal.querySelector('time')
    if (clock) clock.textContent = now.toTimeString().slice(0, 5)
    const fire = modal.querySelector('[data-blast]')
    if (fire) {
      fire.disabled = !!quarry.cooldown || s.mode !== 'walk'
      fire.querySelector('span').textContent = quarry.cooldown
        ? tr('Подождите ', 'Wait ') + quarry.cooldown + tr(' с', 's')
        : s.mode === 'walk' ? tr('Вызвать взрыв', 'Trigger blast') : tr('Перейдите в прогулку', 'Switch to Walk')
    }
    if (page !== 'cats') return
    const compass = tr(['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'], ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'])
    const walking = s.mode === 'walk' && catLocations
    const positions = walking ? catLocations(s) : []
    let count = 0
    for (const cat of cats) {
      const hint = modal.querySelector(`[data-cat="${cat.name}"]`)
      if (!hint) continue
      const here = outNow(cat, s)
      if (cat.when) {
        hint.closest('.portrait').classList.toggle('out', here)
        if (here) count++
      }
      const spot = positions.find(c => c.name === cat.name)
      const [, where, place] = album[cat.name]
      let label = tr(where, place)
      if (spot) {
        const dx = spot.x - s.x, dz = spot.z - s.z
        const metres = Math.hypot(dx, dz)
        const heading = (Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8
        label = metres <= 2 ? tr('Рядом', 'Nearby') : Math.round(metres) + tr(' м · ', ' m · ') + compass[heading]
      }
      if (hint.textContent !== label) hint.textContent = label
    }
    const out = modal.querySelector('[data-out]')
    if (out) out.textContent = count + ' / ' + visitors.length
  }
  function achievements() {
    return Object.entries(badges)
      .map(([id, words]) => {
        const done = bag.earned.has(id)
        return `<div class="entry ${done ? 'earned' : ''}">
        <i>${icon(badgeIcons[id], 22)}</i>
        <div><b>${text(words)}</b><small>${tr(words[2], words[3])}</small></div>
        ${done ? `<span aria-label="${tr('Получено', 'Unlocked')}" role="img">${icon(Check, 18)}</span>` : ''}
      </div>`
      })
      .join('')
  }
  function catAlbum() {
    catTab ??= visitors.some(cat => outNow(cat, s)) ? 'visitors' : 'locals'
    const guests = catTab === 'visitors'
    const group = cats.filter(c => !!c.when === guests)
    const cards = group.map(({ name, coat, when }) => {
      const seen = bag.seen.has(name)
      const [ru, where, place] = album[name]
      const heart = seen
        ? `<span role="img" aria-label="${tr('Поглажен', 'Petted')}">${icon(Heart, 14)}</span>` : ''
      const clue = when && visitClues[when]
      return `<div class="portrait ${seen ? 'met' : ''}">
        ${catPortrait(seen ? coat : 'unknown')}
        <div><b>${seen ? tr(ru, name) : tr('Не найден', 'Not found')}${heart}</b>
        <small data-cat="${name}">${tr(where, place)}</small></div>
        ${clue ? `<div class="visitWhen">${icon(clue[2], 16)}${text(clue)}</div>` : ''}
      </div>`
    })
    return `<div class="catSwitch">
      <button data-cats="locals" aria-pressed="${!guests}">${icon(PawPrint, 15)}${tr('Местные', 'Locals')}</button>
      <button data-cats="visitors" aria-pressed="${guests}">${icon(MoonStar, 15)}${tr('Гости', 'Visitors')}</button>
    </div>
    ${group.some(c => !bag.seen.has(c.name)) ? `<div class="visitCount">${tr('Погладьте кошку, чтобы добавить её в альбом', 'Pet a cat to add it to your album')}</div>` : ''}
    ${guests ? `<div class="visitCount">${tr('Сейчас на прогулке', 'Out now')} <b data-out></b></div>` : ''}
    <div class="album${guests ? ' visitors' : ''}">${cards.join('')}</div>
    <div class="tip">${icon(Heart, 15)}${tr('Поглажено', 'Petted')} · ${bag.petted.size} / ${cats.length}</div>`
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
  function wallpapers() {
    return `<h3>${icon(Wallpaper, 17)}${tr('Обои телефона', 'Phone wallpaper')}</h3>
      <div class="palettes">${bag.availableThemes().map(id => {
        const active = id === (bag.wallpaper || 'default')
        return `<button data-theme="${id}" aria-pressed="${active}">
          <i style="background:${themes[id][2]}">${active ? icon(Check, 16) : ''}</i>
          ${text(themes[id])}</button>`
      }).join('')}</div>`
  }
  function inventory() {
    const stored = bag.stored.has('lens')
    const disabled = s.mode === 'walk' ? '' : 'disabled'
    const retrieve = s.mode === 'walk' ? tr('Взять в руку', 'Take in hand') : tr('В рюкзак', 'Retrieve')
    const move = stored ? retrieve : tr('Отложить', 'Store')
    const use = s.binoculars ? tr('Убрать', 'Put away') : tr('Смотреть', 'Look through')
    const name = tr('Бинокль', 'Binoculars')
    const putAway = tr('Убрать', 'Put away'), hold = tr('Взять', 'Hold')
    const labels = { lens: name, rockets: tr('Ракеты', 'Firework rockets'),
      sparklers: tr('Бенгальские огни', 'Sparklers'), snowball: tr('Снежок', 'Snowball'), finds: tr('Находки', 'Gathered'),
      ...Object.fromEntries([...cans.map(c => [c.id, text(c.name)]), ...crackerIds.map(id => [id, text(crackerKinds[id].name)])]) }
    function shortcut(id) {
      const key = bag.slotFor(id)
      const title = tr('Клавиша', 'Shortcut') + ' · ' + labels[id]
      return `<select data-slot="${id}" aria-label="${title}" title="${title}" class="${heldItem(s) === id ? 'equipped' : ''}">
        ${Array.from(slotKeys, k => {
          const other = bag.itemAt(k)
          return `<option value="${k}" ${key === k ? 'selected' : ''}>${k}${other && other !== id ? ' ↔ ' + labels[other] : ''}</option>`
        }).join('')}</select>`
    }
    const lens = `<div class="item">
      <div class="entry">${icon(Binoculars, 36)}
        <div><b>${name}</b><small>${tr('Коснитесь для приближения', 'Tap to zoom when held')}</small></div>
        ${shortcut('lens')}
      </div>
      <div class="itemActions">
        ${stored ? '' : `<button data-hold="lens" ${disabled}>${s.lens ? putAway : hold}</button>
          <button aria-label="${use} · ${name}" data-use="lens" ${disabled}>${use}<span class="hotkey"> · B</span></button>`}
        <button aria-label="${move} · ${name}" data-move="lens">${icon(stored ? Backpack : Archive, 15)} ${move}</button>
      </div></div>`
    const archived = bag.stored.has('rockets')
    const storedSparks = bag.stored.has('sparklers')
    const sparklers = `<div class="item">
      <div class="entry">${icon(Sparkles, 36)}
        <div><b>${labels.sparklers} × ${bag.sparklers}</b>
        <small>${tr('Зажгите касанием и удерживайте, чтобы рисовать на снегу', 'Tap to light, hold to draw on snow')}</small></div>
        ${shortcut('sparklers')}
      </div>
      <div class="itemActions">
        ${storedSparks ? '' : `<button data-rocket="sparkler" ${disabled}>${s.sparkTime ? tr('Потушить', 'Put out') : s.sparkler ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')}<span class="hotkey"> · Y</span></button>`}
        ${!bag.sparklers || s.sparkTime ? '' : `<button data-move="sparklers">${icon(storedSparks ? Backpack : Archive, 15)} ${storedSparks ? retrieve : tr('Отложить', 'Store')}</button>`}
      </div>
    </div>`
    const planted = s.planted.length, aimed = planted && aimedRocket()
    const rockets = `<div class="item">
      <div class="entry">${icon(Rocket, 36)}
        <div><b>${labels.rockets} × ${bag.rockets}</b>
        <small>${planted ? tr('Установлено: ', 'Planted: ') + planted : tr('Солнышко · 2 этаж', 'Solnishko · Upstairs')}</small></div>
        ${shortcut('rockets')}
      </div>
      <div class="itemActions">
        ${(archived || !bag.rockets) && !aimed ? '' : `<button data-rocket="hold" ${disabled}>${aimed ? tr('Забрать', 'Retrieve') : s.rocket ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')}<span class="hotkey"> · X</span></button>`}
        ${!bag.rockets ? '' : `<button data-move="rockets">${icon(archived ? Backpack : Archive, 15)} ${archived ? retrieve : tr('Отложить', 'Store')}</button>`}
      </div>
      ${(archived || !bag.rockets) && !aimed ? '' : `<div class="itemActions">
        <button data-rocket="drop" ${!bag.rockets || archived ? 'disabled' : disabled}>${tr('Положить', 'Drop one')}<span class="hotkey"> · Z</span></button>
        <button data-rocket="launch" ${disabled}>${aimed ? tr('Поджечь', 'Light fuse') : tr('Установить', 'Plant')}<span class="hotkey"> · R</span></button>
      </div>`}
      ${planted ? `<div class="itemActions"><button data-rocket="collect" ${disabled}>${tr('Собрать все установленные', 'Collect all planted')} · ${planted}</button></div>` : ''}
    </div>`
    const snowball = `<div class="item">
      <div class="entry">${icon(Snowflake, 36)}
        <div><b>${labels.snowball}</b><small>${tr('Растает после зимы', 'Melts after winter')}</small></div>
        ${shortcut('snowball')}
      </div>
      <div class="itemActions"><button data-hold="snowball" ${disabled}>${s.snowball ? putAway : hold}</button></div>
    </div>`
    const spray = ({ id, paint }) => `<div class="item">
      <div class="entry" style="--paint:#${paint.toString(16).padStart(6, '0')}">${icon(SprayCan, 36)}
        <div><b>${labels[id]}</b><small>${tr('До перезагрузки страницы', 'Until you reload the page')}</small></div>
        ${shortcut(id)}
      </div>
      <div class="itemActions"><button data-hold="${id}" ${disabled}>${s.can === id ? putAway : hold}</button></div>
    </div>`
    const amounts = Object.fromEntries(findOrder.map(id => [id, s[id] || 0]))
    const findNames = { berries: tr('Земляника', 'Wild strawberries'), blueberries: tr('Черника', 'Blueberries'), raspberries: tr('Малина', 'Raspberries'), burs: tr('Репьи', 'Burs'), clocks: tr('Одуванчики', 'Dandelions') }
    const gathered = findOrder.filter(id => amounts[id]), food = gathered.filter(id => mouthful[id])
    const finds = `<div class="item">
      <div class="entry">${icon(Cherry, 36)}
        <div><b>${gathered.map(id => `${findNames[id]} × ${amounts[id]}`).join('<br>')}</b>
        <small>${food.length === gathered.length ? tr('Коснитесь, чтобы съесть', 'Tap to eat') : gathered.length > 1 ? tr('Ягоды — съесть, репьи — бросить, на одуванчик — подуть', 'Eat the berries, throw the burs, blow the dandelions')          : amounts.burs ? tr('Бросьте в друга, и репей прицепится', 'Throw one at a friend and it sticks') : tr('Коснитесь, чтобы подуть', 'Tap to blow the seeds away')}</small></div>
        ${shortcut('finds')}
      </div>
      <div class="itemActions">${gathered.map(id =>
        `<button data-hold="${id}" ${disabled}>${s.finds === id ? putAway : hold}${gathered.length > 1 ? ' · ' + findNames[id] : ''}</button>`).join('')}</div>
    </div>`
    const banger = id => {
      const away = bag.stored.has(id)
      return `<div class="item">
      <div class="entry">${icon(id === 'owls' ? Bomb : PartyPopper, 36)}
        <div><b>${labels[id]} × ${bag.crackers(id)}</b>
        <small>${id === 'owls' ? tr('Подожгите фитиль и бросьте', 'Light the fuse, then throw') : tr('Чиркните о коробок и бросьте', 'Strike on the box, then throw')}</small></div>
        ${shortcut(id)}
      </div>
      <div class="itemActions">
        ${away ? '' : `<button data-hold="${id}" ${disabled}>${s.cracker === id ? putAway : hold}</button>`}
        <button data-move="${id}">${icon(away ? Backpack : Archive, 15)} ${away ? retrieve : tr('Отложить', 'Store')}</button>
      </div>
    </div>`
    }
    const cards = { ...Object.fromEntries(crackerIds.map(id => [id, bag.crackers(id) && banger(id)])), ...Object.fromEntries(cans.map(c => [c.id, bag.cans.has(c.id) && spray(c)])), lens, rockets: (bag.rockets || planted) && rockets,
      sparklers: (bag.sparklers || s.sparkler) && sparklers, snowball: s.hasSnowball && snowball, finds: gathered.length && finds }
    return `<small class="slotHint">${tr('Цифра берёт предмет или убирает его. Нажмите на номер, чтобы сменить клавишу.',
      'Press a number to hold or put away an item. Select its number to change the key.')}</small>` + [false, true].map(archive => {
      const items = Array.from(slotKeys, bag.itemAt).filter(id => cards[id] && bag.stored.has(id) === archive).map(id => cards[id])
      return `<h3>${icon(archive ? Archive : Backpack, 17)}
        ${archive ? tr('Хранилище', 'Storage') : tr('В рюкзаке', 'Backpack')} · ${items.length}</h3>
        ${items.join('') || `<div class="empty">${tr('Пока пусто', 'Empty')}</div>`}`
    }).join('') + wallpapers()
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

  function render(view, focus) {
    page = view

    const itemTypes = 1 + Number(!!(bag.rockets || s.planted.length)) + Number(!!(bag.sparklers || s.sparkler)) + Number(!!s.hasSnowball) + bag.cans.size +
      crackerIds.filter(id => bag.crackers(id)).length + Number(findOrder.some(id => s[id]))
    const apps = {
      achievements: [tr('Достижения', 'Achievements'), Trophy, bag.earned.size, Object.keys(badges).length],
      cats: [tr('Кошки', 'Cats'), Cat, bag.seen.size, cats.length],
      secrets: [tr('Секреты', 'Secrets'), Orbit, bag.found.size, secrets.length],
      inventory: [tr('Инвентарь', 'Inventory'), Backpack, itemTypes - bag.stored.size, itemTypes],
    }
    const root = modal.querySelector('.screen')
    root.dataset.page = view
    const home = view === 'home'
    const cheatTitle = tr('Читы', 'Cheats')
    const title = home ? tr('Кузнечное', 'Kuznechnoe') : view === 'cheats' ? cheatTitle : apps[view][0]
    const steps = bag.steps.toLocaleString(english ? 'en-US' : 'ru-RU')
    const content = home
      ? `
      ${lakeWallpaper(bag.wallpaper)}
      <div class="phoneIntro"><h2>${title}</h2>
        <span>${icon(Footprints, 16)} ${tr('Шаги', 'Steps')} · ${steps}</span>
      </div>
      <div class="apps">${Object.entries(apps)
        .map(
          ([id, [name, shape, count, total]]) =>
            `<button data-app="${id}"><i>${icon(shape, 26)}</i>
          <span>${count}<small> / ${total}</small></span><b>${name}</b></button>`,
        )
        .join('')}
      </div>
      <button class="cheatApp" data-app="cheats"><i>${icon(Gamepad2, 21)}</i>
        <b>${cheatTitle}</b>${icon(unlocked ? LockKeyholeOpen : LockKeyhole, 16)}
      </button>`
      : `<div class="phoneTitle">
         <button data-app="home" aria-label="${tr('Назад', 'Back')}">${icon(ChevronLeft, 22)}</button>
         <h2>${title}</h2>
       </div>
       <div class="phoneList" tabindex="0" aria-label="${title}">
         ${
           view === 'cheats' ? cheats() : view === 'inventory'
             ? inventory()
             : `
           <div class="meter"><progress value="${apps[view][2]}" max="${apps[view][3]}"></progress>
           ${apps[view][2]} / ${apps[view][3]}</div>
           ${view === 'cats' ? catAlbum() : view === 'secrets' ? secretList() : achievements()}`
         }
       </div>`
    root.innerHTML = `<div class="phoneStatus"><time></time><span></span>${icon(Signal, 15)}${icon(BatteryFull, 19)}</div>
      ${content}
      ${bag.saved ? '' : `<div class="unsaved">${tr('Прогресс только на эту сессию', 'Progress kept for this session only')}</div>`}
      <button class="gesture" data-app="${home ? 'close' : 'home'}"
        aria-label="${home ? tr('Закрыть', 'Close') : tr('Домой', 'Home')}"></button>`
    tick()
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true })
  }
  function open() {
    if (modal.open) return
    resumeLook = !!document.pointerLockElement
    if (resumeLook) document.exitPointerLock()
    dialog(`<div class="screen"></div>`, 'phone')
    const root = modal.querySelector('.screen')
    render('home')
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
    root.onchange = ({ target }) => {
      if (!target.dataset.slot) return
      const id = target.dataset.slot
      bag.assignSlot(id, target.value)
      render('inventory', `[data-slot="${id}"]`)
      root.querySelector(':focus')?.scrollIntoView({ block: 'nearest' })
    }
    root.onclick = (event) => {
      const b = event.target.closest('button')
      if (!b) return
      if (b.type === 'submit' && b.form) return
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
      if (b.dataset.cats) {
        catTab = b.dataset.cats
        return render('cats', `[data-cats="${catTab}"]`)
      }
      const { app, move, use, theme } = b.dataset
      if (app === 'close') return modal.close()
      if (app) {
        const focus = app === 'cheats' && !unlocked ? 'input' : '[data-app="home"]'
        render(app, app === 'home' ? `[data-app="${page}"]` : focus)
        return
      }
      if (b.dataset.hold) {
        modal.close()
        return toggleItem(b.dataset.hold)
      }
      if (use === 'lens') {
        useLens()
        modal.close()
        return
      }
      if (b.dataset.rocket) {
        modal.close()
        return rocketAction(b.dataset.rocket)
      }
      if (move) {
        if (s.mode === 'walk' && bag.stored.has(move) && (move !== 'rockets' || bag.rockets)) {
          modal.close()
          return toggleItem(move)
        }
        if (heldItem(s) === move) toggleItem(move)
        bag.move(move)
      } else if (theme) bag.theme(theme)
      const scroll = root.querySelector('.phoneList').scrollTop
      render(page, move ? `[data-move="${move}"]` : `[data-theme="${theme}"]`)
      root.querySelector('.phoneList').scrollTop = scroll
      root.querySelector(':focus')?.scrollIntoView({ block: 'nearest' })
    }
  }
  function close() {
    if (!timer || isOpen()) return false
    clearInterval(timer)
    timer = null
    return resumeLook
  }
  return {
    open,
    close,
    isOpen,
    get page() {
      return isOpen() ? page : null
    },
  }
}
