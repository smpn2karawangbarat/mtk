/* Penilaian MTK Online - Frontend siswa (GitHub Pages) */
// Isi dengan URL Web App GAS (berakhiran /exec)
var API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

var S = {
  cfg: null, kelas: '', daftar: [], hal: 0, per: 10,
  siswa: null, info: null, bag: 0, pin: '',
  soal: [], idx: 0, jawab: {}, token: '', review: [], ridx: 0, hb: null, bahasMode: false
};
var $ = function (id) { return document.getElementById(id); };

function api(req) {
  return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req) })
    .then(function (r) { return r.json(); })
    .then(function (d) { if (!d.ok) throw new Error(d.error || 'Terjadi kesalahan.'); return d; });
}

function show(id) {
  ['v-kelas', 'v-nama', 'v-dash', 'v-soal', 'v-bahas', 'v-guru'].forEach(function (v) { $(v).classList.toggle('hide', v !== id); });
  window.scrollTo(0, 0);
}

function h(tag, attrs, kids) {
  var e = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) {
    if (k === 'text') e.textContent = attrs[k];
    else if (k === 'class') e.className = attrs[k];
    else if (k.indexOf('on') === 0) e[k] = attrs[k];
    else e.setAttribute(k, attrs[k]);
  });
  (kids || []).forEach(function (c) { e.appendChild(c); });
  return e;
}

function math(el) {
  if (window.renderMathInElement) {
    try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); } catch (e) {}
  }
}

function imgUrl(nama) {
  var base = (S.cfg && S.cfg.assetBase) || 'assets/soal/';
  return base + (base.slice(-1) === '/' ? '' : '/') + nama;
}

// ---------- Awal ----------
function init() {
  api({ action: 'config' }).then(function (c) {
    S.cfg = c;
    $('jdl').textContent = c.app.nama;
    $('sub').textContent = c.app.sekolah + ' | ' + c.app.guru + ' | TP ' + c.app.tahun + ' ' + c.app.semester;
    var b = $('banner');
    if (c.penilaian) {
      b.classList.remove('hide');
      b.innerHTML = '';
      b.appendChild(h('b', { text: c.penilaian.nama }));
      b.appendChild(h('div', { class: 'mut', text: 'Tanggal ' + c.penilaian.tanggal + ' | ' + c.penilaian.mulai + ' - ' + c.penilaian.selesai + ' WIB (toleransi ' + c.penilaian.toleransi + ' menit)' }));
      if (c.waktu && c.waktu.pesan) b.appendChild(h('div', { class: c.waktu.izin ? 'mut' : 'err', text: c.waktu.pesan }));
    }
    var g = $('kelas'); g.innerHTML = '';
    c.kelas.forEach(function (k) { g.appendChild(h('button', { class: 'kls', text: k, onclick: function () { pilihKelas(k); } })); });
  }).catch(function (e) {
    $('kelas').textContent = 'Gagal memuat: ' + e.message + ' (periksa API_URL di app.js)';
  });
}

function pilihKelas(k) {
  S.kelas = k; S.hal = 0;
  $('daftar').textContent = 'Memuat...';
  show('v-nama');
  $('j-nama').textContent = 'Kelas ' + k + ' - Pilih Nama';
  api({ action: 'siswa_list', kelas: k }).then(function (d) { S.daftar = d.siswa; renderNama(); })
    .catch(function (e) { $('daftar').textContent = e.message; });
}

function renderNama() {
  var d = $('daftar'); d.innerHTML = '';
  var total = Math.max(1, Math.ceil(S.daftar.length / S.per));
  S.daftar.slice(S.hal * S.per, (S.hal + 1) * S.per).forEach(function (s) {
    d.appendChild(h('button', { class: 'nama', text: s.nama + '  (' + s.ruang + ')', onclick: function () { pilihSiswa(s); } }));
  });
  $('hal').textContent = 'Halaman ' + (S.hal + 1) + ' / ' + total;
  $('b-prev').disabled = S.hal <= 0;
  $('b-next').disabled = S.hal >= total - 1;
}

function pilihSiswa(s) {
  S.siswa = s;
  S.kode = '';
  muatDash();
}

function muatDash() {
  show('v-dash');
  $('d-nama').textContent = S.siswa.nama;
  $('d-info').textContent = 'Kelas ' + S.siswa.kls + ' | Ruang ' + S.siswa.ruang;
  $('d-bagian').textContent = 'Memuat...';
  api({ action: 'siswa_info', nipd: S.siswa.nipd, kode: S.kode }).then(function (d) {
    S.info = d;
    $('d-info').textContent = 'NISN ' + d.siswa.nisn + ' | No. Peserta ' + d.siswa.no_peserta + ' | Kelas ' + d.siswa.kls + ' | Ruang ' + d.siswa.ruang;
    $('d-pen').textContent = d.penilaian.nama;
    var box = $('d-bagian'); box.innerHTML = '';
    S.kode = d.penilaian.kode;
    if (d.paket && d.paket.length > 1) {
      var pk = h('div', { class: 'row', style: 'margin-bottom:12px' }, [h('b', { text: 'Penilaian: ' })]);
      d.paket.forEach(function (p) {
        var bp = h('button', { class: 'gtab' + (p.kode === S.kode ? ' on' : ''), text: p.nama + (p.terkunci ? ' (terkunci)' : '') });
        bp.onclick = function () {
          if (p.terkunci) { alert(p.pesan_kunci || 'Penilaian ini belum dapat dibuka.'); return; }
          S.kode = p.kode; muatDash();
        };
        pk.appendChild(bp);
      });
      box.appendChild(pk);
    }
    
    // Banner info global untuk status pembahasan
    var needsPembahasan = d.bagian.some(function (b) { return b.status === 'Menunggu Pembahasan'; });
    if (needsPembahasan) {
      box.appendChild(h('div', { class: 'card', style: 'background:#fffbea;border:2px solid #f59e0b;margin-bottom:16px' }, [
        h('div', { style: 'display:flex;align-items:center;gap:8px' }, [
          h('span', { text: '⚠️', style: 'font-size:1.5rem' }),
          h('div', {}, [
            h('b', { text: 'Penting: ', style: 'color:#b45309' }),
            h('span', { text: 'Anda tidak dapat melanjutkan ke Bagian berikutnya sebelum membuka pembahasan dan mencentang kedua kotak konfirmasi (✓ Memahami & ✓ Mencatat) pada bagian sebelumnya.', style: 'color:#78350f' })
          ])
        ])
      ]));
    }
    
    d.bagian.forEach(function (b, i) {
      var prevOk = i === 0 || d.bagian[i - 1].status === 'Selesai';
      var isWajibBaca = b.status === 'Menunggu Pembahasan';
      var lbl = b.status === 'Selesai' ? 'Lihat Pembahasan' : (isWajibBaca ? 'Buka Pembahasan →' : (b.status === 'Berjalan' ? 'Lanjutkan' : 'Mulai'));
      var btn = h('button', { class: 'pri', text: lbl, onclick: function () { mintaPin(b.bagian); } });
      btn.disabled = !prevOk;
      var ket = b.status === 'Selesai' ? 'Skor ' + b.skor : (isWajibBaca ? 'Wajib Baca Pembahasan' : b.status);
      var badgeClass = 'badge' + (b.status === 'Selesai' ? ' ok' : (isWajibBaca ? ' warn' : ''));
      box.appendChild(h('div', { class: 'card' }, [
        h('div', { class: 'row' }, [h('b', { text: 'Bagian ' + b.bagian }), h('span', { class: badgeClass, text: ket }), h('span', { class: 'sp' }), btn])
      ]));
    });
  }).catch(function (e) { $('d-bagian').textContent = e.message; });
}

// ---------- PIN tiap bagian ----------
function mintaPin(bag) {
  S.bag = bag;
  $('pin-j').textContent = 'Verifikasi PIN - Bagian ' + bag;
  $('pin').value = ''; $('pin-err').textContent = '';
  $('m-pin').classList.add('on');
  $('pin').focus();
}

function kirimPin() {
  var pin = $('pin').value.trim();
  if (!/^[0-9]{8}$/.test(pin)) { $('pin-err').textContent = 'PIN harus 8 digit angka (ddmmyyyy).'; return; }
  $('pin-ok').disabled = true; $('pin-err').textContent = '';
  api({ action: 'mulai', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, pin: pin }).then(function (d) {
    $('m-pin').classList.remove('on');
    S.token = d.token;
    if (d.selesai || d.menunggu) {
      S.review = d.review; S.ridx = 0; S.bahasMode = !!d.selesai;
      if (d.menunggu) mulaiHb('Membaca Pembahasan');
      tampilBahas(d.skor);
    } else {
      S.soal = d.soal; S.idx = 0; S.jawab = {}; S.bahasMode = false;
      if (d.waktu && d.waktu.pesan) alert(d.waktu.pesan);
      mulaiHb('Sedang Mengerjakan');
      tampilSoal();
    }
  }).catch(function (e) { $('pin-err').textContent = e.message; })
    .then(function () { $('pin-ok').disabled = false; });
}

// ---------- Heartbeat ----------
function mulaiHb(status) {
  S.hbStatus = status;
  if (S.hb) clearInterval(S.hb);
  kirimHb();
  S.hb = setInterval(kirimHb, 30000);
}
function kirimHb() {
  if (!S.token) return;
  api({ action: 'heartbeat', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, status: S.hbStatus, soal_ke: S.idx + 1 }).catch(function () {});
}
function stopHb() { if (S.hb) clearInterval(S.hb); S.hb = null; }

// ---------- Soal ----------
function setTeks(el, teks) { el.textContent = teks || ''; math(el); }

function tampilSoal() {
  show('v-soal');
  var q = S.soal[S.idx], n = S.soal.length;
  $('s-judul').textContent = 'Bagian ' + S.bag;
  $('s-no').textContent = 'Soal ' + (S.idx + 1) + ' / ' + n;
  $('s-bar').style.width = ((S.idx + 1) / n * 100) + '%';
  $('s-err').textContent = '';
  var ki = $('s-kisi'); ki.classList.toggle('hide', !q.kisi); ki.textContent = ''; if (q.kisi) { ki.appendChild(h('b', { text: 'Kisi-kisi: ' })); ki.appendChild(document.createTextNode(q.kisi)); }
  setTeks($('s-tanya'), q.pertanyaan);
  var im = $('s-img'); im.innerHTML = '';
  if (q.gambar) im.appendChild(h('img', { class: 'soalimg', src: imgUrl(q.gambar), alt: 'Gambar soal ' + q.no }));
  var j = $('s-jawab'); j.innerHTML = '';
  if (q.tipe === 'CHECKBOX') {
    S.jawab[q.id] = S.jawab[q.id] || [];
    j.appendChild(h('div', { class: 'mut', text: 'Pilih semua jawaban yang benar (boleh lebih dari satu).' }));
    q.opsi.forEach(function (o) {
      var chk = h('input', { type: 'checkbox' });
      chk.checked = S.jawab[q.id].indexOf(o.k) >= 0;
      var lbl = h('span', { text: o.k + '. ' + o.t });
      var wrap = h('label', { class: 'chkopsi' + (chk.checked ? ' sel' : '') }, [chk, lbl]);
      chk.onchange = function () {
        var arr = (S.jawab[q.id] || []).filter(function (x) { return x !== o.k; });
        if (chk.checked) arr.push(o.k);
        S.jawab[q.id] = arr.sort();
        wrap.classList.toggle('sel', chk.checked);
      };
      j.appendChild(wrap);
      math(lbl);
    });
  } else if (q.tipe === 'BENAR_SALAH') {
    S.jawab[q.id] = S.jawab[q.id] || {};
    var tb = h('table', { class: 'tbs' });
    tb.appendChild(h('tr', {}, [h('th', { text: 'Pernyataan' }), h('th', { text: 'Benar' }), h('th', { text: 'Salah' })]));
    q.pernyataan.forEach(function (p) {
      var nm = 'bs-' + q.id + '-' + p.id, cur = S.jawab[q.id][p.id];
      var rb = h('input', { type: 'radio', name: nm }), rs = h('input', { type: 'radio', name: nm });
      rb.checked = cur === 'B'; rs.checked = cur === 'S';
      rb.onchange = function () { if (rb.checked) S.jawab[q.id][p.id] = 'B'; };
      rs.onchange = function () { if (rs.checked) S.jawab[q.id][p.id] = 'S'; };
      var tt = h('td', { text: p.t });
      tb.appendChild(h('tr', {}, [tt, h('td', { class: 'c' }, [rb]), h('td', { class: 'c' }, [rs])]));
      math(tt);
    });
    j.appendChild(tb);
  } else if (q.tipe === 'URAIAN') {
    S.jawab[q.id] = S.jawab[q.id] || {};
    q.langkah.forEach(function (l) {
      var inp;
      if (l.tipe === 'pilih') {
        inp = h('select', {}, [h('option', { value: '', text: '- pilih -' })].concat(l.opsi.map(function (o) { var t = (typeof o === 'object') ? (o.t || o.k) : o, v = (typeof o === 'object') ? (o.k || o.t) : o; return h('option', { value: v, text: t }); })));
      } else {
        inp = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off' });
      }
      inp.value = S.jawab[q.id][l.id] || '';
      inp.oninput = inp.onchange = function () { S.jawab[q.id][l.id] = inp.value; };
      var lab = h('label', { text: l.label });
      j.appendChild(h('div', { class: 'langkah' }, [lab, inp]));
      math(lab);
    });
  } else {
    q.opsi.forEach(function (o) {
      var b = h('button', { class: 'opsi' + (S.jawab[q.id] === o.k ? ' sel' : ''), text: o.k + '. ' + o.t });
      b.onclick = function () { S.jawab[q.id] = o.k; tampilSoal(); };
      j.appendChild(b);
      math(b);
    });
  }
  $('b-sblm').disabled = S.idx === 0;
  $('b-lanjut').textContent = S.idx === n - 1 ? 'Kirim Bagian \u2713' : 'Berikutnya \u2192';
  S.hbStatus = 'Sedang Mengerjakan';
}

function lanjutSoal() {
  var n = S.soal.length;
  if (S.idx < n - 1) { S.idx++; tampilSoal(); return; }
  var kosong = S.soal.filter(function (q) {
    var a = S.jawab[q.id];
    if (q.tipe === 'CHECKBOX') return !a || !a.length;
    if (q.tipe === 'BENAR_SALAH') return !a || q.pernyataan.some(function (p) { return !a[p.id]; });
    if (q.tipe === 'URAIAN') return !a || !Object.keys(a).some(function (k) { return String(a[k]).trim() !== ''; });
    return !a;
  }).length;
  var msg = (kosong ? kosong + ' soal belum dijawab. ' : '') + 'Kirim jawaban Bagian ' + S.bag + '? Setelah dikirim tidak bisa diubah.';
  if (!confirm(msg)) return;
  $('b-lanjut').disabled = true;
  api({ action: 'kirim', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, jawaban: S.jawab }).then(function (d) {
    S.review = d.review; S.ridx = 0; S.bahasMode = false;
    mulaiHb('Membaca Pembahasan');
    tampilBahas(d.skor);
  }).catch(function (e) { $('s-err').textContent = e.message; })
    .then(function () { $('b-lanjut').disabled = false; });
}

// ---------- Pembahasan ----------
function tampilBahas(skor) {
  if (skor !== undefined) S.skor = skor;
  show('v-bahas');
  var r = S.review[S.ridx], n = S.review.length, q = r.soal;
  $('p-judul').textContent = 'Pembahasan Bagian ' + S.bag + ' - Soal ' + (S.ridx + 1) + ' / ' + n;
  $('p-skor').textContent = 'Skor Bagian: ' + S.skor;
  $('p-bar').style.width = ((S.ridx + 1) / n * 100) + '%';
  var box = $('p-isi'); box.innerHTML = '';
  if (q.kisi) { var ki = h('div', { class: 'kisi' }); ki.appendChild(h('b', { text: 'Kisi-kisi: ' })); ki.appendChild(document.createTextNode(q.kisi)); box.appendChild(ki); }
  var tq = h('div', { class: 'mb', text: q.pertanyaan }); box.appendChild(tq); math(tq);
  if (q.gambar) box.appendChild(h('img', { class: 'soalimg', src: imgUrl(q.gambar), alt: 'Gambar soal' }));
  var hs = r.hasil;
  if (q.tipe === 'CHECKBOX') {
    var kn = hs.kunci || [], jw = hs.jawab || [];
    q.opsi.forEach(function (o) {
      var inK = kn.indexOf(o.k) >= 0, inJ = jw.indexOf(o.k) >= 0;
      var t = h('div', { class: 'opsi' + (inK ? ' benar' : (inJ ? ' salah' : '')), text: o.k + '. ' + o.t + (inJ ? '   (dipilih)' : '') + (inK ? '   (kunci)' : '') });
      box.appendChild(t); math(t);
    });
  } else if (q.tipe === 'BENAR_SALAH') {
    (hs.pernyataan || []).forEach(function (p) {
      var t = h('div', { class: 'opsi ' + (p.benar ? 'benar' : 'salah'), text: p.t + ' | Jawabanmu: ' + (p.jawab === '' ? '(kosong)' : (p.jawab === 'B' ? 'Benar' : 'Salah')) + ' | Kunci: ' + (p.kunci === 'B' ? 'Benar' : 'Salah') });
      box.appendChild(t); math(t);
    });
  } else if (q.tipe === 'URAIAN') {
    (hs.langkah || []).forEach(function (l) {
      var t = h('div', { class: 'opsi ' + (l.benar ? 'benar' : 'salah'), text: l.label + ' | Jawabanmu: ' + (l.jawab === '' ? '(kosong)' : l.jawab) + ' | Kunci: ' + l.kunci });
      box.appendChild(t); math(t);
    });
  } else {
    q.opsi.forEach(function (o) {
      var cls = 'opsi' + (o.k === hs.kunci ? ' benar' : (o.k === hs.jawab ? ' salah' : ''));
      var t = h('div', { class: cls, text: o.k + '. ' + o.t + (o.k === hs.jawab ? '   (jawabanmu)' : '') + (o.k === hs.kunci ? '   (kunci)' : '') });
      box.appendChild(t); math(t);
    });
  }
  var pb = h('div', { class: 'bahas' }); pb.appendChild(h('b', { text: 'Pembahasan:' }));
  var pt = h('div', { class: 'mb', text: r.pembahasan }); pb.appendChild(pt); box.appendChild(pb); math(pt);
  $('c1').checked = false; $('c2').checked = false;
  $('p-lanjut').disabled = true;
  $('p-sblm').disabled = S.ridx === 0;
  $('p-lanjut').textContent = S.ridx === n - 1 ? 'Selesai Bagian \u2713' : 'Berikutnya \u2192';
}

function cekBahas() { $('p-lanjut').disabled = !($('c1').checked && $('c2').checked); }

function lanjutBahas() {
  if (S.ridx < S.review.length - 1) { S.ridx++; tampilBahas(); return; }
  if (S.bag === S.info.bagian.length && !S.bahasMode) { /* bagian terakhir selesai */ }
  kirimHbAkhir();
}

function kirimHbAkhir() {
  S.hbStatus = 'Selesai';
  $('p-lanjut').disabled = true;
  api({ action: 'selesaiPembahasan', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, soal_ke: S.review.length })
    .then(function () { stopHb(); S.token = ''; muatDash(); })
    .catch(function (e) { alert(e.message); $('p-lanjut').disabled = false; });
}

// ---------- Mode verifikasi guru (tanpa PIN di URL; tidak menulis Hasil/Monitoring) ----------
var G = { token: '', kode: '', bag: 1, data: null, ni: 0, si: {}, klik: [] };

function guruToken() {
  var t = '';
  try { t = sessionStorage.getItem('guru_token') || sessionStorage.getItem('adm_token') || ''; } catch (e) {}
  return t;
}

function bukaModalGuru(pesan) {
  $('g-pin').value = ''; $('g-pin-err').textContent = pesan || '';
  $('m-guru').classList.add('on');
  $('g-pin').focus();
}

function loginGuru() {
  var pin = $('g-pin').value.trim();
  if (!pin) { $('g-pin-err').textContent = 'Masukkan PIN admin.'; return; }
  $('g-pin-ok').disabled = true; $('g-pin-err').textContent = '';
  api({ action: 'admin_login', pin: pin }).then(function (d) {
    $('g-pin').value = '';
    try { sessionStorage.setItem('guru_token', d.token); } catch (e) {}
    $('m-guru').classList.remove('on');
    masukGuru(d.token);
  }).catch(function (e) { $('g-pin-err').textContent = e.message; })
    .then(function () { $('g-pin-ok').disabled = false; });
}

function masukGuru(token) {
  G.token = token;
  stopHb(); S.token = '';
  $('banner').classList.add('hide');
  document.body.classList.add('modeguru');
  show('v-guru');
  muatGuru(1);
}

function keluarGuru() {
  G.token = '';
  try { sessionStorage.removeItem('guru_token'); } catch (e) {}
  document.body.classList.remove('modeguru');
  location.href = location.pathname;
}

function muatGuru(bag) {
  $('g-isi').textContent = 'Memuat...'; $('g-err').textContent = '';
  api({ action: 'guru_bagian', token: G.token, bagian: bag, kode: G.kode }).then(function (d) {
    G.data = d; G.bag = bag; G.ni = 0; G.si = {};
    renderGuru();
  }).catch(function (e) {
    if (/Sesi admin berakhir/.test(e.message)) {
      try { sessionStorage.removeItem('guru_token'); sessionStorage.removeItem('adm_token'); } catch (x) {}
      G.token = '';
      bukaModalGuru('Sesi berakhir. Masukkan PIN admin lagi.');
    } else { $('g-isi').textContent = ''; $('g-err').textContent = e.message; }
  });
}

function renderGuru() {
  var d = G.data, nomor = d.nomor;
  var nb = $('g-bag'); nb.innerHTML = '';
  for (var b = 1; b <= d.jumlah_bagian; b++) {
    (function (x) { nb.appendChild(h('button', { class: 'gtab' + (x === G.bag ? ' on' : ''), text: 'Bagian ' + x, onclick: function () { muatGuru(x); } })); })(b);
  }
  if (S.cfg && S.cfg.paket && S.cfg.paket.length > 1) {
    nb.appendChild(h('span', { class: 'mut', text: ' | Paket: ' }));
    S.cfg.paket.forEach(function (p) {
      nb.appendChild(h('button', { class: 'gtab' + (p.kode === d.kode ? ' on' : ''), text: p.kode, onclick: function () { G.kode = p.kode; muatGuru(1); } }));
    });
  }
  var sel = $('g-no'); sel.innerHTML = '';
  nomor.forEach(function (n, i) { sel.appendChild(h('option', { value: String(i), text: 'No. ' + n.no })); });
  if (!nomor.length) { $('g-isi').textContent = 'Tidak ada soal pada bagian ini.'; $('g-seed').innerHTML = ''; $('g-info').textContent = ''; return; }
  sel.value = String(G.ni);
  var n = nomor[G.ni], si = G.si[G.ni] || 0;
  $('g-info').textContent = n.seeds.length + ' seed | nomor ' + (G.ni + 1) + ' / ' + nomor.length;
  var st = $('g-seed'); st.innerHTML = '';
  n.seeds.forEach(function (s, i) {
    st.appendChild(h('button', { class: 'gtab' + (i === si ? ' on' : ''), text: 'Seed ' + s.seed, onclick: function () { G.si[G.ni] = i; renderGuru(); } }));
  });
  $('g-prev').disabled = G.ni === 0;
  $('g-next').disabled = G.ni >= nomor.length - 1;
  renderSeedGuru(n.seeds[si]);
}

function renderSeedGuru(s) {
  var box = $('g-isi'); box.innerHTML = '';
  box.appendChild(h('div', { class: 'mut', text: 'ID soal: ' + s.id + ' | Tipe: ' + s.tipe + (s.tingkat ? ' | Tingkat: ' + s.tingkat : '') }));
  if (s.kisi) { var ki = h('div', { class: 'kisi' }); ki.appendChild(h('b', { text: 'Kisi-kisi: ' })); ki.appendChild(document.createTextNode(s.kisi)); box.appendChild(ki); }
  var tq = h('div', { class: 'mb', text: s.pertanyaan }); box.appendChild(tq); math(tq);
  if (s.gambar) {
    box.appendChild(h('img', { class: 'soalimg', src: imgUrl(s.gambar), alt: 'Gambar ' + s.gambar }));
    box.appendChild(h('div', { class: 'mut', text: 'File gambar: ' + s.gambar }));
  }
  if (s.tipe === 'CHECKBOX') {
    var kk = String(s.kunci || '').split(',');
    (s.opsi || []).forEach(function (o) {
      var ok = kk.indexOf(o.k) >= 0;
      var t = h('div', { class: 'opsi' + (ok ? ' benar' : ''), text: o.k + '. ' + o.t }, ok ? [h('span', { class: 'kbadge', text: 'Kunci' })] : []);
      box.appendChild(t); math(t);
    });
  } else if (s.tipe === 'BENAR_SALAH') {
    (s.pernyataan || []).forEach(function (p) {
      var t = h('div', { class: 'opsi benar', text: p.t }, [h('span', { class: 'kbadge', text: p.k ? 'Benar' : 'Salah' })]);
      box.appendChild(t); math(t);
    });
  } else if (s.tipe === 'URAIAN') {
    (s.langkah || []).forEach(function (l) {
      var teks = l.label + ' | Kunci: ' + l.kunci;
      if (l.tipe === 'pilih' && l.opsi) teks += ' | Pilihan: ' + l.opsi.map(function (o) { return (typeof o === 'object') ? (o.t || o.k) : o; }).join(' / ');
      var t = h('div', { class: 'opsi benar', text: teks }, [h('span', { class: 'kbadge', text: 'Kunci' })]);
      box.appendChild(t); math(t);
    });
  } else {
    (s.opsi || []).forEach(function (o) {
      var ok = o.k === s.kunci;
      var kids = ok ? [h('span', { class: 'kbadge', text: 'Kunci Jawaban' })] : [];
      var t = h('div', { class: 'opsi' + (ok ? ' benar' : ''), text: o.k + '. ' + o.t }, kids);
      box.appendChild(t); math(t);
    });
  }
  var pb = h('div', { class: 'bahas' }); pb.appendChild(h('b', { text: 'Pembahasan:' }));
  var pt = h('div', { class: 'mb', text: s.pembahasan }); pb.appendChild(pt); box.appendChild(pb); math(pt);
}

$('jdl').onclick = function () {
  var now = Date.now();
  G.klik = G.klik.filter(function (t) { return now - t <= 3000; });
  G.klik.push(now);
  if (G.klik.length >= 5) { G.klik = []; bukaModalGuru(); }
};
$('g-pin-ok').onclick = loginGuru;
$('g-pin').onkeydown = function (e) { if (e.key === 'Enter') loginGuru(); };
$('g-pin-batal').onclick = function () { $('m-guru').classList.remove('on'); };
$('g-keluar').onclick = keluarGuru;
$('g-no').onchange = function () { G.ni = Number($('g-no').value) || 0; renderGuru(); };
$('g-prev').onclick = function () { if (G.ni > 0) { G.ni--; renderGuru(); } };
$('g-next').onclick = function () { if (G.data && G.ni < G.data.nomor.length - 1) { G.ni++; renderGuru(); } };

function pulihGuru() {
  if (!/[?&]mode=guru(&|$)/.test(location.search)) return;
  var t = guruToken();
  if (t) masukGuru(t); else bukaModalGuru();
}

// ---------- Pasang event ----------
$('b-kembali-kelas').onclick = function () { show('v-kelas'); };
$('b-prev').onclick = function () { if (S.hal > 0) { S.hal--; renderNama(); } };
$('b-next').onclick = function () { S.hal++; renderNama(); };
$('b-ganti').onclick = function () { stopHb(); S.token = ''; show('v-nama'); };
$('pin-batal').onclick = function () { $('m-pin').classList.remove('on'); };
$('pin-ok').onclick = kirimPin;
$('pin').onkeydown = function (e) { if (e.key === 'Enter') kirimPin(); };
$('b-sblm').onclick = function () { if (S.idx > 0) { S.idx--; tampilSoal(); } };
$('b-lanjut').onclick = lanjutSoal;
$('c1').onchange = $('c2').onchange = cekBahas;
$('p-sblm').onclick = function () { if (S.ridx > 0) { S.ridx--; tampilBahas(); } };
$('p-lanjut').onclick = lanjutBahas;

init();
pulihGuru();
