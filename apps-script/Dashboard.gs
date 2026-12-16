// Membuat tab "Dashboard Absen" dari data di tab "Absen".
// Tambahkan sebagai file baru di proyek Apps Script yang sama dengan Code.gs,
// lalu jalankan buatDashboard satu kali. Setelah itu isinya ikut berubah sendiri.
// Menjalankan lagi akan membuat ulang tab "Dashboard Absen" saja; data absen tidak disentuh.

const JUMLAH_HARI = 14;

function buatDashboard() {
  const file = SpreadsheetApp.getActiveSpreadsheet();
  file.setSpreadsheetTimeZone(ZONA); // supaya TODAY() mengikuti WIB
  ambilSheet();

  const nama = "Dashboard Absen";
  const d = file.getSheetByName(nama) || file.insertSheet(nama);
  d.getCharts().forEach((c) => d.removeChart(c));
  d.clear();
  d.clearConditionalFormatRules();
  d.setHiddenGridlines(true);

  // Pemisah titik koma berlaku di semua pengaturan bahasa Google Sheets.
  const hariIni = 'TEXT(TODAY();"yyyy-mm-dd")';
  const bulanIni = 'TEXT(TODAY();"yyyy-mm")';
  const akhir = (kol) => `=IFERROR(INDEX(Absen!${kol}:${kol};MAX(2;COUNTA(Absen!D:D)))&"";"")`;

  d.getRange("A1").setValue("Absen Satpam Nawasena").setFontSize(18).setFontWeight("bold");

  // Dua kolom saja, supaya muat di layar HP.
  const terakhirTgl = `IFERROR(DATEVALUE(${akhir("A").slice(1)});"")`;
  d.getRange("A3:B3").setValues([["Absen terakhir", "Waktu"]]);
  d.getRange("A4:B4").setFormulas([[
    akhir("D"),
    `=IF(${terakhirTgl}="";"";${akhir("B").slice(1)}&", "&DAY(${terakhirTgl})&" "&CHOOSE(MONTH(${terakhirTgl});"Jan";"Feb";"Mar";"Apr";"Mei";"Jun";"Jul";"Agu";"Sep";"Okt";"Nov";"Des")&", "&LEFT(${akhir("C").slice(1)};5))`,
  ]]);

  d.getRange("A6:D6").setValues([["Nama", "Hari ini", "Bulan ini", "Absen terakhir"]]);
  NAMA_SATPAM.forEach((n, i) => {
    const r = 7 + i;
    d.getRange(r, 1).setValue(n);
    d.getRange(r, 2, 1, 3).setFormulas([[
      `=SUMPRODUCT((Absen!A2:A=${hariIni})*(Absen!D2:D=A${r}))`,
      `=SUMPRODUCT((LEFT(Absen!A2:A;7)=${bulanIni})*(Absen!D2:D=A${r}))`,
      // Absen terakhir orang ini, hari apa pun. Baris di tab Absen urut waktu, jadi ambil yang paling bawah.
      `=IFERROR(LET(t;FILTER(Absen!A2:C;Absen!D2:D=A${r});x;INDEX(t;ROWS(t);1);d;IF(ISNUMBER(x);x;DATEVALUE(x));DAY(d)&" "&CHOOSE(MONTH(d);"Jan";"Feb";"Mar";"Apr";"Mei";"Jun";"Jul";"Agu";"Sep";"Okt";"Nov";"Des")&", "&LEFT(INDEX(t;ROWS(t);3)&"";5));"Belum ada")`,
    ]]);
  });

  const kepala = 7 + NAMA_SATPAM.length + 1;
  const kolom = NAMA_SATPAM.length + 1;
  d.getRange(kepala, 1, 1, kolom + 1).setValues([["Tanggal", ...NAMA_SATPAM, "Tgl"]]);
  const baris = [];
  for (let i = 0; i < JUMLAH_HARI; i++) {
    const hari = `TODAY()-${JUMLAH_HARI - 1 - i}`;
    const tgl = `TEXT(${hari};"yyyy-mm-dd")`;
    baris.push([
      `=CHOOSE(WEEKDAY(${hari});"Min";"Sen";"Sel";"Rab";"Kam";"Jum";"Sab")&", "&DAY(${hari})&" "&CHOOSE(MONTH(${hari});"Jan";"Feb";"Mar";"Apr";"Mei";"Jun";"Jul";"Agu";"Sep";"Okt";"Nov";"Des")`,
      // Kosong untuk hari sebelum absen pertama, supaya tidak terlihat seperti bolos.
      ...NAMA_SATPAM.map((_, k) => {
        const h = `${String.fromCharCode(66 + k)}$${kepala}`;
        return `=IF(OR(Absen!$A$2="";${tgl}<Absen!$A$2);"";SUMPRODUCT((Absen!$A$2:$A=${tgl})*(Absen!$D$2:$D=${h})))`;
      }),
      // Label pendek untuk grafik, supaya tidak terpotong di HP.
      `=DAY(${hari})&""`,
    ]);
  }
  d.getRange(kepala + 1, 1, JUMLAH_HARI, kolom + 1).setFormulas(baris);

  // Hari tanpa absen ditandai. Baris terakhir (hari ini) tidak, karena belum selesai.
  d.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND(B${kepala + 1}<>"";B${kepala + 1}=0)`)
      .setBackground("#f6d5cf")
      .setRanges([d.getRange(kepala + 1, 2, JUMLAH_HARI - 1, NAMA_SATPAM.length)])
      .build(),
  ]);

  [d.getRange("A3:B3"), d.getRange("A6:D6"), d.getRange(kepala, 1, 1, kolom + 1)]
    .forEach((r) => r.setBackground("#12352b").setFontColor("#f1f5f0").setFontWeight("bold"));
  d.getRange("A4:B4").setFontSize(14).setFontWeight("bold");
  d.getRange(3, 1, kepala + JUMLAH_HARI - 2, 4).setHorizontalAlignment("left");
  d.setColumnWidths(1, 4, 150);

  d.insertChart(
    d.newChart()
      .asColumnChart()
      .addRange(d.getRange(kepala, kolom + 1, JUMLAH_HARI + 1, 1))
      .addRange(d.getRange(kepala, 2, JUMLAH_HARI + 1, NAMA_SATPAM.length))
      .setNumHeaders(1)
      .setStacked()
      .setTitle(`Absen per hari, ${JUMLAH_HARI} hari terakhir`)
      .setXAxisTitle("Tanggal")
      .setColors(["#1d4a3d", "#a9c41c"])
      .setLegendPosition(Charts.Position.TOP)
      .setOption("vAxis.format", "0")
      .setOption("vAxis.viewWindow.min", 0)
      .setOption("hAxis.slantedText", false)
      .setOption("hAxis.showTextEvery", 1)
      .setPosition(3, 7, 0, 0)
      .setOption("width", 360)
      .setOption("height", 340)
      .build()
  );

  // Ringkasan dalam bentuk chart tabel, supaya bisa dimasukkan ke Google Sites.
  // Lebar 360 mengikuti layar HP; Google Sites mengecilkan bingkai sesuai lebar, bukan isinya.
  [["A3:B4", 22, 90], [`A6:D${6 + NAMA_SATPAM.length}`, 27, 120]].forEach(([area, baris, tinggi]) => d.insertChart(
    d.newChart()
      .asTableChart()
      .addRange(d.getRange(area))
      .setNumHeaders(1)
      .setPosition(baris, 7, 0, 0)
      .setOption("width", 360)
      .setOption("height", tinggi)
      .build()
  ));
}
