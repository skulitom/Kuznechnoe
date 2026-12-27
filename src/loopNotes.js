import { fullLoop, loopBits, registeredSplit } from './loopIds.js'

export const impressions = {
  echo: {
    name: ['Отпечаток', 'Afterimage'],
    detail: ['На пальцах синяя краска. На просвет читаю три слова — перрон, весовая, мастерская. Вблизи узнаю след и без резонанса.',
      'Blue ink on my fingers. Three stops show through the paper. The platform, the quarry scales, the Fold workshop. Up close I can spot the traces even after Attuned fades.'],
  },
  station: {
    name: ['Перрон', 'Platform'],
    detail: ['В каждом окне по проколу. Интересно, совпадут ли они с дырочками на билете из кассы?',
      'A pinhole in each window. I wonder if they line up with the punches on a ticket from the station.'],
  },
  scales: {
    name: ['Весовая', 'Quarry scales'],
    detail: ['На ленте весов вместо «кг» напечатано «часов». Сгиб как раз по ширине бумаги в моём принтере.',
      'The scale roll says “hours” where the kilos should be. The fold is exactly the width of the paper in my printer.'],
  },
  fold: {
    name: ['Мастерская', 'Fold workshop'],
    detail: ['Под пустым стулом медная нить сшила оба листка. На одном конце иней, другой обжигает пальцы.',
      'Below the empty chair, a copper thread stitches both sheets together. One end is frosty. The other stings my fingers.'],
  },
  complete: {
    name: ['Один пассажир', 'One passenger'],
    detail: [`Сложил по проколам. Два отпечатка пальца стали одним. Теперь после сбоя копия догоняет меня за ${registeredSplit} с.`,
      `I folded the slip along the holes. Two thumbprints became one. After a bad jump my double catches up in ${registeredSplit} seconds.`],
  },
}

export const traced = (mask, id) => id === 'complete' ? mask === fullLoop : !!(mask & loopBits[id])
