// node apps-script/telegram.test.js : runs Code.gs against a fake sheet and a fake Telegram.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const TODAY = '2026-12-26', NOW = Date.parse(TODAY + 'T12:00:00+08:00');
const fmt = (d, tz, f) => {
  const x = new Date(d.getTime() + 8 * 36e5).toISOString();
  return f === 'yyyy-MM-dd' ? x.slice(0, 10) : f === 'H' ? String(+x.slice(11, 13)) : f === 'd/M/yyyy' ? `${+x.slice(8, 10)}/${+x.slice(5, 7)}/${x.slice(0, 4)}` : x;
};
class Sheet {
  constructor(rows) { this.rows = rows; }
  getLastRow() { return this.rows.length; }
  getLastColumn() { return this.rows[0].length; }
  deleteRow(i) { this.rows.splice(i - 1, 1); }
  getRange(r, c, n = 1, w = 1) {
    const s = this;
    return {
      getValues: () => Array.from({ length: n }, (_, i) => Array.from({ length: w }, (_, j) => ((s.rows[r - 1 + i] || [])[c - 1 + j] ?? ''))),
      setValues: (v) => v.forEach((row, i) => { s.rows[r - 1 + i] = row.slice(); }),
      createTextFinder: (q) => ({ matchEntireCell: () => ({ findNext: () => { const k = s.rows.findIndex((x, i) => i >= r - 1 && String(x[c - 1]) === q); return k < 0 ? null : { getRow: () => k + 1 }; } }) })
    };
  }
}
function world(extra = []) {
  const T = ['id', 'date', 'type', 'amount', 'account_id', 'to_account_id', 'category_id', 'commitment_id', 'note', 'source', 'created_at', 'updated_at'];
  const acc = [['acc_maybank', 'Maybank', 'bank', 'debit', 1000], ['acc_tng', "Touch 'n Go", 'ewallet', 'debit', 100], ['acc_aeon', 'AEON Bank', 'bank', 'debit', 5], ['acc_cash', 'Tunai', 'cash', 'debit', 50],
    ['acc_uob', 'UOB Simple', 'card', 'credit', -200], ['acc_spay', 'SPayLater', 'bnpl', 'credit', 0], ['acc_s70', 'Loan Proton S70', 'loan', 'borrowed', -5000], ['acc_asnb', 'ASNB', 'invest', 'invest', 999]];
  const cat = 'makan:Makan Luar,dapur:Dapur & Pasar,minyak:Minyak,tol:Tol & Parking,lain:Lain-lain,shopping:Shopping & Hiburan,anak:Anak,makabah:Mak Abah,telco:Telco & Internet,loan:Loan'.split(',').map((x) => ['cat_' + x.split(':')[0], x.split(':')[1], 'expense'])
    .concat([['cat_gaji', 'Gaji', 'income'], ['cat_affiliate', 'TikTok Affiliate', 'income'], ['cat_masuklain', 'Lain-lain', 'income']]);
  const sheets = {
    Transactions: new Sheet([T].concat(extra)),
    Accounts: new Sheet([['id', 'name', 'type', 'group', 'opening_balance', 'order', 'archived']].concat(acc.map((a, i) => [...a, i, false]))),
    Categories: new Sheet([['id', 'name', 'kind', 'archived']].concat(cat.map((c) => [...c, false]))),
    Commitments: new Sheet([['id', 'name', 'kind', 'to_account_id'], ['com_s70', 'S70', 'expense', 'acc_s70']]),
    Settings: new Sheet([['key', 'value'], ['opening_date', '2026-01-01']])
  };
  const props = { TELEGRAM_BOT_TOKEN: 'RAHSIA', TELEGRAM_CHAT_ID: '-1', TELEGRAM_THREAD_ID: '7', TELEGRAM_BELANJA_ID: '13', TELEGRAM_BAKI_ID: '14', TELEGRAM_OWNER_ID: '9', GEMINI_API_KEY: 'k' };
  const w = { sent: [], queue: [], scan: null, now: NOW, triggers: [], down: false, sheets, props, uid: 100 };
  const P = { getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, setProperties: (o) => Object.assign(props, o), deleteProperty: (k) => { delete props[k]; } };
  const lock = { tryLock: () => true, waitLock() {}, releaseLock() {} };
  const reply = (o, code = 200) => ({ getContentText: () => JSON.stringify(o), getResponseCode: () => code, getContent: () => [1, 2] });
  class D extends Date { constructor(...a) { a.length ? super(...a) : super(w.now); } static now() { return w.now; } }
  const ctx = {
    Date: D, console, Logger: { log() {} }, PropertiesService: { getScriptProperties: () => P }, LockService: { getScriptLock: () => lock, getDocumentLock: () => lock },
    SpreadsheetApp: { getActive: () => ({ getSheetByName: (n) => sheets[n] }), flush() {} }, Utilities: { formatDate: fmt, base64Encode: () => 'AA' },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: (f) => { const b = { timeBased: () => b, everyMinutes: () => b, everyDays: () => b, atHour: () => b, inTimezone: () => b, create: () => w.triggers.push(f) }; return b; } },
    UrlFetchApp: { fetch(url, o) {
      if (w.down) throw new Error('Request failed for ' + url);
      if (/generativelanguage/.test(url)) return reply({ candidates: [{ content: { parts: [{ text: JSON.stringify(w.scan) }] } }] });
      if (/\/file\/bot/.test(url)) return reply({});
      const m = url.split('/').pop(), b = JSON.parse(o.payload);
      if (m === 'getUpdates') return reply({ ok: true, result: b.offset < 0 ? w.queue.slice(-1) : w.queue.filter((u) => u.update_id >= b.offset) });
      if (m === 'sendMessage') { w.sent.push(b); return reply({ ok: true, result: { message_id: 1 } }); }
      if (m === 'getFile') return reply({ ok: true, result: { file_path: 'p.jpg' } });
      throw new Error(m);
    } }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'Code.gs'), 'utf8'), ctx);
  w.ctx = ctx;
  w.say = (id, msg, thread = 13, kind = 'message', from = 9, chat = -1) => {
    w.queue.push({ update_id: w.uid++, [kind]: Object.assign({ message_id: id, message_thread_id: thread, chat: { id: chat }, from: { id: from }, date: NOW / 1000, reply_to_message: { forum_topic_created: {}, message_id: thread } }, typeof msg === 'string' ? { text: msg } : msg) });
    const n = w.sent.length;
    ctx.bacaTelegram();
    return w.sent.slice(n).map((x) => x.text).join('\n');
  };
  w.tx = () => sheets.Transactions.rows.slice(1).map((r) => Object.fromEntries(T.map((h, i) => [h, r[i]])));
  w.last = () => w.tx().slice(-1)[0];
  return w;
}
const ujian = {
  'teks biasa': () => {
    for (const [s, amt, acc, cat, note, date] of [
      ['makan 12.50 tng', 12.5, 'acc_tng', 'cat_makan', 'Makan'], ['RM12 kopi', 12, 'acc_cash', 'cat_makan', 'Kopi'], ['minyak 50 uob', 50, 'acc_uob', 'cat_minyak', 'Minyak'],
      ['99 speedmart 23.40 maybank', 23.4, 'acc_maybank', 'cat_dapur', '99 speedmart'], ['wiper s70 rm35', 35, 'acc_cash', 'cat_lain', 'Wiper s70'], ['1,250.00 tayar mbb', 1250, 'acc_maybank', 'cat_lain', 'Tayar'],
      ['aeon 45.20', 45.2, 'acc_cash', 'cat_lain', 'Aeon'], ['kopi 5 aeon bank', 5, 'acc_aeon', 'cat_makan', 'Kopi'], ['semalam tol 8.60 touch n go', 8.6, 'acc_tng', 'cat_tol', 'Tol', '2026-12-25'],
      ['pasar malam 20 tunai 24/12', 20, 'acc_cash', 'cat_makan', 'Pasar malam', '2026-12-24'], ['beli barang 30 #dapur', 30, 'acc_cash', 'cat_dapur', 'Beli barang'], ['2x kopi 8', 8, 'acc_cash', 'cat_makan', '2x kopi'],
      ['baju 60 spaylater', 60, 'acc_spay', 'cat_shopping', 'Baju'], ['minyak masak 7', 7, 'acc_cash', 'cat_dapur', 'Minyak masak'], ['farm 12', 12, 'acc_cash', 'cat_lain', 'Farm'], ['demi 9', 9, 'acc_cash', 'cat_lain', 'Demi'], ['31/12 makan 9', 9, 'acc_cash', 'cat_makan', 'Makan', '2025-12-31']]) {
      const w = world(), out = w.say(501, s), t = w.last();
      assert(t, s + ' -> ' + out);
      assert.deepStrictEqual([t.amount, t.account_id, t.category_id, t.note, t.date, t.type, t.id, t.source], [amt, acc, cat, note, date || TODAY, 'expense', 'tx_tg501', 'telegram'], s);
    }
  },
  'tak jelas: tanya, jangan rekod': () => {
    for (const s of ['makan', 'makan 2 orang 30', 'pindah 50 maybank tng', 'terima kasih', 'makan 0', 'makan 5 32/13', 'barang 5 #xyz', 'kasut 12.505']) {
      const w = world(), out = w.say(501, s);
      assert(/❓/.test(out), s + ' -> ' + out); assert.strictEqual(w.tx().length, 0, s);
    }
  },
  'duit masuk': () => { const w = world(); const o = w.say(501, 'masuk 500 gaji maybank'); assert.deepStrictEqual([w.last().type, w.last().category_id, w.last().amount], ['income', 'cat_gaji', 500]); assert(/RM1,500\.00/.test(o), o); },
  'baki dan jumlah hari ni': () => { const w = world(); w.say(1, 'makan 12.50 tng'); const o = w.say(2, 'kopi 7.50 tng'); assert(/Touch 'n Go: RM80\.00/.test(o) && /hari ni: RM20\.00/.test(o), o); assert(/hutang RM250\.00/.test(w.say(3, 'minyak 50 uob'))); },
  'banyak baris, edit, batal': () => {
    const w = world(); w.say(1, 'makan 5\nkopi 3\ntol 2 tng'); assert.strictEqual(w.tx().length, 3);
    w.say(11, 'roti 9'); w.say(1, 'makan 6\nkopi 3', 13, 'edited_message'); assert.deepStrictEqual(w.tx().map((t) => [t.id, t.amount]).sort(), [['tx_tg1', 6], ['tx_tg11', 9], ['tx_tg1_2', 3]].sort());
    assert(/tak diubah/.test(w.say(1, 'makan', 13, 'edited_message'))); assert.strictEqual(w.tx().length, 3);
    w.say(12, 'batal 1'); assert.deepStrictEqual(w.tx().map((t) => t.id), ['tx_tg11']);
    w.say(13, { text: 'batal', reply_to_message: { message_id: 99, from: { is_bot: true }, text: 'x\nNo. 11 · silap?' } }); assert.strictEqual(w.tx().length, 0);
    w.say(14, 'kopi 4'); w.say(15, 'batal'); assert.strictEqual(w.tx().length, 0); assert(/Tiada rekod/.test(w.say(16, 'batal')));
  },
  'batal tak sentuh rekod lain': () => { const w = world([['tx_lama', TODAY, 'expense', 5, 'acc_cash', '', 'cat_lain', '', 'x', 'manual', '', '']]); assert(/tiada rekod/.test(w.say(1, 'batal 77'))); assert.strictEqual(w.tx().length, 1); },
  'baca dua kali tak berganda': () => { const w = world(); w.say(1, 'makan 5'); delete w.props.TG_OFFSET; w.ctx.bacaTelegram(); assert.strictEqual(w.tx().length, 1); },
  'malam: setiap 10 minit sahaja': () => {
    const w = world(); w.now = Date.parse('2026-12-27T03:07:00+08:00'); assert.strictEqual(w.say(1, 'makan 5'), ''); assert.strictEqual(w.tx().length, 0);
    w.now += 3 * 6e4; w.ctx.bacaTelegram(); assert.strictEqual(w.tx().length, 1);
  },
  'gagal hantar ringkasan: rekod kekal, sekali sahaja': () => {
    const w = world(); let n = 0; const f = w.ctx.UrlFetchApp.fetch; w.ctx.UrlFetchApp.fetch = (u, o) => { if (/sendMessage/.test(u) && !n++) throw new Error('x'); return f(u, o); };
    const o = w.say(1, 'makan 5'); assert(/dah direkod/.test(o), o); assert.strictEqual(w.tx().length, 1);
  },
  'orang, group atau topik lain diabaikan': () => { const w = world(); for (const a of [[13, 'message', 8, -1], [13, 'message', 9, -2], [7, 'message', 9, -1]]) assert.strictEqual(w.say(1, 'makan 5', ...a), ''); assert.strictEqual(w.tx().length, 0); },
  'resit': () => {
    const w = world(), foto = { photo: [{ file_id: 'a' }, { file_id: 'b' }] }, row = { date: '2026-12-20', amount: 33.3, dir: 'out', text: 'MYDIN', merchant: 'Mydin', category_id: 'cat_dapur', sure: true };
    w.scan = { kind: 'receipt', source_name: 'x', account_id: 'acc_uob', rows: [row] }; w.say(1, foto); assert.deepStrictEqual([w.last().amount, w.last().account_id, w.last().category_id, w.last().date], [33.3, 'acc_uob', 'cat_dapur', '2026-12-20']);
    w.say(2, { ...foto, caption: 'tng' }); assert.strictEqual(w.last().account_id, 'acc_tng');
    w.scan = { ...w.scan, rows: [{ ...row, merchant: 'Kedai Baru', date: '2030-01-01', category_id: 'cat_hantu' }] }; w.say(3, foto); assert.deepStrictEqual([w.last().date, w.last().category_id], [TODAY, 'cat_lain']);
    w.scan = { ...w.scan, kind: 'app', rows: [row, row] }; assert(/Baki Bank/.test(w.say(4, foto))); assert.strictEqual(w.tx().length, 3);
  },
  'belajar dari pembetulan dalam app': () => { const w = world([['a', TODAY, 'expense', 5, 'acc_tng', '', 'cat_anak', '', 'Kopi', 'manual', '2026-12-01', '2026-12-02']]); w.say(1, 'kopi 5'); assert.deepStrictEqual([w.last().category_id, w.last().account_id], ['cat_anak', 'acc_tng']); },
  'topik baki': () => {
    const w = world(); let o = w.say(1, 'baki', 14); assert(/Jumlah: RM1,155\.00/.test(o) && /Jumlah hutang: RM200\.00/.test(o) && !/ASNB|Proton/.test(o), o);
    assert(/Sama tepat/.test(w.say(2, 'maybank 1,000.00', 14))); o = w.say(3, 'uob 230', 14); assert(/Beza: RM30\.00/.test(o), o); assert(/update baki/.test(w.say(4, { video: {} }, 14))); assert.strictEqual(w.tx().length, 0);
    assert(/AEON Bank: RM5\.00/.test(w.say(5, 'aeon', 14)));
  },
  'token tak pernah keluar': () => { const w = world(); w.down = true; assert.throws(() => w.ctx.bacaTelegram(), (e) => !/RAHSIA/.test(e.message)); },
  'pasang': () => { const w = world(); w.queue.push({ update_id: 55, message: { message_id: 1, chat: { id: -9 } } }); w.ctx.pasangTelegram_({ chat: -5, duit: 7, belanja: 13, baki: 14, owner: 9 }); assert.deepStrictEqual([w.props.TG_OFFSET, w.triggers, w.sent.map((x) => [x.chat_id, x.message_thread_id])], ['56', ['bacaTelegram', 'bakiPagi'], [['-5', 7], ['-5', 13], ['-5', 14]]]); },
  'baki sama dengan app.js': () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), a = src.indexOf('  function balances() {'), body = src.slice(a, src.indexOf('\n  }\n', a) + 4);
    const w = world(), ids = ['acc_maybank', 'acc_tng', 'acc_uob', 'acc_s70']; let s = 7; const rnd = (n) => (s = (s * 1103515245 + 12345) % 2147483648) % n;
    for (let i = 0; i < 400; i++) w.sheets.Transactions.rows.push(['t' + i, `202${5 + rnd(2)}-0${1 + rnd(9)}-1${rnd(9)}`, ['income', 'expense', 'transfer', 'adjust'][rnd(4)], rnd(99999) / 100, ids[rnd(4)], ids[rnd(4)], '', rnd(3) ? '' : 'com_s70', '', '', '', '']);
    const d = w.ctx.tgData_(), data = { accounts: d.acc, commitments: d.com, transactions: d.tx };
    const app = new Function('data', 'idx', 'num', 'round2', 'commitKind', 'countsForBalance', body + '; return balances();')(data, { acc: Object.fromEntries(d.acc.map((x) => [x.id, x])) }, (v) => Number(v) || 0, (n) => Math.round(n * 100) / 100, (c) => c.kind || 'expense', (t) => String(t.date) >= '2026-01-01');
    assert.deepStrictEqual({ ...w.ctx.tgBalances_(d) }, app);
  }
};
let gagal = 0;
for (const [n, f] of Object.entries(ujian)) { try { f(); console.log('ok   ' + n); } catch (e) { gagal++; console.log('GAGAL ' + n + '\n     ' + String(e.message).slice(0, 600)); } }
process.exit(gagal ? 1 : 0);
