(function () {
  const ROLE = document.body.dataset.role;
  // Sesi dicari berurutan: sessionStorage -> window.name -> parameter ?masuk= (cadangan jika browser memblokir penyimpanan)
  let session = null;
  try { session = JSON.parse(sessionStorage.getItem('arusia_session')); } catch (e) {}
  if (!session) { try { if (/^arusia:/.test(window.name)) session = JSON.parse(window.name.slice(7)); } catch (e) {} }
  if (!session && new URLSearchParams(location.search).get('masuk') === ROLE) session = { role: ROLE };
  if (!session || session.role !== ROLE) { location.replace('login.html'); return; }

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

  const TITIK = ['Kanal Zona A', 'Gorong-gorong Pasar', 'Underpass Pasar Lama', 'Saluran Jl. Mawar', 'Saluran Jl. Melati'];
  const KOND = ['Lancar', 'Sedimen', 'Tersumbat'];
  const LEVEL = ['Siaga 1', 'Siaga 2', 'Waspada', 'Aman'];

  // ===== Konfigurasi tabel CRUD: kolom [judul, field, tipe(b=badge,m=mono), format] =====
  const CRUD = {
    hasil: {
      title: 'Riwayat Pemeriksaan', w: [150,240,160,110,90,250], add: '+ Tambah Hasil Pemeriksaan', photo: true,
      addT: 'Tambah Hasil Pemeriksaan', addS: 'Catat kondisi saluran sesuai temuan di lapangan.',
      editT: 'Ubah Hasil Pemeriksaan', editS: 'Perbarui data pemeriksaan yang sudah tersimpan.',
      cols: [['TANGGAL', 'tanggal', 'm'], ['TITIK', 'titik'], ['KONDISI', 'kondisi', 'b'], ['TMA', 'tma', 'm', cm], ['FOTO', 'foto', 'm']],
      fields: [['titik', 'Titik drainase', 'select', TITIK], ['kondisi', 'Kondisi saluran', 'select', KOND],
        ['tma', 'Tinggi muka air (cm)', 'number', 'Contoh: 120'], ['sedimen', 'Tebal sedimen (cm)', 'number', 'Contoh: 15'],
        ['catatan', 'Catatan', 'textarea', 'Tulis catatan kondisi saluran…']],
      defaults: () => ({ tanggal: today(), foto: 0 }),
      seed: [
        { tanggal: '07 Des 2026', titik: 'Kanal Zona A', kondisi: 'Tersumbat', tma: 187, sedimen: 35, foto: 2, catatan: 'Sampah plastik menumpuk di tikungan, perlu alat berat.' },
        { tanggal: '07 Des 2026', titik: 'Saluran Jl. Mawar', kondisi: 'Lancar', tma: 42, sedimen: 5, foto: 3, catatan: '' },
        { tanggal: '06 Des 2026', titik: 'Gorong-gorong Pasar', kondisi: 'Sedimen', tma: 96, sedimen: 30, foto: 1, catatan: '' },
        { tanggal: '05 Des 2026', titik: 'Underpass Pasar Lama', kondisi: 'Sedimen', tma: 64, sedimen: 20, foto: 2, catatan: '' },
        { tanggal: '05 Des 2026', titik: 'Saluran Jl. Melati', kondisi: 'Lancar', tma: 38, sedimen: 4, foto: 1, catatan: '' }]
    },
    peringatan: {
      title: 'Daftar Peringatan Dini', w: [320,130,230,150,160], add: '+ Tambah Peringatan',
      addT: 'Tambah / Ubah Peringatan Dini', addS: 'Peringatan akan tampil ke masyarakat setelah disimpan.',
      cols: [['JUDUL', 'judul'], ['LEVEL', 'level', 'b'], ['AREA TERDAMPAK', 'area'], ['TERBIT', 'terbit', 'm']],
      fields: [['level', 'Level', 'select', LEVEL], ['judul', 'Judul peringatan', 'text', ''], ['area', 'Area terdampak', 'textarea', ''], ['terbit', 'Waktu terbit', 'text', '07 Des 2026 · 14.30']],
      seed: [
        { judul: 'Muka air sungai naik cepat', level: 'Siaga 2', area: 'Tepian Utara, Pasar Lama', terbit: '07 Des · 14.30' },
        { judul: 'Hujan lebat di wilayah hulu', level: 'Waspada', area: 'Bantaran kanal Zona A', terbit: '07 Des · 11.00' },
        { judul: 'Genangan underpass', level: 'Waspada', area: 'Underpass Pasar Lama', terbit: '06 Des · 16.45' },
        { judul: 'Peringatan dicabut', level: 'Aman', area: 'Jalan Poros Utara', terbit: '05 Des · 09.00' }]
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
      title: 'Akun Petugas Drainase', w: [220,280,170,130,160], add: '+ Tambah Akun',
      addT: 'Tambah / Ubah Akun Petugas', addS: 'Akun untuk masuk sebagai Petugas Drainase.',
      cols: [['NAMA', 'nama'], ['EMAIL', 'email'], ['WILAYAH', 'wilayah'], ['STATUS', 'status', 'b']],
      fields: [['nama', 'Nama lengkap', 'text', ''], ['email', 'Email', 'email', ''], ['wilayah', 'Wilayah tugas', 'select', ['Zona A', 'Pasar Lama', 'Hilir', 'Poros Utara']],
        ['status', 'Status', 'select', ['Aktif', 'Nonaktif']], ['sandi', 'Kata sandi sementara', 'password', '••••••••']],
      seed: [
        { nama: 'Budi S.', email: 'budi@arusia.id', wilayah: 'Zona A', status: 'Aktif' },
        { nama: 'Sari W.', email: 'sari@arusia.id', wilayah: 'Pasar Lama', status: 'Aktif' },
        { nama: 'Rudi H.', email: 'rudi@arusia.id', wilayah: 'Hilir', status: 'Aktif' },
        { nama: 'Dewi L.', email: 'dewi@arusia.id', wilayah: 'Poros Utara', status: 'Nonaktif' }]
    },
    tugas: {
      title: 'Penugasan Inspeksi', w: [250,140,190,120,120,130], add: '+ Tambah Tugas',
      addT: 'Tambah / Ubah Tugas Petugas', addS: 'Tetapkan inspeksi drainase ke petugas.',
      cols: [['TUGAS', 'tugas'], ['PETUGAS', 'petugas'], ['TITIK', 'titik'], ['TENGGAT', 'tenggat', 'd'], ['STATUS', 'status', 'b']],
      fields: [['tugas', 'Tugas', 'text', ''], ['petugas', 'Petugas', 'select', ['Budi S.', 'Sari W.', 'Rudi H.', 'Dewi L.']],
        ['titik', 'Titik drainase', 'select', TITIK], ['tenggat', 'Tenggat', 'text', '07 Des 2026 · 15.00'], ['status', 'Status', 'select', ['Baru', 'Proses', 'Selesai']]],
      seed: [
        { tugas: 'Inspeksi sumbatan kanal', petugas: 'Budi S.', titik: 'Kanal Zona A', tenggat: 'Hari ini 15.00', status: 'Proses' },
        { tugas: 'Pengerukan sedimen', petugas: 'Sari W.', titik: 'Gorong-gorong Pasar', tenggat: '08 Des', status: 'Baru' },
        { tugas: 'Cek genangan underpass', petugas: 'Rudi H.', titik: 'Underpass Pasar Lama', tenggat: 'Hari ini 16.30', status: 'Proses' },
        { tugas: 'Inspeksi rutin', petugas: 'Dewi L.', titik: 'Saluran Jl. Mawar', tenggat: '06 Des', status: 'Selesai' }]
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
      { id: 'akun', nav: 'Akun Petugas', title: 'Akun Petugas', sub: 'Kelola akun Petugas Drainase.', crud: 'akun' },
      { id: 'tugas', nav: 'Tugas Petugas', title: 'Tugas Petugas', sub: 'Atur penugasan inspeksi drainase.', crud: 'tugas' }]
  }[ROLE];

  const data = {};
  Object.keys(CRUD).forEach((k) => { data[k] = store.get(k, CRUD[k].seed); });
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
    const name = ROLE === 'admin' ? 'Admin Utama' : 'Budi S.';
    $side.innerHTML = '<div class="logo">ARUSIA</div><div class="role">' + (ROLE === 'admin' ? 'ADMIN' : 'PETUGAS DRAINASE') + '</div>' +
      '<button class="burger" data-a="menu" aria-label="Buka menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
      '<div class="snav">' + PAGES.map((p) => '<a href="#' + p.id + '" class="' + (p === current ? 'on' : '') + '">' + p.nav + '</a>').join('') +
      '<div class="sp"></div><button class="out" data-a="logout">⏻  Keluar</button></div>';

    let body = '';
    if (current.dash) {
      const d = DASH[current.dash];
      const act = d.action ? (r) => '<button class="lnk" data-a="periksa" data-t="' + esc(r.titik) + '">' + d.action + '</button>' : null;
      body = '<div class="metrics">' + d.metrics.map((m) => '<div class="card"><b>' + m[0] + '</b><span>' + m[1] + '</span></div>').join('') + '</div>' +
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

  function openForm(key, item, preset) {
    const c = CRUD[key], edit = !!item, d = item || preset || {};
    const fields = c.fields.map((f) => {
      const n = f[0], t = f[2], o = f[3];
      let inp;
      if (t === 'select') inp = '<select name="' + n + '" required>' + (d[n] ? '' : '<option value="">Pilih…</option>') + o.map((x) => '<option' + (String(d[n]).toLowerCase() === x.toLowerCase() ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>';
      else if (t === 'textarea') inp = '<textarea name="' + n + '" rows="3" placeholder="' + esc(o) + '">' + esc(d[n]) + '</textarea>';
      else inp = '<input name="' + n + '" type="' + t + '" placeholder="' + esc(o) + '" value="' + (t === 'password' ? '' : esc(d[n])) + '"' + (t === 'password' && edit ? '' : ' required') + '>';
      return '<label>' + f[1] + inp + '</label>';
    }).join('');
    const m = modal('<h3>' + (edit && c.editT ? c.editT : c.addT) + '</h3><p class="sub">' + (edit && c.editS ? c.editS : c.addS) + '</p><form>' + fields +
      '<div class="foot"><button type="button" class="btn" data-a="x">Batal</button><button class="btn solid">' + (edit ? 'Simpan Perubahan' : 'Simpan') + '</button></div></form>');
    m.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(e.target));
      delete v.sandi; // kata sandi tidak disimpan di browser; nanti diproses backend
      data[key] = edit ? data[key].map((x) => (x.id === item.id ? Object.assign({}, x, v) : x))
        : [Object.assign({ id: Date.now() }, c.defaults ? c.defaults() : {}, v)].concat(data[key]);
      store.set(key, data[key]);
      m.remove();
      const pg = PAGES.find((p) => p.crud === key);
      if (location.hash === '#' + pg.id) render(); else location.hash = '#' + pg.id;
    };
  }

  function openPhoto(item) {
    const m = modal('<h3>Tambah Dokumentasi</h3><p class="sub">Lampirkan foto lapangan sebagai bukti pemeriksaan.</p><form>' +
      '<label>Foto dokumentasi<span class="drop"><input type="file" accept="image/*" hidden><span>Tarik foto ke sini atau klik untuk memilih</span></span></label>' +
      '<label>Jenis foto<select><option>Sebelum pembersihan</option><option>Sesudah pembersihan</option><option>Kondisi saluran</option></select></label>' +
      '<label>Keterangan bukti<textarea rows="3" placeholder="Tulis keterangan foto…"></textarea></label>' +
      '<div class="foot"><button type="button" class="btn" data-a="x">Batal</button><button class="btn solid">Unggah</button></div></form>');
    const file = m.querySelector('input[type=file]'), hint = m.querySelector('.drop span');
    file.onchange = () => { if (file.files[0]) hint.textContent = file.files[0].name; };
    m.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      // Foto belum disimpan (belum ada backend); hanya jumlah dokumentasi yang bertambah.
      data.hasil = data.hasil.map((x) => (x.id === item.id ? Object.assign({}, x, { foto: (+x.foto || 0) + 1 }) : x));
      store.set('hasil', data.hasil);
      m.remove(); render();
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
    else if (a === 'add') openForm(key);
    else if (a === 'edit') openForm(key, item);
    else if (a === 'photo') openPhoto(item);
    else if (a === 'periksa') openForm('hasil', null, { titik: t.dataset.t });
    else if (a === 'del') confirmBox('Hapus data ini?', 'Data yang dihapus tidak bisa dikembalikan. Pastikan kamu memilih baris yang benar.', 'Hapus', 'danger', () => {
      data[key] = data[key].filter((x) => x.id !== id); store.set(key, data[key]); render();
    });
    else if (a === 'logout') confirmBox('Keluar dari ARUSIA?', 'Sesi kerja kamu akan diakhiri. Kamu bisa masuk lagi kapan saja.', 'Ya, Keluar', 'danger', () => {
      try { sessionStorage.removeItem('arusia_session'); } catch (err) {} window.name = '';
      location.href = 'index.html';
    });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.modal').forEach((m) => m.remove()); });
  window.addEventListener('hashchange', () => { $side.classList.remove('open'); render(); });

  const $side = document.getElementById('side'), $main = document.getElementById('main');
  render();
})();
