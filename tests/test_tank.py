import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from tank import model  # noqa: E402

CFG = model.load()


def test_usable_starts_whole():
    assert model.usable(0.0, 0.0) == 1.0


def test_usable_falls_with_each_loss():
    assert model.usable(0.1, 0.0) < 1.0
    assert model.usable(0.0, 0.1) < 1.0
    assert model.usable(0.1, 0.1) < model.usable(0.1, 0.0)


def test_usable_never_negative():
    assert model.usable(3.0, 3.0) == 0.0


def test_drift_only_grows():
    rng = __import__("random").Random(1)
    c = o = 0.0
    for _ in range(400):
        nc, no = model.step(c, o, CFG, rng)
        assert nc >= 0 and no >= 0
        c, o = nc, no
    assert c > 0.03 and o > 0.008


def test_leaving_it_alone_loses_the_most_capacity():
    rows = {r["plan"]: r for r in model.table(CFG)}
    assert rows["never"]["worst"] < rows["trig"]["worst"]
    assert rows["never"]["low"] > 0
    for k in ("cal", "trig", "both"):
        assert rows[k]["low"] == 0


def test_mixing_does_not_fix_oxidation():
    """The whole point: a mix reaches one loss and not the other."""
    rows = {r["plan"]: r for r in model.table(CFG)}
    assert rows["both"]["end"] > rows["trig"]["end"]


def test_calendar_mixes_more_often_than_the_trigger():
    rows = {r["plan"]: r for r in model.table(CFG)}
    assert rows["cal"]["mixes"] > rows["trig"]["mixes"]


def test_best_is_the_one_with_the_cell():
    assert model.best(CFG)["plan"] == "both"


def test_runs_are_repeatable():
    assert model.run("trig", CFG, seed=5) == model.run("trig", CFG, seed=5)


def test_trace_is_a_weekly_line_that_starts_whole():
    t = model.trace("trig", CFG)
    assert len(t) == math.ceil(CFG["days"] / 7)
    assert t[0] == 1.0
    assert min(t) > 0.8


def test_money_beats_doing_nothing():
    rows = {r["plan"]: r for r in model.table(CFG)}
    assert rows["both"]["rupees"] - rows["never"]["rupees"] > 2000000
