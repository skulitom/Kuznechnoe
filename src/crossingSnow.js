// Both seasons follow the same worn lines over the raised track bed.
export const crossingWear = `
      // The crossing is worn into the ballast at the trail's actual
      // oblique angle. Avoid a separate ribbon poking through the bank.
      vec2 a=town.x<284.1?vec2(278.8,-105.2):town.x<290.9?vec2(284.1,-112.7):vec2(290.9,-120.8);
      vec2 b=town.x<284.1?vec2(284.1,-112.7):town.x<290.9?vec2(290.9,-120.8):vec2(298.6,-124.6);
      vec2 line=b-a;
      float dist=length(town-a-clamp(dot(town-a,line)/dot(line,line),0.,1.)*line);
      // The path fans out at the foot of the bank. Two worn entries
      // meet the higher track, with sprouting ballast between.
      vec2 spur=town-vec2(286.26,-111.46);
      vec2 ramp=vec2(4.88,-3.63);
      float turn=length(spur-clamp(dot(spur,ramp)/dot(ramp,ramp),-.21,1.)*ramp);
      vec2 wornDir=vec2(4.57,-.77);
      float worn=length(spur-clamp(dot(spur,wornDir)/dot(wornDir,wornDir),0.,1.)*wornDir);
      // A broad diagonal and lighter scuffs at the foot of the bank.
      dist=min(dist,min(turn*.78,worn*1.72+.59));
      float trackside=abs(town.x-280.9-.093*(town.y+112.)-.002*pow(abs(town.y+112.),2.));
`

// UVs in metres. Across the track or deck, then along its centre line.
// Thin snow fills the board seams and sleeper gaps, leaving rails exposed.
export function crossingSnow(batch, scene, assets, season, deck) {
  const mesh = batch.finish(scene, assets.gravel_road)
  mesh.material.customProgramCacheKey = () => 'crossing-snow-' + deck
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.weather = season
    shader.vertexShader =
      'uniform vec3 weather; varying vec2 town;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
       town=position.xz;\n       if(weather.z<.5)gl_Position=vec4(2.,2.,2.,1.);`,
      )
    shader.fragmentShader =
      'varying vec2 town;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 p=vMapUv;
      float grain=texture2D(map,p*1.73).r;
      float gritNoise=texture2D(map,p*.55).b;
      float drift=texture2D(map,p.yx*.29).r;
      // Remap the gravel texture's measured channel ranges. Texture
      // filtering keeps these small variations stable in the distance.
      float chips=clamp((grain-.475)*9.+.5,0.,1.);
      float dirt=clamp((gritNoise-.249)*14.+.5,0.,1.);
      float banks=clamp((drift-.475)*12.+.5,0.,1.);
      vec3 snow=vec3(.829,.874,.925)*(.71+chips*.21+banks*.23);
      ${
        deck
          ? `
        float centre=abs(p.x+.038*sin(p.y*2.2));
        float worn=1.-smoothstep(.31,.637,centre+.33*(drift-.42));
        vec2 stepUV=vec2(p.x+.123*(mod(floor(p.y/.613),2.)*2.-1.),mod(p.y,.613)-.311);
        float mark=1.-smoothstep(.43,1.27,length(stepUV*vec2(13.,6.))+grain*.88);
        float grit=1.-smoothstep(.16,.56,chips*.47+dirt*.53);
        snow*=1.-worn*(.1+.43*grit+.146*mark);
        if(centre>.688+.16*drift)discard;
      `
          : `
        float rail=1.-smoothstep(.018,.264,abs(abs(p.x)-.76));
        float rut=1.-smoothstep(.22,.57,chips*.33+banks*.33+dirt*.34);
        float slope=smoothstep(1.05,2.56,abs(p.x));
        float crust=smoothstep(.23,.73,rut+.38*(banks-.51));
        snow*=1.-rail*(.34+.3*rut)-.16*rut-.45*crust*slope;
        ${crossingWear}
        float prints=1.-smoothstep(.12,.82,min(dist,trackside*1.44)+.42*(banks-.43)+.34*(chips-.52));
        // Cold blue-grey compressed snow and scuffed grit at the ramp.
        float scuff=smoothstep(.43,.87,rut+.23*(chips-.44));
        snow=mix(snow,vec3(.52,.58,.66)*(.94+.24*chips-.47*scuff),prints*.81);
        if(slope*crust>.76-.23*prints)discard;
      `
      }
      diffuseColor.rgb=snow;
      `,
      )
  }
}
