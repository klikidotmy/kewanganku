# baki.

(Repo: kewanganku.)

PWA kewangan peribadi. Data disimpan dalam Google Sheet sendiri melalui Apps Script. Repo ni tak simpan sebarang data kewangan: URL Apps Script dan token disimpan dalam pelayar telefon sahaja.

## Ciri

- Tambah transaksi dengan keypad: belanja, masuk, pindah antara akaun
- Akaun debit, kad kredit dan PayLater (dengan baki had), pinjaman, pelaburan, dan nilai bersih
- Komitmen bulanan dengan checklist bayar / belum bayar
- Bajet ikut kategori dan ringkasan ikut kumpulan
- Overview tahunan: baki bersih setahun, graf masuk dan keluar 12 bulan, tahun ke tahun, dan ke mana duit pergi
- Kemas kini baki sebenar akaun (direkod sebagai pelarasan, bukan belanja)
- Berfungsi offline: perubahan disimpan dan sync bila online semula
- Mod privasi untuk kaburkan angka
- Import penyata PDF (Maybank simpanan, UOB kad kredit): dibaca dalam pelayar dengan pdf.js (`vendor/pdfjs`), jumlah disemak dengan penyata, kategori dicadangkan dari peraturan (`importer.js`) dan rekod lepas. Baris yang dah ada (jumlah sama, tarikh ±2 hari) tak ditanda. Tiada data dihantar ke pihak luar.
- Scan gambar: snap resit atau screenshot statement / app bank, AI (Gemini) baca dan cadangkan akaun + kategori. Gambar dikecilkan dalam telefon, dihantar ke Apps Script kau sendiri, dan Apps Script panggil Gemini. Kunci Gemini disimpan dalam Script Properties sahaja.
- Cukai content (Ringkasan > Cukai content): tanda belanja sebagai "Untuk content" dengan peratus guna, simpan resit (gambar atau PDF) ke Google Drive sendiri, dan satu paparan setahun: duit content masuk, belanja boleh tolak, resit yang belum ada. Masa scan resit, tanda "Untuk content" dan gambar terus disimpan. Ni rekod sahaja, app tak kira cukai.

## Setup backend (sekali sahaja)

1. Buka Google Sheet **KewanganKu DB**, pergi ke Extensions > Apps Script.
2. Padam kod contoh, tampal isi `apps-script/Code.gs`, simpan.
3. Pilih fungsi `setup` dan tekan Run. Luluskan kebenaran. Salin token dari Execution log.
4. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Deploy dan salin URL yang berakhir dengan `/exec`.
5. Buka app, tampal URL dan token, tekan Sambung.

Untuk scan gambar: dapatkan kunci API di aistudio.google.com/apikey dan tampal dalam app (Settings > Kunci AI, atau bila diminta masa import). Apps Script semak kunci tu dengan Google dan simpan dalam Script Properties sebagai `GEMINI_API_KEY`. Pilihan: `GEMINI_MODEL` (dicuba dulu; kalau sesak atau ditutup, Apps Script cuba model Flash lain).

Kemas kini kod Apps Script nanti: Deploy > Manage deployments > edit > Version: New version. Jangan buat New deployment, sebab URL akan bertukar.

Untuk simpan resit cukai: selepas tampal `Code.gs` terkini, run fungsi `setupCukai` sekali dan luluskan kebenaran Google Drive **sebelum** deploy New version. Resit masuk folder `Cukai/<tahun>/Resit Belanja Content` dalam Drive kau dan tak dikongsi dengan sesiapa. App tak pernah padam fail dalam Drive.

Kalau token bocor, jalankan `rotateToken()` dan masukkan token baru dalam app.

## Reminder Telegram (pilihan)

Apps Script boleh hantar reminder ke Telegram sendiri, walaupun app dan komputer tertutup.

1. Apps Script > Project Settings > **Script Properties**, tambah:
   - `TELEGRAM_BOT_TOKEN`: token bot dari @BotFather
   - `TELEGRAM_CHAT_ID`: ID chat atau group (group bermula `-100`)
   - `TELEGRAM_THREAD_ID`: ID topik dalam group (pilihan)
2. Tampal `apps-script/Code.gs` terkini, simpan, kemudian Deploy > Manage deployments > edit > Version: New version.
3. Pilih fungsi `testTelegram` dan tekan Run. Mesej ujian patut masuk Telegram.
4. Pilih fungsi `installReminders` dan tekan Run (sekali sahaja). Ia buat tab **Notify** dan dua trigger:
   - `dailyDigest` setiap hari pukul 8 pagi: bil lambat, bil hari ni dan esok, budget 85% ke atas, hutang card berbanding `plan_card_max_amount`. Tak hantar apa-apa kalau semua ok.
   - `processNotify` setiap 5 minit: hantar setiap baris baru dalam tab Notify (mesej dalam lajur B) dan cop masa dalam lajur C.

Token bot tak pernah masuk repo ni atau app.

### Belanja dan Baki Bank (pilihan)

Bot yang sama boleh baca dua topik dalam group peribadi: **Belanja** dan **Baki Bank**. Bot mesti admin dalam group itu, dan hanya mesej tuan punya dibaca.

- Belanja: taip `makan 12.50 tng`, `semalam tol 8.60`, `masuk 500 gaji maybank`, atau hantar gambar resit. Bot rekod dalam tab Transactions (`source` = `telegram`) dan balas baki terkini. Edit mesej untuk betulkan, balas `batal` untuk buang. Tanpa nama akaun, bot guna akaun yang paling kerap dipakai.
- Baki Bank: baki semua akaun setiap pagi pukul 8. Taip `baki` untuk tengok sekarang, atau `maybank 1234.50` untuk banding angka bank dengan app. Angka ikut rekod app, bukan terus dari bank.

Pasang: buat fungsi kecil di hujung projek Apps Script (jangan dalam repo) dan run sekali:

```js
function pasangHQ() { pasangTelegram_({ chat: '-100...', duit: 0, belanja: 0, baki: 0, owner: 0 }); }
```

`chat` = ID group, `duit` / `belanja` / `baki` = ID topik, `owner` = ID Telegram kau. Tak perlu deploy version baru. Bot dibaca melalui `getUpdates`, jadi jangan guna webhook atau skrip lain yang panggil `getUpdates` untuk bot yang sama. Balasan ambil masa sehingga seminit (sehingga 10 minit antara 12 malam dan 6 pagi).

Ujian: `node apps-script/telegram.test.js`

## Struktur Sheet

| Tab | Isi |
|---|---|
| Transactions | id, date, type (expense / income / transfer / adjust), amount, account_id, to_account_id, category_id, commitment_id, note, source, created_at, updated_at |
| Accounts | id, name, type, group (debit / credit / borrowed / invest), last4, opening_balance (hutang negatif), credit_limit, color, order, archived, note |
| Categories | id, name, kind, group, icon, budget, order, archived |
| Commitments | id, name, amount, due_day, category_id, account_id, start_month, end_month, active, note, kind, to_account_id, partial, auto (TRUE = app rekod sendiri bila sampai hari bulan) |
| Settings | opening_date: transaksi sebelum tarikh ni disimpan sebagai sejarah dan tak ubah baki akaun. Duit masuk tahun sebelum app ada boleh diisi sebagai `sejarah_<tahun>_<id kategori>` dengan 12 jumlah dari Januari, contoh `100 \| 0 \| 250 ...`, `belanja_<tahun>_<id kategori>` untuk belanja (selain id kategori: `tunai`, `kad`, `ewallet`, `simpan`), dan `sejarah_<tahun>_nota` untuk apa yang belum lengkap. Bulan yang ada transaksi sebenar guna transaksi tu |
| Belanja Content | Tarikh, Perkara, Kategori, Jenis (Belanja / Modal), Jumlah, % Guna Bisnes, Anggaran Boleh Tolak (formula), Akaun Bayar, Resit / Link, ID Transaksi, Nota. Dibaca dan ditulis oleh bahagian Cukai; dipadankan melalui ID Transaksi |
| Sampel Percuma | Rekod cukai, diisi terus dalam Sheet. App tak baca atau tulis tab ni |
