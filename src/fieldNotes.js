import { benchDrop } from './quarryPath.js'
import { sampleWagon } from './wagonNumbers.js'
import { dialId, matchingClock } from './dialPlan.js'
import { story } from './gameMode.js'
import { imprintDigits } from './imprintPlan.js'
import { tr } from './language.js'
import { comparisonId } from './loopIds.js'
import { comparisonFor, comparisons, impressions, traced } from './loopNotes.js'
import { mapperId } from './mapperPlan.js'
import { recoveryNote } from './provisions.js'
import { clues } from './questTracker.js'
import { hookId, wireId } from './strandTools.js'
import { deckId } from './tapeList.js'
import { breakfastDishes, glass } from './teaPlan.js'

// Earlier notebooks may still have a tasting note for the bakery bun.
const meals = [glass, ...breakfastDishes, 'vatrushka'].map(item => [item, recoveryNote(item)])

// A page is created by its first observation. Keep the evidence in the save,
// so an item can leave the bag and its notes can still change language.
function observed(s, bag, keep) {
  const pages = new Map()
  function note(known, item, id, name, detail) {
    if (!keep(known, id)) return
    if (!pages.has(item)) pages.set(item, [])
    pages.get(item).push({ id, name: tr(...name), detail: tr(...detail) })
  }
  const knows = id => bag.knows?.(id)
  note(bag.linked || knows('install'), 'token', 'install', ['Первая синхронизация', 'First sync'],
    ['Щелчок за ухом. Жетон связался с телефоном. На экране появились мои наблюдения. Пароль никто не спросил.',
      'A click behind my ear. The token synced my notes to the phone. Nobody asked for a password.'])
  note(bag.hasToken, 'token', 'brass', ['Латунь', 'Brass'],
    ['Скрещённые молотки и номер 7–20. Одна сторона теплее другой.', 'Crossed hammers and the number 7–20. One side is warmer than the other.'])
  note(bag.tokenOpen || knows('seal'), 'token', 'seal', ['Под защёлкой', 'Under the catch'],
    ['Тонкая пластинка. На гравировке она за ухом.', 'A thin wafer. The engraving shows it tucked behind an ear.'])
  note(knows('compass'), 'token', 'compass', ['Север', 'North'],
    ['Шкала поворачивается вместе со мной. Север остаётся на месте.', 'The scale turns when I do. North stays put.'])
  note(knows('marker'), 'token', 'marker', ['Метки', 'Pointing'],
    ['Мы с друзьями видим, куда показываем. Можно договориться без слов.', 'We can see where each other is pointing. No shouting required.'])
  note(knows('carry'), 'token', 'carry', ['В шесть', 'Six o’clock'],
    ['Снова шесть утра. За ухом всё ещё тепло. Жетон на месте.',
      'Six again. Still warm behind my ear. The token came through.'])
  note(knows('carry-worn'), 'token', 'carry-worn', ['При мне', 'Still on me'],
    ['Всё, что было на мне, вернулось вместе со мной. Даже застёжки не расстегнулись.',
      'Everything I wore came through with me. Even the clasps stayed shut.'])
  note(knows('carry-loss'), 'token', 'carry-loss', ['Недостача', 'Shortfall'],
    ['Вечером в карманах что-то было. Утром не досчитался. У жетона в описи есть пропавшие вещи.',
      'Lighter pockets this morning. The token kept a list of what went missing.'])
  note(knows('tea-lift'), 'token', 'tea-lift', ['Сахарный подъёмник', 'The sugar lift'],
    ['На весовой от тепла поднялась клеть с кусочком сахара. На краю карьера я опять увидел ту же клеть. Сахар приехал первым.',
      'At the scales, a little heat sent a sugar cube up the shaft. I saw the same cage at the rim. The sugar got there first.'])

  const visits = bag.visits
  note(visits?.met, 'grandma', 'window', ['Дома', 'At home'],
    ['Бабушка дома. У Нюши в гостях, если спросить Нюшу.', 'Grandma’s home. Visiting Nyusha, according to Nyusha.'])
  note(visits?.tea, 'grandma', 'cups', ['Чай на двоих', 'Tea for two'],
    ['Выпили с бабушкой чаю. На её стакане старый подстаканник.', 'We had tea together. Grandma still uses that old metal glass holder.'])
  note(knows('hook-knot'), 'grandma', 'hook-knot', ['Узелок', 'The knot'],
    ['За чаем речь зашла о возврате. На крюке у синего кольца во дворе бабушкины две петельки.',
      'We got to talking about returns over tea. Grandma tied two loops on the hook by the blue ring in the yard.'])
  note(visits?.mark, 'grandma', 'thread', ['Знакомая метка', 'A familiar mark'],
    ['Бабушка вязала возврат для 7–20. На ящике у карьера видела то же клеймо.', 'Grandma tied up returns for 7–20. She saw the same stamp on a box by the quarry.'])
  note(visits?.inside, 'grandma', 'reverse', ['Домой', 'Home'],
    ['Бабушка помнит, как на 7–20 отмечали обратный путь. На карте появился наш подъезд.', 'Grandma remembers how they marked the return trip at 7–20. Our front steps have a mark of their own.'])

  note(knows('posted') || ['posted', 'copy'].includes(bag.claimStage), 'bin', 'posted', ['Ответный стук', 'A knock back'],
    ['Конверт упал на дно. Отозвался другой бак.', 'The envelope hit the bottom. A different bin answered.'])
  note(knows('duplicate') || bag.claimStage === 'copy', 'bin', 'duplicate', ['Второй экземпляр', 'Duplicate'],
    ['Моя метка и чей-то след лапы на сгибе.', 'My mark and somebody’s paw print on the fold.'])
  note(bag.paperSeen?.('duplicate', true), 'bin', 'cat-sketch', ['На обороте', 'On the back'],
    ['Кот на телевизоре у «Солнышка». Бак скопировал мой конверт и бесплатно дорисовал кота.',
      'A cat on the TV by Solnishko. The bin copied my envelope and threw in the cat for free.'])
  note(knows('tuned'), 'bin', 'tuned', ['Пустая строка', 'Blank line'],
    ['Нашёл на телевизоре свой знак. На экране принтер. В графе «Обратный адрес» пусто.',
      'Tuned the TV to my mark. A printer on the screen. The return address was blank.'])
  note(knows('addressed'), 'bin', 'addressed', ['Обратный адрес', 'Return address'],
    ['Я сам подал копию в наш принтер. Теперь у службы вывоза есть обратный адрес.',
      'I fed the duplicate into our printer myself. Now the collection service has a return address.'])
  note(knows('slip') || bag.claimStage === 'slip', 'bin', 'slip', ['Факс', 'Fax'],
    ['Принято в 05:59. Отправлено в 06:01. Очень быстрая почта.', 'Received at 05:59. Posted at 06:01. Impressive service.'])
  note(knows('pinned-date'), 'bin', 'pinned-date', ['Поезд на полях', 'Train in the margin'],
    ['Повесил листок с поездами у телевизора в комнате. У четвёрки отколот уголок.',
      'I pinned the railway calendar by the TV in the study. The 4 has a chipped corner.'])
  note(knows('fold'), 'token', 'fold', ['Под сгибом', 'Under the fold'],
    ['Под вторым листом лежал жетон. На обоих листах одно и то же число.',
      'The token was under the second sheet. Both sheets had the same date.'])
  note(bag.delivered || knows('bin'), 'bin', 'bin', ['Смена открыта', 'Clocked in'],
    ['Баки платят за пустую тару и принимают посылки. Получать у другой крышки.', 'Bins pay for empties and accept parcels. Collection is at a different lid.'])
  note(knows('mail-clock'), 'bin', 'mail-clock', ['Второе место', 'Second slot'],
    ['Под крышкой ряд окошек. Над первым посылка, над вторым часы.',
      'A row of slots under the lid. A parcel on the first, a clock on the second.'])
  note(bag.paperSeen?.('receipt'), 'bin', 'receipt', ['Ночная квитанция', 'Night receipt'],
    ['Одна посылка. Один пассажир. На печати пустой стул. Интересно, кто ехал сидя?',
      'One parcel. One passenger. An empty chair on the stamp. Who got to sit down?'])
  note(bag.paperSeen?.('receipt', true), 'bin', 'class-list', ['6 «Б»', 'Class 6B'],
    ['Над рисунком школы двадцать три тетради. В одном месте вместо тетради четыре вмятины.',
      'Twenty-three exercise books above a drawing of the school. Four dents where one book should be.'])

  const marks = bag.postmarks
  // A second service changes the sheet. Retain the impression we saw,
  // without describing the new one while it is still folded away.
  const examined = bag.paperSeen?.('postmarks') || bag.matched
  note(marks?.night && (examined || bag.archive?.includes('post-night')), 'bin', 'post-night', ['Ночная почта', 'Night post'],
    ['На штампе от ночной посылки пустой стул. Бумага проколота с двух сторон.',
      'An empty chair on the night postmark. A hole at either end.'])
  note(knows('post-line'), 'bin', 'post-line', ['Под уголком', 'Under the corner'],
    ['На обороте ночного штампа красным карандашом нарисованы счётчик и телефон. «Старая подстанция · Срочная почта».',
      'A meter and a telephone in red pencil on the night postmark. “Old substation · Express mail.”'])
  note(marks?.express && (examined || bag.archive?.includes('post-express')), 'bin', 'post-express', ['Срочная почта', 'Express post'],
    ['Посылка обогнала меня. На красном оттиске под крышкой два прокола и пол-электрички.',
      'The parcel beat me here. Two holes and half a train on the red slip under the lid.'])
  note(bag.matched, 'bin', 'post-match', ['Место у окна', 'Window seat'],
    ['Совместил проколы. На стуле сидит моя посылка. На ней моя шапка. За окном касса в Кузнечном.',
      'I lined up the holes. My parcel is sitting in my seat, wearing my hat. Outside the window is the station ticket office.'])
  note(knows('freight'), 'rail', 'freight', ['На обратном пути', 'Return freight'],
    ['Посылку выдали мне. Пустую коробку отправили обратно в тот бак, откуда я её послал. Меня вписали в графу «Тара».',
      'I collected my parcel. The empty box went back to the bin I sent it from. I travelled under “Packing materials”.'])
  note(bag.bay, 'rail', 'luggage', ['Ручная кладь', 'Hand luggage'],
    ['Касса записала меня в ручную кладь. В каждом баке появилось ещё одно место.',
      'The ticket office listed me as hand luggage. I have an extra slot in every bin.'])

  note(bag.threadMask & 1, 'rezistory', 'loop-wire', ['Красная нитка', 'Red thread'],
    ['Под сгибом бумаги бледный циферблат.',
      'A pale watch face on the folded paper.'])
  note(bag.threadMask & 2, 'tranzistor', 'loop-pin', ['Три ножки', 'Three legs'],
    ['У транзистора три ножки. На конверте выцвели стрелки часов.',
      'Three legs on the transistor. Two faded hands on the envelope.'])
  note(bag.threadMask & 4, 'ferrit', 'loop-coil', ['Под обмоткой', 'Under the winding'],
    ['На бумаге три маленькие дуги. Узел так и остался на нитке.',
      'Three little arcs on the paper. The knot stayed on the thread.'])
  note(knows('watch-pads'), 'watch', 'watch-pads', ['Две дорожки', 'Twin tracks'],
    ['Две медные дорожки на ободке. Точно такой же изгиб у резисторов с красной нитки.',
      'Two copper tracks on the rim. The resistors from the red thread have the very same bends.'])
  note(knows('watch-pins'), 'watch', 'watch-pins', ['Три контакта', 'Three contacts'],
    ['Три точки над циферблатом. Расстояние как раз под ножки транзистора.',
      'Three dots above the dial. Just the spacing of the transistor legs.'])
  note((bag.linked || knows('addressed')) && bag.noticedRepeat && bag.checkedDate, 'watch', 'same-date', ['Две отметки', 'Two readings'],
    ['Вчера — вторник, 14 июня. Сегодня — вторник, 14 июня. Календарь доволен своей работой.',
      'Yesterday, Tuesday 14 June. Today, Tuesday 14 June. The calendar is pleased with itself.'])
  note(bag.watchGrade >= 1, 'watch', 'slow-hand', ['Под стеклом', 'Under the glass'],
    ['Вставил резисторы. На месте мелких рисок под цифрами появились две длинные полоски.',
      'I fitted the resistors. Two long bars appeared where the little marks used to be.'])
  note(bag.watchGrade === 2, 'watch', 'slow-hand-2', ['Три ножки', 'Three legs'],
    ['Транзистор встал на место. Между полосками поместилась третья.',
      'The transistor slipped into place. A third bar fitted between the other two.'])
  note(knows('watch-two'), 'watch', 'watch-two', ['Двойной ход', 'Double tick'],
    ['Слева, справа. Только теперь прибавилась минута. Цифры ждут, пока огонёк вернётся.',
      'Left, right. Only then did the minute change. The digits wait for the light to come back.'])
  note(knows('watch-three'), 'watch', 'watch-three', ['Тройной ход', 'Triple tick'],
    ['Слева, посередине, справа. У минуты теперь три такта. Удобно, если опаздываешь.',
      'Left, middle, right. Three beats to the minute. Convenient when running late.'])
  note(knows('watch-together'), 'watch', 'watch-together', ['Общее время', 'Keeping time'],
    ['На моих часах две полоски. Пока мы вместе, между ними загорается ещё одна. Минута ждёт все три.',
      'My watch has two bars. With company a third lights up between them. The minute waits for all three.'])
  note(knows('watch'), 'watch', 'watch', ['На запястье', 'At a glance'],
    ['На руке часы видно по клавише T. Телефон показывает то же время.', 'With the watch on, T brings it into view. The phone keeps the same time.'])
  note(knows('light'), 'light', 'light', ['Прищепка', 'The clip'],
    ['С зажимом обе руки свободны. Выключатель — F.', 'The clip leaves both hands free. F works the switch.'])
  note(knows('door-sketch'), 'light', 'door-sketch', ['Две бирки', 'Two tags'],
    ['На просвет вижу шкаф в прихожей и запертую дверь у подъезда. Один луч падает на обе бирки.',
      'Through the two sheets I can see the hall cupboard and the padlocked door by the entrance. One beam catches both tags.'])
  note(knows('carbon-door'), 'light', 'carbon-door', ['Короткий путь', 'The short way'],
    ['В луче фонарика 05:59 сменилось на 06:01. От шкафа в прихожей до крыльца ровно один шаг. Замок снаружи по-прежнему заперт.',
      'In the flashlight beam, 05:59 became 06:01. One step between the hall cupboard and the porch. The padlock outside is still locked.'])
  note(knows('samovar'), 'light', 'samovar', ['Чай по расписанию', 'Tea on schedule'],
    ['В кассе на самоваре проступило 06:01. От света фонарика вскипела вода. Сахар поднялся над блюдцем. Кажется, ему тоже пора в дорогу.',
      'At the ticket window the stamp changed to 06:01. A flashlight boiled the water. The sugar cube lifted off its saucer. It must have a train to catch.'])
  note(knows('flash-cell'), 'light', 'flash-cell', ['Минус один', 'Minus one'],
    ['У счётчика луч ушёл обратно в фонарь. На стекле проступили красная молния и конверт.',
      'The meter sent the beam back into the flashlight. A red lightning bolt and an envelope appeared on the glass.'])
  note(knows('flash-held'), 'light', 'flash-held', ['На прищепке', 'Clipped on'],
    ['Шесть утра. Фонарь на прищепке, штамп на месте. Заряд тоже.',
      'Six o’clock. The flashlight is still clipped on. The stamp stayed. So did the charge.'])
  note(knows('flash-faded'), 'light', 'flash-faded', ['В кармане', 'In my pocket'],
    ['На ночь убрал фонарь в карман. Утром стекло чистое. Заряд пропал.',
      'I put the flashlight in my pocket for the night. Clean glass this morning. No charge.'])
  note(knows('flash-post'), 'light', 'flash-post', ['Вспышка', 'Flash post'],
    ['Одна вспышка под крышкой, и посылку уже выдают в другом баке. Счётчик остался на подстанции.',
      'One flash under the lid and my parcel was ready at another bin. The meter was still at the substation.'])
  note(knows('hook'), hookId, 'hook', ['Синее кольцо', 'Blue ring'],
    ['Крюк зацепился, а подтянуло меня. Кольцо держится крепче, чем кажется.', 'The hook caught and I was the one reeled in. The ring is sturdier than it looks.'])
  note(knows('hook-latch'), hookId, 'hook-latch', ['Щёлк', 'Click'],
    ['Крюк дёрнул щеколду наверху. Я остался на месте. Щеколда — нет.',
      'The hook tugged the latch overhead. I stayed where I was. The latch didn’t.'])
  note(knows('hook-brace'), hookId, 'hook-brace', ['С плеча', 'Lean on me'],
    ['Крюк зацепился за подставленное плечо. Подтянуло меня. Хорошо, что товарищ присел.',
      'The hook caught a shoulder. Good thing my friend crouched and braced. I went sailing over.'])
  note(knows('wire-stamp'), wireId, 'wire-stamp', ['Под катушкой', 'Back of the reel'],
    ['Латунная бирка. В камышах на двух берегах — красные клеммы. Рядом уступы карьера и ящик с часами. В середине опять красный фарфор.',
      'Brass plate. Two red contacts in the reeds on opposite banks. Beside them, a stepped quarry and a box with a clock. The same red porcelain in the middle.'])
  note(knows('wire'), wireId, 'wire', ['Красные клеммы', 'Red terminals'],
    ['Целюсь в одну клемму. Свободный конец провода сам находит вторую.', 'I aim at one terminal. The loose end of the wire finds the other.'])
  note(knows('wire-survey'), wireId, 'wire-survey', ['На расстоянии', 'Long reach'],
    ['Ящик на краю карьера щёлкнул, когда провод коснулся красной кнопки. До кнопки ещё идти и идти.',
      'The box at the quarry clicked when the wire struck the red button. Quite a walk saved.'])
  note(knows('tape'), deckId, 'tape', ['Смена кассеты', 'Tape swap'],
    ['При замене старая кассета возвращается в карман. Музыку слышат все рядом.', 'The old cassette comes back to my pocket. Everyone nearby hears the new one.'])
  note(knows('receiver'), 'backpack', 'receiver', ['На лямке', 'On the strap'],
    ['Приёмник держится на лямке. Обе руки свободны. До кнопок по-прежнему дотягиваюсь.',
      'The receiver clips to the strap. Both hands free. I can still reach the buttons.'])
  note(knows('signal'), deckId, 'signal', ['Зелёный глазок', 'Green eye'],
    ['Кассета стоит, а глазок светится. Чем сильнее сигнал, тем ярче свет.',
      'The tape is still. The green eye lights up with the signal. Brighter in some places.'])
  note(knows('three-banks'), deckId, 'three-banks', ['Три группы', 'Three groups'],
    ['У телефона три серии гудков. Под часами им отвечают лампочки. Четыре гнезда, ещё четыре, потом шесть.',
      'Three bursts on the phone. Little lights under the clock keep count. Four sockets, four more, then six.'])
  note(knows('return-call'), deckId, 'return-call', ['Второй ответ', 'Second answer'],
    ['Во втором ответе изменилась середина. Настенные часы с ней согласились. За окном осталось прежнее время суток.',
      'The middle group changed the second time round. The wall clock agreed with it. The sky outside stuck to its story.'])
  note(knows('dawn-call'), deckId, 'dawn-call', ['Сообщение с утра', 'Morning message'],
    ['Утром приёмник повторил первый ответ. Плёнка даже не шевельнулась.',
      'This morning the receiver repeated the first answer. The tape never moved.'])
  note(bag.bay && (bag.paperSeen?.('luggageTag') || knows('bag-tag') || knows('tag-ring') || knows('bag-pull')),
    'backpack', 'bag-tag', ['Над пряжкой', 'Above the buckle'],
    ['Латунная бирка с моим знаком. Над правой пряжкой рюкзака как раз для неё место.',
      'A brass tag with my mark. Just enough room for it above the right buckle of my backpack.'])
  note(knows('tag-ring'), 'backpack', 'tag-ring', ['Звонок', 'Special delivery'],
    ['Ночная почта пришла. На рюкзаке звякнула бирка. Обычно так делают двери.',
      'Night post arrived. The tag on my pack rang. Usually the door does that.'])
  note(knows('bag-pull'), 'backpack', 'bag-pull', ['Выдача багажа', 'Baggage claim'],
    ['Посылку выдала подкладка. Коробка осталась в баке. Бирка остыла до утра.',
      'The lining handed me my parcel. The box stayed behind. The tag has gone cold until morning.'])
  note(knows('dial'), dialId, 'dial', ['Первый контакт', 'First contact'],
    ['Радиодеталь встала в гнездо. На приборе ожил переключатель.', 'A radio part clicked into the socket. A switch on the instrument came to life.'])
  note(knows('dial-hour'), dialId, 'dial-hour', ['Стрелки', 'Hands'],
    ['Перевёл часы на приборе. Телефон и солнце послушно сверились.', 'I set the clock. My phone and the sun both fell into line.'])
  note(knows('dial-sky'), dialId, 'dial-sky', ['Облако', 'Cloud'],
    ['Сменил погоду. Посёлок принял мой прогноз за распоряжение.', 'I changed the weather. The town took my forecast as an order.'])
  note(knows('dial-leaf'), dialId, 'dial-leaf', ['Листок', 'Leaf'],
    ['Щелчок, и за окном другое время года. Берёзы отнеслись к этому серьёзно.', 'One click and the season changed. The birches took it very seriously.'])
  note(knows('dial-year'), dialId, 'dial-year', ['Праздничная кнопка', 'Public holiday'],
    ['Включил Новый год. Заодно выяснилось, кто отвечает за праздники.', 'I switched on New Year. Apparently I’m in charge of public holidays.'])
  note(knows('west-gate'), 'shift', 'west-gate', ['Западные ворота', 'West gate'],
    ['Прошёл через раздвижные ворота подстанции. На щитке месяц, перечёркнутая молния и пара лампочек.',
      'I walked through the sliding gate at the substation. On the panel, a moon, a crossed-out bolt of lightning and a pair of bulbs.'])
  note(matchingClock(bag), dialId, 'clock-slot', ['Знакомые часы', 'The same clock'],
    ['Первое деление на приборе, второе место под крышкой бака. У часов даже стрелки стоят одинаково.',
      'First mark on the dial, second slot under the bin lid. Even the hands of the little clocks agree.'])
  note(knows('updraft'), dialId, 'updraft', ['Местные осадки', 'Local showers'],
    ['Красная кнопка даёт прогноз для одной детали. Дождь идёт от неё вверх. Под крышей тоже.',
      'The red button gives a forecast for a single part. Rain falls up from it. Even indoors.'])
  note(bag.noted?.devices?.has(mapperId), mapperId, 'paths', ['Мои шаги', 'Footsteps'],
    ['На карте уже нарисована дорога, по которой я сюда пришёл.', 'The map already shows the route I took to get here.'])
  note(knows('map'), mapperId, 'map', ['Знакомые места', 'Familiar places'],
    ['Карта в своём гнезде переносит меня к знакомым меткам.', 'With the map equipped, I can jump to pins for places I’ve visited.'])
  note(knows('class-seat'), 'shift', 'class-seat', ['Двадцать четвёртый', 'Number 24'],
    ['В тетради над школой не хватало одной тени. Стул остался на бумаге. Я оказался на склоне над «Ровным».',
      'The notebook above the school was one shadow short. The chair stayed on the paper. I was on the slope above Rovnoye.'])
  note(bag.stampCount, mapperId, 'summit', ['Горный маршрут', 'Summit line'],
    ['Подпись в тетради и оплаченный штамп дают постоянную остановку на карте.', 'My signature in a summit book and a paid stamp make a permanent stop on the map.'])
  note(bag.carbonStop || knows('carbon-ride') || bag.archive?.includes('carbon-copy'), mapperId, 'carbon-copy', ['Копирка', 'Carbon paper'],
    ['Снял оттиск места. На карте появилась новая остановка. Прямо под ногами.',
      'I took an impression of the ground. A new stop appeared on the map. Right under my feet.'])
  note(knows('carbon-ride'), mapperId, 'carbon-ride', ['Чистый лист', 'Blank again'],
    ['Я снова на месте, а копия исчезла. Бумага чистая, можно снять ещё один оттиск.',
      'Back where I stood. The copy is gone. The paper is ready for another impression.'])
  for (const [id, { name, detail }] of Object.entries(impressions))
    note(traced(bag.loopMask, id), mapperId, 'carbon-' + id, name, detail)
  for (const [id, { name, detail }] of Object.entries(comparisons))
    note(knows(comparisonId(id)) && comparisonFor(id, bag), mapperId, comparisonId(id), name, detail)
  for (const [item, digit] of imprintDigits) {
    note(bag.tracings?.includes(item), item, 'stamp-' + item, ['Оттиск', 'Rubbing'],
      ['Под молотками видна цифра ' + digit + '.', 'Under the crossed hammers I can make out a ' + digit + '.'])
  }

  note(s.discoveries & clues.dispatch, 'shift', 'dispatch', ['Наряд', 'Shift order'],
    ['На контрольном блоке в карьере велено сделать скол. Весы опечатывают камень до утра.', 'The order calls for a chip off the quarry’s test block. The scales seal it in until morning.'])
  note(bag.weighbill >= 1, 'shift', 'rock', ['Лента весов', 'Scale roll'],
    ['Скол исчез, зажим не открывался. На бумаге скол остался.', 'The cut vanished. The clamp never opened. The paper still remembers the cut.'])
  note(knows('zero-load'), 'shift', 'zero-load', ['Масса нетто', 'Net weight'],
    [`Как только подошвы оторвались от плиты, кольцо приподнялось. С весов на «Ровном» прямо к зелёному люку вагона № ${sampleWagon}. Масса пассажира — 0 г.`,
      `As soon as both soles left the plate, the ring lifted. Straight from the Rovnoye scales to the green hatch on wagon ${sampleWagon}. Passenger weight 0 g.`])
  note(bag.weighbill === 3 || bag.paperSeen?.('meterStrip'), 'shift', 'pulse', ['Обратная линия', 'Return line'],
    ['Один импульс. В карьере 23:59:59, на подстанции уже 06:00.', 'The same pulse reads 23:59:59 at the quarry and 06:00 at the substation.'])
  note(bag.paperSeen?.('meterStrip', true), 'shift', 'circuit', ['На обороте ленты', 'On the back of the strip'],
    ['Стрелка счётчика за нулём. От двух жёлтых контактов провода тянутся к паре телефонов.',
      'The needle is below zero. Wires run from two yellow contacts to a pair of phones.'])
  note(knows('line-tag'), 'shift', 'line-tag', ['Две трубки', 'Two handsets'],
    ['Когда пошёл ток с карьера, на реле проступили два телефона. Белый и чёрный. Между ними один провод.',
      'When the quarry current came through, a pair of phones appeared on the relay. Black and ivory, with a single wire between them.'])
  note(bag.weighbill >= 3, 'shift', 'print', ['Накладная', 'Waybill'],
    ['С карьера списали 18 часов. Кузнечному выдали один вторник. Подпись моя.', 'The quarry was debited 18 hours. Kuznechnoe was issued one Tuesday. My handwriting.'])
  note(knows('roll-back') || bag.counterfoil, 'shift', 'roll-back', ['На пальцах', 'Carbon fingers'],
    ['На обороте накладной три вмятины. Теперь у меня на пальцах три синих значка.', 'Three dents on the back of the waybill. I now have three blue symbols on my fingertips.'])
  note(bag.paperSeen?.('counterfoil'), 'shift', 'counterfoil', ['Подъём № 7', 'Lift 7'],
    [`Ход клети — ноль. Ход поверхности — ${benchDrop.replace('.', ',')} м вверх. Что тогда стоит на месте?`,
      `Cage travel zero. Surface travel ${benchDrop} m upwards. Which one is standing still?`])
  note(knows('direct-line'), 'shift', 'direct-line', ['Прямая линия', 'Direct line'],
    ['Белый телефон в дежурке. Вместо гудка из него вылезла настольная лампа. На листке тень кресла на пяти колёсиках. Самого кресла нет.',
      'The ivory phone in the duty room grew a desk lamp. A chair with five little wheels cast a shadow on the paper. No chair.'])
  note(bag.paperSeen?.('rubbing', true), 'rail', 'wagon-stamp', ['Вместо подписи', 'In place of a signature'],
    [`На обороте ленты с весов пара ботинок повисла над вагоном № ${sampleWagon}. Стрелка на нуле.`,
      `On the back of the scale strip, two boots hang over wagon ${sampleWagon}. The needle reads zero.`])
  note(knows('wagon-leaf'), 'rail', 'wagon-leaf', ['На полях', 'In the margin'],
    [`Вагон № ${sampleWagon}. Под номером кто-то обвёл красным маленький зелёный прямоугольник.`,
      `Wagon ${sampleWagon}. Someone circled a little green rectangle below the number in red.`])
  note(knows('sample'), 'rail', 'sample', ['Проба из вагона', 'Wagon sample'],
    ['Под лупой в камне видны весы и два зажима. Один синий, другой красный. На табло 23:59.',
      'Under the lens the stone shows scales with two clamps. One blue, one red. The clock reads 23:59.'])
  note(knows('spill'), 'rail', 'spill', ['У рельсов', 'Beside the track'],
    ['Второй срез. Щебень с двумя полосками, жёлтая рукавица и кольцо под маленьким паровозом. Вагон ещё полный.',
      'Second layer. Two stripes through the stone, a yellow glove, a ring under a little locomotive. The wagon is still full.'])
  note(knows('blank-granite'), 'rail', 'blank-granite', ['Пустая строка', 'Blank line'],
    ['В глубине камня — конверт с карандашом на бечёвке. Обратный адрес пустой.',
      'Deep in the stone, an envelope with a pencil on a string. The return address was blank.'])
  note(knows('blank-press'), 'rail', 'blank-press', ['До востребования', 'Poste restante'],
    ['На повороте из гранита выдавили конверт. К чему ещё привязывают карандаш на бечёвке?',
      'At the bend they squeezed an envelope out of a stone. How many things come with a pencil on a string?'])
  note(knows('granite'), 'rail', 'granite', ['Срез породы', 'Cross section'],
    ['На третьем срезе — наша комната в шесть утра. На бумаге в принтере моя метка.',
      'The third layer shows our room at six. My mark is on the paper in the printer.'])
  note(bag.calendar?.etchings?.at(-1), 'rail', 'granite-proof', ['Зазубрина', 'A little nick'],
    ['На листке моя царапина из вагона. На камне она была вдавлена. На бумаге выпуклая.',
      'There’s my scratch from the wagon, on a calendar leaf. It went into the stone. It stands out on the paper.'])
  note(knows('granite-run'), 'rail', 'granite-run', ['Остановка по звонку', 'One bell'],
    ['До поворота ехали вместе с гранитом. Там у путей стоит пресс. На станине выбито 7–20.',
      'The granite and I got off at the bend. There’s a press beside the track. Stamped into the frame, 7–20.'])
  note(knows('day-press'), 'rail', 'day-press', ['Пробный оттиск', 'Proof copy'],
    ['Под вал попал гранит. На выходе наша комната, шесть утра. Даже кровать заправлена. Можно печатать сразу выспавшихся?',
      'Granite went under the roller. Out came our room at six in the morning, bed made. Can they print us well rested?'])
  note(knows('balance-mark'), 'rail', 'balance-mark', ['Заело маховик', 'Wheel stuck'],
    ['Вместо времени выскочил рисунок. Кирки, весы, камень с голубой жилкой.',
      'Instead of a time I got a drawing. Crossed picks, scales, a block of stone with a blue vein.'])
  note(knows('ivory-mark'), 'rail', 'ivory-mark', ['Под абажуром', 'Under the shade'],
    ['Нажимаю на лампу, получаю два телефона. У белого горит зелёный глазок.',
      'Pressed a lamp and got two phones. The ivory one has a little green eye.'])
  note(knows('wagon-mark'), 'rail', 'wagon-mark', ['Не хватает подписи', 'Unsigned'],
    ['Вместо подписи у них гвоздь. Рядом красный вагон с зелёным люком.',
      'In the space for a signature, a nail. Beside it a rusty red wagon with a green hatch.'])
  note(knows('proof-clock'), 'rail', 'proof-clock', ['Минута туда, минута сюда', 'A minute either way'],
    ['На верхнем штампе два времени. Поворачиваю колесо, прокалывается только одно.',
      'Two times on the stamp above the wheel. Each turn punches just one.'])
  note(knows('proof-light'), 'rail', 'proof-light', ['Под лампой', 'Under the lamp'],
    ['Под абажуром светло. На крошечном экране уже 06:01. А только что было без минуты шесть.',
      'Light under the shade. The little screen reads 06:01. A moment ago it was a minute to six.'])
  note(knows('proof-fold'), 'rail', 'proof-fold', ['Под полом', 'Under the floor'],
    ['Моя царапина с гранита оказалась на полоске. Подогнул её под комнату.',
      'My scratch in the granite turned up on the strip. I folded it under the room.'])
  note(knows('spare-place'), 'rail', 'spare-place', ['Свободное место', 'A place laid'],
    ['Оставил место за столом. На обороте оттиска — след от стакана. Откуда я знаю этот почерк?',
      'I left a place at the desk. A tea ring on the back of the slip. Where do I know that handwriting from?'])
  note(knows('quiet-room'), 'rail', 'quiet-room', ['Потише', 'Keep it down'],
    ['Задвинул кресло. Экран погас. На обороте оттиска — следы. Кто-то прошёл по бумаге на цыпочках.',
      'I tucked the chair in. The screen went dark. Someone walked across the back of the slip on tiptoe.'])
  note(knows('ink-ride'), 'rail', 'ink-ride', ['Порожняком', 'Running empty'],
    ['Сорванный до 07:15 листок довёз меня до весовой. Теперь на бумаге одни рельсы.',
      'I tore the page off before 07:15. It took me back to the scales. Just the tracks left on the paper.'])
  note(bag.coachPrint >= 1, 'rail', 'coach-print', ['Место у окна', 'Window seat'],
    ['Вагон 01. На стекле осталась моя ладонь. Из пустого вагона постучали в ответ.',
      'Coach 01. I left a palm print on the glass. Someone in the empty carriage knocked back.'])
  note(bag.coachPrint === 3, 'rail', 'coach-pair', ['Два пассажира', 'Two passengers'],
    ['Второй след изнутри. Даже кривой мизинец мой. Я приложил ладонь. Стекло щёлкнуло, как компостер.',
      'The second print was on the inside. Even the crooked little finger is mine. I put my hand to it. The glass clicked like a ticket punch.'])
  note(knows('seat-ride'), 'rail', 'seat-ride', ['Остановка по требованию', 'Request stop'],
    ['Из вагона 01 я вышел там, где сел в электричку. Рельсы туда ещё не провели.',
      'I stepped off coach 01 right where I boarded. They haven’t laid the tracks there yet.'])
  note(knows('outbound') || bag.railway === 1 && bag.paperSeen?.('railTicket'), 'rail', 'outbound', ['Туда', 'Outbound'],
    ['Вторник, 23:59. Багаж на месте. Пассажира потеряли.', 'Tuesday, 23:59. The bag is accounted for. The passenger is missing.'])
  note(knows('return') || bag.railway === 2 && bag.paperSeen?.('railTicket'), 'rail', 'return', ['Обратно', 'Return'],
    ['На просвет проступило обратное время. Вторник, 06:00. Стрелка указывает влево.', 'Held to the light, the ticket shows a return time. Tuesday, 06:00. The arrow points left.'])
  note(bag.railway === 3 || knows('rail'), 'rail', 'rail', ['Бессрочно', 'Lifetime pass'],
    ['Багаж меня опознал. Проездной в разделе «Цели» возит от станции к подъезду и обратно.', 'My luggage identified me. My pass under Objectives runs between the station and our front steps.'])

  note(bag.fitted?.('lens'), 'lens', 'range', ['Насечка', 'Etched glass'],
    ['На стёклах проступили деления. Такие же на табличке самописца.',
      'Fine lines appeared on the glass. The same ones as on the recorder plate.'])
  note(knows('measured'), 'lens', 'measured', ['Дальномер', 'Rangefinder'],
    ['Цифры в окуляре — расстояние в метрах. Ни одной рулетки при этом не пострадало.',
      'The number in the eyepiece is a distance in metres. No tape measures were harmed.'])
  note(knows('sight-step'), 'lens', 'sight-step', ['Цена деления', 'One division'],
    ['У жёлтой рейки свёл два полукруга в бинокле и перешагнул на другой уступ.',
      'Two half circles met in the binoculars. One step put me beside the next yellow staff.'])
  note(knows('cuff'), 'coat', 'cuff', ['След на рукаве', 'On my sleeve'],
    ['На латунном талоне три витка медной проволоки. Сверху и снизу по стежку.', 'Three turns of copper wire on the brass ticket. A stitch at the top and another at the bottom.'])
  note(knows('pale-stitches'), 'coat', 'pale-stitches', ['На спине', 'On the back'],
    ['У вышитого листка четыре бледные петельки. Между обрывками медной нити круглый след.',
      'Four pale buttonholes by an embroidered leaf. A circle worn into the cloth between two broken copper threads.'])
  note(knows('four-stitches'), 'coat', 'four-stitches', ['У листка', 'Beside the leaf'],
    ['Красная, жёлтая, синяя, зелёная. Ниже из шва торчат два медных конца.',
      'Red, yellow, blue, green. Two ends of copper wire poke through the seam just below.'])
  note(bag.fitted?.('coat'), 'coat', 'lining', ['Медный шов', 'Copper seam'],
    ['Витки легли точно между строчками на спине. К ним даже провод не подвели.',
      'The coil fits exactly between the two rows of stitches on the back. Nothing is wired to it.'])
  note(bag.hatchMask & 1, 'coat', 'cold-ticket', ['Синий стежок', 'Blue stitch'],
    ['Талон примерзает к металлу, а к подкладке пришился сам.', 'The ticket froze to the metal but sewed itself into the lining.'])
  note(bag.hatchMask & 2, 'coat', 'heat-ticket', ['Красный стежок', 'Red stitch'],
    ['От талона шёл пар. Нитка осталась холодной.', 'The ticket was steaming. The thread stayed cool.'])
  note(bag.hatchMask === 3, 'coat', 'balance', ['Взаимозачёт', 'Even exchange'],
    ['Рукава меняются теплом. На улице стало легче и в жару, и в мороз.', 'The sleeves trade heat. Both hot and cold weather feel milder now.'])
  note(bag.fitted?.('felt'), 'felt', 'cushion', ['Подшито', 'New soles'],
    ['Белые стежки по краю подошвы. Нажимаю на пятку — хрустит, как снег.',
      'White stitches around the sole. Press the heel and it crunches like snow.'])
  note(knows('soft-step'), 'felt', 'soft-step', ['Мягкая посадка', 'Soft landing'],
    ['Приземление — как в сугроб. Под ногами камень. Пятки целы.',
      'Landed in a snowdrift. Looked down. Solid rock. Both heels accounted for.'])
  for (const [item, detail] of meals) {
    note(knows(item), item, item, ['Восстановление', 'Recovery'], detail)
  }
  return Array.from(pages, ([id, notes]) => ({ id, notes }))
}

// The inspector can show an observation before the phone has received it.
export function fieldNotes(s, bag, item) {
  if (!story()) return []
  return observed(s, bag, known => known).find(page => page.id === item)?.notes ?? []
}

export function discoveryList(s, bag) {
  return story() && bag.linked ? observed(s, bag, known => known) : []
}

export function savedDiscoveries(ids) {
  const archived = new Set(ids)
  return observed({}, {}, (_, id) => archived.has(id))
}
