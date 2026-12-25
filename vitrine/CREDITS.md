# Crédits de la page de présentation

| Fichier | Contenu | Source | Licence |
|---|---|---|---|
| `villes/*.json` | Bâtiments (emprise, hauteur, niveaux, usage), rues, eau et jardins de cinq quartiers : Paris, Melun, Lyon, Dijon, Guéret. Extraits simplifiés, interrogés le 25 décembre 2026 | [IGN, BD TOPO](https://cartes.gouv.fr/rechercher-une-donnee/dataset/IGNF_BD-TOPO), service `data.geopf.fr` | [Licence Ouverte 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf) |
| `carreaux.json` | Habitants, logements sociaux et niveau de vie moyen, regroupés par kilomètre carré depuis `processed/geometries/grid_75, 92, 93, 94.geojson`. 18 carreaux de 2 ou 4 km écartés. Année non indiquée dans le dépôt | [Insee, Filosofi, données carroyées](https://www.insee.fr/fr/statistiques/8735171) | Données publiques de l'Insee, réutilisation libre avec mention de la source |
| `plafonds.json` | Copie exacte de `etl/plafonds_ressources.json` (contrôlée à chaque publication) | [Action Logement](https://www.actionlogement.fr/sites/default/files/2026-01/20260109_Plafonds-ressources-locatifs_Janv26.pdf), [BOFiP](https://bofip.impots.gouv.fr/doctrine/BOI-BAREME-000017) | Données publiques |
| Carte de `index.html` | Contours simplifiés depuis `processed/communes_idf.geojson` ; noms et zones A bis à C au 26 juin 2026 | [Ministère, zonage ABC](https://www.data.gouv.fr/datasets/liste-des-communes-selon-le-zonage-abc) | Données publiques |
| `repli.webp`, `partage.png` | Captures de cette page, donc © IGN, BD TOPO pour le quartier | | Licence Ouverte 2.0 |
| `vendor/three.module.min.js` | Three.js | [threejs.org](https://threejs.org) | MIT, voir `vendor/three-LICENSE.txt` |

Aucun bâtiment montré n'est présenté comme un logement social ou disponible. Les quatre tours colorées sont des jauges.
