varying vec3 wp,lp,nrm;
uniform float kind,opacity;
void main(){
 vec3 n=normalize(nrm);
 vec2 uv=gl_FragCoord.xy/res;
 vec3 c;
 if(kind<.5){
   float radius=length(lp.xy);
   vec2 q=lp.xy*.498+.5;
   float pattern=noise(lp.xy*172.);
   vec3 flesh=texture2D(limeMap,q).rgb;
   flesh*=.85+.11*n.z+.096*n.y-.118*lp.x;
   flesh+=vec3(-.066,.014,.006)+grain()*.037;
   flesh+=vec3(.11,.12,.063)*gauss((lp.xy-vec2(-.41,.48))*2.7);
   float edge=smoothstep(.952,.999,radius);
   vec2 skin=vec2(atan(lp.y,lp.x)*.9,lp.z)*35.;
   float grain=noise(skin*2.1);
   vec3 peel=mix(vec3(.21,.477,.033),vec3(.715,.916,.102),sat(.42+n.y*.45-n.x*.37+.4*(grain-.5)));
   peel+=.13*noise(skin*.39)+.23*pow(grain,6.);
   c=mix(flesh,peel,max(edge,1.-abs(n.z)*2.5));
   c+=.4*pow(sat(dot(normalize(vec3(-.42,.71,.66)),n)+.063*(pattern-.5)),22.);
   c+=.48*smoothstep(.88,.99,pattern);
   c+=.09*pow(1.-abs(n.z),2.);
 }else if(kind<1.5){
   vec2 v=lp.xy;
   float slope=abs(v.x);
   float veins=bell(v.x*44.)+.42*pow(.5+.5*cos(v.y*48.-slope*28.+sin(v.y*27.)),10.);
   c=mix(vec3(.026,.328,.113),vec3(.589,.904,.23),sat(.52+.28*v.x+.26*noise(v*44.)-.25*v.y));
   c+=veins*.22+grain()*.13;
 }else{
   vec2 f=wp.xy*8.+lp.yz*3.;
   float spot=noise(f*5.)+.4*noise(f*12.);
   vec3 v=normalize(n+vec3(noise(f),noise(f+8.),noise(f*2.))*.26-.12);
   vec3 r=reflect(vec3(0.,0.,-1.),v);
   vec2 behind=uv-v.xy*.145/vec2(ar,1.)+.03*spot;
   vec3 env=studio(r);
   c=texture2D(baseTex,clamp(behind,.005,.995)).rgb;
   c=mix(c,env,.16+.58*(1.-abs(v.z)));
   c+=.19*pow(1.-abs(v.z),3.)+.064*noise(f*3.);
   c*=.93+.18*noise(lp.yz*5.);
   float crack=abs(fract(spot*.18+noise(f*.46)*3.6)-.5);
   c+=.36*bell(crack*51.)+.42*pow(noise(f*42.),16.);
   c+=vec3(.52,.63,.68)*bell((abs(v.z)-.7)*9.)*.41;
   c+=.35*bell((abs(n.z)-.91)*88.);
 }
 gl_FragColor=vec4(c+grain()*.017,opacity);
}
