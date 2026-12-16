// Foto tiap titik. Angka = id di database (sama dengan nomor pada nama titik)
const FOTO = {
  sampah: {
    1: "3_Tanda tempat 1.jpg",
    2: "sampah mulia 2.jpg",
    3: "sampah mulia 3.jpg",
    4: "sampah 1 sukajadi.jpg",
    5: "sampah sukajadi 2.jpg",
    6: "sampah sukajadi 3.jpg",
    8: "Tempat Sampah 1.jpg",
    9: "4_Tanda tempat 1.jpg",
    10: "Tempat Sampah 4.jpg",
    11: "tempat sampah.jpg",
    12: "5_Tanda tempat 1.jpg",
    13: "6_Tanda tempat 1.jpg",
    14: "7_Tanda tempat 1.jpg",
    15: "8_Tanda tempat 1.jpg",
    16: "9_Tanda tempat 1.jpg",
    18: "Tempat Sampah 2.jpg",
  },
  pohon: {
    1: "Pohon.jpg",
    2: "Tanda tempat 1.jpg",
    3: "Pohon 1.jpg",
    4: "Pohon 2.jpg",
    5: "Pohon 3.jpg",
    6: "1_Tanda tempat 1.jpg",
    7: "pohon mulia 2.jpg",
    8: "pohon mulia 3.jpg",
    9: "2_Tanda tempat 1.jpg",
    10: "pohon senapelan 2.jpg",
    11: "pohon senapelan 3.jpg",
    12: "pohon sukajadi 1.jpg",
    13: "pohon sukajadi 2.jpg",
    14: "pohon sukajadi 3.jpg",
  },
};

function isiPopupFoto(jenis, feature) {
  const judul = feature.get("nama");
  const file = FOTO[jenis][feature.getId()];
  const kosong = '<div class="popup-foto kosong">Foto belum tersedia</div>';
  let foto = kosong;

  if (file) {
    const url = "images/" + encodeURIComponent(file);
    foto = '<a class="popup-foto" href="' + url + '" target="_blank" title="Lihat ukuran penuh">' +
             '<img src="' + url + '" alt="Foto ' + judul + '">' +
           '</a>';
  }

  const kolom = kolomInfo[jenis].kolom.filter((k) => k !== "nama");
  const label = jenis === "pohon" ? "🌳 Pohon" : "🗑️ Tempat Sampah";

  return foto +
    '<div class="popup-badan">' +
      '<span class="popup-label ' + jenis + '">' + label + '</span>' +
      '<h3>' + judul + '</h3>' +
      tabelAtribut(feature, kolom) +
    '</div>';
}