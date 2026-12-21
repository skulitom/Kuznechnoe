// Keep saved links, route keys and scene data independent of display language.
const key = 'kuznechnoe.language'
export let english = false
try {
  english = localStorage.getItem(key) === 'en'
} catch {
  /* File URLs and privacy settings can disable storage. */
}

export function toggleLanguage() {
  english = !english
  try {
    localStorage.setItem(key, english ? 'en' : 'ru')
  } catch {
    /* The current session still works. */
  }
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
  'Toggle fullscreen': 'На весь экран',
  'How to explore': 'Как управлять',
  'Face north': 'На север',
  'Zoom in': 'Приблизить',
  'Zoom out': 'Отдалить',
  'Reset view': 'К общему виду',
  'Toggle place markers': 'Показать или скрыть метки',
  'Fullscreen is unavailable in this browser.': 'Этот браузер не поддерживает полноэкранный режим.',
  'Choose a spot inside the outlined area': 'Выберите точку внутри контура',
  'Choose a spot closer to shore': 'Выберите точку ближе к берегу',
  'Choose open ground near the building': 'Выберите свободное место рядом со зданием',
  'Select a spot on the map': 'Выберите точку на карте',
  'Cancel selection': 'Отменить выбор',
  'Click the scene to retry mouse capture, or drag to look around.':
    'Щёлкните ещё раз для захвата мыши или зажмите кнопку и перемещайте мышь.',
  'WASD swim · Shift swim faster': 'WASD — плыть · Shift — плыть быстрее',
  'Use the stick to swim and hold Faster to speed up':
    'Плывите с помощью джойстика. Для ускорения удерживайте «Быстрее».',
  'Use the stick to move and swipe to look around':
    'Идите с помощью джойстика и осматривайтесь движением пальца',
  'WASD walk · Shift run · C crouch · Space jump · Esc cursor · Q phone':
    'WASD — идти · Shift — бег · C — присесть · Пробел — прыжок · Esc — курсор · Q — телефон',
  'Click to look around · WASD walk · C crouch · Space jump · Q phone':
    'Щёлкните для обзора · WASD — идти · C — присесть · Пробел — прыжок · Q — телефон',
  'Fullscreen · Ctrl or C to crouch with WASD · Esc for cursor':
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
  'Click the scene to look around · M for map': 'Щёлкните для обзора · M — карта',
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
