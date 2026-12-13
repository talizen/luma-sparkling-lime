varying vec3 wp,lp,nrm;
uniform sampler2D decal;
uniform float kind, glassSize, opacity, roll;
vec3 bead(vec2 st,float scale,float chance,float id,vec3 c){
 vec2 tile=st*scale+id;
 vec2 cell=floor(tile);
 float r=hash(cell);
 if(r<chance)return c;
 vec2 uv=fract(tile)-.5;
 uv-=vec2(hash(cell+6.),hash(cell+12.66))*.51-.255;
 uv.x*=1.1;
 float w=.072+.187*sq(hash(cell+.621));
 float d=length(uv)/w;
 if(d>1.08)return c;
 vec2 q=uv/w;
 float h=sqrt(sat(1.-d*d));
 float s=dot(q,vec2(-.6,.8));
 vec3 ref=mix(c*.54+vec3(.02,.055,.106),vec3(1.),sat(-s+.12));
 ref+=vec3(1.35)*gauss((q-vec2(-.31,.44))*4.);
 ref+=vec3(.45)*bell((d-.89)*10.)*(.63-.37*s);
 ref-=vec3(.16)*bell((d-.95)*13.)*(s+.26);
 float fade=1.-smoothstep(.89,1.08,d);
 return mix(c,ref,fade*.91*smoothstep(.39,1.34,res.y*glassSize*w/scale));
}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec3 n=normalize(nrm);
 if(!gl_FrontFacing)n=-n;
 float y=lp.y;
 float a=atan(lp.x,lp.z);
 float v=abs(n.z);
 float fres=pow(1.-v,3.);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 vec3 env=studio(r);
 if(kind>1.5){
   float k=dot(normalize(vec3(-.6,.87,.38)),n);
   float reflection=pow(sat(dot(r,normalize(vec3(-.5,.55,.68)))),14.);
   vec3 c=mix(vec3(.036,.328,.293),vec3(.426,.82,.62),sat(.47+.62*k));
   c+=env*.099+reflection*.61+.25*fres+grain()*.024;
   c=mix(c,vec3(.068,.163,.196)+env*.64,1.-smoothstep(-.022,-.015,y));
   c=bead(vec2(a*.077,y),95.,.67,17.,c);
   gl_FragColor=vec4(c,opacity);return;
 }
 float height=kind>.5?.603:1.;
 float hi=height-y;
 vec2 drops=vec2(a*.113,y);
 vec2 size=vec2(ar,1.);
 vec2 offset=uv-.5;
 vec2 q=rot(-roll)*(offset*size);
 float shoulder=smoothstep(.58,.78,y);
 float rad=length(lp.xz);
 float line=kind>.5?.543:.853;
 float fill=1.-smoothstep(-.004,.004,y-line+lp.x*tan(roll)*.85+.0013*sin(a*4.+t));
 float water=bell((y-line+lp.x*tan(roll)*.85+.0013*sin(a*4.+t))*175.);
 float thick=1.-smoothstep(.014,.070,y);
 float lip=1.-smoothstep(.016,.092,hi);
 float glass=clamp(lip+thick,0.,1.);
 float uneven=.06*noise(vec2(a*19.,y*16.))+.085*noise(vec2(a*4.,y*8.));
 vec2 bend=rot(roll)*vec2(lp.x*(1.29+.8*fill),n.y*.093);
 vec2 at=uv-bend*glassSize/size*(.98+.11*uneven);
 at+=.012*vec2(n.x,n.y)*(1.+3.*glass);
 vec3 behind=texture2D(baseTex,clamp(at,.001,.999)).rgb;
 vec3 c=mix(behind,vec3(.3,.75,.925),.09+fill*.112);
 c+=vec3(.055,.07,.07)*n.x+.06*uneven;
 c=mix(c,env,.114+.28*fres+.13*glass);
 // The heavy glass heel and the thread around the mouth pick up the pool horizon.
 float stripes=.5+.5*sin(204.*y+2.9*sin(86.*y+.5*n.x)+4.*n.y+2.*n.x+uneven*3.2);
 c=mix(c,vec3(.02,.14,.25)+vec3(.76,.85,.87)*stripes,.32*glass);
 c+=vec3(.74,.91,.97)*pow(sat(stripes),6.)*glass*.33;
 c+=vec3(.73,.85,.9)*water*.52;
 c-=vec3(.39,.22,.125)*bell((y-line+.006+lp.x*tan(roll)*.85)*220.);
 // Long studio highlights reflect in the glass, narrower at its outer edge.
 float x=n.x*cos(roll)+n.y*sin(roll);
 float gl=bell((x+.675-.04*n.y)*9.)*.30+bell((x+.73-.05*n.y)*47.)*.53;
 gl+=bell((x-.828)*17.)*.44+bell((x-.544)*59.)*.15;
 gl*=.71+.3*noise(vec2(y*11.,a*2.));
 gl+=.15*pow(sat(dot(r,normalize(vec3(-.46,.31,.88)))),43.);
 c+=vec3(.83,.93,.98)*gl*.77;
 c*=1.-.38*bell((v-.22)*13.)-.13*bell((v-.53)*19.);
 c+=.42*fres;
 c+=.29*bell((v-.33)*41.);
 c+=.22*bell((n.y-.33)*12.)+.23*bell((n.y+.84)*16.);
 c+=.06*pow(abs(sin(y*570.+n.x*4.)),12.)*thick;
 c+=.26*bell((y-.007)*580.);
 if(kind<.5){
   // Optical-white print on the curved front, kept readable through condensation.
   vec2 stamp=vec2(a/2.10+.5,(y-.416)/.133+.5);
   float logo=texture2D(decal,clamp(stamp,.001,.999)).a*step(abs(stamp.x-.5),.5)*step(abs(stamp.y-.5),.5);
   c*=1.-.26*bell((y-.413)*10.);
   c=mix(c,vec3(1.),logo);
   if(hi>.032&&y>.041&&logo<.1){
      float track=floor(drops.x*23.);
      float crawl=hash(vec2(track,18.));
      vec2 slide=vec2(0.,.011*sin(t*.9+track)+.012*t)*smoothstep(.58,.93,crawl);
      c=bead(drops+slide,23.,.65,35.,c);
      c=bead(drops,43.,.63,21.,c);
      c=bead(drops,82.,.56,3.,c);
      c=bead(drops,145.,.71,13.,c);
   }
 }else{
   c+=.33*bell((y-.598)*550.);
   c=bead(drops,49.,.77,12.,c);
   c=bead(drops,92.,.79,22.,c);
 }
 gl_FragColor=vec4(c+grain()*.014,opacity*(kind>.5?.34+.59*fres+.42*glass:1.));
}
