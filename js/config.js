/* =========================================================
   config.js — PENGATURAN BERSAMA
   Warna, label, dan ikon dipakai oleh peta DAN legenda,
   jadi keduanya selalu sama. Ubah di sini kalau mau ganti.
   ========================================================= */

const CONFIG = {
  // Pusat peta awal [bujur, lintang] dan zoom awal
  pusatPeta: [101.445, 0.543],
  zoomAwal: 13,

  // Nama sumber data. Perintah SQL-nya ada di data.js (objek QUERY).
  data: {
    area:      "area",
    jalan:     "jalan",
    pohon:     "pohon",
    sampah:    "sampah",
    hasil:     "hasil",
    buffer100: "buffer100",
    buffer200: "buffer200",
    buffer300: "buffer300",
  },

  // Buffer yang dipakai indikator cakupan di indeks (sesuai ref_indikator di database)
  bufferIndeks: 200,

  warna: {
    area:       "#2f6f4f",
    jalanUtama: "#3b0764",   // ungu sangat tua
    jalanLokal: "#5b21b6",   // ungu
    pohon:      "#2e9d3a",
    sampah:     "#b5651d",
    buffer:     "#3b82c4",
    kategori: {
      Baik:   "#4caf50",
      Sedang: "#f2c94c",
      Buruk:  "#e05252",
    },
  },

    // Warna tiap area di halaman peta (sengaja berbeda dari warna kategori Baik/Sedang/Buruk)
  warnaArea: {
    "Limbungan Baru": "#3b82c4",
    "Pesisir":        "#8e5bd0",
    "Senapelan":      "#e8833a",
    "Suka Mulia":     "#1fa39a",
    "Sukajadi":       "#d6568f",
  },

  // Nama kolom di database -> label yang mudah dibaca
  label: {
    nama: "Nama",
    nama_blok: "Area permukiman",
    penduduk: "Jumlah penduduk (jiwa)",
    luas_km2: "Luas area survei (km²)",
    luas_resmi_km2: "Luas resmi (km²)",
    kepadatan: "Kepadatan (jiwa/km²)",
    kategori_kepadatan: "Kategori kepadatan",
    jml_sampah: "Jumlah tempat sampah",
    jml_pohon: "Jumlah pohon",
    jalan_km: "Total panjang jalan (km)",
    cakup_200m_pct: "Cakupan buffer 200 m (%)",
    sampah_per_1000_pddk: "Tempat sampah / 1.000 jiwa",
    pohon_per_km2: "Pohon / km²",
    jalan_km_per_km2: "Jalan km / km²",
    nama_jalan: "Nama jalan",
    jenis_osm: "Jenis jalan (OSM)",
    kelas_jalan: "Kelas jalan",
    panjang_m: "Panjang ruas (m)",
    kategori: "Kategori",
    jalan_terdekat: "Jalan terdekat",
    jarak_ke_jalan_m: "Jarak ke jalan (m)",
    status_akses: "Status akses",
  },
};

/* ---------- IKON PETA (SVG, tidak perlu file gambar) ---------- */

const IKON = {
  pohon:
    "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>" +
    "<rect x='14' y='18' width='5' height='11' rx='1.5' fill='#7a4a21' stroke='#fff' stroke-width='1.2'/>" +
    "<g fill='" + CONFIG.warna.pohon + "' stroke='#fff' stroke-width='3'>" +
    "<circle cx='16' cy='9.5' r='7'/><circle cx='9.5' cy='16' r='6'/><circle cx='22.5' cy='16' r='6'/></g>" +
    "<g fill='" + CONFIG.warna.pohon + "'>" +
    "<circle cx='16' cy='9.5' r='7'/><circle cx='9.5' cy='16' r='6'/><circle cx='22.5' cy='16' r='6'/></g>" +
    "<circle cx='13.5' cy='8' r='2.5' fill='#fff' fill-opacity='0.28'/>" +
    "</svg>",
  sampah:
    "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>" +
    "<path d='M9 11h14l-1.5 17a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8z' fill='" + CONFIG.warna.sampah + "' stroke='#fff' stroke-width='1.6'/>" +
    "<rect x='7' y='7.5' width='18' height='3.5' rx='1.5' fill='#8a4a12' stroke='#fff' stroke-width='1.4'/>" +
    "<rect x='13' y='4' width='6' height='3.5' rx='1.2' fill='#8a4a12' stroke='#fff' stroke-width='1.2'/>" +
    "<path d='M13 15v10M16 15v10M19 15v10' stroke='#fff' stroke-width='1.3' stroke-linecap='round'/>" +
    "</svg>",
};

// Mengubah SVG di atas menjadi alamat gambar yang bisa dipakai OpenLayers dan CSS
function ikonUrl(jenis) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(IKON[jenis]);
}