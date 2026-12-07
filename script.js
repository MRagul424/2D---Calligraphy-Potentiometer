"use strict";
/* G0806 - CALLIGRAPHY POTENTIOMETER - CHROME NEON EDITION */

const $ = id => document.getElementById(id);
const canvas = $("gameCanvas"), ctx = canvas.getContext("2d");
const W = 1100, H = 600, OFF = 50, CX = 500, CY = 300, TS = 220, TE = 780, TY = 420; // content is 1000 wide, centred inside the wider canvas
canvas.width = W; canvas.height = H;

const LV = {
  1: { time: 90, hold: 3, tol: .25, targets: [5], bonus: 10 },
  2: { time: 75, hold: 2, tol: .18, targets: [7, 3, 8], bonus: 15 }
};
const KEY = "g0806_v3_level2_unlocked";
const C = { cyan: "#19d3ff", ice: "#5ef5ff", amber: "#ffb020", red: "#ff5a4a", green: "#4effc3", text: "#eaf6ff", muted: "#8fb0c8" };

/* ---------- DOM ---------- */
const UI = {};
["levelDisplay","scoreDisplay","timeDisplay","accuracyDisplay","missionText","connectionStatus","motorAStatus","motorBStatus",
"wiperStatus","precisionMeter","precisionValue","voltageA","voltageB","targetVoltageDisplay","progressBar","progressText",
"instructionText","gameState","headerStatus","menuOverlay","levelSelectOverlay","settingsOverlay","instructionsOverlay",
"pauseOverlay","resultOverlay","startButton","menuLevelButton","settingsButton","instructionsButton","menuSoundButton",
"settingsSoundButton","resetProgressButton","settingsBackButton","instructionsBackButton","chooseLevelOne","chooseLevelTwo",
"levelSelectBackButton","pauseButton","resumeButton","restartButton","soundButton","hintButton","mainMenuButton",
"pauseMenuButton","nextButton","resultMenuButton","resultIcon","resultTitle","resultMessage","finalScore","menuLevelInfo"
].forEach(id => UI[id] = $(id));
const on = (el, fn) => el && el.addEventListener("click", e => { e.preventDefault(); fn(); });

/* ---------- Level 2 lock (saved in browser) ---------- */
let mem = false;
const unlocked = () => { try { return mem || sessionStorage.getItem(KEY) === "1"; } catch (e) { return mem; } };
const unlock = () => { mem = true; try { sessionStorage.setItem(KEY, "1"); } catch (e) {} refreshLevels(); };
const relock = () => { mem = false; try { sessionStorage.removeItem(KEY); } catch (e) {} selected = 1; refreshLevels(); reset(1); };

/* ---------- State ---------- */
const g = {
  level: 1, running: false, paused: false, done: false, failed: false, score: 0, time: 90,
  pos: .2, vA: 8, vB: 2, target: 5, stage: 0, stable: 0, adj: false, acc: 0, reached: false,
  sound: true, t: 0, last: 0, parts: [], amb: [], flash: 0, err: 0, hint: 0, banner: "", bl: 0, rotA: 0, rotB: 0
};
let selected = 1, drag = null, actx = null;

/* ---------- Circuit traces (left side, mirrored for right) ---------- */
const TR = [
  [[0,90],[120,90],[170,140],[320,140]], [[0,200],[90,200],[140,250],[230,250]],
  [[0,330],[110,330],[160,380],[200,380]], [[0,450],[70,450],[110,490],[110,560]]
];
const TRACES = [];
TR.forEach(t => { TRACES.push(t); TRACES.push(t.map(([x, y]) => [W - x, y])); });
TRACES.forEach(t => { t.len = 0; for (let i = 1; i < t.length; i++) t.len += Math.hypot(t[i][0]-t[i-1][0], t[i][1]-t[i-1][1]); });
function along(t, f) {
  let d = f * t.len;
  for (let i = 1; i < t.length; i++) {
    const a = t[i-1], b = t[i], l = Math.hypot(b[0]-a[0], b[1]-a[1]);
    if (d <= l) return [a[0] + (b[0]-a[0]) * d / l, a[1] + (b[1]-a[1]) * d / l];
    d -= l;
  }
  return t[t.length-1];
}
for (let i = 0; i < 40; i++) g.amb.push({ x: Math.random()*W, y: Math.random()*H, s: 1 + Math.random()*2, v: .2 + Math.random()*.5, p: Math.random()*6.28 });

/* ---------- Canvas helpers ---------- */
function rr(x, y, w, h, r, f, s, lw = 1.5) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (f) { ctx.fillStyle = f; ctx.fill(); }
  if (s) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.stroke(); }
}
function txt(t, x, y, size, color, font = "Rajdhani", align = "center") {
  ctx.fillStyle = color; ctx.font = `700 ${size}px "${font}", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(t, x, y);
}
function line(x1, y1, x2, y2, color, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}
function circ(x, y, r, f, s, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (f) { ctx.fillStyle = f; ctx.fill(); }
  if (s) { ctx.strokeStyle = s; ctx.lineWidth = lw; ctx.stroke(); }
}

/* ---------- Drawing ---------- */
function drawBackground() {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#04101f"); bg.addColorStop(.5, "#071c33"); bg.addColorStop(1, "#020812");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(25,211,255,.06)"; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) line(x, 0, x, H, "rgba(25,211,255,.06)", 1);
  for (let y = 0; y < H; y += 40) line(0, y, W, y, "rgba(25,211,255,.06)", 1);

  TRACES.forEach((t, i) => {
    ctx.beginPath(); ctx.moveTo(t[0][0], t[0][1]);
    for (let k = 1; k < t.length; k++) ctx.lineTo(t[k][0], t[k][1]);
    ctx.strokeStyle = "rgba(25,211,255,.3)"; ctx.lineWidth = 2; ctx.stroke();
    const e = t[t.length-1]; circ(e[0], e[1], 5, "#031322", C.cyan, 2);
    for (let k = 0; k < 2; k++) {
      const p = along(t, ((g.t * .00035) + k * .5 + i * .13) % 1);
      ctx.save(); ctx.shadowColor = C.ice; ctx.shadowBlur = 12; circ(p[0], p[1], 3, C.ice); ctx.restore();
    }
  });

  g.amb.forEach(p => {
    p.y -= p.v * .5; p.x += Math.sin(g.t * .001 + p.p) * .2;
    if (p.y < 20) { p.y = H - 20; p.x = Math.random() * W; }
    ctx.globalAlpha = .2 + (Math.sin(g.t * .002 + p.p) + 1) * .2; circ(p.x, p.y, p.s, C.ice); ctx.globalAlpha = 1;
  });

  // chamfered neon frame
  ctx.save(); ctx.shadowColor = C.cyan; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(40,14); ctx.lineTo(W-40,14); ctx.lineTo(W-14,40); ctx.lineTo(W-14,560);
  ctx.lineTo(W-40,586); ctx.lineTo(40,586); ctx.lineTo(14,560); ctx.lineTo(14,40); ctx.closePath();
  ctx.strokeStyle = "rgba(25,211,255,.8)"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  ctx.strokeStyle = C.amber; ctx.lineWidth = 3;
  [[14,70,14,40,40,14,70,14],[W-70,14,W-40,14,W-14,40,W-14,70],[14,530,14,560,40,586,70,586],[W-70,586,W-40,586,W-14,560,W-14,530]].forEach(p => {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.lineTo(p[6], p[7]); ctx.stroke();
  });
}

function drawTitle() {
  txt("THE ART OF PRECISION", CX, 40, 20, C.cyan, "Orbitron");
  const sx = 380 + (g.t * .15) % 240;
  line(380, 60, 620, 60, "rgba(25,211,255,.35)", 1.5);
  ctx.save(); ctx.shadowColor = C.amber; ctx.shadowBlur = 10; line(sx, 60, sx + 22, 60, C.amber, 3); ctx.restore();
}

function drawGauge() {
  const L = LV[g.level], N = 24, hintPulse = g.hint > 0 ? (Math.sin(g.t * .012) + 1) / 2 : 0;
  ctx.lineCap = "butt";
  for (let i = 0; i < N; i++) {
    const lit = (i + .5) / N <= g.pos, a0 = Math.PI + i / N * Math.PI, a1 = Math.PI + (i + 1) / N * Math.PI - .02;
    const col = `hsl(${205 - i / (N - 1) * 205},95%,${lit ? 55 : 28}%)`;
    ctx.save(); ctx.globalAlpha = lit ? 1 : .3;
    if (lit) { ctx.shadowColor = col; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(CX, CY, 150, a0, a1); ctx.lineWidth = 32; ctx.strokeStyle = col; ctx.stroke(); ctx.restore();
  }
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(CX, CY, 172, Math.PI, Math.PI * 2); ctx.strokeStyle = "rgba(25,211,255,.55)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(CX, CY, 128, Math.PI, Math.PI * 2); ctx.strokeStyle = "rgba(25,211,255,.3)"; ctx.lineWidth = 1.5; ctx.stroke();

  // target marker + tolerance band
  const ta = Math.PI + g.target / 10 * Math.PI, tol = L.tol / 10 * Math.PI, tc = g.reached ? C.green : C.amber;
  ctx.save(); ctx.shadowColor = tc; ctx.shadowBlur = 10 + hintPulse * 20;
  ctx.beginPath(); ctx.arc(CX, CY, 182, ta - Math.max(tol, .03), ta + Math.max(tol, .03)); ctx.lineWidth = 8; ctx.strokeStyle = tc; ctx.stroke();
  line(CX + Math.cos(ta) * 122, CY + Math.sin(ta) * 122, CX + Math.cos(ta) * 190, CY + Math.sin(ta) * 190, tc, 3);
  ctx.restore();
  txt(g.target.toFixed(1) + " V", CX + Math.cos(ta) * 212, CY + Math.sin(ta) * 212, 15, tc, "Orbitron");
  if (hintPulse) { ctx.globalAlpha = hintPulse * .8; circ(CX + Math.cos(ta) * 150, CY + Math.sin(ta) * 150, 22 + hintPulse * 10, null, C.amber, 3); ctx.globalAlpha = 1; }
  txt("0 V", CX - 150, CY + 20, 12, C.muted, "Orbitron"); txt("10 V", CX + 150, CY + 20, 12, C.muted, "Orbitron");
}

function drawKnob() {
  const ang = Math.PI + g.pos * Math.PI;
  ctx.save(); ctx.translate(CX, CY);
  if (g.reached) { ctx.shadowColor = C.green; ctx.shadowBlur = 24 + Math.sin(g.t * .008) * 10; }
  circ(0, 0, 80, "#07131f", g.reached ? C.green : C.cyan, 3); ctx.shadowBlur = 0;
  ctx.save(); ctx.rotate(ang);
  for (let i = 0; i < 28; i++) { ctx.rotate(Math.PI * 2 / 28); rr(-2.5, -73, 5, 12, 2, i % 2 ? "#cfe3f1" : "#4a6379"); }
  ctx.restore();
  const body = ctx.createRadialGradient(-18, -22, 4, 0, 0, 62);
  body.addColorStop(0, "#ffffff"); body.addColorStop(.35, "#b9ccd9"); body.addColorStop(.75, "#4b6479"); body.addColorStop(1, "#14202c");
  circ(0, 0, 62, body, "#d7f7ff", 2);
  ctx.save(); ctx.rotate(ang);
  const cap = ctx.createRadialGradient(-10, -12, 2, 0, 0, 48);
  cap.addColorStop(0, "#e8f3fa"); cap.addColorStop(1, "#1a2b3b");
  circ(0, 0, 48, cap, "rgba(255,255,255,.5)", 1.5);
  line(30, 0, 56, 0, C.cyan, 5); ctx.restore();
  txt(g.vB.toFixed(2), 0, -4, 17, "#06121d", "Orbitron"); txt("VOLTS", 0, 14, 9, "#06121d", "Orbitron");
  ctx.restore();
}

function drawTrack() {
  const x = TS + g.pos * (TE - TS);
  rr(TS - 12, TY - 11, TE - TS + 24, 22, 11, "#030a14", C.cyan, 2);
  const gr = ctx.createLinearGradient(TS, 0, TE, 0);
  gr.addColorStop(0, "#0a8bff"); gr.addColorStop(.5, C.ice); gr.addColorStop(1, C.red);
  rr(TS, TY - 4, TE - TS, 8, 4, gr);
  rr(TS, TY - 4, x - TS, 8, 4, "rgba(255,255,255,.35)");
  for (let i = 0; i <= 10; i++) {
    const tx = TS + (TE - TS) * i / 10;
    line(tx, TY + 15, tx, TY + (i % 5 ? 22 : 28), C.cyan, 1.5);
    if (i % 2 === 0) txt(i * 10 + "%", tx, TY + 40, 12, C.muted, "Rajdhani");
  }
  const pulse = (Math.sin(g.t * .006) + 1) / 2;
  ctx.save(); ctx.shadowColor = C.amber; ctx.shadowBlur = 10 + pulse * 12;
  const hg = ctx.createRadialGradient(x - 4, TY - 5, 2, x, TY, 14);
  hg.addColorStop(0, "#fff"); hg.addColorStop(.5, "#b9ccd9"); hg.addColorStop(1, "#3b5367");
  circ(x, TY, 13, hg, C.amber, 2.5); ctx.restore();
  rr(x - 26, TY - 44, 52, 22, 6, "#07203a", C.amber, 1.5);
  txt(Math.round(g.pos * 100) + "%", x, TY - 33, 13, C.amber, "Orbitron");
}

function drawWires() {
  const wires = [[[TS - 12, TY], [150, TY], [150, 474]], [[TE + 12, TY], [850, TY], [850, 474]]];
  wires.forEach((w, i) => {
    ctx.beginPath(); ctx.moveTo(...w[0]); w.slice(1).forEach(p => ctx.lineTo(...p)); ctx.strokeStyle = "rgba(25,211,255,.55)"; ctx.lineWidth = 4; ctx.stroke();
    w.len = 0; for (let k = 1; k < w.length; k++) w.len += Math.hypot(w[k][0]-w[k-1][0], w[k][1]-w[k-1][1]);
    const p = along(w, (g.t * .0006 * (i ? 1 + g.pos : 2 - g.pos)) % 1); ctx.save(); ctx.shadowColor = C.amber; ctx.shadowBlur = 12; circ(p[0], p[1], 4, C.amber); ctx.restore();
  });
}

function drawMotor(cx, cy, label, v, color, rot, tx) {
  const on = v > .1, sp = Math.min(1, v / 10), pulse = (Math.sin(g.t * .005) + 1) / 2;
  const jx = on ? (Math.random() - .5) * sp * 1.4 : 0, jy = on ? (Math.random() - .5) * sp * 1.4 : 0;
  ctx.save(); ctx.translate(cx + jx, cy + jy);
  // base plate and feet
  rr(-80, 31, 170, 9, 3, "#1c2b38", "#6f8ea4", 1);
  [-68, 76].forEach(x => circ(x, 35.5, 2.5, "#b7cbd9", "#2b3f50", 1));
  // heat / power glow
  if (on) {
    const gl = ctx.createRadialGradient(-55, 0, 10, -55, 0, 58);
    gl.addColorStop(0, color); gl.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = .15 + sp * .3 + pulse * .1; circ(-55, 0, 58, gl); ctx.globalAlpha = 1;
  }
  // cylindrical can body
  const body = ctx.createLinearGradient(0, -34, 0, 34);
  body.addColorStop(0, "#1b2b3a"); body.addColorStop(.12, "#c9dbe8"); body.addColorStop(.3, "#7e9bb0");
  body.addColorStop(.55, "#2d4558"); body.addColorStop(.85, "#14222f"); body.addColorStop(1, "#0a141d");
  ctx.shadowColor = on ? color : "#000"; ctx.shadowBlur = on ? 8 + pulse * 8 + sp * 8 : 4;
  rr(-30, -34, 112, 68, 9, body, "#a9cfe3", 1.5); ctx.shadowBlur = 0;
  for (let i = 0; i < 8; i++) { line(-18 + i * 11, -30, -18 + i * 11, 30, "rgba(0,0,0,.35)", 2); line(-17 + i * 11, -30, -17 + i * 11, 30, "rgba(255,255,255,.14)", 1); }
  // nameplate / digital readout
  rr(-8, -20, 84, 42, 6, "#050d16", "rgba(150,220,255,.5)", 1.2);
  txt(label, 34, -9, 10, "#bfeaff", "Orbitron");
  txt(v.toFixed(2) + " V", 34, 10, 16, color, "Orbitron");
  circ(70, -27, 3.5, on ? C.green : "#66717d", "#d8fff4", 1);
  // brass terminal post where the wire connects
  rr(tx - 6, -43, 12, 11, 3, "#d9a441", "#6b4d12", 1); line(tx - 3, -38, tx + 3, -38, "#6b4d12", 1.5);
  // front end-bell with bolts
  const bell = ctx.createRadialGradient(-62, -10, 4, -55, 0, 38);
  bell.addColorStop(0, "#e5f1f8"); bell.addColorStop(.5, "#7f9db2"); bell.addColorStop(1, "#1e3141");
  circ(-55, 0, 36, bell, "#cfe9f7", 2);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; circ(-55 + Math.cos(a) * 30, Math.sin(a) * 30, 2.6, "#dbe8f1", "#3b546a", 1); }
  circ(-55, 0, 25, "#030a11", "#5f7f95", 2);
  // spinning armature (copper windings) with motion blur
  ctx.save(); ctx.translate(-55, 0);
  const seg = (rt, al) => {
    ctx.save(); ctx.rotate(rt); ctx.globalAlpha = al;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4; ctx.beginPath(); ctx.arc(0, 0, 22, a, a + .55); ctx.arc(0, 0, 8, a + .55, a, true); ctx.closePath();
      ctx.fillStyle = i % 2 ? "#c47a3a" : "#4a6479"; ctx.fill();
    }
    ctx.restore();
  };
  seg(rot, on ? 1 - sp * .5 : 1);
  if (on) { seg(rot - .18 * sp - .05, .3 * sp + .1); seg(rot - .4 * sp - .1, .2 * sp); }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; line(Math.cos(a) * 24, Math.sin(a) * 24, -Math.cos(a) * 24, -Math.sin(a) * 24, "rgba(190,215,230,.5)", 2); }
  ctx.restore();
  // shaft cap
  circ(-55, 0, 8, "#dff3ff", "#fff", 1.5);
  ctx.save(); ctx.translate(-55, 0); ctx.rotate(rot); line(-5, 0, 5, 0, "#40586b", 2); ctx.restore();
  ctx.restore();
}

function drawTarget() {
  const pulse = (Math.sin(g.t * .004) + 1) / 2, col = g.reached ? C.green : C.amber;
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 6 + pulse * 12;
  rr(400, 482, 200, 66, 10, "#07203a", col, 2); ctx.restore();
  txt("TARGET VOLTAGE", CX, 500, 11, C.ice, "Orbitron");
  txt(g.target.toFixed(2) + " V", CX, 527, 22, col, "Orbitron");
}

function drawParticles() {
  g.parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.life / p.max); circ(p.x, p.y, p.s, p.c); });
  ctx.globalAlpha = 1;
}

function drawOverlayFx() {
  if (g.err > 0) { ctx.fillStyle = `rgba(255,90,74,${g.err * .1})`; ctx.fillRect(-OFF, 0, W, H); }
  if (g.flash > 0) { ctx.fillStyle = `rgba(78,255,195,${g.flash * .14})`; ctx.fillRect(-OFF, 0, W, H); }
  if (g.bl > 0) {
    const a = Math.min(1, g.bl / 400);
    ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = C.amber; ctx.shadowBlur = 20;
    rr(CX - 190, 82, 380, 38, 10, "rgba(3,16,30,.92)", C.amber, 2); txt(g.banner, CX, 101, 17, C.amber, "Orbitron"); ctx.restore();
  }
}

function render() {
  try {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    drawBackground(); ctx.save(); ctx.translate(OFF, 0); drawTitle(); drawGauge(); drawWires(); drawTrack(); drawKnob();
    drawMotor(220, 515, "MOTOR A", g.vA, "#8fb7ff", g.rotA, -70); drawMotor(780, 515, "MOTOR B", g.vB, C.ice, g.rotB, 70);
    drawTarget(); drawParticles(); drawOverlayFx();
    txt("PRECISION / BALANCE / CONTROL", CX, 570, 11, C.muted, "Orbitron");
    ctx.restore();
  } catch (e) { console.error("Render error", e); }
}

/* ---------- Particles ---------- */
function burst(x, y, n, c) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, s = .5 + Math.random() * 3;
    g.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 700 + Math.random() * 600, max: 1300, s: 2 + Math.random() * 3, c: c || (Math.random() > .5 ? C.ice : C.amber) });
  }
}

/* ---------- Audio ---------- */
function tone(f = 440, d = .1, type = "sine", v = .035) {
  if (!g.sound) return;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!actx) actx = new A(); if (actx.state === "suspended") actx.resume().catch(() => {});
  const o = actx.createOscillator(), gn = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, actx.currentTime);
  gn.gain.setValueAtTime(v, actx.currentTime); gn.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d);
  o.connect(gn); gn.connect(actx.destination); o.start(); o.stop(actx.currentTime + d);
}
const seq = notes => notes.forEach(([f, d, t]) => setTimeout(() => tone(f, d), t));
const sndWin = () => seq([[523, .12, 0], [659, .12, 140], [784, .22, 280], [1046, .25, 440]]);
const sndFail = () => { tone(220, .25, "triangle"); setTimeout(() => tone(165, .3, "triangle"), 220); };
const sndStage = () => seq([[600, .1, 0], [760, .13, 120]]);

function updateSoundButtons() {
  UI.soundButton.textContent = "♪ SOUND " + (g.sound ? "ON" : "OFF");
  UI.menuSoundButton.textContent = "♪ SOUND: " + (g.sound ? "ON" : "OFF");
  UI.settingsSoundButton.textContent = g.sound ? "ON" : "OFF";
}
function toggleSound() { g.sound = !g.sound; updateSoundButtons(); tone(600, .1); }

/* ---------- Core calculations ---------- */
function calc() {
  g.pos = Math.max(0, Math.min(1, g.pos));
  g.vB = 10 * g.pos; g.vA = 10 - g.vB;
  const scale = Math.max(g.target, 10 - g.target, .01);
  g.acc = Math.max(0, Math.min(100, 100 - Math.abs(g.vB - g.target) / scale * 100));
  g.reached = Math.abs(g.vB - g.target) <= LV[g.level].tol;
}

function setState(label, cls = "") {
  UI.gameState.textContent = label;
  UI.gameState.classList.remove("running", "paused", "error");
  if (cls) UI.gameState.classList.add(cls);
  const map = { RUNNING: "MISSION ACTIVE", PAUSED: "MISSION PAUSED", "MISSION FAILED": "MISSION FAILED", "LEVEL COMPLETE": "MISSION COMPLETE", "MASTER CONTROL COMPLETE": "MISSION COMPLETE", STANDBY: "SYSTEM READY" };
  UI.headerStatus.textContent = map[label] || label;
}

const fmt = s => { const v = Math.max(0, Math.ceil(s)); return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0"); };

function hud() {
  const L = LV[g.level];
  UI.levelDisplay.textContent = String(g.level).padStart(2, "0");
  UI.scoreDisplay.textContent = String(g.score).padStart(4, "0");
  UI.timeDisplay.textContent = fmt(g.time);
  UI.accuracyDisplay.textContent = Math.round(g.acc) + "%";
  UI.voltageA.textContent = g.vA.toFixed(2) + " V";
  UI.voltageB.textContent = g.vB.toFixed(2) + " V";
  UI.targetVoltageDisplay.textContent = g.target.toFixed(2) + " V";
  UI.precisionMeter.style.width = g.acc + "%";
  UI.precisionValue.textContent = Math.round(g.acc) + "%";
  UI.motorAStatus.textContent = g.vA > .1 ? "ACTIVE" : "IDLE";
  UI.motorBStatus.textContent = g.vB > .1 ? "ACTIVE" : "IDLE";
  UI.wiperStatus.textContent = !g.running ? "LOCKED" : g.adj ? "ADJUSTED" : "WAITING";
  UI.connectionStatus.textContent = g.running ? "ONLINE" : "STANDBY";
  const hold = g.adj ? Math.min(1, g.stable / L.hold) : 0;
  const prog = g.level === 1 ? hold : (g.stage + hold) / L.targets.length;
  UI.progressBar.style.width = prog * 100 + "%";
  UI.progressText.textContent = g.level === 1 ? Math.round(prog * 100) + "% HOLD COMPLETE" : `STAGE ${Math.min(g.stage + 1, 3)}/3 / ${Math.round(prog * 100)}%`;
  if (g.running && !g.paused && g.hint <= 0) {
    UI.instructionText.textContent = !g.adj ? "Turn the knob or drag the slider to start adjusting."
      : g.reached ? `IN RANGE! Hold steady... ${Math.max(0, L.hold - g.stable).toFixed(1)}s`
      : `${g.vB < g.target ? "Increase" : "Decrease"} Motor B to ${g.target.toFixed(2)} V (now ${g.vB.toFixed(2)} V).`;
  }
}

/* ---------- Flow ---------- */
function showOverlay(name) {
  ["menuOverlay","levelSelectOverlay","settingsOverlay","instructionsOverlay","pauseOverlay","resultOverlay"].forEach(n => UI[n].classList.add("hidden"));
  if (name) UI[name].classList.remove("hidden");
}

function reset(level = selected) {
  Object.assign(g, { level, running: false, paused: false, done: false, failed: false, score: 0, time: LV[level].time, pos: .2,
    target: LV[level].targets[0], stage: 0, stable: 0, adj: false, parts: [], flash: 0, err: 0, hint: 0, bl: 0 });
  drag = null;
  UI.missionText.textContent = level === 1 ? "Reach 5.00 V on Motor B and hold within ±0.25 V for 3 seconds."
    : "Clear 3 stages: 7.00 V, 3.00 V, then 8.00 V. Hold each for 2 seconds.";
  UI.instructionText.textContent = "Press START GAME, then turn the knob or drag the slider to match the target.";
  UI.pauseButton.textContent = "Ⅱ PAUSE";
  setState("STANDBY"); calc(); hud();
}

function startMission(level = selected) {
  if (level === 2 && !unlocked()) level = 1;
  selected = level; reset(level);
  g.running = true; g.last = 0;
  g.banner = `LEVEL ${level} - GO!`; g.bl = 1600;
  showOverlay(null); setState("RUNNING", "running"); burst(CX, CY, 24, C.ice); tone(440, .12); hud();
}

function pauseGame() {
  if (!g.running || g.paused) return;
  g.paused = true; drag = null; UI.pauseButton.textContent = "▶ RESUME"; setState("PAUSED", "paused"); showOverlay("pauseOverlay"); tone(300, .1);
}
function resumeGame() {
  if (!g.running || !g.paused) return;
  g.paused = false; g.last = 0; UI.pauseButton.textContent = "Ⅱ PAUSE"; setState("RUNNING", "running"); showOverlay(null); tone(500, .1);
}
const togglePause = () => g.paused ? resumeGame() : pauseGame();

function stageDone() {
  const L = LV[g.level];
  g.score += 500 + Math.round(g.acc) * 8;
  g.stage++; g.stable = 0; g.adj = false;
  burst(CX, CY, 40, C.green); g.flash = 1;
  if (g.stage >= L.targets.length) return levelDone();
  g.target = L.targets[g.stage];
  g.banner = `STAGE ${g.stage} CLEAR`; g.bl = 1800;
  UI.missionText.textContent = `Stage ${g.stage} complete. Next target: ${g.target.toFixed(2)} V.`;
  sndStage();
}

function levelDone() {
  const L = LV[g.level];
  g.running = false; g.done = true;
  g.score += Math.ceil(g.time) * L.bonus + (g.level === 1 ? 500 : 0);
  burst(CX, CY, 90); g.flash = 1;
  if (g.level === 1) {
    unlock();
    UI.resultIcon.textContent = "✦"; UI.resultTitle.textContent = "LEVEL 1 COMPLETE";
    UI.resultMessage.textContent = "Excellent precision! LEVEL 2 is now UNLOCKED.";
    UI.nextButton.textContent = "NEXT LEVEL";
    setState("LEVEL COMPLETE");
  } else {
    UI.resultIcon.textContent = "★"; UI.resultTitle.textContent = "MASTER CONTROL COMPLETE";
    UI.resultMessage.textContent = "Outstanding! All three voltage stages cleared.";
    UI.nextButton.textContent = "PLAY AGAIN";
    setState("MASTER CONTROL COMPLETE");
  }
  UI.finalScore.textContent = String(g.score).padStart(4, "0");
  UI.missionText.textContent = "Mission complete!";
  showOverlay("resultOverlay"); sndWin(); hud();
}

function fail() {
  g.running = false; g.failed = true; drag = null;
  UI.resultIcon.textContent = "!"; UI.resultTitle.textContent = "MISSION FAILED";
  UI.resultMessage.textContent = g.level === 1 ? "Time expired! You did not hold the target for 3 seconds."
    : `Time expired! You cleared ${g.stage} of 3 stages.`;
  UI.nextButton.textContent = "RETRY LEVEL";
  UI.finalScore.textContent = String(g.score).padStart(4, "0");
  setState("MISSION FAILED", "error"); showOverlay("resultOverlay"); sndFail(); hud();
}

function handleNext() {
  if (g.failed) return startMission(g.level);
  if (g.level === 1) return startMission(2);
  startMission(1);
}

function returnToMenu() { reset(selected); refreshLevels(); showOverlay("menuOverlay"); }

function refreshLevels() {
  const u = unlocked();
  UI.chooseLevelTwo.disabled = !u;
  UI.chooseLevelTwo.querySelector("small").textContent = u ? "Three stages: 7 V / 3 V / 8 V / 75 s" : "Complete Level 1 to unlock";
  UI.chooseLevelTwo.querySelector(".level-arrow").textContent = u ? "→" : "🔒";
  UI.chooseLevelOne.classList.toggle("active", selected === 1);
  UI.chooseLevelTwo.classList.toggle("active", selected === 2);
  UI.menuLevelInfo.textContent = selected === 1 ? "SELECTED: LEVEL 1 / FOUNDATIONS" : "SELECTED: LEVEL 2 / MASTER CONTROL";
}

function selectLevel(n) {
  if (n === 2 && !unlocked()) { UI.menuLevelInfo.textContent = "LEVEL 2 LOCKED / COMPLETE LEVEL 1"; tone(160, .12, "square", .025); return; }
  selected = n; refreshLevels(); startMission(n);
}

function showHint() {
  if (!g.running || g.paused) return;
  g.hint = 3500;
  UI.instructionText.textContent = `Hint: set the wiper near ${g.target * 10}% to get ${g.target.toFixed(2)} V. Watch the glowing amber marker.`;
  tone(720, .08);
}

/* ---------- Input ---------- */
const canControl = () => g.running && !g.paused && !g.done && !g.failed;

function setPos(p) {
  if (!canControl() || !Number.isFinite(p)) return;
  const n = Math.max(0, Math.min(1, p));
  if (Math.abs(n - g.pos) < .0001) return;
  g.pos = n; g.adj = true; calc();
  if (!g.reached) g.stable = 0;
  if (Math.random() < .5) burst(TS + g.pos * (TE - TS), TY, 1, C.ice);
  if (Math.abs(g.vB - g.target) > 4.5) { g.err = Math.min(1, g.err + .15); }
  hud();
}

function ptr(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width - OFF, y: (e.clientY - r.top) * H / r.height };
}
function applyDrag(e) {
  const p = ptr(e);
  if (drag === "lin") setPos((p.x - TS) / (TE - TS));
  else if (drag === "rot") {
    let a = Math.atan2(CY - p.y, p.x - CX);
    if (a < 0) a = a < -Math.PI / 2 ? Math.PI : 0;
    setPos(1 - a / Math.PI);
  }
}

canvas.addEventListener("pointerdown", e => {
  if (!canControl()) return;
  const p = ptr(e);
  if (p.y > 375 && p.y < 465) drag = "lin";
  else if (Math.hypot(p.x - CX, p.y - CY) < 195 && p.y < CY + 25) drag = "rot";
  else return;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  applyDrag(e);
});
canvas.addEventListener("pointermove", e => { if (drag && canControl()) applyDrag(e); });
["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => canvas.addEventListener(ev, () => { drag = null; }));

window.addEventListener("keydown", e => {
  if (e.code === "Space" && !e.repeat && (g.running || g.paused)) { e.preventDefault(); togglePause(); return; }
  if (!canControl()) return;
  const s = e.shiftKey ? .05 : .01;
  if (e.key === "ArrowLeft") { e.preventDefault(); setPos(g.pos - s); }
  else if (e.key === "ArrowRight") { e.preventDefault(); setPos(g.pos + s); }
  else if (e.key === "Home") { e.preventDefault(); setPos(0); }
  else if (e.key === "End") { e.preventDefault(); setPos(1); }
});

/* ---------- Buttons ---------- */
on(UI.startButton, () => startMission(selected));
on(UI.menuLevelButton, () => { refreshLevels(); showOverlay("levelSelectOverlay"); });
on(UI.settingsButton, () => showOverlay("settingsOverlay"));
on(UI.instructionsButton, () => showOverlay("instructionsOverlay"));
on(UI.chooseLevelOne, () => selectLevel(1));
on(UI.chooseLevelTwo, () => selectLevel(2));
[UI.levelSelectBackButton, UI.settingsBackButton, UI.instructionsBackButton].forEach(b => on(b, () => showOverlay("menuOverlay")));
[UI.menuSoundButton, UI.settingsSoundButton, UI.soundButton].forEach(b => on(b, toggleSound));
on(UI.resetProgressButton, () => { relock(); UI.resetProgressButton.textContent = "DONE"; setTimeout(() => UI.resetProgressButton.textContent = "RESET", 1200); });
on(UI.pauseButton, togglePause);
on(UI.resumeButton, resumeGame);
on(UI.restartButton, () => startMission(g.level));
on(UI.hintButton, showHint);
[UI.mainMenuButton, UI.pauseMenuButton, UI.resultMenuButton].forEach(b => on(b, returnToMenu));
on(UI.nextButton, handleNext);

/* ---------- Loop ---------- */
function loop(ts) {
  if (!g.last) g.last = ts;
  const d = Math.min(ts - g.last, 50); g.last = ts;
  if (!g.paused) {
    g.t += d;
    g.parts = g.parts.filter(p => { p.x += p.vx * d * .06; p.y += p.vy * d * .06; p.life -= d; return p.life > 0; });
    g.err = Math.max(0, g.err - d * .002); g.flash = Math.max(0, g.flash - d * .0014);
    g.bl = Math.max(0, g.bl - d); g.hint = Math.max(0, g.hint - d);
    g.rotA += d * (.001 + g.vA * .0009); g.rotB += d * (.001 + g.vB * .0009);
    if (g.running) {
      g.time = Math.max(0, g.time - d / 1000);
      calc();
      g.stable = g.adj && g.reached ? g.stable + d / 1000 : 0;
      if (g.reached && g.adj && Math.random() < .15) burst(CX, CY, 1, C.green);
      hud();
      if (g.stable >= LV[g.level].hold) stageDone();
      else if (g.time <= 0) fail();
    }
  }
  render();
  fitCanvas(); requestAnimationFrame(loop); setTimeout(fitCanvas, 300);
}

/* ---------- Fit console to the screen ---------- */
function fitCanvas() {
  const wrap = canvas.parentElement, panel = wrap.parentElement;
  if (window.innerWidth <= 1100) { wrap.style.width = ""; return; }
  const cs = getComputedStyle(panel), gap = parseFloat(cs.rowGap) || 0;
  const kids = [...panel.children].filter(c => c !== wrap && c.offsetParent !== null);
  const used = kids.reduce((a, c) => a + c.offsetHeight, 0) + gap * kids.length;
  const availH = panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - used;
  const availW = panel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  wrap.style.width = Math.max(320, Math.min(availW, availH * W / H)) + "px";
}
["resize", "orientationchange", "load"].forEach(ev => window.addEventListener(ev, fitCanvas));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCanvas);

/* ---------- Boot ---------- */
updateSoundButtons(); refreshLevels(); reset(1); showOverlay("menuOverlay");
document.addEventListener("visibilitychange", () => { g.last = 0; });
fitCanvas(); requestAnimationFrame(loop); setTimeout(fitCanvas, 300);
