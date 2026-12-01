const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const progressBar = document.querySelector('#progressBar');
const stageLabel = document.querySelector('#stageLabel');
const sceneIndex = document.querySelector('#sceneIndex');
const stages = [
  ['01','RAW SIGNALS'],['02','DATA STRUCTURES'],['03','RELATIONSHIPS'],
  ['04','INTELLIGENCE'],['05','DECISIONS'],['06','IMPACT']
];
const chapters = [...document.querySelectorAll('.chapter[data-stage]')];
let activeStage = 0;
const stageObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const index = Number(entry.target.dataset.stage);
    if (index === activeStage) return;
    activeStage = index;
    const [number, label] = stages[index];
    stageLabel.innerHTML = '<span>' + number + '</span> ' + label;
    sceneIndex.textContent = number;
  });
}, { threshold: .55 });
chapters.forEach(chapter => stageObserver.observe(chapter));

function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const value = max > 0 ? scrollY / max : 0;
  progressBar.style.width = (value * 100).toFixed(2) + '%';
}
window.addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

const menuButton = document.querySelector('#menuButton');
const nav = document.querySelector('.main-nav');
menuButton.addEventListener('click', () => {
  const open = nav.classList.toggle('mobile-open');
  menuButton.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('mobile-open');
  menuButton.setAttribute('aria-expanded','false');
  document.body.classList.remove('menu-open');
}));

if (!reducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); }
  }), { threshold: .12 });
  document.querySelectorAll('.work-item,.practice-item,.about-copy,.work-intro,.practice-heading').forEach(el => {
    el.classList.add('reveal'); revealObserver.observe(el);
  });
}


// Search and filter the featured case studies without changing their editorial order.
const projectCards = [...document.querySelectorAll('.work-item[data-category]')];
const projectFilterButtons = [...document.querySelectorAll('.project-filter[data-filter]')];
const projectSearch = document.querySelector('#projectSearch');
const filterResults = document.querySelector('#filterResults');
const filterEmpty = document.querySelector('#filterEmpty');
let activeProjectFilter = 'all';
function applyProjectFilters() {
  const query = (projectSearch?.value || '').trim().toLowerCase();
  let visibleCount = 0;
  projectCards.forEach(card => {
    const categoryMatches = activeProjectFilter === 'all' || card.dataset.category === activeProjectFilter;
    const searchText = (card.dataset.search || card.innerText || '').toLowerCase();
    const searchMatches = !query || searchText.includes(query);
    const visible = categoryMatches && searchMatches;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  });
  if (filterResults) filterResults.textContent = query
    ? `Showing ${visibleCount} of ${projectCards.length} selected projects for “${query}”`
    : activeProjectFilter === 'all'
      ? `Showing all ${visibleCount} selected projects`
      : `Showing ${visibleCount} ${activeProjectFilter === 'data' ? 'Data & AI' : activeProjectFilter} projects`;
  if (filterEmpty) filterEmpty.hidden = visibleCount !== 0;
}
projectFilterButtons.forEach(button => button.addEventListener('click', () => {
  activeProjectFilter = button.dataset.filter || 'all';
  projectFilterButtons.forEach(item => {
    const active = item === button;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  applyProjectFilters();
}));
projectSearch?.addEventListener('input', applyProjectFilters);
