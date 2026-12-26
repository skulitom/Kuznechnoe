import { findPlaces, placeWork, sharePlaces, withPlaces } from './groundPlaces.js'
import { snowPrints, winterSand } from './lakeWinter.js'
import { shoreSurface } from './shoreAccess.js'
import { eastSurface, groundNoise, parishSoil } from './stoneSurface.js'
import { looseGround } from './grit.js'
import { minerals } from './granite.js'
import { knollGround, knollLight } from './knollGround.js'
import { forestFloor } from './treeShade.js'
import { litterMap, fallenLeaves } from './forestFloor.js'
import { groveGLSL } from './creekWood.js'
import { courtWinter } from './courtWinter.js'
import { yardWood } from './stationRoads.js'
import { bankGround } from './dutyPlan.js'
import { troddenSand } from './lakeBed.js'
import { vergeSurface } from './okunovkaVerge.js'
import { lakeFloor } from './lakeWoods.js'
import { meadowShader } from './railMarsh.js'
import { thinSnow } from './junctionSnow.js'
import { bankSurface, forkMargin } from './gagarinaFork.js'
import * as T from 'three'
import { cullByBox } from './spatialBatches.js'
import { gridFaces, inStrips, remember } from './stretches.js'
import { besideGrid, groves } from './groveGround.js'

export { clamp, rand } from './scenery.js'
export { sampler } from './paving.js'
// Reuse the same index buffers across the survey. Distant cells have a full set of boundary
// vertices so they meet high resolution tiles without cracks.
function terrainIndex(n, stride) {
  const indices = [],
    row = n + 1
  for (const [x, z] of inStrips(n, stride)) {
    const a = z * row + x,
      b = a + stride,
      c = a + stride * row,
      d = c + stride
    if (x > 0 && x + stride < n && z > 0 && z + stride < n) {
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
  const fine = new T.Uint16BufferAttribute(gridFaces(n), 1),
    middle = terrainIndex(n, 2),
    coarse = n % 4 ? middle : terrainIndex(n, 4)
  cover.minFilter = cover.magFilter = T.NearestFilter
  cover.generateMipmaps = false
  ground.colorSpace = T.SRGBColorSpace
  ground.anisotropy = 8
  const litter = litterMap()
  const surface = (s) => {
    courtWinter(s, season, assets, undefined, 'rockP.x>1143. && rockP.x<1225. && rockP.z>43. && rockP.z<123. && ')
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
      groundNoise +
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
      // The map of the ground cover has square cells. Its borders wander a metre or so to either side.
      vec2 stray=sin(m.yx*.43+2.1*sin(m*.17))+.55*sin(m.yx*1.37+1.7*sin(m*.61));
      vec4 covered=groundWeights(vMapUv+(clamp(grassGrain.rb-.75,-.6,.6)*.36+stray*.85)/5600.);
      vec3 weights=covered.xyz;
      float mown=covered.w;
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
      // In October satellites see hardly any difference between rich and poor turf: the green one has
      // turned the most, and thin turf was brown already. Mown turf between houses stays much greener.
      // Late in May last year's straw still shows.
      float mask=1.-smoothstep(.5,.75,diffuseColor.b/max(.001,diffuseColor.g));
      float fall=clamp(.9-.78*diffuseColor.r/max(.001,diffuseColor.g),-.05,.35)*(1.-.65*mown);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.+.4*fall,1.-.55*fall,.9-.4*fall),mask*season.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,1.08,1.05),mask*season.x);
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
      // The photograph under the grass is of a dry lawn and turns everything a third redder. That is right for
      // thin turf. How closed it really is, stand.y, was read from clear days of July (tools/greens.py), and no
      // open ground is browner than photographs of such places. In October rich and poor turf look much alike.
      float open=(1.-woods)*(1.-max(weights.y,weights.z))*(1.-min(1.,3.*max(stony,sandy))), ratio=diffuseColor.r/max(.001,diffuseColor.g);
      float most=mix(mix(1.25-.52*stand.y,1.14-.26*stand.y,season.x),mix(1.06,1.1-.2*stand.y,mown),season.y);
      float less=mix(1.,min(1.,most/ratio),open*smoothstep(.08,.3,stand.y)*(1.-season.z)), redder=mix(1.,less,.75);
      diffuseColor.rg*=vec2(redder,redder/less);
      // The big meadows are green down to the soil, in the same swathes as their grass. In late May
      // last year's straw shows there, and early in October they are olive, as satellites see them.
      float turfy=open*smoothstep(.5,.8,stand.y)*smoothstep(.62,.7,ratio);
      if(turfy>0.&&season.z<1.){
        float swath=.5+.25*sin(dot(rockP.xz,vec2(.23,.17)))+.25*cos(dot(rockP.xz,vec2(.13,-.31)));
        vec3 sward=mix(mix(vec3(.072,.1,.021),mix(vec3(.078,.076,.019),vec3(.074,.081,.02),mown),season.y),vec3(.098,.11,.027),season.x);
        sward*=(.78+.5*swath)*clamp(.3+1.25*grassGrain.g,.5,1.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,sward,.8*turfy*(1.-season.z));
      }
      turfy=max(turfy,(1.-woods)*smoothstep(.006,.034,diffuseColor.g-max(diffuseColor.r,diffuseColor.b)));
      float shade=0.;
      if(vViewPosition.z<90.){
        if(vViewPosition.z<33.)shade=texture2D(rootShade,(rockP.xz-shadeCentre)/80.+.5).r;
        // Grass grows up to every other plant. Only close to a trunk does litter keep it down.
        woods=max(woods,.89*smoothstep(.57,.85,shade));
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
      if(woods>.01 && season.z<.5){
        float away=length(vViewPosition);
        diffuseColor.rgb=forestBed(diffuseColor.rgb,town,woods,shade,away,stand.zw);
        // The plants themselves are drawn within some 27 m (wildPlants.js). Farther off the floor takes on their
        // colour, the more the lower one looks across it, or the woods would seem to stand on bare earth.
        float beyond=woods*smoothstep(13.,27.,away);
        if(beyond>.01){
          float drifts=.6*noise(town*.19)+.4*noise(town*.053+5.);
          float cover=mix(mix(.42,.12,1.-stand.w),.6,stand.z)*(.2+2.4*drifts*drifts)*(1.-.35*season.x);
          float hides=1.-exp(-cover*(.6+.22/max(.03,abs(dot(cameraPosition-rockP,rockN))/away)));
          vec3 leaves=mix(mix(vec3(.071,.096,.039),vec3(.085,.11,.045),stand.z),mix(vec3(.088,.08,.034),vec3(.125,.096,.035),stand.z),season.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,leaves*(.72+.88*mix(.5,noise(town*1.3),1.-smoothstep(20.,45.,away))),beyond*hides);
        }
      }
      diffuseColor.rgb*=1.-.56*shade*(1.-smoothstep(21.,32.,length(vViewPosition)));
      // Close by, the ground shows the blades of its grass (blades() in gritLayers.js), and between
      // them last year's straw and the soil. How much of each is told by the colour: satellites see
      // hay meadows twice as green as red in July, and as much red as green where half is bare.
      float nearby=(1.-smoothstep(9.,32.,length(vViewPosition)))*(1.-season.z)*(1.-min(1.,woods))*(1.-max(weights.y,weights.z))*(1.-min(1.,3.*max(stony,sandy)));
      if(nearby>.01){
        float tone=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        nearby*=max(turfy,1.-smoothstep(.2,.34,tone));
        ratio=diffuseColor.r/max(.001,diffuseColor.g);
        float closed=clamp(mix(1.9-1.41*ratio,3.-2.22*ratio,season.y)+.9*(grassGrain.g-.767),0.,1.);
        vec4 blade=texture(grits,vec3(mat2(.8,.6,-.6,.8)*rockP.xz*.417,2.));
        vec3 leaf=mix(tone*mix(vec3(.74,1.16,.26),vec3(.98,1.08,.28),season.y),diffuseColor.rgb,turfy)*(.28+1.34*blade.a)*(.45+1.3*min(blade.b,.72));
        leaf=mix(leaf,tone*vec3(2.,1.62,.95),smoothstep(.76,.86,blade.b));
        vec3 straw=tone*mix(vec3(1.36,.93,.58),vec3(1.42,1.12,.64),smoothstep(.2,.6,blade.a))*(.35+1.3*blade.a);
        // Farther off the picture shows the mean of many blades, and a sharp limit would make them all green or all straw.
        float soft=mix(.05,.45,smoothstep(2.,14.,length(vViewPosition)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(straw,leaf,smoothstep(-soft,soft,blade.a-.86+.62*max(closed,turfy))),nearby);
      }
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
  const everywhere = findPlaces(draft.fragmentShader)
  const { programs, uses } = sharePlaces(everywhere, tiles, 4, placeWork(draft.fragmentShader, everywhere))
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
  // The graphics driver takes seconds for each of these programs. They differ only in the places that lie on
  // their tiles, so far away one that is ready does for another. See programQueue.js.
  for (const mat of grounds) mat.standIns = grounds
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
      if (shape.rooms) remember(g, shape.rooms)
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
        // How much of it is drawn is decided below, and nowhere else.
        part.drawRange.count = index.count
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
  // Needles, leaves and moss spread under the trees that were planted, and grass where the map
  // and the satellites have it. The worker may have the four bytes for each corner ready, tile by tile.
  function shelter(near, rows, count, share, species, total, cover, greens) {
    // A tile shares its corners with its banks.
    const tiles = [...new Set(laid.map(g => g.attributes.position))]
    near ??= groves(rows, count, share, species, total, cover, tiles.map(({ array }, tile) => besideGrid(array, tile, dim)), dim, greens)
    const spread = near.map(four => four && new T.InterleavedBufferAttribute(new T.InterleavedBuffer(four, 4), 4, 0, true))
    for (const g of laid) {
      const grove = spread[tiles.indexOf(g.attributes.position)]
      if (grove) g.setAttribute('grove', grove)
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

export { sky } from './sky.js'
export { water } from './lakeSurface.js'

export { forest, plantForest } from './forestScene.js'
export { verges } from './verges.js'
