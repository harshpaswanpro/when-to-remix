// The same battery as in src/tank/model.py, with the noise switched off.
// tests/test_twin.py checks that both files give the same numbers.
export const usable = (cross, ox) => Math.max(0, 1 - cross) * Math.max(0, 1 - ox)

export const stepCalm = (cross, ox, c) => [cross + c.crossYear / 365, ox + c.oxYear / 365]

export function runCalm(plan, c, days) {
  const p = c.plans[plan]
  let cross = 0, ox = 0, since = 0, skip = 0, kwh = 0, mixes = 0, cells = 0
  const n = days || c.days
  for (let d = 0; d < n; d++) {
    if (skip > 0) { skip--;[cross, ox] = stepCalm(cross, ox, c); continue }
    const cap = usable(cross, ox)
    if (cap < c.floor) { cross = 0; ox = 0; skip = c.remixDays; continue }
    kwh += c.cycleKWh * cap
    since++
    const want = (p.cal && since >= c.calDays) || (p.trig && cap < c.trigger)
    if (want) {
      cross *= c.remixLeft; mixes++; since = 0; skip = c.remixDays
      if (p.cell && ox > c.oxTrigger) { ox *= 1 - c.cellCut; cells++; skip += Math.ceil(c.cellHours / 24) }
    }
    ;[cross, ox] = stepCalm(cross, ox, c)
  }
  return { mwh: kwh / 1000, mixes, cells, end: usable(cross, ox), cross, ox }
}

// One stretch of months, carrying the tanks on from where the last one left them.
export function stretch(plan, c, days, cross, ox) {
  const p = c.plans[plan]
  let since = 0, skip = 0, kwh = 0, mixes = 0, cells = 0, low = 0, worst = 1, refills = 0
  const line = []
  for (let d = 0; d < days; d++) {
    if (d % 7 === 0) line.push(usable(cross, ox))
    if (skip > 0) { skip--;[cross, ox] = stepCalm(cross, ox, c); continue }
    let cap = usable(cross, ox)
    if (cap < c.floor) { cross = 0; ox = 0; refills++; skip = c.remixDays; continue }
    if (cap < c.warn) low++
    worst = Math.min(worst, cap)
    kwh += c.cycleKWh * cap
    since++
    const want = (p.cal && since >= c.calDays) || (p.trig && cap < c.trigger)
    if (want) {
      cross *= c.remixLeft; mixes++; since = 0; skip = c.remixDays
      if (p.cell && ox > c.oxTrigger) { ox *= 1 - c.cellCut; cells++; skip += Math.ceil(c.cellHours / 24) }
    }
    ;[cross, ox] = stepCalm(cross, ox, c)
  }
  const rs = kwh * c.spreadRs - mixes * c.remixRs - cells * c.cellRs - refills * c.newRs
  return { cross, ox, mwh: kwh / 1000, mixes, cells, low, worst, refills, rs, line, cap: usable(cross, ox) }
}
