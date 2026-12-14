# Menyambungkan absen ke Google Sheets

1. Buat spreadsheet baru di https://sheets.new, beri nama misalnya "Absen Satpam".
2. Buka **Extensions > Apps Script**, hapus isi `Code.gs`, lalu tempel isi `Code.gs` dari folder ini. Simpan.
3. Klik **Deploy > New deployment**, pilih jenis **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Klik **Deploy**, beri izin, lalu salin **Web app URL** (berakhiran `/exec`).
5. Tempel URL itu di `docs/config.js`, lalu commit dan push.

Kalau `Code.gs` diubah lagi: **Deploy > Manage deployments > Edit > New version**, supaya URL tetap sama.
