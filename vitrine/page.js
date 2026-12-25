import { PROGRAMMES, plafonds, categorieSociale } from "./modele.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const euros = (n) => `${Math.round(n).toLocaleString("fr-FR")} €`;
const MAX = 180000, reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const charger = async (f) => (await fetch(f)).json(), quartiers = {};
const donnees = await charger("plafonds.json");
const formes = $$("#carte path").map((p) => {
  const n = p.getAttribute("d").match(/-?\d+/g).map(Number), points = [[n[0], n[1]]];
  for (let i = 2; i < n.length; i += 2) points.push([points.at(-1)[0] + n[i], points.at(-1)[1] + n[i + 1]]);
  return { code: p.dataset.c, nom: p.dataset.n, abc: p.dataset.z, points };
});
const etat = { adultes: 1, charge: 1, jeune: false, handicap: false, revenu: 40000, lieu: null, programme: "PLUS", couche: "plafonds" };
let rue = null, relief = null, montee = 0, annonce = 0, regardee = "", affiche = "";
const lieuRadio = (r) => ({ code: r.value, nom: r.dataset.nom, abc: r.dataset.abc, plan: r.dataset.plan, quartier: r.dataset.lieu });
etat.lieu = lieuRadio($("[name=ville]:checked"));

const zone = (abc) => `zone ${abc === "Abis" ? "A bis" : abc}`;
const a = (nom) => (/^Le /.test(nom) ? `au ${nom.slice(3)}` : /^Les /.test(nom) ? `aux ${nom.slice(4)}` : `à ${nom}`);
const liste = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} et ${l.at(-1)}`);

function pourquoi() {
  const { adultes, charge, jeune, handicap } = etat, personnes = adultes + charge, n = categorieSociale(etat);
  if (n === personnes) return "";
  const cause = adultes === 1 && charge ? "Un parent seul" : adultes === 2 && !charge && jeune ? "Un jeune couple" : "Un ménage avec la carte invalidité";
  const cumul = handicap && (adultes === 1 && charge || adultes === 2 && !charge && jeune) ? " Les majorations ne se cumulent pas." : "";
  return `${cause} est compté une personne de plus pour le logement social : c’est la silhouette en pointillés.${cumul}`;
}

function afficher(doux = false) {
  const p = plafonds(donnees, etat, etat.lieu), ouverts = PROGRAMMES.filter((k) => etat.revenu <= p[k]);
  const social = categorieSociale(etat), personnes = etat.adultes + etat.charge;
  if (document.activeElement !== $("#revenu")) $("#revenu").value = etat.revenu;
  $("#curseur").value = etat.revenu; $("#curseur").setAttribute("aria-valuetext", euros(etat.revenu)); $("#curseur").style.setProperty("--part", `${(etat.revenu / MAX) * 100}%`);
  for (const k of ["adultes", "charge"]) for (const o of $$(`output.${k}`)) o.value = etat[k];
  $("#famille").innerHTML = [...Array(etat.adultes).fill(""), ...Array(etat.charge).fill("charge"), ...Array(social - personnes).fill("plus")].map((k) => `<svg class="${k}" viewBox="0 0 20 48"><circle cx="10" cy="7" r="5.5"/><path d="M3 20a7 5 0 0 1 14 0v11h-3v15H6V31H3z"/></svg>`).join("");
  for (const b of $$("[data-champ]")) { const v = etat[b.dataset.champ] + +b.dataset.pas; b.setAttribute("aria-disabled", v < (b.dataset.champ === "adultes" ? 1 : 0) || v > (b.dataset.champ === "adultes" ? 3 : 5)); }
  $("#jeune").disabled = etat.adultes !== 2 || etat.charge > 0; $("#jeune").checked = etat.jeune && !$("#jeune").disabled;
  $("#plaque-nom").textContent = etat.lieu.nom; $("#plaque-zone").textContent = zone(etat.lieu.abc); $("#poignee-valeur").textContent = euros(etat.revenu);
  for (const k of PROGRAMMES) {
    const ok = etat.revenu <= p[k], e = $(`#e-${k}`), li = $(`[data-p=${k}]`), ecart = p[k] - etat.revenu;
    e.className = ok ? "ouvert" : ""; e.innerHTML = `<b>${ok ? "✓ " : ""}${k}</b> ${euros(p[k])}`;
    li.classList.toggle("ouvert", ok);
    li.querySelector(".marge").innerHTML = `<b>${euros(p[k])}</b> ${ecart === 0 ? "pile au plafond" : ok ? `${euros(ecart)} de marge` : `dépassé de ${euros(-ecart)}`}`;
  }
  const texte = `${a(etat.lieu.nom).replace(/^./, (l) => l.toUpperCase())}, avec ${euros(etat.revenu)} par an, ` + (ouverts.length ? `ce ménage respecte ${ouverts.length > 1 ? "les plafonds" : "le plafond"} ${liste(ouverts)}.` : "ce ménage dépasse les quatre plafonds.");
  $("#verdict").textContent = texte; $("#pourquoi").textContent = pourquoi();
  clearTimeout(annonce); if (!montee) annonce = setTimeout(() => { $("#annonce").textContent = `${texte} ${pourquoi()}`; }, 700);
  rue?.regler({ plafonds: p, revenu: etat.revenu, doux }); planter();
  if (!doux) carte();
}

/** Le plan réel affiché ; une commune sans plan garde le précédent, et la légende le dit. */
async function planter() {
  const l = etat.lieu;
  if (l.plan && rue && affiche !== l.plan) {
    affiche = l.plan;
    try { const v = (quartiers[l.plan] ??= await charger(`villes/${l.plan}.json`)); if (affiche === l.plan) rue.quartier(v); } catch { affiche = ""; }
  }
  const r = $(`[data-plan="${affiche || "paris"}"]`);
  $("#origine").textContent = `Plan réel : ${r.dataset.nom}, ${r.dataset.lieu}${l.plan ? "" : ` (pas de plan pour ${l.nom})`}.`;
}

/* ---- La carte ---- */
const de = (lieu) => plafonds(donnees, etat, lieu)[etat.programme];
const reste = () => de({ code: "77288", abc: "A" }); // hors Paris et limitrophes, zone A
function carte() {
  const base = reste(), ecarts = Object.fromEntries(formes.map((f) => [f.code, de(f) - base]));
  relief?.regler(ecarts, etat.lieu.code);
  for (const p of $$("#carte path")) p.classList.toggle("choisie", p.dataset.c === etat.lieu.code);
  $("#commune").value = formes.some((f) => f.code === etat.lieu.code) ? etat.lieu.code : "";
  lire(regardee);
}
function lire(code) {
  regardee = code;
  if (etat.couche !== "plafonds") { $("#lecture").textContent = { pop: "Habitants par kilomètre carré. Paris dépasse 40 000 dans ses carreaux les plus denses.", soc: "Logements sociaux par kilomètre carré.", snv: "Niveau de vie moyen par personne, en euros par an." }[etat.couche]; return; }
  const f = formes.find((k) => k.code === (code || etat.lieu.code)), n = etat.programme, base = reste();
  if (!f) { $("#lecture").textContent = `Touchez une commune de la carte pour lire son plafond ${n}.`; return; }
  const v = de(f), e = v - base;
  $("#lecture").innerHTML = `<b></b> plafond ${n} de ${euros(v)}` + (e ? `, soit ${euros(e)} de plus que le reste de l’Île-de-France${n === "LLI" ? " en zone A" : ""}.` : Object.values(formes).some((k) => de(k) > base) ? ", la grille ordinaire d’Île-de-France." : ". Pour ce ménage, les deux grilles sont égales : ajoutez une personne à charge.");
  $("#lecture b").textContent = `${f.nom} : `;
  $("#bulle").textContent = f.nom;
}
function choisirCommune(code) {
  const f = formes.find((k) => k.code === code); if (!f) return;
  etat.lieu = { ...f }; const r0 = $(`[name=ville][value="${code}"]`); if (r0) etat.lieu = lieuRadio(r0);
  for (const r of $$("[name=ville]")) r.checked = r.value === code;
  regardee = ""; afficher();
}
{
  const s = $("#commune"); s.add(new Option("Choisir une commune", ""));
  for (const [dep, titre] of [["75", "Paris"], ["92", "Hauts-de-Seine"], ["93", "Seine-Saint-Denis"], ["94", "Val-de-Marne"]]) {
    const g = document.createElement("optgroup"); g.label = titre;
    for (const f of formes.filter((k) => k.code.startsWith(dep)).sort((x, y) => x.nom.localeCompare(y.nom, "fr"))) g.append(new Option(f.nom, f.code));
    s.append(g);
  }
  s.addEventListener("change", () => choisirCommune(s.value));
}
function couche(nom, force = 1) {
  if (nom !== etat.couche) { etat.couche = nom; for (const r of $$("[name=couche]")) r.checked = r.value === nom; $("#frontiere").dataset.couche = nom; lire(""); }
  relief?.montrer(nom, force);
}
for (const r of $$("[name=couche]")) r.addEventListener("change", () => couche(r.value));
for (const r of $$("[name=programme]")) r.addEventListener("change", () => { etat.programme = r.value; carte(); });

/* ---- La scène occupe la place laissée par le pupitre ---- */
for (const p of $$(".pupitre")) new ResizeObserver(() => p.parentElement.style.setProperty("--pupitre", `${p.offsetHeight}px`)).observe(p);

/* ---- Réglages ---- */
function revenu(v, doux = true) { arreter(); etat.revenu = Math.max(0, Math.min(MAX, Math.round(v) || 0)); afficher(doux); }
$("#revenu").addEventListener("input", (e) => revenu(e.target.valueAsNumber, false));
$("#revenu").addEventListener("blur", () => afficher());
$("#curseur").addEventListener("input", (e) => revenu(e.target.valueAsNumber));
for (const b of $$("[data-champ]")) b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; arreter(); etat[b.dataset.champ] += +b.dataset.pas; if (etat.adultes !== 2 || etat.charge) etat.jeune = false; afficher(); });
for (const id of ["jeune", "handicap"]) $(`#${id}`).addEventListener("change", (e) => { etat[id] = e.target.checked; afficher(); });
for (const r of $$("[name=ville]")) r.addEventListener("change", () => { etat.lieu = lieuRadio(r); regardee = ""; afficher(); });
for (const li of $$("#lignes li")) li.querySelector("button").addEventListener("click", () => auPlafond(li.dataset.p));
const auPlafond = (k) => revenu(plafonds(donnees, etat, etat.lieu)[k], false);

/* ---- Le revenu monte tout seul, éteint la rue, puis revient ---- */
const bouton = $("#monter");
function arreter() { if (montee) cancelAnimationFrame(montee); montee = 0; bouton.textContent = "Faire monter le revenu"; }
bouton.addEventListener("click", () => {
  if (montee) { arreter(); afficher(); return; }
  const p = Object.values(plafonds(donnees, etat, etat.lieu)), haut = Math.min(MAX, Math.max(...p) * 1.06), retour = etat.revenu;
  if (reduit) { const suivant = p.filter((x) => x >= etat.revenu).sort((x, y) => x - y)[0]; revenu(suivant === undefined ? 0 : suivant + 1, false); return; }
  const t0 = performance.now(), D = 6500, R = 1300; bouton.textContent = "Arrêter";
  const pas = (t) => {
    const s = Math.max(0, t - t0);
    if (s >= D + 900 + R) { arreter(); etat.revenu = retour; afficher(); return; }
    const x = s < D ? s / D : s < D + 900 ? 1 : 0, r = Math.max(0, (s - D - 900) / R);
    etat.revenu = Math.round((r ? haut + (retour - haut) * (1 - (1 - r) ** 3) : haut * x) / 100) * 100;
    montee = requestAnimationFrame(pas); afficher(true);
  };
  montee = requestAnimationFrame(pas);
});

/* ---- Grilles, toujours lues dans le fichier de l'application ---- */
for (const tr of $$("#grilles tr")) {
  const g = tr.dataset.g.split(".").reduce((o, k) => o[k], donnees);
  Object.values(g).forEach((v, i) => { tr.cells[i + 2].textContent = (i === 6 ? "+ " : "") + v.toLocaleString("fr-FR"); });
}

/* ---- Thème ---- */
const theme = $("#theme"), sombre = () => document.documentElement.dataset.theme === "sombre";
const teinter = () => { theme.textContent = sombre() ? "Thème clair" : "Thème sombre"; $("meta[name=theme-color]").content = sombre() ? "#0f1b2e" : "#e6eff6"; rue?.theme(sombre()); relief?.theme(sombre()); };
theme.hidden = false;
theme.addEventListener("click", () => {
  if (sombre()) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = "sombre";
  try { localStorage.setItem("cartologement-theme", sombre() ? "sombre" : "clair"); } catch { /* stockage refusé */ }
  teinter();
});
teinter(); afficher();

/* ---- La 3D, après le texte ---- */
const clavier = (hote, scene, vertical) => {
  hote.tabIndex = 0; hote.setAttribute("role", "group");
  hote.addEventListener("mousedown", (e) => e.preventDefault());
  hote.addEventListener("keydown", (e) => {
    const cote = { ArrowLeft: 0.15, ArrowRight: -0.15 }[e.key], haut = vertical && { ArrowUp: 1000, ArrowDown: -1000 }[e.key];
    if (!cote && !haut) return;
    e.preventDefault(); if (cote) scene.tourner(cote); else revenu(etat.revenu + haut);
  });
};
/* ---- Le récit : le défilement joue avec les mêmes réglages que le visiteur ---- */
const borne = (x) => Math.max(0, Math.min(1, x)), villes = $$("[name=ville]").map(lieuRadio);
const exemples = {
  famille: (q) => ({ adultes: 1, charge: Math.min(5, Math.floor(q * 6)), revenu: 60000, lieu: villes[0] }),
  villes: (q) => ({ adultes: 2, charge: 2, revenu: 60000, lieu: villes[Math.min(4, Math.floor(q * 5))] }),
};
let gardes = null, cle = "", cleCouche = "", prevu = 0;
function jouer(nom, q) {
  const e = exemples[nom]?.(q), k = e ? `${nom}${e.charge}${e.lieu.code}` : "";
  if (k === cle) return;
  if (e) { gardes ??= { ...etat }; arreter(); Object.assign(etat, e, { jeune: false, handicap: false }); }
  else if (gardes) { const { couche: c, programme } = etat; Object.assign(etat, gardes, { couche: c, programme }); gardes = null; }
  cle = k; for (const r of $$("[name=ville]")) r.checked = r.value === etat.lieu.code;
  afficher();
}
function suivre() {
  prevu = 0; if (!document.documentElement.classList.contains("recit")) return;
  const H = innerHeight; let pose = 0, scene = "", q = 0;
  for (const el of $$("#rue article")) {
    const b = el.getBoundingClientRect(); pose += borne((H - b.top) / (H * 0.7));
    if (b.top < H * 0.55) { scene = el.dataset.etape; q = borne((H * 0.4 - b.top) / (b.height - H)); }
  }
  rue?.avancee(pose); $("#rue").classList.toggle("parti", pose > 0.35); $("#rue").classList.toggle("dessus", pose > 2.5); jouer(scene, q);
  let c = "", f = 1;
  for (const el of $$("#frontiere article")) { const b = el.getBoundingClientRect(); if (b.top < H * 0.75) { c = el.dataset.couche; f = borne((H * 0.75 - b.top) / (H * 0.7)); } }
  if (c && (c !== cleCouche || c === etat.couche)) { cleCouche = c; couche(c, f); }
}
const planifier = () => { prevu ||= requestAnimationFrame(suivre); };
addEventListener("scroll", planifier, { passive: true }); addEventListener("resize", planifier);
for (const b of $$(".exemple")) b.addEventListener("click", () => { const n = b.closest("article").dataset.etape; Object.assign(etat, exemples[n](n === "villes" ? 0.5 : 0.5), { jeune: false, handicap: false }); for (const r of $$("[name=ville]")) r.checked = r.value === etat.lieu.code; afficher(); $("#rue").scrollIntoView(); });

try {
  const { creerRue, creerRelief } = await import("./scene.js"), hote = $("#scene");
  rue = creerRue(hote, { reduit, etiquettes: Object.fromEntries(PROGRAMMES.map((k) => [k, $(`#e-${k}`)])), poignee: $("#poignee"), surRevenu: (v) => { $("#poignee").classList.add("prise"); revenu(Math.round(v / 100) * 100); }, bulle: $("#bulle-bati"), surJauge: auPlafond });
  hote.setAttribute("aria-label", "Quartier et jauges en 3D. Flèches haut et bas : revenu. Flèches gauche et droite : tourner."); clavier(hote, rue, true);
  hote.classList.add("prete"); rue.theme(sombre()); afficher(); planifier();
  const plan = $("#plan"), oeil = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; oeil.disconnect();
    try {
      const grille = await charger("carreaux.json");
      relief = creerRelief(plan, formes, { reduit, grille, bulle: $("#bulle"), surCommune: (code, choix) => (choix ? choisirCommune(code) : lire(code)) });
      plan.setAttribute("aria-label", "Carte en relief. Flèches gauche et droite : tourner. Le menu Commune permet de choisir."); clavier(plan, relief, false);
      plan.classList.add("prete"); relief.theme(sombre()); carte(); couche(etat.couche); planifier();
    } catch { relief = null; }
  }, { rootMargin: "500px" });
  oeil.observe(plan);
} catch { rue = null; document.documentElement.classList.add("sans-3d"); document.documentElement.classList.remove("recit"); }
