/* baki. (repo: kewanganku): personal finance PWA backed by a Google Sheet through Apps Script. */
(() => {
  'use strict';

  // Read from this script's own ?v= in index.html, so the number in Settings always matches the released one.
  const VERSION = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([\d.]+)/) || [])[1] || '';
  const LS = { cfg: 'kk_cfg', data: 'kk_data', queue: 'kk_queue', ui: 'kk_ui', cukai: 'kk_cukai' };
  const EXP_GROUPS = [
    ['Fixed', '🏛️'], ['Household', '🏠'], ['Telco', '📱'], ['Transport', '🚗'],
    ['Family', '👨‍👩‍👦'], ['Lifestyle', '🍟'], ['Savings', '💰'], ['One Time', '🎯']
  ];
  const ACC_GROUPS = [['debit', 'Debit'], ['credit', 'Kredit & PayLater'], ['borrowed', 'Loan'], ['invest', 'Pelaburan']];
  const ACC_TYPES = { bank: 'Bank', ewallet: 'E-wallet', cash: 'Tunai', card: 'Credit card', bnpl: 'PayLater', loan: 'Loan', invest: 'Pelaburan' };
  const MONTHS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
  const MON_S = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const DAYS = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  const CUKAI_CATS = ['Internet', 'Penggambaran', 'Suntingan', 'Langganan / software', 'Peralatan', 'Produk untuk review', 'Lain-lain']; // same list as the Sheet
  const TX_LABEL = { expense: 'Belanja', income: 'Masuk', transfer: 'Pindah', adjust: 'Pelarasan baki' };

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v11a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 3v3M16 3v3"/><path d="m9 15 2 2 4-4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    back: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m16 9-5 6M11 9l5 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    camera: '<path d="M3 8a2 2 0 0 1 2-2h2.5l1.5-2h6l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    receipt: '<path d="M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5z"/><path d="M9 9h6M9 13h6"/>',
    upload: '<path d="M12 15V4M7 8.5 12 4l5 4.5"/><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>'
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  /* ---------- storage ---------- */
  const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } };

  let cfg = load(LS.cfg, null);
  let data = load(LS.data, null);
  let queue = load(LS.queue, []);
  let cukaiQ = load(LS.cukai, []); // content-expense changes waiting to be saved: { action, id, row }
  let cukaiErr = '', cukaiMark = 0;
  const ui = Object.assign({ tab: 'home', month: null, private: false, lastAccount: null, search: '' }, load(LS.ui, {}));
  // Always open on the current month with an empty search; only the tab, privacy and last account carry over.
  ui.month = todayStr().slice(0, 7);
  ui.search = '';
  let openDay = todayStr();
  let syncing = false;
  let syncError = '';
  let lastSync = '';

  /* ---------- utils ---------- */
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
  const round2 = (n) => Math.round(n * 100) / 100;
  const fmtAbs = (n) => Math.abs(n).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt = (n, sign) => {
    const neg = n < -0.004;
    const pre = sign && n > 0.004 ? '+' : neg ? '-' : '';
    return `${pre}RM${fmtAbs(n)}`;
  };
  const money = (n, sign, cls) => `<span class="money ${cls || ''}">${fmt(n, sign)}</span>`;
  const monthLabel = (m) => { const [y, mo] = m.split('-'); return `${MONTHS[+mo - 1]} ${y}`; };
  const shiftMonth = (m, d) => { const [y, mo] = m.split('-').map(Number); const dt = new Date(y, mo - 1 + d, 1); return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`; };
  const dayLabel = (s) => { const [y, m, d] = s.split('-').map(Number); const dt = new Date(y, m - 1, d); return `${DAYS[dt.getDay()]}, ${d} ${MON_S[m - 1]}`; };
  const initials = (name) => String(name).replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
  // Account avatar. logo is either "appstore:<id>" (the app's real App Store icon) or a site domain (its site icon).
  // Initials sit underneath as the fallback while an icon loads or if it fails.
  const LS_ICONS = 'kk_icons';
  let appIcons = load(LS_ICONS, {});
  let iconFetching = false, iconFailedAt = 0;
  const appId = (logo) => { const m = String(logo || '').trim().match(/^appstore:(\d+)$/i); return m ? m[1] : ''; };
  function fetchAppIcons() {
    if (iconFetching || Date.now() - iconFailedAt < 60000) return; // offline: retry at most once a minute
    const ids = [...new Set((data && data.accounts || []).map((a) => appId(a.logo)).filter((id) => id && !appIcons[id]))];
    if (!ids.length) return;
    iconFetching = true;
    // The iTunes lookup API is JSONP-only for browsers (no CORS), so load it as a script.
    const cb = `__kkIcons${Date.now()}`;
    const sc = document.createElement('script');
    const done = () => { iconFetching = false; delete window[cb]; sc.remove(); };
    window[cb] = (res) => {
      (res && res.results || []).forEach((r) => {
        const url = r.artworkUrl512 || r.artworkUrl100;
        if (r.trackId && url) appIcons[String(r.trackId)] = url.replace(/\/\d+x\d+bb\.(png|jpg)$/, '/128x128bb.$1');
      });
      ids.forEach((id) => { if (!appIcons[id]) appIcons[id] = 'none'; });
      save(LS_ICONS, appIcons);
      done();
      render();
    };
    sc.onerror = () => { iconFailedAt = Date.now(); done(); };
    sc.src = `https://itunes.apple.com/lookup?id=${ids.join(',')}&country=my&entity=software&callback=${cb}`;
    document.head.appendChild(sc);
  }
  function logoImg(logo) {
    const id = appId(logo);
    if (id) {
      const url = appIcons[id];
      if (!url) { setTimeout(fetchAppIcons, 0); return ''; }
      return url === 'none' ? '' : `<img class="app-ico" src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">`;
    }
    const d = String(logo || '').trim();
    return d ? `<img src="https://www.google.com/s2/favicons?domain=${esc(encodeURIComponent(d))}&sz=128" alt="" loading="lazy" onerror="this.remove()">` : '';
  }
  const accMono = (a, cls) => `<span class="acc-mono ${cls || ''}" style="--acc:${esc((a && a.color) || '#4D8BFF')}">${a ? logoImg(a.logo) : ''}${esc(initials((a && a.name) || '?'))}</span>`;
  const $ = (sel, root) => (root || document).querySelector(sel);

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- data model ---------- */
  const TAB_KEY = { Transactions: 'transactions', Accounts: 'accounts', Categories: 'categories', Commitments: 'commitments' };
  let idx = { acc: {}, cat: {} };
  function reindex() {
    idx = { acc: {}, cat: {} };
    (data.accounts || []).forEach((a) => { idx.acc[a.id] = a; });
    (data.categories || []).forEach((c) => { idx.cat[c.id] = c; });
  }
  const accounts = () => (data.accounts || []).filter((a) => !a.archived).sort((a, b) => num(a.order) - num(b.order));
  const categories = (kind) => (data.categories || []).filter((c) => !c.archived && (!kind || c.kind === kind)).sort((a, b) => num(a.order) - num(b.order));
  const openingDate = () => String((data.settings && data.settings.opening_date) || '').slice(0, 10);
  const countsForBalance = (t) => !openingDate() || String(t.date) >= openingDate();

  function balances() {
    const b = {};
    const loanCommit = {};
    (data.commitments || []).forEach((c) => {
      if (commitKind(c) === 'expense' && c.to_account_id && (idx.acc[c.to_account_id] || {}).group === 'borrowed') loanCommit[c.id] = c.to_account_id;
    });
    (data.accounts || []).forEach((a) => { b[a.id] = num(a.opening_balance); });
    (data.transactions || []).forEach((t) => {
      if (!countsForBalance(t)) return;
      const amt = num(t.amount);
      if (t.type === 'income') b[t.account_id] = (b[t.account_id] || 0) + amt;
      else if (t.type === 'expense') {
        b[t.account_id] = (b[t.account_id] || 0) - amt;
        // An instalment paid as an expense also brings down the loan it is linked to.
        const lc = t.commitment_id && loanCommit[t.commitment_id];
        if (lc) b[lc] = (b[lc] || 0) + amt;
      }
      else if (t.type === 'adjust') b[t.account_id] = (b[t.account_id] || 0) + amt;
      else if (t.type === 'transfer') {
        b[t.account_id] = (b[t.account_id] || 0) - amt;
        if (t.to_account_id) b[t.to_account_id] = (b[t.to_account_id] || 0) + amt;
      }
    });
    Object.keys(b).forEach((k) => { b[k] = round2(b[k]); });
    return b;
  }

  function monthTx(m) {
    return (data.transactions || []).filter((t) => String(t.date).slice(0, 7) === m)
      .sort((a, b) => (String(b.date) + String(b.created_at)).localeCompare(String(a.date) + String(a.created_at)));
  }

  function monthStats(m) {
    const s = { income: 0, expense: 0, groups: {}, cats: {} };
    monthTx(m).forEach((t) => {
      const amt = num(t.amount);
      if (t.type === 'income') { s.income += amt; s.cats[t.category_id] = (s.cats[t.category_id] || 0) + amt; }
      if (t.type === 'expense') {
        s.expense += amt;
        s.cats[t.category_id] = (s.cats[t.category_id] || 0) + amt;
        const g = (idx.cat[t.category_id] || {}).group || 'Lifestyle';
        s.groups[g] = (s.groups[g] || 0) + amt;
      }
      if (t.type === 'transfer' && (idx.acc[t.to_account_id] || {}).group === 'invest') {
        s.groups.Savings = (s.groups.Savings || 0) + amt;
      }
    });
    return s;
  }


  const commitKind = (c) => c.kind || 'expense';
  function commitAmount(c, bal) {
    if (num(c.amount) > 0) return num(c.amount);
    if (commitKind(c) === 'transfer') {
      const to = idx.acc[c.to_account_id];
      if (to && (to.group === 'credit' || to.group === 'borrowed')) {
        const owed = -((bal || balances())[to.id] || 0);
        return owed > 0.004 ? round2(owed) : 0;
      }
    }
    return null;
  }
  // The month a commitment payment counts for: for_month when set (early/late payments), else the transaction date.
  function payMonth(t) { const f = String(t.for_month || '').slice(0, 7); return /^\d{4}-\d{2}$/.test(f) ? f : String(t.date).slice(0, 7); }
  // Card/loan payments with no fixed amount can be paid in parts: each payment is its own transaction.
  function flexPay(c) {
    if (num(c.amount) > 0 || commitKind(c) !== 'transfer') return false;
    const to = idx.acc[c.to_account_id];
    return !!(to && (to.group === 'credit' || to.group === 'borrowed'));
  }
  // Fixed-amount commitments marked "boleh bayar sikit-sikit" (wife's allowance, parents) close once the parts add up.
  const isOn = (v) => v === true || String(v).toUpperCase() === 'TRUE';
  function partPay(c) { return isOn(c.partial) && commitKind(c) !== 'income' && num(c.amount) > 0; }
  function commitStatus(x, m) {
    if (x.partial) return { k: 'partial', label: `Dah bayar ${fmt(x.paid)}` };
    if (x.tx) return { k: 'paid', label: `Settle ${dayLabel(String(x.tx.date)).split(', ')[1]}` };
    if (x.amount === 0) return { k: 'paid', label: 'Takde hutang' };
    const cur = todayStr().slice(0, 7);
    const due = num(x.c.due_day);
    if (m < cur) return { k: 'overdue', label: 'Belum rekod' };
    if (m > cur) return { k: 'upcoming', label: due ? `${due} hb` : 'Takde tarikh' };
    if (!due) return { k: 'nodate', label: 'Takde tarikh' };
    const day = Number(todayStr().slice(8, 10));
    if (due < day) return { k: 'overdue', label: commitKind(x.c) === 'income' ? 'Belum rekod' : `Lambat ${day - due} hari` };
    if (due === day) return { k: 'today', label: 'Hari ni' };
    return { k: 'upcoming', label: due - day === 1 ? 'Esok' : `${due - day} hari lagi` };
  }
  function monthCommitments(m) {
    const bal = balances();
    return (data.commitments || []).filter((c) => c.active !== false &&
      (!c.start_month || String(c.start_month) <= m) && (!c.end_month || String(c.end_month) >= m))
      .map((c) => {
        const txs = (data.transactions || []).filter((t) => t.commitment_id === c.id && payMonth(t) === m)
          .sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const paid = round2(txs.reduce((n, t) => n + num(t.amount), 0));
        let x;
        if (flexPay(c)) {
          const owed = commitAmount(c, bal) || 0;
          // Past months close once anything was paid; the current month stays open until the balance is cleared.
          const done = txs.length > 0 && (m < todayStr().slice(0, 7) || owed < 0.01);
          x = { c, txs, paid, owed, flex: true, partial: txs.length > 0 && !done, tx: done ? txs[txs.length - 1] : null, amount: done ? paid : owed };
        } else if (partPay(c)) {
          const target = num(c.amount);
          const owed = round2(Math.max(0, target - paid));
          const done = txs.length > 0 && (m < todayStr().slice(0, 7) || owed < 0.01);
          x = { c, txs, paid, owed, target, flex: true, partial: txs.length > 0 && !done, tx: done ? txs[txs.length - 1] : null, amount: done ? paid : owed };
        } else {
          const tx = txs[0];
          x = { c, txs, paid, tx, amount: tx ? num(tx.amount) : commitAmount(c, bal) };
        }
        x.status = commitStatus(x, m);
        return x;
      })
      .sort((a, b) => (num(a.c.due_day) || 99) - (num(b.c.due_day) || 99));
  }

  /* Auto debit: a fixed-amount commitment marked "auto" records itself once its due day arrives this month.
     The id is fixed per commitment and month, so two devices (or a reload) never record it twice. */
  const same2 = (a, b) => Math.abs(num(a) - num(b)) < 0.005;
  function autoPayOps() {
    const today = todayStr(), m = today.slice(0, 7), day = Number(today.slice(8, 10));
    const [y, mo] = m.split('-').map(Number);
    const dim = new Date(y, mo, 0).getDate();
    const ops = [];
    (data.commitments || []).forEach((c) => {
      if (c.active === false || !isOn(c.auto)) return;
      const kind = commitKind(c), amt = num(c.amount), due = Math.min(num(c.due_day), dim);
      if (kind === 'income' || !(amt > 0) || !due || !c.account_id || day < due) return;
      if ((c.start_month && String(c.start_month) > m) || (c.end_month && String(c.end_month) < m)) return;
      if (kind === 'transfer' && !c.to_account_id) return;
      const id = `auto_${c.id}_${m}`;
      if ((data.transactions || []).some((t) => t.id === id || (t.commitment_id === c.id && payMonth(t) === m))) return;
      ops.push({ op: 'upsert', tab: 'Transactions', row: {
        id, date: `${m}-${String(due).padStart(2, '0')}`, type: kind, amount: amt,
        account_id: c.account_id, to_account_id: kind === 'transfer' ? c.to_account_id : '',
        category_id: kind === 'transfer' ? '' : (c.category_id || ''), commitment_id: c.id,
        note: `${c.name} (auto debit)`, source: 'auto'
      } });
    });
    return ops;
  }

  /* ---------- writes: optimistic + queued ---------- */
  function applyLocal(op) {
    const key = TAB_KEY[op.tab];
    const arr = data[key] || (data[key] = []);
    const i = arr.findIndex((r) => r.id === op.row.id);
    if (op.op === 'delete') { if (i >= 0) arr.splice(i, 1); return; }
    if (i >= 0) arr[i] = Object.assign({}, arr[i], op.row);
    else arr.push(Object.assign({ created_at: new Date().toISOString() }, op.row));
  }
  function commit(ops, msg) {
    ops.forEach(applyLocal);
    reindex();
    if (!cfg || !cfg.demo) { queue.push(...ops); save(LS.queue, queue); }
    save(LS.data, data);
    render();
    if (msg) toast(msg);
    sync();
  }

  /* ---------- network ---------- */
  async function post(body) {
    const res = await fetch(cfg.url, { method: 'POST', body: JSON.stringify(Object.assign({ token: cfg.token }, body)) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'Ralat server');
    return j;
  }

  async function sync() {
    if (!cfg || cfg.demo || syncing) return;
    if (!navigator.onLine) { setSync(); return; }
    syncing = true; setSync();
    const conn = cfg;
    try {
      // Send everything in this one run: a second sync() in parallel could send a batch twice or drop one.
      while (queue.length) {
        const batch = queue.slice(0, 50);
        await post({ action: 'ops', ops: batch });
        if (cfg !== conn) return; // disconnected while waiting
        queue = queue.slice(batch.length);
        save(LS.queue, queue);
      }
      await flushCukai(conn);
      if (cfg !== conn) return;
      const mark = cukaiMark, keep = data && data.cukai;
      const j = await post({ action: 'bootstrap' });
      if (cfg !== conn) return;
      data = j.data;
      if (mark !== cukaiMark && keep) data.cukai = keep; // a receipt was saved while this was loading, so this list is older
      queue.forEach(applyLocal);
      cukaiQ.forEach(applyCukai);
      reindex();
      const auto = autoPayOps();
      if (auto.length) { auto.forEach(applyLocal); reindex(); queue.push(...auto); save(LS.queue, queue); }
      save(LS.data, data);
      syncError = '';
      lastSync = new Date().toTimeString().slice(0, 5);
      render();
    } catch (e) {
      if (cfg === conn) syncError = String(e.message || e);
    } finally {
      syncing = false; setSync();
      // Anything added while this run was busy goes out in the next one. A refused Cukai change waits for its retry button.
      if ((queue.length || (cukaiQ.length && !cukaiErr)) && !syncError && navigator.onLine) setTimeout(sync, 0);
    }
  }

  const waiting = () => queue.length + cukaiQ.length;
  function setSync() {
    const el = $('#syncState');
    if (!el) return;
    el.className = 'sync-state';
    let label = lastSync ? `Updated ${lastSync}` : 'Sync';
    if (cfg && cfg.demo) label = 'Demo';
    else if (syncing) { label = 'Sync...'; el.classList.add('pending'); }
    else if (!navigator.onLine) { label = waiting() ? `${waiting()} tunggu sync` : 'Offline'; el.classList.add('pending'); }
    else if (syncError) { label = 'Sync fail'; el.classList.add('error'); }
    else if (waiting()) { label = `${waiting()} tunggu sync`; el.classList.add('pending'); }
    el.innerHTML = `<span class="dot"></span>${label}`;
    el.title = syncError || '';
  }

  /* ---------- views ---------- */
  const TITLES = { home: 'Ringkasan', plan: 'Budget', tx: 'Transaksi', accounts: 'Akaun', trend: 'Overview', cukai: 'Cukai' };
  const isCurMonth = (m) => m === todayStr().slice(0, 7);
  /* A month counts as having data only when transactions span most of it; partial months are not used for comparisons. */
  function monthHasData(m) {
    const ds = (data.transactions || []).map((t) => String(t.date)).filter((d) => d.slice(0, 7) === m).sort();
    if (!ds.length) return false;
    if (isCurMonth(m)) return true;
    const [y, mo] = m.split('-').map(Number);
    const dim = new Date(y, mo, 0).getDate();
    const span = Number(ds[ds.length - 1].slice(8, 10)) - Number(ds[0].slice(8, 10)) + 1;
    return span / dim >= 0.6;
  }
  const shortMonth = (m) => MON_S[Number(m.slice(5, 7)) - 1];
  const fmtShort = (n) => { const a = Math.abs(n); const s = n < 0 ? '-' : ''; return a >= 1000 ? `${s}RM${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : `${s}RM${Math.round(a)}`; };
  const setting = (k, d) => { const v = data.settings && data.settings[k]; return v === undefined || v === null || v === '' ? d : v; };

  function savingsOf(m) {
    return monthTx(m).filter((t) => t.type === 'transfer' && (idx.acc[t.to_account_id] || {}).group === 'invest').reduce((n, t) => n + num(t.amount), 0);
  }
  function deltaPill(cur, prev, upIsGood, onHero) {
    if (!prev || Math.abs(prev) < 0.01) return '';
    const pct = ((cur - prev) / Math.abs(prev)) * 100;
    if (!isFinite(pct)) return '';
    const up = pct >= 0;
    const good = up === upIsGood;
    return `<span class="pill ${onHero ? '' : (good ? 'good' : 'bad')}">${up ? '▲' : '▼'} ${Math.abs(pct).toFixed(0)}%</span>`;
  }
  // Spend vs budget with a marker where spending should be by today; amber when running ahead, red when over.
  function paceBar(spent, budget, frac) {
    const pct = budget ? Math.min(100, (spent / budget) * 100) : 0;
    const mark = Math.min(100, Math.max(0, frac * 100));
    const state = budget && spent > budget ? 'over' : budget && spent > budget * frac * 1.05 ? 'ahead' : '';
    return `<div class="pace ${state}" role="img" aria-label="Belanja ${Math.round(pct)}% budget, sepatutnya ${Math.round(mark)}% setakat hari ni"><i style="width:${pct}%"></i><u style="left:${mark}%"></u></div>`;
  }
  function render() {
    document.body.classList.toggle('private', !!ui.private);
    $('#privacyBtn').innerHTML = icon(ui.private ? 'eyeOff' : 'eye');
    const view = $('#view');
    const app = $('#app');
    if (!cfg || !data) { app.classList.add('setup-mode'); app.classList.remove('on-hero'); $('#pageTitle').textContent = 'baki.'; view.innerHTML = setupView(); bindSetup(); return; }
    app.classList.remove('setup-mode');
    if (!TITLES[ui.tab]) ui.tab = 'home';
    const navTab = ui.tab === 'trend' || ui.tab === 'cukai' ? 'home' : ui.tab;
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === navTab));
    app.dataset.tab = ui.tab;
    app.classList.toggle('on-hero', ['home', 'accounts', 'trend'].includes(ui.tab)); // these open with the blue header
    $('#pageTitle').textContent = TITLES[ui.tab];
    const ml = $('#monthLabel');
    ml.textContent = `${shortMonth(ui.month)} ${ui.month.slice(0, 4)}`;
    ml.disabled = isCurMonth(ui.month);
    ml.title = ml.disabled ? '' : 'Balik ke bulan ni';
    const v = { home: homeView, trend: trendView, cukai: cukaiView, plan: planView, tx: txView, accounts: accountsView }[ui.tab];
    // A background sync redraws the page: keep the cursor in the search box if someone is typing there.
    const typing = document.activeElement && document.activeElement.id === 'txSearch' ? document.activeElement.selectionStart : null;
    view.innerHTML = v();
    if (typing !== null) { const f = $('#txSearch'); if (f) { f.focus(); try { f.setSelectionRange(typing, typing); } catch (err) { /* type=search */ } } }
    setSync();
    save(LS.ui, { tab: ui.tab, private: ui.private, lastAccount: ui.lastAccount });
  }

  function sectionHead(_name, title, sub, aside) {
    return `<div class="section-head"><div><h2>${title}</h2></div>${aside || ''}</div>`;
  }

  function homeView() {
    const m = ui.month, pm = shiftMonth(m, -1);
    const s = monthStats(m), p = monthStats(pm), pHas = monthHasData(pm);
    const b = balances();
    const budgetTotal = categories('expense').reduce((n, c) => n + num(c.budget), 0);
    const [y, mo] = m.split('-').map(Number);
    const dim = new Date(y, mo, 0).getDate();
    const cur = isCurMonth(m);
    const day = cur ? Number(todayStr().slice(8, 10)) : dim;
    const credit = accounts().filter((a) => a.group === 'credit');
    const owed = credit.reduce((n, a) => n + Math.max(0, -(b[a.id] || 0)), 0);
    const lim = credit.reduce((n, a) => n + num(a.credit_limit), 0);
    const commits = monthCommitments(m);
    const outs = commits.filter((x) => commitKind(x.c) !== 'income');
    // Bills still to come this month (auto debit included) are already spoken for, so they leave the spendable figure.
    const billsLeft = outs.filter((x) => commitKind(x.c) === 'expense' && x.status.k !== 'paid')
      .reduce((n, x) => n + (x.partial ? x.owed : (x.amount || 0)), 0);
    const remain = budgetTotal - s.expense - billsLeft;
    const perDay = remain / Math.max(1, dim - day + 1);
    const paidN = outs.filter((x) => x.status.k === 'paid').length;
    const pending = commits.filter((x) => x.status.k !== 'paid');
    const saving = savingsOf(m);
    const recent = monthTx(m).slice(0, 6);

    const instal = (data.commitments || []).filter((c) => c.active !== false && commitKind(c) === 'expense')
      .map(installmentOf).filter(Boolean).filter((x) => x.left > 0);
    const instalOwed = instal.reduce((n, x) => n + x.owed, 0);
    const spentPct = budgetTotal ? Math.round((s.expense / budgetTotal) * 100) : 0;
    const usePct = lim ? Math.round((owed / lim) * 100) : 0;

    const net = s.income - s.expense;
    const daysLeft = cur ? dim - day + 1 : 0;
    const dueOut = outs.filter((x) => x.status.k !== 'paid');
    const dueSum = dueOut.reduce((n, x) => n + (x.partial ? x.owed : (x.amount || 0)), 0);
    const next = dueOut[0];
    const nextDay = next && num(next.c.due_day);
    const nextAmt = next ? (next.partial ? next.owed : next.amount) : null;
    const hasBudget = budgetTotal > 0;
    const heroVal = hasBudget ? remain : net;

    return `
      <section class="hero home-hero">
        <div class="hh-label ${hasBudget && remain < 0 ? 'over' : ''}">${hasBudget ? (remain >= 0 ? 'Boleh belanja' : 'Lebih budget') : 'Baki bulan ni'}</div>
        <div class="hh-big money">${hasBudget ? fmt(Math.abs(heroVal)) : fmt(heroVal)}</div>
        <div class="hh-sub">${hasBudget
          ? (remain >= 0 ? (cur ? `${money(perDay)} sehari, ${daysLeft} hari lagi` : `dari budget ${money(budgetTotal)}`) : `dari budget ${money(budgetTotal)}`)
          : 'Masuk tolak keluar'}</div>
        ${hasBudget && billsLeft > 0 ? `<div class="hh-note">Dah tolak bil belum bayar ${money(billsLeft)}</div>` : ''}
        ${hasBudget ? paceBar(s.expense, budgetTotal, cur ? day / dim : 1) : ''}
        <div class="hh-row">
          <div><span>Masuk</span><b class="money hc-in">${fmt(s.income)}</b></div>
          <div><span>Keluar</span><b class="money hc-out">${fmt(s.expense)}</b>${pHas ? deltaPill(s.expense, p.expense, false, true) : ''}</div>
        </div>
      </section>

      ${outs.length ? `<div class="section">
        ${sectionHead('', 'Bil seterusnya', '', `<button class="link-btn" data-act="tab" data-tab="plan">Semua</button>`)}
        ${next ? `<button class="next-bill st-${next.status.k}" data-act="pay" data-id="${esc(next.c.id)}">
          <span class="nb-date">${nextDay ? `<strong>${nextDay}</strong><span>${esc(DAYS[new Date(y, mo - 1, nextDay).getDay()].slice(0, 3))}</span>` : '<strong>·</strong>'}</span>
          <span class="nb-main"><span class="nb-name">${esc(next.c.name)}</span><span class="nb-status">${esc(next.status.label)}</span></span>
          <span class="nb-amt money">${nextAmt === null || nextAmt === undefined ? '<span class="faint">Isi jumlah</span>' : fmt(nextAmt)}</span>
        </button>
        <div class="nb-foot"><span>Bil ${paidN}/${outs.length} settle</span><span>${dueOut.length > 1 ? `${dueOut.length - 1} lagi, ` : ''}<b class="money">${fmt(dueSum)}</b> belum bayar</span></div>
        <div class="bar ok nb-bar"><i style="width:${outs.length ? (paidN / outs.length) * 100 : 0}%"></i></div>`
        : `<div class="empty">Semua bil ${esc(monthLabel(m))} dah settle.</div>`}
      </div>` : ''}

      <div class="home-tiles">
        ${credit.length ? `<button class="tile" data-act="tab" data-tab="accounts">
          <span class="tl-label">Card & PayLater</span><b class="money neg">${fmt(owed)}</b>
          <span class="bar ${usePct >= 80 ? 'over' : ''}"><i style="width:${Math.min(100, usePct)}%"></i></span>
          <small>${lim ? `${usePct}% limit` : `${credit.length} akaun`}</small></button>` : ''}
        ${instal.length ? `<button class="tile" data-act="tab" data-tab="accounts">
          <span class="tl-label">Ansuran</span><b class="money">${fmt(instalOwed)}</b>
          <span class="bar ok"><i style="width:${Math.min(100, instal.reduce((n, x) => n + x.done, 0) / Math.max(1, instal.reduce((n, x) => n + x.done + x.owed, 0)) * 100)}%"></i></span>
          <small>${instal.length} loan</small></button>` : ''}
        <button class="tile" data-act="tab" data-tab="trend">
          <span class="tl-label">Net bulan ni</span><b class="money ${net >= 0 ? 'pos' : 'neg'}">${fmt(net, true)}</b>
          <small>${pHas ? `Lepas ${fmt(p.income - p.expense, true)}` : ''}</small></button>
        <button class="tile" data-act="tab" data-tab="trend">
          <span class="tl-label">Saving</span><b class="money">${fmt(saving)}</b>
          <small>${pHas ? `Lepas ${fmt(savingsOf(pm))}` : ''}</small></button>
      </div>

      ${incomeSources(m)}

      <div class="section">
          ${sectionHead('', 'Transaksi terkini', '', `<button class="link-btn" data-act="tab" data-tab="tx">Semua</button>`)}
          ${recent.length ? `<div class="list">${recent.slice(0, 4).map(txRow).join('')}</div>`
            : `<div class="empty">Belum ada transaksi ${esc(monthLabel(m))} lagi.<br><button class="btn" data-act="add" style="width:auto;display:inline-flex;padding:10px 18px">Tambah transaksi</button></div>`}
      </div>

      <button class="trend-link" data-act="tab" data-tab="trend">${icon('trend')}<span>Overview tahunan</span>${icon('chevR')}</button>
      <button class="trend-link" data-act="tab" data-tab="cukai">${icon('receipt')}<span>Cukai content</span>${cukaiBadge()}${icon('chevR')}</button>`;
  }

  /* Where this month's money came in from: income grouped by category, with the accounts it landed in. */
  function incomeByCat(m) {
    const by = {};
    monthTx(m).filter((t) => t.type === 'income').forEach((t) => {
      const k = t.category_id || '';
      const e = by[k] || (by[k] = { id: k, sum: 0, n: 0, accs: {}, txs: [] });
      e.sum += num(t.amount); e.n += 1; e.txs.push(t);
      e.accs[t.account_id] = (e.accs[t.account_id] || 0) + num(t.amount);
    });
    return Object.values(by).sort((a, b) => b.sum - a.sum);
  }
  function incomeSources(m) {
    const list = incomeByCat(m);
    if (!list.length) return '';
    const total = list.reduce((n, e) => n + e.sum, 0);
    return `<div class="section">
      ${sectionHead('', 'Duit masuk dari mana', '', `<span class="aside money">${fmt(total)}</span>`)}
      <div class="list src-list">${list.map((e) => {
        const c = idx.cat[e.id];
        const pct = total ? Math.round((e.sum / total) * 100) : 0;
        const accs = Object.keys(e.accs).sort((a, b) => e.accs[b] - e.accs[a]).map((id) => (idx.acc[id] || {}).name || '?');
        return `<button class="row src-row" data-act="income-src" data-id="${esc(e.id)}">
          <span class="row-ico">${esc(c ? c.icon : '•')}</span>
          <span class="row-main"><span class="t">${esc(c ? c.name : 'Tanpa kategori')}</span>
            <span class="s">${e.n} kali, masuk ${esc(accs.slice(0, 2).join(', '))}${accs.length > 2 ? ` +${accs.length - 2}` : ''}</span>
            <span class="bar ok"><i style="width:${Math.max(2, pct)}%"></i></span></span>
          <span class="row-amt pos"><span class="money">${fmt(e.sum)}</span><small>${pct}%</small></span>
        </button>`;
      }).join('')}</div>
    </div>`;
  }
  function openIncomeSrcSheet(id) {
    const e = incomeByCat(ui.month).find((x) => x.id === id);
    if (!e) return;
    const c = idx.cat[id];
    const accs = Object.keys(e.accs).sort((a, b) => e.accs[b] - e.accs[a]);
    openSheet(`${sheetHead(`${c ? c.icon + ' ' : ''}${c ? c.name : 'Tanpa kategori'}`)}
      <div class="note-box"><div style="font-size:12.5px">Duit masuk ${esc(monthLabel(ui.month))}</div>
        <div style="font-size:28px;font-weight:800" class="money pos">${fmt(e.sum)}</div>
        ${accs.map((a) => `<div>${esc((idx.acc[a] || {}).name || '?')}: <b class="money">${fmt(e.accs[a])}</b></div>`).join('')}</div>
      <div class="field-label" style="margin-top:16px"><span>${e.n} transaksi</span></div>
      <div class="list">${e.txs.map(txRow).join('')}</div>`, (sh) => {
      sh.addEventListener('click', (ev) => {
        const r = ev.target.closest('[data-act="edit-tx"]');
        if (r) { const t = data.transactions.find((x) => x.id === r.dataset.id); if (t) openTxSheet({ tx: t }); }
      });
    });
  }

  /* Instalment progress: any active expense commitment with both start_month and end_month. */
  const monthsBetween = (a, b) => { const [ay, am] = a.split('-').map(Number); const [by, bm] = b.split('-').map(Number); return (by - ay) * 12 + (bm - am); };
  function installmentOf(c) {
    const start = String(c.start_month || '').slice(0, 7), end = String(c.end_month || '').slice(0, 7);
    const amt = num(c.amount);
    if (!/^\d{4}-\d{2}$/.test(start) || !/^\d{4}-\d{2}$/.test(end) || !amt || end < start) return null;
    const total = monthsBetween(start, end) + 1;
    const cur = todayStr().slice(0, 7);
    const day = Number(todayStr().slice(8, 10));
    const due = num(c.due_day);
    // Months before this one are treated as paid (auto debit). This month counts once recorded or once the due day has passed.
    let paid = Math.max(0, Math.min(total, monthsBetween(start, cur)));
    let thisMonth = false;
    if (cur >= start && cur <= end) {
      const tx = (data.transactions || []).some((t) => t.commitment_id === c.id && payMonth(t) === cur);
      if (tx || (due && day >= due)) { paid += 1; thisMonth = true; }
    }
    paid = Math.min(total, paid);
    let left = total - paid, owedReal = null, finish = end;
    // Linked loan account: the real balance wins over the schedule (rescheduled loans drift from it).
    const loan = c.to_account_id && idx.acc[c.to_account_id];
    if (loan && loan.group === 'borrowed') {
      owedReal = Math.max(0, -(balances()[loan.id] || 0));
      left = Math.max(0, Math.ceil((owedReal - 1) / amt)); // sen-level leftovers (e.g. RM0.84) are not an extra month
      paid = Math.max(0, total - left);
      const from = thisMonth || cur < start ? shiftMonth(cur < start ? start : cur, cur < start ? 0 : 1) : cur;
      finish = left ? shiftMonth(from, left - 1) : cur;
    }
    const nextMonth = left ? (thisMonth || cur < start ? shiftMonth(cur < start ? start : cur, cur < start ? 0 : 1) : cur) : null;
    return { c, start, end, finish, amt, total, paid, left, pct: (paid / total) * 100, owed: owedReal !== null ? round2(owedReal) : round2(left * amt), done: round2(paid * amt), nextMonth, due, real: owedReal !== null };
  }
  function spanLabel(n) {
    const y = Math.floor(n / 12), mo = n % 12;
    return [y ? `${y} thn` : '', mo ? `${mo} bln` : ''].filter(Boolean).join(' ') || '0 bln';
  }
  function installmentsPanel() {
    const list = (data.commitments || []).filter((c) => c.active !== false && commitKind(c) === 'expense')
      .map(installmentOf).filter(Boolean).filter((x) => x.left > 0).sort((a, b) => b.owed - a.owed);
    if (!list.length) return '';
    const total = list.reduce((n, x) => n + x.owed, 0);
    return `<div class="section">
      ${sectionHead('Ansuran', 'Progress loan', '', `<span class="aside money">${fmt(total)}</span>`)}
      <div class="list loan-list">${list.map((x) => {
        const acc = idx.acc[x.c.to_account_id] && idx.acc[x.c.to_account_id].logo ? idx.acc[x.c.to_account_id] : idx.acc[x.c.account_id];
        const [ny, nm] = x.nextMonth ? x.nextMonth.split('-').map(Number) : [0, 0];
        const next = x.nextMonth ? `${x.due ? `${x.due} ` : ''}${MON_S[nm - 1]}` : '';
        const endLbl = `${MON_S[+x.finish.slice(5) - 1]} ${x.finish.slice(0, 4)}`;
        return `<div class="row loan-row">
          ${accMono(acc)}
          <span class="row-main"><span class="t">${esc(x.c.name)}</span>
            <span class="s">${x.paid}/${x.total} bln, habis ${endLbl}</span>
            <span class="bar ok"><i style="width:${Math.min(100, x.pct)}%"></i></span></span>
          <span class="row-amt"><span class="money">${fmt(x.owed)}</span><small>${next ? `${esc(next)}, ` : ''}${fmtShort(x.amt)}</small></span>
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  function timelineHtml(m, items) {
    const groups = {};
    items.forEach((x) => { const k = num(x.c.due_day) || 0; (groups[k] = groups[k] || []).push(x); });
    const today = todayStr();
    const keys = Object.keys(groups).map(Number).sort((a, b) => (a || 99) - (b || 99));
    return `<div class="tl">${keys.map((d) => {
      let dateCol = '<strong>·</strong><span>Takde tarikh</span>';
      let isToday = false;
      if (d) {
        const [y, mo] = m.split('-').map(Number);
        dateCol = `<strong>${d}</strong><span>${DAYS[new Date(y, mo - 1, d).getDay()].slice(0, 3)}</span>`;
        isToday = `${m}-${String(d).padStart(2, '0')}` === today;
      }
      return `<div class="tl-day ${isToday ? 'today' : ''}"><div class="tl-date">${dateCol}</div>
        <div class="tl-items">${groups[d].map(tlItem).join('')}</div></div>`;
    }).join('')}</div>`;
  }

  function tlItem(x) {
    const { c, tx, status } = x;
    const kind = commitKind(c);
    const from = idx.acc[c.account_id], to = idx.acc[c.to_account_id];
    let route = '';
    if (kind === 'transfer') route = `${from ? from.name : '?'} → ${to ? to.name : '?'}`;
    else if (kind === 'income') route = from ? `Masuk ${from.name}` : 'Pendapatan';
    else route = from ? from.name : ((idx.cat[c.category_id] || {}).name || '');
    const amt = x.amount === null ? `<span class="faint">${kind === 'income' ? 'Ikut gaji' : 'Isi jumlah'}</span>` : money(x.amount, kind === 'income', kind === 'income' ? 'pos' : '');
    const edit = tx && !x.flex;
    return `<button class="tl-item st-${status.k}" data-act="${edit ? 'edit-tx' : 'pay'}" data-id="${esc(edit ? tx.id : c.id)}">
      <span class="tl-dot">${status.k === 'paid' ? icon('check') : ''}</span>
      <span class="row-main"><span class="t">${esc(c.name)}</span><span class="s">${esc(route)}</span></span>
      <span class="row-amt">${amt}<small class="tl-status">${esc(status.label)}</small></span>
    </button>`;
  }

  function txRow(t) {
    const cat = idx.cat[t.category_id];
    const acc = idx.acc[t.account_id];
    const to = idx.acc[t.to_account_id];
    let ico = cat ? cat.icon : '•', title = t.note || (cat ? cat.name : TX_LABEL[t.type]), sub = acc ? acc.name : '';
    let cls = '', sign = '';
    if (t.type === 'expense') { sign = '-'; cls = 'neg'; }
    if (t.type === 'income') { cls = 'pos'; sign = '+'; }
    if (t.type === 'transfer') { ico = '⇄'; title = t.note || `Pindah ke ${to ? to.name : '?'}`; sub = `${acc ? acc.name : '?'} → ${to ? to.name : '?'}`; cls = 'xfer'; }
    if (t.type === 'adjust') { ico = '⚖️'; title = t.note || 'Pelarasan baki'; sign = num(t.amount) >= 0 ? '+' : '-'; cls = 'faint'; }
    if (cat && t.note && t.type !== 'transfer') sub = `${cat.name}, ${sub}`;
    return `<button class="row" data-act="edit-tx" data-id="${esc(t.id)}">
      <span class="row-ico">${esc(ico)}</span>
      <span class="row-main"><span class="t">${esc(title)}</span><span class="s">${esc(sub)}</span></span>
      <span class="row-amt ${cls}"><span class="money">${sign}RM${fmtAbs(num(t.amount))}</span><small>${esc(dayLabel(String(t.date)).split(', ')[1])}</small></span>
    </button>`;
  }

  /* ---------- overview tahunan ---------- */
  /* Totals from before the app existed sit in the Settings tab, 12 amounts split by "|" from Januari:
     "sejarah_<tahun>_<id kategori>" = duit masuk, "belanja_<tahun>_<id kategori>" = belanja, "belanja_<tahun>_simpan" = saving.
     "sejarah_<tahun>_nota" says what is still missing. Months with real transactions win. */
  const PAST_GROUP = 'Tunai, kad & e-wallet';
  const PAST_CAT = { // money that left the bank account without saying what it was spent on
    tunai: { name: 'Duit tunai (ATM)', icon: '🏧', group: PAST_GROUP },
    kad: { name: 'Bayar kad kredit', icon: '💳', group: PAST_GROUP },
    ewallet: { name: 'Topup e-wallet', icon: '📲', group: PAST_GROUP }
  };
  const ovCat = (id) => idx.cat[id] || PAST_CAT[id] || {};
  function pastYears() {
    const out = {};
    Object.keys((data && data.settings) || {}).forEach((k) => {
      const hit = /^(sejarah|belanja)_(\d{4})_(.+)$/.exec(k);
      if (!hit) return;
      const y = out[hit[2]] = out[hit[2]] || { in: {}, out: {}, note: '' };
      if (hit[3] === 'nota') y.note = String(data.settings[k]);
      else y[hit[1] === 'belanja' ? 'out' : 'in'][hit[3]] = String(data.settings[k]).split('|').map((v) => num(v.trim()));
    });
    return out;
  }
  function yearStats(year, past) {
    const old = past[year] || { in: {}, out: {}, note: '' };
    const now = todayStr().slice(0, 7);
    const months = MON_S.map((_, i) => {
      const m = `${year}-${String(i + 1).padStart(2, '0')}`;
      const s = monthStats(m);
      const x = { m, income: s.income, expense: s.expense, cats: s.cats, saving: savingsOf(m), tx: monthTx(m).length, partial: m === now };
      const fill = (rows, k) => Object.keys(rows).forEach((c) => {
        const v = num(rows[c][i]);
        if (v && c === 'simpan') x.saving += v;
        else if (v) { x[k] += v; x.cats[c] = (x.cats[c] || 0) + v; }
      });
      if (!x.income) fill(old.in, 'income');
      if (!x.expense) fill(old.out, 'expense');
      x.income = round2(x.income); x.expense = round2(x.expense);
      x.has = !!(x.income || x.expense);
      x.net = round2(x.income - x.expense);
      return x;
    });
    const sum = (k) => round2(months.reduce((n, x) => n + x[k], 0));
    const y = { year, months, note: old.note, income: sum('income'), expense: sum('expense'), saving: sum('saving'), has: months.some((x) => x.has) };
    // Without spending records for a month, "masuk tolak keluar" would look far better than it was, so the year shows income only.
    y.whole = y.has && !months.some((x) => x.income && !x.expense && !x.partial);
    y.net = round2(y.income - y.expense);
    return y;
  }
  const fmtK = (n, sign) => (sign && n > 0 ? '+' : '') + fmtShort(n);

  function yearChart(y, sel) {
    const top = Math.max(1, ...y.months.map((x) => x.income)), low = Math.max(0, ...y.months.map((x) => x.expense));
    const size = low ? 176 : 132, px = size / (top + low);
    const raw = Math.max(top, low) / 2, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [5, 2, 1].map((k) => k * mag).find((v) => v <= raw) || mag;
    const lines = (max, dir) => { const out = []; for (let v = step; v <= max; v += step) out.push(`<i class="yc-line" style="top:${(top - dir * v) * px}px"><b>${v >= 1000 ? `${round2(v / 1000)}k` : v}</b></i>`); return out.join(''); };
    return `<div class="yc" role="group" aria-label="Duit masuk dan keluar ikut bulan, ${y.year}">
      <div class="yc-grid" style="height:${size}px" aria-hidden="true">${lines(top, 1)}<i class="yc-line zero" style="top:${top * px}px"></i>${lines(low, -1)}</div>
      ${y.months.map((x) => `<button class="yc-col ${x.m === sel ? 'on' : ''}" data-act="ov-month" data-m="${x.m}" ${x.has ? '' : 'disabled'} aria-pressed="${x.m === sel}" aria-label="${esc(monthLabel(x.m))}: ${x.has ? `masuk ${fmt(x.income)}, ${x.expense ? `keluar ${fmt(x.expense)}` : 'belanja tiada rekod'}` : 'tiada rekod'}">
        <span class="yc-plot" style="height:${size}px">${x.income ? `<i class="in" style="top:${(top - x.income) * px}px;height:${x.income * px}px"></i>` : ''}${x.expense ? `<i class="out" style="top:${top * px}px;height:${x.expense * px}px"></i>` : ''}</span>
        <em>${shortMonth(x.m)}</em></button>`).join('')}
    </div>`;
  }

  // Ranked rows with a bar each: where the money went, or where it came from.
  function shareList(rows, total, cls) {
    return `<div class="list">${rows.map((r) => {
      const pct = total ? Math.round((r.sum / total) * 100) : 0;
      return `<div class="row src-row"><span class="row-ico">${esc(r.icon)}</span>
        <span class="row-main"><span class="t">${esc(r.name)}</span><span class="bar ${cls}"><i style="width:${Math.max(2, pct)}%"></i></span></span>
        <span class="row-amt"><span class="money">${fmt(r.sum)}</span><small>${pct < 1 ? 'bawah 1%' : `${pct}%`}</small></span></div>`;
    }).join('')}</div>`;
  }

  function trendView() {
    const past = pastYears();
    const thisYear = todayStr().slice(0, 4);
    const years = [...new Set([thisYear, ...Object.keys(past), ...(data.transactions || []).map((t) => String(t.date).slice(0, 4))])]
      .filter((y) => /^\d{4}$/.test(y) && y <= thisYear).sort();
    const all = years.map((y) => yearStats(y, past)).filter((y) => y.has || y.year === thisYear);
    const at = Math.max(0, all.findIndex((y) => y.year === (ui.ovYear || ui.month.slice(0, 4))));
    const y = all[at], before = all[at - 1], after = all[at + 1];
    const withData = y.months.filter((x) => x.has);
    const cur = withData.find((x) => x.m === (ui.ovMonth || ui.month)) || withData[withData.length - 1];
    const full = withData.filter((x) => !x.partial), base = full.length ? full : withData;
    const avg = (k) => (base.length ? base.reduce((n, x) => n + x[k], 0) / base.length : 0);
    const ranked = base.slice().sort((a, b) => b.net - a.net), peak = withData.slice().sort((a, b) => b.income - a.income)[0];

    // Compare with last year only over the same finished months, and only when both years have spending too.
    const same = before && before.whole && y.whole && Number(before.year) === Number(y.year) - 1
      ? full.map((x) => [x, before.months[Number(x.m.slice(5)) - 1]]) : [];
    const canCompare = same.length > 0 && same.every(([, b]) => b.has);
    const spanOf = canCompare ? [...new Set(same.length < 12 ? [shortMonth(full[0].m), shortMonth(full[full.length - 1].m)] : [])].join('-') : '';
    const delta = (k, upGood) => {
      if (!canCompare) return '';
      const a = same.reduce((n, [x]) => n + x[k], 0), b = same.reduce((n, [, x]) => n + x[k], 0);
      const against = `${spanOf ? `${spanOf} ` : ''}${before.year}`;
      return b && Math.abs(a - b) / b < 0.005 ? `<small>Sama macam ${against}</small>` : `<small>${deltaPill(a, b, upGood, true)} dari ${against}</small>`;
    };

    const hero = `<section class="hero home-hero ov-hero">
        <div class="ov-top"><button class="ov-back" data-act="tab" data-tab="home">${icon('chevL')}Kembali</button>
          <div class="ov-year"><button data-act="ov-year" data-y="${before ? before.year : ''}" ${before ? '' : 'disabled'} aria-label="Tahun sebelum">${icon('chevL')}</button><b>${y.year}</b><button data-act="ov-year" data-y="${after ? after.year : ''}" ${after ? '' : 'disabled'} aria-label="Tahun selepas">${icon('chevR')}</button></div></div>
        ${y.whole || !y.has ? `
          <div class="hh-label ${y.net < 0 ? 'over' : ''}">${y.net < 0 ? 'Belanja lebih dari masuk' : 'Baki bersih'}</div>
          <div class="hh-big money">${fmt(y.net, true)}</div>
          <div class="hh-sub">Masuk tolak keluar${y.year === thisYear ? ', setakat hari ni' : ''}</div>
          <div class="hh-row"><div><span>Masuk</span><b class="money">${fmt(y.income)}</b>${delta('income', true)}</div>
            <div><span>Keluar</span><b class="money">${fmt(y.expense)}</b>${delta('expense', false)}</div></div>` : `
          <div class="hh-label">Duit masuk</div>
          <div class="hh-big money">${fmt(y.income)}</div>
          <div class="hh-sub">${y.expense ? 'Rekod belanja belum lengkap' : 'Rekod belanja belum ada'}</div>
          <div class="hh-row"><div><span>Purata sebulan</span><b class="money">${fmt(avg('income'))}</b></div>
            <div><span>Paling tinggi, ${shortMonth(peak.m)}</span><b class="money">${fmt(peak.income)}</b></div></div>`}
      </section>`;
    if (!cur) return `${hero}<div class="section"><div class="empty">Belum ada transaksi tahun ni.</div></div>${all.length > 1 ? yearRows(all, y) : ''}`;

    const spend = {}, earn = {};
    y.months.forEach((x) => Object.keys(x.cats).forEach((id) => {
      const c = ovCat(id);
      if (c.kind === 'income') earn[id] = (earn[id] || 0) + x.cats[id];
      else { const g = c.group || 'Lifestyle'; spend[g] = (spend[g] || 0) + x.cats[id]; }
    }));
    const byGroup = EXP_GROUPS.concat([[PAST_GROUP, '💳']]).filter(([g]) => spend[g]).map(([g, ic]) => ({ name: g, icon: ic, sum: spend[g] })).sort((a, b) => b.sum - a.sum);
    const bySource = Object.keys(earn).map((id) => ({ name: (idx.cat[id] || {}).name || 'Tanpa kategori', icon: (idx.cat[id] || {}).icon || '•', sum: earn[id] })).sort((a, b) => b.sum - a.sum);

    const others = full.filter((x) => x.m !== cur.m && x.expense);
    const catRows = Object.keys(Object.assign({}, PAST_CAT, idx.cat)).filter((id) => ovCat(id).kind !== 'income').map((id) => ({
      c: ovCat(id), now: cur.cats[id] || 0, av: others.length ? others.reduce((n, x) => n + (x.cats[id] || 0), 0) / others.length : 0
    })).filter((r) => r.now).sort((a, b) => b.now - a.now).slice(0, 8);

    const line = (label, sub, val, cls) => `<div class="row"><span class="row-main"><span class="t">${label}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span><span class="row-amt ${cls || ''}"><span class="money">${val}</span></span></div>`;
    const span = `${base.length} bulan${full.length ? ' penuh' : ''}`;

    return `${hero}
      <div class="section"><div class="card">
        <div class="ov-read"><div class="card-head"><h3>${esc(monthLabel(cur.m))}</h3>${cur.tx ? `<button class="link-btn" data-act="ov-open" data-m="${cur.m}">Tengok transaksi</button>` : ''}</div>
          <div class="ov-nums"><div><span><i class="in"></i>Masuk</span><b class="money">${fmt(cur.income)}</b></div>
            ${cur.expense || y.whole ? `<div><span><i class="out"></i>Keluar</span><b class="money">${fmt(cur.expense)}</b></div>
            <div><span>Baki</span><b class="money ${cur.net < 0 ? 'neg' : 'pos'}">${fmt(cur.net, true)}</b></div>` : '<div class="wide"><span><i class="out"></i>Keluar</span><b class="faint">Belum ada rekod</b></div>'}</div></div>
        ${yearChart(y, cur.m)}
      </div></div>

      ${all.length > 1 ? yearRows(all, y) : ''}

      ${y.whole ? `<div class="section">${sectionHead('', `Ringkas ${y.year}`)}
        <div class="list ov-lines">
          ${line('Purata masuk sebulan', span, fmt(avg('income')))}
          ${line('Purata keluar sebulan', span, fmt(avg('expense')))}
          ${y.saving ? line('Saving', 'KWSP, ASNB dan pelaburan', fmt(y.saving)) : ''}
          ${ranked.length > 1 ? line('Bulan paling baik', esc(monthLabel(ranked[0].m)), fmt(ranked[0].net, true), ranked[0].net < 0 ? 'neg' : 'pos') + line('Bulan paling ketat', esc(monthLabel(ranked[ranked.length - 1].m)), fmt(ranked[ranked.length - 1].net, true), ranked[ranked.length - 1].net < 0 ? 'neg' : 'pos') : ''}
        </div></div>` : ''}

      <div class="grid-2">
        ${byGroup.length ? `<div class="section">${sectionHead('', 'Belanja ke mana', '', `<span class="aside money">${fmt(y.expense)}</span>`)}${shareList(byGroup, y.expense, '')}</div>` : ''}
        ${bySource.length ? `<div class="section">${sectionHead('', 'Duit masuk dari mana', '', `<span class="aside money">${fmt(y.income)}</span>`)}${shareList(bySource, y.income, 'ok')}</div>` : ''}
      </div>

      ${catRows.length ? `<div class="section">
        ${sectionHead('', others.length ? `${esc(monthLabel(cur.m))} vs purata` : `Belanja ${esc(monthLabel(cur.m))}`)}
        <div class="list ov-cats">${catRows.map((r) => {
          const d = r.av ? ((r.now - r.av) / r.av) * 100 : null;
          return `<div class="row"><span class="row-ico">${esc(r.c.icon)}</span>
            <span class="row-main"><span class="t">${esc(r.c.name)}</span>${others.length ? `<span class="s">${r.av ? `Purata <span class="money cukai-in">${fmt(r.av)}</span>` : 'Bulan lain takde'}</span>` : ''}</span>
            <span class="row-amt"><span class="money">${fmt(r.now)}</span>${d === null ? '' : Math.abs(d) < 1 ? '<small>sama</small>' : `<small class="${d > 0 ? 'neg' : 'pos'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}%</small>`}</span></div>`;
        }).join('')}</div>
        ${others.length ? `<p class="hint">Purata dari ${others.length} bulan lain dalam ${y.year}. Tekan bulan dalam graf untuk tukar.</p>` : ''}
      </div>` : ''}`;
  }

  function yearRows(all, y) {
    const max = Math.max(1, ...all.flatMap((x) => [x.income, x.expense]));
    const w = (v) => (v ? Math.max(1, (v / max) * 100) : 0);
    const gaps = all.some((x) => x.has && !x.whole);
    return `<div class="section">${sectionHead('', 'Tahun ke tahun')}
      <div class="card ov-years">${all.slice().reverse().map((x) => `<button class="ov-yr ${x.year === y.year ? 'on' : ''}" data-act="ov-year" data-y="${x.year}" aria-pressed="${x.year === y.year}">
          <b>${x.year}</b>
          <span class="ov-bars"><i class="${x.whole ? 'in' : 'part'}" style="width:${w(x.income)}%"></i>${x.expense ? `<i class="out" style="width:${w(x.expense)}%"></i>` : ''}</span>
          <span class="ov-val"><b class="money ${x.whole ? (x.net < 0 ? 'neg' : 'pos') : ''}">${x.whole ? fmtK(x.net, true) : fmtShort(x.income)}</b><small>${x.whole ? 'baki' : 'masuk'}</small></span>
        </button>`).join('')}
        <div class="ov-key"><span><i class="in"></i>Masuk</span><span><i class="out"></i>Keluar</span>${gaps ? '<span><i class="part"></i>Masuk sahaja, belanja belum ada</span>' : ''}</div>
        ${y.note ? `<p class="hint">${y.year}: ${esc(y.note)}</p>` : ''}
      </div></div>`;
  }

  function planGoals() {
    const b = balances();
    const now = todayStr().slice(0, 7);
    const goals = [];
    // 1. PayLater cleared by target month
    const bnpl = accounts().filter((a) => a.type === 'bnpl');
    const bnplOwed = bnpl.reduce((n, a) => n + Math.max(0, -(b[a.id] || 0)), 0);
    const clearBy = String(setting('plan_paylater_clear_by', '2027-01'));
    const [cy, cm] = clearBy.split('-').map(Number), [ny, nm] = now.split('-').map(Number);
    const monthsLeft = Math.max(1, (cy - ny) * 12 + (cm - nm) + 1);
    goals.push({
      label: 'PayLater', sub: `clear sebelum ${shortMonth(clearBy)} ${clearBy.slice(0, 4)}`,
      title: `Clear PayLater sebelum ${monthLabel(clearBy)}`,
      big: fmt(bnplOwed), status: bnplOwed < 0.01 ? ['good', 'Settle'] : ['warn', `${monthsLeft} bulan lagi`],
      pct: null, text: bnplOwed < 0.01 ? 'PayLater dah clear.' : `Kena kurangkan ${money(bnplOwed / monthsLeft)} sebulan, dan jangan tambah PayLater baru.`
    });
    // 2. Card use: a ringgit cap (plan_card_max_amount) when set, else a share of the total limit (plan_card_util_max).
    const cards = accounts().filter((a) => a.type === 'card');
    const cardOwed = cards.reduce((n, a) => n + Math.max(0, -(b[a.id] || 0)), 0);
    const cardLim = cards.reduce((n, a) => n + num(a.credit_limit), 0);
    const cap = num(setting('plan_card_max_amount', 0));
    if (cap > 0) {
      const usePct = (cardOwed / cap) * 100;
      goals.push({
        label: 'Guna card', sub: `max ${fmtShort(cap)}`,
        title: `Hutang credit card max ${fmt(cap)}`,
        big: fmt(cardOwed), status: cardOwed > cap ? ['bad', `Over ${fmtShort(cardOwed - cap)}`] : usePct >= 85 ? ['warn', `Tinggal ${fmtShort(cap - cardOwed)}`] : ['good', `Tinggal ${fmtShort(cap - cardOwed)}`],
        pct: usePct, marker: null,
        text: `${money(cardOwed)} dari max ${money(cap)} (${cards.map((a) => a.name).join(', ')}). Bayar full setiap statement supaya takde interest.`
      });
    } else {
      const util = cardLim ? cardOwed / cardLim : 0;
      const maxU = num(setting('plan_card_util_max', 0.6));
      goals.push({
        label: 'Guna card', sub: `sasaran bawah ${Math.round(maxU * 100)}%`,
        title: `Guna credit card bawah ${Math.round(maxU * 100)}% limit`,
        big: `${Math.round(util * 100)}%`, status: util <= maxU ? ['good', 'Dalam limit'] : ['bad', 'Over'],
        pct: util * 100, marker: maxU * 100,
        text: `${money(cardOwed)} daripada ${money(cardLim)}. Bayar full setiap statement supaya takde interest.`
      });
    }
    // 3. Fixed commitments vs stable income
    const fixed = monthCommitments(now).filter((x) => commitKind(x.c) === 'expense' && x.amount).reduce((n, x) => n + x.amount, 0);
    const stable = num(setting('plan_stable_income', 0));
    const ratio = stable ? fixed / stable : 0;
    goals.push({
      label: 'Komitmen tetap', sub: 'vs gaji + komisen, bawah 70%',
      title: 'Komitmen tetap vs gaji + komisen',
      big: `${Math.round(ratio * 100)}%`, status: !stable ? ['na', 'Takde data'] : ratio <= 0.7 ? ['good', 'Safe'] : ratio <= 0.9 ? ['warn', 'Ketat'] : ['bad', 'Tak cukup'],
      pct: ratio * 100, marker: 70,
      text: `Komitmen tetap ${money(fixed)} sebulan berbanding pendapatan tetap ${money(stable)}. Sasaran bawah 70%.`
    });
    // 4. Emergency fund
    const target = num(setting('plan_emergency_target', 6000));
    const ids = String(setting('plan_emergency_accounts', '')).split(',').map((x) => x.trim()).filter(Boolean);
    const have = ids.reduce((n, id) => n + Math.max(0, b[id] || 0), 0);
    goals.push({
      label: 'Emergency fund', sub: `target ${fmtShort(target)}`,
      title: `Emergency fund ${fmt(target)}`,
      big: ids.length ? fmt(have) : '–', status: !ids.length ? ['na', 'Belum pilih akaun'] : have >= target ? ['good', 'Cukup'] : ['warn', `${Math.round((have / target) * 100)}%`],
      pct: ids.length ? (have / target) * 100 : null,
      text: ids.length ? `Disimpan dalam ${ids.map((id) => (idx.acc[id] || {}).name || id).join(', ')}.` : 'Lebih kurang 3 bulan komitmen tetap. Pilih satu akaun khas untuk fund ni.'
    });
    return goals;
  }

  function planView() {
    const m = ui.month;
    const commits = monthCommitments(m);
    const outs = commits.filter((x) => commitKind(x.c) !== 'income');
    const total = outs.reduce((n, x) => n + (x.partial ? x.paid + x.owed : (x.amount || 0)), 0);
    const paid = outs.reduce((n, x) => n + (x.flex ? (x.tx || x.partial ? x.paid : 0) : (x.tx ? num(x.tx.amount) : 0)), 0);
    const s = monthStats(m);
    const budgeted = categories('expense').filter((c) => num(c.budget));
    const budTotal = budgeted.reduce((n, c) => n + num(c.budget), 0);
    const pendingC = commits.filter((x) => x.status.k !== 'paid');
    const doneC = commits.filter((x) => x.status.k === 'paid');
    const barOf = (g) => (g.pct !== null && g.pct !== undefined ? `<span class="track"><i style="width:${Math.min(100, g.pct)}%;background:${g.status[0] === 'bad' ? 'var(--bad)' : g.status[0] === 'good' ? 'var(--good)' : 'var(--bar)'}"></i>${g.marker ? `<u style="left:${g.marker}%"></u>` : ''}</span>` : '');
    return `
      <div class="section">
        ${sectionHead('', 'Jadual bill', `${doneC.length}/${commits.length} settle, ${esc(monthLabel(m))}`, `<button class="link-btn" data-act="manage-commit">Urus</button>`)}
        <div class="progress-line"><span>Dah bayar <b class="money">${fmt(paid)}</b></span><span>dari <span class="money">${fmt(total)}</span></span></div>
        <div class="bar ok" style="margin-bottom:12px"><i style="width:${total ? Math.min(100, (paid / total) * 100) : 0}%"></i></div>
        ${!commits.length ? '<div class="empty">Takde komitmen aktif bulan ni.</div>'
          : `${pendingC.length ? `<div class="home-tl">${timelineHtml(m, pendingC)}</div>` : `<div class="empty">Semua bill ${esc(monthLabel(m))} dah settle. Steady!</div>`}
            ${doneC.length ? `<details class="done-bills"><summary>Dah settle (${doneC.length})</summary><div class="home-tl">${timelineHtml(m, doneC)}</div></details>` : ''}`}
      </div>

      <div class="section">
        ${sectionHead('', 'Budget ikut kategori', `${money(s.expense)} dari ${money(budTotal)}`, `<button class="link-btn" data-act="manage-budget">Edit</button>`)}
        ${budgeted.length ? `<div class="list src-list">${budgeted.map((c) => ({ c, sp: s.cats[c.id] || 0, bud: num(c.budget) }))
          .sort((a, b) => b.sp - a.sp || b.bud - a.bud).map(({ c, sp, bud }) => {
          const pct = bud ? Math.round((sp / bud) * 100) : 0;
          const cls = sp > bud + 0.004 ? 'over' : pct >= 85 ? 'warn' : 'ok';
          const left = bud - sp;
          return `<button class="row src-row" data-act="cat-budget" data-id="${esc(c.id)}">
            <span class="row-ico">${esc(c.icon)}</span>
            <span class="row-main"><span class="t">${esc(c.name)}</span>
              <span class="s ${cls === 'over' ? 'neg' : ''}">${left < -0.004 ? `Lebih ${money(-left)}` : `Baki ${money(left)}`}</span>
              <span class="bar ${cls}"><i style="width:${Math.min(100, Math.max(sp > 0 ? 2 : 0, pct))}%"></i></span></span>
            <span class="row-amt ${cls === 'over' ? 'neg' : ''}"><span class="money">${fmt(sp)}</span><small>${pct}% dari ${fmtShort(bud)}</small></span>
          </button>`;
        }).join('')}</div>` : '<div class="empty">Belum set budget kategori.</div>'}
      </div>

      <div class="section">
      ${sectionHead('', 'Target', '')}
      <div class="goal-grid">${planGoals().map((g) => `
        <details class="goal-tile st-${g.status[0]}">
          <summary>
            <span class="gt-label">${esc(g.label)}</span>
            <span class="gt-big money">${g.big}</span>
            <span class="status ${g.status[0]}">${esc(g.status[1])}</span>
            ${barOf(g)}
          </summary>
          <p>${g.text}</p>
        </details>`).join('')}
      </div>
      </div>
      <details class="card rules-card">
        <summary><h3>Rules duit</h3></summary>
        <ul class="rules">
          <li><span class="n">1</span><span><b>Gaji + komisen KLIKI</b> untuk komitmen tetap: loan, PTPTN, bil, isteri, Coway.</span></li>
          <li><span class="n">2</span><span><b>Komisen affiliate</b> untuk belanja harian dan bayar baki PayLater.</span></li>
          <li><span class="n">3</span><span><b>Takde PayLater baru</b> sampai semua baki clear. Card UOB bayar full setiap 19hb.</span></li>
        </ul>
      </details>`;
  }

  function accountsView() {
    const b = balances();
    const all = accounts();
    const tot = (g) => all.filter((a) => a.group === g).reduce((n, a) => n + (b[a.id] || 0), 0);
    const assets = all.reduce((n, a) => n + Math.max(0, b[a.id] || 0), 0);
    const liab = all.reduce((n, a) => n + Math.max(0, -(b[a.id] || 0)), 0);
    return `
      <section class="hero">
        <div class="hero-top"><div><div class="kpi-label">Net worth</div><h2 class="money">${fmt(assets - liab)}</h2></div></div>
        <div class="kpi-grid">
          <div class="kpi"><div class="kpi-label">Tunai & bank</div><div class="kpi-value money">${fmt(tot('debit'))}</div></div>
          <div class="kpi"><div class="kpi-label">Pelaburan</div><div class="kpi-value money">${fmt(tot('invest'))}</div></div>
          <div class="kpi"><div class="kpi-label">Card & PayLater</div><div class="kpi-value money">${fmt(-tot('credit'))}</div></div>
          <div class="kpi"><div class="kpi-label">Loan</div><div class="kpi-value money">${fmt(-tot('borrowed'))}</div></div>
        </div>
      </section>
      ${ACC_GROUPS.map(([g, label]) => {
        const list = all.filter((a) => a.group === g);
        if (!list.length) return '';
        const total = list.reduce((n, a) => n + (b[a.id] || 0), 0);
        return `<div class="acc-group-head"><h2>${label}</h2><span class="money">${(g === 'credit' || g === 'borrowed') ? fmt(-total) : fmt(total)}</span></div>
          <div class="acc-grid">${list.map((a) => accCard(a, b[a.id] || 0)).join('')}</div>`;
      }).join('')}
      ${installmentsPanel()}
      <div class="section"><button class="btn ghost" data-act="new-acc">Tambah akaun</button></div>`;
  }

  function accCard(a, bal) {
    const isCredit = a.group === 'credit' || a.group === 'borrowed';
    const lim = num(a.credit_limit);
    let main = money(bal), sub = '';
    if (isCredit) {
      main = money(-bal);
      sub = lim ? `<small>Baki limit ${money(lim + bal)}</small>` : '<small>Hutang</small>';
    }
    return `<button class="acc" style="--acc:${esc(a.color || '#4D8BFF')}" data-act="acc" data-id="${esc(a.id)}">
      <div class="acc-head">${accMono(a)}
        <span class="acc-name">${esc(a.name)}${a.last4 ? `<small>•••• ${esc(a.last4)}</small>` : `<small>${esc(ACC_TYPES[a.type] || '')}</small>`}</span></div>
      <div class="acc-bal">${main}${sub}</div>
    </button>`;
  }

  const SEARCH_MAX = 100;
  function searchTx(q) {
    return (data.transactions || []).filter((t) => [t.note, (idx.cat[t.category_id] || {}).name, (idx.acc[t.account_id] || {}).name, (idx.acc[t.to_account_id] || {}).name, String(t.amount), num(t.amount).toFixed(2), fmtAbs(num(t.amount))]
      .join(' ').toLowerCase().includes(q))
      .sort((x, y) => (String(y.date) + String(y.created_at)).localeCompare(String(x.date) + String(x.created_at)));
  }
  const sumType = (list, type) => list.reduce((n, t) => n + (t.type === type ? num(t.amount) : 0), 0);
  // The list under the search box. A search covers every month; without one it shows the month picked above.
  function txList() {
    const q = ui.search.trim().toLowerCase();
    const found = q ? searchTx(q) : monthTx(ui.month);
    if (!found.length) return `<div class="empty" style="margin-top:16px">${q ? 'Takde transaksi yang match.' : `Belum ada transaksi ${esc(monthLabel(ui.month))} lagi.`}</div>`;
    const days = {};
    found.slice(0, q ? SEARCH_MAX : found.length).forEach((t) => { const d = String(t.date).slice(0, 10); (days[d] = days[d] || []).push(t); });
    const inc = sumType(found, 'income'), exp = sumType(found, 'expense');
    const year = todayStr().slice(0, 4);
    return `${q ? `<div class="search-sum"><span><b>${found.length}</b> transaksi, semua bulan</span><span>${inc ? money(inc, true, 'pos') : ''}${exp ? money(-exp, false, 'neg') : ''}</span></div>` : ''}
      ${Object.keys(days).sort().reverse().map((d) => {
        const out = sumType(days[d], 'expense');
        return `<div class="day-head"><span>${esc(dayLabel(d))}${d.slice(0, 4) !== year ? ` ${d.slice(0, 4)}` : ''}</span><span class="money">${out ? '-' + fmt(out) : ''}</span></div>
          <div class="list">${days[d].map(txRow).join('')}</div>`;
      }).join('')}
      ${q && found.length > SEARCH_MAX ? `<p class="hint">Tunjuk ${SEARCH_MAX} yang terbaru. Tambah perkataan untuk kecilkan carian.</p>` : ''}`;
  }
  function txView() {
    const s = monthStats(ui.month);
    return `
      <div class="mini-stats">
        <div><span>Masuk</span><strong class="pos money">${fmt(s.income)}</strong></div>
        <div><span>Keluar</span><strong class="neg money">${fmt(s.expense)}</strong></div>
        <div><span>Transaksi</span><strong>${monthTx(ui.month).length}</strong></div>
      </div>
      ${cfg && cfg.demo ? '' : `<button class="import-cta" data-act="import">${icon('upload')}<span><strong>Import resit / statement</strong></span>${icon('chevR')}</button>`}
      <div class="search">${icon('search')}<input class="input" id="txSearch" type="search" aria-label="Cari transaksi semua bulan" placeholder="Cari semua bulan: nota, akaun, jumlah" value="${esc(ui.search)}" autocomplete="off"></div>
      <div id="txList">${txList()}</div>`;
  }

  /* ---------- Cukai: content expenses and receipts ----------
     Rows live in the "Belanja Content" tab. A row shares its id with the transaction it belongs to.
     Only totals of what is recorded are shown here. Tax itself is worked out in a separate private sheet. */
  const cukaiReady = () => !!data && Array.isArray(data.cukai);
  const cukaiOf = (id) => (id && cukaiReady() ? data.cukai.find((r) => r.id === id) : null) || null;
  const cukaiDeduct = (r) => (r.kind === 'Modal' ? 0 : round2(num(r.amount) * num(r.pct) / 100));
  const cukaiMissing = (r) => num(r.pct) > 0 && !(r.files || []).length && !String(r.receipt || '').trim();
  const pctOf = (v) => Math.min(100, Math.max(0, Math.round(num(v))));

  function cukaiBadge() {
    if (!cukaiReady()) return '';
    const n = data.cukai.filter((r) => cukaiMissing(r) && String(r.date).slice(0, 4) === todayStr().slice(0, 4)).length;
    return n ? `<b class="pill bad">${n} belum ada resit</b>` : '';
  }

  // A repeat purchase (same first word) starts from the last percentage and category used for it.
  function cukaiGuess(note) {
    const word = (t) => (String(t || '').toLowerCase().match(/[a-z0-9]{4,}/) || [])[0];
    const w = word(note);
    const hit = w && (data.cukai || []).filter((r) => word(r.item) === w && num(r.pct) > 0).sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    return { pct: hit ? num(hit.pct) : 100, category: hit ? hit.category : 'Lain-lain' };
  }
  function cukaiFromTx(t, extra) {
    const cat = idx.cat[t.category_id], g = cukaiGuess(t.note);
    return Object.assign({ id: t.id, date: String(t.date), item: t.note || (cat ? cat.name : 'Belanja'), category: g.category, kind: 'Belanja',
      amount: round2(num(t.amount)), pct: g.pct, account: (idx.acc[t.account_id] || {}).name || '', note: '', receipt: '', files: [] }, extra || {});
  }

  function applyCukai(c) {
    if (!cukaiReady()) return;
    const i = data.cukai.findIndex((r) => r.id === c.id);
    if (c.action === 'cukai_delete') { if (i >= 0) data.cukai.splice(i, 1); return; }
    if (i >= 0) data.cukai[i] = Object.assign({}, data.cukai[i], c.row);
    else data.cukai.push(Object.assign({ receipt: '', files: [] }, c.row));
  }
  const cukaiSend = (r) => ({ id: r.id, date: r.date, item: r.item, category: r.category, kind: r.kind, amount: r.amount, pct: r.pct, account: r.account, note: r.note });
  // Changes without a receipt wait in a queue like transactions do, so they also work offline.
  function cukaiChange(c, msg) {
    if (c.row) c.row = cukaiSend(c.row);
    applyCukai(c);
    cukaiMark += 1; cukaiErr = '';
    if (!cfg.demo) { cukaiQ = cukaiQ.filter((x) => x.id !== c.id).concat(c); save(LS.cukai, cukaiQ); }
    save(LS.data, data);
    render();
    if (msg) toast(msg);
    sync();
  }
  const cukaiFail = (e) => {
    const m = String(e && e.message || e);
    if (/Unknown action/.test(m)) return 'Apps Script belum dikemas kini. Tampal Code.gs baru, kemudian deploy New version.';
    if (/DriveApp|permission|authori[sz]ation/i.test(m)) return 'Google Drive belum diluluskan. Buka Apps Script, run setupCukai sekali dan approve.';
    if (/fetch|network|load failed/i.test(m)) return 'Internet terputus.';
    return m;
  };
  async function flushCukai(conn) {
    if (cukaiErr) return; // shown on the Cukai page with a retry button; must not hold up the rest of the sync
    try {
      while (cukaiQ.length) {
        const c = cukaiQ[0];
        await post(c.row ? { action: c.action, row: c.row } : { action: c.action, id: c.id });
        if (cfg !== conn) return;
        cukaiQ = cukaiQ.filter((x) => x !== c);
        save(LS.cukai, cukaiQ);
        cukaiMark += 1;
      }
    } catch (e) {
      if (/fetch|network|load failed/i.test(String(e && e.message))) throw e;
      cukaiErr = cukaiFail(e);
    }
  }

  function cukaiView() {
    const back = '<button class="link-btn" data-act="tab" data-tab="home">Kembali</button>';
    if (!cukaiReady()) return `${sectionHead('', 'Cukai content', '', back)}
      <div class="note-box">Bahagian ni perlukan Apps Script yang baru. Tampal <strong>Code.gs</strong> terkini, run <strong>setupCukai</strong> sekali, kemudian deploy New version.</div>`;
    const thisYear = todayStr().slice(0, 4);
    const isIncome = (t) => t.type === 'income' && (idx.cat[t.category_id] || {}).group === 'Affiliate';
    const years = [...new Set([thisYear, ...data.cukai.map((r) => String(r.date).slice(0, 4)), ...(data.transactions || []).filter(isIncome).map((t) => String(t.date).slice(0, 4))])]
      .filter((y) => /^\d{4}$/.test(y)).sort().slice(-4);
    const year = years.includes(ui.cukaiYear) ? ui.cukaiYear : thisYear;
    const inYear = (x) => String(x.date).slice(0, 4) === year;
    const rows = data.cukai.map((r, i) => ({ r, i })).filter((x) => inYear(x.r)).sort((a, b) => String(b.r.date).localeCompare(String(a.r.date)));
    const income = {};
    (data.transactions || []).filter((t) => isIncome(t) && inYear(t)).forEach((t) => { income[t.category_id] = round2((income[t.category_id] || 0) + num(t.amount)); });
    const incomeSum = round2(Object.values(income).reduce((n, v) => n + v, 0));
    const deduct = round2(rows.reduce((n, x) => n + cukaiDeduct(x.r), 0));
    const missing = rows.filter((x) => cukaiMissing(x.r));
    const modal = rows.filter((x) => x.r.kind === 'Modal');
    const day = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? dayLabel(d).split(', ')[1] : d);
    const rowHtml = ({ r, i }) => `<button class="row" data-act="cukai-row" data-i="${i}">
        <span class="row-main"><span class="t">${esc(r.item)}</span><span class="s">${esc(day(String(r.date)))}, ${pctOf(r.pct)}% content, ${esc(r.category)}</span></span>
        <span class="row-amt"><span class="money">${fmt(num(r.amount))}</span><small>${r.kind === 'Modal' ? 'barang modal' : num(r.pct) > 0 ? `tolak <span class="money cukai-in">${fmt(cukaiDeduct(r))}</span>` : 'tak dituntut'}</small></span>
      </button>`;
    const missHtml = ({ r, i }) => `<button class="row" data-act="cukai-row" data-i="${i}">
        <span class="row-main"><span class="t">${esc(r.item)}</span><span class="s">${esc(day(String(r.date)))}, ${esc(r.account || r.category)}, <span class="money cukai-in">${fmt(num(r.amount))}</span></span></span>
        <span class="cukai-add">${icon('camera')}Tambah resit</span>
      </button>`;
    // Spending already filed under an affiliate-cost category but not marked yet.
    const todo = (data.transactions || []).filter((t) => t.type === 'expense' && inYear(t) && /affiliate/i.test((idx.cat[t.category_id] || {}).name || '') && !cukaiOf(t.id))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return `${sectionHead('', `Cukai content ${year}`, '', back)}
      ${years.length > 1 ? `<div class="seg cukai-years">${years.map((y) => `<button data-act="cukai-year" data-y="${y}" class="${y === year ? 'on' : ''}">${y}</button>`).join('')}</div>` : ''}
      ${cukaiQ.length && cukaiErr ? `<div class="note-box bad-box cukai-gap">${cukaiQ.length} perubahan belum disimpan: ${esc(cukaiErr)}
        <div class="cukai-acts"><button class="link-btn" data-act="cukai-retry">Cuba lagi</button><button class="link-btn" data-act="cukai-drop">Buang</button></div></div>` : ''}
      <div class="mini-stats">
        <div><span>Duit content</span><strong class="pos money">${fmt(incomeSum)}</strong></div>
        <div><span>Boleh tolak</span><strong class="money">${fmt(deduct)}</strong></div>
        <div><span>Tiada resit</span><strong class="${missing.length ? 'neg' : ''}">${missing.length}</strong></div>
      </div>
      ${missing.length ? `<h3 class="cukai-h">Belum ada resit</h3><div class="list cukai-list">${missing.map(missHtml).join('')}</div>` : ''}
      ${todo.length ? `<h3 class="cukai-h">Kos affiliate belum ditanda</h3><div class="list">${todo.map(txRow).join('')}</div>` : ''}
      <h3 class="cukai-h">Belanja content</h3>
      ${rows.length ? `<div class="list cukai-list">${rows.map(rowHtml).join('')}</div>` : '<div class="empty">Belum ada belanja content tahun ni.</div>'}
      <p class="hint">Nak tambah: buka mana-mana belanja dan hidupkan "Untuk content", atau tanda masa scan resit.</p>
      ${incomeSum ? `<h3 class="cukai-h">Duit content masuk</h3><div class="list">${Object.keys(income).sort((a, b) => income[b] - income[a]).map((id) => `<div class="row"><span class="row-ico">${esc((idx.cat[id] || {}).icon || '')}</span><span class="row-main"><span class="t">${esc((idx.cat[id] || {}).name || '?')}</span></span><span class="row-amt pos"><span class="money">${fmt(income[id])}</span></span></div>`).join('')}</div>` : ''}
      <p class="hint">Ni rekod sahaja, bukan kiraan cukai. ${modal.length ? 'Barang modal tak masuk "Boleh tolak" sebab dituntut sebagai elaun modal. ' : ''}Kiraan penuh ada dalam Sheet Rekod Cukai.</p>`;
  }

  const cukaiFields = (c) => `<div class="cukai-fields">
      <label>Guna untuk content<span class="cukai-pct"><input class="input" id="ckPct" inputmode="numeric" maxlength="3" value="${pctOf(c.pct)}"><i>%</i></span></label>
      <label>Kategori cukai<select class="input" id="ckCat">${CUKAI_CATS.map((n) => `<option ${n === c.category ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    </div>`;

  // Edit one content expense: what it was, how much of it was for content, and its receipts.
  function openCukaiSheet(r) {
    if (!r.id) return openSheet(`${sheetHead(r.item)}<div class="note-box">Baris ni diisi terus dalam Sheet tanpa ID transaksi. Edit dalam tab Belanja Content.</div>`);
    const st = { kind: r.kind === 'Modal' ? 'Modal' : 'Belanja', files: [] };
    openSheet(`${sheetHead('Belanja content')}
      <div class="note-box"><strong class="money">${fmt(num(r.amount))}</strong>, ${esc(/^\d{4}-/.test(r.date) ? dayLabel(r.date) : r.date)}${r.account ? `, ${esc(r.account)}` : ''}<div id="ckOut"></div></div>
      <div class="field-label"><span>Resit</span></div>
      <div id="ckFiles"></div>
      <div class="btn-row two">
        <label class="btn ghost">${icon('camera')}Ambil gambar<input type="file" id="ckCam" accept="image/*" capture="environment" hidden></label>
        <label class="btn ghost">${icon('upload')}Pilih fail<input type="file" id="ckPick" accept="image/*,application/pdf,.pdf" multiple hidden></label>
      </div>
      <div class="form-grid" style="margin-top:14px">
        <label>Perkara<input class="input" id="ckItem" maxlength="120" value="${esc(r.item)}"></label>
      </div>
      ${cukaiFields(r)}
      <div class="field-label"><span>Jenis</span></div>
      <div class="seg" id="ckKind">${[['Belanja', 'Belanja biasa'], ['Modal', 'Barang modal']].map(([v, l]) => `<button data-kind="${v}" class="${st.kind === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="hint">Barang modal: benda tahan lama macam kamera atau komputer.</p>
      <div class="form-grid" style="margin-top:12px"><label>Nota<textarea class="input" id="ckNote" rows="2" maxlength="500">${esc(r.note)}</textarea></label></div>
      <div class="btn-row"><button class="btn danger" id="ckDel">Buang</button><button class="btn" id="ckSave">Simpan</button></div>`, (sh) => {
      const read = () => Object.assign({}, r, { item: $('#ckItem', sh).value.trim(), pct: pctOf($('#ckPct', sh).value), category: $('#ckCat', sh).value, kind: st.kind, note: $('#ckNote', sh).value.trim() });
      const show = () => {
        const x = read();
        $('#ckOut', sh).innerHTML = x.kind === 'Modal' ? 'Dituntut sebagai elaun modal' : x.pct ? `Boleh tolak <strong class="money">${fmt(cukaiDeduct(x))}</strong>` : 'Tak dituntut';
        const links = (r.files || []).filter((f) => /^https:/.test(f.url)).map((f) => `<a class="row" href="${esc(f.url)}" target="_blank" rel="noopener"><span class="cukai-ico">${icon('receipt')}</span><span class="row-main"><span class="t">${esc(f.text || 'Resit')}</span><span class="s">Buka dalam Drive</span></span></a>`);
        const fresh = st.files.map((f, i) => `<div class="row"><span class="cukai-ico">${icon('upload')}</span><span class="row-main"><span class="t">${esc(f.name || 'Gambar')}</span><span class="s">Belum disimpan</span></span><button class="icon-btn" data-drop="${i}" aria-label="Buang fail ni">${icon('x')}</button></div>`);
        const typed = !links.length && r.receipt ? [`<div class="row"><span class="cukai-ico">${icon('receipt')}</span><span class="row-main"><span class="t">${esc(r.receipt)}</span><span class="s">Tiada fail</span></span></div>`] : [];
        const all = links.concat(typed, fresh);
        $('#ckFiles', sh).innerHTML = all.length ? `<div class="list">${all.join('')}</div>` : '<div class="empty cukai-none">Belum ada resit.</div>';
      };
      const add = (e) => {
        const list = Array.from(e.target.files || []);
        e.target.value = '';
        const ok = list.filter((f) => /^image\//.test(f.type) || f.type === 'application/pdf');
        if (ok.length < list.length) toast('Resit mesti gambar atau PDF');
        st.files = st.files.concat(ok).slice(0, 6);
        show();
      };
      show();
      sh.oninput = show;
      $('#ckCam', sh).onchange = add;
      $('#ckPick', sh).onchange = add;
      $('#ckFiles', sh).onclick = (e) => { const b = e.target.closest('[data-drop]'); if (b) { st.files.splice(+b.dataset.drop, 1); show(); } };
      $('#ckKind', sh).onclick = (e) => { const b = e.target.closest('[data-kind]'); if (!b) return; st.kind = b.dataset.kind; sh.querySelectorAll('#ckKind button').forEach((x) => x.classList.toggle('on', x === b)); show(); };
      $('#ckDel', sh).onclick = () => {
        if (!confirm('Buang dari Cukai? Belanja dalam Transaksi dan resit dalam Drive tak dipadam.')) return;
        closeSheet();
        cukaiChange({ action: 'cukai_delete', id: r.id }, 'Dah buang dari Cukai');
      };
      $('#ckSave', sh).onclick = () => {
        const row = read();
        if (!row.item) return toast('Isi perkara dulu');
        if (st.files.length) return openReceiptUpload([{ row, files: st.files }]);
        closeSheet();
        cukaiChange({ action: 'cukai_save', id: r.id, row }, 'Saved');
      };
    });
  }

  function readBase64(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
      fr.onerror = () => reject(new Error('Fail tak boleh dibaca'));
      fr.readAsDataURL(file);
    });
  }
  async function packReceipt(file) {
    if (file.type !== 'application/pdf') return shrinkImage(file, 2200); // larger than a scan, so small print stays readable
    if (file.size > 10 * 1024 * 1024) throw new Error('PDF lebih 10 MB');
    return { mime: 'application/pdf', data: await readBase64(file) };
  }

  // Sends receipts to Drive one expense at a time. The files stay in memory until saved, so a failure can be retried here.
  function openReceiptUpload(jobs) {
    if (cfg.demo) return toast('Simpan resit kena connect ke Sheet dulu');
    const conn = cfg;
    openSheet(`${sheetHead('Simpan resit')}<div id="upBody"></div>`, (sh) => {
      const body = $('#upBody', sh);
      const run = async () => {
        body.innerHTML = '<div class="empty">Tengah simpan resit ke Drive...</div>';
        try {
          if (!navigator.onLine) throw new Error('Kena online untuk simpan resit.');
          while (jobs.length) {
            const { row, files } = jobs[0];
            const packed = [];
            for (const f of files) packed.push(await packReceipt(f));
            const saved = (await post({ action: 'cukai_save', row: cukaiSend(row), files: packed })).row;
            if (cfg !== conn) return;
            cukaiQ = cukaiQ.filter((x) => x.id !== row.id); save(LS.cukai, cukaiQ);
            cukaiMark += 1;
            applyCukai({ action: 'cukai_save', id: row.id, row: saved });
            save(LS.data, data);
            jobs.shift();
          }
          if (sh.isConnected) closeSheet();
          render();
          toast('Resit disimpan dalam Drive');
          sync();
        } catch (e) {
          if (cfg !== conn) return;
          if (!sh.isConnected) return toast(`Resit belum disimpan: ${cukaiFail(e)}`);
          body.innerHTML = `<div class="note-box bad-box">Resit belum disimpan. ${esc(cukaiFail(e))}</div>
            <p class="hint">Jangan tutup dulu kalau gambar ni takde salinan lain.</p>
            <div class="btn-row one"><button class="btn" id="upAgain">Cuba lagi</button></div>`;
          $('#upAgain', sh).onclick = run;
        }
      };
      run();
    });
  }

  function setupView() {
    return `<section class="setup">
      <h1>Connect ke Sheet kau</h1>
      <p>Ada <strong>link setup</strong>? Tampal dalam ruang pertama, token tak perlu isi. Kalau takde, isi URL web app Apps Script dan token dari function setup(). Data kekal dalam Google Sheet kau sendiri.</p>
      <div class="form-grid">
        <label>Link setup atau URL web app<input class="input" id="cfgUrl" type="url" placeholder="https://script.google.com/macros/s/.../exec" autocomplete="off"></label>
        <label>Token<input class="input" id="cfgToken" type="password" placeholder="Token dari log setup()" autocomplete="off"></label>
      </div>
      <button class="btn" id="cfgSave">Connect</button>
      <p class="hint" id="cfgMsg"></p>
      <div style="margin-top:22px"><button class="btn ghost" id="cfgDemo">Try guna data demo</button></div>
    </section>`;
  }

  const URL_OK = (u) => /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(u);
  // Connects to the Sheet and keeps the settings. Returns an error message, or '' on success.
  async function connect(url, token) {
    if (!URL_OK(url)) return 'URL kena berakhir dengan /exec. Salin dari Deploy > Manage deployments.';
    if (!token) return 'Isi token dulu.';
    cfg = { url, token };
    try {
      const j = await post({ action: 'bootstrap' });
      data = j.data; reindex();
      save(LS.cfg, cfg); save(LS.data, data);
      queue = []; save(LS.queue, queue);
      askPersist();
      return '';
    } catch (e) {
      cfg = null;
      return /Unauthorized/.test(e.message) ? 'Token salah. Check log setup() dalam Apps Script.' : `Gagal sambung: ${e.message}`;
    }
  }

  /* Setup link: the URL and token ride in the link's #fragment, which browsers never send to a server
     and which never goes into this public repo. Opening it on a new phone or browser connects in one tap. */
  const b64u = (str) => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (str) => decodeURIComponent(escape(atob(str.replace(/-/g, '+').replace(/_/g, '/'))));
  function setupLink() { return `${location.origin}${location.pathname}#setup=${b64u(JSON.stringify({ u: cfg.url, t: cfg.token }))}`; }
  function parseSetupLink(str) {
    const m = String(str).trim().match(/#setup=([A-Za-z0-9_-]+)$/);
    if (!m) return null;
    try { const o = JSON.parse(unb64u(m[1])); return o && o.u && o.t ? { url: String(o.u), token: String(o.t) } : null; } catch (e) { return null; }
  }
  function readSetupLink() {
    if (!/^#setup=/.test(location.hash)) return null;
    const o = parseSetupLink(location.hash);
    history.replaceState(null, '', location.pathname + location.search); // drop the secret from the address bar and history
    return o;
  }
  // Ask the browser to keep this app's storage, so the connection is not wiped when space runs low.
  function askPersist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* not supported */ } }

  function bindSetup() {
    $('#cfgSave').onclick = async () => {
      const msg = $('#cfgMsg');
      msg.textContent = 'Connecting...';
      // The app on the Home Screen has its own storage and no address bar, so a setup link can be pasted here instead.
      const link = parseSetupLink($('#cfgUrl').value);
      const err = await (link ? connect(link.url, link.token) : connect($('#cfgUrl').value.trim(), $('#cfgToken').value.trim()));
      if (err) { msg.textContent = err; return; }
      render(); toast('Connected');
    };
    $('#cfgDemo').onclick = () => {
      cfg = { demo: true }; data = demoData(); reindex();
      save(LS.cfg, cfg); save(LS.data, data); render();
    };
  }

  /* ---------- sheets (bottom panels) ---------- */
  let sheetKeyHandler = null, sheetTimer = 0;
  function openSheet(html, onMount) {
    closeSheet(true);
    const root = $('#sheetRoot');
    root.innerHTML = `<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true"><div class="grabber"></div>${html}</div>`;
    const sheet = $('.sheet', root);
    requestAnimationFrame(() => { if (!sheet.isConnected) return; $('.scrim', root).classList.add('open'); sheet.classList.add('open'); });
    $('.scrim', root).onclick = () => closeSheet();
    root.querySelectorAll('[data-close-btn]').forEach((b) => { b.onclick = () => closeSheet(); });
    if (onMount) onMount(sheet);
    return sheet;
  }
  function closeSheet(immediate) {
    const root = $('#sheetRoot');
    clearTimeout(sheetTimer); // a sheet opened right after closing one must not be wiped by the old timer
    if (sheetKeyHandler) { document.removeEventListener('keydown', sheetKeyHandler); sheetKeyHandler = null; }
    if (!root.firstChild) return;
    if (immediate) { root.innerHTML = ''; return; }
    root.querySelector('.sheet').classList.remove('open');
    root.querySelector('.scrim').classList.remove('open');
    sheetTimer = setTimeout(() => { root.innerHTML = ''; }, 260);
  }
  const sheetHead = (title) => `<div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close-btn aria-label="Tutup">${icon('x')}</button></div>`;

  function usageRank() {
    const since = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    const r = {};
    (data.transactions || []).forEach((t) => { if (String(t.date) >= since) { r[t.category_id] = (r[t.category_id] || 0) + 1; r[t.account_id] = (r[t.account_id] || 0) + 1; } });
    return r;
  }

  function openTxSheet(opts) {
    opts = opts || {};
    const editing = opts.tx || null;
    const ck0 = editing ? cukaiOf(editing.id) : null;
    if (editing && editing.type === 'adjust') return openAdjustInfo(editing);
    const firstDebit = accounts().find((a) => a.group === 'debit');
    const firstCard = accounts().find((a) => a.type === 'card');
    const st = {
      type: editing ? editing.type : (opts.type || 'expense'),
      amount: editing ? String(round2(num(editing.amount))) : (opts.amount ? String(opts.amount) : ''),
      category_id: editing ? editing.category_id : (opts.category_id || ''),
      account_id: editing ? editing.account_id : (opts.account_id || (idx.acc[ui.lastAccount] && ui.lastAccount) || (firstCard && firstCard.id) || (firstDebit && firstDebit.id) || ''),
      to_account_id: editing ? editing.to_account_id : (opts.to_account_id || ''),
      date: editing ? String(editing.date) : (opts.date || todayStr()),
      note: editing ? editing.note : (opts.note || ''),
      commitment_id: editing ? editing.commitment_id : (opts.commitment_id || ''),
      for_month: editing ? String(editing.for_month || '') : (opts.for_month || '')
    };
    // A prefilled amount is a suggestion: the first key typed replaces it instead of being blocked at 2 decimals.
    let fresh = !!st.amount;
    const pi = !editing && opts.payInfo;
    const payBox = pi ? `<div class="pay-box">
        <div class="pay-row"><span>${pi.target ? `Jumlah ${esc(shortMonth(st.for_month || todayStr().slice(0, 7)))}` : 'Jumlah hutang sekarang'}</span><b class="money">${fmt(pi.target || pi.owed)}</b></div>
        ${pi.paid > 0 ? `<div class="pay-row"><span>Dah bayar ${esc(shortMonth(st.for_month || todayStr().slice(0, 7)))}</span><b class="money pos">${fmt(pi.paid)}</b></div>
        <div class="pay-hist">${pi.txs.map((t) => `<button class="pay-tx" data-edit="${esc(t.id)}"><span>${esc(dayLabel(String(t.date)).split(', ')[1])}</span><span class="money">${fmt(num(t.amount))}</span></button>`).join('')}</div>` : ''}
        ${pi.target && pi.paid > 0 ? `<div class="pay-row"><span>Baki</span><b class="money">${fmt(pi.owed)}</b></div>` : ''}
        ${pi.owed > 0.004 ? `<div class="pay-quick"><button class="chip" data-fill="${pi.owed}">${pi.target && pi.paid > 0 ? 'Bayar baki' : 'Bayar full'} ${fmt(pi.owed)}</button></div>` : ''}
        <div class="pay-hint">${pi.owed > 0.004 ? 'Isi berapa nak bayar sekarang. Baki boleh settle lain kali.' : (pi.target ? 'Bulan ni dah cukup. Kalau rekod lagi pun tetap dikira.' : 'Takde hutang.')}</div>
      </div>` : '';
    const rank = usageRank();
    const accList = () => accounts().slice().sort((a, b) => (rank[b.id] || 0) - (rank[a.id] || 0) || num(a.order) - num(b.order));
    const catList = (kind) => categories(kind).slice().sort((a, b) => (rank[b.id] || 0) - (rank[a.id] || 0) || num(a.order) - num(b.order));

    const accChips = (field) => accList().map((a) => `<button class="chip ${st[field] === a.id ? 'on' : ''}" data-pick="${field}" data-id="${esc(a.id)}"><span class="sw" style="background:${esc(a.color || '#D4AE68')}"></span>${esc(a.name)}</button>`).join('');
    const catChips = () => catList(st.type === 'income' ? 'income' : 'expense').map((c) => `<button class="chip ${st.category_id === c.id ? 'on' : ''}" data-pick="category_id" data-id="${esc(c.id)}">${esc(c.icon)} ${esc(c.name)}</button>`).join('');
    const body = () => st.type === 'transfer'
      ? `<div class="field-label"><span>Dari</span></div><div class="chips">${accChips('account_id')}</div>
         <div class="field-label"><span>Ke</span></div><div class="chips">${accChips('to_account_id')}</div>`
      : `<div class="field-label"><span>Kategori</span></div><div class="chips">${catChips()}</div>
         <div class="field-label"><span>${st.type === 'income' ? 'Masuk ke' : 'Bayar guna'}</span></div><div class="chips">${accChips('account_id')}</div>`;

    const html = `${sheetHead(editing ? 'Edit transaksi' : (st.commitment_id ? (st.type === 'income' ? 'Rekod duit masuk' : 'Rekod bayaran') : 'Transaksi baru'))}
      <div class="seg" role="tablist">
        ${['expense', 'income', 'transfer'].map((t) => `<button data-v="${t}" class="${st.type === t ? 'on' : ''}">${TX_LABEL[t]}</button>`).join('')}
      </div>
      ${payBox}
      <div class="amount-display" id="amtDisp"></div>
      <div class="pay-left" id="payLeft"></div>
      <div id="txBody">${body()}</div>
      <div class="inline-fields">
        <input class="input" type="date" id="txDate" value="${esc(st.date)}" aria-label="Tarikh">
        <input class="input" type="text" id="txNote" value="${esc(st.note)}" placeholder="Nota (optional)" aria-label="Nota" maxlength="120">
      </div>
      <div id="ckBox"></div>
      <div class="keypad" id="keypad">
        ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}
        <button data-k="del" aria-label="Padam">${icon('back')}</button>
      </div>
      <div class="btn-row ${editing ? '' : 'one'}">
        ${editing ? '<button class="btn danger" id="txDel">Padam</button>' : ''}
        <button class="btn" id="txSave">${editing ? 'Simpan' : 'Save'}</button>
      </div>`;

    openSheet(html, (sh) => {
      const disp = $('#amtDisp', sh);
      const showAmt = () => {
        const v = st.amount || '0';
        const [i, d] = v.split('.');
        const pretty = Number(i || 0).toLocaleString('en-MY') + (d !== undefined ? '.' + d : '');
        disp.innerHTML = `<span class="cur">RM</span>${pretty}`;
        disp.classList.toggle('zero', !num(st.amount));
        const left = $('#payLeft', sh);
        if (pi && left) left.textContent = num(st.amount) > 0 && pi.owed > 0.004 ? (Math.abs(num(st.amount) - pi.owed) < 0.005 ? (pi.target ? 'Cukup bulan ni' : 'Lunas semua') : num(st.amount) > pi.owed ? `Lebih ${fmt(round2(num(st.amount) - pi.owed))} dari ${pi.target ? 'jumlah' : 'hutang'}` : `Baki lepas bayar: ${fmt(round2(pi.owed - num(st.amount)))}`) : '';
      };
      const press = (k) => {
        if (fresh) { fresh = false; if (k !== 'del') st.amount = ''; }
        if (k === 'del') st.amount = st.amount.slice(0, -1);
        else if (k === '.') { if (!st.amount.includes('.')) st.amount = (st.amount || '0') + '.'; }
        else {
          const [, d] = st.amount.split('.');
          if (d !== undefined && d.length >= 2) return;
          if (st.amount.replace('.', '').length >= 9) return;
          st.amount = st.amount === '0' ? k : st.amount + k;
        }
        showAmt();
      };
      showAmt();
      // "Untuk content": also records this expense in the Cukai list.
      const ck = { on: !!ck0, v: ck0 };
      const ckBox = $('#ckBox', sh);
      const ckDraw = () => {
        if (st.type !== 'expense' || !cukaiReady()) { ckBox.innerHTML = ''; return; }
        if (ck.on && !ck.v) ck.v = cukaiGuess($('#txNote', sh).value);
        ckBox.innerHTML = `<label class="cukai-tick"><input type="checkbox" id="ckOn" ${ck.on ? 'checked' : ''}><span>Untuk content (cukai)</span></label>
          ${ck.on ? cukaiFields(ck.v) : ''}
          ${ck.on && ck0 ? `<button class="link-btn cukai-more" id="ckMore">${cukaiMissing(ck0) ? 'Tambah resit' : 'Resit dan butiran'}</button>` : ''}`;
        const more = $('#ckMore', sh);
        if (more) more.onclick = () => openCukaiSheet(cukaiOf(editing.id) || ck0);
      };
      ckBox.onchange = (e) => {
        if (e.target.id === 'ckOn') { ck.on = e.target.checked; ckDraw(); return; }
        ck.v = Object.assign({}, ck.v, { pct: pctOf($('#ckPct', sh).value), category: $('#ckCat', sh).value });
      };
      ckDraw();
      $('#keypad', sh).onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
      const box = $('.pay-box', sh);
      if (box) box.onclick = (e) => {
        const f = e.target.closest('[data-fill]');
        if (f) { st.amount = String(round2(num(f.dataset.fill))); fresh = false; showAmt(); return; }
        const ed = e.target.closest('[data-edit]');
        if (ed) { const t = data.transactions.find((y) => y.id === ed.dataset.edit); if (t) { closeSheet(); setTimeout(() => openTxSheet({ tx: t }), 0); } }
      };
      sheetKeyHandler = (e) => {
        if (e.target.tagName === 'INPUT') return;
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === '.' || e.key === ',') press('.');
        else if (e.key === 'Backspace') press('del');
        else if (e.key === 'Enter') $('#txSave', sh).click();
        else if (e.key === 'Escape') closeSheet();
      };
      document.addEventListener('keydown', sheetKeyHandler);
      $('.seg', sh).onclick = (e) => {
        const b = e.target.closest('[data-v]'); if (!b) return;
        const prevKind = st.type === 'income' ? 'income' : 'expense';
        st.type = b.dataset.v;
        const kind = st.type === 'income' ? 'income' : 'expense';
        if (kind !== prevKind) st.category_id = '';
        sh.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b));
        $('#txBody', sh).innerHTML = body();
        ckDraw();
      };
      $('#txBody', sh).onclick = (e) => {
        const b = e.target.closest('[data-pick]'); if (!b) return;
        st[b.dataset.pick] = b.dataset.id;
        b.parentElement.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b));
      };
      $('#txSave', sh).onclick = () => {
        st.date = $('#txDate', sh).value || todayStr();
        st.note = $('#txNote', sh).value.trim();
        const amt = round2(num(st.amount));
        if (!(amt > 0)) return toast('Isi jumlah dulu');
        if (!st.account_id || !idx.acc[st.account_id]) return toast('Pilih akaun');
        if (st.type === 'transfer') {
          if (!st.to_account_id) return toast('Pilih akaun tujuan');
          if (st.to_account_id === st.account_id) return toast('Akaun dari dan ke sama la');
        } else if (!st.category_id) return toast('Pilih kategori');
        const row = {
          id: editing ? editing.id : uid('tx'), date: st.date, type: st.type, amount: amt,
          account_id: st.account_id, to_account_id: st.type === 'transfer' ? st.to_account_id : '',
          category_id: st.type === 'transfer' ? '' : st.category_id,
          commitment_id: st.commitment_id || '', for_month: st.commitment_id ? (st.for_month || '') : '', note: st.note, source: editing ? (editing.source || 'manual') : 'manual'
        };
        const content = st.type === 'expense' && cukaiReady() && ck.on;
        const pct = content ? pctOf($('#ckPct', sh).value) : 0, ckCat = content ? $('#ckCat', sh).value : '';
        if (ck0 && !content && !confirm('Buang belanja ni dari Cukai? Resit dalam Drive tak dipadam.')) return;
        ui.lastAccount = st.account_id;
        closeSheet();
        commit([{ op: 'upsert', tab: 'Transactions', row }], editing ? 'Saved' : `${TX_LABEL[st.type]} ${fmt(amt)} saved`);
        if (content) {
          const next = ck0 ? Object.assign({}, cukaiOf(row.id) || ck0, { pct, category: ckCat }) : cukaiFromTx(row, { pct, category: ckCat });
          if (ck0 && (!same2(ck0.amount, amt) || ck0.date !== st.date)) Object.assign(next, { amount: amt, date: st.date });
          if (ck0 && editing.account_id !== st.account_id) next.account = idx.acc[st.account_id].name;
          if (!ck0 || ['pct', 'category', 'amount', 'date', 'account'].some((k) => next[k] !== ck0[k])) cukaiChange({ action: 'cukai_save', id: row.id, row: next }, ck0 ? 'Saved' : 'Saved. Tambah resit dalam Cukai');
        } else if (ck0) cukaiChange({ action: 'cukai_delete', id: row.id }, 'Saved, dah buang dari Cukai');
      };
      const del = $('#txDel', sh);
      if (del) del.onclick = () => {
        if (!confirm(ck0 ? 'Padam transaksi ni sekali dengan rekod Cukai? Resit dalam Drive tak dipadam.' : 'Confirm nak padam transaksi ni?')) return;
        closeSheet();
        commit([{ op: 'delete', tab: 'Transactions', row: { id: editing.id } }], 'Dah padam');
        if (ck0) cukaiChange({ action: 'cukai_delete', id: editing.id });
      };
    });
  }

  function openAdjustInfo(t) {
    const acc = idx.acc[t.account_id];
    openSheet(`${sheetHead('Pelarasan baki')}
      <div class="note-box">Pelarasan <strong>${money(num(t.amount), true)}</strong> pada ${esc(acc ? acc.name : '?')}, ${esc(dayLabel(String(t.date)))}.<br>Ni masuk bila kau update baki sebenar akaun. Tak dikira sebagai belanja atau duit masuk.</div>
      <div class="btn-row one"><button class="btn danger" id="adjDel">Padam pelarasan</button></div>`, (sh) => {
      $('#adjDel', sh).onclick = () => { closeSheet(); commit([{ op: 'delete', tab: 'Transactions', row: { id: t.id } }], 'Dah padam'); };
    });
  }

  function openAccountSheet(a) {
    const bal = balances()[a.id] || 0;
    const isCredit = a.group === 'credit' || a.group === 'borrowed';
    const txs = (data.transactions || []).filter((t) => t.account_id === a.id || t.to_account_id === a.id)
      .sort((x, y) => (String(y.date) + String(y.created_at)).localeCompare(String(x.date) + String(x.created_at))).slice(0, 12);
    openSheet(`${sheetHead(a.name)}
      <div class="note-box">
        <div style="font-size:12.5px">${isCredit ? 'Hutang semasa' : a.group === 'invest' ? 'Nilai semasa' : 'Baki semasa'}</div>
        <div style="font-family:var(--serif);font-size:32px;color:var(--ivory)" class="money">${fmt(isCredit ? -bal : bal)}</div>
        ${isCredit && num(a.credit_limit) ? `<div>Had ${money(num(a.credit_limit))}, Baki limit ${money(num(a.credit_limit) + bal)}</div>` : ''}
        ${a.note ? `<div style="margin-top:6px">${esc(a.note)}</div>` : ''}
      </div>
      <div class="field-label"><span>${isCredit ? 'Hutang sebenar sekarang' : a.group === 'invest' ? 'Nilai sebenar sekarang' : 'Baki sebenar sekarang'}</span></div>
      <div style="display:grid;grid-template-columns:1fr auto;gap:8px">
        <input class="input" id="adjVal" inputmode="decimal" placeholder="${fmtAbs(isCredit ? -bal : bal)}">
        <button class="btn" id="adjSave" style="width:auto;padding:0 18px">Update</button>
      </div>
      <p class="hint">App rekod beza sebagai pelarasan, bukan belanja.</p>
      <div class="field-label" style="margin-top:20px"><span>Transaksi terkini</span></div>
      ${txs.length ? `<div class="list">${txs.map(txRow).join('')}</div>` : '<div class="empty">Belum ada transaksi.</div>'}
      <div class="btn-row one"><button class="btn ghost" id="accEdit">Edit akaun</button></div>`, (sh) => {
      $('#adjSave', sh).onclick = () => {
        const raw = $('#adjVal', sh).value.replace(/[^0-9.\-]/g, '');
        if (raw === '') return toast('Isi jumlah dulu');
        const target = isCredit ? -Math.abs(num(raw)) : num(raw);
        const delta = round2(target - bal);
        if (Math.abs(delta) < 0.005) return toast('Baki dah sama');
        closeSheet();
        commit([{ op: 'upsert', tab: 'Transactions', row: { id: uid('tx'), date: todayStr(), type: 'adjust', amount: delta, account_id: a.id, to_account_id: '', category_id: '', commitment_id: '', note: 'Pelarasan baki', source: 'adjust' } }], 'Baki updated');
      };
      sh.addEventListener('click', (e) => {
        const r = e.target.closest('[data-act="edit-tx"]');
        if (r) { const t = data.transactions.find((x) => x.id === r.dataset.id); if (t) openTxSheet({ tx: t }); }
      });
      $('#accEdit', sh).onclick = () => openAccountForm(a);
    });
  }

  function openAccountForm(a) {
    const isNew = !a;
    a = a || { id: uid('acc'), name: '', type: 'bank', group: 'debit', last4: '', opening_balance: 0, credit_limit: '', color: '#D4AE68', order: (data.accounts || []).length + 1, archived: false, note: '' };
    const groupForType = { bank: 'debit', ewallet: 'debit', cash: 'debit', card: 'credit', bnpl: 'credit', loan: 'borrowed', invest: 'invest' };
    openSheet(`${sheetHead(isNew ? 'Akaun baru' : 'Edit akaun')}
      <div class="form-grid">
        <label>Nama<input class="input" id="fName" value="${esc(a.name)}" maxlength="40"></label>
        <label>Jenis<select class="input" id="fType">${Object.entries(ACC_TYPES).map(([k, v]) => `<option value="${k}" ${a.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>4 digit akhir (pilihan)<input class="input" id="fLast4" value="${esc(a.last4)}" inputmode="numeric" maxlength="4"></label>
        <label>${isNew ? 'Baki permulaan (hutang ditulis positif)' : 'Baki permulaan (sejak tarikh mula)'}<input class="input" id="fOpen" inputmode="decimal" value="${esc(Math.abs(num(a.opening_balance)))}"></label>
        <label>Limit kredit (card / PayLater)<input class="input" id="fLimit" inputmode="decimal" value="${esc(a.credit_limit === null ? '' : a.credit_limit)}"></label>
        <label>Warna<input class="input" id="fColor" type="color" value="${esc(a.color || '#D4AE68')}" style="height:46px;padding:4px"></label>
        <label>Logo (appstore:ID dari pautan App Store, atau alamat laman)<input class="input" id="fLogo" value="${esc(a.logo || '')}" placeholder="Kosong = guna huruf" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <label>Nota<input class="input" id="fNote" value="${esc(a.note)}" maxlength="120"></label>
      </div>
      ${isNew ? '' : '<p class="hint">Nak betulkan baki sekarang, guna "Update" kat akaun, bukan baki permulaan.</p>'}
      <div class="btn-row ${isNew ? 'one' : ''}">
        ${isNew ? '' : `<button class="btn danger" id="fArchive">${a.archived ? 'Aktifkan' : 'Arkib'}</button>`}
        <button class="btn" id="fSave">Save akaun</button>
      </div>`, (sh) => {
      $('#fSave', sh).onclick = () => {
        const name = $('#fName', sh).value.trim();
        if (!name) return toast('Isi nama akaun dulu');
        const type = $('#fType', sh).value;
        const group = groupForType[type];
        const open = Math.abs(num($('#fOpen', sh).value.replace(/[^0-9.]/g, '')));
        const lim = $('#fLimit', sh).value.replace(/[^0-9.]/g, '');
        const row = Object.assign({}, a, {
          name, type, group, last4: $('#fLast4', sh).value.replace(/\D/g, '').slice(0, 4),
          opening_balance: group === 'credit' || group === 'borrowed' ? -open : open,
          credit_limit: lim === '' ? '' : num(lim), color: $('#fColor', sh).value, logo: $('#fLogo', sh).value.trim().replace(/^https?:\/\/apps\.apple\.com\/.*?id(\d+).*$/i, 'appstore:$1').replace(/^https?:\/\//, '').replace(/\/.*$/, ''), note: $('#fNote', sh).value.trim()
        });
        closeSheet();
        commit([{ op: 'upsert', tab: 'Accounts', row }], 'Akaun saved');
      };
      const ar = $('#fArchive', sh);
      if (ar) ar.onclick = () => { closeSheet(); commit([{ op: 'upsert', tab: 'Accounts', row: Object.assign({}, a, { archived: !a.archived }) }], a.archived ? 'Diaktifkan' : 'Diarkib'); };
    });
  }


  function openCommitManager() {
    const list = (data.commitments || []).slice().sort((a, b) => (b.active !== false) - (a.active !== false) || (num(a.due_day) || 99) - (num(b.due_day) || 99));
    const bal = balances();
    openSheet(`${sheetHead('Urus komitmen')}
      <div class="list">${list.map((c) => {
        const amt = commitAmount(c, bal);
        const kindLabel = { expense: 'Bayar', transfer: 'Pindah', income: 'Masuk' }[commitKind(c)];
        return `<button class="row" data-cid="${esc(c.id)}">
        <span class="row-ico">${esc(commitKind(c) === 'transfer' ? '⇄' : (idx.cat[c.category_id] || {}).icon || '📌')}</span>
        <span class="row-main"><span class="t">${esc(c.name)}</span><span class="s">${kindLabel}, ${c.active === false ? 'Tak aktif' : (c.due_day ? `${c.due_day} hb` : 'Takde tarikh')}${c.end_month ? `, tamat ${esc(c.end_month)}` : ''}</span></span>
        <span class="row-amt">${amt === null ? '<span class="faint">Ikut jumlah</span>' : money(amt)}</span></button>`;
      }).join('')}</div>
      <div class="btn-row one"><button class="btn" id="cNew">Tambah komitmen</button></div>`, (sh) => {
      sh.addEventListener('click', (e) => {
        const r = e.target.closest('[data-cid]');
        if (r) openCommitForm(data.commitments.find((c) => c.id === r.dataset.cid));
      });
      $('#cNew', sh).onclick = () => openCommitForm(null);
    });
  }


  function openCommitForm(c) {
    const isNew = !c;
    c = c || { id: uid('com'), name: '', amount: '', due_day: '', category_id: '', account_id: '', start_month: '', end_month: '', active: true, note: '', kind: 'expense', to_account_id: '' };
    const kind = commitKind(c);
    const accOpts = (sel) => `<option value="">Tiada</option>` + accounts().map((x) => `<option value="${x.id}" ${sel === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const catOpts = (k) => categories(k).map((x) => `<option value="${x.id}" ${c.category_id === x.id ? 'selected' : ''}>${esc(x.icon + ' ' + x.name)}</option>`).join('');
    openSheet(`${sheetHead(isNew ? 'Komitmen baru' : 'Edit komitmen')}
      <div class="form-grid">
        <label>Nama<input class="input" id="kName" value="${esc(c.name)}" maxlength="60"></label>
        <label>Jenis<select class="input" id="kKind">
          <option value="expense" ${kind === 'expense' ? 'selected' : ''}>Bayaran (loan, bil, langganan)</option>
          <option value="transfer" ${kind === 'transfer' ? 'selected' : ''}>Pindah / bayar hutang kad atau PayLater</option>
          <option value="income" ${kind === 'income' ? 'selected' : ''}>Pendapatan (gaji)</option>
        </select></label>
        <label>Jumlah sebulan (RM)<input class="input" id="kAmt" inputmode="decimal" value="${esc(c.amount === null ? '' : c.amount)}" placeholder="Kosong = ikut hutang semasa / berubah"></label>
        <label>Hari bulan (1 hingga 31)<input class="input" id="kDay" inputmode="numeric" value="${esc(c.due_day === null ? '' : c.due_day)}"></label>
        <label id="kFromL"><span id="kFromT">Akaun</span><select class="input" id="kAcc">${accOpts(c.account_id)}</select></label>
        <label id="kToL">Ke akaun<select class="input" id="kTo">${accOpts(c.to_account_id)}</select></label>
        <label id="kCatL">Kategori<select class="input" id="kCat"></select></label>
        <label>Bulan mula (pilihan)<input class="input" id="kStart" type="month" value="${esc(c.start_month)}"></label>
        <label>Bulan akhir (pilihan, contoh ansuran)<input class="input" id="kEnd" type="month" value="${esc(c.end_month)}"></label>
        <label class="tick-row" id="kPartL"><input type="checkbox" id="kPart" ${isOn(c.partial) ? 'checked' : ''}><span>Boleh bayar sikit-sikit<small>Kekal terbuka sampai jumlah sebulan cukup</small></span></label>
        <label class="tick-row" id="kAutoL"><input type="checkbox" id="kAuto" ${isOn(c.auto) ? 'checked' : ''}><span>Auto bayar bila sampai tarikh<small>Untuk auto debit: app rekod sendiri jumlah sebulan pada hari bulan tu</small></span></label>
      </div>
      <div class="btn-row ${isNew ? 'one' : ''}">
        ${isNew ? '' : `<button class="btn danger" id="kToggle">${c.active === false ? 'Aktifkan' : 'Hentikan'}</button>`}
        <button class="btn" id="kSave">Simpan</button>
      </div>`, (sh) => {
      const sync = () => {
        const k = $('#kKind', sh).value;
        $('#kToL', sh).style.display = k === 'transfer' ? '' : 'none';
        $('#kCatL', sh).style.display = k === 'transfer' ? 'none' : '';
        $('#kPartL', sh).style.display = k === 'income' ? 'none' : '';
        $('#kAutoL', sh).style.display = k === 'income' ? 'none' : '';
        $('#kFromT', sh).textContent = k === 'transfer' ? 'Dari akaun' : k === 'income' ? 'Masuk ke akaun' : 'Bayar guna akaun';
        const want = k === 'income' ? 'income' : 'expense';
        const cat = $('#kCat', sh);
        if (cat.dataset.k !== want) { cat.innerHTML = catOpts(want); cat.dataset.k = want; }
      };
      $('#kKind', sh).onchange = sync;
      sync();
      $('#kSave', sh).onclick = () => {
        const name = $('#kName', sh).value.trim();
        const k = $('#kKind', sh).value;
        const raw = $('#kAmt', sh).value.replace(/[^0-9.]/g, '');
        const amount = raw === '' ? '' : round2(num(raw));
        if (!name) return toast('Isi nama');
        if (k === 'transfer' && !$('#kTo', sh).value) return toast('Pilih akaun tujuan');
        const day = parseInt($('#kDay', sh).value, 10);
        const row = Object.assign({}, c, {
          name, kind: k, amount, due_day: day >= 1 && day <= 31 ? day : '',
          category_id: k === 'transfer' ? '' : $('#kCat', sh).value,
          account_id: $('#kAcc', sh).value, to_account_id: k === 'transfer' ? $('#kTo', sh).value : '',
          start_month: $('#kStart', sh).value, end_month: $('#kEnd', sh).value,
          partial: k !== 'income' && $('#kPart', sh).checked,
          auto: k !== 'income' && $('#kAuto', sh).checked
        });
        closeSheet();
        commit([{ op: 'upsert', tab: 'Commitments', row }], 'Komitmen saved');
      };
      const tg = $('#kToggle', sh);
      if (tg) tg.onclick = () => { closeSheet(); commit([{ op: 'upsert', tab: 'Commitments', row: Object.assign({}, c, { active: c.active === false }) }], 'Updated'); };
    });
  }

  function openBudgetEditor() {
    const cats = categories('expense');
    openSheet(`${sheetHead('Budget bulanan')}
      <p class="hint" style="margin-top:0">Biar kosong kalau tak nak set limit kategori tu.</p>
      <div class="list">${cats.map((c) => `<div class="row"><span class="row-ico">${esc(c.icon)}</span>
        <span class="row-main"><span class="t">${esc(c.name)}</span><span class="s">${esc(c.group)}</span></span>
        <input class="input" style="width:110px;text-align:right" inputmode="decimal" data-bud="${c.id}" value="${num(c.budget) ? esc(c.budget) : ''}" placeholder="RM"></div>`).join('')}</div>
      <div class="btn-row one"><button class="btn" id="bSave">Save budget</button></div>`, (sh) => {
      $('#bSave', sh).onclick = () => {
        const ops = [];
        sh.querySelectorAll('[data-bud]').forEach((inp) => {
          const c = idx.cat[inp.dataset.bud];
          const v = inp.value.replace(/[^0-9.]/g, '');
          const nv = v === '' ? '' : round2(num(v));
          if (String(nv) !== String(num(c.budget) ? c.budget : '')) ops.push({ op: 'upsert', tab: 'Categories', row: Object.assign({}, c, { budget: nv }) });
        });
        closeSheet();
        if (ops.length) commit(ops, 'Budget saved');
      };
    });
  }

  // Short label for small tiles: the part before "&" when there is one, otherwise at most two words.
  // The full name stays in the detail sheet.
  const shortCat = (name) => String(name || '').split(/\s*&\s*/)[0].trim().split(/\s+/).slice(0, 2).join(' ');

  // Progress ring for one category budget: blue, amber from 85%, red when over.
  function budgetRing(spent, budget, iconTxt) {
    const pct = budget ? (spent / budget) * 100 : 0;
    const col = pct > 100 ? 'var(--bad)' : pct >= 85 ? 'var(--warn)' : 'var(--bar)';
    const r = 26, C = 2 * Math.PI * r, len = Math.min(100, pct) / 100 * C;
    return `<span class="ring" role="img" aria-label="${Math.round(pct)}% budget">
      <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="7"/>
        <circle cx="32" cy="32" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
      <span class="ring-mid">${iconTxt ? `<span class="ri">${esc(iconTxt)}</span>` : ''}<b style="color:${col}">${Math.round(pct)}%</b></span>
    </span>`;
  }

  function openCatBudgetSheet(id) {
    const c = idx.cat[id];
    if (!c) return;
    const m = ui.month;
    const txs = monthTx(m).filter((t) => t.type === 'expense' && t.category_id === id);
    const spent = txs.reduce((n, t) => n + num(t.amount), 0);
    const bud = num(c.budget);
    const left = bud - spent;
    const [y, mo] = m.split('-').map(Number);
    const dim = new Date(y, mo, 0).getDate();
    const cur = isCurMonth(m);
    const day = cur ? Number(todayStr().slice(8, 10)) : dim;
    const daysLeft = Math.max(1, dim - day + 1);
    const pace = bud * (day / dim);
    // average of previous months that have data
    const prev = [1, 2, 3].map((k) => shiftMonth(m, -k)).filter(monthHasData);
    const avg = prev.length ? prev.reduce((n, pm) => n + (monthStats(pm).cats[id] || 0), 0) / prev.length : null;
    const tone = left < 0 ? 'neg' : spent > pace * 1.05 && cur ? 'warn-t' : 'pos';
    // Planned items: this month's commitments in this category, each with its own amount and status.
    const items = monthCommitments(m).filter((x) => x.c.category_id === id && commitKind(x.c) === 'expense');
    const planned = items.reduce((n, x) => n + num(x.target || x.c.amount || x.amount || 0), 0);
    const itemsPaid = items.reduce((n, x) => n + (x.partial || x.flex ? x.paid : x.tx ? num(x.tx.amount) : 0), 0);
    const linked = new Set(items.flatMap((x) => x.txs.map((t) => t.id)));
    // Everything else spent in the category, grouped by note (shop / payee).
    const byNote = {};
    txs.filter((t) => !linked.has(t.id)).forEach((t) => {
      const k = String(t.note || 'Tanpa nota').trim() || 'Tanpa nota';
      const e = byNote[k] || (byNote[k] = { name: k, sum: 0, n: 0 });
      e.sum += num(t.amount); e.n += 1;
    });
    const others = Object.values(byNote).sort((x, y) => y.sum - x.sum);
    const otherSum = others.reduce((n, e) => n + e.sum, 0);
    openSheet(`${sheetHead(`${c.icon} ${c.name}`)}
      <div class="cb-head">${budgetRing(spent, bud, '')}
        <div class="cb-main"><div class="cb-spent money ${spent > bud ? 'neg' : ''}">${fmt(spent)}</div>
          <div class="faint">dari budget ${money(bud)}, ${esc(monthLabel(m))}</div></div></div>
      <div class="cb-stats">
        <div><span>${left >= 0 ? 'Tinggal' : 'Over'}</span><b class="money ${tone}">${fmt(Math.abs(left))}</b></div>
        ${cur && left > 0 ? `<div><span>Boleh sehari</span><b class="money">${fmt(left / daysLeft)}</b></div>` : ''}
        ${cur ? `<div><span>Patut setakat hari ni</span><b class="money">${fmt(pace)}</b></div>` : ''}
        ${avg !== null ? `<div><span>Purata ${prev.length} bulan lepas</span><b class="money">${fmt(avg)}</b></div>` : ''}
        <div><span>Transaksi</span><b>${txs.length}</b></div>
      </div>
      <p class="hint">${left < 0 ? `Dah over ${fmt(-left)}. Cuba tahan kategori ni sampai bulan depan.`
        : cur && spent > pace * 1.05 ? `Laju sikit dari patut. Kalau nak cukup sampai hujung bulan, max ${fmt(left / daysLeft)} sehari.`
        : 'On track. Steady!'}</p>
      ${items.length ? `<div class="field-label"><span>Senarai budget (komitmen)</span><span class="money">${fmt(itemsPaid)} / ${fmt(planned)}</span></div>
      <div class="list cb-items">${items.map((x) => {
        const amt = num(x.target || x.c.amount || x.amount || 0);
        const done = x.status.k === 'paid';
        const paidAmt = x.partial || x.flex ? x.paid : x.tx ? num(x.tx.amount) : 0;
        return `<div class="row cb-item ${done ? 'done' : ''}">
          <span class="tl-dot ${done ? 'on' : ''}">${done ? icon('check') : ''}</span>
          <span class="row-main"><span class="t">${esc(x.c.name)}</span><span class="s">${esc(x.status.label)}${x.c.due_day ? `, ${x.c.due_day} hb` : ''}</span></span>
          <span class="row-amt"><span class="money">${amt ? fmt(amt) : 'Ikut bil'}</span>${paidAmt && Math.abs(paidAmt - amt) > 0.004 ? `<small>bayar ${fmt(paidAmt)}</small>` : ''}</span>
        </div>`;
      }).join('')}</div>
      ${bud ? `<p class="hint">Komitmen guna ${fmt(planned)} dari budget ${fmt(bud)}. ${bud - planned >= 0 ? `Baki ${fmt(bud - planned)} untuk belanja lain.` : `Komitmen je dah lebih budget ${fmt(planned - bud)}. Naikkan budget atau kurangkan item.`}</p>` : ''}` : ''}
      ${others.length ? `<div class="field-label"><span>${items.length ? 'Belanja lain' : 'Belanja ikut item'}</span><span class="money">${fmt(otherSum)}</span></div>
      <div class="cb-others">${others.slice(0, 8).map((e) => `<div class="cb-other"><span class="nm">${esc(e.name)}${e.n > 1 ? ` <small>×${e.n}</small>` : ''}</span><b class="money">${fmt(e.sum)}</b>
        <span class="track"><i style="width:${otherSum ? (e.sum / otherSum) * 100 : 0}%"></i></span></div>`).join('')}
        ${others.length > 8 ? `<p class="hint" style="margin:6px 0 0">+${others.length - 8} lagi dalam senarai transaksi bawah.</p>` : ''}</div>` : ''}
      <div class="field-label"><span>Transaksi bulan ni</span></div>
      ${txs.length ? `<div class="list">${txs.map(txRow).join('')}</div>` : '<div class="empty">Belum ada belanja kategori ni bulan ni.</div>'}
      <div class="btn-row one"><button class="btn ghost" id="cbEdit">Edit budget</button></div>`, (sh) => {
      $('#cbEdit', sh).onclick = () => openBudgetEditor();
      sh.addEventListener('click', (e) => {
        const r = e.target.closest('[data-act="edit-tx"]');
        if (r) { const t = data.transactions.find((x) => x.id === r.dataset.id); if (t) openTxSheet({ tx: t }); }
      });
    });
  }

  function openGroupSheet(g) {
    const txs = monthTx(ui.month).filter((t) => t.type === 'expense' && ((idx.cat[t.category_id] || {}).group || 'Lifestyle') === g);
    openSheet(`${sheetHead(`${g}, ${monthLabel(ui.month)}`)}
      ${txs.length ? `<div class="list">${txs.map(txRow).join('')}</div>` : '<div class="empty">Belum ada belanja dalam kumpulan ni bulan ni.</div>'}`, (sh) => {
      sh.addEventListener('click', (e) => {
        const r = e.target.closest('[data-act="edit-tx"]');
        if (r) { const t = data.transactions.find((x) => x.id === r.dataset.id); if (t) openTxSheet({ tx: t }); }
      });
    });
  }

  /* ---------- statement import (PDF read on this device, see importer.js) ---------- */
  function openImportSheet() {
    if (cfg && cfg.demo) return toast('Import kena connect ke Sheet dulu');
    openSheet(`${sheetHead('Import')}
      <div id="impBody">
        <label class="btn" style="cursor:pointer">${icon('upload')} Pilih gambar atau PDF<input type="file" id="impFile" accept="image/*,application/pdf,.pdf" multiple hidden></label>
        <p class="hint">Resit, screenshot statement atau app bank. PDF: Maybank & UOB.</p>
      </div>`, (sh) => {
      $('#impFile', sh).onchange = (e) => importFiles(sh, Array.from(e.target.files || []));
    });
  }

  function importFiles(sh, files) {
    if (!files.length) return;
    const imgs = files.filter((f) => /^image\//.test(f.type));
    if (imgs.length) scanImages(sh, imgs);
    else readStatement(sh, files[0]);
  }

  // Shrinks a photo to at most `max` px (1600 by default) on the long side, as JPEG base64, so the upload stays small.
  function shrinkImage(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, (max || 1600) / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve({ mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Gambar tak boleh dibuka')); };
      img.src = url;
    });
  }

  // One-time Gemini key: the person pastes it here, Apps Script checks it with Google and keeps it in Script Properties.
  function keyForm(sh, onDone) {
    const body = $('#impBody', sh);
    body.innerHTML = `<div class="note-box">Sekali sahaja: buka <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>, tekan <strong>Create API key</strong>, copy, tampal sini.</div>
      <input class="input" id="gemKey" type="password" placeholder="Kunci Gemini" autocomplete="off" style="margin-top:12px">
      <button class="btn" id="gemSave" style="margin-top:10px">Simpan</button>
      <p class="hint" id="gemMsg"></p>`;
    $('#gemSave', sh).onclick = async () => {
      const key = $('#gemKey', sh).value.trim(), msg = $('#gemMsg', sh);
      if (!key) return;
      msg.textContent = 'Tengah semak...';
      try { await post({ action: 'setkey', key }); toast('Kunci AI disimpan'); onDone(); }
      catch (e) { msg.textContent = /Unknown action/.test(e.message) ? 'Apps Script belum dikemas kini.' : e.message; }
    };
  }

  async function scanImages(sh, files) {
    const body = $('#impBody', sh);
    const fail = (msg) => {
      if (msg === null) return;
      body.innerHTML = `<div class="note-box">${msg}</div><div class="btn-row one"><button class="btn ghost" id="impAgain">Cuba lagi</button></div>`;
      $('#impAgain', sh).onclick = openImportSheet;
    };
    if (!navigator.onLine) return fail('Kena online untuk baca gambar.');
    if (files.length > 8) files = files.slice(0, 8);
    body.innerHTML = `<div class="empty">AI tengah baca ${files.length > 1 ? `${files.length} gambar` : 'gambar'}...</div>`;
    let out;
    try {
      const images = await Promise.all(files.map(shrinkImage));
      const ctx = {
        today: todayStr(),
        accounts: accounts().map((a) => ({ id: a.id, name: a.name, type: ACC_TYPES[a.type] || a.type, last4: a.last4 || '' })),
        categories: [...categories('expense'), ...categories('income')].map((c) => ({ id: c.id, name: c.name, kind: c.kind }))
      };
      out = (await post({ action: 'scan', images, ctx })).scan;
    } catch (e) {
      const m = String(e && e.message || e);
      return fail(/Unknown action/.test(m) ? 'Apps Script belum dikemas kini. Tampal Code.gs baru dan deploy New version.'
        : /GEMINI_API_KEY/.test(m) ? (keyForm(sh, () => scanImages(sh, files)), null)
        : `Gagal baca gambar: ${esc(m)}`);
    }
    const rows = (out && out.rows || []).filter((r) => num(r.amount) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date)))
      .map((r, i) => ({ idx: i, date: r.date, amount: round2(num(r.amount)), dir: r.dir === 'in' ? 'in' : 'out', merchant: String(r.merchant || '').trim(),
        text: String(r.text || '').trim(), raw: String(r.text || '').trim() || [r.merchant, r.detail].filter(Boolean).join(' · '),
        category_id: r.category_id, sure: !!r.sure, lines: [] }));
    if (!rows.length) return fail('Takde transaksi yang boleh dibaca dalam gambar ni.');
    const accId = idx.acc[out.account_id] ? out.account_id : '';
    const dates = rows.map((r) => r.date).sort();
    const st = { bank: 'ai', bankName: out.source_name || 'Gambar', account_id: accId, guessed: !!accId, kind: out.kind, rows, files,
      checks: [], ok: true, date: dates[dates.length - 1], period: dates[dates.length - 1].slice(0, 7) };
    const pick = (id) => { st.account_id = id; renderImport(sh, st, window.KKImport.classify(st, data)); };
    if (accId) pick(accId);
    else {
      body.innerHTML = `<div class="note-box"><strong>${esc(st.bankName)}</strong>: ${rows.length} transaksi. Akaun mana?</div>
        <div class="list" style="margin-top:10px">${accounts().map((a) => `<button class="row" data-pick="${esc(a.id)}">${accMono(a)}<span class="row-main"><span class="t">${esc(a.name)}</span></span></button>`).join('')}</div>`;
      body.querySelectorAll('[data-pick]').forEach((btn) => { btn.onclick = () => pick(btn.dataset.pick); });
    }
  }

  async function readStatement(sh, file) {
    const body = $('#impBody', sh);
    body.innerHTML = '<div class="empty">Tengah baca statement...</div>';
    let st;
    try {
      if (!window.KKImport) throw new Error('Modul import belum dimuatkan. Muat semula app.');
      st = await window.KKImport.readFile(file, (wrong) => window.prompt(wrong ? 'Kata laluan salah. Cuba lagi:' : 'PDF ni berkata laluan. Masukkan kata laluan:'));
    } catch (e) {
      const msg = /password/i.test(String(e && (e.name || e.message))) ? 'Kata laluan PDF tak dimasukkan.' : `Gagal baca PDF: ${esc(e && e.message || e)}`;
      body.innerHTML = `<div class="note-box">${msg}</div><div class="btn-row one"><button class="btn ghost" id="impAgain">Try file lain</button></div>`;
      $('#impAgain', sh).onclick = openImportSheet;
      return;
    }
    if (!st) {
      body.innerHTML = '<div class="note-box">Format statement ni belum support lagi. Buat masa ni: Maybank (akaun simpanan) dan UOB (credit card).</div><div class="btn-row one"><button class="btn ghost" id="impAgain">Try file lain</button></div>';
      $('#impAgain', sh).onclick = openImportSheet;
      return;
    }
    if (!idx.acc[st.account_id]) {
      body.innerHTML = `<div class="note-box">Akaun ${esc(st.bankName)} (${esc(st.account_id)}) tak dijumpai dalam app.</div>`;
      return;
    }
    const res = window.KKImport.classify(st, data);
    renderImport(sh, st, res);
  }

  function renderImport(sh, st, res) {
    const KK = window.KKImport;
    const body = $('#impBody', sh);
    const acc = idx.acc[st.account_id];
    const items = res.items;
    items.forEach((it) => { it.origSel = it.origSel || it.sel; });
    // Scans: a date after today is a misread, so ask for a check.
    const today = todayStr();
    if (st.bank === 'ai') items.forEach((it) => { if (it.row.date > today && it.sel !== 'skip') { it.conf = 'semak'; it.why = 'Tarikh lepas hari ini: check tarikh'; } });
    const expCats = categories('expense'), incCats = categories('income');
    const others = accounts().filter((a) => a.id !== st.account_id);
    const options = (it) => {
      const out = it.row.dir === 'out';
      const cats = (out ? expCats : incCats).map((c) => [`cat:${c.id}`, `${c.icon} ${c.name}`]);
      const tr = others.map((a) => [out ? `tr:${st.account_id}>${a.id}` : `tr:${a.id}>${st.account_id}`, `⇄ ${out ? 'Ke' : 'Dari'} ${a.name}`]);
      tr.push([out ? `tr:${st.account_id}>` : `tr:>${st.account_id}`, `⇄ ${out ? 'Ke' : 'Dari'} akaun sendiri (tak pasti)`]);
      if (st.bank === 'uob' && out && idx.acc.acc_tng) tr.unshift(['tng', '⇄ Topup TNG + caj 1%']);
      const opt = (v, l) => `<option value="${esc(v)}" ${it.sel === v ? 'selected' : ''}>${esc(l)}</option>`;
      return `<optgroup label="${out ? 'Belanja' : 'Masuk'}">${cats.map(([v, l]) => opt(v, l)).join('')}</optgroup>
        <optgroup label="Pindah">${tr.map(([v, l]) => opt(v, l)).join('')}</optgroup>
        <optgroup label="Lain">${opt('skip', 'Jangan rekod')}</optgroup>`;
    };
    const fmtD = (d) => dayLabel(d).split(', ')[1];
    const rowHtml = (it, i) => `<div class="imp-row ${it.conf === 'semak' ? 'semak' : ''} ${it.include ? '' : 'off'}" data-i="${i}">
        <label class="imp-tick"><input type="checkbox" data-inc="${i}" ${it.include ? 'checked' : ''} aria-label="Import baris ni"></label>
        <div class="imp-main">
          <div class="imp-top"><input class="imp-note" data-note="${i}" value="${esc(it.note)}" maxlength="120" aria-label="Nota"><span class="money ${it.row.dir === 'in' ? 'pos' : ''}">${it.row.dir === 'in' ? '+' : '-'}RM${fmtAbs(it.row.amount)}</span></div>
          ${st.bank === 'ai'
            ? `<div class="imp-dated"><input type="date" class="imp-date${it.row.date > today ? ' bad' : ''}" data-date="${i}" value="${esc(it.row.date)}" max="${esc(today)}" aria-label="Tarikh"><span class="imp-raw">${esc(it.row.raw)}</span></div>`
            : `<div class="imp-raw">${esc(fmtD(it.row.date))}, ${esc(it.row.raw)}</div>`}
          ${it.dup ? `<div class="imp-why dup">Dah ada: ${esc(it.dup.note || TX_LABEL[it.dup.type])}, ${esc(fmtD(String(it.dup.date)))}</div>` : `<div class="imp-why">${esc(it.why || '')}</div>`}
          <select class="input imp-sel" data-sel="${i}">${options(it)}</select>
        </div>
      </div>`;
    const groups = [
      ['Kena check', items.filter((it) => it.include && it.conf === 'semak' && it.sel !== 'skip'), 'Ni cadangan app. Tukar kalau salah.'],
      ['Dah ada dalam app', items.filter((it) => it.dup), 'Jumlah dan tarikh sama dengan transaksi sedia ada, jadi tak ditanda.'],
      ['Auto', items.filter((it) => it.include && it.conf !== 'semak' && it.sel !== 'skip' && !it.dup), 'Ikut rules atau rekod lepas.'],
      ['Tak direkod', items.filter((it) => !it.include && !it.dup), st.bank === 'ai' ? '' : 'Contoh: bayaran kad yang dah direkod dari Maybank, atau caj yang dibatalkan oleh refund.']
    ];
    const seen = new Set();
    const groupHtml = groups.map(([label, list, hint]) => {
      list = list.filter((it) => !seen.has(it) && seen.add(it));
      if (!list.length) return '';
      return `<details class="imp-group" ${label === 'Kena check' || st.bank === 'ai' ? 'open' : ''}><summary>${esc(label)} <span class="pill">${list.length}</span></summary>
        ${hint && st.bank !== 'ai' ? `<p class="hint" style="margin:0 2px 8px">${esc(hint)}</p>` : ''}
        <div class="list">${list.map((it) => rowHtml(it, items.indexOf(it))).join('')}</div></details>`;
    }).join('');
    const checks = st.checks.map((c) => `<div class="imp-check ${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✗'} ${esc(c.label)}${c.ok || c.got == null ? '' : `: dapat RM${KK.fmt(c.got)}, statement RM${c.want == null ? '?' : KK.fmt(c.want)}`}${c.detail ? ` (${esc(c.detail)})` : ''}</div>`).join('');
    const aiHead = st.bank === 'ai' ? `<div class="note-box">
        <strong>${esc(st.bankName)}</strong>, ${st.rows.length} transaksi
        <select class="input" id="impAcc" style="margin-top:8px" aria-label="Akaun">${accounts().map((a) => `<option value="${esc(a.id)}" ${a.id === st.account_id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>
      </div>` : '';
    // A photographed receipt can be kept for tax. With several receipts at once we can't tell which photo belongs to which expense.
    const receipt = st.bank === 'ai' && st.kind === 'receipt' && cukaiReady() && items.some((it) => it.row.dir === 'out');
    const canKeep = receipt && (st.files.length === 1 || items.length === 1);
    if (canKeep && !st.ck) {
      const had = items[0].dup && cukaiOf(items[0].dup.id);
      st.ck = Object.assign({ on: false }, had ? { pct: num(had.pct), category: had.category } : cukaiGuess(items[0].note));
    }
    const ckHtml = () => (st.ck.on ? `${cukaiFields(st.ck)}<p class="hint">Gambar resit disimpan dalam Drive kau.</p>` : '');
    const ckHead = canKeep ? `<label class="cukai-tick"><input type="checkbox" id="ckOn" ${st.ck.on ? 'checked' : ''}><span>Untuk content (simpan resit untuk cukai)</span></label><div id="ckBox">${ckHtml()}</div>`
      : receipt ? '<p class="hint">Nak simpan resit untuk cukai: scan satu resit setiap kali.</p>' : '';
    // Which expenses the photo belongs to: rows being imported now, or the matching one already in the app.
    const keepFor = () => (canKeep && st.ck.on ? items.filter((it) => it.row.dir === 'out' && (it.include ? it.sel.startsWith('cat:') : it.dup && it.dup.type === 'expense')) : []);
    body.innerHTML = st.bank === 'ai' ? `${aiHead}${ckHead}
      ${res.already ? '<div class="note-box warn-box" style="margin-top:10px">Gambar ni pernah import. Baris yang sepadan tak ditanda.</div>' : ''}
      ${groupHtml}
      <div class="imp-foot"><button class="btn" id="impGo"></button></div>` : `
      <div class="note-box">
        <strong>${esc(acc.name)}</strong>, statement ${esc(dayLabel(st.date).split(', ')[1])} ${esc(st.date.slice(0, 4))}, ${st.rows.length} baris
        <div style="margin-top:8px">${checks}</div>
      </div>
      ${st.ok ? '' : '<div class="note-box bad-box" style="margin-top:10px">Jumlah tak match dengan statement, maksudnya ada baris yang tak terbaca betul. Import disekat supaya data tak lari. Hantar PDF ni kepada Claude untuk dibaiki.</div>'}
      ${res.already ? `<div class="note-box warn-box" style="margin-top:10px">Statement ni pernah import (${res.already} rekod dengan sumber ${esc(res.source)}). Baris yang sepadan tak ditanda.</div>` : ''}
      ${st.ok ? groupHtml : ''}
      <div class="imp-foot">${st.ok ? '<button class="btn" id="impGo"></button>' : '<button class="btn ghost" id="impAgain">Try file lain</button>'}</div>`;

    const count = () => items.filter((it) => it.include && it.sel !== 'skip').reduce((n, it) => n + (it.sel === 'tng' ? 2 : 1), 0);
    const refresh = () => { const b = $('#impGo', sh); if (b) { const n = count(), k = keepFor().length; b.textContent = n ? `Import ${n} transaksi${k ? ' + resit' : ''}` : k ? 'Simpan resit untuk cukai' : 'Takde nak import'; b.disabled = !n && !k; } };
    refresh();
    const again = $('#impAgain', sh);
    if (again) again.onclick = openImportSheet;
    const accSel = $('#impAcc', sh);
    if (accSel) accSel.onchange = () => { st.account_id = accSel.value; renderImport(sh, st, window.KKImport.classify(st, data)); };
    body.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'ckOn') { st.ck.on = t.checked; $('#ckBox', sh).innerHTML = ckHtml(); }
      if (t.id === 'ckPct') st.ck.pct = pctOf(t.value);
      if (t.id === 'ckCat') st.ck.category = t.value;
      if (t.dataset.inc != null) { const it = items[+t.dataset.inc]; it.include = t.checked; t.closest('.imp-row').classList.toggle('off', !t.checked); }
      if (t.dataset.date != null) {
        const it = items[+t.dataset.date];
        if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) { it.row.date = t.value; t.classList.toggle('bad', t.value > today); }
        else t.value = it.row.date;
      }
      if (t.dataset.sel != null) {
        const it = items[+t.dataset.sel];
        it.sel = t.value;
        it.include = t.value !== 'skip';
        const row = t.closest('.imp-row');
        row.classList.toggle('off', !it.include);
        row.classList.remove('semak');
        $('[data-inc]', row).checked = it.include;
      }
      refresh();
    });
    body.addEventListener('input', (e) => { if (e.target.dataset.note != null) items[+e.target.dataset.note].note = e.target.value; });
    const go = $('#impGo', sh);
    if (go) go.onclick = () => {
      const ops = [];
      items.forEach((it) => {
        // A statement row that matches an auto debit the app recorded: keep that record, take the statement's real amount and date.
        const ad = it.dup && it.dup.source === 'auto' ? it.dup : null;
        if (ad && (!same2(num(ad.amount), it.row.amount) || String(ad.date).slice(0, 10) !== it.row.date)) {
          ops.push({ op: 'upsert', tab: 'Transactions', row: { id: ad.id, amount: it.row.amount, date: it.row.date, source: res.source } });
        }
        if (!it.include || it.sel === 'skip') return;
        const rows = KK.toTx(st, Object.assign({}, it, { note: String(it.note || '').trim(), commitment_id: it.sel === it.origSel ? it.commitment_id : '' }), res.source);
        rows.forEach((row) => ops.push({ op: 'upsert', tab: 'Transactions', row }));
      });
      const ckPct = $('#ckPct', sh);
      if (ckPct) st.ck.pct = pctOf(ckPct.value);
      const keep = keepFor();
      if (!ops.length && !keep.length) return;
      closeSheet();
      if (ops.length) {
        ui.tab = 'tx';
        ui.month = st.period;
        ui.search = '';
        commit(ops, `${ops.length} transaksi masuk dari ${acc.name}`);
      }
      const jobs = keep.map((it) => (data.transactions || []).find((t) => t.id === (it.include ? it.id : it.dup.id))).filter(Boolean)
        .map((t) => ({ row: Object.assign({}, cukaiOf(t.id) || cukaiFromTx(t), { pct: st.ck.pct, category: st.ck.category }), files: st.files }));
      if (jobs.length) openReceiptUpload(jobs);
    };
  }

  function openSettings() {
    const demo = cfg && cfg.demo;
    openSheet(`${sheetHead('Settings')}
      <div class="note-box">${demo ? 'Mode demo. Data contoh disimpan dalam browser ni je.' : `Connected ke Apps Script.<br>${waiting() ? `<strong>${waiting()}</strong> perubahan tunggu sync.` : 'Semua perubahan dah sync.'}${syncError ? `<br>Ralat terakhir: ${esc(syncError)}` : ''}`}</div>
      <div class="form-grid" style="margin-top:14px">
        ${demo ? '' : '<button class="btn" id="sSync">Sync sekarang</button>'}
        ${demo ? '' : '<button class="btn ghost" id="sImport">Import resit / statement</button>'}
        ${demo ? '' : '<button class="btn ghost" id="sLink">Copy link setup</button>'}
        ${demo ? '' : '<button class="btn ghost" id="sKey">Kunci AI (Gemini)</button>'}
        <button class="btn ghost" id="sCsv">Export transaksi (CSV)</button>
        <button class="btn ghost" id="sDisc">${demo ? 'Keluar demo' : 'Tukar connection'}</button>
      </div>
      <p class="hint">Tarikh mula baki: ${esc(openingDate() || 'takde')}. Transaksi sebelum tarikh ni disimpan sebagai sejarah dan tak ubah baki akaun.</p>
      <p class="hint">baki. v${VERSION}</p>`, (sh) => {
      const s = $('#sSync', sh);
      if (s) s.onclick = () => { closeSheet(); sync().then(() => toast(syncError ? 'Sync fail' : 'Dah sync')); };
      const im = $('#sImport', sh);
      if (im) im.onclick = openImportSheet;
      const ky = $('#sKey', sh);
      if (ky) ky.onclick = () => { const body = document.createElement('div'); body.id = 'impBody'; sh.querySelector('.form-grid').replaceWith(body); keyForm(sh, () => closeSheet()); };
      const lk = $('#sLink', sh);
      if (lk) lk.onclick = async () => {
        const link = setupLink();
        try { await navigator.clipboard.writeText(link); toast('Link setup dah copy. Simpan dalam Notes atau password manager, jangan share tau.'); }
        catch (e) { window.prompt('Copy link setup ni. Jangan share, sesiapa ada link ni boleh buka data kau:', link); }
      };
      $('#sCsv', sh).onclick = exportCsv;
      $('#sDisc', sh).onclick = () => {
        if (!demo && waiting() && !confirm(`${waiting()} perubahan belum sync akan hilang. Teruskan jugak?`)) return;
        localStorage.removeItem(LS.cfg); localStorage.removeItem(LS.data); localStorage.removeItem(LS.queue); localStorage.removeItem(LS.cukai);
        cfg = null; data = null; queue = []; cukaiQ = []; cukaiErr = ''; closeSheet(); render();
      };
    });
  }

  function exportCsv() {
    const cols = ['date', 'type', 'amount', 'account', 'to_account', 'category', 'group', 'note'];
    const rows = (data.transactions || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).map((t) => [
      t.date, t.type, t.amount, (idx.acc[t.account_id] || {}).name || '', (idx.acc[t.to_account_id] || {}).name || '',
      (idx.cat[t.category_id] || {}).name || '', (idx.cat[t.category_id] || {}).group || '', t.note || ''
    ]);
    const csv = [cols].concat(rows).map((r) => r.map((v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `kewanganku-${todayStr()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (t && t.classList.contains('tab')) { ui.tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
    const a = e.target.closest('[data-act]');
    if (!a || a.closest('#sheetRoot')) return;
    const act = a.dataset.act;
    if (act === 'tab') { ui.tab = a.dataset.tab; ui.ovYear = ui.ovMonth = null; render(); window.scrollTo(0, 0); }
    else if (act === 'month') { ui.month = shiftMonth(ui.month, +a.dataset.d); ui.search = ''; render(); }
    else if (act === 'month-now') { ui.month = todayStr().slice(0, 7); render(); }
    else if (act === 'add') openTxSheet();
    else if (act === 'edit-tx') { const tx = data.transactions.find((x) => x.id === a.dataset.id); if (tx) openTxSheet({ tx }); }
    else if (act === 'pay') {
      const c = data.commitments.find((x) => x.id === a.dataset.id);
      if (c) {
        const now = todayStr();
        const date = now.slice(0, 7) === ui.month ? now : `${ui.month}-${String(Math.min(num(c.due_day) || 1, 28)).padStart(2, '0')}`;
        const kind = commitKind(c);
        const x = flexPay(c) || partPay(c) ? monthCommitments(ui.month).find((y) => y.c.id === c.id) : null;
        const amt = x ? '' : commitAmount(c);
        openTxSheet({
          type: kind, amount: amt || '', payInfo: x ? { owed: x.owed, paid: x.paid, txs: x.txs, target: x.target || 0 } : null, category_id: kind === 'transfer' ? '' : c.category_id,
          account_id: c.account_id || undefined, to_account_id: kind === 'transfer' ? c.to_account_id : '',
          note: c.name, commitment_id: c.id, date, for_month: ui.month
        });
      }
    }
    else if (act === 'acc') { const acc = idx.acc[a.dataset.id]; if (acc) openAccountSheet(acc); }
    else if (act === 'new-acc') openAccountForm(null);
    else if (act === 'manage-commit') openCommitManager();
    else if (act === 'manage-budget') openBudgetEditor();
    else if (act === 'group') openGroupSheet(a.dataset.g);
    else if (act === 'cat-budget') openCatBudgetSheet(a.dataset.id);
    else if (act === 'income-src') openIncomeSrcSheet(a.dataset.id);
    else if (act === 'import') openImportSheet();
    else if (act === 'ov-year' || act === 'ov-month') {
      if (act === 'ov-year') { ui.ovYear = a.dataset.y; ui.ovMonth = null; } else { ui.ovYear = a.dataset.m.slice(0, 4); ui.ovMonth = a.dataset.m; }
      const row = a.classList.contains('ov-yr'), step = a.getAttribute('aria-label');
      render();
      if (row) return window.scrollTo(0, 0); // the figures that changed are at the top
      // The page is redrawn, so put the keyboard back on what was pressed.
      const again = $(act === 'ov-month' ? `.yc-col[data-m="${ui.ovMonth}"]` : `.ov-year [aria-label="${step}"]`);
      if (again) again.focus({ preventScroll: true });
    }
    else if (act === 'ov-open') { ui.month = a.dataset.m; ui.tab = 'tx'; ui.search = ''; render(); window.scrollTo(0, 0); }
    else if (act === 'cukai-year') { ui.cukaiYear = a.dataset.y; render(); }
    else if (act === 'cukai-row') { const r = (data.cukai || [])[+a.dataset.i]; if (r) openCukaiSheet(r); }
    else if (act === 'cukai-retry') { cukaiErr = ''; sync(); }
    else if (act === 'cukai-drop') { if (confirm('Buang perubahan yang belum disimpan?')) { cukaiQ = []; save(LS.cukai, cukaiQ); cukaiErr = ''; render(); sync(); } }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'txSearch') {
      ui.search = e.target.value;
      $('#txList').innerHTML = txList();
    }
  });
  // The + button opens a small menu: scan a receipt/statement straight from the camera or gallery, or add by hand.
  const fabMenu = $('#fabMenu');
  const toggleFab = (open) => { fabMenu.hidden = !open; $('#addBtn').classList.toggle('open', open); };
  $('#addBtn').onclick = () => { if (data) toggleFab(fabMenu.hidden); };
  fabMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fab]');
    toggleFab(false);
    if (!b) return;
    if (b.dataset.fab === 'add') openTxSheet();
    else if (cfg && cfg.demo) toast('Scan kena connect ke Sheet dulu');
    else $('#quickScan').click();
  });
  document.addEventListener('click', (e) => { if (!fabMenu.hidden && !e.target.closest('#fabMenu, #addBtn')) toggleFab(false); });
  window.addEventListener('scroll', () => { if (!fabMenu.hidden) toggleFab(false); }, { passive: true });
  $('#quickScan').onchange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    openImportSheet();
    importFiles($('#sheetRoot .sheet'), files);
  };
  /* the add button steps aside while scrolling down so it never covers amounts, and returns on scroll up */
  {
    const fab = $('#addBtn');
    document.documentElement.classList.add('js');
    let lastY = window.scrollY;
    const solid = () => document.documentElement.classList.toggle('scrolled', window.scrollY > 6);
    solid();
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      solid();
      if (y <= 120 || y < lastY - 4) fab.classList.remove('away');
      else if (y > lastY + 4) fab.classList.add('away');
      lastY = y;
    }, { passive: true });
  }
  $('#settingsBtn').onclick = () => { if (data) openSettings(); };
  $('#privacyBtn').onclick = () => { ui.private = !ui.private; render(); };
  $('#settingsBtn').innerHTML = icon('gear');
  document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = icon(el.dataset.icon); });
  window.addEventListener('online', sync);
  window.addEventListener('offline', setSync);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    // The app was left open overnight: refresh day counts, and move on to the new month if it was on the current one.
    const now = todayStr();
    if (now !== openDay) {
      if (ui.month === openDay.slice(0, 7)) ui.month = now.slice(0, 7);
      openDay = now;
      if (data) render();
    }
    sync();
  });

  /* ---------- demo data (fictional) ---------- */
  function demoData() {
    const m = todayStr().slice(0, 7), pm = shiftMonth(m, -1);
    const d = (mm, day) => `${mm}-${String(day).padStart(2, '0')}`;
    const cats = [
      ['cat_loan', 'Loan & Ansuran', 'expense', 'Fixed', '🏦'], ['cat_sub', 'Langganan', 'expense', 'Fixed', '🔁'],
      ['cat_dapur', 'Barang Dapur', 'expense', 'Household', '🛒', 400], ['cat_elektrik', 'Bil Elektrik', 'expense', 'Household', '⚡'],
      ['cat_telco', 'Telco & Internet', 'expense', 'Telco', '📱'], ['cat_minyak', 'Minyak', 'expense', 'Transport', '⛽', 200],
      ['cat_tol', 'Tol & Parking', 'expense', 'Transport', '🛣️', 60], ['cat_anak', 'Anak', 'expense', 'Family', '🍼', 250],
      ['cat_family', 'Keluarga', 'expense', 'Family', '👪'], ['cat_makan', 'Makan Luar', 'expense', 'Lifestyle', '🍜', 250],
      ['cat_shopping', 'Shopping', 'expense', 'Lifestyle', '🛍️'], ['cat_simpan', 'Simpanan', 'expense', 'Savings', '💰'],
      ['cat_sekali', 'Sekali Sekala', 'expense', 'One Time', '🎯'],
      ['cat_gaji', 'Gaji', 'income', 'Salary', '💼'], ['cat_side', 'Kerja Sampingan', 'income', 'Affiliate', '💎']
    ].map((c, i) => ({ id: c[0], name: c[1], kind: c[2], group: c[3], icon: c[4], budget: c[5] || '', order: i + 1, archived: false }));
    const accs = [
      ['acc_bank', 'Bank Utama', 'bank', 'debit', 2150, '', '#E3B23C'], ['acc_ew', 'E-Wallet', 'ewallet', 'debit', 85, '', '#3D6FD8'],
      ['acc_cash', 'Tunai', 'cash', 'debit', 60, '', '#2E9E6A'], ['acc_cc', 'Kad Kredit', 'card', 'credit', -640, 5000, '#C43B3B'],
      ['acc_pl', 'PayLater', 'bnpl', 'credit', -120, 1500, '#B8D432'], ['acc_car', 'Pinjaman Kereta', 'loan', 'borrowed', -18400, '', '#8B5CF6'],
      ['acc_asb', 'ASB', 'invest', 'invest', 6200, '', '#2B4BA0'], ['acc_epf', 'KWSP', 'invest', 'invest', 24800, '', '#A07C2C']
    ].map((a, i) => ({ id: a[0], name: a[1], type: a[2], group: a[3], last4: '', opening_balance: a[4], credit_limit: a[5], color: a[6], order: i + 1, archived: false, note: '' }));
    const coms = [
      ['com_salary', 'Gaji masuk', '', 1, 'cat_gaji', 'acc_bank', 'income', ''],
      ['com_car', 'Ansuran kereta', 520, 5, 'cat_loan', 'acc_bank', 'expense', ''],
      ['com_net', 'Internet rumah', 99, 10, 'cat_telco', 'acc_bank', 'expense', ''],
      ['com_tnb', 'Bil elektrik', 160, 15, 'cat_elektrik', 'acc_bank', 'expense', ''],
      ['com_pl', 'Bayar PayLater', '', 20, '', 'acc_cc', 'transfer', 'acc_pl'],
      ['com_cc', 'Bayar kad kredit', '', 25, '', 'acc_bank', 'transfer', 'acc_cc'],
      ['com_str', 'Langganan streaming', 25, '', 'cat_sub', 'acc_cc', 'expense', '']
    ].map((c) => ({ id: c[0], name: c[1], amount: c[2], due_day: c[3], category_id: c[4], account_id: c[5], start_month: '', end_month: '', active: true, note: '', kind: c[6], to_account_id: c[7] }));
    const tx = [];
    const add = (date, type, amount, account_id, category_id, note, extra) => tx.push(Object.assign({ id: uid('tx'), date, type, amount, account_id, to_account_id: '', category_id, commitment_id: '', note, source: 'demo', created_at: date + 'T09:00:00' }, extra || {}));
    const today = Math.max(1, Number(todayStr().slice(8, 10)));
    [[pm, 28], [m, Math.min(today, 28)]].forEach(([mm, last], k) => {
      add(d(mm, 1), 'income', 3800, 'acc_bank', 'cat_gaji', 'Gaji', { commitment_id: 'com_salary' });
      if (last >= 5) add(d(mm, 5), 'expense', 520, 'acc_bank', 'cat_loan', 'Ansuran kereta', { commitment_id: 'com_car' });
      if (last >= 10) add(d(mm, 10), 'expense', 99, 'acc_bank', 'cat_telco', 'Internet rumah', { commitment_id: 'com_net' });
      if (last >= 6) add(d(mm, 6), 'expense', 186.4, 'acc_cc', 'cat_dapur', 'Pasar raya');
      if (last >= 7) add(d(mm, 7), 'expense', 60, 'acc_cc', 'cat_minyak', 'Isi minyak');
      if (last >= 9) add(d(mm, 9), 'expense', 23.5, 'acc_ew', 'cat_makan', 'Nasi lemak & kopi');
      if (last >= 12) add(d(mm, 12), 'income', 640, 'acc_bank', 'cat_side', 'Komisen sampingan');
      if (last >= 12) add(d(mm, 12), 'transfer', 100, 'acc_bank', '', 'Topup e-wallet', { to_account_id: 'acc_ew' });
      if (last >= 14) add(d(mm, 14), 'expense', 89.9, 'acc_pl', 'cat_shopping', 'Kasut anak');
      if (last >= 15 && k === 0) add(d(mm, 15), 'expense', 160, 'acc_bank', 'cat_elektrik', 'Bil elektrik', { commitment_id: 'com_tnb' });
      if (last >= 16) add(d(mm, 16), 'expense', 42, 'acc_ew', 'cat_tol', 'Tol');
      if (last >= 18) add(d(mm, 18), 'expense', 68, 'acc_cc', 'cat_anak', 'Susu & lampin');
      if (last >= 20) add(d(mm, 20), 'transfer', 300, 'acc_bank', '', 'Simpan ASB', { to_account_id: 'acc_asb' });
      if (last >= 21) add(d(mm, 21), 'expense', 54, 'acc_ew', 'cat_makan', 'Makan malam keluarga');
    });
    const net = tx.filter((t) => t.commitment_id === 'com_net').pop();
    const cukai = [
      { id: net.id, date: net.date, item: 'Internet rumah', category: 'Internet', kind: 'Belanja', amount: 99, pct: 40, account: 'Bank Utama', receipt: 'Bil', files: [], note: '' },
      { id: 'demo_ck2', date: d(pm, 8), item: 'Lampu video', category: 'Peralatan', kind: 'Belanja', amount: 75, pct: 100, account: 'Kad Kredit', receipt: '', files: [], note: '' }
    ];
    return { accounts: accs, categories: cats, commitments: coms, transactions: tx, settings: { opening_date: '' }, cukai };
  }

  /* ---------- boot ---------- */
  if (data) reindex();
  const fromLink = readSetupLink();
  if (fromLink && !(cfg && !cfg.demo && cfg.url === fromLink.url && cfg.token === fromLink.token && data)) {
    if (cfg && !cfg.demo && waiting()) { render(); sync(); toast(`${waiting()} perubahan belum sync. Sync dulu baru guna link setup.`); }
    else {
      cfg = null; data = null; render();
      const msg = $('#cfgMsg');
      if (msg) msg.textContent = 'Connecting guna link setup...';
      connect(fromLink.url, fromLink.token).then((err) => {
        if (err) { render(); const m2 = $('#cfgMsg'); if (m2) m2.textContent = `Link setup: ${err}`; return; }
        render(); toast('Connected guna link setup');
      });
    }
  } else {
    if (cfg && !cfg.demo) askPersist();
    render();
    sync();
  }
  // A setup link opened while the app is already open only changes the hash; reload so boot reads it.
  window.addEventListener('hashchange', () => { if (/^#setup=/.test(location.hash)) location.reload(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support unavailable */ });
  }
})();
