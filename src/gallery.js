import { ChevronLeft, ChevronRight } from 'lucide'
import { photoURL } from './assets.js'
import { nameOf, tr } from './language.js'

const captions = {
  'church-porch': ['Вход в храм', 'Church porch'],
  train: ['Электропоезд ЭТ2МЛ-078', 'Electric train ET2ML-078'],
  'granite-strip': ['Поляна у двух прудов', 'Clearing by the two ponds'],
  'pine-rows': ['Сосны и тропы сверху', 'Pine rows and paths from above'],
  'pine-fork': ['Песчаная развилка', 'Sandy fork'],
  'church-thicket': ['Заросли у скалы', 'Thicket by the rock'],
  'church-track-shade': ['Дорога в тени', 'The road in the shade'],
  'power-overhead': ['Подстанция сверху', 'Substation from above'],
  'power-fence': ['Ворота подстанции', 'Substation gate'],
  'power-garage': ['Гараж у пруда', 'Garage by the pond'],
  'power-wall': ['Надпись на ограде', 'Graffiti on the concrete wall'],
  'pond-bend': ['Гранит у поворота', 'Granite at the bend'],
  'pond-ascent': ['Южный подъём', 'South climb'],
  'pond-plots': ['Теплицы у пруда', 'Greenhouses by the pond'],
  'stadium-goal': ['Южные ворота', 'South goal'],
  'umka-toys': ['Игрушки в «Умке»', 'Toy shelves at Umka'],
  'umka-door': ['Вход под кованым козырьком', 'The door under the iron canopy'],
  'sweet-shop': ['Кондитерская на Юбилейной', 'Sweet shop on Yubileynaya'],
  'sweet-roses': ['Букеты у окна', 'Bouquets by the window'],
  'molodyozhnaya-swing': ['Качели на Молодёжной', 'The swing on Molodyozhnaya'],
  'stadium-hoop': ['Кольцо у школы', 'The hoop by the school'],
  'stadium-court': ['Баскетбольная площадка', 'Basketball court'],
  'stadium-track': ['Беговая дорожка', 'Running track'],
  'school-ledges': ['Гранитные уступы', 'Granite ledges'],
  'school-clearing': ['Молодые сосны на поляне', 'Young pines in the clearing'],
  'school-pines': ['Стадион со скалы летом', 'Summer view of the pitch'],
  'market-yard': ['За «Пятёрочкой»', 'Behind Pyaterochka'],
  'market-loading': ['Разгрузка у «Пятёрочки»', 'Pyaterochka loading bays'],
  nadezhda: ['Бар «Надежда»', 'Nadezhda bar'],
  'station-0384': ['Электричка на Санкт-Петербург', 'St Petersburg commuter train'],
  'station-saloon': ['В вагоне электрички', 'Inside the commuter train'],
  'station-cash': ['Билетная касса', 'Ticket office'],
  'station-island': ['Переход к островной платформе', 'Crossing to the island platform'],
  'station-winter': ['Зимний вечер на станции', 'Winter evening at the station'],
  'church-thaw': ['Весенняя дорога к храму', 'Church road in spring'],
  'nadezhda-rear': ['Бар «Надежда» со двора', 'Nadezhda from the courtyard'],
  'novostroyek-climb': ['Тропинки у лестницы', 'Footpaths beside the steps'],
  'novostroyek-descent': ['Спуск к стоянке', 'Steps down to the car park'],
}

// A second view may have a name of its own. Choose the language when the picture opens.
export function makeGallery({ dialog, btn, el }) {
  return function gallery(place, i = 0) {
    const { photos } = place, id = photos[i], many = photos.length > 1
    const caption = captions[id] ? tr(...captions[id]) : nameOf(place)
    const counter = many ? `<span class="galleryIndex">${i + 1} / ${photos.length}</span>` : ''
    dialog(
      `<img class="hero" src="${photoURL(id)}" alt="${caption}">
      <div class="caption"><div aria-live="polite"><b>${caption}</b><small>${tr('Трёхмерная реконструкция', '3D reconstruction')}</small></div>${counter}
      ${many ? btn('previous', ChevronLeft, 'Previous picture') + btn('next', ChevronRight, 'Next picture') : ''}</div>`,
      'gallery',
    )
    if (many) {
      el('next').onclick = () => gallery(place, (i + 1) % photos.length)
      el('previous').onclick = () => gallery(place, (i + photos.length - 1) % photos.length)
    }
  }
}
