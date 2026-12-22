// Menu, vidéos et chargement de la scène 3D. Séparé de script.js : marche même si Firebase est injoignable.
const btn = document.getElementById('menuBtn'), menu = document.getElementById('menu');
const ouvrir = o => { menu.classList.toggle('ouvert', o); btn.setAttribute('aria-expanded', o); };
btn.addEventListener('click', () => ouvrir(!menu.classList.contains('ouvert')));
menu.addEventListener('click', e => { if (e.target.closest('a')) ouvrir(false); });
document.addEventListener('click', e => { if (!e.target.closest('.nav')) ouvrir(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); btn.focus(); } });

// Une seule vidéo à la fois
const videos = [...document.querySelectorAll('video')];
videos.forEach(v => v.addEventListener('play', () => videos.forEach(a => { if (a !== v) a.pause(); })));

// La 3D (≈ 130 Ko compressés) se charge après la page. L'image fixe reste si les animations
// ou les données sont limitées, ou en 2G.
const net = navigator.connection;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !net?.saveData && !/2g/.test(net?.effectiveType || '')) {
  const go = () => import('./scene3d.js?v=11').then(m => m.demarrer(document.getElementById('scene')))
    .catch(e => console.warn('Scène 3D indisponible, image fixe affichée.', e));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
