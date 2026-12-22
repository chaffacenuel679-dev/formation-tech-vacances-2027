// Animation 3D de l'accueil : un petit robot sur une carte Arduino qui flotte dans le ciel.
// Chaque objet représente un domaine de la formation :
// - l'ordinateur portable : informatique
// - le symbole </> : programmation
// - la carte Arduino et ses LED : électronique et robotique
// - le réseau de neurones : intelligence artificielle
//
// Si WebGL est absent, si les animations ou les données sont limitées, l'image images/scene.webp reste affichée.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Color,
  BoxGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, RingGeometry, TorusGeometry, ExtrudeGeometry, Shape,
  MeshStandardMaterial, HemisphereLight, DirectionalLight, PCFSoftShadowMap, SRGBColorSpace
} from './vendor/three.min.js';

const C = { blanc: 0xffffff, bleu: 0x1c86d6, ciel: 0x8fd0f8, nuit: 0x12304d, carte: 0x0e8c96, piste: 0x54c0c4, noir: 0x22303c, metal: 0xc3ced8, orange: 0xff8a1f, vert: 0x35c46a, rouge: 0xf0483e, jaune: 0xffc93c };

const mats = new Map();
const mat = c => { if (!mats.has(c)) mats.set(c, new MeshStandardMaterial({ color: new Color(c), roughness: 0.55, metalness: 0 })); return mats.get(c); };
// Matière lumineuse, propre à chaque objet (LED, yeux, écran).
const lueur = (c, k = 1) => new MeshStandardMaterial({ color: new Color(c), emissive: new Color(c), emissiveIntensity: k, roughness: 0.4 });

function add(p, geo, m, x = 0, y = 0, z = 0, ombre = true) {
  const o = new Mesh(geo, typeof m === 'number' ? mat(m) : m);
  o.position.set(x, y, z);
  o.castShadow = ombre; o.receiveShadow = true;
  p.add(o);
  return o;
}
const boite = (p, l, h, d, m, x, y, z) => add(p, new BoxGeometry(l, h, d), m, x, y, z);
const tube = (p, r, h, m, x, y, z, seg = 24) => add(p, new CylinderGeometry(r, r, h, seg), m, x, y, z);
const groupe = (p, x = 0, y = 0, z = 0) => { const g = new Group(); g.position.set(x, y, z); p.add(g); return g; };

/** Boîte aux bords arrondis, centrée sur sa position. L'arrondi r est sur la face avant. */
function ronde(p, l, h, d, r, m, x, y, z) {
  const s = new Shape(), b = Math.min(0.06, d / 4), a = l / 2 - b, c = h / 2 - b, q = Math.min(r, a, c);
  s.moveTo(-a + q, -c); s.lineTo(a - q, -c); s.quadraticCurveTo(a, -c, a, -c + q);
  s.lineTo(a, c - q); s.quadraticCurveTo(a, c, a - q, c); s.lineTo(-a + q, c);
  s.quadraticCurveTo(-a, c, -a, c - q); s.lineTo(-a, -c + q); s.quadraticCurveTo(-a, -c, -a + q, -c);
  const g = new ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return add(p, g, m, x, y, z);
}
/** Barre entre deux points. */
function barre(p, a, b, r, m) {
  const d = new Vector3().subVectors(b, a), o = add(p, new CylinderGeometry(r, r, d.length(), 8), m, 0, 0, 0, false);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  return o;
}

/* ---------- Carte Arduino (dessus à y = 0) ---------- */
function carte(monde) {
  const pcb = ronde(monde, 7.4, 5, 0.26, 0.35, C.carte, 0, -0.13, 0); pcb.rotation.x = -Math.PI / 2;
  for (const [x, z] of [[-3.3, 2.1], [3.3, 2.1], [-3.3, -2.1], [3.3, -2.1]]) {
    const o = add(monde, new RingGeometry(0.1, 0.2, 24), C.jaune, x, 0.012, z, false); o.rotation.x = -Math.PI / 2;
  }
  // Connecteurs noirs et leurs trous
  for (const [x, z, n] of [[-0.7, -2.1, 10], [1.85, -2.1, 8], [-0.45, 2.1, 8], [1.75, 2.1, 6]]) {
    const l = n * 0.24;
    boite(monde, l, 0.34, 0.28, C.noir, x, 0.17, z);
    for (let i = 0; i < n; i++) boite(monde, 0.1, 0.02, 0.1, C.metal, x - l / 2 + 0.12 + i * 0.24, 0.345, z).castShadow = false;
  }
  boite(monde, 1.15, 0.72, 0.95, C.metal, -3.35, 0.36, -1.05);           // port USB
  boite(monde, 0.03, 0.4, 0.62, C.noir, -3.93, 0.36, -1.05);
  boite(monde, 1.1, 0.62, 0.72, C.noir, -3.25, 0.31, 1.3);               // alimentation
  for (const z of [0.05, 0.5]) { tube(monde, 0.17, 0.4, C.metal, -2.25, 0.2, z); tube(monde, 0.172, 0.08, C.noir, -2.25, 0.36, z); }
  boite(monde, 1.75, 0.2, 0.5, C.noir, 2.1, 0.16, -1.25);                // microcontrôleur
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) boite(monde, 0.07, 0.12, 0.09, C.metal, 1.38 + i * 0.18, 0.06, -1.25 + s * 0.29);

  // Pistes et impulsions électriques qui les parcourent
  const chemins = [
    [[-2.7, -1.05], [-1.7, -1.05], [-1.2, -1.55], [1.1, -1.55]],
    [[-2.6, 1.3], [-1.6, 1.3], [-1.2, 1.7], [2.9, 1.7]],
    [[3, -1.25], [3.35, -0.9], [3.35, 1.2], [2.9, 1.65]],
    [[-1.9, 0.3], [-1.5, 0.3], [-1.5, -0.7], [-1.15, -1.05], [1.05, -1.05]]
  ].map(pts => pts.map(([x, z]) => new Vector3(x, 0.02, z)));
  const pulses = chemins.map((pts, i) => {
    let total = 0;
    const seg = pts.slice(1).map((b, k) => {
      const a = pts[k], len = a.distanceTo(b), o = boite(monde, len + 0.05, 0.012, 0.06, C.piste, 0, 0, 0);
      o.position.lerpVectors(a, b, 0.5); o.position.y = 0.008; o.castShadow = false;
      o.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      const r = { a, b, debut: total, len }; total += len; return r;
    });
    return { seg, total, o: add(monde, new SphereGeometry(0.075, 12, 10), lueur(C.jaune, 1.2), 0, 0, 0, false), dec: i * 1.3 };
  });
  const leds = [[C.vert, 0.55, 1.15], [C.rouge, 0.95, 1.15], [C.orange, 1.35, 1.15]].map(([c, x, z]) => {
    const m = lueur(c, 0.2);
    tube(monde, 0.13, 0.16, m, x - 2, 0.08, z); add(monde, new SphereGeometry(0.13, 16, 12), m, x - 2, 0.16, z);
    return m;
  });
  return (t, fete) => {
    for (const p of pulses) {
      const d = ((t + p.dec) * 1.4) % p.total, s = p.seg.find(s => d <= s.debut + s.len) || p.seg[0];
      p.o.position.lerpVectors(s.a, s.b, (d - s.debut) / s.len).setY(0.05);
    }
    leds.forEach((m, i) => { m.emissiveIntensity = Math.floor(t * (fete ? 9 : 2.2)) % 3 === i ? 1.5 : 0.08; });
  };
}

/* ---------- Robot ---------- */
function robot(monde) {
  const g = groupe(monde, 0, 0, 0.05), ry = 0.14;
  for (const s of [-1, 1]) {
    tube(g, 0.15, 0.5, C.metal, s * 0.3, 0.42, 0);
    ronde(g, 0.46, 0.26, 0.66, 0.12, C.bleu, s * 0.3, ry, 0.08);
  }
  const corps = groupe(g, 0, 0.62, 0);
  ronde(corps, 1.25, 1.05, 0.85, 0.3, C.blanc, 0, 0.5, 0);
  ronde(corps, 0.72, 0.46, 0.12, 0.12, C.bleu, 0, 0.52, 0.42);
  const coeur = lueur(C.orange, 0.8); add(corps, new SphereGeometry(0.1, 16, 12), coeur, 0, 0.52, 0.48, false);
  tube(corps, 0.17, 0.24, C.metal, 0, 1.1, 0);

  const tete = groupe(corps, 0, 1.18, 0);
  ronde(tete, 1.72, 1.2, 1.05, 0.42, C.blanc, 0, 0.6, 0);
  ronde(tete, 1.38, 0.84, 0.12, 0.3, C.nuit, 0, 0.58, 0.51);
  const lum = lueur(0x7fe3ff, 1);
  const yeux = [-1, 1].map(s => add(tete, new CapsuleGeometry(0.1, 0.12, 6, 14), lum, s * 0.32, 0.66, 0.56, false));
  const sourire = add(tete, new TorusGeometry(0.17, 0.035, 8, 20, Math.PI), lum, 0, 0.42, 0.575, false); sourire.rotation.z = Math.PI;
  for (const s of [-1, 1]) { const o = tube(tete, 0.24, 0.16, C.bleu, s * 0.9, 0.6, 0); o.rotation.z = Math.PI / 2; }
  tube(tete, 0.035, 0.36, C.metal, 0, 1.34, 0);
  const antenne = lueur(C.orange, 0.7); add(tete, new SphereGeometry(0.13, 18, 14), antenne, 0, 1.58, 0);

  const bras = [-1, 1].map(s => {
    const b = groupe(corps, s * 0.72, 0.82, 0);
    add(b, new SphereGeometry(0.19, 18, 14), C.bleu);
    add(b, new CapsuleGeometry(0.12, 0.5, 6, 14), C.blanc, 0, -0.42, 0);
    add(b, new SphereGeometry(0.18, 18, 14), C.bleu, 0, -0.84, 0);
    return b;
  });
  let saut = -9;
  return {
    sauter: t => { if (t - saut > 1) saut = t; },
    enFete: t => t - saut < 1.6,
    tick(t, rx, rz) {
      const k = t - saut, h = k < 1 ? Math.abs(Math.sin(k * Math.PI * 2)) * 0.55 * (1 - k * 0.5) : 0;
      g.position.y = h;
      corps.position.y = 0.62 + Math.sin(t * 2) * 0.02;
      tete.rotation.set(rz * 0.35 + Math.sin(t * 0.9) * 0.03, rx * 0.9 + Math.sin(t * 0.6) * 0.12, Math.sin(t * 0.8) * 0.05);
      // Il salue pendant 2,5 s toutes les 7 s ; quand il saute, il lève les deux bras.
      const c = t % 7, salut = Math.min(1, Math.max(0, Math.min(c * 2.5, (2.7 - c) * 2.5)));
      const fete = k < 1.4 ? Math.min(1, k * 6, (1.4 - k) * 4) : 0;
      const d = Math.max(salut, fete);
      bras[1].rotation.z = 0.16 + d * 2.35 + d * Math.sin(t * 9) * 0.22;
      bras[0].rotation.z = -0.16 - fete * 2.35 - Math.sin(t * 2) * 0.04 * (1 - fete);
      const oeil = (t % 3.7) < 0.13 ? 0.12 : 1;
      yeux.forEach(o => { o.scale.y = oeil; });
      coeur.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.4;
      antenne.emissiveIntensity = 0.5 + Math.sin(t * 5) * 0.4;
    }
  };
}

/* ---------- Ordinateur portable : du code s'écrit à l'écran ---------- */
function portable(monde) {
  const g = groupe(monde, 2.2, 0, 0.55); g.rotation.y = -0.42;
  const base = ronde(g, 1.7, 1.12, 0.12, 0.12, C.metal, 0, 0.07, 0); base.rotation.x = -Math.PI / 2;
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) boite(g, 0.13, 0.02, 0.13, C.noir, -0.66 + i * 0.165, 0.14, -0.32 + r * 0.17).castShadow = false;
  boite(g, 0.48, 0.015, 0.26, C.blanc, 0, 0.135, 0.36).castShadow = false;
  const e = groupe(g, 0, 0.12, -0.54); e.rotation.x = -0.24;
  ronde(e, 1.7, 1.12, 0.08, 0.1, C.metal, 0, 0.56, 0);
  boite(e, 1.52, 0.94, 0.02, C.nuit, 0, 0.56, 0.045);
  const lignes = [[0, 0.5, C.ciel], [0.12, 0.8, C.orange], [0.12, 0.6, C.vert], [0.24, 0.75, C.ciel], [0.12, 0.45, C.jaune], [0, 0.3, C.ciel]].map(([x, l, c], i) => {
    const geo = new BoxGeometry(l, 0.06, 0.012); geo.translate(l / 2, 0, 0);
    return add(e, geo, lueur(c, 0.7), -0.66 + x, 0.92 - i * 0.14, 0.062, false);
  });
  return t => { const k = (t * 1.5) % 9; lignes.forEach((l, i) => { l.scale.x = Math.max(0.001, Math.min(1, k - i)); }); };
}

/* ---------- Symbole </> ---------- */
function code(monde) {
  const g = groupe(monde, 2.35, 2.75, -0.7), e = 0.17;
  const trait = (x1, y1, x2, y2, c) => {
    const d = Math.hypot(x2 - x1, y2 - y1), o = ronde(g, d + e, e, 0.24, 0.08, c, (x1 + x2) / 2, (y1 + y2) / 2, 0);
    o.rotation.z = Math.atan2(y2 - y1, x2 - x1);
  };
  trait(-0.52, 0.36, -0.88, 0, C.bleu); trait(-0.88, 0, -0.52, -0.36, C.bleu);
  trait(-0.15, -0.44, 0.15, 0.44, C.orange);
  trait(0.52, 0.36, 0.88, 0, C.bleu); trait(0.88, 0, 0.52, -0.36, C.bleu);
  return t => { g.position.y = 2.75 + Math.sin(t * 1.3) * 0.12; g.rotation.y = -0.25 + Math.sin(t * 0.8) * 0.4; };
}

/* ---------- Réseau de neurones ---------- */
function reseau(monde) {
  const g = groupe(monde, -2.35, 2.3, -0.5);
  const couches = [[-0.75, 3], [0, 4], [0.75, 2]].map(([x, n]) => Array.from({ length: n }, (_, i) => new Vector3(x, (i - (n - 1) / 2) * 0.5, Math.sin(i * 2.1 + x) * 0.22)));
  const liens = [];
  for (let c = 0; c < 2; c++) for (const a of couches[c]) for (const b of couches[c + 1]) { barre(g, a, b, 0.014, C.bleu); liens.push({ a, b, c }); }
  const noeuds = couches.map((pts, c) => pts.map(p => { const m = lueur([C.bleu, C.orange, C.vert][c], 0.3); add(g, new SphereGeometry(0.15, 20, 16), m, p.x, p.y, p.z); return m; }));
  const signaux = [0, 1, 2, 3].map(() => add(g, new SphereGeometry(0.055, 10, 8), lueur(C.jaune, 1.2), 0, 0, 0, false));
  return t => {
    g.position.y = 2.3 + Math.sin(t * 1.1 + 2) * 0.12; g.rotation.y = 0.3 + Math.sin(t * 0.5) * 0.45;
    const phase = (t * 1.1) % 2, c = Math.floor(phase), k = phase - c, tour = Math.floor(t * 1.1);
    const actifs = liens.filter(l => l.c === c);
    signaux.forEach((s, i) => { const l = actifs[(tour * 3 + i * 5) % actifs.length]; s.position.lerpVectors(l.a, l.b, k); });
    noeuds.forEach((ms, i) => ms.forEach(m => { m.emissiveIntensity = 0.12 + (i === c ? 1 - k : i === c + 1 ? k : 0) * 0.6; }));
  };
}

function nuages(monde) {
  const liste = [[-3.7, -1.5, 1.6, 0.75], [3.45, -1.7, 0.9, 0.85], [0.4, -1.55, 2.4, 0.6], [-3.9, 3.7, -2.6, 0.7], [3.9, 4.1, -2.8, 0.6]].map(([x, y, z, s], i) => {
    const g = groupe(monde, x, y, z); g.scale.setScalar(s);
    [[0, 0, 0.62], [0.65, -0.08, 0.46], [-0.65, -0.1, 0.48], [0.25, 0.32, 0.45], [1.1, -0.18, 0.28]].forEach(([a, b, r]) => add(g, new SphereGeometry(r, 20, 14), C.blanc, a, b, 0, false));
    return { g, x, i };
  });
  return t => liste.forEach(n => { n.g.position.x = n.x + Math.sin(t * 0.25 + n.i * 1.7) * 0.35; });
}

/**
 * @param bloc  élément qui contient l'image de remplacement et les étiquettes [data-spot]
 */
export function demarrer(bloc) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const rendu = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  rendu.outputColorSpace = SRGBColorSpace;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFSoftShadowMap;
  let ratio = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2);

  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 1, 60);
  scene.add(new HemisphereLight(0xffffff, 0xa9d8f7, 2.2));
  const soleil = new DirectionalLight(0xfff3dd, 2.2);
  soleil.position.set(4, 9, 7);
  soleil.castShadow = true;
  soleil.shadow.mapSize.setScalar(innerWidth < 800 ? 1024 : 2048);
  Object.assign(soleil.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  soleil.shadow.normalBias = 0.03;
  scene.add(soleil);

  const monde = groupe(scene);
  const carteTick = carte(monde), bot = robot(monde);
  const ticks = [portable(monde), code(monde), reseau(monde), nuages(scene)];

  // Étiquettes HTML accrochées aux objets
  const places = { info: [2.75, 0.1, 2.1], code: [2.35, 3.75, -0.7], elec: [-1.9, 0.1, 2.3], ia: [-2.35, 3.65, -0.5] };
  const etiquettes = [...bloc.querySelectorAll('[data-spot]')].map(el => ({ el, at: new Vector3(...places[el.dataset.spot]) }));

  let L = 0, H = 0, temps = 0;
  const taille = () => {
    L = bloc.clientWidth; H = bloc.clientHeight;
    if (!L || !H) return;
    rendu.setPixelRatio(ratio);
    rendu.setSize(L, H, false);
    camera.aspect = L / H;
    camera.updateProjectionMatrix();
  };

  // La souris oriente le robot ; on peut faire tourner la scène en glissant ; un clic fait sauter le robot.
  let tour = 0, vit = 0, x0 = null, depart = 0, px = 0, py = 0, sx = 0, sy = 0;
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => {
    const b = bloc.getBoundingClientRect();
    px = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (innerWidth / 2)));
    py = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / (innerHeight / 2)));
  }, { passive: true });
  bloc.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; x0 = depart = e.clientX; vit = 0; bloc.setPointerCapture(e.pointerId); });
  bloc.addEventListener('pointermove', e => { if (x0 === null) return; vit = (e.clientX - x0) * 0.008; tour += vit; x0 = e.clientX; });
  bloc.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - depart) < 6) bot.sauter(temps); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bloc.addEventListener(ev, () => { x0 = null; });

  const v = new Vector3();
  function image(t, dt) {
    if (x0 === null) { tour += vit; vit *= Math.pow(0.05, dt); tour *= Math.pow(0.75, dt); } // revient doucement de face
    sx += (px - sx) * Math.min(1, dt * 4); sy += (py - sy) * Math.min(1, dt * 4);
    ticks.forEach(f => f(t));
    carteTick(t, bot.enFete(t));
    bot.tick(t, sx, sy);
    monde.rotation.y = -0.12 + Math.sin(t * 0.35) * 0.16 + tour;
    monde.position.y = Math.sin(t * 0.9) * 0.1;
    const R = Math.max(17.5, 19.5 / Math.min(1.25, camera.aspect)); // recule si le cadre est étroit
    camera.position.set(0, 1.4 + R * 0.36, R * 0.93);
    camera.lookAt(0, 1.05, 0);
    rendu.render(scene, camera);
    for (const e of etiquettes) {
      monde.localToWorld(v.copy(e.at)).project(camera);
      const m = e.el.offsetWidth / 2 + 4; // reste dans le cadre
      const x = Math.max(m, Math.min(L - m, (v.x + 1) / 2 * L));
      e.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${((1 - v.y) / 2 * H).toFixed(1)}px)`;
    }
  }

  // Boucle arrêtée hors écran ou onglet caché ; qualité réduite si l'appareil peine.
  let raf = 0, avant = 0, visible = true, lent = 0, perdu = false;
  const boucle = now => {
    const brut = Math.max(0, now - avant) / 1000, dt = Math.min(0.05, brut);
    avant = now; temps += dt;
    lent = brut > 0.034 && brut < 0.5 ? lent + 1 : Math.max(0, lent - 1);
    if (lent > 40) { lent = 0; if (ratio > 1) { ratio = 1; taille(); } else soleil.castShadow = false; }
    image(temps, dt);
    raf = requestAnimationFrame(boucle);
  };
  const sync = () => {
    const marche = visible && !document.hidden && !perdu;
    if (marche && !raf) { avant = performance.now(); raf = requestAnimationFrame(boucle); }
    else if (!marche && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  taille();
  bloc.append(canvas);
  bloc.classList.add('live');
  image(0, 0);
  new ResizeObserver(() => { taille(); if (!perdu) image(temps, 0); }).observe(bloc);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(bloc);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = true; bloc.classList.remove('live'); sync(); });
  canvas.addEventListener('webglcontextrestored', () => { perdu = false; bloc.classList.add('live'); sync(); });
  sync();
}
