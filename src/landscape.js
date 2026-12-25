import { findPlaces, sharePlaces, withPlaces } from './groundPlaces.js'
import { inRailClearing, onRailApron } from './zelyonaya.js'
import { isBroadleaf, onLanePlots, onPlotFloor } from './zelyonayaPlan.js'
import { onLakeFloor, onLakePlots } from './zaozyornayaPlan.js'
import { onLadozhskaya, onLadozhskayaFloor } from './ladozhskayaPlan.js'
import { bendClearing, onBendPaving } from './railBendPlan.js'
import { inCrossingYard } from './crossingYard.js'
import { onPioneerPaving, hallMeadow } from './pioneerGreen.js'
import { inCourt } from './fountainPlan.js'
import { byYard } from './novYards.js'
import { waterVisibility, reuseReflection, spareView } from './waterVisibility.js'
import { snowPrints, winterSand, winterIce } from './lakeWinter.js'
import { shoreOpening, beachClearing, shoreSurface, sandTrack } from './shoreAccess.js'
import { pathDistance } from './ridgeClearings.js'
import { ridgeHeight } from './eastRidge.js'
import { eastSurface, parishSoil, noise } from './stoneSurface.js'
import { looseGround } from './grit.js'
import { pondFinder, wildPonds } from './pondPlan.js'
import { lifeTexture, lilyPads, pondWater } from './pondWater.js'
import { runningWater } from './streams.js'
import { minerals } from './granite.js'
import { knollGround, knollLight } from './knollGround.js'
import { onEastSite } from './novostroyekPlan.js'
import { onShopBay } from './shopApproaches.js'
import { kniClearing } from './kniPlan.js'
import { inSlices } from './frameBudget.js'
import { forestFloor } from './treeShade.js'
import { litterMap, fallenLeaves, driftingLeaves } from './forestFloor.js'
import { groveGLSL } from './creekWood.js'
import { homeLeaf } from './homeWood.js'
import { trackMargin } from './forestPlan.js'
import { branchAtlas } from './branchAtlas.js'
import { fireweed } from './plantAtlas.js'
import { nearbyTrees, treeLimits, detailGLSL, breezeGLSL, woodGLSL, standingStem } from './treeDetail.js'
import { climbTrees } from './climbTrees.js'
import { plantTree, plantShrub, treePose, heldAt, raised, variationGLSL } from './treePlacement.js'
import { brightest, formLimits, treeViews, viewGLSL } from './treeViews.js'
import { clearing, onExercisePad } from './centralPlan.js'
import { inGrocer } from './grocerPlan.js'
import { inPlots } from './upperPlots.js'
import { courtWinter } from './courtWinter.js'
import { inLakeBend } from './lakeRoad.js'
import { townOpening } from './novostroyekRoadPlan.js'
import { stationRoadsOpening } from './stationRoadsPlan.js'
import { yardWood } from './stationRoads.js'
import { onCentreBay } from './centrePlan.js'
import { onHospital } from './hospitalPlan.js'
import { onLawn, onRestHouse, restGrove } from './restHousePlan.js'
import { mistGLSL } from './groundMist.js'
import { onMilka } from './milkaPlan.js'
import { bankGround } from './dutyPlan.js'
import { onFireStation, stationGrounds } from './fireStationPlan.js'
import { cornerPlot, onCorner } from './tsentralnayaPlan.js'
import { onPineRoad } from './pineRoadPlan.js'
import { onRoadPlots, onSouthRoad, stoneView } from './southRoadPlan.js'
import { onShkolnayaFloor, onShkolnayaPlots } from './shkolnayaPlan.js'
import { onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { byMiddleStreet, onMiddleFloor, onMiddlePlots } from './tsentralnayaHomesPlan.js'
import { pondOpening } from './forestPondPlan.js'
import { inGarden } from './allotmentPlan.js'
import { bedTexture, clearWater, growOnBed, lakeLilies, lilyRafts, troddenSand } from './lakeBed.js'
import { vergeSurface } from './okunovkaVerge.js'
import { lakeFloor, woodClearing } from './lakeWoods.js'
import { matPicture, matStep, matWater } from './railMat.js'
import { reedOpening, meadowShader, marshTreeHeight, onSandHeaps } from './railMarsh.js'
import { gardenMargin } from './pondGardens.js'
import { cornerView, cornerGrove } from './crossroads.js'
import { thinSnow } from './junctionSnow.js'
import { atShop } from './shopPlan.js'
import { onEastLawn } from './eastGardens.js'
import { courtLawn } from './courtGardens.js'
import { bankSurface, forkMargin } from './gagarinaFork.js'
import { inClearing } from './ridges.js'
import { onPionerskaya } from './pionerskaya.js'
import { onStreet, trodden } from './pionerskayaPlan.js'
import { inHedge, onStreet as onMolodyozhnaya } from './molodyozhnayaPlan.js'
import { planted as onYubileynaya } from './yubileynayaPlan.js'
import { knollOpen, lotMeadow } from './waterTowerPlan.js'
import { onStadium, schoolClearing, schoolRegrowth } from './stadiumPlan.js'
import { loversBirch, loversTreeHeight } from './loversRockPlan.js'
import { powerClearing, onPowerApron } from './substationPlan.js'
import { inStationYard } from './stationYard.js'
import { stationClearing } from './stationGardens.js'
import { onRailApproach } from './levelCrossing.js'
import { onForecourt, onYardDrive, railLocal } from './stationPlan.js'
import { onPlaza } from './plazas.js'
import { onTurnLawn } from './gagarinaPlan.js'
import * as T from 'three'
import { plantGlade } from './glades.js'
import { billboardTiles, cullByBox, forestRange } from './spatialBatches.js'
import { hash, treeIndex } from './fallenSticks.js'
import { drawnKind, grownAmongOthers, isLeafy, treeHeight, treeKind } from './treeKinds.js'
import { groveGround } from './groveGround.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

export const rand = (() => {
  let s = 34287
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
})()
export const clamp = T.MathUtils.clamp
export { sampler } from './paving.js'
// Reuse the same index buffers across the survey. Distant cells have a full set of boundary
// vertices so they meet high resolution tiles without cracks.
function terrainIndex(n, stride) {
  const indices = [],
    row = n + 1
  for (let z = 0; z < n; z += stride)
    for (let x = 0; x < n; x += stride) {
      const a = z * row + x,
        b = a + stride,
        c = a + stride * row,
        d = c + stride
      if (stride === 1 || (x > 0 && x + stride < n && z > 0 && z + stride < n)) {
        indices.push(a, c, b, b, c, d)
      } else {
        const center = (a + d) / 2
        for (const [u, v, step, split] of [
          [a, c, row, x === 0],
          [c, d, 1, z + stride === n],
          [d, b, -row, x + stride === n],
          [b, a, -1, z === 0],
        ]) {
          if (split) for (let j = u; j !== v; j += step) indices.push(j, j + step, center)
          else indices.push(u, v, center)
        }
      }
    }
  return new T.Uint16BufferAttribute(indices, 1)
}
export function turf(scene, heights, ground, season, assets, cover, tracks, shade) {
  const dim = Math.sqrt(heights.length),
    cell = 5600 / (dim - 1),
    n = (dim - 1) / 14
  const fine = terrainIndex(n, 1),
    middle = terrainIndex(n, 2),
    coarse = n % 4 ? middle : terrainIndex(n, 4)
  cover.minFilter = cover.magFilter = T.NearestFilter
  cover.generateMipmaps = false
  ground.colorSpace = T.SRGBColorSpace
  ground.anisotropy = 8
  const litter = litterMap()
  const surface = (s) => {
    courtWinter(s, season, assets)
    minerals(s, assets)
    s.vertexShader =
      'attribute float wet; attribute vec4 grove; attribute vec4 fillDepth; varying float bankWet,sandFill; varying vec4 stand; varying vec3 woodland;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bankWet=wet; stand=grove; sandFill=fillDepth.x; woodland=fillDepth.yzw;
      rockP=position;
      rockN=normal;
    `,
      )
    s.uniforms.season = season
    for (const [k, v] of Object.entries({
      cover,
      snowTracks: tracks,
      fen: assets.bog,
      geology: assets.geology,
      haul: assets.haul,
      grass: assets.grass_ground,
      rootShade: shade.map,
      shadeCentre: shade.centre,
      floorMap: assets.forrest_ground_01,
      litterMap: litter,
    }))
      s.uniforms[k] = { value: v }
    s.fragmentShader =
      noise +
      '\n' +
      snowPrints +
      'varying float bankWet,sandFill; varying vec4 stand; varying vec3 woodland; float knollRise=0.; uniform sampler2D fen,haul,geology,cover,grass,floorMap; uniform vec3 season;\n' +
      forestFloor +
      fallenLeaves +
      groveGLSL +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 m=vMapUv*5600.;
      vec3 grassGrain=texture2D(grass,m/6.).rgb*vec3(2.12,2.03,2.8);
      vec3 weights=groundWeights(vMapUv+clamp(grassGrain.rb-.75,-.6,.6)*.000064);
      // The aerial view under the trees round the quarry bleeds in from the white stone.
      // At the head of the hiking trail the wood also takes in the rim of the stone floor.
      if(rockP.x< -700. && rockP.z> -1450. && rockP.z<640.){
        float wooded=weights.x+(rockP.x< -2560.?weights.z:0.);
        float pale=smoothstep(.13,.3,dot(diffuseColor.rgb,vec3(.3,.6,.1)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.1,.043),pale*smoothstep(0.,.6,wooded));
      }
      // Red roofs in the aerial view must not stain the gravel beside them.
      diffuseColor.r=min(diffuseColor.r,mix(1.,1.27*diffuseColor.g,weights.z));
      vec3 grain=grassGrain*max(0.,1.-dot(weights,vec3(1.)));
      if(weights.x>0.)grain+=weights.x*texture2D(floorMap,m/7.).rgb*vec3(2.3,2.72,3.8);
      if(weights.y>0.)grain+=weights.y*sandTone(m/11.)*1.83;
      if(weights.z>0.)grain+=weights.z*vec3(dot(texture2D(fragments,m/7.).rgb,vec3(.96,1.73,.86)));
      float close=1.-smoothstep(55.,360.,vViewPosition.z);
      diffuseColor.rgb*=mix(vec3(1.),pow(grain,vec3(1.83)),.54+.46*close);
      vec2 town=m-vec2(2800.);
      sandy=.5*weights.y;
      // The pair of mown tracks below the bus stop near St George's.
      vec2 stopBank=vec2(town.x,-town.y)-vec2(1041.4,380.7);
      if(town.x>1025.4 && town.x<1096.4 && town.y> -419.7 && town.y< -374.7){
        float d=min(abs(stopBank.y-stopBank.x*.58-sin(stopBank.x*.18)*.6),abs(stopBank.x-stopBank.y*.326+sin(stopBank.y*.21)));
        float field=smoothstep(-6.,4.,stopBank.y+3.*(grassGrain.r-.57))*smoothstep(-5.,2.,dot(stopBank,vec2(.76,.64)))*(1.-smoothstep(23.,38.,stopBank.y))*
          (1.-smoothstep(33.,53.,stopBank.x))*smoothstep(-16.,-7.,stopBank.x);
        float cut=1.-smoothstep(.55,1.45,d+.44*(grassGrain.r-.57));
        vec3 tint=mix(vec3(.33,.307,.085),vec3(.105,.235,.041),cut);
        diffuseColor.rgb=mix(diffuseColor.rgb,tint*clamp(grassGrain*1.55,.39,1.44),field*(.6+.27*cut));
      }
      // Damp grass on the banks below the transmission lines.
      if(town.x>329. && town.x<440. && town.y> -123. && town.y<64.){
        float east=town.x+.34*town.y;
        float bank=smoothstep(325.,349.,east)*(1.-smoothstep(390.,417.,east));
        bank*=smoothstep(-123.,-74.,town.y)*(1.-smoothstep(38.,64.,town.y));
        float clump=texture2D(grass,town*.338).r;
        float silt=texture2D(floorMap,town*.147).g;
        vec3 herbs=mix(vec3(.106,.086,.036),vec3(.134,.207,.049),smoothstep(.24,.56,silt+.34*clump));
        herbs*=clamp(.08+1.92*clump+.51*silt,.38,1.44);
        diffuseColor.rgb=mix(diffuseColor.rgb,herbs,.67*bank*close);
      }
      // Broken ground on the exposed bend, then moss among the
      // boulders at the wooded turnoff farther south.
      if (town.x>1820. && town.x<2120. && town.y<8. && town.y> -328.) {
        vec2 q=town*vec2(1.,-1.);
        float blend=(1.-smoothstep(.77,1.,max(abs(q.x-1970.)/150.,abs(q.y-160.)/168.)))*close;
        float moss=texture2D(grass,q*.21).g;
        float gravel=texture2D(fragments,q*.37).g;
        float litter=texture2D(floorMap,q*.45).g;
        float clearing=1.-smoothstep(22.,48.,distance(q,vec2(1938.,51.))+18.*(moss-.36));
        float green=smoothstep(.28,.54,moss+.24*litter-.055*clearing);
        vec3 earth=mix(vec3(.092,.077,.042),vec3(.278,.218,.162),clearing);
        vec3 ground=mix(earth,vec3(.091,.142,.035),green);
        ground*=clamp(.38+1.21*moss+.95*(gravel-.23)+1.09*(litter-.29),.29,1.58);
        diffuseColor.rgb=mix(diffuseColor.rgb,ground,.78*blend);
      }
      float woods=weights.x;
      // The dirt track beyond the courtyard crosses a mixed stand.
      // Blend the leaf litter out before reaching the paved lane.
      if (town.x>1042. && town.x<1199. && town.y< -109. && town.y> -239.){
        float edge=smoothstep(110.,126.,-town.y)*(1.-smoothstep(208.,239.,-town.y));
        edge*=smoothstep(1042.,1065.,town.x)*(1.-smoothstep(1179.,1199.,town.x));
        woods=max(woods,edge);
        vec3 peat=texture2D(floorMap,town*.249).rgb;
        float fleck=texture2D(fragments,town*.643).g;
        float clump=texture2D(grass,town*.144).g;
        float needles=smoothstep(.46,.71,clump+.37*fleck+peat.r*.33);
        vec3 carpet=mix(vec3(.086,.065,.045),vec3(.074,.098,.031),needles);
        carpet*=max(.26,.21+fleck*1.68+2.19*(peat.g-.36));
        diffuseColor.rgb=mix(diffuseColor.rgb,carpet,.87*edge*close);
      }
      // Ratnoye's north beach. Break up the sand with a damp strip at
      // the edge of the lake and grass beneath the first row of pines.
      if(town.x> -860. && town.x< -746. && town.y>1502. && town.y<1575.){
        float patches=texture2D(grass,m/8.83).g;
        vec2 broken=vec2(.84*town.x+.54*town.y,.84*town.y-.54*town.x);
        float grain=1.09*dot(sandTone(m/17.),vec3(.51,1.04,.43));
        float bank=mix(1511.5,1515.3,clamp((town.x+828.)/9.4,0.,1.));
        bank+=1.8*clamp((town.x+819.)/16.,0.,1.)-3.2*clamp((town.x+795.)/20.,0.,1.);
        bank+=3.2*clamp((-839.-town.x)/10.,0.,1.);
        float dry=smoothstep(.015,1.05,town.y-bank+1.1*(patches-.4));
        float green=smoothstep(.0,1.,.26*(town.y-1529.)+.07*(town.x+804.)+patches*5.6-1.89);
        green*=smoothstep(-817.,-801.,town.x);
        float sandPatch=smoothstep(-851.,-844.,town.x)*(1.-smoothstep(-786.,-767.,town.x));
        sandPatch*=1.-smoothstep(1542.,1553.,town.y+patches*6.);
        float ripple=sandTone(town.yx/43.).g;
        vec3 tint=mix(vec3(.167,.097,.058),vec3(.48,.343,.219),dry)*(.33+.67*grain)*(.4+ripple);
        tint=mix(tint,vec3(.145,.154,.045)*patches*2.22,green*.93);
        float groundBlend=smoothstep(-860.,-849.,town.x)*(1.-smoothstep(-759.,-746.,town.x));
        groundBlend*=1.-smoothstep(1561.,1575.,town.y);
        float flecks=texture2D(fragments,broken*.76).g;
        tint*=.89+.07*flecks+.12*ripple;
        float moss=smoothstep(1538.,1554.,town.y-.12*(town.x+814.)+patches*8.-2.);
        float mottling=texture2D(grass,broken*.31).r;
        vec3 root=vec3(.099,.119,.051)*(.18+.72*patches+.39*flecks+.74*mottling);
        float clearing=smoothstep(-855.,-840.,town.x)*(1.-smoothstep(-784.,-758.,town.x));
        float bankTurf=1.-smoothstep(1513.,1532.,town.y+patches*6.);
        float open=max(sandPatch,bankTurf*clearing)*(.99-.92*moss);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(root,tint,open),groundBlend);
        // The lake keeps smoothing the sand that it reaches.
        sandy=mix(sandy,open*(1.-.8*green)*mix(.12,1.,smoothstep(.2,.9,dry)),groundBlend);
      }
      float lawn=1.-smoothstep(14.,42.,abs(town.y-159.+(town.x-1143.)*.369));
      lawn*=smoothstep(933.,1020.,town.x)*(1.-smoothstep(1380.,1490.,town.x));
      // Mown island flanking the bus bay, between the uphill lane and 41К-160.
      float island=smoothstep(1493.,1508.,town.x)*(1.-smoothstep(1577.,1586.,town.x));
      island*=smoothstep(60.,66.,town.y)*(1.-smoothstep(72.,80.,town.y+.36*(town.x-1575.)));
      // The lawns along Pionerskaya, from the school to the bend.
      vec2 along=mat2(.9371,-.3491,-.3491,-.9371)*(town-vec2(1047.4,395.3));
      lawn=max(lawn,smoothstep(2.,14.,along.x)*(1.-smoothstep(246.,268.,along.x))*smoothstep(-22.,-13.,along.y)*(1.-smoothstep(17.,31.,along.y)));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.51,1.08,.87),max(lawn,island));
      // The school court and east edge of Gagarina include patches of
      // lawn within the coarse tree-cover raster.
      vec2 around=abs(town-vec2(1021.,403.))/vec2(48.,45.);
      float yard=1.-smoothstep(.69,1.15,max(around.x,around.y));
      float verge=1.-smoothstep(6.,16.,abs(town.x-1052.-(town.y-119.)*.38));
      yard=max(yard,verge*(1.-smoothstep(19.,49.,abs(town.y-119.))));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.235,.073)*texture2D(grass,m/5.).rgb*2.04,yard*.76);
      // Recover grass and bare earth below the old roofs. The July
      // underlay is too coarse to resolve the lawns and unpaved yards.
      vec2 pStreet = town - vec2(1047.4,395.3);
      vec2 slope = vec2(dot(pStreet,vec2(.936,-.353)),dot(pStreet,vec2(-.353,-.936)));
      float bank = (1.-smoothstep(54.,68.,abs(slope.x-60.)))*(1.-smoothstep(29.,39.,abs(slope.y-16.)));
      vec2 lot = town - vec2(655.3,-827.85);
      vec2 rail=vec2(dot(lot,vec2(-.484,.875)),dot(lot,vec2(.875,.484)));
      float garden=(1.-smoothstep(21.,30.,abs(rail.x)))*(1.-smoothstep(19.,31.,abs(rail.y+3.)));
      vec2 depotDelta=town-vec2(777.1,-1066.1);
      vec2 depot=vec2(dot(depotDelta,vec2(.5765,-.8171)),dot(depotDelta,vec2(-.8171,-.5765)));
      float depotVerge=(1.-smoothstep(85.,100.,abs(depot.x+7.)))*(1.-smoothstep(34.,49.,abs(depot.y+52.)));
      // Lawns around the silicate-brick courts beside Priozerskoye.
      float west=(1.-smoothstep(51.,86.,abs(town.x+42.+.52*town.y-47.)))*
        smoothstep(118.,175.,town.y)*(1.-smoothstep(438.,520.,town.y));
      west=max(west,1.-smoothstep(.71,1.,length((town-vec2(-132.,372.))/vec2(145.,157.))));
      west=max(west,1.-smoothstep(.72,1.,length((town-vec2(94.,95.))/vec2(63.,72.))));
      // Replace the baked-in roof colour beneath the roadside gardens.
      west=max(west,1.-smoothstep(.73,1.,length((town-vec2(178.,-55.))/vec2(77.,112.))));
      west=max(west,1.-smoothstep(.73,1.,length((town-vec2(-315.,381.))/vec2(72.,113.))));
      west=max(west,1.-smoothstep(.69,1.,length((town-vec2(46.,178.))/vec2(66.,50.))));
      // The verges of the highway from the bus stop to the southern hill.
      vec2 shosse=vec2(dot(town-vec2(66.,-30.),vec2(.62,-.78)),dot(town-vec2(66.,-30.),vec2(.78,.62))-7.);
      west=max(west,(1.-smoothstep(24.,40.,abs(shosse.y-5.)))*(1.-smoothstep(215.,245.,abs(shosse.x-10.))));
      west=max(west,1.-smoothstep(.67,1.,length((town-vec2(1258.,242.))/vec2(47.,48.))));
      west=max(west,1.-smoothstep(.73,1.,length((town-vec2(950.,73.))/vec2(141.,125.))));
      west=max(west,1.-smoothstep(.71,1.,length((town-vec2(1135.,6.))/vec2(130.,181.))));
      west=max(west,1.-smoothstep(.74,1.,length((town-vec2(936.,-1094.))/vec2(86.,108.))));
      west=max(west,1.-smoothstep(.75,1.,length((town-vec2(1308.,164.))/vec2(116.,82.))));
      west=max(west,1.-smoothstep(.79,1.,length((town-vec2(1004.,260.))/vec2(93.,142.))));
      west=max(west,1.-smoothstep(.76,1.,length((town-vec2(1194.,419.))/vec2(62.,75.))));
      west=max(west,1.-smoothstep(.77,1.,length((town-vec2(1311.,-257.))/vec2(47.,56.))));
      garden=max(garden,max(depotVerge,west));
      if(max(garden,bank)>.0){
        float clump=texture2D(grass,m.yx/3.87).g;
        float fleck=texture2D(grass,m/1.65).r;
        vec3 turf=vec3(.146,.224,.062)*pow(max(.24,clump*1.71+fleck*.68),1.65);
        vec3 dry=vec3(.23,.19,.106)*(.41+fleck*1.28);
        float edge=smoothstep(.33,.59,fleck+.19*clump);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,dry,edge*(.59-.4*max(depotVerge,west))),(.79+.176*west)*max(garden,bank));
      }
      // Grass round the post office and the old shop, worn to soil under the poplars.
      if(rockP.x>1096. && rockP.x<1262. && rockP.z> -262. && rockP.z< -158.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(1096.,1110.,rockP.x)*(1.-smoothstep(1250.,1262.,rockP.x))*smoothstep(-262.,-246.,rockP.z)*(1.-smoothstep(-172.,-158.,rockP.z));
        float worn=smoothstep(.42,.62,texture2D(floorMap,rockP.xz*.043).g+.3*fleck);
        vec3 turf=vec3(.15,.225,.062)*pow(max(.24,clump*1.71+fleck*.68),1.65);
        vec3 soil=vec3(.17,.14,.095)*(.41+fleck*1.28);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf*1.12,soil,worn*.36),.9*edge);
      }
      // Grass of the yards and verges on Shkolnaya and Kooperatsii, where the view from above is dry and brown.
      if(rockP.x>90. && rockP.x<360. && rockP.z>2590. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(90.,118.,rockP.x)*(1.-smoothstep(330.,360.,rockP.x))*smoothstep(2590.,2625.,rockP.z);
        float worn=smoothstep(.42,.6,texture2D(floorMap,rockP.xz*.041).g+.3*fleck);
        vec3 turf=vec3(.142,.222,.058)*pow(max(.24,clump*1.71+fleck*.68),1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.185,.15,.1)*(.41+fleck*1.28),worn*.42),.88*edge*(1.-.6*weights.x));
      }
      if(rockP.x> -950. && rockP.x< -715. && rockP.z>2595. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(-950.,-915.,rockP.x)*(1.-smoothstep(-745.,-715.,rockP.x))*smoothstep(2595.,2625.,rockP.z);
        float worn=smoothstep(.46,.66,texture2D(floorMap,rockP.xz*.037).g+.3*fleck);
        vec3 turf=vec3(.148,.236,.056)*pow(max(.24,clump*1.71+fleck*.68),1.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.19,.165,.09)*(.41+fleck*1.28),worn*.3),.9*edge*(1.-.6*weights.x));
      }
      // Almaz: meadow that nobody cuts, straw-coloured in patches, with greener grass near the houses.
      if(rockP.x> -1062. && rockP.x< -690. && rockP.z> -2801. && rockP.z< -2400.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(-1062.,-1030.,rockP.x)*(1.-smoothstep(-740.,-690.,rockP.x))*(1.-smoothstep(-2470.,-2400.,rockP.z));
        // Blades lie in all directions, so three scales of the grass picture are set against each other.
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float straw=smoothstep(.05,1.,.2+5.*(texture2D(floorMap,rockP.xz*.027).g-.53)+.6*lie);
        float tuft=clamp(.32+1.1*lie,.28,1.9);
        vec3 turf=vec3(.112,.168,.04)*tuft;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.268,.226,.098)*tuft,straw*.72),.92*edge*(1.-.6*weights.x));
      }
      // The garden streets in the south-east: green grass between the plots, worn to earth here and there.
      ${[[1936, 2392, 2556], [2506, 2764, 2684]].map(([west, east, north]) => `if(rockP.x>${west}. && rockP.x<${east}. && rockP.z>${north}. && rockP.z<2801.){
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float edge=smoothstep(${west}.,${west + 28}.,rockP.x)*(1.-smoothstep(${east - 28}.,${east}.,rockP.x))*smoothstep(${north}.,${north + 28}.,rockP.z);
        // As in Almaz, three scales of the grass picture keep the lawn from looking combed. Paths between the beds are worn.
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float straw=smoothstep(.2,1.1,.1+5.*(texture2D(floorMap,rockP.xz*.031).g-.53)+.6*lie);
        float worn=smoothstep(.5,.68,texture2D(floorMap,rockP.xz*.047+.37).g+.25*fleck);
        float tuft=clamp(.4+1.1*lie,.34,1.9);
        vec3 turf=mix(vec3(.112,.232,.036)*tuft,vec3(.215,.25,.075)*tuft,straw*.42);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.2,.165,.1)*(.41+fleck*1.28),worn*.34),.9*edge*(1.-.6*weights.x));
      }`).join('\n      ')}
      // Tsentralnaya from the shops to the garages: lush verges and gardens beside the narrow road.
      if(rockP.x> -185. && rockP.x<50. && rockP.z> -440. && rockP.z< -185.){
        vec2 d=rockP.xz-vec2(15.7,-215.1);
        float s=dot(d,vec2(-.5906,-.807)), off=dot(d,vec2(.807,-.5906));
        float edge=(1.-smoothstep(26.,44.,abs(off)))*smoothstep(-14.,8.,s)*(1.-smoothstep(214.,250.,s));
        float clump=texture2D(grass,m.yx/3.87).g, fleck=texture2D(grass,m/1.65).r;
        float lie=.5+5.5*(clump-.378)+4.*(fleck-.431)+6.*(texture2D(grass,m/9.4).g-.378);
        float worn=smoothstep(.52,.68,texture2D(floorMap,rockP.xz*.047+.37).g+.25*fleck);
        float tuft=clamp(.4+1.1*lie,.34,1.9);
        vec3 turf=vec3(.108,.212,.036)*tuft;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(turf,vec3(.2,.165,.1)*(.41+fleck*1.28),worn*.3),.9*edge*(1.-.6*weights.x));
      }
      // The bank by the southern half of the station platform.${bankGround}
      // The narrow island in front of No. 9 is mostly trodden earth.
      if(rockP.x>1018. && rockP.x<1084. && rockP.z> -206. && rockP.z< -170.){
        vec2 d=rockP.xz-vec2(1055.6,-191.43);
        float s=dot(d,vec2(.938,.346)), off=dot(d,vec2(-.346,.938));
        float fleck=texture2D(grass,m/1.65).r, clump=texture2D(grass,m.yx/3.87).g;
        float on=smoothstep(3.,3.4,off)*(1.-smoothstep(6.7,7.1,off))*smoothstep(-35.,-34.,s)*(1.-smoothstep(25.,28.,s));
        vec3 soil=mix(vec3(.22,.18,.125)*(.45+fleck*1.2),vec3(.12,.165,.05)*pow(max(.24,clump*1.71+fleck*.68),1.4),smoothstep(.5,.68,clump+.35*fleck));
        diffuseColor.rgb=mix(diffuseColor.rgb,soil,.88*on);
      }
      if(depot.x > -42. && depot.x < 183. && abs(depot.y-5.) < 11.) {
        vec3 gravel=texture2D(fragments,m/2.14).rgb;
        float end=(1.-smoothstep(105.,112.,abs(depot.x-70.)))*(1.-smoothstep(6.2,10.9,abs(depot.y-5.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.23,.19)*pow(dot(gravel,vec3(.61,1.22,.7)),1.62),end);
        stony=max(stony,.75*end);
      }
      // Compacted sand in the hollow beside Priozerskoye. Keep the
      // edges broken up where the bank and the footpath meet the yard.
      if (town.x > -301. && town.x < -248. && town.y > 373. && town.y < 430.) {
        vec2 d=town-vec2(-274.,400.);
        vec2 court=vec2(dot(d,vec2(.895,.446)),dot(d,vec2(.446,-.895)));
        vec2 edge=abs(court)-vec2(7.1,13.35);
        float rim=length(max(edge,vec2(0.)))+min(max(edge.x,edge.y),0.);
        vec3 grit=texture2D(fragments,m*.29).rgb;
        float rough=texture2D(grass,m*.169).g;
        float wear=smoothstep(1.24,5.79,rim+3.15*(rough-.25)+2.3*(grit.r-.27));
        float grain=dot(grit,vec3(.86,1.56,.83));
        vec3 sand=vec3(.50,.368,.195)*(.63+.28*grain)*(.88+.44*rough);
        diffuseColor.rgb=mix(sand,diffuseColor.rgb,wear);
        sandy=mix(.55,sandy,wear);
        stony=mix(.14,stony,wear);
      }
      // Finer fill between and below the ballast shoulders.
      if(town.x>232.&&town.x<313.&&town.y>66.&&town.y<165.){
        float side=town.x-284.-(.096*(113.-town.y)+.0023*pow(abs(town.y-114.),2.));
        float edge=texture2D(fragments,m/4.).r;
        float apron=(1.-smoothstep(6.,8.,abs(side-3.)+2.*edge))*(1.-smoothstep(31.,42.,abs(town.y-114.)));
        vec3 bed=texture2D(fragments,m/2.8).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.38,.36)*pow(dot(bed,vec3(.63,1.3,.66)),2.),apron);
        stony=max(stony,.8*apron);
      }
      if(town.x>288. && town.x<358. && town.y> -76. && town.y<19.){
        float side=town.x-319.+.36*(town.y+29.);
        vec3 stones=texture2D(fragments,m/2.21).rgb;
        float rim=abs(side)+1.73*(stones.g-.26);
        float spread=(1.-smoothstep(5.23,7.52,rim))*(1.-smoothstep(31.,45.,abs(town.y+29.)));
        float trackbed=pow(dot(stones,vec3(.57,1.34,.64)),1.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.308,.251,.191)*trackbed,.94*spread);
        stony=max(stony,.6*spread);
      }
      // The aerial image bleeds the bright car park into the narrow lawns.
      // Keep the turf under the supermarket kerbs green through the summer.
      if (rockP.x > 1290. && rockP.x < 1326. && rockP.z > 0. && rockP.z < 42.) {
        vec2 q = rockP.xz - vec2(1316.6,16.8);
        vec2 shop = vec2(dot(q,vec2(.664,-.748)),dot(q,vec2(.748,.664)));
        float edge = max(abs(shop.x+6.8)-7.3,abs(shop.y+4.8)-12.6);
        float tuft = texture2D(grass,m*.41).g;
        float soil = texture2D(floorMap,m*.229).g;
        vec3 lawnSoil = mix(vec3(.123,.091,.041),vec3(.088,.136,.032),smoothstep(.26,.61,tuft+.31*soil));
        lawnSoil *= clamp(.12+1.41*tuft+.74*soil,.48,1.42);
        diffuseColor.rgb = mix(diffuseColor.rgb,lawnSoil,.96*(1.-smoothstep(0.,3.5,edge)));
      }
      vec2 speck=floor(vMapUv*189000.);
      float detail=fract(52.982*fract(dot(speck,vec2(.06711056,.00583715))));
      // On plain white snow the squares of this pattern show, like cloth.
      if(season.z>.5 && close>.5)detail=.5+2.6*(texture(grits,vec3(m*.83,1.)).b-.486);
      float mask=smoothstep(.006,.12,diffuseColor.g-diffuseColor.b);
      diffuseColor.rgb *= mix(vec3(1.),vec3(1.28,.87,.78),mask*season.y);
      diffuseColor.rgb *= mix(vec3(1.),vec3(1.11,1.18,1.13),mask*season.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.63,.74)*(.56+diffuseColor.g*1.5),season.z*.96);
      if(season.z>.5 && close>.0){
        float rough=texture2D(floorMap,m*.51).g;
        float flakes=texture2D(fragments,m*.31).r;
        float cover=smoothstep(.202,.41,rough*.37+flakes*.74);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.845,.888,.944)*(.71+.61*rough),close*(.11+.85*cover));
        ${thinSnow}
      }
      ${meadowShader}
      ${lakeFloor}
      ${vergeSurface}
      vec3 exposure=texture2D(geology,(vMapUv*1400.+.5)/1401.).rgb;
      vec2 wide=fwidth(m);
      float footprint=max(wide.x,wide.y), knolls=0., rocky=0.;
      if(max(exposure.r,exposure.g)>.003){
        vec3 n=normalize(rockN);
        float grade=1.-n.y;
        float pit=smoothstep(.021,.64,exposure.g);
        float chips=texture2D(fragments,m*.34).g;
        float grain=texture2D(fragments,m*1.74).g;
        float vein=texture2D(fragments,mat2(.046,.016,-.016,.046)*m).g;
        float wash=sandTone(m*.022).g;
        float streak=sandTone(mat2(.043,.02,-.009,.017)*m).r;
        float bare=smoothstep(.06,.87,exposure.r+(vein-.27)*1.67+(chips-.27)*.87);
        vec3 rock=granite(rockP,n,pit,season.z,vViewPosition.z);
        if(pit<.95){
          float tuft=texture2D(crust,m*.17).g;
          // The same colours as the cliffs, from the samples at hand. A call to the full
          // weathering here adds seconds to the first load.
          float zone=2.6*(texture2D(crust,rockP.xz*.011+rockP.y*.004).g-.35)+.7*(tuft-.35)+.81;
          vec3 worn=rock*mix(vec3(1.09,.92,.85),mix(vec3(1.01,.98,.95),vec3(.76,.78,.8),smoothstep(.5,.82,zone)),smoothstep(.1,.45,zone));
          // Crusts, moss and lichen grow on it. Where soil lies in the hollows the floor of the forest goes on.
          vec4 knoll=knollFloor(worn,rockP,n,exposure.r,stand.x,grain,chips,vViewPosition.z,footprint,season,knollRise);
          knoll.rgb=mix(knoll.rgb,vec3(.73,.79,.86)*(.76+.8*grain),.97*season.z*smoothstep(.34,.76,n.y+.5*(grain-.27)+.45*(tuft-.33)));
          rock=mix(rock,knoll.rgb,1.-pit);
          knolls=(1.-pit)*smoothstep(.01,.08,exposure.r+.06*(chips-.27));
          rocky=knolls*knoll.a;
          bare=mix(knolls,bare,pit);
          // The map shows most of it as rock, but only the stone is.
          weights.z*=1.-knolls;
        }
        // Sifted fines settle on the flat haul surfaces. The steeper cuts
        // show broken grey stone mixed with exposed granite.
        float fine=smoothstep(.28,.72,streak+wash*.28-.15+vein-.27);
        vec3 dust=mix(vec3(.19,.168,.156),vec3(.467,.407,.368),fine);
        dust*=clamp(.83+grain*.62,.48,1.5)*(.68+.5*wash);
        float fresh=smoothstep(.064,.84,exposure.b+grade+(vein-.27)*1.87);
        vec3 rubble=vec3(.231,.226,.232)*clamp(.79+.9*(chips-.27),.23,1.66)
          *clamp(.84+.6*grain,.29,1.62)*(.6+1.42*vein);
        vec3 fill=mix(dust,rubble,fresh);
        fill=mix(fill,vec3(.73,.79,.84)*(.73+.87*grain),season.z*(1.-.43*fresh)*.93);
        float steep=smoothstep(.13,.35,grade+(chips-.27)*.44), flat_=pit*(1.-steep);
        vec3 cut=mix(fill,rock,steep);
        stony=mix(stony,mix(.42,.8,fresh),flat_);
        sandy=mix(sandy,.35*(1.-fresh),flat_);
        // The quarry mask also replaces the old satellite hue on pit floors.
        diffuseColor.rgb=mix(diffuseColor.rgb,rock,bare);
        vec3 satellite=texture2D(map,vMapUv).rgb;
        float localTone=clamp(dot(satellite,vec3(.82,1.14,.59)),.5,1.44);
        cut*=mix(1.,localTone,.57);
        cut=mix(cut,mix(vec3(dot(satellite,vec3(.27,.52,.21))),satellite,.46),(.32-.23*fresh)*(1.-close)*(1.-season.z));
        if(rockP.x>0. && rockP.x<1536. && rockP.z< -1024. && rockP.z> -2560.){
          float road=texture2D(haul,vec2(rockP.x,-rockP.z-1024.)/1536.).r*15.9375;
          float side=road+1.7*(vein-.27)+.96*(chips-.27)+.4*(grain-.28);
          float roll=1.-smoothstep(.24,.72,abs(abs(side-3.05)-1.63));
          float swept=1.-smoothstep(3.73,8.72,side);
          float lane=(1.-smoothstep(4.72,6.34,side))*roll;
          vec3 fines=mix(vec3(.37,.317,.271),vec3(.573,.509,.45),.36+.59*lane);
          fines*=clamp(.72+chips*.3+grain*.28+vein*.33,.54,1.52);
          float driven=swept*(.77+.21*lane)*(1.-smoothstep(.025,.108,grade));
          cut=mix(cut,fines,driven*(1.-.84*season.z));
          stony=mix(stony,mix(.36,.14,lane),driven*pit);
          sandy*=1.-driven;
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,cut,pit);
      }
      // Pale fines on the south-facing spoil terraces. The form and
      // elevation are the existing terrain, with wash running down the face.
      if(rockP.x> -41. && rockP.x<405. && rockP.z< -946. && rockP.z> -1278.){
        vec2 p=rockP.xz;
        vec2 fall=vec2(p.x*.86+p.y*.19,rockP.y);
        float grain=sandTone(p*.24).g;
        float furrow=sandTone(fall*vec2(.041,.0067)).g;
        float rill=sin(.89*fall.x+.061*fall.y+furrow*1.8);
        float scar=texture2D(fragments,fall*vec2(.023,.0037)).g;
        float wall=smoothstep(18.,24.,rockP.y+5.*(scar-.32));
        wall*=smoothstep(-1278.,-1198.,p.y)*(1.-smoothstep(343.,405.,p.x));
        wall*=smoothstep(-41.,-14.,p.x)*(1.-smoothstep(-986.,-946.,p.y));
        float bench=smoothstep(86.,110.,p.x)*(1.-smoothstep(1.4,3.1,abs(rockP.y-37.+scar*3.)));
        vec3 fines=mix(vec3(.477,.422,.311),vec3(.694,.598,.434),smoothstep(.08,.65,furrow+.24*rill));
        fines*=clamp(.67+grain*.38+scar*.36,.69,1.14);
        fines=mix(fines,vec3(.125,.129,.061),bench*.96);
        diffuseColor.rgb=mix(diffuseColor.rgb,fines,wall*(1.-season.z*.87));
        sandy=mix(sandy,.4,wall*(1.-bench));
        stony=mix(stony,.2,wall*(1.-bench));
      }
      if(rockP.x>1321. && rockP.x<1766. && rockP.z> -827. && rockP.z< -382.) {
        vec2 p=rockP.xz;
        vec2 field=(p-vec2(1319.5,-828.5))/448.;
        vec4 mask=texture2D(fen,field);
        float edge=min(min(field.x,1.-field.x),min(field.y,1.-field.y));
        float fade=smoothstep(.005,.068,edge);
        vec3 fissure=texture2D(fracture,p*mat2(.087,.023,-.012,.123)).rgb;
        float drift=texture2D(grass,p*.043).g;
        float chaff=texture2D(grass,p*.374).r;
        float needle=texture2D(floorMap,p.yx*.22).r;
        float fine=texture2D(floorMap,p*.74).g;
        float seam=texture2D(fragments,p*vec2(.124,.434)).r;
        float humus=clamp(.22+1.28*needle+.84*chaff+.64*fine,.34,1.58);
        vec3 under=mix(vec3(.064,.073,.028),vec3(.14,.115,.069),smoothstep(.15,.36,drift+needle*.38));
        under=mix(under,vec3(.208,.15,.094),smoothstep(.19,.438,drift+seam*.22)*mask.a);
        float stain=fbm(p*.29);
        float growth=mask.b*.84+.47*(fissure.g-.41)+.42*(seam-.29)+.43*(drift-.28);
        vec3 lichen=texture2D(crust,p*.286).rgb;
        float pepper=texture2D(fragments,p*1.59).g;
        float cracks=abs(fract(p.x*.031+p.y*.116+.121*fissure.g+.049*seam)-.51);
        float flake=smoothstep(.31,.509,lichen.r+.29*pepper+.053*fissure.g);
        float cushion=smoothstep(.35,.64,drift*.35+.53*lichen.g+.31*needle+.22*stain);
        vec3 slab=mix(vec3(.049,.041,.037),vec3(.187,.162,.146),fissure.r);
        slab=mix(slab,vec3(.047,.058,.019)*humus,cushion);
        slab*=clamp(.15+1.08*fissure.g+.81*seam+.67*pepper,.33,1.56);
        slab=mix(slab,vec3(.374,.38,.316)*(.31+1.59*lichen.g),flake);
        slab*=.37+.63*smoothstep(.002,.016,cracks);
        slab*=.21+.79*smoothstep(.26,.75,stain);
        float moss=smoothstep(.50,.76,stain+.24*(lichen.r-.31));
        slab=mix(slab,vec3(.032,.038,.012)*humus,.84*moss);
        float spore=texture2D(crust,p*.66).r;
        float fleck=smoothstep(.58,.735,spore*.51+pepper*.42+stain*.38);
        slab*=.40+.75*noise(p*8.)+.5*(spore-.2);
        slab=mix(slab,vec3(.38,.41,.356)*(.23+1.31*spore),fleck*.82);
        vec3 dry=mix(under*humus,slab,smoothstep(.35,.69,growth));
        float waterline=(mask.r-.502)*31.87;
        float fringe=1.-smoothstep(.2,3.5,waterline+.77*(needle-.27));
        float hummock=fbm(p*vec2(.078,.13)+stain*.34);
        vec3 sphagnum=mix(vec3(.047,.065,.012),vec3(.159,.129,.033),smoothstep(.29,.68,hummock));
        sphagnum*=.29+.93*stain+.47*noise(p*4.1);
        sphagnum*=vec3(.84,.99,.83)*(.67+.61*noise(p*11.4));
        float clearing=1.-smoothstep(8.,21.,length((p-vec2(1434.,-544.))*vec2(.92,.69))+8.*(stain-.48));
        dry=mix(dry,vec3(.219,.143,.096)*(.48+1.87*seam+.61*(fine-.46)),clearing*.82);
        sphagnum*=clamp(.33+1.16*chaff+.88*fine+.86*seam,.42,1.51);
        vec3 soil=mix(dry,sphagnum,mask.g);
        soil=mix(soil,vec3(.033,.029,.015)*humus,fringe*.89);
        soil*=mix(vec3(1.),vec3(1.37,.82,.52),season.y);
        soil*=mix(vec3(1.),vec3(.91,1.27,.79),season.x);
        float ice=smoothstep(.09,.43,needle*.73+fine*.396+.13*mask.g+.11*drift);
        soil=mix(soil,vec3(.735,.806,.909)*(.66+.95*fine),season.z*(.37+.63*ice));
        float strength=max(clearing,max(.66*mask.a,max(mask.g,max(mask.b,fringe))));
        diffuseColor.rgb=mix(diffuseColor.rgb,soil,fade*max(strength,.49*smoothstep(1358.,1382.,p.x)));
      }
      ${eastSurface}
      ${bankSurface}
      if(rockP.x>1037. && rockP.x<1096. && rockP.z> -99. && rockP.z< -40.){
        ${forkMargin}
      }
      ${parishSoil}
      ${yardWood}
      ${shoreSurface}
      ${troddenSand}
      ${winterSand}
      if(rockP.x>1210. && rockP.x<1460. && rockP.z>0. && rockP.z<390.){
        vec2 p=rockP.xz;
        vec2 along=vec2(.894,.448);
        vec2 q=p-vec2(1382.,40.);
        float apron=length(vec2(dot(q,along)*.074,dot(q,vec2(-along.y,along.x))*.036));
        float yards=length((p-vec2(1272.,275.))*vec2(.024,.011));
        float yardDist=min(min(apron,yards),length((p-vec2(1401.,111.))*vec2(.046,.058)));
        float trail=noise(p*.36)*.64+noise(p*1.7)*.36;
        float yardCover=1.-smoothstep(.44,1.08,yardDist+trail*.29);
        float gravel=texture2D(fragments,p*.37).r;
        float soil=texture2D(floorMap,p*.24).g;
        vec3 tint=mix(vec3(.155,.115,.081),vec3(.094,.112,.036),smoothstep(.25,.72,trail+.18*soil));
        tint*=clamp(.29+gravel*2.12+soil*1.57,.41,1.64);
        // Feather the coarse land-cover cells at the wooded entrances.
        vec2 rel=p-vec2(1344.,70.);
        vec2 edge=vec2(rel.x-.22*rel.y,rel.y+.22*rel.x);
        float forest=1.-smoothstep(.57,1.03,length(edge*vec2(.015,.022))+.14*trail);
        float hill=1.-smoothstep(.58,1.,length((p-vec2(1338.,149.))*vec2(.015,.018))+.12*trail);
        float brush=max(forest,hill);
        vec3 moss=mix(vec3(.119,.079,.046),vec3(.075,.104,.033),smoothstep(.16,.63,trail+.076*soil));
        moss*=clamp(.17+soil*2.35+gravel*.75,.33,1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,moss,(1.-season.z)*brush*.95);
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,(1.-season.z)*yardCover*.76);
      }
      // The aerial ground texture contains a flat teal water mask.
      // Replace the exposed fringe with damp grit, needles and sand.
      if(bankWet<-.001){
        vec2 p=rockP.xz;
        float grit=texture2D(fragments,p*.84).r;
        float damp=texture2D(floorMap,p*.246).g;
        float fleck=sandTone(p*.21).r;
        float windrow=texture2D(grass,p*.173).r;
        float light=clamp(.15+grit*1.57+damp*.85+fleck*.49,.29,1.63);
        float bar=smoothstep(-857.,-838.,p.x)*(1.-smoothstep(-792.,-769.,p.x))*smoothstep(1480.,1508.,-p.y);
        float rim=smoothstep(.43,.98,-bankWet+.22*(damp-.31));
        light=mix(light,.82+.5*fleck,bar);
        vec3 shingle=mix(vec3(.122,.086,.048),vec3(.088,.096,.031),smoothstep(.21,.46,windrow));
        vec3 bank=mix(shingle,vec3(.385,.246,.122),bar)*light*(1.-.48*rim);
        // A dark band of sand where the water has just been.
        bank*=1.-bar*vec3(.4,.44,.48)*(1.-smoothstep(.014,.06,rockP.y-43.49+.07*(damp-.28)+.03*(grit-.3)));
        if(p.x>1940. && p.x<2042. && p.y>150. && p.y<221.){
          float wet=1.-smoothstep(.012,.175,rockP.y-13.45+.064*(grit-.27));
          vec3 gravel=vec3(.25,.167,.101)*clamp(.23+grit*2.21+fleck*.41,.31,1.57);
          bank=mix(bank,gravel,smoothstep(.12,.74,.44+damp-.65*windrow))*(1.-.62*wet);
        }
        bool looked=(p.x> -1062. && p.x< -636. && p.y> -1556. && p.y< -1172.) || (p.x>1940. && p.x<2042. && p.y>150. && p.y<221.) || (p.x>150. && p.x<330. && p.y> -410. && p.y< -80.);
        if(!looked){
          // Peat at the foot of the bank, moss and trodden turf on the lip.
          float tuss=noise(p*1.27)*.6+noise(p*4.3)*.4;
          float peat=smoothstep(.62,.93,-bankWet+.34*(tuss-.5));
          vec3 lip=mix(vec3(.098,.079,.036),vec3(.066,.099,.027),smoothstep(.34,.62,tuss))*(.36+1.25*damp+.75*grit);
          bank=mix(lip,vec3(.043,.032,.02)*(.45+1.2*damp+.8*grit),peat);
        }
        float dust=smoothstep(.046,.34,damp*.47+fleck*.28+.34*bar+.4*rim);
        bank=mix(bank,vec3(.738,.81,.89)*(.8+.6*damp),season.z*dust);
        diffuseColor.rgb=mix(diffuseColor.rgb,bank,smoothstep(.02,.71,-bankWet));
      }
      if(bankWet>.001){
        float grit=texture2D(fragments,m*.821).g;
        float cobble=texture2D(fragments,m*.17).g;
        float moss=texture2D(floorMap,m*.44).g;
        vec3 sand=mix(vec3(.068,.047,.029),vec3(.318,.249,.193),smoothstep(.19,.46,grit));
        vec3 wet=mix(sand,vec3(.063,.086,.039),smoothstep(.24,.48,moss));
        wet*=clamp(.19+grit*1.83+cobble*1.14,.27,1.7);
        float fringe=smoothstep(.018,.67,bankWet+grit*.82-.214);
        diffuseColor.rgb=mix(diffuseColor.rgb,wet,fringe*(1.-season.z*.81));
      }
      // Leaf mould and nettles in the wet wood along the creek.
      if(town.x>296. && town.x<376. && town.y<130. && town.y>5.){
        float wood=creekGrove(vec2(town.x,-town.y));
        float mould=texture2D(floorMap,town*.21).g*.6+texture2D(grass,town*.093).g*.7;
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.052,.043,.022),vec3(.05,.074,.022),smoothstep(.3,.62,mould))*(.45+1.3*mould)*(1.+vec3(.9,.45,.1)*season.y),.82*wood*(1.-season.z));
        woods=max(woods,.93*wood);
      }
      woods=max(max(woods,stand.x*(1.-max(weights.y,weights.z))),.9*knolls)*(1.-.95*rocky);
      // The big meadows are green down to the soil, in the same swathes as their grass.
      if(stand.y>0.&&season.z<1.){
        float swath=.5+.25*sin(dot(rockP.xz,vec2(.23,.17)))+.25*cos(dot(rockP.xz,vec2(.13,-.31)));
        vec3 sward=mix(vec3(.072,.1,.021),vec3(.125,.082,.026),season.y)*mix(vec3(1.),vec3(.9,1.15,.9),season.x);
        sward*=(.78+.5*swath)*clamp(.3+1.25*grassGrain.g,.5,1.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,sward,.8*stand.y*(1.-woods)*(1.-max(weights.y,weights.z))*(1.-season.z));
      }
      float shade=0.;
      if(vViewPosition.z<90.){
        if(vViewPosition.z<33.)shade=texture2D(rootShade,(rockP.xz-shadeCentre)/80.+.5).r;
        woods=max(woods,.89*smoothstep(.04,.59,shade));
        // The map calls strips of ground under these crowns grass. The ground picture is
        // dark there, so lay needles and leaves over it as in the woods on either side.
        if(vViewPosition.z<32. && town.x>1540. && town.x<1940. && town.y< -150. && town.y> -560.){
          float tone=dot(texture2D(map,vMapUv).rgb,vec3(.33));
          float canopy=(1.-smoothstep(.026,.07,tone))*(1.-sandFill)*(1.-max(weights.y,weights.z));
          woods=max(woods,.9*canopy);
          diffuseColor.rgb=max(diffuseColor.rgb,vec3(.03,.026,.014)*canopy*(1.-season.z));
        }
      }
      woods*=1.-smoothstep(.04,.62,abs(bankWet));
      if(woods>.01 && season.z<.5)diffuseColor.rgb=forestBed(diffuseColor.rgb,town,woods,shade,length(vViewPosition),stand.zw);
      diffuseColor.rgb*=1.-.56*shade*(1.-smoothstep(21.,32.,length(vViewPosition)));
      // Nothing lies loose where grass has grown over it or needles have fallen. Snow fills
      // the gaps between stones and softens the hollows in the sand.
      float hidden=(1.-min(1.,woods))*(1.-smoothstep(.0,.045,min(diffuseColor.g-diffuseColor.r,diffuseColor.g-diffuseColor.b)));
      stony*=hidden*(1.-.92*season.z);
      sandy*=hidden*(1.-.4*season.z);
      diffuseColor.rgb*=1.+(detail-.5)*.129*(1.-smoothstep(15.,120.,vViewPosition.z))*(1.-min(1.,2.*(stony+sandy)));
    `,
      )
      // Its samplers are the ones of minerals(), which stand between the helpers above and main().
      .replace('void main() {', () => knollGround + 'void main() {')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + knollLight)
    looseGround(s, assets)
  }
  // Each tile's program holds the places that lie on it. The text before compiling
  // already shows where they are.
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert, draft = { uniforms: {}, vertexShader, fragmentShader }
  surface(draft)
  const span = n * cell
  const tiles = Array.from({ length: 196 }, (_, i) => {
    const west = (i % 14) * span - 2800, north = Math.floor(i / 14) * span - 2800
    return [west, west + span, north, north + span]
  })
  const { programs, uses } = sharePlaces(findPlaces(draft.fragmentShader), tiles)
  const grounds = programs.map((keep, i) => {
    const mat = new T.MeshLambertMaterial({ map: ground })
    mat.userData.terrain = true
    // Winter courts and granite use the same gravel. Share that sampler
    // to keep the shadowed terrain within WebGL 2's sixteen texture units.
    mat.defines = { ...mat.defines, TERRAIN_GRIT: 1 }
    mat.customProgramCacheKey = () => 'ground' + i
    mat.onBeforeCompile = (s) => {
      surface(s)
      s.fragmentShader = withPlaces(s.fragmentShader, keep)
    }
    return mat
  })
  // Most tiles have neither infill nor banks. Share their zeros on the CPU and GPU.
  const blank = new T.BufferAttribute(new Uint8Array(4 * (n + 1) ** 2), 4, true)
  const dry = new T.BufferAttribute(new Float32Array((n + 1) ** 2), 1)
  const boxOf = ([x, y, z, u, v, w]) => new T.Box3(new T.Vector3(x, y, z), new T.Vector3(u, v, w))
  const laid = []
  // Lay the tiles once their shapes are known. See groundTiles.js.
  function lay(shapes) {
    shapes.forEach((shape, i) => {
      const row = Math.floor(i / 14), col = i % 14
      const g = new T.BufferGeometry()
      const points = shape.position.length / 3
      g.setAttribute('position', new T.BufferAttribute(shape.position, 3))
      g.setAttribute('normal', new T.BufferAttribute(shape.normal, 3))
      g.setAttribute('uv', new T.BufferAttribute(shape.uv, 2))
      g.setAttribute('wet', shape.wet ? new T.BufferAttribute(shape.wet, 1) : dry)
      g.setAttribute('fillDepth', shape.fill || points !== blank.count ? new T.BufferAttribute(shape.fill ?? new Uint8Array(points * 4), 4, true) : blank)
      const near = shape.index ? new T.BufferAttribute(shape.index, 1) : fine
      g.setIndex(near)
      g.userData.full = near
      g.boundingSphere = new T.Sphere(new T.Vector3(...shape.sphere), shape.sphere[3])
      g.boundingBox = boxOf(shape.box)
      const m = new T.Mesh(g, grounds[uses[i]])
      laid.push(g)
      cullByBox(m, g.boundingBox)
      m.matrixAutoUpdate = false
      // The costliest surface to shade goes after everything that stands on it.
      m.renderOrder = 50
      m.receiveShadow = true
      const reach = row <= 4 && col >= 6 && col <= 10 ? 1800 : 1150
      m.onBeforeRender = (_, scene, camera) => {
        const dist = camera.position.distanceTo(g.boundingSphere.center)
        // Leave stream cuts and their banks intact. Plain hillside tiles
        // can drop interior vertices sooner without changing their seams.
        const mid = near === fine && dist > reach * 0.7 && camera.fov >= 50
        g.setIndex(dist >= reach ? coarse : mid ? middle : near)
      }
      scene.add(m)
      // Reuse the tile's vertex buffers. At the exact same distance the
      // coarse index covers the entire tile, including these cut-outs.
      for (const bank of shape.banks) {
        const part = new T.BufferGeometry(), box = boxOf(bank.box), index = new T.BufferAttribute(bank.index, 1)
        for (const [name, attr] of Object.entries(g.attributes)) part.setAttribute(name, attr)
        laid.push(part)
        part.setIndex(index)
        part.boundingBox = box
        part.boundingSphere = box.getBoundingSphere(new T.Sphere())
        const mesh = new T.Mesh(part, m.material)
        mesh.matrixAutoUpdate = false
        mesh.renderOrder = m.renderOrder
        mesh.receiveShadow = true
        cullByBox(mesh, box)
        mesh.onBeforeRender = (_, scene, camera) => {
          if (part.drawRange.count > 0 && part.drawRange.count < index.count) return // one-triangle warm-up
          part.drawRange.count = camera.position.distanceTo(g.boundingSphere.center) >= reach ? 0 : index.count
        }
        scene.add(mesh)
      }
    })
  }
  // Needles, leaves and moss spread under the trees that were planted, and grass where the
  // map has a meadow. Each corner has four bytes: how thick the wood is, whether it is
  // meadow, how much of the wood is leafy, and how much of it is not spruce. In that way the
  // ground of a tile without any of this, which reads 0, 0, 0 and 1, is that of a pine wood.
  function shelter(rows, count, share, species, total, meadow = () => false) {
    const { thick, leafy, spruce } = groveGround(rows, count, dim, share, species, total), spread = new Map()
    for (const g of laid) {
      const { position } = g.attributes
      if (!spread.has(position)) {
        const near = new Uint8Array(4 * position.count)
        const { array, count } = position
        let used = false
        for (let i = 0; i < count; i++) {
          const x = array[3 * i], z = array[3 * i + 2]
          const n = Math.round((z + 2800) / cell) * dim + Math.round((x + 2800) / cell)
          const k = 4 * i
          near[k] = thick[n]
          near[k + 1] = meadow(x, z) ? 255 : 0
          near[k + 2] = leafy[n]
          near[k + 3] = 255 - spruce[n]
          used ||= near[k] + near[k + 1] + near[k + 2] + spruce[n] > 0
        }
        spread.set(position, used && new T.InterleavedBufferAttribute(new T.InterleavedBuffer(near, 4), 4, 0, true))
      }
      if (spread.get(position)) g.setAttribute('grove', spread.get(position))
    }
  }
  // A small square for each program, so they can start compiling early.
  const samples = grounds.map(material => {
    const m = new T.Mesh(new T.PlaneGeometry(), material)
    m.receiveShadow = true
    return m
  })
  return { samples, lay, shelter }
}

// Fractal cirrus, haze at the horizon and a warm directional glow.
export function sky(scene, overcast, season, climate) {
  let dome = new T.Mesh(
    new T.SphereGeometry(5100, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { overcast, season, ...climate },
      depthWrite: false,
      vertexShader: `varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: `varying vec3 v; uniform float overcast; uniform vec3 season;
      uniform vec3 sunRay, zenith, horizon;
      uniform vec4 air, lightning;
      uniform float stormTime,silver;
      ${mistGLSL}
      ${noise}
      void main(){
        vec3 d=normalize(v),rim=horizon;float h=max(.001,d.y);
        float glow=clamp(dot(d,sunRay),0.,1.);
        float dusk=1.-smoothstep(.12,.40,sunRay.y);
        vec3 c=mix(horizon,zenith,smoothstep(.0,.64,pow(h,.72)));
        float cloud=fbm(d.xz*vec2(2.2,3.)/(h+.03));
        float cover=smoothstep(.46,.76,cloud)*smoothstep(.02,.25,h);
        if(overcast>.5){
          vec2 sky=d.xz/(.078+h);
          sky-=vec2(.017,.008)*max(0.,stormTime);
          float sheet=fbm(sky*vec2(.83,1.74)+vec2(4.,8.));
          float density=.43*sheet+.17*cloud+.24*fbm(sky*.45+3.);
          vec3 grey=mix(vec3(.34,.39,.41),vec3(1.17,1.11,1.06),smoothstep(.19,.68,density));
          grey=mix(grey,vec3(.86,.908,.966),.73*season.z);
          c=horizon*(grey+.12*glow)*(1.-.31*air.z);
          if(stormTime>=0.){
            float edge=smoothstep(.24,.63,density);
            c=horizon*mix(vec3(1.08,1.04,1.02),vec3(.105,.14,.21),edge);
            if(lightning.w>0.){
              vec3 origin=normalize(lightning.xyz-cameraPosition);
              float flare=pow(max(0.,dot(d,origin)),13.);
              c+=lightning.w*vec3(.59,.71,1.)*(.08+flare*(1.22-.82*edge));
            }
          }
        }else if(air.w>1.5){
          // The sun is just under the horizon in the north. Its glow lies along the ground there
          // and turns from apricot through pale yellow and green to blue higher up.
          float side=.5+.5*dot(normalize(d.xz+1e-5),vec2(.2,-.98)),north=side*side*(.35+.65*side);
          vec3 glowing=mix(vec3(.30,.47,.60),mix(vec3(.86,.74,.50),vec3(1.1,.55,.28),exp(-h*8.)),exp(-h*3.1));
          c=mix(horizon*vec3(.96,.93,1.02),zenith,smoothstep(0.,.72,pow(h,.62)));
          c=mix(c,glowing,north*exp(-h*1.7));
          // Only the brightest stars show.
          vec2 q=d.xz/(d.y+1.5)*187.;
          float star=smoothstep(.9935,.9995,hash(floor(q)))*(1.-smoothstep(.0,.15,length(fract(q)-.5)));
          c+=star*smoothstep(.2,.7,h)*(1.-.8*north)*.62;
          vec3 veil=mix(vec3(.125,.165,.26),vec3(.86,.42,.33),clamp(1.5*north*exp(-h*4.2),0.,1.));
          c=mix(c,veil,cover*mix(.5,.72,north));
          if(silver>0.){
            vec2 up=d.xz/(h+.045);
            float fold=fbm(up*vec2(.55,.9)+17.),wave=.5+.5*sin(dot(up,vec2(2.1,6.4))+7.*fold);
            float band=smoothstep(.045,.1,h)*(1.-smoothstep(.17,.34,h))*smoothstep(.62,.93,side);
            c+=silver*band*smoothstep(.36,.72,fold)*(.4+.6*wave)*vec3(.34,.52,.68)*(1.-.75*cover);
          }
          // A summer moon stays low in the south.
          float moon=dot(d,normalize(vec3(.52,.17,.84)));
          c+=vec3(1.,.83,.58)*(.09*pow(max(0.,moon),60.)+1.1*smoothstep(.99986,.99991,moon));
          rim=mix(horizon,vec3(1.,.54,.31),.9*north);
        }else if(air.w>.5){
          vec2 q=d.xz/(d.y+1.5)*187.;
          float star=hash(floor(q));
          float point=1.-smoothstep(.0,.15,length(fract(q)-.5));
          c+=smoothstep(.957,.999,star)*point*smoothstep(.04,.38,h)*.88;
          c+=vec3(.63,.79,1.)*(.18*pow(glow,97.)+1.8*smoothstep(.99986,.99991,glow));
          c=mix(c,vec3(.032,.046,.081),cover*.62);
        }else{
          vec3 cloudColor=mix(vec3(1.,.973,.925),vec3(.88,.4,.29)+vec3(.43,.29,.15)*glow,dusk);
          c=mix(c,cloudColor,cover*.95);
          vec3 sunColor=mix(vec3(1.,.82,.51),vec3(1.,.44,.14),dusk);
          c+=sunColor*(.36*pow(glow,6.)+(.7*pow(glow,110.)+2.*smoothstep(.9998,.99992,glow))*(1.-cover*.86));
        }
        c=mix(rim,c,smoothstep(0.,air.w>1.5&&overcast<.5?.05:.14,h));
        // Mist around the eye also dims the foot of the sky.
        if(mist.x>0.){
          vec4 veil=groundMist(vec3(d.x,0.,d.z),vec2(0.),vec2(0.));
          c=mix(c,veil.rgb,1.-exp(-mist.x*mistEye.x*exp(-max(0.,mistEye.y)*mist.y)*min(500.,1./(mist.y*h))));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 100
  scene.add(dome)
  return dome
}

export function water(scene, lakes, shore, season, small, streams, overcast, tracks, flashlight, camera, fires, mist) {
  const verts = [],
    idx = []
  const mainLevel =
    lakes.find(([, ring]) => ring.some(([x, z]) => x > 1100 && x < 1350 && z > 440 && z < 650))?.[0] ?? 12
  for (const [h, outer, holes] of lakes) {
    const ring = (r) => r.map(([x, z]) => new T.Vector2(x, -z))
    const path = ring(outer),
      cuts = holes.map(ring)
    const start = verts.length / 3
    const faces = T.ShapeUtils.triangulateShape(path, cuts)
    for (const ring of [path, ...cuts]) for (const p of ring) verts.push(p.x, p.y, h - mainLevel)
    for (const face of faces) idx.push(...face.map((i) => i + start))
  }
  // Let the water reach a little way under the banks, so that the ground draws the edge.
  for (const [h, ring] of wildPonds(lakes)) {
    let area = 0
    for (const [i, [x, z]] of ring.entries()) {
      const [u, v] = ring[(i + 1) % ring.length]
      area += x * v - u * z
    }
    const reach = area > 0 ? 2.6 : -2.6
    for (const [i, [x, z]] of ring.entries()) {
      const [u, v] = ring[(i + 1) % ring.length], [a, b] = ring[(i + 2) % ring.length]
      const l = Math.hypot(u - x, v - z) || 1, m = Math.hypot(a - u, b - v) || 1
      const nx = (v - z) / l * reach, nz = (x - u) / l * reach, k = verts.length / 3
      for (const [e, f] of [[x, z], [u, v], [u + nx, v + nz], [x + nx, z + nz], [u + (b - v) / m * reach, v + (u - a) / m * reach]])
        verts.push(e, -f, h - mainLevel)
      for (const [i, j, l] of [[k, k + 1, k + 2], [k, k + 2, k + 3], [k + 1, k + 4, k + 2]]) {
        const [a, b, c] = [i, j, l].map(n => 3 * n)
        const up = (verts[b] - verts[a]) * (verts[c + 1] - verts[a + 1]) - (verts[b + 1] - verts[a + 1]) * (verts[c] - verts[a])
        if (up) idx.push(i, up > 0 ? j : l, up > 0 ? l : j)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(idx)
  const shader = {
    uniforms: {
      tDiffuse: { value: null },
      color: { value: null },
      textureMatrix: { value: null },
      shore: { value: null },
      bed: { value: null },
      pondLife: { value: null },
      floatingMat: { value: null },
      matSize: { value: new T.Vector2() },
      mirrorLevel: { value: -1000 },
      snowTracks: { value: null },
      clock: { value: 0 },
      swimmer: { value: new T.Vector4() },
      season: { value: null },
    },
    vertexShader: `uniform mat4 textureMatrix;
      varying vec4 proj; varying vec3 wp;
      void main(){proj=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec4 proj;varying vec3 wp;
      uniform sampler2D tDiffuse,shore,bed,pondLife,floatingMat;
      uniform vec2 matSize;
      ${snowPrints}
      uniform float clock,cloudLevel,mirrorLevel,dusk;uniform vec3 season,zenith;
      uniform vec4 swimmer;
      ${noise}
      ${lilyPads}
      ${lilyRafts}
      void main(){
        vec3 ray=cameraPosition-wp;float dist=length(ray);ray/=dist;
        float t=clock*.36;
        vec2 p=wp.xz;
        float depth=texture2D(shore,p*vec2(1.,-1.)/5600.+.5).r;
        float ripple=noise(p*vec2(.32,1.8)+t)*.57+noise(p*vec2(1.2,4.1)-t)*.26+noise(p*vec2(.073,.4)-t*.66)*.23;
        float a=fbm(p*.037);
        vec2 bend=vec2(a-.5,ripple-.52)*.068;
        // Short ripples around the swimmer spread farther during a stroke.
        float crest=0.;
        if(swimmer.z>0.){
          vec2 offset=p-swimmer.xy;
          float radius=length(offset);
          float wake=swimmer.z*(.4+.6*swimmer.w)*(1.-smoothstep(.26,1.15+1.65*swimmer.w,radius));
          float detail=noise(p*vec2(7.,13.)+clock*.92);
          float phase=radius*17.-clock*5.+ripple*2.4+detail*1.25;
          float wave=sin(phase)*wake;
          bend+=offset/max(.05,radius)*wave*.047;
          crest=pow(max(wave,0.),5.)*(.4+detail);
        }
        vec3 reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend,.001,.999)).rgb;
        vec3 blue=mix(vec3(.046,.255,.245),vec3(.011,.135,.209),smoothstep(.0,.5,depth));
        bool okunovka=p.x> -1050.&&p.x< -644.&&p.y> -1545.&&p.y< -1177.;
        blue*=.75+.4*a+.27*ripple;
        float fresnel=.12+.74*pow(1.-max(0.,ray.y),4.);
        if(okunovka){
          ${clearWater}
          // Darken the little pools where the stream beds meet the sand.
          float outlet=min(length(p+vec2(691.,1442.4)),length(p+vec2(1042.2,1512.6)));
          blue=mix(under,vec3(.027,.059,.043),1.-smoothstep(.95,5.61,outlet+.68*(a-.5)));
          // Small waves tilt towards the viewer and mirror higher, bluer sky than still water would.
          float open=smoothstep(2.,14.,bank);
          bend*=.22+.33*open;
          bend.y-=.02*open*(1.-ray.y);
          reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend,.001,.999)).rgb*vec3(.74,.83,.92);
          fresnel=.02+.84*pow(1.-max(0.,ray.y),4.6);
        }
        vec3 c=mix(blue,reflected,fresnel);
        float straw=0.;
        if(p.x>1945.&&p.x<2040.&&p.y>158.&&p.y<218.) {
          // Quieter ripples in the shelter of the alders.
          bend*=.14+.12*depth;
          reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend,.001,.999)).rgb;
          vec3 shallows=mix(vec3(.074,.087,.043),vec3(.013,.053,.042),smoothstep(0.,.42,depth));
          c=mix(shallows,reflected*vec3(.67,.77,.75),fresnel);
        }
        else if(p.x>1355.&&p.x<1655.&&p.y> -785.&&p.y< -477.) {
          // Dark peat and nearly still water under a mirrored skyline.
          bend*=.047+.056*depth;
          reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend,.001,.999)).rgb;
          vec3 bog=mix(vec3(.005,.010,.008),vec3(.026,.033,.018),a);
          float glass=.20+.61*pow(1.-max(0.,ray.y),3.);
          reflected*=mix(vec3(.29,.34,.27),vec3(.49,.61,.68),smoothstep(.026,.59,reflected.g));
          c=mix(bog*.54,reflected,glass);
          float leaf=smoothstep(.851,.962,noise(p*18.)*.74+.4*fbm(.61*p));
          c=mix(c,vec3(.143,.144,.037),leaf*(1.-smoothstep(.025,.25,depth)));
        }
        else if(p.x>182.&&p.x<299.&&p.y< -90.&&p.y> -384.){
          // From duckweed under the deck into one sheltered, reflective lake.
          bend*=.25;
          reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend*.35,.001,.999)).rgb;
          float marsh=smoothstep(-181.,-118.,p.y+23.*(a-.5));
          // Brown with peat, and nearly black in the deeper pools.
          vec3 tea=mix(vec3(.013,.014,.0085),vec3(.008,.035,.017),marsh);
          vec3 tint=mix(vec3(.74,.75,.68),vec3(.35,.5,.24),marsh);
          vec3 skyTint=mix(vec3(.36,.383,.272),vec3(.101,.142,.061),marsh);
          float haze=smoothstep(35.,133.,dist);
          c=mix(tea,mix(reflected*tint,skyTint,.48*haze),fresnel*(.72+.18*haze-.36*marsh));
          if(marsh>0.){
            float weed=fbm(p*1.17+vec2(.007*t,0.));
            float dots=noise(p*102.+ripple*.48);
            float leaves=marsh*smoothstep(.36,.68,weed)*smoothstep(.26,.71,dots);
            c=mix(c,vec3(.098,.178,.03)*(.57+dots*.56),leaves);
            float shade=abs(dot(p-vec2(273.8,-104.15),vec2(.205,.979)));
            c*=.41+.59*smoothstep(.51,1.39,shade);
          }
        }
        else if(okunovka){
          c+=vec3(.64,.8,.91)*smoothstep(.82,.98,ripple)*.05;
          ${lakeLilies(small)}
        }
        else {
          ${pondWater}
        }
        c+=vec3(1.,.88,.58)*pow(max(0.,dot(reflect(-ray,normalize(vec3(bend.x*9.,1.,bend.y*7.))),sunRay)),170.)*1.7*(1.-cloudLevel)*step(air.w,1.5);
        c+=vec3(.18,.25,.26)*crest;
        c=mix(c,vec3(.55,.66,.72)*(.78+.25*a),season.z);
        ${winterIce}
        ${matWater}
        c=mix(c,vec3(.36,.29,.17),straw*.8);
        c=mix(c,vec3(.69,.81,.87),1.-exp(-pow(dist*.00031,2.)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }
  const lake = new Reflector(geo, {
    shader,
    textureWidth: (small ? 384 : 768) * spareView,
    textureHeight: (small ? 384 : 512) * spareView,
    multisample: 0,
  })
  // Reflector clones its source camera on first use. Cache that camera before
  // attaching the hands, or the clone copies every prop and serializes the
  // textures referenced by their userData. Each reflection updates the lens.
  lake.getReflectionCamera(camera)
  lake.rotation.x = -Math.PI / 2
  lake.position.y = mainLevel
  const u = lake.material.uniforms
  u.shore.value = shore
  u.bed.value = bedTexture(lakes)
  u.pondLife.value = lifeTexture()
  const { data: mat, cols, rows } = matPicture()
  const floating = u.floatingMat.value = new T.DataTexture(mat, cols, rows)
  floating.magFilter = floating.minFilter = T.LinearFilter
  floating.needsUpdate = true
  u.matSize.value.set(cols * matStep, rows * matStep)
  u.snowTracks.value = tracks
  u.cloudLevel = overcast
  u.season = season
  const creek = runningWater(scene, streams, u, mainLevel, noise, overcast)
  lake.frustumCulled = false
  // Draw after buildings, terrain and trees so hidden water fails the depth test.
  lake.renderOrder = 90
  const visibility = waterVisibility(), streamVisibility = waterVisibility()
  // Streams draw separately after the opaque water. Measure their own
  // depth-tested pixels when they could use this mirror. A hillside or a
  // railway bank can hide the whole stream even a few metres from it.
  let testStream = false
  creek.mesh.onBeforeRender = renderer => {
    if (testStream) streamVisibility.begin(renderer.getContext())
  }
  creek.mesh.onAfterRender = renderer => {
    if (testStream) streamVisibility.end(renderer.getContext())
  }
  lake.onAfterRender = renderer => visibility.end(renderer.getContext())
  scene.add(lake)
  // Reuse the reflected landscape while only the ripples are animating.
  const before = lake.onBeforeRender
  const last = new T.Matrix4()
  let lastFov = 0, playerLevel = null, relight = false
  const findMirror = pondFinder(lakes)
  let walking = false, lastPlane, lastTime = -Infinity, now = 0
  lake.onBeforeRender = function (renderer, scene, camera) {
    const gl = renderer.getContext()
    if (relight || !last.equals(camera.matrixWorld) || lastFov !== camera.fov) {
      // Only one reflection pass. Use the plane of the pond that fills most of the view.
      const { x, y, z } = camera.position
      const pond = findMirror(x, y, z)
      const lakeLevel = playerLevel ?? (pond?.distance < 12 ? pond.level : null)
      const level = lakeLevel ?? creek.level(camera)
      testStream = lakeLevel == null && level != null
      const dy = (level ?? pond?.level ?? mainLevel) - mainLevel
      const river = testStream && streamVisibility.needsMirror(gl, camera, false)
      const visible = visibility.needsMirror(gl, camera, playerLevel != null || river)
      const reuse = walking && playerLevel == null && lastPlane === dy && !relight &&
        lastFov === camera.fov && reuseReflection(last, camera, now - lastTime)
      if (lastFov && (!visible || reuse)) {
        visibility.begin(gl)
        return
      }
      relight = false
      last.copy(camera.matrixWorld)
      lastTime = now
      lastPlane = dy
      u.mirrorLevel.value = mainLevel + dy
      lastFov = camera.fov
      // Reflector renders this scene again. Three.js can rebuild matrixWorld
      // in that pass, so subtracting dy a second time sinks the lake on
      // every frame with camera motion. Restore the saved height exactly.
      const baseY = this.matrixWorld.elements[13]
      this.matrixWorld.elements[13] = baseY + dy
      // The reflection camera must not project a second, mirrored beam.
      const enabled = flashlight.value.w, misty = mist.value.x
      flashlight.value.w = mist.value.x = 0
      const glow = fires.value.elements, one = glow[3], two = glow[7]
      glow[3] = glow[7] = 0
      creek.mesh.visible = false
      const lens = camera.projectionMatrix.elements, across = lens[0], up = lens[5]
      lens[0] /= spareView
      lens[5] /= spareView
      try {
        before.call(this, renderer, scene, camera)
      } finally {
        lens[0] = across
        lens[5] = up
        flashlight.value.w = enabled
        mist.value.x = misty
        glow[3] = one
        glow[7] = two
        creek.mesh.visible = true
        this.matrixWorld.elements[13] = baseY
      }
      if (dy) u.textureMatrix.value.multiply(new T.Matrix4().makeTranslation(0, 0, -dy))
    }
    visibility.begin(gl)
  }
  return {
    target: lake.getRenderTarget(),
    mirrors: [lake, creek.mesh],
    // What is planted on Okunovka once its shore is known.
    grow: cover => growOnBed(u.bed.value, cover),
    tick: (t, state) => {
      u.clock.value = t
      walking = state.mode === 'walk' && !state.target
      now = t
      playerLevel = state.mode === 'walk' ? state.waterLevel : null
      const wet = playerLevel != null && !state.onIce
      u.swimmer.value.set(state.x, state.z, wet ? state.immersion : 0, state.swimPace ?? 0)
    },
    // Lighting changes need a new mirror only if water can be seen.
    // A resize or a change of geometry can also expose hidden water.
    relight: () => {
      relight = true
    },
    refresh: () => {
      lastFov = 0
    },
  }
}

// Trees from this height on stand in the same places for everybody, on a phone too.
export const everywhere = 12

// The box around the town, with its station, its ponds and the hill behind them.
export const inTown = (x, z) => x > -400 && x < 2110 && z > -740 && z < 1320

// Paint a small atlas of layered branches. The instanced crowns lean toward
// overhead cameras, keeping a full silhouette at high viewing angles.
export function forest(
  scene,
  trees,
  H,
  season,
  small,
  software,
  roads,
  plants,
  overcast,
  exposed,
  treeGround = H,
  inChannel = () => false,
  shade,
  breeze,
  drowned = () => false,
  taken = () => false,
  // Where the roots of a tree find a hold.
  foothold = (x, z) => [x, z],
) {
  const geom = new T.InstancedBufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  )
  geom.setIndex([0, 1, 2, 0, 2, 3])
  const pos = [],
    colour = []
  // Trees that this device leaves out, with the same four numbers as in `pos`.
  const spared = []
  // Which of them grow on phones too.
  const common = []
  for (let i = 0; i < trees.length; i += 3) {
    const x = trees[i] / 10 - 2800,
      z = trees[i + 1] / 10 - 2800
    const kind = treeKind(trees[i + 2])
    let h = treeHeight(trees[i + 2])
    let broad = isLeafy(kind) > 0
    if (
      onShkolnayaPlots(x, z) || onShkolnayaFloor(x, z, 1.2) || onAlmazPlots(x, z) || onAlmazFloor(x, z, 1.2) || onBackyard(x, z, .8) || onGardenStreets(x, z) || onGardenFloor(x, z, 1.2) || onLakePlots(x, z) ||
      beachClearing(x, z, 1.6) ||
      shoreOpening(x, z) || woodClearing(x, z) ||
      (x < -300 && x > -853 && z < -576 && z > -1596 && roads.blocked(x, z, null, Math.min(4, h * 0.32))) ||
      (x > -858 && x < -775 && z > -1545 && z < -1513) ||
      onSandHeaps(x, z, H) ||
      exposed(x, z) ||
      roads.blocked(x, z, null, 0.14) ||
      // Places in the town. Nearly three trees of four stand outside of it and need not be asked about them.
      inTown(x, z) && (
      inRailClearing(x, z) || bendClearing(x, z) || inCrossingYard(x, z) || onLanePlots(x, z) || byMiddleStreet(x, z) || onMiddleFloor(x, z, 1.2) || onLadozhskaya(x, z) ||
      hallMeadow(x, z) ||
      onPioneerPaving(x, z, 2.3) ||
      inCourt(x, z, 2.49) ||
      (x > 1274 && x < 1298 && z < -199 && z > -245) ||
      byYard(x, z, 2.49) ||
      (x > 145 && x < 223 && z > 0 && z < 145 && roads.blocked(x, z, null, 1.5)) ||
      (x > 1064 && x < 1235 && z > -80 && z < -10 && roads.blocked(x, z, null, 1.3)) ||
      onCentreBay(x, z, 2) ||
      townOpening(x, z, h) || stationRoadsOpening(x, z, h) ||
      (inLakeBend(x, z) &&
        (roads.blocked(x, z, null, Math.max(4, h * 0.44)) || (x > 942 && z > 420 && z < 467 && x < 1010))) ||
      onEastSite(x, z) || onShopBay(x, z, 1.65) ||
      (x > 1293 && x < 1537 && z > -124 && z < 75 && roads.blocked(x, z, null, h * 0.36)) ||
      inGarden(x, z, 2.32) ||
      pondOpening(x, z) ||
      (x > 655 && x < 870 && z > -116 && z < 54 && roads.blocked(x, z, null, h * 0.36)) ||
      gardenMargin(x, z) ||
      reedOpening(x, z) ||
      (x > 278 && x < 322 && z > -148 && z < -83 && h > 7 && x > 290 + 0.1 * (z + 121)) ||
      (x > 328 && x < 435 && z > -54 && z < 115 && x > 329 + 0.34 * z && x < 412 + 0.31 * z) ||
      (x > 190 && x < 306 && z > 171 && z < 396 && roads.blocked(x, z, null, 3.12)) ||
      clearing(x, z) ||
      kniClearing(x, z) ||
      cornerPlot(x, z) || cornerView(x, z) || onPineRoad(x, z, 1.2) || onSouthRoad(x, z, 1.4) || onRoadPlots(x, z) ||
      (x > -290 && x < 30 && z < -41 && z > -306 && roads.blocked(x, z, null, Math.min(4, h * 0.34))) ||
      (x > -204 && x < 19 && z < -231 && z > -506 && roads.blocked(x, z, null, 2.82)) ||
      (z > -288 && z < -236 && Math.abs(x - 0.724 * z - 184.3) < 8) ||
      inPlots(x, z) ||
      atShop(x, z) ||
      onEastLawn(x, z) ||
      courtLawn(x, z) ||
      onForecourt(x, z) ||
      onPlaza(x, z) ||
      onTurnLawn(x, z) ||
      (x > -128 && x < -59 && z > -263 && z < -173) ||
      (x > -198 && x < -145 && z > -246 && z < -179) ||
      (x > -256 && x < -201 && z > -377 && z < -327) ||
      (x > -372 && x < -341 && z > -437 && z < -402) ||
      onRailApproach(x, z) ||
      inStationYard(x, z) ||
      stationClearing(x, z) ||
      powerClearing(x, z, Math.min(3.7, h * 0.31)) ||
      onPionerskaya(x, z) || onStreet(x, z) || onMolodyozhnaya(x, z) || onYubileynaya(x, z) || lotMeadow(x, z) || knollOpen(x, z) ||
      schoolClearing(x, z) ||
      (x > 570 && x < 589 && z < -119 && z > -142) ||
      (x > 579 && x < 597 && z < -97 && z > -115) ||
      inClearing(x, z) ||
      (x > 980 && x < 1410 && Math.abs(z + 159 - (x - 1143) * 0.369) < 19 && roads.blocked(x, z, null, 1.35))
      )
    ) {
      for (let i = 0; i < 4; i++) rand()
      continue
    }
    if (!h) {
      for (let i = 0; i < 4; i++) rand()
      plantGlade(plants, x, z, treeGround, (u, v, r) => !roads.blocked(u, v, null, r) && !exposed(u, v) && !inChannel(u, v, 0.1))
      continue
    }
    // Whatever would stand in a pond still uses up its numbers, so that no other plant moves.
    if (drowned(x, z)) {
      for (let i = 0; i < 4; i++) rand()
      continue
    }
    // Winter views down the sidings show a low deciduous fringe on the bank
    // and a clear strip between the outermost tracks.
    if (x > 700 && x < 1060 && z > 1070 && z < 1480) {
      const [u, w] = railLocal(x, z)
      if (u > 40 && u < 430 && w > -29 && w < 100) {
        const fringe = u < 360 && (w < -2 || w > 46)
        if ((w >= -2 && w <= 46) || (w > 46 && w < 68 && roads.blocked(x, z, null, 1.5)) ||
            (fringe && (trees[i] * 7 + trees[i + 1]) % 5 < 2)) {
          for (let j = 0; j < 4; j++) rand()
          continue
        }
        if (fringe) {
          broad = true
          h = Math.min(h * 0.7, 9.6)
        }
      }
    }
    const grove = restGrove(x, z)
    if (grove) {
      if ((trees[i] * 7 + trees[i + 1] * 3) % 20 >= grove * 20) {
        for (let j = 0; j < 4; j++) rand()
        continue
      }
      broad = true
      h = Math.min(h * 0.68, 10.5)
    }
    // The stands of the ridge differ in height. Keep its skyline caps.
    if (x > 1290 && x < 1910 && z > 15 && z < 546) {
      const stand = Math.sin(x * 0.067 + z * 0.021) + Math.cos(z * 0.093 - x * 0.047) + Math.sin(z * 0.17 + x * 0.1)
      h *= 0.85 - stand * 0.083 + 0.104 * Math.sin(x * 1.9 - z)
    }
    h = loversTreeHeight(x, z, schoolRegrowth(x, z, h), H(x, z))
    if (!broad && isBroadleaf(x, z)) { broad = true; h *= .74 }
    if (!broad && homeLeaf(x, z)) { broad = true; h *= .82 }
    broad ||= loversBirch(x, z)
    // Bare limes and birches close the views from the crossroads, not firs.
    if (!broad && cornerGrove(x, z)) { broad = true; h = Math.min(h * 0.72, 11.5) }
    // A phone draws fewer of the low trees. Everything else about the forest is the same on every
    // device, because friends climb its trees together and tie their ropes to them.
    const share = hash(x, z, 5), rare = h < everywhere && share < 0.45
    const [u, v] = foothold(x, z), tall = marshTreeHeight(x, z, ridgeHeight(x, z, h, H), H)
    if (software ? share < 0.88 : small && rare) {
      // Its neighbours still grew up beside it.
      plantTree(spared, u, 0, v, tall, broad)
      for (let j = 0; j < 4; j++) rand()
      continue
    }
    common.push(!rare)
    plantTree(pos, u, treeGround(u, v), v, tall, broad)
    colour.push(drawnKind(kind, broad, Math.floor(rand() * 4)), rand(), rand(), rand())
  }
  // The remaining entries include loose sprays on independently modelled
  // town trees. Never give those a second stem or a root-level fern.
  const forestCount = pos.length / 4
  const planted = [], near = [], { posts } = plants
  // A tree that brings all three of its numbers draws none, so nothing planted later moves.
  for (const [x, z, h, k, lift = 0, crowns, share, own, light, turn] of plants.trees) {
    const rooted = !crowns && k < 4 && lift <= 0.5
    if (
      onCentreBay(x, z, 2) || onBendPaving(x, z, 1) ||
      (rooted && pathDistance(x, z) < 1.85 + Math.min(1.7, h * 0.24)) ||
      (rooted && (roads.blocked(x, z, null, 0.14) || inChannel(x, z, 0.05) || drowned(x, z))) ||
      // Low firs and foliage on existing branches fit beneath the lake view.
      (!lift && shoreOpening(x, z, !!crowns || h < 2.6)) ||
      (rooted && onSandHeaps(x, z, H)) ||
      powerClearing(x, z, Math.min(3.7, h * 0.31)) ||
      onStadium(x, z, 1.7) ||
      hallMeadow(x, z) ||
      onPioneerPaving(x, z, 1.2) ||
      inCourt(x, z, 1.39) ||
      byYard(x, z, 1.39)
    ) {
      if (turn === undefined) for (let i = 0; i < (crowns ? 2 : 3); i++) rand()
      continue
    }
    if (crowns) {
      // A negative fourth component marks leaf clusters on modelled branches.
      const hue = rand(),
        value = rand()
      for (const [j, [u, y, w, size, hold = 0.35]] of crowns.entries()) {
        pos.push(u, y, w, size)
        colour.push(8 + ((k + j) % 4), hue, (value + j * 0.23) % 1, heldAt(hold))
      }
    } else {
      const draw = turn === undefined ? rand : () => 0
      const drawn = draw(), hue = own ?? drawn, value = draw(), shade = light ?? value, variation = turn ?? draw()
      if (k >= 4) {
        // Foliage attached to a particular twig, in the model's own frame.
        pos.push(x, H(x, z) + lift, z, h)
        colour.push(4 + k, hue, shade, k < 8 ? heldAt(share ?? 0.35) : variation)
      } else {
        // A tall lift is the upper part of a tree with a separate 3D trunk.
        near[planted.push(pos.length / 4) - 1] = share
        const [u, v] = rooted ? foothold(x, z) : [x, z]
        const foot = rooted ? treeGround(u, v) + Math.min(0, lift) : H(x, z) + lift
        if (h > 2) posts.push(u, foot + h, v, .012 * h)
        plantTree(pos, u, foot, v, rooted ? marshTreeHeight(x, z, h, H) : h, k >= 0)
        colour.push(4 + k, hue, shade, rooted ? variation : raised(variation))
      }
    }
  }
  // The bushes that are left stand in the walker's way.
  const bushes = []
  const { shrubs } = plants
  for (let i = 0; i < shrubs.length; i += 8) {
    const x = shrubs[i], y = shrubs[i + 1], z = shrubs[i + 2], h = shrubs[i + 3], k = shrubs[i + 4], d = shrubs[i + 7]
    // Shrub cards pivot to face the camera. Check their spread at the
    // road edge as well as the stem, leaving high branch sprays alone.
    if (onCentreBay(x, z, h * 0.7) || (d >= 0 && onBendPaving(x, z, h * .7))) continue
    if (onRailApron(x, z, h * 0.4) || (k < 8 && d >= 0 && (onPlotFloor(x, z, h * 0.25) || onLakeFloor(x, z, h * 0.25) || onLadozhskayaFloor(x, z, h * 0.25) || onShkolnayaFloor(x, z, h * 0.25) || onAlmazFloor(x, z, h * 0.25) || onBackyard(x, z, h * 0.4) || onGardenFloor(x, z, h * 0.25) || onMiddleFloor(x, z, h * 0.25)))) continue
    if (k < 8 && d >= 0 && (onHospital(x, z, 0.1 + h * 0.3) || onFireStation(x, z, 0.1 + h * 0.3) || stationGrounds(x, z))) continue
    if (k < 8 && d >= 0 && (onRestHouse(x, z, h * 0.1) || onLawn(x, z) || onCorner(x, z, h * 0.15) || onPineRoad(x, z, h * 0.15) || onSouthRoad(x, z, h * 0.15) || stoneView(x, z) || onMilka(x, z, h * 0.3))) continue
    if (k < 8 && d >= 0 && !inHedge(x, z) && roads.blocked(x, z, null, 0.3 + 0.74 * h)) continue
    if (pathDistance(x, z) < 1.86 + h * 0.3 || (k < 8 && d >= 0 && drowned(x, z))) continue
    if (onStadium(x, z, 1.5) || powerClearing(x, z, h * 0.55) || onPowerApron(x, z, h * 0.78)) continue
    if (sandTrack(x,z)<1.32+h*.26 || (h > 1.3 && k < 8 && shoreOpening(x, z)) || onPioneerPaving(x, z, 0.55) || inCourt(x, z, 0.68) || byYard(x, z, 0.68) || beachClearing(x, z, 1.46))
      continue
    if (d < 0 || k >= 8) pos.push(x, y - h * 0.17, z, h * 1.24)
    else {
      plantShrub(pos, x, y, z, h, k, treeGround)
      bushes.push(x, z, h)
    }
    colour.push(4 + k, shrubs[i + 5], shrubs[i + 6], d)
  }
  grownAmongOthers(pos, colour, spared)
  geom.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(pos), 4))
  geom.setAttribute('species', new T.InstancedBufferAttribute(new Float32Array(colour), 4))
  const range = small ? 76 : 112
  const limits = treeLimits(geom.attributes, forestCount, planted, range, near)
  // Windows makes the program a second time at the first drawing if a shape brings whole numbers.
  geom.setAttribute('treeLimit', new T.InstancedBufferAttribute(Float32Array.from(limits), 1))

  // In late autumn the poplars lose their leaves before some of the
  // smaller garden trees. Use the same silhouettes in the shadow pass.
  // In the woods aspens are bare first, and alders keep their green leaves longest.
  const defoliation = variationGLSL + `float leafless(vec4 base,vec4 species,vec3 season){
    if(species.x<3.5||species.x>11.5)return 0.;
    if(season.z>.5)return 1.;
    if(species.w<0.)return 0.;
    bool centre=base.x>1160.&&base.x<1340.&&base.z< -120.&&base.z> -386.;
    float chance=species.x>7.5?(centre?.41:.14):centre?.69:species.x<5.5?.2:species.x>6.1&&species.x<6.5?.1:species.x>6.9?.32:.26;
    return season.y>.5&&fract(species.y*8.3+species.z*3.3)<chance?1.:0.;
  }`
  // Satellite views of ten autumns show how the leafy woods turn here in October: gold, with
  // hardly any red, while the wet hollows stay green. The colours of the kinds follow that.
  const foliageGLSL = defoliation + `
    vec3 treeTint(vec4 base,vec4 species,float leaf,vec3 season) {
      float kind=species.x;
      bool birchen=kind<5.5, alder=kind>6.1&&kind<6.5, rowan=kind>6.5&&kind<6.9, aspen=kind>6.9&&kind<7.5;
      // Neighbours of one kind differ less than the kinds do.
      vec3 pine=mix(vec3(.018,.054,.033),vec3(.098,.156,.06),.2+.6*species.y);
      // Sunlit needles are olive, not blue, and a pine is lighter than a spruce.
      pine*=kind<.5||kind>11.5?vec3(1.42,1.08,.72):vec3(1.08,.98,.74);
      vec3 birch=mix(vec3(.047,.147,.046),vec3(.219,.354,.087),kind>7.5?species.y:.12+.76*species.y);
      if(alder)birch*=vec3(.74,.84,.84);
      if(aspen)birch*=vec3(.94,.95,1.24);
      birch=mix(birch,vec3(.27,.49,.101),season.x*.62);
      vec3 low=vec3(.44,.15,.017), high=vec3(.75,.45,.042);
      if(birchen){low=vec3(.45,.33,.032);high=vec3(.79,.54,.05);}
      else if(alder){low=vec3(.075,.125,.032);high=vec3(.21,.24,.055);}
      else if(rowan){low=vec3(.46,.09,.018);high=vec3(.72,.31,.035);}
      else if(aspen){low=vec3(.60,.25,.022);high=vec3(.82,.52,.04);}
      vec3 autumn=mix(low,high,species.z);
      // Some birches and aspens have only begun to turn.
      if(birchen||aspen)autumn=mix(autumn,vec3(.25,.30,.05),.8*smoothstep(.74,.95,fract(species.y*5.1+species.z*2.7)));
      birch=mix(birch,autumn,season.y);
      vec3 tint=mix(pine,birch,leaf)*(.61+species.z*.67);
      // Barberry and the like, planted for their red leaves.
      if(species.z>1.5) tint=mix(vec3(.105,.019,.017),vec3(.21,.047,.029),species.y);
      if(base.x>1290. && base.x<1910. && base.z>15. && base.z<546.){
        tint*=mix(vec3(1.),vec3(.59,.72,.81),smoothstep(4.,13.,base.w));
        // Light passes between the whorls of the young pines. Carry that
        // lighter colour into the distant crowns against the snow.
        if(base.x>1660. && base.z>250. && base.z<440. && leaf<.5){
          tint+=vec3(.13,.14,.055)*(1.-smoothstep(1.5,3.8,base.w))*(.35+.65*season.z);
        }
      }
      if(base.x>1370.&&base.x<1730.&&base.z> -813.&&base.z< -478.){
        tint*=mix(vec3(1.),vec3(.59,.65,.57),smoothstep(2.,9.,base.w));
      }
      if(base.x< -625. && base.x> -1045. && base.z< -1160. && base.z> -1570.){
        tint*=mix(vec3(1.),vec3(.62,.71,.68),smoothstep(3.,10.,base.w));
      }
      return tint;
    }`
  const branches = branchAtlas()
  const uniforms = {
    season, overcast, breeze,
    treeEye: { value: new T.Vector3() },
    detailRadius: { value: small ? 19 : 31 },
  }
  const clear = (x, z) => !drowned(x, z) && !roads.blocked(x, z, null, 0.54) && !onBendPaving(x, z, .58) && !exposed(x, z) && trackMargin(x, z) > .38
  const leavesInAir = driftingLeaves(scene, shade, geom.attributes, uniforms)
  shade.index(geom.attributes.base, geom.attributes.species, leavesInAir)
  const updateDetail = nearbyTrees(scene, geom, shade, uniforms, branches, foliageGLSL, treeGround, (x, z) => !taken(x, z) && clear(x, z), {
    forestCount, range,
  })
  // Far away, each of them is a picture of the same solid tree.
  const views = treeViews({ ...updateDetail.shader, shapes: updateDetail.shapes, small })
  const pictures = { trees: { value: views.leafy }, bareTrees: { value: views.bare }, frames: { value: views.frames } }
  const mat = new T.ShaderMaterial({
    uniforms: { ...pictures, ...uniforms },
    alphaToCoverage: true,
    vertexShader: `
      attribute vec4 base,species;
      ${foliageGLSL}
      ${treePose}
      ${viewGLSL}
      ${detailGLSL}
      ${breezeGLSL}
      ${woodGLSL}
      attribute float treeLimit;
      uniform vec3 season;
      varying vec3 toEye,vViewPosition,one,other,tint,bark;
      varying vec2 spot,cell;
      varying float detail,between,rise,bare,form,raised,snow,haze;
      void main(){
        vec3 d=cameraPosition-base.xyz;
        float far=length(d);
        if((species.x>7.5&&far>${forestRange.shrubs}.) || far>${forestRange.far}. || (far>${forestRange.mid}.&&variationOf(species.w)<.36)){
          gl_Position=vec4(2.,2.,2.,1.);return;
        }
        detail=treeDetail(base.xyz,treeLimit);
        if(detail>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        bare=leafless(base,species,season);
        form=float(formOf(base,species));
        raised=form<${formLimits.upright}?step(1.5,species.w):0.;
        vec3 point=treeVertex(base,species,position.xy,bare,spot,cell,one,other,between,rise);
        if(far<120.){
          float bend=position.y*base.w*(1.-smoothstep(60.,120.,far));
          point.xz+=vec2(1.,.42)*gust(base.xz)*bend*(form>${formLimits.upright}?.028:.011);
        }
        toEye=cameraPosition-point;
        vec4 view=viewMatrix*vec4(point,1.);
        vViewPosition=-view.xyz;
        gl_Position=projectionMatrix*view;
        bark=slenderBark(species.x,1.);
        tint=treeTint(base,species,form>${formLimits.bough}?0.:step(3.5,species.x),season);
        snow=form<${formLimits.needles}||form>${formLimits.bough}?season.z*mix(.13,.82,variationOf(species.w)):0.;
        haze=1.-exp(-pow(far*.00040,2.35));
      }`,
    fragmentShader: `
      uniform sampler2D trees,bareTrees;
      uniform float overcast;
      varying vec3 toEye,vViewPosition,one,other,tint,bark;
      varying vec2 spot,cell;
      varying float detail,between,rise,bare,form,raised,snow,haze;
      ${detailGLSL}
      ${woodGLSL}
      void main(){
        if(detail>0. && treeDither(gl_FragCoord.xy)<detail)discard;
        // Only clear the part of the card brushing the camera.
        if(gl_FragCoord.w>1. && treeDither(gl_FragCoord.xy)>=smoothstep(.28,.95,length(toEye)))discard;
        vec3 view=treeDither(gl_FragCoord.yx+vec2(31.,17.))<between?other:one;
        vec2 at=view.xy+cell*vec2(mix(spot.x,1.-spot.x,view.z),spot.y);
        vec2 dx=dFdx(spot)*cell, dy=dFdy(spot)*cell;
        vec4 t=bare>.5?textureGrad(bareTrees,at,dx,dy):textureGrad(trees,at,dx,dy);
        if(t.a<.1)discard;
        t.rgb/=t.a;
        vec3 leaf=tint*${brightest.toFixed(1)}*mix(1.,.742,overcast);
        // Bushes are darker towards the ground, near and far alike.
        if(form>${formLimits.bush} && form<${formLimits.bough})leaf*=vec3(.61,.77,.59)*(.5+.75*smoothstep(.1,.85,rise));
        // Which wood it is. The trunk below a raised crown is dark, so no white birch goes on from it.
        vec3 wood=form>${formLimits.upright - 1} && form<${formLimits.upright}?bark/.155:twig/brightness(twig);
        float white=form>${formLimits.needles} && form<${formLimits.birch}?min(1.,t.b*1.4):0.;
        if(raised>.5)t.g*=mix(1.3,.4,white);
        else wood=mix(wood,vec3(1.03,.995,.9),white);
        // Only the pine is orange higher up. A spruce stays grey-brown.
        if(form<${formLimits.pine})wood=mix(vec3(1.22,.94,.72),vec3(1.8,.78,.34),smoothstep(.16,.5,rise));
        else if(form<${formLimits.needles})wood=vec3(1.14,.98,.8);
        wood*=mix(1.,mix(.8,.59,white),overcast);
        vec3 c=sqrt(leaf)*t.r+sqrt(wood)*t.g;
        c*=c;
        c=mix(c,snowOnNeedles,snow*t.b);
        c*=underCloud(overcast);
        vec4 diffuseColor=vec4(c,1.);
        gl_FragColor=vec4(mix(c,vec3(.69,.81,.87),haze),t.a);
        #include <colorspace_fragment>
      }`,
  })
  mat.userData.streetObjects = true
  mat.shadowSide = T.DoubleSide
  // Let the light see the same silhouettes as the main camera.
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: views.leafy, alphaTest: 0.4 })
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, pictures, { season })
    s.fragmentShader =
      'uniform sampler2D trees,bareTrees; varying vec2 at; varying float bare;\n' +
      s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=bare>.5?texture2D(bareTrees,at):texture2D(trees,at);')
    s.vertexShader =
      defoliation + treePose + viewGLSL +
      'uniform vec3 season; attribute vec4 base,species; varying vec2 at; varying float bare;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 one,other; vec2 spot,cell; float between,rise;
      bare=leafless(base,species,season);
      vec3 transformed=treeVertex(base,species,position.xy,bare,spot,cell,one,other,between,rise);
      if(between>.5)one=other;
      at=one.xy+cell*vec2(mix(spot.x,1.-spot.x,one.z),spot.y);
    `,
      )
  }
  for (const mesh of billboardTiles(geom, mat, 560, true)) {
    mesh.customDepthMaterial = depth
    mesh.castShadow = !small
    scene.add(mesh)
  }
  // The camera and the directional light see the same seasonal silhouette.
  let previous = 0
  function refreshTrees(camera, renderer) {
    updateDetail(camera)
    const next = season.value.z > 0.5 ? 2 : season.value.y > 0.5 ? 1 : 0
    const fresh = views.take(renderer)
    const bared = next > 0 && views.take(renderer, true)
    if (next === previous) return fresh || bared
    previous = next
    return true
  }
  // Leafless trees are photographed at the first need, or in a quiet moment before it.
  const prepareSeasons = renderer => { views.take(renderer, true) }
  return { refreshTrees, shoots: updateDetail, prepareSeasons, askViews: views.ask, forgetViews: views.forget, bushes, woods: treeIndex(geom.attributes.base.array, forestCount), posts: treeIndex(new Float32Array(posts), posts.length / 4), stems: i => standingStem(geom.attributes.base.array, geom.attributes.species.array, i), climbs: climbTrees(geom.attributes.base.array, geom.attributes.species.array, forestCount, common), stand: [geom.attributes.base.array, forestCount, forestCount / (forestCount + spared.length / 4), geom.attributes.species.array, pos.length / 4] }
}

// Low roadside growth is only drawn at walking and low flight heights.
export function verges(scene, data, H, season, roads, plants, overcast, breeze, walks) {
  // A sequence of its own. With the shared one, a tree planted anywhere moved every flower by the roads.
  let sown = 48271
  const rand = () => (sown = (Math.imul(sown, 1664525) + 1013904223) >>> 0) / 4294967296
  const positions = plants.grass
  for (const [line, w, dirt] of data.roads) {
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z
      const l = Math.hypot(dx, dz)
      if (Math.max(Math.abs(x), Math.abs(z)) > 2100 || l < 0.4) continue
      for (let i = 0; i < l; i += 0.68 + rand() * 0.44) {
        for (let side of [-1, 1]) {
          const off = (w * 0.5 + 0.54 + rand() * 2.7) * side
          const a = x + (dx * i - dz * off) / l,
            b = z + (dz * i + dx * off) / l
          const h = (0.13 + rand() ** 3 * 0.71) * (dirt ? 1.16 : 0.68)
          if (
            a > -298 &&
            a < -250 &&
            b > -427 &&
            b < -376 &&
            Math.abs((a + 274) * 0.895 - (b + 400) * 0.446) < 10.85 &&
            Math.abs((a + 274) * 0.446 + (b + 400) * 0.895) < 17.4
          )
            continue
          if (a > 1067 && a < 1075 && b > -76 && b < -70.5) continue
          if (a > -185 && a < -154 && b > -229 && b < -202) continue
          if (a > 344 && a < 407 && b > -3 && b < 29 && roads.blocked(a, b, null, 2.35)) continue
          if (a > 310 && a < 333 && b > 18 && b < 38) continue
          if (a > 254 && a < 300 && b > -152 && b < -80) continue
          if (a > 570 && a < 594 && b > -139 && b < -110) continue
          if (onRailApron(a, b, 0.14) || onYardDrive(a, b) || gardenMargin(a, b) || onPowerApron(a, b, 0.24)) continue
          if (a > 592 && a < 645 && b > -110 + (a - 596) * 0.45 && roads.blocked(a, b, null, 2.4)) continue
          if (
            onPioneerPaving(a, b, 0.22) || onShopBay(a, b, 0.32) || onCentreBay(a, b, 0.55) || onBendPaving(a, b, .38) ||
            onHospital(a, b, 0.2) || onRestHouse(a, b, 0.15) || onCorner(a, b, 0.15) || onPineRoad(a, b, 0.1) || onSouthRoad(a, b, 0.1) || onMilka(a, b, 0.05) || onLakeFloor(a, b, 0.1) || onLadozhskayaFloor(a, b, 0.1) || onShkolnayaFloor(a, b, 0.1) || onAlmazFloor(a, b, 0.1) || onBackyard(a, b) || onGardenFloor(a, b, 0.1) || onMiddleFloor(a, b, 0.1) || onFireStation(a, b, 0.2) || stationGrounds(a, b) ||
            onStadium(a, b, 1.3) ||
            inCourt(a, b, 0.16) ||
            byYard(a, b, 0.16) ||
            beachClearing(a, b, 0.12)
          )
            continue
          if (a > -847 && a < -772 && b > -1554 && b < -1507) continue
          if (onEastSite(a, b) || atShop(a, b) || onExercisePad(a, b) || inGrocer(a, b)) continue
          if (inGarden(a, b, 0.61) || onPlaza(a, b) || trodden(a, b) || roads.blocked(a, b, line, 1.12)) continue
          positions.push(a, H(a, b) - 0.06, b, h)
          // Low tufts reach the worn margins in clumps, with clear runs
          // between them. Reuse the verge samples to keep the planting seed.
          if (dirt && w < 5 && Math.sin(a * .97 + b * .68) + Math.cos(b * 1.3 - a * .38) > -.2) {
            const inset = (w * .5 + .11 + h * .34) * side
            const X = x + (dx * i - dz * inset) / l
            const Z = z + (dz * i + dx * inset) / l
            if (!roads.blocked(X, Z, line, .74) && !onStadium(X, Z, 1) && !onPowerApron(X, Z, .24)
                && !onForecourt(X, Z) && !beachClearing(X, Z, .2) && !onPioneerPaving(X, Z, .28)
                && !onShopBay(X, Z, .16) && !onCentreBay(X, Z, .18) && !onBendPaving(X, Z, .18) && !inGrocer(X, Z))
              positions.push(X, H(X, Z) - .019, Z, .11 + .36 * h)
          }
        }
      }
    }
  }
  walks.trim(positions)
  walks.trim(plants.flowers)
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d')
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512,
      y = 253 - rand() ** 2 * 224 * Math.sin((Math.PI * x) / 512) ** 0.48
    const tip = x + (rand() - 0.4) * 80
    g.strokeStyle = 'hsl(' + (64 + rand() * 29) + ' 35% ' + (20 + rand() * 42) + '%)'
    g.lineWidth = 1 + rand() * 4
    g.beginPath()
    g.moveTo(x, 258)
    g.quadraticCurveTo(x - 2, y, tip, y)
    g.stroke()
    if (i % 12 === 1) {
      g.fillStyle = '#fff2d7'
      g.fillRect(tip, y, 5, 4)
    }
  }
  // Branched flower heads need a recognisable silhouette at eye level.
  // The second strip of the atlas holds a separate clump of umbels.
  g.save()
  g.translate(0, 256)
  // Where butterflies and bees find the flowers on these cards.
  const umbels = []
  let seed = 94881
  const prng = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let j = 0; j < 11; j++) {
    const x = 70 + prng() * 362,
      y = 21 + prng() * 99,
      root = 166 + prng() * 170
    umbels.push([x / 256 - 1, (.245 - (y - 8) / 1024) / .24])
    g.strokeStyle = '#65774f'
    g.lineWidth = 2.13
    g.beginPath()
    g.moveTo(root, 256)
    g.quadraticCurveTo(x - 13, 138, x, y + 27)
    g.stroke()
    for (let i = 0; i < 9; i++) {
      const u = x + Math.cos(i * 2.4) * Math.sqrt(i) * 7,
        v = y + Math.sin(i * 2.4) * 9
      g.strokeStyle = '#a1a66e'
      g.lineWidth = 1.17
      g.beginPath()
      g.moveTo(x, y + 27)
      g.lineTo(u, v)
      g.stroke()
      for (let k = 0; k < 8; k++) {
        g.fillStyle = k % 2 ? '#fffce6' : '#e7e7c7'
        g.beginPath()
        g.arc(u + prng() * 10 - 5, v + prng() * 7 - 5, 1.5 + prng() * 2.69, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  g.restore()
  g.save()
  g.translate(0, 512)
  const spires = fireweed(g, prng).map(([x, y]) => [x / 256 - 1, (.496 - y / 1024) / .492])
  plants.flowerHeads = { umbels, spires }
  g.restore()
  // A negative height selects the flower texture without another draw.
  for (let j = 0; j < plants.flowers.length; j += 4) {
    const [x, y, z, h] = plants.flowers.slice(j, j + 4)
    positions.push(x, y + 0.08, z, -h)
  }
  const geom = new T.InstancedBufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  geom.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array(positions), 4))
  geom.setIndex([0, 1, 2, 0, 2, 3])
  const mat = new T.ShaderMaterial({
    uniforms: { tuft: { value: new T.CanvasTexture(c) }, season, overcast, breeze },
    vertexShader: `
      ${breezeGLSL}
      attribute vec4 base;varying vec2 v;varying float brightness;
      uniform vec3 season;
      void main(){
        float d=length(cameraPosition-base.xyz);
        if(d>140.){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Let tall summer growth flower in drifts. Keep the same anchors
        // as the cleared verges and fall back to grass in cooler months.
        float drift=sin(base.x*.47+base.z*.32)+cos(base.z*.81-base.x*.23);
        bool flower=base.w<0.;
        bool spire=abs(base.w)>.45 && season.x+season.y<.5 && drift>(flower?.12:1.52);
        float h=abs(base.w)*(1.-smoothstep(75.,140.,d))*(spire?1.42:1.);
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        float blade=6.28*fract(base.z*13.87+base.x*1.345);
        vec3 axis=vec3(sin(blade),0.,cos(blade));
        axis*=dot(axis,right)<0.?-1.:1.;
        float nearby=1.-smoothstep(6.,19.,d);
        right=mix(right,axis,.8*nearby);
        float reach=spire?.4:flower?.56:mix(1.02,.64,nearby);
        vec3 p=base.xyz+right*position.x*h*reach+vec3(0.,(position.y-.18)*h,0.);
        p.xz+=vec2(.13,.055)*position.y*h*gust(base.xz);
        float flip=spire && fract(blade*1.37)<.5?-1.:1.;
        v=vec2(position.x*.5*flip+.5,spire?.004+.492*position.y:.505+.24*position.y+(flower?0.:.25));
        brightness=.4+.64*fract(base.x*5.)+.56*position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tuft;uniform vec3 season;uniform float overcast;varying vec2 v;varying float brightness;
      void main(){
        vec4 t=texture2D(tuft,v);
        float side=smoothstep(.0,.18,min(v.x,1.-v.x));
        float blade=fract(sin(floor(v.x*317.))*1357.43);
        float fringe=mix(.28+.34*blade,1.,side);
        bool spire=v.y<.5;
        if(t.a*fringe<(spire?.31:.42)||season.z>.5||(!spire && fract(4.*v.y)<.095*blade)||
          (v.y<.75&&season.y>.5))discard;
        vec3 rgb=t.rgb*t.rgb*brightness*vec3(.55,.74,.45)*mix(vec3(1.),vec3(.66,.61,.74),overcast);
        if(v.y<.75)rgb=t.rgb*t.rgb*mix(vec3(.91),vec3(.58,.64,.7),overcast)*(spire?min(1.,brightness):1.);
        else rgb=mix(vec3(.08,.106,.032),rgb,.62+.29*fract(v.y*4.));
        gl_FragColor=vec4(rgb*mix(vec3(1.),vec3(1.58,.86,.61),season.y),1.);
        #include <colorspace_fragment>
      }`,
  })
  // Keep the shader's 140 m cutoff, but avoid submitting all of the
  // distant road edges and flowers just to reject them on the GPU.
  const patches = billboardTiles(geom, mat, 160)
  scene.add(...patches)
  const looked = new T.Vector3(Infinity)
  let grows
  return (camera) => {
    const green = season.value.z < 0.5
    if (green === grows && looked.distanceToSquared(camera.position) < 4) return
    grows = green
    looked.copy(camera.position)
    for (const patch of patches)
      patch.visible = green && patch.geometry.boundingSphere.distanceToPoint(looked) <= 142
  }
}
