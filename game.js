(() => {
'use strict';
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

/* ---------- 規則與 AI（Minimax：電腦 O 後手，不會輸） ---------- */
function winner(b) {
  for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { p: b[l[0]], line: l };
  return null;
}
function minimax(b, turn, ai, depth) {
  const w = winner(b);
  if (w) return w.p === ai ? 10 - depth : depth - 10;
  if (b.every(Boolean)) return 0;
  const other = ai === 'O' ? 'X' : 'O';
  let best = turn === ai ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = turn;
    const s = minimax(b, turn === 'X' ? 'O' : 'X', ai, depth + 1);
    b[i] = null;
    best = turn === ai ? Math.max(best, s) : Math.min(best, s);
  }
  return best;
}
function aiMove(b, ai = 'O') {
  let best = -Infinity, moves = [];
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = ai;
    const s = minimax(b, ai === 'O' ? 'X' : 'O', ai, 1);
    b[i] = null;
    if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i);
  }
  return moves[Math.floor(Math.random() * moves.length)];
}
if (typeof module !== 'undefined') module.exports = { winner, aiMove, LINES };
if (typeof document === 'undefined') return;

/* ---------- 畫面 ---------- */
const $ = s => document.querySelector(s);
const boardEl = $('#board'), statusEl = $('#status'), banner = $('#banner'), beamLine = $('#beamLine');
const state = { mode: 'ai', b: Array(9).fill(null), turn: 'X', over: false, busy: false,
  score: { X: 0, O: 0, D: 0 }, sound: true };
let cells = [];

for (let i = 0; i < 9; i++) {
  const c = document.createElement('button');
  c.className = 'cell';
  c.setAttribute('aria-label', '第 ' + (i + 1) + ' 格');
  c.innerHTML = '<span class="ghost"></span>';
  c.addEventListener('click', () => human(i));
  boardEl.appendChild(c);
  cells.push(c);
}

/* 音效（WebAudio 合成） */
let ac, sfxBus, musicBus;
function getAC() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(comp);
    musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(comp);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(f, d, type = 'sine', v = .08, when = 0, slide = 0) {
  if (!state.sound) return;
  try {
    const c = getAC();
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(sfxBus); o.start(t); o.stop(t + d);
  } catch (e) {}
}

/* ---------- 科幻背景音樂：程式合成（Am–F–C–G，110 BPM） ---------- */
const music = (() => {
  const BPM = 110, STEP = 60 / BPM / 4;            // 16 分音符長度
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [                                       // 每小節：根音、和弦音（MIDI）
    { r: 33, n: [57, 60, 64, 67] },                  // Am7
    { r: 29, n: [53, 57, 60, 64] },                  // Fmaj7
    { r: 36, n: [55, 60, 64, 67] },                  // C
    { r: 31, n: [55, 59, 62, 66] }                   // G
  ];
  const ARP = [0, 2, 1, 3, 2, 3, 1, 2, 0, 3, 2, 1, 3, 2, 1, 0];
  let timer = 0, next = 0, step = 0, on = false, delay, noiseBuf;

  function init() {
    const c = getAC();
    if (delay) return;
    delay = c.createDelay(1); delay.delayTime.value = STEP * 3;
    const fb = c.createGain(); fb.gain.value = .38;
    const wet = c.createGain(); wet.gain.value = .45;
    delay.connect(fb).connect(delay); delay.connect(wet).connect(musicBus);
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function osc(type, f, t, dur, vol, o = {}) {
    const c = ac, x = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
    x.type = type; x.frequency.setValueAtTime(f, t); if (o.det) x.detune.value = o.det;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.f0 || 1200, t);
    if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const a = o.att || .005;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - (o.rel || .05)));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    x.connect(fl).connect(g); g.connect(musicBus); if (o.echo) g.connect(delay);
    x.start(t); x.stop(t + dur + .05);
  }
  function kick(t) {
    const x = ac.createOscillator(), g = ac.createGain();
    x.frequency.setValueAtTime(150, t); x.frequency.exponentialRampToValueAtTime(42, t + .16);
    g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.0001, t + .28);
    x.connect(g).connect(musicBus); x.start(t); x.stop(t + .3);
  }
  function hat(t, v) {
    const n = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    n.connect(f).connect(g).connect(musicBus); n.start(t, Math.random() * .5); n.stop(t + .06);
  }
  function schedule() {
    while (next < ac.currentTime + .25) {
      const s = step % 64, bar = Math.floor(s / 16), k = s % 16, ch = CH[bar];
      if (k === 0) {                                  // 氛圍和絃（慢起音）
        const len = STEP * 16;
        ch.n.forEach((m, i) => {
          osc('sawtooth', hz(m), next, len + .4, .028, { det: -9, att: 1.2, rel: 1.2, f0: 500, f1: 1400 });
          osc('sawtooth', hz(m), next, len + .4, .028, { det: 9, att: 1.2, rel: 1.2, f0: 500, f1: 1400 });
        });
        osc('sine', hz(ch.r - 12), next, len, .22, { att: .05, rel: .3 });
      }
      if (k % 4 === 0) kick(next);
      if (k % 4 === 2) hat(next, .05); else if (k % 2 === 1) hat(next, .018);
      if (k % 2 === 0 && !(k % 4 === 0 && k !== 0 && bar % 2)) {   // 低音脈衝
        osc('sawtooth', hz(ch.r), next, STEP * 1.6, .13, { f0: 260, f1: 90, rel: .04 });
      }
      if (s >= 16 || true) {                          // 琶音 + 回音
        const m = ch.n[ARP[k] % 4] + 12 + (k === 15 ? 12 : 0);
        osc('square', hz(m), next, STEP * .9, .035, { f0: 2400 + 1600 * Math.sin(s / 64 * 6.283), f1: 700, rel: .03, echo: true });
      }
      next += STEP; step++;
    }
  }
  return {
    get on() { return on; },
    start() {
      if (on) return; init(); on = true;
      next = ac.currentTime + .08;
      musicBus.gain.cancelScheduledValues(ac.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ac.currentTime);
      musicBus.gain.linearRampToValueAtTime(.55, ac.currentTime + 1.5);
      timer = setInterval(schedule, 60);
    },
    stop() {
      if (!on) return; on = false; clearInterval(timer);
      musicBus.gain.cancelScheduledValues(ac.currentTime);
      musicBus.gain.setValueAtTime(musicBus.gain.value, ac.currentTime);
      musicBus.gain.linearRampToValueAtTime(0, ac.currentTime + .3);
    },
    duck(t) {                                         // 勝負時短暫壓低音樂
      if (!on) return;
      const g = musicBus.gain, n = ac.currentTime;
      g.cancelScheduledValues(n); g.setValueAtTime(g.value, n);
      g.linearRampToValueAtTime(.2, n + .2); g.linearRampToValueAtTime(.55, n + t);
    }
  };
})();
const sfx = {
  drop: () => { tone(900, .5, 'sawtooth', .04, 0, 120); tone(90, .18, 'sine', .25, .5, 40); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'triangle', .1, i * .12)),
  lose: () => { tone(300, .8, 'sawtooth', .1, 0, 60); tone(150, .8, 'square', .06, .1, 40); },
  draw: () => { tone(440, .2, 'square', .06); tone(440, .3, 'square', .06, .25); },
  click: () => tone(660, .08, 'square', .04)
};

function piece(p) {
  const NS = 'http://www.w3.org/2000/svg';
  const wrap = document.createElement('div');
  wrap.className = 'piece drop ' + p.toLowerCase();
  const shape = p === 'X'
    ? '<path class="stroke" d="M22 22L78 78M78 22L22 78"/>'
    : '<circle class="stroke" cx="50" cy="50" r="28"/>';
  const L = 7;                                         // 疊 7 層做出立體厚度
  for (let i = 0; i < L; i++) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.innerHTML = shape;
    svg.style.transform = 'translateZ(' + (i * 3.5) + 'px)';
    if (i === L - 1) svg.setAttribute('class', 'top');
    else svg.style.filter = 'brightness(' + (0.35 + 0.4 * i / L) + ')';
    wrap.appendChild(svg);
  }
  return wrap;
}

function setStatus(t, cls = '') { statusEl.textContent = t; statusEl.className = 'status ' + cls; }
function names() {
  return state.mode === 'ai' ? { X: '你', O: '電腦' } : { X: '玩家 1', O: '玩家 2' };
}
function refreshHud() {
  const n = names();
  $('#nameX').textContent = n.X === '你' ? '玩家' : n.X;
  $('#nameO').textContent = n.O;
  $('#sX').textContent = state.score.X; $('#sO').textContent = state.score.O; $('#sD').textContent = state.score.D;
  document.querySelector('.sc.x').classList.toggle('active', !state.over && state.turn === 'X');
  document.querySelector('.sc.o').classList.toggle('active', !state.over && state.turn === 'O');
}
function turnText() {
  const n = names();
  return state.mode === 'ai'
    ? (state.turn === 'X' ? '輪到你了 · X' : '電腦運算中… · O')
    : '輪到 ' + n[state.turn] + ' · ' + state.turn;
}

function place(i, p) {
  state.b[i] = p;
  const c = cells[i];
  c.classList.add('taken');
  const sh = document.createElement('span'); sh.className = 'piece-shadow'; c.appendChild(sh);
  c.appendChild(piece(p));
  const r = document.createElement('span');
  r.className = 'ripple ' + p.toLowerCase();
  c.appendChild(r);
  sfx.drop();
  burstAt(c, p, 480);
}

function human(i) {
  if (state.over || state.busy || state.b[i]) return;
  if (state.mode === 'ai' && state.turn !== 'X') return;
  step(i);
}

function step(i) {
  const p = state.turn;
  place(i, p);
  const w = winner(state.b);
  if (w) return finish(w);
  if (state.b.every(Boolean)) return finish(null);
  state.turn = p === 'X' ? 'O' : 'X';
  refreshHud(); setStatus(turnText());
  if (state.mode === 'ai' && state.turn === 'O') {
    state.busy = true;
    setTimeout(() => {
      if (state.over) return;
      const m = aiMove(state.b.slice(), 'O');
      state.busy = false;
      step(m);
    }, 900);
  }
}

function finish(w) {
  state.over = true; state.busy = true;
  refreshHud();
  const n = names();
  let kind, title, sub = '';
  if (w) {
    state.score[w.p]++;
    kind = state.mode === 'ai' ? (w.p === 'X' ? 'win' : 'lose') : 'win';
    title = state.mode === 'ai' ? (w.p === 'X' ? 'VICTORY' : 'DEFEAT') : n[w.p] + ' 獲勝';
    sub = state.mode === 'ai' ? (w.p === 'X' ? '你贏了！' : '電腦獲勝') : 'VICTORY';
    drawBeam(w.line);
    cells.forEach((c, i) => c.classList.add(w.line.includes(i) ? 'win' : 'dim'));
    setTimeout(() => { music.duck(3.5); kind === 'win' ? sfx.win() : sfx.lose(); }, 700);
    if (kind === 'win') setTimeout(confetti, 700);
    else setTimeout(() => { boardEl.classList.add('glitch'); }, 700);
    setStatus(state.mode === 'ai' ? (w.p === 'X' ? '你贏了！' : '電腦獲勝') : n[w.p] + ' 獲勝！', kind);
  } else {
    state.score.D++;
    kind = 'draw'; title = 'DRAW'; sub = '勢均力敵 · 平手';
    cells.forEach(c => c.classList.add('dim'));
    setTimeout(() => { boardEl.classList.add('shake'); music.duck(2.5); sfx.draw(); }, 500);
    setStatus('平手！', 'draw');
  }
  banner.className = 'banner ' + kind;
  banner.innerHTML = title + '<small>' + sub + '</small>';
  void banner.offsetWidth;
  banner.classList.add('show');
  const el = document.querySelector(kind === 'draw' ? '.sc.d' : (w.p === 'X' ? '.sc.x' : '.sc.o'));
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  refreshHud();
  setTimeout(() => { state.busy = false; }, 900);
}

function drawBeam(line) {
  const pt = i => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
  const [x1, y1] = pt(line[0]), [x2, y2] = pt(line[2]);
  const dx = x2 - x1, dy = y2 - y1, k = 0.25;
  beamLine.setAttribute('x1', x1 - dx * k); beamLine.setAttribute('y1', y1 - dy * k);
  beamLine.setAttribute('x2', x2 + dx * k); beamLine.setAttribute('y2', y2 + dy * k);
  beamLine.style.setProperty('--len', Math.hypot(dx, dy) * 1.5 + 5);
  beamLine.classList.remove('go'); void beamLine.getBoundingClientRect(); beamLine.classList.add('go');
}

function reset(keepScore = true) {
  state.b = Array(9).fill(null); state.turn = 'X'; state.over = false; state.busy = false;
  if (!keepScore) state.score = { X: 0, O: 0, D: 0 };
  cells.forEach(c => { c.className = 'cell'; c.querySelectorAll('.piece,.ripple,.piece-shadow').forEach(e => e.remove()); });
  boardEl.classList.remove('shake', 'glitch');
  beamLine.classList.remove('go');
  banner.className = 'banner';
  refreshHud(); setStatus(turnText());
}

/* ---------- 粒子特效 ---------- */
const cv = $('#fx'), ctx = cv.getContext('2d');
let parts = [], raf = 0;
function resize() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
addEventListener('resize', resize); resize();
const COL = { X: '0,229,255', O: '255,43,214' };
function burstAt(el, p, delay) {
  setTimeout(() => {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * 6.283, s = 1 + Math.random() * 4;
      parts.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 1, d: .03, c: COL[p], sz: 2 + Math.random() * 2, g: 0 });
    }
    loop();
  }, delay + 120);
}
function confetti() {
  const cols = ['0,229,255', '255,43,214', '57,255,136', '255,216,74'];
  for (let i = 0; i < 160; i++) {
    parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * 2,
      vy: 2 + Math.random() * 4, life: 1, d: .004, c: cols[i % 4], sz: 3 + Math.random() * 4, g: .03 });
  }
  loop();
}
function loop() {
  if (raf) return;
  const f = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const k = devicePixelRatio;
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life -= p.d;
      ctx.fillStyle = 'rgba(' + p.c + ',' + Math.max(p.life, 0) + ')';
      ctx.shadowColor = 'rgb(' + p.c + ')'; ctx.shadowBlur = 8 * k;
      ctx.fillRect(p.x * k, p.y * k, p.sz * k, p.sz * k);
    }
    if (parts.length) raf = requestAnimationFrame(f);
    else { raf = 0; ctx.clearRect(0, 0, cv.width, cv.height); }
  };
  raf = requestAnimationFrame(f);
}

/* ---------- 控制 ---------- */
document.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.mode').forEach(x => x.classList.toggle('active', x === b));
  state.mode = b.dataset.mode; state.score = { X: 0, O: 0, D: 0 };
  sfx.click(); reset();
}));
$('#again').addEventListener('click', () => { sfx.click(); reset(); });
$('#reset').addEventListener('click', () => { sfx.click(); reset(false); });
$('#sound').addEventListener('click', e => {
  state.sound = !state.sound;
  e.target.textContent = state.sound ? '🔊 音效：開' : '🔇 音效：關';
  e.target.setAttribute('aria-pressed', state.sound);
});
function setMusic(v) {
  const btn = $('#music');
  if (v) { getAC(); music.start(); } else if (ac) music.stop();
  state.musicWanted = v;
  btn.textContent = v ? '🎵 音樂：開' : '🔇 音樂：關';
  btn.setAttribute('aria-pressed', v);
}
$('#music').addEventListener('click', () => { setMusic(!music.on); });
// 瀏覽器要求使用者操作後才能出聲：第一次點擊／按鍵時自動開始播放
function unlock(e) {
  if ((e.target.closest && e.target.closest('#music')) || e.key === 'm' || e.key === 'M') return;
  removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock);
  if (state.musicWanted !== false && !music.on) setMusic(true);
}
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  document.hidden ? ac.suspend() : ac.resume();
});

/* ---------- 3D 棋盤：滑鼠／觸控轉動 ---------- */
const tiltEl = $('#tilt');
const tgt = { rx: 14, ry: 0 }, cur = { rx: 14, ry: 0 };
let lastMove = 0;
function aim(x, y) {
  const nx = x / innerWidth - .5, ny = y / innerHeight - .5;
  tgt.ry = nx * 56; tgt.rx = 14 - ny * 44;
  const r = boardEl.getBoundingClientRect();
  boardEl.style.setProperty('--mx', ((x - r.left) / r.width * 100) + '%');
  boardEl.style.setProperty('--my', ((y - r.top) / r.height * 100) + '%');
  lastMove = performance.now();
}
addEventListener('pointermove', e => aim(e.clientX, e.clientY));
addEventListener('pointerleave', () => { lastMove = 0; });
(function spin(t) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (performance.now() - lastMove > 4000) {          // 沒操作時緩慢自動擺動
      tgt.ry = Math.sin(t / 1800) * 16; tgt.rx = 14 + Math.cos(t / 2300) * 6;
    }
    cur.rx += (tgt.rx - cur.rx) * .08; cur.ry += (tgt.ry - cur.ry) * .08;
    tiltEl.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg');
    tiltEl.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg');
  }
  requestAnimationFrame(spin);
})(0);

addEventListener('keydown', e => {
  if (e.key === 'm' || e.key === 'M') { setMusic(!music.on); return; }
  if (e.key >= '1' && e.key <= '9') human(+e.key - 1);
  else if (e.key === 'r' || e.key === 'R') reset();
});
reset(false);
})();
