// Millimetre grains and coarser fragments. The noise seed is in world
// metres, keeping the split faces and highlights fixed when walking.
export const gritShader = `
 vec3 grains(vec2 p){
    p+=.43*vec2(noise(p*.68),noise(p*1.28+3.));
    vec2 cell=floor(p),t=fract(p),side=vec2(0.);
    float d=4.,second=4.,shade=0.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
       vec2 a=vec2(float(i),float(j)),k=cell+a;
       vec2 v=t-a-.1-.8*vec2(hash(k),hash(k+vec2(34.34,127.41)));
       float f=dot(v,v)*(.63+.89*hash(k+4.28));
       if(f<d){second=d;d=f;side=v;shade=hash(k+vec2(-27.56,9.2));}
       else second=min(second,f);
    }
    vec3 crystal=shade<.17?vec3(.036,.039,.038):shade<.39?vec3(.127,.19,.174):
        shade<.77?vec3(.421,.231,.183):vec3(.56,.51,.444);
    float face=smoothstep(0.,.165,second-d);
    float glint=step(.76,shade)*smoothstep(.14,.25,side.y-side.x);
    return crystal*(.21+.79*face)*clamp(.62+step(0.,side.y)*.72+.38*noise(2.9*p),.32,1.55)+.31*glint;
 }
`

export const eastSurface = `
 // The limits let the ground elsewhere do without these long parts. See groundPlaces.js.
 if(sandFill>.001 && rockP.x>1530. && rockP.x<1899. && rockP.z> -46. && rockP.z<464.){
   vec2 p=rockP.xz;
   float reach=length(vViewPosition);
   float grit=texture2D(fragments,p*.94).g;
   float mica=texture2D(fragments,p*.286).r;
   float rind=texture2D(crust,p*.753).g;
   float grain=texture2D(fragments,p*3.234).r;
   float crusted=fbm(p*.13);
   float old=1.-smoothstep(2.,9.,distance(p,vec2(1636.,62.))+.79*noise(p*8.));
   float damp=smoothstep(.56,.816,crusted+.53*(rind-.22)+.32*(grit-.24)+.23*old);
   vec3 fines=mix(vec3(.302,.232,.203),vec3(.088,.094,.046),damp);
   fines*=clamp(.03+1.51*grit+1.25*grain+.91*mica,.29,1.57);
   fines*=.63+.61*noise(p*7.6)+.27*noise(p*27.5);
   fines*=.51+.88*noise(p*54.)+.16*noise(p*23.);
   if(reach<27.){
     // The grains blur into the plain colour well before they are too small to draw.
     float particles=(1.-smoothstep(.004,.029,length(fwidth(p))))*(1.-smoothstep(5.,27.,reach));
     if(particles>.01){
       vec2 local=p-vec2(1636.,62.);
       float gritSize=noise(local*.37);
       vec3 aggregate=grains(local*139.);
       vec3 coarse=grains(local.yx*281.);
       aggregate=mix(aggregate,coarse,smoothstep(.27,.62,gritSize+.27*grain));
       aggregate*=clamp(.14+1.62*grain+.91*noise(local*413.),.29,1.66);
       fines=mix(fines,aggregate,(.88*pow(particles,.47))*(1.-.34*damp));
     }
   }
   fines=mix(fines,vec3(.55,.47,.37),smoothstep(.58,.78,grit+.41*mica)*.62);
   fines=mix(fines,vec3(.172,.185,.098)*(.18+.97*noise(315.*p)+.83*grain),old*.67*smoothstep(.08,.45,grit+.31*damp));
   float margin=smoothstep(.07,.85,sandFill+.37*(crusted-.42)+.29*(grit-.24));
   float scoured=step(200.,p.y)*smoothstep(.54,.74,crusted+.46*grit+.12*noise(p*14.));
   fines=mix(fines,vec3(.743,.791,.847)*(.72+.92*grain),season.z*(.95-.34*scoured));
   if(p.y>200. && season.z>.5){
      float fleck=smoothstep(.45,.69,noise(p*43.)*.68+grit*.53+.27*noise(p*17.));
      float earth=smoothstep(.21,.61,grain+.28*crusted);
      vec3 dust=mix(vec3(.074,.045,.036),vec3(.617,.598,.569),fleck);
      // The thin crust between the saplings still shows scattered grit.
      fines=mix(fines,dust,(1.-smoothstep(4.,19.,reach))*(.13+.34*earth));
   }
   if(p.y>200. && season.z<.5){
      float drift=sin(p.x*.93+p.y*.37)+cos(p.y*.57+p.x*.38);
      float growth=smoothstep(.52,1.54,.31*drift+crusted+.74*grit+.71*(rind-.21));
      fines=mix(fines,vec3(.064,.078,.023)*(.22+1.67*rind+1.31*grit),growth);
   }
   // Fine granite still shows through near the low mounds. Elsewhere
   // a dry straw sward and the greener floor of the pine rows cover it.
   float low=1.-step(200.,p.y);
   float sparse=1.-smoothstep(6.,19.,min(distance(p,vec2(1601.,42.)),distance(p,vec2(1636.,62.))));
   float soil=crusted+.52*(grit-.24)+.34*(rind-.19);
   float cover=smoothstep(.14,.56,soil+.18*(1.-low))*(1.-low*sparse*.91);
   vec3 moss=mix(vec3(.042,.061,.018),vec3(.134,.167,.052),smoothstep(.23,.71,soil));
   vec3 straw=mix(vec3(.111,.091,.046),vec3(.288,.211,.104),smoothstep(.18,.74,soil));
   // The hollow is a dry heath: pale grass and grey lichen over the grit, seen from above
   // as a light, spotted floor. The lower opening behind the trees stays green and damp.
   float hollow=1.-low, sedge=hollow*smoothstep(.3,.62,woodland.x+.3*(soil-.41));
   float drifts=fbm(p*.071+4.), spots=noise(p*.83)*.55+noise(p*2.3)*.45;
   straw=mix(straw,mix(vec3(.112,.107,.062),vec3(.272,.246,.158),smoothstep(.18,.74,soil)),hollow);
   vec3 turf=mix(moss,straw,low*.83+hollow*(1.-sedge)*smoothstep(.2,.6,drifts+.5*(spots-.4)+.5*(rind-.22))*.8+.17*season.y);
   // Lichen lies in small grey-white cushions with moss between them.
   float cushion=smoothstep(.5,.68,spots+.35*(drifts-.4)+.62*(rind-.22));
   turf=mix(turf,vec3(.31,.325,.255)*(.5+1.1*rind+.8*grit),hollow*(1.-sedge)*cushion*.7);
   turf=mix(turf,vec3(.105,.142,.042),sedge*.75*(1.-.7*season.y));
   float litter=texture2D(floorMap,p*.37).g;
   float blades=texture2D(grass,p*.236).g;
   turf*=clamp(-.58+grit+.83*grain+.48*noise(p*8.)+1.38*litter+1.04*blades,.31,1.68);
   turf*=mix(vec3(1.),vec3(.92,1.25,.85),season.x*(1.-.6*hollow*(1.-sedge)));
   fines=mix(fines,turf,cover*(1.-season.z));
   // Cover the old water tint even under the trees beyond the dry grass.
   float woods=low*(1.-smoothstep(.08,.83,woodland.x+.36*(soil-.41)));
   fines=mix(fines,moss*(.18+1.4*litter+.44*blades),woods*(1.-season.z));
   diffuseColor.rgb=mix(diffuseColor.rgb,fines,margin);
 }
 if(max(woodland.y,woodland.z)>.001 && rockP.x>1553. && rockP.x<1900. && rockP.z> -20. && rockP.z<563.){
   vec2 p=rockP.xz;
   float grit=texture2D(fragments,p*.94).g;
   float flecks=texture2D(fragments,p*3.234).r;
   float patchiness=fbm(p*.16);
   float grain=.44+1.28*grit+.76*flecks+.2*noise(p*17.);
   if(woodland.y>.001){
     float edge=smoothstep(.02,.91,woodland.y+.56*(patchiness-.49)+.36*(grit-.24));
     float tan=smoothstep(.27,.88,patchiness+.16*season.y+.14*noise(.56*p)+.36*(grit-.24));
     // Shaded litter and moss under the bushes on the church hill.
     vec3 litter=mix(vec3(.049,.071,.021),vec3(.122,.094,.052),tan);
     litter*=clamp(-.47+1.83*texture2D(grass,p*.36).g+1.41*texture2D(floorMap,p*.54).g+.49*noise(p*9.),.36,1.62);
     litter*=mix(vec3(1.),vec3(.93,1.24,.92),season.x);
     diffuseColor.rgb=mix(diffuseColor.rgb,litter*grain,edge*(1.-season.z)*.87);
   }
   if(woodland.z>.001){
     // A wider sandy junction. The outlying arms dwindle into the rows.
     float outskirts=smoothstep(31.,96.,distance(p,vec2(1786.,312.)));
     float track=woodland.z+.19*(patchiness-.5)+.19*(grit-.24)-.117*outskirts;
     float chips=texture2D(fragments,p*.257).r;
     float scuff=.54*noise(p*.84)+.26*noise(4.19*p)+.2*noise(18.72*p);
     track+=.35*(scuff-.5)+.26*(chips-.22);
     float ruts=smoothstep(.5,.71,track);
     vec3 base=mix(vec3(.185,.14,.097),vec3(.412,.352,.284),smoothstep(.49,.94,track));
     base=mix(base,vec3(.527,.563,.608),season.z);
     grain*=clamp(-.09+1.52*grit+.74*chips+.82*noise(p*39.)+.36*noise(p*6.71),.34,1.67);
     grain=mix(1.,grain,.58);
     diffuseColor.rgb=mix(diffuseColor.rgb,base*grain,ruts*(1.-.45*outskirts));
   }
 }
 // Scattered ledges break through the snow on the sides of the bowl.
 if(rockP.x>1620. && rockP.x<1880. && rockP.z>300. && rockP.z<500.){
    vec2 p=rockP.xz;
    float edge=1.-smoothstep(.7,1.,length((p-vec2(1750.,400.))/vec2(130.,100.)));
    float cut=smoothstep(.017,.082,1.-normalize(rockN).y);
    if(season.z>.5 && edge>.001){
       float lichen=texture2D(crust,p*.48).g;
       float exposedGrain=texture2D(fragments,p*.91).g;
       float soil=fbm(.46*p)+.61*lichen+.54*exposedGrain+.23*noise(p*12.);
       float marginToSnow=smoothstep(.25,.9,sandFill)*.79;
       vec3 stalks=vec3(.14,.108,.068)*(.38+1.86*exposedGrain);
       diffuseColor.rgb=mix(diffuseColor.rgb,stalks,edge*(1.-marginToSnow)*smoothstep(.79,1.17,soil));
    }
    if(cut*edge>.001){
      float chips=texture2D(fracture,p*.27).g;
      float breaks=fbm(p*.24)+.27*noise(p*11.)+.64*(chips-.35);
      float bare=smoothstep(.39,.71,breaks);
      vec3 grey=mix(vec3(.066,.072,.042),vec3(.224,.19,.165),chips);
      grey*=.5+1.1*chips+.36*noise(p*.92);
      float frost=season.z*smoothstep(.44,.76,noise(p*1.14)+.21*noise(p*14.));
      diffuseColor.rgb=mix(diffuseColor.rgb,grey,edge*cut*bare*(1.-frost*.74));
    }
 }
 // Narrow trail on the north bank. A pair of staggered heel and toe
 // impressions in winter, fading out where the track enters the sand.
 if(rockP.x>1794. && rockP.x<1836. && rockP.z>232. && rockP.z<353.){
    vec2 p=rockP.xz;
    float path=p.x-1808.-.2*(p.y-255.)+.46*sin(p.y*.193);
    float along=smoothstep(232.,242.,p.y)*(1.-smoothstep(339.,352.,p.y));
    float grit=texture2D(fragments,p*.89).g;
    float near=1.-smoothstep(12.,43.,length(vViewPosition));
    float trail=1.-smoothstep(.76,1.61,abs(path)+.77*(grit-.25)+.29*noise(p*1.57));
    float loose=fbm(p*.62)+.52*grit+.26*noise(p*18.);
    vec3 gritRoad=vec3(.262,.205,.158)*(.42+1.35*grit+.34*noise(p*7.));
    float berm=(1.-smoothstep(4.5,9.,abs(path)))*smoothstep(1.,2.,abs(path));
    diffuseColor.rgb=mix(diffuseColor.rgb,gritRoad,along*berm*smoothstep(.57,.98,loose)*.82);
    float stride=p.y/.68;
    float index=floor(stride);
    vec2 foot=vec2(path-.11*cos(index*3.14159)+.17*sin(index*.45)+.14*(hash(vec2(index,1.))-.5),
                   (fract(stride)-.5)*.68+.08*sin(index*4.1));
    foot.x-=foot.y*(.15+.24*cos(index*3.14159));
    float toe=length((foot-vec2(0.,.036))*vec2(1.,.54));
    float heel=length(foot+vec2(0.,.091));
    float track=near*(1.-smoothstep(.027,.084,min(toe,heel+.012)+.08*(grit-.24)));
    float dust=.53+.59*grit+.24*noise(p*31.);
    vec3 snow=mix(vec3(.788,.797,.829)*dust,gritRoad,.09+.22*smoothstep(.64,.85,loose)+track*.67);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(gritRoad,snow,season.z),trail*along);
 }
 if(rockP.x>1534. && rockP.x<1660. && rockP.z>391. && rockP.z<620.){
    vec2 p=rockP.xz;
    float r=length((p-vec2(1585.,459.))*vec2(1.05,.81));
    r=min(r,length((p-vec2(1564.,416.))*vec2(1.04,1.21)));
    r=min(r,length((p-vec2(1630.,591.))*vec2(1.26,1.08)));
    float split=texture2D(fracture,p*.217).r;
    float crustT=texture2D(crust,p*.251).r;
    float pit=texture2D(fragments,p*1.03).g;
    float crystal=texture2D(fragments,p*3.56).g;
    vec2 rp=p-vec2(1584.,460.);
    float moss=fbm(rp*vec2(.88,1.31)+.31*split)*.83+.23*noise(rp*4.)+.24*(noise(rp*16.)-.5);
    float cap=smoothstep(.395,.558,moss+.26*(crustT-.23)+.19*(pit-.26));
    vec3 slab=mix(vec3(.061,.052,.052),vec3(.253,.23,.242),smoothstep(.27,.56,split+.32*pit));
    slab*=vec3(1.02,.9,.84)*clamp(-.63+2.54*pit+1.82*crystal+.98*noise(rp*41.),.16,2.14);
    vec3 cushion=mix(vec3(.029,.025,.009),vec3(.147,.141,.035),smoothstep(.34,.66,moss));
    slab=mix(slab,cushion*(.19+1.81*crustT+.68*pit),cap);
    slab*=clamp(.22+1.38*noise(rp*16.)+1.08*(pit-.24),.28,1.71);
    float flake=smoothstep(.586,.845,crustT*.59+.49*pit+.45*noise(rp*3.8)+.23*noise(rp*34.));
    slab=mix(slab,vec3(.424,.436,.378)*(.23+1.61*crystal),flake);
    float cleft=abs(fract(dot(p,vec2(.058,.109))+.12*moss+.036*split)-.5);
    slab*=.44+.56*smoothstep(.001,.011,cleft);
    float taper=1.-smoothstep(9.,24.,r+7.*(moss-.43));
    slab=mix(slab,vec3(.685,.73,.83)*(.64+crustT),season.z*smoothstep(.21,.52,split+.29*moss));
    diffuseColor.rgb=mix(diffuseColor.rgb,slab,taper);
 }
`

export const noise = `
  float hash(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 x){
    vec2 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),
               mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.)),f.x),f.y);
  }
  float fbm(vec2 p){
    return noise(p)*.52+noise(p*2.04)*.26+noise(p*4.2)*.13+noise(p*8.7)*.07+noise(p*17.4)*.04;
  }`

export const parishSoil = `
 if(rockP.x>1080. && rockP.x<1246. && rockP.z>320. && rockP.z<482.){
   vec2 p=rockP.xz;
   vec2 dp=p-vec2(1204.8,425.6);
   vec2 loc=vec2(dot(dp,vec2(.58736,.80933)),dot(dp,vec2(-.80933,.58736)));
   float granules=texture2D(fragments,p*1.097).g;
   float pebble=texture2D(fragments,p*.259).r;
   float dry=texture2D(fragments,p*1.97).g;
   float soil=fbm(p*.37)+.39*(granules-.27);
   float ledge=length((p-vec2(1176.,395.))*vec2(.92,1.3));
   float bare=1.-smoothstep(.54,.84,abs(rockN.y)+soil*.19-.126);
   float lane=abs(p.y-321.2-(p.x-1081.6)*.77382);
   vec3 pasture=vec3(.121,.167,.048)*(.78+.54*soil)*(.21+texture2D(grass,p*.34).g*2.63);
   float meadow=(1.-smoothstep(26.,46.,length((p-vec2(1151.,405.))*vec2(.94,.71))));
   float rockside=length((p-vec2(1177.,403.))*vec2(.71,1.));
   float outcrop=1.-smoothstep(7.,12.,rockside+soil*5.);
   meadow=max(meadow,outcrop);
   pasture=mix(pasture,vec3(.283,.262,.246)*(.079+pebble+dry+granules),outcrop);
   pasture=mix(pasture,vec3(.313,.284,.253)*(pebble+dry+.53),max(bare,1.-smoothstep(5.,11.,ledge+soil*5.)));
   float fore=length((loc-vec2(-14.,0.))*vec2(.84,1.29));
   float front=length((loc-vec2(16.,-3.))*vec2(.65,1.29));
   float curb=max(abs(loc.y)-7.86,abs(loc.x)-10.1);
   float offset=soil*2.22-.91;
   float track=abs(loc.y+.123*(loc.x-15.)+1.89);
    float extent=min(min(front-7.81,fore-5.86),curb);
    extent=min(extent,max(track-3.29,max(12.-loc.x,loc.x-37.)));
   float gravel=max(1.-smoothstep(-.26,1.06,extent+offset),
    (1.-smoothstep(2.25,3.94,lane+offset))*(1.-smoothstep(1176.,1181.,p.x))*smoothstep(1085.,1094.,p.x));
   float irregular=smoothstep(.42,.71,soil+.41*pebble);
   vec3 chippings=mix(vec3(.147,.119,.098),vec3(.341,.25,.186),irregular);
   chippings*=clamp(.03+dry*1.63+pebble*1.52+granules*1.18,.27,1.78);
   chippings*=.686+.49*noise(p*19.)+.24*noise(p*6.);
   float worn=1.-smoothstep(1.3,3.,abs(loc.y)+.64*soil);
   chippings*=1.-.31*worn*smoothstep(8.,12.2,-loc.x);
   float shade=1.-smoothstep(-.1,1.46,min(max(abs(loc.y)-5.96,abs(loc.x)-8.59),length(loc-vec2(8.55,0.))-3.55));
   chippings*=1.-.58*shade;
   vec3 finish=mix(pasture,chippings,gravel);
   finish=mix(finish,vec3(.716,.767,.855)*(.689+.79*granules),season.z*(.74+.26*soil));
   diffuseColor.rgb=mix(diffuseColor.rgb,finish,max(meadow,gravel));
 }
`
