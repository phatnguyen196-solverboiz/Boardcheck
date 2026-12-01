import copy
import csv
import json
import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills" / "boardcheck" / "scripts"))
from boardcheck import build, write_case
from simulate import simulate

FIXTURE = ROOT / "examples" / "divider" / "case.json"
ENGINE = os.getenv("NGSPICE") or shutil.which("ngspice_con") or shutil.which("ngspice")


class CircuitTests(unittest.TestCase):
    def setUp(self):
        self.case = json.loads(FIXTURE.read_text(encoding="utf-8-sig"))
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.path = self.root / "case.json"
        self.out = self.root / "run"
        shutil.copy(FIXTURE.with_name("top.svg"), self.root)

    def save(self):
        self.path.write_text(json.dumps(self.case), encoding="utf-8")

    def test_hidden_pin_retains_inventory(self):
        self.case["parts"][0]["pins"]["1"]["net"] = None
        self.save()
        self.assertEqual(simulate(self.path, self.out, "missing-engine"), 2)
        self.assertFalse((self.out / "board.cir").exists())
        self.assertTrue((self.out / "report.html").is_file())
        self.assertIn("R1.1", (self.out / "status.json").read_text())

    def test_unreadable_value_and_open_question(self):
        self.case["parts"][1]["value"] = None
        self.case["unknowns"] = ["backside via occluded"]
        self.assertEqual(len(build(self.case)[4]), 2)

    def test_validate_references_mapping_geometry(self):
        for field, value in [("order", ["1","1"]), ("evidence", "missing"),
                             ("location", {"view":"top","box":[0.9,0,0.3,1]})]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                case = copy.deepcopy(self.case)
                case["parts"][0][field] = value
                build(case)

    def test_no_stale_run(self):
        self.save()
        self.assertEqual(write_case(self.path, self.out), 0)
        with self.assertRaises(FileExistsError):
            write_case(self.path, self.out)

    def test_missing_engine(self):
        self.save()
        self.assertEqual(simulate(self.path, self.out, "missing-engine"), 2)
        self.assertFalse((self.out / "signals.csv").exists())

    @unittest.skipUnless(ENGINE, "requires ngspice")
    def test_transient_currents_power_and_timing(self):
        self.save()
        self.assertEqual(simulate(self.path, self.out, ENGINE), 0)
        with (self.out / "signals.csv").open() as stream:
            rows = list(csv.DictReader(stream))
        peak = [r for r in rows if 2e-5 < float(r["time_s"]) < 4e-5]
        expected = {"R1":(3,.001,.001), "R2":(2,.001,.002), "Bench":(3,-.001,-.003)}
        for ref,(v,i,p) in expected.items():
            row = next(r for r in peak if r["ref"] == ref and r["pin"] in ("1","p"))
            self.assertAlmostEqual(float(row["node_V"]),v)
            self.assertAlmostEqual(float(row["into_pin_A"]),i)
            self.assertAlmostEqual(float(row["absorbed_total_W"]),p)
        self.assertAlmostEqual(float(rows[-1]["time_s"]), 2e-4)
        self.assertEqual(min(float(r["node_V"]) for r in rows if r["ref"]=="TP"), 0.)

    @unittest.skipUnless(ENGINE, "requires ngspice")
    def test_capacitive_step(self):
        import math
        cap = self.case["parts"][1]
        cap.update(type="C", ref="C1", value=1e-9)
        self.case["analysis"]["step_s"] = 1e-8
        self.case["analysis"]["stop_s"] = 1.4e-5
        self.case["parts"][-1]["pulse"][3] = 1e-9
        self.save()
        self.assertEqual(simulate(self.path, self.out, ENGINE), 0)
        with (self.out / "signals.csv").open() as stream:
            row = next(r for r in csv.DictReader(stream)
                       if r["ref"] == "C1" and r["pin"] == "1" and float(r["time_s"]) >= 11e-6)
        elapsed = float(row["time_s"]) - 10e-6
        expected = 3 * (1 - math.exp(-elapsed / 1e-6))
        self.assertAlmostEqual(float(row["node_V"]), expected, delta=.005)
        self.assertAlmostEqual(float(row["into_pin_A"]), (3 - expected)/1000, delta=5e-6)

    @unittest.skipUnless(ENGINE, "requires ngspice")
    def test_subcircuit_pin_order_and_op(self):
        self.case["analysis"] = "op"
        del self.case["parts"][-1]["pulse"]
        p = self.case["parts"][1]
        p.update(type="X", model="load", library="load.lib", model_evidence="r2", order=["2","1"])
        del p["value"]
        (self.root / "load.lib").write_text(".subckt load low high\nRload high low 2000\n.ends load\n")
        self.save()
        self.assertEqual(simulate(self.path, self.out, ENGINE), 0)
        with (self.out / "signals.csv").open() as stream:
            r = next(row for row in csv.DictReader(stream) if row["ref"]=="R2" and row["pin"]=="1")
        self.assertAlmostEqual(float(r["node_V"]),2)
        self.assertAlmostEqual(float(r["absorbed_total_W"]),.002)
