// Sombreadores: mueven el camión (ruedas, salto, giro) y pintan la luz del estadio.
var vs = `attribute vec3 pos,norm,col;attribute float part;
uniform vec3 eye,forward,side,up,car;uniform float aspect,wheel,pitch,yaw;
varying vec3 color,N,W;varying float depth;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){vec3 p=pos,n=norm;
if(part>=0.){
 if(part>0.){float x=part<3.?-1.62:1.62;p.x-=x;p.xz=rot(wheel)*p.xz;p.x+=x;n.xz=rot(wheel)*n.xz;}
 p.xz=rot(-pitch)*p.xz;n.xz=rot(-pitch)*n.xz;p.xy=rot(yaw)*p.xy;n.xy=rot(yaw)*n.xy;p+=car;}
 W=p;N=n;color=col;vec3 d=p-eye;depth=dot(d,forward);float focal=min(1.87,aspect*2.35);
 gl_Position=vec4(dot(d,side)*focal/aspect,dot(d,up)*focal,depth*1.0004-.32,depth);}`;

var fs = `precision highp float;varying vec3 color,N,W;varying float depth;uniform vec3 eye,car;uniform float yaw,paint;
void main(){vec3 n=normalize(N);vec3 l=normalize(vec3(-.38,-.58,1.));float lum=.56+.53*max(0.,dot(n,l))+.1*n.z;
vec3 albedo=color;
if(paint>0.5 && color.r>0.45 && color.r>color.g+0.12 && color.r>color.b+0.12){
 if(paint<1.5) albedo=vec3(.96,.76,.08);
 else if(paint<2.5) albedo=vec3(.16,.4,.95);
 else albedo=vec3(.12,.64,.3);
}
vec3 c=albedo*lum;
if(W.z<.015){float g=fract(sin(dot(floor(W.xy*14.),vec2(12.9898,78.233)))*43758.545);c*=.88+.15*g+.045*sin(W.y*8.);vec2 delta=W.xy-car.xy;float cs=cos(yaw),sn=sin(yaw);vec2 local=vec2(cs*delta.x+sn*delta.y,-sn*delta.x+cs*delta.y);c*=1.-.55*exp(-dot(local/vec2(2.75,1.98),local/vec2(2.75,1.98)));}
else{c+=.36*pow(max(0.,dot(n,normalize(l+normalize(eye-W)))),26.);if(color.r>.96&&color.g>.66&&color.b<.26)c+=vec3(.25,.16,.02);}
gl_FragColor=vec4(mix(c,vec3(.98,.83,.69),smoothstep(22.,155.,depth)),1.);}`;
