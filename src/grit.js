import * as T from 'three'
import { gritLayers, steepest } from './gritLayers.js'

// The stones, the trodden sand and the grass of gritLayers.js as one texture with three
// layers, worked out by the paint shop if there is one.
export function gritTexture(shop, size) {
  const map = new T.DataArrayTexture(null, size, size, 3)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  const paint = () => {
    map.image = gritLayers(size)
    // The rows of a texture with layers cannot be turned over on the way to the card.
    map.flipY = false
    map.needsUpdate = true
  }
  if (!shop?.order(map, ['gritLayers', size], paint)) paint()
  return map
}

// A shader says how much broken stone lies on its ground (`stony`: .15 pressed into a wheel
// track, .5 on a lane, 1 in a heap) and how deep the sand is trodden (`sandy`). Close by,
// each stone and hollow then gets its own shade and catches the light on its own side.
// `courtXY` is the place in metres, the same for all of the ground, so stones lie across the
// join between a lane and the soil beside it.
export const gritCode = `
  uniform mediump sampler2DArray grits;
  // Ballast is coarser than the gravel of the lanes, so its square is larger and stoneSize smaller.
  float stony=0., sandy=0., stoneSize=1.;
  // 1 where a roof keeps the rain off.
  float sheltered=0.;
  vec3 lean=vec3(0.);
  // Sand for the wide view, in the tones of the beach. One unit of uv is a square of sand.
  vec3 sandTone(vec2 uv) {
    vec4 t=texture(grits,vec3(uv,1.));
    return vec3(.621,.543,.504)*(1.+1.7*(t.b-.486)+.22*(t.a-.5));
  }
  vec2 gritSlope(vec4 t) { return (t.rg-.5)*${(2 * steepest).toFixed(1)}; }
  vec3 looseGround(vec3 ground, vec2 p, float far, float winter) {
    float seen=1.-smoothstep(13.,36.,far);
    vec2 slope=vec2(0.);
    vec3 tone=ground;
    // Snow lies in the same hollows, whiter and more even than sand, and a few dark stones show in it.
    float snowy=winter*smoothstep(0.,.05,ground.b-ground.r);
    vec3 rock=mix(ground,vec3(.27,.25,.238),snowy);
    // Pale granite is dusty all over. Its stones differ less from each other.
    float shades=clamp(.4/dot(rock,vec3(.3,.55,.15)),.4,1.);
    if(sandy>.02) {
      vec4 dent=texture(grits,vec3(p*.2,1.));
      slope+=sandy*1.5*gritSlope(dent);
      float shade=.26*(dent.a-.5)+.9*(dent.b-.486);
      // Among many stones, and from further off, nobody makes out the grains.
      float close=(1.-smoothstep(.16,.26,stony))*(1.-smoothstep(11.,18.,far));
      if(close>0.) {
        vec4 grain=texture(grits,vec3(mat2(.8,.6,-.6,.8)*p*2.3,1.));
        slope+=close*sandy*.7*gritSlope(grain);
        shade+=close*(1.7*(grain.b-.486)+.22*(grain.a-.5));
      }
      tone*=1.+sandy*(1.-.7*snowy)*shade;
    }
    if(stony>.02) {
      vec4 big=texture(grits,vec3(p*.62*stoneSize,0.));
      // Earth and dust fill the gaps up to a level. Whatever is higher shows.
      float level=mix(.64,.02,stony);
      // Snow leaves a stone bare here and there, in the more trodden places.
      if(snowy>0.)level+=snowy*(.42-1.9*(texture(grits,vec3(p*.043,1.)).b-.486));
      float show=smoothstep(level,level+.05,big.a)*(1.-.25*snowy);
      vec3 grey=dot(rock,vec3(.3,.55,.15))*vec3(1.05,1.02,.99)+vec3(.012);
      float kind=fract(big.b*5.3);
      vec3 stone=mix(rock,grey*mix(vec3(1.),vec3(1.2,.94,.84),smoothstep(.55,.75,kind)),.7)*(1.+shades*(.95*big.b-.32));
      // Little light reaches down between stones in a heap.
      stone*=mix(1.,.42+.68*smoothstep(.04,.42,big.a),stony*stony);
      tone*=1.-.3*stony*(1.-smoothstep(0.,.2,big.a));
      // The chips between the stones, as far as they can be told apart.
      float close=(1.-smoothstep(9.,16.,far))*(1.-snowy);
      if(close>0. && show<1.) {
        vec4 fine=texture(grits,vec3(mat2(.6,.8,-.8,.6)*p*2.17*stoneSize,0.));
        float chips=mix(.6,.06,min(1.,1.5*stony)), bits=close*smoothstep(chips,chips+.12,fine.a);
        tone=mix(tone,mix(rock,grey,.5)*(1.+shades*(.95*fine.b-.38)),.85*bits);
        slope=mix(slope,gritSlope(fine),.8*bits);
      }
      tone=mix(tone,stone,show);
      slope=mix(slope,gritSlope(big),show);
    }
    lean=(viewMatrix*vec4(mat2(.93356,.35843,-.35843,.93356)*slope*seen,0.,0.).xzyw).xyz;
    return mix(ground,tone,seen);
  }
`
const place = 'varying vec2 courtXY;'

// Torches and campfires work out the surface from its depth, which knows nothing of these
// stones. Declare the tilt ahead of their code, see atmosphere.js.
const level = 'vec3 lean=vec3(0.);'
export const isLoose = code => code.includes(level)
export const leanFirst = code => level + code.replace(level, '')

// Loose stones lie scattered past the edge of a lane, where nothing else of it is drawn.
// `away` is the distance to the edge in metres.
export const strewn = away => `(texture(grits,vec3(courtXY*.62*stoneSize,0.)).a > .24+1.15*(${away}))`

// Call this after the shader of the ground is complete, and after courtWinter if it is used.
// `winter` is 1 while snow lies, in the words of that shader.
export function looseGround(shader, assets, winter = 'season.z') {
  shader.uniforms.grits = { value: assets.grits }
  if (!shader.fragmentShader.includes(place)) {
    shader.vertexShader = place + '\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      courtXY=(position.xz-vec2(1184.7,60.9))*mat2(.93356,.35843,-.35843,.93356);`)
    shader.fragmentShader = place + '\n' + shader.fragmentShader
  }
  shader.fragmentShader = `#define LYING_SNOW (${winter})\n` + gritCode + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
    #include <normal_fragment_maps>
    if(stony+sandy>.02 && vViewPosition.z<36.) {
      diffuseColor.rgb=looseGround(diffuseColor.rgb,courtXY,length(vViewPosition),LYING_SNOW);
      normal=normalize(normal-lean);
    }`)
}
