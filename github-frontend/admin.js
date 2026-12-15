/* Penilaian MTK Online - Frontend admin (GitHub Pages) */
// Samakan dengan API_URL di app.js (URL Web App GAS berakhiran /exec)
var API_URL = 'https://script.google.com/macros/s/AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA/exec';

var A = { token: '', kelas: [], mon: [], rekap: [], kode: '', timer: null, tab: 'mon', sortMon: { col: '', asc: true }, sortRekap: { col: '', asc: true } };
var $ = function (id) { return document.getElementById(id); };

// ========== Toast & Modal ==========
var Toast = (function () {
  var container = null;
  function init() {
    if (container) return;
    container = document.getElementById('toast-container');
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

function api(req) {
  return fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req) })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d.ok) {
        if (/Sesi admin berakhir/.test(d.error || '')) keluar('Sesi admin berakhir. Silakan login ulang.');
        throw new Error(d.error || 'Terjadi kesalahan.');
      }
      return d;
    });
}

function h(tag, attrs, kids) {
  var e = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) {
    if (k === 'text') e.textContent = attrs[k];
    else if (k === 'class') e.className = attrs[k];
    else e.setAttribute(k, attrs[k]);
  });
  (kids || []).forEach(function (c) { e.appendChild(c); });
  return e;
}

function td(txt, cls) { return h('td', { text: txt === null || txt === undefined ? '' : String(txt), class: cls || '' }); }
function pill(txt, cls) { var t = h('td'); t.appendChild(h('span', { class: 'pill ' + cls, text: txt })); return t; }

function isiSelect(sel, items, semua) {
  var cur = sel.value;
  sel.innerHTML = '';
  sel.appendChild(h('option', { value: '', text: semua }));
  items.forEach(function (x) { sel.appendChild(h('option', { value: x, text: x })); });
  if (items.indexOf(cur) >= 0) sel.value = cur;
}

function uniq(arr) {
  var o = {};
  arr.forEach(function (x) { if (x) o[x] = 1; });
  return Object.keys(o).sort();
}

function stat(label, val) { return h('div', { class: 'stat' }, [h('b', { text: val }), h('span', { class: 'mut', text: label })]); }

// Format waktu dari detik ke format readable
function formatWaktu(detik) {
  if (detik === null || detik === undefined) return '';
  if (detik < 60) return detik + ' dtk lalu';
  var menit = Math.floor(detik / 60);
  if (menit < 60) return menit + ' mnt lalu';
  var jam = Math.floor(menit / 60);
  var sisaMenit = menit % 60;
  if (jam < 24) return jam + ' jam ' + (sisaMenit > 0 ? sisaMenit + ' mnt ' : '') + 'lalu';
  var hari = Math.floor(jam / 24);
  var sisaJam = jam % 24;
  return hari + ' hari ' + (sisaJam > 0 ? sisaJam + ' jam ' : '') + 'lalu';
}

// Sorting helper
function sortBy(arr, col, asc) {
  return arr.slice().sort(function (a, b) {
    var valA = a[col], valB = b[col];
    if (valA === null || valA === undefined) return 1;
    if (valB === null || valB === undefined) return -1;
    if (typeof valA === 'number' && typeof valB === 'number') return asc ? valA - valB : valB - valA;
    var strA = String(valA).toLowerCase(), strB = String(valB).toLowerCase();
    if (strA < strB) return asc ? -1 : 1;
    if (strA > strB) return asc ? 1 : -1;
    return 0;
  });
}

function thSort(text, col, sortState, renderFn) {
  var th = h('th', { text: text });
  th.style.cursor = 'pointer';
  th.onclick = function () {
    sortState.asc = sortState.col === col ? !sortState.asc : true;
    sortState.col = col;
    renderFn();
  };
  if (sortState.col === col) {
    var arrow = h('span', { text: sortState.asc ? ' ▲' : ' ▼' });
    arrow.style.fontSize = '0.7rem';
    th.appendChild(arrow);
  }
  return th;
}

// ---------- Login ----------
function masuk() {
  var pin = $('pin').value.trim();
  if (!pin) { $('l-err').textContent = 'Masukkan PIN admin.'; return; }
  $('b-login').disabled = true; $('l-err').textContent = '';
  api({ action: 'admin_login', pin: pin }).then(function (d) {
    A.token = d.token;
    try { sessionStorage.setItem('adm_token', d.token); } catch (e) {}
    bukaApp();
  }).catch(function (e) { $('l-err').textContent = e.message; })
    .then(function () { $('b-login').disabled = false; });
}

function keluar(pesan) {
  A.token = '';
  try { sessionStorage.removeItem('adm_token'); } catch (e) {}
  if (A.timer) clearInterval(A.timer);
  A.timer = null;
  $('v-app').classList.add('hide');
  $('b-keluar').classList.add('hide');
  $('v-login').classList.remove('hide');
  $('pin').value = '';
  $('l-err').textContent = pesan || '';
}

function bukaApp() {
  $('v-login').classList.add('hide');
  $('v-app').classList.remove('hide');
  $('b-keluar').classList.remove('hide');
  api({ action: 'config' }).then(function (c) {
    A.kelas = c.kelas || [];
    A.kode = c.penilaian ? c.penilaian.kode : '';
    pasangPaket();
    isiSelect($('m-kls'), A.kelas, 'Semua kelas');
    isiSelect($('r-kls'), A.kelas, 'Semua kelas');
    muatLockConfig(); // Load lock config
    muatMon();
    muatRekap();
    aturTimer();
  }).catch(function (e) { $('m-info').textContent = e.message; });
}

// ---------- Pilihan penilaian (paket) ----------
function pasangPaket() {
  api({ action: 'admin_paket', token: A.token }).then(function (d) {
    var aktif = d.paket.filter(function (p) { return p.aktif; });
    if (aktif.length < 2) return;
    var lama = A.kode;
    A.kode = d.default || A.kode;
    var sel = $('a-paket');
    if (!sel) {
      sel = h('select', { id: 'a-paket' });
      var wrap = h('div', { class: 'row', style: 'margin:8px 0' }, [h('b', { text: 'Penilaian: ' }), sel]);
      $('v-app').insertBefore(wrap, $('v-app').firstChild);
      sel.onchange = function () { A.kode = sel.value; muatMon(); muatRekap(); };
    }
    sel.innerHTML = '';
    sel.appendChild(h('option', { value: '', text: 'Semua Penilaian' }));
    aktif.forEach(function (p) { sel.appendChild(h('option', { value: p.kode, text: p.nama + ' (' + p.kode + ')' })); });
    sel.value = A.kode;
    if (A.kode !== lama) { muatMon(); muatRekap(); }
  }).catch(function () {});
}

// ---------- Tab ----------
function pilihTab(t) {
  A.tab = t;
  $('t-mon').classList.toggle('on', t === 'mon');
  $('t-rekap').classList.toggle('on', t === 'rekap');
  $('p-mon').classList.toggle('hide', t !== 'mon');
  $('p-rekap').classList.toggle('hide', t !== 'rekap');
  aturTimer();
}

function aturTimer() {
  if (A.timer) clearInterval(A.timer);
  A.timer = null;
  if (A.tab === 'mon' && $('m-auto').checked && A.token) A.timer = setInterval(muatMon, 10000);
}

// ---------- Live Monitoring ----------
var ST_MON = ['Sedang Mengerjakan', 'Membaca Pembahasan', 'Terkunci', 'Selesai', 'Tidak aktif'];

function statusMon(r) {
  if (r.status !== 'Selesai' && r.detik !== null && r.detik > 90) return 'Tidak aktif';
  return r.status;
}

function muatMon() {
  if (!A.token) return;
  api({ action: 'admin_monitor', token: A.token, kode: A.kode }).then(function (d) {
    A.mon = d.rows;
    $('waktu').textContent = 'Waktu server: ' + d.server_time + ' WIB';
    renderMon();
  }).catch(function (e) { $('m-info').textContent = e.message; });
}

function renderMon() {
  var kls = $('m-kls').value, rg = $('m-ruang').value, st = $('m-st').value;
  isiSelect($('m-ruang'), uniq(A.mon.map(function (r) { return r.ruang; })), 'Semua ruang');
  isiSelect($('m-st'), ST_MON, 'Semua status');
  $('m-ruang').value = rg; $('m-st').value = st;
  var rows = A.mon.filter(function (r) {
    return (!kls || r.kls === kls) && (!rg || r.ruang === rg) && (!st || statusMon(r) === st);
  });
  
  // Apply sorting
  if (A.sortMon.col) rows = sortBy(rows, A.sortMon.col, A.sortMon.asc);
  
  var cnt = { 'Sedang Mengerjakan': 0, 'Membaca Pembahasan': 0, 'Selesai': 0, 'Tidak aktif': 0 };
  var terkunciList = [];
  rows.forEach(function (r) { 
    var st = statusMon(r);
    cnt[st] = (cnt[st] || 0) + 1;
    if (r.status.indexOf('Terkunci') >= 0) terkunciList.push(r);
  });
  var box = $('m-stats'); box.innerHTML = '';
  box.appendChild(stat('Tampil', rows.length));
  ST_MON.forEach(function (s) { box.appendChild(stat(s, cnt[s] || 0)); });
  if (terkunciList.length > 0) {
    var statTerkunci = stat('🔒 Terkunci', terkunciList.length);
    statTerkunci.style.color = '#dc2626';
    statTerkunci.style.fontWeight = '700';
    box.appendChild(statTerkunci);
  }
  
  // Rebuild table with sortable headers
  var wrap = $('m-body').parentNode.parentNode;
  wrap.innerHTML = '';
  var table = h('table');
  var thead = h('thead');
  var tr = h('tr');
  tr.appendChild(h('th', { text: 'No' }));
  tr.appendChild(thSort('Nama', 'nama', A.sortMon, renderMon));
  tr.appendChild(thSort('Kelas', 'kls', A.sortMon, renderMon));
  tr.appendChild(thSort('Ruang', 'ruang', A.sortMon, renderMon));
  tr.appendChild(thSort('Bagian', 'bagian', A.sortMon, renderMon));
  tr.appendChild(thSort('Soal ke', 'soal_ke', A.sortMon, renderMon));
  tr.appendChild(h('th', { text: 'Status' }));
  tr.appendChild(thSort('Terakhir aktif', 'detik', A.sortMon, renderMon));
  tr.appendChild(h('th', { text: 'Log' }));
  tr.appendChild(h('th', { text: 'Aksi' }));
  thead.appendChild(tr);
  table.appendChild(thead);
  var tbody = h('tbody');
  tbody.id = 'm-body';
  rows.forEach(function (r, i) {
    var s = statusMon(r), cls = s === 'Selesai' ? 'ok' : (s === 'Sedang Mengerjakan' ? 'run' : (s === 'Membaca Pembahasan' ? 'read' : 'bad'));
    var isTerkunci = r.status.indexOf('Terkunci') >= 0;
    if (isTerkunci) { s = '🔒 Terkunci'; cls = 'bad'; }
    var tr = h('tr');
    tr.appendChild(td(i + 1, 'n')); 
    tr.appendChild(td(r.nama)); 
    tr.appendChild(td(r.kls)); 
    tr.appendChild(td(r.ruang));
    tr.appendChild(td(r.bagian, 'n')); 
    tr.appendChild(td(r.soal_ke, 'n')); 
    tr.appendChild(pill(s, cls));
    tr.appendChild(td(r.heartbeat + (r.detik !== null ? ' (' + formatWaktu(r.detik) + ')' : '')));
    var logCount = r.log_pelanggaran ? r.log_pelanggaran.split('||').length : 0;
    tr.appendChild(td(logCount > 0 ? logCount + ' log' : '-'));
    
    // Kolom Aksi: Tombol Unlock jika terkunci
    var tdAksi = h('td');
    if (isTerkunci) {
      var btnUnlock = h('button', { text: '🔓 Unlock', class: 'pri', style: 'font-size:0.85rem;padding:4px 8px' });
      btnUnlock.onclick = function () { unlockSiswa(r.nipd, r.bagian, r.nama); };
      tdAksi.appendChild(btnUnlock);
    } else {
      tdAksi.textContent = '-';
    }
    tr.appendChild(tdAksi);
    
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  
  $('m-info').textContent = 'Hanya siswa yang sudah memulai ujian tampil di sini. Siswa belum mengerjakan lihat di tab Rekap Nilai.';
}

// ---------- Unlock Siswa Terkunci ----------
function unlockSiswa(nipd, bagian, nama) {
  if (!confirm('Unlock ' + nama + ' (NIPD: ' + nipd + ') Bagian ' + bagian + '?\n\nSiswa akan dapat melanjutkan ujian setelah di-unlock.')) return;
  
  Toast.info('Sedang unlock siswa...');
  api({ action: 'unlock_siswa', token: A.token, nipd: nipd, kode: A.kode, bagian: bagian })
    .then(function (d) {
      var info = d.siswa;
      var msg = 'Berhasil unlock ' + info.nama + ' Bagian ' + info.bagian + '\n\n';
      msg += 'Total Pelanggaran: ' + info.total_pelanggaran + '\n';
      msg += 'Unlock ke-: ' + info.unlock_count + '\n';
      msg += 'Lock berikutnya: ' + info.next_lock + ' pelanggaran';
      
      Toast.success('Unlock berhasil! Total pelanggaran: ' + info.total_pelanggaran + ', Unlock ke-' + info.unlock_count);
      
      // Show detailed info in console
      console.log('Unlock Info:', {
        nama: info.nama,
        nipd: info.nipd,
        bagian: info.bagian,
        total_pelanggaran: info.total_pelanggaran,
        unlock_count: info.unlock_count,
        next_lock_at: info.next_lock
      });
      
      muatMon();
    })
    .catch(function (e) {
      Toast.error('Gagal unlock: ' + e.message);
    });
}

function unlockSemuaTerkunci() {
  var terkunci = A.mon.filter(function (r) { return r.status.indexOf('Terkunci') >= 0; });
  
  if (terkunci.length === 0) {
    Toast.info('Tidak ada siswa yang terkunci saat ini.');
    return;
  }
  
  var msg = 'Unlock ' + terkunci.length + ' siswa yang terkunci?\n\n';
  msg += 'Daftar siswa:\n';
  terkunci.slice(0, 10).forEach(function (r) {
    msg += '- ' + r.nama + ' (Bagian ' + r.bagian + ')\n';
  });
  if (terkunci.length > 10) msg += '... dan ' + (terkunci.length - 10) + ' siswa lainnya';
  
  if (!confirm(msg)) return;
  
  Toast.info('Sedang unlock ' + terkunci.length + ' siswa...');
  
  var sukses = 0, gagal = 0, total = terkunci.length;
  
  function unlockNext(idx) {
    if (idx >= total) {
      Toast.success('Unlock selesai! Berhasil: ' + sukses + ', Gagal: ' + gagal);
      muatMon();
      return;
    }
    
    var r = terkunci[idx];
    api({ action: 'unlock_siswa', token: A.token, nipd: r.nipd, kode: A.kode, bagian: r.bagian })
      .then(function () {
        sukses++;
        unlockNext(idx + 1);
      })
      .catch(function () {
        gagal++;
        unlockNext(idx + 1);
      });
  }
  
  unlockNext(0);
}

// ---------- Rekap Nilai ----------
var ST_REKAP = ['Sudah Selesai', 'Belum Selesai', 'Belum Mengerjakan'];

function muatRekap() {
  if (!A.token) return;
  $('r-info').textContent = 'Memuat...';
  api({ action: 'admin_rekap', token: A.token, kode: A.kode }).then(function (d) {
    A.rekap = d.rows;
    A.nb = d.jumlah_bagian;
    isiSelect($('r-ruang'), uniq(A.rekap.map(function (r) { return r.ruang; })), 'Semua ruang');
    isiSelect($('r-st'), ST_REKAP, 'Semua status');
    renderRekap();
  }).catch(function (e) { $('r-info').textContent = e.message; });
}

function rekapFiltered() {
  var kls = $('r-kls').value, rg = $('r-ruang').value, st = $('r-st').value, q = $('r-cari').value.trim().toLowerCase();
  return A.rekap.filter(function (r) {
    return (!kls || r.kls === kls) && (!rg || r.ruang === rg) && (!st || r.status === st) &&
      (!q || r.nama.toLowerCase().indexOf(q) >= 0 || String(r.nipd).indexOf(q) >= 0);
  });
}

function fmt(v) { return v === null || v === undefined ? '' : v; }

function renderRekap() {
  var rows = rekapFiltered();
  
  // Apply sorting
  if (A.sortRekap.col) rows = sortBy(rows, A.sortRekap.col, A.sortRekap.asc);
  
  var sel = rows.filter(function (r) { return r.status === 'Sudah Selesai'; });
  var bel = rows.filter(function (r) { return r.status === 'Belum Mengerjakan'; }).length;
  var rata = sel.length ? Math.round(sel.reduce(function (a, r) { return a + r.nilai_akhir; }, 0) / sel.length * 100) / 100 : '-';
  var box = $('r-stats'); box.innerHTML = '';
  box.appendChild(stat('Tampil', rows.length));
  box.appendChild(stat('Sudah selesai', sel.length));
  box.appendChild(stat('Belum selesai', rows.length - sel.length - bel));
  box.appendChild(stat('Belum mengerjakan', bel));
  box.appendChild(stat('Rata-rata (selesai)', rata));
  
  // Rebuild table with sortable headers
  var wrap = $('r-body').parentNode.parentNode;
  wrap.innerHTML = '';
  var table = h('table');
  var thead = h('thead');
  var tr = h('tr');
  tr.appendChild(h('th', { text: 'No' }));
  tr.appendChild(thSort('NIPD', 'nipd', A.sortRekap, renderRekap));
  tr.appendChild(thSort('Nama', 'nama', A.sortRekap, renderRekap));
  tr.appendChild(thSort('Kelas', 'kls', A.sortRekap, renderRekap));
  tr.appendChild(thSort('Ruang', 'ruang', A.sortRekap, renderRekap));
  for (var i = 1; i <= (A.nb || 4); i++) {
    tr.appendChild(h('th', { text: 'Bagian ' + i, class: 'n' }));
  }
  tr.appendChild(thSort('Nilai Akhir', 'nilai_akhir', A.sortRekap, renderRekap));
  tr.appendChild(h('th', { text: 'Status' }));
  tr.appendChild(h('th', { text: 'Waktu' }));
  thead.appendChild(tr);
  table.appendChild(thead);
  var tbody = h('tbody');
  tbody.id = 'r-body';
  rows.forEach(function (r, i) {
    var cls = r.status === 'Sudah Selesai' ? 'ok' : (r.status === 'Belum Selesai' ? 'read' : 'off');
    var tr = h('tr');
    tr.appendChild(td(i + 1, 'n')); 
    tr.appendChild(td(r.nipd)); 
    tr.appendChild(td(r.nama)); 
    tr.appendChild(td(r.kls)); 
    tr.appendChild(td(r.ruang));
    for (var j = 0; j < (A.nb || 4); j++) tr.appendChild(td(fmt(r.bagian[j]), 'n'));
    tr.appendChild(td(fmt(r.nilai_akhir), 'n'));
    tr.appendChild(pill(r.status, cls));
    tr.appendChild(td(r.status_waktu));
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  
  $('r-info').textContent = 'Nilai akhir = rata-rata ' + (A.nb || 4) + ' bagian. Bagian yang belum selesai dihitung 0.';
}

// ---------- Export ----------
function dataExport() {
  var head = ['No', 'NIPD', 'Nama', 'Kelas', 'Ruang', 'Bagian 1', 'Bagian 2', 'Bagian 3', 'Bagian 4', 'Nilai Akhir', 'Status', 'Waktu'];
  var rows = rekapFiltered().map(function (r, i) {
    return [i + 1, String(r.nipd), r.nama, r.kls, r.ruang, fmt(r.bagian[0]), fmt(r.bagian[1]), fmt(r.bagian[2]), fmt(r.bagian[3]), fmt(r.nilai_akhir), r.status, r.status_waktu];
  });
  return { head: head, rows: rows };
}

function namaFile(ext) {
  var k = $('r-kls').value || 'semua-kelas';
  return 'rekap-nilai-mtk-' + k + '.' + ext;
}

function unduh(blob, nama) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
}

function exportCsv() {
  var d = dataExport();
  var esc = function (v) { v = String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var teks = [d.head].concat(d.rows).map(function (r) { return r.map(esc).join(','); }).join('\r\n');
  unduh(new Blob(['\uFEFF' + teks], { type: 'text/csv;charset=utf-8' }), namaFile('csv'));
  Toast.success('File CSV berhasil diunduh!');
}

function exportXls() {
  if (!window.XLSX) { Toast.warning('Pustaka Excel belum termuat. Periksa koneksi internet, atau gunakan Export CSV.'); return; }
  var d = dataExport();
  var ws = XLSX.utils.aoa_to_sheet([d.head].concat(d.rows));
  ws['!cols'] = [4, 12, 30, 7, 7, 10, 10, 10, 10, 11, 18, 16].map(function (w) { return { wch: w }; });
  var wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Rekap Nilai');
  XLSX.writeFile(wb, namaFile('xlsx'));
  Toast.success('File Excel berhasil diunduh!');
}

// ---------- Lock Config Control ----------
function muatLockConfig() {
  api({ action: 'config' }).then(function (c) {
    if (!c.lock_config) return;
    var lc = c.lock_config;
    $('lock-toggle').checked = lc.lock_enabled;
    $('autounlock-toggle').checked = lc.auto_unlock_enabled;
    $('waktu-autounlock').value = lc.waktu_auto_unlock || 5;
    $('pembahasan-toggle').checked = c.pembahasan_aktif !== false;
    updateLockStatus();
  }).catch(function (e) {
    Toast.error('Gagal memuat config: ' + e.message);
  });
}

function updateLockStatus() {
  var lockEnabled = $('lock-toggle').checked;
  var autoUnlockEnabled = $('autounlock-toggle').checked;
  var pembahasanAktif = $('pembahasan-toggle').checked;
  $('autounlock-wrap').style.display = lockEnabled ? 'block' : 'none';
  
  var statusText = '';
  if (lockEnabled) {
    if (autoUnlockEnabled) {
      statusText = '🛡️ Lock Aktif • Auto-Unlock Aktif (Lock 1-3: ' + $('waktu-autounlock').value + ' menit, Lock 4+: Manual)';
    } else {
      statusText = '🛡️ Lock Aktif • Auto-Unlock Off (Semua unlock manual)';
    }
  } else {
    statusText = 'ℹ️ Lock Off (Hanya monitoring aktivitas)';
  }
  statusText += ' • Pembahasan: ' + (pembahasanAktif ? 'Aktif' : 'Nonaktif');
  $('lock-status-text').textContent = statusText;
}

function simpanLockConfig() {
  var lockValue = $('lock-toggle').checked ? 'On' : 'Off';
  var autoUnlockValue = $('autounlock-toggle').checked ? 'On' : 'Off';
  var waktu = parseInt($('waktu-autounlock').value, 10) || 5;
  var pembahasanValue = $('pembahasan-toggle').checked ? 'Ya' : 'Tidak';
  
  if (waktu < 1 || waktu > 60) {
    Toast.warning('Waktu auto-unlock harus antara 1-60 menit.');
    return;
  }
  
  $('btn-simpan-lock').disabled = true;
  api({ 
    action: 'update_config_lock', 
    token: A.token, 
    lock: lockValue, 
    auto_unlock: autoUnlockValue, 
    waktu: String(waktu) + ' Menit',
    pembahasan_aktif: pembahasanValue
  }).then(function (d) {
    Toast.success('Pengaturan berhasil disimpan!');
    updateLockStatus();
  }).catch(function (e) {
    Toast.error('Gagal menyimpan: ' + e.message);
  }).then(function () {
    $('btn-simpan-lock').disabled = false;
  });
}

// ---------- Pasang event ----------
$('b-login').onclick = masuk;
$('pin').onkeydown = function (e) { if (e.key === 'Enter') masuk(); };
$('b-keluar').onclick = function () { keluar(''); };
$('t-mon').onclick = function () { pilihTab('mon'); };
$('t-rekap').onclick = function () { pilihTab('rekap'); };
$('m-kls').onchange = $('m-ruang').onchange = $('m-st').onchange = renderMon;
$('m-muat').onclick = muatMon;
$('m-auto').onchange = aturTimer;
$('m-unlock-semua').onclick = unlockSemuaTerkunci;
$('r-kls').onchange = $('r-ruang').onchange = $('r-st').onchange = renderRekap;
$('r-cari').oninput = renderRekap;
$('r-muat').onclick = muatRekap;
$('r-csv').onclick = exportCsv;
$('r-xls').onclick = exportXls;
$('b-sinkron').onclick = function () {
  if (!A.token) return;
  $('b-sinkron').disabled = true; $('a-info').textContent = 'Menyinkronkan...';
  api({ action: 'admin_clear_cache', token: A.token }).then(function () {
    $('a-info').textContent = 'Cache dibersihkan. Data dimuat ulang dari Sheet.';
    return api({ action: 'config', nocache: 1 });
  }).then(function (c) {
    A.kode = A.kode || (c.penilaian ? c.penilaian.kode : '');
    muatMon(); muatRekap();
  }).catch(function (e) { $('a-info').textContent = e.message; })
    .then(function () { $('b-sinkron').disabled = false; });
};
$('b-pratinjau').onclick = function () {
  if (!A.token) return;
  try { sessionStorage.setItem('guru_token', A.token); } catch (e) {}
  var w = window.open('index.html?mode=guru', '_blank');
  if (!w) $('a-info').textContent = 'Pop-up diblokir. Izinkan pop-up lalu coba lagi.';
};

(function pulihSesi() {
  var t = '';
  try { t = sessionStorage.getItem('adm_token') || ''; } catch (e) {}
  if (t) { A.token = t; bukaApp(); }
})();
