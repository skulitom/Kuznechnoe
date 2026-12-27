import { readPreference, savePreference } from './conditions.js'
import { story } from './gameMode.js'
import { tr } from './language.js'

// Something to read while the town is being built: what there is to do, and what is real.
export const loadingTips = [
  ['Кузнечное настоящее: рельеф, озёра и дома построены по картам, спутниковым данным и фотографиям.', 'Kuznechnoe is a real town. Its hills, lakes and houses follow maps, satellite data and photographs.'],
  ['Скалы, деревья, крыши, лестницы: почти везде можно залезть. Идите прямо и прыгните.', 'Rocks, trees, roofs, ladders: you can climb almost anywhere. Walk straight at it and jump.'],
  ['Кольцо у прицела показывает силу рук. Поставьте ноги на полку, и руки отдохнут.', 'The ring round the crosshair is the strength in your arms. Stand on a ledge to get it back.'],
  ['Прежде чем лезть, посмотрите на скалу издали: где трещины и полки, там и дорога наверх.', 'Look at a rock from a distance before you climb it. The way up follows its cracks and ledges.'],
  ['Друг снизу подставит плечи, друг сверху подаст руку. Вдвоём пройдёте там, где один не залезет.', 'A friend below can lend you shoulders, and a friend above a hand. Together you get up walls that neither climbs alone.'],
  ['Настоящие скалолазы приезжают на станцию Кузнечное и идут отсюда к скалам у озера Ястребиное.', 'Real climbers come to Kuznechnoe by train and walk on to the cliffs of Lake Yastrebinoye.'],
  ['Дождь и лёд делают гранит скользким. Верёвка с узлами из «Вулкана» держит в любую погоду.', 'Rain and ice make granite slippery. The knotted rope from Vulkan holds in any weather.'],
  ['Лучший вид на посёлок — с вышки связи. Внутри неё есть лестница.', 'The best view of the town is from the radio mast. A ladder runs up inside it.'],
  ['У старой ёлки ветки почти от земли, а у высокой сосны первые метры голые.', 'An old spruce has branches almost from the ground. A tall pine is bare for the first metres.'],
  ['Зимой озёра замерзают. По льду можно ходить, а на горках — кататься.', 'The lakes freeze in winter. You can walk on the ice and sled down the hills.'],
  ['Кошек в посёлке много, и каждую можно погладить.', 'There are many cats in town, and every one of them can be petted.'],
  ['Кнопка «Вместе» позовёт на прогулку до трёх друзей.', 'The Together button invites up to three friends on your walk.'],
]

const tuesdayTips = [
  ['Телефон показывает время. Часы тоже, если надеть их на руку.',
    'Your phone tells the time. So does your watch, provided it’s on your wrist.'],
  ['Находки меняют раздел «Цели» в инвентаре. Редкий случай, когда бумаги заполняются сами.',
    'New finds update Objectives in Inventory. A rare case of paperwork doing itself.'],
  ['Порез? В зеркальце в инвентаре можно наложить повязку. Зеркальце хранит врачебную тайну.',
    'Cut yourself? Apply a dressing in the pocket mirror in Inventory. The mirror is sworn to secrecy.'],
  ['От ушибов помогает отдых на скамейке. Для тех, кто спешит, медицина изобрела пирожок.',
    'Rest on a bench to recover from bruises. For treatment on the move, medical science offers the humble pie.'],
  ['При осмотре вещь можно перевернуть. У оборотной стороны тоже есть право голоса.',
    'Turn an item over in Inspect. The back deserves a say, too.'],
  ['У друзей общие часы и открытия. Пирожки по-прежнему в частной собственности.',
    'Friends share a clock and discoveries. Pies remain private property.'],
  ['Что-то блеснуло под ногами? Монеты можно подбирать прямо с дороги. Карман для мелочи безразмерный.',
    'Something glinting underfoot? Pick up loose change on the street. Your coin pocket has no bottom.'],
  ...loadingTips,
]

// The next visit to this game goes on where the last one stopped.
export function tipReader(place, browser = window) {
  const tips = story() ? tuesdayTips : loadingTips, key = story() ? 'tuesday.tip' : 'tip'
  const saved = Number.parseInt(readPreference(key, browser) ?? '', 10)
  let i = saved >= 0 ? saved % tips.length : 0
  function show() {
    place.textContent = tr(...tips[i])
    i = (i + 1) % tips.length
    savePreference(key, i, browser)
  }
  show()
  const every = setInterval(show, 6000)
  return () => clearInterval(every)
}
