import { Footprints, Mountain, Move3d, Pause, Play, RotateCcw, Route, X } from 'lucide'
import { landmarkArt } from './landmarkArt.js'
import { t, tr } from './language.js'

const stopArt = { Town: 'town', Substation: 'power', 'Rail crossing': 'rail', 'Forest road': 'hike', 'Lake road': 'lake', Beach: 'beach' }

// Sample the terrain once. Changing the language only rebuilds the controls.
function elevationProfile(trip, H) {
  const samples = Array.from({ length: 241 }, (_, i) => H(...trip.at(trip.length * i / 240)))
  const low = Math.floor(Math.min(...samples)), hi = Math.ceil(Math.max(...samples))
  const span = hi - low || 1
  const points = samples.map((height, i) => i * 2 + ',' + Math.round(38 - (height - low) / span * 34)).join(' ')
  return { low, hi, points }
}

export function routePlayer({ trip, H, bar, icon, btn, exit, redraw }, { d, playing, foot }) {
  const route = { d: Math.min(d, trip.length), playing, foot, speed: 1, show, update }
  const { low, hi, points } = elevationProfile(trip, H)
  const find = selector => bar.querySelector(selector)
  let play, perspective, slider, distance, position, altitude, stops, currentStop, lastHeight

  function show() {
    bar.className = 'journey glass'
    currentStop = lastHeight = undefined
    bar.innerHTML = `<div class="routeTop"><h2>${icon(Route)} ${t('Okunovka route')}</h2><span id="distance"></span>
      <button class="pill" id="perspective"></button>
      ${btn('end', X, 'Exit route', 'round')}</div>
    <div class="stops">${trip.stops.map(({ label }, i) => `<button data-stop="${i}">${landmarkArt(stopArt[label])}${t(label)}</button>`).join('')}</div>
    <div class="player">
      <button class="round accent" id="play"></button><button id="speed">${route.speed}×</button>
      <div id="profile">
        <svg preserveAspectRatio="none" viewBox="0 0 480 41"><polygon points="0,41 ${points} 480,41" fill="#a0c8b9" opacity=".46"/><polyline points="${points}" fill="none" stroke="#e0eee6" stroke-width="1.3"/></svg>
        ${trip.stops.map(({ d }) => `<i class="profileStop" style="left:${100 * d / trip.length}%" aria-hidden="true"></i>`).join('')}
        <div id="position"></div>
        <input type="range" title="${tr('Профиль высот', 'Elevation profile')}, ${low}–${hi} ${tr('м', 'metres')}" aria-label="${tr('Расстояние от начала маршрута', 'Distance along the beach route')}" min="0" step="1" max="${Math.round(trip.length)}"></div>
      <div id="altitude"></div></div>`
    play = find('#play')
    perspective = find('#perspective')
    slider = find('#profile input')
    distance = find('#distance')
    position = find('#position')
    altitude = find('#altitude')
    stops = find('.stops').querySelectorAll('button')
    find('#end').onclick = exit
    play.onclick = () => {
      if (atEnd()) route.d = 0
      route.playing = !route.playing
      refresh()
    }
    const speed = find('#speed')
    speed.onclick = () => {
      route.speed = route.speed === 4 ? 0.5 : route.speed * 2
      speed.textContent = route.speed + '×'
    }
    perspective.onclick = () => {
      route.foot = !route.foot
      refresh()
    }
    slider.oninput = () => seek(Number(slider.value))
    stops.forEach((button, i) => { button.onclick = () => seek(trip.stops[i].d) })
    refresh()
  }

  const atEnd = () => route.d >= trip.length - 1
  function seek(metres) {
    route.playing = false
    route.d = Math.min(metres, trip.length)
    refresh()
  }

  function refresh() {
    play.innerHTML = icon(route.playing ? Pause : atEnd() ? RotateCcw : Play)
    play.setAttribute('aria-label', t(route.playing ? 'Pause route' : 'Play route'))
    perspective.innerHTML = route.foot
      ? icon(Move3d, 16) + tr('С высоты', 'Aerial view')
      : icon(Footprints, 16) + tr('Пешком', 'Ground view')
    redraw()
  }

  function update(dt) {
    if (route.playing) {
      const metresPerSecond = route.foot ? 5 : 23
      route.d += dt * route.speed * metresPerSecond
      if (route.d >= trip.length) seek(trip.length)
    }
    const pose = trip.pose(route.d, H, route.foot)
    distance.textContent = (route.d / 1000).toFixed(2) + ' / ' + (trip.length / 1000).toFixed(2) + tr(' км', ' km')
    slider.value = route.d
    position.style.left = (route.d / trip.length) * 100 + '%'
    const metres = Math.round(H(pose.x, pose.z))
    if (metres !== lastHeight) {
      lastHeight = metres
      altitude.innerHTML = icon(Mountain, 16) + metres + tr(' м', ' m')
    }
    const stop = trip.stops.findLastIndex(({ d }) => d <= route.d + 0.5)
    if (stop !== currentStop) {
      currentStop = stop
      stops.forEach((button, i) => button.setAttribute('aria-pressed', i === stop))
    }
    return pose
  }
  return route
}
