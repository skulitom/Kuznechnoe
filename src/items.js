import { Hook, Spool } from './strandIcons.js'
import { presents, giftNote } from './presents.js'
import { folderName, paperNames } from './paperPlan.js'
import { Backpack, Balloon, Baby, Ear, Flashlight, Watch, Truck, Shapes, Footprints, Hand, HardHat, Shirt, ShieldCheck, FileText, BoomBox, CloudSun, MapPinned, Radio, CassetteTape, CircuitBoard, FishingRod, Apple, Bean, Carrot, Coffee, CookingPot, EggFried, Fish, Nut, Salad, Soup, Volleyball, Wheat, Send, NotebookText, Disc3, Bell, Tornado, Droplets, CircleDashed, Lollipop, CakeSlice, Binoculars, Bomb, Candy, Cherry, Cookie, Croissant, CupSoda, Flame, Flower, Grape, Ham, IceCreamCone, Leaf, Megaphone, Milk, PartyPopper, Rocket, Trash2, Snowflake, Sparkles, SprayCan, FlameKindling } from 'lucide'
import { crackerIds, crackerKinds } from './crackerPlan.js'
import { treats } from './cookPlan.js'
import { food, isDish, isRest, keeps, left } from './foodPlan.js'
import { findOrder, isFind, mouthful } from './foragePlan.js'
import { apparelName, packedApparel } from './apparel.js'
import { story } from './gameMode.js'
import { recoveryNote } from './provisions.js'
import { Mushroom } from './mushroomIcon.js'
import { goodMushrooms, isMushroom } from './mushroomPlan.js'
import { fishIds, isFish, rodId } from './fishPlan.js'
import { toolOf } from './fitPlan.js'
import { dialId } from './dialPlan.js'
import { hookId, wireId } from './strandTools.js'
import { mapperId } from './mapperPlan.js'
import { isPart, partIds } from './partPlan.js'
import { Disc } from './discIcon.js'
import { Sled } from './sledIcon.js'
import { Rope } from './ropeIcon.js'
import { ropeId } from './ropePlan.js'
import { discId, sledId } from './sledPlan.js'
import { Plantain } from './plantainIcon.js'
import { Petard } from './petardIcon.js'
import { popperId } from './popperPlan.js'
import { isRare, rareIds } from './rarePlan.js'
import { tr } from './language.js'
import { heldItem, slotKeys, slotOf } from './pocket.js'
import { inPockets } from './wornTools.js'
import { cassettes, deckId } from './tapeList.js'
import { cans } from './sprayPlan.js'

// One line on what each thing does. The words suit a click and a tap alike.
const kinds = {
  ...Object.fromEntries(Object.entries(paperNames).map(([id, name]) => [id, [FileText, name, ['', ''], '#f1d398']])),
  lens: [Binoculars, ['Бинокль', 'Binoculars'], ['Приближает вид, а колесом или двумя пальцами — ещё ближе. Нажмите ещё раз, чтобы опустить.', 'Brings the view closer, and the wheel or two fingers bring it closer still. Press again to lower them.']],
  rockets: [Rocket, ['Ракеты', 'Rockets'], ['Поставьте на улице и подожгите фитиль.', 'Stand one outside, then light its fuse.']],
  sparklers: [Sparkles, ['Бенгальские огни', 'Sparklers'], ['Зажгите и удерживайте, чтобы рисовать на снегу.', 'Light one, then hold to draw on snow.']],
  snowball: [Snowflake, ['Снежок', 'Snowball'], ['Прицельтесь и бросьте. Растает после зимы.', 'Aim and throw. It melts after winter.']],
  petards: [Petard, crackerKinds.petards.name, ['Чиркните о коробок и бросьте.', 'Strike it on the box, then throw.']],
  owls: [Bomb, crackerKinds.owls.name, ['Подожгите фитиль и бросьте.', 'Light the fuse, then throw.']],
  berries: [Cherry, ['Земляника', 'Strawberries'], ['Душистая, как в детстве. Можно съесть.', 'Sweet, like summers at grandma’s. Good to eat.'], '#ff7466'],
  blueberries: [Grape, ['Черника', 'Blueberries'], ['Можно съесть. Язык станет фиолетовым!', 'Good to eat. Your tongue will turn purple!'], '#6f8dff'],
  raspberries: [Cherry, ['Малина', 'Raspberries'], ['Сладкая, хоть на варенье. Можно съесть.', 'Sweet enough for jam. Good to eat.'], '#f0559a'],
  lingonberries: [Cherry, ['Брусника', 'Lingonberries'], ['Кислая, с горчинкой. Поспевает вместе с грибами.', 'Tart and a little bitter. Ripe when the mushrooms are.'], '#e8484f'],
  burs: [Leaf, ['Репьи', 'Burs'], ['Бросьте в друга, и репей прицепится.', 'Throw one at a friend and it sticks.'], '#9ac46a'],
  leaves: [Plantain, ['Подорожник', 'Plantain'], ['В детстве лист прикладывали к больному месту. Приложите и вы: себе или другу.', 'As children we laid a leaf on whatever hurt. Try it, for yourself or a friend.'], '#8fce5d'],
  clocks: [Flower, ['Одуванчики', 'Dandelions'], ['Подуйте, и семена разлетятся.', 'Blow, and the seeds fly off.'], '#f4f1e2'],
  sticks: [FlameKindling, ['Палки', 'Sticks'], ['Сложите костёр или выберите «Соединить», чтобы насадить на палку съедобный гриб, рыбу, сосиску или ржаной хлеб.', 'Build a campfire or use Combine to put an edible mushroom, fish, sausage or rye bread on a stick.'], '#cfa36c'],
  ...Object.fromEntries(cans.map(({ id, paint, name }) => [id, [SprayCan, name,
    ['Удерживайте и ведите по стене. Краска держится, пока открыта страница.', 'Hold and sweep along a wall. The paint stays until you reload the page.'],
    '#' + paint.toString(16).padStart(6, '0')]])),
}

// A picture for each kind of food from the shops, by its place on the shelves.
const shelves = [
  [IceCreamCone, '#bfe6f5', 'lasunka vafli sovcup stakan leningrad lakomka kopeek fruktovoe'],
  [Croissant, '#e2a257', 'borodinsky darnitsky nareznoy kirpich bublik vatrushka bulochka pirozhok sloyka cheburek pryanik'],
  [Apple, '#8fce5d', 'semerenko aport mandarin lemon tomato cucumber pepper'],
  [Carrot, '#f29a4a', 'carrot'], [Salad, '#a9cf6a', 'cabbage kapusta ogurtsy lecho kabachok home-olivier'], [Nut, '#d9a35f', 'potato onion fistashki arahis'], [Cherry, '#c0476a', 'beet jam home-kisel kisel'],
  [Bean, '#a5c654', 'goroshek kukuruza'], [Fish, '#8fbfd8', 'shproty kilka saira tresk seld skumbria ikra ikorka turist polosatik kalmar'], [Ham, '#f2918a', 'tushonka sosiski salo vetchina'],
  [Coffee, '#d69a5c', 'slon tea36 krasnodar nuri beseda ivan maisky romashka yarlyk indian pele nescafe jockey tsikory yachmen home-tea home-coffee home-barley home-cocoa'],
  [Wheat, '#e3c27a', 'gerkules grechka ris manka makfa perya shebek muka'], [Soup, '#f0b264', 'doshirak kurochka rollton bigbon home-noodles home-borsch home-shchi home-oats home-semolina'],
  [CookingPot, '#e9dcc0', 'russkie sibirskie vareniki home-pelmeni home-vareniki home-buckwheat home-rice home-pasta home-peppers'], [Flame, '#f0a860', 'fire-bread fire-sausage fire-potato'], [EggFried, '#f3c65a', 'home-pancakes home-potatoes'],
  [Mushroom, '#d99a5b', goodMushrooms.join(' ') + ' home-mushrooms fire-mushroom'], [Mushroom, '#ff5f4a', 'muhomor'],
  [FishingRod, '#d9a860', rodId], [Sled, '#ef6a56', sledId], [Disc, '#ff5a6b', discId], [Rope, '#f0785a', ropeId], [Fish, '#a9c48a', fishIds.join(' ')], [Fish, '#e0a05a', 'fire-fish fire-chunks'],
  [Candy, '#f08bb8', 'rafinad honey'], [Coffee, '#8fb6a0', 'thermos flask-tea'], [Megaphone, '#d5dadd', 'whistle'], [CircuitBoard, '#7fc08a', partIds.join(' ')], [Volleyball, '#f0705f', 'myach'],
  [Rocket, '#f0c257', rareIds[0]], [Rocket, '#b7e45e', rareIds[1]], [Rocket, '#ff7fae', rareIds[2]], [Rocket, '#a79cff', rareIds[3]], [Rocket, '#cfe8ff', rareIds[4]],
  [PartyPopper, '#ff7d6b', popperId], [NotebookText, '#8fc49a', 'tetrad'], [Send, '#e8eef2', 'samolyotik'], [Disc3, '#ff9d4a', 'tarelka'], [Bell, '#ef5b4c', 'nevalyashka'], [Tornado, '#f0c23a', 'yula'], [CircleDashed, '#a9d8f5', 'puzyri'], [Droplets, '#5fc3ea', 'pistolet'],
  [Lollipop, '#f0729c', 'ledenets'], [Croissant, '#c98d4e', 'kalitka'], [Soup, '#e8b04a', 'uha'], [CakeSlice, '#8b7fd6', 'chernichnik home-pie'], [CakeSlice, '#f3e3c0', 'slivochnaya'], [CupSoda, '#d8344f', 'mors'], [Coffee, '#c79a3a', 'travyanoy'],
  [Salad, '#e0b92f', 'gorchitsa'], [Salad, '#eee6cd', 'hren'], [Salad, '#e0533a', 'dip-salsa'], [Salad, '#7ea2e0', 'dip-ranch'],
  [Ham, '#f2918a', 'druzhba volna yantar viola rossiysky gollandsky kosichka doktor lyubit molochnaya servelat krab'],
  [Milk, '#eef3f7', 'treugolnik steklo kefirchik prosto domik petmol piskar finkefir ryazhenka snezhok smetana tvorog massa chudo rastishka syrok aleksandrov sgush varenka kakao'],
  [Candy, '#f08bb8', 'alenka babaev vdohnov mishka shapochka belochka karakum korovka klyuchik barbaris ptichka zefir limon halva gematogen askorbinka sever lastochka burevestnik shkolnye trufel grilyazh gusi rakovye kiskis monpanse kozinaki shcherbet pastila petushok'], [Cherry, '#d8543f', 'shipovnik'],
].flatMap(([shape, colour, ids]) => ids.split(' ').map(id => [id, [shape, colour]]))
const pictures = new Map(shelves)
const giftIcons = { balloon: Balloon, block: Shapes, box: Shapes, book: NotebookText, bear: Baby, truck: Truck, flowers: Flower, pail: Shapes, doll: Baby, rings: Shapes, nest: Baby }
for (const [id, { kind, color }] of Object.entries(presents)) pictures.set(id, [giftIcons[kind], '#' + color.toString(16).padStart(6, '0')])
pictures.set(deckId, [BoomBox, '#e9b36a'])
pictures.set(hookId, [Hook, '#86b0c2'])
pictures.set(wireId, [Spool, '#da8865'])
pictures.set(dialId, [CloudSun, '#8fc3b1'])
pictures.set(mapperId, [MapPinned, '#8fc3b1'])
for (const { id, color } of cassettes) pictures.set(id, [CassetteTape, '#' + color.toString(16).padStart(6, '0')])
// What the old favourites remind people of.
const tastes = {
  buratino: ['Газировка в нос! Как на дне рождения', 'Bubbles up the nose! Just like a birthday'],
  tarhun: ['Зелёный, как и положено', 'Green, just as it should be'],
  treugolnik: ['Главное — не сжимать пакет', 'The trick is not to squeeze the carton'],
  kruzhka: ['Холодный, прямо из бочки!', 'Cold, straight from the barrel!'],
  gazirovka: ['С двойным сиропом!', 'With a double shot of syrup!'],
  alenka: ['Та самая, с того же фантика', 'The very one, in the same old wrapper'],
  korovka: ['Тянется и тает', 'Chewy outside, melting inside'],
  sever: ['Из Ленинграда, с белым медведем', 'From Leningrad, with the white bear on the paper'],
  kiskis: ['Не прожевать! А кошки на него не идут', 'Sticks your teeth together. Cats do not come to it'],
  petushok: ['Как с ярмарки', 'Just like from the fair'],
  rakovye: ['Хрустят, а внутри мягкие', 'Crunchy, with a soft middle'],
  monpanse: ['Баночку потом под пуговицы', 'The tin is for buttons afterwards'],
  tort: ['Без него не обходился ни один праздник', 'No party was complete without one'],
  gematogen: ['Полезный! Так говорили в аптеке', 'Good for you! So the chemist always said'],
  semechki: ['Себе и голубям', 'For you and the pigeons'],
  askorbinka: ['Кисленькая! Бабушка выдавала по одной', 'Nice and tart! Grandma gave them out one at a time'],
  shipovnik: ['Густой и сладкий, почти варенье', 'Thick and sweet, almost like jam'],
  lemon: ['Ой, кисло!', 'Oh, that’s sour!'],
  borodinsky: ['Пахнет кориандром', 'It smells of coriander'],
  nareznoy: ['Горбушка — самое вкусное', 'The crust is the best part'],
  pirozhok: ['С капустой! Почти как у бабушки', 'Cabbage! Almost as good as grandma’s'],
  cheburek: ['Осторожно, сок!', 'Careful, it’s juicy!'],
  stakan: ['Пломбир, как в детстве', 'Ice cream just like in childhood'],
  lasunka: ['Пломбир, как в детстве', 'Ice cream just like in childhood'],
  kopeek: ['Пломбир, как в детстве', 'Ice cream just like in childhood'],
  carrot: ['Хрустит, будто только что с грядки', 'Crunchy, as if just pulled from the ground'],
  onion: ['До слёз!', 'It brings tears to the eyes!'],
  turist: ['Самое вкусное — у костра', 'Best eaten by a campfire'],
  kabachok: ['На чёрный хлеб — и готово', 'Spread it on black bread'],
  rafinad: ['Вприкуску с чаем', 'One lump between the teeth, then a sip of tea'],
  kisel: ['Грызть сухим вкуснее всего. Можно и сварить дома', 'Best of all chewed dry. You can cook it at home, too'],
  doshirak: ['Можно грызть сухим, а дома залить кипятком', 'Crunch it dry, or pour boiling water on it at home'],
  [popperId]: ['Направьте вверх и дёрните за верёвочку. Раздайте друзьям и хлопните вместе', 'Point it up and pull the string. Hand them round and pop them together'],
  [hookId]: ['Цепляйтесь за синие кольца. Друг тоже может стать опорой, если присядет лицом к вам', 'Catch a blue ring to reel yourself in. A friend can give you an anchor by crouching to face you'],
  [wireId]: ['Красные клеммы у гаражей, на болоте и в карьере. Наведите на одну и нажмите. Второй конец провода обучен', 'Fire at red terminals by the garages, marsh or quarry. The other end of the wire is fully trained'],
  [dialId]: ['Прогноз точен до секунды. При условии, что вы сами выберете погоду', 'Accurate to the second. Provided you choose the weather yourself'],
  [mapperId]: ['Закрепи карту и выбери метку, чтобы телепортироваться туда, где уже был.', 'Equip the map and pick a pin to teleport to a place you’ve visited.'],
  [deckId]: ['Нажмите, чтобы включить или остановить. Поставьте его где угодно, хоть на пляже, и музыку услышат все', 'Press to play or stop. Stand it anywhere, the beach included, and everybody hears the music'],
  'tape-guitar': ['Тихо, чтобы не перекричать костёр', 'Quiet enough to hear the fire'],
  'tape-waltz': ['Под неё хорошо смотреть на воду', 'Good for looking out over the water'],
  'tape-dance': ['Как в субботу в Доме культуры', 'Like a Saturday night at the House of Culture'],
  'tape-kantele': ['Старые карельские струны, записано на скале', 'Old Karelian strings, recorded on a rock'],
  'tape-train': ['Для тех, кто дремлет у окна', 'For those who doze by the window'],
  'tape-cat': ['Проверено на всех кошках двора', 'Tested on every cat in the yard'],
  'tape-moon': ['Инструментальная музыка будущего', 'Instrumental music of the future'],
  'tape-eight': ['Уровень пройден! Осталось ещё три жизни', 'Level complete! Three lives left'],
  'tape-rain': ['На улице сыро, а внутри тепло', 'Wet outside, warm inside'],
  myach: ['Бросьте, и он поскачет', 'Throw it and watch it bounce'],
  tetrad: ['Из каждого листа выйдет самолётик', 'Every page makes a paper plane'],
  samolyotik: ['Запустите. Лучше всего с крыши!', 'Send it flying. Best of all from a roof!'],
  tarelka: ['Летит далеко. Кидайте другу', 'It flies a long way. Throw it to a friend'],
  nevalyashka: ['Как ни бросай, встанет и зазвенит', 'However it lands, it stands up and chimes'],
  yula: ['Бросьте на пол, и она загудит', 'Drop it on the floor and it hums'],
  puzyri: ['Удерживайте, чтобы дуть дольше', 'Hold to keep blowing'],
  pistolet: ['Удерживайте, чтобы брызгать. Вода не кончается', 'Hold to squirt. It never runs dry'],
  ledenets: ['Из банки на прилавке, как в детстве', 'From the jar on the counter, just like in childhood'],
  kalitka: ['Ржаная корочка, а внутри картошка', 'A rye crust with potato inside'],
  uha: ['Из ладожской рыбы, с дымком', 'Ladoga fish, with a little smoke in it'],
  chernichnik: ['Черника из здешнего леса', 'Blueberries from the woods round here'],
  slivochnaya: ['Сливки обязательно останутся на носу', 'You will get cream on your nose'],
  mors: ['Кисленький, из лесной клюквы', 'Nice and sharp, from forest cranberries'],
  travyanoy: ['Иван-чай, мята и чабрец', 'Fireweed, mint and thyme'],
  gorchitsa: ['Ложкой?! До слёз!', 'By the spoon?! It brings tears to the eyes!'],
  hren: ['Прошибает до макушки!', 'It goes right up your nose!'],
  thermos: ['Чай ещё горячий. Налейте другу', 'The tea is still hot. Pour some for a friend'],
  whistle: ['Свистните, и друзья услышат, где вы', 'Blow it, and friends will hear where you are'],
  'home-tea': ['В подстаканнике, как в поезде', 'In a glass holder, like on the train'],
  'home-barley': ['Как в школьной столовой', 'Just like in the school canteen'],
  'home-borsch': ['Со сметаной!', 'With sour cream!'],
  'home-pancakes': ['Горячие, с маслом!', 'Hot, with butter!'],
  'home-potatoes': ['С корочкой и лучком', 'Crisp at the edges, with onion'],
  'fire-bread': ['Подержите над огнём, пока не подрумянится', 'Hold it over the fire until it browns'],
  'fire-sausage': ['Подержите над огнём, пока не зашкворчит', 'Hold it over the fire until it sizzles'],
  'fire-potato': ['Горячая, прямо из золы!', 'Hot, straight from the ashes!'],
  'home-mushrooms': ['С лучком и сметаной! Сами собирали', 'With onion and sour cream! You picked them yourself'],
  ledyanka: ['На горке нажмите, чтобы сесть, и ещё раз, чтобы поехать. Сядьте за другом, и получится паровозик', 'Press at the top of a hill to sit down, and again to go. Sit down behind a friend to make a train'],
  sanki: ['На горке нажмите, чтобы сесть, и ещё раз, чтобы поехать. Друг может сесть сзади', 'Press at the top of a hill to sit down, and again to go. A friend can sit behind'],
  verevka: ['Посмотрите за край обрыва, оставив дерево за спиной. Выберите «Привязать верёвку» прямо из кармана. Снять её можно у дерева', 'Look over a cliff with a tree behind you. Choose “Tie the rope” straight from your pocket. Take it back at the tree'],
  udochka: ['E у воды — забросить, у лунки — опустить леску. Для дальнего заброса возьмите удочку и удерживайте кнопку', 'Press E by water to cast or at an ice hole to lower the line. For a longer cast, hold the rod and wind up'],
  'fire-fish': ['Подержите над огнём, пока кожа не подрумянится', 'Hold it over the fire until the skin browns'],
  'fire-chunks': ['Подержите над огнём, пока не подрумянятся', 'Hold them over the fire until they brown'],
  'fire-mushroom': ['Подержите над огнём, пока не подрумянится', 'Hold it over the fire until it browns'],
  muhomor: ['Красивый, но ядовитый! Только любоваться', 'Pretty, but poisonous! Only to look at'],
  'home-semolina': ['Без комочков! С вареньем', 'No lumps! With jam'],
  'home-olivier': ['Как на Новый год!', 'Just like at New Year!'],
  'home-pie': ['Краешек подрумянился, серединка ещё тёплая', 'Brown at the edges, still warm in the middle'],
  'home-peppers': ['С рисом и подливкой', 'With rice and gravy'],
  goroshek: ['Вкусный и сам по себе, и в оливье', 'Good by itself, and in Olivier salad'],
  pepper: ['Хрустит! А можно начинить рисом на кухне', 'Crunchy! Or stuff it with rice in the kitchen'],
}
// The name of anything one can pick, buy or cook.
export const titleOf = id => tr(...(apparelName(id) ?? kinds[id]?.[1] ?? food(id).name))
// This text is also visible in the right-click menu. Only describe
// what a walker can handle here. Inspect keeps the individual field notes.
function firstImpression(id, bag) {
  if (id === hookId) {
    if (bag.knows?.('hook')) return ['Кольцо остаётся на месте. Подтягивает меня', 'The ring stays put. I get reeled in']
    return ['На синей рукоятке две шерстяные петельки. Одна совсем короткая',
      'Two loops of wool on the blue handle. One is very short']
  }
  if (id === wireId) {
    if (bag.knows?.('wire')) return ['Попадаю в одну клемму. Провод сам находит вторую', 'Hit one contact. The wire finds the other']
    return ['Сзади на катушке латунная пластинка. Держится на четырёх винтах',
      'A brass plate on the back of the reel, held by four screws']
  }
  if (id === mapperId && !bag.knows?.('map')) return ['На стекле мои следы. Даже там, где я шёл без карты',
    'My trail is on the glass. Even the part I walked without a map']
  if (id === dialId && !bag.knows?.('updraft')) return ['Часы, облако и листок на одной шкале. Красная кнопка отполирована до блеска',
    'A clock, a cloud and a leaf on one scale. The red button is polished smooth']
  if (id === dialId) return ['У каждой детали свой прогноз. Зонтик не прилагается',
    'A separate forecast for each part. Umbrella sold separately']
}

function recoveryHint(id) {
  const note = story() && recoveryNote(id)
  return note ? ' ' + tr(...note) : ''
}
export function foodItem(id, bag) {
  const { name, way, portions: all } = food(id), rest = left(id, bag.portions(id)) - keeps(id), portions = all - keeps(id), amount = bag.amount(id)
  const [shape, colour] = pictures.get(id) ?? (way === 'drink' ? [CupSoda, '#ffb04d'] : [Cookie, '#e8bd72'])
  const noodles = ['kurochka', 'rollton', 'bigbon'].includes(id) ? 'doshirak' : id
  const label = story() && firstImpression(id, bag) || tastes[noodles] || giftNote[presents[id]?.kind]
  const taste = (id !== 'thermos' || rest) && label && tr(...label).replace(/[^!.]$/, '$&.')
  const plain = id === 'thermos' ? tr('Пустой. Чай можно заварить на кухне в доме Новостроек, 4.', 'Empty. Brew more tea in the kitchen at 4 Novostroyek.')
    : isMushroom(id) ? tr('Пожарьте на кухне в доме Новостроек, 4, или на палке у костра.', 'Fry it in the kitchen at 4 Novostroyek, or on a stick over a campfire.')
    : isRare(id) ? tr('Редкая! Поставьте её на улице, когда стемнеет, и подожгите фитиль. Лучше позовите друзей.', 'A rare one! When it is dark, stand it outside and light the fuse. Better with friends.')
    : isPart(id) ? tr('Из старого радио или телевизора. Может, ещё куда-нибудь подойдёт.', 'From an old radio or television. It may still fit something.')
    : isFish(id) ? tr('Зажарьте на палке у костра или отпустите в озеро.', 'Roast it on a stick over a campfire, or let it go in a lake.') + (treats.has(id) ? tr(' Кошки тоже любят.', ' Cats like it too.') : '')
    : way === 'cook' ? tr('Готовьте на кухне в доме Новостроек, 4.', 'Cook it in the kitchen at 4 Novostroyek.')
    : isDish(id) && way === 'bag' ? tr('Сами приготовили!', 'You made it yourself!')
      : treats.has(id) ? tr('Можно съесть или угостить кошку.', 'Good to eat, or to share with a cat.')
        : way === 'drink' ? tr('Можно выпить.', 'Good to drink.') : tr('Можно съесть.', 'Good to eat.')
  return { id, shape, colour, name: tr(...name), count: amount > 1 ? amount : null, rest, portions, food: true, taste,
    use: (taste ?? plain) + (rest ? recoveryHint(id) : '') +
      (rest && rest < portions ? ' ' + tr(`Осталось ${rest} из ${portions}.`, `${rest} of ${portions} left.`) : '') }
}

// Things that share a number, by what they are together.
const together = {
  papers: folderName,
  rests: ['Пустые упаковки', 'Empties'],
  mushrooms: ['Грибы', 'Mushrooms'],
  fish: ['Рыба', 'Fish'],
  parts: ['Радиодетали', 'Radio parts'],
  rares: ['Редкие ракеты', 'Rare rockets'],
  tapes: ['Кассеты', 'Cassettes'],
}
export const shared = slot => slot in together
export const kindName = slot => tr(...together[slot])
// What a click does with food, for a button that does it straight away.
const verbs = { drink: ['Выпить', 'Drink'], bite: ['Съесть', 'Eat'], bag: ['Съесть', 'Eat'], blow: ['Свистнуть', 'Blow it'] }
export function verbOf(id, bag) {
  if (mouthful[id]) return tr(...verbs.bag)
  const way = food(id)?.way
  return way in verbs && bag.portions(id) > keeps(id) ? tr(...verbs[way]) : null
}

const apparelShape = { head: HardHat, coat: Shirt, hands: Hand, legs: ShieldCheck, feet: Footprints, back: Backpack, watch: Watch, light: Flashlight, ear: Ear }

// Everything on the player, in the order of the number keys. This also gives new
// things their numbers. Whatever has none, because all ten are taken, comes last.
export function carried(s, bag, settle = true) {
  const held = heldItem(s)
  const count = {
    ...Object.fromEntries((bag.papers ?? []).map(id => [id, 1])),
    lens: bag.lenses,
    rockets: bag.rockets,
    sparklers: bag.sparklers,
    snowball: s.hasSnowball ? 1 : 0,
    ...Object.fromEntries(crackerIds.map(id => [id, bag.crackers(id)])),
    ...Object.fromEntries(cans.map(({ id }) => [id, bag.cans.has(id) ? 1 : 0])),
    ...Object.fromEntries(findOrder.map(id => [id, s[id] || 0])),
  }
  const stacks = id => ['rockets', 'sparklers'].includes(id) || crackerIds.includes(id) || isFind(id) || (id === 'lens' && bag.lenses > 1)
  // The last sparkler is still in the hand while it burns.
  const here = Object.keys(count).filter(id => count[id] || held === id || (id === 'rockets' && s.planted?.length))
  const all = here.map(id => {
    const [shape, name, use, colour] = kinds[id]
    return { id, shape, name: tr(...name), use: tr(...use) + recoveryHint(id), colour, count: stacks(id) ? count[id] : null, held: held === id }
  })
  for (const id of bag.foods()) {
    // With a part in it, it is something else.
    const tool = id === deckId && toolOf(id, s.deck?.fit)
    all.push({ ...foodItem(id, bag), held: s.food === id, ...tool && { name: tr(...tool.name) },
      ...tool?.far && { shape: Radio, use: bag.knows?.('signal')
        ? tr('Когда лента стоит, глазок показывает силу сигнала.', 'With the tape stopped, the lamp shows signal strength.')
        : tr('Красный огонёк у клавиш. Рядом ещё один глазок, зелёный.', 'A red light by the keys. A second eye in green.') } })
  }
  // Preserve the identity of each empty, including bottles of different
  // drinks. They share one shortcut and take no ordinary pocket space.
  for (const id of bag.rests()) {
    const n = bag.amount(id), empty = food(id)
    all.push({ id, held: s.food === id, food: true, rest: 1, portions: 1, count: n > 1 ? n : null,
      shape: Trash2, colour: '#b9c2bd', name: tr(...empty.name), source: titleOf(empty.of),
      use: tr('Бросьте в урну или другу.', 'Throw it in a bin, or to a friend.') })
  }
  for (const item of packedApparel(bag)) {
    all.push({ ...item, name: tr(...apparelName(item.id, bag)), shape: apparelShape[item.wear], held: s.apparel === item.id })
  }
  if (settle) bag.settle([...new Set(all.map(i => slotOf(i.id)))])
  const place = i => i.key ? slotKeys.indexOf(i.key) : slotKeys.length
  return all.map(i => ({ ...i, slot: slotOf(i.id), key: bag.slotFor(slotOf(i.id)) })).sort((a, b) => place(a) - place(b))
}

// Worn tools stay in the full list for inspection and item actions. The
// number row, wheel and controller cycle through the same loose stacks.
export function packedCells(entries, bag, worn = Object.values(bag.wornTools())) {
  return entries.filter(item => inPockets(item.id, worn, bag.lenses)).map(item =>
    item.id === 'lens' && worn.includes('lens') ? { ...item, count: bag.lenses - 1 } : item)
}

export const quickItems = (s, bag) => packedCells(pockets(s, bag), bag)

// Keep exact items (even within one quick slot) and treat empty hands as a
// selection. Check stock only on recall: a previous item might have been used.
export function handHistory(s, bag) {
  let current = null, previous = null, temporary = null
  function sync(borrow = false) {
    // The laser is mounted on the open hand and has no inventory slot.
    const next = s.food || heldItem(s) || (s.laserOn ? 'laser' : null)
    // A contextual tool or neck accessory leaves both Q selections intact.
    // Explicitly choosing another item ends the temporary action.
    if (borrow && next !== current) temporary = next
    if (temporary && next === temporary) return
    temporary = null
    if (next === current) return
    previous = current
    current = next
  }
  function recall() {
    sync()
    const id = temporary ? current : previous
    if (!id || id === deckId && bag.receiver) return null
    const present = isRest(id) ? bag.rests().includes(id)
      : carried(s, bag, false).some(i => i.id === id && i.count !== 0)
    return present ? id : null
  }
  // Walking off with a device during a change makes it the new selection.
  function keep() {
    temporary = null
    sync()
  }
  return { sync, recall, keep, get temporary() { return temporary }, clear() { current = previous = temporary = null } }
}

// Never reorder the choices when drawing one. The front of a stack follows
// the hand, then its last explicit pick, then the first item still present.
export function pockets(s, bag, all = carried(s, bag)) {
  const stacks = new Map()
  for (const item of all) {
    if (!stacks.has(item.slot)) stacks.set(item.slot, [])
    stacks.get(item.slot).push(item)
  }
  return Array.from(stacks, ([slot, items]) => {
    if (items.length === 1) return { ...items[0], items }
    const remembered = bag.rememberedItem(slot)
    const top = items.find(i => i.held) ?? items.find(i => i.id === remembered) ?? items[0]
    const count = items.reduce((n, i) => n + (i.count ?? 1), 0)
    return { ...top, items, count, ...(!top.held && { name: kindName(slot) }) }
  })
}
