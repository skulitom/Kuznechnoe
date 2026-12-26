import { winterSand } from './lakeWinter.js'
import { shoreSurface } from './shoreAccess.js'
import { eastSurface, parishSoil } from './stoneSurface.js'
import { yardWood } from './stationRoads.js'
import { troddenSand } from './lakeBed.js'
import { bankSurface, forkMargin } from './gagarinaFork.js'

// Replace the aerial colours where the geology, bog and bank maps have finer detail.
// The grass and forest floor that follow need knolls, rocky and the remaining soil.
export const rockAndShore = `
      vec3 exposure=texture2D(geology,(vMapUv*1400.+.5)/1401.).rgb;
      vec2 wide=fwidth(m);
      float footprint=max(wide.x,wide.y), knolls=0., rocky=0.;
      if(max(exposure.r,exposure.g)>.003){
        vec3 n=normalize(rockN);
        float grade=1.-n.y;
        float pit=smoothstep(.021,.64,exposure.g);
        float chips=texture2D(fragments,m*.34).g;
        float grain=texture2D(fragments,m*1.74).g;
        float vein=texture2D(fragments,mat2(.046,.016,-.016,.046)*m).g;
        float wash=sandTone(m*.022).g;
        float streak=sandTone(mat2(.043,.02,-.009,.017)*m).r;
        float bare=smoothstep(.06,.87,exposure.r+(vein-.27)*1.67+(chips-.27)*.87);
        vec3 rock=granite(rockP,n,pit,season.z,vViewPosition.z);
        if(pit<.95){
          float tuft=texture2D(crust,m*.17).g;
          // The same colours as the cliffs, from the samples at hand. A call to the full
          // weathering here adds seconds to the first load.
          float zone=2.6*(texture2D(crust,rockP.xz*.011+rockP.y*.004).g-.35)+.7*(tuft-.35)+.81;
          vec3 worn=rock*mix(vec3(1.09,.92,.85),mix(vec3(1.01,.98,.95),vec3(.76,.78,.8),smoothstep(.5,.82,zone)),smoothstep(.1,.45,zone));
          // Crusts, moss and lichen grow on it. Where soil lies in the hollows the floor of the forest goes on.
          vec4 knoll=knollFloor(worn,rockP,n,exposure.r,stand.x,grain,chips,vViewPosition.z,footprint,season,knollRise);
          knoll.rgb=mix(knoll.rgb,vec3(.73,.79,.86)*(.76+.8*grain),.97*season.z*smoothstep(.34,.76,n.y+.5*(grain-.27)+.45*(tuft-.33)));
          rock=mix(rock,knoll.rgb,1.-pit);
          knolls=(1.-pit)*smoothstep(.01,.08,exposure.r+.06*(chips-.27));
          rocky=knolls*knoll.a;
          bare=mix(knolls,bare,pit);
          // The map shows most of it as rock, but only the stone is.
          weights.z*=1.-knolls;
        }
        // Sifted fines settle on the flat haul surfaces. The steeper cuts
        // show broken grey stone mixed with exposed granite.
        float fine=smoothstep(.28,.72,streak+wash*.28-.15+vein-.27);
        vec3 dust=mix(vec3(.19,.168,.156),vec3(.467,.407,.368),fine);
        dust*=clamp(.83+grain*.62,.48,1.5)*(.68+.5*wash);
        float fresh=smoothstep(.064,.84,exposure.b+grade+(vein-.27)*1.87);
        vec3 rubble=vec3(.231,.226,.232)*clamp(.79+.9*(chips-.27),.23,1.66)
          *clamp(.84+.6*grain,.29,1.62)*(.6+1.42*vein);
        vec3 fill=mix(dust,rubble,fresh);
        fill=mix(fill,vec3(.73,.79,.84)*(.73+.87*grain),season.z*(1.-.43*fresh)*.93);
        float steep=smoothstep(.13,.35,grade+(chips-.27)*.44), flat_=pit*(1.-steep);
        vec3 cut=mix(fill,rock,steep);
        stony=mix(stony,mix(.42,.8,fresh),flat_);
        sandy=mix(sandy,.35*(1.-fresh),flat_);
        // The quarry mask also replaces the old satellite hue on pit floors.
        diffuseColor.rgb=mix(diffuseColor.rgb,rock,bare);
        vec3 satellite=texture2D(map,vMapUv).rgb;
        float localTone=clamp(dot(satellite,vec3(.82,1.14,.59)),.5,1.44);
        cut*=mix(1.,localTone,.57);
        cut=mix(cut,mix(vec3(dot(satellite,vec3(.27,.52,.21))),satellite,.46),(.32-.23*fresh)*(1.-close)*(1.-season.z));
        if(rockP.x>0. && rockP.x<1536. && rockP.z< -1024. && rockP.z> -2560.){
          float road=texture2D(haul,vec2(rockP.x,-rockP.z-1024.)/1536.).r*15.9375;
          float side=road+1.7*(vein-.27)+.96*(chips-.27)+.4*(grain-.28);
          float roll=1.-smoothstep(.24,.72,abs(abs(side-3.05)-1.63));
          float swept=1.-smoothstep(3.73,8.72,side);
          float lane=(1.-smoothstep(4.72,6.34,side))*roll;
          vec3 fines=mix(vec3(.37,.317,.271),vec3(.573,.509,.45),.36+.59*lane);
          fines*=clamp(.72+chips*.3+grain*.28+vein*.33,.54,1.52);
          float driven=swept*(.77+.21*lane)*(1.-smoothstep(.025,.108,grade));
          cut=mix(cut,fines,driven*(1.-.84*season.z));
          stony=mix(stony,mix(.36,.14,lane),driven*pit);
          sandy*=1.-driven;
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,cut,pit);
      }
      // Pale fines on the south-facing spoil terraces. The form and
      // elevation are the existing terrain, with wash running down the face.
      if(rockP.x> -41. && rockP.x<405. && rockP.z< -946. && rockP.z> -1278.){
        vec2 p=rockP.xz;
        vec2 fall=vec2(p.x*.86+p.y*.19,rockP.y);
        float grain=sandTone(p*.24).g;
        float furrow=sandTone(fall*vec2(.041,.0067)).g;
        float rill=sin(.89*fall.x+.061*fall.y+furrow*1.8);
        float scar=texture2D(fragments,fall*vec2(.023,.0037)).g;
        float wall=smoothstep(18.,24.,rockP.y+5.*(scar-.32));
        wall*=smoothstep(-1278.,-1198.,p.y)*(1.-smoothstep(343.,405.,p.x));
        wall*=smoothstep(-41.,-14.,p.x)*(1.-smoothstep(-986.,-946.,p.y));
        float bench=smoothstep(86.,110.,p.x)*(1.-smoothstep(1.4,3.1,abs(rockP.y-37.+scar*3.)));
        vec3 fines=mix(vec3(.477,.422,.311),vec3(.694,.598,.434),smoothstep(.08,.65,furrow+.24*rill));
        fines*=clamp(.67+grain*.38+scar*.36,.69,1.14);
        fines=mix(fines,vec3(.125,.129,.061),bench*.96);
        diffuseColor.rgb=mix(diffuseColor.rgb,fines,wall*(1.-season.z*.87));
        sandy=mix(sandy,.4,wall*(1.-bench));
        stony=mix(stony,.2,wall*(1.-bench));
      }
      if(rockP.x>1321. && rockP.x<1766. && rockP.z> -827. && rockP.z< -382.) {
        vec2 p=rockP.xz;
        vec2 field=(p-vec2(1319.5,-828.5))/448.;
        vec4 mask=texture2D(fen,field);
        float edge=min(min(field.x,1.-field.x),min(field.y,1.-field.y));
        float fade=smoothstep(.005,.068,edge);
        vec3 fissure=texture2D(fracture,p*mat2(.087,.023,-.012,.123)).rgb;
        float drift=texture2D(grass,p*.043).g;
        float chaff=texture2D(grass,p*.374).r;
        float needle=texture2D(floorMap,p.yx*.22).r;
        float fine=texture2D(floorMap,p*.74).g;
        float seam=texture2D(fragments,p*vec2(.124,.434)).r;
        float humus=clamp(.22+1.28*needle+.84*chaff+.64*fine,.34,1.58);
        vec3 under=mix(vec3(.064,.073,.028),vec3(.14,.115,.069),smoothstep(.15,.36,drift+needle*.38));
        under=mix(under,vec3(.208,.15,.094),smoothstep(.19,.438,drift+seam*.22)*mask.a);
        float stain=fbm(p*.29);
        float growth=mask.b*.84+.47*(fissure.g-.41)+.42*(seam-.29)+.43*(drift-.28);
        vec3 lichen=texture2D(crust,p*.286).rgb;
        float pepper=texture2D(fragments,p*1.59).g;
        float cracks=abs(fract(p.x*.031+p.y*.116+.121*fissure.g+.049*seam)-.51);
        float flake=smoothstep(.31,.509,lichen.r+.29*pepper+.053*fissure.g);
        float cushion=smoothstep(.35,.64,drift*.35+.53*lichen.g+.31*needle+.22*stain);
        vec3 slab=mix(vec3(.049,.041,.037),vec3(.187,.162,.146),fissure.r);
        slab=mix(slab,vec3(.047,.058,.019)*humus,cushion);
        slab*=clamp(.15+1.08*fissure.g+.81*seam+.67*pepper,.33,1.56);
        slab=mix(slab,vec3(.374,.38,.316)*(.31+1.59*lichen.g),flake);
        slab*=.37+.63*smoothstep(.002,.016,cracks);
        slab*=.21+.79*smoothstep(.26,.75,stain);
        float moss=smoothstep(.50,.76,stain+.24*(lichen.r-.31));
        slab=mix(slab,vec3(.032,.038,.012)*humus,.84*moss);
        float spore=texture2D(crust,p*.66).r;
        float fleck=smoothstep(.58,.735,spore*.51+pepper*.42+stain*.38);
        slab*=.40+.75*noise(p*8.)+.5*(spore-.2);
        slab=mix(slab,vec3(.38,.41,.356)*(.23+1.31*spore),fleck*.82);
        vec3 dry=mix(under*humus,slab,smoothstep(.35,.69,growth));
        float waterline=(mask.r-.502)*31.87;
        float fringe=1.-smoothstep(.2,3.5,waterline+.77*(needle-.27));
        float hummock=fbm(p*vec2(.078,.13)+stain*.34);
        vec3 sphagnum=mix(vec3(.047,.065,.012),vec3(.159,.129,.033),smoothstep(.29,.68,hummock));
        sphagnum*=.29+.93*stain+.47*noise(p*4.1);
        sphagnum*=vec3(.84,.99,.83)*(.67+.61*noise(p*11.4));
        float clearing=1.-smoothstep(8.,21.,length((p-vec2(1434.,-544.))*vec2(.92,.69))+8.*(stain-.48));
        dry=mix(dry,vec3(.219,.143,.096)*(.48+1.87*seam+.61*(fine-.46)),clearing*.82);
        sphagnum*=clamp(.33+1.16*chaff+.88*fine+.86*seam,.42,1.51);
        vec3 soil=mix(dry,sphagnum,mask.g);
        soil=mix(soil,vec3(.033,.029,.015)*humus,fringe*.89);
        soil*=mix(vec3(1.),vec3(1.37,.82,.52),season.y);
        soil*=mix(vec3(1.),vec3(.91,1.27,.79),season.x);
        float ice=smoothstep(.09,.43,needle*.73+fine*.396+.13*mask.g+.11*drift);
        soil=mix(soil,vec3(.735,.806,.909)*(.66+.95*fine),season.z*(.37+.63*ice));
        float strength=max(clearing,max(.66*mask.a,max(mask.g,max(mask.b,fringe))));
        diffuseColor.rgb=mix(diffuseColor.rgb,soil,fade*max(strength,.49*smoothstep(1358.,1382.,p.x)));
      }
      ${eastSurface}
      ${bankSurface}
      if(rockP.x>1037. && rockP.x<1096. && rockP.z> -99. && rockP.z< -40.){
        ${forkMargin}
      }
      ${parishSoil}
      ${yardWood}
      ${shoreSurface}
      ${troddenSand}
      ${winterSand}
      if(rockP.x>1210. && rockP.x<1460. && rockP.z>0. && rockP.z<390.){
        vec2 p=rockP.xz;
        vec2 along=vec2(.894,.448);
        vec2 q=p-vec2(1382.,40.);
        float apron=length(vec2(dot(q,along)*.074,dot(q,vec2(-along.y,along.x))*.036));
        float yards=length((p-vec2(1272.,275.))*vec2(.024,.011));
        float yardDist=min(min(apron,yards),length((p-vec2(1401.,111.))*vec2(.046,.058)));
        float trail=noise(p*.36)*.64+noise(p*1.7)*.36;
        float yardCover=1.-smoothstep(.44,1.08,yardDist+trail*.29);
        float gravel=texture2D(fragments,p*.37).r;
        float soil=texture2D(floorMap,p*.24).g;
        vec3 tint=mix(vec3(.155,.115,.081),vec3(.094,.112,.036),smoothstep(.25,.72,trail+.18*soil));
        tint*=clamp(.29+gravel*2.12+soil*1.57,.41,1.64);
        // Feather the coarse land-cover cells at the wooded entrances.
        vec2 rel=p-vec2(1344.,70.);
        vec2 edge=vec2(rel.x-.22*rel.y,rel.y+.22*rel.x);
        float forest=1.-smoothstep(.57,1.03,length(edge*vec2(.015,.022))+.14*trail);
        float hill=1.-smoothstep(.58,1.,length((p-vec2(1338.,149.))*vec2(.015,.018))+.12*trail);
        float brush=max(forest,hill);
        vec3 moss=mix(vec3(.119,.079,.046),vec3(.075,.104,.033),smoothstep(.16,.63,trail+.076*soil));
        moss*=clamp(.17+soil*2.35+gravel*.75,.33,1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,moss,(1.-season.z)*brush*.95);
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,(1.-season.z)*yardCover*.76);
      }
      // The aerial ground texture contains a flat teal water mask.
      // Replace the exposed fringe with damp grit, needles and sand.
      if(bankWet<-.001){
        vec2 p=rockP.xz;
        float grit=texture2D(fragments,p*.84).r;
        float damp=texture2D(floorMap,p*.246).g;
        float fleck=sandTone(p*.21).r;
        float windrow=texture2D(grass,p*.173).r;
        float light=clamp(.15+grit*1.57+damp*.85+fleck*.49,.29,1.63);
        float bar=smoothstep(-857.,-838.,p.x)*(1.-smoothstep(-792.,-769.,p.x))*smoothstep(1480.,1508.,-p.y);
        float rim=smoothstep(.43,.98,-bankWet+.22*(damp-.31));
        light=mix(light,.82+.5*fleck,bar);
        vec3 shingle=mix(vec3(.122,.086,.048),vec3(.088,.096,.031),smoothstep(.21,.46,windrow));
        vec3 bank=mix(shingle,vec3(.385,.246,.122),bar)*light*(1.-.48*rim);
        // A dark band of sand where the water has just been.
        bank*=1.-bar*vec3(.4,.44,.48)*(1.-smoothstep(.014,.06,rockP.y-43.49+.07*(damp-.28)+.03*(grit-.3)));
        if(p.x>1940. && p.x<2042. && p.y>150. && p.y<221.){
          float wet=1.-smoothstep(.012,.175,rockP.y-13.45+.064*(grit-.27));
          vec3 gravel=vec3(.25,.167,.101)*clamp(.23+grit*2.21+fleck*.41,.31,1.57);
          bank=mix(bank,gravel,smoothstep(.12,.74,.44+damp-.65*windrow))*(1.-.62*wet);
        }
        bool looked=(p.x> -1062. && p.x< -636. && p.y> -1556. && p.y< -1172.) || (p.x>1940. && p.x<2042. && p.y>150. && p.y<221.) || (p.x>150. && p.x<330. && p.y> -410. && p.y< -80.);
        if(!looked){
          // Peat at the foot of the bank, moss and trodden turf on the lip.
          float tuss=noise(p*1.27)*.6+noise(p*4.3)*.4;
          float peat=smoothstep(.62,.93,-bankWet+.34*(tuss-.5));
          vec3 lip=mix(vec3(.098,.079,.036),vec3(.066,.099,.027),smoothstep(.34,.62,tuss))*(.36+1.25*damp+.75*grit);
          bank=mix(lip,vec3(.043,.032,.02)*(.45+1.2*damp+.8*grit),peat);
        }
        float dust=smoothstep(.046,.34,damp*.47+fleck*.28+.34*bar+.4*rim);
        bank=mix(bank,vec3(.738,.81,.89)*(.8+.6*damp),season.z*dust);
        diffuseColor.rgb=mix(diffuseColor.rgb,bank,smoothstep(.02,.71,-bankWet));
      }
      if(bankWet>.001){
        float grit=texture2D(fragments,m*.821).g;
        float cobble=texture2D(fragments,m*.17).g;
        float moss=texture2D(floorMap,m*.44).g;
        vec3 sand=mix(vec3(.068,.047,.029),vec3(.318,.249,.193),smoothstep(.19,.46,grit));
        vec3 wet=mix(sand,vec3(.063,.086,.039),smoothstep(.24,.48,moss));
        wet*=clamp(.19+grit*1.83+cobble*1.14,.27,1.7);
        float fringe=smoothstep(.018,.67,bankWet+grit*.82-.214);
        diffuseColor.rgb=mix(diffuseColor.rgb,wet,fringe*(1.-season.z*.81));
      }`
