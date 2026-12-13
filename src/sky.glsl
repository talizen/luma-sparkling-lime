varying vec2 vUv;
uniform float headline,waterline,tableY;
uniform vec2 splashAt;
uniform float splashAge;

vec2 waves(vec2 p,float clock){
 vec2 n=vec2(0.);
 float a=.46,amp=1.,freq=7.3;
 for(int i=0;i<10;i++){
   vec2 k=vec2(cos(a),sin(a));
   float u=freq*dot(p,k)+sqrt(freq)*clock*.42+float(i)*1.21;
   n+=k*amp*(sin(u)+.17*sin(2.*u+.8));
   p+=.012*k*amp*cos(u);
   a+=2.39996;
   freq*=1.34;
   amp*=.798;
 }
 return n;
}
float focus(vec2 x){
 return bell((sin(x.x)+.64*cos(x.y*.82)+.34*sin(x.y+x.x))*5.1);
}
vec3 pool(vec2 p,float depth){
 float k=1./(.32+depth*7.);
 vec2 q=vec2(p.x*k*1.45,k*.87);
 vec2 n=waves(q+vec2(.01*t,-t*.09),t);
 vec2 z=q*16.+n*1.18;
 float c=focus(z)+.56*focus(z.yx*1.68+1.);
 vec3 col=mix(vec3(.121,.65,.92),vec3(.54,.909,.986),sat(.51+n.y*.23));
 col=mix(col,vec3(.92,.983,1.),smoothstep(.94,1.15,n.y)*.73);
 col+=vec3(.47,.32,.19)*smoothstep(.72,1.02,c)*(.45+.53*noise(z));
 col+=vec3(.9,.91,.88)*bell((n.y-1.17)*6.)*bell((n.x+.54)*2.);
 col+=vec3(.07,.087,.08)*noise(z*3.);
 return mix(vec3(.73,.907,.99),col,smoothstep(.0,.042,depth));
}
float surfaceHeight(float x){
 float y=.015*sin(x*6.1+t*1.26)+.013*cos(x*8.1-t*.94)+.005*sin(x*18.7+t*1.33);
 y+=.0027*sin(x*36.-1.37*t);
 return waterline+y*(.17+1.13*tide);
}
vec3 underwater(vec2 uv,vec2 p){
 float depth=1.-uv.y;
 vec2 d=p-vec2(-.4+.023*ptr.x,.86);
 float angle=d.x/(.58-d.y);
 float rays=.5*noise(vec2(angle*9.,t*.087))+.3*noise(vec2(angle*27.,t*.091))+.2*noise(vec2(angle*86.,t*.11));
 float soft=noise(p*4.5+vec2(-.1*t,-phase*9.))*.39+.18*noise(p*8.-vec2(.1*t,t*.07+phase*6.));
 vec3 c=mix(vec3(.05,.49,.754),vec3(.49,.872,.98),sat(uv.y*.74+soft-.15));
 c+=vec3(.27,.163,.11)*bell((p.x-.23)*2.4)*(.36+soft);
 c+=vec3(.56,.69,.69)*(sq(rays)-.11)*(.19+.79*tide)*(.37+.56*uv.y);
 c+=vec3(.093,.083,.048)*bell((p.y+.4)*5.);
 c-=vec3(.082,.076,.081)*smoothstep(.4,.99,length(p));
 // The near curved wall disappears as the camera moves away from it.
 float wall=1.-smoothstep(.375,.49,phase);
 float side=p.x+.17*min(ar,1.4)+p.y*.35-.12*p.y*p.y+(.36-wall*.36);
 float edge=noise(vec2(side*40.,p.y*6.+t*.09));
 vec3 glass=mix(vec3(.2,.5,.66),vec3(.942,1.,1.),edge);
 glass+=.34*bell((side+.038)*86.)+.28*bell((side+.096+.013*edge)*49.);
 c=mix(c,glass,wall*.78*(1.-smoothstep(-.01,.015,side)));
 c+=wall*vec3(.84,.985,1.)*bell(side*140.)*.65;
 return c;
}
void main(){
 vec2 uv=vUv;
 vec2 p=(uv-.5)*vec2(ar,1.);
 float water=surfaceHeight(p.x);
 float delta=water-uv.y;
 vec3 c=sky(uv);
 if(below>0.||tide>0.){
   vec3 under=underwater(uv,p);
   c=mix(c,under,below*(1.-tide));
   vec3 skyUp=sky(vec2(uv.x,.16+1.68*(uv.y-water))+.022);
   skyUp+=vec3(.41,.39,.28)*shine((p-vec2(-.30*min(ar,1.),.342))*4.);
   if(delta>-.03&&tide>0.){
     vec2 n=waves(vec2(p.x*1.38,delta*1.8),t);
     vec2 u=vec2(p.x*15.,delta*32.)+n*1.12;
     float ca=focus(u)+.62*focus(.74*u.yx+.16*t);
     under+=tide*(vec3(.096,.109,.063)*ca+.032*n.y);
     vec2 sp=vec2(p.x-splashAt.x,delta*.55);
     float ripple=length(sp)-splashAge*.29;
     under+=vec3(.36,.46,.48)*bell(ripple*42.)*sin(ripple*130.)*exp(-2.2*splashAge);
     under+=vec3(.24,.24,.19)*bell((delta-.034-.009*n.x)*54.);
     under+=vec3(.18,.173,.126)*bell((delta-.014-.008*n.y)*65.);
     under-=vec3(.23,.14,.09)*bell((delta-.024+.002*n.y)*140.);
   }
   vec3 atSurface=mix(skyUp,under,smoothstep(-.006,.011,delta));
   atSurface+=vec3(.62,.64,.67)*bell(delta*340.);
   c=mix(c,atSurface,tide);
 }
 if(delta>-.01&&tide<1.0&&below<1.){

   vec3 edge=pool(p,abs(delta)+.001);
   float aa=abs(sin(p.x*99.+t*.6)+3.0*sin(p.x*83.-t*1.5+delta*51.));
   edge+=vec3(1.,.98,.91)*pow(sat(1.-aa),12.)*.38*bell((delta-.022)*100.);
   c=mix(c,edge,smoothstep(-.005,.002,delta)*(1.-below)*(1.-tide));
 }
 if(uv.y<tableY+.006){
   vec2 q=p*vec2(1.1,2.85);
   vec2 n=waves(q,t);
   float ca=focus(q*13.+n*.91)+.62*focus(q.yx*18.+n);
   vec3 table=vec3(.794,.917,.958)+ca*vec3(.26,.196,.125)+.017*noise(p*410.)+.034*n.x;
   c=mix(c,table,smoothstep(-.003,.003,tableY-uv.y));
 }
 c+=finish*.19*vec3(1.,.72,.44)*bell((p.x+.38)*1.65);
 vec4 ink=texture2D(letters,uv);
 c*=1.-.155*(1.-smoothstep(.0,.14,uv.y))*(1.-finish);
 c*=1.-.10*smoothstep(.84,1.,uv.y)*below;
 c=mix(c,mix(vec3(1.),vec3(.023,.204,.426),finish),ink.a*headline);
 gl_FragColor=vec4(c+grain()*.011,1.);
}
