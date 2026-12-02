/* =========================================================
   peta.js — HALAMAN PETA PERSEBARAN
   1. Gaya (simbol) tiap layer
   2. Peta dasar OpenStreetMap
   3. Empat layer data
   ========================================================= */

// Singkatan supaya tidak menulis CONFIG.warna berulang-ulang
const W = CONFIG.warna;

/* ---------- 1. GAYA / SIMBOL ---------- */

// Area permukiman: garis tepi hijau tua, isi hijau transparan, label nama area
function gayaArea(feature) {
  return new ol.style.Style({
    stroke: new ol.style.Stroke({ color: W.area, width: 2 }),
    fill: new ol.style.Fill({ color: "rgba(47, 111, 79, 0.15)" }),
    text: new ol.style.Text({
      text: feature.get("Name"),
      font: "bold 13px sans-serif",
      fill: new ol.style.Fill({ color: "#1d3b2a" }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 }),
    }),
  });
}

// Jalan: Jalur Utama lebih tebal dan lebih gelap daripada Jalur Lokal
function gayaJalan(feature) {
  const utama = feature.get("Kelas_Jln") === "Jalur Utama";
  return new ol.style.Style({
    stroke: new ol.style.Stroke({
      color: utama ? W.jalanUtama : W.jalanLokal,
      width: utama ? 4 : 2.5,
    }),
  });
}

// Pohon: lingkaran hijau bergaris tepi putih
const gayaPohon = new ol.style.Style({
  image: new ol.style.Circle({
    radius: 6,
    fill: new ol.style.Fill({ color: W.pohon }),
    stroke: new ol.style.Stroke({ color: "#ffffff", width: 1.5 }),
  }),
});

// Tempat sampah: kotak cokelat (bentuk berbeda dari pohon)
const gayaSampah = new ol.style.Style({
  image: new ol.style.RegularShape({
    points: 4,
    radius: 7,
    angle: Math.PI / 4,
    fill: new ol.style.Fill({ color: W.sampah }),
    stroke: new ol.style.Stroke({ color: "#ffffff", width: 1.5 }),
  }),
});

/* ---------- 2. PETA DASAR ---------- */

const peta = new ol.Map({
  target: "peta",
  layers: [
    new ol.layer.Tile({ source: new ol.source.OSM() }),
  ],
  view: new ol.View({
    center: ol.proj.fromLonLat(CONFIG.pusatPeta),
    zoom: CONFIG.zoomAwal,
  }),
});

/* ---------- 3. LAYER DATA ---------- */

// Membuat satu layer vektor kosong, memberinya nama, lalu memasangnya di peta
function buatLayer(nama, gaya) {
  const layer = new ol.layer.Vector({
    source: new ol.source.Vector(),
    style: gaya,
  });
  layer.set("nama", nama);
  peta.addLayer(layer);
  return layer;
}

// Urutan penting: yang dibuat belakangan tampil paling atas
const layers = {
  area:   buatLayer("area",   gayaArea),
  jalan:  buatLayer("jalan",  gayaJalan),
  pohon:  buatLayer("pohon",  gayaPohon),
  sampah: buatLayer("sampah", gayaSampah),
};

// Mengisi keempat layer dengan data
async function muatSemuaData() {
  try {
    for (const nama of Object.keys(layers)) {
      const features = await ambilData(CONFIG.data[nama]);
      layers[nama].getSource().addFeatures(features);
      // BARU: tulis jumlah objek di samping nama layer, misalnya "(14)"
      document.getElementById("jumlah-" + nama).textContent = "(" + features.length + ")";
    }
    // Zoom otomatis supaya kelima area terlihat semua.
    // Di laptop, sisi kanan diberi jarak lebih lebar supaya area tidak tertutup panel.
    const jarakKanan = window.innerWidth > 768 ? 320 : 40;
    peta.getView().fit(layers.area.getSource().getExtent(), {
      padding: [40, jarakKanan, 40, 40],
    });
  } catch (err) {
    alert(err.message + "\nApakah kamu membuka lewat Live Server?");
    console.error(err);
  }
}

muatSemuaData();

/* ---------- 4. CHECKBOX LAYER ---------- */

document.querySelectorAll(".kontrol-layer input[type=checkbox]").forEach((kotak) => {
  kotak.addEventListener("change", () => {
    layers[kotak.value].setVisible(kotak.checked);
  });
});

/* ---------- 5. WARNA LEGENDA DIAMBIL DARI CONFIG ---------- */
// supaya warna legenda selalu sama dengan warna di peta
document.querySelectorAll("[data-warna]").forEach((el) => {
  const warna = W[el.dataset.warna];
  if (el.classList.contains("simbol-garis")) {
    el.style.borderTopColor = warna;      // simbol jalan: warna garis
  } else if (el.classList.contains("simbol-area")) {
    el.style.borderColor = warna;         // simbol area: garis tepi, isi tetap transparan
  } else {
    el.style.backgroundColor = warna;     // simbol titik: warna isi
  }
});


/* ---------- 6. TOMBOL LIPAT PANEL ---------- */
const panel = document.getElementById("panel-layer");
const tombolLipat = document.getElementById("tombol-lipat");

// terlipat = true  -> sembunyikan isi panel
// terlipat = false -> tampilkan isi panel
function aturPanel(terlipat) {
  panel.classList.toggle("terlipat", terlipat);
  tombolLipat.textContent = terlipat ? "+" : "−";
  tombolLipat.title = terlipat ? "Tampilkan panel" : "Sembunyikan panel";
  tombolLipat.setAttribute("aria-expanded", String(!terlipat));
}

tombolLipat.addEventListener("click", () => {
  aturPanel(!panel.classList.contains("terlipat"));
});

// Di layar HP, panel dilipat dulu supaya peta langsung terlihat
if (window.innerWidth <= 768) aturPanel(true);

/* ---------- 7. POPUP ---------- */

const elPopup = document.getElementById("popup");

// Membuat overlay dari <div id="popup">
const popup = new ol.Overlay({
  element: elPopup,
  positioning: "bottom-center",       // ujung bawah-tengah popup menempel di titik klik
  offset: [0, -12],                   // naik 12px supaya segitiga tidak menutupi objek
  autoPan: { animation: { duration: 250 } },  // geser peta kalau popup terpotong tepi layar
});
peta.addOverlay(popup);

// Judul dan kolom yang ditampilkan untuk tiap layer.
// Hanya kolom yang BENAR-BENAR ADA di data.
const kolomPopup = {
  area:   { judul: "Area Permukiman", kolom: ["Name", "Wilayah", "Jml_Penduduk", "Luas", "Kepadatan", "Kategori"] },
  jalan:  { judul: "Jalan",           kolom: ["Name", "Wilayah", "Kelas_Jln", "Panjang_Jln"] },
  pohon:  { judul: "Pohon",           kolom: ["Name", "Wilayah"] },
  sampah: { judul: "Tempat Sampah",   kolom: ["Name", "Wilayah", "Kategori", "Jln_Terdekat", "Jarak", "Status_Akses"] },
};

// Saat peta diklik
peta.on("singleclick", (evt) => {
  // Cari objek paling atas di titik yang diklik
  const hasil = peta.forEachFeatureAtPixel(
    evt.pixel,
    (feature, layer) => ({ feature, layer }),
    { hitTolerance: 5 }
  );

  // Klik di tempat kosong -> tutup popup
  if (!hasil) {
    popup.setPosition(undefined);
    return;
  }

  // Susun isi popup sesuai layer objek yang diklik
  const info = kolomPopup[hasil.layer.get("nama")];
  elPopup.querySelector(".popup-isi").innerHTML = isiPopup(info.judul, hasil.feature, info.kolom);

  // Tampilkan popup di titik yang diklik
  popup.setPosition(evt.coordinate);
});

// Tombol × menutup popup
elPopup.querySelector(".popup-tutup").addEventListener("click", () => {
  popup.setPosition(undefined);
});

// Kursor berubah menjadi tangan saat berada di atas objek
peta.on("pointermove", (evt) => {
  const adaObjek = peta.hasFeatureAtPixel(evt.pixel, { hitTolerance: 5 });
  peta.getTargetElement().style.cursor = adaObjek ? "pointer" : "";
});