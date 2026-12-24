// Achievements: name, then what to do for it. IDs are kept in saves, so they
// never change. 'find' and 'eggs' belonged to retired ones.
export const badges = {
  pet: ['Мур-мур', 'Purrfect', 'Погладьте кошку', 'Pet a cat'],
  cats: ['Кошачий круг', 'Cat whisperer', 'Погладьте всех 8 местных уличных кошек', 'Pet all eight local street cats'],
  visitors: ['В любую погоду', 'Come rain or shine', 'Погладьте всех 9 кошек-гостей', 'Pet all nine visiting cats'],
  secret: ['Первый контакт', 'First contact', 'Раскройте секрет', 'Discover a secret'],

  steps: ['Первые следы', 'First tracks', 'Пройдите 100 шагов', 'Take 100 steps'],
  bench: ['Передышка', 'Taking five', 'Посидите на скамейке', 'Sit on a bench'],
  train: ['Все по местам', 'All aboard', 'Войдите в электричку', 'Board the commuter train'],
  roof: ['Вид с крыши', 'Rooftop view', 'Заберитесь на крышу', 'Climb onto a roof'],
  swim: ['Заплыв', 'Making waves', 'Поплавайте в озере', 'Swim in the lake'],
  farSwim: ['Дальний заплыв', 'The long swim', 'Проплывите 300 м, не выходя на берег', 'Swim 300 m without coming ashore'],
  ice: ['По тонкому льду', 'On thin ice', 'Зимой выйдите на лёд', 'Walk out onto the ice in winter'],
  berries: ['Лесное лукошко', 'Berry picker', 'Попробуйте три вида лесных ягод', 'Taste three kinds of wild berries'],
  snake: ['Ужик', 'Small and shy', 'Разглядите ужа. Он маленький, совсем не опасный и живёт у воды', 'Get a good look at a grass snake. They are small, harmless and live near water'],
  plantain: ['До свадьбы заживёт', 'Good as new', 'Приложите подорожник после крапивы, как в детстве', 'Lay a plantain leaf on a nettle sting, as children do'],
  pigeons: ['Гули-гули', 'Bird feeder', 'Насыпьте семечек и соберите вокруг себя 10 голубей', 'Scatter sunflower seeds and gather ten pigeons around you'],
  snacks: ['Дегустатор', 'Local flavours', 'Попробуйте 10 разных продуктов из магазинов', 'Try 10 different things from the shops'],
  kitchen: ['Как у бабушки', 'Just like grandma’s', 'Приготовьте и попробуйте 5 разных блюд на кухне в доме Новостроек, 4', 'Cook and taste 5 different dishes in the kitchen at 4 Novostroyek'],
  radio: ['Радиолюбитель', 'Radio ham', 'Найдите 6 разных деталей от старых радио и телевизоров. Ищите у мусорных баков, больше всего их рядом с домом Новостроек, 4', 'Find 6 different parts of old radios and televisions. Look round the rubbish bins, most of all near 4 Novostroyek'],
  campfire: ['С дымком', 'Smoky flavour', 'Поджарьте что-нибудь на костре в лесу и съешьте', 'Toast something over a campfire in the forest and eat it'],
  storm: ['Гроза над озером', 'Storm watcher', 'Побывайте на пляже Окунёвки в грозу', 'Stand on Okunovka Beach in a thunderstorm'],
  newYear: ['С Новым годом!', 'Happy New Year!', 'Подойдите к новогодней ёлке у Дома культуры', 'Visit the New Year tree at the House of Culture'],
  farSteps: ['Десять тысяч', 'Ten thousand', 'Пройдите 10 000 шагов', 'Take 10,000 steps'],

  summit: ['Выше всех', 'Top of the world', 'Поднимитесь на самую высокую гору, 70 м. Она стоит у шоссе на Окунёвку', 'Climb the highest hill, 70 m. It rises beside the road to Okunovka'],
  hills: ['Три вершины', 'Three summits', 'Поднимитесь выше 60 м на трёх холмах вдали друг от друга', 'Climb above 60 m on three hills, far apart from one another'],
  sunrise: ['Утро на высоте', 'Morning from the top', 'Встретьте утро на холме выше 60 м', 'See the morning from a hill above 60 m'],
  trek: ['Через весь посёлок', 'The whole way', 'Пройдите пешком от центра посёлка до пляжа Окунёвки или обратно', 'Walk from the town centre to Okunovka Beach, or back'],
  ruins: ['Недострой', 'Unfinished business', 'Спуститесь в котлован среди леса', 'Climb down into the foundations in the forest'],
  overlook: ['Золотой купол', 'The golden dome', 'Найдите в лесу гранитный уступ с видом на храм', 'Find the granite ledge in the woods that looks out at the church'],
  mast: ['На связи', 'Full signal', 'Подойдите к подножию вышки связи', 'Reach the foot of the radio tower'],
  pond: ['Тихий пруд', 'Still water', 'Дойдите до лесного пруда к востоку от вышки', 'Reach the forest pond east of the radio tower'],
  bog: ['За болотом', 'Beyond the bog', 'Выйдите к берегу Малого Волковского озера', 'Reach the shore of Lake Maloye Volkovskoye'],
  quarry: ['Первый ряд', 'Front row', 'Застаньте взрыв в карьере «Ровное» ближе чем в 600 м', 'Be within 600 m of a blast at Rovnoye quarry'],
  places: ['Знаю каждый угол', 'Know every corner', 'Придите в 25 мест, отмеченных на карте', 'Walk to 25 places marked on the map'],

  offGround: ['Руки помнят', 'Hands remember', 'Поднимитесь по скале на 5 метров', 'Climb five metres of rock'],
  tenMetres: ['Четвёртый этаж', 'Fourth floor', 'Поднимитесь по стене на 10 метров, не касаясь земли. Отдыхать на уступах можно', 'Climb 10 m up a wall without touching the ground. You may rest on ledges'],
  quarryWall: ['Без лифта', 'No lift', 'Поднимитесь на 20 метров по стене карьера, не касаясь земли', 'Climb 20 m up a quarry wall without touching the ground'],
  wetRock: ['Дождь не помеха', 'Rain or no rain', 'Выберитесь на верх скалы под дождём, хотя бы на 4 метра', 'Climb out on top of a rock face in the rain, at least 4 m up'],
  downClimb: ['Задний ход', 'Reverse gear', 'Слезьте по скале на 8 метров, не спрыгивая', 'Climb down 8 m of rock without jumping off'],
  caught: ['Передумали', 'Second thoughts', 'Ухватитесь за скалу в падении', 'Catch hold of the rock in mid-fall'],
  threeTops: ['Здесь были мы', 'We were here', 'Распишитесь в тетрадях на трёх вершинах', 'Sign the notebooks on three tops'],
  allTops: ['Полная тетрадь', 'A full notebook', 'Распишитесь на всех 12 вершинах', 'Sign the notebooks on all 12 tops'],
  safeHands: ['Надёжные руки', 'Safe hands', 'Удержите на верёвке друга, который сорвался со скалы', 'Hold a friend on the rope when they fall off a rock'],
  lentHand: ['Дай руку', 'Lend a hand', 'Подайте другу руку сверху и вытащите его', 'Reach down to a friend and pull them up'],
  samePen: ['Одной ручкой', 'Sharing a pen', 'Распишитесь на вершине вместе с другом', 'Sign a notebook on a top together with a friend'],

  together: ['Рука об руку', 'Side by side', 'Пройдите рядом с другом 100 м', 'Walk 100 m next to a friend'],
  waves: ['Привет!', 'Hello there', 'Помашите друг другу', 'Wave to a friend and get a wave back'],
  sideBySide: ['Место рядом', 'Room for one more', 'Посидите рядом с другом', 'Sit down next to a friend'],
  shoulders: ['На плечах', 'Piggyback', 'Встаньте другу на плечи или поднимите его на своих', 'Stand on a friend’s shoulders, or carry a friend on yours'],
  flip: ['Сальто вдвоём', 'Double act', 'Сделайте сальто с плеч друга', 'Backflip off a friend’s shoulders'],
  snowball: ['Снежный бой', 'Snowball fight', 'Попадите в друга снежком', 'Hit a friend with a snowball'],
  spark: ['Поделиться огоньком', 'Pass the flame', 'Зажгите один бенгальский огонь от другого', 'Light one sparkler from another with a friend'],
  roped: ['В одной связке', 'Roped together', 'Поднимитесь с другом на самую высокую гору', 'Climb the highest hill with a friend'],
  four: ['Все в сборе', 'Full house', 'Соберитесь на прогулке вчетвером', 'Get four people on one walk'],
}

// The phone lists them in these chapters.
export const chapters = [
  { name: ['Прогулка', 'Out and about'], ids: ['steps', 'bench', 'train', 'roof', 'swim', 'farSwim', 'ice', 'berries', 'snake', 'plantain', 'pigeons', 'snacks', 'kitchen', 'radio', 'campfire', 'storm', 'newYear', 'farSteps'] },
  { name: ['Походы', 'Hikes'], note: ['Засчитываются, если прийти пешком', 'These count when you arrive on foot'],
    ids: ['summit', 'hills', 'sunrise', 'trek', 'ruins', 'overlook', 'mast', 'pond', 'bog', 'quarry', 'places'] },
  { name: ['Скалолазание', 'Climbing'], note: ['Тетради лежат в коробках, в каменных турах на вершинах', 'The notebooks are in tins, in the cairns on the tops'],
    ids: ['offGround', 'tenMetres', 'quarryWall', 'wetRock', 'downClimb', 'caught', 'safeHands', 'lentHand', 'threeTops', 'allTops', 'samePen'] },
  { name: ['Вместе', 'Together'], ids: ['together', 'waves', 'sideBySide', 'shoulders', 'flip', 'snowball', 'spark', 'roped', 'four'] },
  { name: ['Кошки и секреты', 'Cats and secrets'], ids: ['pet', 'cats', 'visitors', 'secret'] },
]

// How many it takes for those that count something.
export const goals = { steps: 100, farSteps: 10000, berries: 3, snacks: 10, kitchen: 5, radio: 6, hills: 3, places: 25, threeTops: 3, allTops: 12, cats: 8, visitors: 9 }
