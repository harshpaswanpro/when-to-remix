import { play } from './case.js'
import { hall } from './scene.js'
import { stretch, usable } from './model.js'
import D from './data.json'
const C = D.cfg, ROWS = Object.fromEntries(D.rows.map(r => [r.plan, r])), N = Math.round, BARE = D.bare
const lakh = x => (x / 1e5).toFixed(1) + ' lakh'
const LEG = 608                     // days in one stretch: twenty months
const PICKS = [
  ['never', 'Leave it alone'],
  ['trig', 'Mix the tanks at 92%'],
  ['both', 'Mix at 92% and run the cell']
]
const LEGS = [
  ['Months 1 to 20', 'Brand new, commissioned last week. The tanks are identical and the battery does what the sheet says.'],
  ['Months 21 to 40', 'Three years to run on the warranty. Whatever the first stretch left in the tanks, you start from it.'],
  ['Months 41 to 60', 'The last stretch. Anything still wrong with the solution has had four years to build up.']
]

play({
  repo: 'when-to-remix', world: hall, look: { exposure: 1.0, bloom: .26, threshold: .92, vignette: .3 }, env: .85, bakeAt: [0, 3, 2],
  first: { soc: .6, cap: 1, head: 'usable capacity', sub: 'day 1 — handed over this morning', mix: 0, cell: 0, down: 0 },
  replay: 'Run it again', free: .5,
  views: {
    intro: t => t ? [[0, 5.7, 14.8], [0, 5.0, -3.6], 58] : [[-3.4, 5.0, 10.4], [-.1, 4.8, -3.8], 52],
    play: t => t ? [[0, 5.2, 11.2], [0, 5.0, -4.0], 62] : [[-.5, 4.9, 9.6], [0, 4.9, -4.2], 54],
    story: t => t ? [[0, 5.6, 14.2], [0, 5.0, -3.8], 59] : [[2.8, 5.0, 10.0], [.1, 4.8, -3.8], 53]
  },
  game(api) {
    let i = 0, k = 1; const ok = []
    let cross = 0, ox = 0, money = 0, mixes = 0, cells = 0, lowDays = 0
    const show = lock => {
      const h = api.html(`<div class="pk"><span>For the next twenty months</span>${PICKS.map((p, n) =>
        `<button data-n="${n}" aria-pressed="${k === n}" ${lock ? 'disabled' : ''}>${p[1]}</button>`).join('')}</div>
      <div class="ex"><span>Where the tanks stand now</span><b>${(usable(cross, ox) * 100).toFixed(1)}%</b><small>${(cross * 100).toFixed(1)}% of it is the two sides drifting apart, ${(ox * 100).toFixed(1)}% is the negative side oxidising</small></div>`)
      h.querySelectorAll('.pk button').forEach(btn => btn.onclick = () => { k = +btn.dataset.n; api.snd.tone([392], 'triangle', .1, .04, .1); show() })
    }
    const ask = () => {
      api.dots(3, i, ok)
      api.set({ cap: usable(cross, ox), head: 'usable capacity', sub: LEGS[i][0].toLowerCase(), mix: 0, cell: 0, down: 0, soc: .6 })
      show(); api.say(LEGS[i][0], LEGS[i][1]); api.acts([['Run the twenty months', go, 'go']], false)
    }
    const go = () => {
      show(true)
      const plan = PICKS[k][0], r = stretch(plan, C, LEG, cross, ox)
      api.say('Running', 'One charge and one discharge a day. The board on the wall is what the owner sees.')
      api.acts([])
      api.set({
        go: true, t: 0, rate: .26, head: 'usable capacity', mix: 0, cell: 0, down: 0,
        step: t => {
          const n = Math.min(r.line.length - 1, Math.floor(t * r.line.length))
          const cap = r.line[n], prev = r.line[Math.max(0, n - 1)]
          const month = Math.min(20, 1 + Math.floor(t * 20))
          api.set({ cap, soc: .35 + .3 * Math.sin(t * 34), sub: `month ${month + i * 20} — ` + (cap < C.warn ? 'under the warranty line' : 'inside the warranty'), mix: cap > prev + .004 ? 1 : 0, down: cap > prev + .004 ? 1 : 0 })
        },
        done: () => { if (api.mode === 'play') judge(r, plan) }
      })
    }
    const judge = (r, plan) => {
      cross = r.cross; ox = r.ox; money += r.rs; mixes += r.mixes; cells += r.cells; lowDays += r.low
      const good = r.low === 0 && r.refills === 0
      ok.push(good); api.dots(3, i, ok); api.snd[good ? 'good' : 'bad']()
      api.set({ cap: r.cap, mix: 0, cell: 0, down: 0, head: 'usable capacity', sub: `end of month ${(i + 1) * 20}` })
      api.dials([
        ['Days off', r.mixes * C.remixDays + r.cells, '', (r.mixes + r.cells) / 8],
        ['Days under 90%', r.low, '', r.low / 300, r.low > 0],
        ['Lowest it got', (r.worst * 100).toFixed(1), '%', r.worst, r.worst < C.warn],
        ['This stretch earned', '₹' + lakh(r.rs), '', null, r.refills > 0]
      ])
      api.say(
        r.refills ? 'The electrolyte had to be replaced' : good ? 'Inside the warranty all the way' : 'It spent months under the line',
        r.refills ? `Capacity fell past ${N(C.floor * 100)}% and nobody runs a battery that far down. Fresh electrolyte for both tanks is ₹${lakh(C.newRs)}, and the stretch ends in the red.`
          : good ? (r.mixes === 0 ? `Twenty months and you touched nothing, and it was fine. A new battery has ${N((1 - C.warn) * 100)} points to lose before the line in the warranty matters, and it only lost ${((1 - r.worst) * 100).toFixed(1)}. The drift does not stop, though: ${(cross * 100).toFixed(1)}% of the capacity is already sitting in the wrong tank.` : r.cells ? `Mixing held the drift and the cell took the oxidation back, so the battery ended the stretch at ${(r.cap * 100).toFixed(1)}%. ${r.mixes} mix${r.mixes === 1 ? '' : 'es'} and ${r.cells} cell run${r.cells === 1 ? '' : 's'}: ${r.mixes * C.remixDays + r.cells} days off in twenty months.`
            : `${r.mixes} mix${r.mixes === 1 ? '' : 'es'} in twenty months, ${r.mixes * C.remixDays} day${r.mixes === 1 ? '' : 's'} off, and the owner never saw it below the line. The part a mix cannot reach is still there: ${(ox * 100).toFixed(1)}% of the capacity is oxidised away.`)
          : `${r.low} days under ${N(C.warn * 100)}%, which is what the warranty promised. Nothing broke. It just quietly delivered less every day, and the owner paid for a megawatt hour.`)
      api.acts([[i < 2 ? 'Next twenty months' : 'See how it went', () => { if (++i < 3) ask(); else end() }, 'go']])
    }
    const end = () => {
      api.dots(0, 0, [])
      api.set({ cap: usable(cross, ox), head: 'after five years', sub: `${mixes} mixes, ${cells} cell runs, ${lowDays} days under the line` })
      api.dials([
        ['Leave it alone', lakh(ROWS.never.rupees), '', .55, true],
        ['Mix at 92%', lakh(ROWS.trig.rupees), '', .9],
        ['Mix and run the cell', lakh(ROWS.both.rupees), '', 1],
        ['You made', '₹' + lakh(money), '', null, money < ROWS.trig.rupees * .9]
      ])
      api.say(`${ok.filter(Boolean).length} of 3 stretches inside the warranty`,
        `Over five years the gap between leaving it alone and the best rule is about ₹${lakh(ROWS.both.rupees - ROWS.never.rupees)} on one megawatt hour, and it is bought with ${ROWS.both.down.toFixed(0)} days off.`)
      api.acts([['See the answer', api.story, 'go'], ['Run it again', api.again]])
    }
    ask()
  },
  steps: [
    [`${(BARE * 100).toFixed(0)}%`, 'is where five years of drift would take a battery nobody touches', `Two losses run at once. The two tanks drift apart at about ${(C.crossYear * 100).toFixed(1)}% a year, and the negative side oxidises at about ${(C.oxYear * 100).toFixed(1)}%. Neither breaks anything. The battery just delivers less every day than the one that was sold.`, { cap: BARE, head: 'left alone for five years', sub: 'nothing done', soc: .5, mix: 0, cell: 0 }],
    [`₹${lakh(C.newRs)}`, 'is what it costs to stop pretending and buy fresh electrolyte', `Below about ${N(C.floor * 100)}% nobody keeps running it. In these runs the left-alone battery reaches that point once inside five years, and that single bill is most of the difference between the rules.`, { cap: .80, head: 'the floor', sub: 'fresh electrolyte for both tanks', soc: .3 }],
    [`${ROWS.cal.mixes.toFixed(0)} mixes`, 'if you go by the calendar — and the same money as half that many', `Mixing every six months keeps the capacity high, but ${ROWS.cal.mixes.toFixed(0)} mixes is ${ROWS.cal.mixes.toFixed(0)} days of not trading. Mixing only when capacity reaches 92% needs ${ROWS.trig.mixes.toFixed(0)} and earns the same, because the days it saves are worth as much as the capacity it gives up.`, { cap: .92, head: 'on the calendar', sub: `${ROWS.cal.mixes.toFixed(0)} mixes in five years`, mix: 1, soc: .55 }],
    [`${((ROWS.both.end - ROWS.trig.end) * 100).toFixed(1)} points`, 'is what the rebalancing cell adds that mixing cannot', `A mix moves vanadium between the tanks. Oxidation has happened to both tanks at once, so mixing cannot see it. The cell reduces the solution back electrically in about ${C.cellHours} hours, and it is the only thing here that touches that loss.`, { cap: .95, head: 'with the cell', sub: 'oxidation taken back electrically', cell: 1, soc: .6 }],
    [`₹${lakh(ROWS.both.rupees - ROWS.never.rupees)}`, 'better over five years, on one megawatt hour', `Bought with ${ROWS.both.down.toFixed(0)} days off and about ₹${lakh(ROWS.both.mixes * C.remixRs + ROWS.both.cells * C.cellRs)} of pumping and power. All of it is simulated. The first real step on a live battery is to log capacity every cycle and plot the state of charge of each tank separately, because the two losses only look the same on one line.`, { cap: .952, head: 'after five years', sub: 'mixed at 92%, cell when needed', soc: .62 }]
  ]
})
