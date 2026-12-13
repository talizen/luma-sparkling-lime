varying vec2 local;
varying vec4 info; // seed, soft edge, opacity, role
varying float radius;
uniform float lens;
void main(){
 vec2 st=gl_FragCoord.xy/res;
 float id=info.x,soft=info.y;
 float grainSize=radius*res.y;
 float aa=.84/max(.6,grainSize)+soft;
 vec2 q=local;
 float wobble=.012*sin(t*1.35+id);
 q+=vec2(q.y,q.x)*wobble;
 float d=length(q);
 float alpha=1.-smoothstep(1.-aa,1.+aa,d);
 if(info.w<0.){
   gl_FragColor=vec4(vec3(1.),info.z*bell(d*1.3));return;
 }
 float big=smoothstep(9.,54.,grainSize);
 vec2 light=normalize(vec2(-.61+.31*sin(id*2.+t*.32),.91));
 if(info.w>1.5) light=normalize(vec2(.22+.24*cos(t*.63),.87));
 float glitter=0.;
 if(grainSize>10.){
   glitter=shine((q-light*.946)*2.)*(.54+1.5*pow(.5+.5*sin(t*2.1+id),3.))*big;
 }
 if(alpha<.001){
   if(glitter<.006)discard;
   gl_FragColor=vec4(vec3(1.),glitter*info.z);return;
 }
 float z=sqrt(sat(1.-d*d));
 vec3 n=vec3(q,z);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float rim=1.-z;
 float lit=dot(q/max(.001,d),light);
 vec2 lensUV=st-q*radius/vec2(ar,1.)*(.31+.46*rim);
 vec3 c=texture2D(art,clamp(lensUV,.001,.999)).rgb;
 vec3 reflected=studio(r);
 if(big>.0){
   vec2 cloud=texture2D(weather,vec2(.51+.39*r.x,.66+.48*r.y)).rg;
   vec3 a=mix(vec3(.17,.54,.87),vec3(.92,.99,1.),sat(1.-r.y)*.58);
   a=mix(a,vec3(1.),sat(cloud.y));
   reflected=mix(reflected,a,.65);
 }
 c=mix(c,reflected,.18+.25*rim+.08*big);
 if(big>.02){
    vec2 coord=vec2(.49+.45*q.x,.63+.7*q.y+.13*q.x*q.x);
    vec2 cloud=texture2D(weather,clamp(coord,.0,1.)).rg;
    c=mix(c,mix(vec3(.17,.52,.84),vec3(.99,1.,1.),sat(cloud.g*1.4)),big*.52*cloud.r);
 }
 c+=vec3(.185,.178,.138)*(-q.y);
 float dark=bell((d-.815)*9.)*.29+.42*bell((d-.95)*37.);
 c*=1.-dark*(.79+.21*lit);
 c+=vec3(.8,.94,1.)*bell((d-.967)*31.)*(.32+.64*pow(abs(lit),4.));
 c+=vec3(.94,.98,1.)*(.43*bell((d-.708)*12.)*pow(max(0.,-lit),3.)+.7*bell((d-.861)*23.)*pow(max(0.,lit),6.));
 c+=vec3(1.)*(glitter+gauss((q-light*.72)*vec2(11.,16.)));
 c+=.86*gauss((q+light*.66)*vec2(6.,10.));
 if(grainSize<10.){
   c+=vec3(.85)*gauss((q-vec2(-.28,.48))*2.3)+.46*bell((d-.79)*5.);
   c*=1.-.24*bell((d-.52)*5.);
 }
 if(info.w>1.5){
    c=mix(c,sky(vec2(.5+.45*q.x,.47+.46*q.y+.12*q.x*q.x)),.48*(1.-smoothstep(.58,.94,d)));
    vec2 fruitUV=.5+rot(-.34)*(q*.63+vec2(-.274,.26));
    float m=1.-smoothstep(.467,.485,length(fruitUV-.5));
    c=mix(c,texture2D(limeMap,fruitUV).rgb,lens*m*.75);
 }
 c=mix(c,vec3(.86,.97,1.),smoothstep(.06,.51,soft)*.62);
 gl_FragColor=vec4(c,info.z*min(1.,alpha+glitter));
}
