import { fullLoop, loopBits, registeredSplit } from './loopIds.js'

export const impressions = {
  echo: {
    name: ['Отпечаток', 'Afterimage'],
    detail: ['На пальцах синяя краска. На просвет читаю три слова — перрон, весовая, мастерская. Вблизи узнаю след и без резонанса.',
      'Blue ink on my fingers. Three stops show through the paper. The platform, the quarry scales, the Fold workshop. Up close I can spot the traces even after Attuned fades.'],
  },
  station: {
    name: ['Перрон', 'Platform'],
    detail: ['В 23:59 пробили один билет. На обороте два следа от компостера. На втором уже шесть утра.',
      'One ticket punched at 23:59. On the back there are two holes. The second one says 06:00.'],
  },
  scales: {
    name: ['Весовая', 'Quarry scales'],
    detail: ['Весы на нуле. Из щели ползёт лента. Вместо килограммов на ней отпечаталось восемнадцать часов.',
      'The needle is at zero. A strip feeds out of the scales. Where the weight should be, it reads eighteen hours.'],
  },
  fold: {
    name: ['Мастерская', 'Fold workshop'],
    detail: ['Медная нить прошила оба слоя копирки. Потянул за кончик, и две строчки легли одна на другую.',
      'A copper thread runs through both sheets. I pulled the loose end and the two lines of stitching became one.'],
  },
  complete: {
    name: ['Один пассажир', 'One passenger'],
    detail: [`Сложил по проколам. Вместо двух отпечатков пальца остался один. Теперь после сбоя копия догонит меня за ${registeredSplit} с.`,
      `I folded the slip along the holes. Two thumbprints became one. After a bad jump my other self now catches up in ${registeredSplit} seconds.`],
  },
}

export const traced = (mask, id) => id === 'complete' ? mask === fullLoop : !!(mask & loopBits[id])
