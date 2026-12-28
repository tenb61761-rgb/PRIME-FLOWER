import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createParticles } from './particles.js';

export function createScene(canvas) {
  const low = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 4) <= 4;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.25 : 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020108);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const flower = createParticles(low);
  scene.add(flower);

  // Ядро: кристалл, освещённый точечными источниками, и мягкий ореол
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0),
    new THREE.MeshStandardMaterial({ color: 0xaab4ff, metalness: 0.7, roughness: 0.25, flatShading: true }));
  core.position.y = 0.28;
  const blue = new THREE.PointLight(0x3d63ff, 8); blue.position.set(1, 1, 1);
  const violet = new THREE.PointLight(0x9a4dff, 8); violet.position.set(-1, 0.2, -1);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), grad = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(120,140,255,.55)'); grad.addColorStop(1, 'rgba(60,20,160,0)');
  x.fillStyle = grad; x.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = 0.28;
  scene.add(core, blue, violet, halo);

  // PRIME AWAKENING: орбиты и дальние звёзды, проявляющиеся в особом режиме
  const awakeningGroup = new THREE.Group();
  const orbitMaterials = [];
  [3.55, 4.25, 4.95].forEach((radius, i) => {
    const material = new THREE.MeshBasicMaterial({
      color: [0x6688ff, 0xa16bff, 0x7bdcff][i],
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.009, 6, 180), material);
    orbit.rotation.x = [0.16, 0.82, 1.38][i];
    orbit.rotation.y = [0.2, -0.5, 0.7][i];
    orbit.userData.speed = [0.12, -0.085, 0.055][i];
    awakeningGroup.add(orbit);
    orbitMaterials.push(material);
  });
  const starCount = low ? 650 : 2200;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const radius = 8 + Math.random() * 20;
    const angle = Math.random() * Math.PI * 2;
    starPositions[i * 3] = Math.cos(angle) * radius;
    starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
    starPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMaterial = new THREE.PointsMaterial({
    color: 0x9daaff, size: low ? 0.028 : 0.038,
    transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const awakeningStars = new THREE.Points(starGeometry, starMaterial);
  awakeningGroup.add(awakeningStars);

  // Второй слой: мелкие далёкие звёзды с холодными оттенками
  const deepStarCount = low ? 420 : 1500;
  const deepStarPositions = new Float32Array(deepStarCount * 3);
  for (let i = 0; i < deepStarCount; i++) {
    const radius = 18 + Math.random() * 24;
    const angle = Math.random() * Math.PI * 2;
    deepStarPositions[i * 3] = Math.cos(angle) * radius;
    deepStarPositions[i * 3 + 1] = (Math.random() - 0.5) * 26;
    deepStarPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const deepStarGeometry = new THREE.BufferGeometry();
  deepStarGeometry.setAttribute('position', new THREE.BufferAttribute(deepStarPositions, 3));
  const deepStarMaterial = new THREE.PointsMaterial({
    color: 0x829dff, size: low ? 0.022 : 0.028,
    transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const deepStars = new THREE.Points(deepStarGeometry, deepStarMaterial);
  awakeningGroup.add(deepStars);

  // Несколько крупных мерцающих звёзд на переднем и среднем плане
  const brightStarCount = low ? 18 : 42;
  const brightStarPositions = new Float32Array(brightStarCount * 3);
  for (let i = 0; i < brightStarCount; i++) {
    const radius = 9 + Math.random() * 17;
    const angle = Math.random() * Math.PI * 2;
    brightStarPositions[i * 3] = Math.cos(angle) * radius;
    brightStarPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
    brightStarPositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const brightStarGeometry = new THREE.BufferGeometry();
  brightStarGeometry.setAttribute('position', new THREE.BufferAttribute(brightStarPositions, 3));
  const brightStarMaterial = new THREE.PointsMaterial({
    color: 0xd9e3ff, size: low ? 0.075 : 0.095,
    transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const brightStars = new THREE.Points(brightStarGeometry, brightStarMaterial);
  awakeningGroup.add(brightStars);
  // Далёкая спиральная галактика из звёздных рукавов
  const galaxy = new THREE.Group();
  galaxy.position.set(0, 4.1, -13.5);
  galaxy.rotation.set(0.32, -0.18, -0.22);
  const galaxyCount = low ? 720 : 1900;
  const galaxyPositions = new Float32Array(galaxyCount * 3);
  const galaxyColors = new Float32Array(galaxyCount * 3);
  const galaxyArms = 3;
  for (let i = 0; i < galaxyCount; i++) {
    const arm = i % galaxyArms;
    const radius = Math.pow(Math.random(), 0.72) * 5.1;
    const angle = arm * Math.PI * 2 / galaxyArms + radius * 1.05 + (Math.random() - 0.5) * 0.48;
    const spread = 0.08 + radius * 0.055;
    galaxyPositions[i * 3] = Math.cos(angle) * radius + (Math.random() - 0.5) * spread;
    galaxyPositions[i * 3 + 1] = (Math.random() - 0.5) * (0.12 + radius * 0.035);
    galaxyPositions[i * 3 + 2] = Math.sin(angle) * radius + (Math.random() - 0.5) * spread;
    const color = new THREE.Color().setHSL(0.68 + Math.random() * 0.13, 0.78, 0.58 + Math.random() * 0.28);
    const fade = 0.72 + (1 - radius / 5.1) * 0.28;
    galaxyColors[i * 3] = color.r * fade;
    galaxyColors[i * 3 + 1] = color.g * fade;
    galaxyColors[i * 3 + 2] = color.b * fade;
  }
  const galaxyGeometry = new THREE.BufferGeometry();
  galaxyGeometry.setAttribute('position', new THREE.BufferAttribute(galaxyPositions, 3));
  galaxyGeometry.setAttribute('color', new THREE.BufferAttribute(galaxyColors, 3));
  const galaxyMaterial = new THREE.PointsMaterial({
    size: low ? 0.045 : 0.055, vertexColors: true, transparent: true,
    opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const galaxyStars = new THREE.Points(galaxyGeometry, galaxyMaterial);
  galaxy.add(galaxyStars);
  const galaxyCoreCanvas = document.createElement('canvas');
  galaxyCoreCanvas.width = galaxyCoreCanvas.height = 128;
  const galaxyCtx = galaxyCoreCanvas.getContext('2d');
  const galaxyGlow = galaxyCtx.createRadialGradient(64, 64, 1, 64, 64, 64);
  galaxyGlow.addColorStop(0, 'rgba(245,230,255,.9)');
  galaxyGlow.addColorStop(0.12, 'rgba(175,145,255,.55)');
  galaxyGlow.addColorStop(0.42, 'rgba(95,95,255,.18)');
  galaxyGlow.addColorStop(1, 'rgba(50,35,150,0)');
  galaxyCtx.fillStyle = galaxyGlow;
  galaxyCtx.fillRect(0, 0, 128, 128);
  const galaxyCore = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(galaxyCoreCanvas), transparent: true,
    opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  galaxyCore.scale.set(3.4, 3.4, 1);
  galaxy.add(galaxyCore);
  awakeningGroup.add(galaxy);

  scene.add(awakeningGroup);

  // Восемь планет вокруг цветка-звезды. Масштабы стилизованы для красивой композиции.
  const solarSystem = new THREE.Group();
  const planets = [];
  const planetData = [
    { name: 'Mercury', radius: 3.75, size: 0.075, color: 0xb9aaa0, glow: 0x75665e, speed: 0.62, phase: 0.4, tilt: 0.025 },
    { name: 'Venus',   radius: 4.25, size: 0.13,  color: 0xe8bd78, glow: 0x9a6937, speed: 0.46, phase: 2.1, tilt: 0.045 },
    { name: 'Earth',   radius: 4.8,  size: 0.14,  color: 0x4c91ff, glow: 0x174aaf, speed: 0.36, phase: 3.5, tilt: 0.065 },
    { name: 'Mars',    radius: 5.35, size: 0.105, color: 0xd86e4c, glow: 0x87351e, speed: 0.29, phase: 1.3, tilt: 0.035 },
    { name: 'Jupiter', radius: 5.95, size: 0.27,  color: 0xd8b18b, glow: 0x8b6345, speed: 0.21, phase: 4.6, tilt: 0.055 },
    { name: 'Saturn',  radius: 6.65, size: 0.22,  color: 0xe3d09a, glow: 0x958052, speed: 0.17, phase: 5.4, tilt: 0.075 },
    { name: 'Uranus',  radius: 7.25, size: 0.17,  color: 0x82dce7, glow: 0x347e91, speed: 0.13, phase: 2.8, tilt: 0.04 },
    { name: 'Neptune', radius: 7.85, size: 0.17,  color: 0x527cff, glow: 0x233eaa, speed: 0.105, phase: 0.9, tilt: 0.06 }
  ];
  const planetOrbitMaterials = [];
  planetData.forEach((data, i) => {
    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: i % 2 ? 0x7e78ff : 0x5b9dff,
      transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const orbitPath = new THREE.Mesh(
      new THREE.TorusGeometry(data.radius, 0.006, 5, 160), orbitMaterial
    );
    orbitPath.rotation.x = Math.PI / 2 + data.tilt;
    orbitPath.rotation.z = (i - 3.5) * 0.012;
    solarSystem.add(orbitPath);
    planetOrbitMaterials.push(orbitMaterial);

    const material = new THREE.MeshStandardMaterial({
      color: data.color, emissive: data.glow, emissiveIntensity: 0.42,
      roughness: 0.72, metalness: 0.08
    });
    const planet = new THREE.Mesh(new THREE.SphereGeometry(data.size, 20, 16), material);
    planet.userData.name = data.name;
    solarSystem.add(planet);
    if (data.name === 'Saturn') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(data.size * 1.35, data.size * 2.05, 48),
        new THREE.MeshBasicMaterial({ color: 0xc9b58b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      ring.rotation.x = Math.PI / 2.35;
      planet.add(ring);
    }
    planets.push({ mesh: planet, ...data });
  });
  solarSystem.visible = false;
  scene.add(solarSystem);


  // Чёрные дыры: тёмные сингулярности с многослойными аккреционными дисками
  const blackHoles = [];
  function createBlackHole(position, scale, tint) {
    const group = new THREE.Group();
    group.position.copy(position);
    group.scale.setScalar(scale);
    group.add(new THREE.Mesh(new THREE.SphereGeometry(0.48, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x000008 })));
    const diskMaterials = [];
    [
      { radius: 0.72, tube: 0.105, color: tint, opacity: 0.78 },
      { radius: 0.91, tube: 0.045, color: 0x8d6bff, opacity: 0.48 },
      { radius: 1.12, tube: 0.018, color: 0x65baff, opacity: 0.32 }
    ].forEach((d, i) => {
      const material = new THREE.MeshBasicMaterial({ color: d.color, transparent: true,
        opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(d.radius, d.tube, 8, 120), material);
      ring.rotation.x = Math.PI / 2 + (i - 1) * 0.12;
      ring.rotation.z = (i - 1) * 0.16;
      group.add(ring);
      diskMaterials.push({ material, opacity: d.opacity });
    });
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.022, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0xc5b8ff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    lens.rotation.x = Math.PI / 2;
    group.add(lens);

    // Полярные релятивистские джеты — два световых выброса над и под диском
    const jets = [];
    [1, -1].forEach((direction, j) => {
      const jetMaterial = new THREE.MeshBasicMaterial({
        color: j ? 0x6b8dff : 0xb49aff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.13, 1.65, 12, 1, true), jetMaterial);
      jet.position.y = direction * 1.18;
      jet.rotation.x = direction < 0 ? Math.PI : 0;
      group.add(jet);
      jets.push(jet);
    });

    // Световые дуги вокруг горизонта событий — визуальная иллюзия линзирования
    const lensingArcs = [];
    [1.34, 1.48].forEach((radius, j) => {
      const arcMaterial = new THREE.MeshBasicMaterial({
        color: j ? 0x5f9dff : 0xc19aff, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, j ? 0.012 : 0.022, 6, 128), arcMaterial);
      arc.rotation.x = Math.PI / 2 + (j ? 0.22 : -0.14);
      arc.rotation.z = j * 0.35;
      group.add(arc);
      lensingArcs.push(arc);
    });

    // Поток раскалённой материи, закручивающийся к горизонту событий
    const flowCount = low ? 48 : 96;
    const flowPositions = new Float32Array(flowCount * 3);
    const flowAngles = new Float32Array(flowCount);
    const flowRadii = new Float32Array(flowCount);
    const flowHeights = new Float32Array(flowCount);
    for (let p = 0; p < flowCount; p++) {
      flowAngles[p] = Math.random() * Math.PI * 2;
      flowRadii[p] = 0.68 + Math.random() * 0.58;
      flowHeights[p] = (Math.random() - 0.5) * 0.12;
      flowPositions[p * 3] = Math.cos(flowAngles[p]) * flowRadii[p];
      flowPositions[p * 3 + 1] = flowHeights[p];
      flowPositions[p * 3 + 2] = Math.sin(flowAngles[p]) * flowRadii[p];
    }
    const flowGeometry = new THREE.BufferGeometry();
    flowGeometry.setAttribute('position', new THREE.BufferAttribute(flowPositions, 3));
    const flowMaterial = new THREE.PointsMaterial({
      color: tint, size: low ? 0.035 : 0.045, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const matterFlow = new THREE.Points(flowGeometry, flowMaterial);
    group.add(matterFlow);

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = glowCanvas.height = 128;
    const ctx = glowCanvas.getContext('2d');
    const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    glow.addColorStop(0, 'rgba(120,90,255,.22)');
    glow.addColorStop(0.35, 'rgba(65,100,255,.12)');
    glow.addColorStop(1, 'rgba(20,10,70,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 128, 128);
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    aura.scale.set(4.8, 4.8, 1);
    group.add(aura);
    awakeningGroup.add(group);
    blackHoles.push({ group, diskMaterials, lens, aura, jets, lensingArcs, matterFlow, flowAngles, flowRadii, flowHeights });
  }
  createBlackHole(new THREE.Vector3(-8.1, 1.05, -4.2), 1.05, 0x9a6cff);
  createBlackHole(new THREE.Vector3(8.0, -0.9, -3.8), 0.68, 0x55baff);

  // Процедурные фиолетово-синие туманности на заднем плане
  const nebulaSprites = [];
  [
    { x: -5.5, y: 2.8, z: -8, color: '105,75,255', size: 8 },
    { x: 5.8, y: -2.4, z: -9, color: '45,125,255', size: 7 },
    { x: 0.5, y: 4.5, z: -11, color: '175,65,220', size: 9 }
  ].forEach(n => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, `rgba(${n.color},.2)`);
    g.addColorStop(0.38, `rgba(${n.color},.09)`);
    g.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas),
      transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set(n.x, n.y, n.z);
    sprite.scale.set(n.size, n.size * 0.72, 1);
    awakeningGroup.add(sprite);
    nebulaSprites.push(sprite);
  });

  // Кометы с короткими светящимися хвостами
  const comets = [];
  for (let i = 0; i < 3; i++) {
    const comet = new THREE.Group();
    comet.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xd8e7ff })));
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.8, 8),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x9c7bff : 0x75baff,
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.4;
    comet.add(tail);
    comet.userData.phase = i * 2.1;
    comet.userData.tail = tail;
    awakeningGroup.add(comet);
    comets.push(comet);
  }

  let awakening = false, awakeningMix = 0, charge = 0, burst = 0;
  let holdStart = 0, holdTimer = 0, charging = false;

  // Световая волна, возникающая при нажатии на цветок
  const ripple = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x8c9bff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  ripple.position.y = 0.28;
  ripple.rotation.x = Math.PI / 2;
  ripple.scale.setScalar(0.01);
  scene.add(ripple);
  let rippleTime = 10, lastTap = 0, tapCount = 0;
  const secret = document.getElementById('secret');
  const pointer = new THREE.Vector2();
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1, -((e.clientY-r.top)/r.height*2-1));
    blue.position.x = 1 + pointer.x * 0.7;
    blue.position.y = 1 + pointer.y * 0.5;
    violet.position.x = -1 + pointer.x * 0.35;
  });
  canvas.addEventListener('click', () => {
    rippleTime = 0;
    ripple.scale.setScalar(0.01);
    ripple.material.opacity = 0.9;
    const now = performance.now();
    tapCount = now - lastTap < 650 ? tapCount + 1 : 1;
    lastTap = now;
    if (tapCount >= 3) {
      secret?.classList.add('show');
      tapCount = 0;
    }
  });
  secret?.addEventListener('click', () => secret.classList.remove('show'));

  canvas.addEventListener('pointerdown', () => {
    holdStart = performance.now();
    charging = false;
    holdTimer = window.setTimeout(() => { charging = true; }, 420);
  });
  const releaseCharge = () => {
    window.clearTimeout(holdTimer);
    if (charging && performance.now() - holdStart >= 420) {
      burst = 1;
      rippleTime = 0;
      ripple.scale.setScalar(0.01);
      ripple.material.opacity = 1;
    }
    charging = false;
  };
  canvas.addEventListener('pointerup', releaseCharge);
  canvas.addEventListener('pointercancel', releaseCharge);

  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, enablePan: false, minDistance: 4, maxDistance: 18,
    minPolarAngle: 0.15, maxPolarAngle: 1.75, autoRotateSpeed: 0.5 });
  const target = new THREE.Vector3(0, 0.7, 0), home = new THREE.Vector3();
  let returning = false, idle = 9, time = 0;
  controls.addEventListener('start', () => { returning = false; idle = 0; });

  let composer = null, bloom = null;
  if (!low) try {
    composer = new EffectComposer(renderer);
    bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.65, 0.5, 0.3);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloom); composer.addPass(new OutputPass());
  } catch (e) { console.warn('Bloom отключён', e); composer = null; }

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false); composer?.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    flower.material.uniforms.uScale.value = h * renderer.getPixelRatio() * 1.2;
    const d = 9.5 * Math.max(1, 0.95 / camera.aspect);
    home.set(0, d * 0.55, d * 0.84).add(target);
  }
  function reset() { returning = true; idle = 0; }
  addEventListener('resize', resize);
  resize(); camera.position.copy(home); controls.target.copy(target); controls.update();

  const clock = new THREE.Clock();
  let running = false;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (running) time += dt;
    idle += dt;
    flower.material.uniforms.uT.value = time;
    const grow = THREE.MathUtils.smoothstep(time, 2.5, 4.5);
    core.scale.setScalar(grow * (1 + Math.sin(time * 1.6) * 0.06));
    core.rotation.y += dt * 0.4;
    halo.scale.setScalar(0.01 + grow * (1.9 + Math.sin(time * 1.6) * 0.15));
    const targetMix = awakening ? 1 : 0;
    awakeningMix += (targetMix - awakeningMix) * (1 - Math.exp(-2.2 * dt));
    awakeningGroup.visible = awakeningMix > 0.005;
    awakeningGroup.rotation.y += dt * (calm ? 0.025 : 0.12) * awakeningMix;
    awakeningGroup.rotation.x = Math.sin(time * 0.18) * 0.06 * awakeningMix;
    orbitMaterials.forEach((material, i) => {
      material.opacity = awakeningMix * (0.22 + 0.12 * Math.sin(time * 1.4 + i));
    });
    starMaterial.opacity = awakeningMix * (0.64 + 0.08 * Math.sin(time * 0.7));
    deepStarMaterial.opacity = awakeningMix * (0.48 + 0.08 * Math.sin(time * 0.43 + 1.7));
    brightStarMaterial.opacity = awakeningMix * (0.62 + 0.22 * Math.sin(time * 1.25));
    galaxy.rotation.y += dt * (calm ? 0.008 : 0.022) * awakeningMix;
    galaxy.rotation.z = -0.22 + Math.sin(time * 0.16) * 0.035 * awakeningMix;
    galaxyMaterial.opacity = awakeningMix * (0.72 + 0.08 * Math.sin(time * 0.8));
    galaxyCore.material.opacity = awakeningMix * (0.62 + 0.14 * Math.sin(time * 1.1));
    solarSystem.visible = awakeningMix > 0.005;
    solarSystem.rotation.y = time * (calm ? 0.008 : 0.018) * awakeningMix;
    planets.forEach((planet, i) => {
      const angle = planet.phase + time * planet.speed * (calm ? 0.25 : 1);
      planet.mesh.position.set(
        Math.cos(angle) * planet.radius,
        0.28 + Math.sin(angle) * planet.radius * planet.tilt,
        Math.sin(angle) * planet.radius
      );
      planet.mesh.rotation.y += dt * (0.18 + i * 0.025);
    });
    planetOrbitMaterials.forEach(material => {
      material.opacity = awakeningMix * 0.3;
    });
    blackHoles.forEach((hole, i) => {
      hole.group.rotation.y += dt * (i ? -0.16 : 0.11) * awakeningMix;
      hole.group.rotation.z = Math.sin(time * 0.32 + i) * 0.08 * awakeningMix;
      hole.diskMaterials.forEach(({ material, opacity }, j) => {
        material.opacity = awakeningMix * opacity * (0.82 + 0.18 * Math.sin(time * 1.7 + j + i));
      });
      hole.lens.material.opacity = awakeningMix * (0.32 + 0.12 * Math.sin(time * 2 + i));
      hole.aura.material.opacity = awakeningMix * 0.9;
      hole.jets.forEach((jet, j) => {
        jet.material.opacity = awakeningMix * (0.24 + 0.12 * Math.sin(time * 2.1 + j + i));
        jet.scale.x = jet.scale.z = 0.82 + 0.12 * Math.sin(time * 1.8 + j);
      });
      hole.lensingArcs.forEach((arc, j) => {
        arc.material.opacity = awakeningMix * (0.28 + 0.16 * Math.sin(time * 1.5 + j + i));
        arc.rotation.y += dt * (j ? -0.08 : 0.12);
      });
      const positions = hole.matterFlow.geometry.attributes.position.array;
      for (let p = 0; p < hole.flowAngles.length; p++) {
        const a = hole.flowAngles[p] + time * (1.1 + (1.3 - hole.flowRadii[p]) * 2.2) * (i ? -1 : 1);
        const r = hole.flowRadii[p];
        positions[p * 3] = Math.cos(a) * r;
        positions[p * 3 + 1] = hole.flowHeights[p] + Math.sin(a * 2 + time) * 0.035;
        positions[p * 3 + 2] = Math.sin(a) * r;
      }
      hole.matterFlow.geometry.attributes.position.needsUpdate = true;
      hole.matterFlow.material.opacity = awakeningMix * 0.88;
    });
    nebulaSprites.forEach((sprite, i) => {
      sprite.material.opacity = awakeningMix * (0.55 + 0.12 * Math.sin(time * 0.35 + i));
      sprite.material.rotation = Math.sin(time * 0.12 + i) * 0.12;
    });
    comets.forEach((comet, i) => {
      const phase = (time * (0.12 + i * 0.025) + comet.userData.phase) % 1;
      comet.position.set(-10 + phase * 20, 3.8 - i * 2.4 + Math.sin(time * 0.8 + i) * 0.5, -6 - i * 1.3);
      comet.rotation.z = -0.18 + i * 0.12;
      comet.userData.tail.material.opacity = awakeningMix * 0.7;
    });
    const energy = awakeningMix * (1 + burst * 0.9);
    halo.material.opacity = 0.55 + energy * 0.8;
    blue.intensity = 8 + energy * 5;
    violet.intensity = 8 + energy * 5;
    if (burst > 0) burst = Math.max(0, burst - dt * 1.7);
    if (charging) {
      charge = Math.min(1, (performance.now() - holdStart) / 1100);
      core.scale.setScalar(grow * (1 + Math.sin(time * 1.6) * 0.06 + charge * 0.8));
      halo.scale.setScalar(0.01 + grow * (1.9 + charge * 1.8));
    } else {
      charge = Math.max(0, charge - dt * 2.5);
    }
    if (rippleTime < 1.15) {
      rippleTime += dt;
      const wave = rippleTime / 1.15;
      ripple.scale.setScalar(0.01 + wave * 5.5);
      ripple.material.opacity = (1 - wave) * 0.85;
    }
    controls.autoRotate = running && !calm && idle > 4;
    if (returning) {
      camera.position.lerp(home, 1 - Math.exp(-4 * dt));
      if (camera.position.distanceTo(home) < 0.02) returning = false;
    }
    controls.update(dt);
    composer ? composer.render(dt) : renderer.render(scene, camera);
  }
  const loop = () => { clock.getDelta(); renderer.setAnimationLoop(document.hidden ? null : frame); };
  document.addEventListener('visibilitychange', loop);
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  loop();

  return {
    reset,
    play() { running = true; time = calm ? 14 : 0; },
    replay() { running = true; time = 0; },
    toggleAwakening() { awakening = !awakening; return awakening; },
    dispose() {
      renderer.setAnimationLoop(null);
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', loop);
      scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      controls.dispose(); bloom?.dispose(); composer?.dispose(); renderer.dispose();
    }
  };
}
