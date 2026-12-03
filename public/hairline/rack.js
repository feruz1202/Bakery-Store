/**
 * Rack: five loaves cooling on a wire rack, each scored on top. The loaf under
 * the pointer lifts off the wires as if picked for an order; its neighbours
 * rise a little after it, staggered outwards. At rest the scores on the middle
 * loaf are the one bright mark. The slider is the stagger, in ms.
 *
 * The pattern: discrete items (Riffle's), tweens and a stagger by distance,
 * hit-tested on each loaf's rest centre so a lifting loaf never flips the pick.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, proj, ringAt, rrect, run, seg, prism, rings,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

// each loaf: length along x, width along y, height, and how many scores
const LOAVES = [
  { len: 58, wid: 20, h: 13, sc: 3 },
  { len: 30, wid: 26, h: 16, sc: 2 },
  { len: 76, wid: 16, h: 11, sc: 4 },
  { len: 48, wid: 22, h: 14, sc: 3 },
  { len: 30, wid: 24, h: 15, sc: 1 },
];
const N = LOAVES.length, W = 84, G = 30, LIFT = 22, RIM = 4;
const REST = [0, 3, 0, 1.5, 0];
const X0 = -8, X1 = W + 8, Y0 = -10, Y1 = (N - 1) * G + 34;
const MARK = 2;

/** A loaf: a domed solid, its foot wider than its top, with scores slashed across the top. */
function loafPaths(P, front, L, i, lift) {
  const y0 = i * G + (G + 4 - L.wid) / 2, x0 = (W - L.len) / 2, x1 = x0 + L.len, y1 = y0 + L.wid;
  const r = L.wid / 2, t = Math.min(5, L.wid / 3.6), b = 1.4, z0 = lift, z1 = lift + L.h;
  const foot = rrect(x0 + 1.5, y0 + 1.5, x1 - 1.5, y1 - 1.5, r - 1.5, 6);
  const belly = rrect(x0, y0, x1, y1, r, 6);
  const top = rrect(x0 + t, y0 + t, x1 - t, y1 - t, r - t, 6);
  const inner = rrect(x0 + t + b, y0 + t + b, x1 - t - b, y1 - t - b, r - t - b, 6);
  const sil = poly(hull(ringAt(P, foot, z0).concat(ringAt(P, belly, z0 + L.h * 0.45), ringAt(P, top, z1))));
  const crease = open(ringAt(P, run(inner, front), z1));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, step = (L.len - 2 * t - 10) / Math.max(1, L.sc);
  let scores = "";
  for (let k = 0; k < L.sc; k++) {
    const sx = cx + (k - (L.sc - 1) / 2) * step, half = Math.min(step * 0.42, 9), dy = L.wid * 0.18;
    scores += seg(P(sx - half, cy - dy, z1), P(sx + half, cy + dy, z1));
  }
  return { sil, crease, scores, centre: P(cx, cy, 0) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.72);
  fit(C, [[X0, Y0, -RIM], [X1, Y1, -RIM], [X1, Y0, -RIM], [X0, Y1, -RIM], [W / 2, 2 * G, LIFT + 16]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  // the rack: a thin rounded frame, its wires running across under the loaves
  const [fr, fi] = rings(X0, Y0, X1, Y1, 8, 2.4);
  put(solid(g), prism(P, front, fr, fi, -RIM, 0));
  let wires = "";
  for (let x = X0 + 10; x < X1 - 6; x += 9) wires += seg(P(x, Y0 + 3, 0), P(x, Y1 - 3, 0));
  mk("path", { d: wires, class: "nf lo" }, g);
  wires = "";
  for (const y of [Y0 + 18, (Y0 + Y1) / 2, Y1 - 18]) wires += seg(P(X0 + 3, y, 0.2), P(X1 - 3, y, 0.2));
  mk("path", { d: wires, class: "nf" }, g);

  // loaves back to front: ascending y is nearer the viewer
  const loaves = LOAVES.map((L, i) => {
    const el = solid(g), sc = mk("path", { class: "nf lo" }, g);
    return { L, el, sc, z: tween(REST[i]), centre: loafPaths(P, front, L, i, 0).centre, drawn: NaN };
  });

  function draw(i, lift) {
    const lf = loaves[i];
    if (lift === lf.drawn) return;
    lf.drawn = lift;
    const q = loafPaths(P, front, lf.L, i, lift);
    put(lf.el, q);
    lf.sc.setAttribute("d", q.scores);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    loaves.forEach((lf, i) => { draw(i, tval(lf.z, now)); if (!tdone(lf.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  /** The loaf whose resting centre is nearest the pointer on screen, or -1 off the rack. */
  function hit([x, y]) {
    let best = -1, bd = 34;
    loaves.forEach((lf, i) => { const d = Math.hypot(x - lf.centre[0], y - lf.centre[1] + 10); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  const share = (d) => (d === 0 ? 1 : d === 1 ? 0.28 : 0.08);
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    loaves.forEach((lf, i) => {
      const d = Math.abs(i - from);
      tset(lf.z, a < 0 ? REST[i] : clamp(LIFT * share(Math.abs(i - a)), 0, LIFT), now, d * stag);
      const lit = a < 0 ? i === MARK : i === a;
      lf.el.sil.classList.toggle("hi", a >= 0 && i === a);
      lf.sc.classList.toggle("hi", lit);
      lf.sc.classList.toggle("lo", !lit);
    });
    read.textContent = a < 0 ? "rest" : "loaf " + (a + 1);
    B.wake();
  }
  setActive(-1);

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "rack",
  means: "Five scored loaves cooling on a wire rack: the one under the pointer lifts off, its neighbours rising after it.",
  rules: [1, 2, 5, 9],
  range: [0, 45, 90],
  tour: [[150, 120], [205, 165], [255, 215], null],
  mount,
});
