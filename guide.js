// 案内。マップでは「次にやること」、釣り場では投げる相手・力加減・誘い方を示す。
// 「案内：なし」にすると、どちらも出ない（S.guide === false）
const guiding = () => S.guide !== false;
const reachOf = () => GEAR.rod.l[S.own.rod].v;
const canCatch = (f, s) => f.r[0] + 6 < reachOf() && f.m.some(m => s.m.includes(m) && S.own.tk.includes(m)) && f.pw / GEAR.line.l[S.own.line].v < 1.3;
// いま、その釣り場でその魚をねらう値打ち
const worth = (f, s) => f.pt * (f.tm?.[phaseOf(S.time)] ?? 1) * wLike(f) * (RARE[f.id] || 1) * (s.hot?.includes(f.id) ? 1.8 : 1) * (S.book[f.id] ? 1 : 1.6) / (1 + 2.5 * Math.max(0, f.pw / GEAR.line.l[S.own.line].v - .75));
function bestSpot() {
  let top = null;
  for (const s of SPOTS) { if (!open(s) || !usable(s).length) continue; const a = s.fish.map(i => F[i]).filter(f => canCatch(f, s)).sort((x, y) => worth(y, s) - worth(x, s)); if (!a.length) continue; const v = (worth(a[0], s) + (a[1] ? worth(a[1], s) * .4 : 0)) * (S.sp[s.id]?.length ? 1 : 1.7) / (1 + (stay[s.id] || 0) * .16); if (!top || v > top.v) top = { s, f: a[0], v }; }
  return top;
}
function nextStep() {
  const g = nextGoal(), go = (s, f) => ({ s, b: 'ここへ行く', run: () => { pick(s.id); enter(s, f && withM(f, s)); } });
  if (!Object.keys(S.book).length) return { t: '山口さんのおすすめ、御笠川河口へ', d: 'まずは1匹釣ろう。借りた竿とルアーで、シーバスやメバルがねらえます', ...go(spotOf('mikasa')) };
  if (g && S.pt >= g.p && !g.need) return { t: `「${g.n}」が買えます`, d: g.why || '道具がよくなると、釣れる魚がふえます', b: '釣具屋へ', run: () => shop(g.key) };
  const nw = SPOTS.find(s => s.boat && open(s) && usable(s).length && !S.sp[s.id]?.length && s.fish.some(i => canCatch(F[i], s))); if (nw) return { t: `船で${nw.n}へ出られます`, d: '岸からは届かない魚がいます', ...go(nw) };
  const b = bestSpot(); if (!b) return null; const nm = b.s.boat && !S.book[b.f.id] ? '大物' : b.f.n, at = b.s.s || b.s.n;
  if (g) return { t: `いまは${at}の${nm}がねらい目`, d: `あと${num(g.p - S.pt)}ptで「${g.n}」が買えます`, ...go(b.s, b.f) };
  const left = FISH.filter(f => !S.book[f.id] && SPOTS.some(s => s.fish.includes(f.id)));
  if (left.length) { const at = f => SPOTS.find(s => s.fish.includes(f.id) && open(s) && canCatch(f, s)), tm = f => f.tm?.[phaseOf(S.time)] ?? 1, f = left.filter(at).sort((x, y) => tm(y) * wLike(y) - tm(x) * wLike(x))[0], s = f && at(f); if (s) { const p = f.tm ? f.tm.indexOf(Math.max(...f.tm)) : -1; return { t: `図鑑の残りは${left.length}種`, d: `次は${s.boat ? 'まだ見ぬ魚' : f.n}。${s.s || s.n}の${METHODS[withM(f, s)].s}で${p >= 0 ? `、${PHASES[p]}がねらい目` : 'ねらえます'}`, ...go(s, f) }; } }
  return { t: `いまは${at}の${nm}がねらい目`, d: '自己記録の更新をねらおう', ...go(b.s, b.f) };
}
function drawGuide() {
  const el = $('guide'), n = guiding() ? nextStep() : null; el.hidden = !n; V_REC = n?.s?.id || ''; if (!n) return;
  el.innerHTML = `<div><b>次は</b><p><strong>${n.t}</strong><span>${n.d}</span></p></div><button>${n.b}</button>`; el.querySelector('button').onclick = n.run;
}
let V_REC = '';
const stay = {}; // 同じ釣り場ばかりすすめないための、最近その場所で釣った数
const withM = (f, s) => f.m.find(m => s.m.includes(m) && S.own.tk.includes(m));

/* ---------- 釣り場での案内 ---------- */
const windX = x => windAt(sc.spot.id).x * .009 * Math.min(1.2, x / 60), windK = () => 1 + clamp(windAt(sc.spot.id).z, -12, 12) * .011;
// ねらう魚を1匹決める。届かない魚、強すぎる魚は選ばない
function target() {
  const mx = reachOf() * windK() - 4, ok = q => q && sc.fish.includes(q) && q.st === 'swim' && q.x < mx && q.x > 15 && q.f.pw / GEAR.line.l[S.own.line].v < 1.8;
  if (ok(sc.gq)) return sc.gq; const a = sc.fish.filter(ok); const mk = q => Math.abs(q.a - sc.aim) * 2 - (S.book[q.f.id] ? 0 : .3) - (q.nushi ? .5 : 0) - q.f.pt / 2000;
  return sc.gq = a.sort((p, q) => mk(p) - mk(q))[0] || null;
}
const wantAim = q => clamp(q.a - windX(q.x), -.5, .5);
function band(q) { // ゲージのどこではなせば、影の少し奥へ落ちるか
  const k = reachOf() * windK(), bait = sc.m.mode === 'bait'; return [(q.x + (bait ? -4 : 2.6)) / k, Math.min(1, (q.x + (bait ? 7 : 13)) / k)];
}
let gsay = 0;
function guideIdle(dt) { // 投げる前
  const q = target(); if (!q) { // 届く魚がいないときは、遠くの魚と入れ替わるのを待つか、ほかの釣り方をすすめる
    sc.no = (sc.no || 0) + dt; if (sc.no < 1.5) return; if (pool().some(f => canCatch(f, sc.spot))) { if (sc.no > 2.5) { sc.no = 1.5; const o = sc.fish.filter(q => q.st === 'swim').sort((a, b) => b.x - a.x)[0]; if (o) { o.st = 'flee'; o.ft = .6; } } return '届く魚が回ってくるのを待とう'; }
    const m = usable(sc.spot).find(m => m !== sc.mid && sc.spot.fish.some(i => F[i].m.includes(m) && canCatch(F[i], sc.spot))); return m ? `いまの道具では届きにくい。「${METHODS[m].s}」に替えてみよう` : 'いまの道具では届かない。マップへ戻って場所を変えよう';
  }
  sc.no = 0; const d = wantAim(q) - sc.aim, g = $('gauge');
  if (sc.st === 'charge') { const [a, b] = band(q); g.style.setProperty('--a', a * 100 + '%'); g.style.setProperty('--b', Math.max(3, (b - a) * 100) + '%'); g.classList.add('zone'); return sc.pow >= a && sc.pow <= b ? 'いまだ、はなす！' : `${Math.round(Math.max(5, sc.pow * reachOf() * windK()))}m　明るい帯まで来たら、はなす`; }
  if (sc.t < gsay) return; say(Math.abs(d) > .07 ? `印の魚は${d > 0 ? '右' : '左'}。海の画面を${d > 0 ? '右' : '左'}へなぞって向きを合わせよう` : 'いい向き。ボタンを長押しして、明るい帯ではなす');
}
function mark() { // ねらう魚の上に出す印
  const m = $('mk'), q = guiding() && (sc.st === 'idle' || sc.st === 'charge') && V.ok && V.cam ? target() : null; if (!q) { m.hidden = true; return; }
  const p = wpos(q.x, q.a, .1).project(V.cam), W = V.W, x = (p.x * .5 + .5) * W, y = (.5 - p.y * .5) * V.H, off = x < 22 ? -1 : x > W - 22 ? 1 : 0;
  m.hidden = false; m.className = off < 0 ? 'l' : off > 0 ? 'r' : ''; m.style.transform = `translate(${clamp(x, 22, W - 22)}px,${Math.max(110, y)}px)`;
}
// 追ってきた魚の好みに合わせて、いま何をするか
function coax(q, know) {
  const L = q.f.like, h = sc.h, H = sc.hold, n = sc.tp.filter(v => sc.t - v < 1.3).length; if (!know) return cue('動きを変えて、好みをさがす');
  if (L === 'steady') return H ? cue('そのまま巻き続ける', 'ok') : cue('長押しで巻く！', 'l0');
  if (L === 'stop') return H ? h > 1 ? cue('はなして止める！', 'l0') : cue('巻いて…', 'ok') : h > .8 ? cue('巻く！', 'l0') : cue('止めて…', 'ok');
  if (L === 'fast') return n >= 3 ? cue('その調子で連打', 'ok') : cue('ボタンを連打！', 'l0');
  return n >= 2 ? H ? cue('はなして落とす！', 'l0') : cue('落として待つ…', 'ok') : !H && n === 1 || h > .7 || H ? cue('ポンポンと2回押す！', 'l0') : cue('落として待つ…', 'ok');
}
function guideWork() {
  if (!guiding() || sc.st !== 'work') return; const by = s => sc.fish.find(q => q.st === s);
  if (by('bite')) return cue(by('bite').cnt === 1 ? '押せば1匹、待てば2匹目' : by('bite').cnt === 2 ? '2匹！ 押すか、もう1匹待つか' : 'いま押す！', 'l0'); if (by('nibble')) return cue('まだ押さない', 'danger');
  const c = by('chase'); if (c) return; if (sc.m.mode === 'bait') return cue(by('come') ? '寄ってきた。待つ…' : ''); cue();
  if (sc.wt < .9) return; const q = sc.fish.filter(q => q.st === 'swim' && q.x < sc.x + 12).sort((a, b) => gap(a) - gap(b))[0]; if (!q) return say('長押しで巻いて回収し、投げ直そう');
  if (q.y - sc.y > .5 && sc.y < .9) say('近くの魚は底のほう。ボタンをはなして沈めよう'); else if (!sc.hold) say('いい深さ。長押しで巻いて、影の前を通そう');
}
