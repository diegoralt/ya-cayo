"""Parity with the retired src/catalog.js: its outputs for these inputs, frozen at commit 379462f in fixtures/catalog.json."""
import json
import unittest
from pathlib import Path

from catalog import CATALOG, build_ticket, propose_by_rules, shape_proposal, text_too_long

FIXTURE = Path(__file__).parent / "fixtures" / "catalog.json"
TEXTS = ["tres piezas de pan", "dos o tres cafés", "un café, 2 o 3 panes", "Dos cafés y un pan dulce", "un café, 2 jugos + capuchino", "un café y otro café",
         "dos cafés un pan", "dos cafés con un pan", "2 jugos 1 café", "doce cafés", "un café y una pizza", "", "   ",
         "una pizza", None, "25 cafés", "0 cafés", "a, b, c, d, e, f", "dos cafés y un pan", "veinte jugos y 1 concha",
         "CAPUCHINOS e americanos", "dieciséis panes", "un café y un jugo", "cafetería y panadería",
         "café" * 30, "3 cafés, 3 capuchinos, 3 jugos, 3 panes", "007 jugos", "pañuelo y jugo",
         "un café con una pizza", "dos cafés con torta, un pan", "tres piezas de pan dulce por favor",
         "un café americano", "un pan de concha", "dos cafés americanos", "un café con otro café"]
TICKETS = [None, {}, [], "cafe", [{"id": "pizza", "qty": 1}], [{"id": "__proto__", "qty": 1}], [{"qty": 1}], [None],
           [{"id": "cafe", "qty": 1}, {"id": "cafe", "qty": 1}], [{"id": "cafe", "qty": 0}], [{"id": "cafe", "qty": 21}],
           [{"id": "cafe", "qty": 1.5}], [{"id": "cafe", "qty": "2"}], [{"id": "cafe", "qty": True}], [{"id": "cafe"}],
           [{"id": "cafe", "qty": 1}] * 11, [{"id": "cafe", "qty": 1}, {"id": "pan", "qty": 1}], [{"id": "jugo", "qty": 2}],
           [{"id": "cafe", "qty": 2}, {"id": "pan", "qty": 1}], [{"id": "pan", "qty": 1}, {"id": "capu", "qty": 1}],
           [{"id": "cafe", "qty": 1, "priceCents": 1, "amount": 0.01, "concept": "x"}], [{"id": "capu", "qty": 20}]]
LENGTHS = ["x" * 300, "x" * 301, "😀" * 150, "😀" * 151, 42, None]
MODES = ["live", "test"]


class Parity(unittest.TestCase):
    def test_same_as_node(self):
        js = json.loads(FIXTURE.read_text())
        self.assertEqual(CATALOG, js["catalog"])
        self.assertEqual([propose_by_rules(t) for t in TEXTS], js["proposals"])
        # One deliberate difference with the JS original: over the cap is no longer a doubt (cash and transfer have no cap).
        for s in js["shaped"]:
            if any(d.startswith("pasa del máximo") for d in s["doubts"]):
                s["doubts"] = [d for d in s["doubts"] if not d.startswith("pasa del máximo")]
                s["incomplete"] = bool(s["doubts"])
        self.assertEqual([shape_proposal(propose_by_rules(t), m) for t in TEXTS for m in MODES], js["shaped"])
        self.assertEqual([build_ticket(l_, m) for l_ in TICKETS for m in MODES], js["tickets"])
        self.assertEqual([text_too_long(t) for t in LENGTHS], js["lengths"])


if __name__ == "__main__":
    unittest.main()
