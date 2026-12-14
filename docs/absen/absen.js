(() => {
  const ZONA = "Asia/Jakarta";
  const $ = (id) => document.getElementById(id);
  const url = window.ABSEN_URL;
  const tombol = [...document.querySelectorAll(".guard")];
  const dialog = $("konfirmasi");
  // ID dipertahankan sampai server menjawab, supaya mencoba lagi tidak mencatat dua kali.
  const idTertunda = {};
  let dipilih = null;

  const fmtJam = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const fmtTanggal = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function detak() {
    const now = new Date();
    $("jam").textContent = fmtJam.format(now).replace(/:/g, ".");
    $("tanggal").textContent = fmtTanggal.format(now);
    $("waktu").dateTime = now.toISOString();
  }
  detak();
  setInterval(detak, 1000);

  function status(state, judul, isi) {
    const el = $("status");
    const b = document.createElement("b");
    b.textContent = judul;
    el.dataset.state = state;
    el.replaceChildren(b, isi);
  }

  const kunci = (ya) => tombol.forEach((t) => { t.disabled = ya; });

  if (!url) {
    kunci(true);
    status("error", "Absen belum aktif", "Halaman ini belum tersambung ke spreadsheet.");
    return;
  }

  tombol.forEach((t) => t.addEventListener("click", () => {
    dipilih = t.dataset.nama;
    $("tanya").textContent = `Yakin absen sebagai Bang ${dipilih}?`;
    $("ya").textContent = `Ya, saya ${dipilih}`;
    dialog.showModal();
  }));
  $("batal").addEventListener("click", () => dialog.close());
  $("ya").addEventListener("click", () => {
    if (!dialog.open) return;
    dialog.close();
    kirim(dipilih);
  });

  async function kirim(nama) {
    const id = idTertunda[nama] ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    const batas = new AbortController();
    const timer = setTimeout(() => batas.abort(), 25000);
    kunci(true);
    status("kirim", "Mengirim absen", `Tunggu sebentar, Bang ${nama}.`);
    try {
      // Tanpa header JSON: Apps Script tidak melayani preflight CORS.
      const res = await fetch(url, { method: "POST", body: JSON.stringify({ nama, id }), signal: batas.signal });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      delete idTertunda[nama];
      status("ok", `Bang ${nama} sudah absen`, `Tercatat ${data.hari}, pukul ${data.jam.replace(/:/g, ".")}.`);
    } catch (err) {
      console.error(err);
      status("error", "Absen belum pasti tercatat", `Periksa internet, lalu tekan ${nama} lagi.`);
    } finally {
      clearTimeout(timer);
      kunci(false);
    }
  }
})();
