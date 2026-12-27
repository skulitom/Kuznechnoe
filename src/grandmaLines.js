import { glass } from './teaPlan.js'

// These short replies are captioned in both languages.
export const breakfastLines = {
  breakfast: ['Чай уже на кухне, рядом с ватрушкой. Садись, выпьем по стаканчику.',
    'Your tea’s in the kitchen, beside the curd bun. Come sit down and have a sip with me.'],
  poured: ['Твой чай на столе, на блюдце с синей каёмкой. Давай со мной.',
    'Your tea’s on the table, on the blue-rimmed saucer. Come have a sip with me.'],
  bun: ['Ватрушка на кухне твоя. Нюша уже завтракала, что бы она ни говорила.',
    'That curd bun in the kitchen is yours. Nyusha’s had her breakfast, whatever she tells you.'],
  together: ['Ну, давай чайку со мной. У меня свой стакан.', 'Come have a sip with me. I’ve got my own glass.'],
  bite: ['С изюмом, как ты любишь.', 'Extra raisins, just how you like it.'],
}

export function breakfastCue(s, bag) {
  if (s.watch?.day !== 1) return
  const left = s.tea?.breakfast
  if (left === 3) return 'breakfast'
  if (left & 1) return 'poured'
  if (left & 2) return 'bun'
  if (bag.portions(glass)) return 'together'
}

export const grandmaLines = {
  askKettle: ['Поставь чайник, а? И свой стакан принеси.', 'Put the kettle on, would you? Bring your glass.'],
  askHook: ['У синего кольца во дворе крюк с моим узелком. Покажешь?', 'There’s a hook by the blue ring in the yard. My knot’s on it. Show me?'],
  askQuarry: ['У карьера ящик с такой же меткой. Там я увидела изнанку.', 'There’s a box with that mark by the quarry. That’s where I saw the other side.'],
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
  sew: ['Видишь нашу кухню на изнанке? Я тебе и на карте дорожку домой подшила. Прямо к подъезду.',
    'See our kitchen on the back? I stitched a way home into your map, too. Right to the front steps.'],
  days: ['За все эти вторники мне ещё среду должны.',
    'They still owe me a Wednesday for all these Tuesdays.'],
  mark: ['У карьера есть будка с такой же меткой. Там я первый раз увидела изнанку.',
    'There’s a little box by the quarry with that same mark. That’s where I first saw the other side.'],
  spare: ['Я на каждого по стакану налила. А тот, с краю, уже стоял, когда я встала.',
    'I poured one glass each. The one at the edge was there when I got up.'],
  pocket: ['Второй карман выверни. Я тебе туда третий вшила. Нас так на Ровном учили.',
    'Turn your second pocket inside out. I sewed a third one in there. They taught us that at Rovnoye.'],
  tea: ['Во дворе у синего кольца крюк лежит. Принеси, покажи. Там узелок мой.',
    'There’s a hook near the blue ring in the yard. Bring it here, let me see. That’s my knot.'],
  show: ['Знаю я этот шов. Ставь чайник. Стакан себе налей, у меня свой.',
    'I know that stitch. Put the kettle on. Pour yourself a glass, I’ve got mine.'],
  greet: ['Поставь на кухне чайник, ладно? Принеси свой стакан. У меня ещё не остыл.',
    'Put the kettle on in the kitchen, dear. Bring your glass. Mine’s still warm.'],
}
