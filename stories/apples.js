// "Five Red Apples": Popo and Bunny count five apples into a basket, then share them with three hungry birds.
export const DUR = 46;
export const OPEN = [1.6, 3.4], TURNS = [[9.0, 10.6], [22.2, 23.8], [32.4, 34.0]], CLOSE = [40.6, 42.2];
export const COVER = ['Five Red Apples', 'a Popo and Bunny counting story', '#7a2f2a'];
export const SPREADS = ['orchard', 'basket', 'birds', 'party'];
const DROP = [11.0, 12.6, 14.2, 15.8, 17.4], FALL = .55, GIVE = [27.3, 29.0, 30.7], HOLD = [34.7, 36.0], JOY = 37.3;
export const MOODS = [[0, 'cover'], [2.0, 'happy'], [9.45, 'count'], [22.65, 'cozy'], [32.85, 'bright'], [40.6, 'end']];
export const VO = [
  ['a1', 4.2, 'Popo and Bunny found an apple tree.'],
  ['a2', 7.0, "Let's count them together."],
  ...DROP.map((t, i) => ['n' + (i + 1), t + FALL + .05, ['One apple!', 'Two apples!', 'Three apples!', 'Four apples!', 'Five apples!'][i]]),
  ['a4', 19.3, 'Five red apples, in the basket.'],
  ['a5', 24.2, 'Tweet, tweet! Three little birds are hungry.'],
  ['g1', GIVE[0] - .1, "Here's one for you."], ['g2', GIVE[1] - .1, "Here's one for you."], ['g3', GIVE[2] - .1, 'And one for you!'],
  ['a7', 34.4, 'Popo gets one, and Bunny gets one.'],
  ['a8', 37.3, 'Five apples. Five happy friends!'],
];
const NUMCOL = ['#e4573d', '#f5a03a', '#5fb563', '#43a8f2', '#9c84d4'];

export function make(k) {
  const { A, S, K, pop, actor, kOf, blink, hopY, sparkle, ev, cutMesh, THREE, R0, RT, FOLD, seg, eio, eo, back, lerp, clamp, HP, PG } = k;
  const T = TURNS.map(t => t[0]);
  const TREE_W = .17, TREE_H = .2;
  // 1. the orchard
  pop(S, A.tree(true), -.05, 0, .04, R0, 0, { v: .9, sway: .01 }); pop(S, A.bush(1), .15, 0, .05, R0 + .15, 0); pop(S, A.bush(2), -.18, 0, .06, R0 + .2, 0);
  [[-.19, .23, '#fff'], [.18, .24, '#f5a9c0'], [.2, .2, '#f5b62c']].forEach(([x, z, c], i) => pop(S, A.flower(c, i), x, 0, z, R0 + .35 + i * .08, 0, { sway: .04 }));
  pop(S, A.basketBack(), .14, 0, .165, R0 + .45, 0, { snd: false }); pop(S, A.basketFront(), .14, 0, .175, R0 + .45, 0);
  // 2. counting into the basket
  const tree2 = pop(S, A.tree(false), 0, 0, .045, RT[0], 1, { v: .9 });
  const BX = 0, BZ = .17;
  pop(S, A.basketBack(), BX, 0, BZ - .006, RT[0] + .3, 1, { snd: false }); pop(S, A.basketFront(), BX, 0, BZ + .006, RT[0] + .3, 1);
  pop(S, A.bush(3), -.17, 0, .05, RT[0] + .1, 1); pop(S, A.bush(4), .17, 0, .05, RT[0] + .15, 1);
  const SLOT = [[-.016, .027], [.0, .029], [.016, .027], [-.008, .036], [.009, .037]];
  const apples = A.APPLE_SPOTS.map(([px, py], i) => {
    const m = cutMesh(A.appleCard()), g = new THREE.Group(); g.add(m); tree2.g.add(g);
    const start = [(px - .5) * TREE_W, (1 - py) * TREE_H, .004], end = [BX + SLOT[i][0], SLOT[i][1], BZ - .045];   // tree-group coordinates
    return { g, start, end };
  });
  DROP.forEach((t, i) => { pop(K, A.num(i + 1, NUMCOL[i]), -.12 + i * .06, .215, .014, t + FALL, 1, { v: 1 }); ev(t, 'whoosh'); ev(t + FALL, 'drop', { i }); });
  // 3. three hungry birds
  pop(S, A.fence(), .08, 0, .07, RT[1], 2); pop(S, A.bush(5), -.18, 0, .05, RT[1] + .1, 2);
  [[-.19, .24, '#f5a9c0'], [.19, .24, '#fff']].forEach(([x, z, c], i) => pop(S, A.flower(c, i + 3), x, 0, z, RT[1] + .3, 2, { sway: .04 }));
  const B3X = -.03, B3Z = .17;
  pop(S, A.basketBack(), B3X, 0, B3Z - .006, RT[1] + .3, 2, { snd: false }); const bf3 = pop(S, A.basketFront(), B3X, 0, B3Z + .006, RT[1] + .3, 2);
  const BIRDX = [.035, .085, .135], BIRDY = .044, BIRDZ = .072, BIRDC = ['#e4573d', '#f5b62c', '#43a8f2'];
  const birds = BIRDC.map(c => actor((x, p) => A.bird(x, c, p), A.BIRD, .036));
  const gifts = [0, 1, 2, 3, 4].map(i => { const m = cutMesh(A.appleCard()), g = new THREE.Group(); g.add(m); S.add(g); return g; });
  // 4. five happy friends
  pop(S, A.fence(), .1, 0, .07, RT[2], 3); pop(S, A.bush(6), -.18, 0, .05, RT[2] + .1, 3); pop(S, A.bush(7), .19, 0, .06, RT[2] + .15, 3);
  [[-.2, .22, '#e4573d'], [-.15, .25, '#f5b62c'], [.17, .25, '#43a8f2']].forEach(([x, z, c], i) => pop(S, A.flower(c, i + 6), x, 0, z, RT[2] + .3 + i * .08, 3, { sway: .04 }));
  pop(K, A.num(5, '#e4573d'), 0, .2, .014, JOY, 3, { v: 1.2 });
  const BIRD4X = [.05, .1, .15];
  const confetti = sparkle(JOY + .05, 0, .1, .18);
  const signC = cutMesh(A.sign('The End', 'Five Red Apples')), signG = new THREE.Group(); signG.add(signC); k.scene.add(signG);
  const endPopo = actor(A.popo, A.POPO, .07, k.scene), endBun = actor(A.bunny, A.BUN, .09, k.scene);

  const popo = actor(A.popo, A.POPO, .07), bun = actor(A.bunny, A.BUN, .09);
  const lastDrop = t => { let n = -1; DROP.forEach((d, i) => { if (t > d + FALL) n = i; }); return n; };
  const cheer = t => DROP.some(d => t > d + FALL && t < d + FALL + .7);
  function popoAt(t) {
    const b = blink(t, .4);
    if (t < T[0] + .4) { const up = t > 6.9; return { k: kOf(t, 3.7, T[0]), x: .06, z: .195, y: hopY(t, 7.1, .3, .008), p: { blink: up ? 0 : b, eyes: up ? 'up' : 'open', look: -.5, wR: up ? 2.0 : .25, wL: .25 } }; }
    if (t < T[1] + .4) { const c = cheer(t), j = lastDrop(t); return { k: kOf(t, RT[0] + .15, T[1]), x: .095, z: .195, y: c ? hopY(t, DROP[j] + FALL, .35, .01) : 0, p: { blink: b, eyes: c || t > 19.2 ? 'happy' : 'up', look: -.6, beak: c ? 'open' : 'shut', wL: c ? 2.2 : .3, wR: c ? 2.2 : .3 } }; }
    if (t < T[2] + .4) { const g = seg(t, GIVE[1] - .3, GIVE[1]) * (1 - seg(t, GIVE[1] + .3, GIVE[1] + .6)); return { k: kOf(t, RT[1] + .15, T[2]), x: -.085, z: .195, p: { blink: b, eyes: t > GIVE[2] + .4 ? 'happy' : 'open', look: .6, wR: .3 + g * 1.8, wL: .3 } }; }
    const j = t > JOY ? Math.abs(Math.sin((t - JOY) * 6)) * .012 * (1 - seg(t, 39.6, 40.2)) : 0;
    return { k: kOf(t, RT[2] + .15, FOLD[3]), x: .02, z: .195, y: j, p: { blink: b, eyes: t > HOLD[0] ? 'happy' : 'open', beak: t > JOY ? 'open' : 'shut', hold: t > HOLD[0] ? 'apple' : '', wL: t > JOY ? 2.3 : .3, wR: .3 } };
  }
  function bunAt(t) {
    const b = blink(t, 1.6), br = Math.sin(t * 2.2) * .04;
    if (t < T[0] + .4) { const up = t > 6.9, pt = t > 4.4 && t < 6.6; return { k: kOf(t, 3.5, T[0]), x: -.13, z: .2, y: hopY(t, 7.2, .3, .01), p: { blink: up ? 0 : b, eyes: up ? 'up' : 'open', look: .7, mouth: up || pt ? 'open' : 'smile', aR: pt ? 1.6 : up ? 2.2 : .2 + br, aL: .2 } }; }
    if (t < T[1] + .4) { const c = cheer(t), j = lastDrop(t); return { k: kOf(t, RT[0] + .1, T[1]), x: -.095, z: .2, y: c ? hopY(t, DROP[j] + FALL + .05, .35, .012) : 0, p: { blink: b, eyes: c || t > 19.2 ? 'happy' : 'up', look: .6, mouth: c || t > 19.2 ? 'open' : 'o', aL: c ? 2.3 : .3, aR: c ? 2.3 : .3 } }; }
    if (t < T[2] + .4) { let g = 0; for (const i of [0, 2]) g = Math.max(g, seg(t, GIVE[i] - .3, GIVE[i]) * (1 - seg(t, GIVE[i] + .3, GIVE[i] + .6))); return { k: kOf(t, RT[1] + .1, T[2]), x: -.15, z: .2, p: { blink: b, look: 1, eyes: t > GIVE[2] + .4 ? 'happy' : 'open', mouth: t > 24.2 && t < 26.8 ? 'o' : 'smile', aR: .3 + g * 1.9, aL: .3 } }; }
    const j = t > JOY ? Math.abs(Math.sin((t - JOY) * 6 + 1)) * .014 * (1 - seg(t, 39.6, 40.2)) : 0;
    return { k: kOf(t, RT[2], FOLD[3]), x: -.08, z: .2, y: j, p: { blink: b, eyes: t > HOLD[1] ? 'happy' : 'open', mouth: t > HOLD[1] ? 'open' : 'smile', hold: t > HOLD[1] ? 'apple' : '', aL: t > JOY ? 2.4 : .3, aR: .3 } };
  }
  function birdAt(i, t) {
    const b = blink(t, i * .9);
    if (t > RT[1] && t < T[2] + .4) { const got = t > GIVE[i] + .5, chirp = (t > 24.4 && t < 26.6 && Math.sin(t * 18 + i * 2) > .3) || (t > GIVE[i] - .2 && t < GIVE[i] + .4); return { k: kOf(t, RT[1] + .25 + i * .12, T[2]), x: BIRDX[i], y: BIRDY + (chirp ? .002 : 0), gy: BIRDY, z: BIRDZ, p: { blink: b, eyes: got ? 'happy' : 'open', beak: chirp ? 'open' : 'shut', flap: chirp ? Math.abs(Math.sin(t * 20)) : 0, hold: got ? 'apple' : '' } }; }
    if (t > RT[2]) { const j = t > JOY ? Math.abs(Math.sin((t - JOY) * 7 + i)) * .006 * (1 - seg(t, 39.6, 40.2)) : 0; return { k: kOf(t, RT[2] + .25 + i * .1, FOLD[3]), x: BIRD4X[i], y: BIRDY + j, gy: BIRDY, z: BIRDZ, p: { blink: b, eyes: 'happy', beak: t > JOY ? 'open' : 'shut', flap: t > JOY ? Math.abs(Math.sin(t * 16 + i)) : 0, hold: 'apple' } }; }
    return null;
  }
  ev(7.1, 'hop'); ev(7.2, 'hop'); ev(24.4, 'chirp', { n: 6 }); GIVE.forEach((t, i) => { ev(t - .3, 'whoosh'); ev(t + .45, 'chirp', { n: 2 }); ev(t + .5, 'bell', { i }); });
  HOLD.forEach(t => ev(t, 'pop', { v: 1, p: 0 })); ev(JOY, 'cheer'); ev(JOY, 'confetti'); ev(JOY + .1, 'shine');
  for (const t of [3.5, 3.7, RT[0] + .1, RT[0] + .15, RT[1] + .1, RT[1] + .15, RT[2], RT[2] + .15]) ev(t + .15, 'pop', { v: .7, p: .2 });
  const SIGN = 42.7, HOP = [43.3, 43.7]; ev(SIGN + .16, 'pop', { v: 1 }); ev(HOP[0], 'hop'); ev(HOP[1], 'hop'); ev(44.2, 'shine');

  return {
    update(t) {
      popo.set(popoAt(t)); bun.set(bunAt(t)); birds.forEach((b, i) => b.set(birdAt(i, t))); confetti.userData.update(t);
      // apples fall from the tree into the basket, one at a time
      apples.forEach((a, i) => { const u = seg(t, DROP[i], DROP[i] + FALL), e = u * u, [x0, y0, z0] = a.start, [x1, y1, z1] = a.end;
        const wob = t < DROP[i] ? Math.sin(seg(t, DROP[i] - .4, DROP[i]) * 30) * .15 * (t > DROP[i] - .4 ? 1 : 0) : 0, land = t > DROP[i] + FALL ? Math.sin(seg(t, DROP[i] + FALL, DROP[i] + FALL + .3) * Math.PI) * .004 : 0;
        a.g.position.set(lerp(x0, x1, u), lerp(y0, y1, e) + 4 * u * (1 - u) * .015 + land, lerp(z0, z1, u)); a.g.rotation.z = wob + u * 4; });
      // giving: three apples hop from the basket to the birds; the last two wait
      gifts.forEach((g, i) => {
        const shown = t > RT[1] + .4 && t < T[2] + .35, s = SLOT[i], bx = B3X + s[0], by = s[1], bz = B3Z;
        if (!shown) { g.visible = false; return; }
        g.visible = i > 2 || t < GIVE[i] + .5; const u = i < 3 ? eio(seg(t, GIVE[i], GIVE[i] + .5)) : 0;
        g.position.set(lerp(bx, BIRDX[i] - .006, u), lerp(by, BIRDY + .006, u) + 4 * u * (1 - u) * .05, lerp(bz, BIRDZ + .004, u)); g.rotation.z = u * 6;
        g.rotation.x = -HP * (1 - eio(seg(t, RT[1] + .35, RT[1] + .75))) + HP * eio(seg(t, T[2], T[2] + .35));
      });
      const sk = back(seg(t, SIGN, SIGN + .55), 1.6); signG.visible = sk > .004; signG.position.set(-.04, PG * 2 + .001, .17); signG.rotation.x = -HP * (1 - sk);
      const e1 = seg(t, HOP[0], HOP[0] + .4), e2 = seg(t, HOP[1], HOP[1] + .4), cy = PG * 2 + .001;
      endPopo.set(t > HOP[1] ? { k: 1, x: .09, y: cy + 4 * e2 * (1 - e2) * .03 + (t > 44.4 ? Math.abs(Math.sin((t - 44.4) * 6)) * .006 : 0), gy: cy, z: .19, p: { eyes: 'happy', beak: 'open', hold: 'apple', wL: 2.2 } } : null);
      endBun.set(t > HOP[0] ? { k: 1, x: -.155, y: cy + 4 * e1 * (1 - e1) * .03 + (t > 44.2 ? Math.abs(Math.sin((t - 44.2) * 6 + 1)) * .006 : 0), gy: cy, z: .19, p: { eyes: 'happy', mouth: 'open', hold: 'apple', aL: 2.3 } } : null);
      return 0;
    },
    cam: [
      [0, [.07, .66, .6, 0, 0, .16, 30, 1.6]], [1.6, [.0, .5, .66, 0, .02, .155, 30, 1.6]], [3.6, [-.02, .2, .72, 0, .085, .08, 30, 2]],
      [5.2, [-.02, .15, .62, -.03, .1, .09, 30, 2.2]], [7.0, [-.02, .11, .56, -.03, .075, .15, 30, 2.4]], [8.7, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [10.8, [0, .17, .68, 0, .1, .09, 30, 2]], [14.5, [0, .16, .64, 0, .095, .1, 30, 2.1]], [18.4, [0, .15, .63, 0, .095, .11, 30, 2.1]], [21.9, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [24.1, [.06, .11, .55, .07, .06, .1, 30, 2.3]], [26.9, [-.03, .12, .58, -.01, .06, .12, 30, 2.2]], [31.8, [-.02, .12, .56, 0, .06, .12, 30, 2.2]], [32.1, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [34.3, [-.03, .11, .55, -.03, .07, .15, 30, 2.4]], [37.1, [.0, .15, .68, .01, .09, .1, 30, 2]], [40.0, [0, .16, .68, 0, .09, .1, 30, 2]],
      [40.6, [.03, .27, .78, 0, .07, .2, 30, 1.6]], [42.2, [.05, .33, .9, 0, .05, .2, 30, 1.4]], [43.4, [.0, .17, .66, -.03, .06, .18, 30, 2]], [46, [-.01, .155, .6, -.03, .06, .18, 30, 2.2]]],
  };
}
