import * as T from 'three'

// Hair, fur and cloth of everything that moves its limbs: animals and people. The grain stays with
// the skin. White hide of a cow takes on patches, and an elk among far trees can fade out.
// All of them share one program, which takes a third of a second to make.
// `grain` is [hairs in a metre, how much they show].
export function fineGrain(grain) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const uniforms = { hair: { value: new T.Vector2(...grain) }, seen: { value: 1 }, dark: { value: new T.Color() }, light: { value: new T.Color() }, patches: { value: 0 } }
  material.userData.unpainted = true
  material.userData.look = uniforms
  material.customProgramCacheKey = () => 'animal'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 vRest;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest=position;')
    shader.fragmentShader = `varying vec3 vRest; uniform vec2 hair; uniform float seen,patches; uniform vec3 dark,light;
      float dots(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float cloud(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(dots(i),dots(i+vec3(1,0,0)),f.x),mix(dots(i+vec3(0,1,0)),dots(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(dots(i+vec3(0,0,1)),dots(i+vec3(1,0,1)),f.x),mix(dots(i+vec3(0,1,1)),dots(i+vec3(1,1,1)),f.x),f.y),f.z);}
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        if(seen<1.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=seen)discard;
        if(patches>0.){
          float hide=smoothstep(.93,.99,min(vColor.r,min(vColor.g,vColor.b)));
          vec3 q=vRest*vec3(1.6,1.5,1.25)+patches*7.31+vec3(sign(vRest.x)*3.7*step(.05,abs(vRest.x)),0.,0.);
          float spot=cloud(q)*.72+cloud(q*2.7)*.21+cloud(q*9.)*.07;
          // White feet, a white belly and a blaze down the face.
          spot-=.5*smoothstep(.52,.2,vRest.y)*step(vRest.z,1.)+.22*smoothstep(.8,.55,vRest.y)+.4*smoothstep(.055,.02,abs(vRest.x))*smoothstep(1.12,1.2,vRest.z);
          spot+=.22*smoothstep(1.,1.15,vRest.z);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(light,dark,smoothstep(.455,.475,spot)),hide);
        }
        // Finer than a pixel, the hairs are left out.
        float fine=hair.x*max(fwidth(vRest.y),max(fwidth(vRest.x),fwidth(vRest.z)));
        float strand=cloud(vRest*hair.x*vec3(1.,.8,.28))*.6+cloud(vRest*hair.x*vec3(.37,.3,.1))*.4;
        diffuseColor.rgb*=1.+hair.y*(strand-.5)*2.*(1.-smoothstep(.5,1.6,fine));`)
  }
  return material
}
