'use strict';
// Shared maths, seeded randomness and noise. Everything procedural in the game goes through here.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// the browser's own version leaves a little rubbish behind at every call, and it is called thousands of times a frame
Math.hypot = (a, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ss = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const dist2d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.f = (lo, hi) => lo + (hi - lo) * r();
  r.i = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  return r;
}
const fx = makeRng(Date.now());                    // cosmetic randomness only
const rnd = (a = 0, b = 1) => a + (b - a) * fx();
const ihash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 0; };
const hash2 = (x, y, s) => ihash(x, y, s) / 4294967296;
const strHash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
function noise2(x, y, s) {                         // value noise, 0..1
  const xi = Math.floor(x), yi = Math.floor(y), fx_ = x - xi, fy = y - yi, u = fx_ * fx_ * (3 - 2 * fx_), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s, o = 3) => { let v = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { v += noise2(x, y, s + i * 17) * a; t += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 7.7; } return v / t; };

// Tiny event bus: quests, UI and audio listen to what the simulation does.
const Bus = { h: {}, on(k, f) { (this.h[k] = this.h[k] || []).push(f); }, emit(k, ...a) { for (const f of this.h[k] || []) f(...a); } };
