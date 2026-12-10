// Data DUMMY kecamatan & kelurahan Samarinda (10 kecamatan, 59 kelurahan sesuai daftar resmi).
// Setiap kelurahan = 1 titik pantau. Status banjir/drainase dan TMA adalah contoh; ganti dengan data sensor/API nanti.
// Posisi penanda & batas wilayah di peta diambil dari daerah-geo.js (berdasarkan nama kelurahan).
(function () {
  var K = [
    { id: 'utara', nama: 'Samarinda Utara', lv: 'Tinggi',
      info: 'Terdiri dari 8 kelurahan: Budaya Pampang, Lempake, Sempaja Barat, Sempaja Selatan, Sempaja Timur, Sempaja Utara, Sungai Siring, Tanah Merah.',
      lokasi: ['Budaya Pampang', 'Lempake', 'Sempaja Barat', 'Sempaja Selatan', 'Sempaja Timur', 'Sempaja Utara', 'Sungai Siring', 'Tanah Merah'] },
    { id: 'ulu', nama: 'Samarinda Ulu', lv: 'Tinggi',
      info: 'Terdiri dari 8 kelurahan: Air Hitam, Air Putih, Bukit Pinang, Dadi Mulya, Gunung Kelua, Jawa, Sidodadi, Teluk Lerong Ilir.',
      lokasi: ['Air Hitam', 'Air Putih', 'Bukit Pinang', 'Dadi Mulya', 'Gunung Kelua', 'Jawa', 'Sidodadi', 'Teluk Lerong Ilir'] },
    { id: 'sungai-kunjang', nama: 'Sungai Kunjang', lv: 'Sedang',
      info: 'Terdiri dari 7 kelurahan: Karang Anyar, Karang Asam Ilir, Karang Asam Ulu, Loa Bahu, Loa Bakung, Loa Buah, Teluk Lerong Ulu.',
      lokasi: ['Karang Anyar', 'Karang Asam Ilir', 'Karang Asam Ulu', 'Loa Bahu', 'Loa Bakung', 'Loa Buah', 'Teluk Lerong Ulu'] },
    { id: 'seberang', nama: 'Samarinda Seberang', lv: 'Sedang',
      info: 'Terdiri dari 6 kelurahan: Baqa, Gunung Panjang, Mangkupalas, Mesjid, Sungai Keledang, Tenun.',
      lokasi: ['Baqa', 'Gunung Panjang', 'Mangkupalas', 'Mesjid', 'Sungai Keledang', 'Tenun'] },
    { id: 'ilir', nama: 'Samarinda Ilir', lv: 'Sedang',
      info: 'Terdiri dari 5 kelurahan: Pelita, Selili, Sidodamai, Sidomulyo, Sungai Dama.',
      lokasi: ['Pelita', 'Selili', 'Sidodamai', 'Sidomulyo', 'Sungai Dama'] },
    { id: 'palaran', nama: 'Palaran', lv: 'Rendah',
      info: 'Terdiri dari 5 kelurahan: Bantuas, Bukuan, Handil Bakti, Rawa Makmur, Simpang Pasir.',
      lokasi: ['Bantuas', 'Bukuan', 'Handil Bakti', 'Rawa Makmur', 'Simpang Pasir'] },
    { id: 'kota', nama: 'Samarinda Kota', lv: 'Rendah',
      info: 'Terdiri dari 5 kelurahan: Bugis, Karang Mumus, Pasar Pagi, Pelabuhan, Sungai Pinang Luar.',
      lokasi: ['Bugis', 'Karang Mumus', 'Pasar Pagi', 'Pelabuhan', 'Sungai Pinang Luar'] },
    { id: 'loa-janan-ilir', nama: 'Loa Janan Ilir', lv: 'Sedang',
      info: 'Terdiri dari 5 kelurahan: Harapan Baru, Rapak Dalam, Sengkotek, Simpang Tiga, Tani Aman.',
      lokasi: ['Harapan Baru', 'Rapak Dalam', 'Sengkotek', 'Simpang Tiga', 'Tani Aman'] },
    { id: 'sambutan', nama: 'Sambutan', lv: 'Rendah',
      info: 'Terdiri dari 5 kelurahan: Makroman, Pulau Atas, Sambutan, Sindang Sari, Sungai Kapih.',
      lokasi: ['Makroman', 'Pulau Atas', 'Sambutan', 'Sindang Sari', 'Sungai Kapih'] },
    { id: 'sungai-pinang', nama: 'Sungai Pinang', lv: 'Sedang',
      info: 'Terdiri dari 5 kelurahan: Bandara, Gunung Lingai, Mugirejo, Sungai Pinang Dalam, Temindung Permai.',
      lokasi: ['Bandara', 'Gunung Lingai', 'Mugirejo', 'Sungai Pinang Dalam', 'Temindung Permai'] }
  ];
  // nilai contoh yang dipertahankan dari versi sebelumnya: nama kelurahan -> [risiko, TMA cm]
  var OV = {
    'Lempake': ['Tinggi', 150],
    'Sempaja Selatan': ['Sedang', 69],
    'Sempaja Utara': ['Sedang', 57],
    'Sungai Siring': ['Sedang', 63],
    'Tanah Merah': ['Rendah', 33],
    'Bukit Pinang': ['Rendah', 21],
    'Teluk Lerong Ilir': ['Rendah', 23],
    'Loa Bakung': ['Rendah', 19],
    'Loa Buah': ['Rendah', 32],
    'Baqa': ['Rendah', 37],
    'Gunung Panjang': ['Rendah', 31],
    'Mangkupalas': ['Rendah', 24],
    'Sungai Keledang': ['Rendah', 18],
    'Pelita': ['Rendah', 29],
    'Selili': ['Sedang', 65],
    'Sidodamai': ['Rendah', 22],
    'Sidomulyo': ['Rendah', 36],
    'Sungai Dama': ['Rendah', 35],
    'Bukuan': ['Rendah', 33],
    'Handil Bakti': ['Rendah', 20],
    'Rawa Makmur': ['Rendah', 27],
    'Simpang Pasir': ['Rendah', 34],
    'Pasar Pagi': ['Rendah', 33],
    'Mugirejo': ['Rendah', 35]
  };
  var ORDER = ['Rendah', 'Sedang', 'Tinggi'], BASE = { Tinggi: 150, Sedang: 55, Rendah: 18 },
      DREN = { Tinggi: 'Tersumbat', Sedang: 'Sedimen', Rendah: 'Lancar' };
  K.forEach(function (k, ki) {
    var top = ORDER.indexOf(k.lv);
    var hasTop = k.lokasi.some(function (n) { return OV[n] && OV[n][0] === k.lv; });
    k.titik = k.lokasi.map(function (nama, j) {
      var o = OV[nama], r, tma;
      if (o) { r = o[0]; tma = o[1]; }
      else {
        r = ORDER[j === 0 && !hasTop ? top : Math.max(0, top - 1 - (j % 2 ? 1 : 0))];
        tma = BASE[r] + (j * 7 + ki * 5) % 20;
      }
      return { nama: nama, kel: nama, risiko: r, drainase: DREN[r], tma: tma, _ov: !!o };
    });
    // pastikan level kecamatan sesuai titik tertingginya
    if (!k.titik.some(function (t) { return t.risiko === k.lv; })) {
      var t = k.titik.filter(function (x) { return !x._ov; })[0] || k.titik[0];
      t.risiko = k.lv; t.drainase = DREN[k.lv]; t.tma = BASE[k.lv] + (ki * 5) % 20;
    }
    k.titik.forEach(function (t) { delete t._ov; });
    k.n = k.titik.length;
    k.tmaMax = Math.max.apply(null, k.titik.map(function (t) { return t.tma; }));
  });
  window.ARUSIA_DAERAH = K;
})();
