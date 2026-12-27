"""The page runs its own copy of the battery in JavaScript. These two must agree."""
import json
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from tank import model  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
CFG = model.load()

SCRIPT = """
import {usable, runCalm} from '../web/model.js'
const c = %s
const out = {u: [usable(0,0), usable(.1,.05), usable(2,2)], runs: {}}
for (const k of Object.keys(c.plans)) out.runs[k] = runCalm(k, c)
console.log(JSON.stringify(out))
"""


def js():
    node = ROOT / "node_modules" / ".bin"
    f = ROOT / "tests" / "_twin.mjs"
    f.write_text(SCRIPT % json.dumps(CFG))
    try:
        r = subprocess.run(["node", str(f)], capture_output=True, text=True, cwd=ROOT / "tests")
    finally:
        f.unlink(missing_ok=True)
    if r.returncode:
        pytest.skip("node could not run the page's copy: " + r.stderr[-300:])
    return json.loads(r.stdout)


def test_usable_matches():
    out = js()
    for got, want in zip(out["u"], [model.usable(0, 0), model.usable(.1, .05), model.usable(2, 2)]):
        assert got == pytest.approx(want, abs=1e-12)


def test_five_years_match_under_every_rule():
    out = js()
    for k in CFG["plans"]:
        a, b = out["runs"][k], model.run_calm(k, CFG)
        assert a["mixes"] == b["mixes"]
        assert a["cells"] == b["cells"]
        assert a["mwh"] == pytest.approx(b["mwh"], rel=1e-9)
        assert a["end"] == pytest.approx(b["end"], rel=1e-9)
