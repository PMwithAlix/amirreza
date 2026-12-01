import * as THREE from 'three';

const canvas = document.querySelector('#world');
const fallback = document.querySelector('#sceneFallback');
if (!canvas) throw new Error('3D canvas is missing');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !coarsePointer, powerPreference: 'high-performance' });
} catch (error) {
  canvas.hidden = true;
  fallback.hidden = false;
  console.warn('WebGL unavailable; showing the static scene fallback.', error);
}

if (renderer) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x090c0c, 0.012);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 180);
  const clock = new THREE.Clock();
  const root = new THREE.Group();
  scene.add(root);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.25 : 1.65));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  scene.add(new THREE.HemisphereLight(0xb7d8c8, 0x101715, 1.35));
  const key = new THREE.DirectionalLight(0xd8f4b4, 3.2); key.position.set(7, 9, 8); scene.add(key);
  const rim = new THREE.PointLight(0x78bdb2, 85, 32); rim.position.set(-7, 2, -15); scene.add(rim);
  const warm = new THREE.PointLight(0xc8f169, 60, 24); warm.position.set(3, -5, -33); scene.add(warm);

  const stages = [];
  const nodeGeometry = new THREE.IcosahedronGeometry(0.055, 1);
  const nodeMaterial = new THREE.MeshStandardMaterial({ color: 0xc8f169, metalness: .62, roughness: .24, emissive: 0x405c1c, emissiveIntensity: .65 });
  const cyanMaterial = new THREE.MeshStandardMaterial({ color: 0x84c9bd, metalness: .72, roughness: .28, emissive: 0x173b35, emissiveIntensity: .5 });
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0x9acdb0, transparent: true, opacity: .25 });
  const accentLine = new THREE.LineBasicMaterial({ color: 0xc8f169, transparent: true, opacity: .48 });
  const stageNames = ['RAW SIGNALS','DATA STRUCTURES','RELATIONSHIPS','INTELLIGENCE','DECISIONS','IMPACT'];
  const layerZ = [5, -4, -13, -22, -31, -40];

  function makeLine(points, material = lineMaterial) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, material);
    root.add(line);
    return line;
  }
  function makeStage(index) {
    const group = new THREE.Group();
    group.position.z = layerZ[index];
    root.add(group);
    stages.push(group);
    const nodeCount = coarsePointer ? 120 : 230;
    const instances = new THREE.InstancedMesh(nodeGeometry, index % 2 ? cyanMaterial : nodeMaterial, nodeCount);
    const dummy = new THREE.Object3D();
    const points = [];
    for (let i = 0; i < nodeCount; i++) {
      let x, y, z, scale;
      if (index === 0) {
        x = (Math.random() - .5) * 13; y = (Math.random() - .5) * 8; z = (Math.random() - .5) * 5; scale = .35 + Math.random() * 1.3;
      } else if (index === 1) {
        const cols = 17, rows = 9, c = i % cols, r = Math.floor(i / cols) % rows;
        x = (c - cols / 2) * .43; y = (r - rows / 2) * .43; z = Math.sin(c * .42) * .3 + Math.cos(r * .6) * .2; scale = .65 + Math.random() * .35;
      } else if (index === 2) {
        const a = i * 2.39996, radius = 1.1 + (i % 7) * .22;
        x = Math.cos(a) * radius * 1.7; y = Math.sin(a) * radius; z = Math.sin(a * .7) * 1.2; scale = .5 + Math.random() * .8;
      } else if (index === 3) {
        const a = i * 2.39996, radius = Math.pow(Math.random(), .55) * 3.1;
        x = Math.cos(a) * radius; y = Math.sin(a) * radius; z = (Math.random() - .5) * 2.5; scale = .45 + Math.random() * .9;
      } else if (index === 4) {
        const branch = i % 5, t = Math.random() * 3.5;
        x = (branch - 2) * .85 + Math.sin(t * 1.5) * t * .35; y = t - 1.7; z = Math.cos(t * 1.4 + branch) * .7; scale = .55 + Math.random() * .8;
      } else {
        const a = i * .29, radius = 1.1 + (i % 31) * .105;
        x = Math.cos(a) * radius; y = Math.sin(a) * radius; z = Math.sin(a * .5) * .65; scale = .35 + Math.random() * .8;
      }
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      dummy.updateMatrix();
      instances.setMatrixAt(i, dummy.matrix);
      points.push(new THREE.Vector3(x, y, z));
    }
    instances.instanceMatrix.needsUpdate = true;
    group.add(instances);

    const connections = [];
    const maxDist = index === 0 ? 1.35 : index === 1 ? .66 : 1.05;
    const stride = coarsePointer ? 2 : 1;
    for (let i = 0; i < points.length; i += stride) {
      let best = -1, distance = maxDist;
      for (let j = i + 1; j < points.length; j += 3) {
        const d = points[i].distanceTo(points[j]);
        if (d < distance) { distance = d; best = j; }
      }
      if (best >= 0 && connections.length < (coarsePointer ? 260 : 620)) connections.push(points[i], points[best]);
    }
    const wireGeo = new THREE.BufferGeometry().setFromPoints(connections);
    group.add(new THREE.LineSegments(wireGeo, lineMaterial));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(index === 3 ? 2.1 : 3.4, index === 3 ? .012 : .008, 6, 160),
      new THREE.MeshStandardMaterial({ color: index % 2 ? 0x84c9bd : 0xc8f169, metalness: .75, roughness: .32, emissive: 0x263e22, emissiveIntensity: .22, transparent: true, opacity: .55 })
    );
    ring.rotation.set(1.12 + index * .12, .3 + index * .17, .2);
    group.add(ring);

    if (index === 1) {
      const grid = new THREE.GridHelper(12, 24, 0x84c9bd, 0x526c60);
      grid.position.y = -2.7; grid.material.transparent = true; grid.material.opacity = .18; group.add(grid);
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 1.8), new THREE.MeshPhysicalMaterial({ color: 0x8db6a0, metalness: .65, roughness: .2, transmission: .12, transparent: true, opacity: .48, clearcoat: 1 }));
      group.add(box);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), accentLine); group.add(edges);
    }
    if (index === 2) {
      const orbit = new THREE.Mesh(new THREE.TorusKnotGeometry(2.1, .018, 240, 6, 2, 5), accentLine);
      orbit.rotation.set(.5, .2, .7); group.add(orbit);
    }
    if (index === 3) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 1), new THREE.MeshPhysicalMaterial({ color: 0x9dbca6, metalness: .48, roughness: .12, transmission: .48, thickness: 1.8, clearcoat: 1, transparent: true, opacity: .82 }));
      crystal.rotation.set(.3, .4, .2); group.add(crystal);
      const crystalWire = new THREE.LineSegments(new THREE.EdgesGeometry(crystal.geometry), accentLine); crystal.add(crystalWire);
    }
    if (index === 4) {
      for (let branch = -2; branch <= 2; branch++) {
        makeLine([new THREE.Vector3(0, -2.2, layerZ[index]), new THREE.Vector3(branch * .9, 1.8, layerZ[index] - 1.2), new THREE.Vector3(branch * 1.8, 3.2, layerZ[index] - .5)], accentLine);
      }
    }
    if (index === 5) {
      for (let r = 1.4; r <= 4.2; r += .7) {
        const wave = new THREE.Mesh(new THREE.TorusGeometry(r, .009, 6, 160), accentLine);
        wave.rotation.x = Math.PI / 2; wave.position.z = 0; group.add(wave);
      }
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xc8f169 }));
    beacon.position.set(0, 0, .35); group.add(beacon);
    group.userData = { ring, instances, beacon, index };
  }
  for (let i = 0; i < 6; i++) makeStage(i);

  // A faint spatial grid and long guide rails bind all six chapters into one continuous environment.
  const floor = new THREE.GridHelper(36, 54, 0x84c9bd, 0x52685d);
  floor.position.set(0, -5.3, -18); floor.material.transparent = true; floor.material.opacity = .11; root.add(floor);
  for (let x of [-6.5, 6.5]) makeLine([new THREE.Vector3(x, -5.2, 10), new THREE.Vector3(x, -5.2, -48)], accentLine);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = event => {
    const rect = canvas.getBoundingClientRect();
    pointer.tx = ((event.clientX - rect.left) / rect.width - .5) * 1.1;
    pointer.ty = ((event.clientY - rect.top) / rect.height - .5) * .7;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const resize = () => {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();

  let targetProgress = 0, smoothProgress = 0, frameId = 0, visible = true;
  const opening = document.querySelector('.opening');
  const journey = document.querySelector('#journey');
  const getProgress = () => {
    const start = opening ? opening.offsetHeight : 0;
    const span = journey ? Math.max(1, journey.offsetHeight - innerHeight) : 1;
    return Math.min(1, Math.max(0, (scrollY - start) / span));
  };
  const updateTarget = () => {
    targetProgress = getProgress();
    if (reducedMotion && visible) {
      smoothProgress = targetProgress;
      tick();
    }
  };
  window.addEventListener('scroll', updateTarget, { passive: true }); updateTarget();
  const visibility = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible && !reducedMotion) tick(); });
  visibility.observe(canvas);
  function tick() {
    if (frameId || !visible) return;
    const animate = () => {
      frameId = 0;
      if (!visible) return;
      const elapsed = clock.getElapsedTime();
      smoothProgress += (targetProgress - smoothProgress) * (reducedMotion ? 1 : .055);
      pointer.x += (pointer.tx - pointer.x) * .045; pointer.y += (pointer.ty - pointer.y) * .045;
      const travel = smoothProgress * 45;
      camera.position.set(pointer.x * (reducedMotion ? 0 : .7), pointer.y * (reducedMotion ? 0 : .45), 12 - travel);
      camera.lookAt(pointer.x * .25, pointer.y * .2, 5 - travel);
      if (!reducedMotion) {
        stages.forEach((g, i) => {
          g.rotation.y = Math.sin(elapsed * .18 + i) * .08 + pointer.x * .035;
          g.rotation.x = Math.cos(elapsed * .14 + i * .7) * .035;
          g.userData.ring.rotation.z += .0008 * (i % 2 ? -1 : 1);
          g.userData.beacon.scale.setScalar(1 + Math.sin(elapsed * 1.5 + i) * .18);
        });
      }
      renderer.render(scene, camera);
      if (!reducedMotion || Math.abs(targetProgress - smoothProgress) > .001) frameId = requestAnimationFrame(animate);
    };
    animate();
  }
  if (reducedMotion) { smoothProgress = targetProgress; tick(); }
  else tick();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frameId); observer.disconnect(); visibility.disconnect();
    window.removeEventListener('pointermove', onPointer); window.removeEventListener('scroll', updateTarget);
    scene.traverse(object => { object.geometry?.dispose(); if (Array.isArray(object.material)) object.material.forEach(m => m.dispose()); else object.material?.dispose(); });
    renderer.dispose();
  }, { once: true });
}

export { };
