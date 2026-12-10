// ARUSIA · peta OpenStreetMap (Leaflet) untuk Samarinda.
// - Ubin peta dari OpenStreetMap (atribusi © OpenStreetMap contributors wajib tampil).
// - Pusat kecamatan: koordinat PERKIRAAN (awal). Titik pantau: dicari lewat backend /api/geokode
//   (Nominatim/OpenStreetMap, di-cache di server & di browser) memakai nama dari daerah-data.js.
//   Jika pencarian gagal, titik ditaruh di sekitar pusat kecamatan dan diberi tanda "perkiraan".
(function () {
  var PUSAT = [-0.5022, 117.1537]; // Samarinda (sama dengan config/arusia.php)

  // Pusat kecamatan (perkiraan, lat/lon). Sungai Kunjang: koordinat dari Wikipedia.
  var KEC = {
    utara: [-0.4400, 117.1800], seberang: [-0.5230, 117.1350], ilir: [-0.5010, 117.1650],
    palaran: [-0.5700, 117.2400], 'sungai-kunjang': [-0.5145, 117.0926], ulu: [-0.4700, 117.1450],
    'sungai-pinang': [-0.4850, 117.1620], kota: [-0.5020, 117.1480],
    'loa-janan-ilir': [-0.5600, 117.1700], sambutan: [-0.5200, 117.2000]
  };
  // Ejaan di data -> ejaan yang lebih umum di OpenStreetMap (hanya untuk pencarian)
  var ALIAS = { 'Handil Bhakti': 'Handil Bakti', 'Mesjid': 'Masjid' };
  var HEX = { Tinggi: '#ef4444', Sedang: '#f59e0b', Rendah: '#22c55e' };
  var CACHE_KEY = 'arusia_geo_v2:';
  // Koreksi manual (paling presisi). Format: 'Nama Kecamatan|Nama Titik': [lat, lon]
  // Cara mengisi: buka daerah.html?id=...&edit=1, seret penanda ke lokasi yang benar, salin baris yang muncul di popup.
  var TITIK_MANUAL = {
    // 'Palaran|Bukuan': [-0.0000, 117.0000],
  };
  var EDIT = /[?&]edit=1/.test(location.search);

  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function tersedia() { return typeof window.L !== 'undefined'; }

  function peta(el, opsi) {
    var m = L.map(el, { scrollWheelZoom: false, zoomControl: true }).setView(opsi && opsi.pusat || PUSAT, opsi && opsi.zoom || 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    }).addTo(m);
    // scroll-zoom hanya aktif setelah peta diklik, supaya tidak mengganggu scroll halaman
    m.on('click', function () { m.scrollWheelZoom.enable(); });
    m.on('mouseout', function () { m.scrollWheelZoom.disable(); });
    return m;
  }

  function pin(warna, teks, perkiraan) {
    return L.divIcon({
      className: 'osm-pin-wrap',
      html: '<span class="osm-pin' + (perkiraan ? ' approx' : '') + '" style="background:' + warna + '">' + esc(teks) + '</span>',
      iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14]
    });
  }

  // posisi cadangan di sekitar pusat kecamatan (sama pola dengan minimap lama, ~0,5-1 km)
  function cadangan(k, j) {
    var a = j / k.n * Math.PI * 2 - Math.PI / 2, r = (0.006 + (j % 2) * 0.004);
    return [KEC[k.id][0] + Math.sin(a) * r, KEC[k.id][1] + Math.cos(a) * r];
  }

  // ---- antrean geokode: 1 permintaan per ~1,1 detik, hasil disimpan di localStorage ----
  var antre = Promise.resolve();
  function geokode(nama, kec) {
    var key = CACHE_KEY + kec + '|' + nama;
    try { var c = JSON.parse(localStorage.getItem(key)); if (c && c.lat) return Promise.resolve(c); if (c && c.none && Date.now() - c.t < 864e5) return Promise.resolve(null); } catch (e) {}
    antre = antre.then(function () {
      return fetch('/api/geokode?q=' + encodeURIComponent(ALIAS[nama] || nama) + '&kec=' + encodeURIComponent(kec), { cache: 'force-cache' })
        .then(function (r) {
          if (r.status === 404) { try { localStorage.setItem(key, JSON.stringify({ none: 1, t: Date.now() })); } catch (e) {} return null; }
          if (!r.ok) throw new Error(r.status);
          return r.json().then(function (j) { try { localStorage.setItem(key, JSON.stringify(j)); } catch (e) {} return j; });
        })
        .catch(function () { return null; })
        .then(function (hasil) { return new Promise(function (ok) { setTimeout(function () { ok(hasil); }, 1100); }); });
    });
    return antre;
  }

  // ===== Peta kecamatan (halaman utama: #petaPotensi) =====
  function petaKecamatan(el, D) {
    var m = peta(el), batas = [];
    D.forEach(function (k) {
      if (!KEC[k.id]) return;
      var p = KEC[k.id], w = HEX[k.lv];
      L.circle(p, { radius: k.lv === 'Tinggi' ? 1400 : k.lv === 'Sedang' ? 1100 : 900, color: w, weight: 1, fillColor: w, fillOpacity: .28 }).addTo(m);
      L.marker(p, { icon: pin(w, k.n), title: k.nama }).addTo(m)
        .bindPopup('<b>' + esc(k.nama) + '</b><br>Risiko: ' + esc(k.lv) + ' · TMA tertinggi ' + k.tmaMax + ' cm<br>' + k.n + ' kelurahan<br><a href="daerah.html?id=' + encodeURIComponent(k.id) + '">Lihat detail →</a>');
      batas.push(p);
    });
    if (batas.length) m.fitBounds(batas, { padding: [30, 30] });
    return m;
  }

  // ===== Peta titik pantau satu kecamatan (halaman daerah.html) =====
  // onPilih(i) dipanggil saat penanda diklik; kembalikan { fokus(i) } untuk menyorot dari tabel.
  function petaTitik(el, d, onPilih) {
    var m = peta(el, { pusat: KEC[d.id], zoom: 14 }), marks = [], pts = [KEC[d.id]];
    L.circle(KEC[d.id], { radius: 1200, color: '#7ec4e8', weight: 1.5, fillColor: '#7ec4e8', fillOpacity: .12, dashArray: '4 4' }).addTo(m);

    d.titik.forEach(function (t, i) {
      var w = HEX[t.risiko], p = cadangan(d, i), manual = TITIK_MANUAL[d.nama + '|' + t.nama];
      if (manual) p = manual;
      var mk = L.marker(p, { icon: pin(w, i + 1, !manual), title: t.nama, draggable: EDIT }).addTo(m);
      if (EDIT) mk.on('dragend', function () {
        var c = mk.getLatLng(), baris = "'" + d.nama + '|' + t.nama + "': [" + c.lat.toFixed(5) + ', ' + c.lng.toFixed(5) + '],';
        mk.bindPopup('<b>' + esc(t.nama) + '</b><br><code style="font-size:11px">' + esc(baris) + '</code>').openPopup(); console.log(baris);
      });
      var info = function (catatan) { return '<b>' + (i + 1) + '. ' + esc(t.nama) + '</b><br>Risiko ' + esc(t.risiko) + ' · TMA ' + t.tma + ' cm<br><small>' + catatan + '</small>'; };
      mk.bindPopup(info(manual ? 'Koreksi manual.' : 'Posisi perkiraan di sekitar Kec. ' + esc(d.nama) + '.'));
      mk.on('click', function () { if (onPilih) onPilih(i); });
      marks.push(mk); pts.push(p);

      if (manual) return; // koreksi manual: tidak perlu geokode
      geokode(t.nama, d.nama).then(function (g) {
        if (!g) return;
        mk.setLatLng([g.lat, g.lon]).setIcon(pin(w, i + 1, false));
        mk.bindPopup(info('Lokasi dari OpenStreetMap.'));
        pts[i + 1] = [g.lat, g.lon];
        m.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
      });
    });
    m.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });

    return { map: m, fokus: function (i) { var mk = marks[i]; if (!mk) return; m.panTo(mk.getLatLng()); mk.openPopup(); } };
  }

  // ===== Daftar "Titik Pantauan" di halaman utama: 4 titik TMA tertinggi dari data daerah =====
  function daftarTitik(el, D) {
    var semua = [];
    D.forEach(function (k) { k.titik.forEach(function (t) { semua.push({ k: k, t: t }); }); });
    semua.sort(function (a, b) { return b.t.tma - a.t.tma; });
    var COL = { Tinggi: 'red', Sedang: 'amber', Rendah: 'green' };
    el.innerHTML = '<h4>Kelurahan Dipantau</h4>' + semua.slice(0, 4).map(function (x) {
      return '<div class="item"><div><b>' + esc(x.t.nama) + '</b><small class="mono">' + esc(x.k.nama) + ' · TMA ' + x.t.tma + ' cm</small></div>' +
        '<span class="badge ' + COL[x.t.risiko] + '"><i></i>' + x.t.risiko.toUpperCase() + '</span></div>';
    }).join('');
  }

  window.ARUSIA_OSM = { tersedia: tersedia, petaKecamatan: petaKecamatan, petaTitik: petaTitik, daftarTitik: daftarTitik, KEC: KEC };

  // inisialisasi otomatis di halaman utama
  document.addEventListener('DOMContentLoaded', function () {
    var D = window.ARUSIA_DAERAH || [];
    var el = document.getElementById('petaPotensi');
    if (el && D.length) {
      if (tersedia()) petaKecamatan(el, D);
      else el.innerHTML = '<p class="note" style="padding:16px">Peta OpenStreetMap belum dapat dimuat.</p>';
    }
    var list = document.getElementById('listTitik');
    if (list && D.length) daftarTitik(list, D);
  });
})();
