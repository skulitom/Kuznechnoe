import { lakeLane } from './lakeWoods.js'
import { courtProjection, courtWinter } from './courtWinter.js'
import { noise as forestNoise } from './stoneSurface.js'
import { forkMargin, forkWear } from './gagarinaFork.js'
import { shopLocal } from './shopPlan.js'
import { grit } from './creek.js'
import { pondGravel } from './pondFork.js'
import { driveMask } from './driveMask.js'
import { laneSurface } from './stationPlots.js'
import { packedStreet, plainShoulder, snowNoise, troddenLane } from './junctionSnow.js'
import { asphaltWear, footWear, roadVarying, shoulderWear, townAsphalt, unpavedWear } from './roadSurface.js'
import { looseGround } from './grit.js'
import { paleSand } from './novostroyekRoad.js'
import { rand } from './scenery.js'
import { surface } from './townSurface.js'
import { sandNumbers, vergeSand } from './streetPaint.js'

// Paving already follows the terrain with a physical height offset.
// A slope bias drags it in front of contact shadows at grazing angles.
export const pavingOffset = { polygonOffset: true, polygonOffsetUnits: -1 }

// A road batch can cross most of the map while missing a particular
// junction entirely. Keep local effects only where at least one triangle
// could reach them. Use the whole face, including strips crossing a box
// with all three corners outside. Leave a margin for rotated coordinates.
function roadPlaces({ attributes: { position }, index }) {
  const places = { court: false, fork: false, crossing: false, steps: false }
  const points = position.array, faces = index.array
  let west, east, north, south
  const reaches = (x, z, radius) => east >= x - radius && west <= x + radius &&
    south >= z - radius && north <= z + radius
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3, b = faces[i + 1] * 3, c = faces[i + 2] * 3
    west = Math.min(points[a], points[b], points[c])
    east = Math.max(points[a], points[b], points[c])
    north = Math.min(points[a + 2], points[b + 2], points[c + 2])
    south = Math.max(points[a + 2], points[b + 2], points[c + 2])
    // courtOnGround, both Gagarina markings, and the two snow fields.
    places.court ||= reaches(1184, 83, 42)
    places.fork ||= reaches(1067.3, -78.5, 42)
    places.crossing ||= reaches(-212.6, -334.5, 206)
    places.steps ||= reaches(646, -88, 79)
    if (places.court && places.fork && places.crossing && places.steps) break
  }
  return places
}

// Keep the texture, brightness and shader switches for each surface together.
// The order also determines the drawing order of overlapping strips.
export function drawRoads(scene, paving, assets, season) {
  const { asphalt, stationRoad, gardenLane, northRoad, gravel, roseRoad, yard,
    forestLane, downhill, turnoff, footway, sandyPath, profiles } = paving
  const tar = assets.asphalt_02, gravelMap = assets.gravel_road
  for (const [batch, texture, brightness, flags] of [
    [asphalt, tar, 1.45, { CITY_ASPHALT: 1 }],
    [stationRoad, tar, 1.36, { CITY_ASPHALT: 1, STATION_ROAD: 1 }],
    [gardenLane, tar, 1.36, { CITY_ASPHALT: 1, STATION_ROAD: 1, GARDEN_LANE: 1 }],
    [northRoad, tar, 1.31, { WOODROAD: 1 }],
    [gravel, gravelMap, 1.34, { GRAVEL: 1 }],
    [roseRoad, gravelMap, 1, { RED_GRAVEL: 1 }],
    [yard, gravelMap, 1.03, { YARD: 1 }],
    [forestLane, gravelMap, 1.29, { TRAIL: 5 }],
    [downhill, gravelMap, 1.37, { TRAIL: 1 }],
    [turnoff, gravelMap, 1.16, { TRAIL: 2 }],
    [footway, gravelMap, 1.24, { TRAIL: 3 }],
    [sandyPath, gravelMap, 1.12, { TRAIL: 4 }],
  ]) {
    const mesh = batch.finish(scene, texture, pavingOffset)
    const profile = profiles.get(batch)
    if (profile) profile.attach(mesh)
    mesh.material.userData.pavement = true
    mesh.material.userData.unpaved = texture === gravelMap && batch !== yard
    mesh.material.defines = {
      CITY_ASPHALT: 0, STATION_ROAD: 0, GARDEN_LANE: 0, WOODROAD: 0,
      RED_GRAVEL: 0, GRAVEL: 0, YARD: 0, TRAIL: 0, ...flags,
    }
    mesh.material.onBeforeCompile = roadShader(assets, season, {
      brightness,
      places: roadPlaces(mesh.geometry),
      profiled: !!profile,
      coverage: flags.YARD ? driveMask(surface) : null,
      forest: batch === forestLane,
      pond: batch === downhill ? 'through' : batch === turnoff ? 'branch' : null,
      loose: batch !== asphalt,
    })
  }
}

// A material keeps this callback for the entire walk. Take just the shader
// inputs so the road batches and their construction data can be collected.
function roadShader(assets, season, { brightness, places, profiled, coverage, forest, pond, loose }) {
  return s => {
    if (places.court) courtWinter(s, season, assets)
    else courtProjection(s, season, assets)
    if (profiled) roadVarying(s)
    if (coverage) s.uniforms.drive = { value: coverage }
    s.uniforms.season = season
    s.uniforms.factor = { value: brightness }
    s.uniforms.aggregate = { value: assets.rocky_gravel }
    s.fragmentShader =
      (forest ? forestNoise + '\n' : '') +
      'uniform vec3 season; uniform float factor; uniform sampler2D aggregate; uniform sampler2D drive;\n' + snowNoise +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
      `
        #include <color_fragment>
        #if CITY_ASPHALT
          ${townAsphalt}
        #else
          vec3 surf=texture2D(map,vMapUv).rgb;
        #endif
        float worn=dot(surf,vec3(.8,1.3,.4));
        diffuseColor.rgb*=worn*worn*factor;
        #if YARD
          vec2 m=(vMapUv*5.2+vec2(24.,5.))/vec2(56.,32.);
          vec2 cover=texture2D(drive,m).rg;
          float chip=texture2D(aggregate,vMapUv*4.).g;
          float speck=texture2D(map,vMapUv*6.3).g;
          float edge=cover.r+.55*(surf.r-.42)+.86*(chip-.36)+.47*(speck-.46);
          if(edge<.51) discard;
          float fade=smoothstep(.51,.93,edge);
          diffuseColor.rgb*=mix(vec3(.35,.35,.2),vec3(.94,.93,.9),fade)
            *(.77+.43*cover.g)*(.7+.53*speck)*(.74+.5*chip);
          stony=.32*fade;
        #endif
        #if WOODROAD
          vec2 uv=vMapUv;
          float grit=texture2D(aggregate,uv*vec2(3.1,4.27)).g;
          float stone=texture2D(aggregate,uv.yx*vec2(.82,1.05)).r;
          float dust=texture2D(map,uv.yx*vec2(2.7,2.1)).g;
          float coarse=texture2D(aggregate,uv*vec2(.77,.119)).r;
          float wear=sin(uv.y*.604)+sin(uv.y*1.84+uv.x*.44);
          float lateral=abs(uv.x-.5+.009*wear+.004*sin(uv.y*11.83));
          float rim=lateral+.117*(grit-.26)+.07*(stone-.41)+.11*(dust-.35)+.013;
          if(rim>.492)discard;
          float berm=smoothstep(.314,.461,rim);
          float groove=abs(abs(lateral-.206+.006*wear)-.108);
          float tyre=1.-smoothstep(.014,.081,groove+.041*(grit-.23));
          vec2 t=vec2(uv.x+.037*wear,uv.y*.793+uv.x*.142);
          float patches=smoothstep(.344,.55,stone+.11*(grit-.3)+.036*wear);
          float repair=texture2D(map,t).g;
          float coat=mix(surf.g,repair,.24+patches*.63);
          float wornMix=clamp(coat*coat*6.3,.066,1.3);
          vec3 tar=vec3(.314,.303,.291)*wornMix*(.79+.58*dust)*(.94+.127*tyre);
          tar*=.72+coarse*.62+.18*grit+.072*wear;
          vec3 shoulder=vec3(.269,.215,.152)*(.57+.74*stone)*(.75+.9*grit);
          // A pale strip colour stands for the smooth old coat south of the town.
          float rolled=step(.6,vColor.r);
          // One with more blue than red is the newer coat on the road through the town. It is
          // darker and reaches further out before the sand begins.
          float fresh=step(vColor.r+.04,vColor.b);
          berm=mix(berm,smoothstep(.425,.486,rim),fresh);
          tar=mix(tar,vec3(.318,.311,.3)*(.8+.3*coarse+.22*dust)*(1.+.07*tyre),rolled*.8);
          tar=mix(tar,vec3(.232,.249,.272)*(.8+.3*coarse+.22*dust)*(1.-.06*tyre),rolled*fresh*.88);
          shoulder=mix(shoulder,vec3(.40,.315,.255)*(.69+.5*stone+.2*grit),rolled*.75);
          shoulder=mix(shoulder,vec3(.41,.36,.32)*(.73+.5*stone+.2*grit),rolled*fresh*.9);
          stony=.5*berm;
          diffuseColor.rgb=mix(tar,shoulder,berm)*(.93+.22*patches*(1.-rolled));
          worn=mix(.84,1.06,dust);
          vec2 place=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
          ${lakeLane}
        #endif
        #if STATION_ROAD
          vec2 uv=vMapUv;
          float edge=abs(uv.x-.5+.008*sin(uv.y*4.)+.012*sin(uv.y*1.8));
          float chips=texture2D(aggregate,uv*vec2(3.74,4.5)).g;
          float dust=texture2D(aggregate,uv.yx*.942).r;
          float grit=texture2D(map,uv.yx*vec2(2.7,5.)).r;
          float rim=edge+.14*(chips-.26)+.173*(dust-.41)+.155*(grit-.35)+.012;
          if(rim>.499)discard;
          float shoulder=smoothstep(.318,.471,rim);
          float patches=smoothstep(.34,.55,dust+.08*chips);
          vec3 asphalt=mix(diffuseColor.rgb,vec3(.268,.247,.223)*pow(max(.35,grit*2.81),1.15),.29+.29*patches);
          diffuseColor.rgb=mix(asphalt,vec3(.298,.253,.207)*(.6+1.2*chips),shoulder);
          stony=.5*shoulder;
          diffuseColor.rgb*=(.89+.56*dust)*(.83+.59*grit);
          float wet=smoothstep(.682,.75,dust+.19*grit+.034*sin(uv.y*33.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.168,.149,.127),wet*.58);
          #if GARDEN_LANE
            ${laneSurface}
          #endif
        #endif
        #if RED_GRAVEL
          ${grit}
          if(courtXY.x> -95. && courtXY.y>221.){
            diffuseColor.rgb=mix(vec3(.32,.236,.209),vec3(.459,.352,.324),clamp(.13+.35*wheel+.33*chip,0.,1.))*clamp(.483+.52*textureGain+.12*chip,.48,1.41);
          }
        #endif
        #if CITY_ASPHALT && !STATION_ROAD
          ${asphaltWear}
        #endif
        #if CITY_ASPHALT
          ${places.fork ? forkWear : ''}
        #endif
        #if GRAVEL
          ${unpavedWear}
        #endif
        #if TRAIL
          // Vary the worn width with sand, stones and vegetation. On the
          // turnoff the two wheel tracks separate past the first few metres.
          vec2 uv=vMapUv;
          float grain=texture2D(map,uv*vec2(5.2,6.4)).g;
          float pieces=dot(texture2D(aggregate,uv*vec2(2.1,2.56)).rgb,vec3(.57,1.25,.65));
          float sand=dot(texture2D(map,uv*.77).rgb,vec3(.52,1.48,.56));
          float x=abs(uv.x-.5+.018*sin(uv.y*2.1)+.022*sin(uv.y*4.28)+.073*(surf.r-.4));
          float rim=x+.122*(grain-.42)+.064*(pieces-1.)+.043*(sand-1.);
          float marks=1.-smoothstep(.024,.14,abs(x-.193));
          #if TRAIL==2
            float split=smoothstep(.0,.74,uv.y);
            float roots=abs(x-.214)+.128*(grain-.43)+.067*(pieces-1.)+.065*(sand-.96);
            rim=mix(rim,.32+roots,split);
          #endif
          #if TRAIL==3
            {
              ${footWear}
            }
            float stones=texture2D(aggregate,uv*vec2(1.75,1.91)).g;
            float grit=texture2D(aggregate,uv*vec2(4.72,5.77)).r;
            // Blend the coarser railway ballast out along the trail.
            float railway=1.-smoothstep(8.,20.,distance(courtXY,vec2(${shopLocal(273.8, -104.15).join(',')})));
            rim+=railway*(.158*(stones-.28)+.11*(grit-.32));
            diffuseColor.rgb*=mix(1.,clamp(.79+stones*.5+grit*.2,.41,1.54),railway);
            stony=max(stony,.7*railway);
            vec2 delta=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(278.8,-105.2);
            vec2 bridge=mat2(-.97865,-.20552,.20552,-.97865)*delta;
            float occlusion=(1.-smoothstep(.51,1.24,abs(bridge.y)))*smoothstep(-.41,.16,bridge.x)*(1.-smoothstep(10.03,10.62,bridge.x));
            diffuseColor.rgb*=1.-.78*occlusion;
          #endif
          #if TRAIL==4
            rim+=.66*smoothstep(4.5,7.3,uv.y)+.081*pieces-.04;
          #endif
          #if TRAIL==1 || TRAIL==2
            // The pale compacted wheel lanes merge into loose gravel.
            float grit=texture2D(aggregate,uv.yx*vec2(1.21,1.05)).g;
            float flecks=texture2D(aggregate,uv*vec2(5.6,7.8)).b;
            float dust=texture2D(map,uv.yx*vec2(.49,.51)).r;
            rim+=.24*(grit-.29)+.25*(flecks-.27)+.19*(dust-.35)+.032;
            float lane=1.-smoothstep(.026,.124,abs(x-.183+.016*sin(uv.y*2.76))+.072*(grit-.26));
            float pebbles=pow(clamp(1.12*grit+1.79*flecks+.23,.34,1.57),1.59);
            float wash=texture2D(aggregate,uv*vec2(.83,.49)).r;
            lane*=smoothstep(.15,.43,wash+.06*sin(uv.y*.734));
            diffuseColor.rgb*=mix(vec3(1.01,.975,.931),vec3(1.055,1.06,1.065),lane)
              *mix(pebbles,1.,.68+.25*lane)*(.645+dust*1.11);
            float crystals=texture2D(aggregate,courtXY*1.23).g;
            diffuseColor.rgb*=mix(vec3(.932,.949,.995),vec3(1.08,1.02,.975),lane)
              *clamp(.9+.33*crystals,.59,1.54);
            marks*=.46+.29*lane;
            stony=mix(.44,.15,lane);
          #endif
          #if TRAIL==5
            vec2 soilUV=courtXY;
            float stone=texture2D(aggregate,soilUV*.34).g;
            float grit=texture2D(aggregate,soilUV*1.37).g;
            float moss=fbm(soilUV*1.19);
            float n=fbm(soilUV*6.);
            float rut=abs(x-.201+.016*sin(uv.y*3.4))+.112*(grit-.26)+.183*(n-.45)+.12*(moss-.46);
            float gritPatch=smoothstep(.46,.69,fbm(soilUV*.347)+.64*(grit-.28));
            float grass=smoothstep(.102,.181,rut+.049*sin(uv.y*1.654)+.029*sin(uv.y*4.1));
            vec3 soil=mix(vec3(.096,.067,.042),vec3(.326,.231,.152),smoothstep(.32,.72,moss+.36*(stone-.27)));
            soil*=clamp(.45+1.1*stone+.65*grit+1.37*(n-.52),.32,1.91);
            float debris=smoothstep(.53,.71,stone+.27*moss+.48*(grit-.32));
            soil=mix(soil,vec3(.503,.439,.391),max(.4*debris,.53*gritPatch));
            soil*=1.13+.27*gritPatch;
            vec3 herbs=mix(vec3(.032,.049,.012),vec3(.116,.144,.029),smoothstep(.34,.69,n+.31*(moss-.49)));
            herbs*=clamp(.16+1.83*n+1.14*(grit-.28),.29,1.56);
            herbs*=.58+.98*noise(soilUV*31.2);
            grass*=1.-.47*gritPatch;
            diffuseColor.rgb=mix(soil*vec3(1.67,1.78,1.81),herbs*1.24,grass);
            stony=mix(.24,.5,gritPatch)*(1.-grass);
            rim+=.131*(n-.46)+.078*stone-.024;
          #endif
          if (rim>.422)discard;
          float margin=smoothstep(.267,.456,rim);
          float chips=mix(1.,clamp(pieces*pieces,.44,1.86),.08+margin*.15);
          #if TRAIL==4
            stony=.2;
            sandy=.5;
          #endif
          #if TRAIL==5
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.059,.075,.024)*(.49+1.71*n),margin);
          #else
          diffuseColor.rgb*=mix(vec3(1.04,.936,.845),vec3(.54,.51,.381),margin);
          diffuseColor.rgb*=(.87+.14*marks)*(.81+grain*.5)*chips*(.68+.36*sand);
          #endif
          #if TRAIL==1
            // Feather the lane into the compressed aggregate at Solnishko.
            float joinYard = (1.-smoothstep(2.3,3.,abs(courtXY.x-23.7))) *
              smoothstep(-16.,-5.,courtXY.y)*(1.-smoothstep(-1.,1.,courtXY.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.207,.185,.162)*(.41+grain*1.54)*chips,joinYard*.78);
          #endif
        #endif
        #if CITY_ASPHALT || TRAIL==3
          ${places.fork ? forkMargin : ''}
        #endif
        if(season.z>.5){
          float prints=texture2D(aggregate,vMapUv*vec2(4.71,6.21)).r;
          float sand=texture2D(aggregate,vMapUv*.922).b;
          #if (CITY_ASPHALT && !STATION_ROAD) || GRAVEL
            float track=roadWear;
          #elif TRAIL==3
            float track=marks;
          #else
            float track=1.-smoothstep(.03,.115,abs(abs(vMapUv.x-.5)-.217+.18*(prints-.35)));
          #endif
          float snow=smoothstep(.251,.482,prints*.578+surf.g*.328+sand*.273-track*.068);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.895,.926,.975)*(.56+.465*worn),.26+.701*snow);
          #if TRAIL==3
            vec2 foot=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
            if(distance(foot,vec2(273.8,-104.15))<26.){
              float bank=smoothstep(.19,.49,abs(vMapUv.x-.5)+.15*(prints-.43));
              vec3 tread=vec3(.79,.83,.88)*(.57+prints*.38+sand*.29);
              diffuseColor.rgb=mix(diffuseColor.rgb,tread,.43+.47*bank);
            }
          #endif
          #if WOODROAD || STATION_ROAD
            // Packed snow is nearly continuous between the lake and the junction.
            float lines=abs(abs(vMapUv.x-.5)-.186+.012*sin(vMapUv.y*1.7));
            float polished=1.-smoothstep(.011,.08,lines+.021*(prints-.39));
            vec3 packedSnow=vec3(.685,.734,.798)*(.89+.24*worn+.13*prints-.126*polished);
            float packedWeight=.61;
            #if WOODROAD
              // Overlapping tyres polish broad bands in the packed snow.
              // Fine ruts wind independently inside the older passes.
              float wander=.007*sin(1.7*uv.y)+.008*sin(.53*uv.y);
              float wheels=abs(uv.x-.5+wander+.008*(prints-.38));
              float lane=min(abs(wheels-.124),abs(wheels-.341));
              float ruts=min(lane,min(abs(wheels-.206-.015*sin(uv.y)),abs(wheels-.39)));
              float cut=1.-smoothstep(.001,.014,ruts);
              float polish=1.-smoothstep(.023,.109,lane);
              float gritLine=texture2D(aggregate,uv*vec2(10.,1.18)).r;
              float streak=texture2D(map,uv*vec2(8.,.27)).g;
              float roughBank=smoothstep(.379,.453,wheels+.16*(prints-.35));
              vec3 slush=vec3(.71,.72,.74)*(.59+gritLine*.94);
              float gritRim=smoothstep(.464,.528,gritLine*.58+prints*.52+.034*wear+.034*roughBank);
              float scratches=texture2D(aggregate,uv*vec2(5.8,.32)).r;
              float pitted=smoothstep(.421,.541,gritLine*.56+prints*.56+.013*wear);
              float sideRut=1.-smoothstep(.001,.036,abs(wheels-.343)+.007*wear);
              packedSnow*=vec3(.99,.95,.893)*(.84+.39*scratches-.24*pitted-.13*sideRut);
              slush*=1.-.78*gritRim;
              packedSnow*=.94+.25*streak-.235*polish-.154*cut*(.41+prints*1.26);
              packedSnow=mix(packedSnow,slush,.83*roughBank);
              packedWeight=.78;
              // At Okunovka the plough leaves a ridge of churned snow
              // outside the wheel tracks, with thin streaks of road grit.
              vec2 bend=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY-vec2(-650.,-1413.9);
              float descent=1.-smoothstep(36.,98.,length(bend));
              float ploughed=smoothstep(.328,.457,wheels+.021*wear+.043*(gritLine-.35));
              float fines=smoothstep(.23,.53,scratches+.14*wear+.39*(prints-.41));
              vec3 ploughSnow=vec3(.815,.842,.89)*(.67+.57*prints+.32*gritLine-.44*fines);
              packedSnow=mix(packedSnow,ploughSnow,.87*descent*ploughed);
              packedWeight+=descent*.16*ploughed;
            #endif
            #if STATION_ROAD
              // courtXY is a rotation about the centre of the market courtyard.
              vec2 town=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
              packedWeight*=1.-smoothstep(57.,86.,length(town-vec2(-202.,-319.)));
              // Parallel tyre grooves in the compacted strip. Offset the
              // passes just enough that the edges break up along the road.
              float tyre=abs(uv.x-.50+.009*sin(2.1*uv.y)+.014*(dust-.36));
              float groove=1.-smoothstep(.003,.018,min(abs(tyre-.159),abs(tyre-.201)));
              float tread=.67+.33*sin(uv.y*149.+3.*sin(tyre*133.));
              packedSnow*=1.-.054*polished-.127*groove*tread-.082*shoulder*(.4+chips);
              packedWeight*=1.21;
            #endif
            diffuseColor.rgb=mix(diffuseColor.rgb,packedSnow,packedWeight);
          #endif
          {
            vec2 town=vec2(1184.7,60.9)+mat2(.93356,.35843,-.35843,.93356)*courtXY;
            #if CITY_ASPHALT
              ${places.crossing ? packedStreet : ''}
            #endif
            ${places.crossing ? plainShoulder : ''}
            ${places.steps ? troddenLane : ''}
          }
          // Snow fills the gaps between the stones. Boots leave it as uneven as sand.
          #if WOODROAD
            sandy=.5*berm;
          #elif STATION_ROAD
            sandy=.5*shoulder;
          #elif !CITY_ASPHALT
            sandy=.5;
          #endif
          #if !CITY_ASPHALT || STATION_ROAD
            stony*=.15;
          #endif
        }
      `,
      )
    if (pond) pondGravel(s, assets, pond)
    if (loose) looseGround(s, assets)
  }
}

export function drawVerges(scene, { roads, profiles, paint }, assets, season) {
  const verges = roads.finish(
    scene,
    vergeSand(surface, sandNumbers(rand)),
    pavingOffset,
  )
  profiles.get(roads).attach(verges)
  verges.material.userData.pavement = true
  verges.material.userData.unpaved = true
  verges.material.onBeforeCompile = (s) => {
    roadVarying(s)
    s.uniforms.aggregate = { value: assets.rocky_gravel }
    courtWinter(s, season, assets)
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;uniform sampler2D aggregate;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      ${shoulderWear}
      ${paleSand}
      ${forkMargin}
      // Open sand has no line of travel to follow.
      vec2 fallen=vColor.g>vColor.r*1.04?courtXY*.62:vMapUv*2.3;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.844,.897,.96)*texture2D(map,fallen).r,season.z*.844);
      stony*=1.-.85*season.z;
      sandy=mix(sandy,.5,season.z);
    `,
      )
    looseGround(s, assets)
  }
  // Keep the scenery seed after retiring the painted track texture.
  for (let i = 0; i < 24000 * 5; i++) rand()
  const dashes = paint.finish(
    scene,
    surface(8, 64, (c) => {
      c.fillStyle = '#fffde4'
      c.fillRect(0, 0, 8, 28)
    }),
    { ...pavingOffset, alphaTest: 0.45 },
  )
  dashes.material.userData.pavement = true
  dashes.material.onBeforeCompile = s => {
    courtWinter(s, season, assets)
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float abrasion = texture2D(courtGrit, courtXY * 1.65).g;
      float faded = texture2D(courtGrit, courtXY * .32).r;
      float margin = abs(vMapUv.x - .5);
      float coverage = abrasion + .56 * faded - .14 * smoothstep(.26,.5,margin);
      if (coverage < .285 + .29 * courtWeather.z) discard;
      diffuseColor.rgb *= clamp(.28 + coverage, .47, 1.);
    `)
  }
}

export function drawPlaza(scene, apron, concrete, assets, season) {
  const plaza = apron.finish(scene, concrete, pavingOffset)
  plaza.material.userData.pavement = true
  plaza.material.onBeforeCompile = (s) => {
    courtWinter(s, season, assets)
    s.uniforms.season = season
    s.fragmentShader =
      'uniform vec3 season;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 stone=texture2D(map,vMapUv).rgb;
      vec2 joint=abs(fract(vMapUv*2.0)-.5);
      float grooves=smoothstep(.494,.5,max(joint.x,joint.y));
      float grain=dot(stone,vec3(.35,.55,.1));
      float dust=dot(texture2D(map,vMapUv*4.).rgb,vec3(.35,.55,.1));
      float pitting=texture2D(courtGrit,courtXY*1.82).g;
      float age=texture2D(courtGrit,courtXY*.19).r;
      diffuseColor.rgb*=vec3(.98,.99,1.04)*(.17+grain*.89+dust*.31)*mix(1.,.65,grooves)
        *clamp(.95+.67*(pitting-.26)+.42*(age-.4),.58,1.34);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.943,.982)*(.64+.67*dust),season.z*.82);
    `,
      )
  }
}
