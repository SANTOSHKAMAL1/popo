'use strict';
/* Popo – Learn & Play. A tiny offline learning app for PreKG.
   Everything stays on the device: no accounts, no ads, no tracking. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const art = w => (/^[aeiou]/i.test(w) ? 'an' : 'a');

/* ------------------------------------------------------------------ voice */
const Voice = {
  v: null,
  pick() {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    for (const p of ['en-IN', 'en-GB', 'en-US', 'en']) {
      const v = vs.find(x => (x.lang || '').replace('_', '-').startsWith(p));
      if (v) { this.v = v; return; }
    }
  },
  say(text, { rate = 0.85, pitch = 1.25 } = {}) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (!this.v) this.pick();
    if (this.v) { u.voice = this.v; u.lang = this.v.lang; } else { u.lang = 'en-IN'; }
    u.rate = rate;
    u.pitch = pitch;
    speechSynthesis.speak(u);
  },
  stop() { if (window.speechSynthesis) speechSynthesis.cancel(); },
};
if (window.speechSynthesis) {
  Voice.pick();
  speechSynthesis.onvoiceschanged = () => Voice.pick();
}

/* ------------------------------------------------------------------ sounds (synthesised, no files) */
const Sfx = (() => {
  let ctx = null;
  const ac = () => (ctx = ctx || new (window.AudioContext || window.webkitAudioContext)());
  function tone(f, at, dur, type = 'sine', vol = 0.18) {
    try {
      const c = ac(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (e) { /* audio not available */ }
  }
  return {
    pop() { tone(660, 0, 0.12, 'triangle', 0.15); },
    good() { [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle')); },
    oops() { tone(330, 0, 0.18, 'sine', 0.14); tone(262, 0.15, 0.25, 'sine', 0.14); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16)); },
  };
})();

/* ------------------------------------------------------------------ Popo reactions
   Popo is animated: each pose is a short clip rendered in Blender (animated WebP, 12 fps). */
const CLIP = { idle: 'idle', wave: 'wave', happy: 'cheer', cheer: 'cheer', think: 'think', oops: 'oops', talk: 'talk' };
const clipSrc = pose => `assets/popo_${CLIP[pose] || 'idle'}.webp`;
Object.values(CLIP).forEach(c => { new Image().src = `assets/popo_${c}.webp`; });
let popoTimer = 0;
function popo(pose, ms = 1600, el = $('.screen.active .popo-mini, .screen.active .popo-big')) {
  if (!el) return;
  el.src = clipSrc(pose);
  el.classList.remove('boing');
  void el.offsetWidth;
  el.classList.add('boing');
  clearTimeout(popoTimer);
  if (ms) popoTimer = setTimeout(() => { el.src = clipSrc('idle'); }, ms);
}

/* Bunny, Popo's friend: its clips were rendered in Blender on Popo's stage (art/bunny) */
const BUNNY = ['idle', 'wave', 'cheer', 'dance'];
BUNNY.forEach(c => { new Image().src = `assets/bunny_${c}.webp`; });
let bunnyTimer = null;
function bunny(pose, ms = 2000, el = $('#home-bunny')) {
  if (!el) return;
  el.src = `assets/bunny_${BUNNY.includes(pose) ? pose : 'idle'}.webp`;
  el.classList.remove('boing');
  void el.offsetWidth;
  el.classList.add('boing');
  clearTimeout(bunnyTimer);
  if (ms) bunnyTimer = setTimeout(() => { el.src = 'assets/bunny_idle.webp'; }, ms);
}

/* ------------------------------------------------------------------ motion helpers */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Writes text into el as capitals that roll up into place, one letter after another. */
function roll(el, text, { from = 0, gap = 0.035, tail = '' } = {}) {
  let n = 0;
  const words = text.split(' ').map(w =>
    `<span class="roll">${[...w].map(c => `<i style="animation-delay:${(from + n++ * gap).toFixed(3)}s">${c}</i>`).join('')}</span>`);
  el.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${words.join(' ')}</span>${tail}`;
}

/** Floods the screen with colour from (x, y), runs then() under it, and fades away. */
function flood(color, x, y, then) {
  if (still()) { then(); return; }
  const c = document.createElement('i');
  c.className = 'flood';
  c.style.cssText = `left:${x}px;top:${y}px;background:${color}`;
  document.body.appendChild(c);
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 50 + 0.2;
  c.animate([{ transform: 'scale(0)' }, { transform: `scale(${reach})` }], { duration: 480, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' })
    .onfinish = () => {
      then();
      c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.parentNode && c.parentNode.removeChild(c);
    };
}

/* ------------------------------------------------------------------ stars (kept on this device only) */
const Stars = {
  get n() {
    try { return +(localStorage.getItem('popo.stars') || 0); } catch (e) { return this.mem || 0; }
  },
  add(k = 1) {
    const next = this.n + k;
    this.mem = next;
    try { localStorage.setItem('popo.stars', next); } catch (e) { /* storage blocked: keep in memory */ }
    this.show();
  },
  show() {
    $$('.star-count').forEach(e => { e.textContent = this.n; });
    $$('.sticker-count').forEach(e => { e.textContent = Math.min(18, Math.floor(this.n / 3)); });
  },
};

/* ------------------------------------------------------------------ navigation */
const Screens = {};
function go(id) {
  const h = id === 'home' ? '' : '#' + id;
  if (location.hash !== h) location.hash = h;
  else route();
}
function route() {
  const id = location.hash.slice(1) || 'home';
  const target = Screens[id] ? id : 'home';
  Voice.stop();
  hideCelebrate();
  $$('.screen').forEach(s => s.classList.remove('active'));
  void document.body.offsetWidth;   // so the screen's lift-in animations play again
  $('#' + target).classList.add('active');
  document.body.dataset.screen = target;
  Screens[target].enter();
}
window.addEventListener('hashchange', route);
// the hub screens go back home; a game goes back to the game list
$$('.home-btn').forEach(b => b.addEventListener('click', () => {
  Sfx.pop();
  go(b.closest('#play, #watch, #book') ? 'home' : 'play');
}));

/* ------------------------------------------------------------------ celebration */
const PRAISE = ['Great job!', 'Well done!', 'Super!', 'You did it!', 'Wow, amazing!'];
function celebrate(onNext, extra = '') {
  const msg = rand(PRAISE);
  roll($('#cel-msg'), msg, { from: 0.25 });
  const conf = $('#confetti');
  conf.innerHTML = '';
  for (let i = 0; i < 30; i++) {
    const s = document.createElement('span');
    s.textContent = rand(['⭐', '✨', '🎉', '🌟', '🎈']);
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDelay = Math.random() * 0.9 + 's';
    s.style.fontSize = 24 + Math.random() * 30 + 'px';
    conf.appendChild(s);
  }
  $('#celebrate').classList.add('show');
  Sfx.win();
  Stars.add();
  // a new sticker for every three stars, and after 20 minutes a gentle nudge to rest
  let more = '';
  const got = Stickers.have, card = $('#cel-sticker');
  card.classList.remove('show');
  if (got > Stickers.shown) {
    const [id, name] = STICKERS[got - 1];
    $('img', card).src = `assets/st_${id}.webp`;
    card.classList.add('show');
    Stickers.shown = got;
    more = ` And a new sticker: ${name}!`;
  }
  const note = $('#cel-note');
  note.classList.remove('show');
  if (!Stickers.rested && Date.now() - SESSION_START > 20 * 60 * 1000) {
    Stickers.rested = true;
    note.textContent = 'Time for a little break! 😴';
    note.classList.add('show');
    more += ' You played so well. Time for a little break!';
  }
  setTimeout(() => Voice.say(`${msg} ${extra} You got a star!${more}`), 350);
  $('#cel-next').onclick = () => { Sfx.pop(); hideCelebrate(); if (onNext) onNext(); };
}
function hideCelebrate() { $('#celebrate').classList.remove('show'); }
$('#cel-home').addEventListener('click', () => { Sfx.pop(); go('play'); });

function progressDots(el, count, current) {
  el.innerHTML = Array.from({ length: count }, (_, i) =>
    `<i class="${i === current ? 'on' : i < current ? 'done' : ''}"></i>`).join('');
}

/* ------------------------------------------------------------------ class (grade)
   Asked once, kept on the device. It picks which games show, in what order, and how hard they are. */
const GRADES = {
  prekg: { name: 'Pre-KG', games: ['trace', 'dots', 'animals', 'abc'], trace: 5, dots: 4, pick: [3, 3] },
  lkg: { name: 'LKG', games: ['abc', 'trace', 'letters', 'dots', 'animals'], trace: 9, dots: 6, pick: [3, 4] },
  ukg: { name: 'UKG', games: ['letters', 'words', 'abc', 'dots', 'animals', 'trace'], trace: 9, dots: 7, pick: [4, 4], blank: 'first' },
  first: { name: '1st Std', games: ['words', 'letters', 'dots', 'animals', 'abc', 'trace'], trace: 9, dots: 7, pick: [4, 4], blank: 'middle' },
};
const Grade = {
  get id() { try { return localStorage.getItem('popo.grade'); } catch (e) { return this.mem || null; } },
  set id(g) { this.mem = g; try { localStorage.setItem('popo.grade', g); } catch (e) { /* keep in memory */ } },
  get g() { return GRADES[this.id] || GRADES.lkg; },
  apply() {
    const g = this.g, menu = $('#play .menu');
    let stash = $('.card-stash');
    if (!stash) { stash = document.createElement('div'); stash.className = 'card-stash'; menu.after(stash); }
    const cards = {};
    $$('.card[data-go]').forEach(c => { cards[c.dataset.go] = c; stash.appendChild(c); });
    g.games.forEach((id, i) => { cards[id].style.setProperty('--i', i + 1); menu.appendChild(cards[id]); });
    menu.dataset.n = g.games.length;
    $$('.grade-name').forEach(e => { e.textContent = g.name; });
  },
  ask(then) {
    const box = $('#grade');
    $$('.gcard').forEach(b => b.classList.toggle('on', b.dataset.grade === this.id));
    box.classList.add('show');
    box.setAttribute('aria-hidden', 'false');
    roll($('#grade-q'), 'Which class are you in?');
    setTimeout(() => Voice.say('Hello! Which class are you in? Pre K G, L K G, U K G, or first standard?'), 400);
    this.then = then;
  },
};
$$('.gcard').forEach(b => b.addEventListener('click', () => {
  Sfx.win();
  Grade.id = b.dataset.grade;
  Grade.apply();
  $$('.gcard').forEach(x => x.classList.toggle('on', x === b));
  Voice.say(`Yay! ${Grade.g.name === '1st Std' ? 'First standard' : Grade.g.name.replace(/(.)(?=.)/g, '$1 ')}! Let's play!`);
  setTimeout(() => {
    const box = $('#grade');
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => {
      box.classList.remove('show');
      box.setAttribute('aria-hidden', 'true');
    };
    bunny('cheer', 1800);
    popo('cheer', 1800, $('#home-popo'));
    const t = Grade.then; Grade.then = null; if (t) t();
  }, 900);
}));

/* ------------------------------------------------------------------ stickers
   One sticker for every three stars, in a fixed order (no random prizes). 18 to collect. */
const SESSION_START = Date.now();
const STICKERS = [['apple', 'Apple'], ['bug', 'Ladybug'], ['star', 'Star'], ['flower', 'Flower'], ['heart', 'Heart'],
  ['sun', 'Sun'], ['cloud', 'Cloud'], ['tree', 'Tree'], ['house', 'House'], ['icecream', 'Ice cream'], ['cupcake', 'Cupcake'],
  ['fish', 'Fish'], ['moon', 'Moon'], ['rocket', 'Rocket'], ['car', 'Car'], ['umbrella', 'Umbrella'], ['crown', 'Crown'], ['rainbow', 'Rainbow']];
const Stickers = {
  get have() { return Math.min(STICKERS.length, Math.floor(Stars.n / 3)); },
  get shown() { try { return +(localStorage.getItem('popo.stickers') || 0); } catch (e) { return this.mem || 0; } },
  set shown(n) { this.mem = n; try { localStorage.setItem('popo.stickers', n); } catch (e) { /* keep in memory */ } },
};
// a child who already has stars when this arrives doesn't get a pile of "new sticker" moments at once
if (Stickers.shown < Stickers.have && !localStorage.getItem('popo.stickers')) Stickers.shown = Stickers.have;

/* ================================================================== HOME */
Screens.home = {
  enter() {
    Stars.show();
    if (!Opening.playing) roll($('#home-title'), 'Popo', { gap: 0.07 });
    clearTimeout(this.hello);
    this.hello = setTimeout(() => bunny('wave', 2000), Opening.playing ? 3800 : 900);
  },
};
$$('[data-go]').forEach(b => b.addEventListener('click', e => {
  Sfx.pop();
  const r = b.getBoundingClientRect();
  const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
  flood(getComputedStyle(b).getPropertyValue('--c').trim() || '#43A8F2', x, y, () => go(b.dataset.go));
}));
$('#home-popo').addEventListener('click', () => {
  Sfx.pop();
  popo(rand(['wave', 'cheer', 'talk']), 1800, $('#home-popo'));
  Voice.say("Hi! I am Popo. Let's learn and play!");
  bunny('cheer', 2000);
});
$('#home-bunny').addEventListener('click', () => {
  Sfx.pop();
  bunny('dance', 2000);
  popo('wave', 1800, $('#home-popo'));
  Voice.say("Hi! I'm Bunny, Popo's friend. Let's play together!");
});

/* ------------------------------------------------------------------ the opening
   As on Campus 360: a line draws itself across the middle, Popo pops up on it,
   the name rolls in, then Popo and the name fly to their places on the home screen.
   Plays when the app is opened on the home screen; a tap skips it. */
const Opening = {
  playing: false,
  start() {
    const op = $('#opening');
    if (location.hash || still()) {
      op.style.display = 'none';
      if (this.onend) { const f = this.onend; this.onend = null; setTimeout(f, 300); }
      return;
    }
    this.playing = true;
    op.classList.add('play');
    roll($('.op-title', op), 'Popo', { from: 1.4, gap: 0.09 });
    $('#home-title').style.visibility = $('#home-popo').style.visibility = 'hidden';
    this.timers = [setTimeout(() => this.fly(), 2700)];
    this.skip = () => this.end();
    addEventListener('pointerdown', this.skip, { once: true });
  },
  fly() {
    const op = $('#opening');
    op.classList.add('flying');
    roll($('#home-title'), 'Popo', { gap: 0 });
    $$('#home-title i').forEach(i => { i.style.animation = 'none'; });
    const pairs = [[$('.op-popo', op), $('#home-popo')], [$('.op-title', op), $('#home-title')]];
    for (const [a, b] of pairs) {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const k = rb.height / ra.height;
      const dx = rb.left + rb.width / 2 - (ra.left + ra.width / 2), dy = rb.top + rb.height / 2 - (ra.top + ra.height / 2);
      const base = getComputedStyle(a).transform;
      a.style.animation = 'none';
      a.style.transform = base === 'none' ? '' : base;
      const from = base === 'none' ? 'none' : base;
      // move the centre by (dx, dy) and scale about the centre, whatever transform it had
      a.style.transformOrigin = '50% 50%';
      a.animate([{ transform: from }, { transform: `translate(${dx}px, ${dy}px) ${from === 'none' ? '' : from} scale(${k})` }],
        { duration: 900, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' });
    }
    // the home cards lift in under the flying pair
    const home = $('#home');
    home.classList.remove('active'); void home.offsetWidth; home.classList.add('active');
    this.timers.push(setTimeout(() => this.end(), 950));
  },
  end() {
    if (!this.playing) return;
    this.playing = false;
    this.timers.forEach(clearTimeout);
    removeEventListener('pointerdown', this.skip);
    $('#home-title').style.visibility = $('#home-popo').style.visibility = '';
    const op = $('#opening');
    op.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => { op.style.display = 'none'; };
    if (!$('#home-title i')) roll($('#home-title'), 'Popo', { gap: 0.07 });
    if (this.onend) { const f = this.onend; this.onend = null; setTimeout(f, 500); }
  },
};

/* ------------------------------------------------------------------ the "Meet Popo" film
   A 24-second film made in Blender (../film). On the first visit it waits behind a big ▶
   (browsers only play sound after a tap); the 🎬 button on the home screen plays it again. */
const Film = {
  key: 'popo.film',
  seen() { try { return localStorage.getItem(this.key) === '1'; } catch (e) { return !!this.mem; } },
  mark() { try { localStorage.setItem(this.key, '1'); } catch (e) { this.mem = true; } },
  open(play, after, video = VIDEOS[0]) {
    const box = $('#film'), v = $('#film-video');
    this.after = after;
    this.video = video;
    if (v.getAttribute('src') !== video.src) { v.src = video.src; v.poster = video.poster; }
    box.classList.remove('playing');
    box.classList.add('show');
    box.setAttribute('aria-hidden', 'false');
    Voice.stop();
    if (play) this.play();
  },
  play() {
    const box = $('#film'), v = $('#film-video');
    box.classList.add('playing');
    v.currentTime = 0;
    const p = v.play();
    if (p) p.catch(() => box.classList.remove('playing'));   // blocked: show ▶ again
  },
  close() {
    const box = $('#film'), v = $('#film-video');
    if (!box.classList.contains('show')) return;
    v.pause();
    this.mark();
    if (this.video && v.currentTime > 1) Watched.add(this.video.id);
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).onfinish = () => {
      box.classList.remove('show', 'playing');
      box.setAttribute('aria-hidden', 'true');
    };
    const after = this.after;
    this.after = null;
    if (after) after();
  },
};
$('#film-play').addEventListener('click', () => { Sfx.pop(); Film.play(); });
$('#film-skip').addEventListener('click', () => Film.close());
$('#film-video').addEventListener('ended', () => Film.close());
$('#film-video').addEventListener('error', () => Film.close());   // offline: no film, carry on

/* ------------------------------------------------------------------ the hub: surprise gift and balloons */
const GAMES = [['words', 'words', '#FF8FAB'], ['abc', 'the A B C', '#FF6B6B'], ['letters', 'writing letters', '#A78BFA'], ['trace', 'drawing lines', '#5CCB7A'],
  ['dots', 'join the dots', '#FFB43D'], ['animals', 'find the animals', '#43A8F2']];
let lastSurprise = '';
$('#gift').addEventListener('click', () => {
  const g = $('#gift');
  if (g.classList.contains('open')) return;
  g.classList.add('open');
  Sfx.win();
  const r = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < 16; i++) {
    const s = document.createElement('span');
    s.className = 'burst';
    s.textContent = rand(['⭐', '🎉', '✨', '🎈', '🌟']);
    const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 140;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.parentNode && s.parentNode.removeChild(s), 1100);
  }
  const pick = rand(GAMES.filter(gm => gm[0] !== lastSurprise && Grade.g.games.includes(gm[0])));
  lastSurprise = pick[0];
  popo('cheer', 1600, $('#home-popo'));
  bunny('cheer', 1600);
  Voice.say(`Surprise! Let's play ${pick[1]}!`);
  setTimeout(() => {
    flood(pick[2], x, y, () => { g.classList.remove('open'); go(pick[0]); });
  }, 1700);
});

const Balloons = {
  colors: ['red', 'yellow', 'blue', 'purple'],
  start() {
    const box = $('.balloons');
    if (!box || still()) return;
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('img');
      b.className = 'balloon';
      b.alt = '';
      b.src = `assets/balloon_${this.colors[i % 4]}.webp`;
      b.style.left = (4 + i * 16 + Math.random() * 6) + '%';
      const dur = 16 + Math.random() * 10;
      b.style.animationDuration = dur + 's';
      b.style.animationDelay = -Math.random() * dur + 's';
      b.addEventListener('pointerdown', () => {
        if (b.classList.contains('popped')) return;
        Sfx.pop();
        b.classList.add('popped');
        const r = b.getBoundingClientRect();
        for (let k = 0; k < 6; k++) {
          const s = document.createElement('span');
          s.className = 'burst';
          s.textContent = '✨';
          s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 3 + 'px';
          const a = k / 6 * Math.PI * 2;
          s.style.setProperty('--dx', Math.cos(a) * 50 + 'px');
          s.style.setProperty('--dy', Math.sin(a) * 50 + 'px');
          document.body.appendChild(s);
          setTimeout(() => s.parentNode && s.parentNode.removeChild(s), 1100);
        }
      });
      // a popped balloon comes back on its next trip up
      b.addEventListener('animationiteration', () => b.classList.remove('popped'));
      box.appendChild(b);
    }
  },
};
Balloons.start();
$('#home-grade').addEventListener('click', () => { Sfx.pop(); Grade.ask(); });
$('#home-book').addEventListener('click', () => {
  Sfx.pop();
  const r = $('#home-book').getBoundingClientRect();
  flood('#A78BFA', r.left + r.width / 2, r.top + r.height / 2, () => go('book'));
});

/* ================================================================== PLAY, WATCH, STICKER BOOK */
Screens.play = {
  enter() { roll($('#play-title'), 'Play'); Stars.show(); },
};

const VIDEOS = [
  { id: 'meet_popo', title: 'Meet Popo', src: 'assets/meet_popo.mp4', poster: 'assets/film_poster.webp', dur: '0:24', c: '#43A8F2', t: '#1F7CC8' },
  { id: 'bunny_hello', title: 'Bunny says hi', src: 'assets/bunny_hello.mp4', poster: 'assets/bunny_poster.webp', dur: '0:07', c: '#A78BFA', t: '#7C5CD6' },
  { id: 'rainy_picnic', title: 'The Rainy Picnic', src: 'assets/story_rain.mp4', poster: 'assets/story_rain.webp', dur: '0:45', c: '#3BB3C3', t: '#1F7C8A', story: true },
  { id: 'five_apples', title: 'Five Red Apples', src: 'assets/story_apples.mp4', poster: 'assets/story_apples.webp', dur: '0:46', c: '#FF7A6B', t: '#C8483B', story: true },
];
const SHELF = ['rainy_picnic', 'five_apples', 'meet_popo', 'bunny_hello'].map(id => VIDEOS.find(v => v.id === id));
const Watched = {
  get list() { try { return JSON.parse(localStorage.getItem('popo.watched') || '[]'); } catch (e) { return this.mem || []; } },
  add(id) {
    const l = this.list;
    if (!l.includes(id)) l.push(id);
    this.mem = l;
    try { localStorage.setItem('popo.watched', JSON.stringify(l)); } catch (e) { /* keep in memory */ }
  },
};
Screens.watch = {
  enter() {
    roll($('#watch-title'), 'Watch');
    const seen = Watched.list;
    const shelf = $('#shelf');
    shelf.innerHTML = '';
    SHELF.forEach((v, i) => {
      const b = document.createElement('button');
      b.className = 'vcard lift';
      b.style.cssText = `--i:${i + 1};--c:${v.c};--t:${v.t}`;
      b.setAttribute('aria-label', 'Watch ' + v.title);
      b.innerHTML = `<span class="vimg"><img src="${v.poster}" alt="">${v.story ? '<span class="tag">📖 Story</span>' : ''}</span><span class="vplay">▶</span><span class="dur">${v.dur}</span>` +
        (seen.includes(v.id) ? '' : '<span class="new">NEW</span>') + `<span class="vt">${v.title}</span>`;
      b.addEventListener('click', () => {
        Sfx.pop();
        Film.open(true, () => Screens.watch.enter(), v);
      });
      shelf.appendChild(b);
    });
  },
};

Screens.book = {
  enter() {
    roll($('#book-title'), 'My Stickers');
    Stars.show();
    $('.sticker-total').textContent = STICKERS.length;
    const have = Stickers.have, grid = $('#book-grid');
    grid.innerHTML = '';
    STICKERS.forEach(([id, name], i) => {
      const got = i < have;
      const s = document.createElement(got ? 'button' : 'div');
      s.className = 'slot lift' + (got ? ' got' : '');
      s.style.setProperty('--i', Math.min(i, 12) * 0.5);
      s.innerHTML = got ? `<img src="assets/st_${id}.webp" alt="${name}">` : `<img class="ghost" src="assets/st_${id}.webp" alt="">`;
      if (i === have) {
        const n = Stars.n % 3;
        s.innerHTML += `<i class="next">${'⭐'.repeat(n)}${'☆'.repeat(3 - n)}</i>`;
      }
      if (got) s.addEventListener('click', () => {
        Sfx.pop();
        s.classList.remove('boing'); void s.offsetWidth; s.classList.add('boing');
        Voice.say(name + '!');
      });
      grid.appendChild(s);
    });
    setTimeout(() => Voice.say(have === 0 ? 'Get three stars to win your first sticker!'
      : have >= STICKERS.length ? 'You filled your whole sticker book! Wow!'
        : `You have ${have} stickers! Three more stars for the next one.`), 400);
  },
};

/* ================================================================== ABC */
const LETTERS = [
  ['A', 'Apple', '🍎'], ['B', 'Ball', '⚽'], ['C', 'Cat', '🐱'], ['D', 'Dog', '🐶'],
  ['E', 'Elephant', '🐘'], ['F', 'Fish', '🐟'], ['G', 'Grapes', '🍇'], ['H', 'Hen', '🐔'],
  ['I', 'Ice cream', '🍦'], ['J', 'Juice', '🧃'], ['K', 'Kite', '🪁'], ['L', 'Lion', '🦁'],
  ['M', 'Mango', '🥭'], ['N', 'Nose', '👃'], ['O', 'Orange', '🍊'], ['P', 'Parrot', '🦜'],
  ['Q', 'Queen', '👸'], ['R', 'Rabbit', '🐰'], ['S', 'Sun', '☀️'], ['T', 'Tiger', '🐯'],
  ['U', 'Umbrella', '☂️'], ['V', 'Van', '🚐'], ['W', 'Watch', '⌚'], ['X', 'X-mas tree', '🎄'],
  ['Y', 'Yo-yo', '🪀'], ['Z', 'Zebra', '🦓'],
];
const COLORS = ['#FF7A7A', '#FFB43D', '#5CCB7A', '#43A8F2', '#A78BFA', '#FF6FB5'];

Screens.abc = {
  i: 0,
  enter() { this.grid(); },
  grid() {
    const st = $('#abc-stage');
    st.innerHTML = '<div class="abc-grid"></div>';
    const g = $('.abc-grid', st);
    LETTERS.forEach(([L], i) => {
      const b = document.createElement('button');
      b.className = 'abc-key';
      b.textContent = L;
      b.style.background = COLORS[i % COLORS.length];
      b.onclick = () => { Sfx.pop(); this.card(i); };
      g.appendChild(b);
    });
    popo('wave', 1500);
    Voice.say('Tap a letter!');
  },
  card(i) {
    this.i = (i + LETTERS.length) % LETTERS.length;
    const [L, word, emo] = LETTERS[this.i];
    const st = $('#abc-stage');
    st.innerHTML = `
      <div class="abc-card">
        <button class="nav prev" aria-label="Previous letter">◀</button>
        <div class="abc-body" style="--c:${COLORS[this.i % COLORS.length]}">
          <div class="abc-letter">${L}<small>${L.toLowerCase()}</small></div>
          <div class="abc-right">
            <button class="abc-pic" aria-label="${word}">${emo}</button>
            <div class="abc-word"><b>${word[0]}</b>${word.slice(1)}</div>
          </div>
        </div>
        <button class="nav next" aria-label="Next letter">▶</button>
      </div>
      <div class="pill-row">
        <button class="pill abc-all">🔤 All letters</button>
        <button class="pill abc-write">✏️ Write ${L}</button>
      </div>`;
    const speak = () => { Voice.say(`${L}. ${L} for ${word}.`); popo('talk', 1800); };
    $('.prev', st).onclick = () => { Sfx.pop(); this.card(this.i - 1); };
    $('.next', st).onclick = () => { Sfx.pop(); this.card(this.i + 1); };
    $('.abc-pic', st).onclick = speak;
    $('.abc-letter', st).onclick = speak;
    $('.abc-all', st).onclick = () => { Sfx.pop(); this.grid(); };
    $('.abc-write', st).onclick = () => { Sfx.pop(); Screens.letters.want = this.i; go('letters'); };
    speak();
  },
};

/* ================================================================== TRACING */
function arcP(cx, cy, r, a0, a1, n = 64) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}
function waveP() {
  const out = [];
  for (let k = 0; k <= 80; k++) out.push([10 + k, 50 - 15 * Math.sin(k / 80 * Math.PI * 4)]);
  return out;
}
function resample(pts, step = 1.2) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 1; k <= n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
  }
  return out;
}

function arcE(cx, cy, rx, ry, a0, a1, n = 48) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}
const cat = (...parts) => parts.flat().reduce((o, p) => {
  const q = o[o.length - 1];
  if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01) o.push(p);
  return o;
}, []);

const TRACE_LEVELS = [
  { name: 'Standing line', say: 'Draw a standing line. From top to bottom.', pts: [[50, 12], [50, 88]] },
  { name: 'Sleeping line', say: 'Draw a sleeping line. From left to right.', pts: [[12, 50], [88, 50]] },
  { name: 'Slanting line', say: 'Draw a slanting line.', pts: [[22, 15], [78, 85]] },
  { name: 'Rainbow curve', say: 'Draw a rainbow curve.', pts: arcP(50, 72, 38, 180, 360) },
  { name: 'Waves', say: 'Draw the waves.', pts: waveP() },
  { name: 'Zig zag', say: 'Draw a zig zag line.', pts: [[10, 65], [26, 35], [42, 65], [58, 35], [74, 65], [90, 35]] },
  { name: 'Circle', say: 'Draw a circle.', pts: arcP(50, 50, 35, -90, -450) },
  { name: 'Triangle', say: 'Draw a triangle.', pts: [[50, 14], [86, 80], [14, 80], [50, 14]] },
  { name: 'Square', say: 'Draw a square.', pts: [[20, 20], [80, 20], [80, 80], [20, 80], [20, 20]] },
];

/* Capital letters A–Z, one array per pen stroke, in the usual school stroke order
   (top to bottom, left to right). 0–100 box: cap line y=14, middle y=50, base line y=86. */
const bumpTop = (x0, x1) => cat([[x0, 14], [x1, 14]], arcE(x1, 32, 18, 18, -90, 90), [[x0, 50]]);
const LETTER_STROKES = {
  A: [[[50, 14], [24, 86]], [[50, 14], [76, 86]], [[35, 62], [65, 62]]],
  B: [[[30, 14], [30, 86]], bumpTop(30, 52), cat([[30, 50], [54, 50]], arcE(54, 68, 19, 18, -90, 90), [[30, 86]])],
  C: [arcE(52, 50, 34, 36, -42, -318)],
  D: [[[28, 14], [28, 86]], cat([[28, 14], [42, 14]], arcE(42, 50, 34, 36, -90, 90), [[28, 86]])],
  E: [[[30, 14], [30, 86]], [[30, 14], [72, 14]], [[30, 50], [64, 50]], [[30, 86], [72, 86]]],
  F: [[[30, 14], [30, 86]], [[30, 14], [72, 14]], [[30, 50], [64, 50]]],
  G: [cat(arcE(52, 50, 34, 36, -42, -360), [[62, 50]])],
  H: [[[28, 14], [28, 86]], [[72, 14], [72, 86]], [[28, 50], [72, 50]]],
  I: [[[50, 14], [50, 86]], [[32, 14], [68, 14]], [[32, 86], [68, 86]]],
  J: [cat([[62, 14], [62, 64]], arcE(43, 64, 19, 22, 0, 180))],
  K: [[[30, 14], [30, 86]], [[72, 14], [30, 54]], [[44, 44], [74, 86]]],
  L: [[[32, 14], [32, 86], [72, 86]]],
  M: [[[22, 14], [22, 86]], [[22, 14], [50, 62], [78, 14], [78, 86]]],
  N: [[[26, 14], [26, 86]], [[26, 14], [74, 86], [74, 14]]],
  O: [arcE(50, 50, 33, 36, -90, -450)],
  P: [[[30, 14], [30, 86]], bumpTop(30, 52)],
  Q: [arcE(50, 50, 33, 36, -90, -450), [[56, 66], [80, 90]]],
  R: [[[30, 14], [30, 86]], bumpTop(30, 52), [[48, 50], [74, 86]]],
  S: [cat(arcE(50, 32, 21, 18, -25, -270), arcE(50, 68, 22, 18, -90, 155))],
  T: [[[50, 14], [50, 86]], [[24, 14], [76, 14]]],
  U: [cat([[28, 14], [28, 62]], arcE(50, 62, 22, 24, 180, 0), [[72, 14]])],
  V: [[[24, 14], [50, 86], [76, 14]]],
  W: [[[14, 14], [31, 86], [50, 36], [69, 86], [86, 14]]],
  X: [[[26, 14], [74, 86]], [[74, 14], [26, 86]]],
  Y: [[[26, 14], [50, 50], [50, 86]], [[74, 14], [50, 50]]],
  Z: [[[26, 14], [74, 14], [26, 86], [74, 86]]],
};

const TRACE_TOL = 7;       // how close (in 0–100 units) the finger must pass to count
const TRACE_NEED = 0.9;    // fraction of each stroke to cover

/* One tracing board (guide canvas + ink canvas + pointing hand) that can show
   a path made of one or more strokes. Strokes are done one at a time, in order. */
class Tracer {
  constructor(id, onWin) {
    this.stage = $(`#${id}-stage`);
    this.guide = $(`#${id}-guide`);
    this.ink = $(`#${id}-ink`);
    this.mark = $(`#${id}-mark`);   // start dot and arrow, above the ink so they always show
    this.hand = $(`#${id}-hand`);
    this.onWin = onWin;
    this.done = true;
    const ink = this.ink;
    ink.addEventListener('pointerdown', e => {
      if (this.done) return;
      ink.setPointerCapture(e.pointerId);
      this.drawing = true;
      this.kDown = this.k;
      this.last = this.U(e);
      this.hand.classList.add('hide');
      this.line(this.last, this.last);
      this.cover(this.last, this.last);
    });
    ink.addEventListener('pointermove', e => {
      if (!this.drawing || this.done) return;
      const p = this.U(e);
      this.line(this.last, p);
      this.cover(this.last, p);
      this.last = p;
    });
    const end = () => {
      if (!this.drawing) return;
      this.drawing = false;
      // a new stroke began during this touch: show where it starts
      if (!this.done && this.k !== this.kDown) this.placeHand();
    };
    ink.addEventListener('pointerup', end);
    ink.addEventListener('pointercancel', end);
  }
  set(strokes) {
    this.strokes = strokes;
    this.samples = strokes.map(s => resample(s, 1.2));
    this.resize();
  }
  /* (re)size the canvases and start the path again from its first stroke */
  resize() {
    const r = this.stage.getBoundingClientRect();
    const size = Math.min(r.width, r.height) * 0.96, dpr = window.devicePixelRatio || 1;
    this.s = size / 100;
    this.ox = (r.width - size) / 2;
    this.oy = (r.height - size) / 2;
    for (const c of [this.guide, this.ink, this.mark]) {
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      c.style.width = r.width + 'px';
      c.style.height = r.height + 'px';
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.k = 0;
    this.done = false;
    this.drawing = false;
    this.covered = new Uint8Array(this.samples[0].length);
    this.drawGuide();
    this.placeHand();
  }
  placeHand() {
    const [hx, hy] = this.P(this.samples[this.k][0]);
    this.hand.style.left = hx + 'px';
    this.hand.style.top = hy + 'px';
    this.hand.classList.remove('hide');
  }
  P(p) { return [this.ox + p[0] * this.s, this.oy + p[1] * this.s]; }
  U(e) {
    const r = this.ink.getBoundingClientRect();
    return [(e.clientX - r.left - this.ox) / this.s, (e.clientY - r.top - this.oy) / this.s];
  }
  drawGuide() {
    let g = this.guide.getContext('2d');
    const s = this.s, k = this.k;
    const paths = this.strokes.map(st => st.map(p => this.P(p)));
    const trace = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    g.clearRect(0, 0, this.guide.width, this.guide.height);
    g.lineCap = g.lineJoin = 'round';
    // soft white road under every stroke
    g.strokeStyle = '#fff';
    g.lineWidth = 16 * s;
    g.shadowColor = 'rgba(43,53,80,.15)';
    g.shadowBlur = 12;
    paths.forEach(pts => { trace(pts); g.stroke(); });
    g.shadowBlur = 0;
    // dotted centre line: dark for the stroke to do now, faint for the ones after it
    g.setLineDash([2.2 * s, 3.2 * s]);
    g.lineWidth = 1.8 * s;
    paths.forEach((pts, i) => {
      if (i < k) return;
      g.strokeStyle = i === k ? '#8B95A7' : 'rgba(139,149,167,.35)';
      trace(pts);
      g.stroke();
    });
    g.setLineDash([]);
    // green start dot with a direction arrow on the stroke to do now (on the layer above the ink)
    const guideCtx = g;
    g = this.mark.getContext('2d');
    g.clearRect(0, 0, this.mark.width, this.mark.height);
    g.lineCap = g.lineJoin = 'round';
    g.shadowColor = 'rgba(43,53,80,.25)';
    g.shadowBlur = 6;
    const cur = this.samples[k];
    const [sx, sy] = this.P(cur[0]);
    const [ax, ay] = this.P(cur[Math.min(8, cur.length - 1)]);
    const ang = Math.atan2(ay - sy, ax - sx);
    g.fillStyle = '#5CCB7A';
    g.beginPath(); g.arc(sx, sy, 5.5 * s, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.save();
    g.translate(sx, sy); g.rotate(ang);
    // an arrow "→" (shaft + head) reads clearly at any angle
    g.strokeStyle = '#fff';
    g.lineWidth = 1.3 * s;
    g.beginPath();
    g.moveTo(-2.8 * s, 0); g.lineTo(2.8 * s, 0);
    g.moveTo(0.6 * s, -2.2 * s); g.lineTo(2.8 * s, 0); g.lineTo(0.6 * s, 2.2 * s);
    g.stroke();
    g.restore();
    g = guideCtx;
    // star at the end (one open stroke only: on letters it would be clutter)
    const [ex, ey] = paths[k][paths[k].length - 1];
    if (this.strokes.length === 1 && Math.hypot(ex - sx, ey - sy) > 2 * s) {
      g.font = `${10 * s}px serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('⭐', ex, ey);
    }
  }
  line(a, b) {
    const c = this.ink.getContext('2d');
    this.hue = ((this.hue || 0) + 5) % 360;
    c.strokeStyle = `hsl(${this.hue} 85% 55%)`;
    c.lineWidth = 7 * this.s;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(...this.P(a));
    c.lineTo(...this.P(b));
    c.stroke();
  }
  cover(a, b) {
    const pts = this.samples[this.k];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= steps; i++) {
      const q = [a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps];
      pts.forEach((p, j) => {
        if (!this.covered[j] && Math.hypot(p[0] - q[0], p[1] - q[1]) < TRACE_TOL) this.covered[j] = 1;
      });
    }
    let got = 0;
    for (const v of this.covered) got += v;
    if (this.done || got / pts.length < TRACE_NEED) return;
    if (this.k < this.strokes.length - 1) {
      // this stroke is done: on to the next one
      this.k++;
      this.covered = new Uint8Array(this.samples[this.k].length);
      Sfx.pop();
      popo('happy', 900);
      this.drawGuide();
      if (!this.drawing) this.placeHand();
    } else {
      this.done = true;
      this.drawing = false;
      this.hand.classList.add('hide');
      this.mark.getContext('2d').clearRect(0, 0, this.mark.width, this.mark.height);
      Sfx.good();
      popo('cheer', 1500);
      setTimeout(() => this.onWin(), 700);
    }
  }
}

/* ================================================================== DRAW LINES */
Screens.trace = {
  lv: 0,
  enter() { this.load(this.lv); },
  load(lv) {
    const n = Grade.g.trace;
    this.lv = (lv + n) % n;
    const L = TRACE_LEVELS[this.lv];
    roll($('#trace-title'), L.name);
    progressDots($('#trace-progress'), n, this.lv);
    this.board.set([L.pts]);
    Voice.say(L.say);
    popo('talk', 2000);
  },
};
Screens.trace.board = new Tracer('trace', () => celebrate(() => Screens.trace.load(Screens.trace.lv + 1)));
$('#trace-reset').addEventListener('click', () => { Sfx.pop(); Screens.trace.board.resize(); });
$('#trace-prev').addEventListener('click', () => { Sfx.pop(); Screens.trace.load(Screens.trace.lv - 1); });
$('#trace-next').addEventListener('click', () => { Sfx.pop(); Screens.trace.load(Screens.trace.lv + 1); });

/* ================================================================== WRITE LETTERS A–Z */
const Done = {
  key: 'popo.letters',
  get() {
    try { return localStorage.getItem(this.key) || ''; } catch (e) { return this.mem || ''; }
  },
  add(L) {
    const s = this.get();
    if (s.includes(L)) return;
    this.mem = s + L;
    try { localStorage.setItem(this.key, this.mem); } catch (e) { /* storage blocked: keep in memory */ }
  },
};

Screens.letters = {
  i: 0,
  want: null,   // set by the ABC card's pencil button to open one letter straight away
  enter() {
    if (this.want !== null) { const i = this.want; this.want = null; this.load(i); } else this.grid();
  },
  grid() {
    this.board.done = true;
    $('#letters').classList.remove('tracing', 'floaty');
    roll($('#letters-title'), 'Write ABC');
    const g = $('#letters-grid');
    const done = Done.get();
    g.innerHTML = '';
    LETTERS.forEach(([L], i) => {
      const b = document.createElement('button');
      b.className = 'abc-key' + (done.includes(L) ? ' got' : '');
      b.textContent = L;
      b.style.background = COLORS[i % COLORS.length];
      b.onclick = () => { Sfx.pop(); this.load(i); };
      g.appendChild(b);
    });
    popo('wave', 1500);
    Voice.say('Pick a letter to write!');
  },
  load(i) {
    this.i = (i + LETTERS.length) % LETTERS.length;
    const [L, word, emo] = LETTERS[this.i];
    $('#letters').classList.add('tracing', 'floaty');
    roll($('#letters-title'), L, { tail: ` <span class="emo">${emo}</span>` });
    this.board.set(LETTER_STROKES[L]);
    Voice.say(`Let's write ${L}. ${L} for ${word}.`);
    popo('talk', 2000);
  },
  win() {
    const [L, word] = LETTERS[this.i];
    Done.add(L);
    celebrate(() => this.load(this.i + 1), `${L} for ${word}!`);
  },
};
Screens.letters.board = new Tracer('letters', () => Screens.letters.win());
$('#letters-reset').addEventListener('click', () => { Sfx.pop(); Screens.letters.board.resize(); });
$('#letters-prev').addEventListener('click', () => { Sfx.pop(); Screens.letters.load(Screens.letters.i - 1); });
$('#letters-next').addEventListener('click', () => { Sfx.pop(); Screens.letters.load(Screens.letters.i + 1); });
$('#letters-all').addEventListener('click', () => { Sfx.pop(); Screens.letters.grid(); });

/* ================================================================== JOIN THE DOTS */
function starPts(cx, cy, R, r) {
  const out = [];
  for (let k = 0; k < 10; k++) {
    const a = (-90 + k * 36) * Math.PI / 180, rad = k % 2 ? r : R;
    out.push([+(cx + rad * Math.cos(a)).toFixed(1), +(cy + rad * Math.sin(a)).toFixed(1)]);
  }
  return out;
}
const DOT_LEVELS = [
  { name: 'triangle', emoji: '🔺', color: '#FF9F43', pts: [[50, 15], [86, 80], [14, 80]] },
  { name: 'square', emoji: '🟦', color: '#43A8F2', pts: [[22, 22], [78, 22], [78, 78], [22, 78]] },
  { name: 'kite', emoji: '🪁', color: '#FF6FB5', pts: [[50, 10], [80, 45], [50, 90], [20, 45]] },
  { name: 'house', emoji: '🏠', color: '#FF7A59', pts: [[50, 12], [86, 45], [86, 88], [14, 88], [14, 45]] },
  { name: 'fish', emoji: '🐟', color: '#4FC3F7', pts: [[8, 50], [28, 28], [56, 26], [74, 42], [92, 26], [92, 74], [74, 58], [56, 74], [28, 72]] },
  { name: 'heart', emoji: '❤️', color: '#FF5D73', pts: [[50, 86], [16, 54], [10, 32], [22, 16], [40, 16], [50, 30], [60, 16], [78, 16], [90, 32], [84, 54]] },
  { name: 'star', emoji: '⭐', color: '#FFC93C', pts: starPts(50, 53, 42, 18) },
];
const NUM_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

Screens.dots = {
  lv: 0,
  svg: $('#dots-svg'),
  enter() { this.load(this.lv); },
  load(lv) {
    const n = Grade.g.dots;
    this.lv = (lv + n) % n;
    const L = DOT_LEVELS[this.lv];
    this.next = 0;
    this.done = false;
    this.svg.classList.remove('complete');
    const poly = L.pts.map(p => p.join(',')).join(' ');
    this.svg.innerHTML = `
      <polygon class="fillshape" points="${poly}" fill="${L.color}"/>
      <polyline class="joined" points=""/>
      <line class="rubber" x1="0" y1="0" x2="0" y2="0" visibility="hidden"/>
      ${L.pts.map((p, i) => `<g class="dot" transform="translate(${p[0]} ${p[1]})"><g><circle r="5.6"/><text y="2.1">${i + 1}</text></g></g>`).join('')}
      <text class="reveal" x="50" y="54">${L.emoji}</text>`;
    progressDots($('#dots-progress'), n, this.lv);
    this.mark();
    Voice.say('Join the dots. Start at number one!');
    popo('talk', 1800);
  },
  mark() {
    $$('.dot', this.svg).forEach((d, i) => {
      d.classList.toggle('next', i === this.next);
      d.classList.toggle('done', i < this.next);
    });
  },
  toSvg(e) {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const q = pt.matrixTransform(this.svg.getScreenCTM().inverse());
    return [q.x, q.y];
  },
  hit(p) {
    let best = -1, bd = 8;
    DOT_LEVELS[this.lv].pts.forEach((d, i) => {
      const dd = Math.hypot(d[0] - p[0], d[1] - p[1]);
      if (dd < bd) { bd = dd; best = i; }
    });
    return best;
  },
  touch(p, isTap) {
    if (this.done) return;
    const i = this.hit(p);
    if (i === this.next) this.connect();
    else if (isTap && i > this.next) {
      const d = $$('.dot', this.svg)[i];
      d.classList.remove('shake');
      void d.getBBox();
      d.classList.add('shake');
      Sfx.oops();
      Voice.say(`Find number ${NUM_WORDS[this.next]}!`);
    }
    this.rubber(p);
  },
  connect() {
    const L = DOT_LEVELS[this.lv];
    Sfx.pop();
    Voice.say(NUM_WORDS[this.next], { rate: 1 });
    this.next++;
    $('.joined', this.svg).setAttribute('points', L.pts.slice(0, this.next).map(p => p.join(',')).join(' '));
    this.mark();
    if (this.next === L.pts.length) this.finish();
  },
  rubber(p) {
    const r = $('.rubber', this.svg);
    if (!this.dragging || this.next === 0 || this.done || !p) { r.setAttribute('visibility', 'hidden'); return; }
    const a = DOT_LEVELS[this.lv].pts[this.next - 1];
    r.setAttribute('x1', a[0]); r.setAttribute('y1', a[1]);
    r.setAttribute('x2', p[0]); r.setAttribute('y2', p[1]);
    r.setAttribute('visibility', 'visible');
  },
  finish() {
    const L = DOT_LEVELS[this.lv];
    this.done = true;
    this.dragging = false;
    this.rubber(null);
    $('.joined', this.svg).setAttribute('points', [...L.pts, L.pts[0]].map(p => p.join(',')).join(' '));
    this.svg.classList.add('complete');
    setTimeout(() => { Voice.say(`Wow! ${art(L.name)} ${L.name}!`); popo('cheer', 1800); }, 500);
    setTimeout(() => celebrate(() => this.load(this.lv + 1)), 2400);
  },
};
(() => {
  const D = Screens.dots, svg = D.svg;
  svg.addEventListener('pointerdown', e => {
    svg.setPointerCapture(e.pointerId);
    D.dragging = true;
    D.touch(D.toSvg(e), true);
  });
  svg.addEventListener('pointermove', e => { if (D.dragging) D.touch(D.toSvg(e), false); });
  const end = () => { D.dragging = false; D.rubber(null); };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  $('#dots-reset').addEventListener('click', () => { Sfx.pop(); D.load(D.lv); });
  $('#dots-prev').addEventListener('click', () => { Sfx.pop(); D.load(D.lv - 1); });
  $('#dots-next').addEventListener('click', () => { Sfx.pop(); D.load(D.lv + 1); });
})();

/* ================================================================== FIND THE ANIMAL */
const ANIMALS = [
  ['cow', '🐄'], ['dog', '🐕'], ['cat', '🐈'], ['elephant', '🐘'], ['lion', '🦁'], ['tiger', '🐅'],
  ['monkey', '🐒'], ['horse', '🐎'], ['duck', '🦆'], ['hen', '🐔'], ['fish', '🐟'], ['rabbit', '🐇'],
  ['frog', '🐸'], ['parrot', '🦜'], ['camel', '🐫'], ['peacock', '🦚'], ['goat', '🐐'], ['sheep', '🐑'],
  ['bear', '🐻'], ['giraffe', '🦒'], ['zebra', '🦓'], ['butterfly', '🦋'], ['owl', '🦉'], ['pig', '🐖'],
];
const ANIMAL_ROUNDS = 5;

Screens.animals = {
  enter() {
    this.round = 0;
    this.used = [];
    this.nextRound();
  },
  nextRound() {
    const n = Grade.g.pick[this.round < 2 ? 0 : 1];
    const pool = ANIMALS.filter(a => !this.used.includes(a));
    const target = rand(pool);
    this.used.push(target);
    const choices = shuffle([target, ...shuffle(ANIMALS.filter(a => a !== target)).slice(0, n - 1)]);
    this.target = target;
    this.locked = false;
    $('#animal-q').textContent = `Find the ${target[0]}`;
    $('#animal-progress').innerHTML = Array.from({ length: ANIMAL_ROUNDS },
      (_, i) => `<span class="${i < this.round ? 'on' : ''}">⭐</span>`).join('');
    const st = $('#animal-stage');
    st.style.setProperty('--cols', n === 4 ? 4 : 3);
    st.innerHTML = '';
    choices.forEach((a, i) => {
      const b = document.createElement('button');
      b.className = 'animal-card';
      b.innerHTML = `<span>${a[1]}</span>`;
      b.setAttribute('aria-label', a[0]);
      b.style.animationDelay = i * 0.08 + 's';
      b.onclick = () => this.pick(b, a);
      st.appendChild(b);
    });
    this.ask();
  },
  ask() {
    Voice.say(`Find the ${this.target[0]}!`);
    popo('think', 1800);
  },
  pick(card, a) {
    if (this.locked) return;
    if (a === this.target) {
      this.locked = true;
      card.classList.add('right');
      Sfx.good();
      Voice.say(`Yes! ${art(a[0])} ${a[0]}!`);
      popo('happy', 1500);
      this.round++;
      const stars = $$('#animal-progress span');
      if (stars[this.round - 1]) stars[this.round - 1].classList.add('on');
      setTimeout(() => {
        if (this.round >= ANIMAL_ROUNDS) celebrate(() => this.enter());
        else this.nextRound();
      }, 1700);
    } else {
      card.classList.remove('wrong');
      void card.offsetWidth;
      card.classList.add('wrong');
      Sfx.oops();
      popo('oops', 1500);
      Voice.say(`That is ${art(a[0])} ${a[0]}. Find the ${this.target[0]}!`);
    }
  },
};
$('#animal-say').addEventListener('click', () => { Sfx.pop(); Screens.animals.ask(); });

/* ================================================================== WORDS
   A picture and its word with one letter missing: UKG misses the first letter, 1st Std the middle one. */
const WORDS = [['cat', '🐈'], ['dog', '🐕'], ['sun', '☀️'], ['hat', '🎩'], ['pig', '🐖'], ['bus', '🚌'], ['hen', '🐔'],
  ['fox', '🦊'], ['box', '📦'], ['bed', '🛏️'], ['pen', '🖊️'], ['map', '🗺️'], ['van', '🚐'], ['rat', '🐀'], ['ant', '🐜'],
  ['egg', '🥚'], ['jam', '🍯'], ['web', '🕸️'], ['cup', '🥤'], ['bat', '🦇'], ['leg', '🦵'], ['net', '🥅'], ['mug', '☕'], ['owl', '🦉']];
const WORD_ROUNDS = 5;
Screens.words = {
  enter() { this.round = 0; this.used = []; this.next(); },
  next() {
    const w = rand(WORDS.filter(x => !this.used.includes(x)));
    this.used.push(w);
    this.w = w;
    this.at = Grade.g.blank === 'middle' ? 1 : 0;
    this.locked = false;
    const right = w[0][this.at];
    const pool = this.at === 1 ? 'aeiou' : 'bcdfghjlmnprstvw';
    const wrong = shuffle(pool.split('').filter(ch => ch !== right)).slice(0, 2);
    roll($('#words-title'), this.at === 1 ? 'Middle sound' : 'First sound');
    $('#words-progress').innerHTML = Array.from({ length: WORD_ROUNDS },
      (_, i) => `<span class="${i < this.round ? 'on' : ''}">⭐</span>`).join('');
    $('#word-pic').textContent = w[1];
    $('#word-text').innerHTML = w[0].split('').map((ch, i) => i === this.at ? '<i>&nbsp;</i>' : `<span>${ch}</span>`).join('');
    const box = $('#word-choices');
    box.innerHTML = '';
    shuffle([right, ...wrong]).forEach((ch, i) => {
      const b = document.createElement('button');
      b.textContent = ch;
      b.style.animationDelay = 0.1 + i * 0.08 + 's';
      b.setAttribute('aria-label', ch);
      b.onclick = () => this.pick(b, ch);
      box.appendChild(b);
    });
    $('.word-card').style.animation = 'none'; void $('.word-card').offsetWidth; $('.word-card').style.animation = '';
    this.ask();
  },
  ask() {
    Voice.say(`${this.w[0]}. Which letter is missing?`);
    popo('think', 1800);
  },
  pick(b, ch) {
    if (this.locked) return;
    const right = this.w[0][this.at];
    if (ch === right) {
      this.locked = true;
      b.classList.add('right');
      const gap = $('#word-text i');
      gap.textContent = ch;
      gap.classList.add('fill');
      Sfx.good();
      popo('happy', 1500);
      Voice.say(`Yes! ${this.w[0].split('').join(', ')}. ${this.w[0]}!`);
      this.round++;
      setTimeout(() => {
        if (this.round >= WORD_ROUNDS) celebrate(() => this.enter());
        else this.next();
      }, 2300);
    } else {
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      Sfx.oops();
      popo('oops', 1500);
      Voice.say(`Not ${ch}. Listen: ${this.w[0]}.`);
    }
  },
};
$('#words-say').addEventListener('click', () => { Sfx.pop(); Screens.words.ask(); });

/* ================================================================== start */
let resizeTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    for (const id of ['trace', 'letters']) {
      const b = Screens[id].board;
      if ($('#' + id).classList.contains('active') && !b.done) b.resize();
    }
  }, 150);
});
Grade.apply();
if (!Grade.id) Opening.onend = () => Grade.ask();
if (!location.hash && !Film.seen()) Film.open(false, () => Opening.start());
else Opening.start();
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
