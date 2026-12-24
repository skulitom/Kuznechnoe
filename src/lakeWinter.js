import * as T from 'three'
import { spare } from './sheet.js'
import { snowTracks } from './snowTracks.js'

// The tracks as a texture, painted by a worker of the paint shop if there is one.
// The ground reads it from the top row down, unlike the sheets of the town.
export const trackTexture = shop => snowTracks((width, height, draw, { away }) => {
  const map = new T.Texture()
  const paint = () => {
    const canvas = spare(width, height)
    draw(canvas.getContext('2d'), width, height)
    map.flipY = false
    map.image = canvas
    map.needsUpdate = true
  }
  map.anisotropy = 4
  if (!shop?.order(map, away, paint)) paint()
  return map
})

// Fixed in world space, with the high frequencies fading at grazing angles.
export const snowPrints = `
  uniform sampler2D snowTracks;
  vec3 imprints(vec2 p) {
    vec2 uv=(p+vec2(854.,1560.))/vec2(86.,72.);
    vec2 fade=smoothstep(vec2(0.),vec2(.069),min(uv,1.-uv));
    return texture2D(snowTracks,uv).rgb*fade.x*fade.y;
  }
`

export const winterSand = `
  if (season.z>.5 && rockP.x> -854. && rockP.x< -768. && rockP.z> -1560. && rockP.z< -1488.) {
    vec2 p=rockP.xz;
    float grain=sandTone(p*.62).r;
    float chaff=texture2D(floorMap,p.yx*.37).g;
    float grit=texture2D(fragments,p*.93).r;
    float drifts=noise(p*1.95);
    vec3 marks=imprints(p+vec2(grit-.35,chaff-.3)*.071);
    float heel=clamp(marks.r*(.39+grain+.87*grit+.33*drifts)+marks.g*.04,0.,1.);
    float radius=length((p-vec2(-814.,-1534.))/vec2(34.,23.));
    float cover=1.-smoothstep(.58,1.,radius);
    float debris=smoothstep(.64,.86,chaff*.57+grit*.74+drifts*.22);
    float earth=smoothstep(.57,.9,heel+debris*.29+grit*.28);
    vec3 crust=vec3(.642,.69,.728)*(.84+.17*grain+.11*chaff+.13*drifts);
    diffuseColor.rgb=mix(diffuseColor.rgb,crust,cover*.86);
    vec3 sandPrint=mix(vec3(.276,.31,.336),vec3(.194,.112,.054)*(.6+1.2*grain),earth);
    float wear=clamp(heel*.58+earth*.41+cover*debris*.33,0.,1.);
    diffuseColor.rgb=mix(diffuseColor.rgb,sandPrint,wear)+marks.g*.081;
    sandy=max(sandy,.9*cover);
  }
`

export const winterIce = `
  if(season.z>.5 && p.x>248. && p.x<284. && p.y> -147. && p.y< -89.) {
    // Scattered straw, windblown powder and the soft shadow of the
    // bridge on the frozen inlet. Blend out before the open lake.
    vec2 deck=p-vec2(273.8,-104.15);
    float shade=abs(dot(deck,vec2(.205,.979)));
    float drift=noise(p*vec2(1.48,.57)+a*.86);
    float crust=noise(p*7.52);
    float stems=noise(vec2(1.8*p.x+4.4*p.y,32.*p.x-13.*p.y)+drift*5.);
    float bits=smoothstep(.87,.99,stems+.14*(crust-.5));
    float cover=1.-smoothstep(.53,1.69+.27*drift,shade);
    vec3 snow=vec3(.62,.675,.727)*(.812+.19*drift+.12*crust-.35*cover-.47*bits);
    c=mix(c,snow,smoothstep(-147.,-122.,p.y));
  }
  if(season.z>.5 && okunovka) {
    float bands=noise(p*vec2(.064,.38)+a*1.3);
    float flecks=noise(p*6.8);
    float nearIce=1.-smoothstep(12.,46.,dist);
    vec3 snow=vec3(.548,.681,.779)*(.954+.047*a+.047*bands+.052*nearIce*(flecks-.5));
    if(p.x> -854. && p.x< -768. && p.y< -1488.){
      vec3 marks=imprints(p+.054*(flecks-.5)+.112*(bands-.5));
      // Narrow irregular fracture along the curve of the beach.
      float edge=mix(-1511.4,-1515.3,clamp((p.x+828.2)/9.5,0.,1.));
      edge-=1.8*clamp((p.x+818.7)/15.9,0.,1.)+3.1*clamp((-838.7-p.x)/9.8,0.,1.);
      edge+=.2*clamp((p.x+802.8)/8.8,0.,1.)+2.9*clamp((p.x+794.)/19.,0.,1.);
      float offset=p.y-edge-.49;
      float seam=abs(offset+.36*(noise(p*1.41)-.5)+.12*(flecks-.5)+.33*(bands-.5));
      float dark=(1.-smoothstep(.009,.054,seam))*(.21+.55*flecks)*nearIce;
      dark*=smoothstep(-849.,-836.,p.x)*(1.-smoothstep(-794.,-784.,p.x));
      float scuff=marks.r*(.49+.82*flecks);
      float glass=marks.b*(.79+.37*bands);
      snow+=.14*marks.g;
      snow=mix(snow,vec3(.12,.21,.26),min(.91,.65*scuff+glass+dark));
    }
    c=snow;
  }
`

