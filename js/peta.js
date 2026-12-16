/* =========================================================
   peta.js — HALAMAN PETA PERSEBARAN
   ========================================================= */

const W = CONFIG.warna;
const fmt = (n, d) => Number(n).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

function rgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + "," + g + "," + b + "," + a + ")";
}

/* ---------- 1. GAYA ---------- */

let areaTerpilih = null;

// Area diwarnai menurut kategori indeks (sama dengan halaman Hasil Analisis)
function gayaArea(feature) {
  const dipilih = feature === areaTerpilih;
  const redup = areaTerpilih !== null && !dipilih;
  const warna = W.kategori[feature.get("kategori_indeks")] || "#cccccc";
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: dipilih ? "#111111" : "#ffffff", width: dipilih ? 4 : 2 }),
    fill: new ol.style.Fill({ color: rgba(warna, dipilih ? 0.7 : redup ? 0.2 : 0.6) }),
  });
}

// Nama area + kategori, gaya sama seperti di Hasil Analisis
function gayaLabelArea(feature) {
  return new ol.style.Style({
    text: new ol.style.Text({
      text: feature.get("nama_blok") + "\n" + feature.get("kategori_indeks"),
      font: "bold 13px sans-serif",
      fill: new ol.style.Fill({ color: "#1f1f1f" }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 }),
      overflow: true,
    }),
  });
}

const gayaBuffer = new ol.style.Style({
  stroke: new ol.style.Stroke({ color: W.buffer, width: 1.5, lineDash: [6, 4] }),
  fill: new ol.style.Fill({ color: rgba(W.buffer, 0.2) }),
});

// Jalan: tepi putih supaya warna menonjol di atas poligon
const gayaJalanUtama = [
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#ffffff", width: 6 }) }),
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: W.jalanUtama, width: 3 }) }),
];
const gayaJalanLokal = [
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#ffffff", width: 3.6 }) }),
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: W.jalanLokal, width: 1.6 }) }),
];
function gayaJalan(feature) {
  return feature.get("kelas_jalan") === "Jalur Utama" ? gayaJalanUtama : gayaJalanLokal;
}

const gayaPohon = new ol.style.Style({
  image: new ol.style.Icon({ src: ikonUrl("pohon"), scale: 0.7, anchor: [0.5, 0.9] }),
});
const gayaSampah = new ol.style.Style({
  image: new ol.style.Icon({ src: ikonUrl("sampah"), scale: 0.7, anchor: [0.5, 0.9] }),
});

/* ---------- 2. PETA DASAR DAN LAYER ---------- */

const peta = new ol.Map({
  target: "peta",
  layers: [new ol.layer.Tile({ source: new ol.source.OSM() })], // peta dasar berwarna
  view: new ol.View({ center: ol.proj.fromLonLat(CONFIG.pusatPeta), zoom: CONFIG.zoomAwal }),
});

function buatLayer(nama, gaya) {
  const layer = new ol.layer.Vector({ source: new ol.source.Vector(), style: gaya });
  layer.set("nama", nama);
  peta.addLayer(layer);
  return layer;
}

// Urutan: area -> buffer -> jalan -> nama area -> pohon -> sampah
const layers = {};
layers.area = buatLayer("area", gayaArea);
const layerBuffer = buatLayer("buffer", gayaBuffer); // tidak masuk "layers" (dimuat terpisah)
layers.jalan = buatLayer("jalan", gayaJalan);

const layerLabel = new ol.layer.Vector({ source: layers.area.getSource(), style: gayaLabelArea });
layerLabel.set("nama", "label");
peta.addLayer(layerLabel);

layers.pohon = buatLayer("pohon", gayaPohon);
layers.sampah = buatLayer("sampah", gayaSampah);

function zoomKe(extent, maxZoom) {
  const desktop = window.innerWidth > 768;
  peta.getView().fit(extent, { padding: [40, desktop ? 360 : 40, 40, 40], duration: 400, maxZoom: maxZoom || 17 });
}

async function muatSemuaData() {
  try {
    for (const nama of Object.keys(layers)) {
      const features = await ambilData(CONFIG.data[nama]);
      layers[nama].getSource().addFeatures(features);
      document.getElementById("jumlah-" + nama).textContent = "(" + features.length + ")";
    }
    isiDropdownArea();
    zoomKe(layers.area.getSource().getExtent());
  } catch (err) {
    alert(err.message + "\nApakah kamu membuka lewat Live Server?");
    console.error(err);
  }
}

// Buffer: jarak "0" = tidak ditampilkan
async function gantiBuffer(jarak) {
  layerBuffer.getSource().clear();
  if (jarak === "0") return;
  layerBuffer.getSource().addFeatures(await ambilData(CONFIG.data["buffer" + jarak]));
}

/* ---------- 3. LEGENDA, FILTER, SIDEBAR KIRI ---------- */

document.querySelectorAll(".kontrol-layer input[type=checkbox]").forEach((kotak) => {
  kotak.addEventListener("change", () => {
    layers[kotak.value].setVisible(kotak.checked);
    if (kotak.value === "area") layerLabel.setVisible(kotak.checked);
  });
});

document.querySelectorAll("input[name=buffer]").forEach((radio) => {
  radio.addEventListener("change", () => gantiBuffer(radio.value));
});

document.querySelectorAll("[data-warna]").forEach((el) => {
  const warna = W[el.dataset.warna];
  if (el.classList.contains("simbol-garis")) el.style.borderTopColor = warna;
  else if (el.classList.contains("simbol-area")) el.style.borderColor = warna;
  else el.style.backgroundColor = warna;
});
document.querySelectorAll("[data-kategori]").forEach((el) => {
  el.style.backgroundColor = W.kategori[el.dataset.kategori];
});
document.querySelectorAll("[data-ikon]").forEach((el) => {
  el.style.backgroundImage = 'url("' + ikonUrl(el.dataset.ikon) + '")';
});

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

// Kolom popup titik (dipakai juga oleh foto.js)
const kolomInfo = {
  pohon:  { kolom: ["nama", "nama_blok"] },
  sampah: { kolom: ["nama", "nama_blok", "kategori", "jalan_terdekat", "jarak_ke_jalan_m", "status_akses"] },
};

/* --- Sidebar kiri: info area --- */

const barArea = document.getElementById("bar-area");
const WAKTU_GESER = 320;

const baris = (label, nilai) => "<tr><th>" + label + "</th><td>" + nilai + "</td></tr>";

// [kolom, label, desimal, makin besar makin baik?]
const daftarIndikator = [
  ["cakup_200m_pct", "Cakupan buffer 200 m (%)", 1, true],
  ["sampah_per_1000_pddk", "Tempat sampah / 1.000 jiwa", 3, true],
  ["pohon_per_km2", "Pohon / km²", 2, true],
  ["jalan_km_per_km2", "Jalan km / km²", 2, true],
  ["kepadatan", "Kepadatan (jiwa/km²)", 0, false],
];

function peringkatIndikator(f, kolom, besarBaik) {
  const v = f.get(kolom);
  return 1 + layers.area.getSource().getFeatures()
    .filter((o) => (besarBaik ? o.get(kolom) > v : o.get(kolom) < v)).length;
}

function galeriArea(nama) {
  let html = "";
  for (const jenis of ["sampah", "pohon"]) {
    layers[jenis].getSource().getFeatures()
      .filter((f) => f.get("nama_blok") === nama)
      .sort((a, b) => a.getId() - b.getId())
      .forEach((f) => {
        const file = FOTO[jenis][f.getId()];
        if (!file) return;
        html += '<button type="button" class="galeri-item" data-jenis="' + jenis + '" data-id="' + f.getId() + '">' +
          '<img src="images/' + encodeURIComponent(file) + '" alt="' + f.get("nama") + '" loading="lazy">' +
          "<span>" + (jenis === "pohon" ? "🌳 " : "🗑️ ") + f.get("nama") + "</span></button>";
      });
  }
  return html ? '<h3 class="judul-kecil">Foto lokasi (klik untuk zoom)</h3><div class="galeri">' + html + "</div>" : "";
}

function isiBarArea(f) {
  const nama = f.get("nama_blok");
  const kat = f.get("kategori_indeks");
  const warna = W.kategori[kat] || "#cccccc";
  const jumlah = layers.area.getSource().getFeatures().length;
  const indeks = Number(f.get("indeks"));

  const sampah = layers.sampah.getSource().getFeatures().filter((s) => s.get("nama_blok") === nama);
  const tps = sampah.filter((s) => s.get("kategori") === "TPS Resmi").length;

  const dataArea =
    baris("Jumlah penduduk", fmt(f.get("penduduk"), 0) + " jiwa") +
    baris("Kepadatan", fmt(f.get("kepadatan"), 0) + " jiwa/km² (" + f.get("kategori_kepadatan") + ")") +
    baris("Luas area survei", fmt(f.get("luas_km2"), 2) + " km²") +
    baris("Tempat sampah", f.get("jml_sampah") + " (" + (sampah.length - tps) + " bak, " + tps + " TPS resmi)") +
    baris("Pohon", f.get("jml_pohon")) +
    baris("Total jalan", fmt(f.get("jalan_km"), 1) + " km");

  const indikator = daftarIndikator.map(([kol, label, des, besarBaik]) => {
    const r = peringkatIndikator(f, kol, besarBaik);
    return '<div class="baris-ind"><div><span>' + label + "</span><b>" + fmt(f.get(kol), des) + "</b></div>" +
      '<span class="rank-chip r' + r + '" title="Peringkat indikator ini">#' + r + "</span></div>";
  }).join("");

  document.getElementById("judul-area").textContent = nama;
  document.getElementById("isi-area").innerHTML =
    '<div class="kartu-peringkat">' +
      '<div class="no-peringkat"><span>Peringkat</span><b>' + f.get("peringkat") + "</b><small>dari " + jumlah + " area</small></div>" +
      '<div class="ket-peringkat"><span class="lencana-kat" style="background:' + warna + '">' + kat + "</span>" +
      "<div>Indeks " + fmt(indeks, 1) + " / 100</div>" +
      '<div class="bar-indeks"><i style="width:' + indeks + "%;background:" + warna + '"></i></div></div>' +
    "</div>" +
    '<p class="catatan">Indikator terendah: <b>' + f.get("indikator_terendah") + "</b></p>" +
    '<h3 class="judul-kecil">Data area</h3><table class="tabel-atribut">' + dataArea + "</table>" +
    '<h3 class="judul-kecil">Indikator (peringkat antar-area)</h3>' + indikator +
    galeriArea(nama);
}

function bukaBarArea(f, zoom) {
  const sudahBuka = barArea.classList.contains("terbuka");
  isiBarArea(f);
  barArea.classList.add("terbuka");
  barArea.setAttribute("aria-hidden", "false");
  if (window.innerWidth <= 768) aturPanel(true);
  setTimeout(() => {
    peta.updateSize();
    if (zoom) zoomKe(f.getGeometry().getExtent());
  }, sudahBuka ? 0 : WAKTU_GESER);
}

function tutupBarArea(zoomSemua) {
  barArea.classList.remove("terbuka");
  barArea.setAttribute("aria-hidden", "true");
  setTimeout(() => {
    peta.updateSize();
    if (zoomSemua) zoomKe(layers.area.getSource().getExtent());
  }, WAKTU_GESER);
}

document.getElementById("tutup-area").addEventListener("click", () => pilihArea(null, false));

// Klik foto di galeri -> zoom ke titiknya
document.getElementById("isi-area").addEventListener("click", (e) => {
  const item = e.target.closest(".galeri-item");
  if (!item) return;
  const f = layers[item.dataset.jenis].getSource().getFeatureById(item.dataset.id);
  if (f) fokusTitik(item.dataset.jenis, f);
});

/* --- Dropdown + daftar area --- */

const elPilihArea = document.getElementById("pilih-area");
const elDaftarArea = document.getElementById("daftar-area");

function isiDropdownArea() {
  const urut = layers.area.getSource().getFeatures()
    .sort((a, b) => a.get("nama_blok").localeCompare(b.get("nama_blok"), "id"));
  for (const f of urut) {
    const opsi = document.createElement("option");
    opsi.value = f.getId();
    opsi.textContent = f.get("nama_blok");
    elPilihArea.appendChild(opsi);

    const warna = W.kategori[f.get("kategori_indeks")] || "#cccccc";
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "item-area";
    tombol.dataset.id = f.getId();
    tombol.innerHTML = '<span class="kotak-warna" style="background:' + rgba(warna, 0.45) +
                       ";border-color:" + warna + '"></span>' + f.get("nama_blok");
    tombol.addEventListener("click", () => { popup.setPosition(undefined); pilihArea(f, true); });
    elDaftarArea.appendChild(tombol);
  }
}

function pilihArea(feature, zoom) {
  areaTerpilih = feature;
  layers.area.changed();
  elPilihArea.value = feature ? String(feature.getId()) : "";
  elDaftarArea.querySelectorAll(".item-area").forEach((t) => {
    t.classList.toggle("aktif", !!feature && t.dataset.id === String(feature.getId()));
  });
  if (feature) bukaBarArea(feature, zoom);
  else tutupBarArea(zoom);
}

elPilihArea.addEventListener("change", () => {
  const f = elPilihArea.value ? layers.area.getSource().getFeatureById(elPilihArea.value) : null;
  popup.setPosition(undefined);
  pilihArea(f, true);
});

/* ---------- 4. POPUP DAN KLIK PETA ---------- */

const elPopup = document.getElementById("popup");
const popup = new ol.Overlay({
  element: elPopup,
  positioning: "bottom-center",
  offset: [0, -12],
  autoPan: { animation: { duration: 250 } },
});
peta.addOverlay(popup);

function isiPopupJalan(f) {
  return '<div class="popup-badan"><span class="popup-label jalan">🛣️ Ruas Jalan</span><h3>' +
    (f.get("nama_jalan") || "Jalan tanpa nama") + "</h3>" +
    tabelAtribut(f, ["nama_blok", "jenis_osm", "kelas_jalan", "panjang_m"]) + "</div>";
}

// Zoom ke titik pohon / tempat sampah lalu buka popup-nya
function fokusTitik(jenis, f) {
  const koor = f.getGeometry().getCoordinates();
  peta.getView().animate({ center: koor, zoom: Math.max(peta.getView().getZoom(), 18), duration: 400 });
  elPopup.querySelector(".popup-isi").innerHTML = isiPopupFoto(jenis, f);
  popup.setPosition(koor);
}

peta.on("singleclick", (evt) => {
  const hasil = peta.forEachFeatureAtPixel(
    evt.pixel,
    (feature, layer) => ({ feature, layer }),
    { hitTolerance: 5, layerFilter: (l) => l !== layerBuffer && l !== layerLabel }
  );

  if (!hasil) { popup.setPosition(undefined); return; }

  const jenis = hasil.layer.get("nama");
  const f = hasil.feature;

  if (jenis === "pohon" || jenis === "sampah") { fokusTitik(jenis, f); return; }

  if (jenis === "jalan") {
    elPopup.querySelector(".popup-isi").innerHTML = isiPopupJalan(f);
    popup.setPosition(evt.coordinate);
    zoomKe(f.getGeometry().getExtent(), 18);
    return;
  }

  popup.setPosition(undefined);
  if (jenis === "area") pilihArea(f, false);
});

elPopup.querySelector(".popup-tutup").addEventListener("click", () => popup.setPosition(undefined));

peta.on("pointermove", (evt) => {
  const adaObjek = peta.hasFeatureAtPixel(evt.pixel, {
    hitTolerance: 5, layerFilter: (l) => l !== layerBuffer && l !== layerLabel,
  });
  peta.getTargetElement().style.cursor = adaObjek ? "pointer" : "";
});

muatSemuaData();