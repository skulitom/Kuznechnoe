import * as T from 'three'
import { breezeGLSL } from './treeDetail.js'

// Thread sedge has leaves as thin as string, far too many to draw one by one. Three of them share a ribbon
// that opens like a fan from its foot, and the fragment shader cuts the gaps between them. The same fans
// make the tussocks of cotton grass in the mires, where they fall to every side.
export function fanShape(small) {
  let seed = 3187
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position = [], side = [], look = [], near = [], distant = [], steps = small ? 3 : 4
  for (let k = 0; k < (small ? 8 : 12); k++) {
    const a = 2.4 * k + random(), r = Math.sqrt(random()), way = a + 1.4 * (random() - .5), tone = random(), high = .68 + .32 * random(), first = position.length / 3
    for (let i = 0; i <= steps; i++) for (const s of [-1, 1]) {
      position.push(r * Math.cos(a), i / steps, r * Math.sin(a))
      side.push(-Math.sin(way), Math.cos(way))
      look.push(tone, high, s)
    }
    for (let i = first; i < first + 2 * steps; i += 2) near.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    const last = first + 2 * steps
    distant.push(first, first + 1, last, last, first + 1, last + 1)
  }
  return { position, side, look, near, distant }
}

export function fanMaterial(season, overcast, breeze, far) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze },
    vertexShader: `
      ${breezeGLSL}
      attribute vec4 root;
      attribute vec2 kind,side;
      attribute vec3 look;
      uniform vec3 season;
      varying vec4 blade;
      varying vec3 green,straw,part;
      varying float open;
      void main(){
        float range=distance(root.xyz,cameraPosition), own=kind.y, tussock=step(5.25,kind.x), t=position.y, tone=look.x;
        // Fewer tufts farther out, with broader leaves, until the colour of the ground takes over.
        float share=1.-.55*smoothstep(26.,80.,range);
        float grown=(1.-smoothstep(share-.06,share+.06,own))*(1.-smoothstep(${far - 22}.,${far}.,range));
        if(grown<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float turn=own*49., c=cos(turn), s=sin(turn), high=look.y;
        mat2 axis=mat2(c,-s,s,c);
        float tall=root.w*high*(.82+.36*fract(own*3.))*grown*(1.-.4*season.x-.3*season.z);
        vec2 across=axis*side, along=vec2(across.y,-across.x);
        // Leaves of thread sedge all hang over to one side, which changes slowly along the bank.
        float combed=.9*sin(root.x*.021+1.3)+.8*cos(root.z*.027);
        vec2 lean=along*mix(.12+.34*fract(tone*7.),.5+.45*fract(tone*7.),tussock)+(1.-tussock)*(.3+.3*fract(tone*13.))*vec2(cos(combed),sin(combed));
        lean+=vec2(.12,.055)*gust(root.xz)*(1.-.8*season.z)+season.z*.3*sin(own*vec2(31.,57.));
        float hangs=min(.62,dot(lean,lean)*.62);
        vec3 p=root.xyz;
        p.xz+=axis*position.xz*mix(.3,.11,tussock)*(.5+.5*root.w)+lean*t*t*tall;
        p.y+=(t-hangs*t*t*t)*tall;
        float wide=(.0021+.0011*fract(tone*3.))*(1.+.16*range);
        open=wide+.1*t*(.5+.9*fract(tone*5.))*tall;
        p.xz+=across*look.z*open;
        blade=vec4(look.z*open,t,wide,range);
        part=vec3(tone,own,tussock);
        green=mix(vec3(.062,.142,.036),vec3(.235,.335,.092),.6*tone+.4*own);
        green=mix(green,mix(vec3(.1,.19,.035),vec3(.29,.43,.075),tone),tussock);
        green=mix(green,green*vec3(1.05,1.2,.8),season.x);
        green=mix(green,mix(vec3(.23,.17,.055),vec3(.4,.3,.11),tone),season.y*(.45+.4*fract(own*5.)));
        straw=mix(vec3(.24,.18,.085),vec3(.47,.37,.165),tone);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec4 blade;
      varying vec3 green,straw,part;
      varying float open;
      uniform vec3 season;
      uniform float overcast;
      void main(){
        float t=blade.y, k=abs(blade.x)<.4*open?0.:sign(blade.x), own=fract(part.x*7.3+part.y*3.7+k*.39);
        float ends=1.-.34*own*(1.-abs(k)*.3), wide=blade.z, off=abs(blade.x-k*(open-wide));
        // Some stems carry a brown spike, and the wool of cotton grass is out at the end of spring.
        bool stem=k==0.&&fract(own*9.)<.42&&blade.w<14., spike=stem&&part.z<.5&&part.y<.4&&season.x+season.z<.5&&abs(t-.88*ends)<.021;
        bool wool=stem&&part.z>.5&&fract(own*17.)<.1+.9*season.x&&season.y+season.z<.5&&t>.86&&t<.98;
        if(wool) wide*=7.;
        else if(spike) wide*=2.;
        else wide*=1.-pow(min(1.,t/ends),5.);
        if(open>1.6*blade.z&&(off>wide||(t>ends&&!wool)))discard;
        // Last year's leaves stand between the green ones, in the middle of a tussock most of all.
        float old=step(fract(own*5.+part.y),mix(.3,.42,part.z)+.4*season.x+.6*season.z);
        vec3 c=mix(green,straw,old)*(.3+1.*t);
        if(spike)c=vec3(.12,.055,.032);
        if(wool)c=vec3(.78,.77,.72);
        c=mix(c,vec3(.7,.76,.84),season.z*.5*smoothstep(.5,1.,t)*step(.5,own));
        gl_FragColor=vec4(c*mix(vec3(1.),vec3(.78,.87,.9),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
}
