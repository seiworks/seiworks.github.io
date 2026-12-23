// 作品試用頁。資料只放在記憶體，不儲存也不送出。
(function () {
    const $ = function (id) { return document.getElementById(id); };
    const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
    const sum = function (list, fn) { return list.reduce(function (n, x) { return n + fn(x); }, 0); };
    const byId = function (list, id) { return list.find(function (x) { return x.id === Number(id); }); };
    const icon = function (name) { return '<span class="mdi mdi-' + name + '" aria-hidden="true"></span>'; };
    const act = function (name, id) { return ' type="button" data-act="' + name + '" data-id="' + (id == null ? '' : id) + '"'; };
    const map = function (list, fn) { return list.map(fn).join(''); };
    const day = function (n) { const d = new Date(); d.setDate(d.getDate() + n); return d; };
    const WEEK = '日一二三四五六';
    const md = function (n) { const d = day(n); return (d.getMonth() + 1) + '/' + d.getDate(); };
    const mdw = function (n) { return md(n) + '（' + WEEK[day(n).getDay()] + '）'; };
    const ymd = function (n) { const d = day(n); return d.getFullYear() + '/' + md(n) + '(' + WEEK[d.getDay()] + ')'; };
    const money = function (n) { return n.toLocaleString() + ' 元'; };
    // 欄位：值存進 s.f，重畫後不會消失
    const field = function (s, name, attr) { return '<input id="f-' + name + '" data-f="' + name + '" value="' + esc(s.f[name]) + '" autocomplete="off" ' + (attr || '') + '>'; };
    const choose = function (s, name, list, attr) {
        return '<select id="f-' + name + '" data-f="' + name + '" ' + (attr || '') + '>' + map(list, function (x) {
            const v = Array.isArray(x) ? x : [x, x];
            return '<option value="' + v[0] + '"' + (String(s.f[name]) === String(v[0]) ? ' selected' : '') + '>' + v[1] + '</option>';
        }) + '</select>';
    };
    const text = function (s, name) { return (s.f[name] || '').trim(); };

    /* ---------- 1 食品小店的訂單系統 ---------- */
    const TASTE = ['原味', '可可', '抹茶'];
    const FLOW = { '自取': ['成立', '揀好', '通知', '拿走'], '宅配': ['成立', '匯款', '揀好', '寄出'] };
    const NOW = { '匯款': ['等客人匯款', '已收到匯款'], '揀好': ['把這些包好', '揀好了'], '通知': ['打電話通知客人來拿', '已通知客人'], '拿走': ['等客人來拿', '客人拿走了'], '寄出': ['把包裹寄出去', '已寄出'] };
    const FILTER = [['全部', null], ['等匯款', ['匯款']], ['要揀貨', ['揀好']], ['要通知', ['通知']], ['要出貨', ['拿走', '寄出']]];
    const cells = function (n) {
        return '<div class="cells">' + map(TASTE, function (t, i) {
            return '<div class="cell cell--' + (n[i] ? i : 'no') + '"><span>' + t + '</span>' + (n[i] ? '<b>' + n[i] + '</b> 包' : '<b>—</b>') + '</div>';
        }) + '</div>';
    };
    const nowStep = function (o) { return FLOW[o.type][o.step]; };
    const packed = function (o) { return o.step > FLOW[o.type].indexOf('揀好'); };
    const progress = function (names, at) {
        return '<ol class="steps">' + map(names, function (t, i) {
            return '<li class="' + (i < at ? 'is-done' : i === at ? 'is-now" aria-current="step' : '') + '"><i>' + (i < at ? '✓' : i + 1) + '</i>' + t + '</li>';
        }) + '</ol>';
    };

    const order = {
        title: '食品小店的訂單系統',
        start: function () {
            const o = function (id, name, type, n, ship, step) { return { id: id, name: name, phone: '0900-000-00' + id, type: type, n: n, ship: ship, step: step }; };
            return { page: 'home', filter: 0, q: '', sort: 'near', f: {}, items: [0, 0, 0], stock: [48, 25, 20], list: [
                o(1, '徐小姐', '自取', [2, 1, 0], -1, 2), o(2, '周先生', '自取', [3, 0, 1], 0, 2), o(3, '黃小姐', '宅配', [4, 2, 2], 0, 3),
                o(4, '陳太太', '自取', [4, 1, 2], 1, 1), o(5, '張小姐', '宅配', [2, 2, 0], 1, 2), o(6, '李大明', '自取', [6, 0, 1], 1, 1), o(7, '吳太太', '宅配', [3, 3, 3], 3, 1)
            ] };
        },
        draw: function (s) {
            const open = s.list.filter(function (o) { return o.step < 4; });
            const late = open.filter(function (o) { return o.ship < 0; });
            const today = open.filter(function (o) { return o.ship === 0; });
            const tom = open.filter(function (o) { return o.ship === 1; });
            const nav = [['home', 'home-outline', '首頁'], ['list', 'clipboard-text-outline', '訂單管理'], ['stock', 'cookie-plus', '產能管理'], ['na', 'account-group-outline', '客戶管理'], ['na', 'package-variant-closed', '產品管理'], ['na', 'chart-line', '銷售分析'], ['na', 'cog-outline', '系統管理']];
            const side = '<div class="o__side"><div class="o__brand"><img src="images/favicon.svg" alt=""><div><small>小店訂單</small><b>' + (day(0).getMonth() + 1) + '月' + day(0).getDate() + '日 <i>星期' + WEEK[day(0).getDay()] + '</i></b></div></div><p class="o__hi">店長，您好</p><nav aria-label="系統選單">' +
                map(nav, function (v, i) {
                    const on = v[0] === s.page || (v[0] === 'list' && s.page === 'new');
                    return '<button' + (v[0] === 'na' ? act('na', v[2]) : act('page', v[0])) + ' class="' + (i > 3 ? 'is-more' : '') + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(v[1]) + v[2] + '</button>';
                }) + '</nav></div>';
            const h1 = function (t) { return '<h1 tabindex="-1" data-focus>' + t + '</h1>'; };
            const stock = '<section class="o__sec" id="stock"><h2>' + icon('package-variant-closed') + '現在的庫存</h2><div>' + cells(s.stock) + '</div></section>';
            let main;
            if (s.page === 'home') {
                const tile = function (cls, a, ic, name, count) { return '<button class="o__tile ' + cls + '"' + a + '>' + icon(ic) + '<span>' + name + '</span>' + (count || '') + '</button>'; };
                const n = function (v) { return '<small><b>' + v + '</b> 筆</small>'; };
                const wait = tom.filter(function (o) { return !packed(o); });
                main = h1('今天要做什麼？') + '<div class="o__tiles">' +
                    tile('', act('go', 'ship'), 'truck-delivery-outline', '今天要出貨', n(today.length)) +
                    tile(late.length ? 'is-danger' : '', act('go', 'ship'), late.length ? 'alert' : 'check-circle-outline', '逾期未出貨', n(late.length)) +
                    tile('', act('go', 'ship'), 'calendar-clock', '延後取貨', n(open.filter(function (o) { return o.later; }).length)) +
                    tile('', act('go', 'stock'), 'package-variant-closed', '看庫存', '<small>現貨 <b>' + sum(s.stock, Number) + '</b> 包</small>') +
                    tile('is-main', act('page', 'new'), 'cart-plus', '新增訂單') + tile('is-accent', act('page', 'stock'), 'cookie-plus', '新增產能') + '</div>' +
                    '<section class="o__pick"><div><div class="o__pick-head">' + icon('clipboard-check-outline') + '<div><p>今天下班前先揀好</p><h2>明天要出 ' + tom.length + ' 筆</h2><p>' + mdw(1) + '・已揀好 ' + (tom.length - wait.length) + '／' + tom.length + ' 筆</p></div></div>' +
                    cells(TASTE.map(function (t, i) { return sum(wait, function (o) { return o.n[i]; }); })) + '</div><ul>' + (map(tom, function (o) {
                        return '<li><p>' + esc(o.name) + '<small>' + o.type + '</small></p>' + cells(o.n) + (packed(o) ? '<span>✓ 已揀好</span>' : nowStep(o) === '匯款' ? '<span>等匯款</span>' : '<button class="o__btn"' + act('next', o.id) + '>揀好了</button>') + '</li>';
                    }) || '<li>明天沒有要出的訂單</li>') + '</ul></section>' +
                    '<section class="o__sec" id="ship"><h2>' + icon('truck-delivery-outline') + '要出貨的訂單</h2><div>' + (map(late.concat(today), function (o) {
                        return '<div class="o__ship"><p><b>' + esc(o.name) + '</b><small>' + o.type + '</small><br>' + (o.ship < 0 ? '<b style="color:#9c1c14">逾期 ' + mdw(o.ship) + '</b>' : mdw(o.ship)) + '</p>' + cells(o.n) + '<button class="o__btn is-line"' + act('ship', o.id) + '>✓ 標記已出貨</button></div>';
                    }) || '<p>都出完了，辛苦了！</p>') + '</div></section>' + stock;
            } else if (s.page === 'list') {
                const inFilter = function (o, i) { return !FILTER[i][1] || FILTER[i][1].indexOf(nowStep(o)) >= 0; };
                const q = s.q.trim();
                const list = open.filter(function (o) { return inFilter(o, s.filter) && (!q || (o.name + o.phone).indexOf(q) >= 0); }).sort(function (a, b) { return s.sort === 'near' ? a.ship - b.ship : b.ship - a.ship; });
                main = h1('訂單管理') + '<div class="o__acts"><button class="o__btn"' + act('page', 'new') + '>＋ 新增訂單</button><button class="o__btn is-line"' + act('na', '設定不出貨日') + '>' + icon('calendar-remove') + ' 設定不出貨日</button></div>' +
                    '<div class="o__filters">' + map(FILTER, function (f, i) { return '<button' + act('filter', i) + ' aria-pressed="' + (s.filter === i) + '">' + f[0] + '<br><b>' + open.filter(function (o) { return inFilter(o, i); }).length + '</b> <small>筆</small></button>'; }) + '</div>' +
                    '<div class="o__find"><input id="q" data-s="q" type="search" placeholder="找客人姓名、電話" aria-label="找客人姓名、電話" value="' + esc(s.q) + '"><select id="sort" data-s="sort" aria-label="清單排序"><option value="near">出貨日期：近到遠</option><option value="far"' + (s.sort === 'far' ? ' selected' : '') + '>出貨日期：遠到近</option></select></div><p>共 ' + list.length + ' 筆訂單</p>' +
                    '<section class="o__sec" style="margin-top:16px"><h2>' + icon('clipboard-list') + '訂單清單</h2><div><div class="o__cols"><span>客戶與出貨</span><span>商品與金額</span><span>現在要做</span><span>操作</span></div>' + (map(list, function (o) {
                        const fee = o.type === '宅配' ? 150 : 0;
                        return '<article class="o__row"><div><h3>' + esc(o.name) + '</h3><span class="o__tag">' + o.type + '</span><dl><dt>預計出貨</dt><dd>' + ymd(o.ship) + '</dd></dl></div><div>' + cells(o.n) + '<p class="o__sum"><b>總計 ' + money(sum(o.n, Number) * 100 + fee) + '</b><small>含運費 ' + money(fee) + '</small></p></div>' +
                            '<div>' + progress(FLOW[o.type], o.step) + '<p class="o__now">現在：' + NOW[nowStep(o)][0] + '</p><button class="o__btn"' + act('next', o.id) + '>' + NOW[nowStep(o)][1] + '</button></div><div><button class="o__link"' + act('later', o.id) + '>延後取貨</button></div></article>';
                    }) || '<p>這裡沒有訂單。</p>') + '</div></section>';
            } else if (s.page === 'stock') {
                main = h1('產能管理') + '<p style="margin-bottom:20px">做好幾包，就加進庫存。</p><section class="o__sec o__form"><h2>' + icon('cookie-plus') + '新增產能</h2><div class="o__items">' + map(TASTE, function (t, i) {
                    return '<div><b>' + t + '</b><span>現貨 ' + s.stock[i] + ' 包</span><button class="o__btn"' + act('make', i) + '>＋ 10 包</button></div>';
                }) + '</div></section>' + stock;
            } else {
                const ok = text(s, 'name');
                const type = s.f.type || '自取';
                const fee = Number(s.f.fee || 0);
                const n = sum(s.items, Number);
                main = h1('新增訂單') + '<button class="o__link"' + act('page', 'list') + '>‹ 回訂單清單</button><div style="max-width:560px;margin:12px 0 24px">' + progress(['客戶', '訂單', '確認', '完成'], !s.f.saved ? 0 : n ? 2 : 1) + '</div>' +
                    '<section class="o__sec o__form"><h2>' + icon('account-details') + '客戶資料</h2><div><div class="grid3"><label>客戶姓名(必填)' + field(s, 'name', 'maxlength="20"') + '</label><label>FB帳號' + field(s, 'fb') + '</label><label>Line帳號' + field(s, 'line') + '</label></div>' + (s.f.saved ? '<b>✓ 已登錄客戶</b>' : '<button class="o__btn"' + act('customer') + '>登錄客戶</button>') + '</div></section>' +
                    (s.f.saved && ok ? '<section class="o__sec o__form"><h2>' + icon('cart-plus') + '訂單內容</h2><div><div class="grid3"><label>來源(必填)' + choose(s, 'from', ['FB', 'Line', '電話']) + '</label><label>取貨方式(必填)' + choose(s, 'type', ['自取', '宅配'], 'data-draw') + '</label><label>出貨日' + choose(s, 'ship', [1, 2, 3].map(function (d) { return [d, mdw(d)]; })) + '</label></div>' +
                    '<div class="o__radio" role="radiogroup" aria-label="運費">運費 ' + map([0, 60, 150], function (v) { return '<label><input type="radio" name="fee" id="fee' + v + '" data-f="fee" data-draw value="' + v + '"' + (fee === v ? ' checked' : '') + '>' + v + '元</label>'; }) + '</div>' +
                    '<b>選擇商品</b><div class="o__prods">' + map(TASTE, function (t, i) { return '<button' + act('plus', i) + '>' + t + '<small>100元</small></button>'; }) + '</div><div class="o__items">' + (map(TASTE, function (t, i) {
                        return s.items[i] ? '<div><b>' + t + '</b><span class="o__qty"><button' + act('minus', i) + ' aria-label="' + t + '少一包">−</button><b>' + s.items[i] + '</b><button' + act('more', i) + ' aria-label="' + t + '多一包">＋</button></span><b>' + s.items[i] * 100 + '</b><button class="o__link is-red"' + act('zero', i) + '>移除</button></div>' : '';
                    }) || '<p>尚未選擇商品</p>') + '</div><p class="o__total">運費：' + money(fee) + '<b>總計：' + money(n * 100 + fee) + '</b></p><button class="o__btn"' + act('save') + (n ? '' : ' disabled') + '>登錄訂單</button></div></section>' : '');
            }
            return '<div class="o">' + side + '<div class="o__main">' + main + '</div></div>';
        },
        act: function (s, name, id) {
            if (name === 'page') { s.page = id; if (id === 'new') { s.f = { type: '自取', from: 'FB', ship: 1, fee: 0 }; s.items = [0, 0, 0]; } return ''; }
            if (name === 'filter') { s.filter = Number(id); return ''; }
            if (name === 'make') { s.stock[id] += 10; return TASTE[id] + '多了 10 包'; }
            if (name === 'customer') { if (!text(s, 'name')) return '請先填客戶姓名'; s.f.saved = true; return '已登錄客戶，接著選商品'; }
            if (name === 'plus' || name === 'more') { s.items[id] = Math.min(99, s.items[id] + 1); return ''; }
            if (name === 'minus') { s.items[id] -= 1; return ''; }
            if (name === 'zero') { s.items[id] = 0; return ''; }
            if (name === 'save') {
                if (!text(s, 'name')) return '請先填客戶姓名';
                s.list.push({ id: Date.now(), name: text(s, 'name'), phone: '', type: s.f.type, n: s.items, ship: Number(s.f.ship), step: 1 });
                s.page = 'list'; s.filter = 0; s.q = '';
                return '已登錄' + text(s, 'name') + '的訂單';
            }
            const o = byId(s.list, id);
            if (name === 'later') { o.ship = Math.max(o.ship, 0) + 3; o.later = true; return o.name + '改到 ' + mdw(o.ship); }
            const was = packed(o);
            o.step = name === 'ship' ? 4 : o.step + 1;
            if (!was && packed(o)) s.stock = s.stock.map(function (v, i) { return Math.max(0, v - o.n[i]); });
            return o.name + '：' + (o.step === 4 ? '完成出貨' : '「' + FLOW[o.type][o.step - 1] + '」完成');
        }
    };

    /* ---------- 2 裝修問題記錄工具 ---------- */
    const ROOM = [['玄關', 'door-open'], ['客廳', 'sofa-outline'], ['廚房', 'countertop-outline'], ['主臥', 'bed-outline'], ['主衛浴', 'bathtub-outline'], ['陽台', 'balcony']];
    const KIND = ['地板與磁磚', '木作與系統櫃', '水電', '門窗'];
    const STATE = ['待處理', '處理中', '待確認', '已完成'];
    const PIC = {
        tv: '<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="電視牆插座示意圖"><path fill="#e9e1d5" d="M0 0h300v200H0z"/><path fill="#5f5a52" d="M50 34h190v82H50z"/><path fill="#cfc1ab" d="M0 168h300v32H0z"/><circle cx="96" cy="136" r="26" fill="none" stroke="#c67f4e" stroke-width="3"/><path fill="#fff" stroke="#8a857c" d="M84 122h24v28H84z"/></svg>',
        door: '<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="櫃門縫隙示意圖"><path fill="#efe8e1" d="M0 0h300v200H0z"/><path fill="#d8ccbe" d="M34 22h110v160H34zM152 26l112-2v158H156z"/><ellipse cx="149" cy="92" rx="20" ry="78" fill="none" stroke="#c67f4e" stroke-width="3"/></svg>',
        tile: '<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="地板磁磚示意圖"><path fill="#e3dfd6" d="M0 0h300v200H0z"/><path stroke="#b9b2a4" stroke-width="4" d="M0 66h300M0 133h300M75 0v200M150 0v200M225 0v200"/><path stroke="#5f5a52" stroke-width="3" fill="none" d="m162 72 22 22-12 14 26 22"/><circle cx="184" cy="100" r="42" fill="none" stroke="#c67f4e" stroke-width="3"/></svg>'
    };
    const pic = function (p) { return PIC[p] || '<img src="' + esc(p) + '" alt="你加的照片">'; };
    const issue = {
        title: '裝修問題記錄工具',
        start: function () {
            const x = function (id, name, room, kind, step, note, pics, log) { return { id: id, name: name, room: room, kind: kind, step: step, note: note, pics: pics, log: log || [], day: id - 7 }; };
            return { done: false, side: false, q: '', sort: 'new', room: -1, kind: -1, f: {}, list: [
                x(6, '客廳電視牆插座位置偏移', 1, 2, 0, '比圖面往左約 5 公分，掛電視後會露出來，請水電師傅到場確認。', ['tv']),
                x(5, '主臥衣櫃門片高低不平', 3, 1, 1, '木作師傅週五來調整。', [], [[-2, '已約木作師傅週五到場。', 0]]),
                x(4, '廚房上櫃門片縫隙不一', 2, 1, 2, '左右兩片門片中間的縫隙上寬下窄，看起來歪歪的。', ['door'], [[-5, '已傳照片給系統櫃廠商，約週四到場。', 0], [-3, '廠商已重新調整鉸鍊，等我們看過再確認。', 1]]),
                x(3, '玄關地磚有一片裂痕', 0, 0, 0, '靠近鞋櫃的那一片，踩下去會響。', ['tile']),
                x(2, '主衛浴地排排水偏慢', 4, 2, 3, '清過濾網後正常。', [], [[-6, '清理濾網後排水正常。', 2]]),
                x(1, '陽台紗窗卡住', 5, 3, 3, '換過滑輪。', [], [[-7, '更換滑輪後好了。', 2]])
            ] };
        },
        draw: function (s) {
            const q = s.q.trim().replace(/^#/, '');
            const list = s.list.filter(function (x) {
                return (s.done || x.step < 3) && (s.room < 0 || x.room === s.room) && (s.kind < 0 || x.kind === s.kind) && (!q || (x.id + x.name + x.note).indexOf(q) >= 0);
            }).sort(function (a, b) { return s.sort === 'new' ? b.day - a.day || b.id - a.id : a.id - b.id; });
            const hidden = s.done ? 0 : s.list.filter(function (x) { return x.step === 3; }).length;
            const showDone = '<button class="i__btn"' + act('done') + ' aria-pressed="' + s.done + '">' + icon(s.done ? 'eye-off-outline' : 'eye-outline') + (s.done ? '隱藏已完成' : '顯示已完成') + '</button>';
            const add = '<button class="i__btn is-main"' + act('new') + '>' + icon('plus-circle-outline') + '新增</button>';
            const chosen = [s.room >= 0 ? ROOM[s.room][0] : '', s.kind >= 0 ? KIND[s.kind] : ''].filter(Boolean).join('、');
            let dlg = '';
            const head = function (t) { return '<header><h2 id="dlgT">' + t + '</h2><button class="i__btn"' + act('close') + ' aria-label="關閉">✕</button></header>'; };
            if (s.dlg === 'form') {
                dlg = '<dialog class="i__dlg" aria-labelledby="dlgT">' + head(s.f.id ? '編輯問題' : '新增問題') + '<form><div class="i__dlg-in"><label><span>問題標題 <small>必填</small></span>' + field(s, 'name', 'maxlength="40" required') + '</label><div class="i__two"><label><span>空間 <small>必填</small></span>' + choose(s, 'room', ROOM.map(function (r, i) { return [i, r[0]]; })) + '</label><label>分類' + choose(s, 'kind', KIND.map(function (k, i) { return [i, k]; })) + '</label></div>' +
                    '<label>上傳圖片<input type="file" id="photo" accept="image/*"></label><label>問題描述<textarea id="f-note" data-f="note" rows="3" maxlength="200">' + esc(s.f.note) + '</textarea></label></div><footer><button class="i__btn"' + act('close') + '>✕ 取消</button><button class="i__btn is-main">' + icon('content-save-outline') + '儲存紀錄</button></footer></form></dialog>';
            } else if (s.dlg) {
                const x = byId(s.list, s.dlg);
                dlg = '<dialog class="i__dlg" aria-labelledby="dlgT">' + head('問題詳細內容') + '<div class="i__dlg-in"><div class="i__title" style="margin:0"><div><p>問題 #' + x.id + '</p><h2>' + esc(x.name) + '</h2></div><button class="i__btn"' + act('edit', x.id) + '>' + icon('pencil-outline') + '編輯問題</button></div><p><span class="i__tag dot s' + x.step + '">' + STATE[x.step] + '</span>　' + ROOM[x.room][0] + '　' + KIND[x.kind] + '</p><div><h3>問題描述</h3><p>' + (esc(x.note) || '沒有填寫') + '</p></div>' +
                    '<div><h3 style="margin-bottom:10px">對應現況</h3><ul class="i__log">' + (map(x.log, function (l) { return '<li><b>' + md(l[0]) + '</b><div>' + esc(l[1]) + '<small>' + STATE[l[2]] + ' → ' + STATE[l[2] + 1] + '</small></div></li>'; }) || '<li><span>—</span>還沒有紀錄</li>') + '</ul></div>' +
                    (x.step < 3 ? '<label>這次做了什麼' + field(s, 'log', 'maxlength="60" placeholder="例如：師傅已到場調整"') + '</label><div><button class="i__btn is-main"' + act('step', x.id) + '>' + icon('check-circle-outline') + '改成「' + STATE[x.step + 1] + '」</button></div>' : '') +
                    (x.pics.length ? '<div class="i__pics">' + map(x.pics, pic) + '</div>' : '') + '</div></dialog>';
            }
            return '<div class="i has-bottom"><div class="i__head"><div><span class="i__logo">' + icon('home-edit') + '修繕筆記</span><div class="i__set"><button class="i__btn"' + act('na', '使用說明') + ' aria-label="使用說明">' + icon('book-open-variant') + '使用說明</button><button class="i__btn"' + act('na', '個人設定') + ' aria-label="個人設定">' + icon('account-outline') + '個人設定</button></div></div></div><div class="i__body">' +
                '<p class="i__local">' + icon('cellphone') + '單機使用・僅存此瀏覽器</p><p class="i__house">我的新家</p><div class="i__tabs"><button' + act('na0') + ' aria-current="page">問題集</button><button' + act('na', '選購清單') + '>選購清單</button></div>' +
                '<div class="i__title"><div><h1>問題集</h1><p>裝修問題與處理進度　已記錄 ' + s.list.length + ' 筆</p></div><div class="i__set">' + showDone + add + '</div></div><div class="i__cols"><aside class="i__side' + (s.side ? ' is-open' : '') + '"><h2>篩選條件</h2><p>' + (chosen || '未選擇') + '</p><h3>空間</h3><div class="i__chips">' +
                map(ROOM, function (r, i) { return '<button' + act('room', i) + ' aria-pressed="' + (s.room === i) + '">' + icon(r[1]) + r[0] + '</button>'; }) + '</div><h3>分類</h3><div class="i__chips">' + map(KIND, function (k, i) { return '<button' + act('kind', i) + ' aria-pressed="' + (s.kind === i) + '">' + icon('tag-outline') + k + '</button>'; }) + '</div><button class="i__btn"' + act('clear') + '>' + icon('filter-remove-outline') + '清除篩選</button></aside>' +
                '<div class="i__list"><ul class="i__flow">' + map(STATE, function (t, i) { return '<li class="s' + i + '"><span class="dot">' + t + '</span><b>' + s.list.filter(function (x) { return x.step === i; }).length + '</b></li>'; }) + '</ul><div class="i__find"><label class="i__search">' + icon('magnify') + '<input id="q" data-s="q" type="search" placeholder="輸入關鍵字或題號" aria-label="搜尋問題" value="' + esc(s.q) + '"></label><button class="i__btn i__filter-btn"' + act('side') + ' aria-expanded="' + s.side + '">' + icon('filter-variant') + '篩選</button></div>' +
                '<div><div class="i__meta"><div><h2>' + (s.done ? '所有問題' : '未完成問題') + '　' + list.length + ' 筆</h2>' + (hidden ? '<p>已隱藏 ' + hidden + ' 筆已完成紀錄</p>' : '') + '</div><select id="sort" data-s="sort" aria-label="排序"><option value="new">最近更新</option><option value="id"' + (s.sort === 'id' ? ' selected' : '') + '>題號</option></select></div><div class="i__cards">' + (map(list, function (x) {
                    return '<article class="i__card"><header>#' + x.id + '<div><button' + act('open', x.id) + ' aria-label="看 #' + x.id + ' 的處理紀錄">' + icon('history') + '</button><button' + act('edit', x.id) + ' aria-label="編輯 #' + x.id + '">' + icon('pencil-outline') + '</button></div></header><p><span class="i__tag">' + icon(ROOM[x.room][1]) + ROOM[x.room][0] + '</span> <span class="i__tag dot s' + x.step + '">' + STATE[x.step] + '</span></p><h3>' + esc(x.name) + '</h3><p>' + esc(x.note) + '</p>' +
                        (x.pics.length ? '<div class="i__pics">' + map(x.pics, pic) + '</div>' : '') + '<footer>' + md(Math.min(0, x.day)) + ' 更新<span class="i__set"><button class="i__btn is-pill"' + act('open', x.id) + '>看詳細</button>' + (x.step < 3 ? '<button class="i__btn is-done"' + act('finish', x.id) + '>' + icon('check-circle-outline') + '完成</button>' : '') + '</span></footer></article>';
                }) || '<p>沒有符合的問題。</p>') + '</div></div></div></div></div><div class="i__bottom">' + showDone + add + '</div>' + dlg + '</div>';
        },
        act: function (s, name, id) {
            const x = byId(s.list, id);
            const n = Number(id);
            if (name === 'done' || name === 'side') { s[name] = !s[name]; return ''; }
            if (name === 'room' || name === 'kind') { s[name] = s[name] === n ? -1 : n; return ''; }
            if (name === 'clear') { s.room = s.kind = -1; s.q = ''; return ''; }
            if (name === 'new') { s.dlg = 'form'; s.f = { room: 1, kind: 0 }; return ''; }
            if (name === 'edit') { s.dlg = 'form'; s.f = { id: x.id, name: x.name, room: x.room, kind: x.kind, note: x.note }; return ''; }
            if (name === 'open') { s.dlg = x.id; s.f = {}; return ''; }
            if (name === 'close') { s.dlg = null; return ''; }
            if (name === 'step') { x.log.push([0, text(s, 'log') || '狀態更新', x.step]); x.step += 1; x.day = 0; s.f = {}; return '#' + x.id + ' 改成' + STATE[x.step]; }
            if (name === 'finish') { x.log.push([0, '標記完成。', 2]); x.step = 3; x.day = 0; return '#' + x.id + ' 已完成'; }
            return '';
        },
        submit: function (s) {
            const file = $('photo').files[0];
            let x = byId(s.list, s.f.id);
            if (!x) { x = { id: Math.max.apply(null, s.list.map(function (y) { return y.id; })) + 1, step: 0, pics: [], log: [] }; s.list.push(x); }
            x.name = text(s, 'name'); x.note = text(s, 'note'); x.room = Number(s.f.room); x.kind = Number(s.f.kind); x.day = 0;
            if (file && file.type.indexOf('image/') === 0) x.pics.push(URL.createObjectURL(file));
            s.dlg = null;
            return '已儲存 #' + x.id;
        }
    };

    /* ---------- 3 居家用品選物網站 ---------- */
    const GOODS = [
        { id: 1, name: '加粗握柄餐具組', kind: '用餐', img: 'goods-bowl.webp', tags: ['加粗握柄', '易握持'], price: 1280, size: '握柄直徑 3 公分', stuff: '矽膠、不鏽鋼' },
        { id: 2, name: '穿襪輔助器', kind: '穿衣', img: 'goods-sock.svg', tags: ['免彎腰', '單手操作'], price: 680, size: '長 24 公分，一般襪子適用', stuff: '塑膠、棉繩' },
        { id: 3, name: '防滑浴墊', kind: '浴室', img: 'goods-bath.webp', tags: ['防滑', '快乾'], price: 1380, size: '40 × 70 公分', stuff: '天然橡膠' },
        { id: 4, name: '居家起身扶手', kind: '起居', img: 'goods-rail.webp', tags: ['穩定支撐', '免鑽牆'], price: 2680, size: '高 68 到 78 公分可調', stuff: '鋼管、止滑墊' },
        { id: 5, name: '柔軟觸感球', kind: '起居', img: 'goods-ball.svg', tags: ['好抓握', '親子共玩'], price: 560, size: '直徑 9 公分', stuff: '軟膠' },
        { id: 6, name: '手作練習組', kind: '起居', img: 'goods-wood.webp', tags: ['練習手指', '親子共玩'], price: 980, size: '一盒 12 件', stuff: '紙卡、水性色筆' }
    ];
    const HOW = [['說出需求', '貼品名、照片連結，或描述家裡的狀況。'], ['整理選項', '找出同款和替代品，把差異說清楚。'], ['確認代購', '你確認後才購買，直接送到家。']];
    const care = {
        title: '居家用品選物網站',
        start: function () { return { page: 'home', q: '', kind: '', cart: {}, fav: [], menu: false, f: {} }; },
        draw: function (s) {
            const n = sum(Object.keys(s.cart), function (k) { return s.cart[k]; });
            const steps = '<ol class="c__steps">' + map(HOW, function (h, i) { return '<li><small>步驟 ' + (i + 1) + '</small><h3>' + h[0] + '</h3><p>' + h[1] + '</p></li>'; }) + '</ol>';
            const card = function (p) {
                return '<article class="c__good"><button' + act('item', p.id) + '><img src="images/works/' + p.img + '" alt=""><span><small>' + p.kind + '</small><b>' + p.name + '</b>' + map(p.tags, function (t) { return '<i>' + t + '</i>'; }) + '<em>$' + p.price.toLocaleString() + '</em></span></button><button class="c__heart"' + act('fav', p.id) + ' aria-pressed="' + (s.fav.indexOf(p.id) >= 0) + '" aria-label="收藏' + p.name + '">' + icon(s.fav.indexOf(p.id) >= 0 ? 'heart' : 'heart-outline') + '</button></article>';
            };
            const title = function (k, t, d) { return '<div class="c__title"><p class="c__kick">' + k + '</p><h1 tabindex="-1" data-focus>' + t + '</h1><p>' + d + '</p></div>'; };
            let main;
            if (s.page === 'home') {
                main = '<section class="c__hero"><div><p class="c__kick">居家用品選物</p><h1 tabindex="-1" data-focus>照顧家人，<br>用品<span>幫你找。</span></h1><p>專業人員建議的用品，不知道去哪裡買？留下需求，我們幫忙找，把尺寸和材質說清楚，再代為購買。</p><div class="c__acts"><button class="c__btn"' + act('page', 'ask') + '>提出代購需求 ↗</button><button class="c__btn is-line"' + act('page', 'shop') + '>瀏覽用品</button></div></div>' +
                    '<div class="c__pic"><img src="images/works/goods-bath.webp" alt="明亮的浴室"><div><small>選物筆記</small><b>浴室用品怎麼挑？</b><span>先量尺寸，再看材質。</span></div></div></section>' + steps + '<div class="c__head"><h2>本週選品</h2><button' + act('page', 'shop') + '>瀏覽全部 ↗</button></div><div class="c__goods">' + map(GOODS.slice(0, 3), card) + '</div>';
            } else if (s.page === 'shop') {
                const q = s.q.trim();
                const list = GOODS.filter(function (p) { return (!s.kind || p.kind === s.kind) && (!q || (p.name + p.kind + p.tags.join()).indexOf(q) >= 0); });
                main = title('所有選品', '一件一件挑過的選品', '每件都說清楚尺寸、材質與適用情況；找不到想要的，可以提出代購需求。') + '<div class="c__find"><input id="q" data-s="q" type="search" placeholder="搜尋品名、特色或品項…" aria-label="搜尋用品" value="' + esc(s.q) + '"><select id="kind" data-s="kind" aria-label="品項分類"><option value="">所有品項</option>' + map(['用餐', '穿衣', '浴室', '起居'], function (k) { return '<option' + (s.kind === k ? ' selected' : '') + '>' + k + '</option>'; }) + '</select></div>' +
                    '<p class="c__count"><b>' + (s.kind || '全部商品') + '</b><span>' + list.length + ' 件選品</span></p><div class="c__goods" style="padding-bottom:32px">' + map(list, card) + '</div><div class="c__more"><p>找不到想要的？告訴我們，幫你找。</p><button class="c__btn"' + act('page', 'ask') + '>提出代購需求</button></div>';
            } else if (s.page === 'ask') {
                main = title('代購需求', '想找什麼，告訴我們', '貼上品名、照片連結，或描述家裡的狀況。') + '<div class="c__req">' + (s.sent ? '<div class="c__card" role="status"><h2>收到你的需求了</h2><p style="margin-bottom:20px">示範：「' + esc(s.sent) + '」已記下，不會真的送出。</p><button class="c__btn"' + act('page', 'shop') + '>先逛逛選品</button></div>' :
                    '<form class="c__card"><h2>你的需求</h2><div class="c__fields"><label>稱呼' + field(s, 'who', 'maxlength="40" required') + '</label><label>手機或 Email' + field(s, 'contact', 'maxlength="60" placeholder="試用不用填真的"') + '</label><label class="is-wide">替誰找' + choose(s, 'for', ['家裡長輩', '孩子', '自己']) + '</label><label class="is-wide">想找的東西<textarea id="f-name" data-f="name" rows="3" maxlength="200" required placeholder="例如：好握的湯匙，或一張照片">' + esc(s.f.name) + '</textarea></label></div><button class="c__btn">送出代購需求</button></form>') + steps + '</div>';
            } else if (s.page === 'cart') {
                const list = GOODS.filter(function (p) { return s.cart[p.id]; });
                main = title('購物車', '你選的用品', n ? '共 ' + n + ' 件' : '還沒有選用品。') + '<div class="c__card" style="margin-bottom:80px">' + map(list, function (p) { return '<div class="c__line"><img src="images/works/' + p.img + '" alt=""><div><b>' + p.name + '</b><br>$' + p.price.toLocaleString() + ' × ' + s.cart[p.id] + '</div><button class="c__back"' + act('drop', p.id) + ' aria-label="拿掉' + p.name + '">拿掉</button></div>'; }) +
                    '<p style="margin:20px 0;font-size:20px"><b>合計 $' + sum(list, function (p) { return p.price * s.cart[p.id]; }).toLocaleString() + '</b></p><button class="c__btn"' + act('page', 'shop') + '>繼續逛</button></div>';
            } else {
                const p = byId(GOODS, s.page);
                main = '<div class="c__item"><img src="images/works/' + p.img + '" alt="' + p.name + '"><div><button class="c__back"' + act('page', 'shop') + '>← 所有選品</button><p class="c__kick" style="margin-top:16px">' + p.kind + '</p><h1 tabindex="-1" data-focus>' + p.name + '</h1><p>說清楚尺寸、材質與適用情況，買之前就知道適不適合。</p><dl><dt>尺寸</dt><dd>' + p.size + '</dd><dt>材質</dt><dd>' + p.stuff + '</dd><dt>特色</dt><dd>' + p.tags.join('、') + '</dd></dl><p style="margin-bottom:18px;font-size:24px"><b>$' + p.price.toLocaleString() + '</b></p><button class="c__btn"' + act('buy', p.id) + '>加入購物車</button></div></div>';
            }
            const link = function (id, t) { return '<button' + act('page', id) + (s.page === id ? ' aria-current="page"' : '') + '>' + t + '</button>'; };
            return '<div class="c"><div class="c__nav"><button class="c__logo"' + act('page', 'home') + '>' + icon('shopping') + '<span><b>日常選物</b><small>示範網站</small></span></button><nav class="c__menu' + (s.menu ? ' is-open' : '') + '" aria-label="網站選單">' + link('home', '首頁') + link('shop', '所有選品') + link('ask', '代購需求') + '</nav><div><button class="c__icon"' + act('page', 'shop') + ' aria-label="搜尋用品">' + icon('magnify') + '</button><button class="c__icon"' + act('page', 'cart') + ' aria-label="購物車，' + n + ' 件">' + icon('shopping-outline') + (n ? '<b>' + n + '</b>' : '') + '</button><button class="c__icon c__burger"' + act('menu') + ' aria-label="選單" aria-expanded="' + s.menu + '">' + icon('menu') + '</button></div></div><div class="c__wrap">' + main + '</div></div>';
        },
        act: function (s, name, id) {
            if (name === 'menu') { s.menu = !s.menu; return ''; }
            if (name === 'page' || name === 'item') { s.page = id; s.menu = false; if (id === 'ask') { s.sent = ''; s.f = { for: '家裡長輩' }; } return ''; }
            const p = byId(GOODS, id);
            if (name === 'fav') { const i = s.fav.indexOf(p.id); if (i < 0) s.fav.push(p.id); else s.fav.splice(i, 1); return (i < 0 ? '已收藏' : '已取消收藏') + p.name; }
            if (name === 'buy') { s.cart[id] = (s.cart[id] || 0) + 1; return p.name + '已加入購物車'; }
            delete s.cart[id];
            return p.name + '已拿掉';
        },
        submit: function (s) { s.sent = text(s, 'name'); return '示範：已記下，不會真的送出'; }
    };

    /* ---------- 4 文件產生工具 ---------- */
    // 每份文件：欄位分組 [圖示, 標題, [[欄位, 名稱, 範例, 行數]]]，write 依欄位組出全文
    const cash = function (v) { return 'NT$ ' + v.toLocaleString(); };
    const PAPERS = [
        { id: 'quote', name: '報價單', about: '列出項目和金額，合計自動算好。', groups: [
            ['account-box-outline', '雙方資訊', [['client', '客戶名稱', '例如：示範商行'], ['maker', '報價人', '例如：王小明']]],
            ['format-list-bulleted', '報價項目', [['i1', '項目一', '例如：現場丈量'], ['p1', '金額', '0', 'n'], ['i2', '項目二', '例如：設計圖'], ['p2', '金額', '0', 'n'], ['i3', '項目三（選填）', '例如：修改兩次'], ['p3', '金額', '0', 'n']]],
            ['timer-sand', '期限與付款', [['until', '報價有效期限', '例如：報價日起 30 天內有效。', 2], ['pay', '付款方式', '例如：開工前付一半，完成後付清。', 2]]]
        ], write: function (v, blank) {
            const rows = [1, 2, 3].filter(function (i) { return v('i' + i) || v('p' + i); });
            const price = function (i) { return Math.max(0, Math.round(Number(v('p' + i)) || 0)); };
            return '客戶：' + (v('client') || blank('客戶名稱')) + '\n報價人：' + (v('maker') || blank('報價人')) + '\n報價日期：' + ymd(0) + '\n\n一、報價項目\n' +
                (rows.map(function (i, n) { return '（' + '一二三'[n] + '）' + (v('i' + i) || blank('項目名稱')) + '　' + cash(price(i)); }).join('\n') || blank('報價項目')) +
                '\n合計：' + cash(sum(rows, price)) + '\n\n二、有效期限\n' + (v('until') || '自報價日起 30 天內有效。') + '\n\n三、付款方式\n' + (v('pay') || '付款方式由雙方另行約定。') + '\n\n客戶簽名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿';
        } },
        { id: 'entrust', name: '委託書', about: '寫清楚請誰辦、辦什麼、到什麼時候。', groups: [
            ['account-box-outline', '雙方資訊', [['from', '委託人姓名', '例如：陳小姐'], ['to', '受託人姓名', '例如：林先生']]],
            ['script-text-outline', '委託內容', [['what', '委託事項', '例如：代為領取包裹並簽收。', 3], ['limit', '不包含的事項（選填）', '例如：不包含代為付款。', 2]]],
            ['timer-sand', '期間與其他約定', [['time', '委託期間', '例如：簽署日起 7 天。', 2], ['other', '其他說明（選填）', '例如：辦理前先電話確認。', 2]]]
        ], write: function (v, blank) {
            return '委託人：' + (v('from') || blank('委託人姓名')) + '\n受託人：' + (v('to') || blank('受託人姓名')) + '\n\n一、委託事項\n委託人因故無法親自辦理，特委託受託人代為處理下列事項：\n' + (v('what') || blank('委託事項')) +
                '\n\n二、不包含的事項\n' + (v('limit') || '未列在上方的事項，受託人應先取得委託人同意。') + '\n\n三、委託期間\n' + (v('time') || '自簽署日起，至委託事項辦理完成為止。') + (v('other') ? '\n\n四、其他說明\n' + v('other') : '') + '\n\n委託人簽名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿\n受託人簽名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿';
        } },
        { id: 'accept', name: '驗收單', about: '記下完成了什麼、還有哪些要補。', groups: [
            ['account-box-outline', '案件資訊', [['job', '案件名稱', '例如：門市招牌更新'], ['who', '驗收人', '例如：陳小姐']]],
            ['clipboard-check-outline', '驗收結果', [['done', '已完成的項目', '例如：招牌安裝、燈光測試。', 3], ['todo', '需要補的地方（選填）', '例如：右下角補漆。', 2], ['fix', '補好的期限（選填）', '例如：下週五以前。']]]
        ], write: function (v, blank) {
            return '案件名稱：' + (v('job') || blank('案件名稱')) + '\n驗收人：' + (v('who') || blank('驗收人')) + '\n驗收日期：' + ymd(0) + '\n\n一、已完成的項目\n' + (v('done') || blank('已完成的項目')) + '\n\n二、需要補的地方\n' + (v('todo') || '無。') + (v('fix') ? '\n補好的期限：' + v('fix') : '') + '\n\n驗收人簽名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿';
        } },
        { id: 'secret', name: '保密約定', about: '約定哪些資料不能外流、保密多久。', groups: [
            ['account-box-outline', '雙方資訊', [['a', '提供資料的人', '例如：示範商行'], ['b', '收到資料的人', '例如：王小明']]],
            ['lock-outline', '保密範圍', [['scope', '要保密的資料', '例如：客戶名單、進貨價格。', 3], ['long', '保密期間', '例如：合作結束後兩年。', 2]]]
        ], write: function (v, blank) {
            return '提供資料的人：' + (v('a') || blank('姓名或名稱')) + '\n收到資料的人：' + (v('b') || blank('姓名或名稱')) + '\n\n一、要保密的資料\n' + (v('scope') || blank('要保密的資料')) + '\n\n二、使用方式\n資料只能用在雙方約定的工作，未經同意不得提供給其他人。\n\n三、保密期間\n' + (v('long') || '自簽署日起，至雙方書面同意解除為止。') + '\n\n雙方簽名：＿＿＿＿＿＿　＿＿＿＿＿＿　日期：＿＿＿＿＿＿';
        } }
    ];
    const paper = function (id) { return PAPERS.find(function (p) { return p.id === id; }); };
    const compose = function (s, p) {
        return p.write(function (k) { return text(s, p.id + '_' + k); }, function (t) { return '＿＿＿＿＿＿（' + t + '待填）'; });
    };
    const full = function (s, p) { const t = s.f[p.id + '_full']; return t == null ? compose(s, p) : t; };
    const docs = {
        title: '文件產生工具',
        start: function () {
            return { page: 'home', menu: false, dlg: null, saved: { quote: ymd(-1) + ' 16:20' }, f: {
                quote_client: '示範商行', quote_maker: '王小明', quote_i1: '現場丈量', quote_p1: '3000', quote_i2: '設計圖', quote_p2: '12000'
            } };
        },
        draw: function (s) {
            const nav = '<div class="f__nav"><div class="f__wrap"><button class="f__brand"' + act('page', 'home') + '>' + icon('feather') + '文件小幫手</button><button class="f__burger"' + act('menu') + ' aria-label="切換選單" aria-expanded="' + s.menu + '">' + icon('menu') + '</button><div class="f__menu' + (s.menu ? ' is-open' : '') + '"><nav aria-label="文件選單">' +
                map(PAPERS, function (p) { return '<button' + act('page', p.id) + (s.page === p.id ? ' aria-current="page"' : '') + '>' + p.name + '</button>'; }) + '</nav><div class="f__user">' + icon('account-outline') + '<span>示範使用者</span><button' + act('na', '新增使用者') + '>' + icon('plus') + '新增</button></div></div></div></div>';
            let main;
            if (s.page === 'home') {
                main = '<h1 tabindex="-1" data-focus>文件小幫手</h1><p class="f__lead">照著欄位一步一步填，就能完成報價單、委託書、驗收單和保密約定。</p><div class="f__notice"><div><b>資料只留在這台電腦</b><p>內容不會上傳網路，建議定期備份一份。</p></div><div class="f__btns"><button class="f__btn is-light"' + act('na', '備份所有文件') + '>備份所有文件</button><button class="f__btn"' + act('na', '從備份恢復') + '>從備份恢復</button></div></div><div class="f__grid">' +
                    map(PAPERS, function (p) {
                        const t = s.saved[p.id];
                        return '<article class="f__card"><h2>' + p.name + '</h2><p>' + p.about + '</p><footer><button class="f__btn"' + act('page', p.id) + ' aria-label="' + p.name + '：' + (t ? '繼續編輯' : '開始建立') + '">' + (t ? '繼續編輯' : '開始建立') + '</button>' + (t ? '<small>上次編輯：<span>' + t + '</span></small>' : '') + '</footer></article>';
                    }) + '</div>';
            } else {
                const p = paper(s.page);
                const key = function (k) { return p.id + '_' + k; };
                const edited = s.f[key('full')] != null;
                main = '<div class="f__head"><div><h1 tabindex="-1" data-focus>' + p.name + '</h1><p>' + p.about + '</p></div><div class="f__side">' + (s.saved[p.id] ? '<small>上次編輯：' + s.saved[p.id] + '</small>' : '') + '<div class="f__btns"><button class="f__btn"' + act('pdf') + '>PDF ' + icon('file-eye-outline') + '</button></div></div></div><div class="f__cols"><section class="f__card" aria-label="填寫欄位">' +
                    map(p.groups, function (g) {
                        return '<h2>' + icon(g[0]) + g[1] + '</h2><div class="f__fields">' + map(g[2], function (x) {
                            const attr = 'maxlength="' + (x[3] === 'n' ? 9 : 200) + '" placeholder="' + x[2] + '" data-draw';
                            return '<label class="' + (x[3] === 'n' ? 'is-num' : g[1] === '報價項目' ? 'is-item' : '') + '">' + x[1] + (typeof x[3] === 'number' ? '<textarea id="f-' + key(x[0]) + '" data-f="' + key(x[0]) + '" rows="' + x[3] + '" ' + attr + '>' + esc(s.f[key(x[0])]) + '</textarea>' : field(s, key(x[0]), attr + (x[3] === 'n' ? ' inputmode="numeric"' : ''))) + '</label>';
                        }) + '</div>';
                    }) + '</section><section class="f__card"><h2>' + p.name + '草稿（預覽）</h2><p class="f__hint">' + (edited ? '你改過全文，欄位不會再覆蓋它。' : '欄位填什麼，這裡就出現什麼；也可以直接改全文。') + '</p>' + (edited ? '<button class="f__btn f__again"' + act('again') + '>' + icon('refresh') + '重新依表單產生全文</button>' : '') +
                    '<textarea id="f-' + key('full') + '" data-f="' + key('full') + '" data-draw class="f__full" aria-label="' + p.name + '全文">' + esc(full(s, p)) + '</textarea></section></div><div class="f__save"><button' + act('save') + '>儲存</button></div>';
                if (s.dlg) main += '<dialog class="f__dlg" aria-label="' + p.name + '的 PDF 預覽"><div class="f__dlg-bar"><b>PDF 預覽</b><button class="f__btn"' + act('close') + '>關閉</button></div><div class="f__paper"><h2>' + p.name + '</h2><div>' + esc(full(s, p)) + '</div></div></dialog>';
            }
            return '<div class="f">' + nav + '<div class="f__wrap f__main">' + main + '</div></div>';
        },
        act: function (s, name, id) {
            if (name === 'menu') { s.menu = !s.menu; return ''; }
            if (name === 'page') { s.page = id; s.menu = false; return ''; }
            if (name === 'pdf') { s.dlg = 'pdf'; return ''; }
            if (name === 'close') { s.dlg = null; return ''; }
            if (name === 'again') { delete s.f[s.page + '_full']; return '全文已照欄位重新產生'; }
            const d = new Date();
            s.saved[s.page] = ymd(0) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            return '示範：已儲存，重新整理就會清除';
        }
    };

    /* ---------- 5 拉麵店網站：內容在 demo.html 的 template ---------- */
    const noodle = {
        title: '拉麵店網站',
        note: '依照做過的網站改編，店名、照片和文字都換過。',
        start: function () { return { menu: false }; },
        draw: function (s) {
            const box = $('n-page').content.cloneNode(true);
            box.querySelector('.fold').classList.toggle('is-open', s.menu);
            box.querySelector('.burger').setAttribute('aria-expanded', s.menu);
            const wrap = document.createElement('div');
            wrap.append(box);
            return wrap.innerHTML;
        },
        act: function (s) { s.menu = !s.menu; return ''; }
    };

    /* ---------- 共用 ---------- */
    const demos = { order: order, issue: issue, care: care, docs: docs, noodle: noodle };
    const app = $('app');
    const state = {};
    const note = document.querySelector('.note').textContent;
    let key = '';
    let timer;

    function say(t) {
        clearTimeout(timer);
        $('status').textContent = t;
        timer = setTimeout(function () { $('status').textContent = ''; }, 2600);
    }

    // 重畫畫面，並把游標或鍵盤焦點放回原位
    function draw(focus) {
        const a = document.activeElement;
        const id = app.contains(a) ? a.id : '';
        const at = id && 'selectionStart' in a ? a.selectionStart : null;
        const top = id ? a.scrollTop : 0;
        const paper = app.querySelector('.f__full');
        const paperTop = paper ? paper.scrollTop : 0;
        app.innerHTML = demos[key].draw(state[key]);
        if (paper && app.querySelector('.f__full')) app.querySelector('.f__full').scrollTop = paperTop;
        const dlg = app.querySelector('dialog');
        if (dlg) {
            dlg.showModal();
            dlg.addEventListener('cancel', function () { state[key].dlg = null; setTimeout(draw, 0); });
        }
        const target = (id && $(id)) || (focus && ((dlg || app).querySelector(focus) || (dlg ? null : app.querySelector('[data-focus]'))));
        if (target) {
            target.focus({ preventScroll: true });
            if (id) target.scrollTop = top;
            if (at !== null && target.setSelectionRange) try { target.setSelectionRange(at, at); } catch (e) { /* 日期等欄位沒有游標 */ }
        }
    }

    function open() {
        const hash = location.hash.slice(1);
        key = Object.prototype.hasOwnProperty.call(demos, hash) ? hash : 'order';
        state[key] = state[key] || demos[key].start();
        document.title = demos[key].title + '｜SeiWorks 作品試用';
        document.querySelectorAll('.bar__tabs a').forEach(function (a) {
            if (a.getAttribute('href') === '#' + key) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
        app.setAttribute('aria-label', demos[key].title);
        document.querySelector('.note').textContent = demos[key].note || note;
        $('reset').hidden = key === 'noodle';
        draw();
    }

    app.addEventListener('click', function (e) {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const name = b.dataset.act;
        const id = b.dataset.id;
        if (name === 'na0') return;
        if (name === 'na') { say('試用版沒有放「' + id + '」'); return; }
        if (name === 'go') {
            e.preventDefault();
            if (state[key].menu) { state[key].menu = false; draw('[data-act="menu"]'); }
            $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            return;
        }
        const s = state[key];
        const page = s.page;
        const t = demos[key].act(s, name, id);
        draw(s.page !== page ? '[data-focus]' : '[data-act="' + name + '"][data-id="' + id + '"]');
        if (s.page !== page && app.getBoundingClientRect().top < 0) app.scrollIntoView();
        if (t) say(t);
    });

    function keep(e) {
        const el = e.target;
        const s = state[key];
        if (el.dataset.s) { s[el.dataset.s] = el.value; if (!e.isComposing) draw(); }
        if (el.dataset.f) { s.f[el.dataset.f] = el.value; if (el.dataset.draw !== undefined && !e.isComposing) draw(); }
    }
    app.addEventListener('input', keep);
    // 注音、拼音選字完成後再更新
    app.addEventListener('compositionend', keep);

    app.addEventListener('submit', function (e) {
        e.preventDefault();
        const s = state[key];
        if (!text(s, 'name')) { say('請先填好必填欄位'); return; }
        const t = demos[key].submit(s);
        draw('[data-focus]');
        say(t);
    });

    $('reset').addEventListener('click', function () {
        delete state[key];
        open();
        say('已回到一開始的示範資料');
    });

    window.addEventListener('hashchange', function () { open(); window.scrollTo(0, 0); });
    open();
})();
