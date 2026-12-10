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
  ['v-kelas', 'v-nama', 'v-dash', 'v-soal', 'v-bahas'].forEach(function (v) { $(v).classList.toggle('hide', v !== id); });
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
  muatDash();
}

function muatDash() {
  show('v-dash');
  $('d-nama').textContent = S.siswa.nama;
  $('d-info').textContent = 'Kelas ' + S.siswa.kls + ' | Ruang ' + S.siswa.ruang;
  $('d-bagian').textContent = 'Memuat...';
  api({ action: 'siswa_info', nipd: S.siswa.nipd }).then(function (d) {
    S.info = d;
    $('d-info').textContent = 'NISN ' + d.siswa.nisn + ' | No. Peserta ' + d.siswa.no_peserta + ' | Kelas ' + d.siswa.kls + ' | Ruang ' + d.siswa.ruang;
    $('d-pen').textContent = d.penilaian.nama;
    var box = $('d-bagian'); box.innerHTML = '';
    d.bagian.forEach(function (b, i) {
      var prevOk = i === 0 || d.bagian[i - 1].status === 'Selesai';
      var lbl = b.status === 'Selesai' ? 'Lihat Pembahasan' : (b.status === 'Berjalan' ? 'Lanjutkan' : 'Mulai');
      var btn = h('button', { class: 'pri', text: lbl, onclick: function () { mintaPin(b.bagian); } });
      btn.disabled = !prevOk;
      var ket = b.status === 'Selesai' ? 'Skor ' + b.skor : b.status;
      box.appendChild(h('div', { class: 'card' }, [
        h('div', { class: 'row' }, [h('b', { text: 'Bagian ' + b.bagian }), h('span', { class: 'badge' + (b.status === 'Selesai' ? ' ok' : ''), text: ket }), h('span', { class: 'sp' }), btn])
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
  api({ action: 'mulai', nipd: S.siswa.nipd, bagian: S.bag, pin: pin }).then(function (d) {
    $('m-pin').classList.remove('on');
    S.token = d.token;
    if (d.selesai) { S.review = d.review; S.ridx = 0; S.bahasMode = true; tampilBahas(d.skor); }
    else { S.soal = d.soal; S.idx = 0; S.jawab = {}; S.bahasMode = false; if (d.waktu && d.waktu.pesan) alert(d.waktu.pesan); mulaiHb('Sedang Mengerjakan'); tampilSoal(); }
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
  api({ action: 'heartbeat', nipd: S.siswa.nipd, bagian: S.bag, token: S.token, status: S.hbStatus, soal_ke: S.idx + 1 }).catch(function () {});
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
  if (q.tipe === 'URAIAN') {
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
    if (q.tipe === 'URAIAN') return !a || !Object.keys(a).some(function (k) { return String(a[k]).trim() !== ''; });
    return !a;
  }).length;
  var msg = (kosong ? kosong + ' soal belum dijawab. ' : '') + 'Kirim jawaban Bagian ' + S.bag + '? Setelah dikirim tidak bisa diubah.';
  if (!confirm(msg)) return;
  $('b-lanjut').disabled = true;
  api({ action: 'kirim', nipd: S.siswa.nipd, bagian: S.bag, token: S.token, jawaban: S.jawab }).then(function (d) {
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
  if (q.tipe === 'URAIAN') {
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
  api({ action: 'heartbeat', nipd: S.siswa.nipd, bagian: S.bag, token: S.token, status: 'Selesai', soal_ke: S.review.length }).catch(function () {})
    .then(function () { stopHb(); S.token = ''; muatDash(); });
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
