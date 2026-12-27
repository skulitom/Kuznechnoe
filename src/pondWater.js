import * as T from 'three'
import { bedCoverGLSL, lifeBox, lifeSize, lifeStep, pondLife } from './pondPlan.js'

export function lifeTexture() {
  const map = new T.DataTexture(pondLife(), ...lifeSize)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Round leaves with a notch, one to a square, painted on the flat water. The squares of the three
// layers are turned against each other so that no rows show. Costs nothing where no lilies grow.
export const lilyPads = `
  vec3 padHash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yxz+33.33);
    return fract((q.xxy+q.yzz)*q.zyx);
  }
  // Light of the leaf, how much of the pixel it covers, and its flower.
  vec3 padLayer(vec2 p,float crowd,float blur){
    vec2 id=floor(p), q=p-id-.5;
    vec3 h=padHash(id);
    float r=(.27+.17*h.y)*(1.-.4*season.x);
    q-=(h.xy-.5)*2.*(.49-r);
    float d=length(q), here=step(h.z,crowd);
    float turn=h.x*40.;
    vec2 way=vec2(cos(turn),sin(turn));
    float notch=(1.-smoothstep(-blur,.02+blur,abs(dot(q,vec2(-way.y,way.x)))-.16*dot(q,way)))*step(0.,dot(q,way));
    float leaf=here*(1.-smoothstep(-blur,blur,d-r))*(1.-notch);
    float ribs=.5+.5*cos(9.*atan(q.y,q.x)+turn);
    float tone=.72+.46*h.y+.1*ribs*smoothstep(0.,r,d)+.22*smoothstep(r*.8,r,d)+.16*dot(q,vec2(.6,-.8))/r;
    float bloom=here*step(.955,fract(h.z*57.+h.x*13.))*(1.-smoothstep(.115-blur,.115+blur,length(q-.12*way)));
    return vec3(tone,leaf,bloom);
  }
  // Leaves on water of the colour c. The share of it that they cover is called crowd.
  vec3 pondLeaves(vec3 c,vec2 p,vec2 bend,float crowd,float grazing){
    vec2 q=p*2.7+bend*.7+.9*vec2(noise(p*.9),noise(p*.9+11.));
    float blur=max(.012,.5*max(length(dFdx(q)),length(dFdy(q))));
    vec3 leaf=mix(vec3(.052,.098,.031),vec3(.098,.135,.036),noise(p*.6+3.));
    leaf=mix(leaf,mix(vec3(.135,.098,.022),vec3(.115,.05,.022),noise(p*1.9)),season.y*.78);
    leaf=mix(leaf,vec3(.105,.082,.04),season.x*.55);
    // The leaves are matt, but at a low angle the sky still lies on them.
    vec3 glaze=mix(horizon,vec3(dot(horizon,vec3(.33))),.4)*(.035+.12*pow(grazing,4.));
    float sharp=1.-smoothstep(.22,.6,blur);
    vec3 flat_=mix(c,leaf*1.02+glaze,min(.94,crowd*1.04));
    if(sharp>0.){
      vec3 pads=c*(1.-.35*crowd);
      for(int i=0;i<3;i++){
        float turn=float(i)*1.07+.3;
        vec2 u=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q*(1.+.13*float(i))+float(i)*17.3;
        vec3 pad=padLayer(u,crowd*(.94-.1*float(i)),blur);
        pads=mix(pads,leaf*pad.x+glaze,pad.y);
        pads=mix(pads,vec3(.72,.71,.6),pad.z*pad.y*step(season.x+season.y,.5)*step(float(i),.5));
      }
      flat_=mix(flat_,pads,sharp);
    }
    return flat_;
  }
`

const planned = `texture2D(pondLife,(p-vec2(${(lifeBox[0] - lifeStep / 2).toFixed(1)},${(lifeBox[1] - lifeStep / 2).toFixed(1)}))/vec2(${(lifeSize[0] * lifeStep).toFixed(1)},${(lifeSize[1] * lifeStep).toFixed(1)}))`

// The sky and tree line also cover a software walk away from the bank.
// Keep the projected texture and its matrix together when using a mirror.
export const waterReflection = `
  vec3 waterReflection(vec3 ray,vec2 bend,float open,float weight,float pad){
    vec3 reflected=vec3(0.);
    if(weight>0.) reflected=texture2D(tDiffuse,clamp(proj.xy/proj.w+bend,pad,1.-pad)).rgb;
    if(weight>=1.) return reflected;
    vec3 up=normalize(vec3(-ray.x+bend.x*3.,ray.y,-ray.z+bend.y*3.));
    float crowns=.085+.05*noise(up.xz/max(.1,length(up.xz))*21.)+.02*open;
    vec3 heaven=mix(horizon,mix(zenith*1.5+horizon*.12,horizon*.9,cloudLevel),smoothstep(.02,.75,up.y));
    heaven=mix(vec3(.022,.036,.018),heaven,smoothstep(crowns-.025,crowns+.02,up.y+.3*bend.y));
    return mix(heaven,reflected,weight);
  }
`

// Every pond without a colour of its own: dark water, brown over the shallows and green where
// algae live in it. Needs p, ray, dist, depth, a, bend, ripple and the mirror of the landscape.
// `mirrorLevel` is the height the mirror was drawn for. Other water shows open sky and a dark
// line of trees instead, as the wrong picture would slide about in it.
export const pondWater = `
  vec4 grown=${planned};
  float bank=depth*88., open=smoothstep(5.,60.,bank);
  bend*=.16+.42*open;
  vec2 seen=proj.xy/proj.w+bend;
  vec2 rim=abs(seen-.5);
  float astray=max(smoothstep(.018,.075,abs(wp.y-mirrorLevel)/(dist+3.)),smoothstep(.488,.503,max(rim.x,rim.y)));
  vec3 mirrored=waterReflection(ray,bend,open,mirrorWeight*(1.-astray),.002);
  vec3 deep=mix(vec3(.0095,.0165,.0125),vec3(.021,.046,.026),grown.a);
  vec3 shoal=mix(vec3(.052,.045,.021),vec3(.047,.062,.027),grown.a);
  vec3 body=mix(shoal,deep,smoothstep(.2,4.6,bank+1.2*(a-.5)))*(.78+.44*a);
  float grazing=1.-max(0.,ray.y), sheen=.028+.84*pow(grazing,4.5);
  c=mix(body,mirrored*vec3(.78,.85,.88),sheen);
  // Small waves far out on the wide lakes.
  c+=vec3(.55,.68,.76)*smoothstep(.84,.98,ripple)*.05*open;
  if(season.z<.5){
    float beds=${bedCoverGLSL};
    float drift=noise(p*.083+7.)*.62+noise(p*.31)*.38;
    // Colonies come up by themselves a few metres from the bank, here and there.
    float belt=smoothstep(1.2,3.4,bank)*(1.-smoothstep(9.,17.,bank))*smoothstep(.57,.72,noise(p*.047+31.))*grown.b*1.7;
    float crowd=clamp(max(grown.r*1.18,belt)-.95*(1.-smoothstep(.3,.66,drift))*(1.15-grown.r),0.,.97)*smoothstep(.25,1.5,bank)*(1.-beds);
    crowd*=1.-.45*season.x-.4*season.y;
    if(crowd>.01){
      c=pondLeaves(c,p,bend,crowd,grazing);
    }
    if(beds>0.){
      float strands=noise(p*vec2(3.1,2.3))*.55+noise(p*9.7)*.45;
      vec3 mat_=mix(vec3(.04,.055,.018),vec3(.125,.145,.045),strands);
      mat_=mix(mat_,vec3(.2,.13,.045)*(.5+strands),.72*season.y);
      mat_=mix(mat_,vec3(.17,.14,.07)*(.5+strands),.6*season.x);
      c=mix(c,mat_,beds*(.62+.3*strands));
    }
  }
  else {
    // Dead stems stand through the snow.
    float beds=${bedCoverGLSL};
    straw=beds*smoothstep(.55,.9,noise(p*3.7)*.6+noise(p*11.)*.5);
  }
`

// The mire lake has a water of its own, with a few lilies in its northern tip. Needs c, p, ray, depth and bend.
export const mireLilies = `
  float tip=${planned}.r;
  if(season.z<.5&&tip>.01){
    float crowd=clamp(1.18*tip-.95*(1.-smoothstep(.3,.66,noise(p*.083+7.)*.62+noise(p*.31)*.38))*(1.15-tip),0.,.97)*smoothstep(.25,1.5,depth*88.);
    c=pondLeaves(c,p,bend,crowd*(1.-.45*season.x-.4*season.y),1.-max(0.,ray.y));
  }
`
