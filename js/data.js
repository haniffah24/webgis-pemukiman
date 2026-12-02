/* =========================================================
   data.js — MENGAMBIL DATA (VERSI DATABASE)
   Membaca file database SQLite langsung di browser memakai sql.js.

   Aturan di CONFIG.data:
   - nilai berakhiran ".geojson" -> dibaca sebagai file GeoJSON
   - nilai lainnya              -> dianggap NAMA TABEL di database
   ========================================================= */

const formatGeoJSON = new ol.format.GeoJSON();

// Lokasi file database dan versi sql.js
const ALAMAT_DATABASE = "data/database_pemukiman_fix.db";
const VERSI_SQLJS = "1.17.0";

// Database cukup diunduh SEKALI, lalu dipakai bersama oleh semua layer
let janjiDatabase = null;

function bukaDatabase() {
  if (!janjiDatabase) {
    janjiDatabase = (async () => {
      // Siapkan mesin SQLite (file .wasm diambil dari CDN)
      const SQL = await initSqlJs({
        locateFile: (file) => "https://cdn.jsdelivr.net/npm/sql.js@" + VERSI_SQLJS + "/dist/" + file,
      });
      // Unduh file database
      const respon = await fetch(ALAMAT_DATABASE);
      if (!respon.ok) throw new Error("Gagal memuat database " + ALAMAT_DATABASE);
      const isiFile = new Uint8Array(await respon.arrayBuffer());
      return new SQL.Database(isiFile);
    })();
  }
  return janjiDatabase;
}

// Membaca satu tabel lalu mengubahnya menjadi GeoJSON FeatureCollection.
// Kolom "geometry" di database berisi teks GeoJSON (EPSG:4326).
async function bacaTabel(namaTabel) {
  const db = await bukaDatabase();
  const hasil = db.exec('SELECT * FROM "' + namaTabel + '"')[0];
  if (!hasil) return { type: "FeatureCollection", features: [] };

  const features = hasil.values.map((baris) => {
    const atribut = {};
    hasil.columns.forEach((kolom, i) => { atribut[kolom] = baris[i]; });
    const geometri = JSON.parse(atribut.geometry);
    delete atribut.geometry;
    return { type: "Feature", id: atribut.id, properties: atribut, geometry: geometri };
  });
  return { type: "FeatureCollection", features: features };
}

// Dipakai oleh semua halaman. Bentuk hasilnya sama persis dengan versi GeoJSON.
async function ambilData(sumber) {
  let geojson;
  if (sumber.endsWith(".geojson")) {
    const respon = await fetch(sumber);
    if (!respon.ok) throw new Error("Gagal memuat " + sumber + " (status " + respon.status + ")");
    geojson = await respon.json();
  } else {
    geojson = await bacaTabel(sumber);
  }
  return formatGeoJSON.readFeatures(geojson, {
    dataProjection: "EPSG:4326",
    featureProjection: "EPSG:3857",
  });
}

/* Menyusun isi popup dari atribut sebuah objek (sama seperti sebelumnya) */
function isiPopup(judul, feature, daftarKolom) {
  let baris = "";
  for (const kolom of daftarKolom) {
    let nilai = feature.get(kolom);
    if (nilai === null || nilai === undefined || nilai === "") continue;
    if (typeof nilai === "number") nilai = nilai.toLocaleString("id-ID");
    const label = CONFIG.label[kolom] || kolom;
    baris += "<tr><th>" + label + "</th><td>" + nilai + "</td></tr>";
  }
  return "<h3>" + judul + "</h3><table>" + baris + "</table>";
}