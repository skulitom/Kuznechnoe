import { signalRange, signalTime } from './catSignal.js'
import { lensLimit } from './craftPlan.js'
import { tr } from './language.js'

// The outcome of each step, including earlier bonuses in the totals.
// The full effects and instructions stay in craftPlan.
const benefits = {
  light: [['Луч до 50 м', '50 m beam'], ['Подсветка вещей 8 м', 'Spot items within 8 m']],
  pouch: [['+2 ячейки', '+2 bag slots'], ['Всего +5 ячеек', '+5 slots total']],
  pole: [['+1 м/с пешком', '+1 m/s walking'], ['Упор на склонах', 'Grip on slopes']],
  tracker: [['Расстояние до кошек', 'Distance to cats'], ['Теплее или холоднее', 'Warmer or colder']],
  signal: [1, 2].map(n => [`Зов на ${signalRange(n)} м · ${signalTime(n)} с`, `Call cats ${signalRange(n)} m · ${signalTime(n)} s`]),
  laser: [['Дальность 12 м', '12 m range'], ['Дальность 24 м', '24 m range']],
  guide: [['3 ближайших места', '3 nearby landmarks'], ['Поиск снаряжения', 'Where to find gear']],
  ledger: [['Доходы и расходы', 'Income and spending'], ['20 ₽ за тару', '20 ₽ per return']],
  organizer: [['1 раскладка клавиш', '1 hotkey layout'], ['2 раскладки клавиш', '2 hotkey layouts']],
  finder: [['Поиск потерь', 'Find dropped items'], ['Поиск друзей', 'Find friends']],
  wraps: [['1 запасной хват', '1 emergency grip'], ['2 запасных хвата', '2 emergency grips']],
  pads: [['−3 с хромоты', '−3 s limping'], ['−6 с хромоты', '−6 s limping']],
  sling: [['+1 м к радиусу ловли', '+1 m catch radius'], ['Ловля прямо в сумку', 'Catch into your bag']],
  roll: [['Закрепить 1 проект', 'Pin 1 project'], ['Закрепить 2 проекта', 'Pin 2 projects']],
  flask: [['Защита на 60 с', '60 s protection'], ['Запас на 2 глотка', 'Holds 2 drinks']],
  viewer: [['Купюры в радиусе 10 м', 'Spot notes at 10 m'], ['Купюры в радиусе 20 м', 'Spot notes at 20 m']],
  bite: [['+1 с на подсечку', '+1 s to strike'], ['Натяжение лески', 'Line tension gauge']],
  beacon: [['Отметить место', 'Mark a spot'], ['Пригласить друзей', 'Invite friends']],
  diary: [['Доверие кошек', 'Cat trust levels'], ['Карта кормлений', 'Feeding map']],
  cleats: [['Стоп на льду за 1 с', 'Stop on ice in 1 s'], ['Устойчивость на льду', 'Tighter turns on ice']],
  creel: [['Продажа рыбы', 'Sell fresh fish'], ['+50 ₽ за 3 вида', '+50 ₽ for 3 species']],
  cookbook: [['20 рецептов блюд', '20 kitchen recipes'], ['Закладка и цены', 'Bookmark and prices']],
  fins: [['+1 м/с в воде', '+1 m/s swimming'], ['+2 м/с в воде', '+2 m/s swimming']],
  guard: [['Хлеб и сосиски', 'Bread and sausages'], ['Любой шампур', 'Lift any skewer']],
  scope: [1, 2].map(n => [`Угол обзора ${lensLimit(n)}°`, `${lensLimit(n)}° field of view`]),
}

export function craftBenefit(id, grade) {
  return tr(...benefits[id][grade - 1])
}
