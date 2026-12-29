// 天気・風・潮。どれもゲーム内の日時だけから決まるので、保存データには何も足さない。
const WX = ['晴れ', 'くもり', '雨', '強い風'], DIR = ['北', '北東', '東', '南東', '南', '南西', '西', '北西'];
const FACE = { mikasa: 318, atago: 45, odo: 352, iki: 8, imazub: 125, imazu: 45, park: 85, karadomari: 92, nishiura: 358, nogita: 228, b1: 152, b2: 52, b3: 112 }; // 釣り場が向いている方位
const dayOf = t => Math.floor(t / 1440), hash = (d, k) => { const x = Math.sin(d * 127.1 + k * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
function weatherOf(d) { // 初日は晴れ。冬の福岡なので風は北西寄りが多い
  const r = hash(d, 1), w = d < 1 ? 0 : r < .42 ? 0 : r < .66 ? 1 : r < .86 ? 2 : 3, [lo, hi] = [[1, 4], [2, 6], [3, 7], [9, 12]][w], q = hash(d, 3);
  return { w, ws: Math.round(lo + (hi - lo) * hash(d, 2)), from: q < .3 ? 7 : q < .5 ? 0 : q < .62 ? 1 : Math.floor(hash(d, 4) * 8) };
}
const wx = (t = S.time) => weatherOf(dayOf(t));
function windAt(id, t = S.time) { const o = wx(t), a = (o.from * 45 + 180 - FACE[id]) * Math.PI / 180; return { ...o, x: Math.sin(a) * o.ws, z: Math.cos(a) * o.ws }; } // x: 右へ吹く強さ z: 沖へ吹く強さ
const windWord = o => o.ws < 3 ? 'ほぼ無風' : Math.abs(o.z) > Math.abs(o.x) * 1.4 ? (o.z > 0 ? '追い風' : '向かい風') : o.x > 0 ? '左からの風' : '右からの風';
// 潮。満ち引きは約12時間25分の周期、大潮と小潮は約15日の周期
const TIDE = [['大潮', 1], ['大潮', 1], ['中潮', .9], ['中潮', .8], ['中潮', .7], ['中潮', .6], ['小潮', .45], ['小潮', .38], ['小潮', .34], ['長潮', .3], ['若潮', .42], ['中潮', .6], ['中潮', .75], ['中潮', .88], ['大潮', .96]];
function tideOf(t = S.time) { const [n, A] = TIDE[dayOf(t) % 15], p = (t - 210) / 745 * Math.PI * 2, v = -Math.sin(p); return { n, lv: Math.cos(p) * A, flow: Math.abs(v), up: v > 0, s: Math.abs(v) < .3 ? '潮止まり' : v > 0 ? '上げ潮' : '下げ潮' }; }
const tideMul = (t = S.time) => .72 + .6 * tideOf(t).flow * (.55 + .45 * TIDE[dayOf(t) % 15][1]);
// 天気と魚の相性 [晴れ, くもり, 雨, 強い風]
const WLIKE = { seabass: [.85, 1.25, 1.6, 1.5], chinu: [.9, 1.2, 1.45, 1.2], hirame: [.85, 1.2, 1.1, 1.6], sagoshi: [1.1, 1.2, .9, 1.1], yazu: [1, 1.2, 1, 1.25], kis: [1.35, 1, .7, .55], haze: [1.2, 1.1, .8, .8], sayori: [1.45, 1, .6, .5], aji: [1, 1.3, 1.1, .8], maruaji: [1.1, 1.2, 1, .8], mebaru: [.9, 1.3, 1.3, .6], kasago: [1, 1.1, 1.1, 1], aori: [1.35, 1.1, .6, .5], kensaki: [1.2, 1.2, .8, .6], tachiuo: [.9, 1.35, 1.2, .8], magochi: [1.2, 1.1, .9, .9], madai: [1, 1.25, 1.1, .9], buri: [.9, 1.15, 1.2, 1.4], hiramasa: [.9, 1.1, 1.1, 1.5], ara: [.8, 1.2, 1.35, 1.1] };
const wLike = (f, t = S.time) => WLIKE[f.id]?.[wx(t).w] ?? 1;
const nowBest = (s, t = S.time) => s.fish.map(i => [i, wLike(F[i], t) * (F[i].tm?.[phaseOf(t)] ?? 1)]).filter(q => q[1] >= 1.3).sort((a, b) => b[1] - a[1]).slice(0, 2).map(q => q[0]);
const windText = o => o.ws < 3 ? '風ほぼなし' : `${DIR[o.from]}の風${o.ws}m`;
