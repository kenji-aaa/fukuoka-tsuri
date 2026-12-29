// ゲームのデータ。1〜10のスポットは「福岡市魚釣りマップ」(2026.12.25) の内容、座標もマップの図面から取得。
// boat: のスポットと船の魚はゲーム用に追加したもの。
const TYPES = {
  river: { n: '河口・護岸', c: '#176ca3' },
  sand: { n: '砂浜・サーフ', c: '#b87a12' },
  port: { n: '漁港・堤防', c: '#23704f' },
  pier: { n: '管理釣り施設', c: '#84509a' },
  boat: { n: '船釣り', c: '#c8321f' },
};

// mode: bait = 待って合わせる / lure = 巻いて止めて誘う。depth は仕掛けが止まる深さ(0=水面, 1=底)
const METHODS = {
  chonage: { n: 'ちょい投げ・投げ釣り', s: 'ちょい投げ', mode: 'bait', depth: .97, p: 0, d: '底にいるキスやハゼをねらう基本の釣り' },
  lure: { n: 'ルアー', s: 'ルアー', mode: 'lure', p: 0, d: '巻いて止めて、追ってきた魚に食わせる' },
  esa: { n: 'エサ・探り釣り', s: 'エサ・探り', mode: 'bait', depth: .86, p: 150, d: '岩かげのカサゴやメバルに。船でも使える' },
  sabiki: { n: 'サビキ', s: 'サビキ', mode: 'bait', depth: .5, p: 250, d: 'アジやサヨリの群れに。一度に数匹かかることも' },
  egi: { n: 'エギング', s: 'エギング', mode: 'lure', p: 900, d: 'エギをしゃくってイカをねらう' },
  jig: { n: 'ショアジギング', s: 'ジギング', mode: 'lure', p: 1500, d: '重いジグで沖の青物をねらう' },
  off: { n: '船ジグ・タイラバ', s: '船ジグ', mode: 'lure', p: 2000, d: '船から深場のマダイやブリをねらう' },
};

const G = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const SPOTS = [
  { id: 'mikasa', no: 1, n: '御笠川河口', t: 'river', x: 470.6, y: 274.3, lx: 464, ly: 300, fish: ['seabass', 'mebaru', 'haze'], m: ['lure', 'chonage'], bg: ['city', 'bridge'], src: 'https://tsuriba.info/spot/1390', map: G('新千鳥橋 福岡市博多区') },
  { id: 'atago', no: 2, n: '愛宕浜', t: 'sand', tn: '海岸・護岸', x: 353.4, y: 312.9, lx: 388, ly: 290, fish: ['seabass', 'chinu', 'kis'], m: ['lure', 'chonage'], bg: ['noko', 'tower'], src: 'https://k.turihiroba.com/turiba2/fukuokaatagohama.html', map: G('マリナタウン海浜公園 福岡市西区') },
  { id: 'odo', no: 3, n: '小戸公園', t: 'river', tn: '公園・護岸', x: 319.1, y: 311.7, lx: 349, ly: 339, fish: ['sagoshi', 'seabass', 'chinu'], m: ['lure', 'sabiki'], bg: ['noko', 'yacht'], src: 'https://tsuriba.info/spot/2122', map: G('小戸公園 福岡市西区') },
  { id: 'iki', no: 4, n: '生の松原', t: 'sand', x: 294.8, y: 347, lx: 290, ly: 372, fish: ['seabass', 'kis', 'maruaji'], m: ['lure', 'chonage'], bg: ['noko', 'pines'], src: 'https://www.point-i.jp/fishing_spots/13954', map: G('生の松原海岸 福岡市西区') },
  { id: 'imazub', no: 5, n: '今津橋・瑞梅寺川河口', s: '今津橋・河口', t: 'river', x: 212.7, y: 309.9, lx: 196, ly: 337, fish: ['seabass', 'haze'], m: ['lure', 'chonage'], bg: ['hills', 'bridge'], src: 'https://fukuoka-leapup.jp/city/202603.75625', map: G('今津橋 福岡市西区'), note: '今津干潟は自然環境を保全している場所です。' },
  { id: 'imazu', no: 6, n: '今津海岸（大原）', s: '今津海岸', t: 'sand', x: 199, y: 283, lx: 146, ly: 290, fish: ['kis'], m: ['chonage'], bg: ['noko', 'pines'], src: 'https://www.point-i.jp/fishing_spots/17294', map: G('大原海水浴場 福岡市西区今津') },
  { id: 'park', no: 7, n: '福岡市海づり公園', s: '海づり公園', t: 'pier', x: 181.7, y: 252.6, lx: 240, ly: 250, fish: ['aji', 'sayori', 'kasago'], m: ['sabiki', 'esa'], hot: ['aji', 'sayori', 'kasago'], hotn: '12/23 アジ・サヨリ・カサゴ', bg: ['noko', 'hills'], src: 'https://umizuri.com/pages/30/', map: G('福岡市海づり公園'), note: '実際の施設では、ルアーは原則平日の指定場所のみです。' },
  { id: 'karadomari', no: 8, n: '唐泊漁港', t: 'port', x: 186.3, y: 222.4, lx: 238, ly: 214, fish: ['sagoshi', 'aji', 'mebaru'], m: ['lure', 'sabiki', 'esa'], bg: ['hills', 'light'], src: 'https://fukuoka-leapup.jp/city/202611.91791', map: G('唐泊漁港 福岡市西区') },
  { id: 'nishiura', no: 9, n: '西浦漁港', t: 'port', x: 130.8, y: 182.4, lx: 86, ly: 184, fish: ['hirame', 'sagoshi', 'aori'], m: ['lure', 'egi'], bg: ['isle', 'light'], src: 'https://www.turiba-spot-ichiran.com/nishinoragyoko/', map: G('西浦漁港 福岡市西区') },
  { id: 'nogita', no: 10, n: '野北漁港', t: 'port', x: 54.6, y: 279.8, lx: 64, ly: 254, fish: ['sagoshi', 'yazu', 'aji'], m: ['jig', 'sabiki'], hot: ['sagoshi'], hotn: '12/18 サゴシ50cm', bg: ['kaya', 'light'], src: 'https://www.point-i.jp/fishing_spot_guides?area_id=0&prefecture_id=0&shop_id=63', map: G('野北漁港 糸島市') },
  { id: 'b1', no: 'A', n: '能古島沖', t: 'boat', boat: 1, x: 357.6, y: 256.6, lx: 398, ly: 246, fish: ['tachiuo', 'magochi', 'chinu'], m: ['esa', 'off'], bg: ['noko', 'city'] },
  { id: 'b2', no: 'B', n: '玄界島沖', t: 'boat', boat: 2, x: 146.5, y: 158.5, lx: 194, ly: 152, fish: ['madai', 'hirame', 'kensaki'], m: ['off', 'egi'], bg: ['isle'] },
  { id: 'b3', no: 'C', n: '玄界灘 沖の瀬', t: 'boat', boat: 3, x: 59.3, y: 121.2, lx: 72, ly: 144, fish: ['buri', 'hiramasa', 'madai', 'ara'], m: ['off', 'esa'], bg: ['far'] },
];

// pt:基本ポイント  sz:[最小,最大]cm  pw:引きの強さ  y:泳ぐ深さ  r:いる距離(m)  tm:時間帯の出やすさ[朝,昼,夕,夜]
const FISH = [
  { id: 'haze', n: 'ハゼ', pt: 25, sz: [8, 22], pw: .15, y: .93, r: [20, 50], tm: [1, 1.2, 1, .5], m: ['chonage'], k: 'std', u: 11, d: 10, bk: '#8b7446', by: '#ead9ae', pat: 'blotch', tail: 'round', dor: 'two', D: .165, pk: .22, ut: .52, pd: .42, hl: .25, sq: 7, sil: .15, fl: '#b9a26c', eye: 11, iris: '#c9b26a' },
  { id: 'kis', n: 'キス', pt: 35, sz: [12, 28], pw: .2, y: .93, r: [35, 90], tm: [1.2, 1.2, 1, .4], m: ['chonage'], k: 'std', u: 9, d: 10, bk: '#c9ad7c', by: '#fff6ea', pat: 'none', tail: 'fork', dor: 'two', D: .16, pk: .3, ut: .5, pd: .34, hl: .24, sq: 7, sil: .5, fl: '#e6d3b4', eye: 11, iris: '#d9d2b8', sharp: 1 },
  { id: 'aji', n: 'アジ', pt: 40, sz: [12, 38], pw: .25, y: .5, r: [22, 60], tm: [1.4, .9, 1.4, 1.2], m: ['sabiki', 'esa'], multi: 1, k: 'std', u: 18, d: 18, bk: '#4f7f74', by: '#f4f5ea', pat: 'scute', tail: 'fork', dor: 'two', D: .25, pk: .36, ut: .5, pd: .15, hl: .25, sq: 5, sil: .8, fl: '#b9c4b4', eye: 15, iris: '#d8d0a8' },
  { id: 'maruaji', n: 'マルアジ', pt: 50, sz: [15, 40], pw: .3, y: .4, r: [30, 75], tm: [1.4, 1, 1.4, .6], m: ['lure', 'sabiki'], k: 'std', u: 14, d: 15, bk: '#2f7f97', by: '#f1f7f4', pat: 'scute', tail: 'fork', dor: 'two', D: .2, pk: .38, ut: .5, pd: .16, hl: .24, sq: 5, sil: .8, fl: '#b4c9cc', eye: 13, iris: '#d8d8c0', sharp: 1 },
  { id: 'sayori', n: 'サヨリ', pt: 45, sz: [18, 40], pw: .2, y: .14, r: [22, 60], tm: [1.2, 1.3, 1, .3], m: ['sabiki', 'esa'], multi: 1, k: 'needle', bk: '#3f8f8c', by: '#f4f8f6', D: .085, pk: .4, ut: .5, pd: .4, hl: .2, sq: 5, sil: 1, fl: '#cfdcdc', eye: 9, iris: '#e6e8e0', x0: .17 },
  { id: 'mebaru', n: 'メバル', pt: 60, sz: [12, 32], pw: .35, y: .6, r: [18, 48], tm: [1, .5, 1.3, 1.9], m: ['lure', 'esa'], k: 'std', u: 23, d: 20, bk: '#6b4a35', by: '#d9b98d', pat: 'bands', tail: 'round', dor: 'spike', D: .33, pk: .34, ut: .56, pd: .3, hl: .32, sq: 11, sil: .1, fl: '#8d6d4c', eye: 25, iris: '#c9a24e' },
  { id: 'kasago', n: 'カサゴ', pt: 70, sz: [12, 34], pw: .35, y: .95, r: [18, 48], tm: [1, .8, 1.2, 1.6], m: ['esa', 'lure'], k: 'std', u: 21, d: 19, bk: '#b0432d', by: '#f1c49c', pat: 'mottle', tail: 'round', dor: 'spike', D: .3, pk: .32, ut: .55, pd: .3, hl: .34, sq: 10, sil: .05, fl: '#b8593d', eye: 18, iris: '#d2a14e' },
  { id: 'fugu', n: 'クサフグ', pt: 5, sz: [8, 20], pw: .2, y: .75, r: [20, 70], m: ['chonage', 'esa', 'sabiki'], k: 'std', u: 19, d: 25, bk: '#6f7b45', by: '#fffdf2', pat: 'dots', tail: 'fan', dor: 'small', d0: '外道。毒があるのでお帰りいただく', D: .3, pk: .3, ut: .46, pd: .24, hl: .3, sq: 0, sil: .1, fl: '#a8a35c', eye: 13, iris: '#d9873a' },
  { id: 'chinu', n: 'チヌ', pt: 160, sz: [22, 58], pw: .95, y: .82, r: [28, 75], tm: [1.2, .9, 1.2, 1], m: ['chonage', 'lure', 'sabiki', 'esa'], k: 'std', u: 31, d: 25, bk: '#4c565e', by: '#dfe3e2', pat: 'vert', tail: 'fork', dor: 'spike', D: .385, pk: .34, ut: .57, pd: .2, hl: .25, sq: 15, sil: .75, fl: '#8f9896', eye: 16, iris: '#c9bb72' },
  { id: 'seabass', n: 'シーバス', pt: 180, sz: [30, 95], pw: 1.05, y: .35, r: [30, 90], tm: [1.4, .6, 1.4, 1.8], m: ['lure'], k: 'std', u: 17, d: 17, bk: '#65798a', by: '#f6f8f8', pat: 'none', tail: 'fork', dor: 'two', D: .215, pk: .36, ut: .5, pd: .33, hl: .25, sq: 8, sil: .95, fl: '#b7c1c2', eye: 12, iris: '#d5cfa4', sharp: 1 },
  { id: 'sagoshi', n: 'サゴシ', pt: 150, sz: [35, 65], pw: .95, y: .3, r: [40, 105], tm: [1.6, .9, 1.2, .3], m: ['lure', 'jig', 'sabiki'], k: 'std', u: 9, d: 9, bk: '#35708c', by: '#eef4f5', pat: 'spots', tail: 'sickle', dor: 'low', D: .15, pk: .36, ut: .5, pd: .2, hl: .21, sq: 0, sil: 1, fl: '#b4c4cb', eye: 11, iris: '#d8dcd0', sharp: 1 },
  { id: 'yazu', n: 'ヤズ', pt: 240, sz: [30, 60], pw: 1.45, y: .45, r: [50, 112], tm: [1.6, .9, 1.3, .2], m: ['jig', 'off'], k: 'std', u: 16, d: 16, bk: '#2d6a86', by: '#f7f7ee', pat: 'yellow', tail: 'sickle', dor: 'low', D: .215, pk: .38, ut: .5, pd: .18, hl: .23, sq: 5, sil: .8, fl: '#bcc9c8', eye: 11, iris: '#d6cfa2', sharp: 1 },
  { id: 'aori', n: 'アオリイカ', pt: 280, sz: [12, 48], pw: .8, y: .8, r: [25, 75], tm: [1.3, .8, 1.5, 1.4], m: ['egi'], k: 'squid', fin: 1, bk: '#a7785a', by: '#f4dfc8', eye: 17 },
  { id: 'hirame', n: 'ヒラメ', pt: 400, sz: [32, 85], pw: 1.5, y: .97, r: [35, 95], tm: [1.6, .8, 1.4, .8], m: ['lure', 'off'], k: 'flat', bk: '#7d6641', by: '#a98f61', D: .43, pk: .42, ut: .5, pd: .22, hl: .24, sq: 6, sil: 0, fl: '#86704a', eye: 11, iris: '#b89a55' },
  { id: 'tachiuo', n: 'タチウオ', pt: 260, sz: [60, 130], pw: 1.15, y: .5, r: [25, 105], tm: [1.2, .7, 1.6, 1.6], m: ['off'], k: 'belt', bk: '#aebfcd', by: '#f7fbff', D: .075, pk: .22, ut: .5, pd: .02, hl: .13, sq: 0, sil: 1.25, fl: '#d3dee6', eye: 12, iris: '#e6e9e2', sharp: 1 },
  { id: 'magochi', n: 'マゴチ', pt: 320, sz: [30, 70], pw: 1.4, y: .97, r: [30, 100], m: ['esa', 'off'], k: 'std', u: 9, d: 9, bk: '#7a6547', by: '#e6d8bc', pat: 'mottle', tail: 'round', dor: 'two', D: .125, pk: .26, ut: .55, pd: .3, hl: .28, sq: 6, sil: 0, fl: '#94805e', eye: 9, iris: '#b89a55', sharp: 1 },
  { id: 'kensaki', n: 'ケンサキイカ', pt: 300, sz: [15, 45], pw: .75, y: .4, r: [25, 100], tm: [.8, .6, 1.4, 2], m: ['egi'], k: 'squid', fin: .55, bk: '#c0614f', by: '#fbe6db', eye: 15 },
  { id: 'madai', n: 'マダイ', pt: 600, sz: [25, 90], pw: 2, y: .85, r: [35, 110], tm: [1.5, 1, 1.4, .5], m: ['off', 'esa'], k: 'std', u: 33, d: 25, bk: '#d8543f', by: '#fde0d3', pat: 'blue', tail: 'fork', dor: 'spike', D: .39, pk: .32, ut: .59, pd: .19, hl: .27, sq: 14, sil: .5, fl: '#e59a86', eye: 17, iris: '#d9b56a' },
  { id: 'buri', n: 'ブリ', pt: 900, sz: [70, 110], pw: 2.7, y: .5, r: [45, 115], tm: [1.6, 1, 1.3, .3], m: ['off'], k: 'std', u: 19, d: 20, bk: '#24607d', by: '#f7f7ee', pat: 'yellow', tail: 'sickle', dor: 'low', D: .245, pk: .38, ut: .5, pd: .16, hl: .23, sq: 5, sil: .8, fl: '#bcc7c6', eye: 9, iris: '#d6cfa2', sharp: 1 },
  { id: 'hiramasa', n: 'ヒラマサ', pt: 1300, sz: [60, 130], pw: 3.3, y: .4, r: [50, 116], tm: [1.6, .9, 1.2, .3], m: ['off'], k: 'std', u: 16, d: 17, bk: '#1f6f6c', by: '#f4f8ec', pat: 'yellow', tail: 'sickle', dor: 'low', D: .205, pk: .39, ut: .5, pd: .17, hl: .22, sq: 5, sil: .8, fl: '#b9ccc6', eye: 9, iris: '#d6cfa2', sharp: 1 },
  { id: 'ara', n: 'アラ（クエ）', pt: 3500, sz: [60, 140], pw: 4.2, y: .97, r: [35, 105], tm: [1, .7, 1.3, 1.5], m: ['esa'], k: 'std', u: 27, d: 24, bk: '#5d4a38', by: '#cdb491', pat: 'bands', tail: 'round', dor: 'spike', D: .315, pk: .34, ut: .53, pd: .34, hl: .34, sq: 8, sil: 0, fl: '#8b7558', eye: 13, iris: '#c08c3e' },
];
// like=好む誘い方  act=掛かってからの暴れ方(run横走り dash突進 jump跳ねる dive根に潜る squidイカ)
const WAY = {
  haze: ['', 'run'], kis: ['', 'run'], aji: ['', 'run'], sayori: ['', 'run'], fugu: ['', 'run'], maruaji: ['fast', 'run'],
  mebaru: ['steady', 'dive'], kasago: ['stop', 'dive'], chinu: ['stop', 'dive'], seabass: ['steady', 'jump'], sagoshi: ['fast', 'dash'], yazu: ['fast', 'dash'],
  aori: ['fall', 'squid'], kensaki: ['fall', 'squid'], hirame: ['stop', 'run'], tachiuo: ['stop', 'dash'], magochi: ['stop', 'run'], madai: ['steady', 'dash'], buri: ['fast', 'dash'], hiramasa: ['fast', 'dive'], ara: ['', 'dive'],
};
const LIKE = { steady: '止めずに巻き続ける', stop: '1秒巻いて、ふっと止める', fast: '連打で小刻みにしゃくる', fall: '2回しゃくって、はなして落とす' };
const FACT = { run: '横に走る', dash: '一気に突っ走る', jump: '水面で跳ねる', dive: '根に潜る', squid: 'ゆるめるとはずれる' };
for (const f of FISH) [f.like, f.act] = WAY[f.id];
const F = Object.fromEntries(FISH.map(f => [f.id, f]));
const SHORE = ['haze', 'kis', 'aji', 'maruaji', 'sayori', 'mebaru', 'kasago', 'chinu', 'seabass', 'sagoshi', 'yazu', 'aori', 'hirame']; // マップに載っている13種

const GEAR = {
  rod: { n: '竿', l: [
    { n: '入門コンパクト竿', p: 0, v: 60, d: '60mまで飛ぶ' },
    { n: 'シーバスロッド 9ft', p: 500, v: 80, d: '80mまで飛ぶ。アタリも取りやすい' },
    { n: 'ショアジギングロッド 10ft', p: 2200, v: 100, d: '100mまで飛ぶ。沖の青物に届く' },
    { n: '大物竿 玄海スペシャル', p: 5500, v: 120, d: '120mまで届く最上位の竿' }] },
  reel: { n: 'リール', l: [
    { n: '2000番スピニング', p: 0, v: 6, d: '標準の巻き速度' },
    { n: '3000番スピニング', p: 400, v: 7.6, d: '巻き取りが約1.3倍' },
    { n: '5000番ハイギア', p: 1800, v: 9.6, d: '巻き取りが1.6倍' },
    { n: '電動リール', p: 4500, v: 12, d: '巻き取りが2倍' }] },
  line: { n: 'ライン', l: [
    { n: 'ナイロン2号', p: 0, v: 1, d: '小〜中型魚向け' },
    { n: 'PE1号＋リーダー', p: 600, v: 1.6, d: '強さ1.6倍。シーバスも安心' },
    { n: 'PE2号＋リーダー', p: 2400, v: 2.5, d: '強さ2.5倍。ヤズやヒラメに' },
    { n: 'PE4号 大物用', p: 4500, v: 3.8, d: '強さ3.8倍。ブリやアラに' }] },
};
const BOATS = [null,
  { n: 'レンタルボート', p: 1800, d: '能古島沖へ。タチウオやマゴチ' },
  { n: '遊漁船の乗船会員', p: 4000, d: '玄界島沖へ。マダイやケンサキイカ' },
  { n: 'マイボート「玄海丸」', p: 9000, d: '玄界灘 沖の瀬へ。ブリ、ヒラマサ、幻のアラ' }];
const VEST = 500;

const has = (S, id) => !!S.book[id];
const QUESTS = [
  { id: 'first', n: 'はじめの一匹を釣る', r: 100, f: S => [Object.keys(S.book).length, 1] },
  { id: 'sand', n: 'キスとハゼを釣る', r: 100, f: S => [has(S, 'kis') + has(S, 'haze'), 2] },
  { id: 'park', n: '海づり公園で3魚種を釣る', r: 300, f: S => [(S.sp.park || []).filter(i => i !== 'fugu').length, 3] },
  { id: 'aji', n: 'アジを10匹釣る', r: 300, f: S => [S.book.aji?.c || 0, 10] },
  { id: 'bass', n: '60cm以上のシーバスを釣る', r: 300, f: S => [(S.book.seabass?.m || 0) >= 60 ? 1 : 0, 1] },
  { id: 'sagoshi', n: '50cm以上のサゴシを釣る（野北12/18の釣果に並ぶ）', r: 400, f: S => [(S.book.sagoshi?.m || 0) >= 50 ? 1 : 0, 1] },
  { id: 'ten', n: 'マップの10スポットすべてで釣る', r: 1000, f: S => [SPOTS.filter(s => !s.boat && S.sp[s.id]?.length).length, 10] },
  { id: 'boat', n: '船で一匹釣る', r: 500, f: S => [SPOTS.some(s => s.boat && S.sp[s.id]?.length) ? 1 : 0, 1] },
  { id: 'all', n: 'マップの13魚種をそろえる', r: 2000, f: S => [SHORE.filter(i => has(S, i)).length, 13] },
  { id: 'buri', n: '90cm以上のブリを釣る', r: 1500, f: S => [(S.book.buri?.m || 0) >= 90 ? 1 : 0, 1] },
  { id: 'ara', n: '幻のアラを釣る', r: 3000, f: S => [has(S, 'ara') ? 1 : 0, 1] },
];
const RARE = { ara: .3, hiramasa: .55, hirame: .7, fugu: .3 };
const PHASES = ['朝まずめ', '日中', '夕まずめ', '夜'];
const phaseOf = t => { const h = (t / 60) % 24; return h >= 5 && h < 8 ? 0 : h >= 8 && h < 16 ? 1 : h >= 16 && h < 19 ? 2 : 3; };

// 魚の写真の出典: [作者, ライセンス, 元のページ, 注記]
const CREDIT = {
  haze: ["Lek Khauv", "CC BY 4.0", "https://www.inaturalist.org/observations/40058746"],
  kis: ["大澤風季 ohsawa_Fuki", "CC BY 4.0", "https://www.inaturalist.org/observations/399795741"],
  aji: ["りなべる", "CC BY 4.0", "https://www.inaturalist.org/observations/136267806"],
  maruaji: ["りなべる", "CC BY 4.0", "https://www.inaturalist.org/observations/69139646"],
  sayori: ["Kwun H ほか (2017)", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Hyporhamphus_sajori.jpg"],
  mebaru: ["大澤風季 ohsawa_Fuki", "CC BY 4.0", "https://www.inaturalist.org/observations/399727500"],
  kasago: ["Schrodiskitten", "CC BY 4.0", "https://www.inaturalist.org/observations/421163394"],
  fugu: ["大澤風季 ohsawa_Fuki", "CC BY 4.0", "https://www.inaturalist.org/observations/399822283", "近い仲間のヒガンフグ"],
  chinu: ["Rakurakuda", "CC BY-SA 4.0", "https://commons.wikimedia.org/wiki/File:%E3%82%AF%E3%83%AD%E3%83%80%E3%82%A4.jpg", "尾びれはマダイの写真で補った"],
  seabass: ["Kinori", "CC0", "https://commons.wikimedia.org/wiki/File:%E3%82%B9%E3%82%BA%E3%82%AD.jpg"],
  sagoshi: ["りなべる", "CC BY 4.0", "https://www.inaturalist.org/observations/69128976"],
  yazu: ["大澤風季 ohsawa_Fuki", "CC BY 4.0", "https://www.inaturalist.org/observations/399729350"],
  buri: ["りなべる", "CC BY 4.0", "https://www.inaturalist.org/observations/413306306"],
  hirame: ["iNaturalist投稿者", "CC0", "https://www.inaturalist.org/observations/124505625", "近い仲間のカリフォルニアヒラメ"],
  tachiuo: ["Tia Offner", "CC BY 4.0", "https://www.inaturalist.org/observations/101626504"],
  magochi: ["りなべる", "CC BY 4.0", "https://www.inaturalist.org/observations/405321588"],
  madai: ["Miya", "CC BY-SA 3.0", "https://commons.wikimedia.org/wiki/File:Pagrus_major_Red_seabream_ja01.jpg"],
  hiramasa: ["Hugues Evano (IFREMER)", "CC BY 4.0", "https://commons.wikimedia.org/wiki/File:Seriole_(Seriola_lalandi)_(Ifremer_00762-87437).jpg"],
  aori: ["Auradyme", "CC BY 4.0", "https://www.inaturalist.org/observations/160003060"],
  kensaki: ["Julien Renoult", "CC BY 4.0", "https://www.inaturalist.org/observations/323736567", "近い仲間のヨーロッパヤリイカ"],
  ara: ["Michael Bommerer", "CC BY 4.0", "https://www.inaturalist.org/observations/238413618", "近い仲間のダスキーグルーパー"],
};
