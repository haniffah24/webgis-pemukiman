/* =========================================================
   peta.js — HALAMAN PETA PERSEBARAN
   1. Gaya (simbol) tiap layer
   2. Peta dasar OpenStreetMap + layer data
   3. Legenda kanan, dropdown area, sidebar kiri
   4. Popup (khusus titik) dan klik pada peta
   ========================================================= */

const W = CONFIG.warna;

/* ---------- 1. GAYA / SIMBOL ---------- */

// Mengubah warna "#rrggbb" menjadi "rgba(r,g,b,a)"
function rgba(hex, a) {
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return "rgba(" + r + "," + g + "," + b + "," + a + ")";
}
function warnaAreaDari(nama) { return CONFIG.warnaArea[nama] || W.area; }

let areaTerpilih = null; // area yang sedang dipilih (untuk disorot)

// Area permukiman: tiap area punya warna sendiri. Area lain meredup saat satu area dipilih.
function gayaArea(feature) {
  const dipilih = feature === areaTerpilih;
  const redup = areaTerpilih !== null && !dipilih;
  const warna = warnaAreaDari(feature.get("nama_blok"));
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: warna, width: dipilih ? 5 : 3 }),
    fill: new ol.style.Fill({ color: rgba(warna, dipilih ? 0.45 : redup ? 0.1 : 0.32) }),
  });
}

// Nama area: kotak putih kecil supaya terbaca di atas jalan dan peta dasar
function gayaLabelArea(feature) {
  const warna = warnaAreaDari(feature.get("nama_blok"));
  return new ol.style.Style({
    text: new ol.style.Text({
      text: feature.get("nama_blok"),
      font: '700 14px Nunito, "Segoe UI", sans-serif',
      fill: new ol.style.Fill({ color: "#1d2b3a" }),
      backgroundFill: new ol.style.Fill({ color: "rgba(255,255,255,0.88)" }),
      backgroundStroke: new ol.style.Stroke({ color: warna, width: 2 }),
      padding: [3, 7, 3, 7],
      overflow: true,
    }),
  });
}

// Jalan: gaya dipakai bersama oleh ratusan ruas (lebih ringan).
// Jalur utama diberi tepi putih supaya menonjol; jalur lokal tipis.
const gayaJalanUtama = [
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: "#ffffff", width: 5 }) }),
  new ol.style.Style({ stroke: new ol.style.Stroke({ color: W.jalanUtama, width: 2.6 }) }),
];
const gayaJalanLokal = new ol.style.Style({ stroke: new ol.style.Stroke({ color: W.jalanLokal, width: 1.2 }) });
function gayaJalan(feature) {
  return feature.get("kelas_jalan") === "Jalur Utama" ? gayaJalanUtama : gayaJalanLokal;
}

// Pohon dan tempat sampah memakai ikon SVG dari config.js
const gayaPohon = new ol.style.Style({
  image: new ol.style.Icon({ src: ikonUrl("pohon"), scale: 0.7, anchor: [0.5, 0.9] }),
});
const gayaSampah = new ol.style.Style({
  image: new ol.style.Icon({ src: ikonUrl("sampah"), scale: 0.7, anchor: [0.5, 0.9] }),
});

/* ---------- 2. PETA DASAR DAN LAYER ---------- */

const peta = new ol.Map({
  target: "peta",
  // className "peta-dasar" dipakai CSS untuk membuat peta dasar abu-abu pudar
  layers: [new ol.layer.Tile({ source: new ol.source.OSM(), className: "peta-dasar" })],
  view: new ol.View({
    center: ol.proj.fromLonLat(CONFIG.pusatPeta),
    zoom: CONFIG.zoomAwal,
  }),
});

function buatLayer(nama, gaya) {
  const layer = new ol.layer.Vector({ source: new ol.source.Vector(), style: gaya });
  layer.set("nama", nama);
  peta.addLayer(layer);
  return layer;
}

// Urutan penting: yang dibuat belakangan tampil paling atas
const layers = {};
layers.area = buatLayer("area", gayaArea);
layers.jalan = buatLayer("jalan", gayaJalan);

// Layer nama area memakai data yang sama dengan layer area, tapi digambar di atas jalan
const layerLabel = new ol.layer.Vector({ source: layers.area.getSource(), style: gayaLabelArea });
layerLabel.set("nama", "label");
peta.addLayer(layerLabel);

layers.pohon = buatLayer("pohon", gayaPohon);
layers.sampah = buatLayer("sampah", gayaSampah);

// Zoom ke suatu bentuk. Sisi kanan diberi jarak lebih lebar supaya tidak tertutup legenda.
// (Sidebar kiri tidak perlu: saat terbuka, ukuran peta sendiri yang menyempit.)
function zoomKe(extent) {
  const desktop = window.innerWidth > 768;
  peta.getView().fit(extent, { padding: [40, desktop ? 360 : 40, 40, 40], duration: 400, maxZoom: 17 });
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

/* ---------- 3. LEGENDA KANAN, DROPDOWN, SIDEBAR KIRI ---------- */

// 3a. Checkbox layer (nama area ikut hilang kalau layer area dimatikan)
document.querySelectorAll(".kontrol-layer input[type=checkbox]").forEach((kotak) => {
  kotak.addEventListener("change", () => {
    layers[kotak.value].setVisible(kotak.checked);
    if (kotak.value === "area") layerLabel.setVisible(kotak.checked);
  });
});

// 3b. Simbol legenda mengambil warna/ikon dari config.js (selalu sama dengan peta)
document.querySelectorAll("[data-warna]").forEach((el) => {
  const warna = W[el.dataset.warna];
  if (el.classList.contains("simbol-garis")) el.style.borderTopColor = warna;
  else if (el.classList.contains("simbol-area")) el.style.borderColor = warna;
  else el.style.backgroundColor = warna;
});
document.querySelectorAll("[data-ikon]").forEach((el) => {
  el.style.backgroundImage = 'url("' + ikonUrl(el.dataset.ikon) + '")';
});

// 3c. Tombol lipat panel legenda
const panel = document.getElementById("panel-layer");
const tombolLipat = document.getElementById("tombol-lipat");

function aturPanel(terlipat) {
  panel.classList.toggle("terlipat", terlipat);
  tombolLipat.textContent = terlipat ? "+" : "−";
  tombolLipat.title = terlipat ? "Tampilkan panel" : "Sembunyikan panel";
  tombolLipat.setAttribute("aria-expanded", String(!terlipat));
}
tombolLipat.addEventListener("click", () => aturPanel(!panel.classList.contains("terlipat")));
if (window.innerWidth <= 768) aturPanel(true); // di HP, panel dilipat dulu

// 3d. Kolom yang ditampilkan (hanya kolom yang BENAR-BENAR ADA di database)
const kolomInfo = {
  area: {
    judul: "Area Permukiman",
    kolom: ["penduduk", "luas_km2", "luas_resmi_km2", "kepadatan", "kategori_kepadatan", "jml_sampah", "jml_pohon", "jalan_km"],
    indikator: ["cakup_200m_pct", "sampah_per_1000_pddk", "pohon_per_km2", "jalan_km_per_km2"],
  },
  jalan:  { judul: "Ruas Jalan",    kolom: ["nama_jalan", "nama_blok", "jenis_osm", "kelas_jalan", "panjang_m"] },
  pohon:  { judul: "Pohon",         kolom: ["nama", "nama_blok"] },
  sampah: { judul: "Tempat Sampah", kolom: ["nama", "nama_blok", "kategori", "jalan_terdekat", "jarak_ke_jalan_m", "status_akses"] },
};

// 3e. Kotak Atribut di legenda kanan (khusus ruas jalan)
const elAtribut = document.getElementById("atribut");

function tampilkanAtribut(jenis, feature) {
  if (!jenis) {
    elAtribut.classList.add("kosong");
    elAtribut.innerHTML = "Klik ruas jalan untuk melihat atributnya. " +
                          "Klik area (atau pilih lewat dropdown) untuk membuka info dan peringkat di sidebar kiri. " +
                          "Klik titik pohon atau tempat sampah untuk melihat popup.";
    return;
  }
  const info = kolomInfo[jenis];
  elAtribut.classList.remove("kosong");
  elAtribut.innerHTML = "<h4>" + info.judul + "</h4>" + tabelAtribut(feature, info.kolom);
  if (window.innerWidth <= 768) aturPanel(false); // di HP, buka panel supaya atribut terlihat
}
tampilkanAtribut(null);

// 3f. SIDEBAR KIRI: info area + peringkat
const barArea = document.getElementById("bar-area");
const WAKTU_GESER = 320; // sedikit lebih lama dari animasi CSS (0,3 detik)

function isiBarArea(f) {
  const info = kolomInfo.area;
  const kat = f.get("kategori_indeks");
  const warna = W.kategori[kat] || "#cccccc";
  const jumlah = layers.area.getSource().getFeatures().length;

  document.getElementById("judul-area").textContent = f.get("nama_blok");
  document.getElementById("isi-area").innerHTML =
    '<div class="kartu-peringkat">' +
      '<div class="no-peringkat"><span>Peringkat</span><b>' + f.get("peringkat") + '</b><small>dari ' + jumlah + ' area</small></div>' +
      '<div class="ket-peringkat"><span class="lencana-kat" style="background:' + warna + '">' + kat + '</span>' +
      '<div>Indeks ' + Number(f.get("indeks")).toLocaleString("id-ID") + ' / 100</div></div>' +
    '</div>' +
    '<p class="catatan">Indikator terendah: <b>' + f.get("indikator_terendah") + '</b></p>' +
    '<h3 class="judul-kecil">Data area</h3>' + tabelAtribut(f, info.kolom) +
    '<h3 class="judul-kecil">Indikator</h3>' + tabelAtribut(f, info.indikator) +
    '<div id="slot-penjabaran"></div>'; // tempat penjabaran, rating, dan foto (Tahap 6)
}

function bukaBarArea(f, zoom) {
  const sudahBuka = barArea.classList.contains("terbuka");
  isiBarArea(f);
  barArea.classList.add("terbuka");
  barArea.setAttribute("aria-hidden", "false");
  if (window.innerWidth <= 768) aturPanel(true); // di HP, lipat legenda
  // Ukuran peta berubah saat sidebar bergeser, jadi diperbarui setelah animasi selesai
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

// 3g. Dropdown area + daftar warna area (keduanya memilih area dan zoom ke sana)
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

    const warna = warnaAreaDari(f.get("nama_blok"));
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "item-area";
    tombol.dataset.id = f.getId();
    tombol.innerHTML = '<span class="kotak-warna" style="background:' + rgba(warna, 0.35) +
                       ';border-color:' + warna + '"></span>' + f.get("nama_blok");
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
  tampilkanAtribut(null); // kotak Atribut kanan (khusus jalan) kembali ke petunjuk
}

elPilihArea.addEventListener("change", () => {
  const f = elPilihArea.value ? layers.area.getSource().getFeatureById(elPilihArea.value) : null;
  popup.setPosition(undefined);
  pilihArea(f, true);
});

/* ---------- 4. POPUP (KHUSUS TITIK) DAN KLIK PETA ---------- */

const elPopup = document.getElementById("popup");
const popup = new ol.Overlay({
  element: elPopup,
  positioning: "bottom-center",
  offset: [0, -12],
  autoPan: { animation: { duration: 250 } },
});
peta.addOverlay(popup);

peta.on("singleclick", (evt) => {
  // Objek paling atas di titik klik (titik > jalan > area)
  const hasil = peta.forEachFeatureAtPixel(
    evt.pixel,
    (feature, layer) => ({ feature, layer }),
    { hitTolerance: 5 }
  );

  if (!hasil) { popup.setPosition(undefined); return; }

  const jenis = hasil.layer.get("nama");
  if (jenis === "pohon" || jenis === "sampah") {
    const info = kolomInfo[jenis];
    elPopup.querySelector(".popup-isi").innerHTML = isiPopup(info.judul, hasil.feature, info.kolom);
    popup.setPosition(evt.coordinate);
    return;
  }

  popup.setPosition(undefined);
  if (jenis === "area") pilihArea(hasil.feature, false);
  else if (jenis === "jalan") tampilkanAtribut(jenis, hasil.feature);
});

elPopup.querySelector(".popup-tutup").addEventListener("click", () => popup.setPosition(undefined));

peta.on("pointermove", (evt) => {
  const adaObjek = peta.hasFeatureAtPixel(evt.pixel, { hitTolerance: 5 });
  peta.getTargetElement().style.cursor = adaObjek ? "pointer" : "";
});

/* ---------- MULAI ---------- */
muatSemuaData();