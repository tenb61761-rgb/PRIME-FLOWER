import * as THREE from 'three';

const vertexShader = `
attribute vec4 aP, aR;   // aP: u, v, угол, слой
attribute float aG;      // 0 лепестки, 1 ядро, 2 пыль, 3 искры
uniform float uT, uScale;
varying vec3 vC; varying float vA;
float ease(float a, float b){ return smoothstep(a, b, uT); }
void main(){
  float u=aP.x, v=aP.y, a=aP.z, l=aP.w;
  float open = ease(5.+l*.35, 8.5+l*.45);
  vec3 p, c; float born, alpha=1.;
  if(aG<.5){
    float el = mix(1.45, .12+l*.4, open) + sin(uT*.6+l)*.025*open;
    float bend = el + mix(-.5, .65-l*.3, open)*u*.6;
    float len = 3.3-l*.7;
    float w = pow(max(sin(3.14159*pow(u,.8)),0.),.9)*(.82-l*.14)*(1.-.2*u);
    a += .22*u*u;
    float r = len*u*cos(bend), side = v*w*mix(.35,1.,open);
    p = vec3(cos(a)*r - sin(a)*side, len*u*sin(bend) + v*v*w*.4 + l*.08, sin(a)*r + cos(a)*side);
    p += (aR.xyz-.5)*.035;
    c = mix(vec3(.22,.04,.55), vec3(.08,.3,1.), smoothstep(.1,.55,u));
    c = mix(c, vec3(.35,.8,1.), smoothstep(.55,.95,u));
    float edge = max(smoothstep(.82,1.,abs(v)), 1.-smoothstep(0.,.07,abs(v)));
    c = mix(c, vec3(.75,.82,1.), edge*.7); alpha = .3+edge*.55;
    born = 3.2 + l*.5 + u*1.2;
  } else if(aG<1.5){
    float y=aR.y*2.-1., t=aR.x*6.283+uT*.25, s=sqrt(1.-y*y);
    float rad=.34*(.6+.4*aR.z)*(1.+.06*sin(uT*1.6));
    p = vec3(cos(t)*s, y*.7, sin(t)*s)*rad + vec3(0,.28,0);
    c = mix(vec3(.4,.2,1.), vec3(.8,.95,1.), aR.w); born=2.+aR.w; alpha=.6;
  } else {
    bool dust = aG<2.5;
    float t = aR.x*6.283 + uT*(dust?.012:.12)*(.5+aR.w);
    float rad = dust? 4.+aR.y*11. : 1.+aR.y*3.;
    float h = dust? (aR.z-.5)*12. : aR.z*2.8-.5 + sin(uT*.5+aR.w*6.)*.2;
    p = vec3(cos(t)*rad, h, sin(t)*rad);
    c = mix(vec3(.25,.15,.7), vec3(.7,.85,1.), aR.w*aR.w);
    born = dust? aR.z*1.5 : 6.+aR.w*3.; alpha = dust?.5:.8;
  }
  float g = ease(born, born+2.2);
  vec3 q = mix(position, p, g);
  q.xz += vec2(sin(uT+aR.x*30.), cos(uT+aR.y*30.))*.012;
  float appear = ease(aR.w*1.5, aR.w*1.5+1.);
  vec4 mv = modelViewMatrix*vec4(q,1.);
  gl_Position = projectionMatrix*mv;
  float big = step(.97, aR.z);
  gl_PointSize = (.022 + aR.y*.025 + big*.05)*uScale/-mv.z;
  vC = c*(.8+.35*sin(uT*(.7+aR.x*2.)+aR.y*20.));
  vA = alpha*appear;
}`;

const fragmentShader = `
varying vec3 vC; varying float vA;
void main(){
  float d = length(gl_PointCoord-.5);
  if(d>.5) discard;
  gl_FragColor = vec4(vC, vA*pow(1.-d*2.,1.6));
  #include <colorspace_fragment>
}`;

export function createParticles(low) {
  const k = low ? 0.4 : 1;
  const groups = [[36000, 0], [3500, 1], [3000, 2], [600, 3]].map(([n, g]) => [Math.floor(n * k), g]);
  const total = groups.reduce((s, [n]) => s + n, 0);
  const pos = new Float32Array(total * 3), P = new Float32Array(total * 4);
  const R = new Float32Array(total * 4), G = new Float32Array(total);
  const layers = [8, 7, 5];
  let i = 0;
  for (const [n, g] of groups) for (let j = 0; j < n; j++, i++) {
    const l = j % 3, petal = Math.floor(Math.random() * layers[l]);
    const angle = (petal / layers[l]) * Math.PI * 2 + l * 0.4 + Math.sin(petal * 7 + l) * 0.08;
    const e = Math.random();
    const v = e < 0.18 ? (e < 0.09 ? -1 : 1) : e < 0.25 ? 0 : Math.random() * 2 - 1;
    P.set([Math.random(), v, angle, l], i * 4);
    R.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    pos.set([(Math.random() - 0.5) * 18, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 18], i * 3);
    G[i] = g;
  }
  const geometry = new THREE.BufferGeometry();
  for (const [name, arr, size] of [['position', pos, 3], ['aP', P, 4], ['aR', R, 4], ['aG', G, 1]])
    geometry.setAttribute(name, new THREE.BufferAttribute(arr, size));
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uScale: { value: 800 } }
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
