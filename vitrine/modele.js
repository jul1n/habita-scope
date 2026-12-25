// Les règles de l'application (backend/main.py), réécrites à l'identique pour le navigateur.
export const PROGRAMMES = ["PLAI", "PLUS", "PLS", "LLI"];
const CLES = ["1_personne", "2_personnes", "3_personnes", "4_personnes", "5_personnes", "6_personnes"];

export const plafond = (grille, categorie) =>
  categorie <= 6 ? grille[CLES[categorie - 1]] : grille["6_personnes"] + (categorie - 6) * grille.par_personne_supp;

export function zoneSociale(donnees, code) {
  if (code.startsWith("75") || code in donnees.social.communes_limitrophes_paris) return "paris_limitrophes";
  return ["77", "78", "91", "92", "93", "94", "95"].includes(code.slice(0, 2)) ? "IDF" : "province";
}

/** Personne seule avec enfant, jeune couple et handicap montent d'une catégorie, sans cumul. */
export function categorieSociale({ adultes, charge, jeune, handicap }) {
  const personnes = adultes + charge;
  let categorie = personnes;
  if (adultes === 1 && charge > 0) categorie = personnes + 1;
  else if (adultes === 2 && charge === 0 && jeune) categorie = 3;
  if (handicap && personnes <= 5) categorie = Math.max(categorie, personnes + 1);
  return categorie;
}

export function categorieLli({ adultes, charge }) {
  const aCharge = charge + Math.max(0, adultes - 2);
  return aCharge ? 2 + aCharge : adultes;
}

/** Les quatre plafonds d'un ménage dans une commune ; abc : « Abis », « A », « B1 », « B2 » ou « C ». */
export function plafonds(donnees, menage, { code, abc }) {
  const social = donnees.social.zones[zoneSociale(donnees, code)], categorie = categorieSociale(menage);
  const lli = donnees.intermediaire_lli.zones[abc === "Abis" ? "A_bis" : abc];
  return { PLAI: plafond(social.PLAI, categorie), PLUS: plafond(social.PLUS, categorie), PLS: plafond(social.PLS, categorie), LLI: plafond(lli, categorieLli(menage)) };
}
