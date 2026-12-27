# When to mix the tanks?

A one megawatt-hour vanadium flow battery, charged and discharged once a day for five
years. Two things eat its capacity, and only one of them can be fixed with a pump.

**[Open it](https://harshpaswanpro.github.io/when-to-remix/)** — pick a rule, run twenty
months at a time, and watch the number the owner sees.

## The problem

A flow battery keeps its energy in two tanks of vanadium solution. Over months two things
go wrong at once:

- **The tanks drift apart.** Vanadium creeps through the membrane, so one side slowly gains
  what the other loses. The smaller side limits what the battery can deliver.
- **The negative side oxidises.** A separate, smaller loss, and a different kind of loss.

Mixing the two tanks back into one and splitting them again undoes the first, because it
puts the vanadium back where it belongs. It does nothing about the second, because both
tanks oxidised together. That needs a small rebalancing cell, which reduces the solution
back electrically.

Each mix is a day the battery is not trading, so the question is how often is often enough.

![Usable capacity over five years under each rule](assets/traces.png)

## What the model says

Four rules, each averaged over 400 simulated five-year runs:

| Rule | MWh delivered | Mixes | Cell runs | Days under 90% | Five-year earnings |
|---|---|---|---|---|---|
| Leave it alone | 1,668 | 0 | 0 | 714 | ₹65.7 lakh |
| Mix every six months | 1,741 | 10 | 0 | 0 | ₹93.9 lakh |
| Mix at 92% | 1,724 | 5 | 0 | 0 | ₹93.9 lakh |
| **Mix at 92% and run the cell** | **1,744** | **3** | **2** | **0** | **₹95.2 lakh** |

Three findings worth the page:

1. **Leaving it alone is the expensive option.** Five years of drift would take a battery
   nobody touches to about 74% of what it was sold as. In practice nobody runs one that far
   down: it hits the 80% floor and somebody buys ₹26 lakh of fresh electrolyte.
2. **The calendar and the trigger earn the same money.** Mixing every six months takes ten
   mixes; mixing when capacity reaches 92% takes five and earns the same, because the days
   the trigger saves are worth as much as the capacity it gives up.
3. **The cell buys what mixing cannot.** About 1.2 points of capacity at the five-year mark,
   for six hours and ₹9,000 a run.

The whole difference between the worst rule and the best is about **₹29.4 lakh over five
years on one megawatt hour**, bought with five days of downtime.

## Running it

```bash
pip install pyyaml pytest
python -m tank            # prints the table and writes web/data.json
python -m pytest tests    # 13 tests
npm install && node web/build.mjs   # builds docs/index.html
```

`tests/test_twin.py` runs the page's JavaScript copy of the battery against the Python one
and checks that they agree number for number.

## Layout

```
config.yml          every number the model uses
src/tank/model.py   the battery: drift, mixing, the cell, the rules
web/model.js        the same battery in JavaScript, for the page
web/scene.js        the electrolyte hall, in three.js
tests/              13 tests, including the Python/JavaScript twin
```

## What this is not

Every number in `config.yml` is one I chose: the drift rates, the costs, the price spread
and the price of fresh electrolyte. A real system fades in ways no two-number model catches,
and the rates depend on the membrane, the temperature and how hard it is cycled. The first
real step on a live battery is to log capacity every cycle and plot the state of charge of
each tank separately, because the two losses only look the same on one line.

Nothing here is advice for a real installation.

MIT licensed.
