(() => {
  const ZONA = "Asia/Jakarta";
  const UMUR_ID = 10 * 60 * 1000;
  const $ = (id) => document.getElementById(id);
  const url = window.ABSEN_URL;
  const tombol = [...document.querySelectorAll(".guard")];
  const lembar = $("lembar");
  // ID dipakai lagi saat mencoba ulang, supaya satu absen tidak tercatat dua kali.
  // Setelah 10 menit dianggap absen baru.
  const tertunda = {};
  let nama = null;
  let mengirim = false;
  let tutupOtomatis = 0;

  const fmtJam = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const fmtTanggal = new Intl.DateTimeFormat("id-ID", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
  const titik = (jam) => jam.replace(/:/g, ".");

  function detak() {
    const now = new Date();
    $("jam").textContent = titik(fmtJam.format(now));
    $("tanggal").textContent = fmtTanggal.format(now);
    $("waktu").dateTime = now.toISOString();
  }
  detak();
  setInterval(detak, 1000);

  if (!url) {
    tombol.forEach((t) => { t.disabled = true; });
    $("pesan").hidden = false;
    return;
  }

  function tampil(state, judul, ket, ya, batal) {
    lembar.dataset.state = state;
    $("tanya").textContent = judul;
    $("ket").textContent = ket;
    $("ya").textContent = ya;
    $("ya").setAttribute("aria-disabled", String(state === "kirim"));
    $("batal").textContent = batal || "";
    $("batal").hidden = !batal;
  }

  tombol.forEach((t) => t.addEventListener("click", () => {
    nama = t.dataset.nama;
    $("foto").src = t.dataset.foto;
    tampil("tanya", `Yakin absen sebagai ${nama}?`, "Langsung masuk ke catatan.", "Ya, absen", "Batal");
    lembar.showModal();
    $("ya").focus({ focusVisible: false });
  }));

  $("ya").addEventListener("click", () => {
    if (mengirim) return;
    if (lembar.dataset.state === "ok") lembar.close();
    else kirim();
  });
  $("batal").addEventListener("click", () => lembar.close());
  lembar.addEventListener("cancel", (e) => { if (mengirim) e.preventDefault(); });
  lembar.addEventListener("close", () => clearTimeout(tutupOtomatis));

  function idUntuk(n) {
    const lama = tertunda[n];
    if (lama && Date.now() - lama.dibuat < UMUR_ID) return lama.id;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    tertunda[n] = { id, dibuat: Date.now() };
    return id;
  }

  async function kirim() {
    const batas = new AbortController();
    const timer = setTimeout(() => batas.abort(), 25000);
    mengirim = true;
    tampil("kirim", `Mencatat ${nama}`, "Tunggu sebentar, jangan ditutup.", "Mengirim...");
    try {
      // Tanpa header JSON: Apps Script tidak melayani preflight CORS.
      const res = await fetch(url, { method: "POST", body: JSON.stringify({ nama, id: idUntuk(nama) }), signal: batas.signal });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      delete tertunda[nama];
      tampil("ok", `${nama} sudah absen`, `Tercatat ${data.hari}, pukul ${titik(data.jam)}.`, "Selesai");
      navigator.vibrate?.(80);
      tutupOtomatis = setTimeout(() => lembar.close(), 6000);
    } catch (err) {
      console.error(err);
      tampil("error", "Belum pasti tercatat", "Periksa internet, lalu coba lagi.", "Coba lagi", "Tutup");
    } finally {
      clearTimeout(timer);
      mengirim = false;
    }
  }
})();
