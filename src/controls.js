import { Footprints, Box, Map as MapIcon, Sparkles, Hand, ChevronDown, Gamepad2, RotateCcw } from 'lucide'
import { gesturePicture } from './walkPictures.js'
import { itemPicture } from './craftMaterials.js'
import { rodId } from './fishPlan.js'
import { tr } from './language.js'
import { ropeId } from './ropePlan.js'
import { balloons, blocks } from './presents.js'
import { isSled } from './sledPlan.js'

// Use the prompt the player saw. Opening Controls must never search the
// world again, draw the item or give away a discovery in Tuesday Again.
export function controlActivity(s, offer, company, tale) {
  if (s.seat?.play || s.hang) return 'play'
  if (s.seat?.cycle) return 'roam'
  if (s.swimming || s.line && s.line.stage !== 'ready') return 'water'
  if (s.climb) return 'climb'
  if (s.ride) return 'winter'
  const { kind, what } = offer ?? {}
  if (kind === 'cast' || kind === 'fish') return 'water'
  if (kind === 'rope' || kind === 'edge' || kind === 'tin') return 'climb'
  if (kind === 'cycle') return 'roam'
  if (kind === 'bar' || kind === 'hoop' || kind === 'playground' || kind === 'sandcastle') return 'play'
  if (['help', 'pal', 'belay', 'aidFriend'].includes(kind) || kind === 'strand' && what?.act === 'rescue') return 'company'
  if (['sled', 'downhill', 'snow', 'lump', 'cleats'].includes(kind) || kind === 'footwear' && offer.subject !== 'bog') return 'winter'
  if (['animal', 'plant', 'hearth', 'leaf', 'burs'].includes(kind)) return 'wild'
  if (['cat', 'paw', 'seeds', 'bandage'].includes(kind)) return 'walk'
  if (['dish', 'tea', 'water', 'flask', 'refill', 'tape', 'ware', 'market', 'lamp', 'bed', 'grandma'].includes(kind) ||
      kind === 'action' && (what === 'tv' || what === 'computer')) return 'home'
  if (s.food === 'myach' || blocks[s.food] || balloons[s.food] || /^(pail|truck)-/.test(s.food)) return 'play'
  if (s.food === rodId) return 'water'
  if (s.food === ropeId) return 'climb'
  if (s.hasSnowball || isSled(s.food)) return 'winter'
  return company ? 'company' : tale ? 'walk' : 'roam'
}

// One glance per row. Doors, tills and seats have a prompt of their own, and
// each item says what it does in the inventory.
const keys = (list) => list.split(' ').map((k) => `<kbd>${k}</kbd>`).join('')
export function controlSheet({ icon, touch, mode, pad = false, tale = false, mapped = true, activity = 'roam', activePad = false }) {
  const click = tr('ЛКМ', 'Click'), wheel = tr('Колесо', 'Wheel'), space = tr('Пробел', 'Space')
  const action = hint => '<span data-walk-action>' + hint + '</span>'
  const interact = action(tr('выполнить действие из подсказки. Зажмите для выбора', 'use the shown action. Hold for other choices'))
  const walk = touch
    ? [
        [tr('Джойстик', 'Stick'), tr('идти, до упора — бежать', 'walk, all the way to run'), 'stick'],
        [tr('Провести пальцем', 'Swipe'), tr('осмотреться', 'look around')],
        [tr('Рюкзак', 'Backpack'), tr('коснитесь или ведите палец к предмету. Значок стопки откроет выбор', 'tap or slide to an item. Tap a stack to see its contents')],
        [tr('Коснуться', 'Tap'), tr('действие предмета, пустой рукой — показать', 'use the item, or point with an empty hand'), 'tap'],
        [tr('Действие', 'Action'), action(tr('коснитесь подсказки. Удерживайте для выбора', 'tap the prompt. Hold it for other actions'))],
        [tr('Осмотреть', 'Inspect'), tr('ведите пальцем для поворота, разведите два пальца для зума. Лампочка — свет', 'drag to turn, spread two fingers to zoom. Tap the bulb for light')],
        [tr('Бросить', 'Throw'), tr('держите, чтобы бросить дальше', 'hold to throw farther'), 'throw'],
        [tr('Два пальца', 'Pinch'), tr('приблизить', 'zoom')],
        [tr('Прыжок', 'Jump'), tr('вперёд и прыжок — залезть на уступ, дерево, лестницу', 'move forward to climb a ledge, tree or ladder'), 'jump'],
        [tr('Присесть', 'Crouch'), tr('держите или коснитесь; в воде нырнуть, с дерева спрыгнуть', 'hold it or tap it; dives in water, lets go of a tree'), 'crouch'],
        [tr('Телефон', 'Phone'), tr('посмотреть время', 'check the time')],
        [tr('Облачко', 'Speech bubble'), tr('чат с друзьями', 'chat with friends')],
      ]
    : [
        [keys('W A S D'), tr('идти', 'walk')],
        [keys('Shift'), tr('бежать, плыть быстрее', 'run, swim faster')],
        [keys(space), tr('прыгнуть, забраться на уступ или дерево', 'jump, get up on a ledge or a tree')],
        [keys('C'), tr('присесть, в воде нырнуть', 'crouch, dive in water')],
        [keys('E'), interact],
        [keys(click), tr('действие предмета, пустой рукой — показать', 'use the item, or point with an empty hand')],
        [keys(tr('ПКМ', 'Right-click')), tr('держите, чтобы бросить дальше', 'hold to throw farther')],
        [keys('1') + '–' + keys('0'), tr('достать или убрать. Зажмите цифру для выбора из стопки', 'draw or stow. Hold a number to choose from its stack')],
        [keys(wheel), tr('следующий предмет, в бинокле — ближе и дальше', 'next item, or zoom through the binoculars')],
        [keys('R'), tr('осмотреть предмет в руке. Поворачивайте мышью, приближайте колесом. L — подсветка', 'inspect what you’re holding. Drag to turn, scroll to zoom. L for light')],
        [keys('[ ]'), tr('листать стопку в руке, при осмотре — весь инвентарь', 'step through the held stack, or all items in Inspect')],
        [keys('I') + ' / ' + keys('Tab'), tr('открыть или закрыть инвентарь', 'open or close inventory')],
        [keys('/'), tr('в инвентаре — найти предмет, в том числе в стопке', 'in Inventory, find an item, even inside a stack')],
        [keys('M'), tr('в инвентаре — переместить предмет. Выберите ячейку, затем Enter', 'in Inventory, move an item. Choose a slot, then press Enter')],
        [keys('Q'), tr('вернуться к предыдущему предмету или освободить руки', 'swap with the previous item or empty hands')],
        [keys('Z'), tr('телефон и текущее время', 'phone and current time')],
        ...(mapped ? [[keys('M'), tr('карта и обратно', 'map and back')]] : []),
        [keys('F'), tr('фонарик', 'flashlight')],
        [keys('V'), tr('помахать, в инвентаре — посмотреть эффекты', 'wave, or open Status effects in Inventory')],
        [keys('T'), tr('взглянуть на наручные часы', 'check your wristwatch')],
        [keys('U'), tr('крикнуть друзьям, потом цифра', 'call out to friends, then a digit')],
        [keys('Enter'), tr('сказать друзьям своими словами', 'say something in your own words')],
        [keys('N'), tr('звук', 'sound')],
        [keys('G'), tr('полный экран', 'fullscreen')],
        [keys('H'), tr('скрыть интерфейс и вернуть его', 'hide the interface and bring it back')],
        [keys('Esc'), tale
          ? tr('открыть главное меню', 'open the main menu')
          : tr('освободить курсор, ещё раз — главное меню', 'free the cursor, then press again for the main menu')],
      ]
  if (tale) {
    walk.push(
      [touch ? tr('Меню', 'Menu') : keys('F2'), tr('перечитать недавние разговоры', 'reread recent dialogue')],
      [tr('Цели', 'Objectives'), tr('откройте инвентарь, чтобы выбрать, куда пойти', 'open Inventory to plan your next trip')],
    )
  }
  const view = touch
    ? [
        [tr('Один палец', 'One finger'), tr('повернуть', 'turn')],
        [tr('Два пальца', 'Two fingers'), tr('сдвинуть, приблизить', 'move, zoom')],
        [tr('Метка или фото', 'Marker or photo'), tr('перейти к месту', 'go to a place')],
      ]
    : [
        [tr('Тянуть', 'Drag'), tr('повернуть', 'turn')],
        [tr('Правая кнопка', 'Right-drag'), tr('сдвинуть', 'move')],
        [tr('Двойной щелчок', 'Double-click'), tr('подлететь ближе', 'fly closer')],
        [keys('Home'), tr('общий вид', 'overview')],
      ]
  const chart = [
    ...tale
      ? [[tr('Вернуться по следам', 'Retrace your steps'), tr('со своей картой в снаряжении выберите место, где уже были, на карте или в разделе «Цели» в инвентаре.',
        'Equip your own map. Choose a place you’ve visited on the map or under Objectives in Inventory.')]]
      : [[touch ? tr('Коснуться', 'Tap') : tr('Щёлкнуть', 'Click'), tr('выбрать точку старта', 'pick a starting point')]],
    ...(touch
      ? [
          [tr('Карандаш', 'Pen'), tr('рисовать пальцем, двумя пальцами двигать карту; все на прогулке видят рисунок', 'draw with a finger, move the map with two; everybody on the walk sees it')],
          [tr('Ластик', 'Rubber'), tr('провести по своей линии', 'wipe over a line of your own')],
        ]
      : [
          ...tale ? [] : [[keys('/'), tr('найти место или улицу', 'find a place or street')]],
          [keys(tr('ПКМ', 'Right-drag')), tr('рисовать; все на прогулке видят рисунок', 'draw; everybody on the walk sees it')],
          [keys('P'), tr('карандаш в руку: рисует левая кнопка, правая двигает карту', 'take the pen: the left button draws, the right one moves the map')],
          [keys('X'), tr('ластик', 'rubber')],
          [keys('Ctrl Z') + ' / ' + keys('⌘ Z'), tr('отменить', 'undo')],
        ]),
  ]
  const items = touch
    ? []
    : [
        [keys(tr('СКМ', 'Middle-click')), tr('бинокль или свисток на шее', 'use binoculars or a whistle worn around your neck')],
        [keys('B'), tr('бинокль', 'binoculars')],
        [keys('Y'), tr('бенгальский огонь', 'sparkler')],
        [keys('X'), tr('ракета', 'rocket')],
        [keys('K'), tr('поставить или поджечь ракету, сменить толщину линии или выбрать кассету', 'plant or light a rocket, change spray width or choose a cassette')],
        [keys(tr('ПКМ', 'Right-click')), tr('в инвентаре выберите «Положить», чтобы оставить предмет перед собой', 'choose Put down in Inventory to place an item gently')],
        [keys('P'), tr('включить или остановить магнитофон, даже в рюкзаке', 'play or stop the cassette player, even in the bag')],
        [keys('O'), tr('своё видео у телевизора', 'your own video at the TV')],
        [keys('J') + keys('L'), tr('повернуть камеру', 'turn the camera')],
      ]
  // Only for somebody who has one plugged in.
  const padded = pad
    ? [
        [tr('Левый стик', 'Left stick'), tr('идти, нажать — бежать', 'walk, press it to run')],
        [tr('Правый стик', 'Right stick'), tr('осмотреться, нажать — бинокль или свисток на шее', 'look around, press for binoculars or the equipped whistle')],
        [keys('A'), tr('прыгнуть, забраться на уступ или дерево', 'jump, get up on a ledge or a tree')],
        [keys('B'), tr('присесть, спрыгнуть с дерева, в воде нырнуть', 'crouch, let go of a tree, dive in water')],
        [keys('X'), interact],
        [keys('Y'), tr('телефон и текущее время', 'phone and current time')],
        [keys('RT'), tr('действие предмета, пустой рукой — показать', 'use the item, or point with an empty hand')],
        [keys('LT'), tr('держите, чтобы бросить дальше', 'hold to throw farther')],
        [keys('LB RB'), tr('другая ячейка. Зажмите для выбора из стопки. При осмотре — листать', 'change slots. Hold to choose from a stack. In Inspect, browse items')],
        [keys('↑'), tr('фонарик', 'flashlight')],
        [keys('↓'), tr('помахать', 'wave')],
        [keys('←'), tr('положить то, что в руке', 'put down what you hold')],
        [keys('→'), tr('включить или остановить магнитофон', 'play or stop the cassette player')],
        ...(mapped ? [
          [keys('View'), tr('карта и обратно', 'map and back')],
          [keys('RT') + keys('LT'), tr('на карте рисовать и стирать', 'draw and rub out on the map')],
        ] : []),
        [keys('Menu'), tr('меню', 'menu')],
      ]
    : []
  const hand = activePad && pad ? 'pad' : touch ? 'touch' : 'keys'
  const topics = [
    ['roam', tr('В пути', 'Outdoors'), 'bike', 'bike', [
      hand !== 'keys'
        ? tr('Сядьте на велосипед у «Солнышка». Стик вперёд — крутить педали, вбок — рулить, назад — тормозить. Ещё раз назад — откатиться. Застряли — стик вбок: велосипед развернётся на месте.',
          'Ride a bicycle outside Solnishko. Push the stick forward to pedal, sideways to steer or back to brake. Pull back again to reverse. If you get stuck, push it sideways to turn on the spot.')
        : tr('У «Солнышка» нажмите E у велосипеда, чтобы сесть или слезть. W — крутить педали, Shift — быстрее, A/D — рулить, S — тормозить, ещё раз S — откатиться. Застряли — стойте и держите A/D: велосипед развернётся на месте. ЛКМ — звонок.',
          'Press E by a bicycle outside Solnishko to ride or park. W pedals, Shift goes faster, A/D steer and S brakes. Press S again to reverse. If you get stuck, stop and hold A/D to turn on the spot. Click to ring the bell.'),
      hand === 'keys'
        ? tr('Зажмите E у велосипеда или в седле и выберите «Вести велосипед рядом». W/S — вперёд и назад, A/D — повернуть. Зажмите E, чтобы снова сесть.',
          'Hold E beside a bike or in the saddle and choose Push bicycle. Use W/S to go forwards or back and A/D to turn. Hold E again to ride.')
        : tr('Зажмите кнопку действия у велосипеда или в седле и выберите «Вести велосипед рядом». Рулите стиком. Зажмите кнопку ещё раз, чтобы сесть.',
          'Hold the action button beside a bike or in the saddle and choose Push bicycle. Steer with the stick. Hold again to ride.'),
      tr('В посёлке спрятаны три баллончика краски.', 'Three cans of spray paint are hidden around town.'),
    ]],
    ['play', tr('Во дворе', 'Playground'), 'swing', 'swing', [
      hand !== 'keys'
        ? tr('На площадке выберите сиденье или лестницу горки. Стик вперёд — раскачиваться, назад — тормозить, вбок — крутить карусель. С земли можно подтолкнуть друга.',
          'Pick a seat or the slide ladder. Push the stick forward to pump, back to brake or sideways to spin. From the ground, give a friend a push.')
        : tr('Нажмите E у сиденья или лестницы горки. W — раскачиваться, S — тормозить, A/D — крутить карусель. E — слезть. С земли нажмите E у занятых качелей, чтобы подтолкнуть друга.',
          'Press E by a seat or slide ladder. Hold W to pump, S to brake or A/D to spin. E gets you off. Stand by an occupied swing and press E to give a friend a push.'),
      tr('Во дворе под холмом садитесь на разные концы балансира или крутите карусель вчетвером.',
        'At the hill playground, sit on opposite ends of the seesaw or spin the roundabout with up to four riders.'),
      tr('Подтягивайтесь на турниках у катка, на стадионе, на Молодёжной и на пляже. На рукоходах у ДК и на Гагарина перехватывайте перекладины по одной или двигайтесь вперёд.',
        'Do pull-ups by the rink, at the stadium, on Molodyozhnaya or at the beach. Cross the monkey bars on Gagarina or by the House of Culture one rung at a time or hold forward.'),
      tr('Стройте замки из песка, а зимой — из снега. Для башни с зубцами возьмите ведёрко, для ворот — грузовик из «Умки».',
        'Build castles together with sand or winter snow. Hold a bucket for battlements or a truck for gates. Umka sells both.'),
      tr('На школьном стадионе и во дворах у станции возьмите резиновый мяч и цельтесь в середину кольца. У каждого кольца свой общий счёт. Мяч можно поймать на отскоке.',
        'On the school court or in the station yards, hold a rubber ball and aim at the centre of the hoop. Each hoop keeps a shared score. Catch the rebound for another shot.'),
      tr('В кондитерской на Юбилейной купите воздушный шарик. Перебрасывайте его друг другу. Чтобы поймать, освободите руки и повернитесь лицом к другу.',
        'Buy a balloon at the sweet shop on Yubileynaya and play catch. Face the thrower with empty hands to catch it.'),
      tr('Разложите кубики рядом, чтобы собрать слово. Цельтесь в кубик, чтобы поставить следующий сверху.',
        'Put letter blocks down side by side to spell a word. Aim at a block to stack the next one on top.'),
    ]],
    ['home', tr('Дома', 'At home'), 'home-tea', 'tap', [
      tr('В магазинах можно купить еду и напитки: посмотрите на полку, потом съешьте или выпейте покупку где угодно.', 'You can buy food and drinks in the shops: look at a shelf, then eat or drink wherever you like.'),
      tr('За игрушками загляните в «Умку» или на второй этаж «Солнышка». В кондитерской у двери стоят букеты для друзей.',
        'Find toys at Umka and upstairs at Solnishko. Pick up roses for a friend by the sweet shop door.'),
      tr('В квартире на Новостроек, 4 посмотрите на плиту. Если в рюкзаке есть продукты для нескольких блюд, выберите, что приготовить. У чайника можно наполнить термос.',
        'Face the stove at 4 Novostroyek. If your ingredients make several dishes, choose what to cook. Refill your thermos at the kettle.'),
      tr('В той же квартире работают телевизор и компьютер: порисуйте или сыграйте в «Сапёра».', 'The TV and the computer in the same flat both work: draw a picture or play Minesweeper.'),
      tale ? tr('Посмотрите на магнитофон на столе. Если в рюкзаке есть подходящая деталь, её можно установить на месте.',
        'Look at the cassette player on the desk. If you have a matching part in your bag, you can fit it there.')
        : tr('Радиодетали валяются у мусорных баков. Подойдите к магнитофону на столе, чтобы установить подходящую деталь из рюкзака.',
          'Radio parts lie about by the bins. At the cassette player on the desk you can fit a matching part from your bag.'),
      ...tale ? [] : [
        tr('Всё, что вы сдвинули, положили или построили, останется на месте и в следующий раз. Захотите вернуть всё как было — лягте на кровать в квартире и поспите до утра или выберите «Вернуть всё на места» в меню.', 'Whatever you have moved, put down or built is still there the next time you come. To put everything back, lie down on a bed in the flat and sleep until morning, or choose Put everything back in the menu.'),
        tr('В меню погоды есть «Новый год» с ёлкой и салютом.', 'The season menu has a New Year event with a tree and fireworks.'),
      ],
    ]],
    ['walk', tr('Азбука', 'Basics'), 'walk', 'walk', [
      ...tale ? [
        tr('В одиночку инвентарь ставит время на паузу. С друзьями часы общие и продолжают идти.',
          'Inventory pauses the clock when you’re alone. With friends the clock keeps running for everyone.'),
        tr('Чтобы поспать, лягте на кровать или выберите «Уснуть» в меню. Если вы вместе, друзья должны согласиться.',
          'Lie down on a bed or choose Sleep in the menu. When playing together, everyone must agree.'),
        tr('Заметили что-то интересное? Освободите руку и укажите друзьям на находку.',
          'Spotted something? Free up a hand to point it out to friends.'),
        tr('Надетые вещи освобождают место в рюкзаке. Нажмите «Эффекты», чтобы увидеть в зеркальце травмы и бонусы снаряжения.',
          'Equipping an item frees up bag space. Select Status effects to see injuries and gear bonuses in the pocket mirror.'),
        tr('Если идёт кровь, посмотрите под ноги и перевяжите порез. Перекус поможет восстановить силы на ходу. Домашний чай и горячая еда действуют дольше.',
          'If you are bleeding, look down at your feet to use a dressing. A snack helps you recover as you walk. Tea from home or a cooked meal lasts longer.'),
      ] : [],
      tr('Кошки и секреты — в телефоне. У кошки можно выбрать угощение из рюкзака. Если оно уже в руке, кошка заметит его сразу.',
        'Cats and secrets are in your phone. Near a cat you can choose a treat from your bag. A treat in your hand comes first.'),
      tr('С пакетиком семечек в рюкзаке посмотрите на голубей на земле. Насыпьте горсть и постойте тихо, чтобы слетелись ещё.',
        'With sunflower seeds in your bag, face pigeons on the ground. Scatter a handful and stand still to draw more of them over.'),
      tr('В настройках можно изменить скорость взгляда, поле зрения, громкость и имя, которое видят друзья. Геймпад тоже работает.', 'Settings change how fast you look around, the field of view, the volume and the name friends see. A gamepad works too.'),
    ]],
    ['wild', tr('В лесу', 'Woods'), 'lisichka', 'jump', [
      tr('Летом поспевают ягоды: черника по всему лесу под соснами и ёлками, земляника на опушках, малина у лесных дорожек. Осенью краснеет брусника. На лужайках одуванчики, у сараев лопух. На Юбилейной и Пионерской стоят яблони: нижние яблоки достанете с земли, за верхними подпрыгните или встаньте другу на плечи.', 'Berries ripen in summer: blueberries all over the forest under the pines and firs, strawberries at wood edges, raspberries by forest paths. Lingonberries turn red in autumn. Dandelions grow on lawns and burdock by the sheds. There are apple trees on Yubileynaya and Pionerskaya: pick the low apples from the ground, and jump or stand on a friend’s shoulders for the rest.'),
      tr('У заборов, сараев и канав стоит крапива, она жжётся. Сорвите у тропинки лист подорожника и приложите к руке, как в детстве. Можно приложить и другу.', 'Nettles grow by the fences, sheds and ditches, and they sting. Pick a plantain leaf beside a path and lay it on your hand, as children do. You can lay one on a friend too.'),
      tr('Летом и осенью в лесу растут грибы, осенью их больше: белые, подосиновики, лисички, маслята. Пожарьте их на кухне или на палке у костра. Красный мухомор редкий и ядовитый, им можно только любоваться.', 'Mushrooms grow in the woods in summer and autumn, most of all in autumn: ceps, chanterelles, slippery jacks. Fry them in the kitchen or on a stick over a campfire. The red fly agaric is rare and poisonous, so just admire it.'),
      tr('В лесу лежат упавшие деревья, валуны и пни: через них можно перешагнуть, залезть на них или присесть отдохнуть. Кое-где дерево упало через ручей, и по нему можно перейти.', 'Fallen trees, boulders and stumps lie in the forest: step over them, climb on top or sit down for a rest. Here and there a tree has fallen across a brook, and you can cross on it.'),
    ]],
    ['water', tr('У воды', 'Fishing'), 'udochka', 'cast', [
      tr('Удочки продают в «Вулкане» и «Эвересте». Посмотрите на воду или лунку. Удочка может лежать в рюкзаке. Когда поплавок уйдёт под воду, подсекайте. У самого берега можно отпустить и рыбу из рюкзака. Зимой ищите лунки у Окунёвки, на пруду у Зелёной улицы и ниже дороги к церкви.',
        'Vulkan and Everest sell fishing rods. Face the water or an ice hole with a rod in your bag. Strike when the float goes under. At the water’s edge you can also release a fish from your bag. Winter holes are at Okunovka, the pond by Zelyonaya Street and below the road to the church.'),
      tr('Зайдите в озеро, чтобы поплыть. Зимой по льду можно ходить, но он скользкий.', 'Walk into a lake to swim. In winter you can cross the ice, but it is slippery.'),
    ]],
    ['climb', tr('Высота', 'Climbing'), 'verevka', 'climb', [
      tr('На скалы забираются по уступам: прыгните к полке, на которой можно встать, и руки подтянут вас. Голую стенку не взять: ищите обход, повесьте верёвку или встаньте другу на плечи.', 'Rocks are climbed by their ledges: jump at one with room to stand and your hands pull you up. Nobody gets up a bare wall, so look for a way round, hang a rope or stand on a friend’s shoulders.'),
      tr('На любое дерево в лесу можно залезть. Начните с ёлки: у неё ветки почти от земли. Кольцо у прицела — сила рук, на удобной ветке она возвращается.', 'Any tree in the forest can be climbed. Begin with a spruce: its branches start almost at the ground. The ring round the crosshair is the strength in your arms, and a good branch gives it back.'),
      tr('По лестнице на вышке связи можно подняться на самый верх, оттуда виден весь посёлок. Ещё одна ведёт вверх внутри старой водонапорной башни за школой.', 'A ladder leads to the top of the radio mast, where you can see the whole town. Another one climbs up inside the old water tower behind the school.'),
      tr('На штабеле плит, грузовике или ларьке можно стоять. У железной дороги и на подстанции держитесь подальше от проводов. Ток бьёт и через воздух.',
        'You can stand on a stack of slabs, a lorry or a stall. Keep clear of overhead wires by the railway and at the substation. Electricity can arc through the air.'),
      tr('В «Вулкане» продают верёвку с узлами. Оставьте её в кармане. Посмотрите за край скалы, чтобы привязать верёвку к дереву за спиной. По ней смогут спуститься и подняться все. ' + (touch ? 'Спускаться быстрее — стик до упора.' : 'Спускаться быстрее с Shift.'), 'Vulkan sells a knotted rope. Leave it in your pocket. Look over a cliff with a tree behind you and choose “Tie the rope”. Anyone can climb it. ' + (touch ? 'Push the stick all the way to go down faster.' : 'Hold Shift to go down faster.')),
      tr('На двенадцати вершинах сложены туры из камней, в каждом коробка с тетрадью. Откройте, прочитайте и распишитесь.', 'Twelve tops carry a cairn with a tin and a notebook in it. Open it, read and sign.') +
        (mapped ? tr(' На карте они отмечены треугольниками.', ' The map marks them with triangles.') : ''),
    ]],
    ['winter', tr('Снег', 'Snow'), 'ledyanka', 'crouch', [
      tr('Зимой посмотрите на рыхлый снег у ног, чтобы слепить снежок.', 'In winter, look down at loose snow in a drift to make a snowball.'),
      tr('Из снежка можно скатать ком, а из трёх комов — снеговика. Руки ему сделайте из палок, нос из моркови, глаза из репьёв. Большой ком поднимут только двое.', 'Roll a snowball along the ground until it is big, and stack three of those into a snowman. Use sticks for arms, a carrot for the nose and burs for the eyes. It takes two people to lift a big one.'),
      tr('Ледянку можно купить в «Вулкане» или найти на горке. Остановитесь и посмотрите вниз по склону, чтобы сесть. Оттолкнитесь, когда будете готовы. ' +
        (hand === 'keys' ? 'A и D — поворачивать, S — тормозить.' : 'Стик в сторону — поворачивать, назад — тормозить.') + ' Сзади можно прицепиться к другу или подтолкнуть его.',
        'Buy a snow slider at Vulkan or find one on a hill. Stand still and look downhill to sit down. Push off when ready. ' +
        (hand === 'keys' ? 'A and D steer, S brakes.' : 'Steer with the stick and pull back to brake.') + ' Walk up behind a friend to join a train or give them a push.'),
    ]],
    ['company', tr('Друзья', 'Friends'), 'sparklers', 'throw', [
      tr('Кнопка «Вместе» приглашает на прогулку до трёх друзей.', 'Together invites up to three friends on your walk.'),
      tr('Всё, что в руке, можно бросить другу: он поднимет.', 'Whatever is in your hand can be thrown to a friend, who can pick it up.'),
      tr('Посмотрите на друга, чтобы передать предмет из руки или угостить чаем из термоса в рюкзаке. В инвентаре выберите «Передать»' + (tale ? ' или нажмите на баланс, чтобы передать рубли.' : '.'),
        'Face a friend to hand over what you’re holding or share tea from a packed thermos. In Inventory, choose Give on an item' + (tale ? ' or tap your balance to give roubles.' : '.')),
      tr('Друг не может залезть на последний уступ? Посмотрите на него сверху и подайте руку.', 'A friend can’t get up the last ledge? Look down at them from the top and give them a hand.'),
      tr('С верхней страховкой не страшно сорваться. Повесьте верёвку, встаньте в шаге от неё и возьмите её в руки, а друг внизу привяжется и полезет по ней.', 'With a rope from above a fall is nothing to fear. Hang one up, stand a pace beside it and take hold of it. Then a friend ties in below and climbs up on it.'),
      tr('Ракеты, огни, петарды и хлопушки бесплатно лежат на втором этаже «Солнышка».', 'Rockets, sparklers, firecrackers and party poppers are free upstairs at Solnishko.'),
      tr('В лесу, у скал и на окраинах спрятаны пять видов редких ракет. Нашли одну? Дождитесь темноты и позовите друзей.', 'Five kinds of rare rockets are hidden in the woods, by the rocks and on the edge of town. When you find one, wait for dark and call your friends.') +
        (tale ? '' : tr(' Утром она снова будет на месте.', ' It returns the next morning.')),
      ...mapped ? [tr('Карта общая, и на ней можно рисовать, каждый своим цветом. Отметьте, где встретиться, проведите дорогу, обведите хорошую скалу.', 'The map is shared, and everybody can draw on it in their own colour. Mark where to meet, draw the way there, circle a good rock.')] : [],
    ]],
  ]
  // Each button shows one short action. Keep the full reference below it.
  const moves = {
    swing: [tr('Раскачаться', 'Pump'), 'W', tr('Стик вперёд', 'Stick up')],
    bike: [tr('Педали', 'Pedal'), 'W', tr('Стик вперёд', 'Stick up')],
    walk: [tr('Идти', 'Walk'), 'WASD', tr('Стик', 'Stick')],
    jump: [tr('Прыжок', 'Jump'), space, 'A'],
    crouch: [tr('Присесть', 'Crouch'), 'C', 'B'],
    climb: [tr('Лезть', 'Climb'), 'W', tr('Стик вперёд', 'Stick up')],
    cast: [tr('Держать и отпустить', 'Hold and release'), click, 'RT'],
    throw: [tr('Бросить', 'Throw'), tr('ПКМ', 'Right-click'), 'LT'],
    tap: [tr('Действие', 'Use'), click, 'RT'],
    hold: [tr('Удерживать', 'Hold'), click, 'RT'],
  }
  function demo(pose) {
    const [verb, key, stick] = moves[pose]
    const input = hand === 'keys' ? keys(key) : hand === 'pad' ? stick : pose === 'bike' || pose === 'swing' || pose === 'climb' ? stick : ''
    const shown = pose === 'walk' && hand !== 'keys' ? 'stick' : pose
    return `<button type="button" class="controlDemo" title="${tr('Повторить показ', 'Replay gesture')}">
      ${gesturePicture(shown)}${input}<span>${verb}</span>${icon(RotateCcw, 13)}</button>`
  }
  topics.sort(([a], [b]) => (b === activity) - (a === activity))
  const buttons = topics.map(([id, title, art], i) =>
    `<button type="button" data-activity="${id}" aria-pressed="${i === 0}" aria-controls="tips-${id}">${itemPicture(art) || gesturePicture(art)}${title}</button>`)
  const panels = topics.map(([id, title, , pose, ideas], i) =>
    `<section id="tips-${id}" aria-label="${title}"${i ? ' hidden' : ''}>${demo(pose)}<ul>${ideas.map(note => `<li>${note}</li>`).join('')}</ul></section>`)
  const guide = `<div class="controlGuide"><div class="activityKeys">${buttons.join('')}</div>${panels.join('')}</div>`
  const rows = list => `<dl>${list.map(([how, what, pose]) => {
    const control = hand === 'touch' && pose
      ? `<button type="button" class="controlDemo" title="${tr('Повторить показ', 'Replay gesture')}">${gesturePicture(pose)}${how}</button>`
      : how
    return `<div><dt>${control}</dt><dd>${what}</dd></div>`
  }).join('')}</dl>`
  const demos = hand === 'touch' ? '' : `<div class="gestureKeys">${demo('walk')}${demo('jump')}${demo('hold')}</div>`
  // Keep the current view first. Other controls and ideas are there when asked for.
  const sections = [
    ['walk', Footprints, tr('Прогулка', 'Walk'), walk],
    ['map', MapIcon, tr('Карта', 'Map'), mapped ? chart : []],
    ['aerial', Box, tr('Вид сверху', '3D view'), tale ? [] : view],
    ['items', Hand, tr('Предметы', 'Items'), items],
    ['pad', Gamepad2, tr('Геймпад', 'Gamepad'), padded],
  ]
  const current = mode === 'photo' ? 'aerial' : mode
  const part = (shape, title, body, open = false) =>
    `<details${open ? ' open' : ''}><summary>${icon(shape, 18)}${title}${icon(ChevronDown, 16)}</summary>${body}</details>`
  const sheet = sections.filter(([, , , list]) => list.length)
    .sort(([a], [b]) => (b === current) - (a === current))
    .map(([id, shape, title, list]) => part(shape, title, (id === 'walk' ? demos : '') + rows(list), id === current))
  sheet.push(part(Sparkles, tr('Чем заняться', 'Things to try'), guide))
  return `<h2>${tr('Управление', 'Controls')}</h2><div class="sheet">${sheet.join('')}</div>`
}

export function controlDemos(modal, example) {
  const sheet = modal.querySelector('.sheet')
  // Action labels can contain another player's name. Keep them plain text.
  if (example?.label) for (const row of sheet.querySelectorAll('[data-walk-action]')) {
    const verb = document.createElement('b')
    verb.textContent = example.label
    row.replaceChildren(verb)
    if (example.more) row.append(tr(' · зажмите для выбора', ' · hold for other choices'))
  }
  sheet.onclick = event => {
    const button = event.target.closest('[data-activity], .controlDemo')
    if (!button) return
    const chosen = button.dataset.activity
    if (!chosen) {
      for (const animation of button.querySelector('.walkPicture').getAnimations({ subtree: true })) {
        animation.currentTime = 0
        animation.play()
      }
      return
    }
    for (const b of sheet.querySelectorAll('[data-activity]')) b.setAttribute('aria-pressed', String(b === button))
    for (const panel of sheet.querySelectorAll('.controlGuide section')) panel.hidden = panel.id !== 'tips-' + chosen
  }
}
