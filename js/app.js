{
const D = window.DATA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const framed = (() => { try { return self !== top } catch { return true } })();   // 線上預覽框不能下載、列印
const norm = s => String(s || '').toLowerCase().replace(/台/g, '臺').replace(/\s/g, '');
const LV = ['大學', '四技', '五專', '二專'], RN = 'RIASEC';

/* ---------- 儲存 ---------- */
const KEY = 'career-station-2', OLD = 'career-station-1';   // {stage, g9:{…}, g12:{…}}，兩個階段的資料完全分開
const blank = () => ({fav:[], cmp:[], ria:{}, riaAt:0, riaSee:0, val:[], track:{math:'A', sci:'自然'}, bl:{at:0, opt:[], cri:[], sc:{}, feel:''}, cap:{}, cost:{}, pq:{}, chk:{}, note:[], todo:[], per:{}, f:{}, font:'m', cal:null, myth:{}});
let ALL = {}, S = blank();
const okId = (id, g) => (id[0] === 'h' || id.split('|')[2] === '2') === (g === 'g9');   // 高中職與五專屬國三，其餘屬高三
const useStage = g => { ALL.stage = g; S = Object.assign(blank(), ALL[g] || {}); S.stage = g; S.fav = S.fav.filter(f => okId(f.id, g)); S.cmp = S.cmp.filter(i => okId(i, g)) };
try { ALL = JSON.parse(localStorage.getItem(KEY)) || {}; const o = JSON.parse(localStorage.getItem(OLD) || 'null'); if (!ALL.stage && o?.stage) { ALL[o.stage] = o; ALL.stage = o.stage } } catch {}
if (ALL.stage === 'g9' || ALL.stage === 'g12') useStage(ALL.stage);
let role = ''; try { role = sessionStorage.getItem('role') || '' } catch {}
const setRole = r => { role = r; try { sessionStorage.setItem('role', r) } catch {} };
let warned = 0;
const save = () => { try { if (S.stage) ALL[S.stage] = S; localStorage.setItem(KEY, JSON.stringify(ALL)) } catch { if (!warned++) toast('這個瀏覽器不能存檔，關掉後資料會消失') } };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', 2600) };
const copy = async s => { try { await navigator.clipboard.writeText(s); toast('已複製') } catch { toast('無法自動複製，請手動選取文字') } };
const dl = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
const opts = (a, v, all) => (all ? `<option value="">${all}</option>` : '') + a.map(([k, n]) => `<option value="${esc(k)}"${String(v) === String(k) ? ' selected' : ''}>${esc(n)}</option>`).join('');
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) };
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()) };
const W = '日一二三四五六', fd = (s, y = 1) => { const d = day(s); return `${y ? d.getFullYear() + '/' : ''}${d.getMonth() + 1}/${d.getDate()}（${W[d.getDay()]}）` };
const span = e => fd(e[0]) + (e[1] ? '–' + fd(e[1], e[0].slice(0, 4) !== e[1].slice(0, 4)) : '');
const when = s => /\d\/\d/.test(s) && !/^20\d\d\//.test(s) ? '2027 年 ' + s : s;   // 管道時程沒寫年份的都是 2027 年
const link = u => /^https?:\/\//.test(u) ? u : u ? 'http://' + u : '';

/* ---------- 學校、科系索引 ---------- */
const G9 = () => S.stage === 'g9';
// ---- 科系介紹 ----
const rules = t => t.trim().split('\n').map(l => { const [r, a, b] = l.split('@'); return [new RegExp(r), a, b] });
const IH = rules(INTRO.hs), IU = D.cluster.map(c => rules(INTRO.ud[c]));
const introH = n => IH.find(r => r[0].test(n)) || ['', '先看學校的課程介紹。', ''];
// 名稱裡底線後面是專班名，只看前面的科系；「某某學院_專班」才看全名
const introU = u => { const b = u.n.split('_')[0]; return IU[u.cl].find(r => r[0].test(b.endsWith('學院') ? u.n : b)) || ['', '先看學校的課程介紹。', ''] };
const tagU = u => [/英語|國際學士班|國際學位學程|全英/.test(u.n) && !/英語學系|英語系|英語科|應用英語|英語教|兒童英語/.test(u.n) && '名稱有「國際」或「英語」，先問有多少課用外語上。', /雙(聯)?學(士|位)|雙學士|美國|澳洲|英國/.test(u.n) && '這類學程可能要到國外讀一段時間，先問費用和語言門檻。', /原住民/.test(u.n) && '這是原住民專班，先看招生對象。', /專班/.test(u.n) && !/原住民/.test(u.n) && '這是專班，先問上課和工作怎麼安排、畢業後有沒有約定。', D.cluster[u.cl] === '醫藥衛生' && u.lv > 1 && '不同學制能報考的執照可能不同，先向學校確認。'].filter(Boolean);
const ratio = (m, f) => m + f < 10 ? '人數太少，不列男女比' : (x => `男 ${100 - x}%、女 ${x}%`)(Math.round(100 * f / (m + f)));
const ratioU = u => u.tot < 10 ? '人數太少，不列男女比' : `男 ${100 - u.fem}%、女 ${u.fem}%`;
const HS = D.hs.map(h => ({id:'h:' + h[0], n:h[1], pub:h[2], c:h[3], addr:h[4], tel:h[5], url:h[6], memo:h[7], dep:h[8], k:norm(h[1] + D.city[h[3]] + h[8].map(d => d[2]).join(' ')), size:h[8].reduce((a, d) => a + d[4], 0)}));
HS.forEach(h => { const s = SPECIAL[h.id.slice(2)]; h.sp = s ? s.slice(2) : []; h.spu = s?.[0]; h.spy = s?.[1]; h.k += norm(h.sp.map(x => x[0]).join(' ') + (h.dep.some(d => /數理資優/.test(d[2])) ? ' 數資班' : '')) });
const UD = D.ud.map(u => { const s = D.us[u[0]]; return {id:`u:${s[0]}|${u[1]}|${u[2]}|${u[3]}`, sn:s[0], pub:s[1], c:s[2], url:s[3], tec:s[4], n:u[1], lv:u[2], ngt:u[3], cl:u[4], g1:u[5], tot:u[6], fem:u[7], k:norm(s[0] + u[1] + D.city[s[2]])} });
const mine = u => (u.lv === 2) === G9();   // 國三只看得到五專，高三看不到五專
const byId = new Map([...HS, ...UD].map(x => [x.id, x]));
const nameOf = id => { const x = byId.get(id); return x ? (x.sn ? `${x.sn} ${x.n}` : x.n) : id.slice(2).replace(/\|/g, ' ').replace(/ \d \d$/, '') + '（新資料中查不到）' };
const infoOf = x => x.sn ? `${D.city[x.c]}・${x.pub ? '公立' : '私立'}・${LV[x.lv]}${x.ngt ? '（進修）' : ''}・${D.cluster[x.cl]}${G9() ? '類' : '學群'}` : `${D.city[x.c]}・${x.pub ? '公立' : '私立'}${x.dep.length ? '・' + [...new Set(x.dep.map(d => D.type[d[0]]))].join('、') : ''}`;
const acts = id => `<button class="sm" data-fav="${esc(id)}" aria-pressed="${S.fav.some(f => f.id === id)}">${S.fav.some(f => f.id === id) ? '已收藏' : '收藏'}</button><button class="sm" data-cmp="${esc(id)}" aria-pressed="${S.cmp.includes(id)}">比較</button>`;

/* ---------- 功能清單（首頁索引與搜尋共用） ---------- */
const FEATS = [   // 第四欄：9 只給國三，12 只給高三，空白兩邊都有
 ['schools','全台高中職查詢','各校、各科別與學生數',9],['univ','全台五專科別查詢','五年連讀的科別',9],['univ','大學、四技、二專科系查詢','可依學群篩選',12],
 ['groups','十五群介紹','在學什麼、適合誰、哪些學校有',9],['clusters','十八學群介紹','對應科系、考科與出路',12],
 ['track','高中班群是什麼','讀普高的話，高二會怎麼分',9],['track','班群與學群對照','選數 A 或數 B，看哪些學群受影響',12],
 ['paths','我能走哪些管道','勾選條件，列出能走的管道'],['calendar','重要日期','倒數，可匯出到手機行事曆'],['score','會考積分試算','基北、桃連、中投三區比一比',9],
 ['abroad','國外選擇比較','十個國家地區，加兵役提醒'],['pause','其他選擇','休學、重考等繞路的方式'],['interest','興趣探索','30 題，答完看結果'],['values','價值觀排序','選出你最在意的五件事'],
 ['balance','決策平衡單','三步驟，幫你比較兩三個選項'],['myths','迷思快問快答','幾個常見誤會'],['interview','面試練習','隨機題目加計時'],['portfolio','學習成果反思產生器','四格寫完，組成百字簡述',12],
 ['cost','費用估算','要花多少，自己調'],['talk','親子對話卡','抽一題，兩邊都回答'],['mine','我的志願清單','排序、寫筆記'],['compare','並排比較','最多四個'],['todo','行動清單','把想法變成這週要做的事'],
 ['diary','生涯日記','記下心情和想法'],['report','會談單','整理成一頁，給老師或家長看'],['backup','備份與還原','換電腦也能接著用'],['terms','名詞小辭典','看不懂的詞先查這裡'],['help','求助專線','有人可以陪你談']
];
const forMe = t => !t || t === (G9() ? 9 : 12), feats = () => FEATS.filter(f => forMe(f[3]));
// 四個步驟，各自的分頁；其他功能都收在「更多」
const HUB = () => { const g9 = G9(); return [
  ['認識自己', [['interest','興趣'], ['values','價值觀']]],
  [g9 ? '找學校' : '找科系', [...(g9 ? [['schools','高中職'], ['univ','五專'], ['groups','群科介紹']] : [['univ','大學科系'], ['clusters','學群介紹']]), ['abroad','國外'], ['pause','其他選擇']]],
  ['看管道', [['paths','我能走哪些'], ['calendar','重要日期'], ...(g9 ? [['score','會考試算']] : [])]],
  ['做決定', [['mine','我的清單'], ['compare','比較'], ['balance','平衡單'], ['report','會談單']]]
] };
const MORE = [['準備升學', ['track','portfolio','interview','cost']], ['整理想法', ['talk','todo','diary','myths']], ['查詢與設定', ['terms','help','backup']]];
const feat = k => feats().find(f => f[0] === k);
const gform = () => `<form id="gform" role="search" class="row"><input id="gq" type="search" value="${esc(gq)}" placeholder="${G9() ? '學校、科別或名詞' : '學校、科系或名詞'}" aria-label="全站搜尋"><button class="pri">搜尋</button></form>`;
const STEP = () => [['interest', '先弄清楚自己喜歡什麼', '30 題，約五分鐘', riaDone() >= 30 && !!S.riaSee], [S.stage === 'g9' ? 'schools' : 'univ', S.stage === 'g9' ? '找幾所有興趣的學校' : '找幾個有興趣的科系', '看到喜歡的就按收藏', S.fav.length > 0], ['paths', '看看自己能走哪些管道', '勾選條件，列出前五個', C.pathQ[S.stage].some(([k]) => S.pq[S.stage + k])], ['balance', '比一比，再找人聊', '三分鐘選完，再帶著會談單去談', blDone()]];
const ART = [
 '<circle cx="80" cy="60" r="46" fill="#fff"/><circle cx="80" cy="60" r="46" fill="none" stroke="var(--h)" stroke-width="7"/><path d="M80 24 92 60H68Z" fill="var(--h)"/><path d="M80 96 68 60h24Z" fill="#ffc72c"/><circle cx="80" cy="60" r="6" fill="#25304a"/>',
 '<path d="M10 108h140" stroke="#25304a" stroke-width="5" stroke-linecap="round"/><path d="M22 58h116v48H22z" fill="#fff"/><path d="M58 40h44v66H58z" fill="var(--h)"/><path d="M52 42 80 20l28 22z" fill="#ffc72c"/><path d="M72 82h16v24H72z" fill="#fff"/><circle cx="80" cy="58" r="8" fill="#fff"/><path d="M30 68h16v12H30zM30 88h16v10H30zM114 68h16v12h-16zM114 88h16v10h-16z" fill="var(--h)" opacity=".45"/><path d="M80 20V8h16v8H80" fill="var(--h)"/>',
 '<path d="M76 14h8v96h-8z" fill="#25304a"/><path d="M40 24h70l14 13-14 13H40z" fill="var(--h)"/><path d="M120 58H54L40 71l14 13h66z" fill="#ffc72c"/><path d="M50 37h46M66 71h44" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M52 110h56" stroke="#25304a" stroke-width="6" stroke-linecap="round"/>',
 '<path d="M18 32h124v18a12 12 0 0 0 0 24v18H18V74a12 12 0 0 0 0-24z" fill="#fff"/><path d="M104 32h38v18a12 12 0 0 0 0 24v18h-38z" fill="var(--h)"/><path d="m34 62 10 11 20-24" fill="none" stroke="var(--h)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 52h18M76 70h18" stroke="#ffc72c" stroke-width="6" stroke-linecap="round"/>',
 '<path d="M24 50h112v52H24z" fill="var(--h)"/><path d="M60 50V36h40v14" fill="none" stroke="#25304a" stroke-width="7"/><path d="M24 68h112" stroke="#fff" stroke-width="5"/><path d="M70 60h20v18H70z" fill="#ffc72c"/>'];
const BOARD = '<svg class="train" viewBox="0 0 420 170" aria-hidden="true"><rect width="420" height="170" rx="16" fill="#e2d6f5"/><path d="M0 138h420v16a16 16 0 0 1-16 16H16a16 16 0 0 1-16-16z" fill="#b79be0"/><rect x="70" y="22" width="210" height="102" rx="8" fill="#6f42ad"/><rect x="79" y="31" width="192" height="84" rx="4" fill="#2f6b57"/><path d="M98 92V60m0 10h34m-34 20h58m-24-20 24-14m0 34 30 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="158" cy="55" r="6" fill="#ffc72c"/><circle cx="190" cy="90" r="6" fill="#ffc72c"/><circle cx="332" cy="62" r="19" fill="#f2c39b"/><path d="M312 60q0-24 21-24t20 24q-12-2-18-11-7 10-23 11z" fill="#25304a"/><path d="M302 138v-30q0-22 30-22t30 22v30z" fill="#ffc72c"/><path d="M308 106 268 84" stroke="#ffc72c" stroke-width="12" stroke-linecap="round"/><path d="m268 84-34-16" stroke="#25304a" stroke-width="4" stroke-linecap="round"/></svg>';
const head = (t, p, extra = '') => `<section class="ph"><div><h1>${t}</h1><p>${p}</p></div><svg viewBox="0 0 160 118" aria-hidden="true">${ART[hubNo()]}</svg></section><section class="band">${extra}`;
const hubNo = () => { const i = S.stage ? HUB().findIndex(h => h[1].some(t => t[0] === route)) : 4; return i < 0 ? 4 : i };
// 列車插圖：g9 橘紅列車、g12 藍綠列車
const train = g => { const [a, b, sky, hill] = g === 'g9' ? ['#d9481f', '#fff3d6', '#ffe08a', '#f3b21b'] : ['#1f6f8b', '#e9f7f5', '#c9ecea', '#6fbfb4']; return `<svg class="train" viewBox="0 0 420 170" aria-hidden="true"><rect width="420" height="170" rx="16" fill="${sky}"/><circle cx="350" cy="42" r="22" fill="#fff"/><path d="M0 118Q70 60 150 104T310 92T420 108V170H0z" fill="${hill}"/><path d="M0 146h420" stroke="#25304a" stroke-width="5"/><path d="M12 152h396" stroke="#25304a" stroke-width="5" stroke-dasharray="10 14"/>
<path d="M40 74h132v62H40zM180 74h132v62H180z" fill="${b}"/><path d="M320 74h34q34 6 42 44v18h-76z" fill="${b}"/><path d="M40 108h132v14H40zM180 108h132v14H180zM320 108h73q3 6 3 14h-76z" fill="${a}"/><path d="M52 84h24v18H52zM84 84h24v18H84zM136 84h24v18h-24zM192 84h24v18h-24zM224 84h24v18h-24zM276 84h24v18h-24zM352 84q20 4 27 18h-27z" fill="#25304a"/><path d="M114 82h16v54h-16zM254 82h16v54h-16z" fill="${a}" opacity=".55"/><path d="M172 118h8M312 118h8" stroke="#25304a" stroke-width="8"/>
<g fill="#25304a"><circle cx="66" cy="138" r="8"/><circle cx="146" cy="138" r="8"/><circle cx="206" cy="138" r="8"/><circle cx="286" cy="138" r="8"/><circle cx="342" cy="138" r="8"/><circle cx="374" cy="138" r="8"/></g></svg>` };

/* ---------- 查詢元件 ---------- */
let page = 1;
const listBox = (rows, total, unit) => `<div class="cnt"><b>找到 ${total.toLocaleString()} ${unit}</b></div><div id="list">${rows || '<p class="note">沒有符合的結果。試試少選一個條件，或只輸入關鍵字的前兩個字。</p>'}</div>`;
const more = (n, size) => n > page * size ? `<div class="row"><button data-more>再顯示 ${Math.min(size, n - page * size)} 筆</button></div>` : '';
const F = k => S.f[k] ||= {};
const sel = (k, f, label, a, all = '全部') => `<label class="f">${label}<select id="f-${k}-${f}" data-f="${k}.${f}">${opts(a, F(k)[f] ?? '', all)}</select></label>`;
const txt = (k, f, label, ph) => `<label class="f">${label}<input id="f-${k}-${f}" type="search" data-f="${k}.${f}" value="${esc(F(k)[f] || '')}" placeholder="${ph}"></label>`;
const fold = (k, fs) => `<details class="fold"${[...fs].some(f => has(F(k)[f])) ? ' open' : ''}><summary>更多條件</summary>`;
const cityOpt = D.city.map((c, i) => [i, c]), pubOpt = [[1, '公立'], [0, '私立']];
const has = v => v !== undefined && v !== '';
const words = q => (q || '').split(/[\s,，、]+/).map(norm).filter(Boolean);

function hsFind() {
  const f = F('hs'), w = words(f.q);
  let r = HS.filter(h => (!has(f.c) || h.c == f.c) && (!has(f.p) || h.pub == f.p) && w.every(x => h.k.includes(x))
    && ((!has(f.t) && !has(f.g)) || h.dep.some(d => (!has(f.t) || d[0] == f.t) && (!has(f.g) || d[1] == f.g))));
  if (f.s === 'size') r = [...r].sort((a, b) => b.size - a.size); else if (f.s === 'small') r = r.filter(h => h.size).sort((a, b) => a.size - b.size);
  return r;
}
function hsRow(h) {
  const f = F('hs'), w = words(f.q);
  const hit = d => (has(f.t) || has(f.g) || w.length) && (!has(f.t) || d[0] == f.t) && (!has(f.g) || d[1] == f.g) && (has(f.t) || has(f.g) || w.some(x => norm(d[2]).includes(x)));
  const ds = h.dep.filter(hit), show = ds.length ? ds : h.dep;
  return `<article class="li"><div><h3>${esc(h.n)}</h3><p class="meta">${esc(infoOf(h))}</p></div><div class="ac">${acts(h.id)}</div>
  <div class="w"><ul class="tg">${show.slice(0, 5).map(d => `<li>${esc(d[2])}${d[0] === 3 ? '（實用技能）' : d[0] === 4 || d[3] ? '（進修）' : ''}</li>`).join('')}${show.length > 5 ? `<li>還有 ${show.length - 5} 個</li>` : ''}${h.sp.map(x => `<li class="sp">${esc(x[0])}</li>`).join('')}</ul>
  <details><summary>各科介紹與聯絡方式</summary><div><p>${esc(h.addr)} ${h.tel ? '・' + esc(h.tel) : ''} ${h.memo ? '・' + esc(h.memo) : ''}</p><p class="row">${h.url ? `<a class="btn sm" href="${esc(link(h.url))}" target="_blank" rel="noopener">學校網站</a>` : ''}<a class="btn sm" href="https://www.google.com/maps/search/${encodeURIComponent(h.n + ' ' + h.addr)}" target="_blank" rel="noopener">看地圖</a></p>
  ${h.sp.length ? `<div class="dp"><h4>學校自辦的班</h4>${h.sp.map(x => `<p><b>${esc(x[0])}：</b>${esc(x[1] || '官方頁沒寫招生方式，請向學校確認。')}${x[2] ? ` <a href="${esc(x[2])}" target="_blank" rel="noopener">這個班的出處</a>` : ''}</p>`).join('')}<p class="meta">${h.spy >= '115' ? `${h.spy} 學年度資料，每年可能調整，以學校簡章為準。` : h.spy ? `這是 ${h.spy} 學年度的資料，現在還有沒有招生，請向學校確認。` : '官方頁沒標年度，請向學校確認。'}<a href="${esc(h.spu)}" target="_blank" rel="noopener">看出處</a></p></div>` : h.spu ? `<p class="note">${h.spy} 學年度的課程計畫書沒有列出學校自辦的實驗班。<a href="${esc(h.spu)}" target="_blank" rel="noopener">看出處</a></p>` : h.dep.some(d => d[0] === 0 || /^學術/.test(d[2])) ? '<p class="note">我們沒有查到這所學校自辦的實驗班或專長班，但不代表沒有，請看學校簡章。</p>' : ''}
  ${h.dep.length ? `${h.dep.map(d => { const t = introH(d[2]); return `<div class="dp"><h4>${esc(d[2])}<small>${D.type[d[0]]}${d[3] ? '・夜間' : ''}</small></h4><p>${t[1]}</p><p>${t[2]}</p><p class="meta">一年級 ${d[4] || '無'}${d[4] ? ' 人' : ''}・全部 ${d[5] + d[6]} 人・${ratio(d[5], d[6])}</p></div>` }).join('')}<p class="meta">114 學年度在學人數。一年級「無」可能是停招，也可能是高二才分科。男女比只是現況，和錄取無關。</p>` : '<p>114 學年度的科別檔裡沒有這所學校，請直接看學校網站。</p>'}</div></details></div></article>`;
}
function udFind() {
  const f = F('ud'), w = words(f.q);
  let r = UD.filter(u => mine(u) && (!has(f.c) || u.c == f.c) && (!has(f.p) || u.pub == f.p) && (G9() || !has(f.l) || u.lv == f.l) && (!has(f.g) || u.cl == f.g) && (!has(f.d) || u.ngt == f.d) && w.every(x => u.k.includes(x)));
  if (f.s === 'size') r = [...r].sort((a, b) => b.g1 - a.g1); else if (f.s === 'small') r = [...r].sort((a, b) => a.g1 - b.g1);
  return r;
}
const udRow = u => { const t = introU(u), c = x => G9() ? x.replace(/這系/g, '這科').replace(/這類系/g, '這類科') : x; return `<article class="li"><div><h3>${esc(u.sn)} ${esc(u.n)}</h3><p class="meta">${esc(infoOf(u))}・一年級 ${u.g1} 人・全${G9() ? '科' : '系'} ${u.tot} 人</p><p class="it">${c(t[1])}</p><details><summary>適合誰、先想清楚什麼</summary><div><p>${c(t[2])}</p>${tagU(u).map(x => `<p>${x}</p>`).join('')}<p class="meta">在學學生：${ratioU(u)}。只是現況，和錄取無關。</p><p><a href="https://www.google.com/search?q=${encodeURIComponent(u.sn + ' ' + u.n.replace(/_/g, ' ') + ' 課程')}" target="_blank" rel="noopener">查這所學校的課程</a></p></div></details></div><div class="ac">${u.url ? `<a class="btn sm" href="${esc(link(u.url))}" target="_blank" rel="noopener">學校網站</a>` : ''}${acts(u.id)}</div></article>` };
const DRAW = {
  hs: () => { const r = hsFind(); $('#res').innerHTML = listBox(r.slice(0, page * 10).map(hsRow).join(''), r.length, '所學校') + more(r.length, 10) },
  ud: () => { const r = udFind(); $('#res').innerHTML = listBox(r.slice(0, page * 15).map(udRow).join(''), r.length, '個科系') + more(r.length, 15) }
};

/* ---------- 頁面 ---------- */
const lines = g => C.routes[g].map(r => `<div class="ln" style="--c:${r.c}"><button type="button" aria-expanded="false" aria-controls="d-${r.id}" data-line="${r.id}"><span class="nm">${r.n}</span><span class="st">${r.s.map(x => `<span>${x}</span>`).join('')}</span><span class="ar" aria-hidden="true">›</span></button>
<div class="de" id="d-${r.id}" hidden><p>${r.d}</p><div><h3>適合</h3><ul>${r.fit.map(x => `<li>${x}</li>`).join('')}</ul></div><div><h3>先想清楚</h3><ul>${r.mind.map(x => `<li>${x}</li>`).join('')}</ul></div><div class="go">${r.go.map(([t, h]) => `<a class="btn" href="#${h.split('?')[0]}" data-set="${h.split('?')[1] || ''}" data-to="${h.split('?')[0]}">${t}</a>`).join('')}</div></div></div>`).join('');
const calRows = who => C.cal.filter(e => who === 'g9' ? e[3].includes('9') : /12|v/.test(e[3]));
const upcoming = who => calRows(who).filter(e => day(e[1] || e[0]) >= today());
const until = e => { const a = day(e[0]), b = day(e[1] || e[0]), t = today(), n = Math.round((a - t) / 864e5); return n > 0 ? `還有 ${n} 天` : b >= t ? '進行中' : '已結束' };
const Q = {
  opt: () => S.fav.map(f => f.id)
};
const V = {
gate: () => `<section class="gate"><h1>你是誰？</h1><p>選好之後，只會看到和你有關的內容。</p><div class="gates"><button data-stage="g9" class="g9">${train('g9')}<b>我是國三</b><span>高中、高職、五專怎麼選</span></button><button data-stage="g12" class="g12">${train('g12')}<b>我是高三</b><span>大學、科大、工作怎麼選</span></button><button data-teacher="1" class="gt">${BOARD}<b>我是老師</b><span>課堂流程和兩個版本的入口</span></button></div></section>`,
home: () => `<section class="band hero"><div class="top"><div><h1>${G9() ? '國中畢業後，下一站往哪裡？' : '高中畢業後，下一站往哪裡？'}</h1><p>每條線都到得了終點，也都可以中途轉乘。點一條線，看它適合誰。</p><p>適用 <b>116 學年度入學（2027 年）</b></p></div>${train(S.stage)}</div>
<div class="map"><div class="start"><b>${G9() ? '國三' : '高三'}<br>畢業</b></div><div class="lines">${lines(S.stage)}</div></div></section>${nextBand()}`,

all: () => head('更多工具', '需要時再來這裡找就好。', gform() + `<div class="nx" style="margin-top:24px">${MORE.map(([t, a]) => `<div><h2>${t}</h2>${a.filter(feat).map(k => `<p><a href="#${k}"><b>${feat(k)[1]}</b></a><br><span class="meta">${feat(k)[2]}</span></p>`).join('')}</div>`).join('')}</div></section>`),

schools: () => head('全台高中職查詢', '學校名錄是 115 學年度，科別與人數是 114 學年度，都來自教育部統計處。', `<form class="flt" data-flt="hs">${txt('hs', 'q', '學校或科別', '例如：餐飲、板橋')}${sel('hs', 'c', '縣市', cityOpt)}${sel('hs', 't', '類型', D.type.map((t, i) => [i, t]))}${fold('hs', 'pgs')}<div class="flt">${sel('hs', 'p', '公私立', pubOpt)}${sel('hs', 'g', '群別', D.group.map((t, i) => [i, t]))}${sel('hs', 's', '排序', [['size', '新生多到少'], ['small', '新生少到多']], '預設')}<button type="button" data-clr="hs">清除條件</button></div></details></form><div id="res"></div></section>`),
univ: () => { const g = G9(); return head(g ? '全台五專科別查詢' : '大學、四技、二專科系查詢', g ? '國中畢業就能讀，五年連讀。這裡是 114 學年度有新生的科。' : '114 學年度有一年級新生的科系。已排除只收外籍生、僑生、在職軍人，或要先有學士學位的班。', `<form class="flt" data-flt="ud">${txt('ud', 'q', g ? '學校或科別' : '學校或科系', g ? '例如：護理、臺北' : '例如：心理、成功大學')}${sel('ud', 'c', '縣市', cityOpt)}${sel('ud', 'g', g ? '領域' : '學群', D.cluster.map((t, i) => [i, t]).filter(([i]) => UD.some(u => mine(u) && u.cl === i)))}${fold('ud', 'lpds')}<div class="flt">${g ? '' : sel('ud', 'l', '學制', LV.map((t, i) => [i, t]).filter(x => x[0] !== 2))}${sel('ud', 'p', '公私立', pubOpt)}${g ? '' : sel('ud', 'd', '日間或進修', [[0, '日間'], [1, '進修']])}${sel('ud', 's', '排序', [['size', '新生多到少'], ['small', '新生少到多']], '預設')}<button type="button" data-clr="ud">清除條件</button></div></details></form><div id="res"></div>${g ? '' : '<p class="note">學群是依教育部學科代碼自動歸類，少數跨領域科系可能和 ColleGo! 的分法不同。</p>'}</section>`) },

groups: () => { const hit = riaPick(); return head('高職十五群', '群是大方向，科是細項。先看每天在做什麼，再看出路。' + (hit.length ? '和你興趣相近的排在前面。' : '')) + [...C.groups].sort((a, b) => hit.includes(b) - hit.includes(a)).map(g => { const i = D.group.indexOf(g[0]), hs = HS.filter(h => h.dep.some(d => d[1] === i)).length; return `<details><summary>${g[0]}${hit.includes(g) ? '（興趣相近）' : ''}<span>${g[1]}</span></summary><div><p><b>在學什麼：</b>${g[2]}</p><p><b>適合：</b>${g[3]}</p><p><b>常見出路：</b>${g[4]}</p><p><b>統測考群（類）：</b>${g[5]}</p><details><summary>這一群有哪些科</summary><div>${[...new Map(HS.flatMap(h => h.dep).filter(d => d[1] === i && !/不分科/.test(d[2])).map(d => [d[2].replace(/科$/, ''), d[2]]))].map(([n, f]) => `<p><b>${esc(n)}：</b>${introH(f)[1]}</p>`).join('')}</div></details><a class="btn" href="#schools" data-to="schools" data-set="group=${i}">看 ${hs} 所有這一群的學校</a></div></details>` }).join('') + `<p class="note">資料裡還有「服務群」，多為特教綜合職能科和實用技能學程的餐飲服務、門市服務等科；「美容造型群」多屬實用技能學程，內容接近家政群。</p></section>` },

clusters: () => { const hit = riaPick(); return head('大學十八學群', hit.length ? '和你興趣相近的學群排在前面。' : '先做<a href="#interest">興趣探索</a>，這裡會把相近的學群排到前面。') + [...C.clusters].sort((a, b) => hit.includes(b) - hit.includes(a)).map(g => { const i = D.cluster.indexOf(g[0]), n = UD.filter(u => u.cl === i && mine(u)).length; return `<details><summary>${g[0]}學群${hit.includes(g) ? '（興趣相近）' : ''}<span>${g[1]}</span></summary><div><p><b>適合：</b>${g[2]}</p><p><b>常見出路：</b>${g[3]}</p><p><b>高中準備：</b>數學 ${g[4] === '彈性' ? 'A 或 B 看校系' : g[4]}，領域${g[5]}；${g[6]}</p><p><b>相近的高職群：</b>${g[8]}</p><a class="btn" href="#univ" data-to="univ" data-set="cluster=${i}">看 ${n} 個科系</a></div></details>` }).join('') + '<p class="note">考科是常見情況，不是每個校系都一樣。確定要申請時，請查當年度校系分則。</p></section>' },

track: () => G9() ? head('高中班群是什麼', '讀普通型高中，多數學校在高二分班群。國三不用決定，先知道有這件事就好。', `<div class="cards">${C.tracks9.map(t => `<div><h2>${t[0]}</h2><p><b>多修：</b>${t[1]}</p><p><b>適合：</b>${t[2]}</p><p><b>想清楚：</b>${t[3]}</p></div>`).join('')}</div><p class="note">每所高中的班群名稱、數量和換班群的規定都不同。參加學校說明會時，可以問「高二有哪些班群、選了能不能換」。</p></section>`) : head('班群與學群對照', '選擇你打算修的組合，看看對十八學群的影響。班群名稱每校不同，重點是修了哪些課、考哪些科。', `<div class="two"><div><h3>數學</h3><div class="row"><div class="seg">${[['A', '數 A'], ['B', '數 B'], ['AB', '都準備']].map(([k, n]) => `<button data-tr="math:${k}" aria-pressed="${S.track.math === k}">${n}</button>`).join('')}</div></div></div><div><h3>領域選修</h3><div class="row"><div class="seg">${[['自然', '自然為主'], ['社會', '社會為主'], ['都可以', '兩邊都修']].map(([k, n]) => `<button data-tr="sci:${k}" aria-pressed="${S.track.sci === k}">${n}</button>`).join('')}</div></div></div></div><div id="trout"></div></section>
<section class="band fill"><h2>選之前，問自己三件事</h2><div class="nx"><div><h3>喜歡哪一科，還是喜歡那位老師？</h3>換了老師還想讀，才比較像真的興趣。</div><div><h3>有沒有非它不可的科系？</h3>先查兩三個目標校系採計哪些科，再倒推班群。</div><div><h3>學校可以轉班群嗎？</h3>問清楚期限和要補的課。多數學校高二上還能調整。</div></div></section>`),

paths: () => head('我能走哪些管道', '116 學年度，也就是 2027 年入學。', `<h2 id="paths-match">勾選你的條件</h2><div class="two"><div>${C.pathQ[S.stage].map(([k, n]) => `<label class="ck"><input type="checkbox" id="pq-${S.stage}-${k}" data-pq="${k}"${S.pq[S.stage + k] ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div><div id="pqout"></div></div></section>
<section class="band fill"><details><summary>看全部 ${C.paths[S.stage].length} 種管道</summary><div>${C.paths[S.stage].map(p => `<details><summary>${p[0]}<span>${p[1]}</span></summary><div><p><b>適合：</b>${p[2]}</p><p><b>注意：</b>${p[3]}</p><p><b>時程：</b>${when(p[5])}</p></div></details>`).join('')}</div></details></section>`),

calendar: () => { const c = S.cal || (S.stage === 'g9' ? '9' : '12'); return head('重要日期', '116 學年度入學（2027 年）適用。國中部分依教育部 2026 年 9 月 11 日函。其餘取自招生委員會網站和整理資料，報名前務必再看一次簡章。', `<div class="row">${S.stage === 'g9' ? '' : `<div class="seg">${[['12', '普高、綜高'], ['v', '技高']].map(([k, n]) => `<button data-cal="${k}" aria-pressed="${c === k}">${n}</button>`).join('')}</div>`}${framed ? '<button data-act="icscopy">複製時程文字</button>' : '<button data-act="ics">匯出到行事曆（.ics）</button>'}</div>
<div id="cal">${C.cal.filter(e => calHit(e, c)).map(e => `<div class="ev${until(e) === '已結束' ? ' past' : ''}${e[4] ? ' k' : ''}"><span>${span(e)}</span><b style="font-weight:${e[4] ? 900 : 400}">${e[2]}</b><span>${until(e)}</span></div>`).join('')}</div></section>`) },

abroad: () => head('國外選擇比較', '這裡只列大方向。學費、簽證和考試規定常改，請從官方網站確認。', `<div class="scroll"><table class="stack"><thead><tr><th>國家地區</th><th>${G9() ? '高中階段' : '大學階段'}</th><th>常見考試</th><th>開學</th><th>費用感</th><th>提醒</th><th>官方</th></tr></thead><tbody>${C.abroad.map(a => { const g = [a[0], a[S.stage === 'g9' ? 1 : 2], a[3], a[4], a[5], a[6]], h = ['', '說明', '考試', '開學', '費用', '提醒']; return `<tr>${g.map((x, i) => `<td data-l="${h[i]}">${i ? x : `<b>${x}</b>`}</td>`).join('')}<td data-l="官方"><a href="${a[7]}" target="_blank" rel="noopener">網站</a></td></tr>` }).join('')}</tbody></table></div></section>
<section class="band fill"><h2>出國前一定要談的事</h2><div class="nx"><div><h3>錢</h3>學費之外，還有住宿、保險、機票、監護人費用和匯率。用<a href="#cost">費用估算</a>抓四年總額。</div><div><h3>兵役</h3>役男指滿 18 歲隔年 1 月 1 日起、還沒履行兵役義務的男生。在國外讀大學以下，就學年齡上限是 24 歲，碩士 27 歲，博士 30 歲。先問移民署和戶籍地區公所。</div><div><h3>學歷</h3>回台灣要升學或考證照，學歷需要驗證或採認。出國前先查那所學校。</div><div><h3>心理</h3>誰是你在當地第一個可以打電話的人？如果半年後想回來，怎麼銜接？</div></div></section>`),

pause: () => head('其他選擇', G9() ? '國中是義務教育，要先讀完。畢業以後，除了直接升學，也有這些做法。' : '停下來不等於放棄。這些做法都有人走過。', C.pause.filter(p => forMe(p[5])).map(p => `<details id="p-${esc(p[0])}"><summary>${p[0]}<span>${p[1]}</span></summary><div><ul>${p[2].map(x => `<li>${x}</li>`).join('')}</ul><p class="meta">${p[3]}${p[4] ? `　<a href="${p[4]}" target="_blank" rel="noopener">看原始資料</a>` : ''}</p></div></details>`).join('') + `</section>
<section class="band fill" id="pause-check"><h2>${G9() ? '上高中後想休學，先看這八題' : '想休學，先看這八題'}</h2><div class="two"><div>${C.pauseQ.map((q, i) => `<label class="ck"><input type="checkbox" id="chk-${i}" data-chk="${i}"${S.chk[i] ? ' checked' : ''}><span>${q}</span></label>`).join('')}</div><div id="chkout"></div></div></section>`),

interest: () => {
  const n = riaDone(), i = Math.min(S.riaAt, 29), [k, t] = RQ[i];
  if (n === 30 && S.riaSee) return riaResult();
  if (n === 30 && S.riaAt >= 30) return head('30 題都答完了', '準備好就打開結果。想改答案也可以先回去看。', `<div class="quiz"><p class="row"><button class="pri" data-act="riasee">看我的結果</button><button data-act="riaback">回去改答案</button></p></div></section>`);
  return head('興趣探索', '不用管會不會，只看喜不喜歡。全部答完才會看到結果。', `<div class="quiz"><div class="pg"><i style="width:${100 * n / 30}%"></i></div><p class="meta">第 ${i + 1} 題，共 30 題</p><h2 id="rq">${t}</h2><div class="ans">${[['不喜歡', 0], ['普通', 1], ['喜歡', 2]].map(([x, v]) => `<button data-ria="${k}:${v}" aria-pressed="${S.ria[k] === v}">${x}</button>`).join('')}</div><p class="row"><button class="sm" data-act="riaback"${i ? '' : ' disabled'}>上一題</button>${S.ria[k] !== undefined ? '<button class="sm" data-act="rianext">下一題</button>' : ''}</p></div><p class="meta">這是課堂用的簡易版，不是標準化測驗。想做正式測驗，請找輔導室。</p></section>`) },
values: () => head('價值觀排序', '依重要程度點選五個，第一個點的最重要。再點一次可以取消。', `<div class="pick">${C.values.map(v => `<button data-val="${v}" aria-pressed="${S.val.includes(v)}">${S.val.includes(v) ? S.val.indexOf(v) + 1 + '. ' : ''}${v}</button>`).join('')}</div>${S.val.length === 5 ? `<div class="out" style="margin-top:20px"><p>你最在意的是「${S.val[0]}」，其次是「${S.val[1]}」。</p><p>想一想：現在考慮的選項，哪一個最能給你「${S.val[0]}」？如果兩個衝突，例如「${S.val[0]}」和「${S.val[4]}」，你會放掉哪一個？</p></div><p class="row"><button data-act="val2bal">用這五項做平衡單</button></p>` : `<p class="meta">還要選 ${5 - S.val.length} 個。</p>`}</section>`),
balance: () => { const b = S.bl, n = b.cri.length, back = `<button class="sm" data-act="blback">上一步</button>`;
  if (b.at === 0) { const names = [...new Set(S.fav.map(f => nameOf(f.id)))].filter(x => !b.opt.includes(x)).slice(0, 6);
    return head('決策平衡單', '猶豫不決時，一步一步比。大約三分鐘。', `<div class="quiz"><p class="meta">第 1 步，共 3 步</p><h2>你在哪幾個之間猶豫？</h2>${b.opt.length ? `<div class="pick">${b.opt.map((o, i) => `<button aria-pressed="true" data-bdel="${i}" aria-label="移除 ${esc(o)}">${esc(o)}　✕</button>`).join('')}</div>` : ''}${b.opt.length < 3 ? `<form class="row" data-form="bopt"><input id="bopt" maxlength="30" placeholder="${G9() ? '例如：餐飲科' : '例如：心理系'}" aria-label="輸入一個選項"><button>加入</button></form>${names.length ? `<p class="meta">或從收藏點選</p><div class="pick">${names.map(x => `<button class="sm" data-bopt="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}` : ''}<p class="row"><button class="pri" data-act="blnext"${b.opt.length < 2 ? ' disabled' : ''}>${b.opt.length < 2 ? `再加 ${2 - b.opt.length} 個就可以開始` : '下一步'}</button></p></div></section>`) }
  if (b.at === 1) return head('決策平衡單', '猶豫不決時，一步一步比。大約三分鐘。', `<div class="quiz"><p class="meta">第 2 步，共 3 步</p><h2>你最在意什麼？</h2><p class="meta">選 2 到 5 個，最重要的先點</p><div class="pick">${[...new Set([...CRI, ...b.cri])].map(x => `<button data-bcri="${esc(x)}" aria-pressed="${b.cri.includes(x)}">${b.cri.includes(x) ? b.cri.indexOf(x) + 1 + '. ' : ''}${esc(x)}</button>`).join('')}</div><p class="row">${back}<button class="pri" data-act="blnext"${n < 2 ? ' disabled' : ''}>下一步</button></p></div></section>`);
  if (b.at < 2 + n) { const i = b.at - 2;
    return head('決策平衡單', '憑感覺選就好，全部選完才會看到結果。', `<div class="quiz"><div class="pg"><i style="width:${100 * i / n}%"></i></div><p class="meta">第 3 步，${i + 1} / ${n}</p><h2>${esc(b.cri[i])}</h2>${b.opt.map((o, j) => `<div class="rate"><b>${esc(o)}</b><div class="ans">${['不太好', '普通', '很好'].map((x, v) => `<button data-brate="${i}-${j}:${v}" aria-pressed="${b.sc[i + '-' + j] === v}" aria-label="${esc(o)}：${x}">${x}</button>`).join('')}</div></div>`).join('')}<p class="row">${back}${b.opt.every((_, j) => b.sc[i + '-' + j] !== undefined) ? '<button class="sm" data-act="blnext">下一個</button>' : ''}</p></div></section>`) }
  const r = blSum().sort((a, c) => c[1] - a[1]), tie = r.filter(x => x[1] === r[0][1]);
  return head(tie.length > 1 ? '目前平手' : `目前比較偏向「${esc(r[0][0])}」`, '你越在意的項目，占的分數越多。滿分 100。', `<div class="quiz res">${r.map(([o, v]) => `<div class="rb"><span>${esc(o)}</span><b>${v}</b><div class="pg"><i style="width:${v}%"></i></div></div>`).join('')}<h3>看到結果，你的感覺是？</h3><div class="ans">${Object.keys(FEEL).map(x => `<button data-feel="${x}" aria-pressed="${b.feel === x}">${x}</button>`).join('')}</div>${b.feel ? `<p class="note">${FEEL[b.feel]}</p>` : ''}<p class="row">${back}<button class="sm" data-act="blclr">重新開始</button><a class="btn sm" href="#report">放進會談單</a></p></div></section>`) },
myths: () => head('迷思快問快答', '對還是錯？選了就會看到說明。', C.myths.map((m, i) => { if (!forMe(m[3])) return ''; const a = S.myth[i]; return `<div class="q"><div style="display:block"><b>${m[0]}</b>${a === undefined ? '' : `<p class="${a === m[1] ? 'ok' : 'bad'}">${a === m[1] ? '答對了。' : '再想想。'}${m[2]}</p>`}</div><div><button class="sm" data-my="${i}:1" aria-pressed="${a === 1}">對</button><button class="sm" data-my="${i}:0" aria-pressed="${a === 0}">錯</button></div></div>` }).join('') + `<p class="row"><b>${(() => { const l = C.myths.map((m, i) => [m, i]).filter(x => forMe(x[0][3])), n = l.filter(x => S.myth[x[1]] !== undefined).length; return n === l.length ? `答對 ${l.filter(([m, i]) => S.myth[i] === m[1]).length} / ${n}` : `已答 ${n} / ${l.length}` })()}</b><button data-act="clrmyth">重來</button></p></section>`),

score: () => head('會考積分試算', '同一份成績，在不同就學區換算出來不一樣，不能互相比較。', `<div class="two"><div class="flt">${['國文', '英語', '數學', '社會', '自然'].map((s, i) => `<label class="f">${s}<select id="cap-${i}" data-cap="${i}">${opts(['A++', 'A+', 'A', 'B++', 'B+', 'B', 'C'].map(x => [x, x]), S.cap[i] || 'B')}</select></label>`).join('')}<label class="f">寫作級分<select id="cap-w" data-cap="w">${opts([6, 5, 4, 3, 2, 1, 0].map(x => [x, x + ' 級分']), S.cap.w ?? 4)}</select></label></div><div id="capout"></div></div></section>`),
interview: () => { const iv = ivSet(); return head('面試練習', '看到題目先想十秒，再開始說。準備好就按計時。', `<div class="flt"><label class="f">題型<select id="iv-t" data-iv>${opts(Object.keys(iv).map(k => [k, k]), '', '全部混合')}</select></label><label class="f">作答時間<select id="iv-s">${opts([[60, '60 秒'], [90, '90 秒'], [120, '2 分鐘']], 90)}</select></label></div><div class="out"><h2 id="ivq" aria-live="polite">${Object.values(iv)[1][0]}</h2><p class="big" id="ivt">1:30</p></div><p class="row"><button class="pri" data-act="ivgo">開始計時</button><button data-act="ivnext">換一題</button></p><h3>說完後自己檢查</h3><ul><li>前兩句有沒有直接回答問題？</li><li>有沒有舉一個真的發生過的例子？</li><li>有沒有說出你學到什麼，或會怎麼調整？</li><li>請朋友錄影，看看眼神和語速。</li></ul></section>`) },
portfolio: () => head('學習成果反思產生器', '寫四格，每格一兩句就好。組好之後，用自己的話再改一次。', `<div class="two"><div>${[['我做了什麼、為什麼做', 'a'], ['遇到什麼困難', 'b'], ['我怎麼解決', 'c'], ['學到什麼，下次會怎麼改', 'd']].map(([t, k]) => `<label class="f" style="margin-bottom:12px">${t}<textarea id="pf-${k}" data-pf="${k}">${esc(F('pf')[k] || '')}</textarea></label>`).join('')}</div><div id="pfout"></div></div></section>`),
cost: () => { const c = {...cost0(), ...S.cost}; return head('費用估算', '預設數字是粗估，請換成學校公告的學雜費和你實際的生活費。', `<p class="row">${Object.keys(pre()).map(k => `<button data-pre="${k}">${k}</button>`).join('')}</p><div class="two"><div class="flt">${[['yr', '讀幾年'], ['tu', '每學期學雜費'], ['cut', '每年學費減免'], ['rm', '每月住宿'], ['fd', '每月餐費'], ['tr', '每月交通與通訊'], ['ot', '每年書籍設備'], ['aid', '每年獎學金、打工']].map(([k, n]) => `<label class="f">${n}<input id="co-${k}" type="number" min="0" inputmode="numeric" data-co="${k}" value="${c[k]}"></label>`).join('')}</div><div id="coout"></div></div><p class="note">${G9() ? '高中職自 2024 年 2 月起全面免學費，五專前三年也有學費補助，但雜費、代收代付、書籍制服和住宿仍要準備。詳細請看學校的繳費說明。' : '符合資格的私立大專學士班學生，每年學雜費最高減 3.5 萬元，會直接在繳費單扣除。經濟弱勢另有加碼補助，請問學校學務處。'}</p></section>`) },
talk: () => { const t = C.talk[tk % C.talk.length]; return head('親子對話卡', '兩個人都要回答。先聽完，再說自己的。', `<div class="talk"><div><small>大人問孩子</small>${tone(t[0])}</div><div><small>孩子對大人說</small>${tone(t[1])}</div></div><p class="row"><button class="pri" data-act="talk">換一張</button><span class="meta">第 ${tk % C.talk.length + 1} 張，共 ${C.talk.length} 張</span></p><h3>聊不下去的時候</h3><ul><li>先說感受，再說意見：「我有點擔心，因為……」</li><li>把「你應該」換成「你想過……嗎」。</li><li>約下次時間，不必一次談完。</li></ul></section>`) },

mine: () => head('我的志願清單', '收藏的學校和科系在這裡排順序、寫筆記。資料只存在這台裝置的瀏覽器。', `${S.fav.length ? S.fav.map((f, i) => `<article class="li"><div><h3>${i + 1}. ${esc(nameOf(f.id))}</h3><p class="meta">${byId.get(f.id) ? esc(infoOf(byId.get(f.id))) : ''}</p></div><div class="ac"><button class="sm" data-mv="${i}:-1"${i ? '' : ' disabled'} aria-label="往前移">上移</button><button class="sm" data-mv="${i}:1"${i < S.fav.length - 1 ? '' : ' disabled'} aria-label="往後移">下移</button><button class="sm" data-cmp="${esc(f.id)}" aria-pressed="${S.cmp.includes(f.id)}">比較</button><button class="sm" data-rm="${i}">移除</button></div><div class="w"><input id="fn-${i}" data-fn="${i}" value="${esc(f.t || '')}" placeholder="為什麼想去？還有什麼疑問？" aria-label="筆記"></div></article>`).join('') : `<p class="note">還沒有收藏。到${G9() ? '<a href="#schools">高中職</a>或<a href="#univ">五專</a>' : '<a href="#univ">科系'}${G9() ? '' : '</a>'}查詢，按「收藏」就會出現在這裡。</p>`}</section>`),
compare: () => { const x = S.cmp.map(i => byId.get(i)).filter(Boolean); const R = [['所在地', i => D.city[i.c]], ['公私立', i => i.pub ? '公立' : '私立'], ['學制', i => i.sn ? LV[i.lv] + (i.ngt ? '（進修）' : '') : [...new Set(i.dep.map(d => D.type[d[0]]))].join('、') || '查學校網站'], ['學群或科別', i => i.sn ? D.cluster[i.cl] : [...i.sp.map(x => x[0]), ...i.dep.map(d => d[2])].slice(0, 14).join('、') || '無資料'], ['一年級人數', i => i.sn ? i.g1 : i.size || '無資料'], ['全部人數', i => i.sn ? i.tot : i.dep.reduce((a, d) => a + d[5] + d[6], 0) || '無資料'], ['學什麼', i => i.sn ? introU(i)[1] : '到高中職查詢看各科介紹'], ['在學男女比', i => i.sn ? ratioU(i) : ratio(i.dep.reduce((a, d) => a + d[5], 0), i.dep.reduce((a, d) => a + d[6], 0))], ['我的筆記', i => S.fav.find(f => f.id === i.id)?.t || '']];
  return head('並排比較', '最多四個。在查詢結果按「比較」就會加進來。', x.length ? `<div class="scroll"><table style="min-width:${120 + x.length * 190}px"><thead><tr><th style="width:110px"></th>${x.map(i => `<th style="font-size:1rem;color:var(--ink)">${esc(nameOf(i.id))}<br><button class="sm" data-cmp="${esc(i.id)}" aria-pressed="false">移除</button></th>`).join('')}</tr></thead><tbody>${R.map(([n, f]) => `<tr><td><b>${n}</b></td>${x.map(i => `<td>${esc(f(i))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><h3 style="margin-top:20px">數字以外，去參觀時問問看</h3><ul><li>課表長什麼樣子？實習或專題占多少？</li><li>學長姐畢業後去哪裡？</li><li>轉科、轉系難不難？</li><li>通勤單程多久？宿舍抽得到嗎？</li></ul>` : '<p class="note">還沒有加入任何學校或科系。</p>') + '</section>' },
todo: () => head('行動清單', '寫小一點、具體一點，例如「週三中午去輔導室問五專參訪」。', `<form class="row" data-form="todo"><input id="td" placeholder="這週要做的一件事" aria-label="新增行動" style="flex:1 1 240px;width:auto"><button class="pri">加入</button></form>${S.todo.map((t, i) => `<div class="q"><label class="ck"><input type="checkbox" id="td-${i}" data-td="${i}"${t.d ? ' checked' : ''}><span style="${t.d ? 'text-decoration:line-through' : ''}">${esc(t.t)}</span></label><button class="sm" data-tdx="${i}">刪除</button></div>`).join('')}<h3 style="margin-top:20px">不知道寫什麼</h3><div class="pick">${['約輔導老師談 20 分鐘', '找一位讀這科的學長姐聊', '查一個目標校系採計哪些科', '參加一場學校說明會或參訪', '和家人抽一張對話卡', '整理一件學習成果'].map(x => `<button class="sm" data-tda="${x}">${x}</button>`).join('')}</div></section>`),
diary: () => head('生涯日記', '不用寫得好。寫下今天和未來有關的一個想法就可以。', `<form data-form="note"><div class="pick" role="radiogroup" aria-label="今天的感覺">${['期待', '平靜', '困惑', '焦慮', '疲累'].map((m, i) => `<label class="ck"><input type="radio" name="md" id="md-${i}" value="${m}"${i ? '' : ' checked'}><span>${m}</span></label>`).join('')}</div><textarea id="nt" placeholder="今天我發現……" aria-label="日記內容"></textarea><p class="row"><button class="pri">存起來</button></p></form>${S.note.map((n, i) => `<article class="li"><div><p class="meta">${esc(n.d)}・${esc(n.m)}</p><p style="white-space:pre-wrap">${esc(n.t)}</p></div><div class="ac"><button class="sm" data-ntx="${i}">刪除</button></div></article>`).join('')}<p class="note">日記不會自動放進會談單。如果連續兩週以上都很難受、睡不好或吃不下，請找信任的大人，或看<a href="#help">求助專線</a>。</p></section>`),
report: () => { const p = S.per; return head('會談單', '把目前的探索整理成一頁，帶去找輔導老師或家人。', `<div class="flt np">${[['n', '稱呼（可不填）'], ['g', '班級（可不填）']].map(([k, n]) => `<label class="f">${n}<input id="pe-${k}" data-pe="${k}" value="${esc(p[k] || '')}"></label>`).join('')}<label class="f">我最想討論的問題<input id="pe-q" data-pe="q" value="${esc(p.q || '')}" placeholder="例如：想讀餐飲，但爸媽希望我讀高中"></label></div><p class="row np"><button class="pri" data-act="repcopy">複製文字</button>${framed ? '' : '<button data-act="print">列印或存成 PDF</button>'}</p><div id="rep"></div></section>`) },
backup: () => head('備份與還原', '清除瀏覽器資料或換裝置前，先備份。共用電腦用完，請按清除。', `<div class="two"><div><h3>備份</h3><p class="row"><button class="pri" data-act="bkcopy">複製備份文字</button>${framed ? '' : '<button data-act="bkdl">下載備份檔</button>'}</p><p>把文字貼到自己的信箱或雲端筆記。內容包含你的日記，不要貼到公開的地方。</p></div><div><h3>還原</h3><label class="f">貼上備份文字<textarea id="bk"></textarea></label><p class="row"><button data-act="bkin">還原（會蓋掉現在的資料）</button></p></div></div><h3>清除</h3><p class="row"><button data-act="wipe">清除這台裝置上的所有資料</button></p></section>`),

terms: () => V.help(),
help: () => head('求助與名詞', '覺得撐不住的時候，先找人說話。升學可以晚一點再想。', `<div class="nx">${C.help.map(h => `<div><div class="d">${h[0]}</div><b>${h[1]}</b><div class="meta">${h[2]}</div></div>`).join('')}</div><p>在學校可以找導師、輔導老師、護理師，或任何一位你信任的老師。</p></section><section class="band fill" id="terms"><h2>名詞小辭典</h2><div class="two">${[0, 1].map(s => `<div>${C.terms.filter(t => forMe(t[2])).filter((_, i) => i % 2 === s).map(t => `<p style="border-top:1px solid var(--line);padding-top:10px"><b>${t[0]}</b><br>${t[1]}</p>`).join('')}</div>`).join('')}</div></section>`),
teacher: () => { const name = (k, g) => k === 'home' ? '路線圖' : FEATS.find(f => f[0] === k && (!f[3] || f[3] === g))[1];
  const col = (g, n, v) => `<div class="tv ${v}"><h2>${n}</h2><p class="row"><button class="pri" data-go="${v}:home">打開${n}</button></p>${C.teacher.filter(t => !t[3] || t[3] === g).map(t => `<details><summary>${t[0]}</summary><div><ol>${t[1].map(x => `<li>${x}</li>`).join('')}</ol><p class="row">${t[2].map(k => `<button class="sm" data-go="${v}:${k}">${name(k, g)}</button>`).join('')}</p></div></details>`).join('')}</div>`;
  return head('老師專區', '打開學生看到的版本，或選一份流程照著帶。') + `<div class="two">${col(9, '國三版', 'g9')}${col(12, '高三版', 'g12')}</div><details style="margin-top:24px"><summary>帶活動前先知道</summary><div><ul><li>興趣探索沒有常模，不適合寫進正式紀錄。</li><li>共用電腦下課前，請學生先複製會談單，再到頁尾「更多工具」的備份頁清除資料。</li><li>學生提到自我傷害時，請依校內輔導與通報流程處理。網站不會把內容傳給任何人。</li></ul></div></details></section>` },
sources: () => head('資料來源與限制', `核對日 ${C.checked}。`, `<ul>${C.sources.map(s => `<li><a href="${s[1]}" target="_blank" rel="noopener">${s[0]}</a></li>`).join('')}</ul><h2>使用前要知道</h2><ul><li>高中職名錄是 115 學年度，科別人數是 114 學年度。桃園市承光華德福實驗高中、縣立竹北實驗高中、縣立自強高工、國立高科實驗高中、市立巴楠花部落實驗高中沒有科別資料。</li><li>學校自辦的實驗班、專長班，教育部統計都算在普通科裡。本站另外從學校官網、教育局和招生簡章逐校整理，核對日 2026 年 12 月 23 日。沒查到的學校不代表沒有。</li><li>114 學年度還有、115 名錄已經沒有的學校沒有列入。特殊教育學校和矯正學校也不在名錄裡。</li><li>大學只列 114 學年度有一年級學生的科系。新設、停招、改名請看當年簡章。</li><li>這裡不提供錄取分數預測。民間落點多是推估，請把它當參考。</li><li>國外各國說明、學群適性、費用預設值是一般性整理，不是官方公告。</li></ul><p class="note">科系與科別介紹由本站依科系名稱整理，同類科系共用一段，不是各校官方說明。實際課程、實習和證照報考資格，請以學校網站為準。</p></section>`),
search: () => { const q = gq, w = words(q); if (!w.length) return head('全站搜尋', '輸入學校、科系或名詞。', gform()) + '</section>'; const hit = s => w.every(x => norm(s).includes(x));
  const f = feats().filter(x => hit(x[1] + x[2])), t = C.terms.filter(x => forMe(x[2]) && hit(x[0] + x[1])), p = C.paths[S.stage].filter(x => hit(x[0] + x[2] + x[3])), h = G9() ? HS.filter(x => w.every(y => x.k.includes(y))) : [], u = UD.filter(x => mine(x) && w.every(y => x.k.includes(y)));
  return head(`「${esc(q)}」的搜尋結果`, `${G9() ? `高中職 ${h.length} 所，五專 ${u.length} 科，` : `科系 ${u.length} 個，`}其他 ${f.length + t.length + p.length} 項。`, gform()) + (f.length ? `<h2>功能</h2><ul>${f.map(x => `<li><a href="#${x[0]}">${x[1]}</a>：${x[2]}</li>`).join('')}</ul>` : '') + (t.length ? `<h2>名詞</h2>${t.map(x => `<p><b>${x[0]}</b>：${x[1]}</p>`).join('')}` : '') + (p.length ? `<h2>管道</h2>${p.map(x => `<p><b>${x[0]}</b>：${x[2]}。${when(x[5])}</p>`).join('')}` : '') + (h.length ? `<h2>高中職</h2>${h.slice(0, 8).map(x => `<article class="li"><div><h3>${esc(x.n)}</h3><p class="meta">${esc(infoOf(x))}</p></div><div class="ac">${acts(x.id)}</div></article>`).join('')}<p><a href="#schools" data-to="schools" data-set="q=${esc(q)}">看全部 ${h.length} 所</a></p>` : '') + (u.length ? `<h2>${G9() ? '五專' : '科系'}</h2>${u.slice(0, 12).map(udRow).join('')}<p><a href="#univ" data-to="univ" data-set="q=${esc(q)}">看全部 ${u.length} 個</a></p>` : '') + '</section>' }
};
function nextBand() {
  const st = STEP(), i = st.findIndex(x => !x[3]), n = i < 0 ? ['report', '四步都走過了，去找人聊聊吧', '把會談單拿給輔導老師或家人看'] : st[i], e = upcoming(S.stage).find(x => x[4]);
  return `<section class="band next"><div><p class="meta">你的下一步${i < 0 ? '' : `（第 ${i + 1} 步，共 4 步）`}</p><h2>${n[1]}</h2><p>${n[2]}</p></div><a class="btn pri" href="#${n[0]}">${i < 0 ? '打開會談單' : '開始'}</a></section>${e ? `<p class="band date"><b>${until(e)}</b>${e[2]}，${fd(e[0])}　<a href="#calendar">看重要日期</a></p>` : ''}`;
}
const calHit = (e, c) => c === '9' ? e[3] === '9' : e[3].includes(c);
let gq = '', tk = Math.floor(Math.random() * C.talk.length), ivTimer = 0;

/* ---------- 計算 ---------- */
const riaSum = () => Object.fromEntries([...RN].map(k => [k, [0, 1, 2, 3, 4].reduce((a, i) => a + (S.ria[k + i] ?? 0), 0)]));
const riaDone = () => Object.keys(S.ria).length;
const RQ = [0, 1, 2, 3, 4].flatMap(i => [...RN].map(k => [k + i, C.riasec[k][2][i]]));
// 取前三高；和第三名同分的全部都算進來，所以可能是四、五、六型
function riaTop() { if (riaDone() < 30 || !S.riaSee) return ''; const s = riaSum(), o = [...RN].sort((a, b) => s[b] - s[a]), cut = s[o[2]]; return o.filter(k => s[k] >= cut && s[k] > 0).join('') }
// 依分數加權找相近的群科（國三）或學群（高三）；第五名同分的也全部列出
function riaPick() { const t = riaTop(); if (!t) return []; const s = riaSum(), g = G9(), l = (g ? C.groups : C.clusters).map(c => [c, [...c[g ? 6 : 7]].reduce((a, k, i) => a + (t.includes(k) ? s[k] : 0) * (3 - i), 0)]).sort((a, b) => b[1] - a[1]), cut = l[4][1]; return l.filter(x => x[1] >= cut && x[1] > 0).map(x => x[0]) }
const RC = {R:'#c9421b', I:'#2160bd', A:'#a23b8f', S:'#17794e', E:'#b86e00', C:'#5b5fa8'};
function riaResult() {
  const s = riaSum(), t = riaTop(), third = s[[...t].at(-1)], tie = t.length > 3, flat = t.length === 6 || !t, pick = riaPick(), g = G9();
  return head(flat ? '你的六種興趣很接近' : `你比較突出的 ${t.length} 種興趣`, flat ? '可能是興趣廣泛，也可能是還沒有機會多試。兩種都很正常，可以找老師聊聊。' : tie ? `有好幾型同樣是 ${third} 分，所以全部列出來，沒有誰比較不重要。` : '這是現在的你，以後可能會變。', `
  ${t ? `<div class="cards">${[...t].map(k => `<div class="rt" style="--h:${RC[k]}"><b class="cd">${k}</b><h2>${C.riasec[k][0]}</h2><p>${C.riasec[k][1]}</p><p><b>${s[k]} 分</b><span class="meta">／10</span></p></div>`).join('')}</div>` : '<p class="note">你對每一題都選了不喜歡。可能是題目不合適，也可能是最近比較累，可以過幾天再做一次。</p>'}
  ${pick.length ? `<h2 style="margin-top:32px">可以先看看的${g ? '高職群' : '學群'}</h2><div class="cards sm3">${pick.map(c => `<div><h3>${c[0]}${g ? '' : '學群'}</h3><p>${c[1]}</p></div>`).join('')}</div>${g ? '<p class="note">如果你比較喜歡讀書和思考，或還不想決定專業，普通型高中和綜合型高中也很適合，不一定要從群科選。</p>' : ''}` : ''}
  <details style="margin-top:20px"><summary>看六型的分數</summary><div>${[...RN].map(k => `<div class="bar"><span>${C.riasec[k][0]} ${k}</span><i style="width:${s[k] * 10}%;background:${RC[k]}"></i><b>${s[k]}</b></div>`).join('')}</div></details>
  <p class="row"><a class="btn pri" href="#${g ? 'groups' : 'clusters'}">看完整${g ? '群科' : '學群'}介紹</a><button data-act="clrria">重做一次</button></p></section>`);
}
const cost0 = () => G9() ? {yr:3, tu:6000, cut:0, rm:0, fd:4000, tr:1200, ot:8000, aid:0} : {yr:4, tu:30000, cut:0, rm:6000, fd:9000, tr:1500, ot:10000, aid:0};
const pre = () => G9() ? {'公立高中職、住家裡':{}, '私立高中職、住家裡':{tu:18000, ot:12000}, '高中職、住校外':{rm:5000, fd:9000}, '五專、住宿':{yr:5, tu:20000, rm:4000, fd:9000}} : {'公立大學、住外面':{}, '私立大學、住外面':{tu:55000, cut:35000}, '公立大學、住家裡':{rm:0, fd:5000, tr:2000}};
const ivSet = () => Object.fromEntries(Object.entries(C.interview).filter(([k]) => G9() ? ['自我介紹', '高職與五專', '挫折與反思'].includes(k) : k !== '高職與五專'));
const money = n => Math.round(n).toLocaleString() + ' 元';
const capV = () => { const g = [0, 1, 2, 3, 4].map(i => S.cap[i] || 'B'), w = +(S.cap.w ?? 4), P = {'A++':7, 'A+':6, A:5, 'B++':4, 'B+':3, B:2, C:1}, T = {A:6, B:4, C:2}; const pt = g.reduce((a, x) => a + P[x], 0), t = g.reduce((a, x) => a + T[x[0]], 0); return {g, w, pt, t, bj:pt + [0, .1, .2, .4, .6, .8, 1][w], ty:t + [0, 1, 2, 2, 3, 3, 3][w]} };
const CRI = ['符合興趣', '我做得來', '家裡負擔得起', '未來出路', '離家近', '家人支持', '環境和同學', '喜歡上課方式'];
const FEEL = {'鬆了口氣':'你心裡可能早就有答案了。可以開始查它的入學方式。', '有點失望':'也許你更想要另一個。想想是哪一項讓它分數變低，有沒有辦法解決。', '沒感覺':'資訊可能還不夠。先去參觀，或問問讀過的學長姐，再回來比一次。'};
// 第一順位占 5 份、第二 4 份……；不太好 0、普通 1、很好 2，換算成 100 分
const blSum = () => { const {opt, cri, sc} = S.bl, w = cri.map((_, i) => 5 - i), m = 2 * w.reduce((a, x) => a + x, 0); return opt.map((o, j) => [o, Math.round(100 * w.reduce((a, x, i) => a + x * (sc[i + '-' + j] ?? 0), 0) / m)]) };
const blDone = () => S.bl.cri.length >= 2 && S.bl.opt.length >= 2 && S.bl.at >= 2 + S.bl.cri.length;
const blAdd = x => { if (x && S.bl.opt.length < 3 && !S.bl.opt.includes(x)) { S.bl.opt.push(x); S.bl.sc = {}; S.bl.feel = '' } };
const bars = (rows, max, col) => rows.map(([n, v, t]) => `<div class="bar"><span>${esc(n)}</span><i style="width:${Math.max(0, 100 * v / max)}%;${col ? `background:${col}` : ''}"></i><b>${t ?? v}</b></div>`).join('');
const pfText = () => { const f = F('pf'), e = s => s.trim().replace(/[。．.\s]+$/, '') + '。'; return ['a', 'b', 'c', 'd'].filter(k => f[k]?.trim()).map(k => e(f[k])).join('') };
function repData() {
  const r = [], t = riaTop();
  r.push(['目前階段', [G9() ? '國三，準備選高中職或五專' : '高三，準備選科系或其他方向']]);
  if (S.per.q) r.push(['我最想討論', [S.per.q]]);
  if (t) r.push(['興趣探索', [[...t].map(k => `${k} ${C.riasec[k][0]}`).join('、'), '可以多看看：' + riaPick().map(c => c[0]).join('、')]]);
  if (S.val.length) r.push(['我在意的事', [S.val.map((v, i) => `${i + 1}. ${v}`).join('　')]]);
  if (S.fav.length) r.push(['志願清單', S.fav.map((f, i) => `${i + 1}. ${nameOf(f.id)}${f.t ? '：' + f.t : ''}`)]);
  if (blDone()) r.push(['決策平衡單', [...blSum().sort((a, b) => b[1] - a[1]).map(([o, v]) => `${o}：${v} 分`), '在意的順序：' + S.bl.cri.join('、'), ...(S.bl.feel ? ['看到結果的感覺：' + S.bl.feel] : [])]]);
  if (S.todo.some(x => !x.d)) r.push(['接下來要做', S.todo.filter(x => !x.d).map(x => x.t)]);
  return r;
}
const repText = () => ['會談單', [S.per.n, S.per.g].filter(Boolean).join('・'), new Date().toLocaleDateString('zh-TW'), ...repData().map(([h, l]) => `\n【${h}】\n${l.join('\n')}`)].filter(Boolean).join('\n');

const OUT = {
  '#res': () => (route === 'schools' ? DRAW.hs : DRAW.ud)(),
  '#trout': () => { const {math, sci} = S.track; const g = {ok:[], mid:[], hard:[]}; C.clusters.forEach(c => { const why = []; if (c[4] !== '彈性' && math !== 'AB' && c[4] !== math) why.push(c[4] === 'A' ? '多數校系採計數 A' : '常採計數 B（考數 A 通常也能準備）'); if (c[5] !== '都可以' && sci !== '都可以' && c[5] !== sci) why.push(`要補${c[5]}科`); const hard = c[4] === 'A' && math === 'B' || c[5] === '自然' && sci === '社會'; g[why.length ? hard ? 'hard' : 'mid' : 'ok'].push([c[0], why.join('；'), c[6]]) }); $('#trout').innerHTML = `<div class="two" style="margin-top:14px">${[['ok', '銜接順', 'ok'], ['mid', '可以，但要留意', ''], ['hard', '選擇會變少', 'bad']].filter(x => g[x[0]].length).map(([k, n, c]) => `<div><h2 class="${c}">${n} <small>${g[k].length} 個</small></h2>${g[k].map(x => `<p style="border-top:1px solid var(--line);padding-top:8px"><b>${x[0]}</b>${x[1] ? `：${x[1]}` : ''}<br><span class="meta">分科或術科：${x[2]}</span></p>`).join('')}</div>`).join('')}</div><p class="note">這是常見情況的概估。同一學群裡每個校系採計不同，請用 ColleGo! 或校系分則查目標科系。</p>` },
  '#pqout': () => { const on = C.pathQ[S.stage].filter(([k]) => S.pq[S.stage + k]).map(x => x[0]); if (!on.length) { $('#pqout').innerHTML = '<p class="note">勾一個以上，這裡會依符合程度列出管道。</p>'; return } const idy = on.filter(k => ['gen', 'voc', 'grad'].includes(k)); const r = C.paths[S.stage].filter(p => !idy.length || !['gen', 'voc', 'grad'].some(k => p[4].includes(k)) || idy.some(k => p[4].includes(k))).map(p => [p, p[4].filter(k => on.includes(k)).length, p[4].filter(k => on.includes(k) && !idy.includes(k)).length]).filter(x => x[1] || x[0][4].includes('all')).sort((a, b) => b[2] - a[2] || b[1] - a[1]); $('#pqout').innerHTML = `<div class="out"><h3>可以優先了解</h3><ol>${r.slice(0, 5).map(([p]) => `<li><b>${p[0]}</b>：${p[1]}。${when(p[5])}</li>`).join('') || '<li>沒有完全對應的管道，請找輔導老師討論。</li>'}</ol></div><p class="meta">只比對你勾的條件，不代表符合報名資格。</p>` },
  '#chkout': () => { const n = C.pauseQ.filter((_, i) => S.chk[i]).length; $('#chkout').innerHTML = `<div class="out"><p class="big">${n} / 8</p><p>${n >= 7 ? '你想得很完整。可以和家長一起到教務處或輔導室了解手續。' : n >= 4 ? '已經想了不少。先把沒勾的幾題，拿去和輔導老師討論。' : '先別急著辦手續。約輔導老師談一次，說說現在最難受的是什麼。'}</p></div><p>如果你現在有傷害自己的念頭，請馬上告訴身邊的大人，或打 <b>1925</b>（24 小時）。這比決定要不要休學更重要。</p>` },
  '#capout': () => { const v = capV(); $('#capout').innerHTML = bars([['基北區', v.bj / 36, +v.bj.toFixed(1)], ['桃連區', v.ty / 33, v.ty], ['中投區', v.t / 30, v.t]], 1) + `<p class="meta">滿分依序為 36、33、30。</p><p>等級加標示積點 <b>${v.pt}</b>（滿分 35），${['A', 'B', 'C'].map(k => v.g.filter(x => x[0] === k).length + k).join('')}。</p><p class="note">這只是會考部分，還要加志願序、多元學習等項目。基北區換算依近年規定；桃連區寫作 4 到 6 級 3 分、2 到 3 級 2 分、1 級 1 分；中投區寫作不計入總分。116 學年度請以各區簡章為準。</p>` },
  '#pfout': () => { const t = pfText(); $('#pfout').innerHTML = `<h3>組合結果（${t.length} 字）</h3><div class="note" style="white-space:pre-wrap">${esc(t) || '左邊開始寫，這裡會即時出現。'}</div><p class="${t.length > 100 ? 'bad' : 'meta'}">${t.length > 100 ? `比 100 字多 ${t.length - 100} 字，可以先刪掉形容詞。` : '課程學習成果簡述通常以 100 字為限。'}</p><p class="row"><button data-act="pfcopy">複製</button></p><ul><li>有沒有寫出「我」做的部分，不只是全組做的？</li><li>有沒有一個數字、一個具體的例子？</li><li>能不能看出前後的改變？</li></ul>` },
  '#coout': () => { const c = {...cost0(), ...S.cost}, p = [['學雜費', Math.max(0, c.tu * 2 - c.cut)], ['住宿', c.rm * 12], ['餐費', c.fd * 12], ['交通通訊', c.tr * 12], ['書籍設備', +c.ot]], y = p.reduce((a, x) => a + x[1], 0), net = Math.max(0, y - c.aid); $('#coout').innerHTML = `<p>每年大約</p><p class="big">${money(net)}</p>${p.map(([n, v]) => `<div class="bar" style="grid-template-columns:5em minmax(0,1fr) 6em"><span>${n}</span><i style="width:${y ? 100 * v / y : 0}%"></i><b>${money(v)}</b></div>`).join('')}<p>${c.yr} 年總共 <b>${money(net * c.yr)}</b>，平均每月 ${money(net / 12)}。</p>` },
  '#rep': () => { $('#rep').innerHTML = `<h2>會談單</h2><p class="meta">${esc([S.per.n, S.per.g, new Date().toLocaleDateString('zh-TW')].filter(Boolean).join('・'))}</p>${repData().map(([h, l]) => `<h3>${h}</h3>${l.map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}<h3>討論後的紀錄</h3><p style="min-height:90px"></p>` }
};
const refresh = () => Object.keys(OUT).forEach(k => $(k) && OUT[k]());

/* ---------- 路由 ---------- */
let route = 'home';
const BLOCK = {g9:['clusters', 'portfolio'], g12:['schools', 'groups', 'score']};
const ALIAS = {explore:'interest', tools:'all'};
const ANCHOR = {'paths-match':'paths', 'pause-check':'pause', terms:'help'};
function bar() { const b = $('#bar'); b.hidden = !S.cmp.length || !['schools', 'univ'].includes(route); b.innerHTML = `<span>比較中：${S.cmp.length} 個</span><a href="#compare">並排看</a>` }
function render(keep) {
  const y = scrollY; clearInterval(ivTimer);
  const gate = route === 'gate' || route === 'teacher', hub = gate ? [] : HUB(), cur = hub.find(h => h[1].some(t => t[0] === route)), tab = cur ? `<nav class="tabs" aria-label="${cur[0]}">${cur[1].map(([k, n, set]) => `<a href="#${k}"${set ? ` data-to="${k}" data-set="${set}"` : ''}${k === route ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>` : MORE.some(m => m[1].includes(route)) ? '<nav class="tabs"><a href="#all">← 更多工具</a></nav>' : '';
  main.innerHTML = tab + (V[route] || V.home)(); refresh(); bar();
  $('#nav').innerHTML = hub.map((h, i) => `<a href="#${h[1][0][0]}" data-n="${i}"${h === cur ? ' aria-current="page"' : ''}>${h[0]}</a>`).join('');
  document.body.dataset.stage = gate ? '' : S.stage; main.dataset.hub = gate ? 4 : hubNo(); $('#badge').textContent = gate ? '' : G9() ? '國三版' : '高三版'; $('.tch').hidden = role !== 't' || gate; $('footer').hidden = gate;
  if (keep) scrollTo(0, y);
}
function go() {
  if (location.hash === '#teacher' && role === 't') { route = 'teacher'; render(); document.title = '老師專區｜下一站生涯輔導站'; scrollTo(0, 0); return }
  if (!role || !S.stage) { route = 'gate'; page = 1; render(); document.title = '下一站生涯輔導站'; scrollTo(0, 0); return }
  const h = location.hash.slice(1), w0 = h === 'main' ? route : h || 'home', want = ALIAS[w0] || w0;
  route = V[ANCHOR[want] || want] ? ANCHOR[want] || want : 'home'; if (route === 'teacher' || BLOCK[S.stage].includes(route)) route = 'home'; page = 1; render();
  const f = S.stage && feat(want); document.title = (f && want !== 'home' ? f[1] + '｜' : '') + '下一站生涯輔導站';
  if (ANCHOR[want]) $('#' + want)?.scrollIntoView(); else scrollTo(0, 0);
}
addEventListener('hashchange', go);

/* ---------- 事件 ---------- */
const MAPSET = {schools:['hs', {type:'t', group:'g', q:'q'}], univ:['ud', {level:'l', cluster:'g', q:'q'}]};
const ACT = {
  ics: () => { const c = S.cal || (S.stage === 'g9' ? '9' : '12'), z = s => s.replace(/-/g, ''), nxt = s => { const d = day(s); d.setDate(d.getDate() + 1); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}` }; dl('116升學時程.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//career-station//TW', ...C.cal.filter(e => calHit(e, c)).flatMap((e, i) => ['BEGIN:VEVENT', `UID:cs116-${c}-${i}@career-station`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${z(e[0])}`, `DTEND;VALUE=DATE:${nxt(e[1] || e[0])}`, `SUMMARY:${e[2].replace(/[,;]/g, '\\$&')}`, 'DESCRIPTION:請以當年簡章為準', 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'), 'text/calendar') },
  icscopy: () => { const c = S.cal || (S.stage === 'g9' ? '9' : '12'); copy(C.cal.filter(e => calHit(e, c)).map(e => `${span(e)} ${e[2]}`).join('\n')) },
  val2bal: () => { S.bl = {...S.bl, at:0, cri:[...S.val], sc:{}, feel:''}; save(); location.hash = 'balance' },
  blnext: () => { S.bl.at++; render(1) }, blback: () => { S.bl.at = Math.max(0, S.bl.at - 1); render(1) }, blclr: () => { S.bl = blank().bl; render() },
  clrmyth: () => { S.myth = {}; render(1) }, clrria: () => { S.ria = {}; S.riaAt = S.riaSee = 0; render() }, riasee: () => { S.riaSee = 1; save(); render(); scrollTo(0, 0) }, riaback: () => { S.riaAt = Math.max(0, Math.min(S.riaAt, 30) - 1); render(1) }, rianext: () => { S.riaAt++; render(1) },
  talk: () => { tk++; render(1) },
  ivnext: () => { const t = $('#iv-t').value, iv = ivSet(), a = t ? iv[t] : Object.values(iv).flat(), q = $('#ivq'); let n; do n = a[Math.floor(Math.random() * a.length)]; while (n === q.textContent && a.length > 1); q.textContent = n; ivReset() },
  ivgo: b => { if (ivTimer) return ivReset(); const end = Date.now() + 1000 * $('#iv-s').value; b.textContent = '停止'; ivTimer = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); if (!$('#ivt')) return clearInterval(ivTimer); $('#ivt').textContent = mmss(s); if (!s) { ivReset(); $('#ivt').textContent = '時間到'; } }, 250) },
  pfcopy: () => copy(pfText()), repcopy: () => copy(repText()), print: () => print(),
  bkcopy: () => copy(JSON.stringify(S)), bkdl: () => dl('下一站備份.json', JSON.stringify(S), 'application/json'),
  bkin: () => { try { const o = JSON.parse($('#bk').value), b = blank(); if (!o || typeof o !== 'object' || !Array.isArray(o.fav) || !['g9', 'g12'].includes(o.stage)) throw 0; for (const k in b) if (k in o && typeof o[k] === typeof b[k] && Array.isArray(o[k]) === Array.isArray(b[k])) b[k] = o[k]; if (!Array.isArray(b.bl?.opt) || !Array.isArray(b.bl?.cri) || !b.bl.sc) b.bl = blank().bl; ALL[o.stage] = b; useStage(o.stage); save(); setFont(); render(); toast('已還原') } catch { toast('這段文字不是有效的備份，現有資料沒有更動') } },
  wipe: b => { if (b.dataset.sure) { const g = S.stage; ALL = {}; useStage(g); try { localStorage.removeItem(OLD) } catch {} save(); setFont(); render(); toast('已清除') } else { b.dataset.sure = 1; b.textContent = '再按一次確定清除' } }
};
const tone = x => G9() ? x.replace(/這個科系/g, '這所學校或這一科') : x;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function ivReset() { clearInterval(ivTimer); ivTimer = 0; const b = $('[data-act=ivgo]'); if (b) b.textContent = '開始計時'; if ($('#ivt')) $('#ivt').textContent = mmss(+$('#iv-s').value) }
const setFont = () => { document.documentElement.dataset.font = S.font; $('#font span').textContent = {s:'小', m:'中', l:'大'}[S.font] || '中' };

document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.to) { const m = MAPSET[d.to]; if (m) { S.f[m[0]] = {}; if (d.set) { const i = d.set.indexOf('='); S.f[m[0]][m[1][d.set.slice(0, i)]] = d.set.slice(i + 1) } save(); if (location.hash === '#' + d.to) go() } return }
  if (b.tagName === 'A') return;
  if (d.line) { const o = b.getAttribute('aria-expanded') === 'true'; b.setAttribute('aria-expanded', !o); $('#d-' + d.line).hidden = o; return }
  let r = 0;   // 1 = 重畫整頁
  if (d.teacher) { setRole('t'); if (location.hash === '#teacher') go(); else location.hash = 'teacher'; return }
  if (d.go) { const [g, k] = d.go.split(':'); useStage(g); save(); setFont(); location.hash = k; return }
  if (d.stage) { setRole('s'); useStage(d.stage); save(); setFont(); if (location.hash === '#home') go(); else location.hash = 'home'; return }
  else if (d.cal) { S.cal = d.cal; r = 1 }
  else if (d.fav) { const i = S.fav.findIndex(f => f.id === d.fav), on = i < 0; on ? S.fav.push({id:d.fav, t:''}) : S.fav.splice(i, 1); b.setAttribute('aria-pressed', on); b.textContent = on ? '已收藏' : '收藏'; toast(on ? '已加入我的志願清單' : '已移除收藏') }
  else if (d.cmp) { const i = S.cmp.indexOf(d.cmp); if (i >= 0) S.cmp.splice(i, 1); else if (S.cmp.length >= 4) return toast('最多比較四個，請先移除一個'); else S.cmp.push(d.cmp); b.setAttribute('aria-pressed', i < 0); bar(); r = route === 'compare' }
  else if (d.more !== undefined) { page++; refresh() }
  else if (d.clr) { S.f[d.clr] = {}; page = 1; r = 1 }
  else if (d.tr) { const [k, v] = d.tr.split(':'); S.track[k] = v; r = 1 }
  else if (d.ria) { const [k, v] = d.ria.split(':'); S.ria[k] = +v; S.riaAt = Math.min(30, S.riaAt + 1); save(); render(1); $('.ans button, .quiz .pri')?.focus({preventScroll:true}); return }
  else if (d.val) { const i = S.val.indexOf(d.val); if (i >= 0) S.val.splice(i, 1); else if (S.val.length >= 5) return toast('已經選滿五個，先取消一個'); else S.val.push(d.val); r = 1 }
  else if (d.my) { const [i, v] = d.my.split(':'); S.myth[i] = +v; r = 1 }
  else if (d.bopt) { blAdd(d.bopt); r = 1 }
  else if (d.bdel) { S.bl.opt.splice(+d.bdel, 1); S.bl.sc = {}; S.bl.feel = ''; r = 1 }
  else if (d.bcri) { const c = S.bl.cri, i = c.indexOf(d.bcri); if (i >= 0) c.splice(i, 1); else if (c.length >= 5) return toast('最多五個，先取消一個'); else c.push(d.bcri); S.bl.sc = {}; S.bl.feel = ''; r = 1 }
  else if (d.brate) { const [k, v] = d.brate.split(':'), i = +k.split('-')[0]; S.bl.sc[k] = +v; S.bl.feel = ''; if (S.bl.opt.every((_, j) => S.bl.sc[i + '-' + j] !== undefined)) S.bl.at++; r = 1 }
  else if (d.feel) { S.bl.feel = d.feel; r = 1 }
  else if (d.pre) { S.cost = {...cost0(), ...pre()[d.pre]}; r = 1 }
  else if (d.mv) { const [i, s] = d.mv.split(':').map(Number); [S.fav[i], S.fav[i + s]] = [S.fav[i + s], S.fav[i]]; r = 1 }
  else if (d.rm) { S.fav.splice(+d.rm, 1); r = 1 }
  else if (d.tdx) { S.todo.splice(+d.tdx, 1); r = 1 } else if (d.tda) { S.todo.push({t:d.tda, d:0}); r = 1 }
  else if (d.ntx) { S.note.splice(+d.ntx, 1); r = 1 }
  else if (b.id === 'font') { S.font = {s:'m', m:'l', l:'s'}[S.font] || 'm'; setFont() }
  else if (d.act) ACT[d.act](b); else return;
  save(); if (r) render(1);
});
let deb;
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, v = t.value;
  if (d.f) { const [k, f] = d.f.split('.'); F(k)[f] = v; page = 1; clearTimeout(deb); deb = setTimeout(() => { save(); $('#res') && OUT['#res']() }, t.type === 'search' ? 180 : 0); return }
  if (d.pq) S.pq[S.stage + d.pq] = t.checked; else if (d.chk) S.chk[d.chk] = t.checked;
  else if (d.cap) S.cap[d.cap] = v; else if (d.co) S.cost[d.co] = Math.max(0, +v || 0); else if (d.pf) F('pf')[d.pf] = v; else if (d.pe) S.per[d.pe] = v;
  else if (d.fn) S.fav[d.fn].t = v; else if (d.td) { S.todo[d.td].d = t.checked ? 1 : 0; save(); return render(1) }
  else if (t.id === 'iv-s') return ivReset(); else return;
  save(); refresh();
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.form;
  if (e.target.id === 'gform') { gq = $('#gq').value.trim(); if (location.hash === '#search') go(); else location.hash = 'search' }
  if (f === 'bopt') { blAdd($('#bopt').value.trim()); save(); render(1); $('#bopt')?.focus({preventScroll:true}) }
  if (f === 'todo' && $('#td').value.trim()) { S.todo.push({t:$('#td').value.trim(), d:0}); save(); render(1); $('#td').focus() }
  if (f === 'note' && $('#nt').value.trim()) { S.note.unshift({d:new Date().toLocaleDateString('zh-TW'), m:$('[name=md]:checked').value, t:$('#nt').value.trim()}); save(); render(1) }
});
$('#chk').textContent = C.checked; setFont(); go();
}
