import { ArrowUp, Heart, MapPin, PawPrint } from 'lucide'
import { cats, visitors, outNow } from './cats.js'
import { natures, recognition, regularMeals, sprigTrust } from './catNature.js'
import { catLandmark } from './catTrack.js'
import { raining } from './conditions.js'
import { craftArt } from './craftArt.js'
import { tr } from './language.js'
import { catPortrait } from './phoneArt.js'
import { album } from './pocket.js'
import { periodName } from './storyClock.js'

// A note about a cat the walker has actually met. No hint about an
// undiscovered visitor, the indoor cat or the missing poster cats.
const notes = {
  Ryzhik: ['У «Солнышка» Вера оставляет Рыжику завтрак под берёзой.', 'Vera leaves breakfast for Ryzhik under the birch by Solnishko.'],
  Busya: ['Буся привыкла к шуму поездов. У вокзала она любит подремать.', 'Busya has slept through many a train at the station.'],
  Dymok: ['У фонтана Дымок поначалу держится на расстоянии.', 'By the fountain, Dymok keeps his distance at first.'],
  Marusya: ['У стадиона Маруся любит подкрадываться к птицам.', 'Marusya likes stalking the birds at the stadium.'],
  Barsik: ['Барсик у «Вулкана» встанет даже с тёплого места ради сосиски.', 'A bit of sausage can get sleepy Barsik on his feet by Vulkan.'],
  Persik: ['На пляже Окунёвки ищите следы Персика на песке.', 'Look for Persik’s paw prints in the sand at Okunovka Beach.'],
  Sonya: ['Соня любит спать на полянке у храма, пока тепло и сухо.', 'On dry, warm days Sonya likes a nap in the clearing by the church.'],
  Sima: ['У прудов идите шагом. Сима пугается бегущих людей.', 'Walk slowly by the ponds. Running scares Sima.'],
  Luna: ['Луна выходит на прогулку ночью у дома отдыха бригад.', 'Luna comes out by the railway rest house at night.'],
  Iskra: ['Искра выходит ночью, а в сумерки гуляет на дорожке к храму.', 'Iskra comes out at night and walks the church lane at dusk too.'],
  Nochka: ['Ночью во дворе Ночка громко мяукает, но подойти не спешит.', 'Nochka calls out in the yard at night but takes time to approach.'],
  Snezhok: ['Зимой ищите следы Снежка у хоккейной коробки.', 'In winter, follow the paw prints around the hockey rink.'],
  Plyushka: ['Зимой Плюшка ищет тихое место у больницы, чтобы вздремнуть.', 'In winter Plyushka likes to doze near the hospital.'],
  Kaplya: ['Капля выходит к «Сорока ступенькам» в дождь. Прислушайтесь к мяуканью.', 'Listen for Kaplya at Forty Steps when it rains.'],
  Tuman: ['В тумане у лесного пруда Тумана проще заметить, чем услышать.', 'In the mist by the forest pond, quiet Tuman is easier to see than hear.'],
  Luchik: ['Утром Лучик бывает на площади, в сумерки гуляет по дорожке к храму.', 'Luchik visits the square in the morning and the church lane at dusk.'],
  Metel: ['Метель выходит к Камнетёсу, когда ночью идёт снег.', 'Metel comes out by the stonemason when it snows at night.'],
}

function approach({ name, when }, trust) {
  if (trust >= sprigTrust && !['winter', 'rain', 'mist', 'snowNight'].includes(when)) {
    return tr('В ясную погоду с весны до осени подождите у травы или гравия с пустыми руками. Можно получить веточку.',
      'In clear weather outside winter, wait by grass or gravel with empty hands. You might get a sprig.')
  }
  if (trust >= recognition && when !== 'rain') return tr('В сухую погоду замедлите шаг. Кошка может узнать вас издалека.',
    'Slow down in dry weather. The cat may recognise you across the yard.')
  if (natures[name].bold + trust / 100 < .3) return tr('Присядьте или предложите рыбу. Так проще подружиться.',
    'Crouch or offer a fish to help this shy cat approach.')
  return tr('Замрите рядом и дайте кошке подойти.', 'Stand still nearby and let the cat approach.')
}

function feeding(s, cat, meal, trust, icon, mapped, active) {
  if (!meal) return ''
  const regular = meal.count >= regularMeals
  const label = regular ? tr('Привычное место', 'Regular spot') : tr('Первое кормление', 'First feeding')
  const row = `<div class="mealNote">${icon(PawPrint, 14)}${periodName(meal.when)} · ${label}</div>`
  if (!mapped) return row
  const here = Math.hypot(s.x - meal.x, s.z - meal.z)
  const message = !outNow(cat, s) ? tr('Сейчас не выходит.', 'Away for now.') :
    meal.when !== s.timeOfDay ? tr('Вернитесь в это время суток.', 'Return at the same time of day.') :
    raining(s.weather) ? tr('В дождь кошка не ждёт у миски.', 'Cats won’t wait at a feeding spot in the rain.') :
    trust <= 0 ? tr('Сначала восстановите доверие.', 'Rebuild trust first.') :
    regular ? tr('Если маршрут проходит рядом, кошка может здесь задержаться.', 'The cat may wait here when its route passes nearby.') :
      tr('Покормите ещё раз ближе чем в 4 м от этого места.', 'Feed once more within 4 m of this spot.')
  return `${row}<div class="mealPlace">${icon(MapPin, 14)}${catLandmark(meal)}</div>
    <p>${message}</p>
    ${s.mode !== 'walk' ? '' : active ?
      `<button data-stop-track>${tr('Закончить поиск', 'Stop tracking')}</button>` :
      `<button data-meal="${cat.name}">${icon(ArrowUp, 16)}${tr('К месту', 'Find spot')} · ${Math.round(here)}${tr(' м', ' m')}</button>`}`
}

export function diaryView(s, bag, icon, finder) {
  const grade = bag.craftGrade('diary'), active = finder?.current()
  const known = [...cats, ...visitors].filter(cat => bag.seen.has(cat.name))
  const meals = name => bag.catTrust.meal(name)
  known.sort((a, b) => Number(!!meals(b.name)) - Number(!!meals(a.name)))
  const entry = cat => {
    const { name, coat } = cat, trust = bag.catTrust.get(name)
    return `<article class="catPage">
      <h3>${catPortrait(coat)}${tr(album[name][0], name)}
        <small>${icon(Heart, 14)}${tr('Доверие', 'Trust')} ${trust}</small></h3>
      <div class="trustScale" aria-hidden="true"><i style="left:${50 + trust * .625}%"></i></div>
      <p>${tr(...notes[name])}</p>
      <details class="catApproach"><summary>${icon(PawPrint, 14)}${tr('Как подойти', 'How to approach')}</summary><p>${approach(cat, trust)}</p></details>
      ${feeding(s, cat, meals(name), trust, icon, grade === 2, active?.kind === 'meal' && active.name === name)}
    </article>`
  }
  return `<div class="fieldTool">
    <div class="toolIntro">${craftArt('diary', grade)}<p>${tr('Погладьте уличную кошку, чтобы добавить запись. За ласку +7 доверия, за угощение +22.',
      'Pet a street cat to add a page. A completed stroke earns +7 trust, a treat earns +22.')}
      ${grade === 2 ? tr('Стрелка ведёт к месту кормления. Угощайте там дважды в одно время суток.',
        'Follow the arrow to a feeding spot. Feed twice there at the same time of day.') : ''}
      ${finder?.guest?.() ? tr('В гостях записи остаются у вас. Сейчас кошки помнят места кормления хозяина прогулки.',
        'Your notes stay with you. On this walk the cats remember the host’s feeding spots.') : ''}</p></div>
    <div class="catPages">${known.map(entry).join('')}</div>
    <p role="status">${known.length ? '' : tr('Пока нет записей. Поищите Рыжика у «Солнышка».',
      'No entries yet. Try meeting Ryzhik by Solnishko.')}</p>
  </div>`
}
