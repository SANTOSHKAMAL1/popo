// "The Rainy Picnic": Bunny's picnic, the rain, one big leaf for two, and a rainbow.
export const DUR = 45;
export const OPEN = [1.6, 3.4], TURNS = [[11.4, 13.0], [21.0, 22.6], [30.0, 31.6]], CLOSE = [39.6, 41.2];
export const COVER = ['The Rainy Picnic', 'a Popo and Bunny story', '#1f5f7a'];
export const SPREADS = ['meadow', 'grey', 'leaf', 'sunny'];
export const MOODS = [[0, 'cover'], [2.0, 'happy'], [11.85, 'rain'], [21.45, 'cozy'], [30.45, 'bright'], [39.6, 'end']];
export const VO = [
  ['r1', 4.3, 'Bunny packed a picnic. Carrots, and a little cake!'],
  ['r2', 8.0, 'Then Popo came flying in. Hello, Bunny!'],
  ['r3', 13.3, 'But look. The sky is turning grey.'],
  ['r4', 16.0, 'Pitter, patter! Here comes the rain.'],
  ['r5', 18.6, 'Oh no! The cake is getting wet!'],
  ['r6', 22.9, 'Popo found a big green leaf. Come under, Bunny!'],
  ['r7', 26.7, 'Two friends, one leaf, and half a cake each.'],
  ['r8', 31.9, 'Soon, the rain stopped. Now, look up!'],
  ['r9', 35.0, 'A rainbow! When friends share, every day is sunny.'],
];
const RAIN = [16.1, 31.9], LEAF = [24.3, 25.0], CLOUD_IN = [13.7, 15.1], CLOUD_OUT = [32.2, 33.4], BOW = 34.4, JOY = 35.3;

export function make(k) {
  const { A, S, K, pop, actor, kOf, blink, hopY, sparkle, ev, cutMesh, particles, THREE, R0, RT, FOLD, seg, ss, eio, eo, back, lerp, clamp, HP, PG } = k;
  const T = TURNS.map(t => t[0]);
  // 1. the picnic
  pop(S, A.bush(1), -.15, 0, .035, R0, 0); pop(S, A.bush(2), .16, 0, .04, R0 + .1, 0);
  [[-.19, .22, '#f5a9c0'], [-.13, .25, '#fff'], [.17, .23, '#f5b62c'], [.2, .26, '#e4573d']].forEach(([x, z, c], i) => pop(S, A.flower(c, i), x, 0, z, R0 + .3 + i * .08, 0, { sway: .04 }));
  pop(S, A.blanket(), .03, 0, .16, R0 + .35, 0); pop(S, A.hamper(), .075, 0, .158, 4.6, 0, { v: .8 }); pop(S, A.cake(), .0, 0, .162, 5.5, 0, { v: .8 });
  pop(K, A.sun(), .13, .21, .012, R0 + .2, 0); pop(K, A.cloud(false), -.12, .22, .014, R0 + .3, 0);
  // 2. the rain
  pop(S, A.bush(3), -.15, 0, .035, RT[0], 1); pop(S, A.bush(4), .16, 0, .04, RT[0] + .1, 1);
  pop(S, A.blanket(), .03, 0, .16, RT[0] + .25, 1); pop(S, A.hamper(), .075, 0, .158, RT[0] + .35, 1); pop(S, A.cake(), .0, 0, .162, RT[0] + .4, 1);
  const sun2 = pop(K, A.sun(), .13, .21, .012, RT[0] + .2, 1);
  const grey = cutMesh(A.cloud(true)), greyG = new THREE.Group(); greyG.add(grey); K.add(greyG);   // slides in on a pull-tab
  // 3. under the leaf
  pop(S, A.bush(5), -.16, 0, .035, RT[1], 2); pop(S, A.bush(6), .15, 0, .04, RT[1] + .1, 2);
  [[-.19, .24, '#c4b6ea'], [.19, .24, '#fff']].forEach(([x, z, c], i) => pop(S, A.flower(c, i + 3), x, 0, z, RT[1] + .3, 2, { sway: .04 }));
  const leaf = cutMesh(A.bigLeaf()), leafG = new THREE.Group(); leafG.add(leaf); S.add(leafG);
  // 4. the rainbow
  pop(S, A.bush(7), -.16, 0, .035, RT[2], 3); pop(S, A.bush(8), .15, 0, .04, RT[2] + .1, 3);
  [[-.19, .22, '#e4573d'], [-.14, .25, '#f5b62c'], [.15, .25, '#43a8f2'], [.2, .22, '#f5a9c0']].forEach(([x, z, c], i) => pop(S, A.flower(c, i + 6), x, 0, z, RT[2] + .3 + i * .08, 3, { sway: .04 }));
  pop(S, A.blanket(), .03, 0, .16, RT[2] + .35, 3); pop(S, A.hamper(), .075, 0, .158, RT[2] + .45, 3);
  pop(K, A.rainbow(), 0, .06, .006, BOW, 3, { v: 1.2 }); const sun4 = pop(K, A.sun(), .13, .21, .02, RT[2] + .25, 3);
  const joy = sparkle(JOY, 0, .1, .18);
  // the end: a sign on the closed book, Popo and Bunny hop up beside it
  const signC = cutMesh(A.sign('The End', 'The Rainy Picnic')), signG = new THREE.Group(); signG.add(signC); k.scene.add(signG);
  const endPopo = actor(A.popo, A.POPO, .07, k.scene), endBun = actor(A.bunny, A.BUN, .09, k.scene);

  // rain: paper streaks falling over the page
  const rnd = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
  const drops = particles(new THREE.PlaneGeometry(.0009, .006), new THREE.MeshStandardMaterial({ color: '#cfe6ff', roughness: .5, side: THREE.DoubleSide }), 240, (i, t) => {
    if (t < RAIN[0] || t > RAIN[1] || (t > T[1] + .2 && t < RT[1] + .4)) return null;
    const sp = .55 + rnd(i, 1) * .2, ph = (t * sp + rnd(i, 2)) % 1, x = (rnd(i, 3) - .5) * .42, z = .02 + rnd(i, 4) * .26, y = .24 * (1 - ph);
    const under = t > LEAF[1] && t < T[2] && Math.abs(x) < .07 && z > .15 && z < .23 && y < .1;   // the leaf keeps the friends dry
    const fade = Math.min(seg(t, RAIN[0], RAIN[0] + .8), 1 - seg(t, RAIN[1] - .6, RAIN[1]));
    return under || rnd(i, 5) > fade ? null : { x, y, z, rz: .2, s: 1 };
  });
  drops.castShadow = false; S.add(drops);

  const popo = actor(A.popo, A.POPO, .07), bun = actor(A.bunny, A.BUN, .09);
  function popoAt(t) {
    const b = blink(t, .4);
    if (t < T[0] + .4) { // flies in, waves hello
      const f = seg(t, 8.1, 9.5), land = t > 9.5, x = lerp(-.26, .075, eio(f)), y = land ? hopY(t, 9.5, .3, .004) : .09 * Math.sin(Math.PI * (1 - f) * .5) + .004 * Math.sin(f * Math.PI);
      const flap = t < 9.5 ? Math.sin(t * 34) : 0, wave = t > 9.6 && t < 11 ? Math.sin(t * 9) * .25 : 0;
      return { k: t < 8.1 ? 0 : 1 - eio(seg(t, T[0], T[0] + .4)), x, y, z: .195, rot: t < 9.5 ? -.12 : 0, p: { blink: b, eyes: land ? 'happy' : 'open', beak: t > 9.6 && t < 11 ? (Math.sin(t * 14) > 0 ? 'open' : 'shut') : 'shut', wL: t < 9.5 ? 1.2 + flap : .25, wR: t < 9.5 ? 1.2 - flap : land ? 2.2 + wave : .25 } };
    }
    if (t < T[1] + .4) { const up = t > 13.6 && t < 18.5; return { k: kOf(t, RT[0] + .1, T[1]), x: .075, z: .195, p: { blink: b, eyes: up ? 'up' : t > 18.6 ? 'worry' : 'open', look: t > 18.6 ? -1 : 0, wL: .25, wR: .25 } }; }
    if (t < T[2] + .4) { const lift = seg(t, ...LEAF), dry = t > 25.6; return { k: kOf(t, RT[1] + .1, T[2]), x: .03, z: .195, y: dry && t > 26.7 ? hopY(t, 26.8, .3, .005) : 0, p: { blink: b, eyes: dry ? 'happy' : 'open', look: -.6, beak: t > 23.9 && t < 25.2 ? (Math.sin(t * 14) > 0 ? 'open' : 'shut') : 'shut', wR: .25 + lift * 2.35, wL: .25 } }; }
    const j = t > JOY ? Math.abs(Math.sin((t - JOY) * 6)) * .012 * (1 - seg(t, 38, 38.6)) : 0;
    return { k: kOf(t, RT[2] + .15, FOLD[3]), x: .06, z: .195, y: j, p: { blink: b, eyes: t > BOW ? 'happy' : 'up', beak: t > JOY ? 'open' : 'shut', wL: t > JOY ? 2.3 : .3, wR: t > JOY ? 2.3 : .3 } };
  }
  function bunAt(t) {
    const b = blink(t, 1.6), br = Math.sin(t * 2.2) * .04;
    if (t < T[0] + .4) { const show = t > 4.5 && t < 7.4, hi = t > 9.6; return { k: kOf(t, 3.5, T[0]), x: -.065, z: .2, y: hi ? hopY(t, 9.7, .32, .01) : hopY(t, 5.6, .3, .008), p: { blink: b, look: show ? 1 : hi ? 1 : 0, eyes: hi ? 'happy' : 'open', mouth: hi || show ? 'open' : 'smile', aR: show ? 1.5 : hi ? 2.4 + Math.sin(t * 9) * .2 : .2 + br, aL: .2 } }; }
    if (t < T[1] + .4) { const sad = t > 18.6; return { k: kOf(t, RT[0], T[1]), x: -.065, z: .2, p: { blink: sad ? 0 : b, eyes: sad ? 'worry' : t > 13.6 ? 'up' : 'open', mouth: sad ? 'sad' : t > 16.1 ? 'o' : 'smile', droop: seg(t, 18.4, 19.2), aL: sad ? 1.0 : .2, aR: sad ? 1.0 : .2 } }; }
    if (t < T[2] + .4) { const go = seg(t, 25.4, 25.9), dry = t > 25.6; return { k: kOf(t, RT[1], T[2]), x: lerp(-.11, -.035, eio(go)), z: .2, y: hopY(t, 25.4, .5, .016), p: { blink: b, look: 1, eyes: dry ? 'happy' : 'worry', mouth: dry ? 'open' : 'sad', droop: 1 - seg(t, 25.4, 26), hold: 'cake', aR: .2, aL: .9 } }; }
    const j = t > JOY ? Math.abs(Math.sin((t - JOY) * 6 + 1)) * .014 * (1 - seg(t, 38, 38.6)) : 0;
    return { k: kOf(t, RT[2], FOLD[3]), x: -.05, z: .2, y: j, p: { blink: b, eyes: t > BOW ? 'happy' : 'up', mouth: t > JOY ? 'open' : 'o', aL: t > JOY ? 2.4 : .3, aR: t > JOY ? 2.4 : .3 } };
  }
  // sound
  ev(8.1, 'flap', { d: 1.4 }); ev(9.5, 'step'); ev(5.6, 'hop'); ev(9.7, 'hop'); ev(CLOUD_IN[0], 'slide'); ev(CLOUD_OUT[0], 'slide');
  ev(RAIN[0], 'rain', { d: RAIN[1] - RAIN[0] }); ev(LEAF[0], 'leaf'); ev(25.4, 'hop'); ev(BOW + .1, 'shine'); ev(JOY, 'cheer'); ev(JOY, 'confetti');
  for (const t of [3.5, RT[0], RT[0] + .1, RT[1], RT[1] + .1, RT[2], RT[2] + .15]) ev(t + .15, 'pop', { v: .7, p: .2 });
  const SIGN = 41.7, HOP = [42.3, 42.7]; ev(SIGN + .16, 'pop', { v: 1 }); ev(HOP[0], 'hop'); ev(HOP[1], 'hop'); ev(43.2, 'shine');

  return {
    update(t) {
      popo.set(popoAt(t)); bun.set(bunAt(t)); drops.userData.update(t); joy.userData.update(t);
      // the grey cloud slides across the sun on its tab, then away again
      const gi = eio(seg(t, ...CLOUD_IN)), go = eio(seg(t, ...CLOUD_OUT)), onPage = (t > RT[0] && t < T[1] + .3) || (t > T[2] + .45 && t < 34);
      greyG.visible = onPage && (t < T[1] + .3 ? gi > 0 : go < 1); greyG.position.set(t < T[1] + .3 ? lerp(-.3, .11, gi) : lerp(.11, .32, go), .215 + Math.sin(t * 2) * .003, .02);
      greyG.rotation.x = t < T[1] + .3 ? -HP * eio(seg(t, T[1], T[1] + .3)) : -HP * (1 - eio(seg(t, RT[2], RT[2] + .4)));
      sun2.m.position.y = -gi * .015; sun4.m.position.y = -.02 * (1 - eo(seg(t, 32.6, 33.6)));
      // Popo lifts the leaf over both of them
      const l = back(seg(t, ...LEAF), 1.5) * (1 - eio(seg(t, T[2], T[2] + .35)));
      leafG.visible = t > LEAF[0] - .05 && t < T[2] + .35; leafG.position.set(lerp(.06, -.005, l), lerp(.04, .132, l) + Math.sin(t * 2.4) * .002 * l, .215); leafG.rotation.z = lerp(-.9, 0, l) + Math.sin(t * 1.7) * .02;
      // the end
      const sk = back(seg(t, SIGN, SIGN + .55), 1.6); signG.visible = sk > .004; signG.position.set(-.04, PG * 2 + .001, .17); signG.rotation.x = -HP * (1 - sk);
      const e1 = seg(t, HOP[0], HOP[0] + .4), e2 = seg(t, HOP[1], HOP[1] + .4), cy = PG * 2 + .001;
      endPopo.set(t > HOP[1] ? { k: 1, x: .09, y: cy + 4 * e2 * (1 - e2) * .03 + (t > 43.4 ? Math.abs(Math.sin((t - 43.4) * 6)) * .006 : 0), gy: cy, z: .19, p: { eyes: 'happy', beak: 'open', wL: 2.2, wR: .3 } } : null);
      endBun.set(t > HOP[0] ? { k: 1, x: -.155, y: cy + 4 * e1 * (1 - e1) * .03 + (t > 43.2 ? Math.abs(Math.sin((t - 43.2) * 6 + 1)) * .006 : 0), gy: cy, z: .19, p: { eyes: 'happy', mouth: 'open', aR: 2.3 } } : null);
      const rainy = Math.min(seg(t, T[0] + .5, 14.5), 1 - seg(t, 31.9, 33.5)) * (t > T[0] ? 1 : 0);
      return clamp(rainy) * .85;
    },
    cam: [
      [0, [.07, .66, .6, 0, 0, .16, 30, 1.6]], [1.6, [.0, .5, .66, 0, .02, .155, 30, 1.6]], [3.6, [-.02, .2, .72, 0, .085, .08, 30, 2]],
      [5.4, [-.035, .12, .6, -.015, .07, .13, 30, 2.3]], [7.7, [-.07, .14, .64, -.05, .08, .12, 30, 2.1]], [9.7, [.01, .11, .55, .0, .07, .15, 30, 2.4]], [11.0, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [13.3, [.03, .2, .7, .03, .13, .04, 30, 2]], [15.3, [.0, .17, .68, 0, .1, .07, 30, 2]], [17.4, [-.01, .11, .55, -.005, .07, .15, 30, 2.4]], [20.2, [-.05, .095, .46, -.05, .07, .17, 30, 2.5]], [20.7, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [23.0, [.0, .13, .62, .0, .085, .13, 30, 2.2]], [25.8, [-.005, .115, .52, -.005, .08, .16, 30, 2.4]], [29.4, [0, .12, .5, 0, .08, .17, 30, 2.4]], [29.9, [0, .22, .74, 0, .085, .09, 30, 1.8]],
      [31.9, [.04, .18, .68, .05, .14, .04, 30, 2]], [34.1, [0, .2, .78, 0, .11, .06, 30, 1.8]], [36.0, [0, .13, .62, 0, .085, .13, 30, 2.2]], [38.9, [0, .15, .66, 0, .085, .12, 30, 2]],
      [39.6, [.03, .27, .78, 0, .07, .2, 30, 1.6]], [41.2, [.05, .33, .9, 0, .05, .2, 30, 1.4]], [42.4, [.0, .17, .66, -.03, .06, .18, 30, 2]], [45, [-.01, .155, .6, -.03, .06, .18, 30, 2.2]]],
  };
}
