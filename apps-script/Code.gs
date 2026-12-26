/**
 * KewanganKu API (Google Apps Script, bound to the "KewanganKu DB" sheet)
 *
 * Setup:
 *  1. Open the sheet > Extensions > Apps Script, paste this file as Code.gs.
 *  2. Run setup() once. Approve permissions. Copy the token from the log.
 *  3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *  4. Paste the web app URL and token into the app's setup screen.
 *  To update later: Deploy > Manage deployments > edit > New version (same URL).
 */

const TABS = {
  Transactions: ['id', 'date', 'type', 'amount', 'account_id', 'to_account_id', 'category_id', 'commitment_id', 'note', 'source', 'created_at', 'updated_at'],
  Accounts: ['id', 'name', 'type', 'group', 'last4', 'opening_balance', 'credit_limit', 'color', 'order', 'archived', 'note'],
  Categories: ['id', 'name', 'kind', 'group', 'icon', 'budget', 'order', 'archived'],
  Commitments: ['id', 'name', 'amount', 'due_day', 'category_id', 'account_id', 'start_month', 'end_month', 'active', 'note', 'kind', 'to_account_id', 'partial', 'auto'],
  Settings: ['key', 'value']
};
const TZ = 'Asia/Kuala_Lumpur';
const NUMERIC = { amount: 1, opening_balance: 1, credit_limit: 1, order: 1, budget: 1, due_day: 1 };
const BOOL = { archived: 1, active: 1, partial: 1, auto: 1 };
const TEXT_DATE = { date: 'yyyy-MM-dd', start_month: 'yyyy-MM', end_month: 'yyyy-MM' };

function setup() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('API_TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '').slice(0, 24);
    props.setProperty('API_TOKEN', token);
  }
  ensureTabs_();
  Logger.log('API token: ' + token);
  return token;
}

/** Run this if the token ever leaks. Old devices will need the new token. */
function rotateToken() {
  PropertiesService.getScriptProperties().deleteProperty('API_TOKEN');
  return setup();
}

function doGet() {
  return json_({ ok: true, app: 'KewanganKu API' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Bad JSON' });
  }
  const token = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!token || body.token !== token) return json_({ ok: false, error: 'Unauthorized' });

  try {
    if (body.action === 'bootstrap') return json_({ ok: true, data: bootstrap_() });
    if (body.action === 'scan') return json_({ ok: true, scan: scan_(body) });
    if (body.action === 'setkey') return json_({ ok: true, saved: setKey_(body.key) });
    if (body.action === 'cukai_save') return json_({ ok: true, row: cukaiSave_(body) });
    if (body.action === 'cukai_delete') return json_({ ok: true, deleted: cukaiDelete_(body.id) });
    if (body.action === 'ops') {
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const results = (body.ops || []).map(applyOp_);
        SpreadsheetApp.flush();
        return json_({ ok: true, results: results });
      } finally {
        lock.releaseLock();
      }
    }
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function bootstrap_() {
  return {
    accounts: readTab_('Accounts'),
    categories: readTab_('Categories'),
    commitments: readTab_('Commitments'),
    transactions: readTab_('Transactions'),
    settings: readTab_('Settings').reduce(function (o, r) { o[r.key] = r.value; return o; }, {}),
    cukai: cukaiList_(),
    serverTime: new Date().toISOString()
  };
}

/** op = { op: 'upsert'|'delete', tab: 'Transactions'|'Accounts'|'Categories'|'Commitments', row: {...} } */
function applyOp_(op) {
  if (!TABS[op.tab] || op.tab === 'Settings') throw new Error('Bad tab: ' + op.tab);
  if (!op.row || !op.row.id) throw new Error('Missing id');
  const sh = sheet_(op.tab);
  // Headers come from the sheet itself, so new columns work without a redeploy.
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const rowIndex = findRow_(sh, op.row.id);

  if (op.op === 'delete') {
    if (rowIndex > 0) sh.deleteRow(rowIndex);
    return { id: op.row.id, deleted: rowIndex > 0 };
  }
  if (op.op !== 'upsert') throw new Error('Bad op: ' + op.op);

  const now = new Date().toISOString();
  let existing = {};
  if (rowIndex > 0) {
    const vals = sh.getRange(rowIndex, 1, 1, headers.length).getValues()[0];
    headers.forEach(function (h, i) { existing[h] = vals[i]; });
  }
  const merged = {};
  headers.forEach(function (h) {
    merged[h] = op.row.hasOwnProperty(h) ? op.row[h] : (existing[h] !== undefined ? existing[h] : '');
  });
  if (op.tab === 'Transactions') {
    if (!merged.created_at) merged.created_at = now;
    merged.updated_at = now;
  }
  const out = [headers.map(function (h) { return merged[h] === null || merged[h] === undefined ? '' : merged[h]; })];
  if (rowIndex > 0) {
    sh.getRange(rowIndex, 1, 1, headers.length).setValues(out);
  } else {
    sh.getRange(sh.getLastRow() + 1, 1, 1, headers.length).setValues(out);
  }
  return { id: op.row.id, saved: true };
}

function readTab_(name) {
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  return values.filter(function (r) { return r[0] !== '' && r[0] !== null; }).map(function (r) {
    const o = {};
    headers.forEach(function (h, i) { if (h) o[h] = clean_(h, r[i]); });
    return o;
  });
}

function clean_(h, v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, TZ, TEXT_DATE[h] || "yyyy-MM-dd'T'HH:mm:ss");
  if (NUMERIC[h]) return v === '' || v === null ? null : Number(v);
  if (BOOL[h]) return v === true || String(v).toUpperCase() === 'TRUE';
  return v === null ? '' : String(v);
}

function findRow_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return -1;
  const finder = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return finder ? finder.getRow() : -1;
}

function sheet_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Missing tab: ' + name);
  return sh;
}

function ensureTabs_() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ===================== Telegram reminders =====================
 * Script Properties (Project Settings > Script Properties), never in this repo:
 *   TELEGRAM_BOT_TOKEN   bot token from @BotFather
 *   TELEGRAM_CHAT_ID     e.g. -100xxxxxxxxxx for a group
 *   TELEGRAM_THREAD_ID   topic id inside the group (optional)
 * Then run testTelegram() once, and installReminders() once.
 *  - dailyDigest(): every morning, bills due / overdue, budgets near or over, card debt vs cap.
 *  - processNotify(): every 5 minutes, sends rows added to the "Notify" tab (message in column B)
 *    and stamps column C, so anything (including Claude) can queue a reminder by adding a row.
 */
const NOTIFY_TAB = 'Notify';

function tgEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function rm_(n) { return 'RM' + Number(n || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

function sendTelegram_(html) {
  const p = PropertiesService.getScriptProperties();
  const token = p.getProperty('TELEGRAM_BOT_TOKEN'), chat = p.getProperty('TELEGRAM_CHAT_ID'), thread = p.getProperty('TELEGRAM_THREAD_ID');
  if (!token || !chat) throw new Error('TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diisi dalam Script Properties');
  const payload = { chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: true };
  if (thread) payload.message_thread_id = Number(thread);
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  const j = JSON.parse(res.getContentText() || '{}');
  if (!j.ok) throw new Error('Telegram: ' + (j.description || res.getResponseCode()));
  return j.result && j.result.message_id;
}

function testTelegram() {
  const id = sendTelegram_('✅ <b>baki.</b> dah connect dengan Telegram. Reminder kewangan akan masuk topik ni.');
  Logger.log('Hantar OK, message_id ' + id);
}

/** Run once: creates the Notify tab and the two time triggers (removes old copies first). */
function installReminders() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(NOTIFY_TAB);
  if (!sh) {
    sh = ss.insertSheet(NOTIFY_TAB);
    sh.getRange(1, 1, 1, 3).setValues([['created_at', 'message', 'sent_at']]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['dailyDigest', 'processNotify'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyDigest').timeBased().everyDays(1).atHour(8).inTimezone(TZ).create();
  ScriptApp.newTrigger('processNotify').timeBased().everyMinutes(5).create();
  Logger.log('Trigger dipasang: dailyDigest (8 pagi) dan processNotify (setiap 5 minit)');
}

function processNotify() {
  const sh = SpreadsheetApp.getActive().getSheetByName(NOTIFY_TAB);
  if (!sh || sh.getLastRow() < 2) return;
  const vals = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
  vals.forEach(function (r, i) {
    if (!r[1] || r[2]) return;
    try {
      sendTelegram_('🔔 ' + tgEsc_(r[1]));
      sh.getRange(i + 2, 3).setValue(new Date().toISOString());
    } catch (e) {
      sh.getRange(i + 2, 3).setValue('ERROR: ' + String(e.message || e).slice(0, 200));
    }
  });
}

/** Morning summary. Sends nothing on a day with nothing to say. */
function dailyDigest() {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const month = today.slice(0, 7), day = Number(today.slice(8, 10));
  const tx = readTab_('Transactions'), accs = readTab_('Accounts'), cats = readTab_('Categories'), coms = readTab_('Commitments');
  const settings = readTab_('Settings').reduce(function (o, r) { o[r.key] = r.value; return o; }, {});
  const num = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
  const payMonth = function (t) { const f = String(t.for_month || '').slice(0, 7); return /^\d{4}-\d{2}$/.test(f) ? f : String(t.date).slice(0, 7); };
  const lines = [];

  // Bills: overdue, today, tomorrow (expense and transfer commitments not yet recorded this month)
  const bills = { late: [], today: [], tomorrow: [] };
  coms.forEach(function (c) {
    if (c.active === false || (c.kind || 'expense') === 'income') return;
    if (c.start_month && String(c.start_month) > month) return;
    if (c.end_month && String(c.end_month) < month) return;
    const due = num(c.due_day);
    if (!due) return;
    const paid = tx.some(function (t) { return t.commitment_id === c.id && payMonth(t) === month; });
    if (paid) return;
    const label = tgEsc_(c.name) + (num(c.amount) ? ' ' + rm_(c.amount) : '');
    if (due < day) bills.late.push(label + ' (' + due + 'hb)');
    else if (due === day) bills.today.push(label);
    else if (due === day + 1) bills.tomorrow.push(label);
  });
  if (bills.late.length) lines.push('⚠️ <b>Lambat bayar</b>\n• ' + bills.late.join('\n• '));
  if (bills.today.length) lines.push('📌 <b>Kena bayar hari ni</b>\n• ' + bills.today.join('\n• '));
  if (bills.tomorrow.length) lines.push('🗓 <b>Esok</b>\n• ' + bills.tomorrow.join('\n• '));

  // Budgets at 85% or more this month
  const spent = {};
  tx.forEach(function (t) { if (t.type === 'expense' && String(t.date).slice(0, 7) === month) spent[t.category_id] = (spent[t.category_id] || 0) + num(t.amount); });
  const hot = cats.filter(function (c) { return !c.archived && c.kind === 'expense' && num(c.budget) > 0 && (spent[c.id] || 0) >= num(c.budget) * 0.85; })
    .map(function (c) { const s = spent[c.id] || 0, b = num(c.budget); return (s > b ? '🔴 ' : '🟠 ') + tgEsc_(c.name) + ' ' + rm_(s) + ' / ' + rm_(b); });
  if (hot.length) lines.push('💸 <b>Budget</b>\n' + hot.join('\n'));

  // Card debt against the cap
  const cap = num(settings.plan_card_max_amount);
  if (cap > 0) {
    const open = String(settings.opening_date || '').slice(0, 10);
    const bal = {};
    accs.forEach(function (a) { bal[a.id] = num(a.opening_balance); });
    tx.forEach(function (t) {
      if (open && String(t.date) < open) return;
      const a = num(t.amount);
      if (t.type === 'expense') bal[t.account_id] = (bal[t.account_id] || 0) - a;
      else if (t.type === 'income' || t.type === 'adjust') bal[t.account_id] = (bal[t.account_id] || 0) + a;
      else if (t.type === 'transfer') { bal[t.account_id] = (bal[t.account_id] || 0) - a; if (t.to_account_id) bal[t.to_account_id] = (bal[t.to_account_id] || 0) + a; }
    });
    const owed = accs.filter(function (a) { return a.type === 'card' && !a.archived; }).reduce(function (n, a) { return n + Math.max(0, -(bal[a.id] || 0)); }, 0);
    if (owed >= cap * 0.85) lines.push((owed > cap ? '🔴' : '🟠') + ' <b>Hutang card</b> ' + rm_(owed) + ' / max ' + rm_(cap));
  }

  if (!lines.length) return;
  sendTelegram_('☀️ <b>baki. ' + Utilities.formatDate(new Date(), TZ, 'd MMM') + '</b>\n\n' + lines.join('\n\n'));
}

// ---------- Personal watchers (other personal Sheets, same Telegram topic) ----------

const BANGSO_STALE_DAYS = 8; // bangso. data is refreshed every Monday

/**
 * Warns when the last date in tab "harian" of Bangso TikTok DB is older than BANGSO_STALE_DAYS.
 * Needs Script Property BANGSO_SHEET_ID (the Sheet ID, kept out of the public repo).
 */
function checkBangsoData() {
  const id = PropertiesService.getScriptProperties().getProperty('BANGSO_SHEET_ID');
  if (!id) throw new Error('Set Script Property BANGSO_SHEET_ID');
  const sh = SpreadsheetApp.openById(id).getSheetByName('harian');
  if (!sh || sh.getLastRow() < 2) return sendTelegram_('📊 <b>bangso.</b> Tab harian kosong atau hilang.');
  const last = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues()
    .map(function (r) { return r[0] instanceof Date ? Utilities.formatDate(r[0], TZ, 'yyyy-MM-dd') : String(r[0]).slice(0, 10); })
    .filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); })
    .sort().pop();
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const days = last ? Math.round((Date.parse(today) - Date.parse(last)) / 86400000) : Infinity;
  Logger.log('bangso. harian terakhir ' + last + ' (' + days + ' hari)');
  if (days <= BANGSO_STALE_DAYS) return;
  sendTelegram_('📊 <b>bangso.</b> Data TikTok basi: tarikh terakhir dalam tab harian ' + (last || 'tiada') +
    (isFinite(days) ? ' (' + days + ' hari lepas)' : '') + '. Export TikTok Studio dan kemas kini Sheet.');
}

/** Run once: daily 9am trigger for checkBangsoData (removes old copies first). */
function installBangsoCheck() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkBangsoData') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('checkBangsoData').timeBased().everyDays(1).atHour(9).inTimezone(TZ).create();
  Logger.log('Trigger dipasang: checkBangsoData (9 pagi)');
}

/* ---------- Scan: photos of receipts, screenshots of statements or bank apps, read by Gemini ----------
 * Set once: Project Settings > Script Properties > GEMINI_API_KEY (from aistudio.google.com/apikey).
 * Optional: GEMINI_MODEL (tried first; busy or retired models fall through to other Flash models). The key stays here, never in the app or the repo. */
const SCAN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    kind: { type: 'STRING', enum: ['receipt', 'statement', 'app', 'other'] },
    source_name: { type: 'STRING' },
    account_id: { type: 'STRING' },
    rows: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          date: { type: 'STRING' },
          amount: { type: 'NUMBER' },
          dir: { type: 'STRING', enum: ['out', 'in'] },
          text: { type: 'STRING' },
          merchant: { type: 'STRING' },
          detail: { type: 'STRING' },
          category_id: { type: 'STRING' },
          sure: { type: 'BOOLEAN' }
        },
        required: ['date', 'amount', 'dir', 'text', 'merchant', 'category_id', 'sure']
      }
    }
  },
  required: ['kind', 'source_name', 'account_id', 'rows']
};

function scan_(body) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY belum diset dalam Script Properties');
  const images = (body.images || []).slice(0, 8).filter(function (im) { return im && /^image\//.test(im.mime) && im.data; });
  if (!images.length) throw new Error('Takde gambar');
  const ctx = body.ctx || {};
  const accounts = (ctx.accounts || []).map(function (a) { return a.id + ' | ' + a.name + ' | ' + a.type + (a.last4 ? ' | ****' + a.last4 : ''); }).join('\n');
  const cats = (ctx.categories || []).map(function (c) { return c.id + ' | ' + c.name + ' | ' + c.kind; }).join('\n');
  const prompt = [
    'You read Malaysian personal finance images: a photo of a receipt, a screenshot of a bank or card statement, or a screenshot of a bank/e-wallet app (Maybank MAE, UOB, TNG eWallet, ShopeePay, Grab, etc.).',
    'Today is ' + (ctx.today || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')) + '. All the images belong to one upload.',
    'Return every money movement shown, as rows:',
    '- A receipt is ONE row: the final total paid (after discount, tax, rounding), not the line items. Put the main items in detail, short.',
    '- A statement or app screenshot: one row per transaction listed. Skip balances, totals, subtotals, pending holds that are later reversed, and rows cut off so the amount cannot be read.',
    '- The same transaction shown in two images is one row. Screenshots of a scrolled list overlap: a row cut at the top or bottom of one image is usually whole in the next; use the whole copy. Different transactions with the same amount (three DuitNow QR RM3.00 with different references) stay separate rows.',
    '- Bank app lists (Maybank MAE "Transaction History") group rows under date headers ("7 Dec 2026", "Today", "Yesterday"). Every row takes the date of the header above it, even when that header is in an earlier image. Red amounts with a minus are out, green amounts are in.',
    '- text: the description exactly as printed, every line of it joined with one space, keeping codes, reference numbers, names, the * separator and any note after it (for example "MBB CT AHMAD BIN ALI* CC Settlement", "41637588 MONEYMATCH SDN. BHD* MMCJGA5DP3SBC8"). For a credit card app (UOB TMRW and others): the merchant descriptor as printed, such as "TNG-EWALLET ECOM 2-EC" or "LOTUS\'S SG PETANI", without the date or amount. Do not clean it up. For a receipt: the shop name as printed.',
    '- date as YYYY-MM-DD. When the year is missing, use the latest date not after today.',
    '- amount positive, in RM. dir "out" for money spent or sent, "in" for money received, refunds and cashback.',
    '- merchant: the shop or person, cleaned up in Title Case, without codes or reference numbers.',
    '- category_id: pick from the list below, an expense category for out and an income category for in. sure=false when you are guessing.',
    '- account_id: the account the money moved in, from the list below, matched by bank, card last 4 digits, or e-wallet. For a receipt, use the payment method printed on it. Empty string when it cannot be told.',
    '- source_name: short label like "Resit Mydin" or "Statement UOB" or "TNG eWallet".',
    '',
    'Accounts (id | name | type | last4):',
    accounts,
    '',
    'Categories (id | name | kind):',
    cats
  ].join('\n');
  const parts = [{ text: prompt }].concat(images.map(function (im) { return { inline_data: { mime_type: im.mime, data: im.data } }; }));
  const payload = JSON.stringify({
    contents: [{ role: 'user', parts: parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCAN_SCHEMA, temperature: 0 }
  });
  // Models get busy (503) or retired (404): try the next one instead of failing.
  const models = [props.getProperty('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3-flash-preview', 'gemini-flash-lite-latest']
    .filter(function (m, i, a) { return m && a.indexOf(m) === i; });
  let j = null, lastErr = '';
  for (let i = 0; i < models.length && !j; i++) {
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[i] + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: payload, muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    const body = JSON.parse(res.getContentText() || '{}');
    if (code === 200) { j = body; break; }
    lastErr = 'Gemini ' + code + ': ' + ((body.error && body.error.message) || 'ralat');
    if ([404, 429, 500, 503].indexOf(code) < 0) break;
  }
  if (!j) throw new Error(lastErr);
  const cand = j.candidates && j.candidates[0];
  const text = cand && cand.content && cand.content.parts && cand.content.parts.map(function (p) { return p.text || ''; }).join('');
  if (!text) throw new Error('Gemini tak pulangkan jawapan' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : ''));
  return JSON.parse(text);
}

/** Saves the Gemini key sent from the app's settings, after checking Google accepts it. */
function setKey_(key) {
  key = String(key || '').trim();
  if (!/^[A-Za-z0-9._\-]{20,}$/.test(key)) throw new Error('Format kunci tak betul');
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Google tolak kunci ni (' + res.getResponseCode() + ')');
  PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', key);
  return true;
}

/* ===================== Cukai: content expenses and their receipts =====================
 * Uses the "Belanja Content" tab: Tarikh, Perkara, Kategori, Jenis, Jumlah, % Guna Bisnes, Anggaran Boleh Tolak (formula),
 * Akaun Bayar, Resit / Link, ID Transaksi, Nota. A row is matched to a transaction by ID Transaksi.
 * Receipts go to Drive: Cukai/<year>/Resit Belanja Content, never shared, and are linked from the Resit cell.
 * Run setupCukai() once so Google asks for the Drive permission, then deploy a new version. */
const CUKAI_TAB = 'Belanja Content';
const CUKAI_CATS = ['Internet', 'Penggambaran', 'Suntingan', 'Langganan / software', 'Peralatan', 'Produk untuk review', 'Lain-lain'];
const CUKAI_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const CUKAI_MAX_BYTES = 10 * 1024 * 1024;

function setupCukai() {
  const f = cukaiRoot_();
  Logger.log('Folder resit: ' + f.getName() + ' ' + f.getUrl());
}

function cukaiList_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CUKAI_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  const n = sh.getLastRow() - 1;
  const vals = sh.getRange(2, 1, n, 11).getValues();
  const rich = sh.getRange(2, 9, n, 1).getRichTextValues();
  const out = [];
  vals.forEach(function (v, i) { if (!cukaiEmpty_(v)) out.push(cukaiRow_(v, rich[i][0], i + 2)); });
  return out;
}

/** Column G holds a formula on every row, so an unused row is one with no date, item, amount or transaction ID. */
function cukaiEmpty_(v) { return [0, 1, 4, 9].every(function (c) { return v[c] === '' || v[c] === null; }); }

function cukaiRow_(v, rich, row) {
  const d = v[0];
  return {
    id: String(v[9] || ''), sheet_row: row,
    date: Object.prototype.toString.call(d) === '[object Date]' ? Utilities.formatDate(d, cukaiTz_(), 'yyyy-MM-dd') : String(d || ''),
    item: String(v[1] || ''), category: String(v[2] || ''), kind: v[3] === 'Modal' ? 'Modal' : 'Belanja',
    amount: Number(v[4]) || 0, pct: Math.round((Number(v[5]) || 0) * 100), account: String(v[7] || ''),
    receipt: String(v[8] || ''), files: cukaiLinks_(rich), note: String(v[10] || '')
  };
}

function cukaiLinks_(rich) {
  if (!rich) return [];
  return rich.getRuns().filter(function (r) { return r.getLinkUrl(); }).map(function (r) { return { text: r.getText().trim(), url: r.getLinkUrl() }; });
}

function cukaiTz_() { return SpreadsheetApp.getActive().getSpreadsheetTimeZone(); }

/** Text from the app must stay text: a leading = or + would turn the cell into a formula. */
function cukaiText_(v, max) {
  const t = String(v == null ? '' : v).trim().slice(0, max);
  return /^[=+]/.test(t) ? "'" + t : t;
}

/** body = { row: { id, date, item, category, kind, amount, pct, account, note }, files: [{ mime, data }] } */
function cukaiSave_(body) {
  const r = body.row || {};
  const id = String(r.id || '');
  if (!/^[\w.\-]{3,80}$/.test(id)) throw new Error('ID transaksi tak sah');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date))) throw new Error('Tarikh tak sah');
  const amount = Number(r.amount), pct = Number(r.pct);
  if (!(amount > 0)) throw new Error('Jumlah tak sah');
  if (!(pct >= 0 && pct <= 100)) throw new Error('Peratus mesti 0 sampai 100');
  const item = cukaiText_(r.item, 120);
  if (!item) throw new Error('Isi perkara dulu');
  const category = CUKAI_CATS.indexOf(r.category) >= 0 ? r.category : 'Lain-lain';
  const blobs = (body.files || []).slice(0, 6).map(function (f) {
    if (!f || !CUKAI_MIME[f.mime] || !f.data) throw new Error('Resit mesti gambar atau PDF');
    const bytes = Utilities.base64Decode(f.data);
    if (bytes.length > CUKAI_MAX_BYTES) throw new Error('Fail resit lebih 10 MB');
    return { mime: f.mime, bytes: bytes };
  });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(CUKAI_TAB);
    // Receipts first: if Drive refuses, the sheet stays as it was.
    const urls = blobs.length ? cukaiStore_(blobs, String(r.date), String(r.item)) : [];
    let row = cukaiFind_(sh, id);
    if (row < 0) row = cukaiFree_(sh);
    const day = Utilities.parseDate(String(r.date), cukaiTz_(), 'yyyy-MM-dd');
    sh.getRange(row, 1, 1, 6).setValues([[day, item, category, r.kind === 'Modal' ? 'Modal' : 'Belanja', amount, pct / 100]]);
    const g = sh.getRange(row, 7);
    if (!g.getFormula()) g.setFormula('=IF(OR($E' + row + '="",$F' + row + '=""),"",IF($D' + row + '="Modal","Elaun modal",ROUND($E' + row + '*$F' + row + ',2)))');
    sh.getRange(row, 8).setValue(cukaiText_(r.account, 60));
    sh.getRange(row, 10).setValue(id);
    let note = cukaiText_(r.note, 500);
    if (urls.length) {
      cukaiLink_(sh.getRange(row, 9), urls);
      note = note.replace(/\s*Resit belum ada\.?/i, '').trim();
    }
    sh.getRange(row, 11).setValue(note);
    SpreadsheetApp.flush();
    const back = sh.getRange(row, 1, 1, 11).getValues()[0];
    return cukaiRow_(back, sh.getRange(row, 9).getRichTextValue(), row);
  } finally {
    lock.releaseLock();
  }
}

/** Empties the row (the formula in G stays). Receipts already in Drive are never deleted. */
function cukaiDelete_(id) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_(CUKAI_TAB);
    const row = cukaiFind_(sh, String(id || ''));
    if (row < 0) return false;
    sh.getRange(row, 1, 1, 6).clearContent();
    sh.getRange(row, 8, 1, 4).clearContent();
    return true;
  } finally {
    lock.releaseLock();
  }
}

function cukaiFind_(sh, id) {
  const last = sh.getLastRow();
  if (!id || last < 2) return -1;
  const ids = sh.getRange(2, 10, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return -1;
}

function cukaiFree_(sh) {
  const last = Math.max(sh.getLastRow(), 1);
  const vals = last > 1 ? sh.getRange(2, 1, last - 1, 11).getValues() : [];
  for (let i = 0; i < vals.length; i++) if (cukaiEmpty_(vals[i])) return i + 2;
  if (last >= sh.getMaxRows()) sh.insertRowAfter(last);
  return last + 1;
}

/** Adds the new files to the Resit cell and keeps the text and links already there. */
function cukaiLink_(cell, urls) {
  const base = cell.getDisplayValue();
  const rich = cell.getRichTextValue();
  const spans = [];
  if (rich && rich.getText() === base) {
    let at = 0;
    rich.getRuns().forEach(function (r) {
      const len = r.getText().length;
      if (r.getLinkUrl()) spans.push([at, at + len, r.getLinkUrl()]);
      at += len;
    });
  }
  const have = spans.map(function (s) { return s[2]; });
  let text = base, n = spans.length;
  urls.filter(function (u) { return have.indexOf(u) < 0; }).forEach(function (u) {
    if (text) text += ' / ';
    const from = text.length;
    n += 1;
    text += n > 1 ? 'Resit ' + n : 'Resit';
    spans.push([from, text.length, u]);
  });
  const b = SpreadsheetApp.newRichTextValue().setText(text);
  spans.forEach(function (s) { b.setLinkUrl(s[0], s[1], s[2]); });
  cell.setRichTextValue(b.build());
}

function cukaiStore_(blobs, date, item) {
  const folder = cukaiSub_(cukaiSub_(cukaiRoot_(), date.slice(0, 4)), 'Resit Belanja Content');
  const base = date + ' ' + (item.replace(/[\\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Resit');
  return blobs.map(function (b) {
    const ext = '.' + CUKAI_MIME[b.mime];
    // Same name and size means a retry after a dropped connection: reuse that file. Another receipt gets (2), (3)...
    for (let i = 1; i < 50; i++) {
      const name = base + (i > 1 ? ' (' + i + ')' : '') + ext;
      const old = cukaiNamed_(folder.getFilesByName(name));
      if (!old) return cukaiUrl_(folder.createFile(Utilities.newBlob(b.bytes, b.mime, name)));
      if (old.getSize() === b.bytes.length) return cukaiUrl_(old);
    }
    throw new Error('Terlalu banyak resit dengan nama sama');
  });
}

function cukaiUrl_(file) { return 'https://drive.google.com/file/d/' + file.getId() + '/view'; }

function cukaiNamed_(it) {
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}

function cukaiSub_(parent, name) { return cukaiNamed_(parent.getFoldersByName(name)) || parent.createFolder(name); }

function cukaiRoot_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('CUKAI_FOLDER');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* removed: look it up again */ }
  }
  const f = cukaiSub_(DriveApp.getRootFolder(), 'Cukai');
  p.setProperty('CUKAI_FOLDER', f.getId());
  return f;
}
