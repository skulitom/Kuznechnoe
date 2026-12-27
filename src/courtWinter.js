// Only tiles intersecting the rotated court need its thaw in the ground program.
export function courtOnGround(shader, season, assets) {
  courtWinter(shader, season, assets, undefined, 'rockP.x>1143. && rockP.x<1225. && rockP.z>43. && rockP.z<123. && ')
}

// Roads outside the court still use its coordinates and gravel.
export function courtProjection(shader, season, assets, extra = '') {
  shader.uniforms.courtWeather = season
  shader.uniforms.courtGrit = { value: assets.rocky_gravel }
  const common = 'varying vec2 courtXY;\n'
  shader.vertexShader =
    common +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vec2 rel=position.xz-vec2(1184.7,60.9);
    courtXY=vec2(dot(rel,vec2(.93356,.35843)),dot(rel,vec2(-.35843,.93356)));`,
    )
  shader.fragmentShader =
    common +
    // The gravel also serves Gagarina when the court itself is absent.
    `
    #ifdef TERRAIN_GRIT
      #define courtGrit fragments
    #else
      uniform sampler2D courtGrit;
    #endif
    uniform vec3 courtWeather;
` + extra + shader.fragmentShader
}

// All overlapping ground batches use a single field of compacted snow.
// Project from town metres so a rut crosses the join between road and lawn.
// `within` limits the court once more, for the ground: see groundPlaces.js.
export function courtWinter(shader, season, assets, before = '#include <alphamap_fragment>', within = '') {
  courtProjection(shader, season, assets, courtThaw)
  shader.fragmentShader = shader.fragmentShader.replace(
    before,
    `
      if(courtWeather.z>.01 && ${within}abs(courtXY.x-7.)<32. && abs(courtXY.y-21.)<30.){
        diffuseColor.rgb=mix(diffuseColor.rgb,thaw(courtXY,diffuseColor.rgb),courtWeather.z);
      }
      ${before}`,
  )
}

export const courtThaw = `
    float band(float a, float b, float s, float x) {
      return smoothstep(a-s,a,x)*(1.-smoothstep(b,b+s,x));
    }
    vec3 thaw(vec2 p, vec3 original) {
      // Sand in the ice, marble-sized gravel and larger patches of slush.
      float m=texture2D(courtGrit,p*.0164).g-.264;
      float n=texture2D(courtGrit,p.yx*.0473+vec2(.296,.73)).g-.264;
      float g=texture2D(courtGrit,p*.161).g-.264;
      float f=texture2D(courtGrit,p*.639).g-.264;
      float r=texture2D(courtGrit,p*vec2(.261,.052)).g-.264;
      float lumps=m*.494+n*.291+g*.324+f*.25;
      float grit=clamp(.93+g*.517+n*.262+f*.661,.64,1.16);
      float wear=0.;
      // The drive passes the five posts, arcs round to the right and
      // widens into an irregular scraped patch beneath the parked hatch.
      float x=p.x, y=p.y;
      float bend=x<13.9? abs(y-6.92-.023*x):
        (y<14.3?abs(length(p-vec2(13.90,14.3))-7.08):abs(x-20.98));
      float axle=abs(bend-.746-.18*n);
      float tyres=(1.-smoothstep(.038,.229,axle+.19*g))*(1.-smoothstep(14.8,18.3,y));
      float arc=(1.-smoothstep(.7,2.18,bend))*(1.-smoothstep(16.8,18.1,y));
      float slide=abs(y-16.25+.095*(x-22.8));
      float park=band(20.414,24.21,.94,x)*(1.-smoothstep(1.49,2.69,slide+n));
      float landing=band(25.08,33.,.19,x+.21*f+.22*n)*band(14.28,16.59,.109,y-.204*(x-25.)+n*.32+.35*g);
      float scrape=texture2D(courtGrit,p*vec2(.022,.791)).r-.29;
      float doorPath=abs(x-19.2+.81*(17.9-y));
      wear+=.067*tyres+.059*arc+.134*park+.043*band(13.,21.,2.,y)*(1.-smoothstep(.49,1.26,doorPath));
      wear+=.149*landing+.061*band(-15.,0.,2.,x)*band(-4.,4.,1.,y);
      // Along the brick block traffic runs across the frame of the shop.
      // Wheel marks converge at the junction by the service vehicle.
      float spur=abs(x-18.94-.15*(y-33.));
      float line=abs(y-35.43-.088*(x-10.));
      float chan=abs(x-22.3-.36*(y-34.));
      float drive=band(28.,46.,3.,y);
      float crossTrack=1.-smoothstep(.052,.41,abs(line-.793+.28*n));
      float back=band(31.,40.,3.,y)*(1.-smoothstep(18.,24.,x));
      wear+=drive*(.036+(.023+.033*(1.-smoothstep(.0,.34,abs(spur-.741))))*(1.-smoothstep(1.26,3.84,spur)));
      wear+=back*(.058*(1.-smoothstep(1.07,3.67,line))+.064*crossTrack);
      wear+=drive*(.060*band(36.7,39.6,2.24,y)*(1.-smoothstep(1.13,6.12,abs(x-21.)))+.048*(1.-smoothstep(.53,2.67,chan)));
      float scrub=band(36.12,41.72,2.46,y)*band(15.22,25.07,2.231,x);
      // Compacted snow survives between tracks. Rotate the second noise
      // sample to break up the repeated patch shape on the two approaches.
      float clod=texture2D(courtGrit,mat2(.101,.137,-.137,.101)*p).g-.264;
      float rough=lumps+scrub*(.19*r+.27*m+.11*n)+back*.19*r+drive*(.27*clod+.036);
      rough+=back*.029+drive*(.016-.038*band(22.5,27.2,2.56,p.x));
      rough+=.035*band(27.,34.,2.,p.x)*band(26.,36.,5.,p.y);
      rough-=.032*band(38.7,41.8,2.,p.y)*smoothstep(21.9,25.2,p.x);
      // Parallel scrape marks, compacted footprints and ridges of snow on
      // the outer edge of the walk. The blade runs across the path.
      vec2 shovel=vec2(.704*x-.28*y,.086*y);
      float stroke=texture2D(courtGrit,shovel).r-.365;
      float ridges=sin(x*18.4-5.87*y+.73*stroke+.54*sin(11.*x));
      float crust=.124+rough-wear+landing*(.121*scrape+.184*stroke+.016*ridges);
      crust-=.021*band(13.9,19.2,1.3,y)*band(15.,23.9,1.1,x);
      // The drive behind the terrace has patches of
      // translucent ice. Show aggregate through thin snow on the edge.
      float foreground=band(29.,45.,3.,y)*band(16.,29.,2.,x);
      float verge=band(6.,15.,1.5,y)*band(-17.,17.,3.,x);
      float shelter=band(10.,26.,4.,x)*band(6.,23.,4.,y);
      crust-=.022*verge+.011*shelter;
      crust+=foreground*(.032*f-.056*clod+.011);
      float snow=smoothstep(-.023,.094,crust);
      float ice=smoothstep(-.074,.016,crust);
      vec3 sand=mix(vec3(.172,.153,.134), vec3(.264,.239,.198),.54+n*2.);
      vec3 slush=mix(sand,vec3(.455,.47,.461),ice);
      slush=mix(slush,vec3(.289,.249,.201)*grit,drive*.423);
      slush=mix(slush,vec3(.236,.23,.211)*clamp(.87+.81*scrape+1.2*stroke+.16*ridges,.46,1.53),landing*.727);
      vec3 cover=mix(slush,vec3(.804,.819,.798),snow)*grit;
      // Dark exposed soil around the tree and under parked cars.
      float earth=band(8.,24.,2.,x)*band(5.,18.,4.,y)+foreground;
      cover*=1.-.109*earth*(1.-smoothstep(.01,.141,crust));
      float root=length((p-vec2(26.19,13.414))*vec2(1.,1.14));
      cover=mix(vec3(.078,.066,.048)*grit,cover,smoothstep(.09,.61,root+n+.7*g));
      float gap=length((p-vec2(23.01,16.33))*vec2(1.,.51));
      cover*=1.-.856*(1.-smoothstep(.737,1.48,gap));
      float wheelShade=length((p-vec2(14.492,41.336))*vec2(1.,.5));
      cover*=1.-.69*(1.-smoothstep(.9,1.68,wheelShade));
      float fade=band(-18.,33.,6.,x)*band(-2.,45.,5.,y);
      return mix(original,cover,fade);
    }
    `
