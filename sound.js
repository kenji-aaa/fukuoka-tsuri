// 音。環境音・リール・水音は録音、合図の短い音だけ合成。出典は「写真と素材の出典」に載せる
const LOOP = { beach: 32, port: 26, harb: 26, boat: 26, rain: 20, wind: 29, reel: 2.6, drag: .85 }, SHOT = ['plop', 'splash', 'splash2', 'jump', 'cast', 'kite', 'kite2'];
const SND = { buf: {}, lp: {}, want: {}, bird: 9 };
let ac, bus; const audio = () => { if (S.mute) return null; try { if (!ac) { ac = new AudioContext(); bus = ac.createGain(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; bus.connect(c).connect(ac.destination); } if (ac.state === 'suspended') ac.resume()?.catch?.(() => {}); } catch {} return ac && bus ? ac : null; };
function beep(f, d = .1, type = 'triangle', v = .12, to = f, at = 0) { const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .8, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d); }
const getSnd = n => SND.buf[n] ||= fetch(`assets/snd_${n}.mp3`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => SND.buf[n] = b).catch(() => { delete SND.buf[n]; return null; });
const ready = n => SND.buf[n] && !SND.buf[n].then ? SND.buf[n] : null;
function play(n, v = 1, rate = 1, pan = 0) { const a = audio(); if (!a || !Number.isFinite(v + rate + pan)) return; const b = ready(n); if (!b) return void getSnd(n); const s = a.createBufferSource(), g = a.createGain(), p = a.createStereoPanner?.(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); p ? (p.pan.value = clamp(pan, -1, 1), g.connect(p).connect(bus)) : g.connect(bus); s.start(); }
// 水音は遠いほど小さく、こもらせず、左右の位置もつける
const water = (n, m, a, v = 1) => play(n, v / (1 + m * .035), rand(.88, 1.14), a * 1.3);
function setLoop(n, v, rate = 1, tc = .5) {
  const a = ac; if (!a || !Number.isFinite(v + rate)) return; let l = SND.lp[n];
  if (!l) { if (v < .005) return; const b = ready(n); if (!b) return void getSnd(n); const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LOOP[n]; g.gain.value = 0; s.connect(g).connect(bus); s.start(0, .1 + Math.random() * LOOP[n] * .9); l = SND.lp[n] = { s, g, v: 0, r: 1 }; }
  if (Math.abs(l.v - v) > .004 || (v === 0 && l.v)) { l.v = v; l.g.gain.setTargetAtTime(v, a.currentTime, tc); } if (Math.abs(l.r - rate) > .02) { l.r = rate; l.s.playbackRate.setTargetAtTime(rate, a.currentTime, .08); }
}
function loadSounds() { if (!audio()) return; for (const n of SHOT) getSnd(n); }
// 毎フレーム呼ぶ。場所・天気・リールの動きに合わせて音量を変える
function ambience(dt, on = true) {
  if (!ac) return; const a = audio(); if (!a) return; if (!on || !sc) { for (const n in SND.lp) setLoop(n, 0, 1, .25); return; }
  const o = wx(), t = sc.spot.t, k = .8 + o.ws * .035, fight = sc.st === 'fight', q = sc.hook;
  setLoop('beach', t === 'sand' ? .36 * k : 0); setLoop('port', t === 'boat' ? .1 * k : t === 'sand' ? 0 : t === 'river' ? .2 * k : .3 * k); setLoop('boat', t === 'boat' ? .34 * k : 0); setLoop('harb', t === 'port' || t === 'pier' ? (phase() === 3 ? .14 : .32) : 0);
  setLoop('rain', o.w === 2 ? .42 : 0); setLoop('wind', clamp((o.ws - 3) * .05, 0, .42));
  const reel = sc.hold && (fight || (sc.st === 'work' && sc.m.mode === 'lure' && !sc.fish.some(f => f.st === 'bite'))); setLoop('reel', reel ? fight ? .42 : .3 : 0, fight ? 1.15 - sc.ten * .004 : .95 + S.own.reel * .06, .04);
  const pull = fight && q ? (q.ev === 'run' || q.ev === 'dive') && q.P > .3 ? clamp((sc.ten - 12) / 60, 0, 1) : 0 : 0; setLoop('drag', pull * .5, .8 + pull * .45, .05); // 魚が走って糸が出ている間だけドラグが鳴る
  if (t !== 'boat' && o.w < 2 && (SND.bird -= dt) < 0) { SND.bird = rand(16, 42); if (phase() < 3 && hash(Math.floor(S.time / 60), 9) < .75) play(Math.random() < .6 ? 'kite' : 'kite2', rand(.1, .24), rand(.96, 1.04), rand(-.8, .8)); }
}
addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : S.mute || ac.resume(); });
