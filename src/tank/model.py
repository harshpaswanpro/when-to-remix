"""A vanadium flow battery that loses capacity two ways, only one of which mixing can fix.

Textbook arithmetic. Every number in config.yml is made up.
"""
import math
import random
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]


def load(path=None):
    p = Path(path) if path else ROOT / "config.yml"
    return yaml.safe_load(p.read_text())


def usable(cross, ox):
    """Share of the rated capacity the battery can still deliver.

    cross: how far the two tanks have drifted apart, as a share of capacity.
    ox:    how much of the negative side has oxidised, as a share of capacity.
    A mix reaches the first and not the second, so they are kept apart.
    """
    return max(0.0, 1.0 - cross) * max(0.0, 1.0 - ox)


def step(cross, ox, cfg, rng):
    """One day of drift."""
    cd = cfg["crossYear"] / 365.0
    od = cfg["oxYear"] / 365.0
    cross += cd * (1.0 + cfg["crossNoise"] * rng.gauss(0, 1))
    ox += od * (1.0 + cfg["oxNoise"] * rng.gauss(0, 1))
    return max(0.0, cross), max(0.0, ox)


def run(plan, cfg, seed=0):
    """Five years, one cycle a day, under one rule. Returns what it delivered and cost."""
    rng = random.Random(seed)
    p = cfg["plans"][plan]
    cross = ox = 0.0
    kwh = 0.0
    rupees = 0.0
    mixes = cells = down = news = 0
    since = 0
    low = 0            # days spent under the warranty line
    worst = 1.0
    skip = 0           # days still to serve as downtime

    for day in range(cfg["days"]):
        if skip > 0:
            skip -= 1
            down += 1
            cross, ox = step(cross, ox, cfg, rng)
            continue

        cap = usable(cross, ox)
        if cap < cfg["floor"]:
            # nobody runs a battery this far down: the electrolyte is replaced
            cross = ox = 0.0
            rupees -= cfg["newRs"]
            news += 1
            skip = cfg["remixDays"]
            continue
        worst = min(worst, cap)
        if cap < cfg["warn"]:
            low += 1

        got = cfg["cycleKWh"] * cap
        kwh += got
        rupees += got * cfg["spreadRs"] - (got / cfg["rte"]) * 0.0
        since += 1

        want = False
        if p["cal"] and since >= cfg["calDays"]:
            want = True
        if p["trig"] and cap < cfg["trigger"]:
            want = True

        if want:
            cross *= cfg["remixLeft"]
            rupees -= cfg["remixRs"]
            mixes += 1
            since = 0
            skip = cfg["remixDays"]
            if p["cell"] and ox > cfg["oxTrigger"]:
                ox *= 1.0 - cfg["cellCut"]
                rupees -= cfg["cellRs"]
                cells += 1
                skip += int(math.ceil(cfg["cellHours"] / 24.0))

        cross, ox = step(cross, ox, cfg, rng)

    end = usable(cross, ox)
    return {
        "plan": plan,
        "name": p["name"],
        "mwh": kwh / 1000.0,
        "rupees": rupees,
        "mixes": mixes,
        "cells": cells,
        "down": down,
        "low": low,
        "worst": worst,
        "end": end,
        "news": news,
    }


def average(plan, cfg):
    """The same rule over many runs, so one unlucky year does not decide it."""
    keys = ["mwh", "rupees", "mixes", "cells", "down", "low", "worst", "end", "news"]
    tot = {k: 0.0 for k in keys}
    n = cfg["runs"]
    for s in range(n):
        r = run(plan, cfg, seed=s)
        for k in keys:
            tot[k] += r[k]
    out = {k: tot[k] / n for k in keys}
    out["plan"] = plan
    out["name"] = cfg["plans"][plan]["name"]
    return out


def table(cfg=None):
    cfg = cfg or load()
    return [average(k, cfg) for k in cfg["plans"]]


def trace(plan, cfg=None, seed=0, every=7):
    """Capacity week by week, for drawing."""
    cfg = cfg or load()
    rng = random.Random(seed)
    p = cfg["plans"][plan]
    cross = ox = 0.0
    since = 0
    skip = 0
    out = []
    for day in range(cfg["days"]):
        if day % every == 0:
            out.append(round(usable(cross, ox), 4))
        if skip > 0:
            skip -= 1
            cross, ox = step(cross, ox, cfg, rng)
            continue
        cap = usable(cross, ox)
        if cap < cfg["floor"]:
            cross = ox = 0.0
            skip = cfg["remixDays"]
            continue
        since += 1
        want = (p["cal"] and since >= cfg["calDays"]) or (p["trig"] and cap < cfg["trigger"])
        if want:
            cross *= cfg["remixLeft"]
            since = 0
            skip = cfg["remixDays"]
            if p["cell"] and ox > cfg["oxTrigger"]:
                ox *= 1.0 - cfg["cellCut"]
                skip += int(math.ceil(cfg["cellHours"] / 24.0))
        cross, ox = step(cross, ox, cfg, rng)
    return out


def best(cfg=None):
    cfg = cfg or load()
    rows = table(cfg)
    return max(rows, key=lambda r: r["rupees"])


# ---- a quiet version with the noise switched off, so the page and this file can be
# ---- checked against each other number for number.

def step_calm(cross, ox, cfg):
    return cross + cfg["crossYear"] / 365.0, ox + cfg["oxYear"] / 365.0


def run_calm(plan, cfg, days=None):
    p = cfg["plans"][plan]
    cross = ox = 0.0
    since = 0
    skip = 0
    kwh = 0.0
    mixes = cells = 0
    for _ in range(days or cfg["days"]):
        if skip > 0:
            skip -= 1
            cross, ox = step_calm(cross, ox, cfg)
            continue
        cap = usable(cross, ox)
        if cap < cfg["floor"]:
            cross = ox = 0.0
            skip = cfg["remixDays"]
            continue
        kwh += cfg["cycleKWh"] * cap
        since += 1
        want = (p["cal"] and since >= cfg["calDays"]) or (p["trig"] and cap < cfg["trigger"])
        if want:
            cross *= cfg["remixLeft"]
            mixes += 1
            since = 0
            skip = cfg["remixDays"]
            if p["cell"] and ox > cfg["oxTrigger"]:
                ox *= 1.0 - cfg["cellCut"]
                cells += 1
                skip += int(math.ceil(cfg["cellHours"] / 24.0))
        cross, ox = step_calm(cross, ox, cfg)
    return {"mwh": kwh / 1000.0, "mixes": mixes, "cells": cells,
            "end": usable(cross, ox), "cross": cross, "ox": ox}
