/* =========================================================
   analisis.js — HALAMAN HASIL ANALISIS
   1. Peta indeks (warna per kategori)
   2. Layer buffer tempat sampah (pilih 100/200/300 m)
   3. Tabel indikator yang terhubung dengan peta
   ========================================================= */

const W = CONFIG.warna;

/* ---------- 1. GAYA ---------- */

function warnaTransparan(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
}

function gayaIndeks(feature, terpilih) {
  const warna = W.kategori[feature.get("kat_indeks")] || "#cccccc";
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: terpilih ? "#111111" : "#ffffff", width: terpilih ? 4 : 2 }),
    fill: new ol.style.Fill({ color: warnaTransparan(warna, 0.6) }),
    text: new ol.style.Text({
      text: feature.get("nama_area") + "\n" + feature.get("kat_indeks"),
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
  image: new ol.style.RegularShape({
    points: 4, radius: 6, angle: Math.PI / 4,
    fill: new ol.style.Fill({ color: W.sampah }),
    stroke: new ol.style.Stroke({ color: "#ffffff", width: 1.5 }),
  }),
});

/* ---------- 2. PETA DAN LAYER ---------- */

let areaTerpilih = null; // area yang sedang dipilih (untuk disorot)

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


async function gantiBuffer(jarak) {
  layerBuffer.getSource().clear();
  if (jarak === "0") return; // pilihan "Tidak ditampilkan"
  const features = await ambilData(CONFIG.data["buffer" + jarak]);
  layerBuffer.getSource().addFeatures(features);
}

document.querySelectorAll("input[name=buffer]").forEach((radio) => {
  radio.addEventListener("change", () => gantiBuffer(radio.value));
});
document.getElementById("cek-sampah").addEventListener("change", (e) => {
  layerSampah.setVisible(e.target.checked);
});

/* ---------- 3. TABEL ---------- */

// Kolom tabel: [nama kolom di data, judul kolom, jumlah desimal]
const kolomTabel = [
  ["nama_area", "Area", null],
  ["jumlah_sampah", "Tempat sampah", 0],
  ["jumlah_pohon", "Pohon", 0],
  ["jalan_km", "Jalan (km)", 2],
  ["cakup_pct", "Cakupan buffer (%)", 1],
  ["sampah_1000", "Sampah / 1.000 jiwa", 3],
  ["pohon_km2", "Pohon / km²", 2],
  ["jalan_km2", "Jalan km / km²", 2],
  ["Kepadatan", "Kepadatan (jiwa/km²)", 0],
  ["indeks", "Indeks", 2],
  ["kat_indeks", "Kategori", null],
];

function format(nilai, desimal) {
  if (desimal === null) return nilai;
  return Number(nilai).toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
}

function isiTabel(features) {
  const thead = document.querySelector("#tabel-indikator thead");
  const tbody = document.querySelector("#tabel-indikator tbody");
  thead.innerHTML = "<tr>" + kolomTabel.map((k) => "<th>" + k[1] + "</th>").join("") + "</tr>";

  // urutkan dari indeks tertinggi
  features.sort((a, b) => b.get("indeks") - a.get("indeks"));
  for (const f of features) {
    const tr = document.createElement("tr");
    tr.dataset.id = f.getId();
    tr.innerHTML = kolomTabel.map(([kolom, , des]) => {
      if (kolom === "kat_indeks") {
        const kat = f.get(kolom);
        return '<td><span class="lencana" style="background:' + W.kategori[kat] + '">' + kat + "</span></td>";
      }
      return "<td>" + format(f.get(kolom), des) + "</td>";
    }).join("");
    tr.addEventListener("click", () => pilihArea(f, true));
    tbody.appendChild(tr);
  }
}

// Menyorot area di peta DAN barisnya di tabel
function pilihArea(feature, zoomKeArea) {
  areaTerpilih = feature;
  layerIndeks.changed(); // minta peta menggambar ulang gaya
  document.querySelectorAll("#tabel-indikator tbody tr").forEach((tr) => {
    tr.classList.toggle("terpilih", feature && tr.dataset.id == feature.getId());
  });
  if (feature && zoomKeArea) {
    peta.getView().fit(feature.getGeometry().getExtent(), { padding: [60, 60, 60, 60], duration: 400, maxZoom: 16 });
  }
}

peta.on("singleclick", (evt) => {
  const f = peta.forEachFeatureAtPixel(evt.pixel, (f) => f, { layerFilter: (l) => l === layerIndeks });
  pilihArea(f || null, false);
  if (f) document.querySelector('#tabel-indikator tr[data-id="' + f.getId() + '"]').scrollIntoView({ block: "nearest" });
});

/* ---------- MULAI ---------- */

async function mulai() {
  try {
    const hasil = await ambilData(CONFIG.data.hasil);
    layerIndeks.getSource().addFeatures(hasil);
    layerSampah.getSource().addFeatures(await ambilData(CONFIG.data.sampah));
    isiTabel(hasil);

    // nyalakan buffer sesuai jarak yang dipakai di indeks
    const jarakAwal = String(CONFIG.bufferIndeks);
    document.querySelector('input[name=buffer][value="' + jarakAwal + '"]').checked = true;
    document.getElementById("jarak-indeks").textContent = jarakAwal + " m";
    await gantiBuffer(jarakAwal);

    peta.getView().fit(layerIndeks.getSource().getExtent(), { padding: [40, 40, 40, 40] });
  } catch (err) {
    alert(err.message + "\nApakah kamu membuka lewat Live Server?");
    console.error(err);
  }
}
mulai();

// warna legenda kategori dari CONFIG
document.querySelectorAll("[data-kategori]").forEach((el) => {
  el.style.backgroundColor = W.kategori[el.dataset.kategori];
});
document.querySelectorAll("[data-warna]").forEach((el) => {
  el.style.backgroundColor = W[el.dataset.warna];
});
