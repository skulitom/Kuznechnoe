import { walkingTerrain } from './terrainPlan.js'
import { freightSoundOnly, freightTraffic } from './freight.js'
import { sceneOutput } from './sceneOutput.js'
import { slimText } from './shaderText.js'
import { fireworkView } from './fireworkView.js'
import { newYear } from './newYear.js'
import { lightningView } from './lightning.js'
import { thingView } from './thingView.js'
import { glassSamples, glassView, lyingBottle } from './glassView.js'
import { toyView } from './toyView.js'
import { fishView } from './fishView.js'
import { rodId } from './fishPlan.js'
import { isSled } from './sledPlan.js'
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
import { drawnGround, groundSheets, impactGround, surfaces } from './surfaces.js'
import { updateYardGate } from './yardGateView.js'
import { partySize } from './partyPlayers.js'
import { televisions } from './television.js'
import { monitorGlass } from './computer.js'
import { heldHelmet } from './powerHousePlan.js'
import { atmosphere, beamMode, lightScene, mistOver, outdoorMaterials, prepareLamps, skyUpdates } from './atmosphere.js'
import { compileShadows } from './shadowPrograms.js'
import { shadowSheet } from './windowShadows.js'
import { chimneySmoke } from './chimneySmoke.js'
import { neighbourhood } from './neighbourhood.js'
import { residents } from './residents.js'
import { shopperViews } from './shopperView.js'
import { yardNeighbours } from './yardNeighbours.js'
import { eaves } from './eaves.js'
import { layMist } from './groundMist.js'
import { precipitation } from './precipitation.js'
import { indoors as inRoom } from './ambience.js'
import { trackTexture } from './lakeWinter.js'
import { snowCatch, snowField } from './snowDepth.js'
import { showSnowBanks } from './snowBanks.js'
import { snowDrifts } from './snowDrifts.js'
import { iceSample } from './iceView.js'
import { snowView } from './snowView.js'
import { sandPrintView } from './sandPrints.js'
import { sandcastleView } from './sandcastleView.js'
import { angelView } from './angelView.js'
import { stepAhead, walkGround } from './stepAhead.js'
import { places as landmarks } from './places.js'
import { snowmanView } from './snowmanView.js'
import { treeShade } from './treeShade.js'
import { pondBlocks } from './pondPlan.js'
import { lilyShare } from './lakeBed.js'
import { pondSedge } from './pondSedge.js'
import { pavedYards } from './litterPlan.js'
import { openShops } from './openShops.js'
import { eastWood } from './eastWood.js'
import { fillBlocks, woodlandRoad } from './eastRidge.js'
import { pathDistance, sandDistance, trailX } from './ridgeClearings.js'
import { hollowBlocks } from './hollowPlan.js'
import { lakeWood } from './lakeWoods.js'
import { hikeBlocks, hikeBoards, hikeFloor } from './hikePlan.js'
import { hike } from './hike.js'
import { covers, patch } from './patches.js'
import { plantQuarryWood } from './quarryWood.js'
import { bankBlocks } from './southRoadPlan.js'
import { forkMouth, townBlocks } from './novostroyekRoadPlan.js'
import { cornerBlocks } from './stationRoadsPlan.js'
import { bogForest, tussocks } from './bogForest.js'
import { onBendPaving } from './railBendPlan.js'
import { oldGroves, yardStraw } from './oldTrees.js'
import { waterField, waterLevels } from './swimming.js'
import { findPond } from './forestPondPlan.js'
import { waterLilies } from './waterLilies.js'
import * as mat from './railMat.js'
import { railReeds, reedPlots, wetWood } from './railReedPlan.js'
import { creekStones, creekWood, groveBox } from './creekWood.js'
import { homeWood } from './homeWood.js'
import { reedCanopy } from './railReeds.js'
import { marshPlants } from './marshPlants.js'
import { banks } from './streams.js'
import { groundCrew, groundWorker } from './groundCrew.js'
import { shoreGrowth } from './shorePlants.js'
import { sow, strewStones, waterline, waterside } from './waterside.js'
import { clearing, cutGrass, keepDry } from './cutGrass.js'
import { roadsideGrass, vergeTaken } from './roadsideGrass.js'
import { noRoom, openGround } from './treeRoom.js'
import { graniteField } from './granite.js'
import { outcropStones } from './outcropStones.js'
import { cullCells, hazeCells } from './cellMeshes.js'
import { exteriorScenery, ridgeCulling } from './ridgeCulling.js'
import { drawStretches } from './stretches.js'
import { breathe, inSlices, inTurns, stepwise } from './frameBudget.js'
import { keepOnCard } from './onCard.js'
import { ruinsLocal, ruinsZone, trackMargin, trail as ruinsTrail, wallDistance } from './forestPlan.js'
import { camps, clearOfCamps } from './firePlan.js'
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
import { lyingPack } from './litterModel.js'
import { emptySpots, partField, partSpots } from './partField.js'
import { plantingHeight, woodPlants } from './woodPlants.js'
import { boulderPlants, knollField } from './knollPlants.js'
import { birdCherries } from './birdCherry.js'
import { fieldPlan, planted } from './fieldPlan.js'
import { greenness } from './greenness.js'
import { edgePlants } from './edgePlants.js'
import { nettleBeds, plantainSpots } from './weedPlan.js'
import { grassTrail } from './grassTrail.js'
import { fieldView } from './fieldView.js'
import { woodFloor, trunkRadius } from './woodFloorPlan.js'
import { woodFloorView } from './woodFloorModel.js'
import { berrySpots, smallPlaces } from './berryPlan.js'
import { campLogs, hearthView } from './hearthView.js'
import { cairns } from './cairns.js'
import { cairnRadius, tops } from './summitPlan.js'
import { thickets } from './thickets.js'
import { worldRenderer, worldLights, frameSizing } from './worldRenderer.js'
import { openingView, softwareFrames } from './drawTiming.js'
import { worldCamera, screenQueries } from './worldCamera.js'
import { activityViews } from './activityViews.js'
import { groundLife } from './groundLife.js'
import { standingPools } from './standingPools.js'
import { animalShapesAhead } from './animalView.js'
import { wildlifeScene } from './wildlifeScene.js'
import { betweenHouses } from './flowerHeads.js'
import { underRoof } from './birdPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onExercisePad, onRink } from './centralPlan.js'
import { onStadium } from './stadiumPlan.js'
import { atShop } from './shopPlan.js'
import { onShkolnayaFloor } from './shkolnayaPlan.js'
import { plantAtlas } from './plantAtlas.js'
import { stationFloor } from './stationPlan.js'
import { crossingFloor } from './levelCrossing.js'
import { hillRock } from './lookout.js'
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
import { landFiles, worldPictures } from './worldAssets.js'
import { roomLamps } from './roomLamps.js'
import { changePrograms, drawBehind, drawFirstRoom, drawLater, drawn, firstDraws, flatAtStart, largeFacades, lightsOf, meanwhile, measureStreet, nearestFirst, paintRoom, prepareFacades, queueRoomAtStart, roomAtStart, roomUploads, roomsAhead, sendBuffers, sized, stockAtStart, surfacesOf, waitForOpening } from './warmUp.js'
import { firstView, programQueue, visiblePrograms } from './programQueue.js'
import { unpainted } from './latePaint.js'
import { sightline } from './sightline.js'
import { pointView } from './pointView.js'
import { splashView } from './splashView.js'
import * as T from 'three'
import { cameraWave, waveView } from './wave.js'
import { wristView } from './wristView.js'
import { gestureView, roomForBite } from './gestureView.js'
import { climbView } from './climbView.js'
import { soreView } from './soreView.js'
import { stripHand } from './stripHand.js'
import { sleeveSample } from './handWool.js'
import { soreness } from './remedy.js'
import { gripView } from './gripView.js'
import { gritTexture } from './grit.js'
import { barkTexture, branchAtlas } from './branchAtlas.js'
import { neighbourhoodCats } from './cats.js'
import { leaveCarton } from './catCarton.js'
import { catPlaces } from './catPlaces.js'
import { solidHouses } from './solidHouses.js'
import { skipEmpty } from './stillScene.js'
import { orderDrawing } from './drawOrder.js'
import { alreadyDrawn, drawAgain } from './sameAgain.js'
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
import { outcrop } from './outcrop.js'
import { sky, turf, plantForest, water, verges } from './landscape.js'
import { closer, swayed } from './climbTrees.js'
import { town, paintWith } from './model.js'
import { paintShop, stagePaint } from './paintShop.js'

slimText(T.ShaderChunk)

// `misty` says whether the visit begins with mist on the ground. `places` are where it begins and where
// it is likely to go on, as far as that is known.
export async function createWorld(canvas, townData, progress, misty = false, places = [], calm = false, resolution = 1) {
  // Give a live lobby more opportunities to process input and messages
  // between batches. A loading screen can use the usual larger batches.
  const batch = progress.interactive ? 12 : undefined
  const display = worldRenderer(canvas, resolution)
  const { renderer, gl, scene, camera, drawNear, small, software, coarse } = display
  const { geography, statue, woodland, july } = landFiles(townData, progress.fetching)
  const images = worldPictures({ software, coarse, memory: navigator.deviceMemory, fetching: progress.fetching })
  const { assets, grass, coast, cover } = images
  foodPhotos(assets)
  // The offline editions are a single file, without a second one for the workers.
  // While the page builds the town, a roomy software desktop can spare
  // a core each for terrain and paint. Terrain work ends before play.
  const alone = software || !!window.bundledAssets
  const warmDesktop = software && !coarse
  // Keep one set of outdoor programs on desktop. Switching to a
  // summer night otherwise links hundreds of variants during the
  // walk, then changes the sampler format when the survey arrives.
  // On touch screens still defer the survey for a clear start.
  const warmMist = !coarse || misty
  const warmFlat = software && navigator.deviceMemory >= 8
  const roomy = warmFlat && !coarse
  const spareCores = roomy && navigator.hardwareConcurrency >= 4 && !window.bundledAssets
  const painting = spareCores ? paintShop(undefined, 1) : alone ? null : paintShop()
  const nextSheet = spareCores && painting.open ? stagePaint(renderer, painting) : null
  const digger = !alone || spareCores ? groundWorker() : null
  paintWith(painting)
  const [data, elevation, beyond] = await geography
  await progress.stage('terrain')
  const raw = new Int16Array(elevation)
  const season = { value: new T.Vector3(), ferns: [], banks: [] }
  const { sun, ambient, updateShadows } = worldLights(display)
  const overcast = { value: 0 }
  const climate = atmosphere(shadowSheet, calm)
  const dome = sky(scene, overcast, season, climate)
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile')
  // A browser that makes programs only one after another gets the mist at once. Later on
  // the walk would stop for each of them.
  const materials = outdoorMaterials(climate, warmMist || !parallel)
  const output = sceneOutput(renderer, materials.prepare, materials.variant)
  const shopLamps = roomLamps(climate.flashlight, output.prepare)
  function dress(object) {
    if (object !== dome) materials.outside(object.material)
    for (const material of [object.material].flat()) output.prepare(material)
    shopLamps.added(object)
  }

  // The programs need the texture handles, but no pixels or vertices yet.
  // Send them before grading the survey so the driver can work during that pass.
  assets.bog = new T.DataTexture()
  const tracks = trackTexture(painting)
  assets.grits = gritTexture(painting, small || software ? 512 : 1024)
  const shade = treeShade()
  const { samples, lay, shelter } = turf(scene, raw, grass, season, assets, cover, tracks, shade, software)
  let queue = parallel ? programQueue(renderer, camera, lightsOf(scene)) : null
  const link = parallel ? null : visiblePrograms(renderer, camera, scene, dress)
  if (parallel) {
    for (const tile of samples) {
      dress(tile)
      queue.add(tile, () => 0)
    }
    queue.ask(batch ?? Infinity)
  } else await inTurns(link(samples), breathe, batch)
  await breathe()

  const { H, bog, paved, roads, streams, landKind, nearHouse } = walkingTerrain(raw, data)
  assets.bog.image = { data: bog.mask, width: bog.size, height: bog.size }
  assets.bog.magFilter = T.LinearFilter
  assets.bog.minFilter = T.LinearMipmapLinearFilter
  assets.bog.generateMipmaps = true
  assets.bog.needsUpdate = true
  const easternTracks = roadIndex(data.roads.filter(([line]) => woodlandRoad(line)))
  // The paving at the staircases came later. What is sown before it keeps its place and gets trimmed.
  const doorways = [...pavedYards(data), forkMouth], trodden = roadIndex([...paved, ...doorways])
  const ground = groundCrew({ ...data, doorways, trails: streams.trails }, paved, raw, () => streams, digger && (() => digger))
  woodland.then(ground.survey, () => {})
  await breathe()
  barkTexture(painting)
  branchAtlas(painting)
  // In each pause from here on, send the graphics card one picture that is ready.
  // Ask for some of the programs too, once they are known. The graphics card takes one
  // thing after another, and the page stands still while too much is waiting there.
  let upTo = 0, walls
  const inView = firstView(places, innerWidth / innerHeight), shadowed = new Set()
  function rest() {
    // What has been built since the last pause. All of it is looked through again now and then.
    if (queue) {
      for (; upTo < scene.children.length; upTo++) scene.children[upTo].traverse(list)
      queue.ask(batch)
    }
    if (!small) for (const sheet of painting?.collect() ?? []) renderer.initTexture(sheet)
    nextSheet?.()
    if (walls?.next().done) walls = null
    images.uploadOne(renderer)
    return breathe()
  }
  await rest()
  farHills(scene, raw, beyond, season)
  await rest()
  const levels = waterLevels(data.lakes)
  const lake = water(scene, levels, coast, season, small, streams, overcast, tracks, climate.flashlight, camera, climate.fires, climate.mist)
  function list(object) {
    if (!object.material) return
    dress(object)
    queue.add(object, inView)
  }
  await images.forTown(painting)
  assets.stonemason = statue
  await progress.stage('town')
  await painting?.ready()
  const works = approaches(data, H),
    plants = routePlants(data, streams.pondGround, roads)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  await rest()
  const banked = await ground.banks()
  const { level: ridges, faces: bankFaces, ship } = ridgeDetails(scene, H, season, assets, plants, roads, reduced, overcast, banked)
  const { railway, hinges, walks, footing, lamps, trail, thread, wind, updateBeach, dandelions, berries, needles, apples, updateTrain, updateMarket, updateSunShop, updateOffice, updateGrocer, updateShops, updatePower, updatePowerHouse, updateStairs, rooms, stairHeight, rocks, pondRocks, stuckCar, roof, flues, onPad, yards } = await town(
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
    reduced,
    software,
  )
  await rest()
  if (!small) prepareFacades(renderer, scene)
  else if (roomy && !nextSheet) walls = largeFacades(renderer, scene)
  await rest()
  // Most programs are known by now. Let them compile during the planting.
  async function gather(includeHidden = false) {
    if (link) await inTurns(link([scene], includeHidden), rest, 16)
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
  await images.forForest(alone)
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
  birdCherries(plants.shrubs, (x, z) => (landKind(x, z) === 1 || landKind(x, z) === 2) && nearHouse(x, z) > 25 && !exposed(x, z), streams.treeGround)
  // More of the short grass comes up in the openings of the woods, once the trees are planted.
  const cleared = clearing(walks, streams.inPond, onPad, H, streams.pondGround), sown = { ...plants }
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
  ), rest, batch)
  if (parallel) askViews(renderer)
  // Filed now, so that the first touch of a tree does not hold up a frame.
  climbs.treeAt(0, 0)
  await rest()
  const measured = await july, fromAbove = measured ? new Uint8Array(measured) : undefined, verdure = fromAbove && greenness(fromAbove)
  ground.planted(...stand, landKind.cover, fromAbove)
  await gather()
  await rest()
  const cut = await ground.grass(() => cutGrass(sown, roadsideGrass(data.roads, streams.pondGround, roads), cleared)), short = cut.meadow.length
  cleared.trim(plants.meadow, 4, 'meadow')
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
  }, key => forestPlants.get(key))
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
  const plantSoil = plantingHeight(soil)
  // The road index doesn't include shortcuts laid by the neighbourhoods.
  // Keep later drifts of woodland plants off those treads as well.
  const openWood = (x, z, r, rock) => !trodden.blocked(x, z, null, r + .35) && !walks.onTread(x, z, r + .12) &&
    !onBackyard(x, z, r) && !onShkolnayaFloor(x, z, r) && trackMargin(x, z) > r + .3 && !railLines.blocked(x, z, null, r + 2) && !streams.inside(x, z, r + .1) &&
    !lakeAt(x, z) && !exposed(x, z, rock) && Math.abs(plantSoil(x, z) - H(x, z)) < .3 && !brush(x, z) && clearOfCamps(x, z, 6) && offPads(x, z, r) &&
    houses(x - 12, z, x + 12, z) && houses(x, z - 12, x, z + 12)
  const onStones = boulderPlants(strewn, H, (x, z) => rockFloor(x, z, H(x, z)), 16, (x, z, r) => openWood(x, z, r, false)), shoreGreen = shoreGrowth(growth.shore, rockFloor)
  await rest()
  forestPlants = woodPlants(patches, everyTree, plantSoil, (x, z, r) => openWood(x, z, r, false) && !lying.covers(x, z, .15), (x, z) => {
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
  // The clearance check needs the soil level too. Keep it for the plant.
  function weedBed(x, z, gap) {
    if (trodden.blocked(x, z, null, gap) || walks.onTread(x, z, gap) || roofed(x, z)) return
    const ground = soil(x, z)
    if (lying.level(x, z, ground) - H(x, z) < .03 && !railLines.blocked(x, z, null, .4) &&
        !streams.inside(x, z, .1) && !streams.inPond(x, z) && !lakeAt(x, z) && !exposed(x, z) &&
        !onBendPaving(x, z, .2) && ![4, 5, 11].includes(landKind(x, z))) return ground
  }
  const weedy = (x, z, gap) => weedBed(x, z, gap) !== undefined
  // Wild grass and flowers on open ground, away from all that is planted by hand, and the belts along roads and rails.
  await rest()
  fieldGround = fieldPlan({
    kind: landKind, house: nearHouse, taken: planted([plants.meadow, plants.grass]), woods: everyTree, soil,
    clear: (x, z, r) => openWood(x, z, r) && !lying.covers(x, z, r), grit: (x, z) => trodden.blocked(x, z, null, 2.5), seen: verdure,
    edge: edgePlants({
      roads: data.roads, rails: data.rails, soil, footing, house: nearHouse, woods: everyTree, kind: landKind, bushy: brush,
      bed(x, z, r) {
        const ground = weedBed(x, z, r)
        if (ground !== undefined && trackMargin(x, z) > r && !vergeTaken(x, z, roads) && !lying.covers(x, z, r) &&
            !brush(x, z) && Math.abs(ground - H(x, z)) < .3) return ground
      },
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
  const exterior = exteriorScenery(scene)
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
  const parts = partField(H, (x, y, z) => paving && drawnGround(paving, x, y, z), [...partSpots(), ...emptySpots(data)])
  const showParts = mushroomView(scene, camera, shade.centre, parts, season, small, { geometry: id => isPart(id) ? partGeometry(id) : lyingPack(id) ?? lyingBottle(id), first: partIds[0], name: 'parts ', most: 12, lean: .05 })
  const orchard = appleView(scene, camera, apples, season, small)
  const groundEffects = groundLife(scene, { season, floor, climbs, roofed, reduced, camera, breeze, roads, terrain: H })
  const puddles = standingPools(season)
  // Survey the ground below trunks and loose things. Water, decking and
  // cleared approaches keep their own surfaces, including the lake ice.
  const snowDepth = snowField(streams.treeGround, snowCatch({
    trodden, walks, landKind,
    clear: (x, z) => roofed(x, z) || onPad(x, z) || onShkolnayaFloor(x, z, .5) || onBendPaving(x, z, .5) ||
      onRink(x, z) || onExercisePad(x, z) || onStadium(x, z, .4) || onBackyard(x, z, .4) || atShop(x, z) ||
      hikeBoards(x, z) || trackMargin(x, z) < .5 || railLines.blocked(x, z, null, 1.1) ||
      streams.inside(x, z, .8) || streams.inPond(x, z) || lakeAt(x, z) || lakeAt.shore(x, z)?.away < 1,
  }))
  const { wildlife, showWildlife, prepareWildlife } = await wildlifeScene({
    scene, camera, renderer, prepare: materials.prepare, reduced, rest, breeze,
    data, houses, roof, puddles, rafts, brush, lowPlants, patches, atlas, plants, forage,
    land: {
      floor, snowDepth, lakeAt, streams, roofed, exposed, trodden, railLines,
      landKind, nearHouse, fieldGround, everyTree, woods, stems,
    },
  })
  let rippled = 0
  const cats = neighbourhoodCats(scene, H, trodden)
  leaveCarton(scene, H)
  cats.explore({ places: catPlaces({ ground: H, roof, sunny(x, z) {
    const ray = climate.sunRay.value
    return ray.y > 0 && !roofed(x, z) && !trodden.blocked(x, z, null, .4) &&
      woods.trunk(x, z, 3) > 2.4 && houses(x, z, x + ray.x * 10 / ray.y, z + ray.z * 10 / ray.y)
  } }) })
  const spray = sprayView(scene, camera, H, partySize - 1)
  drawUrns(scene, H)
  const showActivities = activityViews({ scene, camera, reduced, calm, prepare: materials.prepare, floor, picker, stuckCar, climate, snowDepth })
  cats.explore({ snowDepth })
  const showDrifts = snowDrifts(scene, snowDepth, assets.grits, shade)
  const showSnow = snowView(scene, camera, trodden, reduced, snowDepth)
  let showTreads
  const showSnowmen = snowmanView(scene, { reduced })
  const showCastles = sandcastleView(scene, H, reduced)
  const showAngels = angelView(scene, { reduced, snowDepth, ready: model => addVisitor(model) })
  const showFireworks = fireworkView(scene, reduced)
  const showNewYear = newYear(scene, H, reduced)
  // The first winter can arrive while the previous season is still
  // drawing. Start these two jobs in idle slices on opening the menu.
  let preparingWinter
  function* beforeWinter() {
    if (updateBeach) yield* updateBeach.prepareIce()
    yield* showNewYear.snowyNeedles()
  }
  const showGlass = glassView(scene, reduced, (x, y, z) => impactGround(paving, x, y, z))
  const showThings = thingView(scene, reduced, snowDepth, climate.flashlight), showCooking = cookView(scene, reduced)
  const showCrackers = crackerView(scene, reduced), showConfetti = popperView(scene, reduced), showStones = looseRockView(scene)
  campLogs(scene, floor, season)
  cairns(scene, floor, season, assets)
  const showHearths = hearthView(scene, climate, floor, season, { reduced, small, software })
  const showSmoke = chimneySmoke(scene, flues, reduced || calm, roof.vents)
  const neighbours = neighbourhood(scene, H, reduced || calm, addVisitor)
  const nextDoor = yardNeighbours(scene, H, reduced || calm)
  const locals = residents(scene, floor, reduced || calm, root => {
    root.traverse(o => { if (o.material) materials.prepare(o.material) })
  }, houses, (x, y, z) => paving && drawnGround(paving, x, y, z), cats,
  (s, dt, ctx) => nextDoor(s, dt, ctx.ambience, wildlife.birds, ctx))
  materials.finish(scene, dome, lamps, cats.materials)
  const quietRail = reduced || calm
  const freight = quietRail && !story() ? freightSoundOnly(railway)
    : freightTraffic(scene, railway, materials.prepare, climate, quietRail)
  const weatherFX = precipitation(scene, camera, H, small, inRoom)
  const drips = eaves(scene, floor, roof, reduced || calm)
  const showLightning = lightningView(scene, climate.lightning)
  await gather()
  await rest()
  cullCells(scene, { software })
  const limitHaze = hazeCells(scene)
  output.attach(scene, object => {
    skipEmpty(object)
    shopLamps.added(object)
    if (parallel) queue.arrived(object)
  })
  orderDrawing(renderer)
  drawAgain(renderer)
  await rest()
  const limitRidges = ridgeCulling(scene, renderer, sun, streams.ridgeGrid(raw), solidHouses(data.buildings, H), exterior)
  drawNear(renderer, limitRidges.land)
  drawStretches(renderer, scene, limitRidges.land, software, lake.target, {
    haze: eye => eye === camera ? climate.air.value.x : 0,
    get slow() { return sizing.slow },
    outdoors: materials.outdoors,
  })
  // A new material can arrive long after the last street upload.
  // Keep checking first draws while the player explores.
  queue?.guard(scene)
  const updateSky = skyUpdates(lake, renderer.shadowMap)
  const gatherMist = mistOver(climate, async () => {
    const ground = layMist({ height: H, kind: landKind, house: nearHouse, water: lakeAt, brook: (x, z) => streams.inside(x, z, 9) })
    if (warmMist) return inTurns(ground, rest, 8)
    const land = inSlices(ground)
    const change = materials.mistPrograms()
    if (change) await changePrograms(renderer, scene, camera, change)
    return land
  })
  // A small signed distance tolerance keeps a ground-level camera off the lake bed.
  const eye = (x, z) => rockFloor(x, z, crags.level(x, z, H(x, z))) + 2.12
  const lens = worldCamera(camera, { H, floor, eye, treeAt: climbs.treeAt, cats, reduced })
  const tv = televisions(scene, camera), monitor = monitorGlass(scene), visitors = []
  const figure = slot => visitors.find(({ userData }) => userData.slot === slot && userData.fists)
  let showWrist, showWave, showSore, showStrip, showPoints, showSplash, showToys, showLines, showSled, showGrip, showClimb, showRopes, showTaut, unrolling, stampWild, burned, drawnAt = 0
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
  let streetView, firstTurn = false, firstRoom = false, openingAt, openingFrames
  const { point, project, groundAt, sight } = screenQueries(camera, H, distance)
  // The antialiased desktop canvas can wait for several outstanding
  // pictures when resized. Let the driver finish them outside the
  // slider handler while the game keeps accepting input.
  const sizing = frameSizing(display, lake, small ? undefined : () => drawn(gl, 5000))
  const { beginFrame, resize, pixels } = sizing
  const frames = software ? softwareFrames() : null
  let stationary = null
  const solidPanel = mesh => mesh?.visible && mesh.material.visible && mesh.layers.test(camera.layers) &&
    (software || alreadyDrawn(renderer, mesh))
  const gesture = software && gestureView(renderer, scene, camera, ambient, sun)
  let movingWindows = false, movingStreet = false
  // The panorama comparison supplies only the camera state and time.
  function render(state, time, features = {}) {
    const {
      player, walkSurface = floor, slot, others = [], things, shells, crackers, poppers,
      gathered, drifting, hearth, snow, snowmen, angels, sledding, treads,
      points, toys, ropes, belaying, loose,
    } = features
    const profile = window.walkProfiler ?? features.diagnostics?.recording
    profile?.preparing?.(renderer)
    beginFrame(state, (frames ?? stationary)?.overloaded)
    output.updateSight(state)
    const { x, z, mode } = state
    wind(time)
    breeze.value = reduced ? 0 : time
    flow.time = time
    flow.still = reduced
    flow.lively = false
    updateBeach?.()
    dandelions.visible = !season.value.y && !season.value.z
    berries.visible = !season.value.x
    showSnowBanks(season)
    // Every fragment of a fern would be discarded under the snow.
    for (const bed of season.ferns) bed.visible = season.value.z <= .5
    // Larches turn gold and then drop their needles.
    needles.visible = !season.value.z
    needles.material.color.setRGB(1 + 2.2 * season.value.y, 1 + .35 * season.value.y, 1 - .55 * season.value.y)
    const at = state.target
    lens.place(state, time, features)
    showDrifts(state, camera.position, snow, visitors)
    // On the sled the rope is in both hands, and those belong to the body.
    const wall = mode === 'walk' && !at ? state.climb : null, edge = mode === 'walk' && !at ? state.press : null
    const wrist = mode === 'walk' && !at ? features.wrist : null
    if (wrist) showWrist ??= wristView(camera)
    showWrist?.(wrist, slot, state)
    const wave = cameraWave(state, reduced)
    showSnow(state, snow, !wrist && !state.seat?.cycle && !wave && !state.binoculars && !wall && !edge && !cats.petting && !(state.ride && isSled(state.food)), slot, showPoints?.sleeve)
    if (sledding?.sleds.length || sledding?.tracks.pieces.length || showSled?.lively || state.ride) showSled ??= sledView(scene, roads, { reduced, ready: addVisitor })
    showSled?.(state, sledding, slot, figure, walkSurface, time)
    if (treads?.prints.length || treads?.paws.prints.length) showTreads ??= sandPrintView(scene, trodden)
    if (treads) showTreads?.(treads, climate.sunRay.value, Math.min(1, sun.intensity / 2.7))
    showAngels(state, angels, player, slot, time)
    if (ropes?.hung.length) showRopes ??= ropeView(scene)
    const strung = belaying?.strung() ?? []
    unrolling = showRopes?.(ropes.hung, camera.position, time, strung.filter(rope => rope.climber).map(rope => rope.id))
    if (strung.length) showTaut ??= tautView(scene, rock.faces)
    showTaut?.(strung, p => p.me ? p : figure(p.slot)?.position ?? p, belaying.hands)
    if (snowmen) showSnowmen(state, snowmen, mode === 'walk' ? player.snowTop : player.snowGround, mode === 'walk' ? camera.position : null, time, climate.sunRay.value, Math.min(1, sun.intensity / 2.7))
    spray.draw(mode === 'walk' ? state : {}, others, time, reduced)
    showFireworks(shells, state.planted, others)
    showCrackers(crackers, state)
    showConfetti(poppers)
    showStones(loose?.stones)
    if (wave) showWave ??= waveView(camera, reduced)
    showWave?.(wave, state)
    const nursed = mode === 'walk' && !wrist && !at && !cats.petting && !state.binoculars && !state.seat?.cycle && soreness(state) > 1 && state
    if (nursed) showSore ??= soreView(camera)
    showSore?.(nursed || null, slot, reduced)
    const paper = mode === 'walk' && !at && !cats.petting && !state.binoculars && !state.wave ? state.tear : null
    if (paper) showStrip ??= stripHand(camera)
    showStrip?.(paper, slot, reduced, state)
    const hang = mode === 'walk' && !at ? state.hang : null
    if (hang) showGrip ??= gripView(scene, camera)
    showGrip?.(hang, slot, state)
    const helping = mode === 'walk' && !at && !cats.petting ? state.help : null, guard = mode === 'walk' && !at && !cats.petting ? state.guard : null
    if (wall || edge || helping || guard) showClimb ??= climbView(scene)
    showClimb?.(wall, edge, camera, slot, helping, wall && lens.tree ? (x, y, z) => {
      const by = swayed(lens.tree, y, time), to = closer(lens.tree, x, y, z)
      return { x: by.x + to.x, z: by.z + to.z }
    } : null, guard, state)
    const marks = points?.marks ?? []
    const pointing = mode === 'walk' && !wrist && !showSnow.occupied() && !wall && !edge && !hang && !helping && !guard &&
      !cats.petting && !paper && !nursed && !state.seat?.cycle ? points?.hand : null
    if (marks.length || pointing) showPoints ??= pointView(scene, camera, distance, reduced)
    showPoints?.draw(marks, slot, innerHeight, pointing, time, state)
    // Use physical pixels and the final lens, including binoculars and seated views.
    climate.flashlight.value.set(
      pixels.width / 2, pixels.height / 2, 2 / (pixels.height * camera.projectionMatrix.elements[5]),
      beamMode(state, reduced || calm),
    )
    showThings(things, mode === 'walk' ? camera.position : null, time, state.season === 3)
    showGlass(things, mode === 'walk' ? camera.position : null)
    const indoors = lightScene(climate, scene, sun, ambient, overcast, state, camera, H, reduced ? 0 : time)
    const driftingSmoke = showSmoke(camera, state, time)
    const building = showCastles(features.castles, state.season, camera.position, player?.snowTop, time)
    const movingYards = neighbours(state, time, features.cycling, slot)
    const draining = drips(state, time)
    // A software renderer usually rests while the walker stands still.
    if (software) {
      movingStreet = !indoors && (driftingSmoke || movingYards || building || draining)
      movingWindows = !indoors && !movingStreet && climate.windowTime.value >= 0 && nearHouse(x, z) < 40
    }
    gatherMist(state, camera, indoors, time, reduced)
    shopLamps.update(state)
    showHearths(mode === 'walk' || !at ? hearth?.fires : null, camera, time, Math.min(.1, Math.max(0, time - (burned ?? time))), pixels.height, state.weather === 'thunderstorm' ? 1.6 : 1)
    burned = time
    showLightning(state.weather === 'thunderstorm' ? state.lightning : null)
    showNewYear(state, time)
    drawnAt = time
    showSplash?.draw(time, climate.daylight.value, pixels.height * camera.projectionMatrix.elements[5] / 2)
    if (toys?.bubbles.length || toys?.drops.length) showToys ??= toyView(scene)
    if (toys) showToys?.draw(toys, climate.daylight.value, pixels.height * camera.projectionMatrix.elements[5] / 2)
    const casts = mode === 'walk' && !wrist && !at && state.food === rodId && !state.wave && !state.binoculars && !cats.petting && !(state.fling < Infinity)
    const heldRod = casts && showSnow.tackle()
    if (heldRod || others?.some(p => p.line)) showLines ??= fishView(scene, camera, reduced)
    showLines?.draw(heldRod ? { line: { ...state.line }, ...heldRod } : null, visitors.flatMap(({ visible, userData: { slot, tackle } }) => {
      const p = visible && tackle && others?.find(o => o.slot === slot)
      return p?.line ? [{ slot, line: p.line, x: p.floatX, z: p.floatZ, id: p.fish, ...tackle }] : []
    }), time, climate.daylight.value, lakeAt, state.season === 3)
    const sunMoved = updateSky(state, climate.lightning.value.w)
    weatherFX(state, time, indoors)
    railway.update(camera.position, camera)
    freight?.draw(camera)
    rockFloor.showRubble(camera.position)
    cliffs.focus(camera.position)
    showHike.update(camera.position)
    lovers.update(camera.position)
    updateYardGate(scene, state)
    updateTrain(camera.position, state, camera.projectionMatrix.elements[5] * Math.max(1, pixels.height / 1080))
    const salesFloor = updateMarket(camera.position, state, reduced ? null : time)
    updateSunShop(camera.position, state)
    updateOffice(camera.position, state)
    updateGrocer(camera.position, state)
    updateShops(camera.position, state)
    updatePower?.(state)
    updatePowerHouse?.(camera.position, state, [heldHelmet(state), ...(others ?? []).map(heldHelmet), ...state.looseHelmets ?? []].filter(Boolean))
    updateStairs(camera.position, state, reduced ? 0 : time, climate.sunRay.value,
      software && mode === 'walk' && !at && camera.fov >= 50)
    showCooking(state.pot, others, mode === 'walk' && updateStairs.furnish.at.visible ? camera.position : null, time, state.season)
    showActivities(state, time, features)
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
    showWildlife(mode === 'walk' && !at, state.season, time)
    grassVisibility(camera)
    field.draw(camera, mode === 'walk' ? [!player?.onRoof && !player?.climbing && state, ...others] : [])
    sedge(camera)
    reedTops(camera)
    dryGrass(camera)
    for (const show of straw) show(camera)
    youngGrass(camera)
    knollGrass?.(camera)
    if (refreshTrees(camera, renderer, firstRoom)) renderer.shadowMap.needsUpdate = true
    updateShadows(state, sunMoved, climate.sunRay.value)
    trail.visible = !!at && !at.foot
    thread.visible = !!at && at.foot
    reeds(breeze.value, camera.position.x, camera.position.z)
    lilies(camera.position.x, camera.position.z)
    const slow = frames?.slow || sizing.slow
    lake.tick(time, state, software ? lakeAt : null, slow)
    // The sun still sees the full shadow frustum, even on a misty day.
    limitHaze(camera, mode === 'walk' && !(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate) ? climate.air.value.x : 0)
    const flat = updateStairs.furnish.at
    // A closed room also hides the lake. Give the first loading picture
    // its reflection pass or the window will pay for it on the first turn.
    const inside = !firstTurn && !at && flat.visible && flat.wallBoxes && (software || alreadyDrawn(renderer, flat.wallBoxes))
    const shop = !firstTurn && !at && salesFloor && solidPanel(salesFloor.walls) && solidPanel(salesFloor.tiles)
    limitRidges(mode === 'walk' ? camera.position : null, pixels.height, camera.projectionMatrix.elements[5],
      inside ? camera : null, shop ? camera : null)
    // A sky-only reflection has no second view of the tracks.
    if (slow && mode === 'walk' && !at) freight?.hide?.(limitRidges.land)
    if (parallel) queue.beforeDraw()
    // The mirror lacked the same.
    if (queue.news) {
      queue.news = false
      lake.refresh()
    }
    if (firstTurn) {
      openingAt = performance.now()
      firstTurn = false
      if (mode === 'walk' && !indoors && !at) {
        // Exercise the wet surfaces and storm sky as well as the rain
        // particles in the small loading views. Keep the player's
        // weather, shelter map and simulation untouched.
        const storm = Object.create(state, { weather: { value: 'thunderstorm' } })
        try {
          lightScene(climate, scene, sun, ambient, overcast, storm, camera, H, reduced ? 0 : time)
          weatherFX({ weather: storm.weather }, time, false)
          drawBehind(renderer, scene, camera, lake.mirrors, !firstRoom)
        } finally {
          lightScene(climate, scene, sun, ambient, overcast, state, camera, H, reduced ? 0 : time)
          weatherFX(state, time, indoors)
        }
      }
    }
    profile?.submit(features, state)
    const stop = profile?.trace?.(renderer, lake.target)
    try {
      if (gesture) {
        const quiet = frames.slow && mode === 'walk' && !at && !indoors && !others.length &&
          !state.ride && !state.swimming && !state.binoculars && !state.wave?.five && !cats.petting &&
          (state.weather === 'clear' || state.weather === 'overcast')
        const hands = quiet && showSnow.biteHands()
        const bite = hands && !cats.closeMotion && !cats.action(state, walkSurface) &&
          roomForBite(state, player, camera.position.y) ? hands : 0
        gesture.draw(state, time, !!(wave || wrist || state.restGrip), quiet,
          frames.overloaded && !cats.closeMotion, bite, reduced ? undefined : features.meals?.hasSnack, snow?.lift)
      } else renderer.render(scene, camera)
    } finally {
      stop?.()
    }
    profile?.submitted(renderer.info.render, pixels)
    // Limit the desktop queue after repeated delays at rest. Keep
    // the limit during the walk only while completions stay slow.
    if (sizing.slowAtRest) stationary ??= softwareFrames()
    else if (!sizing.keepLimit) stationary = null
    const pending = frames ?? stationary
    if (pending) {
      const done = drawn(gl, frames ? 60000 : 5000)
      pending.sent(done, state.weather, renderer.info.render.triangles, mode === 'walk' ? state : null)
      // Only software supplies a fence for every draw. Keep occasional
      // desktop waits separate from the benchmark's complete series.
      if (frames) profile?.pending?.(done)
      else profile?.pendingDesktop?.(done)
    }
    if (mode === 'walk') furnishAhead?.(camera.position)
    showPoints?.look(marks)
    tv.project(state, visitors)
  }
  // Painting that can wait for the pauses in a walk. Anything that is needed
  // sooner gets finished on the spot.
  let openingUploads
  async function prepare() {
    openingUploads?.()
    openingUploads = undefined
    if (small && !software) for (const strokes of unpainted()) await inSlices(strokes)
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
    showWave ??= waveView(camera, reduced)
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
  resize()
  // Like the parallel queue, cover hidden street objects once they have
  // their shapes. In particular, the first sedge and mushroom batches
  // are never visible until the walker reaches a nearby plot.
  await gather(true)
  // The rooms and the visitors join it later and ask for their programs themselves.
  upTo = Infinity
  // Without parallel compilation the queue first checks the programs submitted above.
  queue ??= programQueue(renderer, camera, lightsOf(scene))
  // Desktop builds these models in slices and links their programs during
  // loading. The larger uploads still follow in order of distance. On a
  // phone a room waits until somebody is on the way to it.
  const later = small ? [] : [...rooms, ...cats.models, ...shopperViews, lovers.furnish, showNewYear.furnish, showCrackers.furnish, showFireworks.furnish, showHearths.furnish, hands]
  // A software desktop with memory to spare can also build the tree
  // between loading draws. A quick winter switch leaves little menu
  // time for the branches and ornaments at all four sites.
  if (roomy) later.push(showNewYear.furnish)
  // A mirror would draw the lake shore once more.
  const known = new Set(lake.mirrors)
  function madeLater(make) {
    let surfaces
    return { make, at: make.at, ahead: make.ahead, sent: make.sent, dry: () => Promise.all([painting?.dry(60000), make === updateMarket.furnish && stocked.catch(() => {})]), get surfaces() { return surfaces ??= surfacesOf([make()].flat(), known) } }
  }
  // Keep the same surface list if a room at the start is drawn again on approach.
  const nearby = small ? [...rooms, ...shopperViews].map(madeLater) : []
  const preview = software && !coarse && globalThis.requestIdleCallback && roomUploads(renderer, scene, camera, frames)
  const furnishAhead = small ? roomsAhead(nearby, async room => {
    if (software) {
      await inSlices(room.ahead())
      const { surfaces } = room
      for (const object of surfaces) queue.add(object, () => 0)
      await inSlices(paintRoom(surfaces, renderer))
      while (!surfaces.every(queue.there)) await new Promise(requestAnimationFrame)
      room.sent?.()
    } else await drawLater(renderer, scene, camera, queue, () => [], [room])
    // Hands and feet find the furniture from now on too.
    seen.refresh()
    // Do not delay access or collisions for a speculative upload.
    if (preview) preview(room.surfaces)
  }) : null
  function* otherStreets(start, state) {
    yield* animalShapesAhead(state)
    const doors = rooms.filter(make => make.at && make.sent).map(make => make.at.getWorldPosition(new T.Vector3()))
    const stops = landmarks.map(({ walk: [x, z] }) => ({ x, z }))
    yield* arrival.streets(start, forestPlants, doors, stops)
    while (!seen.prepareNear(start.x, start.z, 32, 1)) yield
    yield* seen.ahead()
  }
  shelter(await ground.groves(), ...stand, landKind.cover, fromAbove)
  await progress.stage('lights')
  await images.upload(renderer)
  const stocked = images.stock(renderer)
  stocked.catch(() => {})
  // The page has things of its own to do while the last programs compile and the last sheets
  // dry. It waits for them right before the first picture. `s` is where the visit begins.
  async function ready(s, waking = false) {
    progress.prepare?.('rooms')
    // Lightning and grass worn by a second crossing are still invisible.
    // Asking for their first uniforms mid-walk can wait for the whole
    // street that went to the driver before them.
    const effects = [showLightning.prepare(), ...prepareWildlife(warmMist)], gestures = [], actions = []
    if (freight?.prepare) effects.push(...freight.prepare(output.prepare))
    // The first turn or reach can need these programs before the
    // background queue reaches them. Draw one sample of each.
    for (const object of [field.sample, cats.streetSample(), sleeveSample(), iceSample()]) {
      known.add(object)
      output.prepare(object.material)
      queue.add(object, () => 0)
      actions.push(object)
    }
    const { sheet } = grassTrail(scene).paths
    if (sheet) effects.push(sheet)
    if (!coarse) {
      showWrist ??= wristView(camera)
      showWave ??= waveView(camera, reduced)
      showWrist()
      showWave()
      if (warmDesktop) gestures.push(...surfacesOf([camera]).filter(o => o.material.userData?.held))
    }
    showStrip ??= stripHand(camera)
    await inTurns(showSnow.prepareBites(coarse), rest, 8)
    // The cassette player and its transparent lid first come into
    // range on the stairs. A handheld player shares those materials.
    const roots = coarse ? [camera] : [camera, showActivities.prepareDeck()]
    for (const object of surfacesOf(roots)) {
      const tags = object.material.userData
      if (tags?.held || tags?.late) {
        actions.push(object)
        queue.add(object, () => 0)
      }
    }
    if (software) {
      // Other renderers already prepare these alongside the hands.
      showTreads ??= sandPrintView(scene, trodden)
      showSplash ??= splashView(scene, reduced)
      effects.push(...showTreads.group.children, ...showSplash.group.children)
    }
    for (const object of effects) queue.add(object, () => 0)
    // A click can point or scoop as soon as the walk opens.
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
    // A software desktop can prepare the flat at the first step too,
    // without drawing the whole street behind the aerial picture.
    const flatStart = warmDesktop ? first : start
    if (software || !coarse) prepareLamps(climate)
    if (warmMist) await gatherMist.prepare()
    // A direct walk link can bypass all the time normally available to
    // furnish on approach. On a roomy software desktop, stage the fixed
    // interiors before handing over. Keep tighter budgets elsewhere.
    const opening = roomy ? first : s
    const approach = roomy ? Infinity : !coarse && s.mode === 'walk' ? 24 : 0
    // On touch screens with enough memory, a software renderer can
    // also send the flat's large sheets before a walk across town.
    // Otherwise even the second visit can wait for their first upload.
    const inSight = ({ make }) => {
      if (make === showNewYear.furnish) return s.event === 'new-year'
      if (make === updateStairs.furnish) return roomAtStart(make, flatStart, warmFlat ? Infinity : approach)
      return roomAtStart(make, opening, approach)
    }
    const indoors = small ? nearby.filter(inSight) : later.map(madeLater)
    // A turn on the staircase can reveal the flat before a background
    // upload finishes, even when the walk began out on the street.
    // Even with touch controls a software driver can take several
    // seconds on the first view through the door. Only use a flat
    // already selected by the distance and memory checks above.
    const { home, here } = flatAtStart(indoors, updateStairs.furnish, !coarse || software || waking)
    // Start decoding the portraits while the room builders run. Taking
    // the first generator step immediately would skip still-loading images.
    const posters = here && showActivities.preparePosters(here, s, !coarse)
    firstRoom = !!home && waking
    if (roomAtStart(updateMarket.furnish, opening, approach)) await stocked
    for (const room of indoors) {
      const near = room === home || inSight(room)
      // A worker can still be painting the sheets while the graphics
      // card links the programs. No shelf needs to be visible yet.
      await inTurns(room.ahead(), rest, 8)
      if (room === home) room.make.arrange(s)
      queueRoomAtStart(room, queue, { near, mode: s.mode, small, flat: updateStairs.furnish })
    }
    if (start.mode === 'walk') await inTurns(arrival.grow(start), rest, batch)
    progress.prepare?.('items')
    // The pickup radius is larger than many houses. A desktop can warm
    // the small set of fixed finds for every street while loading.
    const finds = coarse ? [] : surfacesOf(await inTurns(showActivities.prepareFinds(s.lost), rest, 8))
    for (const object of finds) queue.add(object, () => 0)
    const details = home && surfacesOf([cats.prepareHome(), nextDoor.prepareWindow()])
    if (home) {
      // Grandma's moving face and her shadow use separate programs. Keep
      // the figure hidden until the story puts her in view.
      if (showActivities.prepareGrandma) details.push(...surfacesOf([showActivities.prepareGrandma()]))
      showCooking.prepare(s.season, here)
      if (posters) details.push(...await inTurns(posters, rest, 8))
      details.push(...await inTurns(showActivities.prepareNotes(here), rest, 8))
      for (const mesh of details) queue.add(mesh, () => 0)
    }
    // Software skips the offscreen street draws. On a phone the shared
    // set still keeps street geometry out of later rooms.
    const streets = software ? null : surfacesOf([scene], known)
    // Keep these hidden for weather changes, outside the street uploads.
    // Without parallel compilation, do the work before the walk opens.
    const glass = glassSamples()
    scene.add(glass)
    for (const mesh of glass.children) queue.add(mesh, () => parallel ? 1 : 0)
    // Larger renderers have already prepared the actual decorations.
    if (small) for (const mesh of showNewYear.samples()) {
      output.prepare(mesh.material)
      queue.add(mesh, () => parallel ? 1 : 0)
    }
    // The rooms and their occupants arrived after the outdoor shadow
    // passes. Link any new depth programs along with their colours.
    if (renderer.shadowMap.enabled) compileShadows(renderer, scene, sun, shadowed)
    // The desktop's hidden hand draws need the finished programs too.
    progress.prepare?.('surfaces')
    const plots = start.mode === 'walk' && !coarse && (navigator.deviceMemory ?? 8) >= 8 && otherStreets(start, s)
    await meanwhile(Promise.all([queue.begin(software || !coarse || firstRoom), painting?.dry()]), later, rest, plots)
    // Stopping a canvas worker can make the page wait for every queued
    // draw. All the ordered sheets are here, including the desktop rooms.
    // Retire the painters before submitting the opening views. Their
    // finished bitmaps can still be uploaded in the usual order.
    painting?.close()
    performance.mark('loading-uploads')
    progress.prepare?.('textures')
    await inTurns(sized(scene), breathe, batch)
    // Canvas paint runs on the same device as software WebGL. Finish
    // queued sheets while loading instead of competing with a walk.
    if (software) for (const strokes of unpainted()) await inTurns(strokes, rest, 8)
    if (software || !coarse || firstRoom) {
      // A linked program may still wait for its first visible pixels.
      // Cover both sides of the opening street before giving control.
      firstTurn = firstRoom || s.mode === 'walk' && !s.target
      if (!small) {
        await inTurns(sendBuffers(renderer, camera, streets), rest, 8)
        await inTurns(stockAtStart(renderer, indoors, home, s), rest, 8)
      }
      const samples = warmDesktop ? firstDraws(renderer, scene, known) : []
      samples.push(...actions)
      // The room groups are still hidden. Give their first actual draw
      // the same loading cover as the street, including driver setup.
      if (warmDesktop) {
        for (const room of indoors) samples.push(...room.surfaces)
        samples.push(...finds, ...effects)
        await inTurns(gesture.warm(gestures), rest, 8)
      } else if (home) samples.push(...home.surfaces, ...effects)
      if (home) samples.push(...details)
      progress.prepare?.('bedroom')
      await inTurns(drawFirstRoom(renderer, scene, camera, samples), rest, 8)
      const measure = firstTurn && s.mode === 'walk' ? measureStreet(seen, s) : undefined
      await meanwhile(drawn(gl, 20000, measure), later, rest, plots)
      if (warmDesktop) for (const room of indoors) room.warmed = true
    }
    performance.mark('loading-opening')
    queue.finish()
    async function upload() {
      // Somebody above the town is going to set out from the last of these places.
      const eye = () => s.mode === 'walk' ? camera.position : arrival.destination ?? places.at(-1) ?? camera.position
      await drawLater(renderer, scene, camera, queue, () => nearestFirst(streets, eye()), indoors, eye)
      // Hands and feet find the furniture from now on too.
      seen.refresh()
    }
    // The fence for the opening view only covers draws submitted before
    // it. On foot, let the first input go ahead of distant streets and
    // rooms. A map or aerial start can still use this time to send them.
    if (!small) {
      if (firstTurn) openingUploads = upload
      else upload()
    }
  }
  const fixedBoxes = new WeakMap()
  const seen = paving = surfaces(scene, scene, fixedBoxes)
  if (small && !software) {
    // Walking and paws both need these bounds. After upload, measuring
    // even a distant street can wait for the card to finish a whole frame.
    await inTurns(seen.ahead(), breathe, 5)
    seen.refresh() // Look again for rooms and visitors added before play.
    keepOnCard(gl, scene)
    // After the browser has lost the card, only a fresh start brings the town back.
    canvas.addEventListener('webglcontextrestored', () => location.reload())
  } else canvas.addEventListener('webglcontextrestored', () => {
    forgetViews()
    lake.restore()
    renderer.shadowMap.needsUpdate = true
  })
  steps = cliffRock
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
    hinges,
    puddles,
    groundLife: groundEffects,
    grass: grassTrail(scene),
    picker,
    ...wildlife,
    residents: locals,
    freight,
    tv,
    monitor,
    ship,
    spray,
    forage,
    spareParts: parts,
    // What lies or grows about in the forest, near a place.
    litter: (x, z, r) => sticks(x, z, r).concat(mushrooms(x, z, r), lowBerries(x, z, r), parts(x, z, r), plantains(x, z, r), nettles(x, z, r), orchard.near(x, z, r)),
    woods,
    hearthSpot,
    pathSurface: walks.pathSurface,
    surfaces: seen,
    sheets: groundSheets(scene, undefined, fixedBoxes),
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
      brush, soil, snowDepth, frozen: streams.frozen,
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
    get powdery() { return !!showSled?.lively || lens.changingFov },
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
    requestResolution: sizing.requestResolution,
    get resizing() { return sizing.resizing },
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
      // A move to the map during loading may have skipped the opening draw.
      firstTurn = false
      // The aerial picture misses large street-level buffers. Submit the
      // first walking view while its missing programs can still join the
      // loading queue. Use just one pixel and leave the aerial view intact.
      if (streetView) {
        distance.prepare(streetView)
        streetView = null
      }
      // The bed faces away from the desk and the street. Sample both
      // directions before closing the program queue. The caller redraws
      // the bed at full size before removing the loading screen.
      if (firstRoom) drawBehind(renderer, scene, camera, lake.mirrors, true)
      const missed = await meanwhile(queue.complete(), later, rest)
      // The first software draw uploads the scene. Finish it before
      // submitting the settled view, with any late textures and poses.
      if (frames) await frames.shown()
      if (missed || firstRoom) openingAt = undefined
      if (!missed) return !!frames || firstRoom
      lake.refresh()
      return true
    },
    // Wait for the opening view too. Keep later automatic paints out of its queue.
    async shown(heldView) {
      let repeat = false
      if (frames) await openingView(frames, renderer.info.memory)
      else {
        // Only a very slow solo opening can give us two completed
        // pictures here. Time those existing waits without adding any
        // new ones. A timeout or lost context gives no timing sample.
        if (!coarse && heldView?.mode === 'walk') openingFrames = softwareFrames()
        let finished
        const onSubmit = fence => {
          finished = fence
          openingFrames?.sent(fence, null, renderer.info.render.triangles)
        }
        const opening = waitForOpening(gl, { coarse, firstRoom, heldView, openingAt, onSubmit })
        repeat = await meanwhile(opening, later, rest)
        if (!repeat) {
          if (openingFrames?.overloaded && await finished && !document.hidden && !gl.isContextLost()) {
            // Reserve the first redraw for input. The normal desktop
            // limit still has to qualify separately once we start moving.
            stationary = openingFrames
          }
          openingFrames = undefined
        }
      }
      firstRoom = false
      // Only after the second completed picture can a software walk
      // know it needs a smaller canvas. The first key would resize it.
      return repeat || heldView && frames && sizing.willShrink(heldView, frames.overloaded)
    },
    get frames() { return frames ?? stationary },
    // Whether something has come that the last picture lacked.
    get movingWindows() { return movingWindows },
    get movingStreet() { return movingStreet },
    get news() { return queue.news },
    // From now on no picture lacks anything, even if the page has to wait for it.
    whole() { queue.whole = true },
    point,
    project,
    pickupOrigin: showThings.pickupOrigin,
    groundAt,
    sight,
    renderer,
    season,
    prepareSeasons() {
      prepareSeasons(renderer)
      preparingWinter ??= inSlices(beforeWinter())
    },
    prepare,
  }
}
