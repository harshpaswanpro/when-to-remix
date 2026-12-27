import json

from . import model

cfg = model.load()
rows = model.table(cfg)
w = max(len(r["name"]) for r in rows)
print(f"{'rule'.ljust(w)}   MWh    mixes  cells  days off  under 90%  refills  worst   lakh")
for r in rows:
    print(
        f"{r['name'].ljust(w)}  {r['mwh']:6.0f}  {r['mixes']:5.1f}  {r['cells']:5.1f}"
        f"  {r['down']:8.1f}  {r['low']:9.0f}  {r['news']:7.2f}  {r['worst']*100:5.1f}%  {r['rupees']/1e5:6.1f}"
    )
b = model.best(cfg)
print(f"\nbest by money: {b['name']}")
(model.ROOT / "web" / "data.json").write_text(
    json.dumps(
        {
            "cfg": cfg,
            "rows": rows,
            "traces": {k: model.trace(k, cfg) for k in cfg["plans"]},
            "bare": model.usable(cfg["crossYear"] * 5, cfg["oxYear"] * 5),
        },
        indent=1,
    )
)
