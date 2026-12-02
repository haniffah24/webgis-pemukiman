/* =========================================================
   config.js — PENGATURAN BERSAMA
   Semua alamat data, warna, dan label ada di sini.
   Kalau mau ganti warna atau sumber data, cukup ubah file ini.
   ========================================================= */

const CONFIG = {
  // Pusat peta awal [bujur, lintang] dan zoom awal
  pusatPeta: [101.445, 0.543],
  zoomAwal: 13,

  // Lokasi file data (relatif terhadap file HTML)
    // Sumber data: NAMA TABEL di database_pemukiman_fix.db
  // (nilai berakhiran .geojson tetap dibaca sebagai file)
  data: {
    area:      "area_pemukiman",
    jalan:     "garis_pemukiman",
    pohon:     "titik_pohon",
    sampah:    "titik_sampah",
    hasil:     "polygon_blok",
    buffer100: "buf_100",
    buffer200: "buf_200",
    buffer300: "buf_300",
  },

  // Jarak buffer yang dipakai untuk indikator cakupan di indeks.
  // Nilai cakup_pct di file hasil sama dengan hasil buffer 300 m.
  // KONFIRMASI ke anggota 2 sebelum final.
  bufferIndeks: 300,

  // Warna setiap layer (dipakai oleh peta DAN legenda, jadi selalu sama)
  warna: {
    area:       "#2f6f4f",
    jalanUtama: "#4a4a4a",
    jalanLokal: "#9a9a9a",
    pohon:      "#2e9d3a",
    sampah:     "#b5651d",
    buffer:     "#3b82c4",
    kategori: {
      Baik:   "#4caf50",
      Sedang: "#f2c94c",
      Buruk:  "#e05252",
    },
  },

  // Nama kolom di data -> label yang mudah dibaca di popup (dipakai di Tahap 7)
  label: {
    Name: "Nama",
    Wilayah: "Wilayah",
    Jml_Penduduk: "Jumlah penduduk (jiwa)",
    Luas: "Luas resmi (km²)",
    Kepadatan: "Kepadatan (jiwa/km²)",
    Kategori: "Kategori",
    Panjang_Jln: "Panjang jalan (km)",
    Kelas_Jln: "Kelas jalan",
    Jln_Terdekat: "Jalan terdekat",
    Jarak: "Jarak ke jalan (m)",
    Status_Akses: "Status akses",
  },
};