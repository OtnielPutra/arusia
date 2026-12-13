// ===== Tombol Log In: menuju halaman login, atau langsung ke dashboard jika sesi masih ada =====
const loginBtns = document.querySelectorAll('[data-login]');
let sess = null;
try { sess = JSON.parse(sessionStorage.getItem('arusia_session')); } catch (e) {}
loginBtns.forEach((b) => {
  if (sess && sess.role) b.textContent = 'Buka Dashboard';
  b.addEventListener('click', () => { location.href = sess && sess.role ? '/' + sess.role + '.html' : '/login.html'; });
});

// ===== Menu hamburger (mobile): buka/tutup dropdown dari atas =====
(function () {
  const burger = document.getElementById('burger'), menu = document.getElementById('mmenu');
  if (!burger || !menu) return;
  const set = (open) => {
    burger.classList.toggle('open', open); menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => set(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  document.addEventListener('click', (e) => { if (menu.classList.contains('open') && !e.target.closest('#topbar')) set(false); });
  matchMedia('(min-width:1101px)').addEventListener('change', (m) => { if (m.matches) set(false); });
})();

// ===== Meter drainase: lebar = TMA / 200 cm =====
function fillMeters() {
  document.querySelectorAll('.meter span[data-cm]').forEach((el) => {
    const pct = Math.min(100, (Number(el.dataset.cm) / 216) * 100);
    el.style.width = pct + '%';
  });
}
const io = new IntersectionObserver((entries) => {
  if (entries.some((x) => x.isIntersecting)) { fillMeters(); io.disconnect(); }
}, { threshold: 0.3 });
io.observe(document.getElementById('drainase'));

// ===== Gelembung latar: naik dari dasar halaman sampai garis badge di hero, lalu langsung pecah =====
(function () {
  const host = document.querySelector('.bubbles');
  const line = document.querySelector('.hero .status'); // garis pecah = tepi bawah baris badge
  if (!host || !line) return;
  const NS = 'http://www.w3.org/2000/svg';
  // posisi awal dari Figma [x, y, radius, opacity] (halaman 1440 x 3326)
  const FIG = [[15.08,2325.3,15,.678],[774.61,3087.46,7.5,.594],[997.2,3199.07,11.5,.518],[1031.38,1930.91,12,.561],[1341.76,2047.08,13.5,.765],[1002.94,2801.07,11.5,.759],[543.53,3229.02,7.5,.419],[437.1,2328.17,8.5,.601],[1064.65,1941.29,14.5,.602],[741.17,2158.68,8.5,.375],[533.77,2941.73,7.5,.582],[246.89,2309.42,8.5,.541],[488.9,2860.45,10,.758],[673.29,2899.52,14,.582],[372.11,2422.83,10.5,.526],[1158.9,2028.52,14.5,.385],[590.8,1963.82,5,.449],[915.6,2594.47,5,.412],[1341.99,3324.83,14.5,.758],[1102.52,1853.24,6.5,.384],[13.28,2225.08,11,.57],[996.04,3302.21,6,.518],[1292.26,2647.44,4.5,.761],[932.18,1879.22,15,.435],[1405.48,2969.6,10.5,.45],[311.37,1926.85,10.5,.665],[1037.77,1893.23,9.5,.764],[200.3,3326.4,12,.747],[369.93,3308.92,12.5,.456],[597.53,2773.04,14.5,.63],[1065.74,3042.81,7.5,.439],[1327.88,2907.79,5.5,.574],[648.2,2936.22,5,.603],[742.7,2445.06,13,.362],[440.32,2176.48,10,.481],[350.93,2554.51,11.5,.698],[49.31,2841.83,13,.754],[58.3,1967.79,5,.388]];
  const R = (a, b) => a + Math.random() * (b - a);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  const svg = mk('svg', { width: '100%', height: '100%' });
  host.innerHTML = '';
  host.appendChild(svg);

  let W = 0, H = 0, popY = 0, bubs = [];

  function make(x, y, r, o) {
    const g = mk('g', {});
    const body = mk('circle', { r: r - 0.5, fill: 'rgba(255,255,255,.12)', stroke: 'rgba(255,255,255,.4)', opacity: o });
    const ring = mk('circle', { r: r, fill: 'none', stroke: 'rgba(255,255,255,.9)', 'stroke-width': 1.5, opacity: 0 });
    g.append(body, ring);
    const drops = [];
    for (let i = 0; i < 6; i++) { const d = mk('circle', { r: 1.6, fill: '#fff', opacity: 0 }); g.appendChild(d); drops.push(d); }
    svg.appendChild(g);
    return { x, y, r, o, v: R(32, 62), ph: R(0, 6.28), fr: R(0.6, 1.4), amp: R(6, 20), state: 0, t: 0, g, body, ring, drops };
  }

  function respawn(b) {
    b.state = 0; b.t = 0;
    b.x = R(0.01, 0.99) * W;
    b.y = H + b.r + R(0, 260);          // muncul lagi dari dasar halaman
    b.v = R(32, 62);
    b.body.setAttribute('r', b.r - 0.5);
    b.body.setAttribute('opacity', b.o);
    b.ring.setAttribute('opacity', 0);
    b.drops.forEach((d) => d.setAttribute('opacity', 0));
    draw(b);                             // pindahkan gambarnya juga, supaya tidak tertinggal di garis pecah
  }

  function draw(b) {
    b.g.setAttribute('transform', 'translate(' + (b.x + Math.sin(b.ph) * b.amp).toFixed(1) + ',' + b.y.toFixed(1) + ')');
  }

  function measure() {
    const hr = host.getBoundingClientRect();
    const nW = hr.width, nH = hr.height;
    popY = line.getBoundingClientRect().bottom - hr.top + 10;
    if (W && nW !== W) bubs.forEach((b) => { b.x *= nW / W; });
    W = nW; H = nH;
    if (!bubs.length) build();
    bubs.forEach((b) => { if (b.y > H + 400) b.y = H - R(0, 200); });
  }

  function build() {
    const total = Math.max(FIG.length, Math.round((H - popY) / 30));
    for (let i = 0; i < total; i++) {
      let b;
      if (i < FIG.length) {
        const f = FIG[i];
        b = make(f[0] / 1440 * W, H - (3326 - f[1]), f[2], f[3]);
        if (b.y < popY + 20) b.y = R(popY + 20, H);
      } else {
        b = make(R(0.01, 0.99) * W, R(popY + 20, H), R(4, 15), R(0.35, 0.78));
      }
      bubs.push(b);
      draw(b);
    }
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const top = scrollY - 80, bot = scrollY + innerHeight + 80;
    for (const b of bubs) {
      if (b.state === 0) {
        b.y -= b.v * dt;
        b.ph += b.fr * dt;
        if (b.y - b.r <= popY) { b.state = 1; b.t = 0; }   // menyentuh garis teks -> pecah
      } else {
        b.t += dt / 0.45;
        if (b.t >= 1) { respawn(b); continue; }
      }
      if (b.y < top || b.y > bot) continue;                 // di luar layar: tidak perlu digambar
      draw(b);
      if (b.state === 1) {
        const k = 1 - Math.pow(1 - b.t, 3);
        b.body.setAttribute('r', (b.r - 0.5) * (1 + 0.3 * k));
        b.body.setAttribute('opacity', (b.o * (1 - k * 1.6 > 0 ? 1 - k * 1.6 : 0)).toFixed(3));
        b.ring.setAttribute('r', b.r * (1 + 1.5 * k));
        b.ring.setAttribute('opacity', (0.9 * (1 - k)).toFixed(3));
        b.drops.forEach((d, i) => {
          const a = i * 1.0472 + b.ph, dist = b.r * (0.6 + 2.6 * k);
          d.setAttribute('cx', (Math.cos(a) * dist).toFixed(1));
          d.setAttribute('cy', (Math.sin(a) * dist).toFixed(1));
          d.setAttribute('opacity', (0.9 * (1 - k)).toFixed(3));
        });
      }
    }
    requestAnimationFrame(tick);
  }

  measure();
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(measure); ro.observe(host); ro.observe(line); }
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if (!reduce) requestAnimationFrame(tick);
})();

// ===== Pencarian daerah (data dari daerah-data.js) =====
(function () {
  const D = window.ARUSIA_DAERAH || [];
  const q = document.getElementById('q'), box = document.getElementById('results'), cnt = document.getElementById('qcount');
  const COL = { Tinggi: 'red', Sedang: 'amber', Rendah: 'green' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let hits = [];
  function draw() {
    const t = q.value.trim().toLowerCase();
    hits = D.map((d) => {
      const byName = d.nama.toLowerCase().includes(t) || d.info.toLowerCase().includes(t);
      const m = d.titik.filter((x) => x.nama.toLowerCase().includes(t)).map((x) => x.nama);
      return !t || byName || m.length ? { d, m: !t || byName ? [] : m } : null;
    }).filter(Boolean);
    cnt.textContent = hits.length + ' daerah';
    box.innerHTML = hits.length ? hits.map(({ d, m }) =>
      '<a class="res" href="daerah.html?id=' + d.id + '"><div class="top"><h3>' + d.nama + '</h3><span class="badge ' + COL[d.lv] + '"><i></i>' + d.lv.toUpperCase() + '</span></div>' +
      '<span class="mono" style="font-size:13px">' + d.n + ' titik · TMA tertinggi ' + d.tmaMax + ' cm</span><p>' + d.info + '</p>' +
      (m.length ? '<small>Cocok: ' + esc(m.join(', ')) + '</small>' : '') + '<span class="go">Lihat minimap, banjir &amp; drainase →</span></a>'
    ).join('') : '<p class="none">Daerah “' + esc(q.value) + '” tidak ditemukan. Coba nama kecamatan atau kelurahan lain.</p>';
  }
  q.addEventListener('input', draw);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter' && hits.length) location.href = 'daerah.html?id=' + hits[0].d.id; });
  draw();
})();

// ===== Gelombang: meniru prototype Figma (bolak-balik ease-in-out; ombak & air depan 3,5 dtk, air belakang 4,1 dtk) =====
(function () {
  const mk = (y, a, P, s, bot) => {
    let x = -2 * P, d = 'M' + x + ' ' + y; const h = P / 2;
    while (x < 1440 + 2 * P) { d += ' C' + (x + h / 3) + ' ' + (y - s * a) + ' ' + (x + 2 * h / 3) + ' ' + (y - s * a) + ' ' + (x + h) + ' ' + y; x += h; s = -s; }
    return d + ' V' + bot + ' H' + (-2 * P) + 'Z';
  };
  const set = (sel, i, d, dist, t) => {
    const p = document.querySelectorAll(sel + ' path')[i]; if (!p) return;
    if (d) p.setAttribute('d', d);
    p.style.animation = 'shift ' + t + 's ease-in-out infinite alternate'; p.style.setProperty('--d', dist + 'px');
  };
  set('.w-back', 0, null, 60, 4.1);
  set('.w-wave', 0, mk(12, 16, 360, 1, 128), 180, 3.5);
  set('.w-wave', 1, mk(27, 12, 480, 1, 149), -240, 3.5);
  set('.w-wave', 2, mk(51, 9.33, 360, 1, 177), 180, 3.5);
  set('.w-front', 0, mk(13, 16, 360, -1, 531), -180, 3.5);
})();

// ===== Muncul bertahap saat scroll + hitung naik angka =====
(function () {
  const els = [...document.querySelectorAll('.search,.results,.card,.hours div,.item,figure')];
  const io = new IntersectionObserver((es) => es.forEach((x) => {
    if (!x.isIntersecting) return;
    const e = x.target; io.unobserve(e); e.classList.add('in');
    e.addEventListener('transitionend', (ev) => { if (ev.target === e && ev.propertyName === 'transform') e.classList.remove('rv', 'in'); });
  }), { threshold: 0.12 });
  els.forEach((e) => {
    if (e.parentElement.matches('.hours,.list,.grid4,.grid3,.ba')) e.style.setProperty('--d', [...e.parentElement.children].indexOf(e) * 0.08 + 's');
    e.classList.add('rv'); io.observe(e);
  });
})();

// ===== Progress scroll, tombol ke atas, placeholder mengetik =====
(function () {
  const p = document.createElement('div'); p.id = 'prog';
  document.body.append(p);
  const f = () => { const h = document.documentElement.scrollHeight - innerHeight; p.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';  };
  addEventListener('scroll', f, { passive: true }); f();
})();

// ===== Header interaktif: menyusut saat scroll, penanda menu aktif (scroll-spy), pill geser saat hover =====
(function () {
  const bar = document.getElementById('topbar');
  if (!bar) return;
  const menu = bar.querySelector('.menu');
  // Hanya tautan ke bagian di halaman ini (#id). Tombol "Isi Survei" (URL luar) tidak boleh ikut,
  // karena document.querySelector('https://…') melempar SyntaxError dan menghentikan seluruh script.
  const links = [...bar.querySelectorAll('.menu a, .mmenu a')].filter((a) => /^#[A-Za-z][\w-]*$/.test(a.getAttribute('href') || ''));
  const desk = [...menu.querySelectorAll('a')];
  const pill = document.createElement('i'); pill.className = 'pill'; pill.setAttribute('aria-hidden', 'true'); menu.prepend(pill);
  let active = null, hovering = false, locked = false, lockTimer = 0;

  function movePill(a) {
    if (!a) { pill.style.opacity = 0; return; }
    const padX = 14;
    pill.style.width = (a.offsetWidth + padX * 2) + 'px';
    pill.style.transform = 'translateX(' + (a.offsetLeft - padX) + 'px)';
    pill.style.opacity = 1;
  }
  // tandai menu aktif; pill hanya ikut bergeser jika kursor sedang tidak di atas menu
  function setActive(id) {
    links.forEach((a) => {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    active = desk.find((a) => a.getAttribute('href') === '#' + id) || null;
    if (!hovering) movePill(active);
  }
  desk.forEach((a) => {
    a.addEventListener('mouseenter', () => { hovering = true; movePill(a); });
    a.addEventListener('focus', () => movePill(a));
  });
  menu.addEventListener('mouseleave', () => { hovering = false; movePill(active); });
  menu.addEventListener('focusout', () => { if (!hovering) movePill(active); });

  // Klik menu: langsung jadi aktif & kunci scroll-spy sampai scroll halus berhenti,
  // supaya pill tidak melompat ke menu section yang hanya dilewati.
  const unlock = () => { locked = false; update(); };
  links.forEach((a) => a.addEventListener('click', () => {
    const id = a.getAttribute('href').slice(1);
    if (!id) return;
    locked = true; setActive(id);
    clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 900);
  }));

  const secs = links.map((a) => document.querySelector(a.getAttribute('href'))).filter((v, i, arr) => v && arr.indexOf(v) === i);
  let cur0;
  function update() {
    bar.classList.toggle('scrolled', scrollY > 24);
    if (locked) return;
    const mark = scrollY + innerHeight * 0.35;
    let cur = null;
    secs.forEach((s) => { const r = s.getBoundingClientRect(), top = r.top + scrollY; if (top <= mark && top + r.height > mark) cur = s.id; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1].id; // mentok bawah
    if (cur === cur0) return;
    cur0 = cur; setActive(cur);
  }
  addEventListener('scroll', () => {
    if (locked) { clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 150); } // buka kunci 150 ms setelah scroll berhenti
    update();
  }, { passive: true });
  addEventListener('resize', () => { movePill(active); update(); });
  addEventListener('load', update);
  update();
})();

// ===== Peringatan dini (dari admin) + cuaca (BMKG) =====
// Peringatan dimuat lebih dulu; cuaca menyusul setelahnya. Server lokal `php artisan serve` di Windows hanya
// satu proses, jadi panggilan cuaca yang lambat tidak boleh membuat peringatan ikut menunggu.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function ambilJson(url, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
    return fetch(url, { cache: 'no-store', headers: { 'Accept': 'application/json' }, signal: c.signal })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .finally(() => clearTimeout(t));
  }
  const coba = (html) => html + ' <a href="#" data-retry style="text-decoration:underline">Coba lagi</a>';

  // ---------- Peringatan dini: GET /api/peringatan-publik, diperbarui tiap 60 detik ----------
  const box = $('peringatanList'), hero = $('heroPeringatan');
  const warna = (lv) => (/^SIAGA/.test(lv) ? 'red' : lv === 'WASPADA' ? 'amber' : 'green');

  function badgeHero(daftar, galat) {
    if (!hero) return;
    let w = 'amber', teks = 'PERINGATAN BELUM DAPAT DIMUAT';
    if (!galat) {
      if (!daftar.length) { w = 'green'; teks = 'TIDAK ADA PERINGATAN AKTIF'; }
      else { w = daftar.some((d) => warna(d.level) === 'red') ? 'red' : 'amber'; teks = daftar.length + ' PERINGATAN DINI AKTIF'; }
    }
    hero.className = 'badge ' + w;
    hero.innerHTML = '<i></i>' + teks;
  }

  function tampil(daftar) {
    badgeHero(daftar, false);
    if (!box) return;
    if (!daftar.length) {
      box.innerHTML = '<article class="card"><div class="row"><span class="badge green"><i></i>AMAN</span></div>' +
        '<h3>Tidak ada peringatan dini saat ini</h3><p>Kondisi terpantau aman. Tetap pantau halaman ini untuk pembaruan.</p></article>';
      return;
    }
    box.innerHTML = daftar.map((d) => {
      const w = warna(d.level);
      return '<article class="card' + (w === 'red' ? ' alert' : '') + '" style="margin-bottom:16px"><div class="row">' +
        '<span class="badge ' + w + '"><i></i>' + esc(d.level) + '</span><span class="mono muted">' + esc(d.terbit) + '</span></div>' +
        '<h3>' + esc(d.judul) + '</h3>' +
        '<p>' + (d.area ? 'Area terdampak: ' + esc(d.area) + '. ' : '') + esc(d.isi) + '</p>' +
        '<div class="tma-box"><div class="big mono">' + esc(d.tinggi_cm) + ' cm</div><div class="muted small">Tinggi muka air</div></div></article>';
    }).join('');
  }

  function muatPeringatan() {
    return ambilJson('/api/peringatan-publik', 15000).then((d) => tampil(Array.isArray(d) ? d : [])).catch(() => {
      // Jika sebelumnya sudah ada daftar yang tampil, biarkan; hanya tampilkan galat saat belum ada isi.
      if (box && !box.querySelector('.badge')) {
        box.innerHTML = '<article class="card"><p class="muted">' + coba('Peringatan belum dapat dimuat.') + '</p></article>';
        badgeHero([], true);
      }
    });
  }

  // ---------- Cuaca: GET /api/cuaca (sumber BMKG), diperbarui tiap 10 menit ----------
  function muatCuaca() {
    const src = $('wSrc');
    return ambilJson('/api/cuaca', 15000).then((w) => {
      $('wTemp').textContent = w.suhu;
      $('wRain').textContent = String(w.hujan24Jam).replace('.', ',');
      $('wHum').textContent = w.kelembapan == null ? '–' : w.kelembapan;
      $('wCond').textContent = w.kondisi;
      $('wUpd').textContent = 'Kondisi · update ' + w.diperbarui + ' ' + w.zona;
      $('wHours').innerHTML = w.prakiraan.map((p) =>
        '<div><span class="mono">' + esc(p.jam) + '</span><b>' + p.suhu + '°</b><small>' + esc(p.kondisi) + (p.hujan > 0 ? ' · ' + String(p.hujan).replace('.', ',') + ' mm' : '') + '</small></div>').join('');
      src.textContent = 'Sumber data: ' + w.sumber + ' · ' + w.lokasi + (w.analisisBmkg ? ' · analisis ' + w.analisisBmkg + ' ' + w.zona : '') +
        (w.basi ? ' (data sebelumnya, BMKG sedang tidak dapat dihubungi)' : '');
      src.hidden = false;
    }).catch(() => {
      // Jangan menampilkan angka contoh sebagai cuaca asli; tampilkan pesan jelas jika belum ada data.
      if ($('wTemp').textContent === '–') {
        $('wCond').textContent = 'Belum tersedia';
        $('wUpd').textContent = 'Data BMKG belum dapat dimuat';
        $('wHours').innerHTML = '<p class="muted small" style="grid-column:1/-1;margin:0">Prakiraan belum tersedia.</p>';
      }
      src.innerHTML = coba('Data cuaca dari BMKG belum dapat dimuat.');
      src.hidden = false;
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-retry]')) return;
    e.preventDefault();
    muatPeringatan().then(muatCuaca);
  });

  muatPeringatan().then(muatCuaca);
  setInterval(muatPeringatan, 60 * 1000);
  setInterval(muatCuaca, 10 * 60 * 1000);
})();
