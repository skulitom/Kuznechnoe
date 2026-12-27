import { food, isRest } from './foodPlan.js'
import { story } from './gameMode.js'
import { isSketch } from './summitRiddles.js'
import { signalRange, signalTime } from './catSignal.js'

// The second operation keeps everything made in the first. Only loose
// materials and individual sheets of paper are spent.
export const projects = {
  light: [
    { base: 'light', material: 'wrapper',
      name: ['Фонарик с отражателем', 'Reflector flashlight'],
      effect: ['Обёртка отражает свет. Дальность луча растёт с 34 до 50 м.', 'The foil extends the beam from 34 to 50 m.'] },
    { base: 'light', material: 'bottle',
      name: ['Фонарик с рассеивателем', 'Trail flashlight'],
      effect: ['Дальний луч 50 м. Широкий свет в радиусе 8 м отмечает вещи, которые вы или друзья обронили.', 'Keep the 50 m beam. A wide light marks items dropped by you or friends within 8 m.'] },
  ],
  pouch: [
    { base: 'carton', material: 'pack',
      name: ['Поясной подсумок', 'Belt pouch'],
      effect: ['+2 ячейки для любых вещей, даже без рюкзака.', '+2 slots for any items, even without a backpack.'] },
    { base: 'pouch', material: 'tin',
      name: ['Подсумок с боковым карманом', 'Pouch with side pocket'],
      effect: ['Ещё 3 ячейки. Всего +5, в том числе с рюкзаком.', 'Add 3 more slots for +5 in total. Works with a backpack too.'] },
  ],
  pole: [
    { base: 'sticks', material: 'tin',
      name: ['Посох с наконечником', 'Walking pole'],
      effect: ['+1 м/с к скорости ходьбы. На скользкой тропе нога больше не срывается.', '+1 m/s walking speed. Catch your footing on slick paths when walking or running.'] },
    { base: 'pole', material: 'cup',
      name: ['Посох с опорным кольцом', 'Pole with snow basket'],
      effect: ['Не скатывайтесь при подъёме по снегу и песку. Увязли в трясине или снегу? Нажмите прыжок.', 'Stop sliding back uphill on sand and snow. Press Jump to push free of mud or snow.'] },
  ],
  tracker: [
    { base: 'carton', material: 'cup',
      name: ['Слуховая трубка', 'Listening horn'],
      effect: ['В альбоме кошек видны ориентир и примерное расстояние до незнакомых уличных кошек.', 'Check Cats for a landmark and rough distance to roaming cats you haven’t met.'] },
    { base: 'tracker', material: 'bottle',
      name: ['Трубка с раструбом', 'Long listening horn'],
      effect: ['Оторвите номер с объявления о пропаже. Альбом подскажет, теплее или холоднее.', 'Take a strip from a missing cat poster. Check Cats for warmer or colder clues as you search.'] },
  ],
  signal: [1, 2].map(grade => ({
    base: grade === 1 ? 'tin' : 'signal', material: grade === 1 ? 'cup' : 'bottle',
    name: grade === 1 ? ['Сигнальный свисток', 'Signal whistle'] : ['Двухтональный свисток', 'Two-tone whistle'],
    effect: [`В альбоме «Кошки» позовите знакомую уличную кошку в радиусе ${signalRange(grade)} м. Она пойдёт за вами на ${signalTime(grade)} с.`,
      `In Cats, call a street cat you’ve petted within ${signalRange(grade)} m. It follows you for ${signalTime(grade)} seconds.`],
  })),
  laser: [
    { base: 'light', material: 'jar',
      name: ['Лазерная указка', 'Laser pointer'],
      effect: ['Shift+F или кнопка «Взять». Укажите на землю в пределах 12 м. Кошка в радиусе 6 м может погнаться за точкой.',
        'Press Shift+F or choose Use. Point at the ground up to 12 m away. A cat within 6 m of the dot can chase it.'] },
    { base: 'laser', material: 'tin',
      name: ['Указка с насадкой', 'Focused pointer'],
      effect: ['Дальность 24 м. Кошка видит точку с 10 м и задерживается у неё на 8 секунд вместо 3.',
        'Reach 24 m. A cat can spot the dot from 10 m and linger for 8 seconds instead of 3.'] },
  ],
  guide: [
    { base: 'tetrad', material: 'pack',
      name: ['Полевые заметки', 'Field notes'],
      effect: ['Узнайте о трёх ближайших местах и найдите дорогу к ним.', 'Read about the three nearest landmarks and see how far away they are.'] },
    { base: 'guide', material: 'bottle',
      name: ['Путеводитель с лупой', 'Guide with magnifier'],
      effect: ['Откройте указатель мест и подсказки, где искать снаряжение.', 'Browse the town index and find outdoor gear you’re missing.'] },
  ],
  ledger: [
    { base: 'tetrad', material: 'wrapper',
      name: ['Книга учёта', 'Pocket ledger'],
      effect: ['Учитывает доходы и расходы в рублях с момента сборки.', 'Track roubles earned and spent from now on, by source.'] },
    { base: 'ledger', material: 'tin',
      name: ['Книга с квитанциями', 'Return slips'],
      effect: ['Сдавайте бутылки, банки и жестянки в «Продуктах» у станции по 20 ₽ за штуку.', 'Return empty bottles, jars and tins at the station grocery for 20 ₽ each.'] },
  ],
  organizer: [
    { base: 'tetrad', material: 'tin',
      name: ['Органайзер', 'Folding organizer'],
      effect: ['Сохраните раскладку десяти клавиш. Восстановите её после перестановок в рюкзаке.',
        'Save a layout for all 10 number keys. Restore it after rearranging your bag.'] },
    { base: 'organizer', material: 'cup',
      name: ['Органайзер с клапаном', 'Double organizer'],
      effect: ['Сохраните второй набор. Если вещь из выбранного набора вернётся, она снова займёт свою клавишу.',
        'Save a second layout. When a missing item in the selected set returns, it gets its key back.'] },
  ],
  finder: [
    { base: 'carton', material: 'wrapper',
      name: ['Карманный искатель', 'Pocket finder'],
      effect: ['Выберите оброненную вещь. Стрелка покажет направление и расстояние до неё в метрах.',
        'Pick an item you dropped. Follow the arrow and the distance in metres to find it again.'] },
    { base: 'finder', material: 'tin',
      name: ['Искатель с антенной', 'Finder with antenna'],
      effect: ['Узнайте, выше или ниже лежит вещь. В совместной игре ищите друзей и вещи, которые они обронили.',
        'See how far above or below you the item is. In co-op, find friends and their dropped items too.'] },
  ],
  wraps: [
    { base: 'carton', material: 'bottle',
      name: ['Накладки для лазания', 'Climbing wraps'],
      effect: ['Если руки устанут, накладки один раз помогут удержаться. Точка под кольцом загорится снова после полного отдыха на земле.',
        'Get 1 emergency grip when your arms give out. The dot below the ring lights up again after a full rest on solid ground.'] },
    { base: 'wraps', material: 'pack',
      name: ['Накладки с двойной петлёй', 'Double-loop wraps'],
      effect: ['Ещё 1 хват, всего 2. Каждый возвращает столько сил, сколько нужно для двух рывков. На верёвке запас не расходуется.',
        'Get 2 grips in total. Each restores enough strength for two climbing leaps. Rope climbs use no grips.'] },
  ],
  pads: [
    { base: 'tetrad', material: 'cup',
      name: ['Наколенники', 'Knee pads'],
      effect: ['После жёсткого приземления хромота проходит на 3 секунды раньше. Урон от падения сохраняется.',
        'Limp for 3 fewer seconds after a hard landing. Fall damage stays the same.'] },
    { base: 'pads', material: 'bottle',
      name: ['Наколенники со щитками', 'Reinforced knee pads'],
      effect: ['Ещё на 3 секунды меньше, всего на 6. Переломы заживают как обычно.',
        'Cut another 3 seconds off a new limp, for 6 seconds total. Broken bones still need time to heal.'] },
  ],
  sling: [
    { base: 'sticks', material: 'carton',
      name: ['Сачок для ловли', 'Catching sling'],
      effect: ['Радиус ловли +1 м. Повернитесь к другу и освободите руки, чтобы поймать брошенную вещь.',
        'Add 1 m to your catch radius. Face a friend with empty hands to catch an item they throw.'] },
    { base: 'sling', material: 'pack',
      name: ['Сачок с ремнём', 'Shoulder sling'],
      effect: ['Теперь можно ловить вещи прямо в сумку, даже если в руке другой предмет. В сумке должно быть место.',
        'Catch supplies into your bag while holding an ordinary item. You still need room in the bag.'] },
  ],
  roll: [
    { base: 'tetrad', material: 'carton',
      name: ['Пенал для деталей', 'Parts roll'],
      effect: ['Закрепите один проект. При массовой сдаче тары в пенале останется упаковка для следующего шага.',
        'Pin 1 project. Keep the empties for its next step when you recycle or return containers in bulk.'] },
    { base: 'roll', material: 'tin',
      name: ['Двойной пенал', 'Twin parts roll'],
      effect: ['Закрепите 2 проекта. Пенал сохранит упаковки и для сборки, и для улучшений.',
        'Pin 2 projects. Set aside empties for both the initial build and the upgrades.'] },
  ],
  flask: [
    { base: 'carton', material: 'jar',
      name: ['Походная фляга', 'Trail flask'],
      effect: ['Наберите воду на кухне. Холодная вода даёт +1 к защите от жары на 60 с. Согрейте её у костра для защиты от холода.',
        'Fill at the kitchen tap. Cool water gives +1 heat resistance for 60 s. Warm it at a campfire for +1 cold resistance instead.'] },
    { base: 'flask', material: 'cup',
      name: ['Фляга с кружкой', 'Flask with cup'],
      effect: ['Запас на 2 глотка. Каждый глоток обновляет время действия, сила эффекта остаётся прежней.',
        'Carry 2 servings. Each drink refreshes the timer. The bonus stays at +1.'] },
  ],
  viewer: [
    { base: 'tetrad', material: 'bottle',
      name: ['Лупа для купюр', 'Banknote lens'],
      effect: ['Днём смотрите вперёд через лупу. На купюрах в пределах 10 м блеснёт защитная полоса.',
        'Use in daylight to see the security strip glint on banknotes in front of you within 10 m.'] },
    { base: 'viewer', material: 'wrapper',
      name: ['Лупа с отражателем', 'Wide-angle lens'],
      effect: ['Обзор шире, дальность 20 м. Ночью включите фонарик. Поднимайте купюры как обычно.',
        'Scan a wider area up to 20 m away. Switch on your flashlight at night. Pick notes up as usual.'] },
  ],
  bite: [
    { base: 'sticks', material: 'cup',
      name: ['Сигнализатор поклёвки', 'Bite indicator'],
      effect: ['При настоящей поклёвке появится сигнал. На подсечку даётся ещё 1 секунда. Работает и на льду.',
        'See a cue on a real bite and get 1 extra second to strike. Works on ice too.'] },
    { base: 'bite', material: 'tin',
      name: ['Индикатор натяжения', 'Tension gauge'],
      effect: ['Три деления показывают натяжение лески. Подсказка на экране поможет вовремя потянуть или отпустить.',
        'See 3 bars of line tension and a cue to reel in or ease off as the fish pulls.'] },
  ],
  beacon: [
    { base: 'sticks', material: 'wrapper',
      name: ['Флажок для встречи', 'Rally flag'],
      effect: ['Отметьте одно место, стоя на земле. Чтобы вернуться, выберите флажок и идите по стрелке.',
        'Mark 1 spot where you stand. Select your flag later to follow the arrow back.'] },
    { base: 'beacon', material: 'jar',
      name: ['Флажок с фонарём', 'Lantern flag'],
      effect: ['У флажка можно пригласить друзей. Они сами выбирают, идти ли по стрелке. Своего флажка им не нужно.',
        'Share the spot with friends while you’re there. They can follow it without crafting a flag.'] },
  ],
  diary: [
    { base: 'tetrad', material: 'jar',
      name: ['Кошачий дневник', 'Cat diary'],
      effect: ['Узнайте характер знакомых уличных кошек, насколько они вам доверяют и когда вы их кормили.',
        'See how each street cat you’ve met likes to be approached, how much they trust you and when you fed them.'] },
    { base: 'diary', material: 'pack',
      name: ['Дневник с картой кормлений', 'Feeding map'],
      effect: ['Вернитесь по стрелке к месту кормления. Два угощения в одном месте в одно время суток помогают кошке запомнить его.',
        'Follow the arrow back to a feeding spot. Feed a cat there twice at the same time of day to help it remember the place.'] },
  ],
  cleats: [
    { base: 'carton', material: 'tin',
      name: ['Ледоступы на пятки', 'Heel cleats'],
      effect: ['Отпустите клавиши движения на льду и остановитесь за 1 секунду. Снимите ледоступы, чтобы снова скользить.',
        'Release movement on ice to stop within 1 second. Take them off to glide again.'] },
    { base: 'cleats', material: 'wrapper',
      name: ['Ледоступы на подошву', 'Full-sole cleats'],
      effect: ['Легче поворачивать на льду. Ноги не скользят на мокрых камнях и досках.',
        'Turn more tightly on ice and keep your footing on slick stones and wet planks.'] },
  ],
  creel: [
    { base: 'sticks', material: 'jar',
      name: ['Корзина для рыбы', 'Fish creel'],
      effect: ['Выберите свежую рыбу и продайте её в «Продуктах» у станции. За каждую рыбу своя цена.',
        'Sell a fresh fish of your choice at the station grocery. Each species has its own price.'] },
    { base: 'creel', material: 'carton',
      name: ['Корзина с перегородками', 'Divided creel'],
      effect: ['Продайте сразу 3 рыбы разных видов и получите ещё 50 ₽.',
        'Sell 3 different kinds of fish together for an extra 50 ₽.'] },
  ],
  cookbook: [
    { base: 'tin', material: 'pack',
      name: ['Коробка рецептов', 'Recipe box'],
      effect: ['Все 20 домашних рецептов. Узнайте, что можно приготовить из ваших продуктов и на сколько порций их хватит.',
        'See all 20 kitchen recipes, which dishes you can make and how many servings you have ingredients for.'] },
    { base: 'cookbook', material: 'wrapper',
      name: ['Коробка с закладкой', 'Bookmarked recipes'],
      effect: ['Отметьте 1 блюдо для плиты. Узнайте, где купить недостающий продукт и сколько он стоит.',
        'Bookmark 1 dish for the stove. See where to buy a missing ingredient and what it costs.'] },
  ],
  fins: [
    { base: 'bottle', material: 'pack',
      name: ['Самодельные ласты', 'Swim fins'],
      effect: ['Скорость плавания +1 м/с. На мелководье шаг обычный.', 'Swim 1 m/s faster. Wading speed stays the same.'] },
    { base: 'fins', material: 'bottle',
      name: ['Удлинённые ласты', 'Long swim fins'],
      effect: ['Ещё +1 м/с в воде, всего +2 м/с.', 'Longer blades bring the swim bonus to +2 m/s.'] },
  ],
  guard: [
    { base: 'tin', material: 'wrapper',
      name: ['Подставка для шампура', 'Skewer rest'],
      effect: ['Автоматически поднимает хлеб и сосиски с огня, когда они подрумянятся.',
        'Lifts bread and sausages off the campfire as soon as they turn golden.'] },
    { base: 'guard', material: 'cup',
      name: ['Усиленная подставка', 'Braced skewer rest'],
      effect: ['Теперь поднимает вовремя любой шампур, даже с рыбой или грибами.',
        'Lifts every skewer when the food turns golden, including fish and mushrooms.'] },
  ],
  scope: [
    { base: 'tin', material: 'jar',
      name: ['Насадка на бинокль', 'Binocular lens'],
      effect: ['Бинокль приближает сильнее. Колесом мыши или кнопкой + можно сузить угол обзора до 9°.',
        'Binoculars start closer. Zoom in with the wheel or + to a 9° field of view.'] },
    { base: 'scope', material: 'wrapper',
      name: ['Насадка с отражателем', 'Reflector lens'],
      effect: ['Ещё сильнее приближает дальние детали. Угол обзора до 6°.',
        'See finer details at a distance. Zoom in to a 6° field of view.'] },
  ],
}

export const projectIds = Object.keys(projects)
export const hiddenRecipe = id => isSketch(id) || id === 'signal'
export const craftAvailable = id => story() || !['ledger', 'flask', 'viewer', 'creel'].includes(id)
export const usedContainer = base => base === 'carton' || base === 'tin' || base === 'bottle'
export const lensLimit = grade => 12 - 3 * grade
export const craftStep = (id, grade) => Object.hasOwn(projects, id) && projects[id][grade - 1]

export function matchesPart(part, material) {
  return typeof part === 'string' && isRest(part) && food(part)?.kind === material
}

// Either loose part of the first step is a clue. Everyone starts with a
// flashlight, and a full container isn't a crafting part until it's empty.
export function discoverRecipes(available, known, meals, lent, sticks) {
  if (known.size === available.length) return []
  const parts = new Set()
  if (sticks > 0) parts.add('sticks')
  for (const [id, count] of meals) {
    if (!count || lent.has(id)) continue
    if (id === 'tetrad') parts.add(id)
    else if (isRest(id)) parts.add(food(id).kind)
  }
  return available.filter(id => {
    const { base, material } = projects[id][0]
    return !known.has(id) && !hiddenRecipe(id) && (parts.has(base) || parts.has(material))
  })
}

// Validate both ends again on confirmation. A handover or a new morning
// can change the contents of the shared empties slot after the preview.
export function canCraft(bag, id, grade, part, base) {
  const step = craftStep(id, grade)
  const available = item => bag.portions(item) > 0 && !bag.lent.has(item)
  if (!step || grade !== bag.craftGrade(id) + 1 || !matchesPart(part, step.material) || !available(part)) return false
  if (!craftAvailable(id) || (id === 'signal' && !bag.knowsRecipe(id))) return false
  if (usedContainer(step.base)) return matchesPart(base, step.base) && available(base)
  if (step.base === 'tetrad') return base === 'tetrad' && available(base)
  if (base !== undefined && base !== step.base) return false
  return step.base !== 'sticks' || bag.stackSize('sticks') > 0
}
