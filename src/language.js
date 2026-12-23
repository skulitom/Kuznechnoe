// Keep saved links, route keys and scene data independent of display language.
const key = 'kuznechnoe.language'
export let english = false
try {
  english = localStorage.getItem(key) === 'en'
} catch {
  /* File URLs and privacy settings can disable storage. */
}
// A link can open the site in English with ?lang=en, whatever was chosen here
// before. The plain address stays Russian.
try {
  const asked = new URLSearchParams(location.search).get('lang')
  if (asked === 'en' || asked === 'ru') english = asked === 'en'
} catch {
  /* There is no address when this runs outside a browser. */
}
// Keep the address in step, so a copied link opens in the language on screen.
function showInAddress() {
  try {
    const url = new URL(location.href), now = url.searchParams.get('lang')
    if (now === (english ? 'en' : null)) return
    if (english) url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    history.replaceState(history.state, '', url)
  } catch {
    /* Local files may disallow changing the query string. */
  }
}
showInAddress()

export function toggleLanguage() {
  english = !english
  try {
    localStorage.setItem(key, english ? 'en' : 'ru')
  } catch {
    /* The current session still works. */
  }
  showInAddress()
}
export const tr = (ru, en) => (english ? en : ru)
export const nameOf = (p) => tr(p.ru || p.name, p.name)
export const labelOf = (p) => tr(p.shortRu || p.ru || p.label, p.label)
export function t(key) {
  return english ? key : (ru[key] ?? key)
}

const ru = {
  '3D view': '3D',
  Map: 'Карта',
  Walk: 'Прогулка',
  '360°': '360°',
  Spring: 'Весна',
  Summer: 'Лето',
  Autumn: 'Осень',
  Winter: 'Зима',
  Overcast: 'Пасмурно',
  Menu: 'Меню',
  Fullscreen: 'Полный экран',
  'Face north': 'На север',
  'Zoom in': 'Приблизить',
  'Zoom out': 'Отдалить',
  'Reset view': 'К общему виду',
  'Fullscreen is unavailable in this browser.': 'Этот браузер не поддерживает полноэкранный режим.',
  'Choose a spot inside the outlined area': 'Выберите точку внутри контура',
  'Choose a spot closer to shore': 'Выберите точку ближе к берегу',
  'Choose open ground near the building': 'Выберите свободное место рядом со зданием',
  'Select a spot on the map': 'Выберите точку на карте',
  'Cancel selection': 'Отменить выбор',
  'Click the scene to retry mouse capture, or drag to look around.':
    'Щёлкните ещё раз для захвата мыши или зажмите кнопку и перемещайте мышь.',
  'WASD swim · Shift swim faster': 'WASD — плыть · Shift — плыть быстрее',
  'Stick to swim · hold Faster to speed up': 'Джойстик — плыть · «Быстрее» — ускориться',
  'Stick to walk, all the way to run': 'Джойстик — идти, до упора — бежать',
  'WASD walk · Shift run · Space jump · Esc menu':
    'WASD — идти · Shift — бежать · Пробел — прыжок · Esc — меню',
  'Click the view to look around': 'Щёлкните, чтобы осмотреться',
  'Fullscreen · Ctrl or C to crouch · Esc for cursor':
    'На весь экран · Ctrl или C — присесть · Esc — курсор',
  'Hold C to crouch with WASD. Ctrl+W can close this tab.':
    'С WASD удерживайте C, чтобы присесть. Ctrl+W может закрыть вкладку.',
  '3D needs WebGL 2. The map and photos are available.': 'Для 3D нужен WebGL 2. Карта и фотографии доступны.',
  'Copy coordinates': 'Скопировать координаты',
  'Copy walk link': 'Скопировать ссылку на это место',
  'Coordinates copied': 'Координаты скопированы',
  'Walk link copied': 'Ссылка скопирована',
  'Select the coordinates below to copy them.': 'Выделите координаты внизу, чтобы скопировать их.',
  'Previous places': 'Предыдущие места',
  'More places': 'Другие места',
  'Earlier school building': 'Старое здание школы',
  'Previous photograph': 'Предыдущее фото',
  'Next photograph': 'Следующее фото',
  'Close place': 'Закрыть карточку',
  Close: 'Закрыть',
  'Previous panorama': 'Предыдущая панорама',
  'Next panorama': 'Следующая панорама',
  'Leave panorama': 'Выйти из панорамы',
  'Loading panorama…': 'Загружаем панораму…',
  'This local panorama could not be opened.': 'Не удалось открыть локальную панораму.',
  'Exit route': 'Выйти из маршрута',
  'Pause route': 'Приостановить маршрут',
  'Play route': 'Запустить маршрут',
  Town: 'Посёлок',
  Substation: 'Подстанция',
  'Rail crossing': 'Переход',
  'Forest road': 'Лесная дорога',
  'Lake road': 'Спуск к озеру',
  Beach: 'Пляж',
  'WebGL 2 is unavailable. Showing the interactive map.': 'WebGL 2 недоступен. Открыта интерактивная карта.',
  'Street View': 'Панорамы',
  'Satellite map': 'Со спутника',
  'Photo · 2020': 'Фото · 2020',
  'Okunovka route': 'К Окунёвке',
  'Walk here': 'Идти отсюда',
  Kuznechnoe: 'Кузнечное',
  Places: 'Места',
}
export const streetNames = {
  'Привокзальная улица': 'Privokzalnaya Street',
  'Приозерское шоссе': 'Priozerskoye Shosse',
  'Юбилейная улица': 'Yubileynaya Street',
  'Пионерская улица': 'Pionerskaya Street',
  'улица Гагарина': 'Gagarina Street',
  'Заводская улица': 'Zavodskaya Street',
  'Заозёрная улица': 'Zaozyornaya Street',
  'Ладожская улица': 'Ladozhskaya Street',
  'Центральная улица': 'Tsentralnaya Street',
  'Молодёжная улица': 'Molodyozhnaya Street',
  'улица Кооперации': 'Kooperatsii Street',
  '4-ая линия': '4th Line',
  '3-я линия': '3rd Line',
  '2-ая линия': '2nd Line',
  '1-ая линия': '1st Line',
  'Школьная улица': 'Shkolnaya Street',
  'улица Новостроек': 'Novostroyek Street',
  'Зелёная улица': 'Zelyonaya Street',
  'Калиновая улица': 'Kalinovaya Street',
  'Лесная улица': 'Lesnaya Street',
  'Берёзовая улица': 'Beryozovaya Street',
  'Кленовая улица': 'Klenovaya Street',
  'тропа Хо Ши Мина': 'Ho Chi Minh trail',
  '«Сортавала»': 'Sortavala',
  заросшая: 'Overgrown',
  'заросшая дорога': 'Overgrown road',
  'Кузнечное, КНИ': 'Kuznechnoe, KNI',
}
export const streetName = (name) => (english ? (streetNames[name] ?? name) : name)
