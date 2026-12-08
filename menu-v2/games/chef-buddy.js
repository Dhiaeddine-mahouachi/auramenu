/* ============================================================================
   CHEF BUDDY — THE INFINITE CHASE  ·  AuraMenu mini-game
   Self-hosted canvas game. Embed with an <iframe> or open as a page.
   URL params:  ?lang=tr|en   ?r=Restaurant%20Name   ?demo=1 (autoplay bot)
   Events to the host page (window.parent.postMessage):
     {type:'auramenu-game', event:'ready'|'start'|'gameover'|'close'|'error', score, best, dishes}
   ========================================================================= */
'use strict';
const QS = new URLSearchParams(location.search);
const CONFIG = {
  lang: (l => ['tr', 'en', 'ar', 'fr'].includes(l) ? l : 'en')((QS.get('lang') || navigator.language || 'tr').slice(0, 2).toLowerCase()),
  restaurant: QS.get('r') || '',
  demo: QS.get('demo') === '1',
};
document.documentElement.lang = CONFIG.lang;
document.documentElement.dir = CONFIG.lang === 'ar' ? 'rtl' : 'ltr';
const STR = {
  tr: { sub: 'Sonsuz Kovalamaca', tap: 'Oynamak için dokun', how1: 'Dokun: zıpla  ·  2 kez: çift zıpla', how2: 'Aşağı kaydır: kay', best: 'En iyi', caught: 'Yakalandın!',
        twist: 'Sürpriz: köfte de kaçıyormuş…', again: 'Tekrar oyna', menu: 'Menüye dön', score: 'Skor', newBest: 'Yeni rekor!', dishes: 'yemek', m: 'm' },
  en: { sub: 'The Infinite Chase', tap: 'Tap to play', how1: 'Tap: jump  ·  twice: double jump', how2: 'Swipe down: slide', best: 'Best', caught: 'Caught!',
        twist: 'Plot twist: the meatball was running too…', again: 'Play again', menu: 'Back to menu', score: 'Score', newBest: 'New best!', dishes: 'dishes', m: 'm' },
  ar: { sub: 'المطاردة اللانهائية', tap: 'المس للعب', how1: 'المس: اقفز  ·  مرتين: قفزة مزدوجة', how2: 'اسحب للأسفل: انزلق', best: 'الأفضل', caught: 'أمسك بك!',
        twist: 'مفاجأة: كرة اللحم كانت تهرب أيضاً…', again: 'العب مجدداً', menu: 'العودة إلى القائمة', score: 'النقاط', newBest: 'رقم قياسي جديد!', dishes: 'أطباق', m: 'م' },
  fr: { sub: 'La Course Infinie', tap: 'Touchez pour jouer', how1: 'Touchez : sauter  ·  2× : double saut', how2: 'Glissez vers le bas : glisser', best: 'Record', caught: 'Attrapé !',
        twist: 'Coup de théâtre : la boulette fuyait aussi…', again: 'Rejouer', menu: 'Retour au menu', score: 'Score', newBest: 'Nouveau record !', dishes: 'plats', m: 'm' },
}[CONFIG.lang];

const FONT = CONFIG.lang === 'ar' ? '"Baloo Bhaijaan 2","Baloo 2",Tahoma,sans-serif' : '"Baloo 2","Segoe UI",system-ui,sans-serif';
const PAL = { saffron: '#F5BD43', saffronLt: '#FFD969', saffronDk: '#E3A42E', bord: '#6E2037', bordDk: '#521628', cream: '#F8EFE2',
              plum: '#24191E', tomato: '#D43B2E', terra: '#A84A26', cheek: '#F3A196' };
const OUT = PAL.plum;
const TAU = Math.PI * 2;
const VW = 540; let VH = 960, GROUND = 760;

// ---------------------------------------------------------------- canvas / scaling
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let scale = 1, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  VH = clamp(VW * h / w, 860, 1240); GROUND = VH - 200;
  scale = Math.min(w / VW, h / VH);
  const cw = Math.round(VW * scale), ch = Math.round(VH * scale);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  bgCache = {};
}
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- utils
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - (1 - clamp(t)) ** 2;
const rand = (a, b) => a + Math.random() * (b - a);
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : (c.moveTo(x + r, y), c.arcTo(x + w, y, x + w, y + h, r), c.arcTo(x + w, y + h, x, y + h, r), c.arcTo(x, y + h, x, y, r), c.arcTo(x, y, x + w, y, r)); c.closePath(); }
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), rot, 0, TAU); }
function fillS(c, col, a = 1) { c.globalAlpha = a; c.fillStyle = col; c.fill(); c.globalAlpha = 1; }
function strokeS(c, col, w, a = 1) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.globalAlpha = 1; }
function line(c, x0, y0, x1, y1, col, w, a = 1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); strokeS(c, col, w, a); }
function text(c, s, x, y, size, col, align = 'center', weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y);
}
function radial(c, x, y, r, stops) { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }
function linear(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; }

// ============================================================================ CHEF BUDDY RIG (port of chef_buddy.py)
const DOME_BASE = -211, DOME_HW = 262, DOME_H = 268, KNOB_Y = DOME_BASE - DOME_H - 14, TRAY_TOP = -215, TRAY_BOT = -115, TRAY_HW = 348;
function hose(c, x0, y0, x1, y1, bend, w, col = OUT, a = 1) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - dy / L * bend, my + dx / L * bend, x1, y1); strokeS(c, col, w, a);
}
function foot(c, x, y, ang, facing, a = 1) {
  c.save(); c.translate(x, y - 20); c.rotate(ang);
  const toe = 10 * (x > 0 ? 1 : -1) * (1 - Math.abs(facing)) + 14 * facing;
  ell(c, toe, 0, 46, 23); fillS(c, '#2A1A16', a); c.restore();
}
function hand(c, x, y, ang) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(1.3, 1.3);
  ell(c, 0, 0, 17, 15); fillS(c, OUT); ell(c, -9, -14, 7, 9); fillS(c, OUT); ell(c, 9, -15, 6.5, 9); fillS(c, OUT); c.restore();
}
function runFeet(ph, stride = 150, lift = 120) {
  const r = [];
  for (const o of [0, .5]) { const a = TAU * (ph + o); r.push([-stride * Math.cos(a), -Math.max(0, Math.sin(a)) * lift, 0.6 * Math.sin(a)]); }
  return [[-48 + r[0][0], r[0][1], r[0][2]], [48 + r[1][0], r[1][1], r[1][2]]];
}
function domePath(c) {
  c.beginPath(); c.moveTo(-DOME_HW, DOME_BASE);
  c.bezierCurveTo(-DOME_HW, DOME_BASE - DOME_H * .58, -DOME_HW * .56, DOME_BASE - DOME_H, 0, DOME_BASE - DOME_H);
  c.bezierCurveTo(DOME_HW * .56, DOME_BASE - DOME_H, DOME_HW, DOME_BASE - DOME_H * .58, DOME_HW, DOME_BASE); c.closePath();
}
/* b = {x,y,s,sx,sy,rot,facing,eyes,mouth,run(phase|null),legs:'run'|'tuck'|'slide'|'stand',arms:'flail'|'up'|'idle'|'back',lid,steam,t,alpha,blink,look} */
function drawBuddy(c, b) {
  c.save(); c.globalAlpha = b.alpha ?? 1;
  c.translate(b.x, b.y); c.rotate((b.rot || 0) * Math.PI / 180); c.scale(b.s * (b.sx || 1), b.s * (b.sy || 1));
  const f = b.facing || 0, fx = f * 72, t = b.t || 0, bob = b.bob || 0;
  // legs
  let feet;
  if (b.legs === 'run') {
    feet = runFeet(b.run);
    for (let k = 1; k <= 3; k++) {
      const g = runFeet(b.run - k * .07);
      g.forEach(([x, y, a], i) => { const hx = (i ? 1 : -1) * 97 + f * 14; hose(c, hx, -118 + bob, x, y - 20, 10, 15, OUT, .3 - k * .08); foot(c, x, y, a, f, .3 - k * .08); });
    }
  } else if (b.legs === 'tuck') feet = [[-110, -70, -.35], [110, -90, .35]];
  else if (b.legs === 'slide') feet = [[150, 0, 0], [230, -12, 0]];
  else { const w = Math.sin(t * 6) * 0; feet = [[-128 + w, 0, 0], [128, 0, 0]]; }
  feet.forEach(([x, y, a], i) => { const hx = (i ? 1 : -1) * 97 + f * 14; hose(c, hx, -118 + bob, x, y - 20, 18 * (i ? 1 : -1), 15); foot(c, x, y, a, f); });
  c.save(); c.translate(0, bob);
  // arms
  const fl = Math.sin(t * 26);
  let arms;
  if (b.arms === 'flail') arms = [[-50 + 30 * fl, -175 + 20 * fl], [60 - 30 * fl, -170 - 20 * fl]];
  else if (b.arms === 'up') arms = [[-80, -110], [80, -110]];
  else if (b.arms === 'back') arms = [[-150, -40], [-60, -110]];
  else { const w = Math.sin(t * 3) * 10; arms = [[-80, -30 + w], [80, -30 - w]]; }
  arms.forEach(([dx, dy], i) => {
    const side = i ? 1 : -1, sx = side * 250 + f * 10, sy = -236, hx = sx + dx, hy = sy + dy;
    hose(c, sx - side * 18, sy, hx, hy, 26 * (i ? -1 : 1), 14); hand(c, hx, hy, Math.atan2(hy - sy, hx - sx) + Math.PI / 2);
  });
  // lid group
  c.save(); c.translate(0, -(b.lid || 0));
  // steam
  if (b.steam !== 'none') {
    const base = KNOB_Y - 62;
    if (b.steam === 'jet') {
      [-50, 0, 50].forEach((sx, i) => line(c, sx * 1.2, base + 10, sx * 1.9, base - 150 * (.85 + .15 * Math.sin(t * 40 + i)), '#D45F34', 15));
    } else {
      [-46, 0, 46].forEach((sx, i) => {
        c.beginPath(); const ph = t * 2.2 + i * .7;
        for (let k = 0; k <= 12; k++) { const u = k / 12, yy = base - u * 120, xx = sx + 11 * Math.sin(u * 7 - ph * 4) * (.5 + u) * .8; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
        strokeS(c, '#D45F34', 13, .9);
      });
    }
  }
  // knob
  c.fillStyle = PAL.bordDk; c.fillRect(-20, KNOB_Y + 10, 40, DOME_BASE - DOME_H + 8 - KNOB_Y - 10);
  ell(c, 0, KNOB_Y, 50, 38); c.fillStyle = radial(c, -14, KNOB_Y - 14, 60, [[0, '#9A3550'], [.55, PAL.bord], [1, PAL.bordDk]]); c.fill(); strokeS(c, OUT, 9);
  // dome
  domePath(c);
  c.fillStyle = radial(c, -90 + fx * .3, DOME_BASE - DOME_H + 70, 420, [[0, '#FFE27A'], [.35, '#FCCB4C'], [.7, PAL.saffron], [1, PAL.saffronDk]]); c.fill();
  c.save(); domePath(c); c.clip();
  ell(c, 60, DOME_BASE + 10, 360, 90); fillS(c, '#D9962A', .35);
  [-1, 1].forEach(s => { const cx = fx + s * 132 * (1 - .1 * f * s); ell(c, cx, -282, 27, 20); fillS(c, PAL.cheek, .85); });
  drawEyes(c, b, fx); drawMouth(c, b, fx);
  c.beginPath(); c.moveTo(-205, -270); c.bezierCurveTo(-205, -360, -150, -430, -60, -448); strokeS(c, '#fff', 17, .82);
  ell(c, -30, -452, 8, 8); fillS(c, '#fff', .8);
  c.restore();
  domePath(c); strokeS(c, OUT, 9);
  c.restore();
  // tray
  rr(c, -TRAY_HW, TRAY_TOP, TRAY_HW * 2, TRAY_BOT - TRAY_TOP, 50);
  c.fillStyle = linear(c, 0, TRAY_TOP, 0, TRAY_BOT, [[0, '#86304A'], [.45, PAL.bord], [1, '#5A1729']]); c.fill(); strokeS(c, OUT, 9);
  line(c, -TRAY_HW + 46, TRAY_TOP + 16, TRAY_HW - 70, TRAY_TOP + 16, '#B0546C', 7, .6);
  c.restore();
  c.restore();
}
function drawEyes(c, b, fx) {
  const e = b.eyes || 'happy', look = b.look || [0, 0];
  [-1, 1].forEach(s => {
    c.save(); c.translate(fx + s * 82 * (1 - .12 * (b.facing || 0) * s), -328);
    if (e === 'happy' || (b.blink && e !== 'shut')) {
      c.beginPath(); if (e === 'happy') { c.moveTo(-27, 9); c.quadraticCurveTo(0, -30, 27, 9); } else { c.moveTo(-22, 4); c.lineTo(22, 4); }
      strokeS(c, OUT, 11);
    } else if (e === 'shut') {
      c.beginPath(); c.moveTo(-18 * s, -16); c.lineTo(16 * s, 0); c.lineTo(-18 * s, 16); strokeS(c, OUT, 10);
    } else if (e === 'open') {
      ell(c, look[0] * 6, look[1] * 5, 17, 24); fillS(c, OUT); ell(c, look[0] * 6 - 5, look[1] * 5 - 8, 5.5, 5.5); fillS(c, '#fff');
    } else { // panic
      ell(c, 0, -6, 33, 46); fillS(c, '#fff'); strokeS(c, OUT, 7);
      ell(c, look[0] * 14, -6 + look[1] * 18, 8.5, 8.5); fillS(c, OUT);
    }
    c.restore();
  });
}
function drawMouth(c, b, fx) {
  const m = b.mouth || 'smile';
  c.save(); c.translate(fx, -276);
  if (m === 'smile' || m === 'grin') {
    const w = m === 'grin' ? 64 : 56, h = 44;
    c.beginPath(); c.moveTo(-w, -6); c.quadraticCurveTo(0, 2, w, -6); c.bezierCurveTo(w * .85, h * .9, -w * .85, h * .9, -w, -6); c.closePath();
    fillS(c, '#4A0E1C'); c.save(); c.clip(); ell(c, 4, h * .82, w * .62, h * .42); fillS(c, '#E0564B'); c.restore(); strokeS(c, OUT, 7);
  } else if (m === 'o') {
    ell(c, 0, 6, 22, 28); fillS(c, '#4A0E1C'); strokeS(c, OUT, 6);
  } else {
    ell(c, 0, 26, 48, 66); fillS(c, '#4A0E1C'); c.save(); c.clip(); ell(c, 0, 76, 36, 30); fillS(c, '#E0564B'); c.restore(); ell(c, 0, 26, 48, 66); strokeS(c, OUT, 7);
  }
  c.restore();
}

// ============================================================================ MEATBALL + CHEESE
const MB_BUMPS = Array.from({ length: 40 }, (_, i) => [Math.sqrt(Math.random()) * .9, Math.random() * TAU, .05 + .08 * Math.random(), Math.random()]);
const MB_HERBS = Array.from({ length: 22 }, () => [Math.sqrt(Math.random()) * .88, Math.random() * TAU]);
function drawMeatball(c, x, y, R, roll, t, mood = 'scared') {
  ell(c, x, y + 2, R * 1.0, R * .09); fillS(c, '#200C05', .35);
  c.save(); c.translate(x, y - R);
  c.beginPath(); c.arc(0, 0, R, 0, TAU);
  c.fillStyle = radial(c, -R * .35, -R * .45, R * 1.6, [[0, '#B0603A'], [.3, '#86401F'], [.65, '#5E2914'], [1, '#38160A']]); c.fill();
  c.save(); c.clip();
  MB_BUMPS.forEach(([r, a, s, k]) => { const an = a + roll; ell(c, Math.cos(an) * r * R, Math.sin(an) * r * R, s * R, s * R * .8); fillS(c, k < .5 ? '#4C2010' : '#9A5233', .3); });
  [.2, 1.6, 3.1, 4.6].forEach(a => { const an = a + roll; ell(c, Math.cos(an) * .7 * R, Math.sin(an) * .7 * R, R * .2, R * .14); fillS(c, PAL.tomato, .32); });
  MB_HERBS.forEach(([r, a]) => { const an = a + roll; ell(c, Math.cos(an) * r * R, Math.sin(an) * r * R, R * .025, R * .01, an); fillS(c, '#3F7A2E'); });
  c.restore();
  c.beginPath(); c.arc(0, 0, R, 0, TAU); strokeS(c, OUT, Math.max(3, R * .02));
  c.beginPath(); c.arc(0, 0, R * .82, 3.5, 4.3); strokeS(c, '#fff', R * .035, .45);
  // face (right side, toward Buddy)
  const fs = R / 240; c.translate(R * .5, R * .2); c.scale(fs, fs);
  if (mood === 'sleep') {
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 62 - 30, -70); c.quadraticCurveTo(s * 62, -48, s * 62 + 30, -70); strokeS(c, OUT, 9); });
    c.beginPath(); c.moveTo(-34, 70); c.quadraticCurveTo(0, 78, 34, 70); strokeS(c, OUT, 8);
    c.beginPath(); c.arc(0, 12, 34, 0, TAU); c.fillStyle = radial(c, -10, 0, 46, [[0, '#C06A40'], [.6, '#8A4423'], [1, '#5A2712']]); c.fill(); strokeS(c, OUT, 6);
    text(c, 'z', 170, -190 - (t * 30) % 60, 60, PAL.cream); text(c, 'Z', 220, -260 - (t * 30) % 60, 80, PAL.cream);
    c.restore(); return;
  }
  [-1, 1].forEach(s => {
    const ex = s * 62;
    ell(c, ex, -70, mood === 'scared' ? 40 : 34, mood === 'scared' ? 50 : 40); fillS(c, '#FFFDF7'); strokeS(c, OUT, 6);
    ell(c, ex + (mood === 'look' ? 14 : -12 + Math.sin(t * 60) * 1.2), -70, mood === 'scared' ? 9 : 15, mood === 'scared' ? 9 : 15); fillS(c, '#1A0E0A');
    c.beginPath(); c.moveTo(ex - 34, -140 + s * 8); c.quadraticCurveTo(ex, -156, ex + 34, -140 - s * 8); strokeS(c, '#2A120A', 15);
  });
  ell(c, 0, 110, 60, 70 * (.9 + .1 * Math.sin(t * 25))); fillS(c, '#3A0A12'); c.save(); c.clip(); ell(c, 0, 165, 46, 34); fillS(c, '#E0564B'); c.restore();
  ell(c, 0, 110, 60, 70 * (.9 + .1 * Math.sin(t * 25))); strokeS(c, OUT, 7);
  c.beginPath(); c.arc(0, 12, 34, 0, TAU); c.fillStyle = radial(c, -10, 0, 46, [[0, '#C06A40'], [.6, '#8A4423'], [1, '#5A2712']]); c.fill(); strokeS(c, OUT, 6);
  ell(c, -12, -2, 9, 5); fillS(c, '#fff', .55);
  // sweat
  const u = (t * 1.7) % 1; c.beginPath(); const sx = 130 + 20 * u, sy = -110 + 120 * u;
  c.moveTo(sx, sy - 30); c.bezierCurveTo(sx + 17, sy - 5, sx + 21, sy + 10, sx, sy + 19); c.bezierCurveTo(sx - 21, sy + 10, sx - 17, sy - 5, sx, sy - 30); fillS(c, '#8FD3F0', 1 - u * .5);
  c.restore();
}
const CH_HOLES = Array.from({ length: 12 }, () => [Math.sqrt(Math.random()) * .75, Math.random() * TAU, .06 + .07 * Math.random()]);
function drawCheese(c, x, y, R, roll) {
  c.save(); c.translate(x, y - R);
  c.beginPath(); c.arc(R * .12, 0, R, 0, TAU); fillS(c, '#C98322'); strokeS(c, OUT, R * .016);
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = radial(c, -R * .3, -R * .35, R * 1.4, [[0, '#FFE79A'], [.5, '#F9D35E'], [1, '#EDB443']]); c.fill();
  CH_HOLES.forEach(([r, a, s]) => { ell(c, Math.cos(a + roll) * r * R, Math.sin(a + roll) * r * R, s * R, s * R); fillS(c, '#D9982E'); });
  c.beginPath(); c.arc(0, 0, R * .95, 0, TAU); strokeS(c, '#E39A2C', R * .1);
  c.beginPath(); c.arc(0, 0, R, 0, TAU); strokeS(c, OUT, R * .016);
  const u = R / 240; c.scale(u, u);
  [-1, 1].forEach(s => { const ex = s * 70; ell(c, ex, -40, 38, 34); fillS(c, '#FFFDF5'); strokeS(c, OUT, 6); ell(c, ex + 14, -34, 14, 14); fillS(c, '#1A0E0A');
    line(c, ex + s * 44, -86, ex - s * 40, -60, '#7A4A10', 16); });
  c.beginPath(); c.moveTo(-90, 40); c.quadraticCurveTo(0, 120, 90, 40); c.quadraticCurveTo(0, 70, -90, 40); c.closePath(); fillS(c, '#4A0E1C');
  c.save(); c.clip(); for (let k = -3; k < 4; k++) { rr(c, k * 24 - 10, 40, 20, 30, 5); fillS(c, '#FFF8EE'); } c.restore();
  c.beginPath(); c.moveTo(-90, 40); c.quadraticCurveTo(0, 120, 90, 40); c.quadraticCurveTo(0, 70, -90, 40); strokeS(c, OUT, 7);
  c.restore();
}

// ============================================================================ PROPS
function drawTomato(c, x, y, r) {
  ell(c, x, y - r * .9, r * 1.08, r * .92); c.fillStyle = radial(c, x - r * .35, y - r * 1.25, r * 1.5, [[0, '#FF6A52'], [.5, PAL.tomato], [1, '#8E1E15']]); c.fill(); strokeS(c, OUT, 3);
  ell(c, x - r * .38, y - r * 1.28, r * .25, r * .14); fillS(c, '#fff', .6);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - 1.57; line(c, x, y - r * 1.76, x + Math.cos(a) * r * .32, y - r * 1.76 + Math.sin(a) * r * .14 + 2, '#3E8A32', r * .12); }
}
function drawCarrot(c, x, y, L, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.moveTo(0, -L * .13); c.quadraticCurveTo(L * .5, -L * .1, L, 0); c.quadraticCurveTo(L * .5, L * .1, 0, L * .13); c.closePath();
  c.fillStyle = linear(c, 0, -L * .13, 0, L * .13, [[0, '#FFA046'], [.5, '#F07B22'], [1, '#C2561A']]); c.fill(); strokeS(c, OUT, 3);
  [-.4, 0, .4].forEach(a => { c.save(); c.rotate(Math.PI + a); ell(c, L * .16, 0, L * .16, L * .04); fillS(c, '#4C9A38'); c.restore(); });
  c.restore();
}
function drawOnion(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y - r * 2.25); c.bezierCurveTo(x + r * .25, y - r * 1.9, x + r * 1.1, y - r * 1.6, x + r, y - r); c.bezierCurveTo(x + r * .95, y - r * .2, x - r * .95, y - r * .2, x - r, y - r);
  c.bezierCurveTo(x - r * 1.1, y - r * 1.6, x - r * .25, y - r * 1.9, x, y - r * 2.25); c.fillStyle = radial(c, x - r * .3, y - r * 1.3, r * 1.5, [[0, '#E7A0C0'], [.5, '#A8437A'], [1, '#6A1E4E']]); c.fill(); strokeS(c, OUT, 3);
}
function drawMug(c, x, y, w, h, col) {
  c.beginPath(); c.arc(x + w * .55, y - h * .55, h * .22, 0, TAU); strokeS(c, OUT, w * .14); c.beginPath(); c.arc(x + w * .55, y - h * .55, h * .22, 0, TAU); strokeS(c, col, w * .07);
  rr(c, x - w / 2, y - h, w, h, w * .14); c.fillStyle = linear(c, x - w / 2, 0, x + w / 2, 0, [[0, col], [1, '#00000033']]); c.fill(); strokeS(c, OUT, 3);
}
function drawGlass(c, x, y, h) {
  const w = h * .42;
  c.beginPath(); c.moveTo(x - w / 2, y - h); c.bezierCurveTo(x - w / 2, y - h * .55, x - w * .15, y - h * .5, x, y - h * .5); c.bezierCurveTo(x + w * .15, y - h * .5, x + w / 2, y - h * .55, x + w / 2, y - h);
  c.closePath(); c.save(); c.clip(); c.fillStyle = '#7A1730'; c.fillRect(x - w, y - h * .78, w * 2, h); c.restore(); fillS(c, '#fff', .15); strokeS(c, OUT, 3);
  line(c, x, y - h * .5, x, y - h * .05, OUT, 3); ell(c, x, y - h * .03, w * .32, h * .03); fillS(c, '#fff', .6); strokeS(c, OUT, 3);
  line(c, x - w * .3, y - h * .93, x - w * .28, y - h * .7, '#fff', 3, .8);
}
function drawPlates(c, x, y, n) {
  for (let i = 0; i < n; i++) { ell(c, x, y - 8 - i * 14, 52, 12); fillS(c, '#FFFDF8'); strokeS(c, OUT, 3); }
}
function drawPan(c, x, y, swing) {
  c.save(); c.translate(x, -60); c.rotate(swing);
  line(c, 0, 0, 0, y + 60 - 30, '#4A3A32', 4);
  ell(c, 0, y + 60, 80, 15); fillS(c, '#2A2228');
  rr(c, -80, y + 46, 160, 24, 12); c.fillStyle = linear(c, -80, 0, 80, 0, [[0, '#55505A'], [.5, '#2A2228'], [1, '#1A1418']]); c.fill(); strokeS(c, OUT, 3);
  c.restore();
}
function drawTray(c, x, y) {
  ell(c, x, y, 95, 13); fillS(c, '#C9CDD2'); strokeS(c, OUT, 3); ell(c, x, y - 3, 82, 8); fillS(c, '#E8ECEF');
  drawGlass(c, x - 30, y - 6, 60); drawGlass(c, x + 30, y - 6, 60);
  rr(c, x + 50, y + 4, 110, 26, 13); fillS(c, '#F3E6D2'); strokeS(c, OUT, 3);
}
function drawDish(c, kind, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (kind === 'kofte') { ell(c, 0, 18, 60, 14); fillS(c, '#FFFDF8'); strokeS(c, OUT, 4); [-28, 0, 28].forEach(k => { c.beginPath(); c.arc(k, 4, 20, 0, TAU); c.fillStyle = radial(c, k - 6, -2, 26, [[0, '#B0603A'], [1, '#6B2E1A']]); c.fill(); strokeS(c, OUT, 4); }); }
  else if (kind === 'pizza') { c.beginPath(); c.moveTo(-50, -30); c.lineTo(50, -30); c.lineTo(0, 50); c.closePath(); fillS(c, '#F4C45A'); strokeS(c, OUT, 4); rr(c, -54, -40, 108, 16, 8); fillS(c, '#C9782E'); strokeS(c, OUT, 4); [[-18, -6], [14, -10], [0, 18]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 8, 0, TAU); fillS(c, PAL.tomato); }); }
  else if (kind === 'burger') { c.beginPath(); c.ellipse(0, -6, 50, 34, 0, Math.PI, TAU); c.closePath(); fillS(c, '#E79A3B'); strokeS(c, OUT, 4); rr(c, -52, -8, 104, 10, 5); fillS(c, '#6DBB48'); rr(c, -48, 2, 96, 16, 8); fillS(c, '#6B2E1A'); rr(c, -50, 18, 100, 14, 7); fillS(c, '#E79A3B'); strokeS(c, OUT, 4); }
  else if (kind === 'kunefe') { ell(c, 0, 10, 56, 22); fillS(c, '#E9862B'); strokeS(c, OUT, 4); ell(c, 0, 4, 50, 18); fillS(c, '#F4A63A'); for (let k = -3; k < 4; k++) line(c, k * 12, -6, k * 12 + 6, 14, '#C9661C', 3); c.beginPath(); c.arc(0, -2, 8, 0, TAU); fillS(c, '#6DBB48'); }
  else { c.beginPath(); c.moveTo(-28, -44); c.lineTo(28, -44); c.lineTo(20, 40); c.lineTo(-20, 40); c.closePath(); fillS(c, '#fff'); strokeS(c, OUT, 4); line(c, 10, -44, 26, -70, PAL.tomato, 6); }
  c.restore();
}
function drawCard(c, x, y, w, h, kind, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  rr(c, -w / 2 + 4, -h / 2 + 8, w, h, 16); fillS(c, '#120A0E', .35);
  rr(c, -w / 2, -h / 2, w, h, 16); fillS(c, PAL.cream); strokeS(c, OUT, 3);
  rr(c, -w / 2 + 8, -h / 2 + 8, w - 16, h * .55, 10); fillS(c, PAL.saffron);
  drawDish(c, kind, 0, -h / 2 + 8 + h * .28, w / 220);
  rr(c, -w * .35, h * .2, w * .7, h * .08, 4); fillS(c, PAL.plum, .7);
  rr(c, w * .05, h * .33, w * .32, h * .1, h * .05); fillS(c, PAL.bord);
  c.restore();
}
function drawPill(c, x, y, w, label, active) {
  rr(c, x - w / 2 + 3, y - 22 + 6, w, 44, 22); fillS(c, '#120A0E', .35);
  rr(c, x - w / 2, y - 22, w, 44, 22); fillS(c, active ? PAL.saffron : PAL.cream); strokeS(c, OUT, 3);
  text(c, label, x, y + 1, 20, PAL.plum);
}
function logoMark(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-20, 6); c.bezierCurveTo(-20, -10, -10, -18, 0, -18); c.bezierCurveTo(10, -18, 20, -10, 20, 6); c.closePath(); fillS(c, col);
  c.beginPath(); c.arc(0, -21, 4, 0, TAU); fillS(c, col); rr(c, -25, 7, 50, 6, 3); fillS(c, col); c.restore();
}

// ============================================================================ BIOMES (parallax backgrounds, cached strips)
const BIOMES = ['kitchen', 'resto', 'digital'];
let bgCache = {};
function strip(key, w, h, draw) {
  if (bgCache[key]) return bgCache[key];
  const k = scale * dpr;
  const o = document.createElement('canvas'); o.width = Math.ceil(w * k); o.height = Math.ceil(h * k);
  const c = o.getContext('2d'); c.scale(k, k); draw(c);
  return (bgCache[key] = { canvas: o, w, h });
}
function drawStrip(c, s, offset, y = 0) {
  const x0 = -((offset % s.w) + s.w) % s.w;
  for (let x = x0; x < VW; x += s.w) c.drawImage(s.canvas, x, y, s.w, s.h);
}
function kitchenFar(c) {
  const w = 1080;
  c.fillStyle = linear(c, 0, 0, 0, 520, [[0, '#C98A5A'], [1, '#E9C39A']]); c.fillRect(0, 0, w, 520);
  // window
  rr(c, 300, 40, 260, 260, 16); fillS(c, '#8B4A2A'); rr(c, 312, 52, 236, 236, 10); c.fillStyle = linear(c, 0, 52, 0, 288, [[0, '#2B2240'], [.6, '#5A3150'], [1, '#C0644A']]); c.fill();
  for (let i = 0; i < 18; i++) { c.beginPath(); c.arc(320 + Math.random() * 220, 160 + Math.random() * 120, 4 + Math.random() * 10, 0, TAU); fillS(c, ['#FFC866', '#FF9A5A', '#FFE3A0'][i % 3], .5); }
  line(c, 430, 52, 430, 288, '#8B4A2A', 8); line(c, 312, 170, 548, 170, '#8B4A2A', 8);
  // shelf + jars + cheese easter egg
  c.fillStyle = '#7A4426'; c.fillRect(0, 380, w, 12);
  [[60, 'jar'], [180, 'pot'], [310, 'plant'], [640, 'cheese'], [780, 'jar2'], [920, 'pot']].forEach(([x, k]) => {
    if (k === 'jar' || k === 'jar2') { rr(c, x - 22, 380 - 70, 44, 70, 8); fillS(c, '#E8F2F0', .5); rr(c, x - 18, 380 - 50, 36, 46, 6); fillS(c, k === 'jar' ? '#F2C14E' : PAL.terra); rr(c, x - 24, 380 - 80, 48, 12, 4); fillS(c, PAL.terra); rr(c, x - 22, 380 - 70, 44, 70, 8); strokeS(c, OUT, 2); }
    else if (k === 'pot') { rr(c, x - 40, 380 - 56, 80, 56, 8); c.fillStyle = linear(c, x - 40, 0, x + 40, 0, [[0, '#E79A5A'], [1, '#7A3A18']]); c.fill(); strokeS(c, OUT, 2); }
    else if (k === 'plant') { rr(c, x - 18, 380 - 30, 36, 30, 5); fillS(c, PAL.terra); for (let i = 0; i < 7; i++) { c.save(); c.translate(x, 350); c.rotate(-Math.PI / 2 + (i - 3) * .35); ell(c, 26, 0, 24, 7); fillS(c, i % 2 ? '#4E9A3A' : '#3C7F2E'); c.restore(); } }
    else { drawCheese(c, x, 380, 30, .3); }
  });
  // tiles
  c.fillStyle = '#C9B79E'; c.fillRect(0, 520, w, 260);
  for (let r = 0; r < 9; r++) for (let x = (r % 2) * -30; x < w; x += 60) { rr(c, x + 2, 520 + r * 30 + 2, 56, 26, 4); fillS(c, r % 2 ? '#F6ECDC' : '#FBF4E8'); }
  // pendant lamps
  [200, 740].forEach(x => {
    c.beginPath(); c.moveTo(x - 60, 200); c.lineTo(x + 60, 200); c.lineTo(x + 420, 900); c.lineTo(x - 420, 900); c.closePath(); c.fillStyle = linear(c, 0, 200, 0, 900, [[0, '#FFD58A55'], [1, '#FFD58A00']]); c.fill();
    line(c, x, 0, x, 160, '#2A1A16', 3); c.beginPath(); c.moveTo(x - 60, 200); c.quadraticCurveTo(x - 50, 150, x, 150); c.quadraticCurveTo(x + 50, 150, x + 60, 200); c.closePath(); fillS(c, PAL.bord); strokeS(c, OUT, 3);
    ell(c, x, 200, 50, 14); fillS(c, '#FFF1C8');
  });
}
function kitchenGround(c) {
  const w = 540;
  c.fillStyle = '#F1E6D6'; c.fillRect(0, 0, w, 40); for (let i = 0; i < 4; i++) line(c, i * 140, 10 + i * 5, i * 140 + 120, 24, '#CDB79B', 1.5, .6);
  c.fillStyle = linear(c, 0, 40, 0, 62, [[0, '#FFF8EC'], [1, '#E2CDB2']]); c.fillRect(0, 40, w, 22); line(c, 0, 40, w, 40, OUT, 3); line(c, 0, 62, w, 62, OUT, 3);
  c.fillStyle = '#5A1A2C'; c.fillRect(0, 62, w, 200);
  [0, 270].forEach(x => { rr(c, x + 8, 74, 254, 200, 10); c.fillStyle = linear(c, 0, 74, 0, 274, [[0, '#7E2840'], [.5, PAL.bord], [1, '#561729']]); c.fill(); strokeS(c, OUT, 3); rr(c, x + 100, 88, 70, 12, 6); fillS(c, '#D9A53E'); strokeS(c, OUT, 2); });
}
function restoFar(c) {
  const w = 1080;
  c.fillStyle = linear(c, 0, 0, 0, 780, [[0, '#3A1220'], [.7, PAL.bord], [1, '#7E2A40']]); c.fillRect(0, 0, w, 780);
  for (let x = 0; x < w; x += 54) { c.fillStyle = '#8A345033'; c.fillRect(x, 0, 20, 600); }
  [120, 660].forEach(x => {
    c.save(); rr(c, x, 120, 300, 440, 150); c.clip(); c.fillStyle = linear(c, 0, 120, 0, 560, [[0, '#1C1630'], [.5, '#3A2448'], [1, '#8A4A50']]); c.fillRect(x, 120, 300, 440);
    for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(x + Math.random() * 300, 300 + Math.random() * 250, 6 + Math.random() * 16, 0, TAU); fillS(c, ['#FFC866', '#FF9A5A', '#FFE3A0', PAL.saffron][i % 4], .4); }
    c.restore(); rr(c, x, 120, 300, 440, 150); strokeS(c, '#C9A06A', 10); line(c, x + 150, 120, x + 150, 560, '#C9A06A', 6);
  });
  [540].forEach(x => { rr(c, x - 60, 230, 120, 150, 4); fillS(c, '#C9A06A'); c.fillStyle = PAL.cream; c.fillRect(x - 50, 240, 100, 130); c.beginPath(); c.arc(x, 290, 34, 0, TAU); fillS(c, PAL.saffron); c.beginPath(); c.arc(x + 16, 310, 22, 0, TAU); fillS(c, PAL.tomato, .8); });
  c.fillStyle = '#E9D6BC'; c.fillRect(0, 600, w, 200); c.fillStyle = '#B88A5A'; c.fillRect(0, 594, w, 10);
  for (let x = 0; x < w; x += 120) { rr(c, x + 10, 620, 100, 130, 6); strokeS(c, '#C9AE8C', 3); }
  [270, 810].forEach(x => { line(c, x, 0, x, 70, '#1A0E0A', 3); c.beginPath(); c.arc(x, 130, 140, 0, TAU); c.fillStyle = radial(c, x, 130, 140, [[0, '#FFD58A77'], [1, '#FFD58A00']]); c.fill(); c.beginPath(); c.moveTo(x - 56, 120); c.bezierCurveTo(x - 56, 54, x + 56, 54, x + 56, 120); c.closePath(); fillS(c, PAL.saffron); strokeS(c, OUT, 3); ell(c, x, 120, 50, 10); fillS(c, '#FFF4D0'); });
}
function restoGround(c) {
  const w = 540;
  c.fillStyle = PAL.cream; c.fillRect(0, 0, w, 40); c.fillStyle = linear(c, 0, 0, 0, 14, [[0, '#7A504055'], [1, '#7A504000']]); c.fillRect(0, 0, w, 14);
  line(c, 0, 0, w, 0, OUT, 3);
  c.fillStyle = linear(c, 0, 40, 0, 260, [[0, PAL.bord], [.5, '#561729'], [1, '#3A0E1A']]); c.fillRect(0, 40, w, 220);
  for (let x = 20; x < w; x += 45) line(c, x, 60, x + 2, 260, '#4A1222', 5, .5);
  c.fillStyle = PAL.cream; c.fillRect(0, 40, w, 16); c.fillStyle = PAL.saffron; c.fillRect(0, 56, w, 5); line(c, 0, 40, w, 40, OUT, 3);
}
const CATS = { tr: ['Çorbalar', 'Kebaplar', 'Pideler', 'Tatlılar', 'İçecekler'], en: ['Soups', 'Kebabs', 'Pide', 'Desserts', 'Drinks'], ar: ['شوربات', 'كباب', 'بيدا', 'حلويات', 'مشروبات'], fr: ['Soupes', 'Kebabs', 'Pide', 'Desserts', 'Boissons'] }[CONFIG.lang];
const DISH_KINDS = ['kofte', 'pizza', 'burger', 'kunefe', 'drink'];
function digitalMid(c) {
  const w = 1080;
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 180, y = 170 + (i % 3) * 120;
    if (i % 2) drawPill(c, x, y, 130, CATS[i % CATS.length], i % 4 === 1); else drawCard(c, x, y, 110, 130, DISH_KINDS[i % 5], (i - 2) * .06);
  }
}
function digitalGround(c) {
  const w = 540;
  rr(c, -20, 0, w + 40, 70, 20); fillS(c, PAL.cream); c.fillStyle = PAL.saffron; c.fillRect(0, 0, w, 12); line(c, 0, 0, w, 0, OUT, 3); line(c, 0, 70, w, 70, OUT, 3);
  for (let i = 0; i < 2; i++) { const x = 30 + i * 270; drawDish(c, DISH_KINDS[i + 1], x + 20, 40, .3); rr(c, x + 45, 30, 90, 14, 7); fillS(c, PAL.plum, .75); rr(c, x + 150, 26, 60, 22, 11); fillS(c, PAL.bord); }
  c.fillStyle = linear(c, 0, 70, 0, 200, [[0, '#F5BD4355'], [1, '#F5BD4300']]); c.fillRect(0, 70, w, 130);
}
const SPARKS = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random()]);
function drawBackground(c, biome, dist, t) {
  if (biome === 'kitchen') {
    c.fillStyle = '#C98A5A'; c.fillRect(0, 0, VW, GROUND);
    drawStrip(c, strip('kf', 1080, 780, kitchenFar), dist * .35, GROUND - 760);
    drawStrip(c, strip('kg', 540, 260, kitchenGround), dist, GROUND);
  } else if (biome === 'resto') {
    c.fillStyle = '#3A1220'; c.fillRect(0, 0, VW, GROUND);
    drawStrip(c, strip('rf', 1080, 800, restoFar), dist * .35, GROUND - 760);
    drawStrip(c, strip('rg', 540, 260, restoGround), dist, GROUND);
  } else {
    c.fillStyle = linear(c, 0, 0, 0, VH, [[0, '#1E1318'], [.25, PAL.plum], [.55, '#4A1628'], [.8, PAL.bord], [1, '#B4502E']]); c.fillRect(0, 0, VW, VH);
    c.beginPath(); c.arc(VW / 2, GROUND - 120, 420, 0, TAU); c.fillStyle = radial(c, VW / 2, GROUND - 120, 420, [[0, '#F5BD4388'], [1, '#F5BD4300']]); c.fill();
    for (let k = -10; k <= 10; k++) { const x0 = VW / 2 + k * 40 - (dist * .1) % 40; line(c, x0, GROUND - 60, VW / 2 + (x0 - VW / 2) * 6, VH + 200, PAL.saffron, 1, .15); }
    SPARKS.forEach(([u, v, d]) => { const x = ((u * (VW + 100) - dist * .15 * d) % (VW + 100) + VW + 100) % (VW + 100) - 50; c.beginPath(); c.arc(x, v * 650, 1.5 + 2.5 * d, 0, TAU); fillS(c, d > .5 ? PAL.cream : PAL.saffron, .4 + .5 * Math.abs(Math.sin(t * 3 + d * 20))); });
    c.save(); c.translate(0, Math.sin(t) * 8); drawStrip(c, strip('dm', 1080, 520, digitalMid), dist * .45, GROUND - 760); c.restore();
    drawStrip(c, strip('dg', 540, 200, digitalGround), dist, GROUND);
  }
}

// ============================================================================ AUDIO (WebAudio synth)
let AC = null, master = null, musicOn = store('cb_sound') === '1', musicTimer = null, nextNote = 0, noteIdx = 0;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = musicOn ? .55 : 0; master.connect(AC.destination); } catch (e) { AC = null; }
}
function tone(f, d, type = 'sine', vol = .3, f2 = null, when = 0) {
  if (!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .02);
}
function noise(d, vol = .3, fc = 2000, when = 0) {
  if (!AC) return; const t = AC.currentTime + when, n = AC.createBufferSource(), b = AC.createBuffer(1, Math.ceil(AC.sampleRate * d), AC.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); n.connect(f); f.connect(g); g.connect(master); n.start(t);
}
const SFX = {
  jump: () => tone(380, .18, 'sine', .25, 900), dbl: () => tone(600, .18, 'sine', .22, 1500), slide: () => noise(.3, .25, 900),
  dish: () => { tone(1320, .09, 'triangle', .2); tone(1760, .14, 'triangle', .2, null, .06); }, hit: () => { tone(160, .3, 'square', .25, 60); noise(.2, .3, 600); },
  caught: () => { tone(500, .9, 'sawtooth', .18, 90); noise(.5, .25, 300); }, portal: () => [0, 4, 7, 12, 16].forEach((n, i) => tone(523 * 2 ** (n / 12), .25, 'triangle', .16, null, i * .05)),
  land: () => tone(140, .08, 'sine', .25, 70),
};
const MEL = [72, 76, 79, 76, 77, 81, 79, 76, 74, 77, 81, 77, 79, 83, 84, 79, 76, 79, 84, 79, 81, 77, 74, 71, 72, 67, 72, 76, 79, 0, 84, 0];
const BASS = [48, 55, 43, 50, 45, 52, 41, 48];
function musicTick() {
  if (!AC || state !== 'play') return;
  const step = 60 / 144 / 2;
  while (nextNote < AC.currentTime + .15) {
    const w = nextNote - AC.currentTime, m = MEL[noteIdx % 32], bs = BASS[Math.floor(noteIdx / 4) % 8];
    if (m) tone(440 * 2 ** ((m - 69) / 12), .18, 'triangle', .07, null, w);
    if (noteIdx % 2 === 0) tone(440 * 2 ** ((bs - 12 - 69) / 12), .2, 'sine', .16, null, w);
    if (noteIdx % 4 === 2) noise(.06, .06, 6000, w);
    nextNote += step; noteIdx++;
  }
}
function toggleSound() { musicOn = !musicOn; store('cb_sound', musicOn ? '1' : '0'); if (master) master.gain.value = musicOn ? .55 : 0; }

// ============================================================================ STRINGS (gameplay UI)
Object.assign(STR, {
  tr: { tutJump: 'Zıplamak için dokun', tutSlide: 'Kaymak için ⬇ tuşu ya da aşağı kaydır', tutGood: 'Harika! Yemekleri topla, engellerden kaç',
        paused: 'Duraklatıldı', resume: 'Devam et', restart: 'Baştan başla', sound: 'Ses', vibration: 'Titreşim', on: 'Açık', off: 'Kapalı',
        breakT: 'Afiyet olsun!', breakB: 'Biraz ara vermeye ne dersin?', oneMore: 'Bir el daha', dist: 'Mesafe', oops: 'Bir sorun oldu', tapRestart: 'Yeniden başlatmak için dokun', lifeBack: '+1 can' },
  en: { tutJump: 'Tap to jump', tutSlide: 'Press ⬇ or swipe down to slide', tutGood: 'Great! Grab dishes, dodge obstacles',
        paused: 'Paused', resume: 'Resume', restart: 'Restart', sound: 'Sound', vibration: 'Vibration', on: 'On', off: 'Off',
        breakT: 'Enjoy your meal!', breakB: 'Maybe time for a little break?', oneMore: 'One more run', dist: 'Distance', oops: 'Something went wrong', tapRestart: 'Tap to restart', lifeBack: '+1 life' },
  ar: { tutJump: 'المس للقفز', tutSlide: 'اضغط ⬇ أو اسحب للأسفل للانزلاق', tutGood: 'رائع! اجمع الأطباق وتجنّب العوائق',
        paused: 'متوقف مؤقتاً', resume: 'متابعة', restart: 'ابدأ من جديد', sound: 'الصوت', vibration: 'الاهتزاز', on: 'تشغيل', off: 'إيقاف',
        breakT: 'بالهناء والشفاء!', breakB: 'ما رأيك في استراحة قصيرة؟', oneMore: 'جولة أخرى', dist: 'المسافة', oops: 'حدث خطأ ما', tapRestart: 'المس لإعادة التشغيل', lifeBack: '+1 حياة' },
  fr: { tutJump: 'Touchez pour sauter', tutSlide: 'Appuyez sur ⬇ ou glissez vers le bas', tutGood: 'Bravo ! Attrapez les plats, évitez les obstacles',
        paused: 'Pause', resume: 'Reprendre', restart: 'Recommencer', sound: 'Son', vibration: 'Vibration', on: 'Oui', off: 'Non',
        breakT: 'Bon appétit !', breakB: 'Et si vous faisiez une petite pause ?', oneMore: 'Encore une partie', dist: 'Distance', oops: 'Un problème est survenu', tapRestart: 'Touchez pour relancer', lifeBack: '+1 vie' },
}[CONFIG.lang]);

// ============================================================================ SETTINGS / PLATFORM
const RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
let vibOn = store('cb_vib') !== '0';
let lowQ = false, perfAcc = 0, perfN = 0;
function buzz(ms) { if (!vibOn || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }
function toggleVib() { vibOn = !vibOn; store('cb_vib', vibOn ? '1' : '0'); buzz(30); }
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); if (AC) try { AC.suspend(); } catch (e) { } } });
window.addEventListener('blur', () => pauseGame());

// ============================================================================ GAME STATE
let state = 'title', T = 0, best = +(store('cb_best') || 0), newBest = false, countdown = 0;
let sessionPlay = +(sessionStorageGet('cb_session') || 0), breakShown = false, errCount = 0;
function sessionStorageGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } }
const TUT_DONE = () => store('cb_tut') === '1';
let G;
function newGame() {
  const tut = !TUT_DONE() && !CONFIG.demo;
  G = {
    dist: 0, speed: 400, score: 0, dishes: 0, lives: 3, cleanT: 0, hitCD: 0, biomeIdx: 0, biomeLen: 2600, nextBiomeAt: 2600, flash: 0,
    by: GROUND, vy: 0, onGround: true, jumps: 0, slide: 0, runPh: 0, squash: 0, stumble: 0, timeScale: 1,
    obs: [], items: [], nextObsAt: tut ? 99999 : 900, nextItemAt: 500, popups: [], caughtT: 0, mbRoll: 0, lastHigh: false,
    tut: tut ? 1 : 0, tutT: 0, tutMsg: '', tutMsgT: 0, danger: .1,
  };
  if (tut) { G.obs.push({ ...OBS_TYPES.kitchen[0], x: VW + 260, swing: 0, hit: false, bob: 0, tut: 1 }); }
}
const BX = 190, BS = .2;
function buddyBox() {
  const h = G.slide > 0 ? 52 : 100;
  return { x0: BX - 52, x1: BX + 52, y0: G.by - h, y1: G.by - 4 };
}
const OBS_TYPES = {
  kitchen: [{ k: 'tomato', w: 54, h: 52 }, { k: 'crock', w: 60, h: 92 }, { k: 'veg', w: 120, h: 50 }, { k: 'pan', w: 150, h: 0, high: true }],
  resto: [{ k: 'glass', w: 40, h: 84 }, { k: 'plates', w: 104, h: 64 }, { k: 'tray', w: 190, h: 0, high: true }],
  digital: [{ k: 'pizza', w: 76, h: 70 }, { k: 'card', w: 90, h: 100 }, { k: 'burger', w: 120, h: 0, high: true }],
};
function spawnObstacle() {
  const biome = BIOMES[G.biomeIdx % 3], types = OBS_TYPES[biome];
  let ty = types[Math.floor(Math.random() * types.length)];
  // fairness: never two high obstacles in a row early on, extra room after a high one
  if (ty.high && G.lastHigh && G.dist < 6000) ty = types[0];
  const x = VW + 120;
  // keep collectibles out of obstacles
  for (const it of G.items) if (Math.abs(it.x - x) < 110) { G.nextObsAt = G.dist + 140; return; }
  G.obs.push({ ...ty, x, swing: 0, hit: false, bob: Math.random() * TAU });
  const reaction = G.speed * .62;                       // ~0.6 s to react at any speed
  let gap = Math.max(reaction + 260, lerp(620, 380, clamp((G.speed - 400) / 500))) + Math.random() * 260;
  if (ty.high) gap += 80;
  G.lastHigh = !!ty.high;
  G.nextObsAt = G.dist + gap;
}
function spawnItems() {
  const n = 3 + Math.floor(Math.random() * 3), high = Math.random() < .45, kind = DISH_KINDS[Math.floor(Math.random() * 5)];
  const x0 = VW + 60, x1 = x0 + (n - 1) * 58;
  for (const o of G.obs) if (o.x > x0 - 150 && o.x < x1 + 150) { G.nextItemAt = G.dist + 160; return; }
  for (let i = 0; i < n; i++) {
    const y = high ? GROUND - 150 - Math.sin(i / Math.max(n - 1, 1) * Math.PI) * 90 : GROUND - 60;
    G.items.push({ x: x0 + i * 58, y, kind, got: false, t: 0 });
  }
  G.nextItemAt = G.dist + 700 + Math.random() * 600;
  if (G.dist > G.nextObsAt - 200) G.nextObsAt = G.dist + (x1 - x0) + 260;
}
function obstacleBox(o) {
  if (o.high) return { x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: GROUND - 420, y1: GROUND - 64 };
  return { x0: o.x - o.w / 2 + 8, x1: o.x + o.w / 2 - 8, y0: GROUND - o.h + 4, y1: GROUND };
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

// ============================================================================ ACTIONS
function jump() {
  if (state !== 'play') return;
  if (G.onGround || G.slide > 0) { G.vy = -900; G.onGround = false; G.jumps = 1; G.slide = 0; SFX.jump(); }
  else if (G.jumps < 2) { G.vy = -820; G.jumps = 2; SFX.dbl(); }
  if (G.tut === 1 && G.timeScale < 1) tutNext(2);
}
function slide() {
  if (state !== 'play') return;
  if (!G.onGround) G.vy = Math.max(G.vy, 1000);
  G.slide = .62; SFX.slide();
  if (G.tut === 2 && G.timeScale < 1) tutNext(3);
}
function tutNext(stage) {
  G.tut = stage; G.timeScale = 1; G.tutMsg = '';
  if (stage === 2) G.tutSpawnAt = G.dist + 520;
  if (stage === 3) G.tutDoneAt = G.dist + 380;
}
function post(event) {
  if (window.parent === window) return;
  window.parent.postMessage({
    type: 'auramenu-game', version: 1, event, score: Math.floor(G.score), best, dishes: G.dishes,
  }, location.origin);
}
function start() {
  newGame(); state = 'play'; newBest = false; breakShown = false; post('start');
  if (AC) { nextNote = AC.currentTime + .05; noteIdx = 0; }
}
function pauseGame() { if (state === 'play' || state === 'countdown') { state = 'paused'; post('pause'); } }
function resumeGame() { state = 'countdown'; countdown = 2.4; audioInit(); post('resume'); }
function backToMenu() { post('close'); try { if (window.parent === window) { if (history.length > 1) history.back(); } } catch (e) { } }

// ============================================================================ UI BUTTONS (hit regions rebuilt every frame)
let buttons = [];
function btn(id, x, y, w, h, fn) { buttons.push({ id, x0: x, y0: y, x1: x + w, y1: y + h, fn }); }
function hitButton(x, y) { for (let i = buttons.length - 1; i >= 0; i--) { const b = buttons[i]; if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return b; } return null; }
let pressed = { jump: 0, slide: 0 };

// ---------------------------------------------------------------- input
let touch0 = null;
function toVirtual(cx, cy) { const r = cv.getBoundingClientRect(); return [(cx - r.left) / r.width * VW, (cy - r.top) / r.height * VH]; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); audioInit();
  const [x, y] = toVirtual(e.clientX, e.clientY);
  const b = hitButton(x, y);
  if (b) { b.fn(); if (b.id === 'jump' || b.id === 'slide') pressed[b.id] = .15; return; }
  if (state === 'play') { jump(); touch0 = { x, y, jumpedAt: performance.now(), used: false }; return; }
  touch0 = { x, y, used: false };
});
cv.addEventListener('pointermove', e => {
  if (!touch0 || touch0.used) return; const [x, y] = toVirtual(e.clientX, e.clientY);
  if (y - touch0.y > 36 && Math.abs(y - touch0.y) > Math.abs(x - touch0.x)) { touch0.used = true; if (state === 'play') slide(); }
});
cv.addEventListener('pointerup', e => {
  if (touch0 && !touch0.used && state !== 'play') {
    const [x, y] = toVirtual(e.clientX, e.clientY);
    if (state === 'title') start();
    else if (state === 'over' && G.caughtT > .9 && !breakCardActive()) start();
    else if (state === 'error') { errCount = 0; start(); }
  }
  touch0 = null;
});
cv.addEventListener('pointercancel', () => { touch0 = null; });
window.addEventListener('keydown', e => {
  audioInit();
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
    e.preventDefault();
    if (state === 'play') jump(); else if (state === 'title' || (state === 'over' && G.caughtT > .9 && !breakCardActive())) start(); else if (state === 'paused') resumeGame();
  }
  if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); slide(); }
  if (e.code === 'KeyP' || e.code === 'Escape') { state === 'paused' ? resumeGame() : pauseGame(); }
  if (e.code === 'KeyM') toggleSound();
});

// ---------------------------------------------------------------- demo bot (attract mode / ?demo=1)
function bot() {
  const bb = buddyBox();
  for (const o of G.obs) {
    const d = o.x - o.w / 2 - bb.x1;
    if (d < -o.w || d > 260) continue;
    const lead = G.speed * (o.high ? .2 : .17);
    if (o.high) { if (d < lead + 30 && G.slide <= 0 && G.onGround) slide(); }
    else if (d < lead && G.onGround) jump();
    break;
  }
}

// ============================================================================ UPDATE
function update(dtReal) {
  T += dtReal;
  // adaptive quality for older phones
  perfAcc += dtReal; perfN++;
  if (perfN >= 90) { const avg = perfAcc / perfN; perfAcc = 0; perfN = 0; if (!lowQ && avg > 1 / 40 && dpr > 1) { lowQ = true; resize(); } }
  pressed.jump = Math.max(0, pressed.jump - dtReal); pressed.slide = Math.max(0, pressed.slide - dtReal);
  if (state === 'title') { if (CONFIG.demo) start(); return; }
  if (state === 'over') { G.caughtT += dtReal; return; }
  if (state === 'paused' || state === 'error') return;
  if (state === 'countdown') { countdown -= dtReal; if (countdown <= 0) state = 'play'; return; }
  if (CONFIG.demo) bot();
  const g = G;
  const dt = dtReal * g.timeScale;
  sessionPlay += dtReal; g.saveT = (g.saveT || 0) + dtReal; if (g.saveT > 5) { g.saveT = 0; sessionStorageSet('cb_session', sessionPlay | 0); }
  g.speed = Math.min(400 + g.dist * .022, 900);
  const sp = g.speed * (g.stumble > 0 ? .55 : 1);
  g.dist += sp * dt; g.score += sp * dt / 40;
  g.runPh += dt * (2.4 + sp / 260);
  // physics
  if (!g.onGround) {
    g.vy += 2500 * dt; g.by += g.vy * dt;
    if (g.by >= GROUND) { g.by = GROUND; g.vy = 0; g.onGround = true; g.jumps = 0; g.squash = .14; SFX.land(); }
  }
  g.slide = Math.max(0, g.slide - dt); g.squash = Math.max(0, g.squash - dt); g.hitCD = Math.max(0, g.hitCD - dt); g.stumble = Math.max(0, g.stumble - dt);
  // lives regenerate after a clean stretch
  g.cleanT += dt;
  if (g.lives < 3 && g.cleanT > 16) { g.lives++; g.cleanT = 0; g.popups.push({ x: BX, y: g.by - 150, s: STR.lifeBack, t: 0, col: '#7BE07B' }); SFX.dish(); }
  g.danger = lerp(g.danger, [1, .78, .45, .12][g.lives], Math.min(1, dt * 3));
  // tutorial flow
  if (g.tut) {
    const o = g.obs.find(o => o.tut);
    if (g.tut === 1 && o && o.x - BX < 210 && o.x - BX > 60 && g.onGround) { g.timeScale = .12; g.tutMsg = STR.tutJump; }
    if (g.tut === 1 && (!o || o.x < BX - 90)) tutNext(2);
    if (g.tut === 2 && g.tutSpawnAt && g.dist > g.tutSpawnAt) { g.obs.push({ ...OBS_TYPES.kitchen[3], x: VW + 140, swing: 0, hit: false, bob: 0, tut: 2 }); g.tutSpawnAt = 0; }
    const o2 = g.obs.find(o => o.tut === 2);
    if (g.tut === 2 && o2 && o2.x - BX < 230 && o2.x - BX > 80 && g.slide <= 0) { g.timeScale = .12; g.tutMsg = STR.tutSlide; }
    if (g.tut === 2 && !g.tutSpawnAt && (!o2 || o2.x < BX - 120)) tutNext(3);
    if (g.tut === 3 && g.dist > g.tutDoneAt) {
      g.tut = 0; store('cb_tut', '1'); g.nextObsAt = g.dist + 500; g.tutMsg = STR.tutGood; g.tutMsgT = 2.2;
    }
  }
  if (g.tutMsgT > 0) { g.tutMsgT -= dtReal; if (g.tutMsgT <= 0) g.tutMsg = ''; }
  // biome switch
  if (g.dist > g.nextBiomeAt) { g.biomeIdx++; g.nextBiomeAt += g.biomeLen; g.flash = .45; SFX.portal(); g.obs = g.obs.filter(o => o.x < VW * .6); }
  g.flash = Math.max(0, g.flash - dt);
  // spawn
  if (!g.tut && g.dist > g.nextObsAt && g.dist < g.nextBiomeAt - 500) spawnObstacle();
  if (g.dist > g.nextItemAt) spawnItems();
  // move + collide
  const bb = buddyBox();
  for (const o of g.obs) {
    o.x -= sp * dt;
    if (o.swing) o.swing *= Math.exp(-dt * 2);
    if (!o.hit && g.hitCD <= 0 && overlap(bb, obstacleBox(o))) {
      o.hit = true; g.hitCD = 1.1; g.stumble = .45; o.swing = .8; g.cleanT = 0;
      if (!o.tut) g.lives--;
      SFX.hit(); buzz(60);
      g.popups.push({ x: BX, y: g.by - 130, s: '!', t: 0, col: PAL.tomato });
      if (o.tut) { tutNext(o.tut === 1 ? 2 : 3); }
    }
  }
  g.obs = g.obs.filter(o => o.x > -250);
  for (const it of g.items) {
    it.x -= sp * dt;
    if (!it.got && Math.abs(it.x - BX) < 48 && it.y > bb.y0 - 34 && it.y < bb.y1 + 24) {
      it.got = true; g.dishes++; g.score += 10; SFX.dish(); g.popups.push({ x: it.x, y: it.y - 30, s: '+10', t: 0, col: PAL.saffronLt });
    }
    if (it.got) it.t += dt;
  }
  g.items = g.items.filter(it => it.x > -60 && it.t < .4);
  g.popups.forEach(p => p.t += dtReal); g.popups = g.popups.filter(p => p.t < .9);
  g.mbRoll += sp * dt / 160;
  if (g.lives <= 0) {
    state = 'over'; G.caughtT = 0; SFX.caught(); buzz([40, 60, 120]);
    if (Math.floor(g.score) > best) { best = Math.floor(g.score); newBest = true; store('cb_best', best); }
    post('gameover');
    if (CONFIG.demo) setTimeout(() => { if (state === 'over') start(); }, 3500);
  }
  musicTick();
}
const BREAK_AFTER = 8 * 60;      // gentle break suggestion after 8 min of play in one visit
function breakCardActive() { return state === 'over' && sessionPlay > BREAK_AFTER && !breakShown; }

// ============================================================================ RENDER
function drawObstacle(c, o) {
  const x = o.x, y = GROUND;
  switch (o.k) {
    case 'tomato': drawTomato(c, x, y, 28); break;
    case 'crock':
      drawCarrot(c, x - 6, y - 100, 70, -1.3);
      c.save(); c.translate(x + 10, y - 70); c.rotate(-.25); rr(c, -6, -70, 12, 80, 4); fillS(c, '#5A2A18'); rr(c, -16, -100, 32, 36, 6); fillS(c, '#C0C6CC'); strokeS(c, OUT, 2); c.restore();
      drawMug(c, x, y, 54, 70, PAL.terra); break;
    case 'veg': drawCarrot(c, x - 60, y - 14, 110, -.1); drawOnion(c, x + 10, y, 26); drawCarrot(c, x - 30, y - 4, 90, .05); break;
    case 'pan': drawPan(c, x, GROUND - 120, Math.sin(T * 9) * o.swing); break;
    case 'glass': drawGlass(c, x, y, 84); break;
    case 'plates': drawPlates(c, x, y, 4); drawGlass(c, x + 30, y - 64, 40); break;
    case 'tray': line(c, x - 40, -10, x - 40, GROUND - 130, '#9AA3AA', 3); drawTray(c, x, GROUND - 100 + Math.sin(T * 9) * o.swing * 20); break;
    case 'pizza': drawDish(c, 'pizza', x, y - 38 + Math.sin(T * 4 + o.bob) * 4, .8); break;
    case 'card': drawCard(c, x, y - 52, 90, 104, 'kofte', Math.sin(T * 2 + o.bob) * .05); break;
    case 'burger': drawDish(c, 'burger', x, GROUND - 120 + Math.sin(T * 3 + o.bob) * 6, 1.25); break;
  }
  // readable warning: high obstacles get a "duck" stripe on the floor when close
  if (o.high && o.x < VW + 40 && o.x > BX) { ctx.globalAlpha = .35 + .25 * Math.sin(T * 10); rr(c, o.x - o.w / 2, GROUND - 6, o.w, 6, 3); fillS(c, PAL.saffronLt); ctx.globalAlpha = 1; }
}
function buddyPose() {
  const g = G, t = T;
  const b = { x: BX, y: g.by, s: BS, t, facing: .7, rot: 6, legs: 'run', run: g.runPh, arms: 'flail', eyes: 'panic', mouth: 'scream', steam: 'jet', lid: 4 + 4 * Math.abs(Math.sin(t * 20)), look: [-1, 0] };
  if (g.lives >= 3) { b.eyes = 'open'; b.mouth = 'grin'; b.steam = 'idle'; b.arms = 'back'; b.look = [1, 0]; b.lid = 0; }
  if (!g.onGround) { b.legs = 'tuck'; b.rot = g.jumps === 2 ? (1 - clamp((g.vy + 820) / 1640)) * 360 : -6; b.arms = 'up'; const k = clamp(-g.vy / 900); b.sy = 1 + .15 * k; b.sx = 1 - .1 * k; }
  if (g.slide > 0 && g.onGround) { b.legs = 'slide'; b.rot = -14; b.sy = .55; b.sx = 1.12; b.eyes = 'shut'; b.arms = 'back'; }
  if (g.squash > 0) { const w = Math.sin(Math.PI * g.squash / .14); b.sy = (b.sy || 1) * (1 - .2 * w); b.sx = (b.sx || 1) * (1 + .18 * w); }
  if (g.stumble > 0) { b.rot = -16 * Math.sin(g.stumble * 30) * g.stumble; b.eyes = 'shut'; }
  if (g.hitCD > 0 && g.stumble <= 0) b.alpha = Math.sin(T * 40) > 0 ? 1 : .55;
  return b;
}
function heart(c, x, y, s, full) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -12, -16, 0, -9); c.bezierCurveTo(12, -16, 14, -2, 0, 8); c.closePath();
  fillS(c, full ? PAL.tomato : '#00000055'); strokeS(c, full ? '#FFD9D0' : PAL.cream, 1.6, full ? .9 : .5); c.restore();
}
function roundBtn(id, x, y, r, draw, fn, active) {
  ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU); fillS(ctx, '#0E070A', .35);
  ctx.beginPath(); ctx.arc(x, y + (active ? 3 : 0), r, 0, TAU); fillS(ctx, active ? PAL.saffron : PAL.plum, active ? 1 : .82); strokeS(ctx, PAL.cream, 3, .9);
  ctx.save(); ctx.translate(x, y + (active ? 3 : 0)); draw(); ctx.restore();
  btn(id, x - r - 6, y - r - 6, 2 * r + 12, 2 * r + 12, fn);
}
function pillBtn(id, x, y, w, h, label, primaryStyle, fn) {
  rr(ctx, x - w / 2, y + 4, w, h, h / 2); fillS(ctx, '#0E070A', .35);
  rr(ctx, x - w / 2, y, w, h, h / 2); fillS(ctx, primaryStyle ? PAL.saffron : PAL.plum, primaryStyle ? 1 : .9); strokeS(ctx, primaryStyle ? OUT : PAL.cream, primaryStyle ? 3 : 2);
  let fsz = primaryStyle ? 24 : 19; const fw = primaryStyle ? 800 : 700;
  ctx.font = `${fw} ${fsz}px ${FONT}`; const tw = ctx.measureText(label).width;
  if (tw > w - 36) fsz = Math.floor(fsz * (w - 36) / tw);
  text(ctx, label, x, y + h / 2 + 1, fsz, primaryStyle ? PAL.plum : PAL.cream, 'center', fw);
  btn(id, x - w / 2, y - 4, w, h + 8, fn);
}
const iconClose = () => { line(ctx, -9, -9, 9, 9, PAL.cream, 4); line(ctx, 9, -9, -9, 9, PAL.cream, 4); };
const iconPause = () => { rr(ctx, -9, -11, 6, 22, 2); fillS(ctx, PAL.cream); rr(ctx, 3, -11, 6, 22, 2); fillS(ctx, PAL.cream); };
const iconSound = () => {
  ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-6, -6); ctx.lineTo(2, -14); ctx.lineTo(2, 14); ctx.lineTo(-6, 6); ctx.lineTo(-12, 6); ctx.closePath(); fillS(ctx, PAL.cream);
  if (musicOn) { ctx.beginPath(); ctx.arc(4, 0, 10, -.9, .9); strokeS(ctx, PAL.cream, 3); } else line(ctx, 6, -10, 14, 10, PAL.tomato, 4);
};
const arrow = up => () => { ctx.beginPath(); const d = up ? -1 : 1; ctx.moveTo(-16, -6 * d); ctx.lineTo(0, 10 * d); ctx.lineTo(16, -6 * d); strokeS(ctx, PAL.cream, 7); };

function render() {
  buttons = [];
  const k = scale * dpr;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const biome = BIOMES[G.biomeIdx % 3];
  let shx = 0, shy = 0;
  if (!RM && state === 'play' && G.stumble > 0) { shx = Math.sin(T * 80) * 8 * G.stumble; shy = Math.cos(T * 70) * 6 * G.stumble; }
  ctx.save(); ctx.translate(shx, shy);
  drawBackground(ctx, state === 'title' ? 'kitchen' : biome, G.dist, T);
  if (state === 'title') { ctx.restore(); renderTitle(); return; }
  for (const it of G.items) {
    const a = it.got ? 1 - it.t / .4 : 1, s = it.got ? .45 + it.t * 1.5 : .45, yy = it.y + Math.sin(T * 5 + it.x * .02) * 4 - (it.got ? it.t * 80 : 0);
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(it.x, yy, 30, 0, TAU); ctx.fillStyle = radial(ctx, it.x, yy, 34, [[0, '#FFE7A855'], [1, '#FFE7A800']]); ctx.fill();
    drawDish(ctx, it.kind, it.x, yy, s); ctx.globalAlpha = 1;
  }
  const R = 210, mbx = lerp(-230, BX - 160, clamp(G.danger)) + (state === 'over' ? easeOut(G.caughtT / .5) * 120 : 0);
  G.obs.forEach(o => drawObstacle(ctx, o));
  const hgt = GROUND - G.by; ell(ctx, BX, GROUND + 2, 60 * (1 - clamp(hgt / 500) * .5), 8); fillS(ctx, '#200C05', .3 * (1 - clamp(hgt / 500)));
  if (state === 'over') {
    const u = G.caughtT;
    drawCheese(ctx, lerp(-400, -60, easeOut((u - 1) / 1.2)), GROUND, 320, u * 2);
    drawMeatball(ctx, mbx, GROUND, R, G.mbRoll + u * 2, T, u > 1.2 ? 'scared' : 'look');
    drawBuddy(ctx, { x: BX + 40, y: GROUND - Math.max(0, Math.sin(Math.min(u, .6) * 5)) * 60, s: BS, t: T, facing: u > 1.3 ? -.6 : .5, eyes: 'panic', mouth: 'scream', legs: 'stand', arms: 'up', steam: 'jet', lid: 20, look: [u > 1.3 ? -1 : 0, 0] });
  } else {
    drawMeatball(ctx, mbx, GROUND - Math.abs(Math.sin(T * 9)) * 4, R, G.mbRoll, T);
    drawBuddy(ctx, buddyPose());
  }
  G.popups.forEach(p => { ctx.globalAlpha = 1 - p.t / .9; text(ctx, p.s, p.x, p.y - p.t * 60, p.s === '!' ? 54 : 26, p.col); ctx.globalAlpha = 1; });
  if (!lowQ && !RM && state === 'play') for (let i = 0; i < 8; i++) { const y = (i * 137) % 700 + 60, x = VW - ((T * (900 + i * 120) + i * 300) % (VW + 300)); line(ctx, x, y, x + 80 + i * 10, y, PAL.cream, 3, .15); }
  ctx.restore();
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,243,208,${(G.flash / .45) ** 2 * (RM ? .25 : .9)})`; ctx.fillRect(0, 0, VW, VH); }
  ctx.fillStyle = radial(ctx, VW / 2, VH * .45, VH * .78, [[0, 'rgba(0,0,0,0)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(20,8,16,.5)']]); ctx.fillRect(0, 0, VW, VH);
  renderHUD();
  if (state === 'play' || state === 'countdown') renderControls();
  if (G.tutMsg && state === 'play') renderTutorial();
  if (state === 'paused') renderPause();
  if (state === 'countdown') { const n = Math.ceil(countdown / .8); ctx.fillStyle = 'rgba(36,25,30,.35)'; ctx.fillRect(0, 0, VW, VH); text(ctx, String(n), VW / 2, VH * .4, 120 + 20 * (countdown % .8), PAL.saffron); }
  if (state === 'over') renderOver();
  if (state === 'error') renderError();
}
function renderHUD() {
  rr(ctx, 16, 18, 190, 62, 31); fillS(ctx, PAL.plum, .8);
  logoMark(ctx, 48, 50, .9, PAL.saffron);
  text(ctx, String(Math.floor(G.score)), 76, 51, 30, PAL.cream, 'left');
  rr(ctx, 16, 88, 190, 40, 20); fillS(ctx, PAL.plum, .7);
  for (let i = 0; i < 3; i++) heart(ctx, 42 + i * 34, 108, 1.1, i < G.lives);
  drawDish(ctx, 'kofte', 152, 107, .22); text(ctx, String(G.dishes), 172, 108, 18, PAL.saffronLt, 'left');
  if (state === 'play' || state === 'countdown') {
    roundBtn('pause', VW - 44, 50, 28, iconPause, pauseGame);
  }
}
function renderControls() {
  const y = Math.min(VH - 96, GROUND + 110);
  roundBtn('slide', 78, y, 50, arrow(false), slide, pressed.slide > 0);
  roundBtn('jump', VW - 78, y, 50, arrow(true), jump, pressed.jump > 0);
}
function renderTutorial() {
  const a = G.tutMsgT > 0 ? clamp(G.tutMsgT / .4) : 1;
  ctx.globalAlpha = a;
  ctx.font = `800 24px ${FONT}`; const w = Math.min(VW - 40, ctx.measureText(G.tutMsg).width + 56);
  rr(ctx, VW / 2 - w / 2, 180, w, 64, 32); fillS(ctx, PAL.cream); strokeS(ctx, OUT, 3);
  text(ctx, G.tutMsg, VW / 2, 213, w < VW - 40 ? 24 : 19, PAL.plum);
  if (G.timeScale < 1) {   // pulsing finger toward the right button
    const isJump = G.tut === 1, bx = isJump ? VW - 78 : 78, by = Math.min(VH - 96, GROUND + 110);
    const p = .5 + .5 * Math.sin(T * 8);
    ctx.beginPath(); ctx.arc(bx, by, 50 + 16 * p, 0, TAU); strokeS(ctx, PAL.saffronLt, 5, 1 - p * .6);
  }
  ctx.globalAlpha = 1;
}
function renderTitle() {
  const t = T;
  drawMeatball(ctx, -40, GROUND, 230, 0, t, 'sleep');
  const bob = Math.abs(Math.sin(t * 3)) * 14;
  drawBuddy(ctx, { x: VW * .62, y: GROUND - bob, s: .26, t, eyes: Math.sin(t * .9) > .97 ? 'open' : 'happy', mouth: 'smile', legs: 'stand', arms: 'idle', steam: 'idle', sy: 1 + bob / 300 });
  ctx.fillStyle = linear(ctx, 0, 0, 0, 520, [[0, 'rgba(36,25,30,.94)'], [1, 'rgba(36,25,30,0)']]); ctx.fillRect(0, 0, VW, 520);
  roundBtn('close', 44, 46, 26, iconClose, backToMenu);
  roundBtn('sound', VW - 44, 46, 26, iconSound, toggleSound);
  logoMark(ctx, VW / 2, 110, 1.8, PAL.saffron);
  text(ctx, 'CHEF BUDDY', VW / 2, 170, 30, PAL.saffron);
  text(ctx, STR.sub, VW / 2, 218, 46, PAL.cream);
  if (CONFIG.restaurant) text(ctx, CONFIG.restaurant, VW / 2, 262, 20, PAL.saffronLt, 'center', 600);
  const p = .5 + .5 * Math.sin(t * 4);
  ctx.save(); ctx.translate(VW / 2, 340); ctx.scale(1 + .03 * p, 1 + .03 * p); ctx.translate(-VW / 2, -340);
  pillBtn('play', VW / 2, 306, 340, 68, '▶  ' + STR.tap, true, start); ctx.restore();
  // how-to cards
  [[VW / 2 - 118, arrow(true), STR.how1.split('·')[0].trim()], [VW / 2 + 118, arrow(false), STR.how2]].forEach(([x, ic, lab]) => {
    rr(ctx, x - 108, 398, 216, 64, 18); fillS(ctx, PAL.plum, .75);
    ctx.beginPath(); ctx.arc(x - 76, 430, 20, 0, TAU); fillS(ctx, PAL.bord); ctx.save(); ctx.translate(x - 76, 430); ctx.scale(.6, .6); ic(); ctx.restore();
    text(ctx, lab, x + 14, 431, 16, PAL.cream, 'center', 700);
  });
  if (best) { rr(ctx, VW / 2 - 90, VH - 90, 180, 44, 22); fillS(ctx, PAL.plum, .8); text(ctx, `${STR.best}: ${best}`, VW / 2, VH - 67, 20, PAL.saffronLt); }
}
function renderPause() {
  ctx.fillStyle = 'rgba(36,25,30,.82)'; ctx.fillRect(0, 0, VW, VH);
  text(ctx, STR.paused, VW / 2, 230, 50, PAL.saffron);
  pillBtn('resume', VW / 2, 300, 300, 68, '▶  ' + STR.resume, true, resumeGame);
  pillBtn('restart', VW / 2, 390, 260, 52, STR.restart, false, start);
  pillBtn('snd', VW / 2, 458, 260, 52, `${STR.sound}: ${musicOn ? STR.on : STR.off}`, false, () => { toggleSound(); audioInit(); });
  pillBtn('vib', VW / 2, 526, 260, 52, `${STR.vibration}: ${vibOn ? STR.on : STR.off}`, false, toggleVib);
  pillBtn('menu', VW / 2, 594, 260, 52, STR.menu, false, backToMenu);
}
function renderOver() {
  const u = clamp(G.caughtT / .5);
  ctx.fillStyle = `rgba(36,25,30,${.78 * u})`; ctx.fillRect(0, 0, VW, 640);
  ctx.save(); ctx.translate(VW / 2, 140); const s = easeOut(u); ctx.scale(s, s);
  text(ctx, STR.caught, 0, 0, 58, PAL.saffron); ctx.restore();
  if (G.caughtT > 1.3) { ctx.globalAlpha = clamp((G.caughtT - 1.3) / .4); text(ctx, STR.twist, VW / 2, 198, 19, PAL.cream, 'center', 600); ctx.globalAlpha = 1; }
  if (G.caughtT > .5) {
    ctx.globalAlpha = clamp((G.caughtT - .5) / .3);
    rr(ctx, VW / 2 - 170, 236, 340, 150, 24); fillS(ctx, PAL.cream); strokeS(ctx, OUT, 3);
    text(ctx, STR.score.toUpperCase(), VW / 2, 264, 16, PAL.bord); text(ctx, String(Math.floor(G.score)), VW / 2, 306, 50, PAL.plum);
    text(ctx, `${Math.floor(G.dist / 40)} ${STR.m}  ·  ${G.dishes} ${STR.dishes}`, VW / 2, 344, 17, PAL.bord, 'center', 700);
    text(ctx, newBest ? STR.newBest : `${STR.best}: ${best}`, VW / 2, 368, 16, newBest ? PAL.tomato : PAL.bord);
    if (breakCardActive()) {
      rr(ctx, VW / 2 - 170, 404, 340, 120, 24); fillS(ctx, PAL.bord); strokeS(ctx, PAL.cream, 2);
      text(ctx, STR.breakT, VW / 2, 438, 24, PAL.saffron); text(ctx, STR.breakB, VW / 2, 472, 17, PAL.cream, 'center', 600);
      pillBtn('menu', VW / 2, 540, 300, 64, STR.menu, true, backToMenu);
      pillBtn('again2', VW / 2, 620, 240, 50, STR.oneMore, false, () => { breakShown = true; sessionPlay = 0; start(); });
    } else if (G.caughtT > .9) {
      pillBtn('again', VW / 2, 412, 300, 68, '↻  ' + STR.again, true, start);
      pillBtn('menu', VW / 2, 498, 240, 50, STR.menu, false, backToMenu);
    }
    ctx.globalAlpha = 1;
  }
}
function renderError() {
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  ctx.fillStyle = PAL.plum; ctx.fillRect(0, 0, VW, VH);
  text(ctx, STR.oops, VW / 2, VH * .4, 32, PAL.saffron); text(ctx, STR.tapRestart, VW / 2, VH * .4 + 50, 20, PAL.cream, 'center', 600);
}

// ============================================================================ LOOP (crash-safe)
let last = performance.now();
let animation;
window.addEventListener('pagehide', () => {
  cancelAnimationFrame(animation);
  if (AC && AC.state !== 'closed') AC.close().catch(() => {});
});
function frame(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
  try {
    update(dt); render();
  } catch (e) {
    console.error(e); errCount++;
    if (errCount > 20 && state !== 'error') { state = 'error'; post('error'); }
  }
  animation = requestAnimationFrame(frame);
}
const _resize = resize;
resize = function () { _resize(); if (lowQ && dpr > 1) { dpr = 1; const w = Math.round(VW * scale), h = Math.round(VH * scale); cv.width = w; cv.height = h; bgCache = {}; } };
window.removeEventListener('resize', _resize); window.addEventListener('resize', () => resize());
newGame();
resize();
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => { bgCache = {}; });
render();
animation = requestAnimationFrame(frame);
post('ready');
window.__cb = { get state() { return state; }, get G() { return G; }, start, jump, slide, pauseGame, resumeGame };
