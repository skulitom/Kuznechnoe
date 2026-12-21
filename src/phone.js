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
} from 'lucide'
import { albumCats as cats } from './cats.js'
import { album, badges, themes } from './pocket.js'
import { secrets } from './secrets.js'
import { tr, english } from './language.js'
import { lakeWallpaper, catPortrait, graniteScene } from './phoneArt.js'

const badgeIcons = {
  steps: Footprints,
  pet: Heart,
  cats: PawPrint,
  train: TrainFront,
  swim: Waves,
  bench: Armchair,
  secret: Sparkles,
}

export function makePhone({ modal, dialog, icon, bag, s, useLens, catLocations }) {
  let page, resumeLook, timer
  const isOpen = () => modal.open && modal.classList.contains('phone')
  const text = (pair) => tr(pair[0], pair[1])
  const tick = () => {
    const now = new Date()
    const clock = modal.querySelector('time')
    if (clock) clock.textContent = now.toTimeString().slice(0, 5)
    if (page !== 'cats' || s.mode !== 'walk' || !catLocations) return
    const compass = tr(['С', 'СВ', 'В', 'ЮВ', 'Ю', 'ЮЗ', 'З', 'СЗ'], ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'])
    for (const { name, x, z } of catLocations()) {
      const dx = x - s.x, dz = z - s.z
      const metres = Math.hypot(dx, dz)
      const heading = (Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8
      const hint = modal.querySelector(`[data-cat="${name}"]`)
      hint.textContent = metres <= 2 ? tr('Рядом', 'Nearby') : Math.round(metres) + tr(' м · ', ' m · ') + compass[heading]
    }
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
    return `<div class="album">${cats
      .map(({ name, coat }) => {
        const seen = bag.seen.has(name),
          pet = bag.petted.has(name)
        const [ru, where, place] = album[name]
        return `<div class="portrait ${seen ? 'met' : ''}">
        ${catPortrait(seen ? coat : 'unknown')}
        <b>${seen ? tr(ru, name) : tr('Не найден', 'Not found')}</b>
        <small data-cat="${name}">${tr(where, place)}</small>
        ${pet ? `<span role="img" aria-label="${tr('Поглажен', 'Petted')}">${icon(Heart, 15)}</span>` : ''}
      </div>`
      })
      .join('')}</div>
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
      'Осмотрите место в режиме прогулки. Нажмите E или коснитесь подсказки.',
      'Explore in Walk mode. Press E or tap the prompt when you find something unusual.',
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
    const move = stored ? tr('В рюкзак', 'Retrieve') : tr('Отложить', 'Store')
    const use = s.binoculars ? tr('Убрать', 'Put away') : tr('Смотреть', 'Look through')
    const name = tr('Бинокль', 'Binoculars')
    const lens = `<div class="item">
      <div class="entry">${icon(Binoculars, 36)}
        <div><b>${name}</b><small>${tr('B · В режиме прогулки', 'B · In Walk mode')}</small></div>
      </div>
      <div class="itemActions">
        ${stored ? '' : `<button aria-label="${use} · ${name}" data-use="lens" ${s.mode !== 'walk' ? 'disabled' : ''}>
          ${icon(Binoculars, 15)} ${use}</button>`}
        <button aria-label="${move} · ${name}" data-move="lens">${icon(stored ? Backpack : Archive, 15)} ${move}</button>
      </div></div>`
    return [false, true].map(archive => `
      <h3>${icon(archive ? Archive : Backpack, 17)}
        ${archive ? tr('Хранилище', 'Storage') : tr('В рюкзаке', 'Backpack')} · ${Number(archive === stored)}</h3>
      ${archive === stored ? lens : `<div class="empty">${tr('Пока пусто', 'Empty')}</div>`}`).join('') + wallpapers()
  }
  function render(view, focus) {
    page = view

    const apps = {
      achievements: [tr('Достижения', 'Achievements'), Trophy, bag.earned.size, Object.keys(badges).length],
      cats: [tr('Кошки', 'Cats'), Cat, bag.seen.size, cats.length],
      secrets: [tr('Секреты', 'Secrets'), Orbit, bag.found.size, secrets.length],
      inventory: [tr('Инвентарь', 'Inventory'), Backpack, 1 - bag.stored.size, 1],
    }
    const root = modal.querySelector('.screen')
    root.dataset.page = view
    const home = view === 'home'
    const title = home ? tr('Кузнечное', 'Kuznechnoe') : apps[view][0]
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
      </div>`
      : `<div class="phoneTitle">
         <button data-app="home" aria-label="${tr('Назад', 'Back')}">${icon(ChevronLeft, 22)}</button>
         <h2>${title}</h2>
       </div>
       <div class="phoneList" tabindex="0" aria-label="${title}">
         ${
           view === 'inventory'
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
    root.onclick = (event) => {
      const b = event.target.closest('button')
      if (!b) return
      const { app, move, use, theme } = b.dataset
      if (app === 'close') return modal.close()
      if (app) {
        render(app, app === 'home' ? `[data-app="${page}"]` : '[data-app="home"]')
        return
      }
      if (use === 'lens') {
        useLens()
        modal.close()
        return
      }
      if (move) {
        if (move === 'lens' && s.binoculars) useLens()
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
