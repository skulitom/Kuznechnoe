import './phone.css'
import {
  Signal,
  BatteryFull,
  Trophy,
  Cat,
  Egg,
  Backpack,
  PawPrint,
  Heart,
  Footprints,
  Check,
  Archive,
  Waves,
  TrainFront,
  Medal,
  Binoculars,
  Armchair,
  ChevronLeft,
  Wallpaper,
  Sparkles,
} from 'lucide'
import { cats } from './cats.js'
import { album, badges, eggs } from './pocket.js'
import { tr, english } from './language.js'
import { lakeWallpaper, eggIcon, catPortrait } from './phoneArt.js'

const badgeIcons = {
  steps: Footprints,
  pet: Heart,
  cats: PawPrint,
  train: TrainFront,
  swim: Waves,
  bench: Armchair,
  find: Egg,
  eggs: Medal,
}

export function makePhone({ modal, dialog, icon, bag, s, useLens }) {
  let page, resumeLook, timer
  const isOpen = () => modal.open && modal.classList.contains('phone')
  const text = (pair) => tr(pair[0], pair[1])
  const tick = () => {
    const now = new Date()
    const clock = modal.querySelector('time')
    if (clock) clock.textContent = now.toTimeString().slice(0, 5)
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
        <small>${tr(where, place)}</small>
        ${pet ? `<span role="img" aria-label="${tr('Поглажен', 'Petted')}">${icon(Heart, 15)}</span>` : ''}
      </div>`
      })
      .join('')}</div>
      <div class="tip">${icon(Heart, 15)}${tr('Поглажено', 'Petted')} · ${bag.petted.size} / ${cats.length}</div>`
  }
  function eggList() {
    return (
      eggs
        .map((e) => {
          const found = bag.found.has(e.id)
          return `<div class="entry treasure ${found ? 'earned' : ''}">
        ${eggIcon(found ? e.color : '#788996')}
        <div><b>${text(e.name)}</b><small>${text(e.hint)}</small></div>
        ${found ? icon(Check, 18) : ''}
      </div>`
        })
        .join('') +
      `<div class="tip">${icon(Sparkles, 17)}${tr(
        'Подойдите и нажмите E или «Подобрать». Каждое яйцо открывает новые обои для телефона.',
        'Get close and press E or tap Pick up. Each egg unlocks a new phone wallpaper.',
      )}</div>`
    )
  }
  function inventory(items) {
    const group = (stored) => {
      const list = items.filter((id) => bag.stored.has(id) === stored)
      return (
        `<h3>${icon(stored ? Archive : Backpack, 17)}
        ${stored ? tr('Хранилище', 'Storage') : tr('В рюкзаке', 'Backpack')} · ${list.length}</h3>` +
        (list
          .map((id) => {
            const egg = eggs.find((e) => e.id === id)
            const name = egg ? text(egg.name) : tr('Бинокль', 'Binoculars')
            const move = stored ? tr('В рюкзак', 'Retrieve') : tr('Отложить', 'Store')
            const use = egg
              ? bag.wallpaper === id
                ? tr('Сбросить обои', 'Reset wallpaper')
                : tr('На обои', 'Set wallpaper')
              : s.binoculars
                ? tr('Убрать', 'Put away')
                : tr('Смотреть', 'Look through')
            return `<div class="item">
            <div class="entry">
              ${egg ? eggIcon(egg.color) : icon(Binoculars, 36)}
              <div><b>${name}</b>
              <small>${egg ? tr('Пасхалка', 'Easter egg') : tr('B · В режиме прогулки', 'B · In Walk mode')}</small></div>
            </div>
            <div class="itemActions">
              ${
                stored
                  ? ''
                  : `<button aria-label="${use} · ${name}" data-use="${id}" ${!egg && s.mode !== 'walk' ? 'disabled' : ''}>
                ${icon(egg ? Wallpaper : Binoculars, 15)} ${use}</button>`
              }
              <button aria-label="${move} · ${name}" data-move="${id}">${icon(stored ? Backpack : Archive, 15)}
              ${move}</button>
            </div></div>`
          })
          .join('') || `<div class="empty">${tr('Пока пусто', 'Empty')}</div>`)
      )
    }
    return group(false) + group(true)
  }
  function render(view, focus) {
    page = view
    const items = ['lens', ...bag.found]
    const apps = {
      achievements: [tr('Достижения', 'Achievements'), Trophy, bag.earned.size, Object.keys(badges).length],
      cats: [tr('Кошки', 'Cats'), Cat, bag.seen.size, cats.length],
      eggs: [tr('Пасхалки', 'Easter eggs'), Egg, bag.found.size, eggs.length],
      inventory: [tr('Инвентарь', 'Inventory'), Backpack, items.length - bag.stored.size, eggs.length + 1],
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
             ? inventory(items)
             : `
           <div class="meter"><progress value="${apps[view][2]}" max="${apps[view][3]}"></progress>
           ${apps[view][2]} / ${apps[view][3]}</div>
           ${view === 'cats' ? catAlbum() : view === 'eggs' ? eggList() : achievements()}`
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
    bag.flush()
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
      const { app, move, use } = b.dataset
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
      } else if (use) bag.theme(use)
      const scroll = root.querySelector('.phoneList').scrollTop
      render(page, move ? `[data-move="${move}"]` : `[data-use="${use}"]`)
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
