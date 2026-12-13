// All dimensions in scene space are fractions of viewport height.
uniform vec2 res,ptr;
uniform float t,phase,ar,small,below,finish,tide,flash;
uniform sampler2D weather,baseTex,art,letters,limeMap;
const float PI=3.14159265;
const float TAU=6.28318531;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float gauss(vec2 x){return exp(-dot(x,x));}
float hash(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
 vec2 a=floor(p),u=fract(p); u=u*u*(3.-2.*u);
 return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);
}
float grain(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float shine(vec2 p){
 vec2 a=abs(p);
 return .94*exp(-length(p)*9.)+1.85*exp(-sqrt(a.x*a.y)*44.-length(p)*3.)+.32*gauss(p*2.5);
}
vec3 sky(vec2 uv){
 vec2 v=uv-.5;
 vec2 map=vec2(.5+v.x*clamp(.37+.29*ar,.52,.97),min(uv.y*1.67-.12,.99));
 map+=vec2(.014*sin(.072*t)+ptr.x*.009,.01*sin(t*.119));
 vec3 puff=texture2D(weather,map).rgb;
 float h=uv.y+.04*uv.x;
 vec3 col=mix(vec3(.785,.916,.989),vec3(.205,.548,.859),smoothstep(.17,.555,h));
 col=mix(col,vec3(.086,.409,.749),smoothstep(.44,1.25,h));
 col+=vec3(.16,.093,.03)*exp(-dot(v+vec2(.46,-.08),v+vec2(.46,-.08))*5.8);
 col+=vec3(.3,.25,.17)*puff.b*.51;
 vec3 cloud=mix(vec3(.69,.809,.944),vec3(1.02,1.01,1.0),sat(puff.g/max(.01,puff.r)));
 return mix(col,cloud,puff.r*.72*(1.-smoothstep(.385,.62,uv.y)));
}
// Reflected sea, hard edge of a white flag and sunlight on curved glass.
vec3 studio(vec3 r){
 vec3 c=mix(vec3(.035,.231,.38),vec3(.92,.988,1.),smoothstep(-.42,.02,r.y));
 c=mix(c,vec3(.12,.51,.86),smoothstep(.035,.55,r.y));
 c=mix(c,vec3(.41,.9,1.),1.-smoothstep(-.93,-.32,r.y));
 c+=vec3(1.,.99,.91)*pow(sat(dot(r,normalize(vec3(-.52,.77,.31)))),56.)*2.8;
 c+=vec3(1.,1.,1.)*(bell((r.x+.84)*13.)+.59*bell((r.x-.91)*19.));
 return c;
}
