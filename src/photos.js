import { asset } from './assets.js'
import { sceneOutput } from './sceneOutput.js'
import * as T from 'three'
import { english, tr } from './language.js'
import { credit } from './places.js'
const streetPhotos = [
  [
    'Пионерская улица',
    'Pionerskaya Street',
    [
      [186296, '№ 10', 'No. 10'],
      [186297, '№ 12', 'No. 12'],
      [186298, '№ 14', 'No. 14'],
      [186299, '№ 13', 'No. 13'],
      [186290, '№ 3', 'No. 3'],
    ],
  ],
  [
    'Приозерское шоссе, район станции и Садовая улица',
    'Priozerskoye Shosse, the railway district and Sadovaya',
    [
      [186300, '№ 1', 'No. 1'],
      [186277, '№ 11', 'No. 11'],
      [186278, '№ 14', 'No. 14'],
      [186279, '№ 16', 'No. 16'],
      [186281, '№ 17', 'No. 17'],
      [186280, '№ 18', 'No. 18'],
      [186301, '№ 4', 'No. 4'],
      [186273, '№ 6', 'No. 6'],
      [186274, '№ 6 со двора', 'No. 6 courtyard'],
      [186272, '№ 5', 'No. 5'],
      [186275, '№ 7', 'No. 7'],
      [186276, '№ 9', 'No. 9'],
      [186317, 'Дома у станции', 'Railway houses'],
      [186259, 'Садовая, 3', 'Sadovaya 3'],
    ],
  ],
  [
    'Привокзальная улица и улица Гагарина',
    'Station district and Gagarina Street',
    [
      [186286, 'Привокзальная, 8', 'Privokzalnaya 8'],
      [186285, 'Привокзальная, 9', 'Privokzalnaya 9'],
      [186284, 'Привокзальная, 7', 'Privokzalnaya 7'],
      [186283, 'Привокзальная, 5', 'Privokzalnaya 5'],
      [186282, 'Привокзальная, 1/51', 'Privokzalnaya 1/51'],
      [186258, 'Привокзальная, 52', 'Privokzalnaya 52'],
      [186316, 'Новостроек, 4', 'Novostroek 4'],
      [186318, 'Гагарина, 1', 'Gagarina 1'],
      [186319, 'Гагарина, 3', 'Gagarina 3'],
      [186302, 'Гагарина, 4', 'Gagarina 4'],
      [186303, 'Гагарина, 5', 'Gagarina 5'],
      [186304, 'Гагарина, 5A', 'Gagarina 5A'],
      [186305, 'Гагарина, 6', 'Gagarina 6'],
      [186306, 'Гагарина, 7 со стороны сада', 'Gagarina 7 garden'],
      [186307, 'Гагарина, 7 со стороны подъездов', 'Gagarina 7 entrances'],
      [186308, 'Гагарина, 8', 'Gagarina 8'],
      [186263, 'Юбилейная, 4', 'Yubileynaya 4'],
    ],
  ],
  [
    'Молодёжная и Ладожская улицы',
    'Molodyozhnaya and Ladozhskaya',
    [
      [186310, 'Молодёжная, 3', 'Molodyozhnaya 3'],
      [186311, 'Молодёжная, 5', 'Molodyozhnaya 5'],
      [186312, 'Молодёжная, 7', 'Molodyozhnaya 7'],
      [186313, 'Молодёжная, 6', 'Molodyozhnaya 6'],
      [186314, 'Молодёжная, 8', 'Molodyozhnaya 8'],
      [186315, 'Молодёжная, 9', 'Molodyozhnaya 9'],
      [186309, 'Ладожская, 5', 'Ladozhskaya 5'],
    ],
  ],
  [
    'Юбилейная улица',
    'Yubileynaya Street',
    [
      [186260, '№ 1', 'No. 1'],
      [186264, '№ 5', 'No. 5'],
      [186266, '№ 7', 'No. 7'],
      [186269, '№ 10', 'No. 10'],
      [186270, '№ 11', 'No. 11'],
      [186271, '№ 12', 'No. 12'],
    ],
  ],
]
function streetCredits() {
  return streetPhotos
    .map(([ru, en, items]) => {
      const links = items.map(
        ([id, ru, en]) => `<a href="https://xn--d1aqfbaa1ao.xn--p1ai/photo/${id}/">${tr(ru, en)}</a>`,
      )
      return `<p>${tr(ru + ' в июле 2020 года. Снимки 3dfxVoodoo3 на сайте Домофото.', en + ' in July 2020. Photographs by 3dfxVoodoo3 via DomoPhoto.')} ${links.join(' · ')}.</p>`
    })
    .join('')
}

export function sources() {
  const photoCredit = (key) => credit(key, english)
  return `<h2>${tr('О модели', 'About this landscape')}</h2>
    <p>${tr(`Улицы, железная дорога, водоёмы и контуры домов перенесены с карты. Цвет земли взят со спутниковых снимков. Рельеф, фасады, деревья, крыши, поезда и оборудование воссозданы в 3D. Смена времён года смоделирована.`, `The 3D view combines mapped streets, tracks, water and building outlines with satellite colour and modelled terrain. Individual façades, trees, rooflines, trains and equipment are reconstructions. The seasons are simulations.`)}</p>
    <p>${tr(`Высоты указаны в метрах над уровнем моря на сетке с шагом 4 м. Модель поверхности с шагом 2 м отфильтрована, чтобы оценить высоту грунта. Профили дорог, лестниц, путей и берегов скорректированы вручную. Влияние деревьев и крыш местами сохраняется. Модель предназначена для виртуальных прогулок. По ней нельзя судить о безопасности прохода на железную дорогу, в карьеры или на подстанции.`, `Elevations are approximate metres above sea level on a 4 m grid. We filtered a 2 m surface model to estimate bare ground, then adjusted roads, stairs, tracks and shorelines. Trees and roofs can still affect the readings. Use this explorer for virtual visits only. It does not indicate safe access to railway, quarry or electrical sites.`)}</p>
    <h3>${tr('Географические данные', 'Geography')}</h3>
    <p>${tr(`Крыши в садах к западу от улицы Гагарина построены по данным <a href="https://github.com/microsoft/GlobalMLBuildingFootprints">Microsoft Global ML Building Footprints</a>. Контуры упрощены и привязаны к соседним постройкам. Ограды и теплицы показаны приблизительно. <a download="CDLA-Permissive-2.0.txt" href="${asset('CDLA-Permissive-2.0.txt')}">CDLA Permissive 2.0</a>.`, `The garden roofs west of Gagarina use <a href="https://github.com/microsoft/GlobalMLBuildingFootprints">Microsoft Global ML Building Footprints</a>, aligned to nearby buildings and simplified. Fences and greenhouse types are estimates. <a download="CDLA-Permissive-2.0.txt" href="${asset('CDLA-Permissive-2.0.txt')}">CDLA Permissive 2.0</a>.`)}</p>
    <p>${tr(`© <a href="https://www.openstreetmap.org/copyright">Участники OpenStreetMap</a>. Изменённые <a href="${asset('geo/town.json')}" download="town.json">данные карты</a> доступны по лицензии <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>.`, `© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. The adapted <a href="${asset('geo/town.json')}" download="town.json">map data</a> is available under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>.`)}</p>
    <p>${tr(`Модель высот предоставлена Polar Geospatial Center. Porter, Claire и др., 2023, <a href="https://doi.org/10.7910/DVN/3VDC4W">ArcticDEM, Version 4.1</a>, Harvard Dataverse, V1. Дата обращения — 17 декабря 2026 г. Высоты приведены к геоиду NGA EGM2008.`, `DEM courtesy of the Polar Geospatial Center. Porter, Claire, et al., 2023, <a href="https://doi.org/10.7910/DVN/3VDC4W">ArcticDEM, Version 4.1</a>, Harvard Dataverse, V1, accessed 17 December 2026. Heights adjusted using the NGA EGM2008 geoid.`)}</p>
    <p>${tr(`Где растут сосны, ели, берёзы, осины и ольха, определено по снимкам Sentinel-2 за 2018–2026 годы и по <a href="https://registry.opendata.aws/dataforgood-fb-forests/">карте высоты деревьев</a> Meta и World Resources Institute, 2024, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Деление лиственного леса на породы приблизительное. Насколько густая и зелёная трава на открытых местах, измерено по пятнадцати ясным летним дням тех же лет.`, `Where pines, spruces, birches, aspens and alders grow comes from Sentinel-2 views of 2018 to 2026 and from the <a href="https://registry.opendata.aws/dataforgood-fb-forests/">Canopy Height Maps</a> of Meta and the World Resources Institute, 2024, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. How the leafy woods divide into kinds is an estimate. How closed and green the turf of the open ground is was measured on fifteen clear summer days of the same years.`)}</p>
    <p>${tr(`Какие растения где растут, какой они высоты и когда цветут, узнано из записей и фотографий растений в <a href="https://registry.opendata.aws/inaturalist-open-data/">открытых данных iNaturalist</a>. Ни одна из этих фотографий в игре не показана. Сколько растений каждого вида растёт на каждом месте, оценено приблизительно.`, `Which plants grow where, how tall they are and when they flower was read from plant records and photographs in the <a href="https://registry.opendata.aws/inaturalist-open-data/">iNaturalist open data</a>. None of these photographs is shown. How many plants of each kind stand at each place is an estimate.`)}</p>
    <p>Contains modified Copernicus Sentinel data 2018-2026. <a href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM">Terrain</a> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p>
    <p>The licensor, entities in charge of the Copernicus programme and those delivering the data assume no liability for the elevation model.</p>
    <h3>${tr('Фотографии', 'Photographs')}</h3>
    <p>${tr(`На карточках мест показаны виды модели, снятые прямо в игре. Настоящие фотографии использованы только как текстуры стен и образцы для измерений. Нажмите на имя автора, чтобы открыть оригинал.`, `The place cards show views of the model, taken inside the game. Real photographs are used only as wall textures and as references to measure from. Select an author for the original file.`)}</p>
    <p>${tr(`Для фасадов Дома культуры и вокзала использованы фрагменты исходных фотографий. Фасад вокзала (${photoCredit('station')}) и кабина поезда (${photoCredit('train')}) распространяются на условиях CC BY-SA 3.0. Кладка и отражения в окнах жилых домов взяты со снимков ${photoCredit('town')} и ${photoCredit('school')}. Снимок Дома культуры также послужил образцом для моделирования гранитного бюста и передачи светотени на лице. Невидимые на фото стены и расположение отдельных окон воссозданы приблизительно.`, `The House of Culture and station use projected sections of the original photos as textures. The station façade from ${photoCredit('station')} and the train cab from ${photoCredit('train')} are adapted under the same CC BY-SA 3.0 licence. The residential model uses samples of brickwork and window reflections from ${photoCredit('town')} and ${photoCredit('school')}. The hall photograph also informed the carved features and shading of the granite bust. Unseen walls and individual window layouts are inferred.`)}</p>
    ${streetCredits()}
    <p>${tr(`Фрагменты снимков обрезаны, выправлены по перспективе и объединены в текстуры фасадов, окон и уличных объектов. Фотографии и их переработки доступны по лицензии <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.`, `Cropped, perspective corrected and combined across walls, windows and street fixtures. Photos and adapted artwork under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.`)}</p>
    <h3>${tr('Материалы и программы', 'Materials and software')}</h3>
    <p>${tr(`Текстуры CC0 с сайтов <a href="https://polyhaven.com/">Poly Haven</a> и <a href="https://opengameart.org/content/high-res-tree-textures">OpenGameArt</a>. Использованы Three.js, Lucide и Onest. <a href="${asset('licenses.txt')}">Лицензии программ</a>.`, `CC0 textures from <a href="https://polyhaven.com/">Poly Haven</a> and <a href="https://opengameart.org/content/high-res-tree-textures">OpenGameArt</a>. Built with Three.js, Lucide and Onest. <a href="${asset('licenses.txt')}">Software licences</a>.`)}</p>`
}

export function sphereViewer(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(74, 1, 0.1, 5)
  const mesh = new T.Mesh(new T.SphereGeometry(2, 96, 64).scale(-1, 1, 1), new T.MeshBasicMaterial())
  scene.add(mesh)
  sceneOutput(renderer).attach(scene)
  let pending = 0
  async function load(url) {
    const req = ++pending
    const map = await new T.TextureLoader().loadAsync(url)
    if (pending !== req) {
      map.dispose()
      return
    }
    map.colorSpace = T.SRGBColorSpace
    mesh.material.map?.dispose()
    mesh.material.map = map
    mesh.material.needsUpdate = true
  }
  function render(yaw, pitch, fov) {
    camera.fov = fov
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    camera.rotation.order = 'YXZ'
    camera.rotation.set(-pitch, yaw, 0)
    renderer.render(scene, camera)
  }
  return { load, render }
}
