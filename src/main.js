import '@fontsource-variable/onest'
import './style.css'
import { badges, heldItem, pocket, slotKey, slotKeys } from './pocket.js'
import { makePhone } from './phone.js'
import { together } from './together.js'
import { asset, binary, photoURL, previewURL } from './assets.js'
import {
  createElement,
  Box,
  Map as MapIcon,
  Footprints,
  Flashlight,
  PawPrint,
  Smartphone,
  Rocket,
  TrainFront,
  CircleDot,
  Armchair,
  BedSingle,
  PersonStanding,
  Camera,
  Info,
  Maximize,
  Minimize,
  Sun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  Sunrise,
  Sunset,
  MoonStar,
  TreePine,
  CircleOff,
  Leaf,
  Sprout,
  Snowflake,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  House,
  MapPin,
  MapPinOff,
  LocateFixed,
  Route,
  Play,
  Pause,
  X,
  Mountain,
  Move3d,
  Images,
  Link,
  ExternalLink,
  RotateCcw,
  Move,
  Hand,
  Orbit,
  Scan,
  SprayCan,
  PartyPopper,
  Cherry,
  Grape,
  Flower,
  Volume2,
  VolumeX,
} from 'lucide'
import { walkAmbience, indoors } from './ambience.js'
import { quarryEvents } from './quarry.js'
import { thunderstorm } from './thunderstorm.js'
import { snowPlay } from './snowPlay.js'
import { sprayPaint } from './spray.js'
import { cans, isCan, nozzles } from './sprayPlan.js'
import { fireworks, maxPlanted, nearbyRocket } from './fireworks.js'
import { drawnGround } from './surfaces.js'
import { crackerPlay } from './crackers.js'
import { eatTime, foragePlay, throwTime } from './forage.js'
import { cropAt, findOrder, isFind, mouthful } from './foragePlan.js'
import { blowTime, dandelionPlay } from './dandelion.js'
import { staffClothes } from './staffPlan.js'
import { crackerKinds, isCracker } from './crackerPlan.js'
import { seasons, skies, periods, events, raining, loadPreferences, savePreference, shareConditions } from './conditions.js'
import { eastMap, eastGrade } from './eastRidge.js'
import { gradeSquare, treeVisit } from './plazas.js'
import { gradeStadium, onStadium } from './stadiumPlan.js'
import { aboard } from './stationPlan.js'
import { nearDiagram, readDiagram } from './railDiagram.js'
import { nearTV } from './television.js'
import { powerAction, usePowerDoor, advancePowerDoor } from './substationPlan.js'
import { inShop, doorAction, slideDoor, useDoor } from './marketPlan.js'
import { inStairs, stairDoor, apartmentDoor, flatRoom, stairStep, stairFromHeight, lastStep } from './stairPlan.js'
import { advanceWindows, windowAction } from './casements.js'
import { shopAt, shopDoors, standingOpen } from './openShops.js'
import { inGrocer, grocerDoor, openAllDay } from './grocerPlan.js'
import { inTicketOffice, ticketAction, useTicketDoor, swingTicketDoor } from './ticketPlan.js'
import { inSunShop, sunAction, useSunDoor, swingSunDoors, sunUpper, sunStatus, sunPacks, rocketStand } from './sunPlan.js'
import { createWorld, journey } from './world.js'
import { clamp, sampler } from './landscape.js'
import { bounds, eyeHeight, walker } from './walk.js'
import { captureMouse, mouseLook, walkLens } from './mouseLook.js'
import { atlas } from './atlas.js'
import { mapGuide } from './mapGuide.js'
import { english, toggleLanguage, t, tr, nameOf, labelOf, streetName } from './language.js'
import { places, credit } from './places.js'
import { pondPanorama } from './forestPondPlan.js'
import { sources, sphereViewer } from './photos.js'

const $ = (q) => document.querySelector(q)
const el = (id) => document.getElementById(id)
const icon = (shape, w = 19) =>
  createElement(shape, { width: w, height: w, 'stroke-width': 1.9, 'aria-hidden': true }).outerHTML
const btn = (id, shape, label, cls = 'round glass') =>
  '<button class="' +
  cls +
  '" id="' +
  id +
  '" title="' +
  t(label) +
  '" aria-label="' +
  t(label) +
  '">' +
  icon(shape) +
  '</button>'
const { sin, cos, atan2, hypot, round } = Math
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const compact = () => innerWidth < 760
const local = window.localViews || []
const canvas = el('world'),
  map = el('map'),
  bar = el('bottom'),
  modal = el('dialog')
const bag = pocket(id => tell(tr('Достижение · ' + badges[id][0], 'Achievement · ' + badges[id][1]), 2500))
let phone, showRailMap, chooseTape
const canUseTV = () => nearTV(s) && !player.onRoof
const readingRailMap = () => modal.open && modal.classList.contains('railMap')
const canReadMap = () => nearDiagram(s) && !player.onRoof
const modes = [
  ['aerial', Box, '3D view'],
  ['map', MapIcon, 'Map'],
  ['walk', Footprints, 'Walk'],
]
if (local.length) modes.push(['photo', Camera, '360°'])
const seasonIcons = [Sprout, Sun, Leaf, Snowflake]
const home = () => (compact() ? [1130, 261, -2.89, 0.54, 882, 2] : [1095, 125, -2.85, 0.43, 715, 4])
const pose = ([x, z, yaw, pitch, r, lift]) => ({ x, z, yaw, pitch, r, lift })
const s = { ...pose(home()), ...loadPreferences(), mode: 'aerial', flashlight: false, ...openAllDay, ...standingOpen }
const look = mouseLook(s)
const finePointer = () => matchMedia('(pointer:fine)').matches
let player,
  friends,
  ambience,
  quarry,
  storm,
  snow,
  spray,
  fireworkShow,
  petards,
  wild,
  fluff,
  pickError,
  spot = null,
  world,
  data,
  chart,
  H,
  trip,
  viewer,
  selected = null,
  flight,
  folded = false,
  dirty = true,
  photo = 0,
  compareModel = false,
  fov = 73
let route = null,
  elapsed = 0,
  lastFrame = 0,
  toastTimer,
  stripScroll = 0
const keys = new Set()
const ctrlHeld = () => keys.has('ctrlLeft') || keys.has('ctrlRight')
// Windowed browsers may handle Ctrl+(Shift+)W before the page gets KeyW.
// Only ask about leaving while the player is holding the crouch modifier.
function confirmWalkExit(event) {
  if (!ctrlHeld() || modal.open || s.mode !== 'walk') return
  event.preventDefault()
  event.returnValue = true
  keys.clear()
}

// Keyboard Lock handles reserved shortcuts only in page-initiated fullscreen.
// Leave Esc and the rest of the keyboard with the browser.
let wasdRequest = null
let wasdLocked = false
function syncWalkKeyboard() {
  // Register on entry. A close shortcut may reach Chrome before it learns
  // about a listener added by the Control keydown handler.
  const walking = s.mode === 'walk' && !modal.open
  if (walking) window.addEventListener('beforeunload', confirmWalkExit)
  else window.removeEventListener('beforeunload', confirmWalkExit)
  if (!navigator.keyboard?.lock) return
  const active = walking && document.fullscreenElement && document.pointerLockElement === canvas
  if (!active) {
    if (wasdRequest) navigator.keyboard.unlock()
    if (wasdLocked && s.mode === 'walk' && document.pointerLockElement === canvas && !modal.open)
      tell('Hold C to crouch with WASD. Ctrl+W can close this tab.')
    wasdRequest = null
    wasdLocked = false
    return
  }
  if (wasdRequest) return
  const request = navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD'])
  wasdRequest = request
  request.then(
    () => {
      if (wasdRequest !== request) return
      wasdLocked = true
      tell('Fullscreen · Ctrl or C to crouch with WASD · Esc for cursor')
    },
    () => {
      if (wasdRequest === request) tell('Hold C to crouch with WASD. Ctrl+W can close this tab.')
    },
  )
}

function tell(text, ms = 3300) {
  clearTimeout(toastTimer)
  el('status').textContent = t(text)
  el('status').hidden = false
  toastTimer = setTimeout(() => (el('status').hidden = true), ms)
}
function dialog(html, kind = '') {
  modal.className = 'glass ' + kind
  if (kind === 'phone') modal.setAttribute('aria-label', tr('Телефон', 'Phone'))
  else modal.removeAttribute('aria-label')
  modal.innerHTML = btn('dismiss', X, 'Close') + html
  for (const a of modal.querySelectorAll('a:not([download])')) {
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
  }
  el('dismiss').onclick = () => modal.close()
  keys.clear()
  if (!modal.open) modal.showModal()
  syncWalkKeyboard()
  modal.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
  }
}
function help() {
  dialog(
    tr(
      `<h2>Прогулка по Кузнечному</h2>
    <p>Найдите золотой купол храма над озером. Нажмите на метку или фотографию, чтобы перенестись к выбранному месту.</p>
    <div class="help">
    <p>${icon(Orbit)}<span><b>Обзор</b> Вращайте и наклоняйте камеру левой кнопкой мыши. Масштаб меняется колёсиком или двумя пальцами.</span></p>
    <p>${icon(Move)}<span><b>Перемещение</b> Перетаскивайте вид правой кнопкой мыши или двумя пальцами. Можно использовать стрелки. Двойной щелчок приближает выбранное место.</span></p>
    <p>${icon(Footprints)}<span><b>Прогулка</b> Идите с помощью WASD (ЦФЫВ) или стрелок. Для бега удерживайте Shift, для прыжка нажмите пробел. Зайдите в озеро и двигайтесь дальше, чтобы поплыть. Для ускорения удерживайте Shift или кнопку «Быстрее» на телефоне. Зимой по льду можно ходить. Чтобы присесть на ходу или на бегу, удерживайте C (С). Ctrl используйте со стрелками. Чтобы включить или выключить фонарик, нажмите F (А) или коснитесь его значка. В полноэкранном режиме (G) с захватом мыши браузер может разрешить Ctrl с WASD. Иначе Ctrl+W закрывает вкладку, а Ctrl+Shift+W — окно. Чтобы перелезть через забор или забраться на уступ, прыгните и продолжайте идти вперёд. У низкой крыши повернитесь к краю и прыгните. Если дотянетесь, то подтянетесь автоматически. Кнопка с динамиком или клавиша N (Т) включает и выключает звуки игры, в том числе шаги, двери, дальние голоса птиц и шум касс в «Пятёрочке». Щёлкните по сцене, чтобы осматриваться мышью. Esc вернёт курсор. У дверей «Пятёрочки» и «Солнышка» нажмите E (У) или коснитесь кнопки на экране. Так же можно поднять откидную часть прилавка в «Солнышке». Чтобы сесть на скамейку или в кресло электрички, посмотрите на свободное место и нажмите E (У) или коснитесь кнопки «Сесть». Чтобы встать, нажмите E ещё раз, пробел или начните идти. В квартире на втором этаже дома 4 на улице Новостроек так же можно сесть на диван, прилечь на кровать и открыть окно. На телефоне двигайтесь джойстиком и поворачивайте камеру пальцем.</span></p>
    <p>${icon(Hand)}<span><b>Вместе</b> Нажмите V (М), чтобы помахать рукой. В одной прогулке может быть до четырёх человек. Цвет стрелки совпадает с курткой игрока. У каждого своя карта и камера, а время года, погода, время суток и события общие.</span></p>
    <p>${icon(Rocket)}<span><b>Бенгальские огни и ракеты</b> На втором этаже «Солнышка» посмотрите на ракеты слева или огни справа и нажмите E (У). Выбранный предмет окажется в руке. В наборе по 6 штук бесплатно. Y (Н) — взять бенгальский огонь или убрать. ЛКМ зажигает его. Удерживайте ЛКМ и водите по снегу, чтобы рисовать. Поднесите горящий огонь к незажжённому огню друга, и он тоже загорится. X (Ч) — взять или убрать ракету. На улице нажмите ЛКМ или R (К), чтобы поставить ракету. Отвернитесь и поставьте рядом ещё, до 12 штук. Чтобы поджечь фитиль, посмотрите на ракету вблизи и нажмите ещё раз. X (Ч) забирает ракету, на которую вы смотрите. Z (Я) — положить ракету для друзей. Подобрать может любой клавишей E. Предметы также доступны в инвентаре телефона.</span></p>
    <p>${icon(PartyPopper)}<span><b>Петарды</b> Там же, слева от ракет, лежат петарды. Маленькие «Дятлы» зажигают о коробок, у больших «Филинов» есть фитиль. Возьмите пачку клавишей E (У) и выйдите на улицу. Нажмите ЛКМ или коснитесь экрана, чтобы зажечь, и ещё раз, чтобы бросить. Долго в руке не держите. В озере они хлопают под водой. Клавиши 8 и 9 берут и убирают петарды.</span></p>
    <p>${icon(Cherry)}<span><b>Ягоды, репьи и одуванчики</b> Летом поспевают ягоды: земляника на солнечных опушках, черника под соснами, малина у лесных дорожек. Посмотрите на куст и нажмите E (У), чтобы сорвать, затем щёлкните левой кнопкой или коснитесь экрана, чтобы съесть. У дорог и сараев растёт лопух. С лета до зимы с него можно оторвать репьи и бросить их так же. Они цепляются к одежде друзей и к вашей, если пройти сквозь лопух. Нажмите E (У), чтобы снять их. На лужайках растут одуванчики: весной почти все жёлтые, летом белые. Сорвите белый и щёлкните левой кнопкой или коснитесь экрана, чтобы подуть туда, куда смотрите, или на друга. Клавиша 0 достаёт находки по очереди.</span></p>
    <p>${icon(SprayCan)}<span><b>Краска</b> В посёлке спрятаны три баллончика, под цвет того, что рядом. Подойдите вплотную и нажмите E (У). Удерживайте ЛКМ или палец на экране и ведите взглядом по стене или земле. Колесо мыши, R (К) или круглая кнопка на экране меняют толщину линии. Краска и найденные баллончики остаются до перезагрузки страницы.</span></p>
    <p>${icon(Smartphone)}<span><b>Телефон</b> Нажмите Q (Й), чтобы посмотреть достижения, кошек, секреты и инвентарь. Чтобы добавить кошку в альбом, погладьте её клавишей E (У) или нажмите на лапку. В разделе «Кошки → Гости» указано, когда и в какую погоду искать каждую кошку. Для поворота камеры используйте J и L. В режиме прогулки клавиши 1–9 и 0 берут и убирают предметы. Номера можно менять в инвентаре. ЛКМ — посмотреть в бинокль или опустить его, B — быстрый просмотр.</span></p>
    <p>${icon(CloudSnow)}<span><b>Погода и освещение</b> В меню справа вверху выберите время года, погоду и время суток. В грозу после вспышки молнии слышен гром. В помещении и дождь, и гром звучат тише. Чтобы земля покрылась снегом, выберите зиму. Для снегопада включите «Снег». Следы на снегу постепенно исчезают. Посмотрите на снег у ног и нажмите левую кнопку мыши или коснитесь экрана, чтобы слепить снежок. Прицельтесь и нажмите ещё раз, чтобы бросить. При попадании в другого игрока снежок разлетается, а у игрока слегка вздрагивает камера. При уменьшении движения в настройках системы камера остаётся неподвижной.</span></p>
    <p>${icon(TreePine)}<span><b>События</b> В меню погоды выберите «Новый год», затем «К ёлке у Дома культуры». Вечером и ночью над площадью видны салюты.</span></p>
    <p>${icon(MapIcon)}<span><b>Старт с карты</b> Нажмите «Выбрать старт», укажите точку на карте и выберите «Идти отсюда». Клавиша M вернёт вас на карту.</span></p>
    <p>${icon(Route)}<span><b>К Окунёвке</b> Следуйте вдоль золотой линии. Выберите остановку или точку на графике высот. Пробел ставит маршрут на паузу. Нажмите «Прогулка», чтобы продолжить пешком.</span></p></div>
    <p>Во время прогулки приближайте вид колёсиком. Нажмите Esc и выберите «Панорамы», чтобы посмотреть ближайшие снимки Google по направлению взгляда. У гаражей за улицей Новостроек, в огородах у лесного пруда и в некоторых дворах доступен вид со спутника. В 31 точке кнопка «Фото · 2020» откроет снимок здания.</p>
    <p>Клавиша / открывает поиск мест и улиц на карте. Приблизьте карту, чтобы увидеть номера домов. Нажмите M ещё раз, чтобы вернуться к прогулке. G — полный экран, H — скрыть управление, Home — вернуться к общему виду.</p>
    <button class="pill accent" id="about">Источники и авторы</button>`,
      `<h2>Exploring Kuznechnoe</h2>
    <p>Look for the gold dome of St George’s Church above the lake. Select a marker or a photograph to fly to that place.</p>
    <div class="help">
    <p>${icon(Orbit)}<span><b>Orbit</b> Drag to turn and tilt. Scroll or pinch to zoom.</span></p>
    <p>${icon(Move)}<span><b>Move</b> Right-drag, use two fingers or press the arrow keys. Double-click the ground to move closer.</span></p>
    <p>${icon(Footprints)}<span><b>Walk</b> Move with WASD or arrows, hold Shift to run and press Space to jump. Walk into a lake to start swimming automatically. Hold Shift or the Faster button on touchscreens to swim faster. In winter you can walk on the ice. Hold C to crouch while walking or running. Ctrl also works with the arrow keys. Press F or tap the flashlight to switch it on or off. For Ctrl with WASD, press G and use mouse look in a browser that allows keyboard lock. Otherwise Ctrl+W can close the tab and Ctrl+Shift+W can close the window. To get over a fence or onto a ledge, jump and keep moving toward it. Face a low roof and jump near the edge to pull yourself up automatically if it’s within reach. Press N or use the speaker button to toggle game sounds, including footsteps, doors, distant calls and the tills at Pyaterochka. Click the scene to look with your mouse. Esc releases it. Face the doors at Pyaterochka or Solnishko and press E or tap the prompt. Use the same control for the counter hatch in Solnishko. Face a bench or a blue seat on the commuter train, then press E or tap Sit down. To get up, press E again, press Space or start walking. In the second-floor flat at 4 Novostroyek you can also sit on the couches, lie on the beds and open the windows. On touchscreens use the stick and swipe to look.</span></p>
    <p>${icon(Hand)}<span><b>Together</b> Press V to wave. Up to four people can walk together. Each arrow matches a player’s jacket. Maps and cameras are independent. Anyone can change the season, weather, time of day and event for everyone.</span></p>
    <p>${icon(Rocket)}<span><b>Sparklers and rockets</b> At the upstairs till in Solnishko, aim at the rockets on the left or sparklers on the right and press E. You hold what you pick and get six of each for free. Y holds or puts away a sparkler. Left-click to light it, then hold and aim at nearby snow to draw. Hold it to a friend’s unlit sparkler to light theirs. X holds or puts away a rocket. Outside, left-click or press R to plant it. Turn aside to plant more, up to 12. To light a fuse, look at a rocket up close and press again. X takes back the one you’re looking at. Z drops a rocket for anyone to pick up with E. You can also use your phone’s Inventory.</span></p>
    <p>${icon(PartyPopper)}<span><b>Firecrackers</b> The same till has firecrackers to the left of the rockets. Little Woodpeckers strike on their own box, and big Eagle Owls have a fuse. Press E to take a pack and go outside. Left-click or tap once to light one and again to throw it. Don’t hold on to it for long. In a lake they go off under water. Keys 8 and 9 hold them or put them away.</span></p>
    <p>${icon(Cherry)}<span><b>Berries, burs and dandelions</b> Berries ripen in summer: wild strawberries at sunny wood edges, blueberries under the pines and raspberries along forest paths. Look at a plant and press E to pick, then left-click or tap to eat. Burdock grows by lanes and sheds. From summer to winter press E to pull off its burs, then throw them the same way. They stick to friends’ clothes, and to yours if you walk through the plants. Press E to pull them off again. Dandelions grow on lawns, mostly yellow in spring and white in summer. Pick a white one, then left-click or tap to blow its seeds where you look, or at a friend. Key 0 takes out what you gathered, one kind after another.</span></p>
    <p>${icon(SprayCan)}<span><b>Spray paint</b> Three cans are hidden around town, each the colour of whatever is beside it. Get close and press E to pick one up. Hold the left mouse button or a finger on the screen and look along a wall or the ground to paint. Turn the mouse wheel, press R or tap the round button for a thin, medium or wide line. The paint and the cans you found last until you reload the page.</span></p>
    <p>${icon(Smartphone)}<span><b>Phone</b> Press Q for achievements, cats, secrets and inventory. Press E or tap the paw to pet a cat and add it to your album. Check Cats → Visitors for the time, season or weather each visitor needs. J and L turn the camera. In Walk mode, press 1–9 or 0 to hold or put away an item. Change its number in Inventory. With binoculars in hand, click to look through them or lower them. B toggles zoom directly.</span></p>
    <p>${icon(CloudSnow)}<span><b>Weather and light</b> Open the season menu at the top right to choose weather and time of day. In a thunderstorm, listen for the rumble after each flash. Rain and thunder sound softer indoors. Winter covers the ground in snow. Choose Snow for falling flakes in any season. In winter your boot prints fade away. Look at the snow near your feet and left-click or tap to make a snowball. Aim and click or tap again to throw. Snowballs burst on other players. Only the player hit feels a brief camera shake, which reduced motion disables.</span></p>
    <p>${icon(TreePine)}<span><b>Events</b> In the weather menu choose New Year, then Visit the town Christmas tree. Watch the fireworks from the square in the evening or at night.</span></p>
    <p>${icon(MapIcon)}<span><b>Start on the map</b> Choose Pick walk start, tap a spot and select Walk here. Press M to return to the map.</span></p>
    <p>${icon(Route)}<span><b>Okunovka route</b> Follow the gold line, scrub the elevation profile or jump to a stop. Space pauses playback. Select Walk to take over at that point.</span></p></div>
    <p>In Walk mode, scroll to zoom. Press Esc and select Street View to compare your location and direction with nearby Google imagery, where available. In the garage lanes off Novostroyek, in the gardens west of Gagarina and by the forest pond, near the rink, on Tsentralnaya and in the upper courtyards of Priozerskoye, Satellite map opens the overhead view. At 31 matched viewpoints around town, Photo · 2020 opens a photograph of the same building.</p>
    <p>On the map, press / to find a place or street and zoom in for house numbers. Press M again to resume your walk. Press G for fullscreen, H to hide controls or Home to reset.</p>
    <button class="pill accent" id="about">Sources and credits</button>`,
    ),
  )
  el('about').onclick = () => dialog(sources())
}
const satellite = (coords) =>
  'https://www.google.com/maps/@?api=1&map_action=map&center=' + coords + '&zoom=19&basemap=satellite'
function street(coords, angle, tilt, panorama) {
  const base = 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + coords +
    '&heading=' + angle + (panorama ? '&pano=' + panorama : '')
  if (tilt == null) return base
  // Maps takes horizontal field of view and positive pitch points up.
  const horizontal =
    (2 * Math.atan((Math.tan(((s.fov ?? 73) * Math.PI) / 360) * innerWidth) / innerHeight) * 180) / Math.PI
  return (
    base + '&pitch=' + ((-tilt * 180) / Math.PI).toFixed(1) + '&fov=' + clamp(horizontal, 10, 100).toFixed(1)
  )
}
const refs = {
  'radio-mast': [['61.1235341,29.8897478', 100.43, -3.85 * Math.PI / 180]],
  'street-market': [['61.1239042,29.8838814', 150.02, -19.03 * Math.PI / 180]],
  bathhouse: [['61.1249384,29.8781768', 303, -0.045]],
  creek: [['61.122916,29.8668468', 280, 0.0665]],
  town: [['61.12458,29.8802809', 188, 0.0248]],
  yubileynaya: [['61.1246015,29.8800895', 292, -0.14]],
  pionerskaya: [['61.126533,29.8794167', 309, -0.1]],
  station: [['61.1155912,29.8710099', 66]],
  crossing: [['61.1155912,29.8710099', 66]],
}
// In the courtyards Street View may snap to a different street.
// Offer a dated photograph only while the camera faces the matching wall.
const streetPhotos = [
  [1041.66, -291.8, 340.5, 186310],
  [1029.39, -255.23, 334.5, 186311],
  [975.96, -225.63, 64.3, 186312],
  [973.82, -225.13, 342.4, 186313],
  [958.29, -176.02, 335, 186314],
  [951.66, -163.71, 61.5, 186315],
  [1173.12, -387.38, 47.5, 186309],
  [959.78, 1078.37, 184.9, 186286],
  [948.18, 1117.42, 178.6, 186285],
  [927.02, 1127.32, 357.4, 186284],
  [916.64, 1048.13, 284.5, 186283],
  [687.66, 838, 283.8, 186282],
  [784.12, 820.2, 196.1, 186258],
  [1180.83, 102.72, 60.4, 186316],
  [1188.92, 108.57, 322.7, 186318],
  [887.96, -6.28, 86, 186319],
  [860.56, -22.67, 72, 186302],
  [977.52, 3.07, 67.2, 186303],
  [969.43, -8.92, 340.4, 186304],
  [1044.14, -93.72, 259.4, 186305],
  [1050.75, -77.64, 337.1, 186306],
  [989.26, -109.41, 77.7, 186307],
  [1162.95, -48.49, 319.1, 186308],
  [1235.75, 19.4, 310.8, 186263],
  [1195.61, -139.44, 59, 186269],
  [1337.7, -180.8, 278.3, 186270],
  [1292.53, -174.08, 60.1, 186271],
  [1195.53, -135.51, 154.8, 186264],
  [1118.59, -129.03, 82, 186266],
  [1298, -188.18, 168.7, 186260],
  [-173.55, -233.55, 167, 186300],
  [-90.88, -184.36, 79, 186278],
  [-111.17, -217.87, 84.4, 186279],
  [-115.32, -224.18, 8.3, 186280],
  [-208.53, -344, 279.3, 186277],
  [-355.03, -406.95, 1.7, 186281],
  [160.33, 111.31, 63.6, 186301],
  [176.35, 81.23, 352.6, 186273],
  [135.93, 53.71, 66.7, 186274],
  [-293.22, -368.21, 187.9, 186272],
  [-348.57, -400.31, 112.2, 186275],
  [-334.67, -415.64, 67.9, 186276],
  [42.38, -188.8, 108, 186317],
  [1245.91, -260.5, 143, 186259],
]
function gallery(p, i = 0) {
  const id = p.photos[i],
    many = p.photos.length > 1,
    caption = {
      school: t('Earlier school building'),
      'granite-strip': tr('Поляна у двух прудов', 'Clearing by the two ponds'),
      'pine-rows': tr('Сосны и тропы сверху', 'Pine rows and paths from above'),
      'pine-fork': tr('Песчаная развилка', 'Sandy fork'),
      'ridge-meadow': tr('Луг у скалы', 'Ridge meadow'),
      'power-overhead': tr('Подстанция сверху', 'Substation from above'),
      'power-fence': tr('Ворота подстанции', 'Substation gate'),
      'power-garage': tr('Гараж у пруда', 'Garage by the pond'),
      'power-wall': tr('Надпись на ограде', 'Graffiti on the concrete wall'),
      'pond-bend': tr('Гранит у поворота', 'Granite at the bend'),
      'pond-ascent': tr('Южный подъём', 'South climb'),
      'pond-plots': tr('Теплицы у пруда', 'Greenhouses by the pond'),
      'stadium-goal': tr('Южные ворота', 'South goal'),
      'stadium-court': tr('Баскетбольная площадка', 'Basketball court'),
      'stadium-track': tr('Беговая дорожка', 'Running track'),
      'school-ledges': tr('Гранитные уступы', 'Granite ledges'),
      'school-clearing': tr('Молодые сосны на поляне', 'Young pines in the clearing'),
      'school-pines': tr('Стадион со скалы летом', 'Summer view of the pitch'),
      'market-yard': tr('За «Пятёрочкой»', 'Behind Pyaterochka'),
      'market-loading': tr('Разгрузка у «Пятёрочки»', 'Pyaterochka loading bays'),
      nadezhda: tr('Бар «Надежда»', 'Nadezhda bar'),
      'station-0384': tr('Электричка на Санкт-Петербург', 'St Petersburg commuter train'),
      'station-saloon': tr('В вагоне электрички', 'Inside the commuter train'),
      'station-cash': tr('Билетная касса', 'Ticket office'),
      'station-island': tr('Переход к островной платформе', 'Crossing to the island platform'),
      'station-winter': tr('Зимний вечер на станции', 'Winter evening at the station'),
      'church-thaw': tr('Весенняя дорога к храму', 'Church road in spring'),
      'nadezhda-rear': tr('Бар «Надежда» со двора', 'Nadezhda from the courtyard'),
      'novostroyek-climb': tr('Тропинки у лестницы', 'Footpaths beside the steps'),
      'novostroyek-descent': tr('Спуск к стоянке', 'Steps down to the car park'),
    }[id] ?? nameOf(p)
  dialog(
    `<img class="hero" src="${photoURL(id)}" alt="${caption}">
    <div class="caption"><div><b>${caption}</b><small>${credit(id, english)}</small></div>
    ${many ? btn('previous', ChevronLeft, 'Previous photograph') + btn('next', ChevronRight, 'Next photograph') : ''}</div>`,
    'gallery',
  )
  if (many) {
    el('next').onclick = () => gallery(p, (i + 1) % p.photos.length)
    el('previous').onclick = () => gallery(p, (i + p.photos.length - 1) % p.photos.length)
  }
}
function pageLanguage() {
  document.documentElement.lang = english ? 'en' : 'ru'
  document.title = tr('Кузнечное · Прогулка в 3D', 'Kuznechnoe · 3D explorer')
  $('meta[name=description]').content = tr(
    'Исследуйте Кузнечное в 3D. Пройдите от станции по лесной дороге к пляжу Окунёвки.',
    'Explore Kuznechnoe in 3D, from the railway station to the forest road and Okunovka Beach.',
  )
  el('brand').title = tr('Вернуться к общему виду', 'Return to the town overview')
  $('#brand span').innerHTML =
    t('Kuznechnoe') + '<small>' + tr('Ленинградская область', 'Leningrad Oblast, Russia') + '</small>'
  $('nav').setAttribute('aria-label', tr('Режим просмотра', 'View mode'))
  canvas.setAttribute(
    'aria-label',
    tr('Интерактивная 3D-модель Кузнечного', 'Interactive 3D model of Kuznechnoe'),
  )
  map.setAttribute('aria-label', tr('Карта Кузнечного', 'Map of Kuznechnoe'))
  syncDoor()
  syncJump()
  el('credits').textContent = tr('Источники', 'Credits')
  $('footer a').textContent = tr('© Участники OpenStreetMap', '© OpenStreetMap contributors')
  if (el('loading')) {
    $('#loading b').textContent = t('Kuznechnoe')
    $('#loading span').textContent = tr('Загружаем посёлок…', 'Loading the landscape…')
  }
}
pageLanguage()

function changeLanguage() {
  if (el('strip')) stripScroll = el('strip').scrollLeft
  toggleLanguage()
  pageLanguage()
  el('status').hidden = true
  header()
  drawPins = pins()
  if (s.picking) startBar()
  else if (route) routeBar()
  else if (s.mode === 'photo') photoBar()
  else if (selected) detail(selected)
  else dock()
  sync()
  el('language').focus({ preventScroll: true })
}

function flashlightButton() {
  const button = el('flashlight')
  button.title = s.flashlight
    ? tr('Выключить фонарик (F)', 'Turn off flashlight (F)')
    : tr('Включить фонарик (F)', 'Turn on flashlight (F)')
  button.setAttribute('aria-pressed', String(s.flashlight))
}

function toggleFlashlight() {
  s.flashlight = !s.flashlight
  flashlightButton()
  if (document.pointerLockElement === canvas)
    tell(s.flashlight ? tr('Фонарик включён', 'Flashlight on') : tr('Фонарик выключен', 'Flashlight off'), 950)
  dirty = true
}

function soundButton() {
  const button = el('sound')
  const muted = !ambience.enabled
  button.innerHTML = icon(muted ? VolumeX : Volume2)
  button.title = muted
    ? tr('Включить звуки игры (N)', 'Enable game sounds (N)')
    : tr('Выключить звуки игры (N)', 'Mute game sounds (N)')
  button.setAttribute('aria-label', tr('Звуки игры', 'Game sounds'))
  button.setAttribute('aria-pressed', String(!muted))
  button.setAttribute('aria-keyshortcuts', 'N')
}

let drawPins, guide, mapOrigin, showConditions
let mapFolded = true
function header() {
  guide.mount()
  $('nav').innerHTML = modes
    .map(([id, img, text]) => `<button data-mode="${id}">${icon(img, 18)}${t(text)}</button>`)
    .join('')
  $('nav').onclick = (e) => {
    const m = e.target.closest('button')?.dataset.mode
    if (m) switchMode(m)
  }
  el('brand').onclick = reset
  const skyNames = [tr('Ясно', 'Clear'), t('Overcast'), tr('Дождь', 'Rain'), tr('Снег', 'Snow'), tr('Туман', 'Mist'), tr('Гроза', 'Thunderstorm')]
  const dayNames = [tr('Утро', 'Morning'), tr('День', 'Daytime'), tr('Вечер', 'Evening'), tr('Ночь', 'Night')]
  const skyIcons = [Sun, Cloud, CloudRain, CloudSnow, CloudFog, CloudLightning]
  const dayIcons = [Sunrise, Sun, Sunset, MoonStar]
  const eventNames = [tr('Нет', 'None'), tr('Новый год', 'New Year')]
  const group = (heading, attr, values, icons, labels) =>
    `<div role="group" aria-label="${heading}"><b>${heading}</b><div class="choices">${values.map((v, i) =>
      `<button ${v === 'overcast' ? 'id="overcast"' : ''} data-${attr}="${v}">${icon(icons[i], 21)}${labels[i]}</button>`
    ).join('')}</div></div>`
  el('tools').innerHTML =
    `<div id="weather"><button class="glass pill" id="season" aria-controls="menu" aria-expanded="false"></button>
    <div hidden class="glass menu" id="menu">
      ${group(tr('Время года', 'Season'), 'season', [0, 1, 2, 3], seasonIcons, seasons.map(t))}
      ${group(tr('Погода', 'Weather'), 'weather', skies, skyIcons, skyNames)}
      ${group(tr('Время суток', 'Time of day'), 'time', periods, dayIcons, dayNames)}
      ${group(tr('События', 'Events'), 'event', events, [CircleOff, TreePine], eventNames)}
      <button id="visitTree" hidden>${icon(MapPin, 19)}<span>${tr('К ёлке у Дома культуры', 'Visit the town Christmas tree')}
        <small>${tr('Салюты вечером и ночью', 'Fireworks in the evening and at night')}</small></span>${icon(ChevronRight, 17)}</button>
    </div></div>
    <button class="round glass" id="language" lang="${tr('en', 'ru')}" title="${tr('English', 'Русский')}" aria-label="${tr('English', 'Русский')}">${tr('EN', 'RU')}</button>` +
    btn('fullscreen', document.fullscreenElement ? Minimize : Maximize, 'Toggle fullscreen') +
    btn('help', Info, 'How to explore')
  el('controls').innerHTML = `
    <button class="glass" id="north" aria-label="${t('Face north')}" title="${t('Face north')}">
    <svg width="42" height="42" viewBox="0 0 48 48"><text x="24" y="10" font-weight="700" fill="white" font-size="10" text-anchor="middle">${tr('С', 'N')}</text>
      <path fill="#ff7861" d="M24 13 30 28 24 26 18 28Z"/><path fill="#fff" d="M24 42 30 28 24 26 18 28Z"/></svg></button>
    <div class="glass zoom">${btn('plus', Plus, 'Zoom in', 'round')}${btn('minus', Minus, 'Zoom out', 'round')}</div>
    ${btn('locate', LocateFixed, tr('Моя позиция', 'My position'))}
    ${btn('phoneButton', Smartphone, tr('Телефон · Q', 'Phone · Q'))}
    ${btn('launchRocket', Rocket, tr('Установить ракету · R', 'Plant a rocket · R'))}
    ${btn('flashlight', Flashlight, tr('Фонарик', 'Flashlight'))}
    ${btn('sound', Volume2, 'Game sounds')}${btn('reset', House, 'Reset view')}${btn('labels', s.labels ? MapPin : MapPinOff, 'Toggle place markers')}`
  friends.mount()
  el('phoneButton').setAttribute('aria-keyshortcuts', 'Q')
  el('phoneButton').setAttribute('aria-haspopup', 'dialog')
  el('phoneButton').onclick = () => phone.open()
  el('launchRocket').setAttribute('aria-keyshortcuts', 'R')
  el('launchRocket').onclick = () => rocketAction('launch')
  el('flashlight').setAttribute('aria-keyshortcuts', 'F')
  el('flashlight').onclick = toggleFlashlight
  el('fullscreen').setAttribute('aria-keyshortcuts', 'G')
  el('sound').onclick = ambience.toggle
  el('language').onclick = changeLanguage
  el('elevation')?.remove()
  document
    .querySelector('footer')
    .insertAdjacentHTML(
      'afterbegin',
      `<span id="elevation" title="${tr('Примерная высота над уровнем моря', 'Approximate elevation above sea level')}">` +
        icon(Mountain, 14) +
        '<span></span></span>',
    )
  el('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      tell('Fullscreen is unavailable in this browser.')
    }
  }
  if (!document.fullscreenEnabled) el('fullscreen').hidden = true
  document.onfullscreenchange = () => {
    el('fullscreen').innerHTML = icon(document.fullscreenElement ? Minimize : Maximize)
    syncWalkKeyboard()
  }
  el('help').onclick = help
  el('credits').onclick = () => dialog(sources())
  el('reset').onclick = reset
  el('locate').onclick = () => {
    const p = mapOrigin || friends.saved
    if (!p) return
    guide.reset()
    Object.assign(chart.view, { x: p.x, z: p.z, scale: Math.max(chart.view.scale, .82) })
    dirty = true
  }
  el('north').onclick = () => {
    if (s.mode === 'map') {
      guide.reset()
      chart.home()
    } else {
      s.yaw = 0
      flight = null
    }
    dirty = true
  }
  el('labels').setAttribute('aria-pressed', String(s.labels))
  el('labels').onclick = () => {
    setLabels(!s.labels)
    savePreference('labels', s.labels)
  }
  el('plus').onclick = () => zoom(1.35)
  el('minus').onclick = () => zoom(0.74)
  const menu = (open) => {
    el('menu').hidden = !open
    el('season').setAttribute('aria-expanded', open)
    if (open) world?.prepareSeasons()
  }
  el('season').onclick = () => menu(el('menu').hidden)
  document.onpointerdown = (e) => {
    if (!e.target.closest('#weather')) menu(false)
  }
  showConditions = () => {
    const txt = seasons[s.season], img = seasonIcons[s.season]
    const w = skies.indexOf(s.weather), p = periods.indexOf(s.timeOfDay)
    s.overcast = s.weather !== 'clear'
    const celebrating = s.event === 'new-year'
    const description = [t(txt), skyNames[w], dayNames[p], celebrating && eventNames[1]].filter(Boolean).join(' · ')
    el('visitTree').hidden = !celebrating || !world
    const button = el('season')
    button.title = description
    button.setAttribute('aria-label', tr('Время года, погода, время суток и события', 'Season, weather, time of day and events') + ' · ' + description)
    button.innerHTML = icon(celebrating ? TreePine : w ? skyIcons[w] : p !== 1 ? dayIcons[p] : img) + '<span>' + t(txt) + '</span>' + icon(ChevronDown, 15)
    for (const b of el('menu').querySelectorAll('.choices button')) {
      const { season, weather, time, event } = b.dataset
      b.setAttribute('aria-pressed', +season === s.season || weather === s.weather || time === s.timeOfDay || event === s.event)
    }
    if (s.season !== 3 && world?.season.value.z) snow?.clear()
    world?.season.value.set(+(s.season === 0), +(s.season === 2), +(s.season === 3))
    dirty = true
  }
  el('menu').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.id === 'visitTree') {
      menu(false)
      travel(treeVisit(friends.slot))
      return
    }
    const { season, weather, time, event } = b.dataset
    const key = event ? 'event' : weather ? 'weather' : time ? 'timeOfDay' : 'season'
    const value = weather === 'overcast' && s.weather === weather ? 'clear' : event || weather || time || Number(season)
    savePreference(key, value)
    if (value !== s[key]) {
      s[key] = value
      showConditions()
      friends.changeCondition(key, value)
    }
    if (event === 'new-year' && world) {
      el('visitTree').scrollIntoView({ block: 'nearest' })
      return
    }
    menu(false)
    el('season').focus({ preventScroll: true })
  }
  showConditions()
}
function setLabels(show) {
  s.labels = show
  el('labels').setAttribute('aria-pressed', String(show))
  el('labels').innerHTML = icon(show ? MapPin : MapPinOff)
  dirty = true
}
function pins() {
  const all = places.concat(
    local.map((p, i) => ({
      ...p,
      id: 'local' + i,
      icon: Camera,
      label: p.name,
      pose: [p.x, p.z],
      number: i,
    })),
  )
  el('pins').innerHTML = all
    .map(
      (p) =>
        `<button hidden id="pin-${p.id}" class="pin" aria-label="${labelOf(p)}" title="${labelOf(p)}"><span>${icon(p.icon, 16)}<b>${labelOf(p)}</b></span><i></i></button>`,
    )
    .join('')
  for (const p of all) {
    p.node = el('pin-' + p.id)
    p.node.onclick = () => (p.number == null ? visit(p) : openPhoto(p.number))
  }
  return () => {
    const onMap = s.mode === 'map'
    if (spot) {
      const [x, y] = chart.point(spot.x, spot.z)
      Object.assign(el('spawn').style, { left: x + 'px', top: y + 'px' })
    }
    if (onMap) return guide.layout(s, all, mapOrigin || friends.saved, friends.others, spot)
    if (el('pins').hidden) return
    const used = []
    const W = innerWidth,
      H = innerHeight
    for (const p of all) {
      const node = p.node
      const [x, y, depth] = world.point(p.pose[0], p.pose[1], p.high || 1)
      const personal = p.number != null
      let show =
        s.labels &&
        s.mode !== 'photo' &&
        !route &&
        !selected &&
        s.mode !== 'walk' &&
        depth < 1 &&
        depth >= 0 &&
        x > 20 &&
        x < W - 24 &&
        y > (compact() ? 166 : 143) &&
        y < H - (folded ? 74 : 134)
      if (personal && s.r > 560) show = false
      // Keep distant pins off nearby buildings when orbiting at street level.
      if (s.r < 32 || hypot(p.pose[0] - s.x, p.pose[1] - s.z) > s.r * 5.5) show = false
      const half = labelOf(p).length * 3.5 + 27
      let dot = personal || x < half + 5 || x > W - half - 5 || (x > W - 100 && y > H * 0.26 && y < H * 0.7)
      for (const [X, Y, r] of used) {
        if (Math.abs(y - Y) < 65 && Math.abs(x - X) < half + r + 8) dot = true
        if (Math.abs(y - Y) < 41 && Math.abs(x - X) < 17 + r) show = false
      }
      if (dot && !personal) show = false
      node.hidden = !show
      if (show) {
        used.push([x, y, dot ? 18 : half])
        node.classList.toggle('dot', dot)
        node.style.left = x + 'px'
        node.style.top = y + 'px'
      }
    }
  }
}
function swimHint() {
  return finePointer() ? 'WASD swim · Shift swim faster' : 'Use the stick to swim and hold Faster to speed up'
}
function syncJump() {
  const button = el('jump')
  button.textContent = s.swimming ? tr('Быстрее', 'Faster') : tr('Прыжок', 'Jump')
  button.classList.toggle('swim', !!s.swimming)
  if (!s.swimming) keys.delete('swimFast')
}
function sync() {
  syncWalkKeyboard()
  if (s.mode !== 'walk' && document.pointerLockElement === canvas) document.exitPointerLock()
  el('app').dataset.mode = s.mode
  el('app').classList.toggle('picking', !!s.picking)
  el('spawn').hidden = !spot
  document
    .querySelectorAll('[data-mode]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === s.mode))
  map.hidden = s.mode !== 'map'
  el('mapGuide').hidden = map.hidden || s.picking
  el('mapScale').hidden = map.hidden
  if (map.hidden) mapOrigin = null
  el('locate').hidden = map.hidden || !(mapOrigin || friends.saved)
  const northLabel = map.hidden ? t('Face north') : tr('Вся карта', 'Map overview')
  el('north').title = northLabel
  el('north').setAttribute('aria-label', northLabel)
  canvas.hidden = !map.hidden
  el('weather').hidden = s.mode === 'photo' || s.mode === 'map' || !world
  syncDoor()
  syncJump()
  el('jump').hidden = el('joystick').hidden = s.mode !== 'walk'
  syncNozzle()
  el('phoneButton').hidden = el('flashlight').hidden = s.mode !== 'walk'
  flashlightButton()
  el('sound').hidden = s.mode !== 'walk' || !ambience.supported
  ambience.sync()
  soundButton()
  el('controls').hidden = !!route
  el('labels').hidden = !!s.picking || s.mode === 'photo' || s.mode === 'walk' || !!selected
  el('north').hidden = s.mode === 'photo'
  el('elevation').hidden = s.mode === 'photo' || s.picking
  el('pins').hidden = !!s.picking || s.mode === 'photo' || s.mode === 'walk' || !!route
  dirty = true
}
function fly(to) {
  const from = { ...s }
  const end = pose(to)
  let delta = end.yaw - s.yaw
  end.yaw = s.yaw + atan2(sin(delta), cos(delta))
  const d = hypot(end.x - s.x, end.z - s.z)
  flight = { from, end, d, start: null, duration: reduced ? 0 : Math.min(2200, 840 + d * 0.63) }
  dirty = true
}
function leave() {
  if (phone?.isOpen() || readingRailMap()) modal.close()
  world?.tv.unload()
  s.flashlight = false
  s.binoculars = null
  el('app').classList.remove('binoculars')
  letGo()
  friends?.remember()
  look.reset()
  route = null
  s.target = null
  s.orbitFov = null
  selected = null
  flight = null
  keys.clear()
  s.picking = false
  spot = null
  player.reset()
  el('status').hidden = true
}
function reset() {
  leave()
  if (!world) {
    chart.home()
    guide.reset()
    sync()
    dock()
    return
  }
  const aerial = s.mode === 'aerial'
  s.mode = 'aerial'
  folded = false
  stripScroll = 0
  if (aerial) fly(home())
  else Object.assign(s, pose(home()))
  sync()
  dock()
}
function visit(p, { showCard = false } = {}) {
  if (!world) {
    gallery(p)
    return
  }
  if (el('strip')) stripScroll = el('strip').scrollLeft
  leave()
  selected = p
  if (s.mode === 'walk' && !showCard) {
    startWalk(p)
    return
  }
  if (s.mode !== 'aerial') Object.assign(s, pose(home()))
  s.mode = 'aerial'
  fly(p.pose)
  sync()
  detail(p)
}
function pickStart(point) {
  const where = point ? player.start(...point, 25, false, true) : null
  s.picking = true
  spot = where?.error ? null : where
  sync()
  pickError = where?.error
  startBar()
}
function startBar() {
  const message = t(pickError || 'Select a spot on the map')
  const origin = mapOrigin || friends.saved
  const distance = spot && origin ? round(hypot(origin.x - spot.x, origin.z - spot.z)) : null
  const hint = distance == null ? tr('Нажмите на карту для переноса', 'Select to move pin') :
    distance + tr(' м по прямой', ' m straight line')
  bar.className = 'walkStart glass'
  bar.innerHTML = `<div aria-live="polite"><b>${spot ? (spot.offset ? tr('Ближайшее свободное место', 'Nearby open ground') : streetName(world.roads.street(spot.x, spot.z)) || tr('Точка старта', 'Starting point')) : message}</b>
    <small>${spot ? round(H(spot.x, spot.z)) + tr(' м над ур. моря · ', ' m elevation · ') + hint : tr('Сдвиньте или приблизьте карту', 'Drag to pan or zoom in for precision')}</small></div>
    ${spot ? '<button class="pill accent" id="confirmWalk">' + icon(Footprints, 16) + t('Walk here') + '</button>' : ''}
    ${btn('cancelPick', X, 'Cancel selection', 'round')}`
  if (spot) el('confirmWalk').onclick = () => switchMode('walk')
  el('cancelPick').onclick = () => {
    leave()
    sync()
    dock()
  }
}
function lockMouse() {
  if (!finePointer() || document.pointerLockElement === canvas) return
  look.reset()
  captureMouse(canvas).catch(() => {
    if (s.mode === 'walk' && !document.pointerLockElement)
      tell('Click the scene to retry mouse capture, or drag to look around.')
  })
}
// Keep the orbit target in front of the window so zoom and rotate remain available.
function lookout([x, z, height, heading, down, fov]) {
  leave()
  // A narrow portrait screen would otherwise crop out the shop on the right.
  const narrow = clamp((0.74 - innerWidth / innerHeight) / 0.28, 0, 1)
  const yaw = (-(heading + 14 * narrow) * Math.PI) / 180,
    pitch = (down * Math.PI) / 180,
    r = 17
  const a = x - sin(yaw) * cos(pitch) * r,
    b = z - cos(yaw) * cos(pitch) * r
  Object.assign(s, {
    mode: 'aerial',
    x: a,
    z: b,
    yaw,
    pitch,
    r,
    lift: height - H(a, b) - sin(pitch) * r,
    orbitFov: fov + 6 * narrow,
  })
  folded = true
  sync()
  dock()
  dirty = true
}
function openLocation() {
  if (friends.acceptLink()) return
  if (location.hash === '#map') return switchMode('map')
  const metre = /^#route=(\d+(?:\.\d+)?)$/.exec(location.hash)
  if (world && metre) {
    beginRoute(0, false)
    route.d = Math.min(Number(metre[1]), trip.length)
    route.foot = true
    routeState()
    routeUpdate(0)
    return
  }
  if (world && location.hash.startsWith('#view=')) {
    const place = places.find((p) => p.id === location.hash.slice(6))
    if (place?.lookout) lookout(place.lookout)
    else if (place) visit(place, { showCard: true })
    return
  }
  if (!world || !location.hash.startsWith('#walk=')) return
  const values = location.hash.slice(6).split(',').map(Number)
  // The optional sixth field selects Solnishko upstairs or a tread in the stairwell.
  if (values.length < 3 || values.length > 6 || !values.every(Number.isFinite)) return
  const [lat, lon, bearing, tilt, angle, floor] = values
  const x = (lon - 29.86) * 53890, z = (61.123 - lat) * 111430
  const upper = floor === 2 && inSunShop(x, z)
  const stairs = inStairs(x, z)
  if (floor != null && floor !== 2 && !(stairs && Number.isInteger(floor) && floor >= 1 && floor <= lastStep + 1)) return
  const step = stairs ? (floor ?? 1) - 1 : 0
  const position = player.start(x, z, 25, upper, true, step)
  if (position.error) {
    tell(position.error)
    return
  }
  leave()
  s.x = position.x
  s.z = position.z
  s.yaw = (-bearing * Math.PI) / 180
  startWalk(null, false, upper, false, step)
  if (angle != null) {
    s.fov = clamp(angle, 12, 73)
    s.autoLens = false
  }
  if (tilt != null) s.pitch = clamp((tilt * Math.PI) / 180, -1.5, 1.5)
}
function travel({ x, z, yaw, pitch, upper, roof, stairStep: step, y, fov, autoLens, flashlight }, capture = false) {
  leave()
  Object.assign(s, { x, z, yaw })
  startWalk(null, capture, upper, roof, step ?? (inStairs(x, z) ? stairFromHeight(x, z, y) : 0))
  if (pitch != null) s.pitch = pitch
  if (fov && !autoLens) Object.assign(s, { fov, autoLens: false })
  if (flashlight) {
    s.flashlight = true
    flashlightButton()
  }
}
function startHost() {
  if (s.mode !== 'walk') {
    if (s.mode === 'map' && !spot) {
      const at = player.start(chart.view.x, chart.view.z, 110, false, true)
      if (at.error) {
        modal.close()
        tell(at.error)
        return false
      }
      spot = at
    }
    switchMode('walk', false)
  }
  return s.mode === 'walk'
}
function startWalk(p, capture = true, upper = false, roof = false, step = 0) {
  const at = roof ? { x: s.x, z: s.z } : player.start(...(p?.walk || [s.x, s.z]), 110, upper, true, step)
  if (at.error) {
    Object.assign(chart.view, { x: s.x, z: s.z, scale: 0.65 })
    s.mode = 'map'
    pickStart([s.x, s.z])
    return
  }
  s.x = at.x
  s.z = at.z
  s.sunUpper = sunUpper(s.x, s.z, upper)
  s.stairStep = roof ? 0 : stairStep(s.x, s.z, step)
  if (p) {
    s.yaw = atan2(s.x - p.pose[0], s.z - p.pose[1])
    if (p.id === 'station') s.yaw = (-14 * Math.PI) / 180
    if (p.id === 'beach') s.yaw = Math.PI
    if (p.id === 'lake') s.yaw = -2.65
    if (p.id === 'power') s.yaw = Math.PI
    if (p.id === 'rail') s.yaw = 2.13
    const heading = innerWidth <= innerHeight ? (p.portraitHeading ?? p.heading) : p.heading
    if (heading != null) s.yaw = (-heading * Math.PI) / 180
  }
  s.mode = 'walk'
  if (roof) player.standOnRoof()
  player.refreshWater()
  // A photo stop can open on its measured lens. Leave a wider field on
  // portrait screens and retain the normal zoom range once walking.
  s.walkLens = walkLens(innerWidth, innerHeight)
  s.autoLens = !p?.walkFov || innerWidth <= innerHeight
  s.fov = s.autoLens ? s.walkLens : p.walkFov
  s.pitch = p?.tilt ?? (p?.id === 'station' ? -0.112 : 0.018)
  s.r = 15
  s.lift = 0
  sync()
  dock()
  tell(
    s.swimming
      ? swimHint()
      : !finePointer()
        ? 'Use the stick to move and swipe to look around'
        : capture
          ? 'WASD walk · Shift run · C crouch · Space jump · Esc cursor · Q phone'
          : 'Click to look around · WASD walk · C crouch · Space jump · Q phone',
    4400,
  )
  if (capture) lockMouse()
}
function switchMode(mode, capture = true) {
  if (!world && mode !== 'map') {
    tell('3D needs WebGL 2. The map and photos are available.')
    return
  }
  if (mode === 'photo') {
    openPhoto(photo)
    return
  }
  if (mode === s.mode && !route && !selected) {
    if (mode === 'walk') lockMouse()
    return
  }
  const prev = s.mode,
    p = selected,
    hadRoute = !!route,
    chosen = spot
  if (mode === 'walk' && route) {
    const { x, z, yaw, pitch } = trip.pose(route.d, H, true)
    leave()
    Object.assign(s, { x, z, yaw })
    startWalk(null, capture)
    s.pitch = clamp(pitch, -1.5, 1.5)
    return
  }
  if (mode === 'walk' && prev === 'photo') {
    const p = local[photo]
    if (p.match) {
      const [x, z, heading] = p.match
      Object.assign(s, { x, z, yaw: s.yaw - (p.yaw || 0) - (heading * Math.PI) / 180 })
    }
    const pitch = s.pitch
    leave()
    startWalk(null, capture)
    s.pitch = clamp(pitch, -1.5, 1.5)
    return
  }
  if (mode === 'walk' && prev === 'map' && !chosen) {
    if ((mapOrigin || friends.saved) && !s.picking) {
      travel(mapOrigin || friends.saved, capture)
      return
    }
    pickStart([chart.view.x, chart.view.z])
    return
  }
  const origin = prev === 'walk' && mode === 'map' ? {
    x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch,
    upper: s.sunUpper, roof: player.onRoof, stairStep: s.stairStep,
    fov: s.binoculars?.fov ?? s.fov, autoLens: s.binoculars?.autoLens ?? s.autoLens, flashlight: s.flashlight,
  } : null
  leave()
  if (mode === 'map') {
    mapOrigin = origin
    guide.reset()
    chart.home()
    s.mode = 'map'
    if (p || prev === 'photo' || hadRoute || prev === 'walk' || s.r < 500)
      Object.assign(chart.view, { x: p ? p.pose[0] : s.x, z: p ? p.pose[1] : s.z, scale: 0.62 })
  } else if (mode === 'walk') {
    const fallback = prev === 'aerial' && s.r > 500 && !hadRoute
    if (prev === 'map') {
      s.x = chosen.x
      s.z = chosen.z
      s.yaw = world.roads.direction(s.x, s.z, s.yaw)
    }
    if (fallback && !p) {
      s.x = 1157
      s.z = -154
      s.yaw = 1.35
    }
    startWalk(p, capture)
    return
  } else {
    if (prev === 'map' && chart.view.scale > 0.32)
      Object.assign(s, {
        x: chart.view.x,
        z: chart.view.z,
        r: clamp(750 / chart.view.scale, 145, 1200),
        pitch: 0.7,
        lift: 0,
      })
    else if (prev === 'map') Object.assign(s, pose(home()))
    else if (prev !== 'aerial' || hadRoute) Object.assign(s, { r: 230, pitch: 0.46, lift: 3 })
    s.mode = mode
  }
  sync()
  dock()
}
function setTV(elapsed) {
  world.tv.power(elapsed)
  dirty = true
}
function switchTV(on) {
  setTV(on ? 0 : null)
  friends.switchTV(on)
}
function tapeFailed() {
  tell(tr('Не удалось воспроизвести видео', 'Couldn’t play this video'))
  dirty = true
}
const walkEye = () => player.surface(s.x, s.z) + eyeHeight(s)
function pickupTarget() {
  return friends && nearbyRocket(friends.drops, s, player)
}
function putInHand(item) {
  if (s.binoculars) lowerLens()
  friends.stopWave()
  snow.takeInHand(item)
  syncNozzle()
  dirty = true
}
function letGo() {
  snow?.releaseSparkler()
  spray?.release()
}
function toggleItem(id) {
  if (world.cats.petting) return
  if (id === 'finds') return nextFind()
  if (isFind(id)) return putInHand(s.finds === id ? null : id)
  if (heldItem(s) === id) return putInHand(null)
  if (isCan(id)) return holdCan(id)
  if (id === 'snowball' && !s.hasSnowball)
    return tell(tr('Зимой слепите снежок, глядя на снег', 'Look down at snow in winter to make a snowball'), 2100)
  if (id === 'rockets' && !bag.rockets && s.planted.length)
    return tell(tr('Посмотрите на ракету вблизи и нажмите X, чтобы забрать', 'Look at a planted rocket up close and press X to take it back'), 2400)
  if ((id === 'rockets' || id === 'sparklers') && !bag[id])
    return tell(tr('Бесплатный набор на втором этаже «Солнышка»', 'Free pack upstairs at Solnishko'), 2000)
  if (isCracker(id) && !bag.crackers(id))
    return tell(tr('Петарды на втором этаже «Солнышка»', 'Free firecrackers upstairs at Solnishko'), 2000)
  if (bag.stored.has(id)) bag.move(id)
  putInHand(id === 'rockets' ? 'rocket' : id === 'sparklers' ? 'sparkler' : id)
}
function holdCan(id) {
  putInHand(id)
  ambience.rattle()
  tell(tr(...cans.find(c => c.id === id).name) + (finePointer() ? tr(' · Зажмите ЛКМ · Колесо меняет толщину', ' · Hold LMB to paint · Wheel for line width')
    : tr(' · Удерживайте палец на экране', ' · Touch and hold to paint')), 3400)
}
// Swap the cap for a thinner or wider line.
function changeNozzle(by) {
  if (!s.can || modal.open || !spray.change(by)) return
  ambience.capClick()
  tell(tr(...nozzles[spray.nozzle].name), 1100)
  syncNozzle()
  dirty = true
}
function syncNozzle() {
  const button = el('nozzle')
  button.hidden = s.mode !== 'walk' || !s.can
  if (button.hidden) return
  const { nozzle } = spray
  button.dataset.size = nozzle
  button.title = tr(...nozzles[nozzle].name)
  button.setAttribute('aria-label', tr('Толщина линии: ', 'Line width: ') + button.title.toLowerCase())
  button.style.setProperty('--paint', '#' + cans.find(c => c.id === s.can).paint.toString(16).padStart(6, '0'))
}
// Berries first, then burs and dandelions, then an empty hand.
function nextFind() {
  const order = findOrder.filter(id => s[id])
  if (order.length) return putInHand(order[order.indexOf(s.finds) + 1] ?? null)
  if (s.finds) return putInHand(null)
  tell(cropAt('strawberry', s.season) ? tr('Ягоды поспели: земляника на опушках, черника под соснами, малина у лесных дорожек', 'Berries are ripe: strawberries at wood edges, blueberries under the pines, raspberries along the paths')
    : cropAt('burdock', s.season) ? tr('У дорог и сараев стоит сухой лопух с репьями', 'Dry burdock with burs stands by the lanes and sheds')
      : tr('На лужайках уже есть белые одуванчики. Ягоды и репьи поспеют летом', 'A few dandelions on the lawns are ready to blow. Berries and burs come in summer'), 3000)
}
const tasted = new Set()
const flavours = {
  berries: ['Душистая! Как в детстве', 'Sweet! Just like summers at grandma’s'],
  blueberries: ['Язык теперь фиолетовый!', 'Now your tongue is purple!'],
  raspberries: ['Сладкая! Набрать бы на варенье', 'So sweet! Pick enough and grandma will make jam'],
}
function gather() {
  const plant = wild.target(), result = wild.pick(plant)
  if (!result) return
  dirty = true
  if (result === 'full') return tell(tr('Полная горсть', 'Your hand is full'), 1300)
  const first = s.finds !== result
  if (first) putInHand(result)
  const [name, action] = {
    berries: [tr('Земляника × ', 'Strawberries × '), tr('съесть', 'to eat')],
    blueberries: [tr('Черника × ', 'Blueberries × '), tr('съесть', 'to eat')],
    raspberries: [tr('Малина × ', 'Raspberries × '), tr('съесть', 'to eat')],
    burs: [tr('Репьи × ', 'Burs × '), tr('бросить', 'to throw')],
    clocks: [tr('Одуванчики × ', 'Dandelions × '), tr('подуть', 'to blow')],
  }[result]
  const how = finePointer() ? tr(' · ЛКМ — ', ' · LMB ') : tr(' · Коснитесь, чтобы ', ' · Tap ')
  tell(name + s[result] + (first ? how + action : ''), first ? 2400 : 1300)
}
function takeOffBurs() {
  const count = wild.pullOff()
  if (!count) return
  putInHand('burs')
  tell(tr('Репьи сняты · Теперь их можно бросить', 'Burs off · Now you can throw them'), 2200)
}
function takePack(kind) {
  if (isCracker(kind)) {
    const { name, pack } = crackerKinds[kind]
    bag.takeCrackers(kind, pack)
    putInHand(kind)
    return tell(tr(...name) + ' · +' + pack, 2600)
  }
  bag.takeRockets(rocketStand.pack)
  bag.takeSparklers(rocketStand.pack)
  const rocket = kind === 'rockets'
  putInHand(rocket ? 'rocket' : 'sparkler')
  const held = rocket ? tr('Ракета в руке', 'Rocket in hand') : tr('Бенгальский огонь в руке', 'Sparkler in hand')
  tell(held + tr(' · +6 ракет и +6 огней', ' · +6 rockets & +6 sparklers'), 2600)
}
function pickUpRocket() {
  bag.takeRockets(1)
  putInHand('rocket')
  tell(tr('Ракета в руке', 'Rocket in hand'), 1500)
}
function rocketAction(action) {
  if (s.mode !== 'walk' || world.cats.petting || modal.open) return
  if (action === 'sparkler') {
    if (s.sparkler) snow.stowSparkler()
    else {
      if (!bag.sparklers) return tell(tr('Бенгальские огни на втором этаже «Солнышка»', 'Free sparklers upstairs at Solnishko'))
      if (bag.stored.has('sparklers')) return tell(tr('Верните огни в рюкзак', 'Retrieve sparklers from Storage'))
      putInHand('sparkler')
    }
    dirty = true
    return
  }
  if (action === 'collect') {
    const count = s.planted.length
    if (!count) return
    s.planted = []
    bag.takeRockets(count)
    dirty = true
    return tell(tr('Ракеты собраны · +', 'Rockets collected · +') + count, 1800)
  }
  const planted = action === 'hold' && fireworkShow.target()
  if (planted) {
    fireworkShow.take(planted)
    return pickUpRocket()
  }
  if (action !== 'launch') {
    if (!bag.rockets) return tell(action === 'hold' && s.planted.length ? farRocket() : tr('Ракеты бесплатно на втором этаже «Солнышка»', 'Free rockets upstairs at Solnishko'))
    if (bag.stored.has('rockets')) return tell(tr('Верните ракеты в рюкзак', 'Retrieve your rockets from Storage'))
  }
  if (action === 'hold') {
    if (s.rocket) s.rocket = false
    else putInHand('rocket')
    dirty = true
    return
  }
  if (action === 'drop') {
    const point = !s.swimming && !s.jump && !s.seat && !player.climbing && player.dropPoint()
    if (!point) return tell(tr('Нужно свободное место перед вами', 'Stand on clear ground with space ahead'))
    if (!friends.dropRocket(point)) return tell(tr('Сейчас положить ракету не удалось', 'Couldn’t drop a rocket right now'))
    bag.useRocket()
    tell(tr('Ракета на земле · Поднять может любой', 'Rocket dropped · Anyone can pick it up'), 1600)
  } else {
    const result = fireworkShow.launch()
    if (result === 'inside') return tell(tr('Для запуска выйдите на улицу', 'Go outside to launch a rocket'))
    if (result === 'ground') return tell(tr('Встаньте на землю', 'Stand on solid ground'))
    if (result === 'blocked') return tell(tr('Нужно свободное место перед вами', 'Find clear space ahead'))
    if (result === 'empty') return tell(tr('Ракеты бесплатно на втором этаже «Солнышка»', 'Free rockets upstairs at Solnishko'))
    if (result === 'stored') return tell(tr('Верните ракеты в рюкзак', 'Retrieve your rockets from Storage'))
    if (result === 'enough') return tell(tr(`Уже стоят ${maxPlanted} ракет · Подожгите их`, `${maxPlanted} rockets are standing · Time to light them`), 2400)
    if (result === 'closer') return tell(farRocket())
    if (!result) return
    // Keep the next one ready, so several can go up in a row.
    const more = bag.rockets > 0 && !bag.stored.has('rockets')
    putInHand(more && (s.rocket || result === 'planted') ? 'rocket' : null)
    if (result === 'lit') return tell(tr('Фитиль горит · Смотрите вверх! ↑', 'Fuse lit · Look up! ↑'), 2100)
    if (s.planted.length > 1) return tell(tr('Установлено ракет: ', 'Rockets standing: ') + s.planted.length, 1600)
    if (more) tell(tr('Отвернитесь, чтобы поставить ещё одну', 'Turn aside to plant another'), 2100)
    return
  }
  s.rocket = false
  dirty = true
}
function farRocket() {
  return tr('Посмотрите на установленную ракету вблизи', 'Look at a planted rocket up close')
}
function crackerAction() {
  const result = petards.use()
  if (result === 'inside') tell(tr('Зажигайте на улице', 'Go outside to light it'))
  if (result) dirty = true
}
function lastCracker(kind) {
  putInHand(null)
  tell(kind === 'owls' ? tr('«Филины» закончились · Ещё на втором этаже «Солнышка»', 'No Eagle Owls left · More upstairs at Solnishko')
    : tr('Петарды закончились · Ещё на втором этаже «Солнышка»', 'No firecrackers left · More upstairs at Solnishko'), 2600)
}
function interact() {
  if (s.mode !== 'walk' || world.cats.petting || modal.open) return
  const id = pickupTarget()
  if (id) return friends.pickRocket(id)
  const can = spray.target()
  if (can) {
    spray.take(can)
    return holdCan(can)
  }
  const offer = sunAction(s)
  if (sunPacks.includes(offer)) return takePack(offer)
  if (canUseTV()) {
    if (world.tv.needsTape) return chooseTape()
    return switchTV(!world.tv.on)
  }
  if (canReadMap()) return showRailMap()
  if (s.seat) {
    player.toggleSeat()
    dirty = true
    return
  }
  const power = powerAction(s)
  if (power && usePowerDoor(s)) {
    if (power === 'buzz') ambience.buzzer()
    dirty = true
    return
  }
  if (stairDoor.use(s) || apartmentDoor.use(s) || player.openWindow() || useTicketDoor(s) || grocerDoor.use(s) || shopDoors.use(s) || useSunDoor(s) || useDoor(s)) {
    dirty = true
    return
  }
  const cat = world.cats.action(s, player.surface)
  if (cat && world.cats.pet(s, player.surface)) {
    el('status').hidden = true
    ambience.purr()
    bag.petCat(cat.name)
    dirty = true
  } else if (world.ship.activate(s, walkEye)) {
    ambience.rockSignal()
    bag.discover('granite')
    dirty = true
  } else if (wild.target()) gather()
  else if (player.toggleSeat(friends.others)) {
    el('status').hidden = true
    if (!aboard(s.x, s.z) && !inTicketOffice(s.x, s.z) && !inStairs(s.x, s.z)) bag.unlock('bench')
    for (const key of ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']) keys.delete(key)
    dirty = true
  } else takeOffBurs()
}
function syncDoor() {
  const quick = el('launchRocket')
  if (quick) {
    const aimed = fireworkShow.target(), ready = bag.rockets > 0 && !bag.stored.has('rockets')
    quick.hidden = s.mode !== 'walk' || (!s.planted.length && !ready)
    const count = aimed || !ready ? 'R' : String(bag.rockets)
    if (!quick.hidden && quick.dataset.count !== count) {
      quick.dataset.count = count
      quick.title = count === 'R' ? tr('Поджечь фитиль · R', 'Light fuse · R') : tr('Установить ракету · R', 'Plant a rocket · R')
      quick.setAttribute('aria-label', quick.title)
    }
  }
  const button = el('shopDoor')
  const action = pickupTarget() ? 'pickup' : spray?.target() ? 'can' : canUseTV() ? 'tv' : canReadMap() ? 'diagram' : powerAction(s) || stairDoor.action(s) || apartmentDoor.action(s) ||
    windowAction(s) || ticketAction(s) || grocerDoor.action(s) || shopDoors.action(s) || sunAction(s) || doorAction(s)
  const cat = !action && world?.cats.action(s, player.surface)
  const secret = !action && !cat && player && world?.ship.action(s, walkEye)
  const plant = !s.seat && !action && !cat && !secret && wild?.target()
  const seat = s.seat || (!action && !cat && !secret && !plant && player?.seatAction(friends?.others))
  const burs = !action && !cat && !secret && !plant && !seat && s.mode === 'walk' && !s.binoculars && s.worn?.length
  button.hidden = (!action && !cat && !seat && !secret && !plant && !burs) || !!world?.cats.petting
  button.classList.toggle('inspect', action === 'diagram' || action === 'tv')
  button.classList.toggle('rocket', sunPacks.includes(action) || action === 'pickup' || action === 'can')
  button.classList.toggle('gather', !!plant || !!burs)
  button.classList.toggle('watching', action === 'tv' && world.tv.on)
  if (action === 'tv') button.title = tr('T · Выбрать видео на устройстве', 'T · Choose a video on this device')
  else button.removeAttribute('title')
  button.classList.toggle('pet', !!cat || !!secret)
  button.classList.toggle('switch', !!secret)
  button.classList.toggle('bench', !!seat)
  button.classList.toggle('seated', !!s.seat)
  if (plant || burs) {
    const name = burs ? tr('Снять репьи · ', 'Pull off burs · ') + burs : {
      strawberry: tr('Сорвать землянику', 'Pick a strawberry'), blueberry: tr('Собрать чернику', 'Pick blueberries'),
      raspberry: tr('Сорвать малину', 'Pick a raspberry'), dandelion: tr('Сорвать одуванчик', 'Pick a dandelion'),
      burdock: tr('Оторвать репьи', 'Pull off burs'),
    }[plant.kind]
    if (button.querySelector('span').textContent !== name)
      button.querySelector('span').innerHTML = icon({ strawberry: Cherry, raspberry: Cherry, blueberry: Grape, dandelion: Flower }[plant?.kind] ?? Leaf, 17) + name
  } else if (cat || seat || secret) {
    const name = secret ? tr('Нажать на знак', 'Press the mark') : cat ? tr('Погладить ' + cat.ru, 'Pet ' + cat.name)
      : s.seat ? s.seat.lying ? tr('Встать', 'Get up') : tr('Встать', 'Stand up')
        : seat.lying ? tr('Прилечь', 'Lie down') : tr('Сесть', 'Sit down')
    if (button.querySelector('span').textContent !== name)
      button.querySelector('span').innerHTML = icon(secret ? CircleDot : cat ? PawPrint : s.seat ? PersonStanding : seat.lying ? BedSingle : Armchair, 17) + name
  } else if (action) {
    button.querySelector('span').textContent =
      action === 'rockets' ? tr('Взять ракету', 'Take rocket') :
      action === 'sparklers' ? tr('Взять бенгальский огонь', 'Take sparkler') :
      action === 'petards' ? tr('Взять петарды «Дятел»', 'Take Woodpecker firecrackers') :
      action === 'owls' ? tr('Взять петарды «Филин»', 'Take Eagle Owl bangers') :
      action === 'pickup' ? tr('Поднять ракету', 'Pick up rocket') :
      action === 'can' ? tr('Взять баллончик', 'Take spray can') :
      action === 'tv' ? world.tv.needsTape ? tr('Вставить кассету', 'Insert tape')
        : world.tv.on ? tr('Выключить телевизор', 'Turn off TV') : tr('Включить телевизор', 'Turn on TV') :
      action === 'diagram' ? tr('Посмотреть схему', 'Read rail map') :
      action === 'buzz' ? tr('Нажать звонок', 'Buzz in') :
      action === 'raise' ? tr('Поднять прилавок', 'Lift counter hatch') :
      action === 'lower' ? tr('Опустить прилавок', 'Lower counter hatch') :
      action === 'openWindow' ? tr('Открыть окно', 'Open window') :
      action === 'closeWindow' ? tr('Закрыть окно', 'Close window') :
      action === 'open' ? tr('Открыть дверь', 'Open door') : tr('Закрыть дверь', 'Close door')
  }
  return cat
}
function updateWalkInfo() {
  const lat = (61.123 - s.z / 111430).toFixed(6),
    lon = (29.86 + s.x / 53890).toFixed(6)
  el('geo').textContent = lat + tr('° С, ', '° N, ') + lon + tr('° В', '° E')
  const address = world.roads.street(s.x, s.z)
  const car = aboard(s.x, s.z)
  const atStadium = onStadium(s.x, s.z, 5)
  const atPond = s.x > 1955 && s.x < 2110 && s.z > 91 && s.z < 291
  const name = el('address')
  if (s.swimming) name.textContent = tr('Плавание', 'Swimming')
  else if (s.wading) name.textContent = tr('Мелководье', 'Wading')
  else if (s.onIce) name.textContent = tr('На льду', 'On the ice')
  else if (inStairs(s.x, s.z) && !player.onRoof) {
    const floor = Math.floor((s.stairStep + 16) / 16)
    name.textContent = tr('Новостроек, 4 · ' + floor + ' этаж', '4 Novostroyek · Floor ' + floor)
  } else if (inTicketOffice(s.x, s.z)) name.textContent = tr('Билетная касса', 'Ticket office')
  else if (inGrocer(s.x, s.z) && !player.onRoof) name.textContent = tr('Продукты у станции', 'Station grocery')
  else if (shopAt(s.x, s.z) && !player.onRoof) name.textContent = tr(...shopAt(s.x, s.z).title)
  else if (inSunShop(s.x, s.z)) {
    name.textContent = s.sunUpper
      ? tr('Солнышко · 2 этаж', 'Solnishko · Upstairs')
      : tr('Солнышко · 1 этаж', 'Solnishko · Ground floor')
  } else if (inShop(s.x, s.z)) name.textContent = tr('Пятёрочка', 'Pyaterochka')
  else if (car) name.textContent = tr('Электричка · Вагон ', 'Train · Car ') + car.number
  else if (atPond) name.textContent = tr('Лесной пруд', 'Forest pond')
  else if (atStadium) name.textContent = tr('Школьный стадион', 'School stadium')
  else if (s.x > 1289 && s.x < 1307 && s.z > -93 && s.z < -80)
    name.textContent = tr('Рынок на Юбилейной', 'Yubileynaya market')
  else if (Math.hypot(s.x + 56.7, s.z + 118.1) < 10.6) name.textContent = streetName('Кузнечное, КНИ')
  else name.textContent = streetName(address) || t('Kuznechnoe')
  const link = el('compare')
  const bearing = round(((((-s.yaw * 180) / Math.PI) % 360) + 360) % 360)
  const ref = streetPhotos.find(
    ([x, z, b]) => Math.hypot(x - s.x, z - s.z) < 8 && Math.cos(((b - bearing) * Math.PI) / 180) > 0.866,
  )
  // The nearest panorama can be on a different street at the rink and upper bend.
  const overhead =
    atStadium ||
    atPond ||
    (s.x > 1330 && s.x < 1455 && s.z > 23 && s.z < 204) ||
    (s.x > 1222 && s.x <= 1330 && s.z > 159 && s.z < 366) ||
    Math.hypot(s.x - 104.8, s.z + 74) < 37 ||
    (s.x > 665 && s.x < 930 && s.z > -104 && s.z < 51) ||
    address === 'Центральная улица' ||
    (s.x > -381 && s.x < -192 && s.z > -570 && s.z < -242) ||
    (s.x >= -192 && s.x < -18 && s.z < -89 && s.z > -292) ||
    (s.z < -308 && s.z > -493 && Math.abs(s.x - 0.74 * s.z - 173) < 26)
  link.firstChild.nodeValue = t(ref ? 'Photo · 2020' : overhead ? 'Satellite map' : 'Street View') + ' '
  link.href = ref
    ? 'https://xn--d1aqfbaa1ao.xn--p1ai/photo/' + ref[3] + '/'
    : overhead
      ? satellite(lat + ',' + lon)
      : street(lat + ',' + lon, bearing, s.pitch, pondPanorama(s.x, s.z))
}
function dock() {
  if (s.mode === 'walk') {
    bar.className = 'walkInfo glass'
    bar.innerHTML =
      '<div><b id="address"></b><small id="geo"></small></div><a class="pill" target="_blank" rel="noopener" id="compare">' +
      t('Street View') +
      ' ' +
      icon(ExternalLink, 14) +
      '</a>' +
      btn('copySpot', Link, location.protocol === 'file:' ? 'Copy coordinates' : 'Copy walk link', 'round')
    updateWalkInfo()
    el('copySpot').onclick = async () => {
      const precision = inStairs(s.x, s.z) ? 8 : 6
      const values = [
        (61.123 - s.z / 111430).toFixed(precision),
        (29.86 + s.x / 53890).toFixed(precision),
        round(((((-s.yaw * 180) / Math.PI) % 360) + 360) % 360),
      ]
      const offline = location.protocol === 'file:'
      const here = new URL(location.href)
      shareConditions(here.searchParams, s)
      const link = offline
        ? values.slice(0, 2).join(', ')
        : here.href.split('#')[0] +
          '#walk=' +
          [...values, ((s.pitch * 180) / Math.PI).toFixed(2), s.fov.toFixed(2), ...(s.stairStep ? [s.stairStep + 1] : s.sunUpper ? [2] : [])].join(',')
      try {
        await navigator.clipboard.writeText(link)
        tell(offline ? 'Coordinates copied' : 'Walk link copied')
      } catch {
        el('geo').textContent = values.slice(0, 2).join(', ')
        tell('Select the coordinates below to copy them.')
      }
    }
    return
  }
  const onMap = s.mode === 'map'
  const collapsed = onMap ? mapFolded : folded
  bar.className = 'places' + (collapsed ? ' folded' : '')
  bar.innerHTML = `<div class="dockHead"><button class="pill glass" id="collapse">${icon(Images, 17)} ${t('Places')} ${icon(collapsed ? ChevronUp : ChevronDown, 14)}</button>
    ${onMap && world ? '<button id="pick" class="pill accent">' + icon(Footprints, 17) + tr('Выбрать старт', 'Pick walk start') + '</button>' : world ? '<button id="route" class="pill accent">' + icon(Route, 18) + t('Okunovka route') + '</button>' : ''}
    ${onMap ? (world ? '<button id="mapRoute" class="pill glass">' + t('Okunovka route') + ' · ' +
      (trip.length / 1000).toLocaleString(english ? 'en' : 'ru', { maximumFractionDigits: 1 }) + tr(' км', ' km') + '</button>' : '') :
      '<span class="instruction">' + icon(Orbit, 15) + tr(' Тяните для поворота <em></em> Колесо для масштаба', ' Drag to rotate <em></em> Scroll to zoom') + '</span>'}</div>
    ${
      collapsed
        ? ''
        : `<div class="rail">${btn('back', ChevronLeft, 'Previous places')}<div id="strip">` +
          places
            .map(
              (p) =>
                `<button class="tile" data-place="${p.id}" aria-label="${tr('Открыть', 'Visit')} ${nameOf(p)}"><img loading="lazy" decoding="async" alt="" src="${previewURL(p.photos[0])}"><b>${labelOf(p)}</b></button>`,
            )
            .join('') +
          '</div>' +
          btn('more', ChevronRight, 'More places') +
          '</div>'
    }`
  el('collapse').onclick = () => {
    if (el('strip')) stripScroll = el('strip').scrollLeft
    if (onMap) mapFolded = !mapFolded
    else folded = !folded
    dock()
    dirty = true
  }
  if (el('pick')) el('pick').onclick = () => pickStart()
  if (el('route')) el('route').onclick = () => beginRoute()
  if (el('mapRoute')) el('mapRoute').onclick = () => beginRoute()
  if (!collapsed) {
    const strip = el('strip')
    strip.onclick = (e) => {
      const b = e.target.closest('.tile')
      if (b) visit(places.find((p) => p.id === b.dataset.place))
    }
    strip.onwheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        strip.scrollLeft += e.deltaY
      }
    }
    strip.onscroll = () => {
      if (!strip.isConnected) return
      el('back').hidden = strip.scrollLeft < 7
      el('more').hidden = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 7
    }
    strip.scrollLeft = stripScroll
    strip.onscroll()
    const shift = (d) =>
      strip.scrollBy({ left: d * strip.clientWidth * 0.73, behavior: reduced ? 'instant' : 'smooth' })
    el('back').onclick = () => shift(-1)
    el('more').onclick = () => shift(1)
  }
}
function detail(p) {
  const nearby = p.nearby && places.find((place) => place.id === p.nearby)
  const ref = refs[p.id]?.[0]
  bar.className = 'detail glass'
  bar.innerHTML = `<button id="photo" aria-label="${tr('Увеличить фото', 'Enlarge photo')} · ${nameOf(p)}">
    <img src="${photoURL(p.photos[0])}" alt="${nameOf(p)}">${icon(Scan, 17)}</button>
    <section><h2>${tr(p.shortRu, p.name)}</h2><small lang="ru">${!english && p.shortRu === p.ru ? (p.id === 'sunshop' ? 'Магазин' : 'Кузнечное') : p.ru}</small><p>${tr(p.aboutRu, p.about)}</p>
    <div class="actions">
    <button id="walkHere" class="accent pill">${icon(Footprints, 16)}${t('Walk here')}</button>
    ${p.id === 'station' ? `<button class="pill" id="railMapButton">${icon(TrainFront, 16)}${tr('Схема электрички', 'Rail map')}</button>` : ''}
    ${p.otherWalk ? '<button id="otherWalk" class="pill">' + icon(Camera, 16) + tr(p.otherWalk.ru, p.otherWalk.en) + '</button>' : ''}
    ${ref ? `<a class="pill" href="${street(...ref)}" target="_blank" rel="noopener">${t('Street View')} ${icon(ExternalLink, 14)}</a>` : ''}
    ${p.lookout ? '<button class="pill" id="lookout">' + icon(Camera, 16) + tr('Вид из окна', 'Window view') + '</button>' : ''}
    ${p.stop ? '<button class="pill" id="join">' + icon(Route, 15) + tr('Маршрут', 'Route') + '</button>' : ''}
    ${nearby ? '<button id="nearby" class="pill">' + icon(nearby.icon, 16) + labelOf(nearby) + '</button>' : ''}
    <button id="all" class="pill">${icon(Images, 16)} ${t('Places')}</button>
    </div></section>${btn('close', X, 'Close place', 'round')}`
  el('photo').onclick = () => gallery(p)
  el('walkHere').onclick = () => switchMode('walk')
  if (p.id === 'station') el('railMapButton').onclick = showRailMap
  if (p.otherWalk) el('otherWalk').onclick = () => {
    leave()
    startWalk({ id: p.id, pose: p.pose, ...p.otherWalk })
  }
  el('close').onclick = () => {
    selected = null
    sync()
    dock()
  }
  if (nearby) el('nearby').onclick = () => visit(nearby)
  if (p.lookout) el('lookout').onclick = () => lookout(p.lookout)
  el('all').onclick = reset
  if (el('join'))
    el('join').onclick = () => beginRoute(trip.stops.find(({ label }) => label === p.stop).d, false)
}
async function openPhoto(i) {
  leave()
  photo = (i + local.length) % local.length
  const p = local[photo]
  compareModel = false
  s.mode = 'photo'
  s.x = p.x
  s.z = p.z
  s.yaw = p.yaw || 0
  s.pitch = 0
  fov = 72
  sync()
  photoBar()
  viewer ??= sphereViewer(world.renderer)
  tell('Loading panorama…', 20000)
  try {
    await viewer.load(asset(p.src))
    if (local[photo] !== p || s.mode !== 'photo') return
    el('status').hidden = true
    dirty = true
  } catch {
    if (local[photo] === p && s.mode === 'photo') tell('This local panorama could not be opened.')
  }
}
function photoBar() {
  const p = local[photo]
  bar.className = 'pano glass'
  bar.innerHTML =
    btn('prev360', ChevronLeft, 'Previous panorama') +
    `<div><b>${nameOf(p)}</b><small></small></div>` +
    btn('next360', ChevronRight, 'Next panorama') +
    btn('exit360', X, 'Leave panorama', 'round') +
    `<button class="pill glass" id="toggleModel" title="${tr('Сравнить панораму с моделью (C)', 'Switch between the panorama and approximate 3D view (C)')}"></button>`
  const toggle = el('toggleModel')
  toggle.onclick = () => {
    compareModel = !compareModel
    renderCompare()
  }
  function renderCompare() {
    toggle.setAttribute('aria-pressed', String(compareModel))
    toggle.innerHTML = compareModel
      ? icon(Camera, 16) + tr(' К панораме', ' Show 360°')
      : icon(Box, 16) + tr(' К модели', ' Show 3D')
    bar.querySelector('small').textContent = compareModel
      ? tr('Модель · ', 'Approximate view · ') + (photo + 1) + ' / ' + local.length
      : tr(p.dateRu || p.date, p.date) +
        ' · ' +
        (photo + 1) +
        ' / ' +
        local.length +
        tr(' · Локально', ' · Local only')
    dirty = true
  }
  renderCompare()
  el('prev360').onclick = () => openPhoto(photo - 1)
  el('next360').onclick = () => openPhoto(photo + 1)
  el('exit360').onclick = () => switchMode('aerial')
}

function beginRoute(d = 0, play = !reduced) {
  leave()
  route = { d, playing: play, foot: false, speed: 1 }
  s.mode = 'aerial'
  sync()
  routeBar()
}
function routeBar() {
  const profile = Array.from({ length: 241 }, (_, i) => H(...trip.at((trip.length * i) / 240)))
  let low = Math.floor(Math.min(...profile)),
    hi = Math.ceil(Math.max(...profile))
  let points = profile.map((v, i) => i * 2 + ',' + round(38 - ((v - low) / (hi - low)) * 34)).join(' ')
  bar.className = 'journey glass'
  bar.innerHTML = `<div class="routeTop"><h2>${icon(Route)} ${t('Okunovka route')}</h2><span id="distance"></span>
      <button class="pill" id="perspective"></button>
      ${btn('end', X, 'Exit route', 'round')}</div>
    <div class="stops">${trip.stops.map(({ label }, i) => '<button data-stop="' + i + '">' + t(label) + '</button>').join('')}</div>
    <div class="player">
      <button class="round accent" id="play"></button><button id="speed">${route.speed}×</button>
      <div id="profile">
        <svg preserveAspectRatio="none" viewBox="0 0 480 41"><polygon points="0,41 ${points} 480,41" fill="#a0c8b9" opacity=".46"/><polyline points="${points}" fill="none" stroke="#e0eee6" stroke-width="1.3"/></svg>
        <div id="position"></div>
        <input type="range" title="${tr('Профиль высот', 'Elevation profile')}, ${low}–${hi} ${tr('м', 'metres')}" aria-label="${tr('Расстояние от начала маршрута', 'Distance along the beach route')}" min="0" step="1" max="${round(trip.length)}"></div>
      <div id="altitude"></div></div>`
  el('end').onclick = reset
  el('play').onclick = () => {
    if (route.d >= trip.length - 1) route.d = 0
    route.playing = !route.playing
    routeState()
  }
  el('speed').onclick = () => {
    route.speed = route.speed === 4 ? 0.5 : route.speed * 2
    el('speed').textContent = route.speed + '×'
  }
  el('perspective').onclick = () => {
    route.foot = !route.foot
    routeState()
  }
  $('#profile input').oninput = (e) => {
    route.playing = false
    route.d = Math.min(+e.target.value, trip.length)
    routeState()
  }
  $('.stops').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    route.playing = false
    route.d = trip.stops[b.dataset.stop].d
    routeState()
  }
  routeState()
}
function routeState() {
  el('play').innerHTML = icon(route.playing ? Pause : route.d >= trip.length - 1 ? RotateCcw : Play)
  el('play').setAttribute('aria-label', t(route.playing ? 'Pause route' : 'Play route'))
  el('perspective').innerHTML = route.foot
    ? icon(Move3d, 16) + tr('С высоты', 'Aerial view')
    : icon(Footprints, 16) + tr('Пешком', 'Ground view')
  dirty = true
}
function routeUpdate(dt) {
  const r = route
  if (r.playing) {
    r.d = Math.min(trip.length, r.d + dt * r.speed * (r.foot ? 5 : 23))
    if (r.d >= trip.length) {
      r.playing = false
      routeState()
    }
  }
  Object.assign(s, trip.pose(r.d, H, r.foot))
  el('distance').textContent =
    (r.d / 1000).toFixed(2) + ' / ' + (trip.length / 1000).toFixed(2) + tr(' км', ' km')
  $('#profile input').value = r.d
  el('position').style.left = (r.d / trip.length) * 100 + '%'
  el('altitude').innerHTML = icon(Mountain, 16) + round(H(s.x, s.z)) + tr(' м', ' m')
  const stop = trip.stops.findLastIndex(({ d }) => d <= r.d + 0.5)
  $('.stops')
    .querySelectorAll('button')
    .forEach((b, i) => b.setAttribute('aria-pressed', i === stop))
}
function zoom(factor, x, y) {
  if (route) return
  flight = null
  if (s.mode === 'map') chart.zoom(factor, x, y)
  else if (s.mode === 'photo') fov = clamp(fov / factor, 32, 95)
  else if (s.mode === 'walk') {
    s.autoLens = false
    s.fov = clamp(s.fov / factor, 12, 73)
  } else s.r = clamp(s.r / factor, 12, 1940)
  dirty = true
}
function move(right, back) {
  if (s.mode === 'map') {
    chart.view.x += right / chart.view.scale
    chart.view.z += back / chart.view.scale
  } else {
    let X = s.x + cos(s.yaw) * right + sin(s.yaw) * back,
      Z = s.z - sin(s.yaw) * right + cos(s.yaw) * back
    s.x = clamp(X, bounds.west, bounds.east)
    s.z = clamp(Z, bounds.north, bounds.south)
  }
  flight = null
  dirty = true
}
function lowerLens() {
  s.autoLens = s.binoculars.autoLens
  s.fov = s.autoLens ? s.walkLens : s.binoculars.fov
  s.binoculars = null
  el('app').classList.remove('binoculars')
}
function useLens(keepHeld = false) {
  if (s.mode !== 'walk' || bag.stored.has('lens')) return
  if (s.binoculars) {
    lowerLens()
    if (!keepHeld) s.lens = false
  } else {
    putInHand('lens')
    s.binoculars = { fov: s.fov, autoLens: s.autoLens }
    s.autoLens = false
    s.fov = Math.max(12, s.fov / 3)
    el('app').classList.add('binoculars')
    tell(finePointer() ? tr('ЛКМ — опустить · B — убрать', 'LMB to lower · B to put away')
      : tr('Коснитесь, чтобы опустить бинокль', 'Tap to lower binoculars'))
  }
  dirty = true
}

function primaryAction() {
  if (s.mode !== 'walk' || modal.open || world.cats.petting) return
  if (s.lens) return useLens(true)
  if (s.can) {
    if (spray.press()) dirty = true
    return
  }
  if (s.cracker) return crackerAction()
  if (s.finds) {
    if (wild.use()) dirty = true
    return
  }
  if (s.sparkler) {
    if (snow.lightSparkler(bag)) dirty = true
    return
  }
  if (s.rocket || (!s.snowball && fireworkShow.target())) return rocketAction('launch')
  if (s.season !== 3) return
  const action = snow.use()
  if (!action) return
  if (action === 'throw') friends.throwSnowball()
  dirty = true
}

function itemHint(cat) {
  const aim = el('aim')
  let hint, ring = 0
  if (s.mode === 'walk' && !cat && !world.cats.petting && !modal.open && !s.wave && !s.binoculars) {
    const control = finePointer() ? tr('ЛКМ', 'LMB') : tr('Коснитесь', 'Tap')
    if (s.lens) hint = control + tr(' · Смотреть в бинокль', ' · Look through binoculars')
    else if (s.can) {
      const hit = spray.aim()
      // The ring is as wide as the line would be on that surface.
      if (hit?.holds) ring = Math.max(4, spray.spread(hit) * innerHeight / 2 / Math.tan(s.fov * Math.PI / 360))
      if (!s.spraying && hit?.holds) hint = (finePointer() ? tr('Зажмите ЛКМ', 'Hold LMB') : tr('Удерживайте', 'Hold')) + tr(' · Рисовать', ' · Paint')
      else if (s.spraying && !hit) hint = tr('Подойдите ближе', 'Step closer')
    }
    else if (s.cracker) {
      const kind = crackerKinds[s.cracker]
      // Nag a little once it has been held for a while.
      if (s.crackerLit) hint = control + (kind.fuse - s.crackerLit > kind.hold * .55 ? tr(' · Бросайте скорее!', ' · Throw it now!') : tr(' · Бросить', ' · Throw'))
      else if (indoors(s.x, s.z) && !player.onRoof) hint = tr('Зажигать на улице', 'Use outside')
      else if (bag.crackers(s.cracker)) hint = control + (s.cracker === 'owls' ? tr(' · Поджечь фитиль', ' · Light fuse') : tr(' · Чиркнуть о коробок', ' · Strike on the box'))
    }
    else if (s.finds) hint = control + (s.finds === 'blueberries' ? tr(' · Съесть чернику', ' · Eat blueberries') : mouthful[s.finds] ? tr(' · Съесть ягоду', ' · Eat a berry') : s.finds === 'burs' ? tr(' · Бросить репей', ' · Throw a bur') : tr(' · Подуть', ' · Blow'))
    else if (s.sparkler) {
      if (!s.sparkTime) hint = control + tr(' · Зажечь огонь', ' · Light sparkler')
      else if (!s.reaching) hint = (finePointer() ? tr('Зажмите ЛКМ', 'Hold LMB') : tr('Удерживайте', 'Hold')) +
        (friends.sparkTarget ? tr(' · Зажечь огонь друга', ' · Light friend’s sparkler')
          : s.season === 3 ? tr(' · Рисовать на снегу', ' · Draw on snow') : tr(' · Вытянуть руку', ' · Hold out'))
    } else if (!s.snowball && fireworkShow.target()) {
      hint = control + tr(' · Поджечь фитиль', ' · Light fuse')
    } else if (s.rocket) hint = indoors(s.x, s.z) ? tr('Запуск на улице', 'Use outside') : control + tr(' · Установить ракету', ' · Plant rocket')
    else if (s.season === 3) {
      const action = snow.action()
      if (action) hint = control + ' · ' + (action === 'scoop' ? tr('Слепить снежок', 'Make snowball') : tr('Бросить', 'Throw'))
    }
  }
  if (!hint) {
    if (aim.dataset.snow) delete aim.dataset.snow
  } else if (aim.dataset.snow !== hint) aim.dataset.snow = hint
  aim.classList.toggle('ring', !!ring)
  if (ring) aim.style.setProperty('--ring', ring.toFixed(1) + 'px')
}

function navigate() {
  const fingers = new Map()
  let pan = false,
    joy = [0, 0]
  let sparkPointer
  function release() {
    sparkPointer = undefined
    letGo()
    look.reset()
    keys.clear()
    joy = [0, 0]
    player.stop()
    el('joystick').firstChild.style.transform = ''
    fingers.clear()
    dirty = true
  }
  function showPanel(html, kind) {
    release()
    el('menu').hidden = true
    el('season').setAttribute('aria-expanded', 'false')
    dialog(html, kind)
  }
  phone = makePhone({ modal, bag, s, icon, useLens, toggleItem, rocketAction, aimedRocket: () => fireworkShow.target(), quarry, dialog: showPanel, catLocations: world?.cats.locations })
  let resumeLook = false
  function freeCursor() {
    resumeLook = document.pointerLockElement === canvas
    if (resumeLook) document.exitPointerLock()
  }
  // A local tape replaces the channel on this device for this session only.
  chooseTape = () => {
    release()
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'video/mp4,video/webm'
    input.onchange = () => {
      const file = input.files[0]
      if (!file || !canUseTV()) return
      world.tv.insert(file)
      if (!world.tv.on) switchTV(true)
      world.tv.update(s, !ambience.enabled, tapeFailed)
      dirty = true
    }
    input.click()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) world?.tv.unload()
    else dirty = true
  })
  showRailMap = () => {
    freeCursor()
    const title = tr('Схема электрички', 'Commuter rail map')
    showPanel(`<div class="railHeading">${icon(TrainFront, 21)}${title}
      <button id="railZoom" class="round"></button></div>
      <div class="railPaper" tabindex="0"><canvas role="img"></canvas></div>`, 'railMap')
    modal.setAttribute('aria-label', title)
    const paper = modal.querySelector('.railPaper'), zoom = el('railZoom')
    readDiagram(paper.firstChild, english)
    function size(large, x = 0, y = 0) {
      paper.classList.toggle('enlarged', large)
      paper.scrollTo(x * paper.scrollWidth - paper.clientWidth / 2, y * paper.scrollHeight - paper.clientHeight / 2)
      zoom.innerHTML = icon(large ? Minus : Plus)
      zoom.title = large ? tr('Уменьшить', 'Zoom out') : tr('Увеличить', 'Zoom in')
      zoom.setAttribute('aria-label', zoom.title)
      zoom.onclick = () => size(!large)
    }
    paper.firstChild.onclick = (e) => {
      size(!paper.classList.contains('enlarged'), e.offsetX / e.target.clientWidth, e.offsetY / e.target.clientHeight)
    }
    size(false)
    paper.focus({ preventScroll: true })
  }
  modal.addEventListener('close', () => {
    syncWalkKeyboard()
    const resume = phone.close() || resumeLook
    resumeLook = false
    if (resume && s.mode === 'walk' && !modal.open) lockMouse()
  })
  document.addEventListener('pointerlockchange', () => {
    syncWalkKeyboard()
    const locked = document.pointerLockElement === canvas
    el('app').classList.toggle('locked', locked)
    if (locked) {
      fingers.clear()
      document.activeElement?.blur()
      if (s.mode !== 'walk' || modal.open) document.exitPointerLock()
      else if (el('status').textContent.startsWith(tr('Щёлкните для обзора', 'Click to look around')))
        el('status').hidden = true
    } else {
      release()
      if (s.mode === 'walk' && !modal.open) {
        document.body.classList.remove('clean')
        tell('Click the scene to look around · M for map')
      }
    }
  })
  document.addEventListener(window.PointerEvent ? 'pointermove' : 'mousemove', (e) => {
    if (!modal.open && document.pointerLockElement === canvas && s.mode === 'walk' && look.move(e)) dirty = true
  })
  const separation = () => {
    let [a, b] = fingers.values()
    return hypot(a.x - b.x, a.y - b.y)
  }
  function endSpark(e) {
    if (sparkPointer !== e.pointerId) return
    sparkPointer = undefined
    letGo()
  }
  window.addEventListener('pointerup', endSpark, true)
  window.addEventListener('pointercancel', endSpark, true)
  // One notch of a wheel, or the same distance on a trackpad, is one cap.
  let turned = 0, turnedAt = 0
  function turnCap(e) {
    if (e.timeStamp - turnedAt > 260) turned = 0
    turnedAt = e.timeStamp
    turned += e.deltaMode ? e.deltaY * 33 : e.deltaY
    if (Math.abs(turned) < 60) return
    changeNozzle(turned < 0 ? 1 : -1)
    turned = 0
  }
  el('nozzle').onclick = () => changeNozzle()
  for (const layer of [canvas, map]) {
    layer.oncontextmenu = (e) => e.preventDefault()
    layer.onpointerdown = (e) => {
      if (route) return
      flight = null
      const mouse = e.pointerType === 'mouse' && finePointer()
      const spark = layer === canvas && s.mode === 'walk' && (s.sparkler || s.can) && e.button === 0
      if (spark) {
        sparkPointer = e.pointerId
        primaryAction()
      }
      if (s.mode === 'walk' && mouse && e.button === 0) {
        if (!spark) primaryAction()
        if (document.pointerLockElement === canvas) return
        lockMouse()
      } else layer.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, {
        spark,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        pin: layer === map && e.target.closest('.pin'),
        tap: e.button === 0 && !e.shiftKey,
      })
      if (fingers.size > 1) for (const f of fingers.values()) f.tap = false
      pan = e.button !== 0 || e.shiftKey
    }
    layer.onpointermove = (e) => {
      const f = fingers.get(e.pointerId)
      if (!f || route || document.pointerLockElement === canvas) return
      if (hypot(e.clientX - f.startX, e.clientY - f.startY) > 5) f.tap = false
      if (s.mode === 'map' && f.tap) return
      const dx = e.clientX - f.x,
        dy = e.clientY - f.y
      const two = fingers.size === 2,
        before = two ? separation() : 0
      f.x = e.clientX
      f.y = e.clientY
      if (two && before && s.mode === 'map') {
        // Only one pointer moved. Zoom at the previous midpoint, then follow its shift.
        const [a, b] = fingers.values()
        zoom(separation() / before, (a.x + b.x - dx) / 2, (a.y + b.y - dy) / 2)
        move(-dx / 2, -dy / 2)
        return
      }
      if (two && before) zoom(separation() / before)
      if (s.mode === 'map') move(-dx, -dy)
      else if (s.mode === 'aerial' && (pan || two)) {
        const k = (s.r * (two ? 0.45 : 0.91)) / innerHeight
        move(-dx * k, (-dy * k) / Math.max(0.28, sin(s.pitch)))
      } else if (!two) {
        const orbit = s.mode === 'aerial'
        const k = s.mode === 'photo' ? fov * 0.000052 : 0.0048
        s.yaw += (orbit ? -dx : dx) * k
        s.pitch = clamp(s.pitch + (orbit ? dy : -dy) * k, orbit ? 0.09 : -1.33, orbit ? 1.38 : 1.18)
      }
      dirty = true
    }
    layer.onlostpointercapture = layer.onpointercancel = (e) => fingers.delete(e.pointerId)
    layer.onpointerup = (e) => {
      const f = fingers.get(e.pointerId)
      fingers.delete(e.pointerId)
      if (!f?.tap || hypot(e.clientX - f.startX, e.clientY - f.startY) > 5) return
      if (layer === canvas && !f.spark && (e.pointerType !== 'mouse' || !finePointer())) primaryAction()
      if (layer === map) {
        if (f.pin) f.pin.click()
        else if (world) pickStart(chart.unproject(e.clientX, e.clientY))
      }
    }
    layer.onwheel = (e) => {
      e.preventDefault()
      if (layer === canvas && s.mode === 'walk' && s.can) return turnCap(e)
      zoom(Math.exp(-clamp(e.deltaY, -150, 150) * 0.00195), e.clientX, e.clientY)
    }
    layer.ondblclick = (e) => {
      if (route || s.mode !== 'aerial') return
      const p = world.groundAt(e.clientX, e.clientY)
      if (p) fly([...p, s.yaw, s.pitch, Math.max(22, s.r * 0.52), 0])
    }
  }
  // Capture map gestures on the canvas even when a finger starts on a moving label.
  const pins = el('pins')
  pins.onpointerdown = e => {
    if (s.mode === 'map' && e.target.closest('.pin')) map.onpointerdown(e)
  }
  pins.onwheel = e => {
    if (s.mode === 'map') map.onwheel(e)
  }
  const stick = el('joystick')
  function joystick(e) {
    const b = stick.getBoundingClientRect()
    let x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      k = Math.max(31, hypot(x, y))
    joy = [x / k, y / k]
    stick.firstChild.style.transform = 'translate(' + joy[0] * 31 + 'px,' + joy[1] * 31 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    joystick(e)
  }
  stick.onpointermove = (e) => {
    if (!modal.open && stick.hasPointerCapture(e.pointerId)) joystick(e)
  }
  stick.onlostpointercapture = () => {
    joy = [0, 0]
    stick.firstChild.style.transform = ''
  }
  const crouch = el('duoCrouch')
  crouch.onpointerdown = (e) => {
    e.preventDefault()
    crouch.setPointerCapture(e.pointerId)
    keys.add('touchCrouch')
  }
  crouch.onlostpointercapture = () => keys.delete('touchCrouch')
  function jumpOrStand() {
    if (s.seat) interact()
    else player.jump()
  }
  el('jump').onpointerdown = (e) => {
    e.preventDefault()
    if (s.swimming) {
      e.currentTarget.setPointerCapture(e.pointerId)
      keys.add('swimFast')
    } else jumpOrStand()
  }
  el('jump').onlostpointercapture = () => keys.delete('swimFast')
  el('jump').onclick = (e) => {
    if (!e.detail) jumpOrStand()
  }
  el('shopDoor').onclick = interact
  el('shopDoor').oncontextmenu = e => {
    if (!canUseTV()) return
    e.preventDefault()
    chooseTape()
  }
  // Preserve the physical controls when the keyboard is set to Cyrillic.
  const movement = ['arrowup', 'arrowdown', 'arrowright', 'arrowleft', 'w', 's', 'a', 'd', 'shift', 'j', 'l']
  const keyName = (e) => {
    if (e.key === 'Control') return e.code === 'ControlRight' ? 'ctrlRight' : 'ctrlLeft'
    return /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()
  }
  window.onkeydown = (e) => {
    if (e.altKey || e.metaKey) return
    const k = keyName(e)
    if (k === 'q' && !e.ctrlKey && (!modal.open || phone.isOpen()) && e.target.tagName !== 'INPUT') {
      e.preventDefault()
      if (!e.repeat) {
        if (phone.isOpen()) modal.close()
        else phone.open()
      }
      return
    }
    if (k === 'e' && !e.ctrlKey && readingRailMap()) {
      e.preventDefault()
      if (!e.repeat) modal.close()
      return
    }
    if (modal.open) return
    const digit = s.mode === 'walk' && !route && slotKey(e)
    if (digit) {
      e.preventDefault()
      if (e.repeat) return
      const id = bag.itemAt(digit)
      if (!id) return tell(digit + tr(' · Пусто · Q — инвентарь', ' · Empty slot · Q for Inventory'), 1400)
      toggleItem(id)
      return
    }
    if (s.mode === 'walk' && !e.ctrlKey && e.target.tagName !== 'INPUT' && ['x', 'z', 'r', 'y'].includes(k)) {
      if (e.repeat) return
      if (k === 'r' && s.can) changeNozzle()
      else rocketAction({ r: 'launch', x: 'hold', z: 'drop', y: 'sparkler' }[k])
      return
    }
    if (k === 't' && !e.ctrlKey && canUseTV()) {
      e.preventDefault()
      if (!e.repeat) chooseTape()
      return
    }
    if (k === 'b' && !e.ctrlKey && s.mode === 'walk') {
      if (!e.repeat) useLens()
      return
    }
    if (s.mode === 'walk' && (k === 'ctrlLeft' || k === 'ctrlRight' || (k === 'c' && !e.ctrlKey))) {
      if (e.target.tagName === 'INPUT' || e.repeat) return
      if (k !== 'c' && !ctrlHeld() && !wasdLocked)
        tell('Hold C to crouch with WASD. Ctrl+W can close this tab.')
      keys.add(k)
      return
    }
    // Only claim walking controls while crouching. Leave other browser shortcuts alone.
    if (e.ctrlKey && !(s.mode === 'walk' && ctrlHeld() && (movement.includes(k) || k === ' ' || k === 'e'))) return
    if (k === ' ' && e.target.closest?.('#menu')) return
    if (k === 'escape') {
      if (!el('menu').hidden) {
        el('season').click()
        el('season').focus({ preventScroll: true })
        return
      }
      if (s.picking) {
        el('cancelPick').click()
        return
      }
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock()
        return
      }
      if (document.fullscreenElement) {
        document.exitFullscreen()
        return
      }
      if (s.mode === 'walk') {
        document.body.classList.remove('clean')
        return
      }
      if (document.body.classList.contains('clean')) document.body.classList.remove('clean')
      else reset()
      return
    }
    if (k === 'f' || k === 'g') {
      if (e.repeat || e.target.tagName === 'INPUT') return
      if (k === 'f' && s.mode === 'walk') toggleFlashlight()
      else el('fullscreen').click()
      return
    }
    if (k === 'v' && s.mode === 'walk' && e.target.tagName !== 'INPUT') {
      if (!e.repeat) friends.wave()
      return
    }
    if (k === 'n' && s.mode === 'walk' && ambience.supported) {
      if (!e.repeat) ambience.toggle()
      return
    }
    if (k === '/' && s.mode === 'map') {
      e.preventDefault()
      if (!s.picking) guide.focus()
      return
    }
    if (k === 'm' && !e.repeat) {
      document.body.classList.remove('clean')
      if (s.mode === 'map' && (mapOrigin || friends.saved) && !s.picking) switchMode('walk')
      else switchMode('map')
      return
    }
    if (k === 'e' && s.mode === 'walk' && e.target.tagName !== 'INPUT') {
      e.preventDefault()
      if (!e.repeat) interact()
      return
    }
    if (k === ' ' && s.mode === 'walk') {
      e.preventDefault()
      if (!e.repeat) jumpOrStand()
      return
    }
    if (k === 'h') {
      document.body.classList.toggle('clean')
      return
    }
    if (k === 'home') {
      reset()
      return
    }
    if (k === 'c' && s.mode === 'photo' && !e.repeat) {
      el('toggleModel').click()
      return
    }
    if (route && k === ' ') {
      e.preventDefault()
      el('play').click()
      return
    }
    if (e.target.tagName === 'INPUT' || route) return
    if (['+', '=', '-'].includes(k)) zoom(k === '-' ? 0.81 : 1.25)
    if (movement.includes(k)) {
      e.preventDefault()
      keys.add(k)
    }
  }
  window.onkeyup = (e) => keys.delete(keyName(e))
  window.onblur = release
  function footfall(pace, landing) {
    if (!landing) bag.step()
    ambience.footfall(pace, landing, player.stand())
  }
  return (dt) => {
    if (route || modal.open) return
    let x = +keys.has('d') - keys.has('a') + keys.has('arrowright') - keys.has('arrowleft') + joy[0]
    let z = +keys.has('s') - keys.has('w') + keys.has('arrowdown') - keys.has('arrowup') + joy[1]
    const turn = Number(keys.has('j')) - Number(keys.has('l'))
    const speed = dt * (keys.has('shift') ? 3 : 1) * (s.mode === 'map' ? 405 : s.r * 0.56)
    if (turn) {
      s.yaw += turn * dt
      dirty = true
    }
    if (s.mode === 'walk') {
      if (slideDoor(s, dt, reduced)) dirty = true
      if (swingSunDoors(s, dt, reduced)) dirty = true
      if (swingTicketDoor(s, dt, reduced)) dirty = true
      if (grocerDoor.advance(s, dt, reduced)) dirty = true
      if (shopDoors.advance(s, dt, reduced)) dirty = true
      if (advancePowerDoor(s, dt, reduced)) dirty = true
      if (stairDoor.advance(s, dt, reduced)) dirty = true
      if (apartmentDoor.advance(s, dt, reduced)) dirty = true
      if (advanceWindows(s, dt, reduced)) dirty = true
      const swimming = s.swimming
      const fast = keys.has('shift') || keys.has('swimFast')
      const duck = ctrlHeld() || keys.has('c') || (keys.has('touchCrouch') && friends.others.length > 0)
      if (player.step(dt, x, z, fast, footfall, duck, friends.others)) dirty = true
      if (!bag.earned.has('train') && aboard(s.x, s.z) && !player.onRoof) bag.unlock('train')
      if (swimming !== s.swimming) {
        syncJump()
        if (s.swimming) tell(swimHint(), 2900)
        else if (el('status').textContent === t(swimHint())) el('status').hidden = true
      }
      if (s.swimming) bag.unlock('swim')
      return
    }
    if (!x && !z) return
    if (s.mode === 'photo') {
      s.yaw -= x * dt
      s.pitch = clamp(s.pitch + dt * z, -1, 1)
      dirty = true
    } else move(x * speed, z * speed)
  }
}

function loadingStage(stage) {
  $('#loading span').textContent = {
    terrain: tr('Создаём рельеф…', 'Shaping the landscape…'),
    town: tr('Строим посёлок…', 'Building the town…'),
    lights: tr('Настраиваем освещение…', 'Preparing the lighting…'),
  }[stage]
  // Let the browser paint between the CPU-heavy construction passes.
  return new Promise(resolve => setTimeout(resolve, 0))
}

async function start() {
  const townData = fetch(asset('geo/town.json')).then(r => r.json()).then(eastMap)
  if (canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
    world = await createWorld(canvas, townData, loadingStage)
    data = world.data
    H = world.H
  } else {
    const [town, height] = await Promise.all([townData, binary('height')])
    data = town
    const grid = new Int16Array(height)
    eastGrade(grid, data)
    gradeSquare(grid)
    gradeStadium(grid)
    H = sampler(grid)
    s.mode = 'map'
    tell('WebGL 2 is unavailable. Showing the interactive map.', 6000)
  }
  trip = journey(data.route)
  player = walker(data, s, reduced, world?.H, world?.terrain, world?.handrails, world?.roof)
  ambience = walkAmbience(data, s, (muted) => {
    soundButton()
    if (muted !== undefined)
      tell(
        muted ? tr('Звуки игры выключены', 'Game sounds off') : tr('Звуки игры включены', 'Game sounds on'),
        1400,
      )
  })
  quarry = quarryEvents({
    state: s,
    buildings: data.buildings,
    inside: () => !player.onRoof && indoors(s.x, s.z),
    hear: ambience.blast,
    feel(event) {
      const audible = ambience.groundShake(event)
      if (reduced || !audible) tell(tr('Взрыв в карьере «Ровное»', 'Blast at Rovnoye quarry'), 3000)
    },
    send: () => friends.blast(),
  })
  storm = thunderstorm({
    state: s, reduced,
    play: strike => ambience.thunder(strike, player.onRoof),
    send: strike => friends.lightning(strike),
  })
  snow = snowPlay(s, player, ambience.snowEffect, reduced)
  if (world) spray = sprayPaint({
    s, player, view: world.spray, surfaces: world.surfaces, found: bag.cans,
    blocked: () => modal.open || !!world.cats.petting,
  })
  fireworkShow = fireworks({ s, player, bag, inside: indoors,
    sound: ambience.firework, send: shot => friends.launchRocket(shot) })
  const groundSeen = (x, y, z) => world && Math.hypot(x - s.x, z - s.z) < 40 ? drawnGround(world.surfaces, x, y, z) : undefined
  petards = crackerPlay({ s, player, bag, inside: indoors, reduced, spent: lastCracker,
    sound: ambience.cracker, send: shot => friends.throwCracker(shot),
    drawn: groundSeen })
  fluff = dandelionPlay({ s, player, inside: indoors,
    friends: () => friends.others, touch: (slot, point) => friends.touch(slot, point), cling: (slot, hit) => friends.fluff(slot, hit),
    sound: ambience.forage, send: shot => friends.blowSeeds(shot),
    onDusted: slot => tell(friends.nameOf(slot) + tr(' сдувает на вас одуванчик!', ' is blowing a dandelion at you!'), 2400) })
  wild = foragePlay({ s, player, blow: fluff.blow, plants: world?.forage ?? [], clothes: staffClothes(),
    friends: () => friends.others, touch: (slot, point) => friends.touch(slot, point),
    sound: ambience.forage, send: shot => friends.throwBur(shot), stick: (slot, bur, seed) => friends.stickBur(slot, bur, seed),
    onStuck: () => tell(tr('Прицепился!', 'It stuck!'), 1200),
    onCaught: () => tell(tr('Репей прицепился к одежде', 'A bur caught on your clothes'), 2000),
    drawn: groundSeen })
  chart = atlas(map, data, H)
  guide = mapGuide(places, chart, icon, result => {
    if (result && !result.lines && !s.labels) setLabels(true)
    dirty = true
  })
  friends = together({
    world, s, player, dialog, modal, icon, tell, startHost, travel, reduced,
    onThrow: snow.receive,
    onPaint: (strokes, link) => spray?.receive(strokes, link),
    nextPaint: (link, own) => spray?.next(link, own),
    onRocket: shot => { if (!document.hidden) fireworkShow.receive(shot) },
    onCracker: shot => { if (!document.hidden) petards.receive(shot) },
    onBur: (shot, slot) => { if (!document.hidden) wild.receive(shot, slot) },
    onStick: (bur, seed) => wild.wear(bur, seed),
    onBlow: (shot, slot) => { if (!document.hidden) fluff.receive(shot, slot) },
    onPickup: pickUpRocket,
    onSpark() {
      dirty = true
      return snow.igniteSparkler(bag)
    },
    onTV: setTV,
    onBlast: () => { if (!document.hidden) quarry.trigger(true) },
    onLightning: strike => { if (!document.hidden) storm.receive(strike) },
    onConditions(changes) {
      if (!Object.keys(changes).some(k => s[k] !== changes[k])) return
      Object.assign(s, changes)
      showConditions()
    },
    invalidate: () => { dirty = true },
  })
  header()
  drawPins = pins()
  const input = navigate()
  dock()
  sync()
  window.addEventListener('hashchange', openLocation)
  openLocation()
  window.onresize = () => {
    world?.resize()
    if (s.mode === 'map') chart.resize()
    if (s.mode === 'walk') {
      s.walkLens = walkLens(innerWidth, innerHeight)
      if (s.autoLens) s.fov = s.walkLens
    }
    dirty = true
    el('strip')?.onscroll()
  }
  let simTime = performance.now()
  const update = (dt) => {
    const time = (simTime += dt * 1000)
    input(dt)
    friends.update(dt)
    const schedule = friends.schedulesBlasts && !document.hidden
    if (storm.step(dt, schedule) && (s.mode === 'walk' || s.mode === 'aerial')) dirty = true
    if (fireworkShow.step(dt, schedule) && (s.mode === 'walk' || s.mode === 'aerial')) dirty = true
    if (petards.step(dt) && (s.mode === 'walk' || s.mode === 'aerial')) dirty = true
    const food = mouthful[s.finds] && s.finds, stock = s[food]
    if (wild.step(dt) && (s.mode === 'walk' || s.mode === 'aerial')) dirty = true
    if (fluff.step(dt) && (s.mode === 'walk' || s.mode === 'aerial')) dirty = true
    if (s[food] < stock && !tasted.has(food)) {
      tasted.add(food)
      tell(tr(...flavours[food]), 2400)
    }
    // An empty hand closes once the last berry, bur or dandelion has gone.
    if (s.finds && !s[s.finds] && !(s.eating < eatTime) && !(s.burThrow < throwTime) && !(s.blowing < blowTime)) putInHand(null)
    if (quarry.step(dt, schedule && !modal.open) && !reduced) dirty = true
    if (snow.step(dt, friends.others) && s.mode === 'walk') dirty = true
    if (spray?.step(dt)) dirty = true
    if (world?.ship.step(s, dt)) dirty = true
    const petting = world?.cats.petting
    if (world?.cats.step(s, dt)) {
      // Resolve individual footfalls up close. Keep distant cats and
      // software rendering on the lower refresh budget.
      if (petting || (world.cats.closeMotion && !world.software) || time - lastFrame > (world.software ? 85 : 28))
        dirty = true
    }
    if (petting && !world.cats.petting) ambience.stopPurr()
    if (s.mode === 'walk') ambience.update(time * 0.001, player.onRoof)
    if (world?.tv.on) world.tv.update(s, !ambience.enabled, tapeFailed)
    if (flight) {
      flight.start ??= time
      const { from, end, start, duration, d } = flight
      const f = duration ? clamp((time - start) / duration, 0, 1) : 1
      const t = f * f * (3 - 2 * f)
      for (let k in end) s[k] = from[k] + (end[k] - from[k]) * t
      s.r += Math.min(420, d * 0.43) * sin(Math.PI * t)
      if (f === 1) flight = null
      dirty = true
    }
    if (route && !phone.isOpen() && (dirty || route.playing)) {
      routeUpdate(dt)
      dirty = true
    }
  }
  function draw() {
    const time = simTime
    if (
      dirty ||
      (world?.tv.needsFrame && time - lastFrame > (world.software ? 80 : 20)) ||
      (!reduced && (s.mode === 'aerial' || s.mode === 'walk') &&
        (raining(s.weather) || s.weather === 'snow' ? time - lastFrame > (world?.software ? 85 : 28)
          : world?.software ? s.mode === 'walk' && time - lastFrame > 100 && inShop(s.x, s.z)
            : time - lastFrame > 65))
    ) {
      if (s.mode === 'map') {
        chart.constrain()
        chart.draw(s, mapOrigin || friends.saved, friends.others, drawPins())
      } else if (s.mode === 'photo' && compareModel) {
        const p = local[photo]
        const [x, z, heading] = p.match || [p.x, p.z, 270]
        const yaw = s.yaw - (p.yaw || 0) - (heading * Math.PI) / 180
        world.render(
          { ...s, weather: p.overcast ? 'overcast' : 'clear', overcast: !!p.overcast, timeOfDay: 'daytime',
            mode: 'walk', x, z, yaw, fov, r: 15, jump: 0, bob: 0, crouch: 0 },
          time * 0.001,
        )
      } else if (s.mode === 'photo') viewer.render(s.yaw, s.pitch, fov)
      else world.render(s, time * 0.001, player.surface, snow, friends.slot, quarry.event, fireworkShow.shells, friends.drops, friends.others, petards, wild, fluff.seeds)
      if (dirty) {
        const cat = syncDoor()
        itemHint(cat)
        if (s.mode !== 'map') drawPins()
        const at = s.mode === 'map' ? spot || chart.view : s
        if (s.mode === 'walk' && !document.pointerLockElement) {
          updateWalkInfo()
        }
        const altitude = s.mode === 'walk' ? player.surface(s.x, s.z) + s.jump : H(at.x, at.z)
        $('#elevation span').textContent = round(altitude) + tr(' м', ' m')
        $('#north svg').style.transform = 'rotate(' + (s.mode === 'map' ? 0 : s.yaw) + 'rad)'
      }
      lastFrame = time
      dirty = false
    }
  }
  window.advanceTime = (ms) => {
    const n = Math.max(1, Math.ceil(ms / 16.667))
    for (let i = 0; i < n; i++) update(ms / (n * 1000))
    // A deterministic frame step must draw animated water even with
    // reduced motion enabled in the test browser.
    dirty = true
    draw()
    elapsed = performance.now()
  }
  window.render_game_to_text = () => {
    const { x, z } = s.mode === 'map' ? chart.view : s
    const facing = ((((-s.yaw * 180) / Math.PI) % 360) + 360) % 360
    return JSON.stringify(
      {
        mode: s.mode,
        together: friends.state(),
        fireworks: { rockets: bag.rockets, held: !!s.rocket, pickup: pickupTarget() || null,
          sparklers: bag.sparklers, sparkler: !!s.sparkler, burning: s.sparkTime || 0, reaching: !!s.reaching,
          planted: s.planted, aimed: s.planted.indexOf(fireworkShow.target()),
          drops: Array.from(friends.drops, ([id, point]) => ({ id, ...point })),
          active: fireworkShow.shells.map(({ seed, age, peak }) => ({ seed, age, peak })) },
        crackers: { ...Object.fromEntries(Object.keys(crackerKinds).map(id => [id, bag.crackers(id)])), ...petards.status() },
        spray: spray?.status(),
        forage: { ...wild.status(), ...fluff.status() },
        railMap: readingRailMap() ? 'open' : canReadMap() ? 'nearby' : null,
        tv: world?.tv.on ? 'on' : canUseTV() ? 'nearby' : null,
        phone: { page: phone.page, ...bag.state(), binoculars: !!s.binoculars,
          held: heldItem(s) ?? null, shortcuts: Array.from(slotKeys, bag.itemAt),
          nearbySecret: world?.ship.action(s, walkEye) ? 'granite' : null },
        rockShip: world?.ship.status(),
        season: seasons[s.season],
        labels: s.labels,
        overcast: !!s.overcast,
        weather: s.weather,
        ...(s.weather === 'thunderstorm' && { storm: { lightning: s.lightning ?? null, thunderIn: storm.delay } }),
        timeOfDay: s.timeOfDay,
        event: s.event,
        place: selected?.name,
        axes: 'Metres from 61.123 N, 29.86 E. +x east, +z south. Heading clockwise from north.',
        x,
        z,
        elevation: s.mode === 'walk' ? player.surface(x, z) : H(x, z),
        heading: facing,
        pitchDown: (s.pitch * 180) / Math.PI,
        ...(s.mode === 'walk' ? { verticalFov: s.fov } : {}),
        ...(s.mode === 'map' ? { scale: chart.view.scale, picking: !!s.picking, start: spot } : {}),
        ...(s.mode === 'walk'
          ? {
              jump: s.jump,
              onShoulders: s.onShoulders,
              flip: s.flip,
              crouching: s.crouch > 0,
              trainCar: aboard(x, z)?.number ?? null,
              apartment: { room: !player.onRoof && flatRoom(x, z) || null, door: s.apartmentSwing || 0, action: apartmentDoor.action(s) || null,
                window: windowAction(s) || null, windowsOpen: Object.keys(s.windows ?? {}).filter(name => s.windows[name].open) },
              stairwell: { inside: inStairs(x, z) && !player.onRoof, step: s.stairStep, door: s.stairSwing || 0, action: stairDoor.action(s) || null },
              powerGate: { door: s.powerSwing || 0, action: powerAction(s) || null },
              ticketOffice: { inside: inTicketOffice(x, z), door: s.ticketSwing || 0, action: ticketAction(s) || null },
              grocery: { inside: inGrocer(x, z) && !player.onRoof, door: s.grocerSwing || 0, action: grocerDoor.action(s) || null },
              openShop: { inside: !player.onRoof && shopAt(x, z)?.title[1] || null, doors: (shopAt(x, z)?.doors ?? []).map(({ name }) => s[name + 'Swing'] || 0), action: shopDoors.action(s) || null },
              seated: !!s.seat,
              lying: !!s.seat?.lying,
              canSit: !world.cats.petting && !canReadMap() && !!player.seatAction(friends.others),
              swimming: s.swimming,
              wading: s.wading,
              onIce: s.onIce,
              waterLevel: s.waterLevel,
              eyeHeight: eyeHeight(s),
              climbing: player.climbing,
              onRoof: player.onRoof,
              flashlight: s.flashlight,
              nature: ambience.status(),
              quarry: { event: quarry.event, cooldown: quarry.cooldown, cameraMotion: !reduced },
              snow: snow.status(),
              cat: world.cats.status(s, player.surface),
              cats: world.cats.locations(s),
              shop: sunStatus(s) ?? { inside: inShop(x, z), door: s.doorSlide || 0, action: doorAction(s) || null },
              velocity: player.velocity(),
              mouseLocked: document.pointerLockElement === canvas,
              wasdLocked,
              controls: 'WASD or arrows, swim automatically in lakes, Shift run or swim faster, hold C to crouch with WASD or Ctrl with arrows, Space jump, jump facing a nearby roof to pull up, jump and keep moving toward a fence or ledge to climb, E sit down, lie on a bed in the flat or get up, use a door or window or pet a nearby cat, in winter left-click or tap nearby snow to scoop and again to throw, F flashlight, G fullscreen, N game sounds, Esc release, M map',
            }
          : {}),
        ...(route ? { routeMetres: route.d, playing: route.playing, onFoot: route.foot } : {}),
      },
      (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v),
    )
  }
  const frame = (time) => {
    update(clamp((time - elapsed) / 1000, 0, 0.1))
    elapsed = time
    draw()
    requestAnimationFrame(frame)
  }
  elapsed = simTime
  frame(elapsed)
  el('loading').remove()
}
start().catch((e) => {
  console.error(e)
  el('loading').innerHTML = tr(
    '<b>Не удалось загрузить посёлок</b><span>Проверьте подключение к сети и повторите попытку.</span><button class="accent pill">Повторить</button>',
    '<b>Couldn’t load the landscape</b><span>Check your connection and try again.</span><button class="accent pill">Retry</button>',
  )
  $('#loading button').onclick = () => location.reload()
})
