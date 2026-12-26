// GIANTBACK — every bell you ring tilts the whole world.
// One rule runs everything: ring a bell-tower and the sleeping giant stirs
// one limb, the back tilts 90 degrees, and downhill changes for everyone —
// rivers reverse, loose crates roll, your cart drifts, bridges slide open
// or shut. Walk the errands, or ride the tilt.
import { buildWorld, errandAt, WORLD_W, WORLD_H, ERRAND_COUNT, LANDMARK_COUNT, BELL_COUNT } from './world-on-a-back.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const world = buildWorld();
const TILTS = [
  { name: 'SOUTH', dx: 0, dy: 1, arrow: '▼' },
  { name: 'WEST', dx: -1, dy: 0, arrow: '◀' },
  { name: 'NORTH', dx: 0, dy: -1, arrow: '▲' },
  { name: 'EAST', dx: 1, dy: 0, arrow: '▶' },
];

const S = {
  t: 0, tilt: 0, bells: 0, salt: 24, done: 0, errandN: 3,
  carrying: false, banner: '', bannerT: 0, demo: true,
  player: { x: 400, y: 340, vx: 0, vy: 0, face: 1, step: 0 },
  cart: { x: 470, y: 380, vx: 0, vy: 0, ridden: false },
  cam: { x: 0, y: 0 }, keys: {}, log: ['You wake on Ribcage Flats. The ground breathes.'],
};
let errand = errandAt(S.errandN, world);

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function say(msg) { S.log.unshift(msg); S.log = S.log.slice(0, 4); }
function banner(msg) { S.banner = msg; S.bannerT = 3.2; }

let audio = null;
function tone(f, d = 0.18, type = 'sine', g = 0.12) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), gn = audio.createGain();
    o.type = type; o.frequency.value = f;
    gn.gain.setValueAtTime(g, audio.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + d);
    o.connect(gn).connect(audio.destination); o.start(); o.stop(audio.currentTime + d);
  } catch (e) { /* silent world is fine */ }
}

// THE RULE: ringing any bell stirs that district's limb and rotates downhill.
function ringBell(lm) {
  S.tilt = (S.tilt + 1) % 4;
  S.bells++;
  const d = world.districts[lm.district];
  const T = TILTS[S.tilt];
  banner(`🔔 ${lm.name} rings — the giant stirs its ${d.limb}. The world tilts ${T.name} ${T.arrow}`);
  say(`Downhill is now ${T.name}. Rivers reverse, crates roll, bridges slide.`);
  world.crates.forEach(c => { c.vx += T.dx * 130; c.vy += T.dy * 130; });
  if (!S.cart.ridden) { S.cart.vx += T.dx * 90; S.cart.vy += T.dy * 90; }
  tone(196, 0.7, 'sine', 0.2); tone(294, 0.5, 'sine', 0.1);
}

function interact() {
  const p = S.player;
  if (dist(p, S.cart) < 46) {
    S.cart.ridden = !S.cart.ridden;
    say(S.cart.ridden ? 'You climb into the tilt-cart. It loves downhill.' : 'You hop off the tilt-cart.');
    tone(520, 0.1, 'triangle'); return;
  }
  const tower = world.landmarks.find(l => l.kind === 'tower' && dist(p, l) < 58);
  if (tower) return ringBell(tower);
  if (!S.carrying && dist(p, errand.giver) < 52) {
    S.carrying = true;
    say(`Picked up ${errand.burden}.`);
    banner(`Carrying ${errand.burden} → ${errand.dest.name}`);
    tone(660, 0.12, 'triangle'); return;
  }
  if (S.carrying && dist(p, errand.dest) < 58) {
    S.carrying = false; S.done++; S.salt += errand.reward;
    banner(`Delivered! +${errand.reward} salt · errands done ${S.done}`);
    say(`${errand.dest.name} pays ${errand.reward} salt. The giant snores on.`);
    S.errandN = (S.errandN + 7) % ERRAND_COUNT;
    errand = errandAt(S.errandN, world);
    tone(784, 0.15, 'triangle'); tone(1046, 0.2, 'triangle');
  }
}

addEventListener('keydown', e => {
  S.keys[e.key.toLowerCase()] = true;
  if (S.demo) { S.demo = false; say('You take the road yourself. WASD walk · E use · F cart.'); }
  if (e.key.toLowerCase() === 'e' || e.key.toLowerCase() === 'f') interact();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = false; });
cv.addEventListener('pointerdown', e => {
  if (S.demo) S.demo = false;
  const r = cv.getBoundingClientRect();
  const wx = S.cam.x + (e.clientX - r.left) * (cv.width / r.width);
  const wy = S.cam.y + (e.clientY - r.top) * (cv.height / r.height);
  S.clickTarget = { x: wx, y: wy };
});

function objectivePoint() {
  return S.carrying ? errand.dest : errand.giver;
}

function step(dt) {
  S.t += dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  const p = S.player, T = TILTS[S.tilt];
  let mx = 0, my = 0;
  if (S.demo) {
    // Attract mode: the game plays itself from the first frame, walking the
    // current errand and ringing the first tower it passes. Any key takes over.
    const o = objectivePoint();
    const tower = world.landmarks.find(l => l.kind === 'tower' && dist(p, l) < 54);
    if (tower && S.t > 4 && !S.demoRang) { S.demoRang = true; ringBell(tower); }
    if (dist(p, o) < 48) interact();
    mx = Math.sign(o.x - p.x); my = Math.sign(o.y - p.y);
    if (Math.abs(o.x - p.x) < 8) mx = 0;
    if (Math.abs(o.y - p.y) < 8) my = 0;
  } else {
    if (S.keys['a'] || S.keys['arrowleft']) mx -= 1;
    if (S.keys['d'] || S.keys['arrowright']) mx += 1;
    if (S.keys['w'] || S.keys['arrowup']) my -= 1;
    if (S.keys['s'] || S.keys['arrowdown']) my += 1;
    if (!mx && !my && S.clickTarget) {
      const dx = S.clickTarget.x - p.x, dy = S.clickTarget.y - p.y;
      if (Math.hypot(dx, dy) > 14) { mx = Math.sign(dx); my = Math.sign(dy); }
    }
  }
  const sprint = S.keys['shift'] ? 1.55 : 1;
  const speed = (S.cart.ridden ? 265 : 185) * sprint;
  const len = Math.hypot(mx, my) || 1;
  // Downhill drift: the tilt always pulls, harder in the cart.
  const drift = S.cart.ridden ? 95 : 26;
  p.vx = (mx / len) * speed * (mx || my ? 1 : 0) + T.dx * drift;
  p.vy = (my / len) * speed * (mx || my ? 1 : 0) + T.dy * drift;
  p.x = clamp(p.x + p.vx * dt, 30, WORLD_W - 30);
  p.y = clamp(p.y + p.vy * dt, 30, WORLD_H - 30);
  if (mx) p.face = Math.sign(mx);
  if (mx || my) p.step += dt * 9;
  if (S.cart.ridden) { S.cart.x = p.x; S.cart.y = p.y + 16; }
  else {
    S.cart.vx *= 0.94; S.cart.vy *= 0.94;
    S.cart.x = clamp(S.cart.x + (S.cart.vx + T.dx * 14) * dt, 30, WORLD_W - 30);
    S.cart.y = clamp(S.cart.y + (S.cart.vy + T.dy * 14) * dt, 30, WORLD_H - 30);
  }
  world.crates.forEach(c => {
    c.vx = c.vx * 0.96 + T.dx * 22 * dt; c.vy = c.vy * 0.96 + T.dy * 22 * dt;
    c.x = clamp(c.x + c.vx * dt, 24, WORLD_W - 24);
    c.y = clamp(c.y + c.vy * dt, 24, WORLD_H - 24);
  });
  world.givers.forEach(g => {
    g.x = g.homeX + Math.sin(S.t * 0.35 + g.phase) * 46;
    g.y = g.homeY + Math.cos(S.t * 0.27 + g.phase) * 34;
    g.mood = g === errand.giver ? (S.carrying ? 'watching you go' : 'has an errand!') : 'waiting';
  });
  S.cam.x = clamp(p.x - cv.width / 2, 0, Math.max(0, WORLD_W - cv.width));
  S.cam.y = clamp(p.y - cv.height / 2, 0, Math.max(0, WORLD_H - cv.height));
}

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(s, x, y, size = 14, color = '#fff', bold = false, align = 'left') {
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawWorld() {
  const { x: cx, y: cy } = S.cam;
  world.districts.forEach(d => {
    ctx.fillStyle = d.ground;
    ctx.fillRect(d.x - cx, d.y - cy, d.w, d.h);
    ctx.strokeStyle = 'rgba(40,50,25,.35)'; ctx.lineWidth = 3;
    ctx.strokeRect(d.x - cx, d.y - cy, d.w, d.h);
    text(d.name.toUpperCase(), d.x - cx + 16, d.y - cy + 30, 17, 'rgba(255,255,240,.75)', true);
    text(`the ${d.limb}`, d.x - cx + 16, d.y - cy + 50, 12, 'rgba(255,255,240,.55)');
  });
  // roads
  ctx.strokeStyle = '#c9b078'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  world.roads.forEach(([a, b]) => {
    ctx.beginPath(); ctx.moveTo(a.cx - cx, a.cy - cy); ctx.lineTo(b.cx - cx, b.cy - cy); ctx.stroke();
  });
  // route ribbon to the objective
  const o = objectivePoint();
  ctx.strokeStyle = 'rgba(255,214,64,.9)'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
  ctx.lineDashOffset = -S.t * 40;
  ctx.beginPath(); ctx.moveTo(S.player.x - cx, S.player.y - cy); ctx.lineTo(o.x - cx, o.y - cy); ctx.stroke();
  ctx.setLineDash([]);
  // river, flow arrows point downhill — they flip when the world tilts
  const T = TILTS[S.tilt];
  ctx.strokeStyle = '#4a90c2'; ctx.lineWidth = 30; ctx.lineJoin = 'round';
  ctx.beginPath();
  world.river.forEach(([x, y], i) => i ? ctx.lineTo(x - cx, y - cy) : ctx.moveTo(x - cx, y - cy));
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 1; i < world.river.length; i += 2) {
    const [x, y] = world.river[i];
    const fx = x - cx + Math.sin(S.t * 2 + i) * 4, fy = y - cy;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.atan2(T.dy, T.dx));
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  text(`river flows ${T.name} ${T.arrow}`, 190 - cx, 800 - cy, 13, '#dff2ff', true);
  // props
  world.props.forEach(pr => {
    const x = pr.x - cx, y = pr.y - cy;
    if (x < -40 || y < -40 || x > cv.width + 40 || y > cv.height + 40) return;
    if (pr.tree) {
      ctx.fillStyle = '#5d4326'; ctx.fillRect(x - 3, y, 6, 12);
      ctx.fillStyle = '#3e6b35'; ctx.beginPath(); ctx.arc(x, y - 6, pr.r, 0, 7); ctx.fill();
      ctx.fillStyle = '#4d8143'; ctx.beginPath(); ctx.arc(x - pr.r * 0.35, y - pr.r * 0.5, pr.r * 0.6, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#9a958a'; ctx.beginPath(); ctx.arc(x, y, pr.r * 0.55, 0, 7); ctx.fill();
    }
  });
  // crates, rolling with the tilt
  world.crates.forEach(c => {
    const x = c.x - cx, y = c.y - cy;
    ctx.fillStyle = `hsl(${28 + c.hue * 24} 45% 42%)`;
    ctx.fillRect(x - 9, y - 9, 18, 18);
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.strokeRect(x - 9, y - 9, 18, 18);
    ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9); ctx.stroke();
  });
  // landmarks
  world.landmarks.forEach(l => {
    const x = l.x - cx, y = l.y - cy;
    if (x < -90 || y < -90 || x > cv.width + 90 || y > cv.height + 90) return;
    if (l.kind === 'tower') {
      ctx.fillStyle = '#8a7a5c'; ctx.fillRect(x - 16, y - 52, 32, 56);
      ctx.fillStyle = '#b0483e'; ctx.beginPath(); ctx.moveTo(x - 22, y - 52); ctx.lineTo(x, y - 84); ctx.lineTo(x + 22, y - 52); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4c542'; ctx.beginPath(); ctx.arc(x, y - 40, 10 + Math.sin(S.t * 3 + l.x) * 1.5, 0, 7); ctx.fill();
      text('🔔 E', x, y - 92, 13, '#fff', true, 'center');
    } else if (l.kind === 'market') {
      ctx.fillStyle = '#a86a3c'; ctx.fillRect(x - 30, y - 14, 60, 26);
      ['#c94f4f', '#e8e0cc', '#4f7dc9'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x - 30 + i * 20, y - 30, 20, 16); });
    } else {
      ctx.fillStyle = '#cfc8b8'; ctx.fillRect(x - 8, y - 44, 16, 48);
      ctx.fillStyle = '#7a6a9c'; ctx.beginPath(); ctx.arc(x, y - 52, 13, 0, 7); ctx.fill();
      text('💤', x + 16, y - 58 + Math.sin(S.t * 1.6 + l.y) * 3, 15, '#fff', false, 'center');
    }
    const isDest = S.carrying && errand.dest === l;
    if (isDest) {
      ctx.strokeStyle = '#ffd640'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y - 20, 44 + Math.sin(S.t * 4) * 5, 0, 7); ctx.stroke();
      text('★ DELIVER HERE', x, y - 78, 14, '#ffd640', true, 'center');
    }
    text(l.name, x, y + 28, 13, '#fffbe8', true, 'center');
  });
  // givers
  world.givers.forEach(g => {
    const x = g.x - cx, y = g.y - cy;
    if (x < -80 || y < -80 || x > cv.width + 80 || y > cv.height + 80) return;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 14, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6a4a8c'; ctx.fillRect(x - 8, y - 12, 16, 24);
    ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(x, y - 20, 9, 0, 7); ctx.fill();
    if (g === errand.giver && !S.carrying) text('!', x, y - 38 + Math.sin(S.t * 4) * 3, 22, '#ffd640', true, 'center');
    text(g.name, x, y + 30, 12, '#fff', true, 'center');
    text(g.mood, x, y + 45, 11, 'rgba(255,255,255,.8)', false, 'center');
  });
  // cart
  const kx = S.cart.x - cx, ky = S.cart.y - cy;
  ctx.fillStyle = '#7a5230'; ctx.fillRect(kx - 24, ky - 12, 48, 22);
  ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(kx - 4, ky - 12); ctx.lineTo(kx - 4, ky - 44); ctx.lineTo(kx + 22, ky - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  [-15, 15].forEach(o => { ctx.beginPath(); ctx.arc(kx + o, ky + 13, 8, 0, 7); ctx.fill(); });
  if (!S.cart.ridden) text('tilt-cart · F to ride', kx, ky + 38, 12, '#fff', true, 'center');
  // player
  const p = S.player, px = p.x - cx, py = p.y - cy;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(px, py + 16, 14, 5, 0, 0, 7); ctx.fill();
  const bob = Math.abs(Math.sin(p.step)) * 3;
  ctx.fillStyle = '#c94f4f'; ctx.fillRect(px - 9, py - 14 - bob, 18, 26);
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(px, py - 24 - bob, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#f4c542'; ctx.fillRect(px - 12, py - 34 - bob, 24, 6);
  if (S.carrying) { ctx.fillStyle = '#a86a3c'; ctx.fillRect(px + 10 * p.face - 8, py - 26 - bob, 16, 14); }
  text('YOU · bell-runner', px, py + 34, 12, '#ffd640', true, 'center');
}

function drawHud() {
  const W = cv.width, T = TILTS[S.tilt];
  ctx.fillStyle = 'rgba(24,28,18,.88)'; ctx.fillRect(0, 0, W, 46);
  text('GIANTBACK — every bell you ring tilts the whole world', 14, 29, 17, '#ffd640', true);
  text(`🧂 salt ${S.salt}   📦 errands ${S.done}/${ERRAND_COUNT}   🔔 bells ${S.bells}/${BELL_COUNT}   📍 landmarks ${LANDMARK_COUNT}`, W - 14, 29, 15, '#fff', true, 'right');
  // tilt compass
  rr(14, 56, 196, 74, 10); ctx.fillStyle = 'rgba(24,28,18,.85)'; ctx.fill();
  text('THE WORLD TILTS', 26, 78, 12, '#cfe3b8', true);
  text(`${T.arrow} ${T.name}`, 26, 108, 30, '#ffd640', true);
  text('downhill for everyone', 112, 108, 12, '#fff');
  // objective
  rr(14, cv.height - 104, 640, 92, 10); ctx.fillStyle = 'rgba(24,28,18,.87)'; ctx.fill();
  const o = objectivePoint();
  const here = world.districts[clamp(((S.player.y / 550) | 0) * 4 + ((S.player.x / 640) | 0), 0, 11)];
  text(`TASK · errand #${S.errandN + 1} of ${ERRAND_COUNT}   ·   you are in ${here.name}   ·   ${Math.round(dist(S.player, o))} paces`, 28, cv.height - 78, 13, '#ffd640', true);
  text(S.carrying ? `Carry ${errand.burden} to ${errand.dest.name}. Ring a bell if the road fights you.`
                  : errand.text, 28, cv.height - 54, 14, '#fff');
  text(S.log[0] || '', 28, cv.height - 30, 12, '#cfe3b8');
  text(S.demo ? '▶ attract mode — press WASD to take over · E ring bell / talk · F ride cart · Shift sprint'
              : 'WASD walk · click to walk · E ring bell / talk / deliver · F ride tilt-cart · Shift sprint',
    W / 2, cv.height - 10, 12, 'rgba(255,255,255,.85)', false, 'center');
  if (S.bannerT > 0) {
    rr(W / 2 - 430, 56, 860, 44, 12); ctx.fillStyle = 'rgba(90,40,20,.92)'; ctx.fill();
    text(S.banner, W / 2, 85, 16, '#ffe9b0', true, 'center');
  }
  drawMinimap(W - 286, 56);
}

function drawMinimap(x, y) {
  const w = 272, h = 178, sx = w / WORLD_W, sy = h / WORLD_H;
  rr(x - 6, y - 6, w + 12, h + 30, 10); ctx.fillStyle = 'rgba(24,28,18,.88)'; ctx.fill();
  text('MAP OF THE BACK · 12 districts', x, y + h + 18, 11, '#cfe3b8', true);
  world.districts.forEach(d => {
    ctx.fillStyle = d.ground;
    ctx.fillRect(x + d.x * sx, y + d.y * sy, d.w * sx, d.h * sy);
  });
  ctx.strokeStyle = '#4a90c2'; ctx.lineWidth = 3; ctx.beginPath();
  world.river.forEach(([rx, ry], i) => i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy));
  ctx.stroke();
  world.landmarks.forEach(l => {
    ctx.fillStyle = l.kind === 'tower' ? '#f4c542' : l.kind === 'market' ? '#e88a4f' : '#b8a8e8';
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 3, 0, 7); ctx.fill();
  });
  const o = objectivePoint();
  ctx.strokeStyle = '#ffd640'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x + S.player.x * sx, y + S.player.y * sy);
  ctx.lineTo(x + o.x * sx, y + o.y * sy); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#ffd640'; ctx.beginPath(); ctx.arc(x + o.x * sx, y + o.y * sy, 6, 0, 7); ctx.fill();
  text('★', x + o.x * sx, y + o.y * sy + 4, 11, '#5a3a00', true, 'center');
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + S.player.x * sx, y + S.player.y * sy, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c94f4f'; ctx.lineWidth = 2; ctx.stroke();
  const T = TILTS[S.tilt];
  text(`tilt ${T.arrow}`, x + w - 4, y + h + 18, 12, '#ffd640', true, 'right');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt);
  drawWorld();
  drawHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
