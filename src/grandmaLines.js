import { breakfastDishes, glass, plateNames } from './teaPlan.js'

const dishes = {
  'home-borsch': ['Чай на кухне. В борщ я тебе сметанки положила.',
    'Tea’s in the kitchen. I put a little sour cream in your borscht.'],
  'home-pancakes': ['На кухне чай и блины. Верхний с хрустящим краешком, как ты любишь.',
    'Tea and pancakes in the kitchen. The top one’s got that crispy edge you like.'],
  'home-peppers': ['Чай налила. На кухне фаршированные перцы, с рисом.',
    'I’ve poured the tea. There are stuffed peppers in the kitchen, the ones with rice.'],
  'home-olivier': ['На кухне чай и оливье. Что ж теперь, до Нового года ждать?',
    'Tea and Olivier salad in the kitchen. Who says we have to wait for New Year?'],
}

export function breakfastLines(tea) {
  const dish = tea?.dish ?? breakfastDishes[1]
  const [ru, , en] = plateNames[dish]
  return {
    breakfast: dishes[dish],
    forEveryone: [`Всем налила чаю, на столе ${ru}. Тебе салфетку веером сложила.`,
      `Tea and ${en} for everyone. I folded your napkin into a fan.`],
    byNapkin: ['Твой чай у салфетки, я её веером сложила.', 'Your tea’s by the folded napkin.'],
    poured: ['Твой чай на синем блюдце.', 'Your tea’s on the blue saucer.'],
    plate: tea?.settings
      ? [`Тебе оставила ${ru} у салфетки. Видишь веер?`, `I left you ${en} by the napkin. See the little fan?`]
      : [`На кухне тебе ${ru}. Нюша уже завтракала, что бы она ни говорила.`,
        `I left you ${en} in the kitchen. Nyusha’s had her breakfast, whatever she tells you.`],
    together: ['Ну, давай чайку со мной. У меня свой стакан.', 'Come have a sip with me. I’ve got my own glass.'],
  }
}

export function breakfastCue(s, bag) {
  if (s.watch?.day !== 1) return
  const left = s.tea?.breakfast
  if (left === 3) return s.tea.settings ? 'forEveryone' : 'breakfast'
  if (left & 1) return s.tea.settings ? 'byNapkin' : 'poured'
  if (left & 2) return 'plate'
  if (bag.portions(glass)) return 'together'
}

export const grandmaLines = {
  askKettle: ['Поставь чайник, а? И свой стакан принеси.', 'Put the kettle on, would you? Bring your glass.'],
  askHook: ['Вернулось, говоришь? На крюке у синего кольца во дворе две петельки мои.', 'Came back, did it? See that hook by the blue ring in the yard? My two loops.'],
  askQuarry: ['Семь-двадцать. Я им возврат вязала. На ящике у карьера такое же клеймо.', 'Seven-twenty. I used to tie up their returns. Same stamp on the box by the quarry.'],
  wave: ['А, вот и ты!', 'Ah, there you are!'],
  help: ['Дай-ка я перевяжу. Вот так. Не туго?', 'Let me bandage that. There. Too tight?'],
  toast: ['Ну, за здоровье!', 'To your health!'],
  shush: ['Тише, тише. Спят уже.', 'Shh, easy. They’re asleep.'],
  stroke: ['Ну что, Нюша, почешем за ушком?', 'A scratch behind the ears, Nyusha?'],
  hello: ['Иди сюда, солнышко.', 'Come here, sunshine.'],
  gather: ['Вот она, сыроежка! Под самым листом.', 'A russula! Right under the leaf.'],
  pulse: ['Слышишь? Опять на карьере.', 'Hear that? The quarry again.'],
  back: ['Ну, как погуляли?', 'How was your walk?'],
  bandage: ['Вот и всё. Побереги себя, ладно?', 'There. Take care of yourself, all right?'],
  sew: ['На 7–20 так отмечали обратный путь. Вот наш подъезд.',
    'At 7–20 we marked the way back like this. There’s our front door.'],
  days: ['За все эти вторники мне ещё среду должны.',
    'They still owe me a Wednesday for all these Tuesdays.'],
  mark: ['У карьера есть будка с такой же меткой. Там я первый раз увидела изнанку.',
    'There’s a little box by the quarry with that same mark. That’s where I first saw the other side.'],
  spare: ['Я на каждого по стакану налила. А тот, с краю, уже стоял, когда я встала.',
    'I poured one glass each. The one at the edge was there when I got up.'],
  pocket: ['Сложи бинт пополам. И ещё раз. Теперь три войдут.',
    'Fold the dressing in half. Once more. Now you can fit three.'],
  tea: ['Во дворе у синего кольца крюк лежит. Принеси, покажи. Там узелок мой.',
    'There’s a hook near the blue ring in the yard. Bring it here, let me see. That’s my knot.'],
  show: ['Знаю эту метку. На карьере видела.',
    'I know that mark. Saw it at the quarry.'],
  greet: ['Поставь на кухне чайник, ладно? Принеси свой стакан. У меня ещё не остыл.',
    'Put the kettle on in the kitchen, dear. Bring your glass. Mine’s still warm.'],
}
