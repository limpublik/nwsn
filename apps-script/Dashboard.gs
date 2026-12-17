// Membuat tab "Dashboard Absen" dari data di tab "Absen".
// Tambahkan sebagai file baru di proyek Apps Script yang sama dengan Code.gs,
// lalu jalankan buatDashboard satu kali. Setelah itu isinya ikut berubah sendiri.
// Menjalankan lagi akan membuat ulang tab "Dashboard Absen" saja; data absen tidak disentuh,
// tapi grafiknya dibuat baru, jadi grafik yang sudah dipasang di Google Sites dan halaman Monitor ikut putus.
// Kalau rumusnya rusak, jalankan perbaikiDashboard: rumus ditulis ulang, grafik tetap sama.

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

  const kepala = isiRumus(d);
  const kolom = NAMA_SATPAM.length + 1;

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

// Menulis semua rumus di tab Dashboard. Mengembalikan baris judul tabel harian.
// Rumus memakai kolom utuh (Absen!A:A), supaya tidak bergeser kalau baris disisipkan di tab Absen,
// dan membaca tanggal dalam bentuk apa pun: "2026-12-06", "2026-12-6", atau tanggal yang diketik biasa.
function isiRumus(d) {
  // Pemisah titik koma berlaku di semua pengaturan bahasa Google Sheets.
  const tgl = 'ARRAYFORMULA(IF(ISNUMBER(Absen!$A:$A);INT(Absen!$A:$A);IFERROR(DATEVALUE(Absen!$A:$A&"");"")))';
  const jam = 'ARRAYFORMULA(IF(ISNUMBER(Absen!$C:$C);MOD(Absen!$C:$C;1);IFERROR(TIMEVALUE(Absen!$C:$C&"");"")))';
  const bulan = (x) => `CHOOSE(MONTH(${x});"Jan";"Feb";"Mar";"Apr";"Mei";"Jun";"Jul";"Agu";"Sep";"Okt";"Nov";"Des")`;
  const hariPanjang = (x) => `CHOOSE(WEEKDAY(${x});"Minggu";"Senin";"Selasa";"Rabu";"Kamis";"Jumat";"Sabtu")`;
  const semua = NAMA_SATPAM.map((n) => `(Absen!$D:$D="${n}")`).join("+");
  // Absen paling akhir menurut tanggal dan jam, bukan urutan baris, karena isian manual bisa tidak urut.
  // m = waktu absen terakhir, i = nomor barisnya di tab Absen.
  const terakhir = (syarat, hasil, kosong) =>
    `=IFERROR(LET(w;ARRAYFORMULA(IFERROR(${tgl}+${jam};""));ok;ARRAYFORMULA((${syarat})*ISNUMBER(w));m;MAX(FILTER(w;ok));i;MATCH(1;ARRAYFORMULA(ok*(w=m));0);${hasil});"${kosong}")`;

  d.getRange("A1").setValue("Absen Satpam Nawasena").setFontSize(18).setFontWeight("bold");

  // Dua kolom saja, supaya muat di layar HP.
  d.getRange("A3:B3").setValues([["Absen terakhir", "Waktu"]]);
  d.getRange("A4:B4").setFormulas([[
    terakhir(semua, "INDEX(Absen!$D:$D;i)", "Belum ada"),
    terakhir(semua, `${hariPanjang("m")}&", "&DAY(m)&" "&${bulan("m")}&", "&TEXT(m;"hh:mm")`, ""),
  ]]);

  d.getRange("A6:D6").setValues([["Nama", "Hari ini", "Bulan ini", "Absen terakhir"]]);
  NAMA_SATPAM.forEach((n, k) => {
    const r = 7 + k;
    d.getRange(r, 1).setValue(n);
    d.getRange(r, 2, 1, 3).setFormulas([[
      `=SUMPRODUCT((${tgl}=TODAY())*(Absen!$D:$D=A${r}))`,
      `=SUMPRODUCT((TEXT(${tgl};"yyyy-mm")=TEXT(TODAY();"yyyy-mm"))*(Absen!$D:$D=A${r}))`,
      terakhir(`Absen!$D:$D=A${r}`, `DAY(m)&" "&${bulan("m")}&", "&TEXT(m;"hh:mm")`, "Belum ada"),
    ]]);
  });

  const kepala = 7 + NAMA_SATPAM.length + 1;
  const kolom = NAMA_SATPAM.length + 1;
  d.getRange(kepala, 1, 1, kolom + 1).setValues([["Tanggal", ...NAMA_SATPAM, "Tgl"]]);
  const baris = [];
  for (let i = 0; i < JUMLAH_HARI; i++) {
    const hari = `(TODAY()-${JUMLAH_HARI - 1 - i})`;
    baris.push([
      `=CHOOSE(WEEKDAY(${hari});"Min";"Sen";"Sel";"Rab";"Kam";"Jum";"Sab")&", "&DAY(${hari})&" "&${bulan(hari)}`,
      // Kosong untuk hari sebelum absen pertama, supaya tidak terlihat seperti bolos.
      ...NAMA_SATPAM.map((_, k) => {
        const h = `${String.fromCharCode(66 + k)}$${kepala}`;
        return `=IF(${hari}<MIN(${tgl});"";SUMPRODUCT((${tgl}=${hari})*(Absen!$D:$D=${h})))`;
      }),
      // Label pendek untuk grafik, supaya tidak terpotong di HP.
      `=DAY(${hari})&""`,
    ]);
  }
  d.getRange(kepala + 1, 1, JUMLAH_HARI, kolom + 1).setFormulas(baris);
  return kepala;
}

// Menulis ulang rumus di tab Dashboard tanpa membuat grafik baru,
// supaya grafik yang sudah dipasang di Google Sites dan halaman Monitor tetap jalan.
function perbaikiDashboard() {
  const d = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Dashboard Absen");
  if (!d) throw new Error('Tab "Dashboard Absen" belum ada. Jalankan buatDashboard dulu.');
  const kepala = isiRumus(d);
  const kolom = NAMA_SATPAM.length + 1;
  // Rentang data grafik kolom dipasang lagi, kalau-kalau ikut rusak.
  d.getCharts().forEach((c) => {
    const b = c.modify();
    if (b.getChartType() !== Charts.ChartType.COLUMN) return;
    d.updateChart(b.clearRanges()
      .addRange(d.getRange(kepala, kolom + 1, JUMLAH_HARI + 1, 1))
      .addRange(d.getRange(kepala, 2, JUMLAH_HARI + 1, NAMA_SATPAM.length))
      .build());
  });
}
