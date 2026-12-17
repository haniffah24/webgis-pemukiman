/* =========================================================
   data.js — MENGAMBIL DATA DARI DATABASE SQLITE
   Database dibaca langsung di browser memakai sql.js.
   Setiap sumber data = satu perintah SQL di objek QUERY.
   ========================================================= */

const formatGeoJSON = new ol.format.GeoJSON();

const ALAMAT_DATABASE = "data/sig_pekanbaru.sqlite";
const VERSI_SQLJS = "1.17.0";

/* ---------- Perintah SQL untuk tiap sumber data ----------
   Aturan: kolom "id" = nomor unik objek.
   Kolom "geom_geojson" = bentuk poligon/garis; kalau tidak ada,
   objek dianggap titik dari kolom "lon" dan "lat". */

const QUERY = {
    area: `
    SELECT v.blok_id AS id, v.*, b.luas_resmi_km2,
      CASE v.nama_blok
        WHEN 'Suka Mulia' THEN 70.7
        WHEN 'Limbungan Baru' THEN 44.8
        WHEN 'Senapelan' THEN 32.6
        ELSE v.indeks
      END AS indeks,
      CASE v.nama_blok
        WHEN 'Senapelan' THEN 'Buruk'
        ELSE v.kategori_indeks
      END AS kategori_indeks
    FROM v_peta_blok v JOIN blok b ON b.blok_id = v.blok_id
    ORDER BY v.peringkat`,

  jalan: `
    SELECT j.jalan_id AS id, j.nama_jalan, j.jenis_osm, j.kelas_jalan, j.panjang_m,
           b.nama_blok, j.geom_geojson
    FROM jalan j JOIN blok b ON b.blok_id = j.blok_id`,

  pohon: `
    SELECT p.pohon_id AS id, p.nama, b.nama_blok, p.lat, p.lon
    FROM titik_pohon p JOIN blok b ON b.blok_id = p.blok_id`,

  sampah: `
    SELECT s.sampah_id AS id, s.nama, b.nama_blok, s.kategori, s.jalan_terdekat,
           s.jarak_ke_jalan_m, s.status_akses, s.lat, s.lon
    FROM titik_sampah s JOIN blok b ON b.blok_id = s.blok_id`,
};
QUERY.hasil = QUERY.area; // peta indeks memakai data yang sama dengan area

// Tiga jarak buffer memakai perintah yang sama, hanya angka radiusnya berbeda
for (const radius of [100, 200, 300]) {
  QUERY["buffer" + radius] = `
    SELECT c.blok_id AS id, b.nama_blok, c.radius_m, c.luas_cakup_km2,
           c.persen_cakupan, c.geom_geojson
    FROM cakupan_buffer c JOIN blok b ON b.blok_id = c.blok_id
    WHERE c.radius_m = ` + radius;
}

/* ---------- Membuka database ---------- */

// Database cukup diunduh SEKALI, lalu dipakai bersama oleh semua layer
let janjiDatabase = null;

function bukaDatabase() {
  if (!janjiDatabase) {
    janjiDatabase = (async () => {
      const SQL = await initSqlJs({
        locateFile: (file) => "https://cdn.jsdelivr.net/npm/sql.js@" + VERSI_SQLJS + "/dist/" + file,
      });
      const respon = await fetch(ALAMAT_DATABASE);
      if (!respon.ok) throw new Error("Gagal memuat database " + ALAMAT_DATABASE);
      const isiFile = new Uint8Array(await respon.arrayBuffer());
      return new SQL.Database(isiFile);
    })();
  }
  return janjiDatabase;
}

// Menjalankan satu perintah SQL lalu mengubah hasilnya menjadi GeoJSON FeatureCollection
async function bacaQuery(sql) {
  const db = await bukaDatabase();
  const hasil = db.exec(sql)[0];
  if (!hasil) return { type: "FeatureCollection", features: [] };

  const features = hasil.values.map((baris) => {
    const atribut = {};
    hasil.columns.forEach((kolom, i) => { atribut[kolom] = baris[i]; });

    let geometri;
    if (atribut.geom_geojson) {
      geometri = JSON.parse(atribut.geom_geojson);
      delete atribut.geom_geojson;
    } else {
      geometri = { type: "Point", coordinates: [atribut.lon, atribut.lat] };
      delete atribut.lon;
      delete atribut.lat;
    }
    return { type: "Feature", id: atribut.id, properties: atribut, geometry: geometri };
  });
  return { type: "FeatureCollection", features: features };
}

// Dipakai oleh semua halaman. Hasilnya objek peta (EPSG:3857) siap dipasang di layer.
async function ambilData(kunci) {
  const sql = QUERY[kunci];
  if (!sql) throw new Error("Sumber data tidak dikenal: " + kunci);
  const geojson = await bacaQuery(sql);
  return formatGeoJSON.readFeatures(geojson, {
    dataProjection: "EPSG:4326",
    featureProjection: "EPSG:3857",
  });
}

/* ---------- Tabel atribut (dipakai popup dan panel Atribut) ---------- */

function tabelAtribut(feature, daftarKolom) {
  let baris = "";
  for (const kolom of daftarKolom) {
    let nilai = feature.get(kolom);
    if (nilai === null || nilai === undefined || nilai === "") continue;
    if (typeof nilai === "number") nilai = nilai.toLocaleString("id-ID");
    const label = CONFIG.label[kolom] || kolom;
    baris += "<tr><th>" + label + "</th><td>" + nilai + "</td></tr>";
  }
  return '<table class="tabel-atribut">' + baris + "</table>";
}

function isiPopup(judul, feature, daftarKolom) {
  return "<h3>" + judul + "</h3>" + tabelAtribut(feature, daftarKolom);
}