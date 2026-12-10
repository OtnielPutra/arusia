(function () {
  var D = window.ARUSIA_DAERAH, root = document.getElementById('root');
  var id = new URLSearchParams(location.search).get('id');
  var d = D.filter(function (x) { return x.id === id; })[0];
  var COL = { Tinggi: 'red', Sedang: 'amber', Rendah: 'green', Tersumbat: 'red', Sedimen: 'amber', Lancar: 'green' };
  var HEX = { red: '#ef4444', amber: '#f59e0b', green: '#22c55e' };
  var badge = function (t) { return '<span class="badge ' + COL[t] + '"><i></i>' + t.toUpperCase() + '</span>'; };
  var top = ''; // header ada di daerah.html (full-width, responsif)

  if (!d) {
    root.innerHTML = top + '<div class="card"><h2>Daerah tidak ditemukan</h2><p class="muted">Kembali ke beranda dan cari daerah lewat kolom pencarian.</p></div>';
    return;
  }
  document.title = d.nama + ' · ARUSIA';

  var MSG = {
    Tinggi: 'Ada titik dengan muka air tinggi. Hindari jalan tergenang dan pantau peringatan dini.',
    Sedang: 'Sebagian titik mulai tergenang. Tetap waspada saat hujan deras.',
    Rendah: 'Kondisi relatif aman. Terus pantau perkembangan cuaca.'
  };
  var count = function (f, v) { return d.titik.filter(function (t) { return t[f] === v; }).length; };
  var avg = Math.round(d.titik.reduce(function (s, t) { return s + t.tma; }, 0) / d.titik.length);

  // ---- Minimap: peta OpenStreetMap (Leaflet), dibuat setelah halaman dirender ----
  var GEO = window.ARUSIA_GEO;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // posisi penanda = titik tengah kelurahan (dari daerah-geo.js)
  d.titik.forEach(function (t) { var g = GEO && GEO.kel[t.kel]; if (g) { t.lat = g.c[0]; t.lng = g.c[1]; } });
  var mapHTML = '<div id="map" class="osm" role="region" aria-label="Peta lokasi ' + esc(d.nama) + '"></div>';

  // ---- Tabel ----
  var banjir = d.titik.map(function (t, i) {
    return '<tr data-i="' + i + '"><td class="mono">' + (i + 1) + '</td><td>' + t.nama + '</td><td>' + badge(t.risiko) + '</td><td class="mono">' + t.tma + ' cm</td></tr>';
  }).join('');
  var dren = d.titik.map(function (t, i) {
    var c = COL[t.drainase];
    return '<tr data-i="' + i + '"><td class="mono">' + (i + 1) + '</td><td>' + t.nama + '</td><td>' + badge(t.drainase) + '</td>' +
      '<td><div class="meter"><span style="width:' + Math.min(100, t.tma / 2) + '%;background:' + HEX[c] + '"></span></div></td></tr>';
  }).join('');
  var tile = function (n, l, c) { return '<div class="tile"><b class="mono" style="color:' + c + '">' + n + '</b><span>' + l + '</span></div>'; };

  root.innerHTML = top +
    '<header class="dhead"><div><h1>' + d.nama + '</h1><p class="muted">' + d.info + '</p></div>' +
    '<div class="dmeta">' + badge(d.lv) + '<span class="mono">' + d.n + ' titik pantauan</span></div></header>' +
    '<div class="dgrid"><section class="card"><h2>Minimap Lokasi</h2>' + mapHTML +
    '<p class="note">Peta OpenStreetMap. Warna area = tingkat risiko kelurahan; garis biru = batas kelurahan; garis putus-putus tebal = batas kecamatan. Penanda berada di titik tengah kelurahan; angka sesuai nomor di tabel.</p></section>' +
    '<section class="card"><h2>Informasi Banjir</h2><p class="msg ' + COL[d.lv] + '">' + MSG[d.lv] + '</p>' +
    '<div class="tiles">' + tile(d.tmaMax + ' cm', 'TMA tertinggi', HEX[COL[d.lv]]) + tile(avg + ' cm', 'TMA rata-rata', '#fff') + tile(count('risiko', 'Tinggi'), 'Titik risiko tinggi', '#fca5a5') + '</div>' +
    '<div class="tbl"><table><thead><tr><th>NO</th><th>TITIK</th><th>RISIKO</th><th>TMA</th></tr></thead><tbody>' + banjir + '</tbody></table></div></section></div>' +
    '<section class="card"><h2>Informasi Drainase</h2><div class="tiles">' + tile(count('drainase', 'Lancar'), 'Lancar', '#86efac') + tile(count('drainase', 'Sedimen'), 'Perlu cek (sedimen)', '#fcd34d') + tile(count('drainase', 'Tersumbat'), 'Tersumbat', '#fca5a5') + '</div>' +
    '<div class="tbl"><table><thead><tr><th>NO</th><th>TITIK</th><th>STATUS</th><th>KEDALAMAN (0–200 cm)</th></tr></thead><tbody>' + dren + '</tbody></table></div></section>' +
    '<p class="note">Data contoh (dummy) untuk pengembangan; belum terhubung ke sensor atau database.</p>';

  // ---- Inisialisasi peta ----
  var map, markers = [];
  function select(i, fly) {
    root.querySelectorAll('tr[data-i]').forEach(function (tr) { tr.classList.toggle('sel', tr.getAttribute('data-i') === String(i)); });
    markers.forEach(function (m, j) { var el = m.getElement(); if (el && el.firstChild) el.firstChild.classList.toggle('sel', j === i); });
    if (fly && map) {
      if (window.innerWidth < 900) document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
      map.flyTo(markers[i].getLatLng(), Math.max(map.getZoom(), 15), { duration: 0.7 });
      markers[i].openPopup();
    }
  }

  function initMap() {
    var el = document.getElementById('map');
    if (!window.L || !GEO) { el.innerHTML = '<p class="note" style="padding:16px">Peta tidak dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.</p>'; return; }
    map = L.map(el, { preferCanvas: true, scrollWheelZoom: false });
    map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    }).addTo(map);

    // risiko tertinggi per kelurahan
    var rank = { Tinggi: 3, Sedang: 2, Rendah: 1 }, worst = {};
    d.titik.forEach(function (t) { if (!worst[t.kel] || rank[t.risiko] > rank[worst[t.kel]]) worst[t.kel] = t.risiko; });

    // kelurahan: isi warna = risiko; garis pembatas antar kelurahan digambar terpisah di atas isi
    var fills = [], lines = [];
    Object.keys(GEO.kel).forEach(function (n) {
      var g = GEO.kel[n]; if (g.kec !== d.id && !worst[n]) return;
      var r = worst[n], c = r ? HEX[COL[r]] : '#ffffff', feat = { type: 'Feature', geometry: g.g };
      var fill = L.geoJSON(feat, { style: { stroke: false, fillColor: c, fillOpacity: r ? 0.3 : 0.05 } })
        .bindTooltip('Kel. ' + n + (r ? ' · risiko ' + r.toLowerCase() : ''), { sticky: true });
      fill.on('mouseover', function () { fill.setStyle({ fillOpacity: 0.55 }); });
      fill.on('mouseout', function () { fill.setStyle({ fillOpacity: r ? 0.3 : 0.05 }); });
      fills.push(fill);
      lines.push(feat);
    });
    fills.forEach(function (f) { f.addTo(map); });
    // garis batas kelurahan: selubung putih + garis biru tua supaya terlihat jelas di atas peta maupun warna isi
    var casing = L.geoJSON(lines, { interactive: false, style: { color: '#ffffff', weight: 4, opacity: 0.85, fill: false, lineJoin: 'round' } }).addTo(map);
    L.geoJSON(lines, { interactive: false, style: { color: '#2563eb', weight: 1.6, opacity: 1, fill: false, lineJoin: 'round' } }).addTo(map);

    // batas kecamatan
    var kec = L.geoJSON({ type: 'Feature', geometry: GEO.kec[d.id] }, { interactive: false, style: { color: '#0b2545', weight: 4, fill: false, opacity: 0.95, dashArray: '10 7' } }).addTo(map);

    // penanda titik pantau
    markers = d.titik.map(function (t, i) {
      var icon = L.divIcon({ className: 'pinwrap', html: '<div class="pin ' + COL[t.risiko] + '">' + (i + 1) + '</div>', iconSize: [28, 28], iconAnchor: [14, 14], popupAnchor: [0, -14] });
      var m = L.marker([t.lat, t.lng], { icon: icon, title: (i + 1) + '. ' + t.nama, riseOnHover: true }).addTo(map);
      m.bindPopup('<b>' + (i + 1) + '. ' + esc(t.nama) + '</b><br>Kel. ' + esc(t.kel) + ' · ' + esc(d.nama) +
        '<br>Risiko ' + t.risiko.toLowerCase() + ' · TMA ' + t.tma + ' cm');
      m.on('click', function () { select(i, false); });
      return m;
    });

    // tampilan awal: seluruh kecamatan (+ titik yang letaknya sangat dekat di luar batas)
    function fit() {
      map.invalidateSize();
      var b = kec.getBounds(), wide = L.latLngBounds([b.getSouth() - 0.03, b.getWest() - 0.03], [b.getNorth() + 0.03, b.getEast() + 0.03]);
      markers.forEach(function (m) { if (wide.contains(m.getLatLng())) b.extend(m.getLatLng()); });
      map.fitBounds(b, { padding: [14, 14] });
    }
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(function () { map.invalidateSize(); }).observe(el);
  }
  initMap();

  // Klik baris tabel -> sorot & terbangkan peta ke penanda
  root.addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-i]'); if (!tr) return;
    select(Number(tr.getAttribute('data-i')), true);
  });
})();


// Header daerah: menyusut & bayangan menguat saat halaman di-scroll
(function () {
  var bar = document.getElementById('dtop');
  if (!bar) return;
  function f() { bar.classList.toggle('scrolled', window.scrollY > 16); }
  window.addEventListener('scroll', f, { passive: true }); f();
})();
