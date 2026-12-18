// The Popo story books: the room, the book, paper actors and render(t). Which story plays comes from ?s= (rain | apples).
// The book, paper-card and lens code in engine/ is from Lemo-Opuscar (MIT); the room is set up as in the "Away Game" film.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, seg, ss, eio, eo, back, spring, TAU, mulberry, track } from './engine/lib.js';
import { cv } from './engine/paper.js';
import { makeBook, texOf, BW, BD, PG } from './engine/book.js';
import { cutMesh, particles, blobShadow } from './engine/cutmesh.js';
import { makePost } from './engine/post.js';
import * as A from './art.js';

const SID = new URLSearchParams(location.search).get('s') || 'rain';
const ST = await import(`./${SID}.js`);
const { DUR, OPEN, TURNS, CLOSE, VO } = ST;
const W = 1920, H = 1080, HP = Math.PI / 2, LIB = '/core/assets/polyhaven/';
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('stage').appendChild(renderer.domElement);
const OX = document.getElementById('ov').getContext('2d');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .004, 30), post = makePost(renderer, scene, cam, W, H);
await Promise.all(['500 40px Fredoka', '600 40px Fredoka', '40px "Lilita One"'].map(f => document.fonts.load(f, 'Aa7')));
const D = await (await fetch(`voices/${SID}/dur.json`)).json();
// subtitles: each line stays up until shortly after it is spoken, and never past the next one
const SUBS = VO.map(([id, t, s], i) => ({ t0: t, t1: Math.min(VO[i + 1] ? VO[i + 1][1] - .1 : DUR, Math.max(t + D[id] + .6, t + 1.8)), text: s }));
window.SUBS = SUBS;

// ---------- the real room ----------
const hdr = await new RGBELoader().loadAsync(LIB + 'lythwood_lounge_2k.hdr'); hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = scene.background = hdr; scene.backgroundBlurriness = .25; scene.backgroundRotation.set(0, 4.4, 0); scene.environmentRotation.set(0, 4.4, 0);
const tl = new THREE.TextureLoader(), wood = async (n, srgb) => { const t = await tl.loadAsync(`${LIB}walnut_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1.4); t.anisotropy = 12; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, .04, 1.7), new THREE.MeshStandardMaterial({ map: await wood('diff', 1), normalMap: await wood('nor'), roughnessMap: await wood('rough'), color: '#c9a88a', envMapIntensity: .8 }));
desk.position.set(0, -.02, .25); desk.receiveShadow = true; scene.add(desk);
const lamp = (await new GLTFLoader().loadAsync(LIB + 'desk_lamp_arm_01/desk_lamp_arm_01.gltf')).scene; lamp.position.set(-.4, 0, .3); lamp.scale.setScalar(.55); lamp.rotation.y = -.3;
lamp.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.name.includes('light')) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#ffd9a0'); o.material.emissiveIntensity = 5; } } }); scene.add(lamp);
{ // crayons beside the book
  const cyl = (g, r0, r1, l, y, col, n = 8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, l, n), new THREE.MeshStandardMaterial({ color: col, roughness: .55 })); m.position.y = y; m.castShadow = m.receiveShadow = true; g.add(m); };
  ['#e4573d', '#43a8f2', '#f5b62c'].forEach((c, i) => { const g = new THREE.Group(); cyl(g, .0045, .0045, .07, 0, c); cyl(g, .0045, .0008, .012, -.041, c); cyl(g, .0046, .0046, .05, .006, '#f4ecd8'); g.rotation.set(0, -.5 + i * .25, HP); g.position.set(.3 + i * .012, .0045, .33 + i * .02); scene.add(g); });
}

// ---------- the book ----------
const book = makeBook(A.cover(...ST.COVER)); scene.add(book.root);
book.root.traverse(o => { if (o.isMesh && o.material.color?.getHexString() === '1f5566') o.material.color.set(ST.COVER[2]); });
const SP = ST.SPREADS.map(n => ({ sky: texOf(A.PAGES[n].sky), ground: texOf(A.PAGES[n].ground) })), S = book.stage, K = book.sky;
const FOLD = [...TURNS.map(t => t[0]), CLOSE[0] - .9];
const pops = [], EV = [], ev = (t, type, x = {}) => EV.push({ t, type, ...x });
const pop = (parent, item, x, y, z, tin, sp, o = {}) => { const g = new THREE.Group(), m = item.isObject3D ? item : cutMesh(item, o); g.add(m); g.position.set(x, y, z); parent.add(g); const r = { g, m, tin, out: o.out ?? FOLD[sp] + (BD - z) * .6, dir: o.dir ?? 1, sway: o.sway || 0, ph: x * 40 }; pops.push(r); if (o.snd !== false) ev(tin + .16, 'pop', { p: x * 4, v: o.v ?? .45 }); return r; };
const R0 = OPEN[0] + 1.3, RT = TURNS.map(t => t[1] - .75);
// a posable flat actor: draw(ctx, pose) is called again only when the pose changes
function actor(draw, dims, h, parent = S) {
  const c = cv(dims.W, dims.H); draw(c.getContext('2d'), {}); const it = { c, w: h * dims.W / dims.H, h, ax: .5, ay: dims.FEET / dims.H }, m = cutMesh(it), hinge = new THREE.Group(), root = new THREE.Group(), sh = blobShadow(h * .32, .45); hinge.add(m); root.add(hinge); parent.add(root, sh); let key = '';
  return { root, set(st) { root.visible = sh.visible = !!st && st.k > .01; if (!root.visible) return; root.position.set(st.x, st.y || 0, st.z); hinge.rotation.x = -HP * (1 - st.k); hinge.rotation.z = st.rot || 0; hinge.scale.set(1 + (st.sq || 0), 1 - (st.sq || 0), 1); sh.position.set(st.x, (st.gy || 0) + .0006, st.z + .002); sh.material.opacity = .45 * clamp(st.k) * (1 - clamp(((st.y || 0) - (st.gy || 0)) / .06) * .7);
    const k = JSON.stringify(st.p || {}, (q, v) => typeof v === 'number' ? Math.round(v * 24) / 24 : v); if (k !== key) { key = k; draw(c.getContext('2d'), st.p || {}); m.userData.tex.needsUpdate = true; } } };
}
const kOf = (t, a, b) => back(seg(t, a, a + .5), 1.7) * (1 - eio(seg(t, b, b + .4)));
const blink = (t, s) => ((t + s) % 3.1) < .12 ? 1 : 0;
const hopY = (t, t0, d = .35, hgt = .012) => { const u = seg(t, t0, t0 + d); return 4 * u * (1 - u) * hgt; };
const sparkle = (at, x, y, z, n = 70) => { const COL = ['#f5b62c', '#e4573d', '#4a78c8', '#5fb563', '#fff8e6', '#b9a3e8'].map(c => new THREE.Color(c)), rnd = mulberry(at * 10 | 0), P = [...Array(n)].map(() => [rnd(), rnd(), rnd(), rnd(), rnd()]);
  const ps = particles(new THREE.PlaneGeometry(.0045, .003), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8 }), n, (i, t) => { const [a, b, c, d, e] = P[i], u = t - at - e * .15; if (u < 0 || u > 4) return null; const v = 1 - Math.exp(-u * 3.2), py = y + (.03 + b * .08) * v - u * u * .018 * (1 + c) - u * .012; if (py < .001) return { x: x + (a - .5) * .3 * v, y: .001, z: z + (c - .4) * .12 * v, rx: -HP, rz: d * 6, s: u < 3.5 ? 1 : 0, col: COL[i % 6] }; return { x: x + (a - .5) * .3 * v + Math.sin(u * 4 + d * 6) * .004, y: py, z: z + (c - .4) * .12 * v, rx: u * 5 + d * 6, ry: u * 4 + a * 6, s: 1, col: COL[i % 6] }; });
  ps.castShadow = true; S.add(ps); return ps; };

const Kit = { THREE, A, S, K, scene, pop, actor, kOf, blink, hopY, sparkle, ev, cutMesh, particles, blobShadow, R0, RT, FOLD, OPEN, TURNS, CLOSE, DUR, PG, BD, HP, seg, ss, eio, eo, back, spring, lerp, clamp, TAU };
const story = ST.make(Kit);
const CAM = track(story.cam);

// ---------- sound events ----------
ev(OPEN[0], 'creak'); ev(OPEN[1] - .05, 'thump', { v: .5 }); for (const [a] of TURNS) ev(a + .45, 'page'); ev(CLOSE[0], 'creak'); ev(CLOSE[1], 'thump', { v: 1 });
ST.MOODS.forEach(([t, mood]) => ev(t, 'mark', { mood }));
VO.forEach(([id, t]) => ev(t, 'vo', { id }));
EV.sort((a, b) => a.t - b.t); window.EV = EV; window.DUR = DUR;

// ---------- light ----------
const sun = new THREE.DirectionalLight('#fff3e0', 0); sun.castShadow = true; sun.position.set(-.35, .55, .75); sun.target.position.set(0, .05, .12); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.00008; sun.shadow.normalBias = .0003; sun.shadow.radius = 4; Object.assign(sun.shadow.camera, { left: -.34, right: .34, top: .34, bottom: -.34, near: .1, far: 3 });
const spot = new THREE.SpotLight('#fff6ea', 0, 3, .75, .55, 2); spot.position.set(-.3, .42, .5); spot.target.position.set(.02, 0, .2); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.00006; spot.shadow.normalBias = .0004; spot.shadow.radius = 5; spot.shadow.camera.near = .05; spot.shadow.camera.far = 2;
const hemi = new THREE.HemisphereLight('#dcebff', '#d8c8b8', 0); scene.add(sun, sun.target, spot, spot.target, hemi);

const tgt = new THREE.Vector3();
window.render = t => {
  const closing = eio(seg(t, ...CLOSE)); book.setOpen(HP * eio(seg(t, ...OPEN)) * (1 - closing) + Math.sin(seg(t, OPEN[1] - .2, OPEN[1] + .5) * Math.PI) * -.03);
  let sp = 0, tn = -1; TURNS.forEach(([a, b], i) => { if (t >= a + .45) sp = i + 1; if (t >= a + .45 && t < b - .3 && eio(seg(t, a + .45, b - .3)) < .985) tn = i; });
  book.groundMat.map = SP[sp].ground; book.backMat.map = SP[tn >= 0 ? tn : sp].sky; book.groundMat.needsUpdate = book.backMat.needsUpdate = true;
  if (tn >= 0) { const F = book.leafFront.material, B = book.leafBack.material; F.map = F.emissiveMap = SP[tn].ground; B.map = B.emissiveMap = SP[tn + 1].sky; F.needsUpdate = B.needsUpdate = true; book.setLeaf(eio(seg(t, TURNS[tn][0] + .45, TURNS[tn][1] - .3))); } else book.setLeaf(0);
  for (const r of pops) { const k = back(seg(t, r.tin, r.tin + .5), 1.7) * (1 - eio(seg(t, r.out, r.out + .42))); r.g.visible = k > .004; r.g.rotation.x = -HP * (1 - k) * r.dir; if (r.sway) r.m.rotation.z = Math.sin(t * 1.6 + r.ph) * r.sway; }
  const dim = story.update(t) || 0;   // 0 = clear day, 1 = rain
  // light: warm room outside the story, daylight inside it, greyer in the rain
  const st = seg(t, OPEN[0] + .4, OPEN[1] + .8) * (1 - seg(t, CLOSE[0] + .2, CLOSE[1] + .6)), end = seg(t, CLOSE[1], CLOSE[1] + 1.2);
  sun.intensity = st * (2.8 - dim * 1.2) + end * .55; sun.color.set('#fffaf4').lerp(new THREE.Color('#b8c6e0'), dim * .7); spot.intensity = (1 - st) * (3.2 - end * 1.5) + st * .12; hemi.intensity = .15 + st * (.5 - dim * .1) + end * .3;
  scene.environmentIntensity = .42 - st * .07 - dim * .08; scene.backgroundIntensity = .3 - dim * .06;
  const c = CAM(t); cam.position.set(c[0], c[1], c[2]); tgt.set(c[3], c[4], c[5]); cam.fov = c[6]; cam.lookAt(tgt); cam.updateProjectionMatrix(); post.dof.focus = cam.position.distanceTo(tgt); post.dof.aper = c[7]; post.dof.maxCoc = 14; post.vig.uniforms.warm.value = .02; post.vig.uniforms.fade.value = seg(t, 0, .35) * (1 - seg(t, DUR - .45, DUR - .05)); post.bloom.strength = .2;
  scene.updateMatrixWorld(true); post.composer.render();
  OX.clearRect(0, 0, W, H); const s = SUBS.find(s => t >= s.t0 && t < s.t1); if (s) { OX.globalAlpha = Math.min(seg(t, s.t0, s.t0 + .12), 1 - seg(t, s.t1 - .12, s.t1)); OX.font = '500 50px Fredoka'; OX.textAlign = 'center'; OX.textBaseline = 'middle'; OX.lineJoin = 'round'; OX.lineWidth = 14; OX.strokeStyle = '#2c1e1a'; OX.shadowColor = 'rgba(0,0,0,.35)'; OX.shadowBlur = 12; OX.strokeText(s.text, W / 2, 1000); OX.shadowBlur = 0; OX.fillStyle = '#fff8e6'; OX.fillText(s.text, W / 2, 1000); OX.globalAlpha = 1; }
};
window.render(0); window.READY = true;
