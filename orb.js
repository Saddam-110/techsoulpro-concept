// Voice orb: custom GLSL shader sphere that breathes with noise and reacts to the real call audio.
import * as THREE from "three";

const canvas = document.getElementById("orb");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
camera.position.z = 6;

const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const uniforms = { uTime: { value: 0 }, uAmp: { value: 0 }, uHover: { value: 0 } };

const orb = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.5, 64),
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uAmp; uniform float uHover;
      varying vec3 vNormal; varying vec3 vView; varying float vN;
      ${noise}
      void main(){
        float n = snoise(normal * 1.6 + uTime * 0.35);
        float spikes = snoise(normal * 4.0 + uTime * 1.2) * uAmp;
        float d = n * (0.12 + uHover * 0.08) + spikes * 0.35;
        vN = n + spikes;
        vec3 p = position + normal * d;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uAmp;
      varying vec3 vNormal; varying vec3 vView; varying float vN;
      void main(){
        float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.2);
        vec3 azure = vec3(0.184, 0.776, 1.0);
        vec3 blue = vec3(0.10, 0.55, 1.0);
        vec3 violet = vec3(0.48, 0.42, 1.0);
        vec3 col = mix(blue, azure, smoothstep(-0.6, 0.8, vN));
        col = mix(col, violet, smoothstep(0.3, 1.0, vNormal.y * 0.5 + 0.5) * 0.45);
        vec3 core = col * (0.18 + 0.25 * smoothstep(-0.5, 1.0, vN));
        vec3 rim = col * fres * (1.6 + uAmp * 2.0);
        gl_FragColor = vec4(core + rim, 0.92);
      }`,
    transparent: true,
  })
);
scene.add(orb);

// Orbiting particle halo
const N = 900, hp = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  const a = Math.random() * Math.PI * 2, r = 2.0 + Math.random() * 0.9, y = (Math.random() - 0.5) * 0.5;
  hp.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
}
const halo = new THREE.Points(
  new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(hp, 3)),
  new THREE.PointsMaterial({ color: 0x2fc6ff, size: 0.02, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })
);
halo.rotation.x = 0.35;
scene.add(halo);

function resize() {
  const s = canvas.clientWidth;
  renderer.setSize(s, canvas.clientHeight, false);
  camera.aspect = s / canvas.clientHeight;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

let hover = 0, mx = 0, my = 0, visible = true;
canvas.addEventListener("pointerenter", () => (hover = 1));
canvas.addEventListener("pointerleave", () => (hover = 0));
addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

const clock = new THREE.Clock();
(function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const t = clock.getElapsedTime();
  const level = window.saraLevel || 0; // 0..1 from the audio analyser in main.js
  uniforms.uTime.value = t;
  uniforms.uAmp.value += (level - uniforms.uAmp.value) * 0.25;
  uniforms.uHover.value += (hover - uniforms.uHover.value) * 0.05;
  orb.rotation.y += 0.003 + level * 0.02;
  orb.rotation.x += (my * 0.5 - orb.rotation.x) * 0.05;
  orb.position.x += (mx * 0.4 - orb.position.x) * 0.05;
  halo.rotation.y = t * 0.08 + level;
  const s = 1 + level * 0.12;
  orb.scale.setScalar(s);
  renderer.render(scene, camera);
})();
