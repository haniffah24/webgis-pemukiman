/* =========================================================
   analisis.js — HALAMAN HASIL ANALISIS
   Semua kartu, tabel, kesimpulan, dan saran dibuat dari database.
   ========================================================= */

const W = CONFIG.warna;
const fmt = (n, d) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

function rgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + "," + g + "," + b + "," + a + ")";
}

let areaTerpilih = null;
let semuaArea = []; // sudah terurut peringkat 1..5

/* ---------- PETA ---------- */

function gayaIndeks(feature, terpilih) {
  const warna = W.kategori[feature.get("kategori_indeks")] || "#cccccc";
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: terpilih ? "#111111" : "#ffffff", width: terpilih ? 4 : 2 }),
    fill: new ol.style.Fill({ color: rgba(warna, 0.6) }),
    text: new ol.style.Text({
      text: feature.get("nama_blok") + "\n" + feature.get("kategori_indeks"),
      font: "bold 13px sans-serif",
      fill: new ol.style.Fill({ color: "#1f1f1f" }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 }),
    }),
  });
}

const layerIndeks = new ol.layer.Vector({
  source: new ol.source.Vector(),
  style: (f) => gayaIndeks(f, f === areaTerpilih),
});

const peta = new ol.Map({
  target: "peta",
  layers: [new ol.layer.Tile({ source: new ol.source.OSM() }), layerIndeks],
  view: new ol.View({ center: ol.proj.fromLonLat(CONFIG.pusatPeta), zoom: CONFIG.zoomAwal }),
});

function zoomKe(extent, maxZoom) {
  peta.getView().fit(extent, { padding: [40, 40, 40, 40], duration: 400, maxZoom: maxZoom || 18 });
}

document.querySelectorAll("[data-kategori]").forEach((el) => {
  el.style.backgroundColor = W.kategori[el.dataset.kategori];
});

/* ---------- KARTU RINGKASAN ---------- */

function kartuStat(judul, nilai, ket, warna) {
  return '<div class="kartu kartu-stat" style="border-top-color:' + warna + '">' +
    '<span class="stat-judul">' + judul + '</span><b class="stat-nilai">' + nilai + '</b>' +
    '<span class="stat-ket">' + ket + "</span></div>";
}

function isiRingkasan() {
  const terbaik = semuaArea[0];
  const terendah = semuaArea[semuaArea.length - 1];
  const rata = semuaArea.reduce((s, f) => s + Number(f.get("indeks")), 0) / semuaArea.length;
  const hitung = (k) => semuaArea.filter((f) => f.get("kategori_indeks") === k).length;
  const info = (f) => "Indeks " + fmt(f.get("indeks"), 1) + " · " + f.get("kategori_indeks");

  document.getElementById("ringkasan").innerHTML =
    kartuStat("Area terbaik", terbaik.get("nama_blok"), info(terbaik), W.kategori[terbaik.get("kategori_indeks")]) +
    kartuStat("Area terendah", terendah.get("nama_blok"), info(terendah), W.kategori[terendah.get("kategori_indeks")]) +
    kartuStat("Rata-rata indeks", fmt(rata, 1), "dari lima area, skala 0–100", "#2a6fbb") +
    kartuStat("Sebaran kategori", hitung("Baik") + " · " + hitung("Sedang") + " · " + hitung("Buruk"),
              "Baik · Sedang · Buruk", "#4aa84a");
}

/* ---------- KARTU PERINGKAT PER AREA ---------- */

function isiKartuArea() {
  document.getElementById("kartu-area").innerHTML = semuaArea.map((f) => {
    const kat = f.get("kategori_indeks");
    const w = W.kategori[kat];
    const indeks = Number(f.get("indeks"));
    return '<article class="kartu kartu-area" data-id="' + f.getId() + '">' +
      '<div class="area-atas"><span class="no-rank">' + f.get("peringkat") + "</span>" +
      "<div><h3>" + f.get("nama_blok") + '</h3><span class="lencana lencana-kecil" style="background:' + w + '">' + kat + "</span></div>" +
      '<b class="skor">' + fmt(indeks, 1) + "</b></div>" +
      '<div class="bar-indeks"><i style="width:' + indeks + "%;background:" + w + '"></i></div>' +
      '<ul class="mini-ind">' +
        "<li><span>Cakupan buffer 200 m</span><b>" + fmt(f.get("cakup_200m_pct"), 1) + "%</b></li>" +
        "<li><span>Sampah / 1.000 jiwa</span><b>" + fmt(f.get("sampah_per_1000_pddk"), 3) + "</b></li>" +
        "<li><span>Pohon / km²</span><b>" + fmt(f.get("pohon_per_km2"), 2) + "</b></li>" +
        "<li><span>Jalan km / km²</span><b>" + fmt(f.get("jalan_km_per_km2"), 2) + "</b></li>" +
        "<li><span>Kepadatan (jiwa/km²)</span><b>" + fmt(f.get("kepadatan"), 0) + "</b></li>" +
      "</ul>" +
      '<p class="terendah">Indikator terendah: <b>' + f.get("indikator_terendah") + "</b></p></article>";
  }).join("");
}

document.getElementById("kartu-area").addEventListener("click", (e) => {
  const kartu = e.target.closest("[data-id]");
  if (!kartu) return;
  const f = semuaArea.find((a) => String(a.getId()) === kartu.dataset.id);
  if (!f) return;
  pilihArea(f, true);
  document.querySelector(".peta-kecil").scrollIntoView({ behavior: "smooth", block: "center" });
});

/* ---------- TABEL ---------- */

// [kolom, judul baris, desimal]
const barisTabel = [
  ["peringkat", "Peringkat", 0],
  ["indeks", "Indeks (0–100)", 1],
  ["kategori_indeks", "Kategori", null],
  ["jml_sampah", "Tempat sampah", 0],
  ["jml_pohon", "Pohon", 0],
  ["jalan_km", "Jalan (km)", 2],
  ["cakup_200m_pct", "Cakupan buffer 200 m (%)", 1],
  ["sampah_per_1000_pddk", "Sampah / 1.000 jiwa", 3],
  ["pohon_per_km2", "Pohon / km²", 2],
  ["jalan_km_per_km2", "Jalan km / km²", 2],
  ["kepadatan", "Kepadatan (jiwa/km²)", 0],
];

function isiTabel() {
  document.querySelector("#tabel-indikator thead").innerHTML = "<tr><th>Indikator</th>" +
    semuaArea.map((f) => "<th>" + f.get("nama_blok") + "</th>").join("") + "</tr>";

  document.querySelector("#tabel-indikator tbody").innerHTML = barisTabel.map(([kolom, judul, des]) => {
    const sel = semuaArea.map((f) => {
      if (kolom === "kategori_indeks") {
        const kat = f.get(kolom);
        return '<td class="sel-tengah"><span class="lencana lencana-kecil" style="background:' + W.kategori[kat] + '">' + kat + "</span></td>";
      }
      return "<td>" + fmt(f.get(kolom), des) + "</td>";
    }).join("");
    return "<tr><th>" + judul + "</th>" + sel + "</tr>";
  }).join("");
}

function isiTabelBuffer() {
  document.querySelector("#tabel-buffer thead").innerHTML =
    "<tr><th>Area</th><th>100 m</th><th>200 m (dipakai indeks)</th><th>300 m</th></tr>";
  document.querySelector("#tabel-buffer tbody").innerHTML = semuaArea.map((f) =>
    "<tr><th>" + f.get("nama_blok") + "</th><td>" + fmt(f.get("cakup_100m_pct"), 1) + "%</td><td><b>" +
    fmt(f.get("cakup_200m_pct"), 1) + "%</b></td><td>" + fmt(f.get("cakup_300m_pct"), 1) + "%</td></tr>"
  ).join("");
}

/* ---------- KESIMPULAN DAN SARAN ---------- */

// Kesimpulan: satu kartu berisi ringkasan temuan
function isiKesimpulan() {
  const t = semuaArea[0], r = semuaArea[semuaArea.length - 1];
  const urutCakup = [...semuaArea].sort((a, b) => b.get("cakup_200m_pct") - a.get("cakup_200m_pct"));
  const cTinggi = urutCakup[0], cRendah = urutCakup[urutCakup.length - 1];
  const hitung = (k) => semuaArea.filter((f) => f.get("kategori_indeks") === k).length;

  document.getElementById("kesimpulan").innerHTML =
    '<div class="kartu kartu-teks kartu-kesimpulan">' +
      "<h3>Temuan utama</h3>" +
      "<p>Dari " + semuaArea.length + " area yang dianalisis, " + hitung("Baik") + " berkategori Baik, " +
        hitung("Sedang") + " Sedang, dan " + hitung("Buruk") + " Buruk. <b>" + t.get("nama_blok") +
        "</b> menjadi area terbaik dengan indeks " + fmt(t.get("indeks"), 1) + " (" + t.get("kategori_indeks") +
        "), ditopang cakupan buffer 200 m sebesar " + fmt(t.get("cakup_200m_pct"), 1) + "% dan " +
        fmt(t.get("sampah_per_1000_pddk"), 3) + " tempat sampah per 1.000 jiwa. Sebaliknya, <b>" + r.get("nama_blok") +
        "</b> paling rendah dengan indeks " + fmt(r.get("indeks"), 1) + " (" + r.get("kategori_indeks") +
        "): cakupan buffer " + fmt(r.get("cakup_200m_pct"), 1) + "%, kerapatan pohon " + fmt(r.get("pohon_per_km2"), 2) +
        " pohon/km², dan kepadatan " + fmt(r.get("kepadatan"), 0) + " jiwa/km², dengan indikator terendah " +
        r.get("indikator_terendah") + ".</p>" +
      "<p>Cakupan buffer 200 m tertinggi ada di " + cTinggi.get("nama_blok") + " (" + fmt(cTinggi.get("cakup_200m_pct"), 1) +
        "%) dan terendah di " + cRendah.get("nama_blok") + " (" + fmt(cRendah.get("cakup_200m_pct"), 1) + "%).</p>" +
      '<p class="catatan">Catatan: kategori bersifat relatif antar-area; buffer hanya menunjukkan jangkauan jarak, ' +
        "bukan bukti langsung kualitas pelayanan; data kondisi pohon, kondisi jalan, dan drainase tidak tersedia.</p>" +
    "</div>";
}

function saranArea(f) {
  const n = f.get("nama_blok");
  const t = String(f.get("indikator_terendah")).toLowerCase();
  let s;
  if (t.includes("pohon")) s = "Tambah penanaman pohon dan ruang hijau di " + n + " untuk menaikkan kerapatan pohon.";
  else if (t.includes("padat")) s = "Kepadatan penduduk " + n + " tinggi; tambah titik tempat sampah dan perkuat pengangkutan agar layanan mengimbangi jumlah penghuni.";
  else if (t.includes("jalan")) s = "Lengkapi dan perbaiki jalan lingkungan di " + n + " agar akses layanan kebersihan lebih mudah.";
  else s = "Tambah titik tempat sampah di bagian " + n + " yang belum terjangkau.";
  if (f.get("cakup_200m_pct") < 25) s += " Cakupan buffer 200 m baru " + fmt(f.get("cakup_200m_pct"), 1) + "%, sehingga penambahan titik sampah perlu diprioritaskan.";
  return s;
}

// Saran: kartu area sebaris sama rata
function isiSaran() {
  const perlu = semuaArea.filter((f) => f.get("kategori_indeks") !== "Baik").reverse(); // terburuk dulu
  const n = perlu.length;
  const kolom = n <= 4 ? Math.max(n, 1) : Math.ceil(n / 2);

  const kartuArea = perlu.map((f) => {
    const kat = f.get("kategori_indeks");
    return '<article class="kartu kartu-teks kartu-saran">' +
      '<div class="saran-atas"><h3>' + f.get("nama_blok") + "</h3>" +
        '<span class="lencana lencana-kecil" style="background:' + W.kategori[kat] + '">' + kat + "</span></div>" +
      "<p>" + saranArea(f) + "</p>" +
      '<div class="saran-foot"><span>Indeks <b>' + fmt(f.get("indeks"), 1) + "</b></span>" +
        "<span>Buffer 200 m <b>" + fmt(f.get("cakup_200m_pct"), 1) + "%</b></span></div>" +
    "</article>";
  }).join("");

  const el = document.getElementById("saran");
  el.style.setProperty("--kolom", kolom);
  el.innerHTML = kartuArea;
}

/* ---------- INTERAKSI ---------- */

function pilihArea(feature, zoom) {
  areaTerpilih = feature;
  layerIndeks.changed();
  document.querySelectorAll(".kartu-area").forEach((k) => {
    k.classList.toggle("aktif", !!feature && k.dataset.id === String(feature.getId()));
  });
  document.getElementById("area-terpilih").innerHTML = feature
    ? "<strong>" + feature.get("nama_blok") + "</strong> · Indeks " + fmt(feature.get("indeks"), 1) + " (" +
      feature.get("kategori_indeks") + ") · Peringkat " + feature.get("peringkat") + " dari " + semuaArea.length
    : "Klik area di peta atau pada kartu peringkat untuk menyorotnya.";
  if (feature && zoom) zoomKe(feature.getGeometry().getExtent(), 16);
}

peta.on("singleclick", (evt) => {
  const f = peta.forEachFeatureAtPixel(evt.pixel, (x) => x);
  pilihArea(f || null, false);
});

/* ---------- MULAI ---------- */

async function mulai() {
  try {
    semuaArea = (await ambilData(CONFIG.data.hasil)).sort((a, b) => a.get("peringkat") - b.get("peringkat"));
    layerIndeks.getSource().addFeatures(semuaArea);
    isiRingkasan();
    isiKartuArea();
    isiTabel();
    isiTabelBuffer();
    isiKesimpulan();
    isiSaran();
    pilihArea(null, false);
    zoomKe(layerIndeks.getSource().getExtent());
  } catch (err) {
    alert(err.message + "\nApakah kamu membuka lewat Live Server?");
    console.error(err);
  }
}
mulai();