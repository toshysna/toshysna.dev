const surface=document.querySelector('#knot'),gl=surface.getContext('webgl2',{alpha:true,antialias:true});
function init(){
const program=gl.createProgram();
function compile(kind,source){
 const shader=gl.createShader(kind);gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
 gl.attachShader(program,shader);
}
compile(gl.VERTEX_SHADER,`
uniform vec3 angle;
out vec3 normal,axis;
out float shade;
out vec2 uv;
const float tau=6.2831853;
vec3 curve(float a){return vec3(sin(a)+2.*sin(2.*a),cos(a)-2.*cos(2.*a),-1.11*sin(3.*a));}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 turn(vec3 p){p.yz=rot(angle.x)*p.yz;p.xz=rot(angle.y)*p.xz;p.xy=rot(angle.z)*p.xy;return p;}
void main(){
 float a=tau*(float(gl_InstanceID)+float(gl_VertexID%2))/384.;
 float b=tau*float(gl_VertexID/2)/72.;
 vec3 c=curve(a),t=normalize(curve(a+.001)-curve(a-.001));
 vec3 n=normalize(cross(t,vec3(0,0,1)));
 vec3 r=cos(b)*n+sin(b)*cross(t,n);
 vec3 p=c+.79*r;
 float oc=0.;
 for(int i=0;i<32;i++){
 vec3 d=curve(float(i)*tau/32.)-p;
 oc+=max(dot(r,normalize(d)),0.)/(.25+dot(d,d));
 }
 shade=exp(-.67*oc);
 normal=turn(r);axis=turn(t);uv=vec2(a,b)/tau;
 p=turn(p);p.y+=.21;
 gl_Position=vec4(p.xy/4.04,-p.z*.14,1.);
}`);
compile(gl.FRAGMENT_SHADER,`
in vec3 normal,axis;
in float shade;
in vec2 uv;
out vec4 color;
uniform bool wire;
void main(){
 vec3 n=normalize(normal);
 vec2 grid=uv*vec2(144.,28.);
 vec2 dx=fwidth(grid);
 vec2 edge=abs(fract(grid-.5)-.5)/max(dx,vec2(.001));
 if(wire){if(min(edge.x,edge.y)>.58)discard;color=vec4(vec3(1.,.43,.11)*(.55+.55*shade),1.);return;}
 float v=uv.x*208.;
 float fade=1.-smoothstep(.2,.62,fwidth(v));
 float groove=pow(.5+.5*cos(v*6.2831853),4.)*fade;
 n=normalize(n+normalize(axis)*sin(v*6.2831853)*.33*fade);
 vec3 l=normalize(vec3(-.6,.88,.46));
 float diffuse=clamp(.38+.65*dot(n,l),0.,1.);
 vec3 col=mix(vec3(.32,.048,.009),vec3(1.15,.46,.075),diffuse);
 vec3 refl=reflect(vec3(0,0,-1),n);
 float key=pow(max(0.,dot(refl,l)),8.);
 float band=pow(max(0.,1.-abs(refl.y-.58)),14.);
 float rim=pow(1.-abs(n.z),2.);
 col+=vec3(1.,.78,.5)*(.76*key+.52*band);
 col+=vec3(1.,.36,.06)*(.84*rim+.42*pow(max(0.,dot(refl,normalize(vec3(.8,-.4,-.25)))),5.));
 col*=mix(.12,1.,shade)*(1.-.56*groove);
 color=vec4(col,1.);
}`);
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
const angle=gl.getUniformLocation(program,'angle'),wire=gl.getUniformLocation(program,'wire');
let x=.32,y=-.27,z=.34,drag,visible=true,last=0;
const pause=document.querySelector('#pause'),mesh=document.querySelector('#mesh');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniform3f(angle,x,y,z);gl.uniform1i(wire,mesh.ariaPressed==='true');
 gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,146,384);
}
function tick(time){
 if(visible&&!paused&&!drag&&time-last>40){z+=Math.min(time-last,60)*.000105;last=time;draw()}
 requestAnimationFrame(tick)
}
new ResizeObserver(()=>{surface.width=surface.height=Math.min(1200,surface.clientWidth*Math.min(devicePixelRatio,2));gl.viewport(0,0,surface.width,surface.height);draw()}).observe(surface);
new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(surface);
function label(){pause.ariaLabel=pause.title=paused?'Lancer la rotation':'Suspendre la rotation';pause.classList.toggle('paused',paused)}
pause.onclick=()=>{paused=!paused;label()};label();
mesh.onclick=()=>{mesh.ariaPressed=String(mesh.ariaPressed!=='true');draw()};
surface.onpointerdown=e=>{drag=e.pointerId+1;surface.setPointerCapture(e.pointerId)};
surface.onpointermove=e=>{if(drag===e.pointerId+1){x+=e.movementY*.011;y+=e.movementX*.011;draw()}};
surface.onlostpointercapture=()=>drag=null;
surface.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();x+=.14*((e.key==='ArrowDown')-(e.key==='ArrowUp'));y+=.14*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));draw()}};
draw();surface.parentElement.classList.add('ready');requestAnimationFrame(tick)
}
if(gl)init()
// Software rendering for browsers without WebGL2
function software(){
const ctx=surface.getContext('2d'),N=208*4,M=44,T=2*Math.PI;
const {sin,cos,hypot,max,min,exp}=Math;
const curve=a=>[sin(a)+2*sin(2*a),cos(a)-2*cos(2*a),-1.11*sin(3*a)];
const pts=[],px=[],py=[],pz=[],colors=[],sample=Array.from({length:36},(_,i)=>curve(i*T/36));
for(let i=0;i<N;i++){
 let a=T*i/N,[u,v,w]=curve(a),h=cos(a)+4*cos(2*a),j=-sin(a)+4*sin(2*a),k=-3.33*cos(3*a),len=hypot(h,j,k),r=hypot(h,j);
 h/=len;j/=len;k/=len;r/=len;
 for(let m=0;m<M;m++){
 let b=T*m/M,nx=(j*cos(b)+k*h*sin(b))/r,ny=(-h*cos(b)+k*j*sin(b))/r,nz=-r*sin(b);
 let x=u+.79*nx,y=v+.79*ny,z=w+.79*nz,oc=0;
 for(let [X,Y,Z] of sample){X-=x;Y-=y;Z-=z;let dist=X*X+Y*Y+Z*Z;oc+=max(0,X*nx+Y*ny+Z*nz)/Math.sqrt(dist)/(.25+dist)}
 let f=[0,.31,0,-.31][i%4],l=1/Math.sqrt(1+f*f);
 pts.push([x,y,z,(nx+f*h)*l,(ny+f*j)*l,(nz+f*k)*l,exp(-.54*oc)*(i%4===0?.48:1)])
 }
}
let x=.32,y=-.27,z=.34,drag,visible=true,last=0;
const pause=document.querySelector('#pause'),mesh=document.querySelector('#mesh');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let size,frame,depth,data;
function triangle(a,b,c,lines){
 const ax=px[a],ay=py[a],bx=px[b],by=py[b],cx=px[c],cy=py[c],abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay;
 const det=abx*acy-aby*acx;
 if(det<=0)return;
 let x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(size-1,max(ax,bx,cx)),y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(size-1,max(ay,by,cy));
 let A=colors[a],B=colors[b],C=colors[c];
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
 let v=((i-ax)*acy-(j-ay)*acx)/det,w=((j-ay)*abx-(i-ax)*aby)/det,u=1-v-w;
 if(v<-.001||w<-.001||u<-.001)continue;
 let t=j*size+i,d=pz[a]*u+pz[b]*v+pz[c]*w;
 if(depth[t]>=d)continue;
 depth[t]=d;t*=4;
 if(lines){let edge=v<.085||w<.085;data[t]=edge?255:24;data[t+1]=edge?135:16;data[t+2]=edge?46:10}
 else for(let q=0;q<3;q++)data[t+q]=u*A[q]+v*B[q]+w*C[q];
 data[t+3]=255
 }
}
function draw(){
 const sx=sin(x),cx=cos(x),sy=sin(y),cy=cos(y),sz=sin(z),cz=cos(z),scale=size/8.08;
 const lines=mesh.ariaPressed==='true',step=lines?8:1;
 depth.fill(-10);data.fill(0);
 for(let i=0;i<N;i+=step)for(let j=0;j<M;j++){
 let a=i*M+j,p=pts[a];
 let vy=p[1]*cx-p[2]*sx,vz=p[1]*sx+p[2]*cx,vx=p[0]*cy-vz*sy;
 px[a]=size*.5+scale*(cz*vx-sz*vy);py[a]=size*.5-scale*(sz*vx+cz*vy+.21);pz[a]=p[0]*sy+vz*cy;
 let ny=p[4]*cx-p[5]*sx,nz=p[4]*sx+p[5]*cx,nx=p[3]*cy-nz*sy;
 nz=p[3]*sy+nz*cy;
 let X=nx*cz-ny*sz,Y=nx*sz+ny*cz;
 let light=max(0,.35+.65*(-.52*X+.76*Y+.4*nz)),rim=(1-Math.abs(nz))**2;
 let spec=.83*max(0,2*nz*(-.52*X+.76*Y+.4*nz)-.4)**9+.42*max(0,1-Math.abs(2*Y*nz-.58))**13;
 let ao=p[6]*255;
 colors[a]=[(.37+.88*light+spec+rim)*ao,(.055+.42*light+.76*spec+.38*rim)*ao,(.009+.072*light+.53*spec+.075*rim)*ao];
 }
 for(let i=0;i<N;i+=step)for(let j=0;j<M;j++){
 let k=(i+step)%N,l=(j+1)%M,a=i*M+j,b=k*M+j,c=i*M+l,d=k*M+l;
 triangle(a,b,c,lines);triangle(d,c,b,lines)
 }
 ctx.putImageData(frame,0,0)
}
function tick(time){
 if(visible&&!paused&&!drag&&time-last>55){z+=Math.min(time-last,60)*.000105;last=time;draw()}
 requestAnimationFrame(tick)
}
new ResizeObserver(()=>{surface.width=surface.height=size=Math.min(850,Math.ceil(surface.clientWidth*1.55));frame=ctx.createImageData(size,size);data=frame.data;depth=new Float32Array(size*size);draw()}).observe(surface);
new IntersectionObserver(es=>visible=es[0].isIntersecting).observe(surface);
function label(){pause.ariaLabel=pause.title=paused?'Lancer la rotation':'Suspendre la rotation';pause.classList.toggle('paused',paused)}
pause.onclick=()=>{paused=!paused;label()};label();
mesh.onclick=()=>{mesh.ariaPressed=String(mesh.ariaPressed!=='true');draw()};
surface.onpointerdown=e=>{drag=e.pointerId+1;surface.setPointerCapture(e.pointerId)};
surface.onpointermove=e=>{if(drag===e.pointerId+1){x+=e.movementY*.011;y+=e.movementX*.011;draw()}};
surface.onlostpointercapture=()=>drag=null;
surface.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();x+=.14*((e.key==='ArrowDown')-(e.key==='ArrowUp'));y+=.14*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));draw()}};
size=surface.width=surface.height=600;frame=ctx.createImageData(size,size);data=frame.data;depth=new Float32Array(size*size);draw();surface.parentElement.classList.add('ready');requestAnimationFrame(tick)
}
if(!gl)software()
