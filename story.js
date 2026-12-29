// OP「山口さんの釣りマップ」。夕方の御笠川河口で、山口さんにおすすめの釣り場を教えてもらう。
// 初めて開いたときに一度だけ流れ、マップの「はじまりの話」からいつでも見返せる。
let OP = null;
const Y = '山口さん';
const ME = 'あなた', WHO = '釣り人'; // 名前を聞くまでは「釣り人」と出す
// t: 文 / w: 話す人(なければ語り) / n: 名札に出す名前(なければw) / s: 場面 / m: 地図に書き足す番号
const LINES = [
  { s: 'far', t: '福岡に越してきて、はじめての冬。\n夕方の川ぞいを歩くのが、日課になっていた。' },
  { s: 'talk', w: ME, t: 'こんばんは。\nここ、何が釣れるんですか？' },
  { s: 'talk', w: Y, n: WHO, t: 'シーバスですよ。\n御笠川の河口は、よく釣れるんです。' },
  { s: 'talk', w: Y, n: WHO, t: '釣りは、したことあります？' },
  { s: 'talk', w: ME, t: 'いえ、一度も。' },
  { s: 'talk', w: Y, n: WHO, t: 'もったいないなあ。\n竿を貸すから、やってみませんか。' },
  { s: 'talk', w: ME, t: 'いいんですか？ ありがとうございます。\nあの、お名前は……？' },
  { s: 'talk', w: Y, t: '山口です。\nこの川には、よく来るんですよ。' },
  { s: 'talk', m: 0, w: Y, t: 'これ、ぼくの釣りマップです。\nおすすめの場所に、丸をつけておきますね。' },
  { s: 'talk', m: 1, w: Y, t: 'まずはここ、御笠川の河口。\n朝いちばんが、よく釣れますよ。' },
  { s: 'talk', m: 2, w: Y, t: '海づり公園は、アジにサヨリにカサゴ。\n野北漁港では、50cmのサゴシが釣れました。' },
  { s: 'talk', m: 3, w: Y, t: 'いつか船に乗れるようになったら、沖の瀬へ。\n……あそこには、幻のアラがいるんです。' },
  { s: 'talk', w: ME, t: '幻の、アラ……。' },
  { s: 'talk', w: Y, t: 'そのマップ、さしあげます。\nいい魚が釣れたら、ぜひ見せてください！' },
  { s: 'dawn', t: '次の日の朝、5時30分。\n山口さんの丸じるしの場所へ向かった。' },
];
// 手で書いた丸。始まりと終わりが少しずれる
const ring = (x, y, r, n) => `<path class="pen m${n}" pathLength="1" d="M${x - r * .7} ${y - r * .8}C${x + r * .2} ${y - r * 1.35} ${x + r * 1.35} ${y - r * .7} ${x + r * 1.1} ${y + r * .15}C${x + r * .9} ${y + r * 1.15} ${x - r * .6} ${y + r * 1.25} ${x - r * 1.05} ${y + r * .35}C${x - r * 1.4} ${y - r * .5} ${x - r * .3} ${y - r * 1.25} ${x + r * .55} ${y - r}"/>`;
const memo = (x, y, a, n, ...t) => `<text class="m${n}" x="${x}" y="${y}" text-anchor="${a}">${t.map((s, i) => `<tspan x="${x}" dy="${i ? '1.06em' : 0}">${s}</tspan>`).join('')}</text>`;
function paper() {
  const p = i => SPOTS.find(s => s.id === i), a = p('mikasa'), b = p('park'), c = p('nogita'), d = p('b3');
  return `<svg viewBox="20 74 510 372" role="img" aria-label="赤い丸が書き込まれた、福岡の釣りマップ"><image href="assets/map.jpg" x="20" y="74" width="510" height="372" preserveAspectRatio="none"/><rect x="20" y="74" width="510" height="372" fill="#f3e3bd" opacity=".3"/>
  <g class="dots">${SPOTS.filter(s => !s.boat).map(s => `<circle cx="${s.x}" cy="${s.y}" r="4.5"/>`).join('')}</g><path class="fold" d="M190 74V446M360 74V446M20 260H530"/>
  ${ring(a.x, a.y, 19, 1)}${memo(a.x - 8, a.y - 48, 'middle', 1, 'まずはここ！', 'シーバス')}
  ${ring(b.x, b.y, 16, 2)}${memo(b.x + 26, b.y + 2, 'start', 2, 'アジ・サヨリ', 'カサゴ')}${ring(c.x, c.y, 16, 2)}${memo(c.x - 24, c.y + 42, 'start', 2, 'サゴシ50cm!')}
  ${ring(d.x, d.y, 20, 3)}${memo(d.x + 30, d.y - 6, 'start', 3, 'いつか船で', '幻のアラ！')}</svg>`;
}
let opT = 0;
function opType(s) { // 一文字ずつ出す。途中で押せば全文
  clearInterval(opT); const el = $('opT'); $('opR').textContent = (OP.l.w ? (OP.l.n || OP.l.w) + '「' : '') + s + (OP.l.w ? '」' : ''); OP.full = s; if (calm) { el.textContent = s; OP.typing = false; return; }
  let n = 0; OP.typing = true; el.innerHTML = ''; const a = document.createElement('span'), b = document.createElement('span'); b.className = 'yet'; el.append(a, b); b.textContent = s; opT = setInterval(() => { n++; a.textContent = s.slice(0, n); b.textContent = s.slice(n); if (n >= s.length) { clearInterval(opT); if (OP) OP.typing = false; } }, 34);
}
function storyStart() {
  if (OP) return; if (playing) leave(); OP = { i: -1, t: 0, st: 0, yaw: 0, ready: false, l: {} }; const o = $('op'); o.className = 'title'; o.hidden = false; $('opMap').innerHTML = paper(); $('opGo').textContent = 'はじめる'; $('opSkip').textContent = S.total ? 'とじる' : '話をとばす'; $('opN').textContent = ''; $('opR').textContent = ''; $('home').inert = true; document.activeElement?.blur(); opLoad(OP);
}
async function opLoad(me) { // 話の裏で釣り場を読み込む。間に合わなくても、写真の背景のまま話は進む
  try {
    const s = spotOf('mikasa'); await new Promise(r => setTimeout(r, 80)); if (OP !== me) return;
    sc = { spot: s, st: 'op', t: 0, wt: 0, pow: 0, x: 24, y: .4, a: .08, aim: 0, hold: false, bend: 0, rod: 0, rodT: 0, h: 0, tp: [], el: .8, up: 0, lean: 0, reelA: 0, jolt: 0, ten: 40, fish: [], hook: null };
    await Promise.all([initScene(s, 2, () => {}), json('yama.json'), tex('sky2.jpg', false, false), tex('yama_hair.webp', true)]); if (OP !== me) return;
    playing = true; $('play').className = 'story'; $('play').hidden = false; setMethod('lure'); sc.st = 'op'; setSpot(); if (!V.yama) { V.yama = rigMan(makeMan(IMG['yama.json'] instanceof Promise ? await IMG['yama.json'] : IMG['yama.json'], 'yama'), false); V.ang.A.add(V.yama.W); } if (OP !== me) return;
    V.hero ||= V.ang.man; V.ang.man = V.yama; V.yama.W.visible = true; V.yama.vest.visible = V.hero.vest.visible = false; (V.opG ||= new THREE.Group()).add(V.hero.W); V.root.add(V.opG); opShade(true); V.camP = null; V.pl = null; V.sw = 0; V.cw = 0; me.yaw = 0; sizeScene(); loadSounds(); me.ready = true; if (me.i >= 0) opScene(); last = performance.now(); if (!looping) { looping = true; requestAnimationFrame(loop); }
  } catch (e) { me.bad = true; }
}
function opNext() {
  if (!OP) return; if (OP.typing) { clearInterval(opT); OP.typing = false; $('opT').textContent = OP.full; return; }
  if (OP.i < 0) { audio(); OP.ready && loadSounds(); } if (OP.i >= LINES.length - 1) return storyEnd(true);
  const l = OP.l = LINES[++OP.i]; OP.t = 0; const o = $('op'); o.className = `${OP.ready && V.phase >= 0 ? 'live ' : ''}${l.s}${l.w ? ' who' : ''}${l.m != null ? ' map' : ''}`; $('opMap').dataset.m = l.m ?? 3; $('opN').textContent = l.n || l.w || ''; $('opN').hidden = !l.w; $('opN').classList.toggle('me', l.w === ME); opType(l.t);
  $('opGo').textContent = OP.i < LINES.length - 1 ? 'つぎへ' : S.total ? 'マップへ' : '釣りをはじめる'; if (OP.ready) opScene(); if (l.m) setTimeout(() => beep(240, .12, 'sine', .05, 180), 250);
}
function opScene() { OP.now = OP.l.s; OP.st = 0; }
// 足場と人をまるごと影絵にする。元の色はとっておき、話が終わったら戻す
function opShade(on) {
  const flat = V.flat ||= new THREE.MeshBasicMaterial({ color: '#07090f', fog: false, side: THREE.DoubleSide }), hair = V.flatH ||= new THREE.MeshBasicMaterial({ color: '#07090f', fog: false, side: THREE.DoubleSide, map: TEX['yama_hair.webp'], alphaTest: .4 });
  V.root.traverse(o => { if (!o.isMesh) return; if (on) { if (o.userData.m0) return; o.userData.m0 = o.material; o.material = Array.isArray(o.material) ? o.material.map((m, i) => i === 2 && o === V.yama.body ? hair : i === 2 && o === V.hero.body ? Object.assign(hair.clone(), { map: m.map }) : flat) : flat; } else if (o.userData.m0) { o.material = o.userData.m0; delete o.userData.m0; } });
}
function opTick(dt) { // 釣り場のupdateのかわり
  if (!OP.ready) return; OP.t += dt; OP.st += dt; sc.t += dt; const e = 1 - Math.exp(-dt * 6), far = OP.now !== 'talk'; for (const q of sc.fish) if (q.st === 'swim') { q.a += q.dir * q.v * dt / Math.max(9, q.x); if (Math.abs(q.a) > .56) q.dir = -Math.sign(q.a); }
  sc.bend += (.08 + (far ? Math.max(0, Math.sin(OP.st * 1.7)) * .1 : 0) - sc.bend) * e; sc.el += ((far ? .82 : 1.5) - sc.el) * e; OP.yaw += ((far ? .25 : 1.32) - OP.yaw) * (1 - Math.exp(-dt * 3)); OP.cz = (OP.cz || 0) + dt;
}
// 山口さんの立ち位置と、向かい合って聞いている主人公。話している側だけが身ぶりをする
function opStand(a, H, dt) {
  a.A.position.x = .62; a.A.rotation.set(0, OP.yaw, 0); a.A.updateMatrixWorld(true);
  const t = V.T, M = V.hero, me = OP.l.w === ME, G = V.opG, k = me && OP.typing ? 1 : 0; OP.g = (OP.g || 0) + (k - (OP.g || 0)) * Math.min(1, dt * 4); G.position.set(-.72, V.deck, .12); G.rotation.y = -1.3; G.updateMatrixWorld(true); for (const b of M.bones) b.quaternion.copy(b.q0); M.w0 ||= M.W.position.clone(); M.W.position.copy(M.w0); M.W.updateMatrixWorld(true);
  const v = (x, y, z) => new THREE.Vector3(x, y, z).transformDirection(G.matrixWorld), X = v(1, 0, 0), br = Math.sin(t * 1.5) * .012; turnBone(M.by.Spine1, X, -.02 + br); turnBone(M.by.Head, X, .02 + br - (me ? Math.sin(t * 3) * .05 * OP.g : Math.max(0, Math.sin(t * .8) - .82) * 1.1));
  for (const m of M.arms) { const up = m.s > 0 ? OP.g : 0; aimBone(m.u, m.f, v(m.s * .16, -1, .1 - .25 * up).normalize()); aimBone(m.f, m.h, v(m.s * .04, -1 + 1.15 * up + Math.sin(t * 4) * .08 * up, -.22 - .8 * up).normalize()); aimBone(m.h, m.m, v(-m.s * .05, -1 + 1.2 * up, -.2 - .7 * up).normalize()); }
}
// 二人を横からとらえ、ゆっくり寄る
function opCam(cp, look, nar) {
  const D = V.deck + V.ty, k = calm ? 0 : 1 - Math.exp(-(OP.cz || 0) / 30), wide = OP.l.m != null && innerWidth >= 900, far = OP.now !== 'talk'; cp.set(nar ? .1 : -.1, D + 1.05, (nar ? 5.4 : 4.3) - k * .7); look.set(0, D + (nar ? .75 : .98), -.2); if (far && !nar) { cp.x += .5; look.x += .3; } if (wide) { cp.x += 1.45; look.x += 1.5; } if (OP.i < 0 && !nar) { cp.x -= 1.3; look.x -= 1.5; look.y += innerHeight < 521 ? .85 : .5; } return nar ? 46 : 42;
}
function storyEnd(go) { // go: 最後まで見た。初めてならそのまま釣り場へ
  if (!OP) return; clearInterval(opT); const was = OP; OP = null; if (V.hero) { opShade(false); V.ang.man = V.hero; V.ang.A.add(V.hero.W); V.root.remove(V.opG); V.ang.A.position.x = 0; V.yama.W.visible = false; V.sw = 0; V.cw = 0; V.camP = null; V.pl = null; endShow(); }
  if (sc) { sc.got = null; sc.hook = null; } $('play').className = ''; $('home').inert = false; const first = !S.total; S.op = 1; playing = false; ambience(0, false); $('play').hidden = true; save(); renderHome();
  if (go && first) enter(spotOf('mikasa'), 'lure').then(async () => { for (let i = 0; i < 60 && playing && V.ok && V.phase < 0 && $('wait').hidden; i++) await new Promise(r => setTimeout(r, 100)); opHide(); }); else opHide(); if (go && !first || !go) $('home').hidden = false;
}
function opHide() { const o = $('op'); if (OP) return; o.classList.add('out'); setTimeout(() => { if (!OP) { o.hidden = true; $('opMap').innerHTML = ''; } }, calm ? 0 : 600); }
$('opGo').onclick = e => { e.stopPropagation(); opNext(); }; $('opSkip').onclick = e => { e.stopPropagation(); storyEnd(false); }; $('op').onclick = () => { if (OP && OP.i >= 0 && (OP.typing || OP.i < LINES.length - 1)) opNext(); };
addEventListener('keydown', e => { if (OP && (e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) opNext(); } });
$('bStory').onclick = storyStart;
