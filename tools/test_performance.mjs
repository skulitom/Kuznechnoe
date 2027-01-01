import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import * as T from 'three'
import { WebGLLights } from 'three/src/renderers/webgl/WebGLLights.js'
import { WebGLRenderLists } from 'three/src/renderers/webgl/WebGLRenderLists.js'
import { bits, leaves, packedPictures, print } from './pagesAssets.mjs'
import { packData } from './packedData.mjs'
import { cell, usedParts } from './usedPhotos.mjs'
import { gaps } from './solidWalls.mjs'
import { layouts, unpack } from '../src/dataPack.js'
import { maskPath, masks, piece, pieceAt, pieces, sizes, stripSize, texturePath, townTextures } from '../src/sceneAssets.js'
import { panels, photoWall } from '../src/projection.js'
import { worldLights } from '../src/worldRenderer.js'
import { grassTiles } from '../src/cutGrass.js'
import { batchBox, billboards, billboardTiles, boundInstances, cullByBox, propCells, propMesh, edgeDetail } from '../src/spatialBatches.js'
import { ridgeCulling, ridgeHorizon } from '../src/ridgeCulling.js'
import { solidHouses } from '../src/solidHouses.js'
import { skipEmpty, skipHidden, skipStill } from '../src/stillScene.js'
import { orderDrawing, settle, shareLights } from '../src/drawOrder.js'
import { hillshade } from '../src/atlas.js'
import { hush, wakeAll } from '../src/quietShapes.js'
import { drawAgain } from '../src/sameAgain.js'
import { saplings } from '../src/saplings.js'
import { graniteField } from '../src/granite.js'
import { rubbleSize } from '../src/outcropStones.js'
import { yardRoofs } from '../src/yardRoofs.js'
import { indexedNormals } from '../src/meshNormals.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { atmosphere, outdoorMaterials, skyUpdates } from '../src/atmosphere.js'
import { precipitation } from '../src/precipitation.js'
import { animalGeometry } from '../src/animalModel.js'
import { apartment } from '../src/apartment.js'
import { batch } from '../src/shopBatch.js'
import { water } from '../src/lakeSurface.js'
import { waterVisibility, reuseReflection } from '../src/waterVisibility.js'
import { coarseIndex, cullCells, distantDetail, gridIndex, hazeCells, preparedDetail } from '../src/cellMeshes.js'
import { carPlan } from '../src/carPlan.js'
import { shell } from '../src/carShape.js'
import { meadow, meadowPlots } from '../src/meadow.js'
import { housing, plainHousing } from '../src/lampPosts.js'
import { atOnce, frameBudget, inSlices, inTurns, stepwise } from '../src/frameBudget.js'
import { treeShape } from '../src/treeDetail.js'
import { cellOf, forms, frameOf, sheetSize, treeViews, viewsOf } from '../src/treeViews.js'
import { woodland } from '../src/undergrowth.js'
import { paintLater } from '../src/latePaint.js'
import { changePrograms, drawLater, drawPart, laterShape, lightsOf, nearestFirst, portions, prepareFacades, roomsAhead, sized, surfacesOf } from '../src/warmUp.js'
import { programQueue } from '../src/programQueue.js'

test('batched timber keeps tapered branches, bark seams and outward faces', () => {
  const scene = new T.Scene()
  const { wood, finish } = woodland(scene, () => 0, { rocky_gravel: null })
  const a = new T.Vector3(12, 1, 2), b = new T.Vector3(15, 5, 2)
  const twig = new T.Vector3(11, 6, 2)
  wood(a, b, .2, .1, 0xffffff)
  wood(b, twig, .02, .01, 0x888888)
  wood(b, b, .1, .05, 0xffffff)
  finish()
  assert.equal(scene.children.length, 1)
  const { attributes: { position, normal, uv }, index } = scene.children[0].geometry
  const at = i => new T.Vector3().fromBufferAttribute(position, i)
  assert.equal(index.count, 6 * (12 + 4))
  for (const [first, last, start, end, r, t] of [[0, 24, a, b, .2, .1], [26, 34, b, twig, .02, .01]]) {
    for (let i = first; i <= last; i += 2) {
      assert.ok(Math.abs(at(i).distanceTo(end) - t) < 1e-5)
      assert.ok(Math.abs(at(i + 1).distanceTo(start) - r) < 1e-5)
      assert.ok(Math.abs(at(i).sub(at(i + 1)).dot(new T.Vector3().fromBufferAttribute(normal, i))) < 1e-5)
    }
    assert.ok(at(first).distanceTo(at(last)) < 1e-5)
    assert.ok(uv.getX(first) < uv.getX(last))
  }
  for (let i = 0; i < index.count; i += 3) {
    const [p, q, r] = [0, 1, 2].map(j => at(index.getX(i + j)))
    assert.ok(q.sub(p).cross(r.sub(p)).dot(new T.Vector3().fromBufferAttribute(normal, index.getX(i))) > 0)
  }
})

test('Pages restores the terrain, the trees and the statue byte for byte', () => {
  const words = (type, list) => Buffer.from(new type(list).buffer)
  // Jumps over the whole range have to survive too.
  const wild = Array.from({ length: 49 }, (_, i) => (i * 48271 * (i + 7) & 65535) - 32768)
  const statue = Buffer.concat([
    words(Uint32Array, [3]), words(Int16Array, [-9, 32767, 0, 5, -32768, 7, 1, 2, 3]),
    words(Uint16Array, [2, 1, 0, 0, 2, 65535]), Buffer.from([0, 255, 130]),
  ])
  for (const [name, input] of [
    ['height', words(Int16Array, wild)],
    ['height', words(Int16Array, [-32768])],
    ['trees', words(Uint16Array, [2, 0, 65535, 1, 65535, 0, 3, 45, 7])],
    ['stonemason', statue],
    ...Object.keys(layouts).map(name => [name, readFileSync(`public/geo/${name}.bin`)]),
  ]) {
    const packed = gunzipSync(packData(name, input))
    assert.ok(Buffer.from(unpack(name, packed)).equals(input), name)
    assert.throws(() => unpack(name, packed.subarray(1)), /Incomplete/)
  }
  assert.throws(() => unpack('trees', new Uint8Array(4)), /Incomplete/)
})

test('editing paths stay separate from the Pages build', () => {
  assert.equal(texturePath('ground', false), 'geo/ground.jpg')
  assert.equal(texturePath('ground', true), 'geo/ground.webp')
  assert.equal(texturePath('ground', true, ['ground']), 'geo/ground.avif')
  assert.equal(texturePath('foliage', false), 'textures/foliage.png')
  assert.equal(texturePath('school', false), 'textures/school.jpg')
  assert.equal(texturePath('foliage', true), 'textures/foliage.webp')
  assert.equal(texturePath('pioner13', true, ['pioner13']), 'textures/pioner13.jpg')
  for (const name of masks) assert.ok(existsSync('public/' + maskPath(name, false)), name)
})

test('the grey maps of the land go to the graphics card with one number for each point, and no shader asks for more', async () => {
  for (const name of ['shore', 'cover', 'haul']) assert.equal((await sharp('public/' + maskPath(name, false)).metadata()).channels, 1, name)
  const found = new Set()
  for (const file of readdirSync('src').filter(name => name.endsWith('.js'))) {
    const source = readFileSync('src/' + file, 'utf8')
    for (const { 0: call, 1: name, index } of source.matchAll(/texture(?:2D|Lod|Grad)?\(\s*(shore|cover|haul)\s*,/g)) {
      let end = index + call.length
      for (let open = 1; open; end++) open += source[end] === '(' ? 1 : source[end] === ')' ? -1 : 0
      assert.match(source.slice(end, end + 3), /^\.r\W/, `${file} reads ${name}`)
      found.add(name)
    }
  }
  assert.equal(found.size, 3)
})

test('three looks at the distances of the shadows and never at their colours, which take one byte', () => {
  const { sun } = worldLights({ scene: new T.Scene(), renderer: { shadowMap: {} } })
  const map = sun.shadow.map = new T.WebGLRenderTarget(4, 4)
  map.depthTexture = new T.DepthTexture(4, 4)
  sun.shadow.updateMatrices(sun)
  assert.equal(map.texture.format, T.RedFormat)
  const lights = new WebGLLights({ has: () => true })
  lights.setup([sun])
  assert.equal(lights.state.directionalShadowMap[0], map.depthTexture)
  assert.match(T.ShaderChunk.shadowmap_pars_fragment, /SHADOWMAP_TYPE_PCF \)\s+uniform sampler2DShadow directionalShadowMap/)
})

test('the sun reuses nearby shadows until a change in light, distance or zoom', () => {
  const shadowMap = {}
  const { sun, updateShadows } = worldLights({ scene: new T.Scene(), renderer: { shadowMap }, small: true })
  assert.equal(sun.shadow.mapSize.x, 1024)
  assert.equal(shadowMap.autoUpdate, false)
  const update = (x, r, moved = false) => {
    shadowMap.needsUpdate = false
    updateShadows({ x, z: 30, r }, moved, new T.Vector3(0, 1, 0))
    return shadowMap.needsUpdate
  }
  assert.ok(update(0, 100))
  assert.equal(sun.shadow.camera.right, 205)
  assert.ok(!update(70, 100))
  assert.ok(update(75, 100))
  assert.deepEqual(sun.position.toArray(), [75, 1179, 30])
  assert.ok(update(75, 100, true))
  assert.ok(update(75, 200))
  assert.equal(sun.shadow.camera.right, 480)
  assert.ok(update(75, 600))
  assert.equal(sun.shadow.camera.right, 1040)
  assert.ok(!update(75, 600))
})

test('the leaves keep their shapes, and nothing uses the colours that the build leaves out', async () => {
  const source = 'public/' + texturePath('foliage', false), shapes = file => sharp(file).extractChannel(3).raw().toBuffer()
  assert.ok((await shapes(await (await leaves(source)).toBuffer())).equals(await shapes(source)))
  const code = Object.fromEntries(readdirSync('src').map(name => [name, readFileSync('src/' + name, 'utf8')]))
  assert.deepEqual(Object.keys(code).filter(name => code[name].includes('assets.foliage')), ['parkedCars.js', 'photoPaint.js'])
  const glass = [...code['parkedCars.js'].matchAll(/texture2D\(leaves,.*?\)(\.\w+)?;/g)]
  assert.ok(glass.length && glass.every(([, part]) => part === '.a'))
  assert.match(code['photoPaint.js'], /assets\.foliage\.image,\s*\(j % 4\) \* 768,\s*0,\s*768,\s*768,/)
})

test('painters cut the same parts out of a whole picture and out of a strip', async () => {
  for (const name in pieces) {
    const whole = await sharp('public/' + texturePath(name, false)).metadata()
    const strip = { width: pieceAt(name, pieces[name].length) - 8 }
    assert.notEqual(whole.width, strip.width)
    let edge = 0
    for (const [i, [x, y, width, height]] of pieces[name].entries()) {
      assert.ok(x + width <= whole.width && y + height <= whole.height, name)
      assert.deepEqual(piece(name, i, whole), [x, y, width, height])
      const [left, top, ...size] = piece(name, i, strip)
      assert.deepEqual([top, ...size], [0, width, height])
      assert.ok(left >= edge && left + width <= strip.width, name)
      edge = left + width
    }
  }
})

test('terrace panels keep the same shapes and sample the same pixels in the production strip', () => {
  const name = 'terraces', whole = sizes[name], strip = stripSize(name)
  assert.equal(texturePath(name, true), 'textures/terraces-pieces.webp')
  assert.ok(strip[0] * strip[1] < whole[0] * whole[1] * .03)
  // One oblique sample per cutout, in the original DomoPhoto coordinates.
  const samples = [
    [2, [[97, 382], [211, 395], [211, 427], [97, 416]]],
    [4, [[554, 725], [630, 728], [630, 835], [554, 841]]],
    [5, [[1351, 597], [1402, 596], [1402, 613], [1351, 614]]],
  ]
  function project(size, source) {
    const texture = new T.Texture()
    texture.userData.size = size
    const skin = panels(new T.Scene(), texture, source), wall = photoWall(skin, (...p) => p)
    for (const [i, [tile, corners]] of samples.entries()) wall(tile, corners, i * 3, 2, 1, 3)
    return skin.finish().geometry
  }
  const original = project(whole), full = project(whole, name), packed = project(strip, name)
  assert.deepEqual(full.attributes.uv.array, original.attributes.uv.array)
  assert.deepEqual(packed.attributes.position.array, original.attributes.position.array)
  assert.deepEqual(packed.index.array, original.index.array)
  const uv = original.attributes.uv, mapped = packed.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const k = Math.floor(i * samples.length / uv.count), [x, y] = pieces[name][k]
    assert.ok(Math.abs(mapped.getX(i) * strip[0] - pieceAt(name, k) + x - uv.getX(i) * whole[0]) < .001)
    assert.ok(Math.abs((1 - mapped.getY(i)) * strip[1] + y - (1 - uv.getY(i)) * whole[1]) < .001)
  }
})

test('the build only uses packed pictures of the originals as they are now', async t => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs')
  const root = mkdtempSync(join(tmpdir(), 'packed-'))
  t.after(() => rmSync(root, { recursive: true }))
  assert.deepEqual(packedPictures({}, root), [])
  for (const dir of ['packed', 'public/textures']) mkdirSync(root + '/' + dir, { recursive: true })
  for (const name of ['endwall', 'schoolwork', 'eastwork']) writeFileSync(`${root}/public/textures/${name}.jpg`, name)
  for (const name of ['endwall', 'schoolwork']) writeFileSync(`${root}/packed/${name}.avif`, name)
  const marks = Object.fromEntries(['endwall', 'schoolwork', 'eastwork'].map(name => [name, { original: print(`${root}/public/textures/${name}.jpg`) }]))
  writeFileSync(root + '/packed/index.json', JSON.stringify(marks))
  writeFileSync(root + '/public/textures/schoolwork.jpg', 'repainted')
  const said = []
  t.mock.method(console, 'warn', text => said.push(text))
  assert.deepEqual(packedPictures({}, root), ['endwall'])
  assert.deepEqual(said.splice(0).map(text => text.split(' ')[0]), ['schoolwork', 'eastwork'])
  // Ten squares, of which the packed picture keeps the first and the last three.
  const squares = list => ({ endwall: { cells: Uint8Array.from({ length: 10 }, (_, i) => +list.includes(i)) } })
  marks.endwall.kept = bits(squares([0, 7, 8, 9]).endwall.cells).toString('base64')
  writeFileSync(root + '/packed/index.json', JSON.stringify({ endwall: marks.endwall }))
  assert.deepEqual(packedPictures(squares([7, 9]), root), ['endwall'])
  assert.equal(said.length, 0)
  assert.deepEqual(packedPictures(squares([6, 9]), root), [], 'a wall shows a part that is blurred')
  assert.deepEqual(packedPictures(undefined, root), [], 'nobody knows what the walls show')
  assert.equal(said.length, 2)
})

// Build the town once, and only if a selected test needs it.
let photographed, leaks, posts, planted
function photograph() {
  return photographed ??= usedParts(16, built => {
    leaks = gaps(built, solidHouses(built.data.buildings, built.H), 250)
    posts = built.plants.posts
    planted = built.plants.trees
  })
}

test('lamps, poles and the legs of pylons stop a person like trunks', async () => {
  await photograph()
  const found = (x, z) => { for (let i = 0; i < posts.length; i += 4) if (Math.hypot(posts[i] - x, posts[i + 2] - z) < posts[i + 3] + .1) return true }
  // Two street lamps, two poles by the road and two legs of a pylon.
  for (const [x, z] of [[250.86, 534.87], [710.98, 769.37], [285.7, 562.6], [-21.3, -446.9], [-37.47, -535.36], [-39.96, -539.93]]) assert.ok(found(x, z), `${x} ${z}`)
  assert.ok(posts.every(Number.isFinite) && posts.length > 4 * 2000)
  for (let i = 3; i < posts.length; i += 4) assert.ok(posts[i] >= .035 && posts[i] < .7, posts.slice(i - 3, i + 1).join(' '))

  // Whatever the plans of the streets and yards call a trunk or a pole is among them, or among the
  // trees that the forest plants and adds later. Some lean or part into several stems.
  const cells = new Map(), key = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2)
  const add = (x, z, r) => cells.get(key(x, z))?.push([x, z, r]) ?? cells.set(key(x, z), [[x, z, r]])
  for (let i = 0; i < posts.length; i += 4) add(posts[i], posts[i + 2], posts[i + 3])
  for (const [x, z, h] of planted) if (h > 2) add(x, z, .012 * h)
  const near = (x, z) => [-2, 0, 2].some(i => [-2, 0, 2].some(j => cells.get(key(x + i, z + j))?.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + .35)))
  const spots = v => typeof v.x === 'number' ? [[v.x, v.z]] : typeof v[0] === 'number' ? [v] : v.flatMap(spots)
  const town = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
  let checked = 0
  for (const [file, names, to = () => (...p) => p] of [
    ['almazPlan', 'poleRuns spruces'], ['bathPlan', 'bathTrees'], ['centralPlan', 'powerPoles lights'], ['centrePlan', 'gardenPoles crossingPosts'], ['courtGardens', 'courtTrees'],
    ['creekPlan', 'trees vergePosts'], ['eastStores', 'yardPoles'], ['forestPondPlan', 'pondPoles'],
    ['gagarinaPlan', 'bracedPole farPole'], ['gardenStreetsPlan', 'poleRuns trees'], ['kniPlan', 'highwayTrees yardTrees hedgeLamp nestPole kniTrees brickLaneTrees'],
    ['ladozhskayaPlan', 'trees lampPole pole shopPole'], ['lane', 'laneLamps laneTrees vergeTrees'], ['lookout', 'gardenLamp'],
    ['marshAlders', 'bankClumps'], ['mastPlan', 'lights vergePines vergeTrees'], ['novostroyekAscent', 'utilityPoles'], ['pioneerGreen', 'spans'], ['pondGardens', 'knollPines gardenTrees'],
    ['railBendPlan', 'bendTrees'], ['retailPlan', 'frontTrees'], ['schoolFrontPlan', 'lamps'], ['schoolLane', 'schoolTrees warnings'], ['shkolnayaPlan', 'poleRuns maples yardTrees post signs'],
    ['shopApproaches', 'approachTrees'], ['southRoadPlan', 'plainPoles flagpole creeper'], ['terracePlan', 'courtPoles'], ['tsentralnayaHomesPlan', 'trees thicket'],
    ['tsentralnayaPlan', 'cornerTrees fruitTrees poles'], ['upperPlots', 'plotTrees plotPosts'], ['waterTowerPlan', 'pines birch oldTrees'],
    ['zaozyornayaPlan', 'meterPole farPole northPoles lanePoles plotTrees'], ['zelyonayaPlan', 'polePlaces plotTrees'],
    ['fireStationPlan', 'trees gardenTrees streetLamps streetPole yieldSign', m => m.stationPoint], ['hospitalPlan', 'lampPole birches', m => m.hospitalPoint], ['molodyozhnayaPlan', 'trunks lamps', m => m.spot],
    ['novostroyekPlan', 'wingPines', m => m.wing.point], ['novostroyekPlan', 'yardPole', m => m.market.point], ['novostroyekRoadPlan', 'poles', m => (...p) => m.poleSpot(p)],
    ['pionerskayaPlan', 'trunks lamps lotLamp', m => m.spot], ['plazas', 'squareTrees hallBirches hallSign speedSign cornerSign', m => m.clubPoint], ['restHousePlan', 'birches saplings', m => m.restPoint],
    ['shopPlan', 'yardTree', m => m.shopPoint], ['southRoadPlan', 'lampRow lampRowNorth', m => m.southRoad(town).spot],
    ['stationPlan', 'wirePosts', m => m.railPoint], ['yubileynayaPlan', 'trees', m => m.spot],
    ['lakeWoods', 'lakeWood'], ['northRoad', 'northStand'], ['novostroyekRoadPlan', 'townGrowth'], ['pineRoadPlan', 'growth'], ['southRoadPlan', 'southGrowth'], ['stationRoadsPlan', 'stationGrowth'],
  ]) {
    const plan = await import(`../src/${file}.js`), at = to(plan)
    for (const name of names.split(' ')) {
      const v = plan[name], wood = v.call && v(name === 'northStand' ? town.roads : town)
      // Whatever is lower than five metres may be a bush.
      const list = spots(wood ? wood.stems ?? wood.trunks ?? wood.trees : v).filter(([, , h]) => !(h < 5 && h > .5)), lost = list.filter(p => !near(...at(...p)))
      assert.ok(lost.length <= Math.max(1, list.length * .1), `${file} ${name}: ${lost.length} of ${list.length}, such as ${lost[0]}`)
      checked += list.length
    }
  }
  assert.ok(checked > 4000, checked)
  // The pines on the rocks and in the bog are drawn outside the town's own model.
  const wood = { posts: [], trees: [], shrubs: [] }
  woodland({ add() {} }, () => 3, {}, wood, () => .5).tree(10, 20, 9, .15, true)
  assert.deepEqual(wood.posts, [10, 12, 20, .15])
})

// A trunk that is modelled by itself would stick out of the one that comes with the tree. `rootedApart` leaves
// out a tree that chance puts there, but a plan that gives both would lose its tree.
test('no whole tree is planted on a trunk that the town models itself', async () => {
  await photograph()
  const cells = new Map(), key = (x, z) => Math.floor(x) * 8192 + Math.floor(z)
  for (let i = 0; i < posts.length; i += 4) cells.set(key(posts[i], posts[i + 2]), [...cells.get(key(posts[i], posts[i + 2])) ?? [], [posts[i], posts[i + 2]]])
  const whole = planted.filter(([, , h, k, lift, crowns]) => h > 3 && k < 4 && !crowns)
  const twice = whole.filter(([x, z]) => [-1, 0, 1].some(i => [-1, 0, 1].some(j => cells.get(key(x + i, z + j))?.some(([a, b]) => Math.hypot(a - x, b - z) < .02))))
  assert.ok(whole.length > 2000, `${whole.length}`)
  assert.ok(twice.length < 3, JSON.stringify(twice))
})

test('nothing can be seen through a house that hides what is behind it', async () => {
  await photograph()
  const listed = JSON.parse(readFileSync('src/solidHouses.json', 'utf8')), known = new Set(JSON.parse(readFileSync('public/geo/town.json', 'utf8')).buildings.map(([id]) => String(id)))
  assert.ok(Object.values(listed).filter(Boolean).length > 250)
  for (const id in listed) assert.ok(known.has(id) && (listed[id] === 0 || listed[id] > 2), `house ${id}`)
  assert.deepEqual(leaks, [], 'lower these in src/solidHouses.json, or put a nought there')
})

test('the walls only show parts that the packed photographs keep', async () => {
  const used = await photograph(), list = JSON.parse(readFileSync('packed/index.json', 'utf8'))
  // Only the hall still needs a photograph from Pionerskaya during startup.
  for (const names of [townTextures, Object.keys(sizes), Object.keys(list)])
    assert.deepEqual(names.filter(name => name.startsWith('pioner')), ['pioner13'])
  for (const name of ['eastwork', 'courtwork', 'brickwork', 'schoolwork', 'endwall']) {
    const { cells } = used[name], shown = cells.filter(Boolean).length / cells.length
    assert.ok(shown > 0.05 && shown < 0.7, name + ' shows ' + shown)
    assert.ok(list[name].kept, name)
  }
  // Two painters take plaster and a door from these.
  const has = (name, x, y) => used[name].cells[Math.floor(y / cell) * used[name].wide + Math.floor(x / cell)]
  assert.ok(has('eastwork', 420, 1060) && has('courtwork', 2280, 3530))
  assert.ok(has('pioner13', 950, 410) && list.pioner13.kept, 'the sloping wall above the hall doors')
  // Every touched 32px cell, including the 16px filtering margin in
  // photograph(), must still fit inside a retained piece of the original.
  const { cells, wide } = used.terraces
  cells.forEach((shown, i) => {
    if (!shown) return
    const x = i % wide * cell, y = Math.floor(i / wide) * cell
    assert.ok(pieces.terraces.some(([l, t, w, h]) => l <= x && t <= y && x + cell <= l + w && y + cell <= t + h),
      `terraces crop misses cell at ${x}, ${y}`)
  })
  for (const [x, y] of [[151, 1365], [272, 1286], [438, 2685], [310, 2680], [594, 2700], [2914, 2522]])
    assert.ok(has('terraces', x, y), `unused terrace detail at ${x}, ${y}`)
  assert.deepEqual(packedPictures(used), Object.keys(list), 'run node tools/pack_pictures.mjs for the others')
})

test('culling keeps billboard attributes aligned and includes the tips of crowns', () => {
  const source = new T.InstancedBufferGeometry()
  source.setIndex([0, 1, 2])
  source.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 1, 1, 0], 3))
  const bases = [[-1, 8, 0, 10], [0, 5, 0, 20], [-10, 9, 8, -4], [4, 4, -1, 2]]
  source.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(bases.flat()), 4))
  source.setAttribute('species', new T.InstancedBufferAttribute(new Uint8Array([0, 1, 2, 3]), 1))
  const material = new T.MeshBasicMaterial()
  const meshes = billboardTiles(source, material, 160)
  assert.equal(meshes.length, 3)
  const seen = []
  for (const { geometry } of meshes) {
    const { base, species } = geometry.attributes
    assert.equal(geometry.index, source.index)
    assert.equal(geometry.attributes.position, source.attributes.position)
    for (let i = 0; i < base.count; i++) {
      const id = species.getX(i)
      seen.push(id)
      const point = new T.Vector4().fromBufferAttribute(base, i)
      assert.deepEqual(point.toArray(), bases[id])
      const crown = new T.Vector3(point.x, point.y + Math.abs(point.w), point.z)
      assert.ok(geometry.boundingSphere.containsPoint(crown))
    }
  }
  assert.deepEqual(seen.sort(), [0, 1, 2, 3])
})

test('grass that comes in tiles is cut into the same pieces, with the same bounds', () => {
  const rows = Array.from({ length: 1200 }, (_, n) => n % 4 === 1 ? Math.sin(n) : n % 4 === 3 ? Math.cos(n) : 300 * Math.sin(1.7 * n)), source = new T.InstancedBufferGeometry(), material = new T.ShaderMaterial()
  source.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(rows), 4))
  const own = billboardTiles(source, material, 160), sent = grassTiles(rows, 160)
  assert.ok(own.length > 9 && own.length === sent.length)
  for (const [i, { base, box, high }] of sent.entries()) {
    const geo = new T.InstancedBufferGeometry(), { geometry } = own[i]
    billboards(geo, material, new T.Box3(new T.Vector3().fromArray(box), new T.Vector3().fromArray(box, 3)), high)
    assert.deepEqual([base, geo.boundingSphere], [geometry.attributes.base.array, geometry.boundingSphere])
  }
})

test('forest batches keep all nearby trees, crop distant bands and restore them for shadows', () => {
  const source = new T.InstancedBufferGeometry()
  const attr = values => new T.InstancedBufferAttribute(new Float32Array(values), 4)
  source.setAttribute('base', attr([10, 0, 0, 2, 20, 0, 0, 8, 30, 0, 0, 5]))
  source.setAttribute('species', attr([8, 0, 0, .9, 3, 0, 0, .6, 1, 0, 0, .1]))
  const [mesh] = billboardTiles(source, new T.ShaderMaterial(), 560, true)
  const { geometry } = mesh
  function draw(x) {
    mesh.onBeforeRender(null, null, { position: new T.Vector3(x, 0, 0) })
    return geometry.instanceCount
  }
  assert.equal(draw(460), 3) // distance to closest edge, not to centre
  assert.equal(draw(500), 2)
  assert.equal(draw(1600), 1)
  assert.equal(geometry.attributes.base.getX(0), 20)
  assert.equal(geometry.attributes.species.getX(0), 3)
  assert.equal(draw(2800), 0)
  mesh.onBeforeShadow()
  assert.equal(geometry.instanceCount, 3)
  assert.equal(draw(500), 2)
  assert.equal(draw(15), 3)
})

test('a long narrow stand outside the lens is rejected even if its sphere covers the eye', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 2)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(-20, 0, 10))
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(20, 0, 10))
  boundInstances(mesh)
  const camera = new T.PerspectiveCamera(65, 1, .1, 100)
  const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  assert.ok(frustum.intersectsSphere(mesh.boundingSphere))
  assert.ok(!mesh.intersectsFrustum(frustum))
  camera.lookAt(20, 0, 10)
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  assert.ok(mesh.intersectsFrustum(frustum))
})

test('packed normals match Three on shared vertices and preserve the original stream rim', () => {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([
    0,0,0, 2,0,0, 0,1,0,
    3,0,0, 4,0,0, 3,0,1, 4,2,1, 5,2,1,
  ], 3))
  geo.setIndex([0, 1, 2, 3, 5, 4, 4, 5, 6, 7, 7, 7])
  geo.computeVertexNormals()
  const expected = geo.attributes.normal.array.slice()
  indexedNormals(geo)
  assert.deepEqual(geo.attributes.normal.array, expected)
  const prior = new Float32Array([0,1,0, 0,1,0, 0,1,0])
  indexedNormals(geo, prior, 3)
  expected.set(prior)
  assert.deepEqual(geo.attributes.normal.array, expected)
})

test('prop subdivision preserves every transform and edge detail returns for zoom and shadows', () => {
  const parts = Array.from({ length: 9600 }, (_, i) => [new T.Matrix4().makeTranslation(i % 300, 3, -80), i])
  const groups = Array.from(propCells(parts))
  assert.ok(groups.length > 1)
  assert.deepEqual(groups.flat().map(([, i]) => i).sort((a,b) => a-b), parts.map(([, i]) => i))
  const geo = new T.CylinderGeometry(1, 1, 1, 6)
  const mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), 1)
  const full = geo.index
  const sides = new T.Uint16BufferAttribute(full.array.subarray(0, geo.groups[0].count), 1)
  mesh.computeBoundingSphere()
  edgeDetail(mesh, sides, 100)
  const camera = new T.PerspectiveCamera(72)
  const software = { software: true, domElement: { height: 396 } }
  camera.position.z = 85
  mesh.onBeforeRender(software, null, camera)
  assert.equal(geo.index, sides)
  mesh.onBeforeRender({ domElement: software.domElement }, null, camera)
  assert.equal(geo.index, full, 'hardware retains its normal detail threshold')
  camera.position.z = 12
  mesh.onBeforeRender(software, null, camera)
  assert.equal(geo.index, full, 'nearby detail is unchanged')
  camera.position.z = 240
  mesh.onBeforeRender(null, null, camera)
  assert.equal(geo.index, sides)
  mesh.onBeforeShadow()
  assert.equal(geo.index, full)
  mesh.onBeforeRender(null, null, camera)
  camera.fov = 20
  camera.updateProjectionMatrix()
  mesh.onBeforeRender(null, null, camera)
  assert.equal(geo.index, full)
})

test('a distant prop cell retains spans and colour pairs and restores fittings for zoom, reflections and shadows', () => {
  const renderer = { domElement: { height: 720 } }
  const camera = new T.PerspectiveCamera(90)
  const parts = [
    [new T.Matrix4().makeScale(.15, .15, .15).setPosition(1, 0, 0), 0xff0000],
    [new T.Matrix4().makeScale(.01, 24, .01).setPosition(2, 0, 0), 0x00ff00],
    [new T.Matrix4().makeScale(6, 6, 6).setPosition(3, 0, 0), 0x0000ff],
  ]
  const mesh = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), parts)
  const draw = (z, fov) => {
    camera.position.z = z
    camera.fov = fov
    camera.updateProjectionMatrix()
    mesh.onBeforeRender(renderer, null, camera)
    return mesh.count
  }
  assert.equal(draw(100, 90), 3)
  renderer.software = true
  renderer.domElement.height = 396
  assert.equal(draw(100, 90), 2)
  assert.equal(draw(100, 20), 3)
  renderer.software = false
  renderer.domElement.height = 720
  assert.equal(draw(400, 90), 2)
  assert.equal(draw(400, 20), 3)
  assert.equal(draw(6000, 90), 1)
  assert.equal(draw(4, 90), 3)
  assert.equal(draw(400, 90), 2)
  renderer.domElement.height = 3600
  assert.equal(draw(400, 90), 3)
  renderer.domElement.height = 720
  assert.equal(draw(6000, 90), 1)
  mesh.onBeforeShadow()
  assert.equal(mesh.count, 3)
  const matrix = new T.Matrix4(), color = new T.Color()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    mesh.getColorAt(i, color)
    assert.equal(color.getHex(), parts[matrix.elements[12] - 1][1])
  }
})

test('thin see-through sheets are drawn once, closed shapes back to front', () => {
  const { prepare } = sceneOutput({})
  const once = options => {
    const material = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, ...options })
    prepare(material)
    return material.forceSinglePass
  }
  assert.equal(once({ depthWrite: false }), true, 'a fence or a painted line')
  assert.equal(once({ alphaTest: .25 }), true, 'a sign')
  assert.equal(once({}), false, 'a jar')
  assert.equal(once({ depthWrite: false, side: T.FrontSide }), false)
})

test('street batches use tight extents in each camera, including transformed parents', () => {
  const camera = new T.PerspectiveCamera(70, 1, .1, 500)
  const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const mesh = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), [
    [new T.Matrix4().makeScale(180, .2, .2).setPosition(0, 0, 4), 0xffffff],
  ])
  const parent = new T.Group()
  parent.add(mesh)
  parent.updateMatrixWorld()
  assert.ok(frustum.intersectsSphere(mesh.boundingSphere), 'old bound extends in front of camera')
  assert.equal(mesh.intersectsFrustum(frustum), false)
  parent.rotation.y = Math.PI / 2
  parent.updateMatrixWorld()
  assert.equal(mesh.intersectsFrustum(frustum), true, 'rotated end comes into view')
  parent.rotation.y = 0
  parent.position.z = -10
  parent.updateMatrixWorld()
  assert.equal(mesh.intersectsFrustum(frustum), true)
})

test('thin rows of props keep the ends of long spans but drop distant fittings', () => {
  const camera = new T.PerspectiveCamera(90)
  const renderer = { domElement: { height: 720 } }
  const parts = [-149, 149].map(x =>
    [new T.Matrix4().makeScale(.1, .1, .1).setPosition(x, 0, -170), 0xff0000])
  parts.push([new T.Matrix4().makeScale(302, .1, .1).setPosition(0, 0, -170), 0xffffff])
  const mesh = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), parts)
  mesh.onBeforeRender(renderer, null, camera)
  assert.equal(mesh.count, 1)
  camera.position.set(149, 0, -168)
  mesh.onBeforeRender(renderer, null, camera)
  assert.equal(mesh.count, 3)
})

test('shared rods restore both caps and small fittings between distant and close batches', () => {
  const geo = new T.CylinderGeometry(1, 1, 1, 6), full = geo.index
  const camera = new T.PerspectiveCamera(90), renderer = { domElement: { height: 720 } }
  const batch = z => propMesh(geo, new T.MeshLambertMaterial(), [
    [new T.Matrix4().makeScale(.03, 10, .03).setPosition(0, 0, z), 0x555555],
    [new T.Matrix4().makeScale(.01, .01, .01).setPosition(0, 0, z), 0xffffff],
  ])
  const far = batch(-400), near = batch(-10), [wall, end] = geo.groups
  far.onBeforeRender(renderer, null, camera)
  assert.equal(far.count, 1)
  assert.equal(geo.index.count, wall.count / 2)
  near.onBeforeRender(renderer, null, camera)
  assert.equal(geo.index.count, wall.count / 2 + end.count)
  assert.equal(near.count, 2)
  far.onBeforeRender(renderer, null, camera)
  far.onBeforeShadow()
  assert.equal(far.count, 2)
  assert.equal(geo.index, full)
})

test('a side of a box or a rod turned half round is the side across from it, so the eye misses none', () => {
  const eyes = Array.from({ length: 200 }, (_, i) => new T.Vector3(Math.sin(i * 7.1), Math.sin(i * 3.7), Math.sin(i * 5.3)).multiplyScalar(1 + i % 9))
  const place = new T.Matrix4().compose(new T.Vector3(.4, -.3, .2), new T.Quaternion().setFromEuler(new T.Euler(.7, 1.9, -.4)), new T.Vector3(.2, 2.5, .2))
  for (const [geo, count] of [[new T.BoxGeometry(), 18], [new T.CylinderGeometry(1, 1, 1, 6), 36]]) {
    const mesh = propMesh(geo, new T.MeshLambertMaterial(), [[place, 0xffffff]]), camera = new T.PerspectiveCamera()
    const corner = (name, i) => new T.Vector3().fromBufferAttribute(geo.attributes[name], i)
    // Corners in order, each with its light, as they reach the picture. The same sums as in the shader.
    function drawn(eye) {
      const { array } = geo.index, faces = []
      for (let i = 0; i < array.length; i += 3) {
        const facing = corner('facing', array[i]), turn = new T.Vector3(1, 1, 1)
        if (eye) {
          const [x, y, z] = [0, 1, 2].map(k => new T.Vector3().setFromMatrixColumn(place, k)), ahead = new T.Vector3()
          ahead.addScaledVector(y.clone().cross(z), facing.x).addScaledVector(z.clone().cross(x), facing.y).addScaledVector(x.clone().cross(y), facing.z)
          if (ahead.dot(eye.clone().sub(new T.Vector3().setFromMatrixPosition(place))) < 0) turn.set(...facing.y > .5 ? [1, -1, -1] : [-1, 1, -1])
        }
        const ends = [0, 1, 2].map(k => corner('position', array[i + k]).multiply(turn).applyMatrix4(place)), light = [0, 1, 2].map(k => corner('normal', array[i + k]).multiply(turn))
        faces.push({ ends, name: [...ends, ...light].map(p => p.toArray().map(v => (v + 1e-9).toFixed(4))).join() })
      }
      return faces
    }
    const ahead = ({ ends: [a, b, c] }, eye) => b.clone().sub(a).cross(c.clone().sub(a)).dot(eye.clone().sub(a)) > 1e-9
    for (const eye of eyes) {
      mesh.onBeforeShadow()
      const whole = drawn(null).filter(face => ahead(face, eye)).map(face => face.name)
      camera.position.copy(eye)
      mesh.onBeforeRender({ domElement: { height: 1080 } }, null, camera)
      assert.equal(geo.index.count, count)
      const near = drawn(eye).filter(face => ahead(face, eye)).map(face => face.name)
      assert.deepEqual(near.sort(), whole.sort())
    }
  }
})

test('a post of any other shape or material keeps all its sides, near and far, and its own program', () => {
  const camera = new T.PerspectiveCamera(), paint = options => new T.MeshLambertMaterial(options), box = () => new T.BoxGeometry()
  for (const [geo, material] of [
    [new T.CylinderGeometry(1, 1, 1, 8), paint()], [new T.CylinderGeometry(.6, 1, 1, 6), paint()], [new T.CylinderGeometry(1, 1, 1, 6, 1, true), paint()],
    [new T.BoxGeometry(1, 1, 1, 2), paint()], [box().translate(0, .5, 0), paint()], [new T.IcosahedronGeometry(), paint()],
    [box(), paint({ side: T.DoubleSide, transparent: true })], [box(), Object.assign(paint(), { onBeforeCompile() {} })], [box(), new T.ShaderMaterial()],
  ]) {
    const { index } = geo, { onBeforeCompile } = material, mesh = propMesh(geo, material, [[new T.Matrix4(), 0xffffff]])
    for (const z of [3, 3000]) {
      camera.position.z = z
      mesh.onBeforeRender({ domElement: { height: 1080 } }, null, camera)
      assert.equal(geo.index, index)
    }
    assert.equal(material.onBeforeCompile, onBeforeCompile)
  }
})

test('posts and rails that join the scene later keep the last step of the colours and what else their paint has', () => {
  const scene = new T.Scene(), shape = new T.BoxGeometry(), plain = new T.MeshLambertMaterial(), mossy = new T.MeshLambertMaterial(), times = (text, part) => text.split(part).length - 1
  mossy.onBeforeCompile = shader => { shader.fragmentShader += '// moss' }
  sceneOutput({}).attach(scene)
  // One paint for two batches, and each of them joins the scene at once.
  for (const paint of [plain, mossy]) for (const x of [0, 400]) scene.add(propMesh(shape, paint, [[new T.Matrix4().setPosition(x, 0, 0), 0xffffff]]))
  for (const paint of [plain, mossy]) {
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    paint.onBeforeCompile(shader, {})
    assert.deepEqual(['if (toScreen)', '// moss'].map(part => times(shader.fragmentShader, part)), [1, +(paint === mossy)])
    // What has a program of its own is drawn whole.
    assert.equal(times(shader.vertexShader, 'faceTheEye();'), +(paint === plain))
  }
})

test('distant roofs keep all four sheet corners and restore corrugations at higher resolution', () => {
  const roofs = yardRoofs(), scene = new T.Scene(), camera = new T.PerspectiveCamera(90)
  const concrete = new T.Texture()
  roofs.cover(new T.Vector3(), new T.Vector3(3, 0, 0), new T.Vector3(0, -1, 3), 0xffffff)
  roofs.finish(scene, { concrete_wall_004: concrete }, {})
  const [mesh] = scene.children, geo = mesh.geometry, full = geo.index
  mesh.computeBoundingSphere()
  camera.position.z = 175
  mesh.onBeforeRender({ domElement: { height: 1080 } }, scene, camera)
  assert.equal(geo.index.count, 6)
  assert.equal(mesh.material.map, concrete)
  const uv = geo.attributes.uv
  const corners = new Set(Array.from(geo.index.array, i => uv.getX(i) + ',' + uv.getY(i)))
  assert.deepEqual(corners, new Set(['0,0', '0,1', '1,0', '1,1']))
  mesh.onBeforeRender({ domElement: { height: 2160 } }, scene, camera)
  assert.equal(geo.index.count, geo.userData.surfaceCount)
  assert.equal(mesh.material.map, concrete)
  mesh.onBeforeShadow()
  assert.equal(geo.index, full)
})

test('fixed scenery is passed over each frame while moving, nested and flagged objects still update', () => {
  const scene = new T.Scene()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  const fixed = new T.Mesh(), moving = new T.Mesh(), group = new T.Group(), inner = new T.Mesh()
  fixed.matrixAutoUpdate = group.matrixAutoUpdate = false
  group.add(inner)
  scene.add(fixed, moving, group)
  fixed.matrix.setPosition(1, 2, 3)
  fixed.matrixWorldNeedsUpdate = true
  scene.updateMatrixWorld()
  assert.equal(fixed.matrixWorld.elements[12], 1)
  let visits = 0
  const { multiplyMatrices } = fixed.matrixWorld
  fixed.matrixWorld.multiplyMatrices = function (...m) { visits++; return multiplyMatrices.apply(this, m) }
  moving.position.x = 5
  inner.position.y = 7
  scene.updateMatrixWorld()
  assert.equal(visits, 0)
  assert.equal(moving.matrixWorld.elements[12], 5)
  assert.equal(inner.matrixWorld.elements[13], 7)
  fixed.matrix.setPosition(9, 0, 0)
  fixed.matrixWorldNeedsUpdate = true
  for (let i = 0; i < 8; i++) scene.updateMatrixWorld()
  assert.equal(fixed.matrixWorld.elements[12], 9)
  assert.equal(visits, 1)
})

test('effect layers with nothing in them are left out, also when they join later', () => {
  const scene = new T.Scene(), group = new T.Group(), frustum = new T.Frustum()
  const layer = () => {
    const mesh = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), 9)
    mesh.frustumCulled = false
    mesh.count = 0
    group.add(mesh)
    return mesh
  }
  const drawn = mesh => !mesh.frustumCulled || mesh.intersectsFrustum(frustum)
  const smoke = layer()
  scene.add(group)
  sceneOutput({}).attach(scene, skipEmpty)
  const powder = layer(), wall = new T.Mesh()
  wall.frustumCulled = false
  group.add(wall)
  assert.deepEqual([smoke, powder, wall].map(drawn), [false, false, true])
  powder.count = 2
  assert.deepEqual([smoke, powder].map(drawn), [false, true])
})

test('the shadow matrix of the sun is sent only when it changes', () => {
  const sent = [], uniform = { setValue(gl, list) { sent.push(list.map(m => [...m.elements])) } }, sun = new T.Matrix4()
  settle(uniform)
  settle(undefined)
  for (let i = 0; i < 3; i++) uniform.setValue(null, [sun])
  assert.equal(sent.length, 1)
  sun.makeTranslation(3, 0, 0)
  uniform.setValue(null, [sun])
  uniform.setValue(null, [sun])
  assert.equal(sent.length, 2)
  assert.equal(sent[1][0][12], 3)
  // Whoever knows which drawing it is needs to compare it only once.
  const info = { render: { frame: 1 } }, known = { setValue() { sent.push(0) } }
  settle(known, info)
  known.setValue(null, [sun])
  known.setValue(null, { *[Symbol.iterator]() { assert.fail('compared twice') } })
  sun.makeTranslation(4, 0, 0)
  info.render.frame++
  known.setValue(null, [sun])
  assert.equal(sent.length, 4)
})

test('a program is told about the lights only when they have changed since it last heard', () => {
  const info = { render: { frame: 1 } }, sent = [], sky = { direction: new T.Vector3(0, 1, 0), skyColor: new T.Color(1, 1, 1) }
  const [near, far] = ['near', 'far'].map(program => {
    const uniform = { setValue(gl, value) { sent.push(`${program} ${value.map(({ direction }) => direction.y)}`) } }
    shareLights({ hemisphereLights: uniform, somethingElse: null }, info)
    return uniform
  })
  // The list that the renderer keeps for the town, and the one for what is seen in a mirror.
  const here = [sky], there = [{ direction: new T.Vector3(0, -1, 0), skyColor: sky.skyColor }]
  const heard = (list, ...programs) => {
    sent.length = 0
    for (const program of programs) program.setValue(null, list)
    return sent.join()
  }
  assert.equal(heard(here, near, far), 'near 1,far 1')
  info.render.frame++
  assert.equal(heard(here, near, far), '')
  sky.direction.y = .5
  info.render.frame++
  assert.equal(heard(here, near), 'near 0.5')
  info.render.frame++
  assert.equal(heard(here, near, far), 'far 0.5', 'one that was left out for a while still hears of it')
  // In the middle of a drawing a lake shows the town once more.
  info.render.frame++
  assert.equal(heard(there, near), 'near -1')
  assert.equal(heard(here, near, far), 'near 0.5')
  here.push({ direction: new T.Vector3(0, 3, 0), skyColor: sky.skyColor })
  info.render.frame++
  assert.equal(heard(here, near, far), 'near 0.5,3,far 0.5,3')
  sky.skyColor.b = 0
  info.render.frame++
  assert.equal(heard(here, near), 'near 0.5,3', 'colours count as well')
})

test('solid things that share a program are drawn together', () => {
  const programs = new Map(), used = new Set(), renderer = { properties: { get: m => ({ currentProgram: programs.get(m), uniformsList: used.has(m) ? [] : null }) } }
  const item = (program, z, renderOrder = 0) => {
    const material = new T.MeshBasicMaterial()
    if (program) programs.set(material, { id: program, getUniforms: () => ({ map: {} }) })
    if (program) used.add(material)
    return { material, geometry: new T.BufferGeometry(), groupOrder: 0, renderOrder, materialVariant: 0, z, id: z, program }
  }
  const items = [item(7, 1), item(3, 2), item(7, 3), item(3, 4, -1), item(3, 5), item(7, 6)]
  items.push({ ...items[0], z: 0, id: 9 })
  // The way three.js does it: with lists it keeps, and calls to their own sort.
  const kept = { opaque: [] }
  renderer.renderLists = { get: () => kept }
  renderer.setOpaqueSort = compare => { renderer.compare = compare }
  orderDrawing(renderer)
  const arrange = () => {
    const { opaque } = renderer.renderLists.get()
    opaque.length = 0
    opaque.push(...items)
    opaque.sort(renderer.compare)
    return [...opaque]
  }
  const sorted = () => arrange().map(i => i.z)
  const order = arrange().map(i => i.program)
  assert.equal(order[0], 3, 'the draw order that was asked for comes first')
  assert.equal(order.slice(1).filter((p, i, all) => i && p !== all[i - 1]).length, 1, 'then one change of program')
  assert.ok(sorted().indexOf(0) + 1 === sorted().indexOf(1), 'near to far within a material')
  // A material that has not been drawn yet finds its place once it has a program.
  const fresh = item(0, 8)
  items.push(fresh)
  sorted()
  assert.equal(fresh.material.drawRank, undefined)
  // Asking a program that is still being made would stop the page.
  programs.set(fresh.material, { id: 3, isReady: () => assert.fail(), getUniforms: () => assert.fail() })
  sorted()
  programs.set(fresh.material, { id: 3, isReady: () => assert.fail(), getUniforms: () => ({ map: {} }) })
  used.add(fresh.material)
  fresh.program = 3
  const again = arrange().map(i => i.program)
  assert.equal(again.slice(1).filter((p, i, all) => i && p !== all[i - 1]).length, 1)
})

test('the drawing order is the one that a full comparison gives, also when materials come and go', () => {
  let seed = 3
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = n => Math.floor(rand() * n)
  const programs = new Map(), renderer = { properties: { get: m => ({ currentProgram: programs.get(m), uniformsList: [] }) }, setOpaqueSort(f) { this.compare = f } }
  const kept = { opaque: [] }, shape = new T.BufferGeometry()
  renderer.renderLists = { get: () => kept }
  orderDrawing(renderer)
  const materials = []
  for (let round = 0; round < 60; round++) {
    for (let i = 0; i < 6; i++) {
      const material = new T.MeshBasicMaterial()
      programs.set(material, { id: pick(9), getUniforms: () => ({ map: {} }) })
      materials.push(material)
    }
    if (round % 7 === 3) materials.splice(pick(materials.length), 1)[0].dispose()
    const { opaque } = renderer.renderLists.get()
    opaque.length = 0
    for (let id = 0; id < 400; id++) opaque.push({
      id, geometry: shape, material: materials[pick(materials.length)], materialVariant: pick(3), groupOrder: round === 50 ? pick(2) : 0,
      renderOrder: rand() < .1 ? [-3, -2.75, -2.4, 1, 50, 100][pick(6)] : 0, z: pick(9000) - 1000,
    })
    const all = new Set(opaque)
    opaque.sort(renderer.compare)
    assert.ok(opaque.length === 400 && opaque.every(item => all.delete(item)), 'nothing is lost or drawn twice')
    // What is behind the eye, or past the far end, may come in any order.
    const near = opaque.filter(({ z }) => z > -500 && z < 7600), seen = new Map(near.map((item, i) => [item, i]))
    assert.deepEqual([...near].sort(renderer.compare).map(item => seen.get(item)), near.map((_, i) => i))
  }
})

test('a shape that never changes is not asked again, and any change, copy or loss lists its numbers anew', () => {
  const box = () => new T.BoxGeometry(), names = g => Object.keys(g.attributes)
  const list = ['position', 'normal', 'uv']
  const quiet = () => { const g = box(); hush(g); assert.deepEqual(names(g), []); return g }
  for (const change of [
    g => { g.attributes.uv.needsUpdate = true },
    g => g.translate(1, 0, 0),
    g => g.dispose(),
    g => g.setAttribute('uv', g.attributes.uv.clone()),
    g => assert.deepEqual(names(g.clone()), list),
    g => assert.deepEqual(names(new T.BufferGeometry().copy(g)), list),
    g => assert.deepEqual(names(g.toNonIndexed()), list),
    () => wakeAll(),
  ]) {
    const g = quiet()
    change(g)
    assert.deepEqual(names(g), list)
  }
  assert.equal(quiet().getAttribute('position').count, 24)
  // Two shapes may share their numbers.
  const one = box(), two = new T.BufferGeometry()
  two.setAttribute('position', one.attributes.position)
  hush(one)
  hush(two)
  two.attributes.position.needsUpdate = true
  assert.deepEqual([names(one), names(two)], [list, ['position']])
  assert.equal(one.attributes.position.version, 1)
  // Once it has changed it may well do so again.
  hush(one)
  assert.deepEqual(names(one), list)
  // What is meant to change is left alone, and so is a row of figures with several things in it.
  const smoke = box(), row = new T.BufferGeometry(), data = new T.InterleavedBuffer(new Float32Array(12), 4)
  smoke.attributes.uv.setUsage(T.DynamicDrawUsage)
  hush(smoke)
  assert.deepEqual(names(smoke), list)
  row.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  hush(row)
  assert.deepEqual(names(row), [])
  row.attributes.position.needsUpdate = true
  assert.deepEqual(names(row), ['position'])
})

test('what shares its material with the thing before it is drawn the short way, unless anything about it has changed', () => {
  let bound = null, believed = null, place, thing, full = 0, hook = () => {}
  const drawn = [], shapes = new Map()
  const gl = { TRIANGLES: 4, UNSIGNED_SHORT: 'two', UNSIGNED_INT: 'four', getParameter: () => bound, bindVertexArray(shape) { bound = shape } }
  for (const name of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) gl[name] = (...rest) => {
    assert.equal(bound.index, thing.geometry.index, 'the shape has the corners of this thing')
    drawn.push([name, bound.key, place, ...rest.slice(1)])
  }
  const map = { modelMatrix: { setValue(_, matrix) { place = matrix.elements[12] } } }, programs = [{ getUniforms: () => ({ map }) }, { getUniforms: () => ({ map }) }]
  // Like Three, it only switches to a shape if it takes another one to be in use, also from one picture to
  // the next, and it leaves out a shape of which nothing is to be drawn.
  const renderer = {
    domElement: new EventTarget(), info: { update() {} }, getContext: () => gl, properties: { get: () => ({ currentProgram: programs[0] }) },
    render(scene, camera) {
      for (const object of scene.children) {
        hook(object)
        object.onBeforeRender()
        thing = object
        this.renderBufferDirect(camera, scene, object.geometry, object.material, object, null)
      }
    },
    renderBufferDirect(camera, scene, geometry, material, object) {
      if (geometry.drawRange.start > (geometry.index ?? geometry.attributes.position).count) return
      const key = object.isInstancedMesh ? object : geometry
      if (!shapes.has(key)) shapes.set(key, { key: key.id })
      if (believed !== shapes.get(key)) gl.bindVertexArray(believed = shapes.get(key))
      assert.equal(bound, shapes.get(key), 'it draws the shape that it means to draw')
      bound.index = geometry.index
      full++
    },
  }
  drawAgain(renderer)
  const material = new T.MeshBasicMaterial(), scene = new T.Scene(), camera = new T.Camera(), box = () => new T.Mesh(new T.BoxGeometry(), material)
  const first = box(), second = box(), row = new T.InstancedMesh(new T.BoxGeometry(), material, 3), loose = new T.Mesh(new T.BoxGeometry().toNonIndexed(), material), last = box()
  second.geometry.setDrawRange(6, 12)
  // The last one has the shape of the first and a material of its own.
  scene.add(first, second, row, loose, last, new T.Mesh(first.geometry, new T.MeshBasicMaterial()))
  scene.children.forEach((object, i) => { object.position.x = i })
  scene.updateMatrixWorld()
  const picture = () => {
    full = drawn.length = 0
    renderer.render(scene, camera)
    return full
  }
  assert.equal(picture(), 6, 'the first time Three has to look at all of them')
  const short = (end = ['drawElements', last.geometry.id, 4, 36, 'two', 0]) => {
    assert.equal(picture(), 2)
    assert.deepEqual(drawn, [
      ['drawElements', second.geometry.id, 1, 12, 'two', 12],
      ['drawElementsInstanced', row.id, 2, 36, 'two', 0, 3],
      ['drawArrays', loose.geometry.id, 3, 0, 36],
      end,
    ])
  }
  short()
  // Distant terrain banks draw nothing, including one that has never been uploaded.
  material.userData.terrain = true
  const unseen = box()
  unseen.geometry.setDrawRange(0, 0)
  scene.add(unseen)
  second.geometry.setDrawRange(0, 0)
  assert.equal(picture(), 2, 'no first draw of an empty range')
  assert.equal(drawn.length, 3, 'no repeat draw of an empty range')
  scene.remove(unseen)
  delete material.userData.terrain
  second.geometry.setDrawRange(6, 12)
  short()
  // Each of these is seen once by Three, and then the short way is right again.
  const list = () => new T.InstancedBufferAttribute(new Float32Array(48), 16)
  for (const change of [
    () => { second.geometry.index.needsUpdate = true },
    () => second.geometry.setIndex([...second.geometry.index.array]),
    () => second.geometry.setAttribute('uv', second.geometry.attributes.uv.clone()),
    () => { second.geometry = second.geometry.clone() },
    () => {
      shapes.delete(second.geometry)
      second.geometry.dispose()
    },
    () => { row.instanceMatrix = list() },
    () => { row.instanceColor = list() },
    () => {
      shapes.delete(row)
      row.dispose()
    },
  ]) {
    change()
    assert.equal(picture(), 3, `${change}`)
    short()
  }
  // After an odd one the material has to be set up anew for the next.
  second.receiveShadow = true
  assert.equal(picture(), 4)
  second.receiveShadow = false
  second.scale.x = -1
  second.updateMatrixWorld()
  assert.equal(picture(), 4)
  second.scale.x = 1
  second.updateMatrixWorld()
  short()
  hook = object => { if (object === row) material.needsUpdate = true }
  assert.equal(picture(), 3)
  // A mirror draws a picture in the middle of the other one.
  hook = object => {
    if (object !== row) return
    hook = () => {}
    renderer.render(scene, new T.Camera())
  }
  assert.equal(picture(), 5)
  short()
  // The material of the shadows is changed for each of them, and they are drawn without a scene.
  const shadow = new T.MeshDepthMaterial()
  hook = object => { if (object === row) for (const other of [second, last]) renderer.renderBufferDirect(camera, null, other.geometry, shadow, other, null) }
  assert.equal(picture(), 5)
  hook = () => {}
  row.count = 0
  picture()
  assert.equal(drawn.length, 3, 'nothing of an empty row')
  row.count = 3
  programs.reverse()
  assert.equal(picture(), 6, 'another program numbers its lists in another way')
  short()
  shapes.clear()
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
  assert.equal(picture(), 6, 'a new graphics card knows none of the old shapes')
  short()
  // A card that has just been lost does not say which shape is in use, so the short way has to wait.
  const { getParameter } = gl, late = box()
  late.position.x = 9
  late.updateMatrixWorld()
  scene.children.splice(1, 0, late)
  gl.getParameter = () => null
  assert.deepEqual([picture(), picture()], [3, 3])
  gl.getParameter = getParameter
  assert.deepEqual([picture(), picture()], [3, 2])
  scene.children.splice(1, 1)
  short()
  // Two of the same shape, one near and one far away, that each choose their own corners.
  const near = first.geometry.index, far = new T.BufferAttribute(near.array.slice(0, 6), 1), twins = [first, last]
  last.geometry = first.geometry
  twins.forEach((twin, i) => { twin.onBeforeRender = () => twin.geometry.setIndex(i ? far : near) })
  for (let i = 0; i < 3; i++) picture()
  assert.deepEqual([full, drawn.length], [3, 3], 'the corners of the other one are in the way')
  first.onBeforeRender = last.onBeforeRender
  picture()
  short(['drawElements', first.geometry.id, 4, 6, 'two', 0])
  // The first of its material is a long road, and no part of it is in view this time.
  const shown = list => {
    scene.children = list
    list.forEach((object, i) => { object.position.x = i })
    scene.updateMatrixWorld()
  }
  const road = box(), sign = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
  shown([sign, road, second, new T.Mesh(sign.geometry, new T.MeshBasicMaterial())])
  picture()
  assert.deepEqual([picture(), drawn.length], [3, 1])
  road.geometry.setDrawRange(Infinity, Infinity)
  assert.deepEqual([picture(), drawn.length], [2, 1])
  road.geometry.setDrawRange(0, Infinity)
  assert.deepEqual([picture(), drawn.length], [3, 1])
  // A picture that ends the short way, before one that begins with the thing that Three saw last.
  shown([first, second])
  for (let i = 0; i < 3; i++) assert.deepEqual([picture(), drawn.length], [1, 1])
})

test('a movable object is only recomputed on the frames it moves in', () => {
  const scene = new T.Scene(), post = new T.Mesh(), gull = new T.Mesh(), late = new T.Mesh()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  scene.add(post, gull)
  let count = 0
  const compose = post.updateMatrix
  for (const mesh of [post, gull]) mesh.updateMatrix = function () { count++; compose.call(this) }
  post.position.x = 4
  scene.updateMatrixWorld()
  assert.equal(count, 2)
  scene.updateMatrixWorld()
  assert.equal(count, 2)
  gull.position.y = 9
  scene.updateMatrixWorld()
  assert.equal(count, 3)
  assert.equal(gull.matrixWorld.elements[13], 9)
  gull.rotation.y = Math.PI
  scene.updateMatrixWorld()
  assert.ok(Math.abs(gull.matrixWorld.elements[0] + 1) < 1e-9)
  gull.scale.z = 2
  scene.updateMatrixWorld()
  assert.ok(Math.abs(gull.matrixWorld.elements[10] + 2) < 1e-9)
  // Taking one away and adding another shifts the list, and nothing is missed.
  scene.remove(post)
  scene.add(late)
  late.position.x = 7
  gull.position.y = 3
  scene.updateMatrixWorld()
  assert.equal(late.matrixWorld.elements[12], 7)
  assert.equal(gull.matrixWorld.elements[13], 3)
})

test('inside a group in view only what moves is recomputed, with everything it carries', () => {
  const scene = new T.Scene(), car = new T.Group(), door = new T.Group(), handle = new T.Mesh(), wheel = new T.Mesh(), seat = new T.Mesh()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  door.add(handle)
  car.add(door, wheel)
  scene.add(car)
  handle.position.x = 1
  let count = 0
  const compose = wheel.updateMatrix
  for (const o of [car, door, handle, wheel]) o.updateMatrix = function () { count++; compose.call(this) }
  const x = o => o.matrixWorld.elements[12], frame = () => (count = 0, scene.updateMatrixWorld(), count)
  assert.equal(frame(), 4)
  assert.equal(frame(), 0)
  door.position.x = 5
  assert.equal(frame(), 1)
  assert.deepEqual([x(door), x(handle), x(wheel)], [5, 6, 0])
  car.position.x = 10
  assert.equal(frame(), 1)
  assert.deepEqual([x(door), x(handle), x(wheel)], [15, 16, 10])
  handle.quaternion.set(0, 1, 0, 0)
  frame()
  assert.equal(handle.matrixWorld.elements[0], -1)
  // Something joins, something changes places, and somebody asks in between where a moved thing would be.
  car.add(seat)
  seat.position.x = 2
  door.add(wheel)
  frame()
  assert.deepEqual([x(seat), x(wheel)], [12, 15])
  wheel.position.x = 3
  wheel.updateMatrixWorld()
  wheel.position.x = 0
  frame()
  assert.equal(x(wheel), 15)
  wheel.quaternion.set(1, 0, 0, 0)
  wheel.updateWorldMatrix(true, true)
  wheel.quaternion.identity()
  frame()
  assert.equal(wheel.matrixWorld.elements[5], 1, 'a pose that was only tried out leaves no trace')
  car.visible = false
  frame()
  handle.scale.x = 4
  frame()
  handle.scale.x = 1
  car.visible = true
  frame()
  assert.equal(handle.matrixWorld.elements[0], -1)
})

test('hidden groups take turns, and stand where they were moved to once they are shown', () => {
  const scene = new T.Scene(), fixed = new T.Mesh()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  const shops = [1, 2, 3].map(i => {
    const shop = new T.Group(), shelf = new T.Group(), ware = new T.Mesh()
    shelf.add(ware)
    shop.add(shelf)
    shop.position.x = i * 10
    shop.visible = false
    scene.add(shop)
    return { shop, x: () => ware.matrixWorld.elements[12], shelf }
  })
  fixed.matrixAutoUpdate = false
  shops[2].shelf.add(fixed)
  scene.updateMatrixWorld()
  assert.deepEqual(shops.map(s => s.x()), [10, 20, 30], 'all are visited at first, for whoever asks where they are')
  for (const { shop } of shops) shop.position.x += 5
  scene.updateMatrixWorld()
  assert.equal(shops.filter(s => s.x() % 10 === 5).length, 1, 'then one a frame')
  scene.updateMatrixWorld()
  scene.updateMatrixWorld()
  assert.deepEqual(shops.map(s => s.x()), [15, 25, 35])
  shops[2].shop.position.x = 90
  shops[2].shop.visible = true
  scene.updateMatrixWorld()
  assert.equal(shops[2].x(), 90)
  assert.equal(fixed.matrixWorld.elements[12], 90)
  for (const { shop } of shops) shop.position.x = 7
  scene.updateMatrixWorld(true)
  assert.deepEqual(shops.map(s => s.x()), [7, 7, 7], 'and all of them when asked')
})

test('a hidden part of a group in view waits, and is in place as soon as it is shown', () => {
  const scene = new T.Scene(), shop = new T.Group(), shelf = new T.Group(), ware = new T.Mesh()
  scene.matrixAutoUpdate = false
  skipStill(scene)
  shelf.visible = false
  shelf.add(ware)
  shop.add(shelf)
  scene.add(shop)
  scene.updateMatrixWorld()
  shop.position.x = 4
  ware.position.x = 1
  scene.updateMatrixWorld()
  shelf.visible = true
  scene.updateMatrixWorld()
  assert.equal(ware.matrixWorld.elements[12], 5)
  shelf.visible = false
  scene.updateMatrixWorld()
  shop.position.x = 8
  for (let i = 0; i < 33; i++) scene.updateMatrixWorld()
  assert.equal(ware.matrixWorld.elements[12], 9, 'whoever asks where it is gets an answer that is half a second old at most')
})

test('houses settling together do not scan the whole town in one frame', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const renderer = { shadowMap: { enabled: false }, renderLists: {} }
  scene.matrixAutoUpdate = false
  const houses = new T.Group()
  houses.position.z = -5
  scene.add(houses)
  const blocks = Array.from({ length: 48 }, (_, i) => {
    const geometry = new T.BufferGeometry(), count = i === 3 ? 50000 : 10000
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * count), 3))
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1)
    const mesh = new T.Mesh(geometry)
    if (i < 16) houses.add(mesh)
    else {
      mesh.position.z = -5
      scene.add(mesh)
    }
    return geometry
  })
  skipStill(scene)(renderer)
  let measured = 0, busiest = 0
  for (let i = 0; i < 160; i++) {
    scene.updateMatrixWorld()
    scene.onBeforeRender(renderer, scene, camera)
    assert.equal(scene.children.length, 33, 'the larger bounds keep the houses in view while waiting')
    scene.onAfterRender(renderer)
    const total = blocks.filter(g => g.boundingBox).length
    busiest = Math.max(busiest, total - measured)
    measured = total
  }
  assert.equal(measured, blocks.length, 'even a shape larger than the allowance gets a turn')
  assert.ok(busiest <= 3, String(busiest))
})

test('a mesh at rest is asked in turns, and in every frame once it has moved', () => {
  const scene = new T.Scene(), gate = new T.Mesh(), lamp = new T.PointLight(), sky = new T.Mesh(), hidden = new T.Mesh()
  scene.matrixAutoUpdate = false
  sky.frustumCulled = hidden.visible = false
  skipStill(scene)
  scene.add(gate, lamp, sky, hidden)
  const x = o => o.matrixWorld.elements[12]
  for (let i = 0; i < 200; i++) scene.updateMatrixWorld()
  for (const o of scene.children) o.position.x = 3
  scene.updateMatrixWorld()
  assert.deepEqual([lamp, sky, hidden].map(x), [3, 3, 3])
  for (let i = 0; i < 7; i++) scene.updateMatrixWorld()
  assert.equal(x(gate), 3)
  for (let i = 0; i < 200; i++) scene.updateMatrixWorld()
  gate.position.x = 6
  scene.updateMatrixWorld()
  assert.equal(x(gate), 6)
  // Something fixed that is flagged waits for its turn once, and never again.
  const wall = new T.Mesh()
  wall.matrixAutoUpdate = false
  scene.add(wall)
  for (let i = 0; i < 200; i++) scene.updateMatrixWorld()
  wall.matrix.setPosition(2, 0, 0)
  wall.matrixWorldNeedsUpdate = true
  for (let i = 0; i < 8; i++) scene.updateMatrixWorld()
  assert.equal(x(wall), 2)
  for (let i = 0; i < 200; i++) scene.updateMatrixWorld()
  for (const to of [4, 5]) {
    wall.matrix.setPosition(to, 0, 0)
    wall.matrixWorldNeedsUpdate = true
    scene.updateMatrixWorld()
    assert.equal(x(wall), to)
  }
})

test('whatever stood empty takes its first children at any moment, and they are in place at once', () => {
  // The frame at which something comes to rest matters, so try them all, well past the second rest.
  for (let wait = 1; wait <= 130; wait++) {
    const scene = new T.Scene(), old = new T.Group(), empty = new T.Group(), post = new T.Mesh(), late = new T.Group()
    scene.matrixAutoUpdate = false
    old.add(new T.Mesh())
    scene.add(empty, post, old)
    skipStill(scene)
    for (let i = 0; i < 60; i++) scene.updateMatrixWorld()
    // One more group comes to stand where another, already looked into, has been.
    scene.remove(old)
    scene.add(late)
    for (let i = 0; i < wait; i++) scene.updateMatrixWorld()
    const parts = [empty, post, late].map(o => {
      const part = new T.Mesh()
      part.position.x = 5
      o.add(part)
      return part
    })
    for (let i = 0; i < 3; i++) {
      scene.updateMatrixWorld()
      assert.deepEqual(parts.map(o => o.matrixWorld.elements[12]), [5, 5, 5], `after ${wait} frames`)
    }
  }
})

test('a group in which nothing moves rests as a whole, and wakes for whatever is shown or moved in it', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.6, .1, 400), shape = new T.BoxGeometry()
  scene.matrixAutoUpdate = false
  const renderer = { shadowMap: { enabled: false }, renderLists: {} }
  skipStill(scene)(renderer)
  const shop = new T.Group(), sign = new T.Mesh(shape), shelf = new T.Group(), ware = new T.Mesh(shape), door = new T.Mesh(shape)
  const lamps = new T.Group(), bulb = new T.Mesh(shape)
  shape.computeBoundingSphere()
  shelf.visible = false
  shelf.add(ware)
  shop.add(sign, shelf, door)
  shop.position.z = 50
  lamps.add(bulb, new T.PointLight())
  lamps.position.z = 50
  scene.add(camera, shop, lamps)
  let count = 0
  const compose = door.updateMatrix, x = o => o.matrixWorld.elements[12]
  function frame(times = 1) {
    let given
    for (let i = 0; i < times; i++) {
      scene.updateMatrixWorld()
      scene.onBeforeRender(renderer, scene, camera, null)
      given = [...scene.children]
      scene.onAfterRender(renderer, scene, camera)
    }
    return given
  }
  assert.ok(frame().includes(shop))
  const at = frame(200)
  assert.ok(!at.includes(shop), 'behind the back it is left out as a whole')
  assert.ok(at.includes(lamps), 'light reaches around the corner')
  camera.rotation.y = Math.PI
  assert.ok(frame().includes(shop))
  camera.rotation.y = 0
  // Whoever asks where a hidden ware is gets an answer that is half a second old at most.
  ware.position.x = 5
  frame(33)
  assert.equal(x(ware), 5)
  const still = new T.Group(), part = new T.Mesh(shape), inside = new T.Group(), jar = new T.Mesh(shape)
  inside.visible = false
  inside.add(jar)
  still.add(part, inside)
  scene.add(still)
  frame(100)
  jar.position.x = 3
  inside.visible = true
  const given = frame()
  assert.equal(x(jar), 3, 'what is shown is in place at once')
  assert.ok(given.includes(still))
  // The first move may take eight frames to be seen, all others show at once.
  frame(100)
  door.updateMatrix = function () { count++; compose.call(this) }
  door.position.x = 1
  frame(8)
  assert.equal(x(door), 1)
  frame(100)
  door.position.x = 2
  frame()
  assert.equal(x(door), 2)
  assert.equal(count, 2)
})

test('a shop goes on resting after its room has been furnished, and the room is in place as soon as it is shown', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.6, .1, 400), shape = new T.BoxGeometry()
  scene.matrixAutoUpdate = false
  const renderer = { shadowMap: { enabled: false }, renderLists: {} }
  // A house stands in front of everything.
  skipStill(scene)(renderer, { revision: 1, hidden: () => true })
  shape.computeBoundingSphere()
  scene.add(camera)
  // The room comes before the shop has come to rest or after that, out of sight or before somebody's eyes.
  // A flat lies deeper inside its house.
  for (const wait of [20, 41, 100, 102]) for (const way of ['unseen', 'seen', 'deep inside']) {
    const shop = new T.Group(), hall = new T.Group(), room = new T.Group(), goods = new T.Mesh(shape), told = `${way}, after ${wait} frames`
    const drawn = (frames, move = 0) => {
      let given
      for (let i = 0; i < frames; i++) {
        goods.position.y += move
        scene.updateMatrixWorld()
        scene.onBeforeRender(renderer, scene, camera, null)
        given = scene.children.includes(shop)
        scene.onAfterRender(renderer, scene, camera)
      }
      return given
    }
    hall.add(new T.Mesh(shape))
    shop.add(new T.Mesh(shape), hall)
    shop.position.set(2, 0, -50)
    scene.add(shop)
    drawn(wait)
    room.add(goods)
    room.visible = way === 'seen'
    ;(way === 'deep inside' ? hall : shop).add(room)
    if (!room.visible) {
      assert.equal(drawn(60), false, told)
      assert.equal(drawn(60, .1), false, 'nobody sees what stirs in there')
      room.visible = true
    }
    goods.position.x = 3
    assert.equal(drawn(1), true, told)
    assert.equal(goods.matrixWorld.elements[12], 5, told)
    assert.equal(drawn(60), false, 'it rests again with the room in it')
    assert.equal(drawn(60, .1), true, 'something moves in it')
    scene.remove(shop)
  }
})

test('a shadow refresh still filters the eye and restores offscreen casters before the sun', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 100)
  const renderLists = WebGLRenderLists()
  const renderer = { renderLists, shadowMap: { enabled: true, needsUpdate: true, autoUpdate: false } }
  const behind = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial()), near = behind.clone()
  behind.geometry.computeBoundingSphere()
  behind.position.z = 30
  near.position.z = -10
  behind.castShadow = near.castShadow = true
  scene.matrixAutoUpdate = false
  scene.add(camera, behind, near)
  const all = scene.children
  skipStill(scene)(renderer)
  function draw() {
    scene.updateMatrixWorld()
    scene.onBeforeRender(renderer, scene, camera)
    const given = scene.children.map(child => child.id)
    const list = renderer.renderLists.get(scene, 0)
    list.init()
    list.finish()
    assert.equal(scene.children, all, 'full scene is back before shadowMap.render')
    assert.ok(scene.children.includes(behind) && behind.castShadow)
    scene.onAfterRender(renderer, scene, camera)
    return given
  }
  for (let i = 0; i < 60; i++) draw()
  assert.deepEqual(draw(), [camera.id, near.id])
  renderer.shadowMap.needsUpdate = false
  renderer.shadowMap.autoUpdate = true
  assert.deepEqual(draw(), [camera.id, near.id])
  // Losing the WebGL context can replace the list with one without the hook.
  renderer.renderLists = WebGLRenderLists()
  assert.deepEqual(draw(), all.map(child => child.id))
})

test('a drawing is given only what can be in view, and the scene gets its whole list back', () => {
  let seed = 11
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1.6, .1, 400), frustum = new T.Frustum(), view = new T.Matrix4()
  scene.matrixAutoUpdate = false
  const renderer = { shadowMap: { enabled: true, autoUpdate: false, needsUpdate: false }, renderLists: {} }
  let asked = 0
  scene.onBeforeRender = () => { asked++ }
  skipStill(scene)(renderer)
  const shape = new T.BoxGeometry(4, 3, 5), low = new T.Vector3(), row = new T.InstancedMesh(shape, new T.MeshBasicMaterial(), 2)
  for (let i = 0; i < 300; i++) {
    const mesh = new T.Mesh(shape)
    if (i % 3) mesh.position.set(300 * rand() - 150, 10 * rand(), 300 * rand() - 150)
    mesh.rotation.y = rand()
    mesh.scale.setScalar(1 + rand())
    if (i % 3 === 0) {
      mesh.rotation.y = 0
      mesh.scale.setScalar(1)
      low.set(300 * rand() - 150, 0, 300 * rand() - 150)
      cullByBox(mesh, new T.Box3(low.clone(), low.clone().addScalar(9)))
    }
    if (i % 3 < 2) {
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
    }
    mesh.visible = i % 5 > 0
    scene.add(mesh)
  }
  row.setMatrixAt(0, new T.Matrix4())
  row.setMatrixAt(1, new T.Matrix4().setPosition(3, 0, 0))
  row.computeBoundingSphere()
  row.matrixAutoUpdate = false
  const lamp = new T.PointLight(), sky = new T.Mesh(shape), group = new T.Group(), all = scene.children
  sky.frustumCulled = false
  sky.position.y = lamp.position.y = 9000
  scene.add(camera, lamp, sky, group, row)
  const count = all.length
  function draw(eye = camera) {
    scene.updateMatrixWorld()
    scene.onBeforeRender(renderer, scene, eye, null)
    const given = scene.children
    return given
  }
  const inView = mesh => {
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    return mesh.intersectsFrustum(frustum)
  }
  let left = 0
  for (let i = 0; i < 90; i++) {
    camera.position.set(100 * rand() - 50, 2, 100 * rand() - 50)
    camera.rotation.y = 6.28 * rand()
    const given = new Set(draw())
    for (const o of all) {
      if (o.visible && (!o.isMesh || !o.frustumCulled || inView(o))) assert.ok(given.has(o))
      else if (i > 60 && given.has(o)) left++
    }
    assert.ok([camera, lamp, sky, group].every(o => given.has(o)))
    scene.onAfterRender(renderer, scene, camera)
    assert.equal(scene.children, all)
  }
  assert.equal(left, 0, 'nothing hidden or out of view is left once all are at rest')
  assert.equal(asked, 90, 'whoever listened before still does')
  // The sun needs all of them, and so does a mirror that draws the scene in the middle of a drawing.
  renderer.shadowMap.needsUpdate = true
  assert.equal(draw(), all)
  scene.onAfterRender(renderer, scene, camera)
  renderer.shadowMap.needsUpdate = false
  const outer = draw(), short = outer.length
  assert.ok(short < count / 2)
  const back = camera.clone()
  back.rotation.y += Math.PI
  back.updateMatrixWorld()
  const mirrored = [...draw(back)]
  assert.ok(mirrored.some(o => all.includes(o) && o.isMesh && !inView(o)))
  scene.onAfterRender(renderer, scene, back)
  scene.onAfterRender(renderer, scene, camera)
  assert.equal(scene.children, all)
  assert.equal(all.length, count)
  // A part that is drawn on its own stays as it is.
  const part = [all[0]]
  scene.children = part
  scene.matrixWorldAutoUpdate = false
  scene.onBeforeRender(renderer, scene, camera, null)
  assert.equal(scene.children, part)
  scene.onAfterRender(renderer, scene, camera)
  assert.equal(scene.children, part)
  scene.children = all
  scene.matrixWorldAutoUpdate = true
  // A layer that keeps changing its extent is asked anew each time.
  camera.position.set(0, 0, 0)
  camera.rotation.y = 0
  for (const x of [900, 0, 900, 0]) {
    row.setMatrixAt(1, new T.Matrix4().setPosition(x, 0, -20))
    row.setMatrixAt(0, new T.Matrix4().setPosition(x, 0, -20))
    row.computeBoundingSphere()
    let given
    for (let i = 0; i < 9; i++) {
      given = draw()
      scene.onAfterRender(renderer, scene, camera)
    }
    if (!x) assert.ok(given.includes(row))
  }
})

test('what is at rest and on the graphics card goes straight into the list of what is drawn, as long as nothing about it changes', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 400), items = [], list = { push: (...item) => items.push(item), finish() {} }
  scene.matrixAutoUpdate = false
  const renderer = { shadowMap: { enabled: false }, renderLists: { get: () => list } }, lists = renderer.renderLists
  skipStill(scene)(renderer)
  const shape = () => {
    const box = new T.BoxGeometry(4, 3, 5)
    box.computeBoundingSphere()
    return box
  }
  const plain = () => new T.MeshBasicMaterial(), box = () => new T.Mesh(shape(), plain())
  const things = { camera, wall: box(), row: new T.InstancedMesh(shape(), plain(), 1), post: box(), pair: new T.Group(), painted: new T.Mesh(shape(), [plain()]), far: box(), sign: box() }
  const { wall, row, post, pair, painted, far, sign } = things
  row.setMatrixAt(0, new T.Matrix4().makeTranslation(-2, 0, -9))
  row.computeBoundingSphere()
  wall.position.set(3, 1, -30)
  wall.rotation.y = .4
  post.position.z = pair.position.z = painted.position.z = -20
  far.position.z = 90
  sign.geometry.translate(0, 1, -60).computeBoundingSphere()
  cullByBox(sign, new T.Box3().setFromObject(sign))
  for (const mesh of [wall, row, painted, far, sign]) {
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
  }
  pair.add(box())
  for (const [name, thing] of Object.entries(things)) scene.add(Object.assign(thing, { name }))
  camera.position.set(1, 2, 3)
  // What Three is given, and what goes straight into its list.
  const frame = (count = 1) => {
    let given
    for (let i = 0; i < count; i++) {
      camera.updateMatrixWorld()
      scene.updateMatrixWorld()
      scene.onBeforeRender(renderer, scene, camera, null)
      given = scene.children.map(o => o.name).join(' ')
      items.length = 0
      lists.get().finish()
      scene.onAfterRender(renderer, scene, camera)
    }
    return [given, items.map(([o]) => o.name).join(' ')]
  }
  assert.deepEqual(frame(60), ['camera wall row post pair painted sign', ''], 'Three has to send all of them first')
  for (const { geometry } of [wall, row, post, pair.children[0], painted, sign]) hush(geometry)
  assert.deepEqual(frame(), ['camera row pair painted', 'wall post sign'], 'the places of the copies are yet to be sent')
  row.instanceMatrix.onUploadCallback()
  assert.deepEqual(frame(), ['camera pair painted', 'wall row post sign'])
  const view = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  for (const [object, geometry, material, order, z, group, eye] of items) {
    const { x, y, z: along } = (object.boundingSphere ?? object.geometry.boundingSphere).center
    assert.ok(geometry === object.geometry && material === object.material && order === 0 && group === null && eye === camera)
    assert.equal(z, new T.Vector4(x, y, along, 1).applyMatrix4(object.matrixWorld).applyMatrix4(view).z)
  }
  lists.get().finish()
  assert.equal(items.length, 4, 'a picture of something else gets none of them')
  // Nobody sees these.
  wall.visible = false
  row.layers.set(3)
  sign.material.visible = false
  assert.deepEqual(frame(), ['camera pair painted', 'post'])
  wall.visible = sign.material.visible = true
  row.layers.set(0)
  // Three sends every change, and has to follow whatever moves.
  row.instanceMatrix.needsUpdate = true
  wall.geometry.attributes.uv.needsUpdate = true
  post.position.x = 1
  assert.deepEqual(frame(8), ['camera wall row post pair painted', 'sign'])
  row.instanceMatrix.onUploadCallback()
  assert.deepEqual(frame(), ['camera wall post pair painted', 'row sign'])
  row.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3), 3)
  assert.deepEqual(frame(), ['camera wall row post pair painted', 'sign'])
  row.instanceColor.onUploadCallback()
  assert.deepEqual(frame(), ['camera wall post pair painted', 'row sign'])
  row.dispose()
  assert.deepEqual(frame(), ['camera wall row post pair painted', 'sign'])
  // After the browser has lost the graphics card Three makes new lists, and nobody listens to those.
  renderer.renderLists = { get: () => list }
  assert.deepEqual(frame(), ['camera wall row post pair painted sign', ''])
})

test('a drawing leaves out whatever rests behind a hill, but not in a mirror or after it has moved', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90, 1, .1, 2000), heights = new Int16Array(201 ** 2)
  heights.fill(1000, 79 * 201, 83 * 201)
  scene.matrixAutoUpdate = false
  let target = null
  const renderer = { shadowMap: { enabled: true, autoUpdate: false, needsUpdate: false }, renderLists: {}, getRenderTarget: () => target }
  const shape = () => {
    const box = new T.BoxGeometry(60, 4, 4)
    box.computeBoundingSphere()
    return box
  }
  const single = new T.Mesh(shape()), pair = new T.Group(), near = new T.Mesh(shape()), tower = new T.Mesh(shape()), swaying = new T.Mesh(shape()), placed = new T.Mesh(shape())
  single.position.set(0, 2, -200)
  pair.position.set(0, 2, -230)
  pair.add(new T.Mesh(shape()), new T.Mesh(shape()))
  near.position.set(0, 2, -50)
  tower.position.set(0, 60, -200)
  // Its shader may take it anywhere inside this ball.
  swaying.geometry.boundingSphere.radius = 50
  swaying.position.set(0, 2, -210)
  // This one is only moved by whoever puts it somewhere.
  placed.matrixAutoUpdate = false
  placed.matrix.setPosition(0, 2, -220)
  placed.matrixWorldNeedsUpdate = true
  scene.add(camera, single, pair, near, tower, swaying, placed)
  const draw = skipStill(scene), sun = new T.DirectionalLight(), hills = ridgeCulling(scene, renderer, sun, heights)
  draw(renderer, hills.land)
  camera.position.y = 2
  const frame = (count = 1) => {
    let given
    for (let i = 0; i < count; i++) {
      camera.updateMatrixWorld()
      hills(camera.position)
      scene.updateMatrixWorld()
      scene.onBeforeRender(renderer, scene, camera, target)
      given = [...scene.children]
      scene.onAfterRender(renderer, scene, camera)
    }
    return given
  }
  frame(60)
  assert.deepEqual(frame(), [camera, near, tower, swaying])
  target = {}
  assert.deepEqual(frame(), [camera, single, pair, near, tower, swaying, placed], 'the lake shows them from below')
  target = null
  single.position.y = 60
  pair.position.y = 60
  const later = frame(8)
  assert.ok(later.includes(single) && later.includes(pair), 'what has risen above the hill is seen')
  assert.ok(!later.includes(placed))
  placed.matrix.setPosition(0, 60, -220)
  placed.matrixWorldNeedsUpdate = true
  assert.ok(frame(8).includes(placed), 'so is what somebody has put on top, although the walker has not taken a step')
  hills(null)
  camera.position.y = 400
  camera.rotation.x = -1
  scene.updateMatrixWorld()
  scene.onBeforeRender(renderer, scene, camera, target)
  assert.equal(scene.children.length, 7, 'the view from above has no hills in the way')
})

test('a shape that is worked out on approach is drawn at once, wherever it turns out to be', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 2000)
  scene.matrixAutoUpdate = false
  const renderer = { shadowMap: { enabled: false }, renderLists: {} }, reeds = new T.Mesh(laterShape()), lilies = new T.Mesh(laterShape())
  assert.ok(reeds.geometry.attributes.position.count, 'without points it would need another program')
  // Three does this when it sends a shape to the graphics card in advance.
  for (const { geometry } of [reeds, lilies]) if (!geometry.boundingSphere) geometry.computeBoundingSphere()
  reeds.matrixAutoUpdate = false
  reeds.visible = lilies.visible = false
  scene.add(camera, reeds, lilies)
  skipStill(scene)(renderer)
  const frame = () => {
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    scene.onBeforeRender(renderer, scene, camera, null)
    const given = [...scene.children]
    scene.onAfterRender(renderer, scene, camera)
    return given
  }
  camera.position.set(500, 0, 500)
  for (let i = 0; i < 100; i++) frame()
  for (const mesh of [reeds, lilies]) {
    mesh.visible = true
    mesh.geometry = new T.BoxGeometry(4, 4, 4).translate(500, 0, 400)
    mesh.geometry.computeBoundingSphere()
  }
  for (let i = 0; i < 100; i++) {
    const given = frame()
    assert.ok(given.includes(reeds) && given.includes(lilies), `frame ${i}`)
  }
})

test('packed boxes give the same answer as three for any view, also for a box that was moved', () => {
  let seed = 5
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const camera = new T.PerspectiveCamera(60, 1.6, .1, 400), frustum = new T.Frustum(), view = new T.Matrix4()
  // More of them than the table has room for at first.
  const meshes = Array.from({ length: 2300 }, () => {
    const mesh = new T.Mesh(), low = new T.Vector3(600 * rand() - 300, 40 * rand() - 20, 600 * rand() - 300)
    const box = new T.Box3(low, low.clone().add(new T.Vector3(60 * rand(), 20 * rand(), 60 * rand())))
    if (rand() < .1) mesh.matrixWorld.makeTranslation(90 * rand(), 0, 90 * rand())
    cullByBox(mesh, box)
    return { mesh, box }
  })
  let shown = 0
  for (let i = 0; i < 12; i++) {
    camera.position.set(200 * rand() - 100, 10 * rand(), 200 * rand() - 100)
    camera.rotation.set(rand() - .5, 6.28 * rand(), 0, 'YXZ')
    camera.far = 100 + 100 * i
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { mesh, box } of meshes) {
      const seen = frustum.intersectsBox(box.clone().applyMatrix4(mesh.matrixWorld))
      shown += seen
      assert.equal(mesh.intersectsFrustum(frustum), seen)
    }
  }
  assert.ok(shown > 1000)
})

test('of the things carried by the camera, the shown ones follow it', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), cup = new T.Group(), rim = new T.Mesh()
  const others = [new T.Group(), new T.Group(), new T.Group()]
  scene.matrixAutoUpdate = false
  skipStill(scene)
  skipHidden(camera)
  cup.add(rim)
  cup.position.z = -1
  for (const other of others) other.visible = false
  camera.add(cup, ...others)
  scene.add(camera)
  camera.position.x = 3
  scene.updateMatrixWorld()
  assert.deepEqual([rim.matrixWorld.elements[12], rim.matrixWorld.elements[14]], [3, -1])
  assert.equal(others.filter(o => o.matrixWorld.elements[12] === 3).length, 1)
  assert.equal(camera.matrixWorldInverse.elements[12], -3)
  assert.deepEqual(camera.children, [cup, ...others])
  camera.position.x = 4
  for (const other of others) other.visible = true
  scene.updateMatrixWorld()
  assert.deepEqual(others.map(o => o.matrixWorld.elements[12]), [4, 4, 4])
})

test('a dense field on negative coordinates separates into bounded draws without losing stones', () => {
  const scene = new T.Scene()
  const stones = Array.from({ length: 3600 }, (_, i) => [
    new T.Matrix4().setPosition(-940 + i % 60 * 15, 0, -940 + Math.floor(i / 60) * 15),
  ])
  graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => true }, stones)
  const fields = scene.children.filter(m => m.castShadow)
  assert.equal(fields.length, 4)
  assert.equal(fields.reduce((n, m) => n + m.count, 0), stones.length)
  const points = new Set(), point = new T.Vector3(), matrix = new T.Matrix4()
  for (const mesh of fields) {
    assert.ok(mesh.boundingBox.getSize(point).length() < 700)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      point.setFromMatrixPosition(matrix)
      assert.ok(mesh.boundingBox.containsPoint(point))
      points.add(point.x + ',' + point.z)
    }
  }
  assert.equal(points.size, stones.length)
})

test('a distant group of stones leaves out the ones under a pixel wide, never from the shadows', () => {
  const scene = new T.Scene()
  const at = (x, size) => [new T.Matrix4().makeScale(size, size, size).setPosition(x, 0, 0)]
  graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => true }, Array.from({ length: 60 }, (_, i) => at(-1890 + i, i % 2 ? .8 : 5)))
  const camera = new T.PerspectiveCamera(75, 1.6, .5, 6300)
  for (const mesh of scene.children.filter(m => m.castShadow)) {
    const total = mesh.count
    camera.position.set(-1890, 2, 10)
    mesh.onBeforeRender({ domElement: { height: 1080 } }, scene, camera)
    assert.equal(mesh.count, total)
    camera.position.set(400, 2, 10)
    mesh.onBeforeRender({ domElement: { height: 1080 } }, scene, camera)
    const e = mesh.instanceMatrix.array
    assert.ok(mesh.count < total && mesh.count > 0, [mesh.count, total])
    for (let i = 0; i < total; i++) assert.equal(Math.abs(e[i * 16]) > 2, i < mesh.count)
    mesh.onBeforeShadow()
    assert.equal(mesh.count, total)
  }
})

test('plain stones cast the shadows and full shapes stand only around the walker', () => {
  const scene = new T.Scene()
  const at = (x, size) => [new T.Matrix4().makeScale(size, size, size).setPosition(x, 0, 0)]
  const field = graniteField(scene, { outcrops: [] }, () => 0, {}, {}, { blocked: () => false }, [
    at(0, .35), at(0, 1), at(-1500, 1),
  ])
  const near = () => field.close.reduce((sum, mesh) => sum + mesh.count, 0)
  const fixed = scene.children.filter(m => !field.close.includes(m))
  const chip = fixed.find(m => !m.castShadow), stones = fixed.filter(m => m.castShadow)
  // Sixteen slabs on the scarp and church ridge are always there.
  assert.equal(stones.reduce((sum, mesh) => sum + mesh.count, 0), 18)
  assert.ok(field.close.every(m => !m.castShadow))
  for (const mesh of stones)
    assert.ok(mesh.geometry.attributes.position.count < field.close[0].geometry.attributes.position.count / 2)
  field.showRubble(new T.Vector3(5000, 0, 5000))
  assert.equal(chip.visible, false)
  assert.equal(near(), 0)
  field.showRubble(new T.Vector3(4, 0, 4))
  assert.equal(chip.visible, true)
  assert.equal(near(), 1)
  // The chip has no detailed copy, so its plain shape must not step aside for the walker.
  const compiled = (mesh) => {
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: 'void main() {}' }
    mesh.material.onBeforeCompile(shader)
    return shader
  }
  const steps = /distance\(instanceMatrix\[3\]\.xz,zone\.xy\)<zone\.z/, far = /^#define FAR$/m
  assert.doesNotMatch(compiled(chip).vertexShader, steps)
  // Nor may it lose the fine grain that is left out of stones farther off.
  assert.doesNotMatch(compiled(chip).fragmentShader, far)
  for (const mesh of field.close) assert.doesNotMatch(compiled(mesh).fragmentShader, far)
  for (const mesh of stones) {
    const { vertexShader, fragmentShader } = compiled(mesh)
    assert.match(vertexShader, steps)
    assert.match(fragmentShader, far)
    assert.ok(mesh.geometry.index, 'neighbouring triangles share their corners')
  }
  assert.ok(.35 < rubbleSize && rubbleSize < 1)
  field.showRubble(new T.Vector3(-1500, 0, 20))
  assert.equal(near(), 1)
  assert.equal(chip.visible, false)
})

test('weather and lightning reuse shadow depths and retain water visibility results', () => {
  const shadow = { needsUpdate: false }, calls = []
  const update = skyUpdates({ refresh: () => calls.push('full'), relight: () => calls.push('light') }, shadow)
  const state = { timeOfDay: 'daytime', weather: 'clear', event: 'none', season: 1 }
  assert.ok(update(state, 0))
  assert.deepEqual(calls.splice(0), ['full'])
  shadow.needsUpdate = false
  for (const weather of ['rain', 'snow', 'mist', 'overcast', 'clear', 'thunderstorm']) {
    state.weather = weather
    assert.equal(update(state, 0), false)
    assert.equal(update(state, 0), false)
    assert.deepEqual(calls.splice(0), ['light'])
  }
  for (const flash of [1, .95, .4, 0]) assert.equal(update(state, flash), false)
  assert.deepEqual(calls.splice(0), ['light', 'light', 'light'])
  assert.equal(shadow.needsUpdate, false)
  state.timeOfDay = 'night'
  assert.ok(update(state, 0))
  state.season = 3
  update(state, 0)
  state.event = 'new-year'
  update(state, 0)
  assert.ok(shadow.needsUpdate)
  assert.deepEqual(calls, ['light', 'full', 'full'])
})

test('each tree sheet is photographed once, and the leafless one waits until it is needed', () => {
  let target = 'the screen', drawn = 0, blurred = 0
  const renderer = {
    autoClear: true, getRenderTarget: () => target, getClearColor: colour => colour.set(0x123456), getClearAlpha: () => .5,
    setRenderTarget: next => { target = next }, setClearColor: (colour, alpha) => { renderer.background = [colour, alpha] }, clear() {},
    render(scene) {
      const { geometry } = scene.children[0]
      if (geometry.isInstancedBufferGeometry) {
        const source = originals.get(geometry.attributes.position)
        assert.ok(source.boundingSphere, 'the tree is measured before upload')
        assert.equal(geometry.boundingSphere, source.boundingSphere, 'printing never needs those corners back')
      }
      drawn++
      if (target.texture.generateMipmaps) blurred++
    },
  }
  const shapes = Array.from({ length: 15 }, (_, type) => treeShape(type))
  const originals = new Map(shapes.map(shape => [shape.attributes.position, shape]))
  const views = treeViews({ vertexShader: '', fragmentShader: '', uniforms: {}, shapes, small: true })
  const pictures = bare => forms.reduce((n, form, i) => n + (bare && !form.sheds ? 0 : form.kinds.length * viewsOf(i)), 0)
  assert.equal(views.take(renderer), true)
  // Every picture is drawn large and then printed on the sheet.
  assert.equal(drawn, 2 * pictures(false))
  assert.equal(views.take(renderer), false)
  assert.equal(views.take(renderer, true), true)
  assert.equal(views.take(renderer, true), false)
  assert.equal(drawn, 2 * (pictures(false) + pictures(true)))
  assert.equal(blurred, 2, 'the smaller copies are made once for each sheet')
  views.forget()
  assert.equal(views.take(renderer), true, 'a lost graphics card asks for new pictures')
  assert.deepEqual([target, renderer.autoClear, renderer.background[1]], ['the screen', true, .5])
  // The solid trees keep their own shapes.
  for (const { type } of forms) assert.ok(shapes[type].attributes.position.count && shapes[type].index)
})

test('leafless trees take one shape per frame until the weather needs them', () => {
  const shapes = Array.from({ length: 15 }, (_, type) => treeShape(type))
  const views = treeViews({ vertexShader: '', fragmentShader: '', uniforms: {}, shapes, small: false })
  const frames = [], schedule = fn => frames.push(fn)
  let target = null, drawn = 0, finished = 0
  const renderer = {
    autoClear: true, getRenderTarget: () => target, getClearColor: colour => colour.set(0x123456), getClearAlpha: () => .5,
    setRenderTarget: next => { target = next }, setClearColor: (_, alpha) => { renderer.alpha = alpha }, clear() {},
    render() { drawn++; if (target.texture.generateMipmaps) finished++ },
  }
  const expected = forms.flatMap((form, i) => form.sheds ? form.kinds.map(() => 2 * viewsOf(i)) : [])
  const warm = () => views.prepare(renderer, schedule)
  warm()
  warm()
  assert.equal(drawn, 0)
  for (const count of expected) {
    const before = drawn
    assert.equal(frames.length, 1)
    frames.shift()()
    assert.equal(drawn - before, count)
    assert.deepEqual([target, renderer.autoClear, renderer.alpha], [null, true, .5])
  }
  assert.equal(finished, 1)
  assert.equal(views.take(renderer, true), false)
  assert.equal(frames.length, 0)
  const total = drawn
  views.forget()
  warm()
  frames.shift()()
  assert.equal(views.take(renderer, true), true, 'finish the rest immediately on a season change')
  frames.shift()()
  assert.equal(drawn, total * 2)
  assert.equal(finished, 2)
  views.forget()
  warm()
  frames.shift()()
  views.forget()
  frames.shift()()
  assert.equal(drawn, total * 2 + expected[0], 'old work stops after context loss')
  assert.equal(views.take(renderer, true), true)
  assert.equal(drawn, total * 3 + expected[0])
})

test('the pictures of distant trees fill separate cells and hold the whole tree from every side', () => {
  for (const bare of [false, true]) {
    const [width, height] = sheetSize(bare), cells = []
    for (const [i, form] of forms.entries()) for (const sort of form.kinds.keys()) for (let view = 0; view < viewsOf(i); view++) {
      if (bare && !form.sheds) continue
      const [x, y, w, h] = cellOf(i, view, bare, sort)
      assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${form.type} ${view}`)
      for (const [a, b, c, d] of cells) assert.ok(x >= a + c || a >= x + w || y >= b + d || b >= y + h, `${form.type} ${view}`)
      cells.push([x, y, w, h])
    }
  }
  for (const { type } of forms) {
    const shape = treeShape(type), { x: reach, y: low, z: high } = frameOf(shape), { position } = shape.attributes
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.hypot(position.getX(i), position.getZ(i)) < reach)
      assert.ok(position.getY(i) > low && position.getY(i) < high)
    }
  }
})

test('water reuses short steps and small turns only until the next climb, zoom or refresh', () => {
  const camera = new T.PerspectiveCamera(70)
  const last = camera.matrixWorld.clone()
  function step(x, y = 0, angle = 0, age = 0.017) {
    camera.position.set(x, y, 0)
    camera.rotation.y = angle
    camera.updateMatrixWorld()
    return reuseReflection(last, camera, age)
  }
  assert.equal(step(0.15), true)
  assert.equal(step(0.4), false)
  assert.equal(step(0.05, 0.1), false)
  // The reflection is drawn wider than the view, so a slight turn still fits in it.
  assert.equal(step(0.05, 0, 0.06), true)
  assert.equal(step(0.05, 0, -0.06), true)
  camera.rotation.x = 0.12
  assert.equal(step(0.05), false)
  camera.rotation.x = 0
  assert.equal(step(0.05, 0, 0, 0.08), false)
  camera.fov = 15
  camera.updateProjectionMatrix()
  assert.equal(step(0.15), false)
})

test('a distant mirror tolerates a longer stride within the old projection', () => {
  const camera = new T.PerspectiveCamera(56, 2.1)
  const last = camera.matrixWorld.clone()
  camera.position.set(1.25, .065, .4)
  camera.rotation.y = .03
  camera.updateMatrixWorld()
  const reuse = (distance, age = .39, fov = 56) => reuseReflection(last, camera, age, distance, fov)
  assert.equal(reuse(170), true)
  assert.equal(reuse(40), false)
  assert.equal(reuse(170, .5), false)
  assert.equal(reuse(170, .1, 55.7), true, 'small changes from walking')
  assert.equal(reuse(170, .1, 52), false, 'a zoom refreshes the view')
  camera.rotation.y = .25
  camera.updateMatrixWorld()
  assert.equal(reuse(170), false)
  camera.rotation.y = 0
  camera.position.y = .35
  camera.updateMatrixWorld()
  assert.equal(reuse(170), false)
  camera.position.set(2, 0, 0)
  camera.updateMatrixWorld()
  assert.equal(reuse(170), false)
})

test('frozen lakes skip the reflected scene and the first thawed frame draws it again', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  camera.position.y = 30
  camera.updateMatrixWorld()
  const season = { value: new T.Vector3() }, streams = { lines: [], nearest() {} }
  const { mirrors: [lake] } = water(scene, [], null, season, false, streams, {}, null,
    { value: new T.Vector4() }, camera, { value: new T.Matrix4() }, { value: new T.Vector3() })
  scene.updateMatrixWorld()
  let draws = 0
  const gl = { createQuery() {}, getQueryParameter() { return false } }
  const renderer = {
    getContext: () => gl, getRenderTarget() {}, setRenderTarget() {},
    xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask() {} } } },
    render() { draws++ },
  }
  function draw(ice) {
    season.value.z = ice
    lake.onBeforeRender(renderer, scene, camera)
    lake.onAfterRender(renderer)
    return draws
  }
  assert.equal(draw(1), 0)
  assert.equal(draw(0), 1)
  camera.position.x += 10
  camera.updateMatrixWorld()
  assert.equal(draw(1), 1)
  assert.equal(draw(0), 2)
})

test('the lake camera follows walking, binocular and aerial detail through changes of lens at rest', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(48, 1, .5, 6300)
  camera.position.y = 30
  camera.updateMatrixWorld()
  const lake = water(scene, [], null, { value: new T.Vector3() }, true, { lines: [], nearest() {} }, {}, null,
    { value: new T.Vector4() }, camera, { value: new T.Matrix4() }, { value: new T.Vector3() })
  const [mirror] = lake.mirrors, initial = mirror.getReflectionCamera(camera)
  scene.updateMatrixWorld()
  const gl = { createQuery() {}, getQueryParameter() { return false } }
  const views = []
  const renderer = {
    getContext: () => gl, getRenderTarget() {}, setRenderTarget() {},
    xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask() {} } } },
    render(_, lens) {
      assert.equal(lens, initial, 'continue using the clone without hand props')
      views.push([lens.fov, lens.near, lens.aspect])
    },
  }
  const changes = [[72, .12, 1.6], [15, .12, 1.6], [72, .12, 1.6], [72, .5, 1.6], [72, .5, 1]]
  for (const [fov, near, aspect] of changes) {
    Object.assign(camera, { fov, near, aspect })
    camera.updateProjectionMatrix()
    const lens = camera.projectionMatrix.clone()
    for (let i = 0; i < 2; i++) {
      mirror.onBeforeRender(renderer, scene, camera)
      mirror.onAfterRender(renderer)
    }
    assert.ok(camera.projectionMatrix.equals(lens))
  }
  assert.deepEqual(views, changes)
})

test('software walking fades to reflected sky inland and draws a fresh shoreline on return', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(73, 16 / 9)
  let away = 6, overWater = false, stream, draws = 0, time = 0
  const banks = Object.assign(() => overWater, { shore: () => ({ away }) })
  const season = { value: new T.Vector3() }
  const lake = water(scene, [], null, season, true, { lines: [], nearest: () => stream }, {}, null,
    { value: new T.Vector4() }, camera, { value: new T.Matrix4() }, { value: new T.Vector3() })
  const [mirror, creek] = lake.mirrors
  const weight = mirror.material.uniforms.mirrorWeight
  assert.equal(creek.material.uniforms.mirrorWeight, weight)
  scene.updateMatrixWorld()
  camera.position.set(40, 25, 30)
  camera.updateMatrixWorld()
  const gl = { createQuery() {}, getQueryParameter() { return false } }
  const renderer = {
    getContext: () => gl, getRenderTarget() {}, setRenderTarget() {},
    xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask() {} } } },
    render() { draws++ },
  }
  function draw(state = {}, software = true, slow = false) {
    lake.tick(++time, { mode: 'walk', ...camera.position, ...state }, software ? banks : null, slow)
    mirror.onBeforeRender(renderer, scene, camera)
    mirror.onAfterRender(renderer)
    return [draws, weight.value]
  }
  season.value.z = 1
  assert.deepEqual(draw(), [0, 1])
  season.value.z = 0
  assert.deepEqual(draw({ waterLevel: 10 }, true, true), [0, 0], 'a slow thaw skips even the first mirror')
  assert.deepEqual(draw(), [1, 0], 'warm up once behind the loading screen')
  for (let i = 0; i < 4; i++) {
    camera.rotation.y += .4
    camera.updateMatrixWorld()
    lake.relight()
    assert.deepEqual(draw(), [1, 0])
  }
  away = 2.1
  draw()
  assert.equal(draws, 2)
  assert.ok(Math.abs(weight.value - .5) < .001)
  away = .5
  assert.deepEqual(draw(), [2, 1], 'same eye and mirror')
  away = 8
  assert.deepEqual(draw(), [2, 0])
  assert.deepEqual(draw({ waterLevel: 10 }), [3, 1], 'fresh even at the same pose')
  assert.deepEqual(draw(), [3, 0])
  stream = { dist: 2, width: 1.5, level: 8 }
  assert.deepEqual(draw(), [4, 1], 'at a stream')
  stream = null
  assert.deepEqual(draw(), [4, 0])
  overWater = true
  assert.deepEqual(draw(), [5, 1], 'jumping above the water')
  overWater = false
  assert.deepEqual(draw(), [5, 0])
  assert.deepEqual(draw({ mode: 'aerial' }), [6, 1])
  assert.deepEqual(draw(), [6, 0])
  assert.deepEqual(draw({}, false), [7, 1], 'hardware walk')
  season.value.z = 1
  assert.deepEqual(draw(), [7, 1])
  season.value.z = 0
  assert.deepEqual(draw(), [7, 0])
  away = 0
  assert.deepEqual(draw(), [8, 1], 'thawed shore')
  assert.deepEqual(draw({}, true, true), [8, 0], 'a slow walk uses the sky at the waterline')
  const wet = { waterLevel: 10, immersion: .8, swimPace: .6 }
  assert.deepEqual(draw(wet, true, true), [8, 0], 'no extra town draw while swimming')
  assert.deepEqual(mirror.material.uniforms.swimmer.value.toArray(), [40, 30, .8, .6])
  assert.deepEqual(draw({ mode: 'aerial' }, true, true), [9, 1], 'other views keep a fresh mirror')
  camera.position.x++
  camera.updateMatrixWorld()
  assert.deepEqual(draw(wet, false), [10, 1], 'hardware draws the reflected waterline')
  assert.deepEqual(draw(wet, false, true), [10, 0], 'a stalled desktop can use the same lighter water')
  assert.deepEqual(draw(wet, false), [11, 1], 'a recovered desktop needs a fresh scene even in place')
})

function mirrorDraws(lakes = []) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(73, 16 / 9)
  const streams = { lines: [], nearest() {} }
  const lake = water(scene, lakes, null, { value: new T.Vector3() }, false, streams, {}, null,
    { value: new T.Vector4() }, camera, { value: new T.Matrix4() }, { value: new T.Vector3() })
  const [mirror] = lake.mirrors
  scene.updateMatrixWorld()
  let draws = 0, time = 0, seen
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    createQuery: () => ({}), beginQuery(_, q) { q.seen = seen }, endQuery() {},
    getQueryParameter: (q, kind) => kind === 1 || q.seen,
  }
  const renderer = {
    getContext: () => gl, getRenderTarget() {}, setRenderTarget() {},
    xr: {}, shadowMap: {}, state: { buffers: { depth: { setMask() {} } } },
    render() { draws++ },
  }
  function render(visible = true, delta = 1) {
    seen = visible
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    time += delta
    lake.tick(time, { mode: 'walk', ...camera.position })
    mirror.onBeforeRender(renderer, scene, camera)
    mirror.onAfterRender(renderer)
    return draws
  }
  return { camera, lake, render, gl }
}

test('water at the same viewpoint needs a fresh mirror and fresh queries after a graphics reset', () => {
  const { camera, lake, render, gl } = mirrorDraws()
  camera.position.set(0, 25, 0)
  assert.equal(render(false), 1)
  const read = gl.getQueryParameter
  gl.getQueryParameter = () => assert.fail('query belongs to the previous context')
  lake.restore()
  assert.equal(render(), 2)
  gl.getQueryParameter = read
  assert.equal(render(), 2)
})

test('a density change preserves only a distant mirror and still follows the eye and light', () => {
  const { camera, lake, render } = mirrorDraws([[12, [[-60, -180], [60, -180], [60, -280], [-60, -280]], []]])
  const density = { scaleOnly: true }
  camera.position.set(0, 25, 0)
  camera.fov = 56
  assert.equal(render(), 1)
  lake.refresh(density)
  assert.equal(render(), 1)
  lake.relight()
  lake.refresh(density)
  assert.equal(render(), 2)
  camera.position.z = -179
  lake.refresh(density)
  assert.equal(render(), 3)
  lake.refresh(density)
  assert.equal(render(), 4, 'near water')
  camera.position.z = 0
  camera.fov = 35
  assert.equal(render(), 4, 'wait for water pixels after the jump inland')
  assert.equal(render(), 5)
  lake.refresh(density)
  assert.equal(render(), 6, 'zoom lens')
  camera.fov = 56
  assert.equal(render(), 7)
  lake.refresh()
  assert.equal(render(), 8, 'geometry change')
})

test('walking past distant water reuses the view through head bob but respects changes in light and lens', () => {
  const { camera, lake, render } = mirrorDraws([[12, [[-60, -180], [60, -180], [60, -280], [-60, -280]], []]])
  camera.position.set(0, 25, 0)
  camera.fov = 56
  assert.equal(render(), 1)
  for (let i = 0; i < 4; i++) {
    camera.position.x += .3
    camera.position.y = 25 + .05 * Math.cos(i)
    camera.fov = 56 + .2 * Math.sin(i)
    assert.equal(render(true, .1), 1)
  }
  assert.equal(render(true, .12), 2, 'settle at the new position')
  lake.relight()
  assert.equal(render(true, .01), 3)
  camera.near = .07
  assert.equal(render(true, .01), 4)
  camera.rotation.y = 1
  assert.equal(render(true, .01), 5)
  lake.refresh()
  assert.equal(render(true, .01), 6)
})

test('a cached courtyard mirror cannot lend its water pixels to the next visit upstairs', () => {
  const { camera, render } = mirrorDraws()
  const draw = (inside, visible) => {
    if (inside) camera.position.set(1218, 24, 97.175)
    else camera.position.set(1203.2, 20, 88.2)
    return render(visible)
  }
  assert.equal(draw(false, true), 1)
  for (let i = 0; i < 3; i++) {
    assert.equal(draw(true, false), 1, 'no mirror visible from the flat')
    assert.equal(draw(false, true), 1, 'same cached outdoor view')
  }
  assert.equal(draw(true, true), 1)
  assert.equal(draw(true, true), 2, 'a view of water through an opening still gets a mirror')
})

test('short trips upstairs and repeated turns inland wait for visible water', () => {
  const camera = new T.PerspectiveCamera(73, 16 / 9)
  const visibility = waterVisibility()
  let ready = false, water = false
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    createQuery: () => ({}), beginQuery() {}, endQuery() {},
    getQueryParameter(query, kind) {
      if (kind === 1) return ready
      assert.ok(ready)
      return water
    },
  }
  function draw(inland = true) {
    camera.updateMatrixWorld()
    const reflect = visibility.needsMirror(gl, camera, false, inland)
    visibility.begin(gl)
    visibility.end(gl)
    return reflect
  }
  camera.position.set(1203.2, 20, 88.2)
  assert.ok(draw(), 'first view')
  camera.position.set(1218, 24, 97.175)
  assert.equal(draw(), false, 'the flat is under 32 metres from the courtyard')
  for (let i = 0; i < 5; i++) {
    camera.rotation.y += .5
    assert.equal(draw(), false, 'no reply yet')
  }
  ready = true
  for (const seen of [false, false, true, false]) {
    water = seen
    camera.rotation.y += .5
    assert.equal(draw(), seen, 'a new direction must not discard each reply')
  }
  camera.position.set(1203.2, 20, 88.2)
  assert.equal(draw(), false)
  camera.rotation.y += .5
  assert.ok(draw(false), 'a turn by the shore still draws immediately')
})

test('an about-face inland waits for water in the new view, even with older replies in flight', () => {
  const camera = new T.PerspectiveCamera(56, 2), visibility = waterVisibility()
  let ready = 0, samples, issued = 0, finished = 0
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    createQuery: () => ({}),
    beginQuery(target, query) { query.samples = samples; issued++ },
    endQuery() { finished++ },
    getQueryParameter(query, what) {
      if (what === 1) return ready > 0
      assert.ok(ready-- > 0)
      return query.samples
    },
  }
  const draw = (angle, water, replies = 0, inland = true, stream = false) => {
    camera.rotation.y = angle
    camera.updateMatrixWorld()
    samples = water
    ready = replies
    const mirror = visibility.needsMirror(gl, camera, stream, inland)
    visibility.begin(gl)
    visibility.end(gl)
    return mirror
  }
  assert.ok(draw(0, true))
  assert.ok(draw(.05, true))
  assert.ok(draw(.1, true, 1))
  assert.equal(draw(Math.PI, false), false, 'the old lake is now behind us')
  assert.equal(draw(Math.PI, false, 1), false, 'one old answer')
  assert.equal(draw(Math.PI, true, 2), false, 'the other old answer and the first dry view')
  assert.equal(draw(Math.PI, true, 1), false)
  assert.ok(draw(Math.PI, true, 1), 'fresh water pixels get a reflection')
  assert.ok(draw(0, false, 0, true, true), 'a nearby stream still draws at once')
  assert.ok(draw(Math.PI, false, 0, false), 'a turn on the bank still draws at once')
  // Several shorter turns can also put the last answer behind us.
  draw(Math.PI, true, Infinity)
  assert.ok(draw(Math.PI, true, Infinity))
  assert.ok(draw(Math.PI - .6, true))
  assert.ok(draw(Math.PI - 1.2, true))
  assert.equal(draw(Math.PI - 1.8, true, 1), false)
  assert.equal(draw(Math.PI - 2.4, true, 1), false)
  assert.ok(draw(Math.PI - 2.4, true, 1), 'the next answer faces this way')
  assert.equal(issued, finished)
})

test('reflection culling never blocks on the GPU or reuses a hidden view after a large move', () => {
  let visibility = waterVisibility()
  const camera = new T.PerspectiveCamera(70)
  // `ready` is how many answers have come back.
  let ready = 0, visible = false, issued = 0, ended = 0
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    createQuery: () => ({}),
    beginQuery: () => issued++,
    endQuery: () => ended++,
    getQueryParameter(query, mode) {
      if (mode === 1) return ready > 0
      assert.ok(ready-- > 0)
      return visible
    },
  }
  const draw = (stream = false, inland = false) => {
    camera.updateMatrixWorld()
    const reflect = visibility.needsMirror(gl, camera, stream, inland)
    visibility.begin(gl, camera)
    visibility.end(gl)
    return reflect
  }
  // A graphics card that has not answered yet is asked four times at most.
  for (let i = 0; i < 9; i++) assert.ok(draw())
  assert.equal(issued, 4)
  ready = Infinity
  assert.equal(draw(), false)
  assert.ok(draw(true))
  // Looking around where there is no water never draws the landscape twice.
  for (let i = 0; i < 40; i++) {
    camera.rotation.y += 0.08
    camera.position.x += 0.2
    assert.equal(draw(), false)
  }
  // Still behind the hill after walking 10 metres and turning 40 degrees.
  for (let i = 1; i <= 20; i++) {
    camera.position.x += .5
    camera.rotation.y += .035
    assert.equal(draw(), false)
  }
  // Water that turns up is seen on the next frame, and so is its loss.
  visible = true
  draw()
  assert.ok(draw())
  visible = false
  draw()
  assert.equal(draw(), false)
  // Answers about the view before a jump say nothing about the new one.
  ready = 0
  draw()
  camera.position.x += 6
  assert.ok(draw())
  ready = 2
  assert.ok(draw())
  ready = Infinity
  assert.equal(draw(), false)
  camera.rotation.y += 0.4
  assert.ok(draw())
  assert.equal(draw(), false)
  camera.fov = 35
  assert.ok(draw())
  // An inland map jump does not draw the town a second time unseen.
  ready = 0
  camera.position.x += 300
  assert.equal(draw(false, true), false)
  visible = true
  ready = 1
  assert.equal(draw(false, true), false, 'discard the old view')
  ready = Infinity
  assert.equal(draw(false, true), true, 'a glimpse of water gets a fresh mirror')
  camera.position.x += 300
  assert.ok(draw(true, true), 'a stream still needs its mirror')
  camera.position.x += 300
  assert.ok(draw(), 'arriving by the shore')
  assert.equal(issued, ended)
})

test('late visitors and shared materials use the same display transfer only on screen', () => {
  const scene = new T.Scene(), group = new T.Group(), renderer = {}
  const mat = new T.MeshLambertMaterial()
  scene.add(group)
  const output = sceneOutput(renderer)
  output.attach(scene)
  group.add(new T.Mesh(new T.BoxGeometry(), mat), new T.Mesh(new T.BoxGeometry(), mat))
  const shader = { fragmentShader: '#include <colorspace_fragment>', uniforms: {} }
  mat.onBeforeCompile(shader, renderer)
  assert.equal(renderer.outputColorSpace, T.LinearSRGBColorSpace)
  assert.equal(shader.fragmentShader.match(/uniform bool toScreen/g).length, 1)
  scene.onBeforeRender({ getRenderTarget: () => ({}) })
  assert.equal(shader.uniforms.toScreen.value, false)
  scene.onAfterRender()
  assert.equal(shader.uniforms.toScreen.value, true)
})

test('the flat keeps its own lighting when a shop has already loaded', () => {
  const scene = new T.Scene(), shop = new T.Group(), flat = new T.Group()
  const climate = atmosphere(), renderer = {}
  scene.add(shop, flat)
  sceneOutput(renderer, outdoorMaterials(climate).prepare).attach(scene)
  const stock = batch(shop)
  stock.box(0, 0, 0, 1, 1, 1, 0xffffff)
  stock.finish()
  const shopKey = shop.children[0].material.customProgramCacheKey()
  const update = apartment(flat, () => new T.Texture())
  update({ season: 0, timeOfDay: 'daytime' })
  update({ season: 3, timeOfDay: 'night' })
  const shaders = [], middle = ({ image }) => image.data[4 * (image.width * 20 + 14) + 2]
  let night
  flat.traverse(({ material }) => {
    if (!material) return
    assert.notEqual(material.customProgramCacheKey(), shopKey)
    const shader = { ...T.ShaderLib.basic, uniforms: {} }
    material.onBeforeCompile(shader, renderer)
    assert.match(shader.fragmentShader, /varying vec3 vFlat/)
    assert.match(shader.fragmentShader, /if \(toScreen\)/)
    assert.equal(shader.uniforms.flashlight, climate.flashlight)
    night = middle(shader.uniforms.flatLight.value)
    assert.equal(shader.uniforms.flatLight, shaders[0]?.uniforms.flatLight ?? shader.uniforms.flatLight, 'one map for all')
    shaders.push(shader)
  })
  assert.ok(shaders.length)
  update({ season: 0, timeOfDay: 'daytime' })
  assert.notEqual(middle(shaders[0].uniforms.flatLight.value), night)
})

test('the glow of the lamps, the rain and the snow keep their own light at night and in haze', t => {
  const { matchMedia } = globalThis
  globalThis.matchMedia = () => ({ matches: false })
  t.after(() => { globalThis.matchMedia = matchMedia })
  const scene = new T.Scene(), renderer = {}, materials = outdoorMaterials(atmosphere(), false)
  const output = sceneOutput(renderer, materials.prepare, materials.variant), known = new Set()
  // The loading does this again and again, to ask early for the programs of what has joined the scene.
  const list = () => scene.traverse(({ material }) => {
    if (!material) return
    known.add(material)
    materials.outside(material)
    output.prepare(material)
  })
  const wall = new T.MeshLambertMaterial(), fence = new T.MeshLambertMaterial()
  scene.add(new T.Mesh(new T.BoxGeometry(), wall))
  list()
  scene.add(new T.Mesh(new T.BoxGeometry(), fence))
  materials.finish(scene, null, [{ x: 0, y: 5, z: 0, bulb: new T.Vector3(0, 5, 0), size: 1 }])
  precipitation(scene, new T.PerspectiveCamera(), () => 0, false, () => false)
  list()
  output.attach(scene)
  let count = 0
  for (const material of known) {
    const own = material !== wall && material !== fence, basic = T.ShaderLib.lambert
    const shader = { uniforms: {}, vertexShader: material.vertexShader ?? basic.vertexShader, fragmentShader: material.fragmentShader ?? basic.fragmentShader }
    material.onBeforeCompile(shader, renderer)
    assert.match(shader.fragmentShader, /if \(toScreen\)/)
    if (!material.isShaderMaterial && own) continue // the lamp heads are part of the town
    assert.equal(/\*= daylight|depthInAir/.test(shader.fragmentShader), !own, material.type)
    count += own
  }
  assert.ok(count >= 2, 'the glow and what falls from the sky')
})

test('the mist joins the programs only when a night with mist comes', () => {
  const scene = new T.Scene(), stone = new T.MeshLambertMaterial(), seat = new T.MeshLambertMaterial()
  seat.userData.cabin = true
  scene.add(new T.Mesh(new T.BoxGeometry(), stone), new T.Mesh(new T.BoxGeometry(), seat))
  const materials = outdoorMaterials(atmosphere(), false)
  for (const material of [stone, seat]) materials.prepare(material)
  sceneOutput({}, materials.prepare, materials.variant).attach(scene)
  const program = material => {
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    material.onBeforeCompile(shader, {})
    return shader.vertexShader + shader.fragmentShader
  }
  const [stoneKey, seatKey] = [stone, seat].map(m => m.customProgramCacheKey())
  assert.match(program(stone), /daylight/)
  assert.doesNotMatch(program(stone), /mist/i)
  assert.ok(materials.addMist())
  assert.match(program(stone), /if\(mist\.x > 0\.\)/)
  assert.notEqual(stone.customProgramCacheKey(), stoneKey)
  assert.equal(seat.customProgramCacheKey(), seatKey, 'no mist inside the train')
  assert.ok(!materials.addMist(), 'once is enough')
  // Whoever begins on such a night has the same programs from the start.
  const later = new T.MeshLambertMaterial(), other = new T.Scene(), night = outdoorMaterials(atmosphere())
  other.add(new T.Mesh(new T.BoxGeometry(), later))
  night.prepare(later)
  sceneOutput({}, night.prepare, night.variant).attach(other)
  assert.equal(program(later), program(stone))
})

test('other programs are made beside the walk, a few at a time, and change over together', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), shape = new T.BoxGeometry()
  const materials = Array.from({ length: 9 }, () => new T.MeshLambertMaterial()), alone = new T.MeshLambertMaterial()
  for (const material of materials) scene.add(new T.Mesh(shape, material), new T.Mesh(shape, material))
  // Copies of a shape take a program of their own.
  scene.add(new T.InstancedMesh(shape, materials[0], 3), new T.Mesh(shape, alone), new T.DirectionalLight())
  const before = materials.map(m => m.version), asked = []
  let frame = 0, open = 0, most = 0
  const renderer = { info: { programs: [] }, compile(root, eye, lit) {
    let lights = 0
    lit.traverseVisible(() => lights++)
    assert.deepEqual([eye, lights], [camera, 1])
    root.traverse(({ material, isInstancedMesh }) => {
      assert.ok(!materials.includes(material), 'three would take the old program away from the real one')
      asked.push([materials.indexOf(Object.getPrototypeOf(material)), !!isInstancedMesh])
      const ready = frame + 3 + asked.length % 4
      let done = false
      most = Math.max(most, ++open)
      this.info.programs.push({ isReady: () => { if (frame >= ready && !done) { done = true; open-- } return done }, getUniforms() { assert.ok(done) }, getAttributes() {} })
    })
  } }
  await changePrograms(renderer, scene, camera, m => materials.includes(m), async () => {
    frame++
    if (open || asked.length < 10) assert.deepEqual(materials.map(m => m.version), before, 'the old ones draw until the last is ready')
  }, () => frame * 16, 3)
  assert.equal(asked.length, 10)
  assert.equal(new Set(asked.map(String)).size, 10)
  assert.ok(most === 3 && open === 0)
  assert.ok(materials.every((m, i) => m.version === before[i] + 1) && alone.version === 0)
})

test('no shape brings whole numbers, for which Windows would make its program a second time', () => {
  const geometry = animalGeometry('hedgehog')
  for (const { array } of Object.values(geometry.attributes)) assert.ok(array instanceof Float32Array)
})

test('splitting a town-wide surface keeps every face, its order and its buffers', () => {
  const position = [], index = []
  for (let i = 0; i < 60000; i++) {
    const x = (i * 7919) % 1600 - 800, z = (i * 104729) % 1400 - 700, k = position.length / 3
    position.push(x, i % 9, z, x + 2, i % 9, z, x, i % 9, z + 2)
    index.push(k, k + 1, k + 2)
  }
  const make = (material, change = () => {}) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setIndex(index)
    const mesh = new T.Mesh(geometry, material)
    change(mesh)
    return mesh
  }
  const scene = new T.Scene()
  const ground = make(new T.MeshLambertMaterial(), m => { m.castShadow = true })
  const glass = make(new T.MeshBasicMaterial({ transparent: true }))
  const detailed = make(new T.MeshBasicMaterial(), m => { m.onBeforeRender = () => {} })
  scene.add(ground, glass, detailed)
  const pieces = cullCells(scene)
  const parts = [ground, ...ground.children]
  assert.equal(pieces, parts.length)
  assert.ok(parts.length > 1)
  assert.equal(glass.children.length + detailed.children.length, 0, 'blended and self-managed meshes stay whole')
  const seen = []
  for (const part of parts) {
    assert.equal(part.geometry.attributes.position, ground.geometry.attributes.position)
    const own = part.geometry.index.array, sphere = part.geometry.boundingSphere, p = new T.Vector3()
    for (let i = 0; i < own.length; i += 3) {
      assert.deepEqual([own[i + 1], own[i + 2]], [own[i] + 1, own[i] + 2])
      if (i) assert.ok(own[i] > own[i - 3], 'faces keep their order within a piece')
      seen.push(own[i])
    }
    for (const i of own) assert.ok(sphere.distanceToPoint(p.fromBufferAttribute(ground.geometry.attributes.position, i)) < 1e-3)
  }
  assert.deepEqual(seen.sort((a, b) => a - b), index.filter((_, i) => i % 3 === 0))
  ground.material = new T.MeshBasicMaterial()
  for (const part of parts) assert.equal(part.material, ground.material)
  assert.ok(ground.children.every(part => part.castShadow))
})

test('dense saplings keep their roots and shared detail while groups behind the eye can be skipped', () => {
  const scene = new T.Scene()
  const roots = Array.from({ length: 256 }, (_, i) => [2 + 4 * (i % 16), 2 + 4 * (i >> 4), 1])
  saplings(scene, [roots], () => 3, {}, () => .5, false, {})
  const plants = scene.children.filter(o => o.isInstancedMesh)
  assert.ok(plants.length > 1)
  const camera = new T.PerspectiveCamera(75, 1, .1, 1000)
  camera.position.set(31, 4, 31)
  camera.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const visible = plants.filter(p => p.intersectsFrustum(view))
  assert.ok(visible.length && visible.length < plants.length)
  const matrix = new T.Matrix4(), actual = []
  camera.position.z = 155
  const full = plants[0].geometry.index
  for (const patch of plants) {
    for (let i = 0; i < patch.count; i++) {
      patch.getMatrixAt(i, matrix)
      actual.push([matrix.elements[12], matrix.elements[14]])
    }
    patch.onBeforeRender(null, scene, camera)
    assert.equal(patch.geometry.index, full, 'no premature change at the far edge')
    assert.ok(patch.castShadow && patch.receiveShadow)
  }
  assert.deepEqual(actual.sort(), roots.map(([x, z]) => [x, z]).sort())
})

test('a distant sapling patch can shed tiny branches independently on hardware and software walks', () => {
  const scene = new T.Scene()
  const roots = Array.from({ length: 80 }, (_, i) => [2 + i % 8, i < 40 ? 2 : 69, 1])
  saplings(scene, [roots], () => 3, {}, () => .5, true, {})
  const [far, close] = scene.children.filter(o => o.isInstancedMesh)
  const camera = new T.PerspectiveCamera(75, 1, .1, 1000)
  camera.position.set(6, 4, 108)
  const renderer = { software: true, domElement: { height: 396 } }
  const full = close.geometry.index
  function detail(patch) {
    patch.onBeforeRender(renderer, scene, camera)
    return patch.geometry.index
  }
  assert.equal(detail(close), full)
  assert.ok(detail(far).count < full.count)
  assert.equal(detail(close), full, 'the shared geometry can switch back on the next draw')
  renderer.software = false
  assert.equal(detail(far), full, 'hardware keeps the normal threshold even at low resolution')
  camera.position.z = 185
  assert.ok(detail(far).count < full.count)
  assert.equal(detail(close), full)
  camera.near = 1
  camera.updateProjectionMatrix()
  assert.equal(detail(far), full, 'overhead cameras keep the shared detail range')
  camera.near = .1
  camera.fov = 35
  camera.updateProjectionMatrix()
  assert.equal(detail(far), full)
  camera.fov = 75
  camera.updateProjectionMatrix()
  assert.ok(detail(far).count < full.count)
  far.onBeforeShadow()
  assert.equal(far.geometry.index, full)
})

test('winter saplings draw only wood at every detail and in shadows, keeping firs intact', () => {
  const scene = new T.Scene(), season = { value: new T.Vector3() }
  const roots = [[0, 0, 1]]
  saplings(scene, [roots, roots, roots], () => 3, season, () => .5, false, {})
  const camera = new T.PerspectiveCamera(75, 1, .1, 1000)
  const renderer = { domElement: { height: 1080 } }
  const plants = scene.children.filter(o => o.isInstancedMesh)
  assert.equal(plants.length, 3)
  for (const [kind, patch] of plants.entries()) {
    const { geometry } = patch, blade = geometry.attributes.blade.array
    function draw(z, winter) {
      camera.position.set(0, 4, z)
      season.value.z = winter
      patch.onBeforeRender(renderer, scene, camera)
      return geometry.index
    }
    const full = draw(10, 0), bare = draw(10, 1)
    const levels = new Set()
    for (const z of [10, 220, 450]) {
      const summer = draw(z, 0), winter = draw(z, 1)
      levels.add(winter)
      if (kind) {
        assert.ok(winter.count > 0 && winter.count < summer.count)
        assert.deepEqual(winter.array, summer.array.filter(i => !blade[i]))
      } else assert.equal(winter, summer)
    }
    assert.equal(levels.size, 3)
    patch.onBeforeShadow()
    assert.equal(geometry.index, bare, 'all winter branches cast shadows')
    season.value.z = 0
    patch.onBeforeShadow()
    assert.equal(geometry.index, full, 'leaves return even if shadows draw first')
  }
})

test('one-pixel warm-up samples instances and restores colour and shadow draws even on failure', () => {
  const scene = new T.Scene()
  const leaves = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  leaves.instanceCount = 3500
  const grass = new T.Mesh(leaves)
  grass.visible = false
  leaves.setDrawRange(3, 300)
  const trunk = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 800)
  const shadow = () => { trunk.count = 800 }
  const main = () => { trunk.count = 400 }
  trunk.onBeforeShadow = shadow
  trunk.onBeforeRender = main
  scene.add(grass, trunk)
  const renderer = {
    shadowMap: { needsUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget(value) { this.target = value },
    render() {
      assert.ok(!this.shadowMap.needsUpdate)
      trunk.onBeforeShadow()
      assert.equal(trunk.count, 1)
      trunk.onBeforeRender()
      assert.equal(trunk.count, 1)
      assert.equal(trunk.geometry.drawRange.count, Infinity, 'draw all material groups')
      assert.equal(leaves.instanceCount, 1)
      assert.deepEqual(leaves.drawRange, { start: 3, count: 3 })
      assert.ok(grass.visible && !grass.frustumCulled)
      throw Error('interrupted')
    },
  }
  assert.throws(() => drawPart(renderer, scene, new T.Camera(), [grass, trunk], new T.WebGLRenderTarget(1, 1)), /interrupted/)
  assert.equal(trunk.count, 800)
  assert.equal(trunk.onBeforeRender, main)
  assert.equal(trunk.onBeforeShadow, shadow)
  assert.equal(leaves.instanceCount, 3500)
  assert.deepEqual(leaves.drawRange, { start: 3, count: 300 })
  assert.ok(!grass.visible && grass.frustumCulled && !renderer.target && renderer.shadowMap.needsUpdate)
})

test('warming up a hidden room does not shrink its goods to the first copy', () => {
  const scene = new T.Scene()
  const jars = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 5)
  for (let i = 0; i < 5; i++) jars.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 10, 0, 0))
  jars.visible = false
  scene.add(jars)
  // The real renderer measures a group while drawing it, and keeps the result.
  const renderer = {
    shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {},
    render() {
      assert.equal(jars.count, 1)
      if (jars.boundingSphere === null) jars.computeBoundingSphere()
    },
  }
  drawPart(renderer, scene, new T.Camera(), [jars], null)
  assert.equal(jars.count, 5)
  for (let i = 0; i < 5; i++) assert.ok(jars.boundingSphere.containsPoint(new T.Vector3(i * 10, 0, 0)), 'copy ' + i)
})

test('ridge occlusion needs continuous high ground across the full batch, in every direction', () => {
  const heights = new Int16Array(201 ** 2)
  const box = (x, y, z, size = 8) => new T.Box3().setFromCenterAndSize(
    new T.Vector3(x, y, z), new T.Vector3(size, 2, size))
  for (const sign of [-1, 1]) for (const alongX of [false, true]) {
    const row = (i, j) => (100 + sign * i) * (alongX ? 1 : 201) + (100 + j) * (alongX ? 201 : 1)
    const tile = (d, h, w, offset = 0) => alongX ? box(sign * d, h, offset, w) : box(offset, h, sign * d, w)
    heights.fill(0)
    for (let j = -8; j <= 8; j++) for (let i = 15; i < 19; i++) heights[row(i, j)] = 700
    let horizon = ridgeHorizon(heights)
    const eye = new T.Vector3(0, 2, 0)
    assert.ok(horizon.update(eye))
    assert.ok(horizon.hidden(tile(310, 10)))
    assert.ok(!horizon.hidden(tile(310, 30)), 'the roof clears the ridge')
    assert.ok(!horizon.hidden(tile(310, 3, 100, 100)), 'a corner extends beyond the ridge')
    assert.ok(!horizon.hidden(tile(40, 2)), 'the near side must remain visible')
    assert.ok(!horizon.update(new T.Vector3(.65, 2.25, -.65)))
    assert.ok(horizon.update(new T.Vector3(0, 9, 0)))
    assert.ok(!horizon.hidden(tile(310, 10)), 'climbing above the skyline restores the view')
    for (let i = 15; i < 19; i++) heights[row(i, 0)] = -32768
    horizon = ridgeHorizon(heights)
    horizon.update(eye)
    assert.ok(!horizon.hidden(tile(310, 10)), 'a cut through the ridge breaks occlusion')
  }
})

test('nothing behind a hill can be seen from anywhere near the walker, over any land', () => {
  let seed = 5
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dim = 401, edge = 2 * (dim - 1), heights = new Int16Array(dim ** 2)
  const waves = Array.from({ length: 14 }, (_, i) => [.004 + .003 * i * rand(), .004 + .003 * i * rand(), 6 * rand(), 900 / (i + 1)])
  for (let j = 0; j < dim; j++) for (let i = 0; i < dim; i++)
    heights[j * dim + i] = 2000 + waves.reduce((sum, [a, b, c, d]) => sum + d * Math.sin(4 * a * i + 4 * b * j + c), 0) + 60 * rand()
  // The ground is drawn with two triangles to a square, never above both of these or below them.
  const ground = (x, z) => {
    const u = (x + edge) / 4, v = (z + edge) / 4, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * dim + i
    const [h, right, down, both] = [heights[q], heights[q + 1], heights[q + dim], heights[q + dim + 1]]
    return .01 * (a + b < 1 ? h + a * (right - h) + b * (down - h) : both + (1 - a) * (down - both) + (1 - b) * (right - both))
  }
  const horizon = ridgeHorizon(heights), box = new T.Box3(), eye = new T.Vector3(), from = new T.Vector3()
  let hidden = 0, open = 0
  for (let n = 0; n < 150; n++) {
    eye.set(500 * rand() - 250, 0, 500 * rand() - 250)
    eye.y = ground(eye.x, eye.z) + 1.7
    horizon.update(eye)
    assert.equal(horizon.x, eye.x)
    for (let m = 0; m < 60; m++) {
      const x = 1400 * rand() - 700, z = 1400 * rand() - 700, w = 2 + 60 * rand() ** 3, d = 2 + 60 * rand() ** 3
      const low = ground(x, z) - 1
      box.min.set(x - w / 2, low, z - d / 2)
      box.max.set(x + w / 2, low + 1 + 12 * rand(), z + d / 2)
      if (!horizon.hidden(box)) { open++; continue }
      hidden++
      for (let k = 0; k < 4; k++) for (const [px, pz] of [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z], [x, z]]) {
        const turn = 6.28 * rand(), step = 1.95 * Math.sqrt(rand())
        from.set(eye.x + step * Math.cos(turn), eye.y + .49, eye.z + step * Math.sin(turn))
        let met = false
        for (let t = 0; t < 1 && !met; t += .002) {
          const a = from.x + (px - from.x) * t, b = from.z + (pz - from.z) * t
          met = from.y + (box.max.y - from.y) * t <= ground(a, b)
        }
        assert.ok(met, `the box at ${x}, ${z} can be seen from ${from.toArray()}`)
      }
    }
  }
  assert.ok(hidden > 300 && open > 300, `${hidden} hidden, ${open} open`)
})

test('a house hides what is wholly behind it and lower than the line over its eaves', () => {
  // Thirty metres long and ten deep, with its front 20 m from the walker.
  const block = { ring: [[-15, -20], [15, -20], [15, -30], [-15, -30]], top: 12 }, flat = new Int16Array(201 ** 2)
  const eye = new T.Vector3(0, 1.7, 0), box = (x, y, z, w = 4, h = 2) => new T.Box3().setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(w, h, 4))
  const seen = (at, ...houses) => {
    const horizon = ridgeHorizon(flat, houses)
    horizon.update(at)
    return box => !horizon.hidden(box)
  }
  for (const turned of [false, true]) {
    const house = turned ? { ...block, ring: block.ring.toReversed() } : block, open = seen(eye, house)
    assert.ok(!open(box(0, 1, -60)), 'a shed in the yard behind it')
    assert.ok(!open(box(0, 5, -120, 4, 10)))
    assert.ok(open(box(0, 30, -60)), 'a tree that stands out above the roof')
    assert.ok(open(box(0, 1, -12)), 'a bench in front of it')
    assert.ok(open(box(0, 1, -25)), 'its own rooms, because a door may be open')
    assert.ok(open(box(0, 2, -31)), 'and what is on its back wall')
    assert.ok(open(box(40, 1, -60)) && open(box(-40, 1, -60)), 'to the left and right of it')
    assert.ok(open(box(24, 1, -40, 8)), 'and what shows a corner beside it')
    assert.ok(open(box(0, 1, 60)), 'and behind the walker')
  }
  assert.ok(seen(eye)(box(0, 1, -60)), 'without the house it is in sight')
  assert.ok(seen(new T.Vector3(0, 1.7, -25), block)(box(0, 1, -60)), 'from its own windows the yard is in sight')
  assert.ok(seen(new T.Vector3(0, 1.7, -18.5), block)(box(0, 1, -60)), 'and from the doorstep, where one step leads inside')
  assert.ok(seen(new T.Vector3(0, 30, 0), block)(box(0, 1, -60)), 'and from high above the roof')
  // Two houses with a gap of four metres, which one can look through.
  const pair = [-16, 16].map(x => ({ ring: [[x - 14, -20], [x + 14, -20], [x + 14, -30], [x - 14, -30]], top: 12 }))
  assert.ok(seen(eye, ...pair)(box(0, 1, -60)))
  // One house with a yard that is open to the back, whose front still reaches all the way across.
  const yard = { ring: [[-15, -20], [15, -20], [15, -50], [10, -50], [10, -25], [-10, -25], [-10, -50], [-15, -50]], top: 12 }
  assert.ok(!seen(eye, yard)(box(0, 1, -90)))
  // And the same one from behind, where the two wings leave the middle open up to the front.
  assert.ok(seen(new T.Vector3(0, 1.7, -80), yard)(box(0, 1, -40)))
})

test('nobody can see a thing that a house or a hill hides, whatever the shape of the house', () => {
  let seed = 11, hidden = 0, byHouse = 0
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dim = 201, edge = 2 * (dim - 1), heights = new Int16Array(dim ** 2)
  for (let j = 0; j < dim; j++) for (let i = 0; i < dim; i++) heights[j * dim + i] = 1000 + 300 * Math.sin(.05 * i + 1) + 250 * Math.sin(.07 * j) + 30 * rand()
  const ground = (x, z) => {
    const u = (x + edge) / 4, v = (z + edge) / 4, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * dim + i
    const [h, right, down, both] = [heights[q], heights[q + 1], heights[q + dim], heights[q + dim + 1]]
    return .01 * (a + b < 1 ? h + a * (right - h) + b * (down - h) : both + (1 - a) * (down - both) + (1 - b) * (right - both))
  }
  // Plain blocks, corners, yards and towers with many small steps, turned any way.
  const plans = [
    [[-1, -.3], [1, -.3], [1, .3], [-1, .3]],
    [[-1, -1], [1, -1], [1, -.5], [-.4, -.5], [-.4, 1], [-1, 1]],
    [[-1, -.8], [1, -.8], [1, .8], [.6, .8], [.6, -.3], [-.6, -.3], [-.6, .8], [-1, .8]],
    [[-.8, -.6], [-.2, -.6], [-.2, -.75], [.3, -.75], [.3, -.6], [.8, -.6], [.8, .1], [.95, .1], [.95, .5], [.8, .5], [.8, .7], [-.8, .7]],
  ]
  for (let n = 0; n < 28; n++) {
    const houses = Array.from({ length: 9 }, (_, k) => {
      const plan = plans[(n + k) % 4], a = 6.28 * rand(), size = 6 + 26 * rand(), x = 240 * rand() - 120, z = 240 * rand() - 120
      const ring = plan.map(([u, v]) => [x + size * (u * Math.cos(a) - v * Math.sin(a)), z + size * (u * Math.sin(a) + v * Math.cos(a))])
      return { ring: rand() < .5 ? ring.reverse() : ring, top: Math.max(...ring.map(p => ground(...p))) + 3 + 14 * rand() }
    })
    const inside = (ring, x, z) => ring.reduce((odd, [ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length]
      return az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax ? !odd : odd
    }, false)
    const eye = new T.Vector3(200 * rand() - 100, 0, 200 * rand() - 100)
    eye.y = ground(eye.x, eye.z) + (n % 5 ? 1.7 : 14)
    const horizon = ridgeHorizon(heights, houses), bare = ridgeHorizon(heights), box = new T.Box3()
    horizon.update(eye)
    bare.update(eye)
    for (let m = 0; m < 150; m++) {
      const x = 700 * rand() - 350, z = 700 * rand() - 350, w = 1 + 30 * rand() ** 3, d = 1 + 30 * rand() ** 3, low = ground(x, z) - 1
      box.min.set(x - w / 2, low, z - d / 2)
      box.max.set(x + w / 2, low + 2 + 9 * rand(), z + d / 2)
      if (!horizon.hidden(box)) {
        assert.ok(!bare.hidden(box), 'a house never uncovers anything')
        continue
      }
      hidden++
      if (!bare.hidden(box)) byHouse++
      for (let k = 0; k < 4; k++) for (const [px, pz] of [[box.min.x, box.min.z], [box.max.x, box.min.z], [box.min.x, box.max.z], [box.max.x, box.max.z], [x, z]]) {
        const turn = 6.28 * rand(), step = 1.99 * Math.sqrt(rand()), fx = eye.x + step * Math.cos(turn), fz = eye.z + step * Math.sin(turn), fy = eye.y + .49, long = Math.hypot(px - fx, pz - fz)
        let met = false
        for (let t = 0; t < 1 && !met; t += .4 / long) {
          const a = fx + (px - fx) * t, b = fz + (pz - fz) * t, h = fy + (box.max.y - fy) * t
          met = h <= ground(a, b) || houses.some(({ ring, top }) => h <= top && inside(ring, a, b))
        }
        assert.ok(met, `the box at ${x}, ${z} can be seen from ${fx}, ${fz}`)
      }
    }
  }
  assert.ok(byHouse > 100 && hidden > byHouse, `${hidden} hidden, ${byHouse} of them by houses alone`)
})

test('answers about the hills are worked out a little at a time and never from an old place', () => {
  const heights = new Int16Array(201 ** 2)
  for (let i = 0; i < 201; i++) for (let j = 79; j < 83; j++) heights[j * 201 + i] = 900
  const horizon = ridgeHorizon(heights), eye = new T.Vector3(0, 2, 0), box = new T.Box3(new T.Vector3(-5, 0, -300), new T.Vector3(5, 6, -290))
  assert.ok(horizon.update(eye) && horizon.hidden(box))
  let changes = 0
  for (let i = 1; i <= 100; i++) {
    eye.x = .08 * i
    changes += horizon.update(eye)
    assert.ok(Math.hypot(horizon.x - eye.x, horizon.z - eye.z) <= 2 && horizon.hidden(box))
  }
  assert.ok(changes > 2 && changes < 9, `${changes} changes on eight metres`)
  eye.x = -90
  assert.ok(horizon.update(eye), 'at once after a jump to another place')
  assert.equal(horizon.x, -90)
  eye.y = -3
  heights.fill(0)
  eye.x = 0
  horizon.update(eye)
  assert.ok(!horizon.hidden(box), 'the ground hides nothing from somebody under it')
})

test('a low wall can hide all the ground beyond it without hiding a taller wall', () => {
  const wall = (z, top) => ({ ring: [[-16, z], [16, z], [16, z - 8], [-16, z - 8]], top })
  const eye = new T.Vector3(0, 2, 0), ground = new Int16Array(201 ** 2)
  const low = wall(-20, 6), high = wall(-90, 60)
  const behind = (houses, z, top) => {
    const horizon = ridgeHorizon(ground, houses)
    horizon.update(eye)
    return horizon.hidden(new T.Box3(new T.Vector3(-1, 0, z - 2), new T.Vector3(1, top, z)))
  }
  assert.ok(behind([low], -240, 8), 'the low wall still screens distant ground')
  assert.ok(!behind([low], -240, 60), 'the tower would be visible over the low wall')
  assert.ok(behind([low, high], -240, 60), 'the second wall screens the tower')
  assert.ok(!behind([high, low], -70, 24), 'nothing in front of that wall is screened by it')
})

test('extending a sightline remembers the near roof and still checks the distant tower', () => {
  let reads = 0
  const wall = (z, top) => ({
    top, ring: new Proxy([[-16, z], [16, z], [16, z - 8], [-16, z - 8]], {
      get(ring, key) { reads++; return ring[key] },
    }),
  })
  const horizon = ridgeHorizon(new Int16Array(201 ** 2), [wall(-20, 6), wall(-90, 60)])
  const eye = new T.Vector3(0, 2, 0)
  // Stay within one narrow sector, asking for successively more distant rings.
  const hidden = (d, top) => horizon.hidden(new T.Box3(
    new T.Vector3(eye.x + .05, 0, -d - 1), new T.Vector3(eye.x + .1, top, -d)))
  assert.ok(horizon.update(eye))
  assert.ok(!hidden(17, 3))
  reads = 0
  assert.ok(hidden(48, 5))
  assert.ok(!hidden(70, 24))
  assert.ok(hidden(240, 60))
  assert.ok(!hidden(70, 24), 'extending the view cannot hide what was in front of the tower')
  assert.equal(reads, 0, 'the walls of this sector were only measured once')
  for (const x of [60, 120]) {
    eye.x = x
    assert.ok(horizon.update(eye))
    assert.ok(!hidden(240, 60), 'reusing a table at another place clears its old walls')
  }
})

test('the horizon is worked out only in the directions that are asked about', () => {
  const read = new Set(), houses = [[0, -60], [60, 0], [0, 60], [-60, 0]].map(([x, z], i) => ({
    ring: new Proxy([[x - 9, z - 9], [x + 9, z - 9], [x + 9, z + 9], [x - 9, z + 9]], { get(ring, key) { read.add(i); return ring[key] } }), top: 9,
  }))
  const horizon = ridgeHorizon(new Int16Array(201 ** 2), houses), eye = new T.Vector3(0, 2, 0), box = new T.Box3(new T.Vector3(-1, 0, -100), new T.Vector3(1, 2, -98))
  horizon.update(eye)
  read.clear()
  assert.ok(horizon.hidden(box))
  assert.deepEqual([...read], [0], 'only the house on the way there')
  eye.x = 1.5
  assert.ok(!horizon.update(eye))
  read.clear()
  let frames = 1
  while (!horizon.update(eye)) frames++
  assert.ok(frames < 9)
  assert.deepEqual([...read], [0], 'beforehand the one that was asked about last')
  assert.ok(horizon.hidden(box))
  read.clear()
  assert.ok(horizon.hidden(box.translate(new T.Vector3(0, 0, 198))))
  assert.deepEqual([...read], [2], 'and any other as soon as somebody turns to it')
})

test('only the walking camera skips batches behind hills, including during shadow refresh', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .12, 6300)
  const sun = new T.DirectionalLight(), heights = new Int16Array(201 ** 2)
  heights.fill(1000, 82 * 201, 86 * 201)
  camera.position.y = 2
  const mesh = new T.Mesh(new T.BoxGeometry(10, 4, 10).translate(0, 6, -300))
  mesh.geometry.computeBoundingBox()
  mesh.matrixAutoUpdate = false
  cullByBox(mesh, mesh.geometry.boundingBox)
  scene.add(mesh)
  const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  sun.shadow.getFrustum().copy(frustum)
  let target = null
  const update = ridgeCulling(scene, { getRenderTarget: () => target }, sun, heights)
  const drawn = () => mesh.intersectsFrustum(frustum)
  assert.ok(drawn())
  update(camera.position)
  assert.ok(!drawn())
  assert.ok(mesh.intersectsFrustum(sun.shadow.getFrustum()))
  target = {}
  assert.ok(drawn())
  target = null
  assert.ok(!drawn())
  mesh.matrixWorld.makeTranslation(0, 50, 0)
  assert.ok(drawn())
  mesh.matrixWorld.identity()
  update(null)
  assert.ok(drawn())
})

test('a batch too far away to draw anything is left out until the walker comes nearer or zooms in', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .12, 6300), sun = new T.DirectionalLight()
  const fitting = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), [[new T.Matrix4().makeScale(.2, .2, .2).setPosition(0, 2, -900), 0xffffff]])
  const wall = propMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), [[new T.Matrix4().makeScale(9, 9, 9).setPosition(0, 2, -900), 0xffffff]])
  scene.add(fitting, wall)
  camera.position.y = 2
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const renderer = { domElement: { height: 1080 }, getRenderTarget: () => null }
  const update = ridgeCulling(scene, renderer, sun, new Int16Array(201 ** 2))
  const step = zoom => {
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    update(camera.position, 1080, camera.projectionMatrix.elements[5])
    fitting.onBeforeRender(renderer, scene, camera)
  }
  step(1)
  assert.equal(fitting.count, 0)
  assert.ok(!fitting.intersectsFrustum(frustum) && wall.intersectsFrustum(frustum))
  const hidden = mesh => update.land.hidden(batchBox(mesh), mesh)
  assert.ok(hidden(fitting) && !hidden(wall))
  step(8)
  assert.equal(fitting.count, 1)
  assert.ok(fitting.intersectsFrustum(frustum) && !hidden(fitting), 'binoculars bring it back')
  step(1)
  camera.position.z = -720
  step(1)
  assert.equal(fitting.count, 1)
  assert.ok(fitting.intersectsFrustum(frustum), 'and so does walking there')
})

test('mist skips fully obscured cells but keeps the view corners, terrain and moving objects', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90, 2, 0.12, 6300)
  function tile(x, z) {
    const g = new T.BoxGeometry(12, 9, 12).translate(x, 0, z)
    g.computeBoundingSphere()
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial())
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
    return mesh
  }
  const hidden = tile(0, -960), edge = tile(465, -238), ground = tile(0, -940), moving = tile(0, -981)
  ground.material.userData.terrain = true
  moving.matrixAutoUpdate = true
  const copies = new T.InstancedMesh(hidden.geometry, hidden.material, 1)
  copies.matrixAutoUpdate = false
  copies.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, 955))
  scene.add(copies)
  const update = hazeCells(scene)
  const drawn = o => o.layers.test(camera.layers)
  update(camera, 0.01)
  assert.ok(!drawn(hidden) && drawn(edge) && drawn(ground) && drawn(moving) && drawn(copies))
  camera.position.z = -560
  update(camera, 0.01)
  assert.ok(drawn(hidden))
  hidden.visible = false
  camera.position.z = 0
  update(camera, 0.01)
  update(camera, 0)
  assert.ok(drawn(hidden) && !hidden.visible && drawn(edge))
})

test('regular relief grids keep their rim, winding and shared full detail for zoom and shadows', () => {
  const geo = new T.PlaneGeometry(13, 7, 13, 7), mesh = new T.Mesh(geo)
  const full = geo.index, low = gridIndex(geo, 4)
  assert.equal(low.count, 4 * 2 * 6)
  assert.equal(Math.max(...low.array), geo.attributes.position.count - 1)
  const vertex = i => new T.Vector3().fromBufferAttribute(geo.attributes.position, low.getX(i))
  let area = 0
  for (let i = 0; i < low.count; i += 3) {
    const cross = vertex(i+1).sub(vertex(i)).cross(vertex(i+2).sub(vertex(i)))
    assert.ok(cross.z > 0)
    area += cross.z / 2
  }
  assert.ok(Math.abs(area - 91) < 0.001)
  const camera = new T.PerspectiveCamera(65), renderer = { domElement: { height: 1080 } }
  preparedDetail(mesh, 0.4, low)
  camera.position.z = 600
  mesh.onBeforeRender(renderer, null, camera)
  assert.equal(geo.index, low)
  camera.zoom = 3
  camera.updateProjectionMatrix()
  mesh.onBeforeRender(renderer, null, camera)
  assert.equal(geo.index, full)
  camera.zoom = 1
  camera.updateProjectionMatrix()
  mesh.onBeforeRender(renderer, null, camera)
  mesh.onBeforeShadow()
  assert.equal(geo.index, full)
})

test('a parked car keeps its size at a distance, and its roof and bonnet hold up the walker', () => {
  for (const type of ['car', 'wagon', 'hatch', 'suv', '4x4', 'offroad', 'van']) {
    const { body, length, width, point, plane, top } = carPlan(20, 7, 0.7, type, (x, z) => 0.03 * x - 0.02 * z)
    const [near, far] = [shell(body), shell(body, true)].map(({ position, index }) => {
      const geo = new T.BufferGeometry().setIndex(index).setAttribute('position', new T.Float32BufferAttribute(position, 3))
      return new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    })
    assert.ok(far.geometry.index.count < near.geometry.index.count / 3)
    const [a, b] = [near, far].map(({ geometry }) => new T.Box3().setFromObject(new T.Mesh(geometry)).getSize(new T.Vector3()))
    assert.ok(Math.abs(a.x - b.x) < 0.1 && a.x < length + 0.2 && b.z <= width, type)
    for (const u of [-0.6, -0.2, 1.4, 1.7]) for (const w of [-0.4, 0, 0.5]) for (const mesh of [near, far]) {
      const [hit] = new T.Raycaster(new T.Vector3(u, 9, w), new T.Vector3(0, -1, 0)).intersectObject(mesh)
      const [x, z] = point(u, w)
      assert.ok(Math.abs(hit.point.y + plane(u, w) - top(x, z)) < 0.05, `${type} at ${u}, ${w}`)
    }
  }
})

test('a distant carving drops hidden detail without losing its size and returns up close', () => {
  const geometry = new T.SphereGeometry(1, 96, 64), p = geometry.attributes.position
  const list = coarseIndex(geometry, 0.2), box = new T.Box3(), v = new T.Vector3()
  assert.ok(list.length > 300 && list.length < 0.25 * geometry.index.count, String(list.length))
  let area = 0
  const [a, b, c] = [0, 1, 2].map(() => new T.Vector3())
  for (let i = 0; i < list.length; i += 3) {
    for (const [k, w] of [a, b, c].entries()) box.expandByPoint(w.fromBufferAttribute(p, list[i + k]))
    area += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2
  }
  assert.ok(box.getSize(v).toArray().every(size => size > 1.85))
  assert.ok(area > 0.88 * 4 * Math.PI && area < 1.1 * 4 * Math.PI, String(area))
  // The surface stays closed: every edge is shared with a neighbouring face.
  const edges = new Map(), place = i => [p.getX(i), p.getY(i), p.getZ(i)].join()
  for (let i = 0; i < list.length; i += 3)
    for (const [k, w] of [[0, 1], [1, 2], [2, 0]]) {
      const from = place(list[i + k]), to = place(list[i + w])
      edges.set(from + '|' + to, (edges.get(from + '|' + to) ?? 0) + 1)
      edges.set(to + '|' + from, (edges.get(to + '|' + from) ?? 0) - 1)
    }
  assert.ok([...edges.values()].every(open => !open), `${[...edges.values()].filter(Boolean).length / 2} open edges`)
  const mesh = distantDetail(new T.Mesh(geometry, new T.MeshBasicMaterial()), 0.2)
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 9000)
  const renderer = { info: { render: { frame: 1 } }, domElement: { height: 1080 } }, full = geometry.index
  camera.position.set(0, 0, 2000)
  // The short list is prepared a few thousand faces at a time.
  for (let i = 0; i < 6; i++, renderer.info.render.frame++) mesh.onBeforeRender(renderer, null, camera)
  assert.equal(geometry.index.count, list.length)
  mesh.onBeforeShadow()
  assert.equal(geometry.index, full)
  camera.position.z = 30
  mesh.onBeforeRender(renderer, null, camera)
  assert.equal(geometry.index, full)
})

test('grass plots hold every root and stay smaller than the visible range', () => {
  const points = Array.from({ length: 4000 }, (_, i) => [(i * 37) % 900 - 450, 3, (i * 91) % 700 - 350, 0.3]).flat()
  const plots = meadowPlots(points)
  assert.equal(plots.reduce((n, plot) => n + plot.length, 0), points.length)
  for (const plot of plots)
    for (const axis of [0, 2]) {
      const values = plot.filter((_, i) => i % 4 === axis)
      assert.ok(Math.max(...values) - Math.min(...values) < 33)
    }
})

test('meadow plots share the breeze and skip distant or snow-covered grass', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const season = { value: new T.Vector3() }, breeze = { value: 0 }
  const update = meadow(scene, [0, 0, 0, .2, 205, 1, 0, .4], season, { value: 0 }, false, breeze)
  update(camera)
  assert.equal(scene.children.length, 1)
  const first = scene.children[0]
  breeze.value = 2
  camera.position.x = 205
  update(camera)
  assert.equal(first.visible, false)
  assert.equal(scene.children.length, 2)
  const second = scene.children[1]
  assert.equal(second.material.uniforms.breeze, breeze)
  assert.ok(second.visible)
  season.value.z = 1
  update(camera)
  assert.ok(scene.children.every(mesh => !mesh.visible))
  season.value.z = 0
  camera.position.x = 0
  update(camera)
  assert.deepEqual(scene.children.filter(mesh => mesh.visible), [first])
})

test('meadow keeps swaying edges, pitched views and the same roots on a return turn', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90, 1)
  const roots = [0, 0, -12, .4, 13, 0, -12, .4, 24, 0, -12, .4, 0, 0, 9, .4, 0, 0, -70, .4]
  const update = meadow(scene, roots, { value: new T.Vector3() }, { value: 0 }, false, { value: 0 })
  function shown() {
    update(camera)
    return scene.children.filter(mesh => mesh.visible).flatMap(({ geometry: g }) =>
      Array.from({ length: g.instanceCount }, (_, i) => [g.attributes.root.getX(i), g.attributes.root.getZ(i)]))
  }
  const front = [[0, -12], [13, -12]]
  assert.deepEqual(shown(), front)
  const attr = scene.children[0].geometry.attributes.root, revision = attr.version
  assert.deepEqual(shown(), front)
  assert.equal(attr.version, revision, 'no upload when still')
  camera.rotation.y = Math.PI
  assert.deepEqual(shown(), [[0, 9]])
  camera.rotation.set(-Math.PI / 2, 0, 0)
  assert.deepEqual(shown(), [...front, [24, -12], [0, 9]])
  camera.rotation.x = 0
  assert.deepEqual(shown(), front)
  camera.position.z = -10
  assert.deepEqual(shown(), [[0, -12], [0, -70]])
})

test('distant grass keeps every tip and returns to full bends on zoom', () => {
  for (const small of [false, true]) {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1)
    const update = meadow(scene, [1, 0, -28, .4, 1, 0, -48, .4, 1, 0, -52, .4],
      { value: new T.Vector3() }, { value: 0 }, small, { value: 0 })
    update(camera)
    const visible = () => scene.children.filter(m => m.visible).map(m => m.geometry)
    const [near, far] = visible()
    assert.deepEqual(visible().map(g => g.instanceCount), [1, 2])
    assert.equal(near.index.count, 3 * far.index.count)
    assert.equal(far.index.count, 3 * (small ? 12 : 19))
    for (let i = 0; i < far.index.count; i += 3) {
      const base = i / 3 * 5
      assert.deepEqual([...far.index.array.slice(i, i + 3)], [base, base + 1, base + 4])
      const { position, straighten, lateral } = near.attributes
      for (const j of [0, 1]) {
        const mid = base + j + 2
        for (const [axis, offset] of [['getX', 'getX'], ['getZ', 'getY']]) {
          const projected = .4 * position[axis](base + j) + .6 * position[axis](base + 4)
          assert.ok(Math.abs(position[axis](mid) + straighten[offset](mid) - projected) < 1e-6)
          const width = k => lateral[offset](k) * (1 + straighten.getZ(k))
          assert.ok(Math.abs(width(mid) - .4 * width(base + j)) < 1e-6)
        }
        assert.ok(Math.abs(position.getY(mid) ** 2 + straighten.getW(mid) - .6 * position.getY(base + 4) ** 2) < 1e-6)
      }
    }
    camera.zoom = 3
    camera.updateProjectionMatrix()
    update(camera)
    assert.deepEqual(visible().map(g => g.instanceCount), [1, 2])
    assert.ok(visible().every(g => g.index === near.index))
    camera.zoom = 1
    camera.updateProjectionMatrix()
    update(camera)
    assert.equal(visible()[1], far)
  }
})

test('distant lamp heads keep the outline and use far fewer faces', () => {
  const geometry = housing(), p = geometry.attributes.position
  const extent = index => {
    const box = new T.Box3(), v = new T.Vector3()
    for (const i of index.array) box.expandByPoint(v.fromBufferAttribute(p, i))
    return box
  }
  const full = extent(geometry.index)
  for (const [rings, step, most] of [[[0, 2, 4, 7, 9, 11, 12], 2, 0.3], [[0, 4, 9, 12], 5, 0.1]]) {
    const index = plainHousing(rings, step), box = extent(index)
    assert.ok(index.count < most * geometry.index.count, `${index.count} of ${geometry.index.count}`)
    assert.ok(box.min.distanceTo(full.min) < 0.05 && box.max.distanceTo(full.max) < 0.05)
    // The simple shell faces outwards like the detailed one.
    const [a, b, c] = [0, 1, 2].map(() => new T.Vector3()), centre = new T.Vector3(0.044, 0.02, 0)
    for (let i = 0; i < index.count; i += 3) {
      for (const [k, v] of [a, b, c].entries()) v.fromBufferAttribute(p, index.getX(i + k))
      const face = b.clone().sub(a).cross(c.clone().sub(a))
      if (face.length() > 1e-6) assert.ok(face.dot(a.clone().add(b).add(c).divideScalar(3).sub(centre)) > 0)
    }
  }
})

test('resolution falls only for a slow graphics chip and recovers with room to spare', () => {
  function play(budget, cost, frames, start = 0) {
    let now = start
    for (let i = 0; i < frames; i++) {
      now += cost(budget.ratio)
      budget.frame(true, now)
    }
    return now
  }
  const quick = frameBudget(1.75)
  play(quick, () => 16.7, 2000)
  assert.equal(quick.ratio, 1.75)
  const weak = frameBudget(1.5)
  const now = play(weak, ratio => 8 + 26 * ratio ** 2, 1500)
  assert.ok(weak.ratio < 1.1 && weak.ratio >= 0.75, String(weak.ratio))
  assert.ok(8 + 26 * weak.ratio ** 2 < 36)
  // Looking out over the lake costs less, then the busy street returns.
  const later = play(weak, () => 16.7, 3000, now)
  assert.equal(weak.ratio, 1.5)
  play(weak, ratio => 8 + 26 * ratio ** 2, 1500, later)
  assert.ok(weak.ratio < 1.1)
  // A slow processor or a 30 Hz screen gains nothing from a blurred picture.
  const capped = frameBudget(1.6)
  play(capped, () => 50, 700)
  assert.equal(capped.ratio, 1.6)
  // A resting view is redrawn about 15 times a second on every machine.
  const still = frameBudget(1)
  for (let i = 0; i < 3000; i++) still.frame(false, i * 66)
  assert.equal(still.ratio, 1)
  assert.equal(still.fit(2), 2)
})

test('recurring missed refreshes lower the resolution, isolated stalls do not', () => {
  for (const every of [1, 4, 12]) {
    const budget = frameBudget(1.5)
    let now = 0, changes = 0, misses = 0
    for (let i = 0; i < 240; i++) {
      const late = budget.ratio > 1.4 && i % every === 0
      if (late) misses++
      now += late ? 33.33 : 16.67
      if (budget.frame(true, now)) changes++
    }
    if (every === 12) assert.equal(changes, 0)
    else {
      assert.equal(changes, 1, 'keep the setting that brought smooth motion back')
      assert.ok(misses <= 32 / every, 'react within the first second')
    }
  }
})

test('failed increases return to the smooth setting and become less frequent', () => {
  const budget = frameBudget(1.5), changes = []
  let now = 0
  for (let i = 0; i < 1500; i++) {
    now += budget.ratio > 1.4 ? 33.33 : 16.67
    if (budget.frame(true, now)) changes.push({ i, ratio: budget.ratio })
  }
  const [first, up, back, later, again] = changes
  assert.ok(up.ratio > 1.4 && first.ratio < 1.4)
  assert.equal(back.ratio, first.ratio)
  assert.equal(again.ratio, first.ratio)
  assert.ok(later.i - back.i > up.i - first.i)
})

test('a fixed refresh rate restores sharpness and a new screen gets a fresh trial', () => {
  const budget = frameBudget(1.5)
  let now = 0, changes = 0
  for (let i = 0; i < 400; i++) if (budget.frame(true, now += 33.33)) changes++
  assert.equal(changes, 2)
  assert.equal(budget.ratio, 1.5)
  budget.fit(1.75)
  for (let i = 0; i < 100; i++) budget.frame(true, now += 8 + 20 * budget.ratio ** 2)
  assert.ok(budget.ratio < 1.1)
})

test('the town behind you and its rooms are sent in small portions after the first view, without showing any of it', async () => {
  const mesh = (name, points = 30, x = 0) => {
    const geometry = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3 * points), 3))
    geometry.computeBoundingSphere()
    const it = Object.assign(new T.Mesh(geometry), { name })
    it.position.x = x
    return it
  }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), sun = new T.DirectionalLight()
  scene.fog = new T.FogExp2(0xffffff, 0.001)
  const street = mesh('street', 30, 90), snow = mesh('snow', 30, -20), lake = mesh('lake'), house = new T.Group(), wall = mesh('wall', 30, 40)
  const room = new T.Group(), cupboard = new T.Group(), hand = mesh('hand'), porch = mesh('porch')
  snow.visible = room.visible = cupboard.visible = false
  cupboard.add(mesh('cup'), mesh('plate'))
  room.add(...Array.from({ length: 50 }, (_, i) => mesh('box ' + i)), mesh('bread', 15000), mesh('shelf', 15000), cupboard)
  room.children[3].layers.disable(0)
  wall.add(porch)
  house.add(wall, room)
  camera.add(hand)
  scene.add(sun, street, snow, lake, house, camera)
  scene.updateMatrixWorld()
  const look = () => { const rows = []; scene.traverse(o => rows.push([o.name, o.visible, o.layers.mask, o.frustumCulled, o.children.length, o.parent?.uuid, Object.keys(o).length])); return rows }
  const before = look(), pictures = []
  let target = null
  // One program needs a little longer. Every look at a program counts as a millisecond.
  let clock = 0, frames = 0, wait = 3
  const program = slow => ({ isReady: () => !slow || --wait < 0, getUniforms() { assert.ok(!slow || wait < 0); clock++ }, getAttributes() {} })
  const compiled = [], kept = new Map()
  const renderer = {
    info: { programs: [] }, properties: { get: material => kept.get(material) ?? {} }, getContext: () => ({ flush() {}, fenceSync: () => null }), domElement: new EventTarget(),
    // Every fifth thing in the rooms needs another program.
    compile(root, at, where) {
      // The programs depend on the lights, the haze and the surroundings of the town.
      const lights = []
      where.traverseVisible(o => { if (o.isLight) lights.push(o) })
      assert.deepEqual(lights, [sun])
      assert.ok(at === camera && where.isScene && where.fog === scene.fog && where.environment === scene.environment)
      root.traverse(o => {
        if (compiled.push(o.name) % 5 === 1) this.info.programs.push(program(compiled.length === 11))
        kept.set(o.material, { programs: new Map([['one', this.info.programs.at(-1)]]) })
      })
    },
    shadowMap: { needsUpdate: true },
    getRenderTarget: () => target, setRenderTarget(to) { target = to },
    render(scene, camera) {
      const seen = []
      const visit = o => {
        if (!o.visible) return
        if (o.layers.test(camera.layers) && (o.isMesh || o.isLight)) seen.push(o.isLight ? 'sun' : o.name)
        o.children.forEach(visit)
      }
      visit(scene)
      assert.ok(seen.every(name => name === 'sun' || outdoors.has(name) || compiled.includes(name)), 'compiled first')
      pictures.push({ seen, target, shadows: this.shadowMap.needsUpdate, still: !scene.matrixWorldAutoUpdate })
    },
  }
  const removed = mesh('gone'), known = new Set([lake])
  const inside = surfacesOf([room, camera], known), outside = nearestFirst(surfacesOf([scene], known), { x: 0, z: 0 })
  const outdoors = new Set(['snow', 'wall', 'porch', 'street'])
  assert.deepEqual(outside.map(o => o.name), [...outdoors])
  assert.equal(portions(inside).length, 6)
  const frame = async () => { frames++ }, queue = programQueue(renderer, camera, lightsOf(scene), 4, frame)
  await queue.complete()
  await drawLater(renderer, scene, camera, queue, () => [...outside, removed], [{ at: room, surfaces: inside }], undefined, frame, () => clock)
  assert.equal(pictures.length, 7)
  assert.ok(frames >= pictures.length + 3, String(frames))
  assert.ok(wait < 0)
  const names = pictures.flatMap(({ seen }) => seen.filter(name => name !== 'sun')), indoors = names.filter(name => !outdoors.has(name))
  assert.deepEqual(names.filter(name => outdoors.has(name)), [...outdoors])
  assert.deepEqual(compiled, indoors)
  assert.deepEqual(indoors, [...Array.from({ length: 50 }, (_, i) => 'box ' + i), 'bread', 'shelf', 'cup', 'plate', 'hand'])
  for (const { seen, target, shadows, still } of pictures) {
    assert.equal(seen[0], 'sun', 'the programs depend on the lights')
    assert.ok(target?.isRenderTarget && target.width === 1 && !shadows && still)
    assert.ok(seen.length <= 25)
  }
  assert.deepEqual(look(), before)
  assert.equal(target, null)
  assert.ok(renderer.shadowMap.needsUpdate && scene.matrixWorldAutoUpdate)
})

test('street sheets are sent once before a turn without starting any deferred room painting', () => {
  const scene = new T.Scene(), sent = []
  const sheet = (width = 1024, nodeName = 'CANVAS') => {
    const map = new T.Texture({ width, height: 1024, nodeName })
    map.needsUpdate = true
    return map
  }
  const wall = sheet(), sign = sheet(512), room = sheet()
  let painted = false
  paintLater(room, (function* () { painted = true })())
  const shared = new T.MeshLambertMaterial({ map: wall })
  const building = new T.Group()
  scene.add(building)
  building.add(new T.Mesh(undefined, shared), new T.Mesh(undefined, [
    shared, new T.MeshLambertMaterial({ map: wall, emissiveMap: sign }),
    new T.MeshLambertMaterial({ map: sheet(64), emissiveMap: room }),
    new T.MeshLambertMaterial({ map: sheet(2048, 'IMG') }),
  ]))
  prepareFacades({ initTexture: map => sent.push(map) }, scene)
  assert.deepEqual(sent, [wall, sign])
  assert.equal(painted, false)
  assert.equal(room.image.width, 1024)
  assert.equal(painted, true)
})

test('the warm-up budget separates texture uploads even when a group fits in a single draw', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const picture = () => {
    const texture = new T.Texture()
    texture.needsUpdate = true
    return texture
  }
  const wall = picture(), light = picture(), ignored = picture()
  const first = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ map: wall, emissiveMap: light }))
  const second = new T.Mesh(first.geometry, new T.MeshBasicMaterial({ map: wall }))
  const removed = new T.Mesh(first.geometry, new T.MeshBasicMaterial({ map: ignored }))
  scene.add(first, second)
  let clock = 0, frame = 0
  const seen = []
  const renderer = {
    shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render() { seen.push([frame, 'draw']) },
    initTexture(map) { seen.push([frame, map]); clock += 5 },
  }
  await drawLater(renderer, scene, camera, { there: () => true }, () => [first, second, removed], [], undefined, async () => { frame++ }, () => clock)
  assert.deepEqual(seen, [[1, wall], [2, light], [3, 'draw']])
})

test('a shop and a street never send geometry in the same animation frame', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), draws = []
  const street = new T.Mesh(new T.BoxGeometry()), shop = street.clone()
  scene.add(street, shop)
  // Browsers call everyone waiting for the next refresh together.
  let refresh = 0, waiting
  const frame = () => waiting ??= new Promise(resolve => setImmediate(() => {
    refresh++
    waiting = null
    resolve()
  }))
  const renderer = {
    shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render(scene) { draws.push([refresh, scene.children[0].id]) },
  }
  const queue = { there: () => true, add() {} }
  await drawLater(renderer, scene, camera, queue, () => [street], [{ surfaces: [shop] }], undefined, frame, () => 0)
  assert.deepEqual(draws, [[2, street.id], [3, shop.id]])
})

test('the room nearest to the walker is ready first, and no room waits for the streets', async t => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), log = []
  const thing = name => Object.assign(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9000 * 3), 3))), { name })
  const room = (name, x) => {
    const at = new T.Group()
    at.position.x = x
    at.add(thing(name))
    scene.add(at)
    return { at, surfaces: at.children }
  }
  const streets = Array.from({ length: 30 }, (_, i) => thing('street ' + i)), pocket = thing('pocket')
  scene.add(...streets, camera)
  camera.add(pocket)
  const rooms = [{ surfaces: [pocket] }, room('station shop', 700), room('market', 90), room('sun shop', 40)]
  scene.updateMatrixWorld()
  let frames = 0, most = 0
  // The fake programs measure their work in frames. Use that clock for
  // the upload budget too, so a busy test runner cannot spend the whole
  // two milliseconds before the queue even asks for the first shop.
  t.mock.method(performance, 'now', () => frames)
  const kept = new Map(), frame = () => new Promise(resolve => setImmediate(() => { frames++; resolve() }))
  const renderer = {
    info: { programs: [] }, properties: { get: material => kept.get(material) ?? {} }, getContext: () => ({ flush() {}, fenceSync: () => null }), domElement: new EventTarget(),
    shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    compile(root) { root.traverse(({ name, material }) => {
      log.push('ask ' + name)
      // The market's program takes thirty frames, and that of one street even longer.
      const ready = frames + ({ market: 30, 'street 2': 60 }[name] ?? 0)
      const program = { isReady: () => frames >= ready, getUniforms() { log.push('ready ' + name) }, getAttributes() {} }
      this.info.programs.push(program)
      kept.set(material, { programs: new Map([['one', program]]) })
      most = Math.max(most, this.info.programs.filter(program => !program.isReady()).length)
    }) },
    render(scene) {
      const { name } = scene.children.find(o => o.isMesh)
      log.push(name)
      // The walker jumps to the station as soon as the first shop is there.
      if (name === 'sun shop') camera.position.x = 690
    },
  }
  const queue = programQueue(renderer, camera, lightsOf(scene), 4, frame)
  queue.add(streets[2], () => 0)
  await queue.complete()
  await drawLater(renderer, scene, camera, queue, () => streets, rooms, undefined, frame)
  const indoors = log.filter(entry => !entry.includes('street'))
  assert.deepEqual(indoors.filter(entry => entry.startsWith('ask')), ['ask sun shop', 'ask market', 'ask station shop', 'ask pocket'], 'the closest first')
  assert.ok(most <= 2, 'only a few at a time')
  assert.deepEqual(indoors.filter(entry => !/^(ask|ready)/.test(entry)), ['sun shop', 'station shop', 'market', 'pocket'])
  for (const name of ['sun shop', 'market', 'station shop', 'pocket', 'street 2']) {
    const ready = log.indexOf('ready ' + name)
    assert.ok(ready >= 0 && ready < log.indexOf(name), name)
  }
  assert.equal(log.filter(entry => entry.startsWith('street')).length, 30)
  assert.ok(log.indexOf('sun shop') < log.indexOf('street 5'))
  // The streets go on while a shop has to wait, and the others while one of them has to.
  assert.ok(log.slice(log.indexOf('sun shop'), log.indexOf('ready market')).filter(entry => entry.startsWith('street')).length >= 5)
  assert.equal(log.at(-1), 'street 2')
})

test('the nearest street uses the full scale and tilt of the building', () => {
  const block = new T.Group(), wall = new T.Mesh(), porch = new T.Mesh()
  block.rotation.z = Math.PI / 2
  block.scale.setScalar(3)
  block.position.x = 50
  block.add(wall)
  block.updateMatrixWorld()
  wall.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 10, 0), 5)
  porch.geometry.boundingSphere = new T.Sphere(new T.Vector3(10, 0, 0), 1)
  assert.deepEqual(nearestFirst([porch, wall], { x: 0, z: 0 }), [wall, porch])
  assert.equal(wall.geometry.boundingSphere.radius, 5)
})

test('street uploads follow a walker who leaves the starting area before the first pass finishes', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), sent = []
  const street = x => {
    const shape = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(7000 * 3), 3))
    shape.computeBoundingSphere()
    const mesh = new T.Mesh(shape)
    mesh.position.x = x
    scene.add(mesh)
    return mesh
  }
  const blocks = [0, 10, 20, 80, 90, 100].map(street)
  scene.updateMatrixWorld()
  const renderer = {
    shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render(scene) {
      sent.push(scene.children[0].position.x)
      camera.position.x = 100
    },
  }
  // The last street gets its program just as the walker reaches it.
  const queue = { there: mesh => mesh !== blocks.at(-1) || sent.length > 0 }
  await drawLater(renderer, scene, camera, queue, () => blocks, [], undefined, async () => {})
  assert.deepEqual(sent, [0, 100, 90, 80, 20, 10])
})

test('on a phone each room is prepared on the way to it, one after the other', async () => {
  const street = new T.Group(), asked = []
  street.position.z = 10
  const rooms = [['market', 300], ['flat', 100], ['sun shop', 130]].map(([name, x]) => {
    const at = new T.Object3D()
    at.position.x = x
    street.add(at)
    return Object.assign(() => at, { at, title: name })
  })
  let ready
  const look = roomsAhead(rooms, ({ title }) => new Promise(resolve => {
    asked.push(title)
    ready = () => { resolve(); return new Promise(setImmediate) }
  }))
  look({ x: -30, z: 10 })
  assert.deepEqual(asked, [], 'too far away')
  look({ x: 0, z: 10 })
  look({ x: 40, z: 10 })
  assert.deepEqual(asked, ['flat'], 'the walk has to go on meanwhile')
  await ready()
  look({ x: 40, z: 10 })
  await ready()
  look({ x: 90, z: 10 })
  assert.deepEqual(asked, ['flat', 'sun shop'])
  look({ x: 290, z: 10 })
  await ready()
  look({ x: 100, z: 10 })
  assert.deepEqual(asked, ['flat', 'sun shop', 'market'], 'each of them once')
})

test('a sheet that only the program of a material knows is painted in the pauses and sent before the room is drawn', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), at = new T.Group(), log = []
  const shade = new T.CanvasTexture({ width: 8, height: 8 }), material = new T.MeshLambertMaterial()
  at.add(new T.Mesh(new T.BoxGeometry(), material))
  scene.add(at, camera)
  paintLater(shade, (function* () { log.push('first strokes'); yield; log.push('last strokes') })())
  const renderer = {
    info: { programs: [] }, shadowMap: {}, getRenderTarget() {}, setRenderTarget() {}, compile() {},
    properties: { get: asked => asked === material ? { uniforms: { shade: { value: shade }, size: { value: 2 } } } : {} },
    initTexture(map) { log.push(map === shade ? 'sent' : 'another') },
    render() { log.push('drawn') },
  }
  await drawLater(renderer, scene, camera, { add() {}, there: () => true }, () => [], [{ at, surfaces: at.children }], undefined, () => new Promise(setImmediate))
  assert.deepEqual(log, ['first strokes', 'last strokes', 'sent', 'drawn'])
})

test('long work gives everybody else a turn, and comes to the same as in one go', async () => {
  function* sum(of) {
    let all = 0
    for (const value of of) { yield; all += value }
    return all
  }
  let turns = 0
  const pause = async () => { turns++ }
  assert.equal(await inTurns(sum([1, 2, 3]), pause, 0), 6)
  assert.equal(turns, 3)
  assert.equal(await inTurns(sum([1, 2, 3]), pause, 1000), 6)
  assert.equal(turns, 3, 'short work needs none')
  assert.equal(atOnce(sum([1, 2, 3])), 6)
})

test('what the first picture measures is measured before it, one shape at a time', () => {
  const scene = new T.Scene(), shape = (count, usage) => {
    const position = new T.BufferAttribute(new Float32Array(3 * count), 3)
    if (usage) position.setUsage(usage)
    const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', position))
    scene.add(mesh)
    return mesh
  }
  const hill = shape(3000), twin = new T.Mesh(hill.geometry), house = shape(2400), cup = shape(30), sails = shape(3000, T.DynamicDrawUsage), hidden = shape(3000)
  scene.add(twin)
  hidden.visible = false
  assert.equal([...sized(scene)].length, 2)
  assert.ok(hill.geometry.boundingSphere && house.geometry.boundingSphere)
  for (const mesh of [cup, sails, hidden]) assert.equal(mesh.geometry.boundingSphere, null)
})

test('the map does not wait for its relief, which is worked out a little at a time with every height read once', () => {
  let asked = 0, step
  const steps = hillshade((x, z) => (asked++, x < 0 ? x / 4 : z / 8), 32)
  do {
    const before = asked
    step = steps.next()
    assert.ok(asked - before <= 3 * 177, `${asked - before} heights without a pause`)
  } while (!step.done)
  assert.equal(asked, 177 ** 2)
  const at = (column, row) => [...step.value.slice(4 * (175 * row + column), 4 * (175 * row + column) + 4)]
  assert.deepEqual([at(20, 90), at(150, 90)], [[255, 253, 224, 27], [255, 253, 224, 14]], 'rises to the east, then to the south')
})

test('long work rests while nobody has a use for it', async () => {
  let steps = 0, goOn
  const work = inSlices(function* () {
    for (; steps < 3; steps++) yield
    return 'done'
  }(), () => !goOn && new Promise(resolve => { goOn = resolve }))
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(steps, 0)
  goOn()
  assert.equal(await work, 'done')
  assert.equal(steps, 3)
})

test('background jobs take turns even when the browser has no spare time', async t => {
  const turns = [], log = []
  const original = globalThis.requestIdleCallback
  t.after(() => {
    if (original) globalThis.requestIdleCallback = original
    else delete globalThis.requestIdleCallback
  })
  globalThis.requestIdleCallback = callback => turns.push(callback)
  let now = 0
  t.mock.method(performance, 'now', () => now)
  function* work(name) {
    for (let i = 0; i < 2; i++) {
      log.push(name)
      now++
      yield
    }
    return name
  }
  const names = ['room', 'rain', 'map']
  const results = Promise.all(names.map(name => inSlices(work(name))))
  const settle = () => new Promise(setImmediate)
  await settle()
  for (let i = 0; i < 9; i++) {
    assert.equal(turns.length, 1)
    turns.shift()({ didTimeout: true, timeRemaining: () => 0 })
    await settle()
  }
  assert.deepEqual(log, [...names, ...names])
  assert.deepEqual(await results, names)
  assert.equal(turns.length, 0)
})

test('a room is furnished in the pauses of the walk before its turn, or at once for whoever comes earlier', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), log = []
  const room = (name, x) => {
    const at = new T.Group()
    at.position.x = x
    scene.add(at)
    const furnish = stepwise(function* () {
      const inside = Object.assign(new T.Mesh(new T.BoxGeometry()), { name })
      for (const part of ['walls', 'shelves', 'goods']) {
        log.push(part + ' of the ' + name)
        // Longer than a pause.
        for (const until = performance.now() + 9; performance.now() < until;);
        yield
      }
      at.add(inside)
      return inside
    }, at)
    return { at, furnish, ahead: furnish.ahead, get surfaces() { return [furnish()] } }
  }
  const market = room('market', 90), kiosk = room('kiosk', 20), library = room('library', 700)
  // Somebody is at the door of the library when only its walls are there.
  const early = library.ahead()
  early.next()
  assert.deepEqual(log, ['walls of the library'])
  assert.equal(library.at.children.length, 0)
  const inside = library.furnish()
  assert.deepEqual(log, ['walls of the library', 'shelves of the library', 'goods of the library'])
  assert.ok(library.furnish() === inside && early.next().done && library.at.children.length === 1, 'nothing is made twice')
  log.length = 0
  let turns = 0
  const count = setInterval(() => log.push('turn ' + ++turns))
  const renderer = {
    shadowMap: {}, getRenderTarget() {}, setRenderTarget() {},
    render(scene) { log.push(scene.children.find(o => o.isMesh).name) },
  }
  const queue = { add: ({ name }) => log.push('ask ' + name), there: () => true }
  const sent = []
  for (const room of [market, kiosk, library]) room.sent = () => sent.push(log.at(-1))
  await drawLater(renderer, scene, camera, queue, () => [], [market, kiosk, library], undefined, () => new Promise(resolve => setImmediate(resolve)))
  clearInterval(count)
  assert.deepEqual(sent, ['kiosk', 'market', 'library'], 'a room can replace its window panes only after its last draw')
  const work = log.filter(entry => !entry.startsWith('turn')), parts = name => ['walls', 'shelves', 'goods'].map(part => part + ' of the ' + name)
  assert.deepEqual(work.filter(entry => entry.includes(' ')), [...parts('kiosk'), 'ask kiosk', ...parts('market'), 'ask market', 'ask library'])
  assert.deepEqual(work.filter(entry => !entry.includes(' ')), ['kiosk', 'market', 'library'])
  assert.ok(work.indexOf('kiosk') < work.indexOf('ask market'), 'the nearby kiosk reaches the card while the market is being furnished')
  for (const name of ['kiosk', 'market']) {
    const [walls, shelves, goods] = parts(name).map(part => log.indexOf(part))
    assert.ok(shelves > walls + 1 && goods > shelves + 1, 'others get a turn between two steps')
  }
})

test('a medium street and its snow share the same cuts while a compact mesh stays whole', () => {
  const scene = new T.Scene(), position = new Float32Array(12000 * 9)
  for (let i = 0; i < position.length; i += 9) {
    const x = i % 2 ? 600 : 0
    position.set([x, 0, 0, x + 1, 0, 0, x, 0, 1], i)
  }
  const surface = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(position, 3))
  const street = new T.Mesh(surface), snow = new T.Mesh(surface)
  const compact = new T.Mesh(surface.clone().scale(.1, 1, 1))
  scene.add(street, snow, compact)
  assert.equal(cullCells(scene), 2)
  assert.equal(compact.children.length, 0)
  assert.equal(street.children.length, 1)
  assert.equal(street.children[0].geometry, snow.children[0].geometry)
  for (const part of [street, street.children[0]]) {
    assert.equal(part.geometry.index.count, 6000 * 3)
    assert.ok(part.geometry.boundingSphere.radius < 1)
  }
})
