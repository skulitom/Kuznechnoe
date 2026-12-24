// What covers the granite knolls. Photographs from the domes round the village show clean stone
// only on a tenth to a third of them. Grey and whitish crusts sit on that, low rust-brown or golden
// moss creeps out of the seams, pale reindeer lichen grows in round cushions, and wherever a
// little soil has gathered there are needles and heather. All of it follows how deep that soil
// lies. The shader and the page work the depth out in the same way, so the plants of
// knollPlants.js root where the ground shows soil.
const { floor, fround: f } = Math

const part = v => f(v - floor(v)), small = f(.1031), shift = f(33.33)
// The hash of stoneSurface.js, in the short numbers of a graphics card. It agrees with the
// shader to a hundredth for whole numbers up to several thousand.
function hash(x, y) {
  let a = part(f(x * small)), b = part(f(y * small)), c = a
  const d = f(a * f(b + shift) + b * f(c + shift) + c * f(a + shift))
  a = f(a + d)
  b = f(b + d)
  c = f(c + d)
  return part(f(f(a + b) * c))
}
function noise(x, y) {
  const i = floor(x), j = floor(y), u = x - i, v = y - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v)
  return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q
}

// Hollows of three sizes, 6, 2 and 1 m apart, the largest of them drawn out along the joints of
// the rock. Each has its weight, a direction, its length and width and a shift. Together they lie
// between 0 and 1, half of them under .5.
const hollows = [[.46, .8, .6, 6.1, 3.4, 0, 0], [.33, 1, 0, 1.9, 1.9, 17, 0], [.21, 1, 0, .83, .83, 0, 5]]
export const soilDepth = (x, z) => hollows.reduce((sum, [weight, a, b, long, wide, u, v]) => sum + weight * noise((a * x + b * z) / long + u, (a * z - b * x) / wide + v), 0)
// The depth that a share of the ground does not reach.
export const depthOf = share => .5 + .63 * (share ** .14 - (1 - share) ** .14)
const depthGLSL = share => `(.5+.63*(pow(${share},.14)-pow(1.-${share},.14)))`

// Two sets of joints cross the granite, 4 and 6 m apart, open here and closed there.
const joints = [[.87, .49, 4.3, 0], [-.4, .92, 6.1, 50]]
// How far the nearest open joint is, in metres.
export const jointAt = (x, z) => Math.min(...joints.map(([a, b, apart, k]) => {
  const at = (a * x + b * z) / apart + .16 * noise(x / 5.7 + k, z / 5.7)
  return apart * Math.abs(at - floor(at) - .5) + (noise(x / 3.1 + k, z / 3.1 + 41) < .47 ? 9 : 0)
}))

// How much of the ground is clean stone, and how much of it stone and moss together. The rest is
// soil. `open` is the bareness of the rock on the map, `grade` its slope. In some places the moss
// lies in broad sheets, in others the soil goes right up to the stone, and `sheet` tells which.
export const sheetAt = (x, z) => noise(x / 4.3 + 11, z / 4.3 + 83)
export function knollShares(open, grade, sheet) {
  const hold = Math.min(1, Math.max(0, (grade - .05) / .3)), stone = Math.min(.9, (.34 * open + .55 * hold * Math.min(1, 2 * open)) * (.5 + sheet))
  return [stone, stone + (1 - stone) * .62 * open * (1.45 - .9 * sheet)]
}
// How closely the cushions of lichen stand, from none to all of them.
export const lichenAt = (x, z) => 1.5 * noise(x / 2.3 + 23, z / 2.3) + .8 * noise(x / .9, z / .9 + 61) - .72

// Crusts of lichen on any natural rock. A place on it comes in as `p`, in metres times 3 or so.
export const rockCrusts = `
  float speck(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  // Crusts of lichen that grow over each other like coins: how far it is to the rim of the
  // topmost one, how large that is, and its number. Numbers under least are bare stone.
  vec3 crusts(vec2 p,float least){
    vec2 i=floor(p-.5);
    vec3 top=vec3(0.,1.,least);
    for(int k=0;k<4;k++){
      vec2 c=i+vec2(k&1,k>>1);
      float a=speck(c+13.),b=speck(c+91.),n=fract(3.7*a+5.1*b),r=.17+.45*fract(7.3*a+b)*fract(5.7*b+a);
      float h=r-length(p-c-.5-.5*(vec2(a,b)-.5));
      if(h>-.05&&n>top.z)top=vec3(h,r,n);
    }
    return top;
  }
  // Whitish and blue-grey crusts, brown and black ones, pale rings with an old grey middle, and
  // among the small ones a few in the yellow-green of map lichen.
  vec3 crusted(vec3 c,vec2 p,float rough,float amount,bool little){
    vec3 one=crusts(p,.36);
    if(one.z<=.36)return c;
    float in01=smoothstep(-.045,.05,one.x+.55*rough),n=one.z;
    vec3 tint=n<.52?vec3(.4,.425,.44):n<.68?vec3(.2,.245,.29):n<.78?vec3(.15,.105,.075):n<.85?vec3(.045,.043,.042):n<.965||!little?vec3(.47,.5,.39):vec3(.36,.38,.19);
    float ring=n>.85&&(n<.965||!little)?1.-.75*smoothstep(.06,.2,one.x+.4*rough):1.;
    return mix(c,tint*(.72+1.3*(rough+.22)),amount*in01*ring*(n<.68?.55:n<.85?.62:.8));
  }
`

export const knollGround = rockCrusts + `
  float soilDepth(vec2 p,float px,out float lost){
    float depth=0.,seen;
    lost=0.;
    ${hollows.map(([weight, a, b, long, wide, u, v]) => `seen=1.-smoothstep(${(.3 * wide).toFixed(2)},${(1.1 * wide).toFixed(2)},px);
    depth+=${weight}*(seen>0.?mix(.5,noise(vec2(dot(p,vec2(${a},${b}))/${long}+${u}.,dot(p,vec2(${-b},${a}))/${wide}+${v}.)),seen):.5); lost+=${weight}*(1.-seen);`).join('\n    ')}
    return depth;
  }
  float jointAt(vec2 p){
    float near=9.,at;
    ${joints.map(([a, b, apart, k]) => `at=dot(p,vec2(${a},${b}))/${apart.toFixed(1)}+.16*noise(p/5.7+vec2(${k}.,0.));
    if(noise(p/3.1+vec2(${k}.,41.))>.47)near=min(near,${apart.toFixed(1)}*abs(fract(at)-.5));`).join('\n    ')}
    return near;
  }
  // Round cushions about one unit apart: how high they are here, and a number for each.
  vec2 cushions(vec2 p){
    vec2 i=floor(p-.5),best=vec2(0.,1.);
    for(int k=0;k<4;k++){
      vec2 c=i+vec2(k&1,k>>1);
      float a=hash(c),b=hash(c+57.),r=.42+.3*fract(7.3*a+b);
      vec2 d=p-c-.5-.56*(vec2(a,b)-.5);
      float h=1.-dot(d,d)/(r*r);
      if(h>best.x)best=vec2(h,fract(3.7*a+5.1*b));
    }
    return best;
  }
  // The colour of a knoll, and in the last number how much of it is stone, moss or lichen, where
  // no forest floor lies. The height of the cushions in metres comes back in rise.
  vec4 knollFloor(vec3 stone,vec3 p,vec3 n,float open,float canopy,float grain,float chips,float dist,float px,vec3 season,out float rise){
    rise=0.;
    // The pictures of crusts and gravel break up every edge.
    vec3 film=texture2D(crust,p.xz*.17).rgb;
    float grade=1.-n.y,rag=film.g-.22,nap=texture2D(crust,mat2(.8,.6,-.6,.8)*p.xz*.71).g-.22,pile=texture2D(crust,p.zx*2.9).g;
    float lost,depth=soilDepth(p.xz,px,lost)+.2*rag+.17*nap+.05*(chips-.27);
    float hold=smoothstep(.05,.35,grade),sheet=noise(p.xz/4.3+vec2(11.,83.));
    float bare=min(.9,(.34*open+.55*hold*min(1.,2.*open))*(.5+sheet)),mossy=min(.97,bare+(1.-bare)*.62*open*(1.45-.9*sheet));
    float edge=.012+.3*lost,near=1.-smoothstep(30.,70.,dist);
    float seam=dist<70.?jointAt(p.xz)-.05*rag:9.;
    float cleft=(1.-smoothstep(.012,.04,seam))*near,lip=1.-smoothstep(.04,.2,seam+.6*nap+.3*(noise(p.xz*.8)-.5));
    float moss=max(smoothstep(-edge,edge,depth-${depthGLSL('bare')}),.95*lip*near);
    float bed=smoothstep(-edge,edge,depth-${depthGLSL('mossy')});
    float broad=noise(p.xz*.21+9.),seen=1.-smoothstep(.1,.34,px),spots=seen>0.?mix(.5,noise(p.xz*3.1+p.y*2.),seen):.5;
    // What is a hand wide shows only from near by.
    float close=1.-smoothstep(.05,.17,px);
    // Crusts cover four fifths of the stone: a grey film, and patches on top of it.
    vec3 c=stone*mix(vec3(1.),mix(vec3(.78,.86,.99),vec3(1.16,1.18,1.18),smoothstep(-.07,.15,rag+.3*(spots-.5))),.8);
    if(close>0.&&moss<.99){
      // On a wall they follow the wall.
      vec3 a=abs(n);
      vec2 q=a.y>.62?p.xz:a.x>a.z?p.zy:p.xy;
      q+=.16*(texture2D(crust,q*1.3).rg-.22);
      c=crusted(c,q*3.3,nap,close,false);
      c=crusted(c,mat2(.8,.6,-.6,.8)*q*7.9+31.,.7*nap,close*(1.-smoothstep(.02,.07,px)),true);
    }
    c*=1.-.6*cleft;
    // Moss: rust-brown out on the open dome, golden along the joints and where it is damper.
    float golden=smoothstep(.36,.62,broad+.45*(spots-.5)+.35*lip+.25*canopy),fluff=mix(.24,pile,close);
    vec3 green=mix(mix(vec3(.085,.05,.032),vec3(.25,.165,.105),fluff*1.9),mix(vec3(.07,.07,.016),vec3(.29,.27,.075),fluff*1.9),golden);
    c=mix(c,green*mix(vec3(1.),vec3(.9,1.12,.85),season.x)*(.82+.8*(nap+.22)),moss*(1.-.55*cleft)*(.86+.14*golden));
    // Reindeer lichen in cushions of a hand's width that join to drifts, and pillows of haircap.
    float thick=(1.5*noise(p.xz/2.3+vec2(23.,0.))+.8*mix(.5,noise(p.xz/.9+vec2(0.,61.)),seen)-.72)*open*moss*(1.-hold)*(1.-.75*bed);
    vec2 head=vec2(.55,.5),low=head,warp=.09*(texture2D(crust,p.xz*2.3).gb-.22);
    if(close>0.&&thick>0.){head=cushions(p.xz*5.3+4.*warp);low=cushions(mat2(.8,.6,-.6,.8)*p.xz*9.7+3.+6.*warp);}
    float one=smoothstep(0.,.1,thick-head.y)*smoothstep(0.,.13,head.x),two=smoothstep(0.,.1,thick-low.y)*smoothstep(0.,.13,low.x);
    float dome=max(one*head.x,.55*two*low.x),lichen=mix(smoothstep(.1,.95,thick),max(one,two),close);
    vec3 foam=mix(vec3(.4,.41,.3),vec3(.53,.5,.38),spots)*mix(.86,(.34+.66*smoothstep(0.,.7,dome))*(.62+1.5*pile),close);
    c=mix(c,foam,.95*lichen);
    float hair=smoothstep(.61,.7,noise(p.xz*.63+77.)+.5*nap)*moss*(1.-hold)*min(1.,1.6*open);
    if(hair>0.){
      vec2 pillow=close>0.?cushions(p.zx*1.9+9.+2.*warp):vec2(.6);
      c=mix(c,mix(vec3(.04,.052,.016),vec3(.2,.235,.08),smoothstep(.0,.42,pile+.12*pillow.x))*mix(vec3(1.),vec3(1.35,1.,.8),step(.62,pillow.y))*(.7+.45*mix(.6,pillow.x,close)),hair*.94*(1.-lichen));
      dome=max(dome*lichen,.9*pillow.x*hair);
    }
    // Neither soil nor snow shows what it covers.
    rise=close*dome*.04*(1.-bed)*(1.-season.z);
    // Needles gather in the seams and under the trees.
    float litter=smoothstep(.5,.62,mix(.5,noise(p.xz*1.1+3.),seen)*.6+.42*spots+.3*nap);
    c=mix(c,vec3(.22,.13,.07)*(.4+2.*grain),(.3+.45*canopy)*litter*(1.-.8*lichen));
    c=mix(c,vec3(.13,.09,.055)*(.5+1.7*grain),bed);
    return vec4(c,1.-bed);
  }
`

// Lets light fall on the cushions. knollRise is their height in metres at this pixel.
export const knollLight = `
  {
    float across=dFdx(knollRise),up=dFdy(knollRise);
    if(across!=0.||up!=0.){
      vec3 along=dFdx(-vViewPosition),down=dFdy(-vViewPosition),a=cross(down,normal),b=cross(normal,along);
      float det=dot(along,a);
      vec3 tilt=(across*a+up*b)/(abs(det)<1e-9?1e-9:det);
      // Where a cushion begins the height leaps, and nothing may turn black there.
      normal=normalize(normal-tilt*min(1.,.8/max(1e-6,length(tilt))));
    }
  }
`
