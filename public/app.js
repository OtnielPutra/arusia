(function () {
  const ROLE = document.body.dataset.role;
  // Sesi dicari berurutan: sessionStorage -> window.name -> parameter ?masuk= (cadangan jika browser memblokir penyimpanan)
  let session = null;
  try { session = JSON.parse(sessionStorage.getItem('arusia_session')); } catch (e) {}
  if (!session) { try { if (/^arusia:/.test(window.name)) session = JSON.parse(window.name.slice(7)); } catch (e) {} }
  if (!session && new URLSearchParams(location.search).get('masuk') === ROLE) session = { role: ROLE };
  if (!session || session.role !== ROLE) {
    // Belum ada sesi di browser: tanya server apakah sudah login, baru putuskan.
    fetch('/api/me', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (!me) { location.replace('/login.html'); return; }
        if (me.role !== ROLE) { location.replace('/' + me.role + '.html'); return; }
        const j = JSON.stringify(me);
        try { sessionStorage.setItem('arusia_session', j); } catch (e) {}
        try { window.name = 'arusia:' + j; } catch (e) {}
        location.reload();
      })
      .catch(() => location.replace('/login.html'));
    return;
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cm = (v) => v + ' cm';
  const today = () => new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

  // ===== Badge warna otomatis berdasarkan kata =====
  const RED = ['TERSUMBAT', 'TINGGI', 'SIAGA 1', 'SIAGA 2', 'NONAKTIF'];
  const AMB = ['SEDIMEN', 'SEDANG', 'WASPADA', 'PROSES'];
  const GRN = ['LANCAR', 'RENDAH', 'AMAN', 'AKTIF', 'SELESAI'];
  const badge = (t) => {
    const u = String(t).toUpperCase();
    const c = RED.includes(u) ? 'red' : AMB.includes(u) ? 'amber' : GRN.includes(u) ? 'green' : 'blue';
    return '<span class="badge ' + c + '"><i></i>' + esc(u) + '</span>';
  };

  // ===== Penyimpanan lokal (pengganti database sementara) =====
  const store = {
    get(k, seed) {
      try { const v = localStorage.getItem('arusia_' + k); if (v) return JSON.parse(v); } catch (e) {}
      return seed.map((x, i) => Object.assign({ id: i + 1 }, x));
    },
    set(k, v) { try { localStorage.setItem('arusia_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  // ===== Akun: tersambung ke database lewat Laravel =====
  function api(method, url, body) {
    return fetch('/csrf-token', { credentials: 'same-origin' }).then((r) => r.json()).then((t) =>
      fetch(url, {
        method, credentials: 'same-origin',
        headers: Object.assign({ 'Accept': 'application/json', 'X-CSRF-TOKEN': t.token }, body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
      })
    ).then((r) => r.json().catch(() => ({})).then((d) => {
      if (r.status === 401 || r.status === 419) { location.replace('/login.html'); }
      const msg = d.message || (d.errors && Object.values(d.errors)[0][0]) || 'Terjadi kesalahan. Coba lagi.';
      return { ok: r.ok, d, msg };
    }));
  }
  let lokasiData = [];
  let titikData = [];
  let tugasSaya = null, pesanTugas = 'Memuat tugas…';
  function muat(key) {
    return api('GET', CRUD[key].remote).then((r) => { if (r.ok) { data[key] = r.d; render(); if (key === 'hasil') muatPetugas(); } });
  }
  function muatLokasi() {
    return api('GET', '/api/lokasi')
      .then((r) => { if (r.ok && Array.isArray(r.d)) { lokasiData = r.d; return true; } return false; })
      .catch(() => false);
  }

  const TITIK = ['Kanal Zona A', 'Gorong-gorong Pasar', 'Underpass Pasar Lama', 'Saluran Jl. Mawar', 'Saluran Jl. Melati'];
  const KOND = ['Lancar', 'Sedimen', 'Tersumbat'];
  const LEVEL = ['Siaga 1', 'Siaga 2', 'Waspada', 'Aman'];

  // Pilihan petugas diambil dari tabel `pengguna`: hanya role Petugas Lapangan yang berstatus Aktif.
  const daftarPetugas = () => (data.akun || [])
    .filter((a) => String(a.role).toLowerCase() === 'petugas lapangan' && String(a.status).toLowerCase() === 'aktif')
    .map((a, i, all) => ({ id: a.id, kecamatan: a.email,
      label: all.some((x) => x !== a && x.nama === a.nama) ? a.nama + ' (' + a.email + ')' : a.nama }));

  // ===== Konfigurasi tabel CRUD: kolom [judul, field, tipe(b=badge,m=mono), format] =====
  const CRUD = {
    hasil: {
      title: 'Riwayat Pemeriksaan', w: [150,240,160,110,90,250], add: '+ Tambah Hasil Pemeriksaan', photo: true, remote: '/api/hasil',
      kirim: (v, item) => {
        const t = titikData.find((x) => x.label === v.titik);
        return Object.assign({}, v, { id_drainase: t ? t.id : item && item.id_drainase });
      },
      addT: 'Tambah Hasil Pemeriksaan', addS: 'Catat kondisi saluran sesuai temuan di lapangan.',
      editT: 'Ubah Hasil Pemeriksaan', editS: 'Perbarui data pemeriksaan yang sudah tersimpan.',
      cols: [['TANGGAL', 'tanggal', 'm'], ['TITIK', 'titik'], ['KONDISI', 'kondisi', 'b'], ['TMA', 'tma', 'm', cm], ['FOTO', 'foto', 'm']],
      fields: [['titik', 'Titik drainase', 'combo', ''], ['kondisi', 'Kondisi saluran', 'select', KOND],
        ['tma', 'Tinggi muka air (cm)', 'number', 'Contoh: 120'], ['sedimen', 'Tebal sedimen (cm)', 'number', 'Contoh: 15'],
        ['catatan', 'Catatan', 'textarea', 'Tulis catatan kondisi saluran…']],
      seed: []
    },
    peringatan: {
      title: 'Daftar Peringatan Dini', w: [250,110,210,110,160,110,150], add: '+ Tambah Peringatan', remote: '/api/peringatan',
      addT: 'Tambah Peringatan Dini', addS: 'Peringatan akan tampil ke masyarakat setelah disimpan.',
      editT: 'Ubah Peringatan Dini', editS: 'Perbarui isi atau status peringatan ini.',
      cols: [['JUDUL', 'judul'], ['LEVEL', 'level', 'b'], ['AREA TERDAMPAK', 'area'], ['TINGGI AIR', 'tinggi', 'm', (v) => v + ' m'], ['TERBIT', 'terbit', 'm'], ['STATUS', 'status', 'b']],
      fields: [['level', 'Level', 'select', ['Siaga 1', 'Siaga 2', 'Waspada', 'Aman']], ['judul', 'Judul peringatan', 'text', 'Contoh: Waspada genangan Teluk Dalam'],
        ['lokasi', 'Lokasi terdampak', 'combo', ''], ['isi', 'Isi peringatan', 'textarea', 'Jelaskan kondisi dan imbauan untuk masyarakat…'],
        ['tinggi', 'Tinggi air (meter)', 'number', '1.50'], ['waktu', 'Waktu terbit', 'datetime-local', ''], ['status', 'Status', 'select', ['Aktif', 'Selesai']]],
      preset: () => { const n = new Date(); n.setMinutes(n.getMinutes() - n.getTimezoneOffset()); return { waktu: n.toISOString().slice(0, 16), status: 'Aktif' }; },
      seed: []
    },
    data: {
      title: 'Data Titik & Zona', w: [280,170,230,140,160], add: '+ Tambah Data',
      addT: 'Tambah / Ubah Data Aplikasi', addS: 'Data master titik, zona, atau parameter.',
      cols: [['NAMA', 'nama'], ['JENIS', 'jenis'], ['KOORDINAT', 'koordinat', 'm'], ['AMBANG SIAGA', 'ambang', 'm', cm]],
      fields: [['nama', 'Nama titik / zona', 'text', ''], ['jenis', 'Jenis', 'select', ['Kanal', 'Underpass', 'Gorong-gorong', 'Saluran tersier']],
        ['koordinat', 'Koordinat', 'text', '-1.2345, 116.7890'], ['ambang', 'Ambang siaga (cm)', 'number', '150']],
      seed: [
        { nama: 'Kanal Zona A', jenis: 'Kanal', koordinat: '-1.2345, 116.7890', ambang: 150 },
        { nama: 'Underpass Pasar Lama', jenis: 'Underpass', koordinat: '-1.2410, 116.7952', ambang: 80 },
        { nama: 'Gorong-gorong Pasar', jenis: 'Gorong-gorong', koordinat: '-1.2388, 116.7931', ambang: 100 },
        { nama: 'Saluran Jl. Mawar', jenis: 'Saluran tersier', koordinat: '-1.2301, 116.7844', ambang: 60 }]
    },
    akun: {
      title: 'Akun Pengguna', w: [220,280,170,130,160], add: '+ Tambah Akun', remote: '/api/akun',
      addT: 'Tambah Akun', addS: 'Akun untuk masuk ke ARUSIA. Dashboard dibuka otomatis sesuai role.',
      editT: 'Ubah Akun', editS: 'Kosongkan kata sandi jika tidak ingin menggantinya.',
      cols: [['NAMA', 'nama'], ['EMAIL', 'email'], ['ROLE', 'role'], ['STATUS', 'status', 'b']],
      fields: [['nama', 'Nama lengkap', 'text', ''], ['email', 'Email', 'email', ''], ['role', 'Role', 'select', ['Petugas Lapangan', 'Admin']],
        ['status', 'Status', 'select', ['Aktif', 'Nonaktif']], ['sandi', 'Kata sandi (min. 8 karakter)', 'password', '••••••••']],
      seed: []
    },
    tugas: {
      title: 'Penugasan Inspeksi', w: [250,140,190,120,120,130], add: '+ Tambah Tugas', remote: '/api/tugas',
      kirim: (v, item) => {
        const p = daftarPetugas().find((x) => x.label === v.petugas);
        const t = titikData.find((x) => x.label === v.titik);
        return Object.assign({}, v, { id_pengguna: p ? p.id : item && item.id_pengguna, id_drainase: t ? t.id : item && item.id_drainase });
      },
      addT: 'Tambah / Ubah Tugas Petugas', addS: 'Tetapkan inspeksi drainase ke petugas.',
      cols: [['TUGAS', 'tugas'], ['PETUGAS', 'petugas'], ['TITIK', 'titik'], ['TENGGAT', 'tenggat', 'd'], ['STATUS', 'status', 'b']],
      fields: [['tugas', 'Tugas', 'text', ''], ['petugas', 'Petugas', 'combo', ''],
        ['titik', 'Titik drainase', 'combo', ''], ['tenggat', 'Tenggat', 'date', ''], ['status', 'Status', 'select', ['Baru', 'Proses', 'Selesai']]],
      seed: []
    }
  };

  // ===== Dashboard (hanya baca) =====
  const DASH = {
    petugas: {
      metrics: [[5, 'Tugas hari ini'], [18, 'Saluran lancar'], [4, 'Perlu cek (sedimen)'], [2, 'Tersumbat']],
      title: 'Kondisi Drainase', action: 'Periksa', w: [250,170,120,250,200],
      cols: [['TITIK', 'titik'], ['STATUS', 'status', 'b'], ['TMA', 'tma', 'm', cm], ['TUGAS', 'tugas']],
      rows: [
        { titik: 'Kanal Zona A', status: 'Tersumbat', tma: 187, tugas: 'Inspeksi 15.00 · Prioritas' },
        { titik: 'Gorong-gorong Pasar', status: 'Sedimen', tma: 96, tugas: 'Pengerukan besok' },
        { titik: 'Underpass Pasar Lama', status: 'Sedimen', tma: 64, tugas: 'Inspeksi 16.30' },
        { titik: 'Saluran Jl. Mawar', status: 'Lancar', tma: 42, tugas: 'Selesai 09.10' },
        { titik: 'Saluran Jl. Melati', status: 'Lancar', tma: 38, tugas: 'Terjadwal besok' }]
    },
    admin: {
      metrics: [[3, 'Zona siaga'], [24, 'Titik dipantau'], [2, 'Peringatan aktif'], [8, 'Petugas aktif']],
      title: 'Kondisi Banjir Terkini', w: [250,150,120,150,130,150],
      cols: [['ZONA', 'zona'], ['LEVEL', 'level', 'b'], ['TMA', 'tma', 'm', cm], ['CURAH HUJAN', 'hujan', 'm'], ['UPDATE', 'update', 'm'], ['CATATAN', 'catatan']],
      rows: [
        { zona: 'Kanal Zona A', level: 'Siaga 2', tma: 187, hujan: '42 mm/24j', update: '14.30', catatan: 'Naik 12 cm/jam' },
        { zona: 'Underpass Pasar Lama', level: 'Waspada', tma: 64, hujan: '38 mm/24j', update: '14.20', catatan: 'Stabil' },
        { zona: 'Perumahan Hilir', level: 'Waspada', tma: 58, hujan: '35 mm/24j', update: '14.10', catatan: 'Naik pelan' },
        { zona: 'Jalan Poros Utara', level: 'Aman', tma: 21, hujan: '18 mm/24j', update: '14.00', catatan: 'Normal' },
        { zona: 'Kawasan Pasar Lama', level: 'Aman', tma: 25, hujan: '20 mm/24j', update: '14.00', catatan: 'Normal' }]
    }
  };

  const PAGES = {
    petugas: [
      { id: 'dashboard', nav: 'Dashboard', title: 'Dashboard Petugas', sub: 'Selamat bertugas. Berikut kondisi saluran dan jadwal inspeksimu hari ini.', dash: 'petugas' },
      { id: 'hasil', nav: 'Hasil Pemeriksaan', title: 'Hasil Pemeriksaan', sub: 'Riwayat pemeriksaan lapangan. Ubah data atau tambahkan dokumentasi.', crud: 'hasil' }],
    admin: [
      { id: 'banjir', nav: 'Informasi Banjir', title: 'Dashboard Admin', sub: 'Ringkasan kondisi dan informasi banjir terkini.', dash: 'admin' },
      { id: 'peringatan', nav: 'Peringatan Dini', title: 'Peringatan Dini', sub: 'Kelola peringatan dini yang tampil ke masyarakat.', crud: 'peringatan' },
      { id: 'data', nav: 'Data Aplikasi', title: 'Data Aplikasi', sub: 'Kelola data master titik, zona, dan parameter.', crud: 'data' },
      { id: 'akun', nav: 'Akun Pengguna', title: 'Akun Pengguna', sub: 'Kelola akun yang bisa masuk ke ARUSIA.', crud: 'akun' },
      { id: 'tugas', nav: 'Tugas Petugas', title: 'Tugas Petugas', sub: 'Atur penugasan inspeksi drainase.', crud: 'tugas' }]
  }[ROLE];

  const data = {};
  Object.keys(CRUD).forEach((k) => { data[k] = CRUD[k].remote ? [] : store.get(k, CRUD[k].seed); });
  let current = PAGES[0], lastPage = null;

  // ===== Render =====
  function table(cols, rows, actions, w) {
    if (!rows.length) return '<p class="empty">Belum ada data.</p>';
    const head = cols.map((c) => '<th>' + c[0] + '</th>').join('') + (actions ? '<th>AKSI</th>' : '') + '<th></th>';
    const cg = '<colgroup>' + w.map((x) => '<col style="width:' + (x + 12) + 'px">').join('') + '<col></colgroup>';
    const body = rows.map((r) => '<tr>' + cols.map((c) => {
      let v = r[c[1]] == null ? '' : r[c[1]];
      if (c[3] && v !== '') v = c[3](v);
      return '<td class="' + (c[2] === 'm' || (c[2] === 'd' && /^\d/.test(String(v))) ? 'mono' : '') + '">' + (c[2] === 'b' ? badge(v) : esc(v)) + '</td>';
    }).join('') + (actions ? '<td>' + actions(r) + '</td>' : '') + '<td></td></tr>').join('');
    return '<div class="tbl"><table>' + cg + '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function render() {
    const id = location.hash.slice(1);
    current = PAGES.find((p) => p.id === id) || PAGES[0];
    const name = session.nama || (ROLE === 'admin' ? 'Admin Utama' : 'Petugas');
    $side.innerHTML = '<div class="logo">ARUSIA</div><div class="role">' + (ROLE === 'admin' ? 'ADMIN' : 'PETUGAS DRAINASE') + '</div>' +
      '<button class="burger" data-a="menu" aria-label="Buka menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
      '<div class="snav">' + PAGES.map((p) => '<a href="#' + p.id + '" class="' + (p === current ? 'on' : '') + '">' + p.nav + '</a>').join('') +
      '<div class="sp"></div><button class="out" data-a="logout">⏻  Keluar</button></div>';

    let body = '';
    if (current.dash) {
      const d = DASH[current.dash];
      let milik = '';
      if (current.dash === 'petugas') {
        const jumlah = (re) => titikData.filter((x) => re.test(x.kondisi)).length;
        d.metrics = [d.metrics[0], [jumlah(/lancar|baik/i), 'Saluran lancar'], [jumlah(/sedimen/i), 'Perlu cek (sedimen)'], [jumlah(/sumbat/i), 'Tersumbat']];
        d.rows = titikData.map((x) => {
          const t = (tugasSaya || []).find((y) => y.id_drainase === x.id && y.status !== 'Selesai');
          return { titik: x.label, status: x.kondisi, tma: x.tma, tugas: t ? t.tugas + ' · ' + t.tenggat : '-' };
        });
        d.metrics[0] = [tugasSaya ? tugasSaya.filter((t) => t.status !== 'Selesai').length : '–', 'Tugas belum selesai'];
        milik = '<div class="card"><div class="ttl"><h2>Tugas Saya</h2></div>' + (tugasSaya
          ? table(CRUD.tugas.cols.filter((x) => x[1] !== 'petugas'), tugasSaya, null, [250,190,120,120])
          : '<p class="empty">' + pesanTugas + '</p>') + '</div>';
      }
      const act = d.action ? (r) => '<button class="lnk" data-a="periksa" data-t="' + esc(r.titik) + '">' + d.action + '</button>' : null;
      body = '<div class="metrics">' + d.metrics.map((m) => '<div class="card"><b>' + m[0] + '</b><span>' + m[1] + '</span></div>').join('') + '</div>' + milik +
        '<div class="card"><div class="ttl"><h2>' + d.title + '</h2></div>' + table(d.cols, d.rows, act, d.w) + '</div>';
    } else {
      const c = CRUD[current.crud];
      const act = (r) => '<button class="lnk" data-a="edit" data-id="' + r.id + '">Ubah</button>' +
        (c.photo ? '<button class="lnk" data-a="photo" data-id="' + r.id + '">+ Foto</button>' : '<button class="lnk d" data-a="del" data-id="' + r.id + '">Hapus</button>');
      body = '<div class="card"><div class="ttl"><h2>' + (c.photo ? 'Riwayat Pemeriksaan' : c.title) + '</h2><button class="btn solid" data-a="add">' + c.add + '</button></div>' +
        table(c.cols, data[current.crud], act, c.w) + '</div>';
    }
    $main.innerHTML = '<div class="head"><div><h1>' + current.title + '</h1><p>' + current.sub + '</p></div>' +
      '<div class="me"><b></b>' + '<span>' + esc(name) + '</span><small>▾</small></div></div>' + body;
    const anim = current.id !== lastPage; lastPage = current.id;
    $main.className = 'main' + (anim ? ' anim' : '');
  }

  function muatTugasSaya() {
    return api('GET', '/api/tugas-saya')
      .then((r) => { if (r.ok) tugasSaya = r.d; else pesanTugas = r.msg; })
      .catch(() => { pesanTugas = 'Tugas gagal dimuat.'; })
      .then(render);
  }

  function muatPetugas() {
    muatTugasSaya();
    return api('GET', '/api/hasil/titik').then((r) => { if (r.ok) { titikData = r.d; render(); } }).catch(() => {});
  }

  // ===== Modal =====
  function modal(html) {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="panel">' + html + '</div>';
    m.addEventListener('mousedown', (e) => { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
    return m;
  }

  function confirmBox(title, msg, ok, cls, fn) {
    const m = modal('<h3>' + title + '</h3><p class="sub">' + msg + '</p><div class="foot"><button class="btn" data-a="x">Batal</button><button class="btn ' + cls + '" data-ok>' + ok + '</button></div>');
    m.querySelector('[data-ok]').onclick = () => { m.remove(); fn(); };
  }

  // ===== Dropdown dengan kolom cari (lokasi terdampak & petugas) =====
  const COMBO = {
    lokasi: { id: 'cbLokasi', label: 'Lokasi terdampak', ph: 'Cari atau pilih kelurahan…', pilih: 'Pilih salah satu kelurahan dari daftar.',
      kosong: 'Daftar kelurahan belum tersedia.', takAda: 'Kelurahan tidak ditemukan. Periksa ejaan atau coba kata lain.', lama: 'Lokasi lama',
      list: () => lokasiData, muat: () => muatLokasi() },
    petugas: { id: 'cbPetugas', label: 'Petugas', ph: 'Cari atau pilih petugas…', pilih: 'Pilih salah satu petugas dari daftar.',
      kosong: 'Belum ada akun Petugas Lapangan yang aktif.', takAda: 'Petugas tidak ditemukan.', lama: 'Data lama',
      list: () => daftarPetugas() },
    titik: { id: 'cbTitik', label: 'Titik drainase', ph: 'Cari atau pilih saluran…', pilih: 'Pilih salah satu saluran dari daftar.',
      kosong: 'Belum ada data drainase.', takAda: 'Saluran tidak ditemukan.', lama: 'Data lama',
      list: () => titikData }
  };
  function comboHtml(name) {
    const k = COMBO[name];
    return '<div class="fld"><label for="' + k.id + '">' + k.label + '</label>' +
      '<div class="cb"><input id="' + k.id + '" class="cb-in" type="text" required autocomplete="off" role="combobox" aria-expanded="false" aria-controls="' + k.id + 'List" aria-autocomplete="list" placeholder="' + k.ph + '">' +
      '<span class="cb-arrow" aria-hidden="true">▾</span><input type="hidden" name="' + name + '"><ul class="cb-list" id="' + k.id + 'List" role="listbox" hidden></ul></div>' +
      '<p class="lkhint" role="alert"></p></div>';
  }

  function wireCombo(m, d, name) {
    const k = COMBO[name], cur = d[name];
    m = m.querySelector('#' + k.id).closest('.fld');
    const $i = m.querySelector('.cb-in'), $v = m.querySelector('input[type=hidden]'), $ul = m.querySelector('.cb-list'),
      $h = m.querySelector('.lkhint'), $cb = m.querySelector('.cb');
    const norm = (x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const PESAN_PILIH = k.pilih;
    let items = [], shown = [], act = -1;

    function setItems() {
      items = k.list().slice();
      // Nilai lama di luar daftar tetap bisa diubah tanpa hilang.
      if (cur && !items.some((x) => x.label === cur)) items.unshift({ label: cur, kecamatan: k.lama });
    }
    function validasi() {
      $i.setCustomValidity($v.value ? '' : (items.length ? PESAN_PILIH : k.kosong));
    }
    function buka() { $ul.hidden = false; $i.setAttribute('aria-expanded', 'true'); }
    function tutup() { $ul.hidden = true; $i.setAttribute('aria-expanded', 'false'); act = -1; }
    function gambar() {
      // Setelah memilih, tampilkan semua pilihan lagi (bukan hanya yang terpilih).
      const q = $v.value && norm($i.value) === norm($v.value) ? '' : norm($i.value);
      shown = items.filter((x) => !q || norm(x.label).includes(q) || norm(x.kecamatan).includes(q));
      $ul.innerHTML = shown.length
        ? shown.map((x, i) => '<li role="option" id="cbo' + i + '" data-i="' + i + '"' + (x.label === $v.value ? ' aria-selected="true"' : '') + (i === act ? ' class="on"' : '') + '><span>' + esc(x.label) + '</span><small>' + esc(x.kecamatan) + '</small></li>').join('')
        : '<li class="cb-empty">' + (items.length ? k.takAda : k.kosong) + '</li>';
      const on = $ul.querySelector('li.on');
      if (on) { $i.setAttribute('aria-activedescendant', on.id); on.scrollIntoView({ block: 'nearest' }); } else $i.removeAttribute('aria-activedescendant');
    }
    function pilih(x) {
      $v.value = x.label; $i.value = x.label; $h.textContent = '';
      tutup(); validasi();
    }
    function awal() {
      if (cur) { $v.value = cur; $i.value = cur; }
      validasi();
    }
    function muatDaftar() {
      $i.disabled = true; $i.placeholder = 'Memuat daftar kelurahan…'; $h.textContent = '';
      k.muat().then((ok) => {
        if (!document.body.contains($i)) return;
        $i.disabled = false; $i.placeholder = k.ph;
        setItems(); awal();
        if (!ok) $h.innerHTML = 'Daftar kelurahan gagal dimuat. <button type="button" class="lnk" data-retry>Coba lagi</button>';
      });
    }

    $i.addEventListener('input', () => {
      $v.value = ''; $h.textContent = '';
      const tepat = items.find((x) => norm(x.label) === norm($i.value));
      if (tepat) { pilih(tepat); return; }
      act = -1; gambar(); buka(); validasi();
    });
    $i.addEventListener('focus', () => { $i.select(); gambar(); buka(); });
    $i.addEventListener('click', () => { if ($ul.hidden) { gambar(); buka(); } });
    $i.addEventListener('blur', () => {
      tutup();
      if (!$v.value && $i.value.trim()) $h.textContent = PESAN_PILIH;
    });
    $i.addEventListener('keydown', (e) => {
      const terbuka = !$ul.hidden;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!terbuka) { gambar(); buka(); return; }
        if (!shown.length) return;
        act = e.key === 'ArrowDown' ? (act + 1) % shown.length : (act <= 0 ? shown.length - 1 : act - 1);
        gambar();
      } else if (e.key === 'Enter' && terbuka) {
        e.preventDefault();
        if (act < 0 && shown.length === 1) act = 0;
        if (act >= 0 && shown[act]) pilih(shown[act]);
      } else if (e.key === 'Escape' && terbuka) {
        e.preventDefault(); e.stopPropagation(); tutup();   // tutup daftar saja, bukan seluruh form
      } else if (e.key === 'Tab') tutup();
    });
    $ul.addEventListener('mousedown', (e) => {
      e.preventDefault();   // jaga fokus tetap di kolom cari
      const li = e.target.closest('li[data-i]');
      if (li && shown[li.dataset.i]) pilih(shown[li.dataset.i]);
    });
    $cb.querySelector('.cb-arrow').addEventListener('mousedown', (e) => e.preventDefault());
    $cb.addEventListener('mousedown', (e) => {
      if (e.target.closest('.cb-arrow')) { e.preventDefault(); if ($ul.hidden) { $i.focus(); gambar(); buka(); } else tutup(); }
    });
    $h.addEventListener('click', (e) => { if (e.target.closest('[data-retry]')) muatDaftar(); });

    setItems();
    if (!k.muat || k.list().length) awal(); else muatDaftar();
    validasi();
  }

  function alertBox(msg) {
    const m = modal('<h3>Tidak bisa dilakukan</h3><p class="sub">' + esc(msg) + '</p><div class="foot"><button class="btn solid" data-a="x">Tutup</button></div>');
    return m;
  }

  function openForm(key, item, preset) {
    const c = CRUD[key], edit = !!item, d = item || preset || (c.preset ? c.preset() : {});
    const fields = c.fields.map((f) => {
      const n = f[0], t = f[2], o = f[3];
      if (t === 'combo') return comboHtml(n);
      let inp;
      if (t === 'select') inp = '<select name="' + n + '" required>' + (d[n] ? '' : '<option value="">Pilih…</option>') + (d[n] && !o.some((x) => x.toLowerCase() === String(d[n]).toLowerCase()) ? o.concat([d[n]]) : o).map((x) => '<option' + (String(d[n]).toLowerCase() === x.toLowerCase() ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>';
      else if (t === 'textarea') inp = '<textarea name="' + n + '" rows="3" placeholder="' + esc(o) + '">' + esc(d[n]) + '</textarea>';
      else inp = '<input name="' + n + '" type="' + t + '" placeholder="' + esc(o) + '" value="' + (t === 'password' ? '' : esc(d[n])) + '"' + (t === 'password' && edit ? '' : ' required') + (t === 'number' ? ' step="0.01" min="0"' : '') + '>';
      return '<label>' + f[1] + inp + '</label>';
    }).join('');
    const m = modal('<h3>' + (edit && c.editT ? c.editT : c.addT) + '</h3><p class="sub">' + (edit && c.editS ? c.editS : c.addS) + '</p><form>' + fields +
      '<div class="foot"><button type="button" class="btn" data-a="x">Batal</button><button class="btn solid">' + (edit ? 'Simpan Perubahan' : 'Simpan') + '</button></div></form>');
    c.fields.filter((f) => f[2] === 'combo').forEach((f) => wireCombo(m, d, f[0]));
    m.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.target));
      if (c.remote) {
        const btn = e.target.querySelector('button.solid'); btn.disabled = true;
        let er = e.target.querySelector('.ferr');
        if (!er) { er = document.createElement('p'); er.className = 'ferr'; er.style.cssText = 'color:#dc2626;font-weight:600;font-size:14px;margin:0 0 8px'; e.target.insertBefore(er, e.target.querySelector('.foot')); }
        er.textContent = '';
        api(edit ? 'PUT' : 'POST', c.remote + (edit ? '/' + item.id : ''), c.kirim ? c.kirim(v, item) : v).then((r) => {
          if (!r.ok) { er.textContent = r.msg; btn.disabled = false; return; }
          m.remove(); muat(key);
        }).catch(() => { er.textContent = 'Tidak dapat terhubung ke server.'; btn.disabled = false; });
        return;
      }
      delete v.sandi;
      data[key] = edit ? data[key].map((x) => (x.id === item.id ? Object.assign({}, x, v) : x))
        : [Object.assign({ id: Date.now() }, c.defaults ? c.defaults() : {}, v)].concat(data[key]);
      store.set(key, data[key]);
      m.remove();
      const pg = PAGES.find((p) => p.crud === key);
      if (location.hash === '#' + pg.id) render(); else location.hash = '#' + pg.id;
    };
  }

  // Form tugas: ambil ulang daftar akun dulu, supaya akun yang baru ditambahkan langsung muncul.
  let memuatForm = false;
  function bukaForm(key, item, preset) {
    if (key === 'hasil') {
      return api('GET', '/api/hasil/titik').then((r) => {
        if (!r.ok) return alertBox(r.msg);
        titikData = r.d;
        openForm(key, item, preset);
      }).catch(() => alertBox('Data form gagal dimuat.'));
    }
    if (key !== 'tugas') return openForm(key, item);
    if (memuatForm) return;
    memuatForm = true;
    Promise.all([api('GET', '/api/akun'), api('GET', '/api/drainase')])
      .then(([r, t]) => {
        if (!r.ok || !t.ok) { alertBox((r.ok ? t : r).msg); return; }
        titikData = t.d;
        data.akun = r.d;
        const p = item && daftarPetugas().find((x) => x.id === item.id_pengguna);
        openForm(key, p ? Object.assign({}, item, { petugas: p.label }) : item);
      })
      .catch(() => alertBox('Data form gagal dimuat. Periksa koneksi ke server.'))
      .then(() => { memuatForm = false; });
  }

  function openPhoto(item) {
    const m = modal('<h3>Tambah Dokumentasi</h3><p class="sub">Lampirkan foto lapangan (JPG, PNG, WEBP, maks. 2 MB).</p><div class="galeri" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"></div><form>' +
      '<label>Foto dokumentasi<span class="drop"><input type="file" name="foto" accept="image/jpeg,image/png,image/webp" hidden><span>Klik untuk memilih foto</span></span></label>' +
      '<label>Jenis foto<select name="jenis"><option>Sebelum pembersihan</option><option>Sesudah pembersihan</option><option>Kondisi saluran</option></select></label>' +
      '<label>Keterangan bukti<textarea name="keterangan" rows="3" placeholder="Tulis keterangan foto…"></textarea></label>' +
      '<p class="ferr" style="color:#fca5a5;font-weight:600"></p>' +
      '<div class="foot"><button type="button" class="btn" data-a="x">Batal</button><button class="btn solid">Unggah</button></div></form>');
    const file = m.querySelector('input[type=file]'), hint = m.querySelector('.drop span'), er = m.querySelector('.ferr'), url = '/api/hasil/' + item.id + '/foto';
    api('GET', url).then((r) => {
      if (r.ok) m.querySelector('.galeri').innerHTML = r.d.map((f) => '<a href="/' + esc(f.file_foto) + '" target="_blank"><img src="/' + esc(f.file_foto) + '" alt="' + esc(f.jenis_dokumentasi) + '" style="width:72px;height:72px;object-fit:cover;border-radius:8px"></a>').join('');
    });
    file.onchange = () => { if (file.files[0]) hint.textContent = file.files[0].name; };
    m.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      if (!file.files[0]) { er.textContent = 'Pilih foto terlebih dahulu.'; return; }
      const btn = e.target.querySelector('button.solid'); btn.disabled = true; er.textContent = '';
      api('POST', url, new FormData(e.target)).then((r) => {
        if (!r.ok) { er.textContent = r.msg; btn.disabled = false; return; }
        m.remove(); muat('hasil');
      }).catch(() => { er.textContent = 'Tidak dapat terhubung ke server.'; btn.disabled = false; });
    };
  }

  // ===== Event =====
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a]');
    if (!t) return;
    const a = t.dataset.a, key = current.crud, id = Number(t.dataset.id);
    const item = key ? data[key].find((x) => x.id === id) : null;
    if (a === 'menu') { const o = $side.classList.toggle('open'); t.classList.toggle('open', o); t.setAttribute('aria-expanded', o); }
    else if (a === 'x') t.closest('.modal').remove();
    else if (a === 'add') bukaForm(key);
    else if (a === 'edit') bukaForm(key, item);
    else if (a === 'photo') openPhoto(item);
    else if (a === 'periksa') bukaForm('hasil', null, { titik: t.dataset.t });
    else if (a === 'del') confirmBox('Hapus data ini?', 'Data yang dihapus tidak bisa dikembalikan. Pastikan kamu memilih baris yang benar.', 'Hapus', 'danger', () => {
      if (CRUD[key].remote) {
        api('DELETE', CRUD[key].remote + '/' + id).then((r) => { if (!r.ok) alertBox(r.msg); muat(key); });
        return;
      }
      data[key] = data[key].filter((x) => x.id !== id); store.set(key, data[key]); render();
    });
    else if (a === 'logout') confirmBox('Keluar dari ARUSIA?', 'Sesi kerja kamu akan diakhiri. Kamu bisa masuk lagi kapan saja.', 'Ya, Keluar', 'danger', () => {
      try { sessionStorage.removeItem('arusia_session'); } catch (err) {} window.name = '';
      fetch('/csrf-token', { credentials: 'same-origin' }).then((r) => r.json()).then((t) =>
        fetch('/logout', { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': t.token, 'Accept': 'application/json' } })
      ).catch(() => {}).then(() => { location.href = '/'; });
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.modal').forEach((m) => m.remove()); });
  window.addEventListener('hashchange', () => { $side.classList.remove('open'); render(); if (ROLE === 'petugas') muatPetugas(); });

  const $side = document.getElementById('side'), $main = document.getElementById('main');
  render();
  if (ROLE === 'petugas') muat('hasil');
  if (ROLE === 'admin') { muatLokasi(); Object.keys(CRUD).filter((k) => CRUD[k].remote && k !== 'hasil').forEach(muat); }
})();
