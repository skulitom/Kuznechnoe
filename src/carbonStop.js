import { carbonLanding, carbonSite } from './carbonLanding.js'
import { tr } from './language.js'
import { mapEquipped } from './returnVisit.js'
import { paperBearing } from './routeSlip.js'

export const copyTitle = () => tr('Копия места', 'Carbon stop')
const copyKey = stop => stop ? [stop.x, stop.z, stop.yaw].join('/') : ''
const metres = (s, at) => Math.hypot(s.x - at.x, s.z - at.z)
const equip = () => tr('Надень карту и жетон.', 'Equip the map and token.')
const close = () => tr('Ты уже здесь. Билет оставим на потом.', 'You’re already here. We’ll save the fare.')
const saveError = () => tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Try again.')

// Both the pin and the paper use the same preflight. The live walker
// supplies the origin even when the chart is panned across town.
export function useCopy(action, key, s, bag, player, others, blocked) {
  if (!bag.counterfoil || !mapEquipped(bag)) return { error: equip() }
  const stop = bag.carbonStop
  if (copyKey(stop) !== key) return { error: tr('Копия сменилась.', 'That copy has changed.') }
  if (action === 'tear' && stop) return bag.clearStop(stop) ? { cleared: true } : { error: saveError() }
  if (blocked) return { error: blocked }
  if (action === 'copy' && !stop) {
    const here = carbonSite(s, player)
    if (!here) return { error: tr('Для копии нужен ровный сухой участок. Отойди от препятствий и попробуй на дорожке.',
      'Find a flat, dry spot with room to land. Try the middle of the path.') }
    return bag.copyStop(here) ? { copied: true } : { error: saveError() }
  }
  if (action !== 'ride' || !stop) return { error: tr('Нет такой копии.', 'No such copy.') }
  // A departure uses the same checks as a regular map ride. Clearance
  // all the way around the walker is needed only where they will land.
  if (metres(s, stop) < 3) return { error: close() }
  const at = carbonLanding(stop, player, others)
  if (!at) return { error: tr('На той стороне негде встать. Копия осталась цела.',
    'No safe footing at the other end. Your copy is intact.') }
  return bag.clearStop(stop, true) ? { at } : { error: saveError() }
}

export const copyLandscape = inked => `<svg viewBox="0 0 126 78" fill="none" stroke="currentColor" stroke-width="1.7"
  stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <g opacity=".56" stroke-width="1.1">
    <path d="M1 31Q24 20 39 25T76 24Q102 14 125 19M1 35Q23 24 38 29T77 28Q105 18 125 23M2 62Q22 55 41 61T88 61T124 58M2 69Q25 60 39 66T89 66T125 64"/>
    <path d="M6 48H29l9-7h32l6 6h38M4 53H32l9-7h26l6 6h44"/>
  </g>
  <path d="M13 57 17 18h12l4 37M17 26h13l-15 14h16L16 26m-1 15 17 13H14l17-13M12 20v-5h25v5H12Zm24 1v10m-2-10v10M31 31h9v10h-9zm0 5h9M13 14l9-7 9 7"/>
  <path d="m88 42 8-14 9 14h-5l8 12H85l8-12Zm8 12v6m11-14 6-11 7 11h-4l6 9h-13"/>
  <g transform="translate(63 38)" stroke-width="2.5">
    <ellipse cy="19" rx="13" ry="3" opacity=".6"/>
    <path d="M0 18C-5 10-15 2-15-7a15 15 0 0 1 30 0C15 2 5 10 0 18Z"
      ${inked ? 'fill="currentColor"' : 'stroke-dasharray="3 4"'}/>
    <circle cy="-7" r="5.5" ${inked ? 'fill="#e3edeb"' : ''}/>
  </g></svg>`

export function copyPaper(s, bag, tearing = false) {
  if (!bag.counterfoil || !mapEquipped(bag)) return ''
  const stop = bag.carbonStop
  const distance = stop && metres(s, stop)
  const heading = !stop ? tr('Чистый лист', 'Blank sheet') : distance < 3 ? tr('Вы здесь', 'You are here')
    : Math.round(distance) + tr(' м · ', ' m · ') + paperBearing(s, stop)
  const button = (id, ru, en) => `<button type="button" data-copy-stop="${id}">${tr(ru, en)}</button>`
  const action = !stop ? button('copy', 'Снять копию здесь', 'Copy this spot')
    : tearing ? button('cancel', 'Оставить', 'Keep it') + button('tear', 'Порвать', 'Tear up copy')
    : button('ride', 'Вернуться', 'Return once') + button('ask', 'Стереть…', 'Erase…')
  const text = !stop ? tr('Сюда можно вернуться один раз. Копия доживёт до утра.',
    'One return trip to where you stand. The copy keeps overnight.')
    : tearing ? tr('Порвать копию без поездки?', 'Tear up this copy without travelling?')
    : tr('Один обратный рейс. После поездки лист снова чистый.',
      'Good for one return. The paper comes back blank.')
  return `<section class="copyPaper" data-copy-key="${copyKey(stop)}">
    <div class="copyHeading"><b>${copyTitle()}</b><span>№ 7–20</span></div>
    <div class="copyDrawing">${copyLandscape(!!stop)}
      <div><strong>${heading}</strong><p role="status">${text}</p></div>
    </div>
    <div class="copyActions">${action}</div></section>`
}
