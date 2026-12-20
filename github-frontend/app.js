/* Penilaian MTK Online - Frontend siswa dengan 5 Fitur Baru */
var API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

var S = {
  cfg: null, kelas: '', daftar: [], hal: 0, per: 10,
  siswa: null, info: null, bag: 0, pin: '',
  soal: [], idx: 0, jawab: {}, jawabanAwal: {}, token: '', review: [], ridx: 0, hb: null, bahasMode: false
};
var AC = { aktif: false, pelanggaran: 0, fullscreenAsked: false };
var $ = function (id) { return document.getElementById(id); };

function api(req) {
  return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req) })
    .then(function (r) { return r.json(); })
    .then(function (d) { 
      if (!d.ok) {
        var err = d.error || 'Terjadi kesalahan.';
        // Deteksi sesi expired
        if (/sesi tidak valid|sesi berakhir|masukkan pin kembali/i.test(err)) {
          return handleSessionExpired(req);
        }
        throw new Error(err);
      }
      return d; 
    });
}

// Handle session expired: hapus token lama, minta PIN, retry request
function handleSessionExpired(originalReq) {
  if (!S.siswa || !S.siswa.nipd) {
    throw new Error('Sesi tidak valid atau berakhir. Silakan login ulang.');
  }
  
  // Hapus token lama
  try {
    sessionStorage.removeItem('login_' + S.siswa.nipd);
  } catch (e) {}
  
  // Tampilkan modal PIN
  return mintaPin().then(function (token) {
    if (!token) {
      throw new Error('PIN tidak valid atau dibatalkan.');
    }
    
    // Update token di originalReq jika ada
    if (originalReq.token !== undefined) {
      originalReq.token = token;
    }
    
    // Retry original request dengan token baru
    return fetch(API_URL, { 
      method: 'POST', 
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, 
      body: JSON.stringify(originalReq) 
    })
      .then(function (r) { return r.json(); })
      .then(function (d) { 
        if (!d.ok) throw new Error(d.error || 'Terjadi kesalahan.'); 
        return d; 
      });
  });
}

// ========== Toast & Modal ==========
var Toast = (function () {
  var container = null;
  function init() {
    if (container) return;
    container = $('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
  }
  function show(msg, type, dur) {
    init();
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type || 'info');
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(function () { toast.classList.add('on'); }, 10);
    setTimeout(function () {
      toast.classList.remove('on');
      setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 220);
    }, dur || 3500);
  }
  return {
    success: function (m, d) { show(m, 'success', d); },
    info: function (m, d) { show(m, 'info', d); },
    warning: function (m, d) { show(m, 'warning', d); },
    error: function (m, d) { show(m, 'error', d); }
  };
})();

function showConfirm(title, message, opts) {
  return new Promise(function (resolve) {
    opts = opts || {};
    var overlay = document.createElement('div');
    overlay.className = 'cmodal';
    var card = document.createElement('div');
    card.className = 'ccard';
    var h3 = document.createElement('h3');
    h3.textContent = title;
    var p = document.createElement('p');
    p.textContent = message;
    var row = document.createElement('div');
    row.className = 'row';
    row.style.marginTop = '16px';
    var btnC = document.createElement('button');
    btnC.textContent = opts.cancelText || 'Batal';
    btnC.onclick = function () { close(false); };
    var sp = document.createElement('span');
    sp.className = 'sp';
    var btnOk = document.createElement('button');
    btnOk.className = opts.okDanger ? 'pri' : 'pri';
    if (opts.okDanger) btnOk.style.cssText = 'background:#dc2626;border-color:#dc2626';
    btnOk.textContent = opts.okText || 'OK';
    btnOk.onclick = function () { close(true); };
    row.appendChild(btnC);
    row.appendChild(sp);
    row.appendChild(btnOk);
    card.appendChild(h3);
    card.appendChild(p);
    card.appendChild(row);
    overlay.appendChild(card);
    overlay.onclick = function (e) { if (e.target === overlay) close(false); };
    document.body.appendChild(overlay);
    setTimeout(function () { overlay.classList.add('on'); btnOk.focus(); }, 10);
    function close(result) {
      overlay.classList.remove('on');
      setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); resolve(result); }, 180);
    }
  });
}

// ========== Helper ==========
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

// ========== Awal ==========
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
    Toast.error('Gagal memuat: ' + e.message);
    $('kelas').textContent = 'Gagal memuat: ' + e.message + ' (periksa API_URL di app.js)';
  });
}

function pilihKelas(k) {
  S.kelas = k; S.hal = 0;
  $('daftar').textContent = 'Memuat...';
  show('v-nama');
  $('j-nama').textContent = 'Kelas ' + k + ' - Pilih Nama';
  api({ action: 'siswa_list', kelas: k }).then(function (d) { S.daftar = d.siswa; renderNama(); })
    .catch(function (e) { $('daftar').textContent = e.message; Toast.error(e.message); });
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

// ========== PIN Masuk Siswa ==========
function pilihSiswa(s) {
  S.siswa = s;
  var loginToken = '';
  try { loginToken = sessionStorage.getItem('login_' + s.nipd) || ''; } catch (e) {}
  if (loginToken) {
    S.kode = '';
    muatDash();
  } else {
    bukaModalPinMasuk(s);
  }
}

function bukaModalPinMasuk(s) {
  $('login-judul').textContent = 'PIN Masuk - ' + s.nama;
  $('login-pin').value = '';
  $('login-err').textContent = '';
  $('m-login-siswa').classList.add('on');
  $('login-pin').focus();
}

function kirimPinMasuk() {
  var pin = $('login-pin').value.trim();
  if (!/^[0-9]{8}$/.test(pin)) { $('login-err').textContent = 'PIN harus 8 digit angka (ddmmyyyy).'; return; }
  $('login-ok').disabled = true; $('login-err').textContent = '';
  api({ action: 'login_siswa', nipd: S.siswa.nipd, pin: pin }).then(function (d) {
    try { sessionStorage.setItem('login_' + S.siswa.nipd, d.token); } catch (e) {}
    $('m-login-siswa').classList.remove('on');
    S.kode = '';
    Toast.success('Selamat datang, ' + d.nama + '!');
    muatDash();
  }).catch(function (e) { $('login-err').textContent = e.message; })
    .then(function () { $('login-ok').disabled = false; });
}

// ========== Dashboard dengan Badge Status ==========
function muatDash() {
  show('v-dash');
  $('d-nama').textContent = S.siswa.nama;
  $('d-info').textContent = 'Kelas ' + S.siswa.kls + ' | Ruang ' + S.siswa.ruang;
  $('d-bagian').textContent = 'Memuat...';
  api({ action: 'siswa_info', nipd: S.siswa.nipd, kode: S.kode }).then(function (d) {
    S.info = d;
    
    // Init tabs setelah S.info tersedia
    tabsInit_();
    
    $('d-info').textContent = 'NISN ' + d.siswa.nisn + ' | No. Peserta ' + d.siswa.no_peserta + ' | Kelas ' + d.siswa.kls + ' | Ruang ' + d.siswa.ruang;
    $('d-pen').textContent = d.penilaian.nama;
    var box = $('d-bagian'); box.innerHTML = '';
    S.kode = d.penilaian.kode;
    if (d.paket && d.paket.length > 1) {
      var pk = h('div', { class: 'row', style: 'margin-bottom:12px' }, [h('b', { text: 'Penilaian: ' })]);
      d.paket.forEach(function (p) {
        var bp = h('button', { class: 'gtab' + (p.kode === S.kode ? ' on' : ''), text: p.nama + (p.terkunci ? ' (terkunci)' : '') });
        bp.onclick = function () {
          if (p.terkunci) { Toast.warning(p.pesan_kunci || 'Penilaian ini belum dapat dibuka.'); return; }
          S.kode = p.kode; muatDash();
        };
        pk.appendChild(bp);
      });
      box.appendChild(pk);
    }
    
    // Badge Status Info
    if (d.status_info && d.status_info.length > 0) {
      d.status_info.forEach(function (st) {
        var badge = h('div', { class: 'status-badge st-t' + (st.tipe || 2), text: st.pesan });
        box.appendChild(badge);
      });
    }
    
    // Info Lock Config (dari global config)
    if (S.cfg && S.cfg.lock_config) {
      var lc = S.cfg.lock_config;
      if (lc.lock_enabled) {
        var lockMsg = '';
        if (lc.auto_unlock_enabled) {
          lockMsg = 'Mode Pengawas Aktif: Pelanggaran bertahap (6×, +4×, +2×) akan mengunci ujian selama ' + lc.waktu_auto_unlock + ' menit. Penguncian ke-4 (+2×) dan seterusnya hanya dapat dibuka manual oleh Guru.';
        } else {
          lockMsg = 'Mode Pengawas Aktif: Pelanggaran bertahap (6×, +4×, +2×) akan mengunci ujian dan hanya dapat dibuka oleh Guru/Admin.';
        }
        var lockBanner = h('div', { class: 'card', style: 'background:#f0f9ff;border:2px solid #3b82f6;margin-bottom:16px' });
        lockBanner.appendChild(h('div', { style: 'display:flex;align-items:center;gap:8px' }, [
          h('span', { text: '🛡️', style: 'font-size:1.5rem' }),
          h('div', { text: lockMsg, style: 'color:#1e40af;line-height:1.5;font-size:0.95rem' })
        ]));
        box.appendChild(lockBanner);
      } else {
        var monitorBanner = h('div', { class: 'card', style: 'background:#f0fdf4;border:1px solid #86efac;margin-bottom:16px' });
        monitorBanner.appendChild(h('div', { style: 'display:flex;align-items:center;gap:8px' }, [
          h('span', { text: 'ℹ️', style: 'font-size:1.3rem' }),
          h('div', { text: 'Mode Pemantauan Aktivitas Aktif (aktivitas pindah tab tetap tercatat di laporan guru).', style: 'color:#166534;font-size:0.9rem' })
        ]));
        box.appendChild(monitorBanner);
      }
    }
    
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
      var skorText = (typeof b.skor === 'number' && !isNaN(b.skor)) ? b.skor.toFixed(2) : '0';
      var ket = b.status === 'Selesai' ? 'Skor ' + skorText : (isWajibBaca ? 'Wajib Baca Pembahasan' : b.status);
      var badgeClass = 'badge' + (b.status === 'Selesai' ? ' ok' : (isWajibBaca ? ' warn' : ''));
      
      // Info tambahan jika ada nilai tapi belum centang pembahasan
      var infoExtra = null;
      if (isWajibBaca) {
        infoExtra = h('p', { 
          text: '✓ Nilai sudah tersimpan. Silakan buka & centang pembahasan agar status menjadi Selesai dan Sertifikat Hasil dapat dibuka.', 
          style: 'color:#b45309;font-size:0.9rem;margin:8px 0 0 0;font-weight:500' 
        });
      }
      
      var cardContent = [
        h('div', { class: 'row' }, [h('b', { text: 'Bagian ' + b.bagian }), h('span', { class: badgeClass, text: ket }), h('span', { class: 'sp' }), btn])
      ];
      if (infoExtra) cardContent.push(infoExtra);
      
      box.appendChild(h('div', { class: 'card' }, cardContent));
    });
    
    // Tombol Sertifikat Hasil (jika semua bagian selesai)
    var semuaSelesai = d.bagian.every(function (b) { return b.status === 'Selesai'; });
    var adaMenunggu = d.bagian.some(function (b) { return b.status === 'Menunggu Pembahasan'; });
    
    if (semuaSelesai && d.bagian.length > 0) {
      var btnSertifikat = h('button', { 
        class: 'pri', 
        text: '🏆 Lihat Sertifikat Hasil', 
        style: 'width:100%;padding:16px;font-size:1.1rem;background:#16a34a;margin-top:16px',
        onclick: function () { muatSertifikat(); }
      });
      box.appendChild(btnSertifikat);
    } else if (adaMenunggu || d.bagian.some(function (b) { return b.status !== 'Selesai' && b.status !== 'Belum Dikerjakan'; })) {
      // Banner peringatan jika belum semua selesai
      var peringatan = h('div', { 
        class: 'status-badge st-t4',
        style: 'margin-top:16px;padding:16px;background:#fef3c7;border:2px solid #f59e0b;border-radius:12px'
      });
      peringatan.appendChild(h('div', { 
        text: '⚠️ Kamu belum menyelesaikan Pembahasan', 
        style: 'font-weight:700;color:#b45309;margin-bottom:8px;font-size:1.05rem' 
      }));
      peringatan.appendChild(h('div', { 
        text: 'Klik tombol "Buka Pembahasan" di bagian yang belum selesai untuk melihat sertifikat hasil.', 
        style: 'color:#92400e;line-height:1.5' 
      }));
      box.appendChild(peringatan);
    }
  }).catch(function (e) { $('d-bagian').textContent = e.message; Toast.error(e.message); });
}

// ========== Cek Tugas ==========
function loginToken_() {
  try { return sessionStorage.getItem('login_' + S.siswa.nipd) || ''; } catch (e) { return ''; }
}

function tabAktif_(which) {
  var t = which === 'tugas';
  $('tab-nilai').classList.toggle('on', !t);
  $('tab-tugas').classList.toggle('on', t);
  $('d-penp').classList.toggle('hide', t);
  $('d-bagian').classList.toggle('hide', t);
  $('d-tugas').classList.toggle('hide', !t);
}

function tabsInit_() {
  tabAktif_('nilai');
  $('tab-tugas').classList.add('hide');
  $('tab-nilai').onclick = function () { tabAktif_('nilai'); };
  $('tab-tugas').onclick = function () { tabAktif_('tugas'); muatTugas(); };
  
  // Tampilkan tab tugas jika cek_tugas_aktif dari siswaInfo
  if (S.info && S.info.cek_tugas_aktif) {
    $('tab-tugas').classList.remove('hide');
  }
}

function linkify_(el, teks) {
  String(teks || '').split(/(https?:\/\/[^\s]+)/g).forEach(function (part) {
    if (/^https?:\/\//.test(part)) {
      var a = h('a', { href: part, target: '_blank', rel: 'noopener noreferrer', text: part });
      el.appendChild(a);
    } else if (part) {
      el.appendChild(document.createTextNode(part));
    }
  });
}

function gredKelas_(g) { return 'tg-badge tg-' + (/^[ABCD]$/.test(g) ? g : 'C'); }

function muatTugas() {
  var box = $('d-tugas');
  box.innerHTML = '';
  box.appendChild(h('p', { class: 'mut', text: 'Memuat...' }));
  api({ action: 'cek_tugas', nipd: S.siswa.nipd, token: loginToken_() }).then(renderTugas)
    .catch(function (e) { box.innerHTML = ''; box.appendChild(h('p', { class: 'err', text: e.message })); Toast.error(e.message); });
}

function renderTugas(d) {
  var box = $('d-tugas');
  box.innerHTML = '';
  
  // Cek syarat: semua penilaian aktif harus selesai
  if (d.syarat_belum_terpenuhi) {
    var pesan = h('div', { class: 'card', style: 'background:#fef3c7;border:2px solid #f59e0b;padding:20px' });
    pesan.appendChild(h('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:12px' }, [
      h('span', { text: '🔒', style: 'font-size:2rem' }),
      h('div', {}, [
        h('h3', { text: 'Fitur Cek Nilai dan Tugas Belum Dapat Dibuka', style: 'margin:0 0 8px 0;color:#b45309' }),
        h('p', { text: 'Fitur ini baru dapat dibuka setelah kamu menyelesaikan seluruh penilaian yang aktif (beserta pembahasannya).', style: 'margin:0;color:#92400e;line-height:1.6' })
      ])
    ]));
    
    if (d.penilaian_belum_selesai && d.penilaian_belum_selesai.length > 0) {
      pesan.appendChild(h('div', { style: 'margin-top:12px;padding-top:12px;border-top:1px solid #fbbf24' }, [
        h('p', { text: 'Penilaian yang belum selesai:', style: 'margin:0 0 8px 0;font-weight:600;color:#78350f' }),
        h('ul', { style: 'margin:0;padding-left:20px;color:#92400e' }, 
          d.penilaian_belum_selesai.map(function(nama) {
            return h('li', { text: nama });
          })
        )
      ]));
    }
    
    pesan.appendChild(h('p', { text: 'Silakan tuntaskan semua penilaian terlebih dahulu, lalu buka kembali menu Cek Nilai dan Tugas.', style: 'margin:12px 0 0 0;color:#78350f;font-weight:500' }));
    box.appendChild(pesan);
    return;
  }
  
  if (!d.siap) {
    box.appendChild(h('div', { class: 'tg-soft', text: '\u23F3 Perhitungan dan perekapan nilai serta tugas kamu masih dalam proses oleh guru. Silakan cek kembali secara berkala.' }));
  } else {
    // Baris Kartu 1: Jumlah, Kelengkapan, Kualitas (3 kolom sejajar)
    var tugasRow = h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:16px' });
    
    // Kartu Jumlah Tugas
    var jmlCard = h('div', { class: 'card', style: 'background:linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);border:2px solid #f59e0b;padding:16px;text-align:center' });
    jmlCard.appendChild(h('div', { text: '📝 Jumlah Tugas', style: 'font-weight:600;margin-bottom:8px;color:#b45309' }));
    jmlCard.appendChild(h('div', { text: String(d.jml), style: 'font-size:2rem;font-weight:bold;color:#78350f;margin-bottom:4px' }));
    jmlCard.appendChild(h('div', { text: 'Tugas Dikerjakan', style: 'font-size:0.75rem;color:#b45309;opacity:0.8' }));
    tugasRow.appendChild(jmlCard);
    
    // Kartu Kelengkapan Tugas
    var kelengkapanCard = h('div', { class: 'card', style: 'background:linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);border:2px solid #0284c7;padding:16px;text-align:center' });
    kelengkapanCard.appendChild(h('div', { text: '✅ Kelengkapan', style: 'font-weight:600;margin-bottom:8px;color:#075985' }));
    kelengkapanCard.appendChild(h('div', {}, [
      h('span', { class: gredKelas_(d.tugas_gred), text: d.tugas_teks, style: 'font-size:0.9rem' })
    ]));
    kelengkapanCard.appendChild(h('div', { text: 'Status Tugas', style: 'font-size:0.75rem;color:#075985;opacity:0.8;margin-top:8px' }));
    tugasRow.appendChild(kelengkapanCard);
    
    // Kartu Kualitas Tugas
    var kualitasCard = h('div', { class: 'card', style: 'background:linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%);border:2px solid #9333ea;padding:16px;text-align:center' });
    kualitasCard.appendChild(h('div', { text: '⭐ Kualitas', style: 'font-weight:600;margin-bottom:8px;color:#6b21a8' }));
    kualitasCard.appendChild(h('div', {}, [
      h('span', { class: gredKelas_(d.kualitas_gred), text: d.kualitas_teks, style: 'font-size:0.9rem' })
    ]));
    kualitasCard.appendChild(h('div', { text: 'Kualitas Tugas', style: 'font-size:0.75rem;color:#6b21a8;opacity:0.8;margin-top:8px' }));
    tugasRow.appendChild(kualitasCard);
    
    box.appendChild(tugasRow);
    
    // Baris Kartu 2: PH dan Rapor (2 kolom sejajar)
    var nilaiRow = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px' });
    
    // Kartu PH
    var phCard = h('div', { class: 'card', style: 'background:linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%);border:2px solid #0ea5e9;padding:16px;text-align:center' });
    phCard.appendChild(h('div', { text: '📊 Rata-rata Penilaian Harian', style: 'font-weight:600;margin-bottom:8px;color:#0369a1' }));
    var phNilai = String(d.ph || '').trim();
    if (phNilai === '' || phNilai === '-') {
      phCard.appendChild(h('div', { text: '⏳ Masih dalam proses', style: 'font-size:1.1rem;color:#075985;margin-bottom:4px' }));
    } else {
      phCard.appendChild(h('div', { text: phNilai, style: 'font-size:2rem;font-weight:bold;color:#0c4a6e;margin-bottom:4px' }));
    }
    phCard.appendChild(h('div', { text: 'Dihitung manual oleh guru', style: 'font-size:0.75rem;color:#0369a1;opacity:0.8' }));
    nilaiRow.appendChild(phCard);
    
    // Kartu Rapor + Badge Status
    var raporCard = h('div', { class: 'card', style: 'background:linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);border:2px solid #16a34a;padding:16px;text-align:center' });
    raporCard.appendChild(h('div', { text: '🎓 Nilai Akhir Rapor', style: 'font-weight:600;margin-bottom:8px;color:#15803d' }));
    var raporNilai = String(d.rapor || '').trim();
    if (raporNilai === '' || raporNilai === '-') {
      raporCard.appendChild(h('div', { text: '⏳ Masih dalam proses', style: 'font-size:1.1rem;color:#166534;margin-bottom:4px' }));
    } else {
      raporCard.appendChild(h('div', { text: raporNilai, style: 'font-size:2rem;font-weight:bold;color:#14532d;margin-bottom:4px' }));
    }
    raporCard.appendChild(h('div', { text: 'Nilai akhir semester', style: 'font-size:0.75rem;color:#15803d;opacity:0.8' }));
    
    // Badge Status Rapor
    if (d.status_rapor_label) {
      var badgeStyle = '';
      if (d.status_rapor_kode === '1') {
        badgeStyle = 'background:#15803d;color:#fff;padding:6px 12px;border-radius:6px;font-size:0.75rem;font-weight:600;margin-top:8px;display:inline-block';
      } else if (d.status_rapor_kode === '2') {
        badgeStyle = 'background:#f59e0b;color:#fff;padding:6px 12px;border-radius:6px;font-size:0.75rem;font-weight:600;margin-top:8px;display:inline-block';
      } else if (d.status_rapor_kode === '3') {
        badgeStyle = 'background:#94a3b8;color:#fff;padding:6px 12px;border-radius:6px;font-size:0.75rem;font-weight:600;margin-top:8px;display:inline-block';
      }
      raporCard.appendChild(h('div', { text: d.status_rapor_label, style: badgeStyle }));
    }
    nilaiRow.appendChild(raporCard);
    
    box.appendChild(nilaiRow);
    
    // Baris Kartu 3: 2 Kartu Kecil Rata-rata Penilaian (PSAS_GANJIL_8 & PS_GANJIL_8)
    var penilaianRow = h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px' });
    
    // Kartu PSAS_GANJIL_8
    var psasCard = h('div', { class: 'card', style: 'background:#fef3c7;border:1px solid #fbbf24;padding:12px;text-align:center' });
    psasCard.appendChild(h('div', { text: d.psas_ganjil_8_nama || 'PSAS Ganjil 8', style: 'font-weight:600;font-size:0.85rem;margin-bottom:6px;color:#92400e' }));
    if (d.psas_ganjil_8 == null || d.psas_ganjil_8 === 0) {
      psasCard.appendChild(h('div', { text: 'Belum ada nilai', style: 'font-size:0.9rem;color:#78350f;font-style:italic' }));
    } else {
      psasCard.appendChild(h('div', { text: String(d.psas_ganjil_8), style: 'font-size:1.6rem;font-weight:bold;color:#78350f' }));
    }
    penilaianRow.appendChild(psasCard);
    
    // Kartu PS_GANJIL_8
    var psCard = h('div', { class: 'card', style: 'background:#e0e7ff;border:1px solid #818cf8;padding:12px;text-align:center' });
    psCard.appendChild(h('div', { text: d.ps_ganjil_8_nama || 'PS Ganjil 8', style: 'font-weight:600;font-size:0.85rem;margin-bottom:6px;color:#3730a3' }));
    if (d.ps_ganjil_8 == null || d.ps_ganjil_8 === 0) {
      psCard.appendChild(h('div', { text: 'Belum ada nilai', style: 'font-size:0.9rem;color:#4338ca;font-style:italic' }));
    } else {
      psCard.appendChild(h('div', { text: String(d.ps_ganjil_8), style: 'font-size:1.6rem;font-weight:bold;color:#4338ca' }));
    }
    penilaianRow.appendChild(psCard);
    
    box.appendChild(penilaianRow);
    
    // Tindak Lanjut
    if (d.tindak_lanjut) {
      var tl = h('div', { class: 'tg-soft' }, [h('b', { text: '📌 Tindak Lanjut Guru' }), h('br', {})]);
      linkify_(tl, d.tindak_lanjut);
      tl.style.whiteSpace = 'pre-line';
      box.appendChild(tl);
    }
    
    // Form Tanggapan/Upaya
    var up = h('div', { class: 'tg-row' });
    up.appendChild(h('b', { text: '📝 Tanggapan/Laporan Upaya kamu dari Tindak Lanjut' }));
    var isi = h('div', {});
    up.appendChild(isi);
    box.appendChild(up);
    var tampilFormUpaya = function (nilai) {
      isi.innerHTML = '';
      var ta = h('textarea', { class: 'tg-ta', maxlength: '1000', placeholder: 'Contoh: Saya telah melengkapi catatan bab 2 dan mengumpulkan ulang tugas...' });
      ta.value = nilai || '';
      var btn = h('button', { class: 'pri', type: 'button', text: 'Kirim Upaya', style: 'margin-top:8px' });
      btn.onclick = function () {
        var v = ta.value.trim();
        if (!v) { Toast.warning('Isi upaya terlebih dahulu.'); return; }
        btn.disabled = true;
        api({ action: 'simpan_upaya_tugas', nipd: S.siswa.nipd, token: loginToken_(), upaya: v }).then(function (r) {
          Toast.success('Upaya tersimpan.');
          tampilTeksUpaya(r.upaya);
        }).catch(function (e) { Toast.error(e.message); btn.disabled = false; });
      };
      isi.appendChild(ta); isi.appendChild(btn);
    };
    var tampilTeksUpaya = function (teks) {
      isi.innerHTML = '';
      var p = h('div', { class: 'tg-soft', style: 'white-space:pre-line' });
      p.textContent = teks;
      var eb = h('button', { type: 'button', class: 'sec', text: '\u270F\uFE0F Edit', style: 'margin-top:8px' });
      eb.onclick = function () { tampilFormUpaya(teks); };
      isi.appendChild(p); isi.appendChild(eb);
    };
    if (d.upaya) tampilTeksUpaya(d.upaya); else tampilFormUpaya('');
    
    // Form Komentar
    var komRow = h('div', { class: 'tg-row', style: 'margin-top:16px' });
    komRow.appendChild(h('b', { text: '💬 Komentar / Pesan untuk Guru' }));
    var komIsi = h('div', {});
    komRow.appendChild(komIsi);
    box.appendChild(komRow);
    var tampilFormKomentar = function (nilai) {
      komIsi.innerHTML = '';
      var ta = h('textarea', { class: 'tg-ta', maxlength: '1000', placeholder: 'Tuliskan komentar, kesan, atau masukanmu terkait pembelajaran dan penilaian Matematika...' });
      ta.value = nilai || '';
      var btn = h('button', { class: 'pri', type: 'button', text: 'Kirim Komentar', style: 'margin-top:8px' });
      btn.onclick = function () {
        var v = ta.value.trim();
        btn.disabled = true;
        api({ action: 'simpan_respon_tugas', nipd: S.siswa.nipd, token: loginToken_(), komentar: v, tanggapan: '' }).then(function (r) {
          Toast.success('Komentar tersimpan.');
          tampilTeksKomentar(r.komentar);
        }).catch(function (e) { Toast.error(e.message); btn.disabled = false; });
      };
      komIsi.appendChild(ta); komIsi.appendChild(btn);
    };
    var tampilTeksKomentar = function (teks) {
      komIsi.innerHTML = '';
      if (teks) {
        var p = h('div', { class: 'tg-soft', style: 'white-space:pre-line' });
        p.textContent = teks;
        var eb = h('button', { type: 'button', class: 'sec', text: '\u270F\uFE0F Edit', style: 'margin-top:8px' });
        eb.onclick = function () { tampilFormKomentar(teks); };
        komIsi.appendChild(p); komIsi.appendChild(eb);
      } else {
        var emptyMsg = h('div', { class: 'tg-soft', style: 'font-style:italic;color:#94a3b8', text: 'Belum ada komentar' });
        var addBtn = h('button', { type: 'button', class: 'sec', text: '\u270F\uFE0F Tulis Komentar', style: 'margin-top:8px' });
        addBtn.onclick = function () { tampilFormKomentar(''); };
        komIsi.appendChild(emptyMsg); komIsi.appendChild(addBtn);
      }
    };
    tampilTeksKomentar(d.komentar || '');
    
    // Kuesioner Refleksi / Tanggapan (5 Pertanyaan)
    var tanggapanRow = h('div', { class: 'tg-row', style: 'margin-top:16px' });
    tanggapanRow.appendChild(h('b', { text: '📊 Tanggapan & Refleksi Nilai (5 Pertanyaan)' }));
    var tanggapanIsi = h('div', {});
    tanggapanRow.appendChild(tanggapanIsi);
    box.appendChild(tanggapanRow);
    
    var pertanyaan = [
      'Apakah kamu puas dengan hasil nilai yang diperoleh pada semester ini?',
      'Apakah kamu merasa penilaian dan tugas sudah dilakukan secara adil dan transparan?',
      'Apakah penjelasan dan tindak lanjut dari guru membantumu memahami kekurangan belajarmu?',
      'Apakah kamu berkomitmen untuk meningkatkan prestasi belajar pada semester berikutnya?',
      'Apakah media latihan digital dan simulasi membantu kamu lebih mudah memahami Matematika?'
    ];
    
    var tampilFormTanggapan = function (nilai) {
      tanggapanIsi.innerHTML = '';
      var jawaban = nilai ? nilai.split('|') : ['', '', '', '', ''];
      
      var formContainer = h('div', { class: 'tg-soft', style: 'padding:12px' });
      
      pertanyaan.forEach(function (q, idx) {
        var qRow = h('div', { style: 'margin-bottom:16px' });
        qRow.appendChild(h('div', { text: (idx + 1) + '. ' + q, style: 'font-weight:500;margin-bottom:8px;line-height:1.4' }));
        
        var optRow = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' });
        ['Sangat Setuju', 'Setuju', 'Kurang Setuju', 'Tidak Setuju'].forEach(function (label, optIdx) {
          var optVal = String(4 - optIdx);
          var optBtn = h('label', { 
            style: 'flex:1;min-width:120px;padding:10px 8px;border:2px solid #d1d5db;border-radius:8px;text-align:center;cursor:pointer;font-size:0.85rem;font-weight:500;transition:all 0.2s',
            class: jawaban[idx] === optVal ? 'tg-opt-sel' : ''
          });
          var radio = h('input', { type: 'radio', name: 'tg_q' + idx, value: optVal, style: 'display:none' });
          if (jawaban[idx] === optVal) radio.checked = true;
          optBtn.appendChild(radio);
          optBtn.appendChild(h('span', { text: label }));
          
          optBtn.onclick = function () {
            radio.checked = true;
            var allOpts = optRow.querySelectorAll('label');
            allOpts.forEach(function (o) { o.classList.remove('tg-opt-sel'); });
            optBtn.classList.add('tg-opt-sel');
          };
          
          optRow.appendChild(optBtn);
        });
        
        qRow.appendChild(optRow);
        formContainer.appendChild(qRow);
      });
      
      var btn = h('button', { class: 'pri', type: 'button', text: 'Kirim Tanggapan', style: 'margin-top:8px' });
      btn.onclick = function () {
        var hasil = [];
        for (var i = 0; i < 5; i++) {
          var radios = document.getElementsByName('tg_q' + i);
          var checked = false;
          for (var j = 0; j < radios.length; j++) {
            if (radios[j].checked) {
              hasil.push(radios[j].value);
              checked = true;
              break;
            }
          }
          if (!checked) {
            Toast.warning('Mohon jawab semua pertanyaan (pertanyaan ' + (i + 1) + ' belum dijawab).');
            return;
          }
        }
        var tanggapanStr = hasil.join('|');
        btn.disabled = true;
        api({ action: 'simpan_respon_tugas', nipd: S.siswa.nipd, token: loginToken_(), komentar: d.komentar || '', tanggapan: tanggapanStr }).then(function (r) {
          Toast.success('Tanggapan tersimpan.');
          d.tanggapan = r.tanggapan;
          tampilTeksTanggapan(r.tanggapan);
        }).catch(function (e) { Toast.error(e.message); btn.disabled = false; });
      };
      formContainer.appendChild(btn);
      tanggapanIsi.appendChild(formContainer);
    };
    
    var tampilTeksTanggapan = function (teks) {
      tanggapanIsi.innerHTML = '';
      if (teks) {
        var jawaban = teks.split('|');
        var summary = h('div', { class: 'tg-soft' });
        summary.appendChild(h('div', { text: '✅ Tanggapan kamu sudah tersimpan:', style: 'font-weight:600;margin-bottom:8px;color:#15803d' }));
        
        pertanyaan.forEach(function (q, idx) {
          var val = parseInt(jawaban[idx] || '0', 10);
          var labelMap = { 4: 'Sangat Setuju', 3: 'Setuju', 2: 'Kurang Setuju', 1: 'Tidak Setuju' };
          var label = labelMap[val] || '-';
          var qItem = h('div', { style: 'margin-bottom:8px;line-height:1.5' });
          qItem.appendChild(h('div', { text: (idx + 1) + '. ' + q, style: 'font-size:0.9rem;color:#475569' }));
          qItem.appendChild(h('div', { text: '→ ' + label, style: 'font-weight:600;color:#0f172a;margin-top:2px' }));
          summary.appendChild(qItem);
        });
        
        var eb = h('button', { type: 'button', class: 'sec', text: '\u270F\uFE0F Ubah Tanggapan', style: 'margin-top:12px' });
        eb.onclick = function () { tampilFormTanggapan(teks); };
        summary.appendChild(eb);
        tanggapanIsi.appendChild(summary);
      } else {
        var emptyMsg = h('div', { class: 'tg-soft', style: 'font-style:italic;color:#94a3b8', text: 'Belum ada tanggapan' });
        var addBtn = h('button', { type: 'button', class: 'sec', text: '📝 Isi Tanggapan', style: 'margin-top:8px' });
        addBtn.onclick = function () { tampilFormTanggapan(''); };
        tanggapanIsi.appendChild(emptyMsg); tanggapanIsi.appendChild(addBtn);
      }
    };
    tampilTeksTanggapan(d.tanggapan || '');
  }
  var foot = h('div', { class: 'tg-foot' });
  foot.appendChild(document.createTextNode('\u2139\uFE0F Catatan: Rekap nilai dan tugas ini diinput secara manual oleh guru. Jika terdapat kekeliruan data, nilai, atau jumlah tugas, silakan konfirmasi langsung ke guru atau sampaikan melalui kolom di atas.'));
  box.appendChild(foot);
}

// ========== Sertifikat Hasil ==========
function muatSertifikat() {
  show('v-dash');
  $('d-bagian').textContent = 'Memuat sertifikat...';
  
  api({ action: 'sertifikat_hasil', nipd: S.siswa.nipd, kode: S.kode, token: S.token }).then(function (d) {
    tampilSertifikat(d);
  }).catch(function (e) {
    Toast.error(e.message);
    $('d-bagian').textContent = 'Gagal memuat sertifikat: ' + e.message;
  });
}

function tampilSertifikat(data) {
  show('v-dash');
  var box = $('d-bagian');
  box.innerHTML = '';
  
  // Hitung scale berdasarkan lebar viewport
  var calcScale = function() {
    var viewportWidth = Math.min(window.innerWidth, box.offsetWidth || window.innerWidth);
    return Math.min(1, (viewportWidth - 24) / 794);
  };
  
  var scale = calcScale();
  
  // Wrapper luar dengan ukuran persis hasil skala
  var wrapper = h('div', { 
    id: 'cert-wrapper',
    style: 'width:' + Math.floor(794 * scale) + 'px;height:' + Math.floor(1123 * scale) + 'px;margin:0 auto;overflow:hidden;position:relative'
  });
  
  // Container sertifikat A4 FIXED di dalam wrapper
  var sertifikat = h('div', { 
    id: 'sertifikat-card',
    style: 'width:794px;height:1123px;box-sizing:border-box;background:#fffef5;padding:24px;border:3px solid #16a34a;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);position:absolute;top:0;left:0;transform:scale(' + scale + ');transform-origin:top left'
  });
  
  // Update scale on resize
  var updateScale = function() {
    var newScale = calcScale();
    if (Math.abs(newScale - scale) > 0.01) {
      scale = newScale;
      var wrapperEl = $('cert-wrapper');
      var cardEl = $('sertifikat-card');
      if (wrapperEl && cardEl) {
        wrapperEl.style.width = Math.floor(794 * scale) + 'px';
        wrapperEl.style.height = Math.floor(1123 * scale) + 'px';
        cardEl.style.transform = 'scale(' + scale + ')';
      }
    }
  };
  window.addEventListener('resize', updateScale);
  
  // Inner border (emas tipis)
  var innerBorder = h('div', { 
    style: 'border:2px solid #ca8a04;padding:32px 28px;border-radius:6px;background:#fff;height:100%;box-sizing:border-box;display:flex;flex-direction:column'
  });
  
  // Emblem medali SVG minimalis
  var header = h('div', { style: 'text-align:center;margin-bottom:20px' });
  
  var emblem = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  emblem.setAttribute('width', '70');
  emblem.setAttribute('height', '70');
  emblem.setAttribute('viewBox', '0 0 80 80');
  emblem.setAttribute('style', 'margin:0 auto 12px;display:block');
  emblem.innerHTML = 
    '<circle cx="40" cy="40" r="36" fill="none" stroke="#ca8a04" stroke-width="3"/>' +
    '<circle cx="40" cy="40" r="30" fill="#16a34a"/>' +
    '<text x="40" y="52" font-size="28" fill="#fff" font-weight="bold" text-anchor="middle">π</text>';
  header.appendChild(emblem);
  
  header.appendChild(h('h1', { text: 'Sertifikat Penghargaan', style: 'color:#166534;margin:0 0 6px 0;font-size:1.8rem;font-weight:700;letter-spacing:-0.5px' }));
  header.appendChild(h('p', { text: 'Diberikan sebagai apresiasi atas penyelesaian ' + data.penilaian.nama, style: 'color:#65a30d;margin:0;font-size:0.9rem' }));
  innerBorder.appendChild(header);
  
  // Nama siswa
  var namaSiswa = h('div', { style: 'text-align:center;margin:18px 0;padding:14px 16px;border-bottom:2px solid #d4d4d8' });
  namaSiswa.appendChild(h('h2', { text: data.siswa.nama, style: 'color:#1c2433;margin:0 0 5px 0;font-size:1.6rem;font-weight:700;text-transform:uppercase;letter-spacing:0.5px' }));
  namaSiswa.appendChild(h('p', { text: 'Kelas ' + data.siswa.kelas + ' • SMPN 2 Karawang Barat', style: 'color:#667085;margin:0;font-size:0.95rem;font-weight:500' }));
  innerBorder.appendChild(namaSiswa);
  
  // Materi
  var materiBox = h('div', { style: 'margin:16px 0;padding:12px 14px;background:#f9fafb;border-left:4px solid #16a34a;border-radius:4px' });
  materiBox.appendChild(h('div', { text: 'Materi: ' + data.penilaian.materi, style: 'color:#374151;font-size:0.85rem;line-height:1.4' }));
  innerBorder.appendChild(materiBox);
  
  // Rincian Nilai Per Bagian - 1 BARIS × 4 KOLOM (COMPACT)
  var nilaiBox = h('div', { style: 'margin:18px 0' });
  nilaiBox.appendChild(h('h3', { text: 'Rincian Nilai:', style: 'color:#166534;margin:0 0 10px 0;font-size:0.9rem;font-weight:600;text-align:center' }));
  
  var gridCols = data.hasil.bagian.length <= 4 ? 'repeat(4,1fr)' : 'repeat(2,1fr)';
  var bagianGrid = h('div', { style: 'display:grid;grid-template-columns:' + gridCols + ';gap:8px' });
  data.hasil.bagian.forEach(function (b) {
    var bagianCard = h('div', { style: 'background:#f0fdf4;border:1.5px solid #16a34a;border-radius:6px;padding:10px 8px;text-align:center' });
    bagianCard.appendChild(h('div', { text: 'Bagian ' + b.bagian, style: 'font-weight:600;color:#166534;font-size:0.75rem;margin-bottom:4px' }));
    var skorFormatted = typeof b.skor === 'number' ? b.skor.toFixed(2) : '0.00';
    bagianCard.appendChild(h('div', { text: skorFormatted, style: 'font-size:1.2rem;font-weight:800;color:#15803d' }));
    bagianGrid.appendChild(bagianCard);
  });
  nilaiBox.appendChild(bagianGrid);
  innerBorder.appendChild(nilaiBox);
  
  // Skor Akhir & Predikat
  var hasilAkhir = h('div', { style: 'margin:18px 0;padding:14px 16px;background:#fefce8;border-radius:8px;border:2px solid #ca8a04;text-align:center' });
  var nilaiFormatted = typeof data.hasil.nilai_akhir === 'number' ? data.hasil.nilai_akhir.toFixed(2) : '0.00';
  hasilAkhir.appendChild(h('div', { text: 'Skor Akhir: ' + nilaiFormatted + '/100', style: 'font-size:1.6rem;font-weight:800;color:#b45309;margin-bottom:5px' }));
  hasilAkhir.appendChild(h('div', { text: 'Predikat: ' + data.hasil.predikat, style: 'font-size:1rem;font-weight:600;color:#78350f' }));
  innerBorder.appendChild(hasilAkhir);
  
  // Kalimat Motivasi (italic, hangat, rata tengah)
  if (data.hasil.motivasi) {
    var motivasiBox = h('div', { style: 'margin:16px 0;padding:12px 14px;text-align:center' });
    motivasiBox.appendChild(h('p', { text: data.hasil.motivasi, style: 'color:#065f46;font-size:0.85rem;line-height:1.5;font-style:italic;margin:0' }));
    innerBorder.appendChild(motivasiBox);
  }
  
  // Footer (flex-grow untuk push ke bawah)
  var footer = h('div', { style: 'text-align:center;margin-top:auto;padding-top:14px;border-top:1px solid #e5e7eb' });
  footer.appendChild(h('p', { text: 'Tanggal: ' + data.hasil.tanggal_selesai, style: 'color:#667085;margin:0 0 6px 0;font-size:0.8rem' }));
  footer.appendChild(h('p', { text: 'SMPN 2 Karawang Barat • Terverifikasi Sistem', style: 'color:#9ca3af;margin:0;font-size:0.7rem;font-weight:500' }));
  innerBorder.appendChild(footer);
  
  sertifikat.appendChild(innerBorder);
  wrapper.appendChild(sertifikat);
  box.appendChild(wrapper);
  
  // Info zoom untuk HP
  var zoomInfo = h('div', { 
    class: 'no-print',
    style: 'text-align:center;padding:12px;color:#667085;font-size:0.9rem;margin-top:12px'
  });
  zoomInfo.textContent = '💡 Tip: Sertifikat otomatis menyesuaikan layar. Gunakan pinch-zoom untuk memperbesar detail.';
  box.appendChild(zoomInfo);
  
  // Tombol aksi
  var btnContainer = h('div', { 
    class: 'no-print',
    style: 'max-width:800px;margin:20px auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px'
  });
  
  var btnCetak = h('button', { 
    class: 'pri', 
    text: '🖨️ Cetak / Simpan Sertifikat',
    style: 'background:#16a34a;padding:16px',
    onclick: function () { window.print(); }
  });
  
  var btnKembali = h('button', { 
    text: '← Kembali ke Hasil',
    style: 'padding:16px',
    onclick: function () { muatDash(); }
  });
  
  var btnMenu = h('button', { 
    text: '🏠 Menu Utama',
    style: 'padding:16px',
    onclick: function () { show('v-nama'); }
  });
  
  btnContainer.appendChild(btnCetak);
  btnContainer.appendChild(btnKembali);
  btnContainer.appendChild(btnMenu);
  box.appendChild(btnContainer);
}

// ========== PIN Ujian ==========
function mintaPin(bag) {
  S.bag = bag;
  
  // Cek status lock terlebih dahulu sebelum tampilkan modal PIN
  $('d-bagian').style.opacity = '0.5';
  api({ action: 'cek_status_lock', nipd: S.siswa.nipd, kode: S.kode, bagian: bag })
    .then(function (d) {
      if (d.terkunci) {
        // Tampilkan modal peringatan terkunci (bukan modal PIN)
        tampilModalTerkunci(d);
      } else {
        // Tidak terkunci, tampilkan modal PIN
        $('pin-j').textContent = 'Verifikasi PIN - Bagian ' + bag;
        $('pin').value = '';
        $('pin-err').textContent = '';
        $('m-pin').classList.add('on');
        $('pin').focus();
      }
    })
    .catch(function (e) {
      Toast.error('Gagal memeriksa status: ' + e.message);
    })
    .then(function () {
      $('d-bagian').style.opacity = '1';
    });
}

function tampilModalTerkunci(data) {
  var title = '🔒 Ujian Terkunci';
  var message = data.pesan || 'Kamu sedang dikunci, tidak bisa lanjut. Hubungi guru.';
  var detailInfo = '';
  
  if (data.jumlah_pelanggaran) {
    detailInfo += '\n\nJumlah pelanggaran: ' + data.jumlah_pelanggaran + '×';
  }
  if (data.unlock_count) {
    detailInfo += '\nKe-' + data.unlock_count + '× dibuka manual oleh guru.';
  }
  if (data.auto_unlock_enabled && data.sisa_menit > 0) {
    detailInfo += '\n\nAuto-unlock dalam ' + data.sisa_menit + ' menit.';
  }
  
  showConfirm(title, message + detailInfo, {
    okText: 'Mengerti',
    cancelText: 'Refresh Status',
    okDanger: false
  }).then(function (ok) {
    if (!ok) {
      // Klik "Refresh Status" - reload dashboard
      muatDash();
    }
  });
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
      S.soal = d.soal;
      S.idx = d.idx_awal || 0;
      S.jawab = {};
      S.jawabanAwal = d.jawaban_awal || {};
      AC.pelanggaran = d.pelanggaran_awal || 0;
      S.bahasMode = false;
      if (d.waktu && d.waktu.pesan) Toast.info(d.waktu.pesan);
      mulaiHb('Sedang Mengerjakan');
      tampilSoal();
    }
  }).catch(function (e) { 
    var msg = e.message;
    if (msg.indexOf('TERKUNCI||') === 0) {
      try {
        var data = JSON.parse(msg.substring(11));
        tampilLockScreen(data);
      } catch (err) {
        $('pin-err').textContent = 'Ujian terkunci karena pelanggaran. Hubungi guru.';
      }
      $('m-pin').classList.remove('on');
    } else {
      $('pin-err').textContent = msg;
    }
  }).then(function () { $('pin-ok').disabled = false; });
}

// ========== Heartbeat ==========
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

// ========== Anti-Cheat (Info Log Saja) ==========
function aktifkanAntiCheat() {
  if (AC.aktif) return;
  AC.aktif = true;
  $('s-ac-bar').classList.remove('hide');
  $('s-ac-txt').textContent = 'Mode Ujian Terpantau Aktif' + (AC.pelanggaran > 0 ? ' (' + AC.pelanggaran + ' log tercatat)' : '');
  document.body.classList.add('anticheat');
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('blur', handleWindowBlur);
  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('copy', preventCopy);
  document.addEventListener('cut', preventCopy);
  document.addEventListener('paste', preventPaste);
  document.addEventListener('contextmenu', preventContext);
  document.addEventListener('keydown', preventShortcuts);
  if (document.documentElement.requestFullscreen && !AC.fullscreenAsked) {
    AC.fullscreenAsked = true;
    setTimeout(function () {
      showConfirm('Mode Layar Penuh', 'Untuk pengalaman ujian terbaik, aktifkan mode layar penuh?', { okText: 'Aktifkan', cancelText: 'Nanti' })
        .then(function (ok) { if (ok) { try { document.documentElement.requestFullscreen(); } catch (e) {} } });
    }, 500);
  }
}

function nonaktifkanAntiCheat() {
  if (!AC.aktif) return;
  AC.aktif = false;
  $('s-ac-bar').classList.add('hide');
  document.body.classList.remove('anticheat');
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  window.removeEventListener('blur', handleWindowBlur);
  document.removeEventListener('fullscreenchange', handleFullscreenChange);
  document.removeEventListener('copy', preventCopy);
  document.removeEventListener('cut', preventCopy);
  document.removeEventListener('paste', preventPaste);
  document.removeEventListener('contextmenu', preventContext);
  document.removeEventListener('keydown', preventShortcuts);
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
}

function handleVisibilityChange() {
  if (document.hidden && AC.aktif) logPelanggaran('tab_switch');
}
function handleWindowBlur() {
  if (AC.aktif) logPelanggaran('window_blur');
}
function handleFullscreenChange() {
  if (!document.fullscreenElement && AC.aktif && AC.fullscreenAsked) logPelanggaran('exit_fullscreen');
}
function preventCopy(e) {
  var t = e.target;
  if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return;
  e.preventDefault();
  if (AC.aktif) logPelanggaran('copy_attempt');
}
function preventPaste(e) {
  var t = e.target;
  if (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA') {
    e.preventDefault();
    if (AC.aktif) logPelanggaran('paste_attempt');
  }
}
function preventContext(e) {
  var t = e.target;
  if (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA') {
    e.preventDefault();
    if (AC.aktif) logPelanggaran('context_menu');
  }
}
function preventShortcuts(e) {
  if (!AC.aktif) return;
  var blocked = false;
  if (e.key === 'PrintScreen') blocked = true;
  if (e.ctrlKey && e.key === 'c' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') blocked = true;
  if (e.ctrlKey && e.key === 'u') blocked = true;
  if (e.key === 'F12') blocked = true;
  if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i')) blocked = true;
  if (blocked) {
    e.preventDefault();
    logPelanggaran('keyboard_shortcut');
  }
}

function logPelanggaran(jenis) {
  AC.pelanggaran++;
  $('s-ac-txt').textContent = 'Mode Ujian Terpantau Aktif (' + AC.pelanggaran + ' log tercatat)';
  api({ action: 'log_pelanggaran', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, jenis: jenis, soal_ke: S.idx + 1 })
    .then(function (d) {
      if (d.terkunci) {
        nonaktifkanAntiCheat();
        stopHb();
        Toast.error('Ujian terkunci karena terlalu banyak pelanggaran. Hubungi guru untuk membuka kunci.');
        setTimeout(function () { muatDash(); }, 2000);
        return;
      }
      
      // Progressive warning based on unlock_count
      var unlockCount = d.unlock_count || 0;
      var threshold = 6;
      if (unlockCount >= 1) threshold += 4;
      if (unlockCount >= 2) threshold += 2;
      if (unlockCount >= 3) threshold += (unlockCount - 2) * 2;
      
      var remaining = threshold - d.jumlah;
      if (remaining <= 0) {
        Toast.error('Peringatan: Ujian akan terkunci karena terlalu banyak pelanggaran!');
      } else if (remaining <= 2) {
        Toast.error('Peringatan KERAS: ' + remaining + ' pelanggaran lagi ujian akan TERKUNCI!');
      } else if (remaining <= 4) {
        Toast.warning('Peringatan: ' + remaining + ' pelanggaran lagi ujian akan terkunci!');
      } else {
        Toast.warning('Tercatat: Aktivitas ' + jenis.replace(/_/g, ' ') + ' terdeteksi. Log disimpan untuk informasi guru.');
      }
    })
    .catch(function () {});
}

$('b-fs').onclick = function () {
  if (document.fullscreenElement) {
    try { document.exitFullscreen(); Toast.info('Mode layar penuh dinonaktifkan.'); } catch (e) {}
  } else {
    try { document.documentElement.requestFullscreen(); Toast.success('Mode layar penuh diaktifkan.'); } catch (e) { Toast.error('Browser tidak mendukung layar penuh.'); }
  }
};

// ========== Soal dengan Restore ==========
function setTeks(el, teks) { el.textContent = teks || ''; math(el); }

function tampilSoal() {
  show('v-soal');
  if (!AC.aktif) aktifkanAntiCheat();
  
  var q = S.soal[S.idx], n = S.soal.length;
  
  // Restore jawaban tunda
  if (S.jawabanAwal && Object.keys(S.jawabanAwal).length > 0) {
    Object.keys(S.jawabanAwal).forEach(function (id) {
      if (S.jawabanAwal[id] !== '' && !S.jawab[id]) S.jawab[id] = S.jawabanAwal[id];
    });
    S.jawabanAwal = {};
  }
  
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
  var msg = (kosong ? kosong + ' soal belum dijawab.\n\n' : '') + 'Kirim jawaban Bagian ' + S.bag + '?\n\nSetelah dikirim tidak bisa diubah.';
  showConfirm('Konfirmasi Kirim', msg, { okText: 'Ya, Kirim', cancelText: 'Batal', okDanger: true }).then(function (ok) {
    if (!ok) return;
    $('b-lanjut').disabled = true;
    api({ action: 'kirim', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, jawaban: S.jawab }).then(function (d) {
      nonaktifkanAntiCheat();
      S.review = d.review; S.ridx = 0; S.bahasMode = false;
      mulaiHb('Membaca Pembahasan');
      Toast.success('Jawaban berhasil dikirim. Skor: ' + d.skor);
      tampilBahas(d.skor);
    }).catch(function (e) { $('s-err').textContent = e.message; Toast.error(e.message); })
      .then(function () { $('b-lanjut').disabled = false; });
  });
}

// ========== Tombol Tunda ==========
$('b-tunda').onclick = function () {
  showConfirm('Tunda Pengerjaan?', 'Progres jawaban akan disimpan sementara.\n\nAnda dapat melanjutkan bagian ini kembali sebelum batas waktu ujian berakhir.', { okText: 'Ya, Tunda', cancelText: 'Batal' }).then(function (ok) {
    if (!ok) return;
    $('b-tunda').disabled = true;
    api({ action: 'tunda', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag, token: S.token, jawaban: S.jawab, idx: S.idx }).then(function () {
      nonaktifkanAntiCheat();
      stopHb();
      S.token = '';
      Toast.info('Progres disimpan. Klik "Lanjutkan" untuk melanjutkan nanti.');
      muatDash();
    }).catch(function (e) {
      Toast.error(e.message);
      $('b-tunda').disabled = false;
    });
  });
};

// ========== Pembahasan ==========
function tampilBahas(skor) {
  if (skor !== undefined) S.skor = skor;
  show('v-bahas');
  var r = S.review[S.ridx], n = S.review.length, q = r.soal;
  
  // Cek apakah pembahasan aktif
  var pembahasanAktif = S.cfg && S.cfg.pembahasan_aktif !== false;
  
  $('p-judul').textContent = (pembahasanAktif ? 'Pembahasan' : 'Review Jawaban') + ' Bagian ' + S.bag + ' - Soal ' + (S.ridx + 1) + ' / ' + n;
  $('p-skor').textContent = 'Skor Bagian: ' + S.skor;
  $('p-bar').style.width = ((S.ridx + 1) / n * 100) + '%';
  var box = $('p-isi'); box.innerHTML = '';
  
  // Banner info pembahasan nonaktif (hanya tampil di soal pertama)
  if (!pembahasanAktif && S.ridx === 0) {
    var infoBanner = h('div', { class: 'card', style: 'background:#f0f9ff;border:1px solid #60a5fa;padding:12px 14px;margin-bottom:16px' });
    infoBanner.appendChild(h('div', { text: 'ℹ️ Mode Review Jawaban: Kunci & pembahasan sedang dinonaktifkan sementara oleh guru.', style: 'color:#1e40af;font-size:0.9rem' }));
    box.appendChild(infoBanner);
  }
  
  if (q.kisi) { var ki = h('div', { class: 'kisi' }); ki.appendChild(h('b', { text: 'Kisi-kisi: ' })); ki.appendChild(document.createTextNode(q.kisi)); box.appendChild(ki); }
  var tq = h('div', { class: 'mb', text: q.pertanyaan }); box.appendChild(tq); math(tq);
  if (q.gambar) box.appendChild(h('img', { class: 'soalimg', src: imgUrl(q.gambar), alt: 'Gambar soal' }));
  
  var hs = r.hasil;
  
  if (!pembahasanAktif) {
    // Mode pembahasan nonaktif: tampilkan jawaban siswa dengan badge & highlight
    
    if (q.tipe === 'CHECKBOX') {
      var jw = hs.jawab || [];
      var badgeJwb = h('div', { style: 'margin:8px 0 12px;padding:8px 12px;background:#dbeafe;border-radius:6px;display:inline-block' });
      badgeJwb.appendChild(h('b', { text: 'Jawaban Kamu: ', style: 'color:#1e40af' }));
      badgeJwb.appendChild(h('span', { text: jw.length ? jw.join(', ') : '(tidak ada)', style: 'color:#1e40af' }));
      box.appendChild(badgeJwb);
      
      q.opsi.forEach(function (o) {
        var inJ = jw.indexOf(o.k) >= 0;
        var t = h('div', { class: 'opsi' + (inJ ? ' selected' : ''), text: (inJ ? '✓ ' : '○ ') + o.k + '. ' + o.t });
        box.appendChild(t); math(t);
      });
    } else if (q.tipe === 'BENAR_SALAH') {
      var jwbList = [];
      (hs.pernyataan || []).forEach(function (p) {
        jwbList.push(p.jawab || '(kosong)');
      });
      var badgeJwb = h('div', { style: 'margin:8px 0 12px;padding:8px 12px;background:#dbeafe;border-radius:6px;display:inline-block' });
      badgeJwb.appendChild(h('b', { text: 'Jawaban Kamu: ', style: 'color:#1e40af' }));
      badgeJwb.appendChild(h('span', { text: jwbList.join(', '), style: 'color:#1e40af' }));
      box.appendChild(badgeJwb);
      
      (hs.pernyataan || []).forEach(function (p) {
        var t = h('div', { class: 'opsi' + (p.jawab !== '' ? ' selected' : ''), text: '• ' + p.t + ' → ' + (p.jawab === '' ? '(kosong)' : (p.jawab === 'B' ? 'Benar' : 'Salah')) });
        box.appendChild(t); math(t);
      });
    } else if (q.tipe === 'URAIAN') {
      (hs.langkah || []).forEach(function (l) {
        var langkahBox = h('div', { class: 'langkah' });
        langkahBox.appendChild(h('label', { text: l.label }));
        var jwbBox = h('div', { style: 'padding:10px 12px;background:#dbeafe;border:1px solid #60a5fa;border-radius:6px;min-height:40px;color:#1e40af' });
        jwbBox.textContent = l.jawab === '' ? '(kosong)' : l.jawab;
        langkahBox.appendChild(jwbBox);
        box.appendChild(langkahBox); math(jwbBox);
      });
    } else {
      // PG biasa
      var badgeJwb = h('div', { style: 'margin:8px 0 12px;padding:8px 12px;background:#dbeafe;border-radius:6px;display:inline-block' });
      badgeJwb.appendChild(h('b', { text: 'Jawaban Kamu: ', style: 'color:#1e40af' }));
      badgeJwb.appendChild(h('span', { text: hs.jawab || '(kosong)', style: 'color:#1e40af;font-size:1.1rem;font-weight:700' }));
      box.appendChild(badgeJwb);
      
      q.opsi.forEach(function (o) {
        var cls = 'opsi' + (o.k === hs.jawab ? ' selected' : '');
        var t = h('div', { class: cls, text: (o.k === hs.jawab ? '● ' : '○ ') + o.k + '. ' + o.t });
        box.appendChild(t); math(t);
      });
    }
    
    // Tidak ada pembahasan dan checkbox
    $('bahas-cek').classList.add('hide');
  } else {
    // Mode pembahasan aktif: tampilkan kunci & pembahasan normal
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
    
    $('bahas-cek').classList.remove('hide');
    $('c1').checked = false; $('c2').checked = false;
    $('p-lanjut').disabled = true;
  }
  
  $('p-sblm').disabled = S.ridx === 0;
  $('p-lanjut').textContent = S.ridx === n - 1 ? 'Selesai Bagian \u2713' : 'Berikutnya \u2192';
  
  // Jika pembahasan nonaktif, langsung enable tombol lanjut
  if (!pembahasanAktif) {
    $('p-lanjut').disabled = false;
  }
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
    .then(function () { stopHb(); S.token = ''; Toast.success('Bagian selesai!'); muatDash(); })
    .catch(function (e) { Toast.error(e.message); $('p-lanjut').disabled = false; });
}

// ========== Mode Guru ==========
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
    Toast.success('Mode Guru aktif');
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

// ========== Lock Screen (Pelanggaran >= 10) ==========
function tampilLockScreen(data) {
  show('v-dash');
  var box = $('d-bagian');
  box.innerHTML = '';
  
  var card = h('div', { class: 'card', style: 'border:3px solid #dc2626;background:#fef2f2' });
  
  var header = h('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:16px' });
  header.appendChild(h('span', { text: '🔒', style: 'font-size:3rem' }));
  var headerText = h('div');
  headerText.appendChild(h('h2', { text: 'Ujian Terkunci', style: 'color:#dc2626;margin:0 0 4px 0' }));
  headerText.appendChild(h('div', { text: 'Bagian ' + S.bag + ' - ' + S.info.penilaian.nama, style: 'color:#991b1b;font-weight:600' }));
  header.appendChild(headerText);
  card.appendChild(header);
  
  var msg = h('div', { style: 'background:#fff;border:1px solid #fecaca;border-radius:8px;padding:16px;margin-bottom:16px' });
  msg.appendChild(h('p', { text: 'Ujian Anda terkunci karena terlalu banyak pelanggaran (' + data.jumlah + ' pelanggaran tercatat).', style: 'margin:0 0 12px 0;font-size:1.05rem;font-weight:600;color:#dc2626' }));
  
  // Cek auto-unlock
  var lockInfo = h('div', { id: 'lock-info', style: 'margin:12px 0' });
  msg.appendChild(lockInfo);
  
  msg.appendChild(h('p', { text: 'Aktivitas ujian Anda dimonitoring langsung oleh guru.', style: 'margin:12px 0 0 0;color:#991b1b;line-height:1.6' }));
  card.appendChild(msg);
  
  if (data.log && data.log.length > 0) {
    var logCard = h('div', { style: 'background:#fff;border:1px solid #fecaca;border-radius:8px;padding:16px' });
    logCard.appendChild(h('h3', { text: 'Detail Pelanggaran (' + data.log.length + ')', style: 'margin:0 0 12px 0;font-size:1rem;color:#dc2626' }));
    var ul = h('ul', { style: 'margin:0;padding-left:20px;max-height:300px;overflow-y:auto' });
    data.log.forEach(function (item, i) {
      var li = h('li', { style: 'margin-bottom:8px;color:#991b1b' });
      li.appendChild(h('span', { text: (i + 1) + '. ', style: 'font-weight:600' }));
      li.appendChild(h('span', { text: item.jenis.replace(/_/g, ' ') + ' ', style: 'text-transform:capitalize' }));
      li.appendChild(h('span', { text: '(' + item.waktu + ')', style: 'font-size:0.85rem;color:#dc2626' }));
      ul.appendChild(li);
    });
    logCard.appendChild(ul);
    card.appendChild(logCard);
  }
  
  var footer = h('div', { style: 'margin-top:16px;padding-top:16px;border-top:1px solid #fecaca' });
  var btnCekStatus = h('button', { class: 'pri', text: '🔄 Cek Status / Lanjutkan', style: 'margin-right:8px', onclick: cekStatusLock });
  var btnDash = h('button', { text: '← Kembali ke Dashboard', onclick: function () { muatDash(); } });
  footer.appendChild(btnCekStatus);
  footer.appendChild(btnDash);
  card.appendChild(footer);
  
  box.appendChild(card);
  
  // Auto cek status
  cekStatusLock();
  if (window.lockCheckInterval) clearInterval(window.lockCheckInterval);
  window.lockCheckInterval = setInterval(cekStatusLock, 10000); // Cek setiap 10 detik
}

function cekStatusLock() {
  api({ action: 'cek_auto_unlock', nipd: S.siswa.nipd, kode: S.kode, bagian: S.bag }).then(function (d) {
    var lockInfo = $('lock-info');
    if (!lockInfo) return;
    
    lockInfo.innerHTML = '';
    
    if (d.unlocked) {
      // Berhasil auto-unlock
      if (window.lockCheckInterval) clearInterval(window.lockCheckInterval);
      Toast.success(d.message || 'Kunci berhasil dibuka otomatis!');
      setTimeout(function () { muatDash(); }, 1500);
    } else if (d.can_auto_unlock && d.remaining_seconds > 0) {
      // Countdown timer
      var minutes = Math.floor(d.remaining_seconds / 60);
      var seconds = d.remaining_seconds % 60;
      var timeText = (minutes > 0 ? minutes + ' menit ' : '') + seconds + ' detik';
      
      var countdownBox = h('div', { style: 'background:#fef3c7;border:2px solid #f59e0b;border-radius:8px;padding:14px;text-align:center' });
      countdownBox.appendChild(h('div', { text: '⏱️ Kunci Otomatis Akan Terbuka Dalam:', style: 'font-weight:600;color:#b45309;margin-bottom:8px' }));
      countdownBox.appendChild(h('div', { text: timeText, style: 'font-size:1.8rem;font-weight:800;color:#dc2626;margin-bottom:8px' }));
      countdownBox.appendChild(h('div', { text: 'Lock ke-' + (d.unlock_count + 1) + ' • Auto-Unlock Aktif', style: 'font-size:0.85rem;color:#92400e' }));
      lockInfo.appendChild(countdownBox);
    } else if (!d.can_auto_unlock) {
      // Manual unlock only
      var manualBox = h('div', { style: 'background:#fef2f2;border:2px solid #dc2626;border-radius:8px;padding:14px' });
      manualBox.appendChild(h('div', { text: '⚠️ Penguncian Permanen', style: 'font-weight:700;color:#dc2626;margin-bottom:8px;font-size:1.05rem' }));
      manualBox.appendChild(h('div', { text: d.message || 'Hubungi Guru/Pengawas ruang untuk membuka kunci secara manual.', style: 'color:#991b1b;line-height:1.5' }));
      lockInfo.appendChild(manualBox);
      if (window.lockCheckInterval) clearInterval(window.lockCheckInterval);
    } else if (d.auto_unlock) {
      // Auto-unlock enabled tapi belum waktunya
      var infoBox = h('div', { style: 'background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:12px' });
      infoBox.appendChild(h('div', { text: 'Auto-Unlock Aktif: Kunci akan terbuka otomatis. Silakan tunggu atau hubungi guru.', style: 'color:#92400e;font-size:0.95rem' }));
      lockInfo.appendChild(infoBox);
    } else {
      // Auto-unlock disabled
      var offBox = h('div', { style: 'background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:12px' });
      offBox.appendChild(h('div', { text: 'Hubungi Guru/Pengawas untuk membuka kunci.', style: 'color:#991b1b;font-size:0.95rem' }));
      lockInfo.appendChild(offBox);
    }
  }).catch(function (e) {
    console.error('Gagal cek auto-unlock:', e);
  });
}

// ========== Event Handlers ==========
$('b-kembali-kelas').onclick = function () { show('v-kelas'); };
$('b-prev').onclick = function () { if (S.hal > 0) { S.hal--; renderNama(); } };
$('b-next').onclick = function () { S.hal++; renderNama(); };
$('b-ganti').onclick = function () { stopHb(); S.token = ''; nonaktifkanAntiCheat(); show('v-nama'); };
$('pin-batal').onclick = function () { $('m-pin').classList.remove('on'); };
$('pin-ok').onclick = kirimPin;
$('pin').onkeydown = function (e) { if (e.key === 'Enter') kirimPin(); };
$('login-batal').onclick = function () { $('m-login-siswa').classList.remove('on'); show('v-nama'); };
$('login-ok').onclick = kirimPinMasuk;
$('login-pin').onkeydown = function (e) { if (e.key === 'Enter') kirimPinMasuk(); };
$('b-sblm').onclick = function () { if (S.idx > 0) { S.idx--; tampilSoal(); } };
$('b-lanjut').onclick = lanjutSoal;
$('c1').onchange = $('c2').onchange = cekBahas;
$('p-sblm').onclick = function () { if (S.ridx > 0) { S.ridx--; tampilBahas(); } };
$('p-lanjut').onclick = lanjutBahas;

init();
pulihGuru();
