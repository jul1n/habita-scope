// Deux scènes : un quartier réel sous quatre jauges, et la petite couronne en relief. Rien n'est redessiné au repos.
import * as THREE from "./vendor/three.module.min.js";

export const TEINTES = { PLAI: "#c8402a", PLUS: "#e08a00", PLS: "#17875f", LLI: "#2563b8" };
const ETAGE = 0.34, EUROS = 5000, FOCALE = 28, TAN = Math.tan((FOCALE * Math.PI) / 360), NIVEAUX = 38;
const hauteur = (euros) => (euros / EUROS) * ETAGE;
const JOUR = { fond: "#e9ebe2", rue: "#ffffff", eau: "#9fd2ea", vert: "#bcdca0", nom: "#3b4654", logement: "#eebfa6", autre: "#cfd3cf", encre: "#12407c", platre: "#fbfaf4", verre: "#b9c6cf", ciel: 1.95, soleil: 1.5 };
const NUIT = { fond: "#1a2433", rue: "#3a4860", eau: "#163f5e", vert: "#25463c", nom: "#c9d6e6", logement: "#a9745f", autre: "#64718a", encre: "#8fc1ff", platre: "#54657f", verre: "#54657f", ciel: 1.5, soleil: 1.3 };

/** Rendu, taille, arrêt hors écran et boucle à la demande, communs aux deux maquettes. */
function atelier(hote, reduit, { cadrer, avancer }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rendu.shadowMap.enabled = true;
  rendu.domElement.setAttribute("aria-hidden", "true");
  const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOCALE, 1, 0.1, 200);
  const ciel = new THREE.HemisphereLight(0xffffff, 0xdfe3e4, 2), soleil = new THREE.DirectionalLight(0xffffff, 2);
  soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0005; soleil.shadow.normalBias = 0.03; soleil.shadow.intensity = 0.42;
  monde.add(ciel, soleil);
  let visible = true, image = 0, avant = 0;
  const a = { rendu, monde, camera, ciel, soleil, l: 1, h: 1, tour: 0, but: 0, px: 0, py: 0, vx: 0, vy: 0 };
  function dessiner(t) {
    image = 0;
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016); avant = t;
    let bouge = false;
    a.vers = (o, cle, but, vite = 6) => {
      const e = but - o[cle];
      if (reduit || Math.abs(e) < 0.0015) { o[cle] = but; return; }
      o[cle] += e * (1 - Math.exp(-dt * vite)); bouge = true;
    };
    a.vers(a, "tour", a.but, 9); a.vers(a, "vx", a.px, 4); a.vers(a, "vy", a.py, 4);
    if (avancer(dt)) bouge = true;
    rendu.render(monde, camera);
    if (bouge) a.demander(); else avant = 0;
  }
  a.dx = 0; // décalage de la vue, pour laisser la place au texte
  a.decaler = () => { camera.setViewOffset(a.l, a.h, -a.dx * a.l, 0, a.l, a.h); };
  a.demander = () => { if (!image && visible && !document.hidden) image = requestAnimationFrame(dessiner); };
  new ResizeObserver(() => {
    a.l = hote.clientWidth; a.h = hote.clientHeight;
    if (!a.l || !a.h) return;
    camera.aspect = a.l / a.h; rendu.setSize(a.l, a.h, false); a.decaler(); cadrer(); a.demander();
  }).observe(hote);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; a.demander(); }).observe(hote);
  document.addEventListener("visibilitychange", a.demander);

  // Glisser de côté tourne la maquette ; glisser vers le haut ou le bas au doigt fait défiler la page.
  const el = rendu.domElement, rayon = new THREE.Raycaster(), point = new THREE.Vector2();
  let prise = null;
  a.viser = (e, cibles) => {
    const r = el.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    rayon.setFromCamera(point, camera);
    const t = rayon.intersectObjects(cibles, false)[0]; a.face = t?.faceIndex; a.instance = t?.instanceId; return t?.object;
  };
  a.tourner = (angle) => { a.but = THREE.MathUtils.clamp(a.but + angle, -0.9, 0.9); a.demander(); };
  el.addEventListener("pointerdown", (e) => { prise = { x: e.clientX, total: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", (e) => {
    if (prise) { const d = e.clientX - prise.x; prise.x = e.clientX; prise.total += Math.abs(d); a.tourner((d / a.l) * 2.4); el.style.cursor = "grabbing"; return; }
    if (e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    if (!reduit) { a.px = (e.clientX - r.left) / r.width - 0.5; a.py = (e.clientY - r.top) / r.height - 0.5; }
    el.style.cursor = a.survoler?.(e) ? "pointer" : "grab"; a.demander();
  });
  el.addEventListener("pointerup", (e) => { const clic = prise && prise.total < 6; prise = null; el.style.cursor = "grab"; if (clic) a.toucher?.(e); });
  el.addEventListener("pointercancel", () => { prise = null; });
  el.addEventListener("pointerleave", () => { a.px = a.py = 0; a.survoler?.(null); a.demander(); });
  a.projeter = (v) => { const p = v.project(camera); return [((p.x + 1) / 2) * a.l, ((1 - p.y) / 2) * a.h]; };
  hote.append(el);
  return a;
}

const boite = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const M = 0.03; // un mètre du terrain ; les fichiers sont en demi-mètres
const deplier = (n) => { const p = [[n[0], n[1]]]; for (let i = 2; i < n.length; i += 2) p.push([p.at(-1)[0] + n[i], p.at(-1)[1] + n[i + 1]]); return p; };

/** Le sol imprimé : rues, eau, jardins et noms de rues du quartier. */
function imprimer(ville, c) {
  const toile = document.createElement("canvas"), k = 3.2; toile.width = 640 * k; toile.height = 400 * k;
  const x = toile.getContext("2d"); x.fillStyle = c.fond; x.fillRect(0, 0, toile.width, toile.height);
  x.setTransform(k / 2, 0, 0, k / 2, toile.width / 2, toile.height / 2);
  const tracer = (pts) => { pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); };
  for (const [liste, couleur] of [[ville.vert, c.vert], [ville.eau, c.eau]]) for (const anneaux of liste) { x.beginPath(); anneaux.forEach((r) => { tracer(deplier(r)); x.closePath(); }); x.fillStyle = couleur; x.fill("evenodd"); }
  x.lineCap = x.lineJoin = "round"; x.strokeStyle = c.rue;
  for (const [large, pts] of ville.rues) { x.lineWidth = Math.max(5, large * 2 + 3); x.beginPath(); tracer(deplier(pts)); x.stroke(); }
  x.fillStyle = c.nom; x.textAlign = "center"; x.textBaseline = "middle"; x.font = '600 11px Bahnschrift, "DIN Alternate", sans-serif';
  for (const [nom, a, b, angle, long] of ville.noms) {
    if (x.measureText(nom).width > long * 2.1) continue;
    x.save(); x.translate(a, b); x.rotate(((angle > 90 ? angle - 180 : angle < -90 ? angle + 180 : angle) * Math.PI) / 180); x.fillText(nom, 0, 0.5); x.restore();
  }
  const t = new THREE.CanvasTexture(toile); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Tous les bâtiments d'un quartier en un seul volume ; « rang » retrouve le bâtiment touché. */
function batir(ville) {
  const pos = [], nor = [], rang = [], loin = [];
  const tri = (a, b, d, n, i, l) => { pos.push(...a, ...b, ...d); for (let q = 0; q < 3; q++) { nor.push(...n); rang.push(i); loin.push(l); } };
  ville.batiments.forEach(([h, , , ...anneaux], i) => {
    const H = h * M, r = anneaux.map((q) => deplier(q).slice(0, -1).map(([a, b]) => new THREE.Vector2((a / 2) * M, (b / 2) * M)));
    if (r[0].length < 3) return;
    const l = Math.min(1, Math.hypot(r[0][0].x, r[0][0].y) / 11);
    r.forEach((anneau, k) => {
      if (THREE.ShapeUtils.isClockWise(anneau) === (k === 0)) anneau.reverse();
      anneau.forEach((p, q) => {
        const s = anneau[(q + 1) % anneau.length], dx = s.x - p.x, dz = s.y - p.y, long = Math.hypot(dx, dz) || 1, n = [dz / long, 0, -dx / long];
        const A = [p.x, 0, p.y], B = [s.x, 0, s.y], C = [s.x, H, s.y], D = [p.x, H, p.y];
        tri(A, C, B, n, i, l); tri(A, D, C, n, i, l);
      });
    });
    const tous = r.flat();
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(r[0], r.slice(1))) { const P = (v) => [tous[v].x, H, tous[v].y]; tri(P(a), P(d), P(b), [0, 1, 0], i, l); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("loin", new THREE.Float32BufferAttribute(loin, 1)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.length), 3));
  g.userData.rang = rang; return g;
}

/* Les poses de la caméra : visée, distance, hauteur du regard, tour, décalage. */
const POSES = [
  { x: 0, y: 1.5, z: -2.4, d: 1, haut: 0.36, tour: 0, dx: 0.11 },
  { x: 0, y: 2.2, z: -3.4, d: 0.86, haut: 0.2, tour: -0.42, dx: 0.12 },
  { x: 0, y: 0.8, z: -1.6, d: 0.9, haut: 0.5, tour: 0.5, dx: 0.15 },
  { x: 0, y: 0, z: 0, d: 0.98, haut: 1.5, tour: 0, dx: 0.0 },
];

/* ---------- Le quartier et ses jauges : la hauteur d'une jauge est un plafond ---------- */
export function creerRue(hote, { reduit, etiquettes, poignee, bulle, surRevenu, surJauge }) {
  let c = JOUR, revenu = 0, tenu = false, prises = 7, ville = null, attente = null, vise = -1, fixe = 0;
  const cam = { x: 0, y: 2, z: 0, d: 26, haut: 0.36, tour: 0, dx: 0 }, but = { ...POSES[0] }, eau = { y: 0 }, onde = { value: 0 }, sens = { v: 1 };
  const a = atelier(hote, reduit, { cadrer, avancer });
  a.soleil.position.set(-9, 13, 6); Object.assign(a.soleil.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 1, far: 45 });
  const table = new THREE.Group(); a.monde.add(table);
  const vide = new THREE.MeshLambertMaterial(), sol = new THREE.MeshLambertMaterial();
  const alentour = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), vide); alentour.position.y = -0.02; alentour.receiveShadow = true;
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(640 * M, 400 * M).rotateX(-Math.PI / 2), sol); plan.receiveShadow = true; plan.visible = false; table.add(alentour, plan);
  const pousser = (m) => { m.onBeforeCompile = (s) => { s.uniforms.onde = onde; s.vertexShader = `uniform float onde; attribute float loin;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y *= smoothstep(loin * .75, loin * .75 + .25, onde);"); }; return m; };
  const murs = pousser(new THREE.MeshLambertMaterial({ vertexColors: true })), ombres = pousser(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const bati = new THREE.Mesh(new THREE.BufferGeometry(), murs); bati.customDepthMaterial = ombres; bati.castShadow = bati.receiveShadow = true; bati.visible = false; table.add(bati);
  const teinte = new THREE.Color();
  function colorer() {
    if (!ville) return;
    const { rang } = bati.geometry.userData, t = bati.geometry.attributes.color;
    rang.forEach((i, k) => { teinte.set(i === vise ? c.encre : ville.batiments[i][2] === 1 ? c.logement : c.autre).multiplyScalar(i === vise ? 1 : 0.94 + ((i * 7) % 5) * 0.025); t.setXYZ(k, teinte.r, teinte.g, teinte.b); });
    t.needsUpdate = true;
  }
  function installer(v) {
    ville = v; vise = -1; bulle.hidden = true; bati.geometry.dispose(); bati.geometry = batir(v); sol.map?.dispose(); sol.map = imprimer(v, c); sol.needsUpdate = true;
    plan.visible = bati.visible = true; colorer(); sens.v = 1; if (reduit) onde.value = 1;
  }

  const L = 1.25, JZ = -400 * M / 2 - 1, pose = new THREE.Object3D();
  const jauges = Object.keys(TEINTES).map((nom, i) => {
    const g = new THREE.Group(); table.add(g); const couleur = new THREE.Color(TEINTES[nom]);
    const plein = new THREE.Mesh(boite, new THREE.MeshLambertMaterial({ color: couleur })); plein.castShadow = true;
    const verre = new THREE.Mesh(boite, new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.42, depthWrite: false })); verre.userData.nom = nom;
    const dalles = new THREE.InstancedMesh(boite, new THREE.MeshLambertMaterial(), NIVEAUX); dalles.frustumCulled = false;
    const toit = new THREE.Mesh(boite, new THREE.MeshLambertMaterial({ color: couleur })); toit.scale.set(L + 0.16, 0.09, L + 0.16); toit.castShadow = true;
    g.add(plein, verre, dalles, toit);
    return { nom, i, g, plein, verre, dalles, toit, h: reduit ? 1 : 0.05, but: 1, feu: 0, ouvert: false, retard: reduit ? 0 : 0.3 + i * 0.18, saut: 0, vh: -1 };
  });
  function graduer(b) {
    for (let f = 0; f < NIVEAUX; f++) { const y = (f + 1) * ETAGE, large = (f + 1) % 5 ? 0.03 : 0.14; pose.position.set(0, y, 0); if (y < b.h - 0.06) pose.scale.set(L + large, (f + 1) % 5 ? 0.02 : 0.045, L + large); else pose.scale.setScalar(0); pose.updateMatrix(); b.dalles.setMatrixAt(f, pose.matrix); }
    b.dalles.instanceMatrix.needsUpdate = true; b.vh = b.h;
  }

  // Le revenu : une vitre qui traverse les jauges.
  const PAS = 2.3, large = PAS * 3 + 2.6;
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(large, 2.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }));
  const bord = new THREE.Mesh(boite, new THREE.MeshBasicMaterial()); bord.scale.set(large, 0.06, 0.06); bord.position.set(0, -0.03, 1.2);
  const cadre = new THREE.LineSegments(new THREE.EdgesGeometry(vitre.geometry), new THREE.LineBasicMaterial());
  const nappe = new THREE.Group(); nappe.add(vitre, bord, cadre); nappe.position.z = JZ; table.add(nappe);

  function cadrer() {
    const ratio = a.l / a.h, etroit = ratio < 1, i = Math.min(POSES.length - 2, Math.floor(fixe)), t = fixe - i, f = t * t * (3 - 2 * t);
    for (const k in but) but[k] = POSES[i][k] + (POSES[i + 1][k] - POSES[i][k]) * f;
    if (etroit) { but.dx = 0; but.tour *= 0.6; }
    const sommet = Math.max(...jauges.map((b) => b.but), Math.min(hauteur(revenu), 8)), plus = Math.max(0, sommet - 5.4), aPlat = Math.max(0, fixe - 2);
    const oblique = Math.max(21 + plus * 2.2, (PAS * 3 + 2.8) / 2 / (TAN * ratio) + (etroit ? 1 : 0)), dessus = Math.max(7.2 / TAN, 7 / (TAN * ratio)) * 0.82;
    but.d *= oblique + (dessus - oblique) * aPlat * aPlat; but.y += plus * 0.42 * (1 - aPlat);
    if (etroit) { but.z += (JZ + 0.5 - but.z) * 0.75 * (1 - aPlat); but.y += (1 - aPlat) * 1.1; }
    // Reculer juste assez pour que la plus haute jauge reste sous le titre
    const marge = 1 - (2 * (etroit ? 168 : 128)) / a.h;
    for (let n = 0; n < 60 && fixe < 2.4; n++) {
      const cy = Math.cos(but.haut), sy = Math.sin(but.haut), cote = Math.cos(but.tour), y = sommet - but.y, z = JZ - but.z;
      const monte = y * cy - z * cote * sy, loin = but.d - z * cote * cy - y * sy;
      if (monte / (loin * TAN) <= marge) break;
      but.d *= 1.008; but.y += 0.16;
    }
  }
  const v3 = new THREE.Vector3();
  function avancer(dt) {
    let bouge = false;
    if (attente && attente !== ville) {
      if (ville && onde.value > 0) sens.v = -1; else installer(attente);
    }
    const cible = sens.v > 0 && ville ? 1 : 0;
    if (onde.value !== cible) { onde.value = reduit ? cible : THREE.MathUtils.clamp(onde.value + sens.v * dt * (sens.v > 0 ? 0.85 : 2.6), 0, 1); bouge = true; }
    if (!onde.value && attente !== ville) bouge = true;
    const rentre = 1 - THREE.MathUtils.clamp((fixe - 2.2) / 0.5, 0, 1); nappe.visible = rentre > 0; // vues du dessus, les jauges rentrent dans le sol
    for (const b of jauges) {
      b.g.visible = b.h > 0.05 || rentre > 0;
      if (b.retard > 0) { b.retard -= dt; bouge = true; }
      else { a.vers(b, "h", Math.max(0.02, b.but * rentre), 5); a.vers(b, "feu", b.ouvert ? 1 : 0, 5); a.vers(b, "saut", 0, 7); }
      if (b.h !== b.vh) graduer(b);
      b.verre.scale.set(L - 0.01, b.h, L - 0.01); b.plein.visible = b.feu > 0.004; b.plein.scale.set(L, Math.max(0.01, b.h * b.feu), L); b.toit.position.y = b.h - 0.045;
      b.g.position.set((b.i - 1.5) * PAS, 0, JZ); b.g.scale.set(1 + b.saut * 0.12, 1, 1 + b.saut * 0.12);
    }
    a.vers(eau, "y", hauteur(revenu), tenu ? 30 : prises); nappe.position.y = Math.max(0.04, eau.y);
    for (const k in cam) a.vers(cam, k, but[k], 5);
    a.dx = cam.dx; a.decaler();
    const tour = cam.tour + a.tour * -1 + a.vx * 0.12, haut = Math.min(1.52, cam.haut + a.vy * 0.07);
    a.camera.position.set(cam.x + cam.d * Math.sin(tour) * Math.cos(haut), cam.y + cam.d * Math.sin(haut), cam.z + cam.d * Math.cos(tour) * Math.cos(haut));
    a.camera.lookAt(cam.x, cam.y, cam.z); a.camera.updateMatrixWorld(); table.updateMatrixWorld(true);
    for (const b of jauges) {
      const [x, y] = a.projeter(v3.set(b.g.position.x, b.h + 0.1, JZ)); const h = etiquettes[b.nom].offsetHeight;
      etiquettes[b.nom].style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${Math.max(h + 2, y).toFixed(1)}px)`;
    }
    const [px, py] = a.projeter(v3.set(large / 2, eau.y, JZ + 1.2)), demi = poignee.offsetWidth / 2;
    poignee.style.transform = `translate(-50%,-50%) translate(${Math.min(a.l - demi - 6, Math.max(demi + 6, px + demi * 0.6)).toFixed(1)}px,${Math.min(a.h - 24, Math.max(24, py)).toFixed(1)}px)`;
    return bouge;
  }

  const verres = jauges.map((b) => b.verre);
  a.survoler = (e) => {
    const o = e && a.viser(e, [...verres, bati]), nom = o?.userData.nom;
    for (const b of jauges) etiquettes[b.nom].classList.toggle("vise", b.nom === nom);
    const i = o === bati ? bati.geometry.userData.rang[a.face * 3] : -1;
    if (i !== vise) { vise = i; colorer(); bulle.hidden = i < 0; if (i >= 0) { const [h, et, u] = ville.batiments[i]; bulle.textContent = `Bâtiment réel : ${h.toLocaleString("fr-FR")} m${et ? `, ${et} niveau${et > 1 ? "x" : ""}` : ""}${u ? `, ${["", "résidentiel", "commerces et services", "religieux", "annexe", "industriel", "agricole", "sportif"][u]}` : ""}`; } }
    if (e && i >= 0) { const r = hote.getBoundingClientRect(), d = bulle.offsetWidth / 2; bulle.style.transform = `translate(-50%,-140%) translate(${Math.min(a.l - d - 4, Math.max(d + 4, e.clientX - r.left))}px,${Math.max(60, e.clientY - r.top)}px)`; }
    return !!o;
  };
  a.toucher = (e) => { const o = a.viser(e, [...verres, bati]); if (o?.userData.nom) { jauges.find((b) => b.verre === o).saut = reduit ? 0 : 1; surJauge(o.userData.nom); } else if (e.pointerType === "touch") { vise = -2; a.survoler(e); } a.demander(); };
  let y0 = 0, r0 = 0;
  poignee.addEventListener("pointerdown", (e) => { tenu = true; y0 = e.clientY; r0 = revenu; poignee.setPointerCapture(e.pointerId); e.preventDefault(); });
  poignee.addEventListener("pointermove", (e) => { if (tenu) surRevenu(r0 + (((y0 - e.clientY) * 2 * cam.d * TAN) / a.h / Math.cos(cam.haut) / ETAGE) * EUROS); });
  for (const n of ["pointerup", "pointercancel"]) poignee.addEventListener(n, () => { tenu = false; cadrer(); a.demander(); });

  return {
    tourner: a.tourner,
    regler({ plafonds, revenu: r, doux }) {
      revenu = r; prises = doux ? 40 : 7;
      for (const b of jauges) { b.but = hauteur(plafonds[b.nom]); b.ouvert = r <= plafonds[b.nom]; }
      if (!tenu) cadrer(); a.demander();
    },
    quartier(v) { attente = v; a.demander(); },
    /** Avancée du récit, de 0 (réglages) à 3 (vue du dessus). */
    avancee(p) { if (p === fixe) return; fixe = p; cadrer(); a.demander(); },
    theme(sombre) {
      c = sombre ? NUIT : JOUR; vide.color.set(c.fond); a.ciel.intensity = c.ciel; a.soleil.intensity = c.soleil;
      for (const o of [vitre, bord, cadre]) o.material.color.set(c.encre);
      for (const b of jauges) { b.verre.material.color.set(c.verre); b.dalles.material.color.set(sombre ? "#d7e2f0" : "#ffffff"); }
      if (ville) { sol.map?.dispose(); sol.map = imprimer(ville, c); colorer(); } a.demander();
    },
  };
}

/* ---------- Le relief : l'écart de plafond entre communes ---------- */
export function creerRelief(hote, formes, { reduit, bulle, surCommune, grille }) {
  let couche = "plafonds", force = 1, colonne = -1, c = JOUR, choisie = "", survolee = "", entree = reduit ? 1 : 0;
  const cam = { d: 20 };
  const a = atelier(hote, reduit, { cadrer, avancer });
  a.soleil.position.set(-8, 9, 3);
  Object.assign(a.soleil.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  const plan = new THREE.Group(); a.monde.add(plan);
  const E = 10 / 660, traits = new THREE.LineBasicMaterial();
  const communes = formes.map(({ code, points }, i) => {
    const forme = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2((x - 317) * E, (340 - y) * E)));
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const mur = new THREE.MeshLambertMaterial(), m = new THREE.Mesh(geo, mur);
    m.castShadow = m.receiveShadow = true; m.userData.code = code;
    const lisere = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(forme.getPoints().map((p) => new THREE.Vector3(p.x, 1.002, -p.y))), traits);
    m.add(lisere); plan.add(m);
    geo.computeBoundingSphere();
    return { code, m, mur, h: 0.12, but: 0.12, haut: false, retard: i % 20 / 40, centre: geo.boundingSphere.center };
  });
  // Les carreaux de 1 km de l'Insee, un prisme par carreau
  const cote = grille.cote * E * 0.86, N = grille.carreaux.length, prismes = new THREE.InstancedMesh(boite, new THREE.MeshLambertMaterial(), N), objet = new THREE.Object3D(), RANG = { pop: 2, soc: 3, snv: 4 };
  prismes.castShadow = prismes.receiveShadow = true; prismes.frustumCulled = false; prismes.visible = false; prismes.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 14); plan.add(prismes);
  const maxi = Object.fromEntries(Object.entries(RANG).map(([k, i]) => [k, Math.max(...grille.carreaux.map((q) => q[i]))]));
  const h = new Float32Array(N), pale = new THREE.Color(), vif = new THREE.Color();
  function peindrePrismes() {
    const i = RANG[couche]; if (!i) return;
    pale.set(c === JOUR ? "#f3d9a8" : "#4a5468"); vif.set({ pop: "#12407c", soc: "#c8402a", snv: "#17875f" }[couche]); if (c === NUIT) vif.lerp(mixe.set("#ffffff"), 0.35);
    grille.carreaux.forEach((q, k) => prismes.setColorAt(k, k === colonne ? mixe.set("#ffcf3a") : mixe.copy(pale).lerp(vif, Math.sqrt(q[i] / maxi[couche]))));
    prismes.instanceColor.needsUpdate = true;
  }
  function cadrer() { a.dx = a.l > 820 ? 0.16 : 0; a.decaler(); cam.d = Math.max(5.1 / TAN / 1.05, (a.l > 820 ? 7.6 : 5.6) / (TAN * a.camera.aspect)) + 1.5; }
  const v = new THREE.Vector3(), mixe = new THREE.Color();
  function peindre(o) {
    o.mur.color.set(o.haut && couche === "plafonds" ? c.encre : c.platre);
    if (o.code === choisie && couche === "plafonds") o.mur.color.set("#e08a00"); else if (o.code === survolee) o.mur.color.lerp(mixe.set("#e08a00"), 0.45);
  }
  function avancer(dt) {
    let bouge = false;
    if (entree < 1) { entree = Math.min(1, entree + dt * 1.1); bouge = true; }
    for (const o of communes) { a.vers(o, "h", entree < o.retard ? 0.04 : couche === "plafonds" ? 0.12 + (o.but - 0.12) * force : 0.1, 6); o.m.scale.y = o.h; }
    const i = RANG[couche], doux = reduit ? 1 : 1 - Math.exp(-dt * 7); let vu = false;
    for (let k = 0; k < N; k++) {
      const q = grille.carreaux[k], but = i ? (q[i] / maxi[couche]) * (couche === "snv" ? 1.5 : 3) * force : 0;
      if (Math.abs(but - h[k]) > 0.002) { h[k] += (but - h[k]) * doux; bouge = true; } else h[k] = but;
      if (h[k] > 0.004) vu = true;
      objet.position.set((q[0] - 317) * E, 0.1, (q[1] - 340) * E); objet.rotation.y = -grille.angle; objet.scale.set(cote, Math.max(0.0001, h[k]), cote); objet.updateMatrix(); prismes.setMatrixAt(k, objet.matrix);
    }
    prismes.visible = vu; prismes.instanceMatrix.needsUpdate = true;
    plan.rotation.y = a.tour;
    a.camera.position.set(a.vx * 1.5, cam.d * 0.74 - a.vy, cam.d * 0.68); a.camera.lookAt(0, 0, 0.1); a.camera.updateMatrixWorld(); plan.updateMatrixWorld(true);
    const p = colonne >= 0 && i && grille.carreaux[colonne], o = p ? { h: 0.1 + h[colonne], centre: { x: (p[0] - 317) * E, z: (p[1] - 340) * E } } : communes.find((k) => k.code === (survolee || (i ? "" : choisie))); bulle.hidden = !o;
    if (o) { const [x, y] = a.projeter(v.set(o.centre.x, o.h + 0.08, o.centre.z).applyMatrix4(plan.matrixWorld)); const demi = bulle.offsetWidth / 2; bulle.style.transform = `translate(-50%,-100%) translate(${Math.min(a.l - demi, Math.max(demi, x)).toFixed(1)}px,${Math.max(bulle.offsetHeight, y).toFixed(1)}px)`; }
    return bouge;
  }
  const cibles = communes.map((o) => o.m);
  a.survoler = (e) => {
    if (couche !== "plafonds") {
      const o = e && a.viser(e, [prismes]), k = o ? a.instance : -1;
      if (k !== colonne) { colonne = k; peindrePrismes(); if (k >= 0) { const v = grille.carreaux[k][RANG[couche]].toLocaleString("fr-FR"); bulle.textContent = { pop: `${v} habitants`, soc: `${v} logements sociaux`, snv: `${v} € de niveau de vie moyen` }[couche]; } a.demander(); }
      return k >= 0;
    }
    const code = (e && a.viser(e, cibles)?.userData.code) || "";
    if (code !== survolee) { survolee = code; communes.forEach(peindre); surCommune(code || choisie, false); a.demander(); }
    return !!code;
  };
  a.toucher = (e) => { if (couche !== "plafonds") { colonne = -2; a.survoler(e); return; } const code = a.viser(e, cibles)?.userData.code; if (code) surCommune(code, true); };
  return {
    tourner: a.tourner,
    /** ecarts : { code: euros au-dessus du plafond ordinaire d'Île-de-France } */
    regler(ecarts, code) { choisie = code; for (const o of communes) { o.haut = ecarts[o.code] > 0; o.but = 0.12 + ecarts[o.code] / 6500; peindre(o); } a.demander(); },
    /** couche : plafonds, pop, soc ou snv ; force : de 0 à 1, suit le défilement. */
    montrer(nom, f) { if (nom !== couche) { couche = nom; colonne = -1; peindrePrismes(); } force = f; communes.forEach(peindre); a.demander(); },
    theme(sombre) { c = sombre ? NUIT : JOUR; traits.color.set(sombre ? "#22324a" : "#9fb3c5"); a.ciel.intensity = c.ciel; a.soleil.intensity = c.soleil; communes.forEach(peindre); peindrePrismes(); a.demander(); },
  };
}
