// Absen Satpam Nawasena: menambah satu baris ke sheet "Absen" setiap kali ada absen.
// Pasang lewat Google Sheets: Extensions > Apps Script. Langkahnya ada di README.md.

const NAMA_SATPAM = ["Awi", "Iyan"];
const ZONA = "Asia/Jakarta";
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (!NAMA_SATPAM.includes(data.nama)) return balas({ ok: false, error: "Nama tidak dikenal" });
    if (!/^[a-z0-9]{10,40}$/.test(data.id)) return balas({ ok: false, error: "ID tidak valid" });

    lock.waitLock(15000);
    // Kiriman ulang dengan ID yang sama tidak dicatat dua kali.
    const cache = CacheService.getScriptCache();
    const lama = cache.get(data.id);
    if (lama) return balas(JSON.parse(lama));

    // Waktu diambil dari server, bukan dari jam HP.
    const now = new Date();
    const tanggal = Utilities.formatDate(now, ZONA, "yyyy-MM-dd");
    const jam = Utilities.formatDate(now, ZONA, "HH:mm:ss");
    const hari = HARI[Number(Utilities.formatDate(now, ZONA, "u")) % 7];

    const sheet = ambilSheet();
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, 4)
      .setNumberFormat("@")
      .setValues([[tanggal, hari, jam, data.nama]]);
    SpreadsheetApp.flush();

    const hasil = { ok: true, nama: data.nama, tanggal, hari, jam };
    cache.put(data.id, JSON.stringify(hasil), 21600);
    return balas(hasil);
  } catch (err) {
    console.error(err);
    return balas({ ok: false, error: "Gagal mencatat" });
  } finally {
    lock.releaseLock();
  }
}

function ambilSheet() {
  const file = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = file.getSheetByName("Absen");
  if (!sheet) {
    sheet = file.insertSheet("Absen");
    sheet.appendRow(["Tanggal", "Hari", "Jam", "Nama"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function balas(isi) {
  return ContentService.createTextOutput(JSON.stringify(isi)).setMimeType(ContentService.MimeType.JSON);
}
