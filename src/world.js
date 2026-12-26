import { eyeHeight } from './walk.js'
import { sceneOutput } from './sceneOutput.js'
import { slimText } from './shaderText.js'
import { fireworkView } from './fireworkView.js'
import { newYear } from './newYear.js'
import { lightningView } from './lightning.js'
import { thingView } from './thingView.js'
import { glassView, lyingBottle } from './glassView.js'
import { toyView } from './toyView.js'
import { fishView } from './fishView.js'
import { rodId } from './fishPlan.js'
import { heldItem } from './pocket.js'
import { away, isSled } from './sledPlan.js'
import { ropeView, tautView } from './ropeView.js'
import { sledView } from './sledView.js'
import { pineStems } from './undergrowth.js'
import { cookView } from './cookView.js'
import { crackerView } from './crackerView.js'
import { popperView } from './popperView.js'
import { looseRockView } from './looseRockView.js'
import { sprayView } from './sprayView.js'
import { drawUrns } from './binModel.js'
import { story } from './gameMode.js'
import { pickerGlade, pickerGladeAt, pickerPlay } from './pickerPlan.js'
import { foldRoomView, chairView } from './foldRoom.js'
import { strandShots } from './strandPlay.js'
import { strandKind } from './strandTools.js'
import { strandView, strandMuzzle } from './strandModel.js'
import { strandMarkers } from './strandMarkers.js'
import { pickerView } from './pickerView.js'
import { notesView } from './notes.js'
import { postersView } from './posterView.js'
import { lostView } from './lostModel.js'
import { tapeView } from './tapeView.js'
import { heavyView } from './heavyView.js'
import { beaconView } from './beacons.js'
import { drawnGround, groundSheets, surfaces } from './surfaces.js'
import { partySize } from './partyPlayers.js'
import { tremor } from './quarry.js'
import { seatView } from './seating.js'
import { televisions } from './television.js'
import { monitorGlass } from './computer.js'
import { atmosphere, lightScene, mistOver, outdoorMaterials, skyUpdates } from './atmosphere.js'
import { compileShadows } from './shadowPrograms.js'
import { shadowSheet } from './windowShadows.js'
import { layMist } from './groundMist.js'
import { precipitation } from './precipitation.js'
import { indoors as inRoom } from './ambience.js'
import { trackTexture } from './lakeWinter.js'
import { snowView } from './snowView.js'
import { sandPrintView } from './sandPrints.js'
import { angelView } from './angelView.js'
import { stepAhead, walkGround } from './stepAhead.js'
import { snowmanView } from './snowmanView.js'
import { treeShade } from './treeShade.js'
import { yardTracks, yardGrade } from './novYards.js'
import { fitPonds, lifeAt, pondBlocks } from './pondPlan.js'
import { lilyShare } from './lakeBed.js'
import { pondSedge } from './pondSedge.js'
import { shopWalks } from './shopApproaches.js'
import { pavedYards } from './litterPlan.js'
import { openShops } from './openShops.js'
import { eastWood } from './eastWood.js'
import { eastGrade, fillBlocks, woodlandRoad } from './eastRidge.js'
import { pathDistance, sandDistance, trailX } from './ridgeClearings.js'
import { hollowBlocks } from './hollowPlan.js'
import { lakeWood } from './lakeWoods.js'
import { hikeBlocks, hikeFloor } from './hikePlan.js'
import { hike } from './hike.js'
import { covers, patch } from './patches.js'
import { plantQuarryWood } from './quarryWood.js'
import { gradeServiceYard } from './novostroyekPlan.js'
import { gradeSquare } from './plazas.js'
import { gradeStadium } from './stadiumPlan.js'
import { gradeHospital } from './hospitalPlan.js'
import { gradeMilka } from './milkaPlan.js'
import { gradeZaozyornaya } from './zaozyornayaPlan.js'
import { gradeGardens } from './gardenStreetsPlan.js'
import { gradeFireStation } from './fireStationPlan.js'
import { gradeTsentralnaya } from './tsentralnayaPlan.js'
import { gradeVolcano } from './volcanoPlan.js'
import { gradePineRoad } from './pineRoadPlan.js'
import { bankBlocks } from './southRoadPlan.js'
import { forkMouth, townBlocks } from './novostroyekRoadPlan.js'
import { cornerBlocks } from './stationRoadsPlan.js'
import { bogForest, tussocks } from './bogForest.js'
import { onBendPaving } from './railBendPlan.js'
import { oldGroves, yardStraw } from './oldTrees.js'
import { bogPlan } from './volkovskoye.js'
import { fitRailLake } from './railMarsh.js'
import { waterField, waterLevels } from './swimming.js'
import { findPond } from './forestPondPlan.js'
import { waterLilies } from './waterLilies.js'
import * as mat from './railMat.js'
import { openAir } from './openAir.js'
import { raining } from './conditions.js'
import { railReeds, reedPlots, wetWood } from './railReedPlan.js'
import { creekStones, creekWood, groveBox } from './creekWood.js'
import { homeWood } from './homeWood.js'
import { reedCanopy } from './railReeds.js'
import { marshPlants } from './marshPlants.js'
import { channels, banks } from './streams.js'
import { groundCrew, groundWorker } from './groundCrew.js'
import { shoreGrowth } from './shorePlants.js'
import { sow, strewStones, waterline, waterside } from './waterside.js'
import { clearing, cutGrass, keepDry } from './cutGrass.js'
import { roadsideGrass, vergeTaken } from './roadsideGrass.js'
import { noRoom, openGround } from './treeRoom.js'
import { graniteField } from './granite.js'
import { outcropStones } from './outcropStones.js'
import { cullCells, hazeCells } from './cellMeshes.js'
import { ridgeCulling } from './ridgeCulling.js'
import { drawStretches } from './stretches.js'
import { breathe, frameBudget, inSlices, inTurns, stepwise } from './frameBudget.js'
import { keepOnCard } from './onCard.js'
import { quickSheets } from './sheetUpload.js'
import { cutExcavation, ruinsLocal, ruinsZone, trackMargin, trail as ruinsTrail, wallDistance } from './forestPlan.js'
import { camps } from './firePlan.js'
import { meadow } from './meadow.js'
import { onArrival, partPlants, plantPatches, wildPlants } from './wildPlants.js'
import { wildSpots } from './foragePlan.js'
import { forageView } from './forageView.js'
import { fallenSticks } from './fallenSticks.js'
import { stickView } from './stickModel.js'
import { mushroomSpots, surveyWoods } from './mushroomPlan.js'
import { isPart, partIds } from './partPlan.js'
import { mushroomView } from './mushroomModel.js'
import { appleView } from './appleTree.js'
import { partGeometry } from './partModel.js'
import { bottleSpots, partField, partSpots } from './partField.js'
import { woodPlants } from './woodPlants.js'
import { boulderPlants, knollField } from './knollPlants.js'
import { birdCherries } from './birdCherry.js'
import { fieldPlan, houseDistance, landCover, openFlowers, planted } from './fieldPlan.js'
import { greenness } from './greenness.js'
import { edgePlants } from './edgePlants.js'
import { nettleBeds, plantainSpots } from './weedPlan.js'
import { fieldView } from './fieldView.js'
import { woodFloor, trunkRadius } from './woodFloorPlan.js'
import { woodFloorView } from './woodFloorModel.js'
import { berrySpots, smallPlaces } from './berryPlan.js'
import { campLogs, hearthView } from './hearthView.js'
import { cairns } from './cairns.js'
import { cairnRadius, tops } from './summitPlan.js'
import { thickets } from './thickets.js'
import { grassSnakes } from './snakes.js'
import { livestock } from './backyardLife.js'
import { elkPlaces } from './animalPlan.js'
import { animalView } from './animalView.js'
import { betweenHouses, flowerHeads } from './flowerHeads.js'
import { insects as smallWings } from './insects.js'
import { dragonflyLife } from './dragonflies.js'
import { besideBrook, perches } from './dragonflyPlan.js'
import { glowworms as shiningWorms } from './glowworms.js'
import { glowwormView } from './glowwormView.js'
import { crickets as chirpers } from './crickets.js'
import { cricketView } from './cricketView.js'
import { besideWays, cranePair, gulls, swifts, underRoof, waterFlocks } from './birdPlan.js'
import { flocks } from './birds.js'
import { birdView } from './birdView.js'
import { onBackyard } from './backyardPlan.js'
import { insectView } from './insectView.js'
import { dragonflyView } from './dragonflyView.js'
import { plantAtlas } from './plantAtlas.js'
import { snakeView } from './snakeView.js'
import { stationFloor } from './stationPlan.js'
import { crossingFloor } from './levelCrossing.js'
import { hillPaths, hillRock } from './lookout.js'
import { ridgeDetails } from './ridges.js'
import { lateShapes } from './lateShapes.js'
import { bring, settle } from './unshaped.js'
import { cragPlan } from './cragPlan.js'
import { cragMeshes, cragShapes } from './crags.js'
import { cragField } from './cragField.js'
import { climbable } from './climbable.js'
import { ladders } from './ladders.js'
import { barred } from './barred.js'
import { drawnTops } from './drawnTops.js'
import { roadIndex } from './roads.js'
import { approaches, routePlants } from './okunovka.js'
import { asset, binary } from './assets.js'
import { picturePlan, pictures } from './pictures.js'
import { roomLamps } from './roomLamps.js'
import { changePrograms, drawLater, drawn, largeFacades, lightsOf, nearestFirst, prepareFacades, roomAtStart, roomsAhead, sized, surfacesOf } from './warmUp.js'
import { firstView, programQueue, visiblePrograms } from './programQueue.js'
import { unpainted } from './latePaint.js'
import { sightline } from './sightline.js'
import { pointView } from './pointView.js'
import { splashView } from './splashView.js'
import { maskPath, paints, photographs, sizes, landscapeTextures, townTextures, texturePath } from './sceneAssets.js'
import * as T from 'three'
import { waveView } from './wave.js'
import { climbView } from './climbView.js'
import { soreView } from './soreView.js'
import { stripHand } from './stripHand.js'
import { soreness } from './remedy.js'
import { graspView, gripView } from './gripView.js'
import { washView } from './washHands.js'
import { gritTexture } from './grit.js'
import { barkTexture, branchAtlas } from './branchAtlas.js'
import { cats as catHomes, neighbourhoodCats } from './cats.js'
import { catPaths } from './catPaths.js'
import { solidHouses } from './solidHouses.js'
import { skipEmpty, skipHidden, skipStill } from './stillScene.js'
import { orderDrawing } from './drawOrder.js'
import { drawAgain } from './sameAgain.js'
import { foodPhotos } from './foodModel.js'
import { flow } from './liquid.js'
import { ledgeBlocks, schoolSite } from './schoolLedges.js'
import { heath } from './heath.js'
import { cragFaces, openHeath, rootLevel } from './rockWork.js'
import { climbBlocks, climbFaces } from './climbPlan.js'
import { browSite } from './churchScarp.js'
import { loversBlocks } from './loversRockPlan.js'
import { loversRock } from './loversRock.js'
import { shoreRock } from './shoreRock.js'
import { shoreBlocks } from './shoreRockPlan.js'
import { farHills } from './farHills.js'
import { gradeTower } from './waterTowerPlan.js'
import { gradePowerHouse } from './powerHousePlan.js'
import { outcrop } from './outcrop.js'
import { sampler, sky, turf, plantForest, water, clamp, verges } from './landscape.js'
import { closer, swayed } from './climbTrees.js'
import { town, paintWith } from './model.js'
import { paintShop, stagePaint } from './paintShop.js'

slimText(T.ShaderChunk)

// `misty` says whether the visit begins with mist on the ground. `places` are where it begins and where
// it is likely to go on, as far as that is known.
export async function createWorld(canvas, townData, progress, misty = false, places = [], calm = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // Reading the error logs of two hundred programs back from the graphics card holds up the
  // first frame. The site test asks for them, so a broken shader still fails before release.
  renderer.debug.checkShaderErrors = !import.meta.env?.PROD || !!window.checkShaders
  const gl = renderer.getContext(),
    debug = gl.getExtension('WEBGL_debug_renderer_info')
  quickSheets(gl)
  const software = debug && /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const coarse = matchMedia('(pointer:coarse)').matches, small = software || coarse
  const sharpest = () => Math.min(devicePixelRatio, small ? 1.6 : 1.75)
  // Give the canvas its size while the graphics card has nothing else to do. Later on
  // the page would have to wait for everything that has been sent there by then.
  renderer.setDrawingBufferSize(innerWidth, innerHeight, software ? 0.55 : sharpest())
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.5, 6300)
  // The world frame never moves. Let each animated child update its own
  // transform without forcing every fixed mesh to multiply by identity.
  scene.matrixAutoUpdate = false
  const drawNear = skipStill(scene)
  skipHidden(camera)
  const geography = Promise.all([townData, binary('height'), binary('far')].map(progress.fetching))
  // The land can take shape before these three are here.
  // Without the greenness of July every meadow has the same closed turf, and nobody has to wait for that.
  const [statue, woodland, july] = [binary('stonemason'), binary('trees'), binary('greens').catch(() => null)].map(progress.fetching)
  for (const file of [statue, woodland, july]) file.catch(() => {})
  // Start downloads in dependency order. The page's painters need the pixels
  // of three pictures. Everything else only needs handles until the first
  // frame, so keep loading it while the town is being built.
  // A phone has memory for one large picture at a time.
  const { limit, decoded } = picturePlan(software, coarse, navigator.deviceMemory)
  const images = pictures(limit, progress.fetching)
  const sources = images.batch(), townImages = images.batch(), landscape = images.batch()
  // The offline editions are a single file, without a second one for the workers.
  // On a desktop drawing in software, keep one painter alongside the
  // terrain work. It finishes before the walk needs those cores.
  const alone = software || !!window.bundledAssets
  const roomy = software && !coarse && navigator.deviceMemory >= 8
  const paintAhead = roomy && navigator.hardwareConcurrency >= 4 && !window.bundledAssets
  const painting = paintAhead ? paintShop(undefined, 1) : alone ? null : paintShop()
  const nextSheet = paintAhead && painting.open ? stagePaint(renderer, painting) : null
  const digger = alone ? null : groundWorker()
  paintWith(painting)
  const assets = {}
  // The ground is in every view, but a phone only takes those photographs of
  // houses that it comes across.
  function texture(name, { load }) {
    const tex = load(asset(texturePath(name)), decoded(name))
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    assets[name] = tex
  }
  for (const name of townTextures) if (paints.includes(name)) texture(name, sources)
  // The planting works with the pixels of this one, so it comes before the rest.
  assets.geology = landscape.load(asset(maskPath('geology')))
  for (const name of ['town', 'station', 'school', 'train'])
    assets[name] = (paints.includes(name) ? sources : townImages).load(asset(texturePath(name)), decoded(name))
  for (const name of townTextures) if (!assets[name]) texture(name, townImages)
  for (const name of landscapeTextures) if (!assets[name]) texture(name, landscape)
  // Known from the start, so that they can be sent before the walls are built.
  for (const name of photographs) {
    assets[name].colorSpace = T.SRGBColorSpace
    assets[name].anisotropy = 8
    assets[name].userData.size = sizes[name]
  }
  const grass = landscape.load(asset(texturePath('ground')))
  const coast = landscape.load(asset(maskPath('shore')))
  const cover = landscape.load(asset(maskPath('cover')))
  assets.haul = landscape.load(asset(maskPath('haul')))
  // These maps are grey. One number for each point takes a quarter of the room on the graphics card.
  for (const map of [coast, cover, assets.haul]) map.format = T.RedFormat
  // Photographs for the shelves of the market. Only a visit that begins there waits for them, so
  // they come after all other pictures.
  const goods = images.batch(Promise.allSettled([sources, townImages, landscape].map(group => group.ready())))
  for (const name of ['lemonade', 'korochki']) {
    const photo = assets[name] = goods.load(asset('textures/' + name + '.jpg'), !small)
    // They may be sent before the market is furnished, so this cannot wait for it.
    photo.colorSpace = T.SRGBColorSpace
    photo.anisotropy = 8
  }
  foodPhotos(assets)
  const [data, elevation, beyond] = await geography
  await progress.stage('terrain')
  const raw = new Int16Array(elevation)
  cutExcavation(raw)
  fitRailLake(raw, data.lakes)
  const bog = bogPlan(data)
  bog.fit(raw)
  eastGrade(raw, data)
  gradeSquare(raw)
  gradeStadium(raw)
  gradeServiceYard(raw)
  gradeHospital(raw)
  gradeFireStation(raw)
  gradeTsentralnaya(raw)
  gradePineRoad(raw)
  gradeMilka(raw)
  gradeZaozyornaya(raw)
  gradeGardens(raw, data.lakes)
  gradeVolcano(raw)
  gradeTower(raw)
  gradePowerHouse(raw)
  assets.bog = new T.DataTexture(bog.mask, bog.size, bog.size)
  assets.bog.magFilter = T.LinearFilter
  assets.bog.minFilter = T.LinearMipmapLinearFilter
  assets.bog.generateMipmaps = true
  assets.bog.needsUpdate = true
  const H = sampler(raw)
  const season = { value: new T.Vector3() }
  scene.fog = new T.FogExp2(new T.Color(0.69, 0.81, 0.87), 0.00041)
  const ambient = new T.HemisphereLight(0xe4efff, 0xbebdb7, 1.38)
  const sun = new T.DirectionalLight(0xffeac9, 2.72)
  sun.position.set(-580, 530, 300)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 4096)
  Object.assign(sun.shadow.camera, { left: -900, right: 900, top: 900, bottom: -900, near: 10, far: 2250 })
  sun.shadow.normalBias = 0.28
  sun.shadow.bias = -0.00014
  // Three draws the shadows as distances and as colours, and only ever looks at the distances.
  // Let the colours take as little room on the graphics card as they can.
  const { updateMatrices } = sun.shadow
  sun.shadow.updateMatrices = function (light, camera) {
    this.map.texture.format = T.RedFormat
    updateMatrices.call(this, light, camera)
  }
  renderer.shadowMap.enabled = !software
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  scene.add(ambient, sun, sun.target)
  const overcast = { value: 0 }
  const climate = atmosphere(shadowSheet, calm)
  const dome = sky(scene, overcast, season, climate)
  const paved = [...data.roads, ...hillPaths, ...yardTracks, ...shopWalks]
  const roads = roadIndex(paved)
  yardGrade(raw, H, roads)
  fitPonds(raw, data.lakes, roads)
  const easternTracks = roadIndex(data.roads.filter(([line]) => woodlandRoad(line)))
  // The paving at the staircases came later. What is sown before it keeps its place and gets trimmed.
  const doorways = [...pavedYards(data), forkMouth], trodden = roadIndex([...paved, ...doorways])
  // Let the worker begin at once, because the page needs the first rocks soon.
  const ground = groundCrew({ ...data, doorways }, paved, raw, () => streams, digger && (() => digger))
  woodland.then(ground.survey, () => {})
  const streams = channels(data, H, roads)
  await breathe()
  const tracks = trackTexture(painting)
  assets.grits = gritTexture(painting, small || software ? 512 : 1024)
  barkTexture(painting)
  branchAtlas(painting)
  const shade = treeShade()
  const { samples, lay, shelter } = turf(scene, raw, grass, season, assets, cover, tracks, shade)
  // In each pause from here on, send the graphics card one picture that is ready.
  // Ask for some of the programs too, once they are known. The graphics card takes one
  // thing after another, and the page stands still while too much is waiting there.
  let queue = null, upTo = 0, walls
  const inView = firstView(places, innerWidth / innerHeight), shadowed = new Set()
  function rest() {
    // What has been built since the last pause. All of it is looked through again now and then.
    if (queue) {
      for (; upTo < scene.children.length; upTo++) scene.children[upTo].traverse(list)
      queue.ask()
    }
    if (!small) for (const sheet of painting?.collect() ?? []) renderer.initTexture(sheet)
    nextSheet?.()
    if (walls?.next().done) walls = null
    images.uploadSome(renderer, [], 1)
    return breathe()
  }
  await rest()
  farHills(scene, raw, beyond, season)
  await rest()
  const levels = waterLevels(data.lakes)
  const lake = water(scene, levels, coast, season, small, streams, overcast, tracks, climate.flashlight, camera, climate.fires, climate.mist)
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile')
  // A browser that makes programs only one after another gets the mist at once. Later on
  // the walk would stop for each of them.
  const materials = outdoorMaterials(climate, misty || !parallel)
  const output = sceneOutput(renderer, materials.prepare, materials.variant)
  function dress(object) {
    if (object !== dome) materials.outside(object.material)
    for (const material of [object.material].flat()) output.prepare(material)
  }
  function list(object) {
    if (!object.material) return
    dress(object)
    queue.add(object, inView)
  }
  // Start the expensive terrain programs while the CPU builds the town.
  if (parallel) {
    for (const tile of samples) {
      materials.prepare(tile.material)
      output.prepare(tile.material)
      renderer.compile(tile, camera, scene)
    }
    gl.flush()
    queue = programQueue(renderer, camera, lightsOf(scene))
  }
  // Without the workers the page paints from all of these photographs itself.
  await sources.ready()
  if (alone) await townImages.ready()
  assets.stonemason = statue
  await progress.stage('town')
  await painting?.ready()
  const works = approaches(data, H),
    plants = routePlants(data, H, roads)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  await rest()
  const banked = await ground.banks()
  const { level: ridges, faces: bankFaces, ship } = ridgeDetails(scene, H, season, assets, plants, roads, reduced, overcast, banked)
  const { railway, walks, footing, lamps, trail, thread, wind, updateBeach, dandelions, berries, needles, apples, updateTrain, updateMarket, updateSunShop, updateOffice, updateGrocer, updateShops, updatePower, updatePowerHouse, updateStairs, rooms, stairHeight, rocks, pondRocks, stuckCar, roof, onPad, yards } = await town(
    scene,
    data,
    H,
    season,
    assets,
    roads,
    works,
    plants,
    overcast,
    streams.shoreHeight,
    rest,
    () => ground.trees(() => oldGroves(H)),
  )
  await rest()
  if (!small) prepareFacades(renderer, scene)
  else if (roomy && !nextSheet) walls = largeFacades(renderer, scene)
  await rest()
  // Most programs are known by now. Let them compile during the planting.
  const link = parallel ? null : visiblePrograms(renderer, camera, scene, dress)
  async function gather() {
    if (link) await inTurns(link(), rest, 16)
    else {
      scene.traverse(list)
      upTo = scene.children.length
    }
    if (renderer.shadowMap.enabled) compileShadows(renderer, scene, sun, shadowed)
  }
  await gather()
  await rest()
  const growth = await ground.growth(() => waterside(data.lakes, streams, H, roads))
  banks(streams, plants)
  sow(growth.brooks.grass, plants.grass)
  strewStones(growth.brooks.stones, rocks)
  // Granite variants are seeded in insertion order. Keep the existing banks unchanged.
  rocks.push(...pondRocks)
  const gardenPond = findPond(data.lakes)
  const reeds = marshPlants(scene, season, H, growth.marsh)
  sow(growth.marsh.shrubs, plants.shrubs)
  sow(growth.marsh.grass, plants.grass)
  strewStones(growth.marsh.stones, rocks)
  lake.grow(growth.shore.cover)
  const rafts = lilyShare(growth.shore.cover)
  // The meshes have cells of their own later on, so do not hold on to the numbers.
  growth.marsh = null
  await rest()
  const faces = cragFaces(data.crags, H), crags = cragPlan(faces, H, roads.blocked), inWoods = faces.length - climbFaces(H).length
  const cliffs = cragMeshes(scene, crags, season, assets, await ground.cliffs(() => cragShapes(crags)))
  await rest()
  const cliffTop = (x, z) => crags.level(x, z, H(x, z))
  const [browShape, ...loversShapes] = await ground.high()
  const churchBrow = outcrop(scene, browSite, cliffTop, season, assets, browShape)
  const lovers = loversRock(scene, H, cliffTop, season, overcast, assets, plants, loversShapes)
  const lakeRock = shoreRock(scene, { lakes: data.lakes, H: streams.shoreHeight, raw: H, season, overcast, assets, plants, shapes: await ground.shore() })
  await rest()
  // The town is built on the plain steps of the plan, as the worker knows no others. Once it stands,
  // boots get the ledges as they are drawn.
  const cliffRock = cragField(crags, cliffs.blocks)
  let steps = crags
  const onRock = (x, z, ground) => lakeRock.level(x, z, lovers.level(x, z, churchBrow(x, z, ground)))
  const cragLevel = (x, z, ground) => onRock(x, z, steps.level(x, z, ground))
  const besideWater = waterline(data.lakes, streams)
  const strewn = await ground.stones(() => outcropStones(data.outcrops, H, roads, besideWater))
  await rest()
  const rockFloor = graniteField(scene, data, H, season, assets, roads, rocks, [...crags.fallen.filter(f => f.order < inWoods), ...fillBlocks(data), ...ledgeBlocks(), ...hikeBlocks(), ...loversBlocks(), ...shoreBlocks(data.lakes), ...bankBlocks(data), ...lakeWood(data).stones,
    ...pondBlocks(data.lakes, (x, z, gap) => roads.blocked(x, z, null, gap)),
    ...hollowBlocks((x, z, r) => pathDistance(x, z) > r + 1.7 && sandDistance(x, z) > r + 0.4 &&
      Math.abs(x - trailX(z)) > r + 1.2 && !roads.blocked(x, z, null, r)), ...creekStones(streams, H), ...townBlocks(data), ...cornerBlocks(data),
    ...crags.fallen.filter(f => f.order >= inWoods), ...climbBlocks().filter(({ x, z, r }) => !roads.blocked(x, z, null, r + 0.4))],
    besideWater, strewn)
  await rest()
  const breeze = { value: 0 }
  const dryGrass = bogForest(scene, H, bog, assets, season, overcast, plants, roads, small, breeze)
  let strawSeed = 77
  const straw = yardStraw(H, roads).map(rows => tussocks(scene, rows, season, overcast, () => (strawSeed = Math.imul(strawSeed, 16807) >>> 0) / 4294967296, small, breeze, true, 1.8))
  await rest()
  const youngGrass = eastWood(scene, data, H, assets, plants, roads, season, overcast, small, breeze, (x, z) => cragLevel(x, z, H(x, z)))
  // The dry tufts on the tower's knoll keep their own random numbers, so the woods stay as they were.
  let knollSeed = 45161996
  const knollRandom = () => (knollSeed = (Math.imul(knollSeed, 1664525) + 1013904223) >>> 0) / 4294967296
  const knollGrass = plants.straw && tussocks(scene, plants.straw, season, overcast, knollRandom, small, breeze, true, 2.1)
  await rest()
  const showHike = hike(scene, H, assets, plants, roads, season, overcast)
  await gather()
  await rest()
  const ofKind = (kind) => {
    const list = data.areas.filter(a => a[0] === kind).map(patch)
    return (x, z) => list.some(p => covers(p, x, z))
  }
  const trackBerries = plantQuarryWood({ H, plants, marsh: ofKind(3), scrub: ofKind(2), blocked: (x, z, gap) => roads.blocked(x, z, null, gap) })
  // Others may still be on their way.
  if (alone) await landscape.ready()
  else await assets.geology.userData.file
  await progress.stage('forest')
  settle(await ground.late(() => lateShapes(H, streams.shoreHeight)))
  lay(await ground.now())
  const surface = document.createElement('canvas')
  surface.width = surface.height = 1401
  // Read from memory. A canvas on the GPU would wait for every queued upload.
  const ctx = surface.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(assets.geology.image, 0, 0)
  const knolls = knollField(ctx.getImageData(0, 0, 1401, 1401).data, H)
  surface.width = 0
  const wetland = railReeds(data)
  // What only the page knows of, after the terrain work in the worker.
  const stony = (x, z, rock) => knolls.stony(x, z, rock) || bog.opening(x, z) || wetland?.bare(x, z)
  const open = openGround(data, easternTracks, crags, lakeRock.clearing, streams), exposed = (x, z, rock) => stony(x, z, rock) || open(x, z)
  // The ground itself, and the ground with the trunks and boulders that lie on it.
  let lying
  function floor(x, z) {
    return lying ? lying.level(x, z, soil(x, z)) : soil(x, z)
  }
  function soil(x, z) {
    const ground = streams.floor(x, z, works.level(x, z))
    const rock = hikeFloor(x, z, rockFloor(x, z, cragLevel(x, z, ridges(x, z, ground))), H)
    const track = railway.floor(x, z, crossingFloor(x, z, rock))
    return stationFloor(x, z, stairHeight(x, z, track))
  }

  await rest()
  const lilies = waterLilies(scene, season, breeze, gardenPond, streams.railLake)
  // Grass and flowers still get their turn, once all of them are there.
  keepDry(plants.shrubs, streams.inPond, 8)
  const greens = growth.ponds
  sow(greens.shrubs, plants.shrubs)
  sow(greens.grass, plants.meadow)
  for (const tree of greens.trees) plants.trees.push(tree)
  const pathClose = (x, z, gap) => roads.blocked(x, z, null, gap)
  wetWood(wetland, H, pathClose, plants)
  const trees = await woodland, survey = new Uint16Array(trees), standing = plants.trees.filter(([x, z, h]) => h > 2 && x > groveBox[0] && x < groveBox[2] && z > groveBox[1] && z < groveBox[3])
  for (let i = 0; i < survey.length; i += 3) {
    const x = survey[i] / 10 - 2800, z = survey[i + 1] / 10 - 2800
    if (x > groveBox[0] && x < groveBox[2] && z > groveBox[1] && z < groveBox[3] && survey[i + 2] & 255) standing.push([x, z])
  }
  await rest()
  creekWood({ streams, H, blocked: pathClose, plants, taken: standing })
  homeWood({ H, plants, survey, standing: plants.trees, clear: (x, z, margin) => !roads.blocked(x, z, null, margin) })
  await rest()
  const sedge = pondSedge(scene, greens.tufts, season, overcast, small, breeze, reedPlots(wetland, mat, H, pathClose))
  const reedTops = reedCanopy(scene, wetland, H, season, overcast)
  const shops = openShops.filter(shop => data.buildings.some(([id]) => id === shop.id))
  for (const [line, width] of [...doorways, ...shops.flatMap(shop => shop.doorsteps)]) walks.keepClear(line, width)
  walks.trim(plants.shrubs, 8)
  await rest()
  const landKind = landCover(data.areas)
  await rest()
  const nearHouse = houseDistance(data.buildings)
  await rest()
  birdCherries(plants.shrubs, (x, z) => (landKind(x, z) === 1 || landKind(x, z) === 2) && nearHouse(x, z) > 25 && !exposed(x, z), streams.treeGround)
  // More of the short grass comes up in the openings of the woods, once the trees are planted.
  const cleared = clearing(walks, streams.inPond, onPad, H), sown = { ...plants }
  ground.mow(sown, walks.ways, yards())
  plants.meadow = []
  // No fern comes up where berries or mushrooms grow.
  const smallGrowth = smallPlaces((x, z) => shoots.forget(x, z))
  const surveyed = await ground.stands(), full = noRoom(trodden, streams.shoreHeight, open)
  const { refreshTrees, shoots, prepareSeasons, askViews, forgetViews, bushes, woods, posts, stems, climbs, stand } = await inTurns(plantForest(
    scene,
    new Uint16Array(trees),
    surveyed ? stony : (x, z, h) => stony(x, z) || full(x, z, h),
    streams.shoreHeight,
    season,
    small,
    software,
    trodden,
    plants,
    overcast,
    exposed,
    rootLevel(streams, ridges, crags, cliffRock, onRock),
    streams.inside,
    shade,
    breeze,
    streams.inPond,
    (x, z) => smallGrowth.has(x, z) || !!lying?.covers(x, z, .1),
    (x, z) => cliffRock.foothold(x, z, H),
    surveyed,
  ), rest)
  if (parallel) askViews(renderer)
  // Filed now, so that the first touch of a tree does not hold up a frame.
  climbs.treeAt(0, 0)
  await rest()
  const measured = await july, fromAbove = measured ? new Uint8Array(measured) : undefined, verdure = fromAbove && greenness(fromAbove)
  ground.planted(...stand, landKind.cover, fromAbove)
  await gather()
  await rest()
  const cut = await ground.grass(() => cutGrass(sown, roadsideGrass(data.roads, streams.pondGround, roads), cleared)), short = cut.meadow.length
  cleared.trim(plants.meadow)
  const everyMeadow = new Float64Array(short + plants.meadow.length)
  everyMeadow.set(cut.meadow)
  everyMeadow.set(plants.meadow, short)
  Object.assign(plants, { grass: cut.grass, flowers: cut.flowers, meadow: everyMeadow })
  const grassVisibility = meadow(scene, plants.meadow, season, overcast, small, breeze)
  const roadside = verges(scene, cut.sown, season, plants, overcast, breeze, cut.tiles)
  plants.heath = [...await ground.heath(() => [
    ...heath([hillRock, schoolSite], ridges, H), ...heath([browSite], churchBrow, cliffTop),
    ...openHeath(H), ...heath(lovers.sites, lovers.level, cliffTop),
    ...heath(lakeRock.sites, lakeRock.level, streams.shoreHeight),
  ]), ...trackBerries]
  await gather()
  await rest()
  const patches = plantPatches(plants, roads, cleared, (x, z, gap) => streams.inside(x, z, gap) || streams.inPond(x, z))
  await rest()
  const atlas = plantAtlas()
  // The plants of the forest join them once its trees are known. So do those of the meadows, but they
  // stay in lists of their own.
  let forestPlants, fieldGround
  const lowPlants = onArrival(key => {
    const near = forestPlants.get(key), i = Math.round(key / 1000), more = fieldGround.plot(i, key - 1000 * i).herbs
    if (!more.length) return near
    if (!near?.length) return more
    const all = new Float32Array(near.length + more.length)
    all.set(near)
    all.set(more, near.length)
    return all
  })
  // The highest ground in a patch, and ten metres more for what grows on rocks.
  const summit = (i, j) => 10 + Math.max(...Array.from({ length: 25 }, (_, k) => H(16 * i + 4 * (k % 5), 16 * j + 4 * Math.floor(k / 5))))
  const wild = wildPlants(scene, lowPlants, season, overcast, breeze, small, atlas, summit)
  await rest()
  const forage = wildSpots((x, z) => !trodden.blocked(x, z, null, .12) && !streams.inside(x, z, .1) && !streams.inPond(x, z) && Math.abs(floor(x, z) - H(x, z)) < .4)
  bring(await ground.little())
  const showForage = forageView(scene, camera, forage, floor, season, breeze, small, (x, z, r, far) => lowBerries(x, z, r).concat(plantains(x, z, r), nettles(x, z, far)))
  const lakeAt = waterField(data.lakes)
  // Room for a campfire: soft level ground among the trees, away from roads,
  // water, tracks and houses.
  const railLines = roadIndex(data.rails.map(line => [Array.isArray(line[0][0]) ? line[0] : line, 3, 1, '']))
  const houses = betweenHouses(data.buildings)
  function hearthSpot(x, z) {
    if (trodden.blocked(x, z, null, 1.1) || railLines.blocked(x, z, null, 3) || streams.inside(x, z, 1.4) || lakeAt(x, z)) return false
    const nearest = woods.trunk(x, z, 13)
    if (nearest < 1.2 || nearest > 13 || !houses(x - 7, z, x + 7, z) || !houses(x, z - 7, x, z + 7)) return false
    const heights = [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].map(([a, b]) => floor(x + a, z + b))
    return Math.max(...heights) - Math.min(...heights) < .27
  }
  // Trunks that have come down, boulders, stumps and anthills lie away from the
  // paths, the houses and the campfires.
  const brush = thickets(bushes), everyTree = surveyWoods(new Uint16Array(trees))
  // Nothing wild comes up through the paving of a yard or a bus stop. A wide spot is tried all round.
  const offPads = (x, z, r) => !onPad(x, z) && (r < 1 || [.5, 1].every(t => [0, 1, 2, 3, 4, 5, 6, 7].every(k => !onPad(x + t * r * Math.cos(k * Math.PI / 4), z + t * r * Math.sin(k * Math.PI / 4)))))
  // The road index doesn't include shortcuts laid by the neighbourhoods.
  // Keep later drifts of woodland plants off those treads as well.
  const openWood = (x, z, r, rock) => !trodden.blocked(x, z, null, r + .35) && !walks.onTread(x, z, r + .12) &&
    !onBackyard(x, z, r) && trackMargin(x, z) > r + .3 && !railLines.blocked(x, z, null, r + 2) && !streams.inside(x, z, r + .1) &&
    !lakeAt(x, z) && !exposed(x, z, rock) && Math.abs(soil(x, z) - H(x, z)) < .3 && !brush(x, z) && camps.every(([a, b]) => Math.hypot(a - x, b - z) > 6) && offPads(x, z, r) &&
    houses(x - 12, z, x + 12, z) && houses(x, z - 12, x, z + 12)
  const onStones = boulderPlants(strewn, H, (x, z) => rockFloor(x, z, H(x, z)), 16, (x, z, r) => openWood(x, z, r, false)), shoreGreen = shoreGrowth(growth.shore, rockFloor)
  await rest()
  forestPlants = woodPlants(patches, everyTree, soil, (x, z, r) => openWood(x, z, r, false) && !lying.covers(x, z, .15), (x, z) => {
    const brook = streams.nearest(x, z, 3)
    return !!brook && brook.dist < 11 + 3 * Math.sin(.31 * x + .17 * z)
  }, knolls, (i, j) => [...onStones(i, j), ...lovers.grown(i, j), ...shoreGreen.grown(i, j)])
  await rest()
  lying = woodFloor(everyTree, soil, openWood, streams.lines, p => {
    for (let s = -p.reach; s <= p.reach; s += .8) if (p.kind === 'log' || !s) {
      grassVisibility.part(p.x + (p.dx ?? 0) * s, p.z + (p.dz ?? 0) * s, .7)
      // Only what has been planted so far: the forest's own plants keep clear of it by themselves.
      partPlants(patches, p.x + (p.dx ?? 0) * s, p.z + (p.dz ?? 0) * s, .55)
    }
  })
  const roofed = underRoof(data.buildings)
  // Nettles, plantain and the plants of the road edges leave the pavements, the rails and the bare rock alone.
  const weedy = (x, z, gap) => !trodden.blocked(x, z, null, gap) && !walks.onTread(x, z, gap) &&
    !roofed(x, z) && floor(x, z) - H(x, z) < .03 && !railLines.blocked(x, z, null, .4) &&
    !streams.inside(x, z, .1) && !streams.inPond(x, z) && !lakeAt(x, z) && !exposed(x, z) && !onBendPaving(x, z, .2) && ![4, 5, 11].includes(landKind(x, z))
  // Wild grass and flowers on open ground, away from all that is planted by hand, and the belts along roads and rails.
  await rest()
  fieldGround = fieldPlan({
    kind: landKind, house: nearHouse, taken: planted([plants.meadow, plants.grass]), woods: everyTree, soil,
    clear: (x, z, r) => openWood(x, z, r) && !lying.covers(x, z, r), grit: (x, z) => trodden.blocked(x, z, null, 2.5), seen: verdure,
    edge: edgePlants({
      roads: data.roads, rails: data.rails, soil, footing, house: nearHouse, woods: everyTree, kind: landKind, bushy: brush,
      clear: (x, z, r) => weedy(x, z, r) && trackMargin(x, z) > r && !vergeTaken(x, z, roads) && !lying.covers(x, z, r) && !brush(x, z) &&
        Math.abs(soil(x, z) - H(x, z)) < .3,
    }),
  })
  // All that was to be planted stands by now, and the lists would stay for the whole walk.
  for (const rows of [plants.trees, plants.shrubs, sown.grass, sown.meadow, sown.flowers]) rows.length = 0
  plants.grass = plants.meadow = []
  const plantsAhead = key => [() => forestPlants.further(key), ...shoots.ahead(key)]
  // The number of 16 m patches on either side of the camera in wildPlants.
  const plantRadius = small ? 2 : 3
  const arrival = walkGround(fieldGround, plantRadius, inSlices, plantsAhead)
  const field = fieldView(scene, fieldGround, season, overcast, breeze, small)
  await rest()
  // Nothing grows up through the cairns.
  for (const { x, z } of tops) {
    grassVisibility.part(x, z, .8)
    field.part(x, z, .8)
    partPlants(lowPlants, x, z, .7)
    smallGrowth.add(x, z, .9)
    await rest()
  }
  await rest()
  const showWoodFloor = woodFloorView(scene, camera, lying, season, small, assets)
  const sticks = fallenSticks(woods, floor, (x, z) => !lying.covers(x, z, .4) && !trodden.blocked(x, z, null, .5) && !streams.inside(x, z, .3) && !lakeAt(x, z) && !exposed(x, z) && Math.abs(floor(x, z) - H(x, z)) < .3)
  const showSticks = stickView(scene, camera, sticks, floor, season, small)
  // Mushrooms and berries grow in the woods and not in anybody's yard, some of
  // the mushrooms always beside the trail to the ruins. The grass stays low round them.
  const glades = ruinsTrail.slice(1).map(([x, z], i) => {
    const [a, b] = ruinsTrail[i], t = (i % 4 < 2 ? 1.6 : -1.9) / Math.hypot(x - a, z - b)
    return [x + (z - b) * t, z - (x - a) * t]
  })
  function forestFloor(x, z) {
    if (trodden.blocked(x, z, null, .5) || trackMargin(x, z) < .38 || railLines.blocked(x, z, null, 2) || streams.inside(x, z, .3) || lakeAt(x, z) || exposed(x, z) || Math.abs(soil(x, z) - H(x, z)) > .3 || lying.covers(x, z, .12)) return false
    if (woods.trunk(x, z, 9) > 9 || camps.some(([a, b]) => Math.hypot(a - x, b - z) < 3) || !houses(x - 12, z, x + 12, z) || !houses(x, z - 12, x, z + 12)) return false
    return !brush(x, z)
  }
  await rest()
  const picker = story() ? pickerPlay(floor, reduced) : null
  if (picker) glades.push(pickerGlade)
  const mushroomGround = picker ? (x, z) => pickerGladeAt(x, z) || forestFloor(x, z) : forestFloor
  const mushrooms = mushroomSpots(everyTree, floor, mushroomGround, glades, ({ x, z }) => {
    grassVisibility.part(x, z, .5)
    field.part(x, z, .5)
    partPlants(lowPlants, x, z, .24)
    smallGrowth.add(x, z, .45)
  })
  const lowBerries = berrySpots(everyTree, floor, forestFloor, (x, z) => !mushrooms(x, z, .4).length && !sticks(x, z, .45).length, (bushes, x, z) => {
    grassVisibility.part(x, z, 1.5)
    field.part(x, z, 1.5)
    partPlants(lowPlants, x, z, 1.3)
    for (const p of bushes) smallGrowth.add(p.x, p.z, .3)
  })
  // They fill the damp corners of the unfinished foundations too, but not the tops of the walls.
  const nettles = nettleBeds(floor, (x, z) => ruinsZone(x, z) && wallDistance(...ruinsLocal(x, z)) > .2 && floor(x, z) < 27.2 || weedy(x, z, .3))
  const plantains = plantainSpots(trodden.near, floor, (x, z) => weedy(x, z, .08) && trackMargin(x, z) > .08, (x, z) => nearHouse(x, z) < 40 ? .85 : .3, plants => {
    for (const { x, z } of plants) {
      grassVisibility.part(x, z, .3)
      field.part(x, z, .3)
      partPlants(lowPlants, x, z, .26)
    }
  })
  // Found well before they come into view, so that nobody sees the grass sink.
  let looked
  function lookAhead({ x, z }) {
    const here = Math.floor(x / 8) + ' ' + Math.floor(z / 8)
    if (here !== looked) {
      mushrooms(x, z, 46)
      lowBerries(x, z, 46)
      plantains(x, z, 46)
    }
    looked = here
  }
  const prepareAhead = stepAhead((x, z) => {
    mushrooms(x, z, 4)
    lowBerries(x, z, 4)
    plantains(x, z, 4)
  }, square => {
    const i = Math.round(square / 1000), j = square - 1000 * i
    return [() => fieldGround.further(i, j), ...plantsAhead(square), () => { lowPlants.get(square) }]
  })
  const showMushrooms = mushroomView(scene, camera, shade.centre, mushrooms, season, small)
  let paving
  const parts = partField(H, (x, y, z) => paving && drawnGround(paving, x, y, z), [...partSpots(), ...bottleSpots(data)])
  const showParts = mushroomView(scene, camera, shade.centre, parts, season, small, { geometry: id => isPart(id) ? partGeometry(id) : lyingBottle(id), first: partIds[0], name: 'parts ', most: 12, lean: .05 })
  const orchard = appleView(scene, camera, apples, season, small)
  const snakes = grassSnakes({
    ground: floor,
    open: (x, z) => !lakeAt(x, z) && !streams.inside(x, z, .1),
    // Tufts, ferns and bushes a snake could reach.
    covers(x, z) {
      const near = []
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const rows = lowPlants.get((Math.floor(x / 16) + i) * 1000 + Math.floor(z / 16) + j) ?? []
        for (let k = 0; k < rows.length; k += 5)
          if (Math.hypot(rows[k] - x, rows[k + 2] - z) < 5) near.push([rows[k], rows[k + 2]])
      }
      return near
    },
  })
  await rest()
  const showSnakes = snakeView(scene)
  await rest()
  const insects = smallWings({
    // After a jump the insects look round before any plant is drawn, so what grows in the woods there is set out for them.
    heads: flowerHeads({ patches: { get: key => (lowPlants.get(key), patches.get(key)) }, painted: atlas.userData.heads, cards: plants.flowers, drawn: plants.flowerHeads, wild: forage, ground: floor,
      field: (i, j, season) => openFlowers(fieldGround.plot(i, j).blooms, season),
      open: (x, z) => !lakeAt(x, z) && !streams.inside(x, z, .1) }),
    ground: floor, clear: betweenHouses(data.buildings), breeze, reduced,
  })
  const showInsects = insectView(scene)
  await rest()
  const dragonflies = dragonflyLife({
    places: perches({
      water: lakeAt, ground: floor, lilies: (x, z) => Math.max(lifeAt(x, z, 0), rafts(x, z)),
      brook: (x, z) => besideBrook(x, z) ? streams.nearest(x, z, 1)?.dist ?? Infinity : Infinity,
      free: (x, z) => !brush(x, z) && !roofed(x, z) && !exposed(x, z) && !trodden.blocked(x, z, null, .3),
      bare: (x, z) => !roofed(x, z) && (exposed(x, z) || trodden.blocked(x, z, null, -.2)),
    }),
    water: lakeAt, ground: floor, clear: houses, reduced,
  })
  const showDragonflies = dragonflyView(scene)
  await rest()
  // Birds keep to the lakes, the paths and the yards. In tall grass nobody would see them.
  const busy = houseDistance(data.buildings.filter(b => ['apartments', 'retail', 'commercial', 'train_station', 'kiosk', 'supermarket'].includes(b[2])))
  const ringOf = [[9, 0], [-9, 0], [0, 9], [0, -9]]
  function birdGround(x, z, bird) {
    if (roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .2) || railLines.blocked(x, z, null, .6)) return
    const kind = landKind(x, z), path = trodden.blocked(x, z, null, .1)
    if (kind === 5 || !path && bird !== 'crane' && fieldGround.lush(x, z) > .3) return
    if (ringOf.some(([a, b]) => lakeAt(x + a, z + b))) return 'shore'
    if (kind === 1 || kind === 9) return woods.trunk(x, z, 9) > .8 ? 'wood' : undefined
    return kind !== 6 && busy(x, z) < 30 ? 'square' : nearHouse(x, z) < 30 ? 'yard' : 'meadow'
  }
  const middle = ring => [0, 1].map(k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length)
  const birds = flocks({
    ponds: waterFlocks(data.lakes, lakeAt), soaring: gulls(data.lakes), roofs: swifts(data.buildings.filter(b => b[2] === 'apartments').map(b => middle(b[1]))),
    beside: besideWays(new Set([...catPaths(catHomes).values()].flat())),
    cranes: cranePair((x, z) => landKind(x, z) === 8 && nearHouse(x, z) > 45 && !lakeAt(x, z) ? fieldGround.lush(x, z) : 0),
    where: birdGround, water: lakeAt, ground: floor, clear: betweenHouses(data.buildings), reduced,
    crown(x, z, r) {
      let best = null, least = r
      everyTree.each(x, z, r, (a, b, tall) => {
        const d = Math.hypot(a - x, b - z)
        if (d < 6 || d > least || tall < 6) return
        least = d
        best = { x: a, z: b, y: floor(a, b) + .66 * tall }
      })
      return best
    },
  })
  const showBirds = birdView(scene)
  // Squirrels keep to the woods, hedgehogs to the yards and the hares to open ground.
  function animalGround(x, z, kind) {
    if (roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .2) || railLines.blocked(x, z, null, 1)) return false
    const land = landKind(x, z), wooded = land === 1 || land === 9
    const trunks = () => {
      let count = 0
      everyTree.each(x, z, 13, (a, b, tall) => { count += tall >= 8 && Math.hypot(a - x, b - z) < 13 })
      return count
    }
    if (kind === 'squirrel') return trackMargin(x, z) > 1 && trunks() > 2
    if (kind === 'hedgehog') return nearHouse(x, z) < 32 && land !== 6 && trackMargin(x, z) > .6 && fieldGround.lush(x, z) < .4
    if (kind === 'hare') return (land === 8 || land === 4) && nearHouse(x, z) > 44 && trackMargin(x, z) > 2 && trunks() < 3
    return land === 8 || wooded
  }
  // Where a wide meadow meets the forest, well away from the houses.
  function elkEdge(x, z) {
    if (landKind(x, z) !== 8 || nearHouse(x, z) < 47 || lakeAt(x, z) || nearHouse(x + 70, z) < 47 || nearHouse(x - 70, z) < 47 || nearHouse(x, z + 70) < 47 || nearHouse(x, z - 70) < 47) return
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, wood = r => { const land = landKind(x + r * Math.sin(a), z + r * Math.cos(a)); return land === 1 || land === 9 }
      if (wood(16) && wood(32) && wood(55) && landKind(x - 22 * Math.sin(a), z - 22 * Math.cos(a)) === 8) return a
    }
  }
  // The trunk as it is drawn at that place, or nothing.
  function stemAt(x, z) {
    let found, least = .4
    woods.each(x, z, 1, (a, b, tall, y, i) => {
      const d = Math.hypot(a - x, b - z)
      if (d < least) [least, found] = [d, i]
    })
    return found === undefined ? undefined : stems(found)
  }
  const animals = livestock({ ground: floor, where: animalGround, trees: everyTree, stem: stemAt, edges: () => elkPlaces(elkEdge), clear: betweenHouses(data.buildings) })
  const showAnimals = animalView(scene, material => materials.prepare(material), reduced)
  // Glow-worms like long grass with a few trees close by.
  const glowworms = shiningWorms({ ground: floor, place(x, z) {
    const land = landKind(x, z)
    if (land > 3 && land < 8 || land > 9 || roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .3) || trackMargin(x, z) < .5 || trodden.blocked(x, z, null, .4) || railLines.blocked(x, z, null, 2)) return false
    let trunks = 0
    everyTree.each(x, z, 15, (a, b) => { trunks += Math.hypot(a - x, b - z) < 15 })
    return trunks > 1 && trunks < 9 && fieldGround.lush(x, z) > .28
  } })
  const showGlowworms = glowwormView(scene, material => materials.prepare(material))
  // Crickets like open grass, on lawns as well as in the meadows.
  const crickets = chirpers({ ground: floor, place(x, z) {
    const land = landKind(x, z)
    if (land > 3 && land < 7 || land > 9 || roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .3) || trodden.blocked(x, z, null, .5) || railLines.blocked(x, z, null, 1.5) || exposed(x, z)) return false
    let trunks = 0
    everyTree.each(x, z, 7, (a, b) => { trunks += Math.hypot(a - x, b - z) < 7 })
    return trunks < 3
  } })
  const showCrickets = cricketView(scene, material => materials.prepare(material))
  let rippled = 0
  const cats = neighbourhoodCats(scene, H, trodden)
  const spray = sprayView(scene, camera, H, partySize - 1)
  drawUrns(scene, H)
  const showRoom = picker && foldRoomView(scene, reduced, materials.prepare)
  const showChairs = picker && chairView(scene, reduced)
  const showSites = picker && strandMarkers(scene, floor, materials.prepare, reduced)
  const showCasts = picker && strandView(scene, reduced)
  const showPicker = picker ? pickerView(scene, floor, materials.prepare) : null
  const showNotes = notesView(scene, reduced), showPosters = postersView(scene, reduced), showLost = lostView(scene, reduced), showTapes = tapeView(scene), showHeavy = heavyView(scene, floor, stuckCar), showGrasp = graspView(scene), showBeacons = beaconView(scene, climate)
  const showSnow = snowView(scene, camera, trodden, reduced)
  let showTreads
  const showSnowmen = snowmanView(scene, { reduced })
  const showAngels = angelView(scene, { reduced, ready: model => addVisitor(model) })
  const showFireworks = fireworkView(scene, reduced)
  const showNewYear = newYear(scene, H, reduced)
  const showGlass = glassView(scene, reduced, (x, y, z) => paving && drawnGround(paving, x, y, z))
  const showThings = thingView(scene, reduced), showCooking = cookView(scene, reduced)
  const showCrackers = crackerView(scene, reduced), showConfetti = popperView(scene, reduced), showStones = looseRockView(scene)
  campLogs(scene, floor, season)
  cairns(scene, floor, season, assets)
  const showHearths = hearthView(scene, climate, floor, season, { reduced, small, software })
  materials.finish(scene, dome, lamps, cats.materials)
  const weatherFX = precipitation(scene, camera, H, small, inRoom)
  const showLightning = lightningView(scene, climate.lightning)
  await gather()
  await rest()
  cullCells(scene)
  const limitHaze = hazeCells(scene)
  const shopLamps = roomLamps(climate.flashlight)
  output.attach(scene, object => {
    skipEmpty(object)
    shopLamps.added(object)
  })
  orderDrawing(renderer)
  drawAgain(renderer)
  await rest()
  const limitRidges = ridgeCulling(scene, renderer, sun, streams.ridgeGrid(raw), solidHouses(data.buildings, H))
  drawNear(renderer, limitRidges.land)
  drawStretches(renderer, scene, limitRidges.land)
  queue?.guard(scene)
  const updateSky = skyUpdates(lake, renderer.shadowMap)
  const gatherMist = mistOver(climate, async () => {
    const land = inSlices(layMist({ height: H, kind: landKind, house: nearHouse, water: lakeAt, brook: (x, z) => streams.inside(x, z, 9) }))
    const change = materials.mistPrograms()
    if (change) await changePrograms(renderer, scene, camera, change)
    return land
  })
  const view = new T.Vector3(),
    projected = new T.Vector3()
  const raycaster = new T.Raycaster()
  // A small signed distance tolerance keeps a ground-level camera off the lake bed.
  const eye = (x, z) => rockFloor(x, z, crags.level(x, z, H(x, z))) + 2.12
  function point(x, z, h = 0) {
    return project(x, H(x, z) + h, z)
  }
  function project(x, y, z) {
    projected.set(x, y, z).project(camera)
    return [((projected.x + 1) * innerWidth) / 2, ((1 - projected.y) * innerHeight) / 2, projected.z]
  }
  function groundAt(x, y) {
    raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
    const r = raycaster.ray
    const p = new T.Vector3()
    for (let d = 0.5; d < 4300; d += Math.max(1, d * 0.018)) {
      r.at(d, p)
      if (p.y <= H(p.x, p.z)) {
        let lo = d - Math.max(1, d * 0.018),
          hi = d
        for (let i = 0; i < 10; i++) {
          const m = (lo + hi) / 2
          r.at(m, p)
          if (p.y > H(p.x, p.z)) lo = m
          else hi = m
        }
        return [p.x, p.z]
      }
    }
  }
  const tv = televisions(scene, camera), monitor = monitorGlass(scene), visitors = []
  const figure = slot => visitors.find(({ userData }) => userData.slot === slot && userData.fists)
  let showWave, showSore, showStrip, showPoints, showSplash, showToys, showLines, showSled, showGrip, showWash, showClimb, showRopes, showTaut, unrolling, hugged = {}, stampWild, burned, drawnAt = 0, rush = 0
  // Shade that stays while the walker is in one square, and that of berries and mushrooms, which come and go.
  function stampStill(press) {
    stampWild?.(press)
    showWoodFloor.stamp(press, shade.centre)
  }
  function stampFinds(press) {
    showForage.stamp(press)
    showMushrooms.stamp(press)
  }
  const distance = sightline(renderer, scene, camera, { hidden: lake.mirrors })
  let streetView
  // What is seen at a spot on the screen, or in the middle of the view.
  function sight(at) {
    const from = camera.position.clone()
    const way = new T.Vector3(at ? at.x / innerWidth * 2 - 1 : 0, at ? 1 - at.y / innerHeight * 2 : 0, .5).unproject(camera).sub(from).normalize()
    return { from, way, distance: distance(from, way.clone().add(from)) }
  }
  const budget = frameBudget(sharpest())
  let tick = 0, drawnTick = 0, movingWindows = false, frameTime
  if (!software) requestAnimationFrame(function count(time) {
    tick++
    frameTime = time
    requestAnimationFrame(count)
  })
  // The panorama comparison supplies only the camera state and time.
  function render(state, time, {
    player, walkSurface = floor, slot, others = [], things,
    blast, shells, crackers, poppers,
    gathered, drifting, meals, hearth, finds,
    snow, snowmen, angels, sledding, treads, points, heavy, toys, ropes, belaying, loose,
  } = {}) {
    if (tick !== drawnTick) {
      if (budget.frame(tick === drawnTick + 1, frameTime)) resize()
      drawnTick = tick
    }
    const { x, z, yaw, pitch, r, mode } = state
    wind(time)
    breeze.value = reduced ? 0 : time
    flow.time = time
    flow.still = reduced
    flow.lively = false
    updateBeach?.()
    dandelions.visible = !season.value.y && !season.value.z
    berries.visible = !season.value.x
    // Larches turn gold and then drop their needles.
    needles.visible = !season.value.z
    needles.material.color.setRGB(1 + 2.2 * season.value.y, 1 + .35 * season.value.y, 1 - .55 * season.value.y)
    const at = state.target
    let fov = mode === 'walk' ? (state.fov ?? 73) : (state.orbitFov ?? (innerWidth < 700 ? 62 : 46))
    if (at) {
      camera.position.set(...at.from)
      view.set(...at.to)
      fov = at.fov || 58
    } else if (mode === 'walk') {
      const height = walkSurface(x, z) + eyeHeight(state) + state.jump
      camera.position.set(x, height, z)
      view.set(
        x - Math.sin(yaw) * Math.cos(pitch),
        height - Math.sin(pitch),
        z - Math.cos(yaw) * Math.cos(pitch),
      )
      seatView(state, camera.position, view)
      // Whoever hangs on a tree moves with it in the wind.
      const held = !reduced && state.climb?.limbs.some(l => l.bark) ? state.climb : null
      if (held !== hugged.climb) hugged = { climb: held, tree: held && climbs.treeAt(held.x, held.z, 1.3) }
      if (hugged.tree) {
        const by = swayed(hugged.tree, height, time)
        for (const at of [camera.position, view]) {
          at.x += by.x
          at.z += by.z
        }
      }
    } else {
      const height = H(x, z) + (state.lift || 0)
      const X = x + Math.sin(yaw) * Math.cos(pitch) * r,
        Z = z + Math.cos(yaw) * Math.cos(pitch) * r
      camera.position.set(X, Math.max(eye(X, Z), height + Math.sin(pitch) * r), Z)
      view.set(x, height, z)
    }
    fov = cats.draw(state, time, camera.position, view, fov, reduced, camera.aspect)
    // The view opens a little with the speed.
    rush += ((state.ride && mode === 'walk' && !reduced && !state.binoculars ? T.MathUtils.smoothstep(state.ride.speed, 3, 13) : 0) - rush) * Math.min(1, 5 * Math.max(0, Math.min(.1, time - drawnAt)))
    if (rush > .002) fov += 6 * rush
    else rush = 0
    let near = mode === 'walk' ? 0.12 : Math.max(0.23, Math.min(4, r * 0.007))
    if (mode === 'aerial' && !at && !shells?.length) {
      // Rain and snow fill the air in front of the camera too.
      const wet = raining(state.weather) || state.weather === 'snow', { x, y, z } = camera.position
      near = Math.max(near, Math.min(wet ? .04 * (y - H(x, z)) : Infinity, openAir(camera.position, view, Math.tan(fov * Math.PI / 360), H, hearth?.around().some(f => f.lit) ? 80 : 38)))
    }
    if (fov !== camera.fov || camera.near !== near) {
      camera.fov = fov
      camera.near = near
      camera.updateProjectionMatrix()
    }
    camera.lookAt(view)
    if (state.ride?.last && mode === 'walk' && !at) {
      // On an upright phone the friend in front would fill the picture.
      const narrow = Math.max(0, Math.min(1, 2 * (1.05 - camera.aspect))), back = away + .1 * narrow, facing = state.seat?.yaw ?? state.yaw
      camera.position.add({ x: Math.sin(facing) * back, y: .22 * narrow, z: Math.cos(facing) * back })
    }
    // Lean into a turn on the sled, and a little with the hill.
    if (state.ride && mode === 'walk' && !reduced && !at) camera.rotateZ(.4 * state.ride.bank - .05 * state.ride.turn * Math.min(1, state.ride.speed / 5))
    if (blast && mode === 'walk' && !reduced) {
      const motion = tremor(blast)
      if (motion) {
        camera.translateX(motion.x)
        camera.translateZ(motion.z)
        camera.position.y += motion.y
        // Binoculars would blow the same shake up out of all proportion.
        const steady = Math.min(1, Math.sqrt(fov / 60))
        camera.rotateY(steady * motion.yaw)
        camera.rotateX(steady * motion.pitch)
        camera.rotateZ(motion.roll)
      }
    }
    for (const shaken of [snow, crackers, meals, player, belaying, loose]) {
      const kick = mode === 'walk' && !reduced && shaken?.kick()
      if (!kick) continue
      camera.rotateX(kick.pitch)
      camera.rotateZ(kick.roll)
    }
    // On the sled the rope is in both hands, and those belong to the body.
    const wall = mode === 'walk' && !at ? state.climb : null, edge = mode === 'walk' && !at ? state.press : null
    showSnow(state, snow, !state.wave && !state.binoculars && !wall && !edge && !cats.petting && !(state.ride && isSled(state.food)), slot)
    if (sledding?.sleds.length || sledding?.tracks.pieces.length || showSled?.lively || state.ride) showSled ??= sledView(scene, roads, { reduced, ready: addVisitor })
    showSled?.(state, sledding, slot, figure, walkSurface, time)
    if (treads?.prints.length) showTreads ??= sandPrintView(scene, trodden)
    if (treads) showTreads?.(treads, climate.sunRay.value, Math.min(1, sun.intensity / 2.7))
    showAngels(state, angels, player, slot, time)
    if (ropes?.hung.length) showRopes ??= ropeView(scene)
    const strung = belaying?.strung() ?? []
    unrolling = showRopes?.(ropes.hung, camera.position, time, strung.filter(rope => rope.climber).map(rope => rope.id))
    if (strung.length) showTaut ??= tautView(scene, rock.faces)
    showTaut?.(strung, p => p.me ? p : figure(p.slot)?.position ?? p, belaying.hands)
    if (snowmen) showSnowmen(state, snowmen, player.snowGround, mode === 'walk' ? camera.position : null, time, climate.sunRay.value, Math.min(1, sun.intensity / 2.7))
    spray.draw(mode === 'walk' ? state : {}, others, time, reduced)
    showFireworks(shells, state.planted, others)
    showThings(things, mode === 'walk' ? camera.position : null, time, state.season === 3)
    showGlass(things, mode === 'walk' ? camera.position : null)
    showCrackers(crackers, state)
    showConfetti(poppers)
    showStones(loose?.stones)
    if (state.wave) showWave ??= waveView(camera)
    showWave?.(state.wave)
    const nursed = mode === 'walk' && !at && !cats.petting && !state.binoculars && soreness(state) > 1 && state
    if (nursed) showSore ??= soreView(camera)
    showSore?.(nursed || null, slot, reduced)
    const paper = mode === 'walk' && !at && !cats.petting && !state.binoculars && !state.wave ? state.tear : null
    if (paper) showStrip ??= stripHand(camera)
    showStrip?.(paper, slot, reduced)
    const hang = mode === 'walk' && !at ? state.hang : null
    if (hang) showGrip ??= gripView(scene, camera)
    showGrip?.(hang, slot)
    const helping = mode === 'walk' && !at && !cats.petting ? state.help : null, guard = mode === 'walk' && !at && !cats.petting ? state.guard : null
    if (wall || edge || helping || guard) showClimb ??= climbView(scene)
    showClimb?.(wall, edge, camera, slot, helping, wall && hugged.tree ? (x, y, z) => {
      const by = swayed(hugged.tree, y, time), to = closer(hugged.tree, x, y, z)
      return { x: by.x + to.x, z: by.z + to.z }
    } : null, guard)
    const marks = points?.marks ?? [], pointing = mode === 'walk' ? points?.hand : null
    if (marks.length || pointing) showPoints ??= pointView(scene, camera, distance, reduced)
    showPoints?.draw(marks, slot, innerHeight, pointing, time)
    // Use physical pixels and the final lens, including binoculars and seated views.
    climate.flashlight.value.set(
      canvas.width / 2, canvas.height / 2, 2 / (canvas.height * camera.projectionMatrix.elements[5]),
      mode === 'walk' && state.flashlight ? 1 : 0,
    )
    const indoors = lightScene(climate, scene, sun, ambient, overcast, state, camera, H, reduced ? 0 : time)
    // A software renderer usually rests while the walker stands still.
    if (software) movingWindows = !indoors && climate.windowTime.value >= 0 && nearHouse(x, z) < 40
    gatherMist(state, camera, indoors, time, reduced)
    if (shopLamps.gather(scene, state)) changePrograms(renderer, scene, camera, shopLamps.wired)
    showHearths(mode === 'walk' || !at ? hearth?.fires : null, camera, time, Math.min(.1, Math.max(0, time - (burned ?? time))), canvas.height, state.weather === 'thunderstorm' ? 1.6 : 1)
    burned = time
    showLightning(state.weather === 'thunderstorm' ? state.lightning : null)
    showNewYear(state, time)
    drawnAt = time
    showSplash?.draw(time, climate.daylight.value, canvas.height * camera.projectionMatrix.elements[5] / 2)
    if (toys?.bubbles.length || toys?.drops.length) showToys ??= toyView(scene)
    if (toys) showToys?.draw(toys, climate.daylight.value, canvas.height * camera.projectionMatrix.elements[5] / 2)
    const casts = mode === 'walk' && !at && state.food === rodId && !state.wave && !state.binoculars && !cats.petting && !(state.fling < Infinity)
    if (casts || others?.some(p => p.line)) showLines ??= fishView(scene, camera, reduced)
    showLines?.draw(casts ? { line: { ...state.line }, ...showSnow.tackle() } : null, visitors.flatMap(({ visible, userData: { slot, tackle } }) => {
      const p = visible && tackle && others?.find(o => o.slot === slot)
      return p?.line ? [{ slot, line: p.line, x: p.floatX, z: p.floatZ, id: p.fish, ...tackle }] : []
    }), time, climate.daylight.value, lakeAt, state.season === 3)
    const sunMoved = updateSky(state, climate.lightning.value.w)
    weatherFX(state, time, indoors)
    railway.update(camera.position, camera)
    rockFloor.showRubble(camera.position)
    cliffs.focus(camera.position)
    showHike.update(camera.position)
    lovers.update(camera.position)
    updateTrain(camera.position, state, camera.projectionMatrix.elements[5] * Math.max(1, canvas.height / 1080))
    updateMarket(camera.position, state, reduced ? null : time)
    updateSunShop(camera.position, state)
    updateOffice(camera.position, state)
    updateGrocer(camera.position, state)
    updateShops(camera.position, state)
    updatePower?.(state)
    updatePowerHouse?.(camera.position, state, [state.helmet, ...(others ?? []).map(p => p.helmet)].filter(Boolean))
    updateStairs(camera.position, state, reduced ? 0 : time, climate.sunRay.value)
    showCooking(state.pot, others, mode === 'walk' && updateStairs.furnish.at.visible ? camera.position : null, time, state.season)
    showNotes(state)
    showPicker?.(state, picker.pose)
    if (showRoom) {
      showRoom(state, time)
      showSites(state, time, camera.position.y)
      const muzzle = state.cast && strandMuzzle(camera, strandKind(state.food))
      const shots = strandShots(state, others, camera.position, muzzle)
      showCasts(shots, time)
      showChairs(state.foldOn ? shots : [], time)
    }
    showPosters(state)
    if (state.heavy) showHeavy(state.heavy, time, mode === 'walk' ? camera.position : null, state.ladder)
    if (state.rub) showWash ??= washView(scene)
    showWash?.(mode === 'walk' && !at ? state.rub : null, camera, slot)
    showGrasp(mode === 'walk' && (heavy?.hands(state) || snowmen?.hands(state) || !heldItem(state) && sledding?.hands()), camera, slot)
    showBeacons(others, hearth?.around(), mode === 'walk' ? camera.position : null, time, reduced)
    if (finds) showLost(finds.spots, mode === 'walk' ? camera.position : null, finds.gone, time)
    if (state.deck) showTapes(state, mode === 'walk' ? camera.position : null, time)
    roadside(camera)
    if (mode === 'walk') {
      lookAhead(camera.position)
      prepareAhead(camera.position, plantRadius, forestPlants.ahead)
    }
    const changed = wild(camera), stampForage = showForage.draw(gathered, drifting), stampMushrooms = mode === 'walk' && showMushrooms.draw(gathered)
    if (mode === 'walk') showParts.draw(gathered)
    orchard.draw(gathered)
    stampWild = changed ?? stampWild
    const found = stampForage || stampMushrooms, anew = changed || shade.moved(camera.position) || found && shade.stale
    shade.update(camera.position, anew && stampStill, (anew || found) && stampFinds)
    if (mode === 'walk') showSticks(gathered)
    if (mode === 'walk') showWoodFloor.draw(reduced ? 0 : time)
    showSnakes(mode === 'walk' && !at ? snakes : null, camera.position)
    showInsects(mode === 'walk' && !at ? insects.list : [], camera)
    showDragonflies(mode === 'walk' && !at ? dragonflies : null, state.season, camera)
    showCrickets(mode === 'walk' && !at ? crickets.list : [], camera, reduced ? 0 : time)
    showBirds(mode === 'walk' && !at ? birds.list : [], animals.scraps.length ? [...birds.scraps, ...animals.scraps] : birds.scraps, camera, mode === 'walk' && !at ? birds.grain : undefined)
    showAnimals(mode === 'walk' && !at ? animals : null, camera, time)
    showGlowworms(mode === 'walk' && !at ? glowworms.list : [], camera, renderer)
    grassVisibility(camera)
    field.draw(camera, mode === 'walk' ? [state, ...others] : [])
    sedge(camera)
    reedTops(camera)
    dryGrass(camera)
    for (const show of straw) show(camera)
    youngGrass(camera)
    knollGrass?.(camera)
    if (refreshTrees(camera, renderer)) renderer.shadowMap.needsUpdate = true
    const span = r > 520 ? 1040 : r > 175 ? 480 : 205
    if (
      sunMoved ||
      Math.hypot(sun.target.position.x - x, sun.target.position.z - z) > span * 0.36 ||
      span !== sun.shadow.camera.right
    ) {
      sun.position.copy(climate.sunRay.value).multiplyScalar(1179).add(new T.Vector3(x, 0, z))
      sun.target.position.set(x, 0, z)
      Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span })
      sun.shadow.camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
    }
    trail.visible = !!at && !at.foot
    thread.visible = !!at && at.foot
    reeds(breeze.value, camera.position.x, camera.position.z)
    lilies(camera.position.x, camera.position.z)
    lake.tick(time, state)
    // The sun still sees the full shadow frustum, even on a misty day.
    limitHaze(camera, mode === 'walk' && !(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate) ? climate.air.value.x : 0)
    limitRidges(mode === 'walk' ? camera.position : null, canvas.height, camera.projectionMatrix.elements[5])
    // The mirror lacked the same.
    if (queue.news) {
      queue.news = false
      lake.refresh()
    }
    renderer.render(scene, camera)
    if (mode === 'walk') furnishAhead?.(camera.position)
    showPoints?.look(marks)
    tv.project(state, visitors)
  }
  // Painting that can wait for the pauses in a walk. Anything that is needed
  // sooner gets finished on the spot.
  async function prepare() {
    if (small) for (const strokes of unpainted()) await inSlices(strokes)
    prepareSeasons(renderer)
  }
  function addVisitor(model) {
    visitors.push(model)
    model.userData.alive = true
    scene.add(model)
    // Friends stay out of sight until their first step arrives.
    if (parallel) renderer.compile(model, camera, scene)
  }
  const hands = stepwise(function* () {
    showWave ??= waveView(camera)
    yield
    showSore ??= soreView(camera)
    yield
    showStrip ??= stripHand(camera)
    yield
    showSplash ??= splashView(scene, reduced)
    yield
    showToys ??= toyView(scene)
    yield
    showLines ??= fishView(scene, camera, reduced)
    yield
    showTreads ??= sandPrintView(scene, trodden)
    const snow = yield* showSnow.furnish()
    yield
    const snowmen = showSnowmen.furnish()
    yield
    return [snow, showAngels.furnish(), snowmen, camera, showPoints.group, showSplash.group, showToys.group, showLines.group, showTreads.group]
  })
  function resize() {
    // setPixelRatio resizes the canvas too. Change both at once.
    renderer.setDrawingBufferSize(innerWidth, innerHeight, software ? 0.55 : budget.fit(sharpest()))
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    lake.refresh()
  }
  resize()
  await gather()
  // The rooms and the visitors join it later and ask for their programs themselves.
  upTo = Infinity
  // Without parallel compilation the queue first checks the programs submitted above.
  queue ??= programQueue(renderer, camera, lightsOf(scene))
  // Without a graphics card a second picture would take longer than the programs that the first one lacks.
  if (software) queue.whole = true
  // The furniture of the rooms, the cats and the things for the pockets. Any of this would
  // stop the walk for as long as it takes, so it is made a step at a time, whenever the page
  // has nothing else to do. Whoever comes near earlier gets the rest at once. A phone has
  // less memory, so there each thing waits until it is needed, and a room until somebody is on
  // the way to it.
  const later = small ? [] : [...rooms, ...cats.models, lovers.furnish, showNewYear.furnish, showCrackers.furnish, showFireworks.furnish, showHearths.furnish, hands]
  // A mirror would draw the lake shore once more.
  const known = new Set(lake.mirrors)
  function madeLater(make) {
    let surfaces
    return { make, at: make.at, ahead: make.ahead, sent: make.sent, dry: () => Promise.all([painting?.dry(60000), make === updateMarket.furnish && stocked.catch(() => {})]), get surfaces() { return surfaces ??= surfacesOf([make()].flat(), known) } }
  }
  // Keep the same surface list if a room at the start is drawn again on approach.
  const nearby = small ? rooms.map(madeLater) : []
  const furnishAhead = small ? roomsAhead(nearby, async room => {
    // A software renderer can still fit shelves in idle time. Leave the
    // extra offscreen draws to devices with a graphics card.
    if (software) {
      await inSlices(room.ahead())
      room.sent?.()
    } else await drawLater(renderer, scene, camera, queue, () => [], [room])
    // Hands and feet find the furniture from now on too.
    seen.refresh()
  }) : null
  async function meanwhile(wait) {
    let waiting = true
    const over = () => { waiting = false }
    wait.then(over, over)
    for (const make of later) for (const _ of make.ahead()) {
      await rest()
      if (!waiting) return wait
    }
    return wait
  }
  shelter(await ground.groves(), ...stand, landKind.cover, fromAbove)
  await progress.stage('lights')
  await townImages.ready()
  await landscape.ready()
  await images.upload(renderer)
  const stocked = goods.ready().then(() => images.upload(renderer))
  stocked.catch(() => {})
  // The page has things of its own to do while the last programs compile and the last sheets
  // dry. It waits for them right before the first picture. `s` is where the visit begins.
  async function ready(s) {
    // A click can point or scoop as soon as the walk opens. The rest of
    // the pocket can wait behind the rooms, without delaying either hand.
    if (!small || s.season === 3) {
      showPoints ??= pointView(scene, camera, distance, reduced)
      if (s.season === 3) showSnow.prepareBall()
      for (const object of surfacesOf([camera, showPoints.group])) queue.add(object, () => 0)
      await rest()
    }
    // The normal aerial opening already has a first step at the foot of
    // the stairs. Prepare that ground and flat before the player presses
    // Walk, without guessing a destination for somebody browsing the map.
    const first = s.mode === 'aerial' && places.at(-1)?.mode === 'walk' ? places.at(-1) : s
    if (first.mode === 'walk') showCooking.prepare(s.season, first)
    const start = small ? s : first
    if (start !== s && parallel) {
      streetView = new T.PerspectiveCamera(74, camera.aspect, .12, camera.far)
      streetView.position.set(start.x, floor(start.x, start.z) + 1.77, start.z)
      streetView.rotation.y = start.yaw
    }
    const inSight = ({ make }) => make === showNewYear.furnish ? s.event === 'new-year' :
      roomAtStart(make, make === updateStairs.furnish ? start : s)
    const indoors = small ? nearby.filter(inSight) : later.map(madeLater)
    if (roomAtStart(updateMarket.furnish, s)) await stocked
    for (const room of indoors) {
      const near = inSight(room)
      // Without the workers the page would paint the goods in the middle of the walk.
      if (!near && painting?.open) continue
      await inTurns(room.ahead(), rest, 8)
      const { surfaces } = room
      if (near) {
        for (const object of surfaces) queue.add(object, () => 0)
        if (s.mode === 'walk') room.sent?.()
      }
    }
    if (start.mode === 'walk') await inTurns(arrival.grow(start), rest)
    // Software never submits the offscreen street or room draws. On a
    // phone the shared set still keeps street geometry out of later rooms.
    const streets = software ? null : surfacesOf([scene], known)
    await meanwhile(Promise.all([queue.begin(), painting?.dry()]))
    await inTurns(sized(scene))
    queue.finish()
    // Somebody above the town is going to set out from the last of these places.
    const eye = () => s.mode === 'walk' ? camera.position : arrival.destination ?? places.at(-1) ?? camera.position
    // The painters go on with the sheets of the rooms.
    if (small) painting?.close()
    else drawLater(renderer, scene, camera, queue, () => nearestFirst(streets, eye()), indoors, eye).then(() => {
      painting?.close()
      // Hands and feet find the furniture from now on too.
      seen.refresh()
      queue.whole = true
    })
  }
  if (small && !software) {
    keepOnCard(gl, scene)
    // After the browser has lost the card, only a fresh start brings the town back.
    canvas.addEventListener('webglcontextrestored', () => location.reload())
  } else canvas.addEventListener('webglcontextrestored', () => {
    forgetViews()
    renderer.shadowMap.needsUpdate = true
  })
  steps = cliffRock
  const seen = paving = surfaces(scene)
  // Bedrock on a grid of its own, on top of the ground.
  const bedrock = [browSite, ...lovers.sites, ...lakeRock.sites, hillRock, schoolSite].map(site => site.box)
  const rock = climbable([cliffRock, rockFloor, climbs, {
    near: (x, z) => bedrock.some(([west, north, east, south]) => x > west && x < east && z > north && z < south),
    faces(...box) {
      for (const { faces } of [churchBrow, lovers, lakeRock, { faces: bankFaces }]) faces(...box)
    },
  }], seen, barred(data))
  rock.ladders = ladders(H)
  rock.tops = drawnTops(seen, H, rock.barred)
  return {
    cats,
    picker,
    snakes,
    insects,
    dragonflies,
    glowworms,
    crickets,
    birds,
    animals,
    tv,
    monitor,
    ship,
    spray,
    forage,
    // What lies or grows about in the forest, near a place.
    litter: (x, z, r) => sticks(x, z, r).concat(mushrooms(x, z, r), lowBerries(x, z, r), parts(x, z, r), plantains(x, z, r), nettles(x, z, r), orchard.near(x, z, r)),
    woods,
    hearthSpot,
    surfaces: seen,
    sheets: groundSheets(scene),
    data,
    addVisitor,
    // Where a friend on a tree is while the wind moves it.
    swaying(p) {
      const tree = !reduced && p.grip && climbs.treeAt(p.x, p.z, .8)
      if (!tree) return p
      const by = swayed(tree, p.y + 1, breeze.value)
      return { ...p, x: p.x + by.x, z: p.z + by.z, by }
    },
    H: floor,
    terrain: H,
    nature: {
      brush, soil, frozen: streams.frozen,
      round(x, z, visit) {
        woods.each(x, z, .9, (a, b, tall, y) => visit(a, b, trunkRadius(tall), y + tall))
        posts.each(x, z, .9, (a, b, r, top) => visit(a, b, r + .19, top))
        lying.solid(x, z, visit)
        for (const top of tops) if (Math.abs(top.x - x) < 2 && Math.abs(top.z - z) < 2) visit(top.x, top.z, cairnRadius)
      },
      rests: lying.seats,
      rock,
      treeAt: climbs.treeAt,
      trunks: (x, z, reach) => climbs.trunks(x, z, reach).concat(pineStems.filter(p => Math.hypot(p[0] - x, p[1] - z) < reach).map(([x, z, foot, r]) => ({ x, z, foot, r }))),
      brook: streams.nearest,
      beneath(x, z) {
        const level = soil(x, z), found = lying.beneath(x, z, level)
        if (found) return found
        const bare = streams.floor(x, z, works.level(x, z))
        // Bedrock and loose blocks that stand out of the soil.
        if (level > bare + .05 && Math.abs(rockFloor(x, z, cragLevel(x, z, bare)) - level) < .02) return 'stone'
        const stream = streams.nearest(x, z)
        if (stream && stream.dist < stream.width && level < stream.level - .04) return 'brook'
      },
    },
    handrails: works.handrails,
    roof,
    roads,
    software,
    // A drink in someone's hand has not come to rest yet.
    // The mirror is kept while only the ripples move. A friend moving in the
    // water needs a new one.
    reflect: () => lake.refresh(),
    // Birds on the water: again, but only where the water is in sight.
    // Snow that a sled has thrown up is still in the air.
    get powdery() { return !!showSled?.lively || rush > 0 && rush < .999 },
    ripple(time) {
      if (software || time - rippled < (small ? 130 : 70)) return
      rippled = time
      lake.relight()
    },
    splash: event => (showSplash ??= splashView(scene, reduced)).add(event),
    get splashing() { return !!showSplash?.moving(drawnAt) },
    // A rope is still falling down a cliff.
    get unrolling() { return !!unrolling },
    get sloshing() { return flow.lively },
    resize,
    expectWalk(x, z) {
      const before = arrival.destination
      arrival.expect(x, z)
      // A map pick can put the walker straight at a door. Prepare only
      // the nearest room already within sight, never a whole street.
      if (arrival.destination && arrival.destination !== before) furnishAhead?.(arrival.destination, 48)
    },
    ready,
    render,
    // What the first picture had to do without is there now. Returns true if there was anything, so it has to be drawn again.
    async complete() {
      // The aerial picture misses large street-level buffers. Submit the
      // first walking view while its missing programs can still join the
      // loading queue. Use just one pixel and leave the aerial view intact.
      if (streetView) {
        distance.prepare(streetView)
        streetView = null
      }
      if (!await meanwhile(queue.complete())) return false
      lake.refresh()
      return true
    },
    // Drawing without a graphics card finishes each picture before the next anyway.
    shown: () => software ? null : meanwhile(drawn(gl)),
    // Whether something has come that the last picture lacked.
    get movingWindows() { return movingWindows },
    get news() { return queue.news },
    // From now on no picture lacks anything, even if the page has to wait for it.
    whole() { queue.whole = true },
    point,
    project,
    groundAt,
    sight,
    renderer,
    season,
    prepareSeasons: () => prepareSeasons(renderer),
    prepare,
  }
}
