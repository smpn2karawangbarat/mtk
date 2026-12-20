/**
 * Penilaian MTK Online - Backend Google Apps Script (REST API + Web App)
 * Zona waktu: Asia/Jakarta. Data: sheet Info, Siswa, Penilaian, BankSoal, Hasil, Monitoring.
 * Jika script berdiri sendiri (tidak terikat spreadsheet), isi Script Property SPREADSHEET_ID.
 *
 * API (POST JSON, Content-Type text/plain agar tanpa preflight CORS):
 *   config, siswa_list, siswa_info, mulai, heartbeat, kirim,
 *   admin_login, admin_monitor, admin_rekap, admin_clear_cache
 * GET hanya untuk aksi publik: config, siswa_list, siswa_info.
 */
var TZ = 'Asia/Jakarta';
var TTL = 1800;
var TTL_CEPAT = 45; // detik: sheet Info & Penilaian agar perubahan jadwal cepat terbaca
var NOCACHE_ = false; // true bila request membawa nocache=1 (baca langsung dari Sheets)
var SESI_TTL = 21600;

// ---------- Entry point ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action) {
    if (['config', 'siswa_list', 'siswa_info'].indexOf(p.action) < 0) return json_({ ok: false, error: 'Gunakan POST untuk aksi ini.' });
    return json_(safe_(p));
  }
  try {
    var adm = String(p.page || '').toLowerCase() === 'admin';
    return HtmlService.createHtmlOutputFromFile(adm ? 'Admin' : 'Index').setTitle(adm ? 'Admin - Penilaian MTK Online' : 'Penilaian MTK Online')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    return ContentService.createTextOutput('Penilaian MTK Online - API aktif. Coba ?action=config').setMimeType(ContentService.MimeType.TEXT);
  }
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Permintaan tidak valid.' }); }
  return json_(safe_(req));
}

// Dipanggil frontend versi GAS lewat google.script.run.apiHandle(JSON.stringify(req))
function apiHandle(jsonStr) { return safe_(JSON.parse(jsonStr)); }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function safe_(req) {
  try { return route_(req); } catch (err) { return { ok: false, error: String(err.message || err) }; }
}

function route_(r) {
  NOCACHE_ = !!(r.nocache && String(r.nocache) !== '0' && String(r.nocache) !== 'false');
  var a = r.action;
  if (a === 'config') return cfg_();
  if (a === 'siswa_list') return siswaList_(r.kelas);
  if (a === 'siswa_info') return siswaInfo_(r.nipd, r.kode);
  if (a === 'login_siswa') return loginSiswa_(r.nipd, r.pin);
  if (a === 'cek_status_lock') return cekStatusLock_(r.nipd, r.kode, r.bagian);
  if (a === 'mulai') return mulai_(r);
  if (a === 'heartbeat') return heartbeat_(r);
  if (a === 'kirim') return kirim_(r);
  if (a === 'tunda') return tunda_(r);
  if (a === 'log_pelanggaran') return logPelanggaran_(r);
  if (a === 'selesaiPembahasan' || a === 'selesai_pembahasan') return selesaiPembahasan_(r);
  if (a === 'sertifikat_hasil') return sertifikatHasil_(r.nipd, r.kode, r.token);
  if (a === 'cek_auto_unlock') return cekAutoUnlock_(r.nipd, r.kode, r.bagian);
  if (a === 'admin_paket') return adminPaket_(r.token);
  if (a === 'admin_login') return adminLogin_(r.pin);
  if (a === 'guru_bagian') return guruBagian_(r.token, r.bagian, r.kode);
  if (a === 'admin_monitor') return adminMonitor_(r.token, r.kode);
  if (a === 'admin_rekap') return adminRekap_(r.token, r.kode);
  if (a === 'admin_clear_cache') { admin_(r.token); clearCache(); return { ok: true }; }
  if (a === 'update_config_lock') return updateConfigLock_(r.token, r.lock, r.auto_unlock, r.waktu, r.pembahasan_aktif);
  if (a === 'unlock_siswa') return unlockSiswa_(r.token, r.nipd, r.kode, r.bagian);
  if (a === 'cek_tugas') return cekTugas_(r.nipd, r.token);
  if (a === 'simpan_upaya_tugas') return simpanUpayaTugas_(r.nipd, r.token, r.upaya);
  if (a === 'simpan_respon_tugas') return simpanResponTugas_(r.nipd, r.token, r.komentar, r.tanggapan);
  if (a === 'export_all_sheets') return exportAllSheets_(r.pin);
  // Game endpoints (Games.gs)
  if (a === 'login_game') return loginGame_(r.nipd, r.pin, r.game_id);
  if (a === 'log_game_activity') return logGameActivity_(r.token, r);
  if (a === 'get_game_progress') return getGameProgress_(r.token, r.game_id);
  if (a === 'get_game_leaderboard') return getGameLeaderboard_(r.game_id, r.kelas);
  if (a === 'admin_game_monitoring') return adminGameMonitoring_(r.pin, r.game_id, r.kelas);
  throw new Error('Aksi tidak dikenal: ' + a);
}

// ---------- Spreadsheet & cache ----------
function ss_() {
  var a = SpreadsheetApp.getActiveSpreadsheet();
  if (a) return a;
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Spreadsheet tidak ditemukan. Isi Script Property SPREADSHEET_ID.');
  return SpreadsheetApp.openById(id);
}

function sheet_(n) {
  var s = ss_().getSheetByName(n);
  if (!s) throw new Error('Sheet tidak ada: ' + n);
  return s;
}

var CH = 30000;

function cPut_(key, obj, ttl) {
  var s = JSON.stringify(obj), n = Math.ceil(s.length / CH) || 1, o = {};
  for (var i = 0; i < n; i++) o[key + '#' + i] = s.substr(i * CH, CH);
  o[key + '#n'] = String(n);
  try { CacheService.getScriptCache().putAll(o, ttl || TTL); } catch (e) {}
}

function cGet_(key) {
  var c = CacheService.getScriptCache(), n = c.get(key + '#n');
  if (!n) return null;
  var ks = [], i;
  for (i = 0; i < Number(n); i++) ks.push(key + '#' + i);
  var m = c.getAll(ks), s = '';
  for (i = 0; i < ks.length; i++) { if (m[ks[i]] == null) return null; s += m[ks[i]]; }
  try { return JSON.parse(s); } catch (e) { return null; }
}

function clearCache() {
  var ks = [];
  ['Info', 'Siswa', 'Penilaian', 'BankSoal', 'Status'].forEach(function (n) {
    ks.push('tbl:' + n + '#n');
    for (var i = 0; i < 40; i++) ks.push('tbl:' + n + '#' + i);
  });
  CacheService.getScriptCache().removeAll(ks);
}

var KANON_ = ['Key', 'Value', 'Kode_Penilaian', 'Nama_Penilaian', 'Tanggal_Ujian', 'Waktu_Mulai', 'Waktu_Selesai', 'Toleransi_Waktu_Menit', 'Status', 'Jumlah_Bagian', 'Acak_Soal', 'Acak_Opsi', 'Syarat_Kode_Penilaian', 'Kategori', 'Pernyataan_JSON', 'Tingkat_Kesukaran', 'No', 'NIPD', 'Nama_Lengkap', 'Kelas', 'Kode_Penilaian', 'Info_Status', 'Tipe', 'Log_Pelanggaran'];

// Samakan nama header (trim, tanpa beda huruf besar/kecil) dengan nama baku
function canon_(x) {
  var s = String(x == null ? '' : x).trim(), l = s.toLowerCase();
  for (var i = 0; i < KANON_.length; i++) { if (KANON_[i].toLowerCase() === l) return KANON_[i]; }
  return s;
}

// Ubah sel (string atau objek Date bawaan Sheets) menjadi string baku
function cel_(head, c, disp) {
  if (Object.prototype.toString.call(c) === '[object Date]') {
    if (isNaN(c.getTime())) return String(disp || '');
    if (head === 'Tanggal_Ujian') return Utilities.formatDate(c, TZ, 'yyyy-MM-dd');
    if (head === 'Waktu_Mulai' || head === 'Waktu_Selesai') {
      var m = hm_(disp);
      return m !== null ? ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2) : Utilities.formatDate(c, TZ, 'HH:mm');
    }
    return String(disp || Utilities.formatDate(c, TZ, 'yyyy-MM-dd HH:mm'));
  }
  return String(c == null ? '' : c);
}

function table_(name) {
  var k = 'tbl:' + name, t = NOCACHE_ ? null : cGet_(k);
  if (t) return t;
  var rng = sheet_(name).getDataRange(), dv = rng.getDisplayValues();
  var v = (name === 'Penilaian' && rng.getValues) ? rng.getValues() : dv.map(function (r) { return r.slice(); });
  var h = v.shift().map(function (x) { return canon_(x); }); dv.shift();
  v = v.map(function (r, ri) { return r.map(function (c, i) { return cel_(h[i], c, dv[ri] && dv[ri][i]); }); });
  var rows = v.filter(function (r) { return r.join('') !== ''; }).map(function (r) {
    var o = {};
    h.forEach(function (x, i) { o[x] = r[i]; });
    return o;
  });
  t = { h: h, rows: rows };
  cPut_(k, t, (name === 'Info' || name === 'Penilaian' || name === 'Status') ? TTL_CEPAT : TTL);
  return t;
}

function info_() {
  var o = {};
  table_('Info').rows.forEach(function (r) { o[r.Key] = r.Value; });
  return o;
}

function kunci_(fn) {
  var l = LockService.getScriptLock();
  l.waitLock(20000);
  try { return fn(); } finally { l.releaseLock(); }
}

function ts_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }

// ---------- Waktu ujian (WIB) ----------
function hm_(s) {
  var m = String(s || '').trim().match(/([0-9]{1,2})[:.]([0-9]{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function tgl_(s) {
  s = String(s || '').trim();
  var m = s.match(/^([0-9]{4})-([0-9]{2})-([0-9]{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^([0-9]{1,2})[/-]([0-9]{1,2})[/-]([0-9]{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}

function jam_(m) { return ('0' + Math.floor(m / 60)).slice(-2) + '.' + ('0' + (m % 60)).slice(-2); }

function cekWaktu_(pen) {
  var now = new Date();
  var hari = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  var mnt = hm_(Utilities.formatDate(now, TZ, 'HH:mm'));
  var a = hm_(pen.Waktu_Mulai), b = hm_(pen.Waktu_Selesai);
  if (a === null || b === null) throw new Error('Waktu_Mulai / Waktu_Selesai di sheet Penilaian belum benar (format HH:mm).');
  var c = b + (Number(pen.Toleransi_Waktu_Menit) || 0), tg = tgl_(pen.Tanggal_Ujian);
  if (tg && hari < tg) return { izin: false, kode: 'belum', pesan: 'Ujian belum dimulai. Ujian dilaksanakan tanggal ' + tg + ' pukul ' + jam_(a) + ' WIB' };
  if (tg && hari > tg) return { izin: false, kode: 'tutup', pesan: 'Akses ujian sudah ditutup.' };
  if (mnt < a) return { izin: false, kode: 'belum', pesan: 'Ujian belum dimulai. Mulai pukul ' + jam_(a) + ' WIB' };
  if (mnt <= b) return { izin: true, kode: 'tepat', status: 'Tepat Waktu', pesan: '' };
  if (mnt <= c) return { izin: true, kode: 'toleransi', status: 'Dalam Toleransi', pesan: 'Masa Toleransi Waktu (Batas akhir ' + jam_(c) + ' WIB)' };
  return { izin: false, kode: 'tutup', pesan: 'Akses ujian sudah ditutup (batas akhir ' + jam_(c) + ' WIB).' };
}

function aktif_(p) { return String(p.Status || '').trim().toLowerCase() === 'aktif'; }

function parseSkor_(val) {
  // Parse skor dengan handling koma desimal (locale Indonesia)
  // "83,33" -> 83.33, "100" -> 100, "" -> null
  var str = String(val || '').trim();
  if (str === '') return null;
  str = str.replace(',', '.'); // Ganti koma dengan titik
  var num = parseFloat(str);
  return isNaN(num) ? null : num;
}

function penilaian_(kode) {
  var r = table_('Penilaian').rows.filter(function (p) { return kode ? p.Kode_Penilaian === kode : aktif_(p); });
  if (!r.length) throw new Error('Penilaian aktif tidak ditemukan.');
  if (!aktif_(r[0])) throw new Error('Penilaian ini belum aktif atau sudah selesai.');
  return r[0];
}

// ---------- Konfigurasi & siswa ----------
function cfg_() {
  var i = info_();
  var pen = table_('Penilaian').rows.filter(aktif_)[0];
  var o = {
    ok: true,
    app: { nama: i.Nama_Web_App, sekolah: i.Sekolah, guru: i.Guru, tahun: i.Tahun_Pelajaran, semester: i.Semester },
    kelas: String(i.Daftar_Kelas || '').split('|').filter(Boolean),
    assetBase: i.GitHub_Asset_Base_URL || '',
    server_time: ts_(),
    lock_config: {
      lock_enabled: String(i.Lock || 'On').trim().toLowerCase() === 'on',
      auto_unlock_enabled: String(i.Auto_Unlock || 'Off').trim().toLowerCase() === 'on',
      waktu_auto_unlock: parseInt(String(i.Waktu_AutoUnlock || '5').replace(/[^0-9]/g, ''), 10) || 5
    },
    pembahasan_aktif: String(i.Pembahasan_Aktif || 'Ya').trim().toLowerCase() === 'ya'
  };
  o.paket = table_('Penilaian').rows.filter(aktif_).map(ringkasPaket_);
  if (pen) {
    o.penilaian = { kode: pen.Kode_Penilaian, nama: pen.Nama_Penilaian, mulai: pen.Waktu_Mulai, selesai: pen.Waktu_Selesai,
      toleransi: Number(pen.Toleransi_Waktu_Menit) || 0, tanggal: pen.Tanggal_Ujian, jumlah_bagian: Number(pen.Jumlah_Bagian) || 4 };
    try {
      var w = cekWaktu_(pen);
      o.waktu = { izin: w.izin, kode: w.kode, pesan: w.pesan, status: w.status || '' };
    } catch (e) { o.waktu = { izin: false, kode: 'error', pesan: String(e.message) }; }
  }
  return o;
}

function siswaList_(kelas) {
  var rows = table_('Siswa').rows.filter(function (s) { return s.KLS === kelas; })
    .map(function (s) { return { nipd: String(s.NIPD), nama: s.NAMA, kls: s.KLS, ruang: s.RUANG }; });
  return { ok: true, kelas: kelas, siswa: rows };
}

function siswa_(nipd) {
  var s = table_('Siswa').rows.filter(function (r) { return String(r.NIPD) === String(nipd); })[0];
  if (!s) throw new Error('Siswa tidak ditemukan.');
  return s;
}

function hasilSiswa_(nipd, kode) {
  var v = sheet_('Hasil').getDataRange().getDisplayValues(), out = {};
  for (var i = 1; i < v.length; i++) {
    if (v[i][3] === String(nipd) && v[i][2] === kode) out[Number(v[i][7])] = { row: i + 1, data: v[i] };
  }
  return out;
}

// ---------- Multi-penilaian & prasyarat ----------
function ringkasPaket_(p) {
  var sk = String(p.Syarat_Kode_Penilaian || '').trim(), sn = '', w;
  if (sk) {
    var sp = table_('Penilaian').rows.filter(function (x) { return x.Kode_Penilaian === sk; })[0];
    sn = sp ? (sp.Nama_Penilaian || sk) : sk;
  }
  try { var c = cekWaktu_(p); w = { izin: c.izin, kode: c.kode, pesan: c.pesan, status: c.status || '' }; } catch (e) { w = { izin: false, kode: 'error', pesan: String(e.message) }; }
  return { kode: p.Kode_Penilaian, nama: p.Nama_Penilaian, tanggal: p.Tanggal_Ujian, mulai: p.Waktu_Mulai, selesai: p.Waktu_Selesai,
    toleransi: Number(p.Toleransi_Waktu_Menit) || 0, jumlah_bagian: Number(p.Jumlah_Bagian) || 4, syarat_kode: sk, syarat_nama: sn, waktu: w };
}

// Prasyarat: semua bagian pada penilaian syarat harus berstatus Selesai
function syarat_(nipd, pen) {
  var sk = String(pen.Syarat_Kode_Penilaian || '').trim();
  if (!sk) return { ok: true, kode: '', nama: '' };
  var sp = table_('Penilaian').rows.filter(function (x) { return x.Kode_Penilaian === sk; })[0];
  if (!sp) return { ok: false, kode: sk, nama: sk, hilang: true };
  var nb = Number(sp.Jumlah_Bagian) || 4, hs = hasilSiswa_(nipd, sk), ok = true;
  for (var b = 1; b <= nb; b++) { if (!(hs[b] && hs[b].data[11] === 'Selesai')) ok = false; }
  return { ok: ok, kode: sk, nama: sp.Nama_Penilaian || sk };
}

function pesanSyarat_(sy) {
  return sy.hilang ? 'Penilaian syarat ' + sy.kode + ' tidak ditemukan di sheet Penilaian.' : 'Selesaikan terlebih dahulu ' + sy.nama;
}

function daftarPaket_(nipd) {
  return table_('Penilaian').rows.filter(aktif_).map(function (p) {
    var o = ringkasPaket_(p), sy = syarat_(nipd, p);
    o.terkunci = !sy.ok;
    o.pesan_kunci = sy.ok ? '' : pesanSyarat_(sy);
    o.status_info = statusSiswa_(nipd, p.Kode_Penilaian);
    return o;
  });
}

function statusSiswa_(nipd, kode) {
  if (!ss_().getSheetByName('Status')) return [];
  var n = String(nipd || '').trim(), k = String(kode || '').trim();
  var rows = table_('Status').rows.filter(function (r) {
    return String(r.NIPD || '').trim() === n && String(r.Kode_Penilaian || '').trim() === k;
  });
  return rows.map(function (r) {
    var t = Number(r.Tipe) || 2;
    return { pesan: String(r.Info_Status || '').trim(), tipe: t };
  }).filter(function (x) { return x.pesan !== ''; });
}

function siswaInfo_(nipd, kode) {
  var s = siswa_(nipd), pen = penilaian_(kode), nb = Number(pen.Jumlah_Bagian) || 4;
  var hs = hasilSiswa_(nipd, pen.Kode_Penilaian), st = [];
  for (var b = 1; b <= nb; b++) {
    var h = hs[b], sel = h && h.data[11] === 'Selesai', mnt = h && h.data[11] === 'Menunggu Pembahasan';
    st.push({ bagian: b, status: !h ? 'Belum' : (sel ? 'Selesai' : (mnt ? 'Menunggu Pembahasan' : 'Berjalan')), skor: (sel || mnt) ? parseSkor_(h.data[8]) : null });
  }
  var statusInfo = statusSiswa_(nipd, pen.Kode_Penilaian);
  
  // Cek status Cek_Tugas dari sheet Info
  var info = info_();
  var cekTugasAktif = String(info.Cek_Tugas || '').trim().toLowerCase() === 'on';
  
  return { ok: true, siswa: { nipd: String(s.NIPD), nama: s.NAMA, nisn: s.NISN, kls: s.KLS, ruang: s.RUANG, no_peserta: s['NO-PESERTA'] },
    penilaian: { kode: pen.Kode_Penilaian, nama: pen.Nama_Penilaian }, bagian: st, paket: daftarPaket_(nipd), status_info: statusInfo, cek_tugas_aktif: cekTugasAktif };
}

// ---------- PIN & sesi ----------
function pinOk_(s, pin) {
  var p = String(s.PIN || '').replace(/[^0-9]/g, '');
  while (p.length < 8) p = '0' + p;
  return p === String(pin || '').replace(/[^0-9]/g, '');
}

function cekPin_(s, pin) {
  var c = CacheService.getScriptCache(), k = 'gagal:' + s.NIPD, n = Number(c.get(k) || 0);
  if (n >= 5) throw new Error('Terlalu banyak PIN salah. Coba lagi dalam 5 menit.');
  if (!pinOk_(s, pin)) {
    c.put(k, String(n + 1), 300);
    throw new Error('PIN salah. Gunakan tanggal lahir format ddmmyyyy.');
  }
  c.remove(k);
}

// PIN Masuk (gerbang dashboard siswa)
function loginSiswa_(nipd, pin) {
  var s = siswa_(nipd);
  cekPin_(s, pin);
  var token = Utilities.getUuid();
  CacheService.getScriptCache().put('login:' + nipd, token, SESI_TTL);
  return { ok: true, token: token, nama: s.NAMA };
}

function sesiSet_(nipd, kode, o) {
  o.kat = kategori_(nipd); // kategori dikunci selama sesi agar paket soal saat kirim sama dengan saat mulai
  CacheService.getScriptCache().put('sesi:' + nipd + ':' + kode, JSON.stringify(o), SESI_TTL);
}

function sesi_(nipd, kode, token, bag) {
  var v = CacheService.getScriptCache().get('sesi:' + nipd + ':' + kode), o = v ? JSON.parse(v) : null;
  if (!o || o.token !== token || o.bagian !== bag) throw new Error('Sesi tidak valid atau berakhir. Masukkan PIN kembali.');
  return o;
}

// ---------- Pengacakan deterministik (per siswa) ----------
function hash_(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function rng_(seed) {
  var a = hash_(seed);
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuf_(arr, seed) {
  var r = rng_(seed), a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(r() * (i + 1)), t = a[i];
    a[i] = a[j]; a[j] = t;
  }
  return a;
}

// Opsi berurutan (angka, atau '1 dan 2') tidak diacak agar tetap logis
function urut_(o) {
  return o.every(function (x) { return /^(hanya )?[0-9., ]+(dan [0-9., ]+)?( cm| m| tahun)?$/.test(String(x.t)); });
}

// ---------- Paket soal ----------
// Kategori siswa: A = Mahir, B = Menengah, C = Dasar (kosong/tidak dikenal = B)
var BOBOT_KAT_ = {
  A: { 'Sulit': 60, 'Sedang': 25, 'Asli': 10, 'Mudah': 5 },
  B: { 'Sedang': 50, 'Asli': 25, 'Mudah': 15, 'Sulit': 10 },
  C: { 'Mudah': 60, 'Sedang': 25, 'Asli': 15, 'Sulit': 0 }
};

function kategori_(nipd) {
  var k = String(siswa_(nipd).Kategori || '').trim().toUpperCase();
  return BOBOT_KAT_[k] ? k : 'B';
}

// Seed 1 = soal asli; seed lain memakai kolom Tingkat_Kesukaran (Mudah/Sedang/Sulit)
function peranSeed_(s) { return Number(s.Seed_ID) === 1 ? 'Asli' : String(s.Tingkat_Kesukaran || '').trim(); }

// Pemilihan adaptif hanya bila semua seed pada nomor itu memiliki Tingkat_Kesukaran valid
function adaptif_(l) {
  return l.length > 1 && l.every(function (s) { return ['Mudah', 'Sedang', 'Sulit'].indexOf(String(s.Tingkat_Kesukaran || '').trim()) >= 0; });
}

// Deterministic weighted random selection: PRNG berbasis NIPD + Kode_Penilaian + Nomor_Soal
function pilihAdaptif_(l, kat, nipd, kode, no) {
  var w = BOBOT_KAT_[kat], tot = 0;
  var bobot = l.map(function (s) { var b = w[peranSeed_(s)] || 0; tot += b; return b; });
  if (tot <= 0) return l[hash_(nipd + '|' + kode + '|' + no) % l.length];
  var x = rng_(nipd + '|' + kode + '|' + no + '|adaptif')() * tot, acc = 0, i;
  for (i = 0; i < l.length; i++) { acc += bobot[i]; if (bobot[i] > 0 && x < acc) return l[i]; }
  for (i = l.length - 1; i >= 0; i--) { if (bobot[i] > 0) return l[i]; }
  return l[0];
}

function pernyataan_(s) { return JSON.parse(s.Pernyataan_JSON || '[]'); }

function paket_(nipd, pen, bagian, kat) {
  var bank = table_('BankSoal').rows.filter(function (s) {
    return s.Kode_Penilaian === pen.Kode_Penilaian && Number(s.Bagian) === bagian;
  });
  var by = {};
  bank.forEach(function (s) { (by[s.Nomor_Urut] = by[s.Nomor_Urut] || []).push(s); });
  var nos = Object.keys(by).map(Number).sort(function (a, b) { return a - b; });
  kat = kat || kategori_(nipd);
  var pilih = nos.map(function (no) {
    var l = by[no].sort(function (x, y) { return Number(x.Seed_ID) - Number(y.Seed_ID); });
    if (adaptif_(l)) return pilihAdaptif_(l, kat, nipd, pen.Kode_Penilaian, no);
    return l[hash_(nipd + '|' + pen.Kode_Penilaian + '|' + no) % l.length];
  });
  if (pen.Acak_Soal === 'Ya') pilih = shuf_(pilih, nipd + '|' + pen.Kode_Penilaian + '|urut|' + bagian);
  return pilih;
}

function opsiPG_(s, nipd, pen) {
  var o = ['A', 'B', 'C', 'D'].map(function (k) { return { asli: k, t: s['Opsi_' + k] }; });
  if (pen.Acak_Opsi === 'Ya' && !urut_(o)) o = shuf_(o, nipd + '|' + s.ID_Soal + '|opsi');
  return o.map(function (x, i) { return { k: 'ABCD'.charAt(i), t: x.t, asli: x.asli }; });
}

function langkah_(s, nipd, pen) {
  var L = JSON.parse(s.Langkah_JSON || '[]');
  return L.map(function (l) {
    if (l.tipe === 'pilih' && pen.Acak_Opsi === 'Ya') l.opsi = shuf_(l.opsi, nipd + '|' + s.ID_Soal + '|' + l.id);
    return l;
  });
}

// Soal untuk browser: TANPA kunci dan TANPA pembahasan
function soalKlien_(s, nipd, pen, urut) {
  var q = { id: s.ID_Soal, no: Number(s.Nomor_Urut), urut: urut, tipe: s.Tipe || 'PG', kisi: s.Kisi_Kisi,
    pertanyaan: s.Pertanyaan, gambar: s.Nama_File_Gambar || '' };
  if (q.tipe === 'BENAR_SALAH') {
    q.pernyataan = pernyataan_(s).map(function (p) { return { id: p.id, t: p.t }; });
  } else if (q.tipe === 'URAIAN') {
    q.langkah = langkah_(s, nipd, pen).map(function (l) {
      var o = { id: l.id, label: l.label, tipe: l.tipe };
      if (l.tipe === 'pilih') o.opsi = l.opsi;
      return o;
    });
  } else {
    q.opsi = opsiPG_(s, nipd, pen).map(function (x) { return { k: x.k, t: x.t }; });
  }
  return q;
}

// ---------- Penilaian jawaban ----------
function angka_(v) {
  var s = String(v == null ? '' : v).replace(/âˆ’/g, '-').replace(/ /g, '');
  if (s === '') return NaN;
  if (/^-?[0-9]{1,3}([.][0-9]{3})+$/.test(s)) s = s.replace(/[.]/g, '');
  else s = s.replace(',', '.');
  if (!/^-?[0-9]*[.]?[0-9]+$/.test(s)) return NaN;
  return parseFloat(s);
}

function cocok_(l, v) {
  if (l.tipe === 'pilih') return String(v == null ? '' : v) === String(l.kunci);
  var a = angka_(v);
  return !isNaN(a) && Math.abs(a - Number(l.kunci)) <= (Number(l.toleransi) || 0) + 1e-9;
}

function nilai_(s, nipd, pen, jaw) {
  var bobot = Number(s.Bobot) || 1;
  if (s.Tipe === 'CHECKBOX') {
    var kn = String(s.Kunci_Jawaban || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    var kd = [];
    opsiPG_(s, nipd, pen).forEach(function (x) { if (kn.indexOf(x.asli) >= 0) kd.push(x.k); });
    var jw = (Object.prototype.toString.call(jaw) === '[object Array]' ? jaw : []).filter(function (x, i, a) {
      return typeof x === 'string' && x.length === 1 && 'ABCD'.indexOf(x) >= 0 && a.indexOf(x) === i;
    }).sort();
    kd.sort();
    var bc = kd.length > 0 && kd.join() === jw.join();
    return { benar: bc, poin: bc ? 1 : 0, bobot: bobot, jawab: jw, kunci: kd };
  }
  if (s.Tipe === 'BENAR_SALAH') {
    var dt = [], sm = true;
    pernyataan_(s).forEach(function (p) {
      var v = (jaw && typeof jaw === 'object') ? jaw[p.id] : undefined;
      if (v === 'B' || v === 'true') v = true; else if (v === 'S' || v === 'false') v = false;
      var ok2 = (v === true || v === false) && v === p.k;
      if (!ok2) sm = false;
      dt.push({ id: p.id, t: p.t, jawab: v === true ? 'B' : (v === false ? 'S' : ''), kunci: p.k ? 'B' : 'S', benar: ok2 });
    });
    var bs = sm && dt.length > 0;
    return { benar: bs, poin: bs ? 1 : 0, bobot: bobot, pernyataan: dt };
  }
  if ((s.Tipe || 'PG') === 'URAIAN') {
    var tot = 0, ok = 0, det = [];
    langkah_(s, nipd, pen).forEach(function (l) {
      var b = Number(l.bobot) || 1, v = (jaw || {})[l.id], benar = cocok_(l, v);
      tot += b;
      if (benar) ok += b;
      det.push({ id: l.id, label: l.label, jawab: v == null ? '' : v, kunci: l.kunci, benar: benar });
    });
    return { benar: tot > 0 && ok === tot, poin: tot ? ok / tot : 0, bobot: bobot, langkah: det };
  }
  var kk = '';
  opsiPG_(s, nipd, pen).forEach(function (x) { if (x.asli === s.Kunci_Jawaban) kk = x.k; });
  var b = jaw === kk;
  return { benar: b, poin: b ? 1 : 0, bobot: bobot, jawab: jaw || '', kunci: kk };
}

function review_(nipd, pen, bag, detail) {
  var info = info_();
  var pembahasanAktif = String(info.Pembahasan_Aktif || 'Ya').trim().toLowerCase() === 'ya';
  
  var bank = {};
  table_('BankSoal').rows.forEach(function (s) { bank[s.ID_Soal] = s; });
  return (detail.soal || []).map(function (id, i) {
    var s = bank[id];
    if (!s) return null;
    
    var hasil = nilai_(s, nipd, pen, (detail.jawaban || {})[id]);
    
    // Jika Pembahasan_Aktif = Tidak, hapus kunci jawaban dari hasil
    if (!pembahasanAktif) {
      hasil = { jawab: hasil.jawab, benar: null, poin: hasil.poin }; // Hapus info kunci, pertahankan jawab
    }
    
    return { 
      soal: soalKlien_(s, nipd, pen, i + 1), 
      pembahasan: pembahasanAktif ? s.Pembahasan : '', // Kosongkan pembahasan jika nonaktif
      hasil: hasil 
    };
  }).filter(Boolean);
}

// ---------- Tulis Hasil & Monitoring ----------
function hasilTulis_(row, v) {
  var sh = sheet_('Hasil');
  if (!row) row = sh.getLastRow() + 1;
  var out = v.slice();
  while (out.length < 13) out.push('');
  if (sh.getLastRow() >= 1 && !sh.getRange(1, 13, 1, 1).getDisplayValues()[0][0]) {
    sh.getRange(1, 13, 1, 1).setValues([['Log_Pelanggaran']]);
  }
  var rg = sh.getRange(row, 1, 1, 13);
  rg.setNumberFormats([out.map(function (_, i) { return i === 8 ? 'General' : '@'; })]);
  rg.setValues([out]);
  return row;
}

function mon_(s, kode, bagian, soalKe, status, logPelanggaran) {
  var sh = sheet_('Monitoring'), last = sh.getLastRow(), row = 0, i;
  var ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues() : [];
  for (i = 0; i < ids.length; i++) { if (ids[i][0] === String(s.NIPD)) { row = i + 2; break; } }
  if (!row) row = last + 1;
  if (last >= 1 && !sh.getRange(1, 10, 1, 1).getDisplayValues()[0][0]) {
    sh.getRange(1, 10, 1, 1).setValues([['Log_Pelanggaran']]);
  }
  var prevLog = '';
  if (logPelanggaran === undefined && row <= last) {
    prevLog = sh.getRange(row, 10, 1, 1).getDisplayValues()[0][0] || '';
  }
  var pel = logPelanggaran === undefined ? prevLog : String(logPelanggaran);
  var v = [String(s.NIPD), s.NAMA, s.KLS, s.RUANG, kode, bagian, soalKe, status, ts_(), pel];
  var rg = sh.getRange(row, 1, 1, 10);
  rg.setNumberFormats([v.map(function (_, j) { return (j === 5 || j === 6 || j === 9) ? 'General' : '@'; })]);
  rg.setValues([v]);
}

// ---------- Alur siswa ----------
// ---------- Cek Status Lock (sebelum tampilkan modal PIN) ----------
function cekStatusLock_(nipd, kode, bagian) {
  var pen = penilaian_(kode), bag = Number(bagian);
  var nb = Number(pen.Jumlah_Bagian) || 4;
  if (!(bag >= 1 && bag <= nb)) throw new Error('Bagian tidak valid.');
  
  var hs = hasilSiswa_(nipd, kode);
  
  // Cek status terkunci
  if (hs[bag] && hs[bag].data[11] === 'Terkunci') {
    var detail = JSON.parse(hs[bag].data[9] || '{}');
    var pelanggaran = detail.log_pelanggaran || [];
    var unlockCount = detail.unlock_count || 0;
    
    // Cek auto unlock
    var cfg = cfg_();
    var lockCfg = cfg.lock_config || {};
    var canAutoUnlock = false;
    var sisaMenit = 0;
    
    if (lockCfg.auto_unlock_enabled && unlockCount < 3) {
      var lastLock = pelanggaran[pelanggaran.length - 1];
      if (lastLock && lastLock.waktu) {
        var waktuLock = new Date(lastLock.waktu);
        var sekarang = new Date();
        var selisihMenit = Math.floor((sekarang - waktuLock) / 60000);
        var waktuAutoUnlock = Number(lockCfg.waktu_auto_unlock) || 5;
        
        if (selisihMenit >= waktuAutoUnlock) {
          // Auto unlock
          canAutoUnlock = true;
          kunci_(function () {
            var h = hasilSiswa_(nipd, kode)[bag];
            if (h && h.data[11] === 'Terkunci') {
              var v = h.data.slice();
              v[11] = 'Berjalan';
              hasilTulis_(h.row, v);
            }
          });
        } else {
          sisaMenit = waktuAutoUnlock - selisihMenit;
        }
      }
    }
    
    if (!canAutoUnlock) {
      var pesan = 'Kamu sedang dikunci, tidak bisa lanjut. ';
      if (lockCfg.auto_unlock_enabled && unlockCount < 3) {
        pesan += 'Silakan tunggu ' + sisaMenit + ' menit atau lapor guru.';
      } else {
        pesan += 'Hubungi guru untuk membuka kunci.';
      }
      
      return {
        ok: true,
        terkunci: true,
        pesan: pesan,
        jumlah_pelanggaran: pelanggaran.length,
        unlock_count: unlockCount,
        sisa_menit: sisaMenit,
        auto_unlock_enabled: lockCfg.auto_unlock_enabled && unlockCount < 3
      };
    }
  }
  
  return { ok: true, terkunci: false };
}

function mulai_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  var nb = Number(pen.Jumlah_Bagian) || 4;
  if (!(bag >= 1 && bag <= nb)) throw new Error('Bagian tidak valid.');
  var s = siswa_(nipd);
  cekPin_(s, r.pin);
  var hs = hasilSiswa_(nipd, kode);
  
  // Cek status terkunci
  if (hs[bag] && hs[bag].data[11] === 'Terkunci') {
    var detail = JSON.parse(hs[bag].data[9] || '{}');
    var pelanggaran = detail.log_pelanggaran || [];
    throw new Error('TERKUNCI||' + JSON.stringify({ jumlah: pelanggaran.length, log: pelanggaran }));
  }
  
  if (bag > 1 && !(hs[bag - 1] && hs[bag - 1].data[11] === 'Selesai')) throw new Error(hs[bag - 1] && hs[bag - 1].data[11] === 'Menunggu Pembahasan' ? 'Buka dan selesaikan pembahasan Bagian ' + (bag - 1) + ' terlebih dahulu (centang 2 kotak konfirmasi).' : 'Selesaikan Bagian ' + (bag - 1) + ' terlebih dahulu.');
  var token = Utilities.getUuid();
  if (hs[bag] && hs[bag].data[11] === 'Menunggu Pembahasan') {
    sesiSet_(nipd, kode, { token: token, bagian: bag });
    kunci_(function () { mon_(s, kode, bag, 1, 'Membaca Pembahasan'); });
    return { ok: true, selesai: false, menunggu: true, token: token, bagian: bag, skor: Number(hs[bag].data[8]),
      review: review_(nipd, pen, bag, JSON.parse(hs[bag].data[9] || '{}')) };
  }
  if (hs[bag] && hs[bag].data[11] === 'Selesai') {
    sesiSet_(nipd, kode, { token: token, bagian: bag });
    return { ok: true, selesai: true, token: token, bagian: bag, skor: Number(hs[bag].data[8]),
      review: review_(nipd, pen, bag, JSON.parse(hs[bag].data[9] || '{}')) };
  }
  var w = cekWaktu_(pen);
  var sy = syarat_(nipd, pen);
  if (!sy.ok) throw new Error(pesanSyarat_(sy));
  if (!w.izin) throw new Error(w.pesan);
  var statusWaktu = w.status;
  var paket = paket_(nipd, pen, bag);
  var jawabanAwal = {}, idxAwal = 0, pelanggaranAwal = 0;
  kunci_(function () {
    var h = hasilSiswa_(nipd, kode)[bag];
    if (h) {
      statusWaktu = h.data[10] || w.status;
      if (h.data[11] === 'Berjalan') {
        var detail = JSON.parse(h.data[9] || '{}');
        jawabanAwal = detail.jawaban || {};
        idxAwal = Number(detail.idx) || 0;
        pelanggaranAwal = (detail.log_pelanggaran || []).length;
      }
    } else {
      hasilTulis_(0, [ts_(), '', kode, nipd, s.NAMA, s.KLS, s.RUANG, bag, '', '', w.status, 'Berjalan', '']);
    }
    mon_(s, kode, bag, idxAwal + 1, 'Sedang Mengerjakan');
  });
  sesiSet_(nipd, kode, { token: token, bagian: bag });
  return { ok: true, selesai: false, token: token, bagian: bag, waktu: { kode: w.kode, pesan: w.pesan, status: statusWaktu },
    soal: paket.map(function (q, i) { return soalKlien_(q, nipd, pen, i + 1); }), jawaban_awal: jawabanAwal, idx_awal: idxAwal, pelanggaran_awal: pelanggaranAwal };
}

// Siswa menuntaskan ceklis pembahasan: Menunggu Pembahasan -> Selesai
function selesaiPembahasan_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  sesi_(nipd, kode, r.token, bag);
  var s = siswa_(nipd);
  kunci_(function () {
    var h = hasilSiswa_(nipd, kode)[bag];
    if (!h) throw new Error('Data pengerjaan tidak ditemukan.');
    if (h.data[11] === 'Berjalan') throw new Error('Kirim jawaban Bagian ' + bag + ' terlebih dahulu.');
    if (h.data[11] === 'Menunggu Pembahasan') { var v = h.data.slice(); v[11] = 'Selesai'; hasilTulis_(h.row, v); }
    mon_(s, kode, bag, Number(r.soal_ke) || 0, 'Selesai Pembahasan Bagian ' + bag);
  });
  return { ok: true, bagian: bag, status: 'Selesai' };
}

function heartbeat_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  sesi_(nipd, kode, r.token, bag);
  var s = siswa_(nipd), st = r.status;
  if (['Sedang Mengerjakan', 'Membaca Pembahasan', 'Selesai'].indexOf(st) < 0) st = 'Sedang Mengerjakan';
  if (st === 'Selesai') {
    var hs = hasilSiswa_(nipd, kode), nb = Number(pen.Jumlah_Bagian) || 4, n = 0;
    for (var b = 1; b <= nb; b++) { if (hs[b] && hs[b].data[11] === 'Selesai') n++; }
    if (n < nb) st = 'Sedang Mengerjakan';
  }
  var l = LockService.getScriptLock();
  if (!l.tryLock(8000)) return { ok: true, tunda: true };
  try { mon_(s, kode, bag, Number(r.soal_ke) || 0, st); } finally { l.releaseLock(); }
  return { ok: true };
}

function kirim_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  sesi_(nipd, kode, r.token, bag);
  var s = siswa_(nipd), jaw = r.jawaban || {}, paket = paket_(nipd, pen, bag, sesi_(nipd, kode, r.token, bag).kat);
  var tot = 0, ok = 0, ids = [], simpan = {};
  paket.forEach(function (q) {
    var n = nilai_(q, nipd, pen, jaw[q.ID_Soal]);
    tot += n.bobot;
    ok += n.poin * n.bobot;
    ids.push(q.ID_Soal);
    simpan[q.ID_Soal] = jaw[q.ID_Soal] == null ? '' : jaw[q.ID_Soal];
  });
  var skor = tot ? Math.round(ok / tot * 10000) / 100 : 0, detail = { soal: ids, jawaban: simpan };
  var hasil = kunci_(function () {
    var h = hasilSiswa_(nipd, kode)[bag];
    if (!h) throw new Error('Data pengerjaan tidak ditemukan. Mulai ulang bagian ini.');
    if (h.data[11] === 'Selesai' || h.data[11] === 'Menunggu Pembahasan') return { skor: Number(h.data[8]), detail: JSON.parse(h.data[9] || '{}') };
    var oldDetail = {};
    try { oldDetail = JSON.parse(h.data[9] || '{}'); } catch (e) {}
    if (oldDetail.log_pelanggaran && oldDetail.log_pelanggaran.length) detail.log_pelanggaran = oldDetail.log_pelanggaran;
    var v = h.data.slice();
    v[1] = ts_(); v[8] = skor; v[9] = JSON.stringify(detail); v[11] = 'Menunggu Pembahasan';
    hasilTulis_(h.row, v);
    mon_(s, kode, bag, paket.length, 'Membaca Pembahasan');
    return { skor: skor, detail: detail };
  });
  return { ok: true, skor: hasil.skor, review: review_(nipd, pen, bag, hasil.detail) };
}

// ---------- Tunda (simpan progres sementara) ----------
function tunda_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  sesi_(nipd, kode, r.token, bag);
  var s = siswa_(nipd), jaw = r.jawaban || {}, paket = paket_(nipd, pen, bag, sesi_(nipd, kode, r.token, bag).kat);
  var ids = [], simpan = {};
  paket.forEach(function (q) {
    ids.push(q.ID_Soal);
    simpan[q.ID_Soal] = jaw[q.ID_Soal] == null ? '' : jaw[q.ID_Soal];
  });
  var idx = Number(r.idx) || 0;
  kunci_(function () {
    var h = hasilSiswa_(nipd, kode)[bag];
    if (!h) throw new Error('Data pengerjaan tidak ditemukan. Mulai ulang bagian ini.');
    if (h.data[11] === 'Selesai' || h.data[11] === 'Menunggu Pembahasan') return;
    var oldDetail = {};
    try { oldDetail = JSON.parse(h.data[9] || '{}'); } catch (e) {}
    var detail = { soal: ids, jawaban: simpan, idx: idx };
    if (oldDetail.log_pelanggaran && oldDetail.log_pelanggaran.length) detail.log_pelanggaran = oldDetail.log_pelanggaran;
    var v = h.data.slice();
    v[9] = JSON.stringify(detail);
    v[11] = 'Berjalan';
    hasilTulis_(h.row, v);
    mon_(s, kode, bag, idx + 1, 'Tunda Sementara');
  });
  return { ok: true, bagian: bag };
}

// ---------- Log Pelanggaran Anti-Cheat ----------
function logPelanggaran_(r) {
  var pen = penilaian_(r.kode), kode = pen.Kode_Penilaian, nipd = String(r.nipd), bag = Number(r.bagian);
  sesi_(nipd, kode, r.token, bag);
  var s = siswa_(nipd), jenis = String(r.jenis || 'unknown').slice(0, 60), waktu = ts_();
  var jumlah = 0, terkunci = false, unlockCount = 0;
  
  // Baca config Lock dari sheet Info
  var info = info_();
  var lockEnabled = String(info.Lock || 'On').trim().toLowerCase() === 'on';
  
  kunci_(function () {
    var h = hasilSiswa_(nipd, kode)[bag];
    if (!h || h.data[11] !== 'Berjalan') return;
    var v = h.data.slice();
    var detail = {};
    try { detail = JSON.parse(v[9] || '{}'); } catch (e) {}
    var arr = Array.isArray(detail.log_pelanggaran) ? detail.log_pelanggaran : [];
    arr.push({ jenis: jenis, waktu: waktu });
    detail.log_pelanggaran = arr;
    jumlah = arr.length;
    unlockCount = Number(detail.unlock_count) || 0;
    
    // Progressive lock system (hanya jika Lock = On):
    // Lock 1: 6 pelanggaran
    // Lock 2: 10 pelanggaran total (6 + 4)
    // Lock 3: 12 pelanggaran total (6 + 4 + 2)
    // Lock 4+: setiap +2 pelanggaran (14, 16, 18, ...)
    if (lockEnabled) {
      var threshold = 6;
      if (unlockCount >= 1) threshold += 4;
      if (unlockCount >= 2) threshold += 2;
      if (unlockCount >= 3) threshold += (unlockCount - 2) * 2;
      
      if (jumlah >= threshold && v[11] !== 'Terkunci') {
        v[11] = 'Terkunci';
        detail.lock_at = jumlah;
        detail.lock_time = waktu; // Simpan timestamp penguncian untuk auto-unlock
        terkunci = true;
      }
    }
    
    var logText = arr.map(function (x) { return x.jenis + '@' + x.waktu; }).join('||');
    while (v.length < 13) v.push('');
    v[9] = JSON.stringify(detail);
    v[12] = logText;
    hasilTulis_(h.row, v);
    mon_(s, kode, bag, Number(r.soal_ke) || 1, terkunci ? 'Terkunci (Pelanggaran)' : 'Sedang Mengerjakan', logText);
  });
  return { ok: true, jumlah: jumlah, terkunci: terkunci, unlock_count: unlockCount };
}

// ---------- Unlock Siswa (Admin) ----------
function unlockSiswa_(token, nipd, kode, bagian) {
  admin_(token);
  var pen = penilaian_(kode), k = pen.Kode_Penilaian, n = String(nipd), bag = Number(bagian);
  var hasil = kunci_(function () {
    var h = hasilSiswa_(n, k)[bag];
    if (!h) throw new Error('Data pengerjaan tidak ditemukan.');
    if (h.data[11] !== 'Terkunci') throw new Error('Siswa tidak dalam status terkunci.');
    var v = h.data.slice();
    var detail = {};
    try { detail = JSON.parse(v[9] || '{}'); } catch (e) {}
    
    // Increment unlock_count
    var unlockCount = (Number(detail.unlock_count) || 0) + 1;
    detail.unlock_count = unlockCount;
    detail.unlock_history = detail.unlock_history || [];
    detail.unlock_history.push({ waktu: ts_(), by: 'Admin', at_pelanggaran: (detail.log_pelanggaran || []).length });
    
    v[9] = JSON.stringify(detail);
    v[11] = 'Berjalan';
    hasilTulis_(h.row, v);
    var s = siswa_(n);
    mon_(s, k, bag, 0, 'Di-unlock oleh Admin');
    
    var totalPelanggaran = (detail.log_pelanggaran || []).length;
    var nextThreshold = 6;
    if (unlockCount >= 1) nextThreshold += 4;
    if (unlockCount >= 2) nextThreshold += 2;
    if (unlockCount >= 3) nextThreshold += (unlockCount - 2) * 2;
    
    return { nipd: n, nama: s.NAMA, bagian: bag, unlock_count: unlockCount, total_pelanggaran: totalPelanggaran, next_lock: nextThreshold };
  });
  return { ok: true, siswa: hasil };
}

// ---------- Cek & Auto-Unlock ----------
function cekAutoUnlock_(nipd, kode, bagian) {
  var info = info_();
  var autoUnlockEnabled = String(info.Auto_Unlock || 'Off').trim().toLowerCase() === 'on';
  var waktuAutoUnlock = parseInt(String(info.Waktu_AutoUnlock || '5').replace(/[^0-9]/g, ''), 10) || 5;
  
  if (!autoUnlockEnabled) {
    return { ok: true, auto_unlock: false, locked: false };
  }
  
  var pen = penilaian_(kode), k = pen.Kode_Penilaian, n = String(nipd), bag = Number(bagian);
  var result = { ok: true, auto_unlock: true, locked: false, can_auto_unlock: false, remaining_seconds: 0 };
  
  kunci_(function () {
    var h = hasilSiswa_(n, k)[bag];
    if (!h || h.data[11] !== 'Terkunci') {
      result.locked = false;
      return;
    }
    
    result.locked = true;
    var v = h.data.slice();
    var detail = {};
    try { detail = JSON.parse(v[9] || '{}'); } catch (e) {}
    
    var unlockCount = Number(detail.unlock_count) || 0;
    
    // Auto-unlock hanya untuk lock ke-1, ke-2, ke-3 (unlock_count < 3)
    if (unlockCount >= 3) {
      result.can_auto_unlock = false;
      result.message = 'Penguncian ke-4 dan seterusnya hanya dapat dibuka manual oleh Guru/Admin.';
      return;
    }
    
    var lockTime = detail.lock_time;
    if (!lockTime) {
      result.can_auto_unlock = false;
      return;
    }
    
    // Hitung selisih waktu
    var now = new Date();
    var lockDate = new Date(lockTime.replace(' ', 'T'));
    var diffMs = now - lockDate;
    var diffMinutes = diffMs / (1000 * 60);
    
    if (diffMinutes >= waktuAutoUnlock) {
      // Auto-unlock!
      unlockCount++;
      detail.unlock_count = unlockCount;
      detail.unlock_history = detail.unlock_history || [];
      detail.unlock_history.push({ waktu: ts_(), by: 'Auto_Unlock', at_pelanggaran: (detail.log_pelanggaran || []).length });
      
      v[9] = JSON.stringify(detail);
      v[11] = 'Berjalan';
      hasilTulis_(h.row, v);
      
      var s = siswa_(n);
      mon_(s, k, bag, 0, 'Auto-Unlock (Lock ke-' + (unlockCount) + ')');
      
      result.unlocked = true;
      result.unlock_count = unlockCount;
      result.message = 'Kunci berhasil dibuka otomatis. Silakan lanjutkan ujian.';
    } else {
      // Masih terkunci, kirim sisa waktu
      var remainingSeconds = Math.ceil((waktuAutoUnlock * 60) - (diffMs / 1000));
      result.can_auto_unlock = true;
      result.remaining_seconds = remainingSeconds;
      result.unlock_count = unlockCount;
      result.message = 'Ujian terkunci (Lock ke-' + (unlockCount + 1) + '). Kunci akan terbuka otomatis dalam ' + Math.ceil(remainingSeconds / 60) + ' menit.';
    }
  });
  
  return result;
}

// ---------- Update Config Lock (Admin) ----------
function updateConfigLock_(token, lockValue, autoUnlockValue, waktuAutoUnlock, pembahasanAktif) {
  admin_(token);
  
  var sh = sheet_('Info');
  var rows = sh.getDataRange().getValues();
  var updated = false;
  
  for (var i = 1; i < rows.length; i++) {
    var key = String(rows[i][0]).trim();
    if (key === 'Lock') {
      sh.getRange(i + 1, 2).setValue(lockValue);
      updated = true;
    } else if (key === 'Auto_Unlock') {
      sh.getRange(i + 1, 2).setValue(autoUnlockValue);
      updated = true;
    } else if (key === 'Waktu_AutoUnlock') {
      sh.getRange(i + 1, 2).setValue(waktuAutoUnlock);
      updated = true;
    } else if (key === 'Pembahasan_Aktif' && pembahasanAktif !== undefined) {
      sh.getRange(i + 1, 2).setValue(pembahasanAktif);
      updated = true;
    }
  }
  
  // Jika key belum ada, tambahkan
  if (!updated) {
    var lastRow = sh.getLastRow();
    var newRows = [
      ['Lock', lockValue],
      ['Auto_Unlock', autoUnlockValue],
      ['Waktu_AutoUnlock', waktuAutoUnlock]
    ];
    if (pembahasanAktif !== undefined) {
      newRows.push(['Pembahasan_Aktif', pembahasanAktif]);
    }
    sh.getRange(lastRow + 1, 1, newRows.length, 2).setValues(newRows);
  }
  
  clearCache();
  return { ok: true, lock: lockValue, auto_unlock: autoUnlockValue, waktu: waktuAutoUnlock, pembahasan_aktif: pembahasanAktif };
}

// ---------- Cek Tugas (siswa) ----------
var TUGAS_DEF_ = {
  Tugas: { 'A+': 'Sangat Lengkap Sempurna.', 'A': 'Lengkap Sempurna.', 'A-': 'Lengkap.', 'B+': 'Lengkap, tapi belum Sempurna.', 'B': 'Lengkap.', 'B-': 'Lengkap, ada beberapa kurang.', 'C+': 'Cukup Lengkap.', 'C': 'Cukup Lengkap, ada beberapa kurang.', 'C-': 'Cukup Lengkap, tapi banyak kurang.', 'D': 'Kurang Lengkap.' },
  Kualitas: { 'A+': 'Sangat Baik di atas standar.', 'A': 'Sangat Baik standar.', 'A-': 'Sangat Baik, tapi kurang rapi.', 'B+': 'Baik di atas standar.', 'B': 'Baik, tapi kerapian standar.', 'B-': 'Baik, tapi kurang rapi.', 'C+': 'Cukup Baik di atas standar.', 'C': 'Cukup Baik, sesuai standar.', 'C-': 'Cukup Baik, kurang rapi.', 'D': 'Kurang Baik.' }
};

function tugasAktif_(info) {
  var v = String(info.Cek_Tugas == null ? 'On' : info.Cek_Tugas).trim().toLowerCase();
  return !(v === 'off' || v === 'tidak' || v === 'false' || v === '0' || v === 'no' || v === 'nonaktif');
}

function tugasKosong_(v) { v = String(v == null ? '' : v).trim(); return v === '' || v === '-'; }

// Terjemahan predikat: sheet Info (kunci mis. 'TugasA+', 'KualitasB-') -> fallback default.
function tugasTeks_(jenis, kode, info) {
  var k = String(kode == null ? '' : kode).trim().toUpperCase();
  if (!k) return '';
  var dariInfo = String(info[jenis + k] == null ? '' : info[jenis + k]).trim();
  return dariInfo || TUGAS_DEF_[jenis][k] || k;
}

function tugasCekToken_(nipd, token) {
  var t = CacheService.getScriptCache().get('login:' + String(nipd));
  if (!t || !token || t !== String(token)) throw new Error('Sesi tidak valid atau berakhir. Masukkan PIN kembali.');
}

// Baca sheet Tugas langsung (tanpa cache) agar rekap guru langsung terlihat.
function tugasBaris_(nipd) {
  var sh = ss_().getSheetByName('Tugas');
  if (!sh) return { sh: null };
  var v = sh.getDataRange().getDisplayValues();
  if (!v.length) return { sh: sh };
  var h = v[0].map(function (x) { return String(x).trim(); });
  var iN = h.indexOf('NIPD');
  if (iN < 0) throw new Error('Kolom NIPD tidak ada di sheet Tugas.');
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][iN]).trim() === String(nipd).trim()) {
      var o = {};
      h.forEach(function (x, c) { o[x] = v[i][c]; });
      return { sh: sh, h: h, row: i + 1, data: o };
    }
  }
  return { sh: sh, h: h };
}

function cekTugas_(nipd, token) {
  tugasCekToken_(nipd, token);
  var info = info_(), aktif = tugasAktif_(info);
  if (!aktif) return { ok: true, cek_tugas_aktif: false };
  
  // Cek syarat: semua penilaian aktif harus selesai
  var penilaianAktif = table_('Penilaian').rows.filter(aktif_);
  var semuaSelesai = true;
  var penilaianBelumSelesai = [];
  
  for (var i = 0; i < penilaianAktif.length; i++) {
    var pen = penilaianAktif[i];
    var kode = pen.Kode_Penilaian;
    var nb = Number(pen.Jumlah_Bagian) || 4;
    var hs = hasilSiswa_(nipd, kode);
    
    for (var b = 1; b <= nb; b++) {
      if (!(hs[b] && hs[b].data[11] === 'Selesai')) {
        semuaSelesai = false;
        penilaianBelumSelesai.push(pen.Nama_Penilaian || kode);
        break;
      }
    }
  }
  
  if (!semuaSelesai) {
    return {
      ok: true,
      cek_tugas_aktif: true,
      siap: false,
      syarat_belum_terpenuhi: true,
      penilaian_belum_selesai: penilaianBelumSelesai
    };
  }
  
  var b = tugasBaris_(nipd), d = b.data;
  if (!d || tugasKosong_(d.Jml) || tugasKosong_(d.Tugas) || tugasKosong_(d.Kualitas)) {
    return { ok: true, cek_tugas_aktif: true, siap: false };
  }
  
  // Baca konfigurasi Status Rapor dari sheet Info (SR=1, SR=2, SR=3)
  var statusRaporMap = tugasStatusRaporMap_(info);
  var statusRaporKode = String(d.Status_Rapor || '').trim();
  var statusRaporLabel = statusRaporMap[statusRaporKode] || '';
  
  // Baca nama penilaian asli dari sheet Penilaian untuk PSAS_GANJIL_8 dan PS_GANJIL_8
  var penilaianMap = tugasPenilaianMap_();
  
  // Hitung rata-rata nilai dari kolom PSAS_GANJIL_8 dan PS_GANJIL_8
  var psasNilai = parseSkor_(d.PSAS_GANJIL_8);
  var psNilai = parseSkor_(d.PS_GANJIL_8);
  
  return {
    ok: true, cek_tugas_aktif: true, siap: true,
    jml: d.Jml,
    tugas_gred: String(d.Tugas).trim().charAt(0).toUpperCase(),
    kualitas_gred: String(d.Kualitas).trim().charAt(0).toUpperCase(),
    tugas_teks: tugasTeks_('Tugas', d.Tugas, info),
    kualitas_teks: tugasTeks_('Kualitas', d.Kualitas, info),
    tindak_lanjut: tugasKosong_(d.Tindak_Lanjut) ? '' : d.Tindak_Lanjut,
    upaya: d.Upaya || '',
    komentar: d.Komentar || '',
    tanggapan: d.Tanggapan || '',
    ph: d.PH || '',
    rapor: d.Rapor || '',
    status_rapor_kode: statusRaporKode,
    status_rapor_label: statusRaporLabel,
    psas_ganjil_8: psasNilai,
    psas_ganjil_8_nama: penilaianMap.PSAS_GANJIL_8 || 'PSAS Ganjil 8',
    ps_ganjil_8: psNilai,
    ps_ganjil_8_nama: penilaianMap.PS_GANJIL_8 || 'PS Ganjil 8'
  };
}

function simpanUpayaTugas_(nipd, token, upaya) {
  tugasCekToken_(nipd, token);
  if (!tugasAktif_(info_())) throw new Error('Fitur Cek Tugas sedang dinonaktifkan.');
  var teks = String(upaya == null ? '' : upaya).replace(/\s+$/, '').replace(/^\s+/, '');
  if (teks.length > 1000) throw new Error('Upaya terlalu panjang (maksimal 1000 karakter).');
  return kunci_(function () {
    var b = tugasBaris_(nipd);
    if (!b.row) throw new Error('Data tugas kamu belum ada.');
    var iU = b.h.indexOf('Upaya');
    if (iU < 0) throw new Error('Kolom Upaya tidak ada di sheet Tugas.');
    b.sh.getRange(b.row, iU + 1).setNumberFormat('@').setValue(teks);
    return { ok: true, upaya: teks };
  });
}

function simpanResponTugas_(nipd, token, komentar, tanggapan) {
  tugasCekToken_(nipd, token);
  if (!tugasAktif_(info_())) throw new Error('Fitur Cek Tugas sedang dinonaktifkan.');
  
  var komenTeks = String(komentar == null ? '' : komentar).replace(/\s+$/, '').replace(/^\s+/, '');
  var tanggapanTeks = String(tanggapan == null ? '' : tanggapan).trim();
  
  if (komenTeks.length > 1000) throw new Error('Komentar terlalu panjang (maksimal 1000 karakter).');
  
  // Validasi format tanggapan: harus "1|2|3|4|5" atau kosong
  if (tanggapanTeks !== '') {
    var parts = tanggapanTeks.split('|');
    if (parts.length !== 5) throw new Error('Format tanggapan tidak valid (harus 5 jawaban dipisah |).');
    for (var i = 0; i < 5; i++) {
      var val = parseInt(parts[i], 10);
      if (isNaN(val) || val < 1 || val > 4) {
        throw new Error('Tanggapan harus bernilai 1-4 untuk setiap pertanyaan.');
      }
    }
  }
  
  return kunci_(function () {
    var b = tugasBaris_(nipd);
    if (!b.row) throw new Error('Data tugas kamu belum ada.');
    
    var iKom = b.h.indexOf('Komentar');
    var iTan = b.h.indexOf('Tanggapan');
    
    if (iKom < 0) throw new Error('Kolom Komentar tidak ada di sheet Tugas.');
    if (iTan < 0) throw new Error('Kolom Tanggapan tidak ada di sheet Tugas.');
    
    b.sh.getRange(b.row, iKom + 1).setNumberFormat('@').setValue(komenTeks);
    b.sh.getRange(b.row, iTan + 1).setNumberFormat('@').setValue(tanggapanTeks);
    
    return { ok: true, komentar: komenTeks, tanggapan: tanggapanTeks };
  });
}

// Helper: Baca konfigurasi Status Rapor dari sheet Info (SR=1, SR=2, SR=3)
function tugasStatusRaporMap_(info) {
  var map = {
    '1': info['SR=1'] || 'Final Tidak Bisa diubah',
    '2': info['SR=2'] || 'Final masih bisa berubah dengan ketentuan',
    '3': info['SR=3'] || 'Nilai Rapor Sementara'
  };
  return map;
}

// Helper: Baca nama penilaian asli dari sheet Penilaian
function tugasPenilaianMap_() {
  var pen = table_('Penilaian').rows;
  var map = {};
  for (var i = 0; i < pen.length; i++) {
    var kode = String(pen[i].Kode_Penilaian || '').trim();
    var nama = String(pen[i].Nama_Penilaian || '').trim();
    if (kode && nama) {
      map[kode] = nama;
    }
  }
  return map;
}

// ---------- Export All Sheets (Admin - Sinkronisasi Lokal) ----------
function exportAllSheets_(pin) {
  // Validasi PIN Admin
  var info = info_();
  var adminPin = String(info.PIN_Admin || '').trim();
  if (!adminPin || String(pin).trim() !== adminPin) {
    throw new Error('PIN Admin salah. Akses ditolak.');
  }
  
  var spreadsheet = ss_();
  var sheetNames = ['Info', 'Siswa', 'Penilaian', 'BankSoal', 'Hasil', 'Monitoring', 'Status', 'Tugas'];
  var result = { ok: true, sheets: {}, exported_at: ts_() };
  
  sheetNames.forEach(function(name) {
    try {
      var sheet = spreadsheet.getSheetByName(name);
      if (!sheet) {
        result.sheets[name] = { error: 'Sheet tidak ditemukan' };
        return;
      }
      
      var range = sheet.getDataRange();
      var values = range.getValues();
      
      // Convert semua value ke string untuk konsistensi dengan db_dump.json
      var stringValues = values.map(function(row) {
        return row.map(function(cell) {
          if (cell === null || cell === undefined) return '';
          if (cell instanceof Date) {
            // Format tanggal ke string ISO
            return Utilities.formatDate(cell, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
          }
          return String(cell);
        });
      });
      
      result.sheets[name] = stringValues;
    } catch (e) {
      result.sheets[name] = { error: String(e.message) };
    }
  });
  
  return result;
}

// ---------- Sertifikat Hasil ----------
function sertifikatHasil_(nipd, kode, token) {
  var n = String(nipd), k = String(kode);
  
  // Validasi token siswa (opsional, bisa pakai token atau langsung)
  if (token) {
    // Token validation jika diperlukan
  }
  
  var s = siswa_(n);
  var pen = penilaian_(k);
  var nb = Number(pen.Jumlah_Bagian) || 4;
  
  // Ambil data hasil semua bagian
  var hs = hasilSiswa_(n, k);
  var bagianData = [];
  var totalSkor = 0;
  var semuaSelesai = true;
  
  for (var i = 1; i <= nb; i++) {
    var h = hs[i];
    if (!h || h.data[11] !== 'Selesai') {
      semuaSelesai = false;
      var statusBagian = h ? h.data[11] : 'Belum Dikerjakan';
      throw new Error('Sertifikat belum bisa diakses. Bagian ' + i + ' belum selesai (Status: ' + statusBagian + '). Pastikan semua bagian sudah dikerjakan dan pembahasan sudah dicentang.');
    }
    
    var skor = parseSkor_(h.data[8]) || 0; // Parse dengan handling koma desimal
    bagianData.push({
      bagian: i,
      skor: skor,
      waktu: h.data[1] // Waktu_Selesai
    });
    totalSkor += skor;
  }
  
  // Hitung nilai akhir dan predikat
  var nilaiAkhir = Math.round(totalSkor / nb * 100) / 100;
  var predikat = '';
  var motivasi = '';
  
  if (nilaiAkhir >= 85) {
    predikat = 'Sangat Baik';
    motivasi = 'Luar biasa! Pertahankan ketekunan, ketelitian, dan semangat belajarmu untuk terus meraih prestasi terbaik di bidang Matematika.';
  } else if (nilaiAkhir >= 75) {
    predikat = 'Baik';
    motivasi = 'Hasil yang membanggakan! Teruslah berlatih dan tingkatkan ketelitianmu agar meraih capaian yang lebih optimal lagi.';
  } else if (nilaiAkhir >= 60) {
    predikat = 'Cukup';
    motivasi = 'Usaha yang baik! Jangan ragu untuk mengulang kembali materi dan berlatih soal agar pemahamanmu semakin kuat.';
  } else {
    predikat = 'Kurang';
    motivasi = 'Tetap semangat belajar! Jadikan hasil ini sebagai langkah awal untuk lebih giat berlatih dan bertanya kepada guru.';
  }
  
  // Ambil materi dari penilaian (fallback jika kosong)
  var materi = String(pen.Materi || '').trim();
  if (!materi) {
    // Fallback berdasarkan kode penilaian - MATERI MATEMATIKA
    if (k === 'PSAS_GANJIL_8') {
      materi = 'Bilangan Berpangkat & Bentuk Akar, Teorema Pythagoras, serta Persamaan & Pertidaksamaan Linear Satu Variabel';
    } else if (k === 'PS_GANJIL_8') {
      materi = 'Operasi Bilangan Berpangkat & Bentuk Akar, Notasi Ilmiah, Teorema Pythagoras, dan Persamaan/Pertidaksamaan Linear';
    } else {
      materi = 'Matematika Kelas 8 Semester Ganjil';
    }
  }
  
  // Tanggal penyelesaian (dari bagian terakhir yang selesai)
  var tanggalSelesai = bagianData[nb - 1].waktu || ts_();
  
  return {
    ok: true,
    siswa: {
      nipd: n,
      nama: s.NAMA,
      kelas: s.KLS
    },
    penilaian: {
      kode: k,
      nama: pen.Nama_Penilaian,
      materi: materi,
      jumlah_bagian: nb
    },
    hasil: {
      bagian: bagianData,
      nilai_akhir: nilaiAkhir,
      predikat: predikat,
      motivasi: motivasi,
      tanggal_selesai: tanggalSelesai
    }
  };
}

// ---------- Admin ----------
function adminLogin_(pin) {
  var c = CacheService.getScriptCache(), n = Number(c.get('gagal:admin') || 0);
  if (n >= 5) throw new Error('Terlalu banyak percobaan. Coba lagi dalam 5 menit.');
  if (String(pin || '') !== String(info_().PIN_Admin || '')) {
    c.put('gagal:admin', String(n + 1), 300);
    throw new Error('PIN admin salah.');
  }
  c.remove('gagal:admin');
  var t = Utilities.getUuid();
  c.put('adm:' + t, '1', SESI_TTL);
  return { ok: true, token: t };
}

function admin_(token) {
  if (!token || !CacheService.getScriptCache().get('adm:' + token)) throw new Error('Sesi admin berakhir. Silakan login ulang.');
}

// ---------- Mode verifikasi guru (hanya membaca BankSoal; tidak menulis Hasil/Monitoring) ----------
function guruBagian_(token, bagian, kode) {
  admin_(token);
  var pens = table_('Penilaian').rows;
  var pen = pens.filter(function (p) { return kode ? p.Kode_Penilaian === kode : aktif_(p); })[0] || pens[0];
  if (!pen) throw new Error('Data penilaian tidak ditemukan.');
  var nb = Number(pen.Jumlah_Bagian) || 4, bag = Number(bagian) || 1;
  if (!(bag >= 1 && bag <= nb)) throw new Error('Bagian tidak valid.');
  var by = {};
  table_('BankSoal').rows.forEach(function (s) {
    if (s.Kode_Penilaian === pen.Kode_Penilaian && Number(s.Bagian) === bag) (by[s.Nomor_Urut] = by[s.Nomor_Urut] || []).push(s);
  });
  var nomor = Object.keys(by).map(Number).sort(function (x, y) { return x - y; }).map(function (no) {
    var seeds = by[no].sort(function (x, y) { return Number(x.Seed_ID) - Number(y.Seed_ID); }).map(function (s) {
      var uraian = (s.Tipe || 'PG') === 'URAIAN';
      var o = { seed: Number(s.Seed_ID), id: s.ID_Soal, no: no, tipe: s.Tipe || 'PG', kisi: s.Kisi_Kisi, pertanyaan: s.Pertanyaan,
        gambar: s.Nama_File_Gambar || '', pembahasan: s.Pembahasan, tingkat: s.Tingkat_Kesukaran || '' };
      if (uraian) {
        o.langkah = JSON.parse(s.Langkah_JSON || '[]').map(function (l) {
          return { id: l.id, label: l.label, tipe: l.tipe, opsi: l.opsi, kunci: l.kunci };
        });
      } else {
        o.opsi = ['A', 'B', 'C', 'D'].map(function (k) { return { k: k, t: s['Opsi_' + k] }; });
        o.kunci = s.Kunci_Jawaban;
        if (s.Tipe === 'BENAR_SALAH') {
          delete o.opsi;
          o.pernyataan = pernyataan_(s).map(function (p) { return { id: p.id, t: p.t, k: p.k }; });
          o.kunci = o.pernyataan.map(function (p) { return p.k ? 'B' : 'S'; }).join(',');
        }
      }
      return o;
    });
    return { no: no, seeds: seeds };
  });
  return { ok: true, kode: pen.Kode_Penilaian, bagian: bag, jumlah_bagian: nb, nomor: nomor };
}

function adminPaket_(token) {
  admin_(token);
  var rows = table_('Penilaian').rows.map(function (p) {
    return { kode: p.Kode_Penilaian, nama: p.Nama_Penilaian, status: p.Status, aktif: aktif_(p), tanggal: p.Tanggal_Ujian,
      mulai: p.Waktu_Mulai, selesai: p.Waktu_Selesai, syarat_kode: String(p.Syarat_Kode_Penilaian || '').trim() };
  });
  var akt = rows.filter(function (x) { return x.aktif; });
  var def = akt.length ? akt[akt.length - 1].kode : (rows.length ? rows[rows.length - 1].kode : '');
  return { ok: true, paket: rows, default: def };
}

function adminMonitor_(token, kode) {
  admin_(token);
  var v = sheet_('Monitoring').getDataRange().getDisplayValues();
  v.shift();
  var now = new Date().getTime();
  var rows = v.filter(function (r) { return r[0] !== '' && (!kode || r[4] === kode); }).map(function (r) {
    var t = new Date(String(r[8]).replace(' ', 'T') + '+07:00').getTime();
    var detik = isNaN(t) ? null : Math.max(0, Math.round((now - t) / 1000));
    var log = r[9] || '';
    return { nipd: r[0], nama: r[1], kls: r[2], ruang: r[3], bagian: Number(r[5]) || 0, soal_ke: Number(r[6]) || 0,
      status: r[7], heartbeat: r[8], detik: detik, log_pelanggaran: log };
  });
  return { ok: true, server_time: ts_(), rows: rows };
}

function adminRekap_(token, kode) {
  admin_(token);
  
  // Support filter "Semua" jika kode kosong
  if (!kode || kode === '') {
    // Ambil semua data dari semua penilaian
    var allPenilaian = table_('Penilaian').rows.filter(aktif_);
    if (!allPenilaian.length) throw new Error('Tidak ada penilaian aktif.');
    
    var allRows = [];
    allPenilaian.forEach(function (pen) {
      var nb = Number(pen.Jumlah_Bagian) || 4, k = pen.Kode_Penilaian;
      var v = sheet_('Hasil').getDataRange().getDisplayValues(), map = {}, i;
      for (i = 1; i < v.length; i++) {
        if (v[i][2] !== k) continue;
        var m = map[v[i][3]] = map[v[i][3]] || {};
        var skor = parseSkor_(v[i][8]); // Parse dengan handling koma desimal
        var status = String(v[i][11]).trim();
        m[Number(v[i][7])] = { 
          skor: skor, 
          selesai: status === 'Selesai', 
          menunggu: status === 'Menunggu Pembahasan',
          ada_data: skor !== null, // Flag jika ada skor
          waktu: v[i][10],
          status: status
        };
      }
      table_('Siswa').rows.forEach(function (s) {
        var m = map[String(s.NIPD)] || {}, b = [], sum = 0, done = 0, menunggu = 0, toler = false, any = false, bagianAda = 0;
        for (var j = 1; j <= nb; j++) {
          var x = m[j];
          if (x) { any = true; if (x.waktu === 'Dalam Toleransi') toler = true; }
          
          // Ambil skor jika ada data (tidak peduli status)
          if (x && x.ada_data) { 
            var skorBagian = x.skor;
            b.push(skorBagian); 
            sum += skorBagian;
            bagianAda++;
            if (x.selesai) done++;
            else if (x.menunggu) menunggu++;
          } else b.push(null);
        }
        
        // Tentukan status berdasarkan kondisi
        var statusRekap;
        if (bagianAda === 0) {
          statusRekap = 'Belum Mengerjakan';
        } else if (done === nb) {
          statusRekap = 'Sudah Selesai';
        } else if (bagianAda === nb) {
          // Semua bagian ada nilai tapi belum semua selesai pembahasan
          statusRekap = 'Menunggu Pembahasan';
        } else {
          statusRekap = 'Belum Selesai';
        }
        
        allRows.push({ 
          nipd: String(s.NIPD), nama: s.NAMA, kls: s.KLS, ruang: s.RUANG, bagian: b,
          nilai_akhir: any ? Math.round(sum / nb * 100) / 100 : null,
          status: statusRekap,
          status_waktu: any ? (toler ? 'Dalam Toleransi' : 'Tepat Waktu') : '' 
        });
      });
    });
    
    // Deduplicate berdasarkan NIPD (ambil yang terbaru)
    var uniqueMap = {};
    allRows.forEach(function (r) {
      if (!uniqueMap[r.nipd] || uniqueMap[r.nipd].status === 'Belum Mengerjakan') {
        uniqueMap[r.nipd] = r;
      }
    });
    var uniqueRows = Object.keys(uniqueMap).map(function (nipd) { return uniqueMap[nipd]; });
    
    return { ok: true, kode: '', jumlah_bagian: 4, rows: uniqueRows };
  }
  
  // Single penilaian (existing logic)
  var pen = penilaian_(kode), nb = Number(pen.Jumlah_Bagian) || 4, k = pen.Kode_Penilaian;
  var v = sheet_('Hasil').getDataRange().getDisplayValues(), map = {}, i;
  for (i = 1; i < v.length; i++) {
    if (v[i][2] !== k) continue;
    var m = map[v[i][3]] = map[v[i][3]] || {};
    var skor = parseSkor_(v[i][8]); // Parse dengan handling koma desimal
    var status = String(v[i][11]).trim();
    m[Number(v[i][7])] = { 
      skor: skor, 
      selesai: status === 'Selesai', 
      menunggu: status === 'Menunggu Pembahasan',
      ada_data: skor !== null, // Flag jika ada skor
      waktu: v[i][10],
      status: status
    };
  }
  var rows = table_('Siswa').rows.map(function (s) {
    var m = map[String(s.NIPD)] || {}, b = [], sum = 0, done = 0, menunggu = 0, toler = false, any = false, bagianAda = 0;
    for (var j = 1; j <= nb; j++) {
      var x = m[j];
      if (x) { any = true; if (x.waktu === 'Dalam Toleransi') toler = true; }
      
      // Ambil skor jika ada data (tidak peduli status)
      if (x && x.ada_data) { 
        var skorBagian = x.skor;
        b.push(skorBagian); 
        sum += skorBagian;
        bagianAda++;
        if (x.selesai) done++;
        else if (x.menunggu) menunggu++;
      } else b.push(null);
    }
    
    // Tentukan status berdasarkan kondisi
    var statusRekap;
    if (bagianAda === 0) {
      statusRekap = 'Belum Mengerjakan';
    } else if (done === nb) {
      statusRekap = 'Sudah Selesai';
    } else if (bagianAda === nb) {
      // Semua bagian ada nilai tapi belum semua selesai pembahasan
      statusRekap = 'Menunggu Pembahasan';
    } else {
      statusRekap = 'Belum Selesai';
    }
    
    return { nipd: String(s.NIPD), nama: s.NAMA, kls: s.KLS, ruang: s.RUANG, bagian: b,
      nilai_akhir: any ? Math.round(sum / nb * 100) / 100 : null,
      status: statusRekap,
      status_waktu: any ? (toler ? 'Dalam Toleransi' : 'Tepat Waktu') : '' };
  });
  return { ok: true, kode: k, jumlah_bagian: nb, rows: rows };
}
