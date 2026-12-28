// The press never lists its requirements. A stuck control earns its
// own drawing. The person at the next desk can have different evidence.
export function pressLeads(s, bag, stage) {
  if (!bag?.neural) return []
  const knows = id => bag.knows(id)
  const leads = []
  function add(task, text, detail, paper) {
    leads.push({ task, text, detail, after: 0, press: true, ...(paper && { paper }) })
  }
  if (!knows('day-press')) {
    if (knows('blank-press')) add('retry-press',
      ['Проверить пресс ещё раз', 'Try the siding press again'],
      ['На конверте с пресса не было адреса. На моей копии он теперь есть.',
        'The press gave me an unaddressed envelope. My copy has an address now.'])
    return leads
  }
  if (bag.roomOrder) {
    add('night-room', ['Утром проверить кресло', 'Check the chair in the morning'],
      ['На спинке креслица защёлкнулся зажим. Оттиск принят. Получатель уже дома.',
        'A clip snapped onto the back of the little chair. Print accepted. The addressee is already home.'])
    return leads
  }
  if (bag.roomPrint) {
    if (!bag.roomPrint.seen) add('return-room',
      ['Сверить кресло с оттиском', 'Compare the chair with the print'],
      ['На спинке крошечного кресла появилась бумажка. А что на настоящем?',
        'A slip of paper appeared on the back of the little chair. What about the real one?'])
    return leads
  }
  const cue = s?.roomProof?.cue
  const marked = id => cue === id || knows(id)
  if (marked('ivory-mark') && !knows('direct-line') && !s?.direct) {
    const diagram = bag.paperSeen?.('meterStrip', true)
    const relay = knows('line-tag')
    add('ivory-mark', diagram || relay
      ? ['Сверить телефоны в дежурке', 'Check the duty room phones']
      : ['Найти пару телефонов', 'Find the pair of phones'],
    diagram || relay
      ? ['Вместо света — два телефона. Как на схеме обратной линии. У белого зелёный глазок.',
        'Two phones where the light should be. The same pair as on the return line. The ivory one has a green eye.']
      : ['Вместо света пресс выдал рисунок. Телефоны стоят вплотную. Один чёрный, другой белый.',
        'Instead of light the press gave me a drawing. Two phones side by side, one black and one ivory.'],
    diagram && 'meterStrip')
  }
  if (marked('balance-mark') && bag.weighbill !== 3) {
    // Away from the machine the unfinished shift already has a lead.
    // Right at the wheel, connect that die to the sheet in this bag.
    if (bag.weighbill) {
      const paper = bag.hasPaper('waybill') ? 'waybill' : bag.weighbill === 2 ? 'meterStrip' : 'rubbing'
      if (cue === 'balance-mark' || !stage) add('balance-mark',
        ['Сверить рисунок с бумагами', 'Compare the die with the paperwork'],
        ['Та же голубая жилка, что на пробе из карьера. Что осталось на бумаге?',
          'That blue vein runs through the test block too. What did it leave on paper?'], paper)
    } else if (cue === 'balance-mark' || !['wait', 'collect'].includes(stage)) {
      add('balance-mark', ['Сверить клеймо весов', 'Check the mark on the scales'],
        ['Кирки как на жетоне. В зажиме гранит с двумя жилками. Голубая выше медной.',
          'The same picks as on the token. Two veins run through the granite in the clamp. Blue above copper.'])
    }
  }
  if (marked('wagon-mark') && !bag.loadInk && !bag.loadPending) {
    const opened = knows('sample') || knows('granite') || knows('blank-granite')
    add('wagon-mark', opened
      ? ['Проверить гвоздь у люка', 'Check the nail at the hatch']
      : ['Найти вагон с зелёным люком', 'Find the wagon with a green hatch'],
    opened
      ? ['На рисунке знакомый люк. Гвоздь длиннее, чем нужно для защёлки.',
        'I know that hatch. The nail in the picture looks far too long for the latch.']
      : ['На рисунке с пресса гвоздь рядом с маленьким люком. На борту красного вагона.',
        'The press drew a nail beside a little hatch in the side of a red freight wagon.'])
  }
  // Keep a pinned drawing alive when its other half turns up. A walker
  // who tried one handle has no reason to know about the other two.
  const ready = bag.weighbill === 3 && knows('direct-line') && (bag.loadInk || bag.loadPending)
  if (ready && !s?.roomProof) {
    add('little-room', ['Снова взглянуть на оттиск', 'Take another look at the print'],
      ['На оттиске у путей всё на месте. Почти. Перед столом пустой прямоугольник ковра.',
        'Everything in the print by the tracks is in place. Almost. A rectangle of bare rug in front of the desk.'])
  } else {
    const retry = id => marked(id) && (!s?.roomProof || cue === id)
    if (retry('balance-mark') && bag.weighbill === 3 && !knows('proof-clock')) add('balance-mark',
      ['Проверить маховик на повороте', 'Check the wheel at the bend'],
      ['Рядом с привесом в накладной — красное колесо с шестью спицами. Такое я уже пытался повернуть.',
        'Beside the extra weight on the waybill, a red wheel with six spokes. I tried to turn one just like it.'], 'waybill')
    if (retry('ivory-mark') && knows('direct-line') && !knows('proof-light')) add('ivory-mark',
      ['Снова нажать на лампу у путей', 'Try the lamp by the tracks again'],
      ['В трубке щёлкнуло. Зелёный глазок на телефоне в точности как на рисунке из-под абажура.',
        'A click on the line. The green eye on the phone matches the one in the drawing under the shade.'])
    if (retry('wagon-mark') && (bag.loadInk || bag.loadPending) && !knows('proof-fold')) add('wagon-mark',
      ['Сверить царапину у пресса', 'Check the scratch at the press'],
      ['У пресса болталась полоска без подписи. А на граните в вагоне теперь моя закорючка.',
        'An unsigned strip hung from the press. The granite in the wagon carries my scribble now.'])
  }
  return leads
}
