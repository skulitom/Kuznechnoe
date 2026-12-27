// Two halves of a drawing slipped into different summit tins. The answers
// are in the old entries, independent of who signed the book in this walk.
export const sketchPairs = {
  fins: ['school', 'okunovka'],
  scope: ['church', 'south'],
  guard: ['west', 'pit'],
}
export const isSketch = id => Object.hasOwn(sketchPairs, id)
export const sketchProject = Object.fromEntries(Object.entries(sketchPairs).flatMap(([id, pair]) => pair.map(top => [top, id])))
export const sketches = {
  school: {
    question: ['За кем бросились Аня и Гриша с тёплой крышкой?', 'Who did Anya and Grisha chase with the warm lid?'],
    choices: [['За 24-м', 'Number 24'], ['За Костей', 'Kostya'], ['За всем 6 «Б»', 'Class 6B']],
    answer: 1,
    hint: ['Посмотрите, кто был здесь за 25 минут до них.', 'Look for the entry 25 minutes before theirs.'],
    note: ['На полях Костя нарисовал дорожку из мокрых следов до пляжа.', 'In the margin Kostya drew wet footprints leading to the beach.'],
  },
  okunovka: {
    question: ['Крышка нашлась. Чего теперь не хватает Косте?', 'The lid turned up. What has Kostya lost now?'],
    choices: [['Полотенца', 'A towel'], ['Ключа', 'A key'], ['Термоса', 'His thermos']],
    answer: 2,
    hint: ['Прочитайте последнюю строчку за 13 июля.', 'Read the last line from 13 July.'],
    note: ['Костя нарисовал школьный звонок. Рядом отпечаток круглой крышки.', 'Kostya drew a school bell beside a round lid print.'],
  },
  church: {
    question: ['Кого, по словам Лены, здесь ждут?', 'Who did Lena want to send a message to?'],
    choices: [['Карандаш', 'The pencil'], ['Тимура', 'Timur'], ['Олю', 'Olya']],
    answer: 0,
    hint: ['Лена писала в мае. Что пропало из коробки?', 'Lena wrote in May. What went missing from the tin?'],
    note: ['Еле видно карандашную стрелку в сторону Заозёрной улицы.', 'A faint pencil arrow points towards Zaozyornaya Street.'],
  },
  south: {
    question: ['Почему беглый карандаш остался над Заозёрной?', 'Why did the runaway pencil stay above Zaozyornaya?'],
    choices: [['Тише ветер', 'Less wind'], ['Лучше вид', 'A better view'], ['Рядом обед', 'Free lunch']],
    answer: 1,
    hint: ['Оля и Тимур записали его слова на следующий день после побега.', 'Olya and Timur took down its words the day after it left.'],
    note: ['На обороте карандаш вывел купол храма и маленькое «прости».', 'On the back the pencil drew a church dome and wrote a tiny “sorry”.'],
  },
  west: {
    question: ['Какое слово писал Рустам, когда замёрз напиток?', 'Which word was Rustam writing when his drink froze?'],
    choices: [['Лось', 'Moose'], ['Мороз', 'Frost'], ['Чай', 'Tea']],
    answer: 2,
    hint: ['Загляните в январскую запись про −18°.', 'Check the January entry about −18°.'],
    note: ['От пятна чая к западному карьеру тянется пунктир.', 'A dotted trail leads from a tea stain to the western quarry.'],
  },
  pit: {
    question: ['При −20° Рустам не узнал свой почерк. Что ему мешало?', 'At −20° Rustam hardly knew his own handwriting. What got in the way?'],
    choices: [['Варежки', 'Mittens'], ['Ветер', 'Wind'], ['Темнота', 'Darkness']],
    answer: 0,
    hint: ['В первой январской строчке есть подсказка.', 'Look at the first line from January.'],
    note: ['На бумаге след варежки и набросок озера под обрывом.', 'A mitten print frames a sketch of the lake below the cliff.'],
  },
}
