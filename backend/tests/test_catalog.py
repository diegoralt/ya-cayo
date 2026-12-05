"""Parity with src/catalog.js: runs the JS original through node on the same inputs and compares the outputs,
so the two catalogs (prices, patterns, concepts, rules capture) can never drift apart."""
import json
import subprocess
import unittest
from pathlib import Path

from catalog import CATALOG, build_ticket, propose_by_rules, shape_proposal, text_too_long

ROOT = Path(__file__).resolve().parents[2]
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

JS = """
import { CATALOG, buildTicket, proposeByRules, shapeProposal, textTooLong } from './src/catalog.js';
const { texts, tickets, lengths, modes } = JSON.parse(process.argv[1]);
const u = (v) => (v === null ? undefined : v);
console.log(JSON.stringify({
  catalog: CATALOG,
  proposals: texts.map((t) => proposeByRules(u(t))),
  shaped: texts.flatMap((t) => modes.map((m) => shapeProposal(proposeByRules(u(t)), { chargeMode: m }))),
  tickets: tickets.flatMap((l) => modes.map((m) => buildTicket(u(l), { chargeMode: m }))),
  lengths: lengths.map((t) => textTooLong(u(t))),
}));
"""


class Parity(unittest.TestCase):
    def test_same_as_node(self):
        arg = json.dumps({"texts": TEXTS, "tickets": TICKETS, "lengths": LENGTHS, "modes": MODES})
        js = json.loads(subprocess.run(["node", "--input-type=module", "-e", JS, arg], cwd=ROOT, check=True,
                                       capture_output=True, text=True).stdout)
        self.assertEqual(CATALOG, js["catalog"])
        self.assertEqual([propose_by_rules(t) for t in TEXTS], js["proposals"])
        self.assertEqual([shape_proposal(propose_by_rules(t), m) for t in TEXTS for m in MODES], js["shaped"])
        self.assertEqual([build_ticket(l_, m) for l_ in TICKETS for m in MODES], js["tickets"])
        self.assertEqual([text_too_long(t) for t in LENGTHS], js["lengths"])


if __name__ == "__main__":
    unittest.main()
