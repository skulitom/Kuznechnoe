import { readPreference, savePreference } from './conditions.js'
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

// The next visit goes on where this one stops.
export function tipReader(place, browser = window) {
  const saved = Number.parseInt(readPreference('tip', browser) ?? '', 10)
  let i = saved >= 0 ? saved % loadingTips.length : 0
  function show() {
    place.textContent = tr(...loadingTips[i])
    i = (i + 1) % loadingTips.length
    savePreference('tip', i, browser)
  }
  show()
  const every = setInterval(show, 6000)
  return () => clearInterval(every)
}
