/* =========================================================
   analisis.js — HALAMAN HASIL ANALISIS
   1. Gaya  2. Peta indeks + buffer  3. Panel  4. Tabel  5. Mulai
   ========================================================= */

const W = CONFIG.warna;

/* ---------- 1. GAYA ---------- */

function warnaTransparan(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
}

// Area diwarnai menurut kategori indeks; yang dipilih diberi garis hitam tebal
function gayaIndeks(feature, terpilih) {
  const warna = W.kategori[feature.get("kategori_indeks")] || "#cccccc";
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: terpilih ? "#111111" : "#ffffff", width: terpilih ? 4 : 2 }),
    fill: new ol.style.Fill({ color: warnaTransparan(warna, 0.6) }),
    text: new ol.style.Text({
      text: feature.get("nama_blok") + "\n" + feature.get("kategori_indeks"),
      font: "bold 13px sans-serif",
      fill: new ol.style.Fill({ color: "#1f1f1f" }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 }),
    }),
  });
}

const gayaBuffer = new ol.style.Style({
  stroke: new ol.style.Stroke({ color: W.buffer, width: 1.5, lineDash: [6, 4] }),
  fill: new ol.style.Fill({ color: warnaTransparan(W.buffer, 0.2) }),
});

const gayaSampah = new ol.style.Style({
  image: new ol.style.Icon({ src: ikonUrl("sampah"), scale: 0.8, anchor: [0.5, 0.9] }),
});

/* ---------- 2. PETA DAN LAYER ---------- */

let areaTerpilih = null;
let semuaArea = [];

const layerIndeks = new ol.layer.Vector({
  source: new ol.source.Vector(),
  style: (f) => gayaIndeks(f, f === areaTerpilih),
});
const layerBuffer = new ol.layer.Vector({ source: new ol.source.Vector(), style: gayaBuffer });
const layerSampah = new ol.layer.Vector({ source: new ol.source.Vector(), style: gayaSampah });

const peta = new ol.Map({
  target: "peta",
  layers: [new ol.layer.Tile({ source: new ol.source.OSM() }), layerIndeks, layerBuffer, layerSampah],
  view: new ol.View({ center: ol.proj.fromLonLat(CONFIG.pusatPeta), zoom: CONFIG.zoomAwal }),
});

// Mengganti isi layer buffer (jarak "0" = tidak ditampilkan)
async function gantiBuffer(jarak) {
  layerBuffer.getSource().clear();
  if (jarak === "0") return;
  const features = await ambilData(CONFIG.data["buffer" + jarak]);
  layerBuffer.getSource().addFeatures(features);
}

document.querySelectorAll("input[name=buffer]").forEach((radio) => {
  radio.addEventListener("change", () => gantiBuffer(radio.value));
});
document.getElementById("cek-sampah").addEventListener("change", (e) => {
  layerSampah.setVisible(e.target.checked);
});

// Zoom ke suatu bentuk; sisi kanan diberi jarak lebih lebar supaya tidak tertutup panel
function zoomKe(extent, maxZoom) {
  const desktop = window.innerWidth > 768;
  peta.getView().fit(extent, { padding: [50, desktop ? 340 : 40, 50, 40], duration: 400, maxZoom: maxZoom || 18 });
}

/* ---------- 3. PANEL KANAN ---------- */

// Warna legenda dari CONFIG
document.querySelectorAll("[data-kategori]").forEach((el) => {
  el.style.backgroundColor = W.kategori[el.dataset.kategori];
});
document.querySelectorAll("[data-warna]").forEach((el) => {
  el.style.backgroundColor = W[el.dataset.warna];
});
document.querySelectorAll("[data-ikon]").forEach((el) => {
  el.style.backgroundImage = 'url("' + ikonUrl(el.dataset.ikon) + '")';
});

// Tombol lipat
const panel = document.getElementById("panel-layer");
const tombolLipat = document.getElementById("tombol-lipat");

function aturPanel(terlipat) {
  panel.classList.toggle("terlipat", terlipat);
  tombolLipat.textContent = terlipat ? "+" : "−";
  tombolLipat.title = terlipat ? "Tampilkan panel" : "Sembunyikan panel";
  tombolLipat.setAttribute("aria-expanded", String(!terlipat));
}
tombolLipat.addEventListener("click", () => aturPanel(!panel.classList.contains("terlipat")));
if (window.innerWidth <= 768) aturPanel(true);

/* ---------- 4. TABEL DI SIDEBAR KIRI ---------- */

// Tabel diputar: baris = indikator, kolom = area (urut dari peringkat 1).
// Baris: [nama kolom di data, judul baris, jumlah desimal]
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

function format(nilai, desimal) {
  if (desimal === null) return nilai;
  return Number(nilai).toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
}

function isiTabel(features) {
  const thead = document.querySelector("#tabel-indikator thead");
  const tbody = document.querySelector("#tabel-indikator tbody");

  // urutkan dari peringkat 1
  features.sort((a, b) => a.get("peringkat") - b.get("peringkat"));

  thead.innerHTML = "<tr><th>Indikator</th>" +
    features.map((f) => '<th data-id="' + f.getId() + '">' + f.get("nama_blok") + "</th>").join("") + "</tr>";

  tbody.innerHTML = barisTabel.map(([kolom, judul, des]) => {
    const sel = features.map((f) => {
      if (kolom === "kategori_indeks") {
        const kat = f.get(kolom);
        return '<td class="sel-tengah" data-id="' + f.getId() + '"><span class="lencana lencana-kecil" style="background:' +
               W.kategori[kat] + '">' + kat + "</span></td>";
      }
      return '<td data-id="' + f.getId() + '">' + format(f.get(kolom), des) + "</td>";
    }).join("");
    return "<tr><th>" + judul + "</th>" + sel + "</tr>";
  }).join("");
}

// Klik kolom mana pun di tabel = pilih area itu
document.getElementById("tabel-indikator").addEventListener("click", (e) => {
  const sel = e.target.closest("[data-id]");
  if (!sel) return;
  const f = semuaArea.find((a) => String(a.getId()) === sel.dataset.id);
  if (f) pilihArea(f, true);
});

// Kotak "Area terpilih" di bawah tabel
const elAreaTerpilih = document.getElementById("area-terpilih");

function isiRingkasan(f) {
  if (!f) {
    elAreaTerpilih.textContent = "Klik area di peta atau di tabel.";
    return;
  }
  elAreaTerpilih.innerHTML =
    "<strong>" + f.get("nama_blok") + "</strong><br>" +
    "Indeks: " + format(f.get("indeks"), 1) + " (" + f.get("kategori_indeks") + ")<br>" +
    "Peringkat: " + f.get("peringkat") + " dari " + semuaArea.length + "<br>" +
    "Indikator terendah: " + f.get("indikator_terendah");
}

// Menyorot area di peta, kolomnya di tabel, dan mengisi kotak "Area terpilih"
function pilihArea(feature, zoomKeArea) {
  areaTerpilih = feature;
  layerIndeks.changed();
  document.querySelectorAll("#tabel-indikator [data-id]").forEach((el) => {
    el.classList.toggle("terpilih", !!feature && el.dataset.id === String(feature.getId()));
  });
  isiRingkasan(feature);
  if (feature && zoomKeArea) zoomKe(feature.getGeometry().getExtent(), 16);
}

peta.on("singleclick", (evt) => {
  const f = peta.forEachFeatureAtPixel(evt.pixel, (f) => f, { layerFilter: (l) => l === layerIndeks });
  pilihArea(f || null, false);
});

/* ---------- 5. MULAI ---------- */

async function mulai() {
  try {
    semuaArea = await ambilData(CONFIG.data.hasil);
    layerIndeks.getSource().addFeatures(semuaArea);
    layerSampah.getSource().addFeatures(await ambilData(CONFIG.data.sampah));
    isiTabel(semuaArea);

    // nyalakan buffer sesuai jarak yang dipakai di indeks
    const jarakAwal = String(CONFIG.bufferIndeks);
    document.querySelector('input[name=buffer][value="' + jarakAwal + '"]').checked = true;
    document.getElementById("jarak-indeks").textContent = jarakAwal + " m";
    await gantiBuffer(jarakAwal);

    zoomKe(layerIndeks.getSource().getExtent());
  } catch (err) {
    alert(err.message + "\nApakah kamu membuka lewat Live Server?");
    console.error(err);
  }
}
mulai();