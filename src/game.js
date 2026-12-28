// ===== ゲームのルール（画面とは別） =====
const CARDS = {
  cup:   {n:'優勝カップ', s:'最後の1枚で出せば勝ち', d:'これを持っている人が「犯人」です。手札がこの1枚だけになったら出せます。出せたら持ち逃げ成功！ それまで、だれにも気づかれないようにしましょう。'},
  kanji: {n:'幹事の第一声', s:'持っている人から開始', d:'「カップがない！」と叫ぶ役です。このカードを持っている人から始まり、最初に必ず出します。'},
  judge: {n:'審判', s:'犯人だと思う人を指名', d:'1人を指名して「優勝カップを持っていますね？」と聞きます。当たれば犯人をつかまえて勝ち。ただし相手が「知らんぷり」も持っていると「持っていません」と答えます。手札が3枚以下になってから出せます。', t:1},
  dont:  {n:'知らんぷり', s:'持っていれば審判をごまかせる', d:'優勝カップと一緒に手札に持っていると、「審判」に指名されても「持っていません」と答えてごまかせます。出してしまうと効果はありません。「線審」はごまかせません。'},
  pair:  {n:'ダブルスの相方', s:'犯人の味方になる', d:'出した人は、犯人の味方になります。犯人が逃げ切れば一緒に勝ち。犯人がつかまると負けです。'},
  swap:  {n:'ラケット交換', s:'だれかと1枚ずつ交換', d:'1人を選び、おたがいに好きなカードを1枚ずつ、こっそり交換します。優勝カップを渡すこともできます。', t:1},
  change:{n:'チェンジコート', s:'全員、前の番の人から1枚もらう', d:'全員が、自分の1つ前の番の人から、手札を1枚もらいます。どのカードになるかは運まかせで、アプリが自動で行います。'},
  pass:  {n:'球出し', s:'全員、次の番の人へ1枚わたす', d:'全員が手札から好きな1枚を選んで、次の番の人へわたします。優勝カップをわたすこともできます。'},
  spy:   {n:'偵察', s:'だれかの手札を全部見る', d:'1人を選び、その人の手札を全部、自分だけがこっそり見ます。', t:1},
  line:  {n:'線審', s:'だれかの手札を1枚めくる', d:'1人を選び、その人の手札を1枚、全員に見えるようにめくります。優勝カップが出たら、つかまえて勝ち！ ちがうカードなら相手に戻します。', t:1},
  video: {n:'ビデオ判定', s:'いまの犯人が自分だけにわかる', d:'いま優勝カップを持っている人の名前が、自分だけにこっそり表示されます。'},
  swing: {n:'素振り', s:'何も起こらない', d:'何も起こりません。迷ったときや、様子を見たいときに便利です。'},
};
const MIN = 4, MAX = 10, HAND = 4;
const STORY = {
  a:['乾杯の直前','集合写真をとった直後','お雑煮を配っている間','カラオケで盛り上がっている間','ビンゴ大会の真っ最中','全員がトイレに立ったすき'],
  b:['床の間に飾ってあった','上座のテーブルに置いてあった','幹事のかばんに入れておいた','ビールケースの上に置いてあった','座布団の山にかくしておいた'],
  c:['食べかけの唐揚げが1つ','片方だけのテニスシューズ','なぜか新品のテニスボール','みかんの皮が3つ分','だれかの老眼鏡','飲みかけの甘酒','「ごめん」と書かれたおみくじ'],
};
const pickOne = (a, r) => a[Math.floor(r() * a.length)];
function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function makeDeck(n, r) {
  const judge = n <= 4 ? 1 : n <= 7 ? 2 : 3, dont = n <= 4 ? 1 : n <= 7 ? 2 : 3, pair = n <= 4 ? 1 : n <= 8 ? 2 : 3;
  const d = ['cup', 'kanji'];
  const add = (c, k) => { for (let i = 0; i < k; i++) d.push(c); };
  add('judge', judge); add('dont', dont); add('pair', pair);
  const rest = HAND * n - d.length, base = ['swap', 'pass', 'change', 'spy', 'line', 'video', 'swing'];
  const pool = [...base]; // 必ず1枚ずつ。残りは下の割合で足す
  const extra = shuffle(['swap', 'swap', 'swap', 'pass', 'pass', 'change', 'spy', 'spy', 'line', 'swing', 'swap', 'pass', 'change', 'spy', 'video', 'swing', 'swap', 'spy', 'line', 'swing', 'pass', 'swap', 'change', 'spy', 'swing'], r);
  while (pool.length < rest) pool.push(extra.pop());
  return shuffle(d.concat(pool.slice(0, rest)), r);
}

const P = (s, id) => s.players.find((p) => p.id === id);
const nm = (s, id) => (P(s, id) || {name:'？'}).name + 'さん';
const isBot = (p) => !!(p && (p.bot || p.sub));
const holder = (s) => s.order.find((id) => s.hands[id].includes('cup'));
const turnId = (s) => s.order[s.turn];
const ring = (s) => s.order.map((_, i) => s.order[(s.turn + i) % s.order.length]).filter((id) => s.hands[id].length);

function newRoom(code, id, name, now) {
  return {code, at:now, host:id, phase:'lobby', players:[{id, name, score:0}], round:0, seq:1, n:0};
}
function addPlayer(s, id, name, bot) {
  if (P(s, id)) return;
  if (s.players.length >= MAX) throw Error('満員です（' + MAX + '人まで）');
  let nn = name, k = 2;
  while (s.players.some((p) => p.name === nn)) nn = name + k++;
  s.players.push({id, name:nn, score:0, ...(bot ? {bot:true} : {})});
}
function startRound(s, r) {
  if (s.players.length < MIN) throw Error('あと' + (MIN - s.players.length) + '人必要です');
  s.order = shuffle(s.players.map((p) => p.id), r);
  const deck = makeDeck(s.order.length, r);
  s.hands = {}; s.order.forEach((id, i) => { s.hands[id] = deck.slice(i * HAND, i * HAND + HAND); });
  Object.assign(s, {phase:'play', round:s.round + 1, turn:s.order.findIndex((id) => s.hands[id].includes('kanji')),
    plays:0, pend:null, log:[], notes:{}, partners:[], know:{}, result:null, first:holder(s)});
}
const say = (s, e) => { s.log.push({n:++s.n, ...e}); };
const note = (s, id, title, text, cards) => { (s.notes[id] = s.notes[id] || []).push({n:++s.n, title, text, cards:cards || []}); };

function why(s, id, i) { // 出せない理由（出せるときは空）
  const h = s.hands[id] || [], c = h[i];
  if (!s.plays) return c === 'kanji' ? '' : '最初は「幹事の第一声」を出します';
  if (c === 'cup' && h.length > 1) return '最後の1枚になるまで出せません';
  if (c === 'judge' && h.length > 3 && h.some((x) => x !== 'judge' && x !== 'cup')) return '手札が3枚以下になってから出せます';
  return '';
}
const targets = (s, id, c) => !CARDS[c].t || (c === 'swap' && s.hands[id].length < 2) ? []
  : s.order.filter((x) => x !== id && s.hands[x].length);

function finish(s, res) {
  const pts = {}, who = res.holder, mates = s.partners.filter((x) => x !== who);
  if (res.win === 'escape') { pts[who] = 3; mates.forEach((x) => { pts[x] = 2; }); }
  else s.order.forEach((x) => { if (x === res.by) pts[x] = 3; else if (x !== who && !mates.includes(x)) pts[x] = 1; });
  Object.entries(pts).forEach(([x, v]) => { const p = P(s, x); if (p) p.score += v; });
  s.pend = null; s.phase = 'end'; s.result = {...res, mates, pts};
}
function advance(s) {
  for (let k = 1; k <= s.order.length; k++) {
    const j = (s.turn + k) % s.order.length;
    if (s.hands[s.order[j]].length) { s.turn = j; return; }
  }
}
function play(s, id, a, r) {
  const h = s.hands[id], c = h[a.i], me = nm(s, id);
  if (s.phase !== 'play' || s.pend || turnId(s) !== id || !c) throw Error('いまは出せません');
  const no = why(s, id, a.i); if (no) throw Error(no);
  const ts = targets(s, id, c);
  if (ts.length && !ts.includes(a.to)) throw Error('相手を選んでください');
  h.splice(a.i, 1); s.plays++;
  const to = ts.length ? a.to : null, you = to && nm(s, to), ev = {by:id, card:c, to};
  if (c === 'cup') { say(s, {...ev, text:me + 'が、優勝カップを持って逃げ切りました！'}); return finish(s, {win:'escape', holder:id}); }
  if (c === 'kanji') say(s, {...ev, text:'「優勝カップがない！」', story:{a:pickOne(STORY.a, r), b:pickOne(STORY.b, r), c:pickOne(STORY.c, r)}});
  else if (c === 'swing') say(s, {...ev, text:'ブンッ！ 何も起こりませんでした。'});
  else if (c === 'dont') say(s, {...ev, text:'とぼけた顔をしています。何も起こりません。'});
  else if (c === 'pair') { if (!s.partners.includes(id)) s.partners.push(id); say(s, {...ev, text:me + 'は、犯人の味方になりました。'}); }
  else if (c === 'video') {
    const x = holder(s); say(s, {...ev, text:me + 'だけが、いまの犯人を知りました。'});
    note(s, id, 'ビデオ判定の結果', x === id ? '優勝カップを持っているのは、あなたです。' : 'いま優勝カップを持っているのは、' + nm(s, x) + 'です。', ['cup']);
    if (x !== id) s.know[id] = x;
  }
  else if (CARDS[c].t && !to) say(s, {...ev, text:'相手がいないので、何も起こりませんでした。'});
  else if (c === 'spy') {
    say(s, {...ev, text:me + 'が、' + you + 'の手札をこっそり見ました。'});
    note(s, id, you + 'の手札', '見えているのは、あなただけです。', [...s.hands[to]]);
    if (s.hands[to].includes('cup')) s.know[id] = to; else if (s.know[id] === to) delete s.know[id];
  }
  else if (c === 'judge') {
    const has = s.hands[to].includes('cup'), lie = has && s.hands[to].includes('dont');
    const ask = you + '、優勝カップを持っていますね？';
    if (has && !lie) { say(s, {...ev, ask, text:you + 'が犯人でした！', hit:1}); return finish(s, {win:'caught', how:c, by:id, holder:to}); }
    say(s, {...ev, ask, text:you + '「持っていません」'});
  }
  else if (c === 'line') {
    const th = s.hands[to], x = th[((a.at | 0) + Math.floor(r() * th.length)) % th.length];
    const ask = you + 'の手札を1枚めくります…';
    if (x === 'cup') { say(s, {...ev, ask, show:x, text:'優勝カップが出ました！ ' + you + 'が犯人でした！', hit:1}); return finish(s, {win:'caught', how:c, by:id, holder:to}); }
    say(s, {...ev, ask, show:x, text:'「' + CARDS[x].n + '」でした。カードは' + you + 'に戻ります。'});
  }
  else if (c === 'swap') { say(s, {...ev, text:me + 'と' + you + 'が、カードを1枚ずつ交換します。'}); s.pend = {type:c, who:[id, to], pick:{}}; return; }
  else if (c === 'pass') {
    const w = ring(s);
    if (w.length > 1) { say(s, {...ev, text:'全員、次の番の人へわたすカードを1枚選んでください。'}); s.pend = {type:c, who:w, pick:{}}; return; }
    say(s, {...ev, text:'わたす相手がいないので、何も起こりませんでした。'});
  }
  else if (c === 'change') {
    const w = ring(s);
    if (w.length > 1) {
      say(s, {...ev, text:'全員が、1つ前の番の人から1枚もらいました。'});
      move(s, w, w.map((x) => Math.floor(r() * s.hands[x].length)), 'チェンジコート');
    } else say(s, {...ev, text:'もらう相手がいないので、何も起こりませんでした。'});
  }
  advance(s);
}
// w の各人が idx 番目のカードを、輪の次の人へわたす
function move(s, w, idx, title) {
  const out = w.map((x, k) => s.hands[x].splice(idx[k], 1)[0]);
  const two = w.length === 2;
  for (const p of Object.keys(s.know)) if (w.includes(s.know[p]) && !(two && !w.includes(s.know[p]))) delete s.know[p];
  w.forEach((x, k) => {
    const j = (k + w.length - 1) % w.length, nx = w[(k + 1) % w.length];
    s.hands[x].push(out[j]);
    note(s, x, title, (two ? nm(s, nx) + 'に「' + CARDS[out[k]].n + '」をわたし、' : nm(s, nx) + 'に「' + CARDS[out[k]].n + '」がわたり、')
      + nm(s, w[j]) + 'からこのカードが来ました。', [out[j]]);
    if (out[k] === 'cup') s.know[x] = nx;
  });
}
function choose(s, id, i) {
  const q = s.pend;
  if (s.phase !== 'play' || !q || !q.who.includes(id) || q.pick[id] != null) throw Error('いまは選べません');
  if (!s.hands[id][i]) throw Error('カードを選んでください');
  q.pick[id] = i;
  if (q.who.some((x) => q.pick[x] == null)) return;
  s.pend = null;
  move(s, q.who, q.who.map((x) => q.pick[x]), CARDS[q.type].n);
  advance(s);
}
// いま待っている人たち
const waiting = (s) => s.phase !== 'play' ? [] : s.pend ? s.pend.who.filter((x) => s.pend.pick[x] == null) : [turnId(s)];

function botAct(s, id, r) {
  const h = s.hands[id], cup = h.includes('cup');
  if (s.pend) {
    const o = h.map((c, i) => [i, c === 'cup' ? (h.length === 1 ? 1 : h.includes('dont') ? .4 : 1.2) : c === 'judge' ? .4 : c === 'dont' ? (cup ? .1 : .8) : c === 'swing' ? 1.6 : 1]);
    return choose(s, id, weigh(o, r), r);
  }
  const ok = h.map((c, i) => i).filter((i) => !why(s, id, i));
  const w = {cup:99, judge:s.know[id] ? 9 : cup ? .5 : .9, line:s.know[id] ? 3 : 1, dont:cup ? .1 : .8, pair:cup ? .5 : 1.2, swing:cup ? 2 : 1};
  const i = weigh(ok.map((k) => [k, w[h[k]] || 1]), r), ts = targets(s, id, h[i]);
  const k = s.know[id], hunt = ['judge', 'line'].includes(h[i]) && ts.includes(k);
  play(s, id, {i, to:hunt ? k : pickOne(ts, r), at:0}, r);
}
function weigh(o, r) { let t = o.reduce((a, x) => a + x[1], 0) * r(); for (const [v, w] of o) { t -= w; if (t <= 0) return v; } return o[o.length - 1][0]; }
