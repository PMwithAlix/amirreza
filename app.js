import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#heroCanvas');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 8.5);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const group = new THREE.Group();
  scene.add(group);

  const coreGeometry = new THREE.IcosahedronGeometry(1.05, 5);
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x9fe879, metalness: 0.62, roughness: 0.22,
    transmission: 0.12, thickness: 1.4, clearcoat: 1,
    clearcoatRoughness: 0.16, emissive: 0x234d32, emissiveIntensity: 0.45
  });
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  group.add(core);

  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.12, 2),
    new THREE.MeshBasicMaterial({ color: 0xc8ff9d, wireframe: true, transparent: true, opacity: 0.16 })
  );
  group.add(wire);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x8be5d2, transparent: true, opacity: 0.32 });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.006, 8, 180), ringMaterial);
  ringA.rotation.set(1.08, 0.25, 0.3);
  group.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.004, 8, 180), new THREE.MeshBasicMaterial({ color: 0xb6ff62, transparent: true, opacity: 0.2 }));
  ringB.rotation.set(0.35, 1.12, 0.4);
  group.add(ringB);
  const ringC = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.003, 8, 180), new THREE.MeshBasicMaterial({ color: 0x8be5d2, transparent: true, opacity: 0.24 }));
  ringC.rotation.set(1.5, 0.4, 1.1);
  group.add(ringC);

  const nodeCount = 190;
  const positions = new Float32Array(nodeCount * 3);
  const nodes = [];
  for (let i = 0; i < nodeCount; i++) {
    const radius = 1.55 + Math.random() * 1.7;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const p = new THREE.Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi)
    );
    nodes.push(p);
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(pointGeometry, new THREE.PointsMaterial({
    color: 0xb6ff9b, size: 0.025, transparent: true, opacity: 0.85,
    sizeAttenuation: true
  }));
  group.add(points);

  const linePositions = [];
  for (let i = 0; i < nodeCount; i++) {
    const near = nodes.map((p, index) => ({ index, distance: p.distanceTo(nodes[i]) }))
      .filter(x => x.index !== i && x.distance < 0.78)
      .sort((a, b) => a.distance - b.distance).slice(0, 2);
    near.forEach(n => {
      if (n.index > i) linePositions.push(
        nodes[i].x, nodes[i].y, nodes[i].z,
        nodes[n.index].x, nodes[n.index].y, nodes[n.index].z
      );
    });
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const network = new THREE.LineSegments(lineGeometry, new THREE.LineBasicMaterial({
    color: 0x76cdb5, transparent: true, opacity: 0.17
  }));
  group.add(network);

  const light = new THREE.PointLight(0xc5ff9a, 42, 12);
  light.position.set(2.4, 2.2, 3.2);
  scene.add(light);
  const fill = new THREE.PointLight(0x63b9c9, 24, 10);
  fill.position.set(-3, -1.5, 1);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0x829caa, 1.3));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  canvas.parentElement.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 0.7;
    pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 0.5;
  });
  canvas.parentElement.addEventListener('pointerleave', () => { pointer.tx = 0; pointer.ty = 0; });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 500 ? 9.5 : 8.5;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement);
  resize();

  let frame = 0;
  function animate() {
    if (!reducedMotion) {
      frame += 0.004;
      pointer.x += (pointer.tx - pointer.x) * 0.025;
      pointer.y += (pointer.ty - pointer.y) * 0.025;
      group.rotation.y = frame * 0.22 + pointer.x;
      group.rotation.x = Math.sin(frame * 0.7) * 0.09 + pointer.y;
      core.rotation.y = -frame * 0.15;
      core.rotation.x = Math.sin(frame) * 0.1;
      wire.rotation.y = frame * 0.1;
      ringA.rotation.z += 0.0007;
      ringB.rotation.x += 0.0005;
      points.rotation.y = -frame * 0.04;
    }
    renderer.render(scene, camera);
    if (!reducedMotion) requestAnimationFrame(animate);
  }
  animate();
}

const projectContent = {
  kavosh: {
    kicker: 'ENTERPRISE DATA INTELLIGENCE · B2B',
    title: 'Kavosh',
    description: 'Product work on an enterprise data intelligence platform combining data processing, analytical workflows, and text and graph analysis. A key architectural theme was clarifying the relationship between organization-level datasets and collaborative Work Profiles.',
    details: ['Product strategy', 'Dataset & Work Profile model', 'Enterprise analytics', 'ETL workflows'],
    url: 'https://github.com/PMwithAlix/openai'
  },
  khaan: {
    kicker: 'WORKPLACE SAAS · OPERATIONS',
    title: 'Khaan',
    description: 'A role-aware employee meal management product spanning employee ordering, HR operations, support configuration and management reporting. The product challenge is to make operational rules, deadlines and organizational structures understandable through a simple daily experience.',
    details: ['Product ownership', 'Role-based experience', 'Operational workflows', 'Reporting'],
    url: 'https://github.com/PMwithAlix/employee-meal-management'
  },
  legaltech: {
    kicker: 'APPLIED AI · KNOWLEDGE SYSTEMS',
    title: 'LegalTech Platform',
    description: 'An Iran-focused legal intelligence product concept designed around grounded answers, traceable legal sources, uncertainty handling and formal document workflows. The architecture explores retrieval-augmented generation, vector search and MCP-based integration.',
    details: ['RAG', 'PostgreSQL + Qdrant', 'MCP architecture', 'Source traceability'],
    url: 'https://github.com/PMwithAlix/LegalTech-Platform'
  },
  agile: {
    kicker: 'PRODUCT ANALYTICS · JIRA',
    title: 'Smart Agile',
    description: 'A product analytics initiative for turning Jira activity into trustworthy delivery insight. The measurement approach separates raw evidence, metrics, KPIs and interpretation instead of hiding delivery reality behind unvalidated composite scores.',
    details: ['Jira analytics', 'Raw → Metric → KPI', 'Delivery intelligence', 'Evidence-led decisions'],
    url: 'https://github.com/PMwithAlix/smart-agile-jira'
  }
};

const modal = document.querySelector('#projectModal');
const modalTitle = document.querySelector('#modalTitle');
const modalKicker = document.querySelector('#modalKicker');
const modalDescription = document.querySelector('#modalDescription');
const modalDetails = document.querySelector('#modalDetails');
const modalLink = document.querySelector('#modalLink');

function closeModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
}
document.querySelectorAll('.project-card').forEach(card => {
  const open = () => {
    const data = projectContent[card.dataset.project];
    if (!data) return;
    modalKicker.textContent = data.kicker;
    modalTitle.textContent = data.title;
    modalDescription.textContent = data.description;
    modalDetails.innerHTML = data.details.map(item => '<span></span>').join('');
    [...modalDetails.children].forEach((el, i) => { el.textContent = data.details[i]; });
    modalLink.href = data.url;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  };
  card.querySelector('.project-open')?.addEventListener('click', open);
  card.addEventListener('keydown', event => { if (event.key === 'Enter') open(); });
});
modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal(); });

const menuToggle = document.querySelector('#menuToggle');
const nav = document.querySelector('.nav-links');
menuToggle?.addEventListener('click', () => nav.classList.toggle('mobile-open'));
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => nav.classList.remove('mobile-open')));

const progress = document.querySelector('#scrollProgress');
function updateProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (max > 0 ? window.scrollY / max * 100 : 0) + '%';
}
window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

const revealTargets = document.querySelectorAll('.manifesto-grid,.principle-strip,.project-card,.capability-row,.about-copy,.contact-content');
if ('IntersectionObserver' in window && !reducedMotion) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealTargets.forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });
}
