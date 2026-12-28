import { tr } from './language.js'
import { story } from './gameMode.js'
import { clueDrawing } from './tishkaDrawing.js'
import { craftArt } from './craftArt.js'
import { canAnswerTishka, tishkaSeen, trailBit } from './tishkaCase.js'

const clues = {
  prints: {
    action: ['Рассмотреть следы', 'Examine pawprints'],
    detail: ['Сырые следы ведут с крыльца в подъезд.', 'Damp pawprints lead in from the porch.'],
    lead: ['Новостроек, 4. Посмотрите под ноги на крыльце у объявления.', 'Look down on the porch beside the poster at 4 Novostroyek.'],
  },
  thread: {
    action: ['Осмотреть нитку', 'Examine thread'],
    detail: ['На перилах зацепилась красная шерстяная нитка.', 'A strand of red wool caught on the railing.'],
    lead: ['Поднимитесь на первый этаж. На изгибе перил что-то краснеет.', 'Something red hangs from the end of the railing at the top of the first flight.'],
  },
  spool: {
    action: ['Осмотреть катушку', 'Examine spool'],
    detail: ['У батареи лежит катушка со следами зубов.', 'Tiny teeth marks on a spool by the radiator.'],
    lead: ['Между третьим и четвёртым этажами следы сворачивают к окну.', 'Between floors 3 and 4 the prints turn towards the window.'],
  },
}

export const trailAction = id => tr(...clues[id].action)
export const trailDetail = id => tr(...clues[id].detail)
export function nextTrailLead(bag) {
  if (story()) {
    if (canAnswerTishka(bag)) return tr('А у подъезда всё ещё «Пропал кот».', 'The porch poster still says “Missing”.')
    if (!bag.tishkaTrail) return bag.petted.has('Tishka') ?
      tr('От двери до самого верха.', 'From the door to the very top.') :
      tr('Ушёл вверх по лестнице.', 'Last seen going upstairs.')
    if (!(bag.tishkaTrail & trailBit.prints)) return tr('Сырой след у двери.', 'A damp mark by the door.')
    if (!(bag.tishkaTrail & trailBit.thread)) return tr('На первой площадке что-то краснеет.', 'A flash of red on the first landing.')
    if (!(bag.tishkaTrail & trailBit.spool)) return tr('Между третьим и четвёртым. У окна.', 'Between the third and fourth floors. By the window.')
    return tr('Наверху кто-то мурлычет.', 'Purring from upstairs.')
  }
  const missing = Object.keys(clues).find(id => !(bag.tishkaTrail & trailBit[id]))
  if (missing) return tr(...clues[missing].lead)
  if (!bag.petted.has('Tishka')) return tr('Прислушайтесь на самом верху. Погладьте Тишку.', 'Listen at the top of the stairs. Give Tishka a stroke.')
  return tr('Кошки → Пропавшие · Ответьте хозяйке Тишки.', 'Cats → Missing · Reply to Tishka’s owner.')
}

export function tishkaNote(bag) {
  if (!tishkaSeen(bag)) return ''
  const title = tr('По следам Тишки', 'On Tishka’s trail')
  if (bag.knowsRecipe('signal')) return `<details class="catCase" data-tishka ${bag.craftGrade('signal') ? '' : 'open'}>
    <summary><b>${tr('Записка от хозяйки Тишки', 'A note from Tishka’s owner')}</b></summary>
    ${craftArt('signal', 1)}
    ${bag.hasPaper?.('ownerNote') ? `<button data-examine="ownerNote">${tr('Осмотреть записку', 'Inspect note')}</button>` :
      `<p>${tr('«Опять утащил мои нитки! Спасибо, что нашли Тишку. Вот как сделать свисток, которым я подзываю дворовых кошек».',
      '“He’s been into my sewing basket again! Thanks for finding Tishka. Here’s how I made the whistle I use to call the courtyard cats.”')}</p>`}
    <button data-whistle-recipe>${tr('Сигнальный свисток', 'Signal whistle')}</button>
  </details>`
  const found = Object.keys(clues).filter(id => bag.tishkaTrail & trailBit[id])
  if (story()) return `<section class="catCase" data-tishka>
    <b>${title}</b>
    <div class="trailFindings">${found.map(id => `<span>${clueDrawing(id)}${trailDetail(id)}</span>`).join('')}</div>
    <p>${nextTrailLead(bag)}</p>
  </section>`
  const answers = [
    ['bell', 'За бубенчиком', 'A bell'],
    ['wool', 'За красной ниткой', 'Red wool'],
    ['feather', 'За пёрышком', 'A feather'],
  ]
  return `<section class="catCase" data-tishka>
    <b>${title} · ${found.length} / 3</b>
    ${found.length ? `<ul>${found.map(id => `<li>${trailDetail(id)}</li>`).join('')}</ul>` : ''}
    ${canAnswerTishka(bag) ? `<p>${tr('Хозяйка спрашивает, за чем Тишка погнался по лестнице.', 'His owner asks what Tishka was chasing up the stairs.')}</p>
      <div>${answers.map(([key, ru, en]) => `<button data-tishka-answer="${key}">${tr(ru, en)}</button>`).join('')}</div>
      <small role="status"></small>` : `<p>${nextTrailLead(bag)}</p>`}
  </section>`
}
