const cv = document.getElementById('cv'), $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = n => n.toLocaleString('ja-JP');
const KEY = 'fukuoka-tsuri-v1';

/* ---------- セーブ ---------- */
const fresh = () => ({ v: 1, n: 0, pt: 0, total: 0, time: 330, own: { rod: 0, reel: 0, line: 0, tk: ['chonage', 'lure'], vest: false, boat: 0 }, book: {}, sp: {}, done: [], mute: false, spot: 'mikasa' });
const valid = d => d && d.v === 1 && d.own && Array.isArray(d.own.tk) && d.book && d.sp && Array.isArray(d.done);
const copy = o => JSON.parse(JSON.stringify(o));
let S = fresh(), cloud = null, cloudT = 0, cloudBusy = false;
try { const d = JSON.parse(localStorage.getItem(KEY)); if (valid(d)) S = d; } catch {}
{ const h = window.claude?.hot; const d = h?.data?.S; if (valid(d) && d.n > S.n) S = copy(d); h?.snapshot?.(() => ({ S })); }
function save() {
  S.n++; quests(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  if (cloud) { clearTimeout(cloudT); cloudT = setTimeout(push, 2500); }
  hud();
}
async function push() {
  if (!cloud) return; if (cloudBusy) { cloudT = setTimeout(push, 1500); return; }
  cloudBusy = true; try { await cloud.set(copy(S)); } catch {} cloudBusy = false;
}
async function connect() { // ログイン中なら、別の端末からも続きを遊べるように保存する
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc(`data/users/${id}/save`), snap = await doc.get(); if (snap.metadata?.fromCache) return;
    cloud = doc; const d = snap.exists ? snap.data() : null;
    if (valid(d) && d.n > S.n && d.total >= S.total) { S = copy(d); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} hud(); if (OP && S.op) storyEnd(false); else if (!playing) renderHome(); }
    else if (S.n) push();
  } catch {}
}
let hush = false; // 釣り上げの演出中は依頼達成の知らせを後に回す
function quests() {
  if (hush) return;
  for (const q of QUESTS) if (!S.done.includes(q.id)) { const [a, b] = q.f(S); if (a >= b) { S.done.push(q.id); S.pt += q.r; S.total += q.r; toast(`依頼達成「${q.n}」 +${num(q.r)}pt`); } }
}
const tq = []; let tOn = false;
const placeToast = () => { const h = document.querySelector('dialog[open]') || document.body; if ($('toast').parentNode !== h) h.append($('toast')); };
function toast(s) {
  tq.push(s); if (tOn) return; tOn = true; setTimeout(next, 60);
  function next() {
    const m = tq.shift(); if (!m) { tOn = false; return; }
    placeToast(); $('toast').textContent = m; requestAnimationFrame(() => $('toast').classList.add('on'));
    let n = 0, t0 = performance.now(); const id = setInterval(() => { const t1 = performance.now(); n += Math.min(700, t1 - t0); t0 = t1; if (n < (tq.length ? 1100 : 2600)) return; clearInterval(id); $('toast').classList.remove('on'); setTimeout(next, 300); }, 100); // 次の通知が待っていれば早めに切り替える
  }
}
// 通知の途中で画面を開け閉めしても、いちばん手前に出し続ける
for (const d of ['dlg', 'res']) new MutationObserver(placeToast).observe($(d), { attributes: true, attributeFilter: ['open'] });


/* ---------- 地図とホーム ---------- */
const open = s => !s.boat || (S.own.boat >= s.boat && S.own.vest);
const spotOf = id => SPOTS.find(s => s.id === id) || SPOTS[0];
const usable = s => s.m.filter(m => S.own.tk.includes(m));
function drawMap() { // 実際の航空写真(510×372の座標)を画面いっぱいに敷く
  const r = $('map').getBoundingClientRect(); if (!r.width) return;
  const u = Math.min(510 / r.width, 372 / r.height), vw = r.width * u, vh = r.height * u, x0 = clamp(262 - vw / 2, 20, 530 - vw), y0 = clamp(238 - vh / 2, 74, 446 - vh);
  const small = r.width < 560, fs = u * (small ? 13 : 14.5), R = u * (small ? 11.5 : 15), L = $('land').style; L.width = 510 / u + 'px'; L.left = (20 - x0) / u + 'px'; L.top = (74 - y0) / u + 'px';
  const pins = SPOTS.map(s => {
    const on = s.id === S.spot, ok = open(s), c = ok ? TYPES[s.t].c : '#50727c', nm = s.s || s.n, w = [...nm].length * fs + fs * .9, lh = fs * 1.75, show = !small || on;
    let lx = s.lx, ly = s.ly; const cx = x => clamp(x, x0 + 3 + w / 2, x0 + vw - 3 - w / 2); if (small) { const g = R + w / 2 + fs * .4, hit = ([x, y]) => (x !== cx(x) || y < y0 + lh || y > y0 + vh - lh ? 1e5 : 0) + SPOTS.reduce((n, o) => n + (o === s ? 0 : Math.max(0, w / 2 + R - Math.abs(o.x - x)) * Math.max(0, lh / 2 + R - Math.abs(o.y - y))), 0), c = [[cx(s.x), s.y - R - lh * .75], [cx(s.x), s.y + R + lh * .8], [s.x + g, s.y], [s.x - g, s.y]]; [lx, ly] = c.reduce((a, b) => hit(b) < hit(a) ? b : a); } lx = cx(lx); // ほかのピンに重ならない側へ札を出す
    return `<g class="pin${on ? ' on' : ''}" data-s="${s.id}" tabindex="0" role="button" aria-label="${s.no} ${s.n}${ok ? '' : '（船が必要）'}" ${on ? 'aria-current="true"' : ''}>${show ? `<path d="M${s.x} ${s.y}L${lx} ${ly}" stroke="${on ? '#ff6b52' : '#fff'}" stroke-width="1.3"/>` : ''}<circle class="hit" cx="${s.x}" cy="${s.y}" r="${Math.max(16, 15 * u)}"/>${s.id === V_REC ? `<circle class="rec" cx="${s.x}" cy="${s.y}" r="${R + 3}"/>` : ''}<circle class="ring" cx="${s.x}" cy="${s.y}" r="${R + 3.5}"/><circle cx="${s.x}" cy="${s.y + 1.6}" r="${R}" fill="#0a2a3a" opacity=".35"/><circle cx="${s.x}" cy="${s.y}" r="${R}" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${s.x}" y="${s.y + .5}" font-size="${R * 1.12}" fill="#fff">${s.no}</text>${show ? `<rect class="tag" x="${lx - w / 2}" y="${ly - lh / 2}" width="${w}" height="${lh}" rx="${fs * .4}"/><text class="tl" x="${lx}" y="${ly + .5}" font-size="${fs}" fill="#123344">${nm}</text>` : ''}</g>`;
  });
  const order = SPOTS.map((s, i) => [s.id === S.spot, pins[i]]).sort((a, b) => a[0] - b[0]).map(a => a[1]).join('');
  const nameT = (x, y, t, z, ls = 0) => small && z < 14 ? '' : `<text class="nm" x="${x}" y="${y}" font-size="${Math.max(z, fs * .95)}" letter-spacing="${ls}">${t}</text>`;
  $('pins').innerHTML = `<svg viewBox="${x0} ${y0} ${vw} ${vh}">${nameT(236, 112, '玄界灘', 16, 5)}${nameT(404, 210, '博多湾', 16, 5)}${nameT(303, 268, '能古島', 10)}${nameT(296, 158, '志賀島', 10)}${nameT(112, 340, '糸島半島', 14)}${nameT(424, 352, '福岡市', 14)}${order}<g transform="translate(${x0 + vw - 18 * u} ${y0 + 42 * u}) scale(${u * 1.6})" fill="none" stroke="#fff" stroke-width="2"><path d="M0 9V-6M-5 0L0 -7L5 0"/></g><text class="nm" x="${x0 + vw - 18 * u}" y="${y0 + 18 * u}" font-size="${14 * u}">N</text></svg>`;
}
function pick(id, focus) { S.spot = id; save(); renderHome(); if (focus) document.querySelector(`.pin[data-s=${id}]`)?.focus(); }
function renderHome() {
  drawGuide(); drawMap(); hud(); const s = spotOf(S.spot), T = TYPES[s.t], ok = open(s), us = usable(s);
  $('chips').innerHTML = SPOTS.map(p => `<button data-s="${p.id}" aria-pressed="${p.id === s.id}"><span class="no" style="background:${open(p) ? TYPES[p.t].c : '#50727c'}">${p.no}</span>${p.s || p.n}</button>`).join('');
  const locked = !ok ? `${!S.own.vest ? 'ライフジャケット' : ''}${!S.own.vest && S.own.boat < s.boat ? 'と' : ''}${S.own.boat < s.boat ? `「${BOATS[s.boat].n.replace(/[「」]/g, '')}」` : ''}が必要` : !us.length ? `${s.m.map(m => METHODS[m].s).join('か')}の仕掛けが必要` : '';
  $('side').innerHTML = `<p class="type"><span class="no" style="background:${T.c}">${s.no}</span>${s.tn || T.n}</p><h2>${s.n}</h2>
  ${s.hot ? `<p class="hot">12月の直近釣果 ${s.hotn}。いま出やすい！</p>` : ''}
  ${wxBox(s)}
  <ul class="fl">${s.fish.map(i => { const b = S.book[i], hide = s.boat && !b; return `<li>${fishTag(F[i], hide)}<span>${hide ? '？？？' : F[i].n}</span><small>${b ? `最大 ${b.m}cm` : '未釣果'}</small></li>`; }).join('')}</ul>
  <div class="ms">${s.m.map(m => S.own.tk.includes(m) ? `<span>${METHODS[m].n}</span>` : `<span class="lock">${METHODS[m].n}（未購入）</span>`).join('')}</div>
  <button class="big" id="go">${locked ? '釣具屋で準備する' : 'ここで釣る'}</button>${locked ? `<p class="sub">${locked}です。</p>` : ''}
  <p class="sub">${s.note ? s.note + ' ' : ''}${s.src ? `<a href="${s.src}">釣り場情報の出典</a>　<a href="${s.map}">Googleマップ</a><br>実際の釣行では、立入制限・風波・現地掲示の確認とライフジャケットを。` : '船のポイントはゲーム用に追加した場所です。'}</p>
  <div class="foot"><span>${clockText()}</span><button id="rest">次の時間帯まで休む</button><button id="sleep">明日の朝まで休む</button><button id="gdT" aria-pressed="${guiding()}">案内：${guiding() ? 'あり' : 'なし'}</button></div>`;
  $('gdT').onclick = () => { S.guide = !guiding(); save(); renderHome(); $('gdT').focus(); };
  paintFish($('side')); $('go').onclick = () => locked ? shop() : enter(s); $('rest').onclick = rest; $('sleep').onclick = () => { S.time = (dayOf(S.time) + 1) * 1440 + 300; save(); renderHome(); };
  const g = nextGoal(); $('goal').innerHTML = g ? `<div><span>次の目標：${g.n}</span><span>${num(Math.min(S.pt, g.p))} / ${num(g.p)}pt</span></div><div class="bar"><i style="width:${Math.min(100, S.pt / g.p * 100)}%"></i></div>` : '<div>道具はすべてそろいました。あとは記録更新！</div>';
}
function wxBox(s) { // 今日の空模様と、いま食いやすい魚
  const o = windAt(s.id), t = tideOf(), n = weatherOf(dayOf(S.time) + 1), b = nowBest(s), known = b.filter(i => !s.boat || S.book[i]).map(i => F[i].n);
  return `<div class="wx"><p><b>${WX[o.w]}</b><span>${windText(o)}${o.ws < 3 ? '' : `（${windWord(o)}）`}</span><span>${t.n}・${t.s}${t.s === '潮止まり' ? '。いまは食いが落ちる' : t.flow > .75 ? '。よく動いて食いが上がる' : ''}</span></p>${known.length ? `<p class="bst">いまの狙い目　${known.join('・')}</p>` : ''}<p class="tm">明日は${WX[n.w]}、${windText(n)}</p></div>`;
}
function rest() { const p = phaseOf(S.time); while (phaseOf(S.time) === p) S.time += 10; save(); renderHome(); }
const wxText = () => { const o = wx(), t = tideOf(); return `${WX[o.w]}　${o.ws < 3 ? '風ほぼなし' : `風${o.ws}m`}　${t.s}`; };
const clockText = () => { const t = S.time, h = Math.floor(t / 60) % 24, m = t % 60; return `${Math.floor(t / 1440) + 1}日目 ${h}:${String(m).padStart(2, '0')} ${PHASES[phaseOf(t)]}`; };
function hud() { document.querySelectorAll('[data-pt]').forEach(e => e.textContent = num(S.pt)); $('clock').textContent = clockText(); $('pt2').textContent = clockText(); $('pt3').textContent = playing && sc ? wxText() : ''; $('bMute').textContent = S.mute ? '音なし' : '音あり'; $('bMute').setAttribute('aria-pressed', S.mute); }

/* ---------- 釣具屋・図鑑・依頼 ---------- */
const PLAN = [['tk', 'esa'], ['tk', 'sabiki'], ['reel', 1], ['rod', 1], ['line', 1], ['tk', 'egi'], ['vest'], ['boat', 1], ['tk', 'jig'], ['reel', 2], ['rod', 2], ['line', 2], ['tk', 'off'], ['boat', 2], ['line', 3], ['reel', 3], ['rod', 3], ['boat', 3]];
const item = (k, i) => k === 'tk' ? { n: METHODS[i].n, p: METHODS[i].p, own: S.own.tk.includes(i) } : k === 'vest' ? { n: 'ライフジャケット', p: VEST, own: S.own.vest } : k === 'boat' ? { n: BOATS[i].n, p: BOATS[i].p, own: S.own.boat >= i, need: S.own.boat < i - 1 ? '先に前の船を' : !S.own.vest ? '先にライフジャケットを' : '' } : { n: GEAR[k].l[i].n, p: GEAR[k].l[i].p, own: S.own[k] >= i };
const nextGoal = () => { const p = PLAN.find(a => !item(...a).own); return p && { ...item(...p), key: p.join('-'), why: WHY[p.join('-')] }; };
const WHY = { 'tk-esa': 'チヌやメバル、アジを待って釣れます', 'tk-sabiki': 'アジやサヨリが一度に何匹も掛かります', 'reel-1': '速く巻けて、魚を早く寄せられます', 'rod-1': 'もっと遠くの魚に届きます', 'line-1': '強く引かれても切れにくくなります', 'tk-egi': 'アオリイカがねらえます', vest: '船に乗るために必要です', 'boat-1': '船で能古島沖へ出られます', 'tk-jig': '野北や西浦でヤズやサゴシがねらえます', 'tk-off': '沖のマダイやタチウオがねらえます', 'boat-2': '玄界島沖へ出られます', 'boat-3': '玄界灘の大物に会えます' };
function buy(k, i) {
  const t = item(k, i); if (t.own || t.need || S.pt < t.p) return; S.pt -= t.p;
  if (k === 'tk') S.own.tk.push(i); else if (k === 'vest') S.own.vest = true; else S.own[k] = i;
  [523, 659, 784].forEach((f, j) => beep(f, .14, 'triangle', .12, f, j * .08)); save(); toast(`${t.n} を手に入れた！`); shop(); renderHome();
}
function show(t, html) { $('dt').textContent = t; $('db').innerHTML = html; paintFish($('db')); if (!$('dlg').open) { $('dlg').showModal(); $('db').scrollTop = 0; } hud(); }
function shop(at0) {
  const card = (k, i, d) => { const t = item(k, i), cur = ['rod', 'reel', 'line'].includes(k) && S.own[k] === i; return `<div class="it${t.own ? ' own' : ''}" id="it-${[k, i].filter(v => v !== undefined).join('-')}"><b>${t.n}</b><p>${d}</p>${t.own ? `<em>${cur ? '使用中' : '購入済み'}</em>` : `<button data-k="${k}" data-i="${i ?? ''}" ${t.need || S.pt < t.p ? 'disabled' : ''}>${t.need || num(t.p) + 'pt'}</button>`}</div>`; };
  const at = $('db').scrollTop;
  show('釣具屋', `<h3>仕掛け</h3><div class="items">${Object.keys(METHODS).filter(m => METHODS[m].p).map(m => card('tk', m, METHODS[m].d)).join('')}</div>`
    + Object.entries(GEAR).map(([k, g]) => `<h3>${g.n}</h3><div class="items">${g.l.map((l, i) => card(k, i, l.d)).join('')}</div>`).join('')
    + `<h3>船</h3><div class="items">${card('vest', undefined, '船に乗るには必ず着用')}${[1, 2, 3].map(i => card('boat', i, BOATS[i].d)).join('')}</div>`);
  $('db').scrollTop = at; if (typeof at0 === 'string') { const e = $('it-' + at0); e?.classList.add('pick'); e?.scrollIntoView({ block: 'center' }); }
}
$('db').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) buy(b.dataset.k, b.dataset.k === 'tk' ? b.dataset.i : b.dataset.i ? +b.dataset.i : undefined); });
function book() {
  const c = Object.keys(S.book).length;
  show(`図鑑 ${c} / ${FISH.length}`, `<div class="book">${FISH.map(f => { const b = S.book[f.id], at = SPOTS.filter(s => s.fish.includes(f.id)), secret = !b && at.every(s => s.boat) && f.id !== 'fugu'; return `<div class="${b ? '' : 'un'}">${fishTag(f, !b)}<b>${secret ? '？？？' : f.n}</b>${b ? `最大 ${b.m}cm・${b.c}匹<br>${f.like ? `誘い：${LIKE[f.like]}<br>` : ''}引き：${FACT[f.act]}<br>` : ''}${f.id === 'fugu' ? f.d0 : at.map(s => s.s || s.n).join('、')}</div>`; }).join('')}</div>`);
}
let sure = false;
function quest() {
  show('依頼', `<ul class="qs">${QUESTS.map(q => { const ok = S.done.includes(q.id), [a, b] = q.f(S); return `<li class="${ok ? 'ok' : ''}">${q.n}<span>${ok ? '達成' : num(q.r) + 'pt'}</span>${!ok && b > 1 ? `<div class="bar" role="img" aria-label="${a} / ${b}"><i style="width:${a / b * 100}%"></i></div>` : ''}</li>`; }).join('')}</ul><div class="foot"><span>これまでにためたポイント ${num(S.total)}pt</span><button id="reset">最初からやり直す</button></div>`);
  sure = false; $('reset').onclick = () => { if (!sure) { sure = true; $('reset').textContent = '本当に全部消す（もう一度押す）'; return; } const n = S.n; S = fresh(); S.n = n; save(); $('dlg').close(); renderHome(); };
}

function credit() {
  const A = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  show('写真と素材の出典', `<h3>景色と人物</h3><ul class="cr">
<li>地図・遠くの山や島: ${A('https://maps.gsi.go.jp/development/ichiran.html', '国土地理院 地理院タイル')}（全国最新写真・標高タイル）を加工して作成。遠景の建物は推定で置いたもの</li>
<li>空・岩・砂・木・コンクリートの写真: ${A('https://polyhaven.com', 'Poly Haven')}（CC0）</li>
<li>灯台・ヨット・橋・船の塗装やサビ、浮標・浮き輪・コンテナ・道具箱: ${A('https://polyhaven.com', 'Poly Haven')}（CC0）を加工</li>
<li>釣り人と山口さん: ${A('https://github.com/microsoft/Microsoft-Rocketbox', 'Microsoft Rocketbox')}（MIT License, Copyright (c) 2020 Microsoft）を加工</li>
<li>波の模様と3D表示: ${A('https://threejs.org', 'three.js')}（MIT License, Copyright © 2010-2023 three.js authors）</li></ul>
<h3>音</h3><p style="font-size:14px;margin:0 0 6px">どれも録音です。一部を切り出し、音量と雑音を整えています。</p><ul class="cr">
<li>砂浜の波: ${A('https://archive.org/details/aporee_59860_68727', 'Satoshi Sugiyama、真鶴町 岩海岸')}（パブリックドメイン）</li>
<li>岸壁の波: ${A('https://archive.org/details/aporee_70108_81661', 'thomasmartinnutt、福岡市東区の浜')}（パブリックドメイン）</li>
<li>港の物音: ${A('https://archive.org/details/aporee_59552_68371', 'Satoshi Sugiyama、真鶴町 ヨットハーバー')}（パブリックドメイン）</li>
<li>船べりの水音: ${A('https://archive.org/details/aporee_49679_56648', 'Marius Paulikas')}（パブリックドメイン）</li>
<li>雨: ${A('https://freesound.org/people/joedeshon/sounds/430765/', 'joedeshon')}（CC0）　風: ${A('https://archive.org/details/aporee_59255_68013', 'Bojan Marusic')}（パブリックドメイン）</li>
<li>トビの声: ${A('https://www.inaturalist.org/observations/326771286', 'Sam Hambly')}（CC BY 4.0）、${A('https://www.inaturalist.org/observations/337426436', 'i_c_riddell')}（CC BY 4.0）</li>
<li>リール・ドラグ（自転車の車輪と工具のラチェット音で代用）、水しぶき、竿の風切り: ${A('https://zenodo.org/records/4060432', 'FSD50K')}収録のFreesound音源（CC0） ${[419114, 108849, 406765, 316574, 316568, 417752, 389690, 395342].map(i => A(`https://freesound.org/s/${i}/`, i)).join('、')}</li></ul>
<h3>魚の写真</h3><p style="font-size:14px;margin:0 0 6px">背景を切り抜き、向き・傾き・明るさをそろえて使用。加工後の写真も元と同じライセンスです。</p><ul class="cr">${FISH.map(f => { const [a, l, u, n] = CREDIT[f.id]; return `<li>${f.n}: ${A(u, a)}（${l}）${n ? `<br>${n}` : ''}</li>`; }).join('')}</ul>`);
}

/* ---------- 釣り ---------- */
let playing = false, last = 0;
let sc = { spot: SPOTS[0], fish: [], fx: [] };
const phase = () => phaseOf(S.time), biteMul = f => [1.45, 1, 1.45, 1.1][phase()] * tideMul() * (.4 + .6 * wLike(f));
function pool() { const s = sc.spot, a = s.fish.filter(i => F[i].m.includes(sc.mid)).map(i => F[i]); if (!s.boat && F.fugu.m.includes(sc.mid)) a.push(F.fugu); return a; }
function spawn() {
  const a = pool(), w = a.map(f => (f.tm ? f.tm[phase()] : 1) * (sc.spot.hot?.includes(f.id) ? 1.8 : 1) * (RARE[f.id] || 1) * wLike(f)); let r = Math.random() * w.reduce((x, y) => x + y, 0), f = a[0];
  for (let i = 0; i < a.length; i++) if ((r -= w[i]) <= 0) { f = a[i]; break; }
  const [lo, hi] = f.sz, nushi = f.pt >= 60 && Math.random() < .05; return { f, nushi, md: rand(.35, 1.5), size: nushi ? hi * rand(1, 1.12) : lo + (hi - lo) * Math.random() ** 1.7, x: rand(...f.r), y: clamp(f.y + rand(-.08, .08), .08, .98), a: rand(-.5, .5), dir: Math.random() < .5 ? -1 : 1, v: rand(1, 2.4), st: 'swim', int: 0, s: rand(0, 6), cd: rand(0, 1) };
}
function setMethod(m) { sc.mid = m; sc.m = METHODS[m]; sc.fish = Array.from({ length: 9 }, spawn); if (V.ok) clearFish(); idle(); }
async function enter(s, m0) {
  playing = true; $('home').hidden = true; $('play').hidden = false; audio(); $('pn').textContent = s.n; hud(); $('wait').hidden = false; $('wait').textContent = '釣り場へ移動中…';
  sc = { spot: s, st: 'idle', t: 0, wt: 0, pow: 0, x: 0, y: 0, a: 0, aim: 0, hold: false, bend: 0, rod: 0, rodT: 0, h: 0, tp: [], el: .9, up: 0, lean: 0, reelA: 0, jolt: 0, ten: 0, fish: [], hook: null };
  setMethod(m0 && usable(s).includes(m0) ? m0 : usable(s)[0]); $('act').disabled = true; await new Promise(r => setTimeout(r, 60));
  let bad = false; try { await initScene(s, phaseOf(S.time), p => { if (!bad && playing && sc.spot === s) $('wait').textContent = `釣り場へ移動中… ${Math.round(p * 100)}%`; }); } catch (e) { bad = true; if (!playing || sc.spot !== s) return; $('wait').textContent = /WebGL/i.test(e?.message) ? 'この端末では3D表示を使えないため、釣り場を開けません。' : '写真の読み込みに失敗しました。通信を確認して、マップからもう一度開いてください。'; return; }
  if (!playing || sc.spot !== s) return; setSpot(); sizeScene(); $('wait').hidden = true; $('act').disabled = false; loadSounds(); last = performance.now(); if (!looping) { looping = true; requestAnimationFrame(loop); }
}
let looping = false;
function leave() { playing = false; ambience(0, false); $('play').hidden = true; $('home').hidden = false; save(); renderHome(); }
const say = t => { if ($('say').textContent !== t) $('say').textContent = t; };
const act = (t, hit) => { if ($('act').textContent !== t) $('act').textContent = t; $('act').classList.toggle('hit', !!hit); };
function gauge(k, v = 0) { const g = $('gauge'); if (k !== 'pow' || !g.classList.contains('pow')) g.className = k; g.style.setProperty('--p', v + '%'); g.lastElementChild.style.left = k === 'pow' ? 0 : v + '%'; }
function tabs() { const u = usable(sc.spot); $('tabs').innerHTML = u.map(m => `<button data-m="${m}" aria-pressed="${m === sc.mid}" ${sc.st !== 'idle' ? 'disabled' : ''}>${METHODS[m].s}</button>`).join(''); }
function idle(msg) {
  sc.st = 'idle'; sc.hold = false; sc.rodT = 0; cue(); sc.hook = null; sc.wt = 0; gsay = msg ? sc.t + 3 : sc.t + 1.2; sc.fish.forEach(q => { if (q.st !== 'swim' && q.st !== 'flee') q.st = 'flee', q.ft = 1; });
  gauge('off'); act('長押しでキャスト'); $('bRet').hidden = true; tabs(); const wd = windAt(sc.spot.id); say(msg || (Math.abs(wd.x) > 6 && Math.random() < .6 ? `風で仕掛けが${wd.x > 0 ? '右' : '左'}へ流される。少し${wd.x > 0 ? '左' : '右'}をねらおう` : '') || `${phase() === 3 ? '青白い影' : '黒い影'}が魚。${sc.fish.some(q => q.nushi) ? 'ひときわ大きなヌシの影もいる！ ' : sc.m.mode === 'lure' ? '真上は驚くので、少し奥へ投げよう' : '左右にドラッグしてねらおう'}`);
}
function press() {
  if (!playing || OP || $('dlg').open || $('res').open || sc.hold) return; sc.hold = true; sc.h = 0; sc.tp.push(sc.t); $('act').classList.add('down'); audio();
  if (sc.st === 'idle') { sc.st = 'charge'; sc.t = 0; tabs(); say('いいところではなす！'); act('はなしてキャスト'); return; }
  if (sc.st === 'land') { if (sc.t > .5) landed(); return; }
  if (sc.st !== 'work') return;
  const b = sc.fish.find(q => q.st === 'bite'); if (b) return strike(b);
  if (sc.m.mode === 'lure') { sc.jolt = 1; sc.y = Math.max(.1, sc.y - .07); }
  if (sc.m.mode === 'bait') {
    const n = sc.fish.find(q => q.st === 'nibble'); if (n) { n.st = 'flee'; n.ft = 2; pop('早すぎた！', '#fff'); beep(200, .2, 'sine', .12, 120); say('まだ前アタリ。竿が大きく曲がるまで待とう'); sc.wt = 1; return; }
    if (sc.wt > 1 && sc.cool <= 0) { sc.cool = 1.2; sc.jolt = -1.4; sc.fish.forEach(q => { if (q.st === 'swim' && gap(q) < 22) q.cd -= .8; }); beep(320, .06); }
  }
}
function release() {
  if (!sc.hold) return; sc.hold = false; sc.h = 0; $('act').classList.remove('down');
  if (sc.st === 'charge') { const mx = GEAR.rod.l[S.own.rod].v; const w = windAt(sc.spot.id); sc.x = sc.cast = Math.max(5, sc.pow * mx * (1 + clamp(w.z, -12, 12) * .011)); sc.a = clamp(sc.aim + w.x * .009 * Math.min(1.2, sc.x / 60), -.58, .58); sc.y = .02; sc.st = 'fly'; sc.t = 0; sc.tp = []; sc.ft = SWING + .55 + sc.x * .0135; gauge('off'); say('それっ！'); act('着水を待つ'); setTimeout(() => play('cast', .5 + sc.pow * .35, rand(.86, .98)), 190); S.time += 15; hud(); return; }
}
// 空振りしたときに、何がずれていたかを伝える
const missTip = () => { if (sc.cast < 25) return `${Math.round(sc.cast)}mでは近すぎる。魚は沖にいるので、力をためて遠くへ投げよう`; const near = sc.fish.filter(q => q.x < GEAR.rod.l[S.own.rod].v + 8); return !near.length ? '魚は竿の届かない沖にいる。竿を買うか、別の釣り方で' : near.filter(q => q.y > .7).length > near.length / 2 ? '底にいる魚が多い。着水したらはなしたまま、底まで沈めてから巻こう' : '魚は気づかなかった。影の少し奥に投げて、目の前を通そう'; };
const SWING = .42; // 竿を振り抜いてから仕掛けが離れるまで
const gap = q => Math.hypot(q.x - sc.x, (q.a - sc.a) * sc.x);
function strike(q) {
  const good = q.be < .35, f = q.f, rel = (q.size - f.sz[0]) / (f.sz[1] - f.sz[0]), P = f.pw * (.75 + .55 * Math.min(1, rel)) * (q.nushi ? 1.3 : 1); q.st = 'hook'; sc.st = 'fight'; sc.hook = q; sc.rodT = 0;
  Object.assign(q, { P, rel, stam: good ? .8 : 1, ev: 'rest', mt: rand(.5, .9), side: Math.random() < .5 ? -1 : 1, av: 0, good, hot: 0, slack: 0, bad: 0, tec: 0, runs: 0, last: P < .85 }); q.x = sc.x; q.a = sc.a; q.y = sc.y; sc.ten = 34; splash(q.x, q.a, 10); water('splash2', q.x, q.a, 1.2);
  pop(good ? '会心の合わせ！' : 'ヒット！', '#ffd45a'); beep(440, .1); beep(880, .18, 'triangle', .14, 880, .09); $('bRet').hidden = true; act('長押しで巻く');
}
function lost(msg, s) { const q = sc.hook; q.ev = ''; pop(s, '#ff8d70'); beep(300, .4, 'sawtooth', .08, 90); q.st = 'flee'; q.ft = 2; idle(msg); }
function land() {
  const q = sc.hook, f = q.f, cm = Math.round(q.size * 2) / 2, n = q.cnt || 1, skill = q.runs ? Math.round(q.tec / q.runs * 3) : 0, old = S.book[f.id], isNew = !old, rec = old && cm > old.m;
  let p = f.pt * (.65 + 1.1 * q.rel) * n; if (q.good) p *= 1.1; p *= 1 + skill * .1; if (q.nushi) p *= 1.8; p = Math.round(p / 5) * 5 || 5; const bonus = isNew ? Math.max(30, f.pt) : 0;
  S.book[f.id] = { c: (old?.c || 0) + n, m: Math.max(cm, old?.m || 0) }; const sp = S.sp[sc.spot.id] ||= []; if (!sp.includes(f.id)) sp.push(f.id);
  for (const k in stay) stay[k] *= .9; stay[sc.spot.id] = (stay[sc.spot.id] || 0) + 1; S.pt += p + bonus; S.total += p + bonus; S.time += 15; dropFish(q); sc.fish[sc.fish.indexOf(q)] = spawn(); hush = true; save(); hush = false;
  const st = q.nushi ? 'ヌシを釣った！' : isNew ? '初めての魚！' : rec ? '自己記録更新！' : q.rel > .8 ? '特大サイズ！' : n > 1 ? `${n}匹いっぺんに！` : f.id === 'fugu' ? '外道…' : '釣れた！';
  // 抜き上げて、こちらへ掲げて見せてから結果へ。押せばすぐ結果へ進む
  const big = isNew || rec || q.nushi || q.rel > .8; sc.st = 'land'; sc.hold = false; $('act').classList.remove('down'); sc.t = calm ? 1.5 : 0; sc.rodT = 0; sc.tp = []; sc.got = { f, size: q.size, n, a: q.a, big, end: big ? 3.7 : 2.9, tx: `${f.n} ${cm}cm${n > 1 ? ` ×${n}` : ''}`, st, open }; gauge('off'); cue(); $('bRet').hidden = true; act('結果を見る'); say(q.size > 60 ? '一気に抜き上げろ！' : '抜き上げた！');
  function open() { idle(); quests(); $('flag').innerHTML = `<span class="stamp${isNew || rec || q.nushi ? ' new' : ''}">${st}</span><canvas id="board" width="1120" height="560" role="img" aria-label="計測板にのせた${f.n}、${cm}cm"></canvas><h2 id="rn">${f.n}</h2><div class="rs"><span><b>${cm}</b> cm${n > 1 ? ` ×${n}` : ''}</span><span class="p"><b>+${num(p + bonus)}</b> pt</span></div><p class="rn">${[bonus && `初釣果ボーナス ${num(bonus)}pt`, q.good && '会心の合わせ +10%', skill && `竿さばき +${skill * 10}%`, !isNew && !rec && `自己記録 ${old.m}cm`].filter(Boolean).map(t => `<span>${t}</span>`).join(' ')}</p>${tip()}<div class="rb"><button class="big" id="again">もう一投</button><button id="tomap">マップへ</button></div>`;
  measure($('board'), f, cm); $('res').showModal(); $('again').onclick = () => $('res').close(); $('tomap').onclick = () => { $('res').close(); leave(); }; if ($('toshop')) $('toshop').onclick = () => { $('res').close(); leave(); shop(nextGoal().key); }; save(); }
}
function landed() { const g = sc.got; if (!g) return; sc.got = null; cue(); g.open(); }
function landing() { // 釣り上げの進行。音と文字をここで出す
  const g = sc.got; if (!g) return; const at = (k, t) => sc.t >= t && !g[k] && (g[k] = 1);
  if (at('s1', .22) && !calm) { splash(3, g.a, 34); play('jump', .6); pop('釣れた！', '#ffd45a'); navigator.vibrate?.(90); }
  if (at('s2', 1.5)) { cue(g.tx, 'l0'); say(g.st); (g.big ? [523, 659, 784, 1047, 784, 1047] : [523, 659, 784]).forEach((h, i) => beep(h, .2, 'triangle', .13, h, i * .1)); }
  if (sc.t >= g.end) landed();
}
const tip = () => { const g = nextGoal(); return !g ? '' : S.pt >= g.p && !g.need ? `<button class="can" id="toshop">「${g.n}」が買えます。釣具屋へ</button>` : `<p class="can no2">「${g.n}」まであと ${num(g.p - S.pt)}pt</p>`; };
function update(dt) {
  sc.t += dt; sc.wt += dt; sc.h += dt; sc.cool = (sc.cool || 0) - dt; sc.jolt *= Math.exp(-dt * 8); let bend = 0, el = .92, up = 0, lean = 0; const { st, m } = sc; const kd = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (kd && (st === 'idle' || st === 'charge')) sc.aim = clamp(sc.aim + kd * dt * .5, -.5, .5);
  if (st === 'charge') { sc.pow = .5 - .5 * Math.cos(sc.t * 1.8); gauge('pow', sc.pow * 100); { const w = windAt(sc.spot.id); guiding() && target() || say(`${Math.round(Math.max(5, sc.pow * GEAR.rod.l[S.own.rod].v * (1 + clamp(w.z, -12, 12) * .011)))}m　いいところではなす！${Math.abs(w.x) > 4 ? `　風で${w.x > 0 ? '右' : '左'}へ流れる` : ''}`); }; }
  if (st === 'fly') { el = .6; if (sc.t >= sc.ft) { sc.st = 'work'; sc.wt = 0; sc.cool = 0; splash(sc.x, sc.a); water('plop', sc.x, sc.a, 1.5); $('bRet').hidden = false; const near = m.mode === 'lure' && sc.fish.filter(q => q.st === 'swim' && gap(q) < 2.2); if (near.length) near.forEach(q => { q.st = 'flee'; q.ft = 1.2; }); say(near.length ? '真上に落ちて驚かせた。少し奥へ投げて、影の前を通そう' : m.mode === 'bait' ? 'アタリを待とう。竿先がコツコツしても、まだがまん' : '影のそばを通そう。長押しで巻く、連打でしゃくる、はなすと沈む'); act(m.mode === 'bait' ? '軽く押して誘う' : '長押しで巻く'); } }
  if ((st === 'idle' || st === 'charge') && guiding()) { const g = guideIdle(dt); if (g) say(g); }
  for (const q of sc.fish) swim(q, dt);
  guideWork();
  if (st === 'work') {
    el = .55; const bite = sc.fish.find(q => q.st === 'bite');
    if (m.mode === 'bait') { sc.y += clamp(m.depth - sc.y, -.5 * dt, .45 * dt); }
    else if (!bite) { if (sc.hold) { sc.x -= GEAR.reel.l[S.own.reel].v * .68 * dt; sc.y += (.12 - sc.y) * dt * (sc.mid === 'egi' ? 1.8 : .9); sc.reelA += dt * 14; bend = .14; } else sc.y = Math.min(.95, sc.y + dt * .28); if (sc.x <= 4) return idle(missTip()); }
    if (bite) bend = 1; else if (sc.jolt > .2) bend = .35;
  }
  if (st === 'land') { landing(); if (sc.st !== 'land') return; const t = sc.t; bend = t < .16 ? .5 : t < .95 ? 1.05 : .12; el = t < .16 ? .75 : 1.5; lean = t < .16 ? -.08 : t < .8 ? .2 : 0; }
  if (st === 'fight') { fight(dt); if (sc.st !== 'fight') return; bend = .3 + sc.ten / 100 * .75 + (sc.hook.ev === 'run' ? Math.sin(sc.t * 31) * .05 : 0); el = sc.hold ? 1.32 : 1.12; lean = sc.hold ? .13 : .05; if (sc.hold) sc.reelA += dt * 16; }
  const e = 1 - Math.exp(-dt * 12); sc.bend += (bend - sc.bend) * e; sc.el += (el - sc.el) * (st === 'fly' ? 1 - Math.exp(-dt * 20) : e * .8); const kr = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (kr || sc.kr) sc.rodT = kr; sc.kr = kr; sc.rod += ((st === 'fight' ? sc.rodT : 0) - sc.rod) * (1 - Math.exp(-dt * 9)); sc.up += (up - sc.up) * e; sc.lean += (lean - sc.lean) * e * .7;
}
function swim(q, dt) {
  const m = sc.m, busy = sc.fish.some(o => o !== q && ['come', 'chase', 'nibble', 'bite', 'hook'].includes(o.st)); q.cd -= dt;
  if (q.st === 'swim') {
    q.a += q.dir * q.v * dt / Math.max(9, q.x); q.x += Math.sin(q.s + sc.t * .11) * .5 * dt; const [a, b] = q.f.r; q.x = clamp(q.x, a, b); if (q.a > .56) q.dir = -1; if (q.a < -.56) q.dir = 1; if (Math.random() < dt * .06) q.dir *= -1;
    if (sc.st !== 'work' || busy) return; const dx = gap(q);
    if (m.mode === 'bait') { if (sc.wt > .8 && q.cd <= 0 && dx < Math.min(70, 9 + sc.wt * 4)) { q.cd = .5; if (Math.random() < .2 * q.md * biteMul(q.f)) q.st = 'come'; } }
    else if (dx < 15 && Math.abs(q.y - sc.y) < .62 && Math.random() < dt * 1.7 * q.md * biteMul(q.f)) { q.st = 'chase'; q.int = .2; q.qt = 0; beep(520, .06, 'sine', .08); }
  } else if (q.st === 'come') {
    const dx = sc.x + 1.5 - q.x; q.dir = Math.sign(dx) || -1; q.x += clamp(dx, -9 * dt, 9 * dt); q.y += clamp(sc.y - q.y, -.5 * dt, .5 * dt); q.a += (sc.a - q.a) * (1 - Math.exp(-dt * 1.6));
    if (Math.abs(dx) < .6 && gap(q) < 3) { q.dir = -1; q.st = 'nibble'; q.nn = Math.floor(rand(1, 4)); q.nt = rand(.4, .9); }
  } else if (q.st === 'nibble') {
    q.x = sc.x + 1.5; q.y = sc.y; q.a = sc.a; if ((q.nt -= dt) <= 0) { if (q.nn-- > 0) { sc.jolt = 1; q.nt = rand(.45, 1.1); pop('コツッ', '#fff'); beep(700, .05, 'sine', .1); say('前アタリ…まだがまん'); } else bite(q); }
  } else if (q.st === 'chase') {
    const dx = sc.x + 3 - q.x; q.dir = dx > .5 ? 1 : -1; q.x += clamp(dx, -13 * dt, 13 * dt); q.y += clamp(sc.y - q.y, -.6 * dt, .6 * dt); q.a += (sc.a - q.a) * (1 - Math.exp(-dt * 2.2));
    const h = sc.h, n = sc.tp.filter(v => sc.t - v < 1.3).length, L = q.f.like, k = L === 'steady' ? (sc.hold && h > .35 ? .5 : !sc.hold && h > .5 ? -.4 : 0) : L === 'fast' ? (n >= 3 ? .62 : h > .6 ? -.35 : 0) : L === 'stop' ? (sc.hold ? h < 1.7 ? .36 : -.4 : h < 1.3 ? .42 : -.3) : n >= 2 && !sc.hold && h > .3 ? .85 : sc.hold && h > .6 ? -.45 : !sc.hold && h > 2 ? -.3 : .05;
    q.qt += dt; q.int = Math.min(1.05, q.int + dt * k); gauge('mood', clamp(q.int, 0, 1) * 100); const know = S.book[q.f.id] || guiding() && (q.qt > 2 || Object.keys(S.book).length < 2); if (guiding()) (S.book[q.f.id]?.c || 0) < 3 ? coax(q, know) : cue();
    say(know ? `${S.book[q.f.id] ? q.f.n + 'だ！ ' : 'この魚の好みは'}「${LIKE[L]}」${k > 0 ? '…いいぞ！' : ''}` : k > .1 ? '食い気が上がってきた！ その動きだ' : k < 0 ? '興味をなくしそう。巻く・止める・連打を変えてみよう' : '何かが追ってきた！ 好みの動きをさがそう');
    if (q.int >= 1 && (L === 'steady' ? sc.hold : L === 'fast' || !sc.hold)) return bite(q); if (q.int <= 0 || q.qt > 11) { q.st = 'flee'; q.ft = 1.2; gauge('off'); cue(); pop('見切られた', '#fff'); say(`見切られた。いまの魚は「${LIKE[L]}」が好みらしい`); }
  } else if (q.st === 'bite') {
    q.x = sc.x + 1.2; q.y = sc.y; q.a = sc.a; q.be += dt; sc.jolt = Math.sin(q.be * 40) * .8; if (q.cnt && q.cnt < 3 && q.be > q.cnt * .75) { q.cnt++; pop(`${q.cnt}匹目！`, '#ffd45a'); beep(880 + q.cnt * 160, .12, 'square', .07); } if ((q.bt -= dt) <= 0) { q.st = 'flee'; q.ft = 2; if (m.mode === 'bait') idle('エサを取られた！ 竿が曲がったらすぐ押そう'); else { say('すっぽ抜け。竿が曲がったらすぐ押そう'); act('長押しで巻く'); } }
  } else if (q.st === 'flee') { q.x += 12 * dt; q.a += q.dir * dt * .1; if ((q.ft -= dt) <= 0 || q.x > 128) { const n = spawn(); if (n.f !== q.f) V.ok && dropFish(q); Object.assign(q, n, { cd: 1.5, p3: null }); } }
}
function bite(q) {
  const many = q.f.multi && sc.mid === 'sabiki'; q.st = 'bite'; q.be = 0; q.cnt = many ? 1 : 0; q.bt = many ? rand(1.3, 2.7) : (q.f.pw < .5 ? .95 : q.f.pw < 1.2 ? .82 : .75) + [0, .07, .12, .18][S.own.rod] + (sc.hold ? .3 : 0); gauge('off');
  pop('アタリ！', '#ff9d6b'); beep(980, .16, 'square', .07); beep(1300, .16, 'square', .07, 1300, .12); navigator.vibrate?.(60); say(many ? 'すぐ合わせる？ 待てば追い食い、欲ばると逃げる' : 'いまだ、押して合わせる！'); act('合わせる！', true); if (sc.hold) { sc.hold = false; sc.h = 0; $('act').classList.remove('down'); }
}
const CUE = { jump0: '跳ねるぞ！ はなして！', jump: '跳ねた！ はなして！', dive: '根に潜る！ 巻いて止めろ！' };
function cue(t = '', c = '') { const e = $('cue'); if (e.dataset.t !== t) { e.dataset.t = t; $('cueT').textContent = t; } const k = sc.st === 'fight' ? c : c + ' lite'; if (e.className !== k) e.className = k; e.hidden = sc.st !== 'fight' && !t; }
// 掛けた魚とのやりとり。走ったら竿を逆へ倒す、跳ねたらゆるめる、潜ったら巻いて止める
function fight(dt) {
  const q = sc.hook, act = q.f.act, r = q.P / GEAR.line.l[S.own.line].v, spd = GEAR.reel.l[S.own.reel].v, weak = q.stam <= 0; q.mt -= dt;
  if (q.mt <= 0) {
    const was = q.ev; if (was === 'run') { q.runs++; if (q.tm > q.rl * .45) { q.tec++; pop('いなした！', '#9ff0c8'); beep(660, .07); beep(990, .1, 'triangle', .1, 990, .06); } }
    if (was === 'jump0') { q.ev = 'jump'; q.mt = .95; q.jh = 0; jump(); }
    else if (was !== 'rest' || weak) { q.ev = 'rest'; q.mt = weak ? 9 : rand(1, 1.9) * (1.5 - q.stam * .6); }
    else {
      const d = Math.random(), end = !q.last && q.x < 18; q.ev = end ? 'run' : act === 'jump' && d < .45 && q.x > 7 && (q.jn = (q.jn || 0) + 1) < 3 ? 'jump0' : act === 'dive' && d < .55 ? 'dive' : 'run'; q.side = Math.random() < .3 ? q.side : -q.side; if (q.a > .4) q.side = -1; if (q.a < -.4) q.side = 1;
      q.str = 1; q.mt = q.rl = q.ev === 'jump0' ? .5 : q.ev === 'dive' ? 1.7 : rand(1, 1.6) * (act === 'dash' ? 1.35 : 1) * Math.min(1, .55 + q.P * .4); q.tm = 0; q.dv = 0;
      if (end) { q.last = true; q.stam = Math.max(q.stam, .45); q.mt = q.rl = 2.3; q.str = 1.35; pop('さいごのひと暴れ！', '#ff9d6b'); }
      if (q.P > .4) { splash(q.x, q.a, 9); water('splash', q.x, q.a, 1.1); }
    }
  }
  const run = q.ev === 'run', m = run ? clamp(-sc.rod * q.side, -1, 1) : 0, hd = sc.hold; q.run = run || q.ev === 'dive'; if (run && m > .4) q.tm += dt;
  let tgt = hd ? 40 + r * 30 : r * 9 + 3; if (run) { const k = q.str * Math.min(1, .72 + (q.rl - q.mt) * 1.2); tgt = hd ? 40 + r * k * (86 - 62 * m) : r * k * (44 - 24 * m); } /* 走り出しは少し間を置いて重くなる */ if (q.ev === 'dive') tgt = hd ? Math.min(96, 44 + r * 42) : r * 20; /* 案内どおり巻いて切れることはない */ if (q.ev === 'jump') tgt = hd ? 125 : 14; if (weak) tgt = hd ? 38 + r * 12 : 8;
  sc.ten = clamp(sc.ten + (tgt - sc.ten) * (1 - Math.exp(-dt * (hd ? q.run ? 3 : 2.2 : 3.4))), 0, 104);
  if (hd) q.x -= spd * (1.15 - .5 * Math.min(1, r / 1.6)) * (weak ? 1.5 : run ? .12 + .3 * Math.max(0, m) : q.ev === 'dive' ? .3 : 1) * dt; if (run) q.x += q.str * Math.min(3, .6 + q.P) * (hd ? .7 : 2) * (act === 'dash' ? 1.5 : 1) * (1 - .55 * Math.max(0, m)) * dt; q.x = Math.min(q.x, 125);
  q.av += ((run ? q.side * (.11 + .03 * Math.min(3, q.P)) * (1 - .5 * Math.max(0, m)) : 0) - q.av) * (1 - Math.exp(-dt * 3)); q.a = clamp(q.a + q.av * dt * (14 / Math.max(9, q.x)) ** .5, -.55, .55); sc.a = q.a; q.dir = q.side;
  q.y += ((q.ev[0] === 'j' ? .04 : q.ev === 'dive' ? .97 : q.x < 9 || weak ? .1 : run ? Math.min(q.f.y, .6) : .35) - q.y) * dt * (q.ev === 'rest' ? .9 : 2.2);
  q.stam = Math.max(0, q.stam - dt * (run ? m > .4 ? .32 : hd ? .06 : .02 : hd ? .09 : .01) / (.45 + q.P * .42));
  if (q.ev === 'jump' && hd) q.jh += dt; if (q.ev === 'dive') q.dv += hd ? 0 : dt; q.hot = sc.ten >= 98 ? q.hot + dt : 0; q.slack = sc.ten < (act === 'squid' ? 13 : 6) ? q.slack + dt : 0;
  const warn = sc.ten > 80, loose = q.slack > .4; gauge('ten', Math.min(99, sc.ten)); $('gauge').classList.toggle('warn', warn);
  const arrow = q.side > 0 ? '◀ 竿を左へ' : '竿を右へ ▶'; q.hi = sc.ten > 82 || q.hi && sc.ten > 68; if (q.hi && hd) cue('切れる！ はなして！', 'danger'); else cue(run ? m > .4 ? 'いいぞ、いなしてる！' : arrow : CUE[q.ev] || (weak ? '弱った！ 一気に巻け！' : '巻け！'), run ? m > .4 ? 'ok' : q.side > 0 ? 'l' : 'r' : q.ev === 'rest' ? 'ok' : 'danger'); $('hp').style.width = q.stam * 100 + '%'; $('cueD').textContent = `${Math.ceil(q.x)}m`;
  say(warn ? '糸が切れそう！ いったんはなす' : loose ? act === 'squid' ? 'イカはゆるめるとはずれる！ 巻いて！' : 'ゆるみすぎ！ 巻いて！' : run ? '走る向きと逆へ、画面をなぞって竿を倒す' : q.ev === 'dive' ? '長押しで底から引きはがす' : q.ev[0] === 'j' ? '張ったままだと針がはずれる' : weak ? '長押しで足元まで寄せよう' : '休んでいる間に巻いて寄せる');
  if (q.hot > .32) return lost('ラインが切れた…。走ったら竿を逆へ倒し、赤くなる前にはなそう', 'プツン！'); if (q.slack > (act === 'squid' ? 1.3 : 2.6)) return lost(act === 'squid' ? 'イカがはずれた…。止めずに巻き続けよう' : '針が外れた…。ゆるめすぎに注意', 'バラした…');
  if (q.ev === 'jump' && (q.jh > .8 || q.jh > .4 && Math.random() < dt * .8)) return lost('跳ねたときに針がはずれた…。跳ねる合図ではなそう', 'バラした…'); if (q.ev === 'dive' && q.dv > 1.15) return lost('根に潜られた…。潜りはじめたら巻いて止めよう', '根がかり…'); if (q.x <= 3) land();
}
function dropFish(q) { if (q.m3) s3rm(V.wf, q.m3); if (q.sh3) { V.sh.remove(q.sh3); q.sh3.material.dispose(); } q.m3 = q.sh3 = null; q.p3 = null; }
let slow = 0;
function loop(now) {
  if (!playing) { looping = false; return; } const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (!$('res').open && !document.hidden) (OP ? opTick : update)(dt); if (playing) ambience(dt);
  if (playing) { slow = slow * .97 + (raw > .034 ? .03 : 0); if (slow > .7 && V.dpr > .75) { V.dpr *= .8; slow = 0; sizeScene(); } drawScene(now / 1000, dt); } requestAnimationFrame(loop); // 重い端末では解像度を下げる
}
function measure(c, f, cm) { // 魚を計測板にのせた写真
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.createImageData(w, h), d = im.data; for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) { const v = (.52 + .22 * fbm(x / 90, y / 30) + .1 * (rnd(x + y * 131) - .5)) * (.72 + .5 * Math.exp(-(((x - w * .35) / w) ** 2 + ((y - h * .1) / h) ** 2) * 2)); d[o] = 62 * v; d[o + 1] = 74 * v; d[o + 2] = 80 * v; d[o + 3] = 255; } g.putImageData(im, 0, 0);
  const x0 = 70, len = w - 150, max = cm * 1.06, px = len / max, y0 = 92, bh = h - 150; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26; g.shadowOffsetY = 12; const B = g.createLinearGradient(0, y0, 0, y0 + bh); B.addColorStop(0, '#f2f1ea'); B.addColorStop(.5, '#e3e3dc'); B.addColorStop(1, '#cfd0ca'); g.fillStyle = B; g.beginPath(); g.roundRect(x0 - 34, y0, w - x0 - 6, bh, 10); g.fill(); g.restore(); g.fillStyle = '#1d5f8d'; g.fillRect(x0 - 34, y0, 34, bh);
  const st = cm < 30 ? 5 : cm < 70 ? 10 : 20; for (let i = 0; i <= max; i++) { const X = x0 + i * px, big = i % st === 0, mid = i % (st / 2) === 0; if (px < 5 && !mid && !big) continue; g.fillStyle = big ? '#b3261a' : '#2a3338'; g.fillRect(X, y0, big ? 3 : 1.4, big ? bh : mid ? 34 : 20); if (big && i) { g.font = '700 30px "Zen Kaku Gothic New",sans-serif'; g.textAlign = 'right'; g.fillText(i, X - 7, y0 + bh - 14); } }
  for (let i = 0; i < 90; i++) { const X = x0 + rnd(i) * (w - x0 - 50), Y = y0 + rnd(i + 200) * bh, r = 1.5 + rnd(i + 90) ** 3 * 7; const G = g.createRadialGradient(X - r * .3, Y - r * .4, 0, X, Y, r); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(.5, 'rgba(255,255,255,.15)'); G.addColorStop(1, 'rgba(40,60,70,.35)'); g.fillStyle = G; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); }
  const k = cm * px / FL, sp = sprite(f); g.save(); g.translate(x0 - FX * k, y0 + bh * .47 - FY * k); g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(10,18,22,.65)'; g.shadowBlur = 22; g.shadowOffsetX = 5; g.shadowOffsetY = 15; g.drawImage(sp, 0, 0, FW * k, FH * k); g.restore();
}

/* ---------- 操作 ---------- */
$('map').addEventListener('click', e => { const g = e.target.closest('.pin'); if (g) pick(g.dataset.s); });
$('map').addEventListener('keydown', e => { const g = e.target.closest('.pin'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.s, true); } });
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const at = $('chips').scrollLeft; pick(b.dataset.s); $('chips').scrollLeft = at; });
$('bShop').onclick = () => shop(); $('bBook').onclick = book; $('bQuest').onclick = quest; $('bCredit').onclick = credit; $('dx').onclick = () => $('dlg').close(); $('bBack').onclick = leave;
$('bMute').onclick = () => { S.mute = !S.mute; save(); if (S.mute) ac?.suspend(); else { audio(); loadSounds(); } };
$('bRet').onclick = () => { if (sc.st === 'work') idle('仕掛けを回収した。もう一度投げてみよう'); };
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b && sc.st === 'idle') setMethod(b.dataset.m); });
$('act').addEventListener('pointerdown', v => { if (v.button) return; v.preventDefault(); holdId = v.pointerId; holdX = v.clientX; press(); });
addEventListener('pointermove', v => { if (v.pointerId === holdId && sc.st === 'fight' && Math.abs(v.clientX - holdX) > 12) sc.rodT = clamp((v.clientX - holdX) / 45, -1, 1); }); // 巻く指をそのまま左右にずらしても竿が倒れる
let holdId = null, holdX = 0, drag = null; const lean = v => { const b = cv.getBoundingClientRect(); sc.rodT = clamp((v.clientX - b.left - b.width / 2) / (b.width * .18), -1, 1); };
cv.addEventListener('pointerdown', v => { drag = [v.clientX, sc.aim]; cv.setPointerCapture(v.pointerId); if (sc.st === 'fight') lean(v); });
cv.addEventListener('pointermove', v => { if (!drag) return; if (sc.st === 'fight') lean(v); else if (sc.st === 'idle' || sc.st === 'charge') sc.aim = clamp(drag[1] + (v.clientX - drag[0]) / cv.clientWidth * 1.1, -.5, .5); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => drag = null);
const keys = {}; addEventListener('keydown', e => { if (playing && !OP && e.key.startsWith('Arrow')) { keys[e.key] = 1; e.preventDefault(); } }); addEventListener('keyup', e => delete keys[e.key]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === holdId) { holdId = null; release(); } }); // 押した指だけを見る。もう片方の指でねらいを動かせる
addEventListener('blur', release);
addEventListener('keydown', e => { if (e.code !== 'Space' || !playing || OP || document.querySelector('dialog[open]')) return; e.preventDefault(); if (!e.repeat) press(); });
addEventListener('keyup', e => { if (e.code === 'Space' && playing && !document.querySelector('dialog[open]')) { e.preventDefault(); release(); } });
$('play').addEventListener('contextmenu', e => e.preventDefault());
const sizeWatch = new ResizeObserver(() => { if (playing && V.ok && V.gr) { sizeScene(); drawScene(performance.now() / 1000, 0); } }); sizeWatch.observe($('stage'));
const mapWatch = new ResizeObserver(() => { if (!playing) drawMap(); }); mapWatch.observe($('map'));
renderHome(); if (window.claude?.use) connect(); addEventListener('load', () => { if (!S.op) storyStart(); }); (window.requestIdleCallback || setTimeout)(() => loadThree().catch(() => {}));
