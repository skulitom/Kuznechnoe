import * as T from 'three'
import { onBendPaving } from './railBendPlan.js'
import { atOnce } from './frameBudget.js'
import { blossomGLSL } from './birdCherry.js'
import { driftingLeaves } from './forestFloor.js'
import { trackMargin } from './forestPlan.js'
import { branchAtlas } from './branchAtlas.js'
import { nearbyTrees, treeLimits, detailGLSL, breezeGLSL, woodGLSL, standingStem } from './treeDetail.js'
import { climbTrees } from './climbTrees.js'
import { treePose, variationGLSL } from './treePlacement.js'
import { brightest, formLimits, treeViews, viewGLSL } from './treeViews.js'
import { billboardTiles, forestRange } from './spatialBatches.js'
import { treeIndex } from './fallenSticks.js'
import { placeForest } from './forestPlacement.js'
import { rand } from './scenery.js'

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
const foliageGLSL = defoliation + blossomGLSL + `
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

function treeGeometry({ base, species, forestCount, planted, near }, range) {
  const geom = new T.InstancedBufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  )
  geom.setIndex([0, 1, 2, 0, 2, 3])
  geom.setAttribute('base', new T.InstancedBufferAttribute(base, 4))
  geom.setAttribute('species', new T.InstancedBufferAttribute(species, 4))
  const limits = treeLimits(geom.attributes, forestCount, planted, range, near)
  // Windows makes the program a second time at the first drawing if a shape brings whole numbers.
  geom.setAttribute('treeLimit', new T.InstancedBufferAttribute(Float32Array.from(limits), 1))
  return geom
}

// Far away, each tree is a picture of the same solid tree. Use the same
// silhouettes in the shadow pass and the main view.
function treePictures(scene, geom, views, uniforms, small) {
  const { season } = uniforms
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
        if(inBlossom(species.x,season))tint=mix(tint,vec3(.91,.82,.81),.47);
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
}

// The ground, climbers and both views all read the same tree buffers.
export const forest = (...all) => atOnce(plantForest(...all))
export function* plantForest(
  scene,
  trees,
  crowded,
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
  surveyed,
  random = rand,
) {
  const placement = yield* placeForest({
    trees, crowded, H, small, software, roads, plants, exposed, treeGround, inChannel,
    drowned, foothold, surveyed, rand: random,
  })
  const { base, species, forestCount, common, share, bushes } = placement
  const { posts } = plants
  const range = small ? 76 : 112
  const geom = treeGeometry(placement, range)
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
    forestCount, range, software,
  })
  const views = treeViews({ ...updateDetail.shader, shapes: updateDetail.shapes, small })
  treePictures(scene, geom, views, uniforms, small)

  // The camera and the directional light see the same seasonal silhouette.
  let previous = 0
  function refreshTrees(camera, renderer, firstRoom = false) {
    updateDetail(camera, renderer.domElement?.height)
    const next = season.value.z > 0.5 ? 2 : season.value.y > 0.5 ? 1 : 0
    const fresh = views.take(renderer)
    // Keep the leafless tree sheets out of the first walking frames on
    // software and when handing over control in the study.
    const bared = (software || firstRoom || next > 0) && views.take(renderer, true)
    if (next === previous) return fresh || bared
    previous = next
    return true
  }
  // Leafless trees are photographed at the first need, or in a quiet moment before it.
  return {
    refreshTrees,
    shoots: updateDetail,
    prepareSeasons: views.prepare,
    askViews: views.ask,
    forgetViews: views.forget,
    bushes,
    woods: treeIndex(base, forestCount),
    posts: treeIndex(new Float32Array(posts), posts.length / 4),
    stems: i => standingStem(base, species, i),
    climbs: climbTrees(base, species, forestCount, common),
    stand: [base, forestCount, share, species, base.length / 4],
  }
}
