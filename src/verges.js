import * as T from 'three'
import { fireweed } from './plantAtlas.js'
import { breezeGLSL } from './treeDetail.js'
import { grassTrail, partGLSL } from './grassTrail.js'
import { billboards } from './spatialBatches.js'
import { sceneryRandom } from './scenery.js'

// Continue the sequence that set the roadside grass.
export function paintTufts(g, sown) {
  const rand = sceneryRandom(sown)
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512,
      y = 253 - rand() ** 2 * 224 * Math.sin((Math.PI * x) / 512) ** 0.48
    const tip = x + (rand() - 0.4) * 80
    g.strokeStyle = 'hsl(' + (64 + rand() * 29) + ' 35% ' + (20 + rand() * 42) + '%)'
    g.lineWidth = 1 + rand() * 4
    g.beginPath()
    g.moveTo(x, 258)
    g.quadraticCurveTo(x - 2, y, tip, y)
    g.stroke()
    if (i % 12 === 1) {
      g.fillStyle = '#fff2d7'
      g.fillRect(tip, y, 5, 4)
    }
  }
}

// Flowers have their own sequence so insects can find the same heads
// no matter how much grass grew.
function paintVerges(sown) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d')
  paintTufts(g, sown)
  // Branched flower heads need a recognisable silhouette at eye level.
  // The second strip of the atlas holds a separate clump of umbels.
  g.save()
  g.translate(0, 256)
  // Where butterflies and bees find the flowers on these cards.
  const umbels = []
  let seed = 94881
  const prng = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  for (let j = 0; j < 11; j++) {
    const x = 70 + prng() * 362,
      y = 21 + prng() * 99,
      root = 166 + prng() * 170
    umbels.push([x / 256 - 1, (.245 - (y - 8) / 1024) / .24])
    g.strokeStyle = '#65774f'
    g.lineWidth = 2.13
    g.beginPath()
    g.moveTo(root, 256)
    g.quadraticCurveTo(x - 13, 138, x, y + 27)
    g.stroke()
    for (let i = 0; i < 9; i++) {
      const u = x + Math.cos(i * 2.4) * Math.sqrt(i) * 7,
        v = y + Math.sin(i * 2.4) * 9
      g.strokeStyle = '#a1a66e'
      g.lineWidth = 1.17
      g.beginPath()
      g.moveTo(x, y + 27)
      g.lineTo(u, v)
      g.stroke()
      for (let k = 0; k < 8; k++) {
        g.fillStyle = k % 2 ? '#fffce6' : '#e7e7c7'
        g.beginPath()
        g.arc(u + prng() * 10 - 5, v + prng() * 7 - 5, 1.5 + prng() * 2.69, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  g.restore()
  g.save()
  g.translate(0, 512)
  const spires = fireweed(g, prng).map(([x, y]) => [x / 256 - 1, (.496 - y / 1024) / .492])
  g.restore()
  return { texture: new T.CanvasTexture(c), umbels, spires }
}

// Low roadside growth is only drawn at walking and low flight heights.
// Draw the grass and flowers as small cards in the tiles from cutGrass.
export function verges(scene, sown, season, plants, overcast, breeze, tiles) {
  const { texture, umbels, spires } = paintVerges(sown)
  plants.flowerHeads = { umbels, spires }
  const card = new T.InstancedBufferGeometry()
  card.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  card.setIndex([0, 1, 2, 0, 2, 3])
  const mat = new T.ShaderMaterial({
    uniforms: { tuft: { value: texture }, season, overcast, breeze, ...grassTrail(scene).uniforms },
    vertexShader: `
      ${breezeGLSL}
      ${partGLSL}
      attribute vec4 base;varying vec2 v;varying float brightness;
      uniform vec3 season;
      void main(){
        float d=length(cameraPosition-base.xyz);
        if(d>140.){gl_Position=vec4(2.,2.,2.,1.);return;}
        // Let tall summer growth flower in drifts. Keep the same anchors
        // as the cleared verges and fall back to grass in spring. Half of the fireweed still
        // stands early in October, dry and with open pods.
        float drift=sin(base.x*.47+base.z*.32)+cos(base.z*.81-base.x*.23);
        bool flower=base.w<0.;
        bool spire=abs(base.w)>.45 && season.x+season.z<.5 && drift>(flower?mix(.12,.7,season.y):1.52);
        // Autumn keeps the fireweed spires but hides every other flower.
        if(flower && !spire && season.y>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float h=abs(base.w)*(1.-smoothstep(75.,140.,d))*(spire?1.42-.21*season.y:1.);
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        float blade=6.28*fract(base.z*13.87+base.x*1.345);
        vec3 axis=vec3(sin(blade),0.,cos(blade));
        axis*=dot(axis,right)<0.?-1.:1.;
        float nearby=1.-smoothstep(6.,19.,d);
        right=mix(right,axis,.8*nearby);
        float reach=spire?.4:flower?.56:mix(1.02,.64,nearby);
        vec3 p=base.xyz+right*position.x*h*reach+vec3(0.,(position.y-.18)*h,0.);
        vec3 way=parted(base.xz,h,d);
        p.xz+=position.y*(vec2(.13,.055)*h*gust(base.xz)+way.xy);
        p.y-=position.y*h*(1.-way.z);
        float flip=spire && fract(blade*1.37)<.5?-1.:1.;
        v=vec2(position.x*.5*flip+.5,spire?.004+.492*position.y:.505+.24*position.y+(flower?0.:.25));
        brightness=.4+.64*fract(base.x*5.)+.56*position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tuft;uniform vec3 season;uniform float overcast;varying vec2 v;varying float brightness;
      void main(){
        vec4 t=texture2D(tuft,v);
        float side=smoothstep(.0,.18,min(v.x,1.-v.x));
        float blade=fract(sin(floor(v.x*317.))*1357.43);
        float fringe=mix(.28+.34*blade,1.,side);
        bool spire=v.y<.5;
        if(t.a*fringe<(spire?.31:.42)||season.z>.5||(!spire && fract(4.*v.y)<.095*blade))discard;
        vec3 rgb=t.rgb*t.rgb*brightness*vec3(.55,.74,.45)*mix(vec3(1.),vec3(.66,.61,.74),overcast);
        if(v.y<.75)rgb=t.rgb*t.rgb*mix(vec3(.91),vec3(.58,.64,.7),overcast)*(spire?min(1.,brightness):1.);
        else rgb=mix(vec3(.08,.106,.032),rgb,.62+.29*fract(v.y*4.));
        rgb*=mix(vec3(1.),spire?vec3(0.):vec3(1.22,.94,.72),season.y);
        if(spire)rgb+=season.y*vec3(1.09,.79,.5)*dot(t.rgb*t.rgb,vec3(.3,.6,.1))*min(1.,brightness)*mix(1.,.63,overcast);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  })
  // Keep the shader's 140 m cutoff, but avoid submitting all of the
  // distant road edges and flowers just to reject them on the GPU.
  const patches = tiles.map(({ base, box, high }) => {
    const geo = new T.InstancedBufferGeometry()
    geo.setIndex(card.index)
    geo.setAttribute('position', card.attributes.position)
    geo.setAttribute('base', new T.InstancedBufferAttribute(base, 4))
    return billboards(geo, mat, new T.Box3(new T.Vector3().fromArray(box), new T.Vector3().fromArray(box, 3)), high)
  })
  scene.add(...patches)
  return vergeVisibility(patches, tiles, season)
}

// The enclosing sphere can reach around a whole street corner. Only
// draw a tile if at least one root could be within the shader's 140 m.
// Leave the two metres between checks and a little for float rounding.
// A lake reflection has the same horizontal camera position.
export function vergeVisibility(patches, tiles, season) {
  const looked = new T.Vector3(Infinity)
  let grows
  return camera => {
    const green = season.value.z < .5
    if (green === grows && looked.distanceToSquared(camera.position) < 4) return
    grows = green
    looked.copy(camera.position)
    const { x, z } = looked
    for (let i = 0; i < patches.length; i++) {
      const patch = patches[i]
      if (!green || patch.geometry.boundingSphere.distanceToPoint(looked) > 142) {
        patch.visible = false
        continue
      }
      const { box } = tiles[i]
      const dx = Math.max(0, box[0] - x, x - box[3])
      const dz = Math.max(0, box[2] - z, z - box[5])
      patch.visible = dx * dx + dz * dz <= 142.01 ** 2
    }
  }
}
