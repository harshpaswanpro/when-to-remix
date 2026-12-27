// An electrolyte hall. Two tanks of vanadium solution, a stack between them, daylight from high windows.
import * as T from 'three'
import { builder, S, steel, chrome, tex, canvas, blotch, concreteC } from './stage.js'

const VIO = '#7b4fd6', AMB = '#e0932a'

export function hall() {
  const scene = new T.Scene(), room = new T.Group(), b = builder(room); scene.add(room)
  scene.fog = new T.FogExp2('#cdd6dd', .013); scene.background = new T.Color('#dde5ea')
  // ---- shed
  const floorM = S('#b9bdbe', { map: tex(concreteC('#c3c7c8', '#9aa0a2'), 9, 9), roughness: .92 })
  const fl = b.add(new T.PlaneGeometry(48, 38), floorM, 0, 0, -3, room); fl.rotation.x = -Math.PI / 2
  const paint = canvas(512, 512, (g, w, h) => { g.fillStyle = '#d8dcde'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9ced1'; for (let i = 0; i < 9; i++) g.fillRect(0, i * 57, w, 3); blotch(g, w, h, 26, '150,158,162', .22, 110) })
  const wallM = S('#dde1e3', { map: tex(paint, 4, 2), roughness: .9 })
  b.add(new T.PlaneGeometry(38, 12), wallM, 0, 6, -10.4, room)
  for (const q of [-1, 1]) b.add(new T.PlaneGeometry(30, 12), wallM, q * 16, 6, 1, room).rotation.y = -q * Math.PI / 2
  // high windows along the back, the daylight the hall is lit by
  const glass = new T.MeshBasicMaterial({ color: '#f4f9ff' })
  for (let i = -3; i <= 3; i++) { if (i === 0) continue; b.box(3.4, 2.0, .12, glass, i * 4.4, 8.4, -10.3, room, .02); b.box(3.7, .2, .22, S('#9aa2a6', { roughness: .7 }), i * 4.4, 7.3, -10.26, room, .03) }
  const steelM = steel('#9aa0a4', { roughness: .6 })
  for (let i = -2; i < 4; i++) { const z = -9 + i * 4.4; b.box(34, .3, .3, steelM, 0, 9.6, z, room, .04); for (let k = -5; k <= 5; k++) b.box(.15, 1.0, .15, steelM, k * 3.2, 9.1, z, room, .02) }
  for (const [x, z] of [[-12, -9], [12, -9], [-12, 5], [12, 5]]) b.box(.46, 9.8, .46, steelM, x, 4.9, z, room, .05)

  // ---- the two tanks
  const shellM = S('#e9edef', { roughness: .4, metalness: .15 }); shellM.side = T.DoubleSide
  const capM = S('#dfe4e7', { roughness: .45, metalness: .2 })
  const ringM = steel('#8e969b', { roughness: .5 })
  const liq = c => S(c, { roughness: .28, metalness: .05, emissive: new T.Color(c), emissiveIntensity: .5 })
  const tank = (x, col, label) => {
    const g = new T.Group(); g.position.set(x, 1.5, -2.6); room.add(g)
    b.box(3.6, 1.5, 3.6, S('#aeb4b7', { roughness: .9 }), 0, -.75, 0, g, .05)
    b.box(3.5, .3, 3.5, S('#9ba1a4', { roughness: .85 }), 0, .15, 0, g, .04)
    const body = b.add(new T.CylinderGeometry(1.22, 1.22, 5.0, 46, 1, true, Math.PI * .28, Math.PI * 1.44), shellM, 0, 2.8, 0, g)
    for (const a of [Math.PI * .28, Math.PI * 1.72]) b.box(.09, 5.0, .12, S('#c9d0d4', { roughness: .4 }), Math.sin(a) * 1.22, 2.8, Math.cos(a) * 1.22, g, .02)
    b.turn([[1.2, 0], [1.28, .1], [1.28, .26], [1.08, .38], [.72, .46]], capM, 0, 5.3, 0, g)
    b.cyl(1.26, 1.26, .22, capM, 0, .42, 0, g, 46)
    for (const y of [1.3, 2.9, 4.5]) { const o = b.add(new T.TorusGeometry(1.24, .045, 8, 46), ringM, 0, y, 0, g); o.rotation.x = Math.PI / 2 }
    // the solution: a shorter cylinder whose height is set at run time
    const lv = b.cyl(1.15, 1.15, 1, liq(col), 0, 1.6, 0, g, 42)
    // a sight glass down the front
    // a ladder up the side
    for (let i = 0; i < 11; i++) b.box(.6, .05, .05, ringM, 0, .5 + i * .45, -1.3, g, .01)
    for (const q of [-1, 1]) b.cyl(.04, .04, 4.9, ringM, q * .3, 2.8, -1.3, g, 7)
    const plate = b.sheet(1.5, .42, 300, 84, 0, 5.62, .5, 0, g, .95)
    plate.g.fillStyle = '#20262b'; plate.g.fillRect(0, 0, 300, 84)
    plate.g.fillStyle = col; plate.g.font = '600 40px sans-serif'; plate.g.textAlign = 'center'
    plate.g.fillText(label, 150, 44); plate.up()
    return { g, lv, body }
  }
  const neg = tank(-4.0, VIO, 'NEGATIVE'), pos = tank(4.0, AMB, 'POSITIVE')

  // ---- the stack between them
  const stack = new T.Group(); stack.position.set(0, 1.5, -2.6); room.add(stack)
  b.box(2.8, 1.5, 2.4, S('#aeb4b7', { roughness: .9 }), 0, -.75, 0, stack, .05)
  b.box(2.6, .3, 2.2, S('#9ba1a4', { roughness: .85 }), 0, .15, 0, stack, .04)
  b.box(2.1, 2.5, 1.5, S('#3d4650', { roughness: .62, metalness: .25 }), 0, 1.55, 0, stack, .05)
  for (const q of [-1, 1]) b.box(.16, 2.7, 1.7, steel('#b7bec3', { roughness: .4 }), q * 1.1, 1.55, 0, stack, .03)
  for (const q of [-1, 1]) for (const [a, c] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) b.cyl(.06, .06, 2.4, chrome(), q * .0 + a * .75, 1.55 + c * .0, 0, stack, 8).rotation.set(0, 0, 0)
  for (let i = 0; i < 14; i++) b.box(2.12, .035, 1.52, S(i % 2 ? '#cfd6da' : '#555f69', { roughness: .6 }), 0, .45 + i * .16, 0, stack, .005)
  const stackGlow = b.box(2.14, .12, 1.54, new T.MeshBasicMaterial({ color: '#8fd8ff' }), 0, 2.72, 0, stack, .02)

  // ---- pipes: each tank down to the stack and back up
  const pipeM = c => S(c, { roughness: .35, metalness: .3 })
  const run = (x0, x1, y, col) => b.box(Math.abs(x1 - x0), .22, .22, pipeM(col), (x0 + x1) / 2, y, -2.6, room, .09)
  run(-4.0, -0.9, 2.25, VIO); run(-4.0, -0.9, 4.45, VIO)
  run(0.9, 4.0, 2.25, AMB); run(0.9, 4.0, 4.45, AMB)
  for (const [x, c] of [[-4.0, VIO], [4.0, AMB]]) { b.cyl(.11, .11, 2.3, pipeM(c), x, 3.4, -2.6, room, 10) }
  // the cross pipe that lets the two tanks be mixed into one
  const cross = b.box(8.1, .26, .26, pipeM('#b6bec4'), 0, 4.45, -1.5, room, .1)
  for (const q of [-1, 1]) b.box(.24, .24, 1.3, pipeM('#b6bec4'), q * 4.0, 4.45, -2.1, room, .09)
  const valve = b.add(new T.TorusGeometry(.3, .07, 8, 18), S('#c0392b', { roughness: .5 }), 0, 4.78, -1.5, room)
  valve.rotation.x = Math.PI / 2
  b.cyl(.07, .07, .4, chrome(), 0, 4.62, -1.5, room, 8)
  const mixGlow = b.box(8.1, .3, .3, new T.MeshBasicMaterial({ color: '#7fe0ff' }), 0, 4.45, -1.5, room, .12)

  // ---- the rebalancing cell, a small skid out in front
  const cellG = new T.Group(); cellG.position.set(7.6, 1.5, -1.6); room.add(cellG)
  b.box(2.4, 1.5, 1.7, S('#aeb4b7', { roughness: .9 }), 0, -.75, 0, cellG, .05)
  b.box(2.2, .28, 1.5, S('#9ba1a4', { roughness: .85 }), 0, .14, 0, cellG, .04)
  b.box(1.5, 1.2, 1.0, S('#46505a', { roughness: .6, metalness: .2 }), 0, .88, 0, cellG, .05)
  const cellWin = b.box(.9, .5, .04, new T.MeshBasicMaterial({ color: '#2a3138' }), 0, 1.0, .52, cellG, .02)
  b.box(.5, .3, .6, S('#30383f', { roughness: .7 }), -.9, .72, 0, cellG, .04)
  for (const q of [-1, 1]) b.cyl(.07, .07, 1.3, pipeM('#b6bec4'), q * .4, 1.8, 0, cellG, 8)
  const cellPlate = b.sheet(1.3, .3, 260, 60, 0, 1.62, .5, 0, cellG, .9)
  cellPlate.g.fillStyle = '#1d2329'; cellPlate.g.fillRect(0, 0, 260, 60)
  cellPlate.g.fillStyle = '#8fd8ff'; cellPlate.g.font = '600 30px sans-serif'; cellPlate.g.textAlign = 'center'
  cellPlate.g.fillText('REBALANCING CELL', 130, 32); cellPlate.up()

  // ---- the board on the back wall
  const board = b.sheet(5.6, 2.4, 700, 300, 0, 7.1, -10.25, 0, room, .96)

  // a few drums and a pallet so the floor is not empty
  for (let i = 0; i < 5; i++) b.cyl(.34, .34, .92, S(['#5c6a74', '#7d8a93'][i % 2], { roughness: .7 }), -8.4 + (i % 3) * .8, .46, 3.4 + Math.floor(i / 3) * .85, room, 18)
  b.box(2.4, .16, 1.2, S('#9d8763', { roughness: .9 }), -7.4, .08, 5.2, room, .02)

  // ---- light
  scene.add(new T.HemisphereLight('#eef6ff', '#8d949a', 1.25))
  const key = new T.DirectionalLight('#fff6e8', 1.35); key.position.set(-7, 14, 6); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); const c = key.shadow.camera; c.left = -18; c.right = 18; c.top = 16; c.bottom = -10; c.far = 48
  scene.add(key, new T.DirectionalLight('#dfeaff', .35).translateX(9).translateY(10).translateZ(-6))

  let st = { soc: .55, cap: 1, mix: 0, cell: 0, down: 0, head: '', sub: '', go: false, t: 0, rate: .3, step: null, done: null }
  const paintBoard = () => {
    const g = board.g, W = 700, H = 300
    g.fillStyle = '#1b2228'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#5e6d78'; g.font = '600 24px sans-serif'; g.textAlign = 'left'
    g.fillText((st.head || 'USABLE CAPACITY').toUpperCase(), 34, 44)
    const pc = Math.max(0, Math.min(1, st.cap))
    g.fillStyle = pc < .9 ? '#ff8d6b' : '#8fe3b4'; g.font = '700 116px sans-serif'
    g.fillText((pc * 100).toFixed(1) + '%', 30, 132)
    // the warranty line and the bar
    const bx = 34, bw = W - 68, by = 196, bh = 30
    g.fillStyle = '#2b343c'; g.fillRect(bx, by, bw, bh)
    g.fillStyle = pc < .9 ? '#ff8d6b' : '#7fd8ff'; g.fillRect(bx, by, bw * pc, bh)
    g.fillStyle = '#e8eef3'; g.fillRect(bx + bw * .9 - 2, by - 8, 3, bh + 16)
    g.font = '500 20px sans-serif'; g.fillStyle = '#8c9aa4'
    g.fillText('90% — the line in the warranty', bx + bw * .9 + 12, by - 14)
    g.fillStyle = '#9fb0bb'; g.font = '500 22px sans-serif'
    g.fillText(st.sub || '', 34, 276)
    board.up()
  }
  const set = o => {
    Object.assign(st, o)
    const h = .5 + 3.9 * Math.max(.1, Math.min(1, st.soc))
    for (const t of [neg, pos]) { t.lv.scale.y = h; t.lv.position.y = .55 + h / 2 }
    // the solutions deepen as they charge
    neg.lv.material.color.set(new T.Color(VIO).lerp(new T.Color('#3a1f74'), 1 - st.soc))
    pos.lv.material.color.set(new T.Color(AMB).lerp(new T.Color('#8d4a12'), 1 - st.soc))
    mixGlow.visible = st.mix > 0; cellWin.material.color.set(st.cell ? '#9ff0c8' : '#2a3138')
    stackGlow.material.color.set(st.down ? '#39434d' : '#8fd8ff')
    paintBoard()
  }
  set({})
  let t0 = 0
  const frame = (now, dt, calm) => {
    t0 += dt
    if (st.go) { const was = st.t; st.t = Math.min(1, st.t + dt * (calm ? 24 : st.rate)); if (st.t !== was) st.step?.(st.t); if (st.t >= 1) { st.go = false; st.done?.() } }
    if (!calm) {
      mixGlow.material.opacity = 1
      mixGlow.visible = st.mix > 0 && (Math.sin(t0 * 6) > -.3)
      stackGlow.scale.y = st.down ? 1 : 1 + .25 * Math.sin(t0 * 2.4)
    }
  }
  return { scene, room, live: true, set, frame }
}
