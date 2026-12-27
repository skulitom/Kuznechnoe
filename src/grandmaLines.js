import { glass } from './teaPlan.js'

// These short replies are captioned in both languages.
export const breakfastLines = {
  forEveryone: ['Я всем чаю налила, ватрушки ещё тёплые. Тебе салфетку веером сложила.',
    'Tea for everyone, and the buns are still warm. I folded your napkin into a fan.'],
  breakfast: ['На кухне чай и тёплая ватрушка.',
    'Tea and a warm bun in the kitchen.'],
  byNapkin: ['Твой чай у салфетки, я её веером сложила.', 'Yours is the tea by the folded napkin.'],
  poured: ['Твой чай на синем блюдце.',
    'Your tea’s on the blue saucer.'],
  bun: ['Ватрушка на кухне твоя. Нюша уже завтракала, что бы она ни говорила.',
    'That curd bun in the kitchen is yours. Nyusha’s had her breakfast, whatever she tells you.'],
  together: ['Ну, давай чайку со мной. У меня свой стакан.', 'Come have a sip with me. I’ve got my own glass.'],
  bite: ['С изюмом, как ты любишь.', 'Extra raisins, just how you like it.'],
}

export function breakfastCue(s, bag) {
  if (s.watch?.day !== 1) return
  const left = s.tea?.breakfast
  if (left === 3) return s.tea.settings ? 'forEveryone' : 'breakfast'
  if (left & 1) return s.tea.settings ? 'byNapkin' : 'poured'
  if (left & 2) return 'bun'
  if (bag.portions(glass)) return 'together'
}

export const grandmaLines = {
  askKettle: ['Поставь чайник, а? И свой стакан принеси.', 'Put the kettle on, would you? Bring your glass.'],
  askHook: ['У синего кольца во дворе крюк с моим узелком. Покажешь?', 'There’s a hook by the blue ring in the yard. My knot’s on it. Show me?'],
  askQuarry: ['У карьера на ящике такая же метка. Семь-двадцать.', 'Same mark on a box by the quarry. Seven-twenty.'],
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
