import { cards, classics, packs, pastryPrices } from './classicRange.js'
import { drinkProtection } from './exposure.js'
import { range } from './marketRange.js'
import { mushrooms, poisonous } from './mushroomPlan.js'
import { parts } from './partPlan.js'
import { fish, rodId, rodPrice } from './fishPlan.js'
import { ropeId, ropePrice } from './ropePlan.js'
import { dialId } from './dialPlan.js'
import { hookId, strandKind, wireId } from './strandTools.js'
import { mapperId } from './mapperPlan.js'
import { deckId, isTape, tapeFoods, tapeIds } from './tapeList.js'
import { discId, discPrice, sledId } from './sledPlan.js'
import { popperId } from './popperPlan.js'
import { pieId } from './berryPie.js'
import { presents } from './presents.js'
import { rareFoods, rareIds } from './rarePlan.js'

// Everything in the shops that a walker can use. Most of it is eaten or drunk
// on the spot. What says `cook` is made into something hot at home, that many
// times over, and those dishes come at the end. A ball is there to `play` with:
// it is thrown. A page of the notebook is made to `fold` into a paper plane, and
// `soap` and `squirt` are bubbles and a water pistol, which never run out.
// Washing powder, oil and beer stay on the shelves.
//
// Each line is an id, the Russian and English names, how it goes down and in
// how many goes. Friends are sent the number of the line, so new goods are
// only ever added at the end.
const menu = `
alenka | шоколад «Алёнка» | Alyonka chocolate | bite 4
babaev | шоколад «Бабаевский» | Babaevsky dark chocolate | bite 4
vdohnov | шоколад «Вдохновение» | Inspiration hazelnut chocolate | bite 4
mishka | конфеты «Мишка косолапый» | Clumsy Bear sweets | bag 6
shapochka | конфеты «Красная Шапочка» | Red Riding Hood sweets | bag 6
belochka | конфеты «Белочка» | Squirrel hazelnut sweets | bag 6
karakum | конфеты «Кара-Кум» | Kara-Kum sweets | bag 6
korovka | конфеты «Коровка» | Korovka milk fudge | bag 6
klyuchik | ирис «Золотой ключик» | Golden Key toffee | bag 6
barbaris | карамель «Барбарис» | Barberry drops | bag 6
sushki | сушки «Малютка» | sushki, little dry bagels | bag 6
ptichka | «Птичье молоко» | Bird’s Milk sweets | bag 6
zefir | бело-розовый зефир | pink and white zefir | bag 6
pryanik | тульский пряник | Tula gingerbread | bite 4
limon | лимонные дольки | lemon jelly slices | bag 6
halva | подсолнечная халва/подсолнечную халву | sunflower halva | bite 4
gematogen | гематоген | hematogen bar | bite 3
buratino | лимонад «Буратино» | Buratino lemonade | drink 4
kremsoda | крем-сода/крем-соду | cream soda | drink 4
sayany | лимонад «Саяны» | Sayany lemonade | drink 4
pepsi | пепси-кола/пепси-колу | Pepsi in a glass bottle | drink 4
borjomi | вода «Боржоми»/воду «Боржоми» | Borjomi water | drink 4
ess4 | вода «Ессентуки № 4»/воду «Ессентуки № 4» | Essentuki No. 4 water | drink 4
ess17 | вода «Ессентуки № 17»/воду «Ессентуки № 17» | Essentuki No. 17 water | drink 4
narzan | вода «Нарзан»/воду «Нарзан» | Narzan water | drink 4
polustrovo | вода «Полюстрово»/воду «Полюстрово» | Polustrovo iron water | drink 6
istochnik | вода «Святой источник»/воду «Святой источник» | Holy Spring water | drink 6
nikola | квас «Никола» | Nikola kvass | drink 6
ochakovo | квас «Очаковский» | Ochakovsky kvass | drink 6
treugolnik | молоко в треугольнике | milk in a paper pyramid | drink 3
steklo | молоко в бутылке | bottled milk | drink 4
kefirchik | кефир в бутылке | bottled kefir | drink 4
prosto | молоко «Простоквашино» | Prostokvashino milk | drink 5
domik | молоко «Домик в деревне» | Village House milk | drink 5
petmol | молоко «Петмол» | Petmol milk | drink 5
piskar | молоко «Пискарёвское» | Piskaryovskoye milk | drink 5
finkefir | кефир в мягком пакете | kefir in a soft pack | drink 4
ryazhenka | ряженка/ряженку | ryazhenka, baked sour milk | drink 4
snezhok | сладкий «Снежок» | Snezhok sweet sour milk | drink 4
smetana | сметана/сметану | sour cream | drink 3
tvorog | творог | tvorog curd | bite 4
massa | творожная масса с изюмом/творожную массу с изюмом | sweet curd with raisins | bite 4
chudo | клубничный йогурт «Чудо» | Chudo strawberry yogurt | drink 3
rastishka | творожок «Растишка» | Rastishka pear curd | drink 3
syrok | глазированный сырок | chocolate curd bar | bite 3
aleksandrov | сырок в тёмном шоколаде | dark chocolate curd bar | bite 3
druzhba | сырок «Дружба» | Druzhba soft cheese | bite 3
volna | сырок «Волна» | Volna soft cheese | bite 3
yantar | плавленый сыр «Янтарь» | Yantar cheese spread | drink 3
viola | плавленый сыр «Виола» | Viola cheese spread | drink 3
rossiysky | сыр «Российский» | Rossiysky cheese | bite 4
gollandsky | сыр «Голландский» | Gollandsky cheese | bite 4
kosichka | копчёный сыр «Косичка» | smoked string cheese | bag 6
doktor | докторская колбаса/докторскую колбасу | Doktorskaya sausage | bite 5
lyubit | любительская колбаса/любительскую колбасу | Lyubitelskaya sausage | bite 5
molochnaya | молочная колбаса/молочную колбасу | milk sausage | bite 5
servelat | сервелат | cervelat sausage | bite 5
krab | крабовые палочки | crab sticks | bag 6
sgush | сгущёнка/сгущёнку | sweet condensed milk | drink 4
varenka | варёная сгущёнка/варёную сгущёнку | caramel condensed milk | drink 4
kakao | какао со сгущёнкой | cocoa condensed milk | drink 4
lasunka | пломбир «Ласунка» | Lasunka ice cream | bite 4
vafli | пломбир на вафлях | ice cream between wafers | bite 4
sovcup | советский пломбир | Soviet ice cream cup | bite 4
stakan | пломбир в стаканчике | ice cream in a wafer cup | bite 4
leningrad | мороженое «Ленинградское» | Leningradskoye ice cream | bite 4
lakomka | мороженое «Лакомка» | Lakomka chocolate ice cream | bite 4
kopeek | мороженое «48 копеек» | 48 Kopeks ice cream | bite 4
fruktovoe | фруктовое мороженое | fruit ice in a paper cup | bite 4
kirieshki | сухарики «Кириешки» | Kirieshki croutons | bag 6
kartofel | «Московский картофель» | Moscow potato straws | bag 6
palochki | кукурузные палочки | sweet corn puffs | bag 6
semechki | семечки | sunflower seeds | bag 6
borodinsky | бородинский хлеб | Borodinsky rye bread | bite 5
darnitsky | дарницкий хлеб | Darnitsky bread | bite 5
nareznoy | нарезной батон | white baton loaf | bite 5
kirpich | белый хлеб | white tin loaf | bite 5
bublik | бублик с маком | poppy seed bublik | bite 4
semerenko | зелёное яблоко | green apple | bite 4
aport | красное яблоко | red apple | bite 4
mandarin | мандарин | mandarin | bite 3
lemon | лимон | lemon | bite 3
tomato | помидор | tomato | bite 3
cucumber | огурец | cucumber | bite 3
vatrushka | ватрушка/ватрушку | vatrushka curd bun | bite 4
bulochka | булочка/булочку | sweet bun | bite 4
pirozhok | пирожок | little pie | bite 3
sloyka | слойка/слойку | puff pastry | bite 4
cheburek | чебурек | cheburek | bite 4
kruzhka | кружка холодного кваса/кружку холодного кваса | mug of cold kvass | drink 4 | 35
soktomat | стакан томатного сока | glass of tomato juice | drink 3 | 30
sokyabloko | стакан яблочного сока | glass of apple juice | drink 3 | 30
sokbereza | стакан берёзового сока | glass of birch sap | drink 3 | 25
dushes | лимонад «Дюшес» | Duchesse pear lemonade | drink 5 | 89
baikal | напиток «Байкал» | Baikal herb soda | drink 5 | 89
tarhun | лимонад «Тархун» | Tarkhun tarragon soda | drink 5 | 89
chernoburatino | лимонад «Буратино» | Buratino lemonade | drink 5 | 89
korochki | сухарики «Три корочки» | Three Crusts croutons | bag 6 | 34
snack-0 | чипсы | potato crisps | bag 6 | 34
snack-2 | сухарики с чесноком | garlic croutons | bag 6 | 34
snack-3 | сухарики с сыром | cheese croutons | bag 6 | 34
snack-4 | сухарики со сметаной и луком | sour cream and onion croutons | bag 6 | 34
juice-mix | сок «Мой», мультифрукт | Moy mixed fruit juice | drink 5
juice-apple | сок «Мой», яблоко | Moy apple juice | drink 5
juice-cherry | сок «Мой», вишня и яблоко | Moy cherry and apple juice | drink 5
juice-pear | сок Global Village, груша | Global Village pear juice | drink 5
juice-orange | сок Global Village, апельсин | Global Village orange juice | drink 5
juice-passion | сок Global Village, мультифрукт | Global Village mixed fruit juice | drink 5
juice-tomato | сок «Красная цена», томат | Red Price tomato juice | drink 5
juice-redApple | сок «Красная цена», яблоко | Red Price apple juice | drink 5
juice-multi | сок «Красная цена», мультифрукт | Red Price mixed fruit juice | drink 5
juice-good | сок «Добрый», витамин | Dobry vitamin juice | drink 5
juice-mango | сок «Добрый», манго | Dobry mango juice | drink 5
juice-garden | сок «Любимый», яблоко | Lyubimy apple juice | drink 5
juice-tropic | сок «Любимый», тропический | Lyubimy tropical juice | drink 5
juice-berry | сок «Любимый», земляника | Lyubimy strawberry juice | drink 5
juice-kuban | сок «Дары Кубани», яблоко | Gifts of Kuban apple juice | drink 5
juice-kubanRed | сок «Дары Кубани», вишня | Gifts of Kuban cherry juice | drink 5
juice-mors | морс из лесных ягод | mors, wild berry drink | drink 5
juice-village | сок Global Village, яблоко | Global Village apple juice | drink 5
juice-favorite | сок «Любимый», 100% яблоко | Lyubimy pure apple juice | drink 5
chips-classic | чипсы Lay’s, классические | Lay’s classic crisps | bag 6
chips-crab | чипсы Lay’s, краб | Lay’s crab crisps | bag 6
chips-onion | чипсы Lay’s, сметана и лук | Lay’s sour cream and onion crisps | bag 6
chips-cheese | чипсы Lay’s, сыр | Lay’s cheese crisps | bag 6
chips-salt | чипсы Lay’s, морская соль | Lay’s sea salt crisps | bag 6
chips-bbq | чипсы Lay’s, барбекю | Lay’s barbecue crisps | bag 6
chips-lime | чипсы Lay’s, лайм | Lay’s lime crisps | bag 6
sweets-pie | печенье Choco Pie | Choco Pie | bag 6
sweets-banana | банановое печенье Choco Pie | banana Choco Pie | bag 6
sweets-cocoa | тёмное печенье Choco Pie | dark Choco Pie | bag 6
sweets-oreo | печенье OREO | OREO biscuits | bag 6
sweets-oreoMilk | OREO с двойной начинкой | double cream OREO | bag 6
sweets-jubilee | печенье «Юбилейное» | Jubilee biscuits | bag 6
sweets-vanilla | печенье «Топлёное молоко» | baked milk biscuits | bag 6
sweets-tea | печенье «К чаю» | tea biscuits | bag 6
sweets-wafers | вафли «Яшкино» | Yashkino wafers | bag 6
sweets-chocolate | шоколадное печенье «Яшкино» | Yashkino chocolate biscuits | bag 6
hanging-peanuts | арахис «Ореховая роща» | Nut Grove peanuts | bag 6
hanging-toast | сухарики «Воронцовские» | Vorontsovskie croutons | bag 6
hanging-garlic | «Воронцовские» с чесноком | Vorontsovskie garlic croutons | bag 6
hanging-cheesePuff | сырные шарики | cheese puffs | bag 6
gazirovka | стакан газировки с сиропом | glass of soda with syrup | drink 3 | 15
carrot | морковь | carrot | bite 4 | 9
onion | репчатый лук | onion | bite 3 | 8
goroshek | зелёный горошек | green peas | bag 5
kukuruza | сладкая кукуруза/сладкую кукурузу | sweetcorn | bag 5
tushonka | тушёнка/тушёнку | stewed beef | bag 5
turist | «Завтрак туриста» | Tourist’s Breakfast, fish with rice | bag 5
shproty | шпроты в масле | smoked sprats in oil | bag 5
kilka | килька в томате/кильку в томате | sprats in tomato sauce | bag 5
saira | сайра/сайру | tinned saury | bag 4
tresk | печень трески | cod liver | bag 4
kapusta | морская капуста/морскую капусту | seaweed salad | bag 4
kabachok | кабачковая икра/кабачковую икру | marrow spread | bag 5
ogurtsy | солёные огурцы | salted cucumbers | bag 5
lecho | лечо | lecho, peppers in tomato | bag 5
rafinad | сахар-рафинад | sugar lumps | bag 6
kisel | брикет киселя | cranberry kisel briquette | bite 3
doshirak | «Доширак» с говядиной | Doshirak beef noodles | bag 4
kurochka | «Доширак» с курицей | Doshirak chicken noodles | bag 4
rollton | куриная лапша «Роллтон»/куриную лапшу «Роллтон» | Rollton chicken noodles | bag 4
bigbon | лапша «БигБон»/лапшу «БигБон» | BigBon beef noodles | bag 4
sosiski | молочные сосиски | frankfurters | bag 5
salo | сало с чесноком | salo with garlic | bag 5
vetchina | ветчина в банке/ветчину в банке | tinned ham | bag 4
ikra | красная икра/красную икру | red caviar | bag 5
ikorka | икра мойвы/икру мойвы | capelin roe spread | drink 3
seld | сельдь | herring | bag 4
skumbria | копчёная скумбрия/копчёную скумбрию | smoked mackerel | bag 4
honey | местный мёд | local honey | bag 5 | 450
jam | брусничное варенье | lingonberry jam | bag 5 | 220
potato | картошка/картошку | potato | cook 1 | 6
beet | свёкла/свёклу | beetroot | cook 1 | 11
cabbage | кочан капусты | cabbage | cook 1 | 45
slon | чай «со слоном» | Elephant tea | cook 6
tea36 | грузинский чай № 36 | Georgian tea No. 36 | cook 6
krasnodar | краснодарский чай | Krasnodar tea | cook 6
nuri | чай «Принцесса Нури» | Princess Nuri tea | cook 6
beseda | чай «Беседа» | Beseda tea | cook 6
ivan | иван-чай | fireweed tea | cook 6
maisky | чай «Майский» | Maisky tea | cook 6
yarlyk | какао «Золотой ярлык» | Golden Label cocoa | cook 6
indian | индийский кофе | Indian instant coffee | cook 6
pele | кофе «Пеле» | Café Pelé coffee | cook 6
nescafe | кофе «Нескафе» | Nescafé coffee | cook 6
jockey | молотый кофе «Жокей» | Jockey ground coffee | cook 6
tsikory | цикорий | chicory | cook 6
yachmen | ячменный напиток «Колос» | Kolos barley drink | cook 6
gerkules | овсянка «Геркулес»/овсянку «Геркулес» | Hercules oats | cook 4
grechka | гречка/гречку | buckwheat | cook 4
ris | рис | rice | cook 4
manka | манка/манку | semolina | cook 4
makfa | макароны «Рожки» | elbow pasta | cook 3
perya | макароны «Перья» | penne pasta | cook 3
shebek | макароны «Спиральки» | spiral pasta | cook 3
muka | мука/муку | flour | cook 3
russkie | пельмени «Русские» | Russkie pelmeni | cook 2
sibirskie | пельмени «Сибирские» | Siberian pelmeni | cook 2
vareniki | вареники с картошкой | potato vareniki | cook 2
myach | резиновый мяч | rubber ball | play 1 | 149
home-tea | стакан чая | glass of tea | drink 4 | 0
home-coffee | стакан кофе | glass of coffee | drink 4 | 0
home-barley | стакан кофейного напитка | glass of canteen coffee | drink 4 | 0
home-cocoa | стакан какао | glass of cocoa | drink 4 | 0
home-kisel | стакан киселя | glass of kisel | drink 4 | 0
home-noodles | миска лапши/миску лапши | bowl of noodles | bag 5 | 0
home-pelmeni | миска пельменей/миску пельменей | bowl of pelmeni | bag 6 | 0
home-vareniki | миска вареников/миску вареников | bowl of vareniki | bag 6 | 0
home-oats | тарелка овсянки/тарелку овсянки | plate of porridge | bag 5 | 0
home-buckwheat | тарелка гречки/тарелку гречки | plate of buckwheat | bag 5 | 0
home-rice | тарелка рисовой каши/тарелку рисовой каши | plate of rice porridge | bag 5 | 0
home-semolina | тарелка манной каши/тарелку манной каши | plate of semolina | bag 5 | 0
home-pasta | тарелка макарон с кетчупом/тарелку макарон с кетчупом | plate of pasta with ketchup | bag 5 | 0
home-pancakes | тарелка блинов/тарелку блинов | plate of blini | bag 5 | 0
home-potatoes | тарелка жареной картошки/тарелку жареной картошки | plate of fried potatoes | bag 5 | 0
home-borsch | тарелка борща/тарелку борща | plate of borscht | bag 5 | 0
home-shchi | тарелка щей/тарелку щей | plate of cabbage soup | bag 5 | 0
fire-bread | ржаной хлеб на палке | rye bread on a stick | bite 3 | 0
fire-sausage | сосиска на палке/сосиску на палке | sausage on a stick | bite 3 | 0
fire-potato | печёная картошка/печёную картошку | potato baked in the coals | bite 3 | 0
askorbinka | аскорбинка с глюкозой/аскорбинку с глюкозой | vitamin C tablets with glucose | bag 6
shipovnik | сироп шиповника | rosehip syrup | drink 4
romashka | ромашковый чай | chamomile tea | cook 6
polosatik | сушёный «Жёлтый полосатик» | dried yellow-stripe fish | bag 6
kalmar | сушёный кальмар | dried squid | bag 6
fistashki | фисташки | pistachios | bag 6
arahis | солёный арахис | salted peanuts | bag 6
sever | конфеты «Мишка на Севере» | Bear in the North sweets | bag 6
lastochka | конфеты «Ласточка» | Swallow sweets | bag 6
burevestnik | конфеты «Буревестник» | Storm Petrel sweets | bag 6
shkolnye | конфеты «Школьные» | School sweets | bag 6
trufel | трюфели | chocolate truffles | bag 6
grilyazh | грильяж в шоколаде | nut brittle in chocolate | bag 6
gusi | карамель «Гусиные лапки» | Goose Feet caramels | bag 6
rakovye | карамель «Раковые шейки» | Crayfish Tails caramels | bag 6
kiskis | ирис «Кис-кис» | Kis-Kis toffee | bag 6
kurabye | печенье «Курабье» | kurabye biscuits | bag 6
ovsyanoe | овсяное печенье | oat biscuits | bag 6
monpanse | монпансье в жестянке | tin of fruit drops | bag 6
kozinaki | козинаки | sunflower seed brittle | bite 3
shcherbet | щербет с арахисом | peanut sherbet fudge | bite 4
pastila | фруктовая пастила/фруктовую пастилу | fruit pastila | bag 6
artek | вафли «Артек» | Artek wafers | bag 6
solomka | сладкая соломка/сладкую соломку | sweet bread straws | bag 6
tort | вафельный торт «Полярный» | Polar wafer cake | bite 5
petushok | петушок на палочке/петушка на палочке | rooster lollipop | bite 4 | 15
home-mushrooms | тарелка жареных грибов/тарелку жареных грибов | plate of fried mushrooms | bag 5 | 0
fire-mushroom | гриб на палке | mushroom on a stick | bite 3 | 0
tetrad | школьная тетрадь/школьную тетрадь | school notebook | fold 12
samolyotik | бумажный самолётик | paper plane | play 1 | 0
tarelka | летающая тарелка/летающую тарелку | frisbee | play 1 | 190
nevalyashka | неваляшка/неваляшку | roly-poly doll | play 1 | 450
yula | юла/юлу | humming top | play 1 | 380
puzyri | мыльные пузыри | soap bubbles | soap 1 | 65
pistolet | водяной пистолет | water pistol | squirt 1 | 180
ledenets | леденец на палочке | lollipop | bite 4 | 12
kalitka | карельская калитка/карельскую калитку | Karelian rye pasty | bite 4 | 60
uha | тарелка ухи/тарелку ухи | bowl of fish soup | bag 5 | 220
chernichnik | пирожное с черникой | blueberry tart | bite 3 | 90
slivochnaya | булочка со сливками/булочку со сливками | cream bun | bite 3 | 80
mors | стакан клюквенного морса | glass of cranberry mors | drink 3 | 70
travyanoy | стакан чая на травах | glass of herbal tea | drink 4 | 60
gorchitsa | русская горчица/русскую горчицу | Russian mustard | bag 5
hren | столовый хрен | horseradish | bag 5
dip-salsa | соус сальса/соус сальсу | salsa dip | bag 5
dip-ranch | сырный соус | cheese dip | bag 5
pepper | сладкий перец | sweet pepper | bite 4
home-peppers | тарелка фаршированного перца/тарелку фаршированного перца | plate of peppers stuffed with rice | bag 6 | 0
home-olivier | тарелка оливье/тарелку оливье | plate of Olivier salad | bag 6 | 0
`

// A shelf card gives the price of a kilo. One apple is a good deal less.
const each = { semerenko: 18, aport: 16, mandarin: 12, lemon: 17, tomato: 24, cucumber: 13, pepper: 21 }
const priced = new Map([
  ...Object.values(classics).flatMap(items => Object.entries(items).map(([id, item]) => [id, item[2]])),
  ...Object.entries(range).flatMap(([family, items]) => Object.entries(items).map(([id, item]) => [family + '-' + id, item[3]])),
  ...Object.entries(cards).map(([id, item]) => [id, item[2]]), ...Object.entries(pastryPrices), ...Object.entries(each),
])

// The same flexible packaging that crinkles in the hand and under a pinch.
const soft = new Set(Object.values(classics).flatMap(items =>
  Object.keys(items).filter(id => ['pillow', 'vacuum'].includes(packs[items[id][3]]?.shape))))
export const softPacket = id => soft.has(id) || /^(chips-|snack-|hanging-|korochki$)/.test(id)

// The same sealed bottles hiss and foam when opened.
export const fizzy = new Set(['buratino', 'kremsoda', 'sayany', 'pepsi', 'dushes', 'baikal', 'tarhun', 'chernoburatino', 'borjomi', 'ess4', 'ess17', 'narzan', 'nikola', 'ochakovo'])


const capital = text => text.replace(/^[«]?\p{L}/u, first => first.toUpperCase())
const foods = new Map(menu.trim().split('\n').map(line => {
  const [id, russian, english, meal, price] = line.split(' | '), [name, accusative = name] = russian.split('/'), [way, portions] = meal.split(' ')
  return [id, { id, name: [capital(name), capital(english)], ask: [accusative, english], way, portions: +portions, price: +(price ?? priced.get(id)) }]
}))

// What is left in the hand after the last of it: Russian names in two cases
// and the English one. Bread, pies and sausages go down whole, and glasses and
// plates stay where they belong.
const remainders = {
  bottle: ['пустая бутылка/пустую бутылку', 'empty bottle'], carton: ['пустой пакет', 'empty carton'], cup: ['пустой стаканчик', 'empty cup'],
  tin: ['пустая банка/пустую банку', 'empty tin'], jar: ['пустая банка/пустую банку', 'empty jar'], pack: ['пустая пачка/пустую пачку', 'empty packet'],
  tube: ['пустая хлопушка/пустую хлопушку', 'spent party popper'], wrapper: ['обёртка/обёртку', 'wrapper'], core: ['огрызок', 'apple core'], peel: ['кожура/кожуру', 'peel'],
}
const vessels = Object.entries({
  bottle: 'buratino kremsoda sayany pepsi borjomi ess4 ess17 narzan polustrovo istochnik nikola ochakovo steklo kefirchik dushes baikal tarhun chernoburatino shipovnik',
  cup: 'smetana chudo rastishka yantar viola ikorka', core: 'semerenko aport', peel: 'mandarin lemon',
  tin: 'sgush varenka kakao goroshek kukuruza tushonka turist shproty kilka saira tresk kapusta vetchina', jar: 'ikra kabachok ogurtsy lecho honey jam gorchitsa hren dip-salsa dip-ranch',
}).flatMap(([kind, ids]) => ids.split(' ').map(id => [id, kind]))
const vesselOf = new Map(vessels)
const eatenWhole = /^(home-|fire-|kruzhka|sok|gazirovka|carrot|onion|borod|darn|kirpich$|narez|bublik|vatr|bulo|piro|sloy|cheb|tomato|cucumber|pepper|pryanik|petushok|ledenets|kalitka|uha|chern|sliv|mors|travy|stakan|doktor|lyubit|molochnaya|servelat|salo$|seld$|skumbria)/
for (const { id, way } of [...foods.values()]) {
  const kind = vesselOf.get(id) ?? (eatenWhole.test(id) ? null : { drink: 'carton', bag: 'pack', bite: 'wrapper' }[way])
  if (!kind) continue
  const [russian, english] = remainders[kind], [name, accusative = name] = russian.split('/')
  foods.set('rest-' + id, { id: 'rest-' + id, of: id, kind, name: [capital(name), capital(english)], ask: [accusative, english], way: 'rest', portions: 1, price: 0 })
}
// Found on a walk, and never used up: a whistle, and a thermos of tea. The last
// portion of the thermos is the thermos itself.
for (const [id, name, ask, way, portions] of [
  ['thermos', ['Термос', 'Thermos flask'], ['термос', 'thermos flask'], 'drink', 7],
  ['flask-tea', ['Чай из термоса', 'Tea from the flask'], ['чай из термоса', 'tea from the flask'], 'drink', 3],
  ['whistle', ['Свисток', 'Whistle'], ['свисток', 'whistle'], 'blow', 1],
]) foods.set(id, { id, name, ask, way, portions, price: 0 })
// Mushrooms from the forest. A fly agaric is only to look at.
for (const [id, { name: [name, accusative, english] }] of Object.entries(mushrooms))
  foods.set(id, { id, name: [capital(name), capital(english)], ask: [accusative, english], way: poisonous(id) ? 'look' : 'cook', portions: 1, price: 0 })
// A rod and a sled, what the rod catches, and the two ways to put a fish on a stick.
for (const [id, name, ask, way, portions, price] of [
  [rodId, ['Удочка', 'Fishing rod'], ['удочку', 'fishing rod'], 'fish', 1, rodPrice],
  [discId, ['Ледянка', 'Snow slider'], ['ледянку', 'snow slider'], 'sled', 1, discPrice],
  [sledId, ['Санки', 'Sled'], ['санки', 'sled'], 'sled', 1, 0],
  ...Object.entries(fish).map(([id, { name: [name, accusative, english] }]) => [id, [capital(name), capital(english)], [accusative, english], 'look', 1, 0]),
  ['fire-fish', ['Рыба на палке', 'Fish on a stick'], ['рыбу на палке', 'fish on a stick'], 'bite', 3, 0],
  ['fire-chunks', ['Куски рыбы на палке', 'Chunks of fish on a stick'], ['куски рыбы на палке', 'chunks of fish on a stick'], 'bite', 3, 0],
]) foods.set(id, { id, name, ask, way, portions, price })
// Parts of old radios from the rubbish, to look at and to swap.
for (const [id, [names, english]] of Object.entries(parts)) {
  const [name, accusative = name] = names.split('/')
  foods.set(id, { id, name: [capital(name), capital(english)], ask: [accusative, english], way: 'look', portions: 1, price: 0 })
}
// Friends send each other the places in this list, so new things go to its end.
// A party popper has one string to pull.
foods.set(popperId, { id: popperId, name: ['Хлопушка', 'Party popper'], ask: ['хлопушку', 'party popper'], way: 'pop', portions: 1, price: 0 })
{
  const [russian, english] = remainders.tube, [name, accusative] = russian.split('/')
  foods.set('rest-' + popperId, { id: 'rest-' + popperId, of: popperId, kind: 'tube', name: [capital(name), capital(english)], ask: [accusative, english], way: 'rest', portions: 1, price: 0 })
}
foods.set(ropeId, { id: ropeId, name: ['Верёвка с узлами', 'Knotted rope'], ask: ['верёвку с узлами', 'knotted rope'], way: 'tie', portions: 1, price: ropePrice })
// Rare fireworks. They are found, planted and lit, one at a time.
for (const [id, name, ask] of rareFoods) foods.set(id, { id, name, ask, way: 'rocket', portions: 1, price: 0 })
// The cassette player, of which there is one on a walk, and its cassettes.
foods.set(deckId, { id: deckId, name: ['Магнитофон', 'Cassette player'], ask: ['магнитофон', 'cassette player'], way: 'deck', portions: 1, price: 0 })
for (const [id, name, ask] of tapeFoods) foods.set(id, { id, name, ask, way: 'tape', portions: 1, price: 0 })
// A map that draws itself.
foods.set(mapperId, { id: mapperId, name: ['Карта завтрашнего дня', 'Map of Tomorrow'], ask: ['карту завтрашнего дня', 'Map of Tomorrow'], way: 'map', portions: 1, price: 0 })
foods.set(dialId, { id: dialId, name: ['Прогноз на завтра', 'Tomorrow’s Forecast'], ask: ['прибор', 'device'], way: 'dial', portions: 1, price: 0 })
foods.set(hookId, { id: hookId, name: ['Крюк наоборот', 'Backwards Hook'], ask: ['крюк', 'hook'], way: 'strand', portions: 1, price: 0 })
foods.set(wireId, { id: wireId, name: ['Ракета с ниткой', 'Wire Rocket'], ask: ['ракету с ниткой', 'wire rocket'], way: 'strand', portions: 1, price: 0 })
export const keeps = id => id === 'thermos' ? 1 : 0
// Keep new foods at the end. Their indices travel in shared walks.
foods.set(pieId, { id: pieId, name: ['Кусок черничного пирога', 'Blueberry pie slice'],
  ask: ['кусок черничного пирога', 'a slice of blueberry pie'], way: 'bite', portions: 3, price: 0 })

for (const [id, { name, ask, price }] of Object.entries(presents)) {
  foods.set(id, { id, name, ask, price, portions: 1, way: 'play' })
}

export const warmCup = (id, left) => drinkProtection(id) === 'cold' && left > keeps(id)
export const isDevice = id => id === mapperId || id === dialId || !!strandKind(id)
export const single = id => id === 'thermos' || id === 'whistle' || id === rodId || id === sledId || id === discId || id === ropeId || id === deckId || isDevice(id) || isTape(id)
export const isRest = id => !!id && id.startsWith('rest-')
export const remainder = id => foods.has('rest-' + id) ? 'rest-' + id : null
// A bottle stays in the hand as it is. A wrapper is crumpled first.
export const staysInHand = id => !['wrapper', 'core', 'peel', undefined].includes(foods.get('rest-' + id)?.kind)

export const foodIds = [...foods.keys()]
export const isFood = id => foods.has(id)
export const food = id => foods.get(id)
// Made at home, not bought.
export const isDish = id => id.startsWith('home-')
export const dishIds = foodIds.filter(isDish)
// Eaten with a spoon or a fork from a plate held level.
export const plated = id => id === 'uha' || isDish(id) && id !== pieId
// Toasted on a stick or baked in the coals of a campfire.
export const fromFire = id => id.startsWith('fire-')
export const fireIds = foodIds.filter(fromFire)
// A press uses it: something to eat, or a toy that does more than fly.
export const edible = id => foods.get(id).way in mealTime

// How long one go takes, and when the food leaves the pack or the lips.
// Seconds in one go, and when it is swallowed. A new pack is opened first, in
// the time before zero. Keeping the button down goes from `at` back `to` an
// earlier moment, where the hands are in the same place.
export const mealTime = { drink: 1.9, bite: 1.55, bag: 1.25, blow: 1.3, fold: 1.05, soap: 1.3, squirt: .5, pop: 1.7 }
export const swallow = { drink: 1.05, bite: .42, bag: .3, blow: .26, fold: .62, soap: .26, squirt: .09, pop: .52 }
export const openTime = .72, sealGrip = .27, sealBreak = .42, pinchAt = .26
export const again = { drink: { at: 1.34, to: .46 }, bite: { at: 1.12, to: .1435 }, bag: { at: .82, to: 0 }, blow: { at: 9, to: 0 }, fold: { at: 9, to: 0 }, soap: { at: 1, to: .25 }, squirt: { at: .36, to: .08 }, pop: { at: 9, to: 0 } }
// What is served in a glass or a mug.
export const glasses = new Set(['kruzhka', 'soktomat', 'sokyabloko', 'sokbereza', 'gazirovka', 'flask-tea', 'mors', 'travyanoy', ...dishIds.filter(id => foods.get(id).way === 'drink')])
const unwrapped = new Set([...glasses, popperId, ...rareIds, deckId, mapperId, dialId, hookId, wireId, ...tapeIds, 'tetrad', 'puzyri', 'pistolet', 'ledenets', 'kalitka', 'uha', 'chernichnik', 'slivochnaya', 'petushok', 'thermos', 'whistle', ...dishIds, ...fireIds, 'carrot', 'onion', 'borodinsky', 'darnitsky', 'kirpich', 'nareznoy', 'bublik', 'vatrushka', 'bulochka', 'pirozhok', 'sloyka', 'cheburek',
  'semerenko', 'aport', 'mandarin', 'lemon', 'tomato', 'cucumber', 'pepper'])
export const sealed = (id, left) => left === foods.get(id).portions && !unwrapped.has(id)
// As much as fits in one shopping bag.
export const roomFor = 99
export function foodCount(bag) {
  // Carrying the shared cassette player on loan does not use a grocery packet.
  let total = bag.foods().reduce((n, id) => id === deckId || isDevice(id) ? n : n + count(id, bag.portions(id)), 0)
  for (const [id, n] of bag.incoming ?? []) if (foods.has(id) && !isRest(id) && !isDevice(id)) {
    const have = bag.portions(id)
    total += count(id, have + n) - count(id, have)
  }
  return total
}

// Portions of one kind are kept as a single number. The last of them are in
// the one that is open.
export const count = (id, portions) => Math.ceil(portions / foods.get(id).portions)
export const left = (id, portions) => portions && (portions - 1) % foods.get(id).portions + 1

// A parcel and a pickup in flight can share the last open packet. Count
// the reserved portions on both sides of the change, just as foodCount does.
export function fitsFood(bag, id, portions = food(id).portions) {
  const here = bag.portions(id) + (bag.incoming?.get(id) ?? 0)
  return foodCount(bag) - count(id, here) + count(id, here + portions) <= roomFor
}

// Where the hands are, some time into one go. `raise` brings food to the lips
// and back, with a `tug` as a bite comes off and a while to `chew`. From a
// packet the other hand takes a piece at `dip`, carries it to the mouth and
// goes down again. `round` counts the goes since the button was pressed.
const ease = (v, a, b) => {
  const f = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return f * f * (3 - 2 * f)
}
const pulse = (v, a, b, c) => ease(v, a, b) * (1 - ease(v, b, c))
// What can be seen of a drink, in portions. It goes down with the two gulps,
// which are a moment before and after the one that is counted.
export function remains(left, age) {
  if (!(age > 0 && age < mealTime.drink)) return left
  return Math.max(0, left + (age >= swallow.drink ? 1 : 0) - .5 * ease(age, .6, .84) - .5 * ease(age, .96, 1.2))
}
const still = { raise: 0, tug: 0, chew: 0, dip: 0, carry: 0, away: 0, piece: false, reach: 0, twist: 0, open: true }
export function mealPose(way, age, round = 0) {
  if (age < 0) {
    // The other hand comes to the top of the pack, turns or tears it, and goes.
    const p = age + openTime
    return { ...still, reach: ease(p, 0, .26) * (1 - ease(p, .5, openTime)), twist: ease(p, sealGrip, .48), open: p > sealBreak,
      froth: way === 'drink' ? pulse(p, sealGrip, sealBreak + .045, openTime) : 0 }
  }
  if (way === 'drink') return { ...still, raise: ease(age, 0, .45) * (1 - ease(age, 1.36, mealTime.drink)), tug: pulse(age, .62, .72, .86) + pulse(age, .98, 1.08, 1.22) }
  if (way === 'bite') {
    // Restart from the pause between bites with the wrist still at rest.
    const lift = round ? .35 + .65 * ease(age, again.bite.to, .36) : ease(age, 0, .36)
    return { ...still, tug: pulse(age, .4, .47, .7), chew: pulse(age, .5, .62, 1.4),
      raise: age < swallow.bite ? lift : 1 - .65 * ease(age, .47, .86) - .35 * ease(age, again.bite.at, mealTime.bite) }
  }
  if (way === 'blow' || way === 'soap') return { ...still, raise: ease(age, 0, .24) * (1 - ease(age, 1, mealTime.blow)) }
  // The trigger gives a small kick each time.
  if (way === 'squirt') return { ...still, raise: ease(age, 0, .08) * (1 - ease(age, .36, mealTime.squirt)), tug: pulse(age, .09, .13, .3) }
  // It goes up ahead while the other hand finds the string and pulls it out.
  if (way === 'pop') return { ...still, raise: ease(age, 0, .34) * (1 - ease(age, 1.15, mealTime.pop)), reach: ease(age, .02, .34) * (1 - ease(age, .86, 1.3)), twist: ease(age, .42, .54), tug: pulse(age, .52, .56, .86), open: age > .52 }
  // The other hand tears a page out and folds it.
  if (way === 'fold') return { ...still, reach: ease(age, 0, .26) * (1 - ease(age, .74, mealTime.fold)), twist: ease(age, .28, .56) }
  // For the next piece the hand goes straight from the mouth to the packet.
  return { ...still, raise: (round ? 1 : ease(age, 0, .2)) * (1 - ease(age, .95, mealTime.bag)),
    dip: round ? 1 : ease(age, 0, .24), carry: round && age < .3 ? 1 - ease(age, 0, pinchAt) : ease(age, .32, .7),
    away: ease(age, .82, mealTime.bag), piece: age > pinchAt && age < .76, chew: ease(age, .72, .84) * (1 - ease(age, 1.1, mealTime.bag)) }
}
