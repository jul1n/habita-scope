"""Essais du calcul d'éligibilité (plafonds 2026), sans données réelles."""
import os
import unittest

os.environ["DATABASE_URL"] = "sqlite://"

from fastapi import HTTPException
from sqlalchemy import text

import main


class Categories(unittest.TestCase):
    def test_social(self):
        cases = {  # (adultes, à charge, jeune ménage, handicap) : catégorie
            (1, 0, False, False): 1,
            (1, 0, False, True): 2,
            (2, 0, False, False): 2,
            (2, 0, True, False): 3,
            (2, 0, True, True): 3,  # pas de cumul
            (1, 1, False, False): 3,
            (1, 1, False, True): 3,  # pas de cumul
            (1, 2, False, False): 4,
            (1, 4, False, False): 6,
            (1, 5, False, False): 7,
            (2, 1, False, False): 3,
            (2, 1, False, True): 4,
            (2, 5, False, False): 7,
        }
        for household, category in cases.items():
            self.assertEqual(main.social_category(*household), category, household)

    def test_intermediate(self):
        for household, category in {(1, 0): 1, (2, 0): 2, (1, 1): 3, (2, 1): 3, (2, 4): 6, (3, 0): 3}.items():
            self.assertEqual(main.lli_category(*household), category, household)

    def test_zones(self):
        for code, zone in {"75112": "paris_limitrophes", "93066": "paris_limitrophes", "92050": "IDF",
                           "77288": "IDF", "69123": "province", "2A004": "province"}.items():
            self.assertEqual(main.social_zone(code), zone, code)


class Simulation(unittest.TestCase):
    def setUp(self):
        self.db = main.SessionLocal()
        self.addCleanup(self.db.close)
        columns = ("logements_plai logements_plus logements_pls logements_sociaux_total "
                   "logements_t1 logements_t2 logements_t3 logements_t4 logements_t5_plus").split()
        self.db.execute(text("DROP TABLE IF EXISTS indicateurs_communes_idf"))
        self.db.execute(text("CREATE TABLE indicateurs_communes_idf (code_commune TEXT, nom_commune TEXT, zone_abc TEXT, "
                             "zone_sociale TEXT, ratio_demandes_attributions REAL, " + " INTEGER, ".join(columns) + " INTEGER)"))
        for code, zone, ratio in (("75112", "Abis", 20), ("77288", "A", 8), ("69123", "A", 3), ("23096", "C", None)):
            self.db.execute(text("INSERT INTO indicateurs_communes_idf VALUES (:c, 'Essai', :z, '', :r, 1, 1, 1, 9, 1, 2, 3, 2, 1)"),
                            {"c": code, "z": zone, "r": ratio})

    def simulate(self, code, **household):
        data = {"adults": 1, "revenu_fiscal": 40000, **household}
        return main.simulate_eligibility(main.SimulationInput(code_commune=code, **data), self.db)

    def test_single_parent_in_paris(self):
        result = self.simulate("75112", children=1)
        self.assertEqual((result.plafond_plai, result.plafond_plus, result.plafond_pls, result.plafond_lli),
                         (31643, 52740, 68562, 86878))
        self.assertTrue(result.eligible_plus)
        self.assertFalse(result.eligible_plai)

    def test_other_zones(self):
        self.assertEqual(self.simulate("77288", children=1).plafond_plus, 48362)
        self.assertEqual(self.simulate("69123", children=1).plafond_plus, 37584)
        self.assertEqual(self.simulate("77288", children=6).plafond_plus, 77171 + 2 * 8598)

    def test_unknown_tension(self):
        result = self.simulate("23096")
        self.assertEqual(result.plafond_lli, 32530)
        self.assertIn("n'est pas connu", result.commentaire)

    def test_unknown_town(self):
        with self.assertRaises(HTTPException):
            self.simulate("99999")


if __name__ == "__main__":
    unittest.main()
