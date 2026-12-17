// ========================================
// GAMES.GS - Portal Game Matematika
// ========================================
// File terpisah untuk logika game agar Code.js tetap bersih
// Deploy ke ID yang sama: AKfycbzClBrVkGxshhDF6UF_gwTXeKpVztNfaR-OcJ7trsV1w30XzoAMuswNCBOYyWzjYbJGFA

// Helper: Get game spreadsheet (pisah dari database utama)
function getGameSpreadsheet_() {
  var mainSs = SpreadsheetApp.getActiveSpreadsheet();
  var infoSheet = mainSs.getSheetByName('Info');
  
  // Coba baca Game_Spreadsheet_ID dari sheet Info
  if (infoSheet) {
    var data = infoSheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === 'Game_Spreadsheet_ID' && data[i][1]) {
        try {
          return SpreadsheetApp.openById(String(data[i][1]).trim());
        } catch (e) {
          // ID tidak valid, fallback ke main
          Logger.log('Game_Spreadsheet_ID tidak valid: ' + e);
        }
      }
    }
  }
  
  // Fallback: gunakan spreadsheet utama
  return mainSs;
}

// Helper: Get sheet dari game spreadsheet
function gameSheet_(sheetName) {
  var ss = getGameSpreadsheet_();
  var sh = ss.getSheetByName(sheetName);
  
  // Auto-create Log_Game jika belum ada
  if (!sh && sheetName === 'Log_Game') {
    sh = ss.insertSheet(sheetName);
    sh.getRange('A1:T1').setValues([[
      'Timestamp', 'Game_Session_ID', 'NIPD', 'Nama_Lengkap', 'Kelas',
      'Nama_Game', 'Level', 'Soal_Ke', 'Soal', 'Jawaban_Benar',
      'Jawaban_Siswa', 'Jumlah_Langkah', 'Langkah_Optimal', 'Durasi_Detik',
      'Hint_Dipakai', 'Status', 'Bintang', 'Log_Pelanggaran',
      'NIPD_Lawan', 'Winner'  // Kolom S & T untuk mode duel
    ]]);
    sh.getRange('A1:T1').setFontWeight('bold');
  }
  
  // Auto-add kolom baru jika sheet sudah ada tapi belum punya kolom S & T
  if (sh && sheetName === 'Log_Game') {
    var lastCol = sh.getLastColumn();
    if (lastCol < 20) {
      var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
      if (headers.indexOf('NIPD_Lawan') === -1) {
        sh.getRange(1, 19).setValue('NIPD_Lawan');
        sh.getRange(1, 20).setValue('Winner');
        sh.getRange(1, 19, 1, 2).setFontWeight('bold');
      }
    }
  }
  
  return sh;
}

// ---------- LOGIN GAME ----------
function loginGame_(nipd, pin, gameId) {
  var n = String(nipd).trim(), p = String(pin).trim(), g = String(gameId);
  
  // Rate limiting: 5 percobaan salah -> lock 5 menit
  var cache = CacheService.getScriptCache();
  var lockKey = 'game_lock:' + n;
  var attemptKey = 'game_attempt:' + n;
  
  if (cache.get(lockKey)) {
    throw new Error('Terlalu banyak percobaan PIN salah. Coba lagi dalam 5 menit.');
  }
  
  // Validasi siswa & PIN (pakai fungsi existing)
  var s = siswa_(n);
  
  // Gunakan logika pinOk_ yang sama dengan loginSiswa_
  if (!pinOk_(s, p)) {
    var attempts = Number(cache.get(attemptKey) || 0) + 1;
    cache.put(attemptKey, String(attempts), 300);
    
    if (attempts >= 5) {
      cache.put(lockKey, '1', 300);
      throw new Error('PIN salah 5 kali. Akun terkunci 5 menit.');
    }
    
    throw new Error('PIN salah. Sisa percobaan: ' + (5 - attempts));
  }
  
  // Clear attempts jika berhasil
  cache.remove(attemptKey);
  
  // Generate session token
  var token = Utilities.getUuid();
  var gameSessionId = 'game-' + Utilities.getUuid();
  
  // Simpan session di cache (TTL: 2 jam)
  cache.put('game_session:' + token, JSON.stringify({
    nipd: n,
    nama: s.NAMA,
    kelas: s.KLS,
    gameId: g,
    gameSessionId: gameSessionId,
    loginAt: ts_()
  }), 7200);
  
  return {
    ok: true,
    token: token,
    siswa: {
      nipd: n,
      nama: s.NAMA,
      kelas: s.KLS
    },
    game_session_id: gameSessionId
  };
}

// ---------- LOG GAME ACTIVITY ----------
function logGameActivity_(token, payload) {
  // Validasi token
  var cache = CacheService.getScriptCache();
  var sessionData = cache.get('game_session:' + token);
  if (!sessionData) {
    throw new Error('Sesi game berakhir. Silakan login ulang.');
  }
  
  var session = JSON.parse(sessionData);
  
  // Gunakan game spreadsheet terpisah
  var sh = gameSheet_('Log_Game');
  
  // Append row dengan 2 kolom baru (NIPD_Lawan, Winner)
  var row = [
    ts_(),
    payload.game_session_id || session.gameSessionId,
    session.nipd,
    session.nama,
    session.kelas,
    payload.game_id || session.gameId,
    payload.level || 0,
    payload.soal_ke || 0,
    payload.soal || '',
    payload.jawaban_benar || 0,
    payload.jawaban_siswa || 0,
    payload.jumlah_langkah || 0,
    payload.langkah_optimal || 0,
    payload.durasi_detik || 0,
    payload.hint_dipakai || 0,
    payload.status || '',
    payload.bintang || 0,
    payload.log_pelanggaran || '',
    payload.nipd_lawan || '-',      // Kolom S
    payload.winner || '-'            // Kolom T
  ];
  
  sh.appendRow(row);
  
  return { ok: true };
}

// ---------- GET GAME PROGRESS ----------
function getGameProgress_(token, gameId) {
  // Validasi token
  var cache = CacheService.getScriptCache();
  var sessionData = cache.get('game_session:' + token);
  if (!sessionData) {
    throw new Error('Sesi game berakhir. Silakan login ulang.');
  }
  
  var session = JSON.parse(sessionData);
  var sh = gameSheet_('Log_Game'); // Gunakan game spreadsheet terpisah
  
  if (!sh) {
    return {
      ok: true,
      progress: {
        level_sekarang: 1,
        soal_sekarang: 1,
        total_bintang: 0,
        bintang_per_level: [0, 0, 0, 0, 0],
        soal_per_level: [{}, {}, {}, {}, {}],
        level_selesai: [false, false, false, false, false],
        resume_state: null
      }
    };
  }
  
  // Baca data log siswa ini untuk game ini
  var data = sh.getDataRange().getValues();
  var totalBintang = 0;
  var bintangPerLevel = [0, 0, 0, 0, 0];
  var soalPerLevel = [{}, {}, {}, {}, {}];
  var levelSelesai = [false, false, false, false, false];
  var resumeState = null;
  var lastRow = null;
  
  // Scan semua data untuk siswa ini
  for (var i = 1; i < data.length; i++) {
    // NIPD di Sheet bisa bertipe angka, di sesi bertipe teks
    if (String(data[i][2]).trim() === String(session.nipd).trim() && data[i][5] === gameId) {
      var level = Number(data[i][6]) || 1;
      var soalKe = Number(data[i][7]) || 1;
      var status = String(data[i][15] || '').trim().toUpperCase();
      var bintang = Number(data[i][16]) || 0;
      
      // Track baris terakhir untuk deteksi TUNDA
      lastRow = {
        level: level,
        soalKe: soalKe,
        status: status
      };
      
      if (level >= 1 && level <= 5) {
        var levelIdx = level - 1;
        
        // Hanya track max bintang untuk soal yang selesai (BENAR/SALAH)
        if ((status === 'BENAR' || status === 'SALAH') && 
            (!soalPerLevel[levelIdx][soalKe] || soalPerLevel[levelIdx][soalKe] < bintang)) {
          soalPerLevel[levelIdx][soalKe] = bintang;
        }
      }
    }
  }
  
  // Deteksi sesi TUNDA terakhir
  if (lastRow && lastRow.status === 'TUNDA') {
    resumeState = {
      level: lastRow.level,
      soal_ke: lastRow.soalKe
    };
  }
  
  // Hitung total bintang per level dan cek level selesai
  for (var lv = 0; lv < 5; lv++) {
    var soalMap = soalPerLevel[lv];
    var totalSoalSelesai = 0;
    var bintangLevel = 0;
    
    for (var s = 1; s <= 10; s++) {
      if (soalMap[s] !== undefined) {
        totalSoalSelesai++;
        bintangLevel += soalMap[s];
      }
    }
    
    bintangPerLevel[lv] = bintangLevel;
    totalBintang += bintangLevel;
    
    // Level selesai jika 10 soal sudah dikerjakan
    if (totalSoalSelesai >= 10) {
      levelSelesai[lv] = true;
    }
  }
  
  // Tentukan level & soal sekarang (lanjut dari yang terakhir)
  var levelSekarang = 1;
  var soalSekarang = 1;
  
  for (var lv = 0; lv < 5; lv++) {
    if (!levelSelesai[lv]) {
      levelSekarang = lv + 1;
      
      // Cari soal berikutnya yang belum dikerjakan
      var soalMap = soalPerLevel[lv];
      for (var s = 1; s <= 10; s++) {
        if (soalMap[s] === undefined) {
          soalSekarang = s;
          break;
        }
      }
      break;
    }
    
    // Jika level ini selesai, lanjut ke level berikutnya
    if (lv === 4) {
      // Semua level selesai, kembali ke level 1 soal 1 (mode bebas)
      levelSekarang = 1;
      soalSekarang = 1;
    }
  }
  
  return {
    ok: true,
    progress: {
      level_sekarang: levelSekarang,
      soal_sekarang: soalSekarang,
      total_bintang: totalBintang,
      bintang_per_level: bintangPerLevel,
      soal_per_level: soalPerLevel,
      level_selesai: levelSelesai,
      resume_state: resumeState
    }
  };
}

// ---------- GET GAME LEADERBOARD ----------
function getGameLeaderboard_(gameId, kelas) {
  var sh = gameSheet_('Log_Game');
  var kelasFilter = (kelas && kelas !== 'Semua') ? String(kelas).trim() : '';
  if (!sh) {
    return { ok: true, leaderboard: [] };
  }
  
  var data = sh.getDataRange().getValues();
  var siswaMap = {};
  
  // Agregasi bintang per siswa
  for (var i = 1; i < data.length; i++) {
    if (data[i][5] === gameId) {
      // Filter kelas jika ada
      var st = String(data[i][15] || '').trim().toUpperCase();
      if (st !== 'BENAR' && st !== 'SALAH') continue;
      if (kelasFilter && String(data[i][4]).trim() !== kelasFilter) continue;
      
      var nipd = String(data[i][2]).trim();
      var bintang = Number(data[i][16]) || 0;
      var soalKey = (Number(data[i][6]) || 0) + '-' + (Number(data[i][7]) || 0);
      
      if (!siswaMap[nipd]) {
        siswaMap[nipd] = {
          nipd: nipd,
          nama: data[i][3],
          kelas: data[i][4],
          total_bintang: 0,
          total_soal: 0,
          soal: {}
        };
      }
      
      var rec = siswaMap[nipd].soal;
      if (rec[soalKey] === undefined || rec[soalKey] < bintang) rec[soalKey] = bintang;
    }
  }
  
  // Convert ke array dan sort
  var leaderboard = [];
  for (var key in siswaMap) {
    var it = siswaMap[key];
    for (var k in it.soal) {
      it.total_bintang += it.soal[k];
      it.total_soal++;
    }
    delete it.soal;
    leaderboard.push(it);
  }
  
  leaderboard.sort(function(a, b) {
    if (b.total_bintang !== a.total_bintang) {
      return b.total_bintang - a.total_bintang;
    }
    return b.total_soal - a.total_soal;
  });
  
  // Beri peringkat; kembalikan semua agar baris siswa login selalu ada
  for (var r = 0; r < leaderboard.length; r++) leaderboard[r].rank = r + 1;
  return {
    ok: true,
    leaderboard: leaderboard
  };
}

// ---------- ADMIN GAME MONITORING ----------
function adminGameMonitoring_(pin, gameId, kelas) {
  // Validasi PIN Admin
  var info = info_();
  var adminPin = String(info.PIN_Admin || '').trim();
  if (!adminPin || String(pin).trim() !== adminPin) {
    throw new Error('PIN Admin salah. Akses ditolak.');
  }
  
  var sh = sheet_('Log_Game');
  if (!sh) {
    return {
      ok: true,
      stats: {
        total_siswa_aktif: 0,
        total_soal_selesai: 0,
        rata_rata_bintang: 0,
        total_pelanggaran: 0
      },
      rekap_siswa: [],
      log_aktivitas: []
    };
  }
  
  var data = sh.getDataRange().getValues();
  var siswaMap = {};
  var totalSoal = 0;
  var totalBintang = 0;
  var totalPelanggaran = 0;
  var logAktivitas = [];
  
  for (var i = 1; i < data.length; i++) {
    if (data[i][5] === gameId) {
      // Filter kelas jika ada
      if (kelas && kelas !== 'Semua' && data[i][4] !== kelas) continue;
      
      var nipd = data[i][2];
      var bintang = Number(data[i][16]) || 0;
      var pelanggaran = String(data[i][17] || '').trim();
      var pelanggaranCount = pelanggaran ? pelanggaran.split(',').length : 0;
      
      if (!siswaMap[nipd]) {
        siswaMap[nipd] = {
          nipd: nipd,
          nama: data[i][3],
          kelas: data[i][4],
          level_tertinggi: 0,
          total_bintang: 0,
          total_soal: 0,
          total_pelanggaran: 0,
          rata_durasi: 0
        };
      }
      
      var level = Number(data[i][6]) || 1;
      if (level > siswaMap[nipd].level_tertinggi) {
        siswaMap[nipd].level_tertinggi = level;
      }
      
      siswaMap[nipd].total_bintang += bintang;
      siswaMap[nipd].total_soal++;
      siswaMap[nipd].total_pelanggaran += pelanggaranCount;
      siswaMap[nipd].rata_durasi += Number(data[i][13]) || 0;
      
      totalSoal++;
      totalBintang += bintang;
      totalPelanggaran += pelanggaranCount;
      
      // Log aktivitas terbaru (max 50)
      if (logAktivitas.length < 50) {
        logAktivitas.push({
          timestamp: data[i][0],
          nama: data[i][3],
          kelas: data[i][4],
          level: level,
          soal_ke: data[i][7],
          bintang: bintang,
          pelanggaran: pelanggaranCount
        });
      }
    }
  }
  
  // Convert ke array
  var rekapSiswa = [];
  for (var key in siswaMap) {
    var s = siswaMap[key];
    s.rata_durasi = s.total_soal > 0 ? Math.round(s.rata_durasi / s.total_soal) : 0;
    rekapSiswa.push(s);
  }
  
  // Sort by total bintang
  rekapSiswa.sort(function(a, b) {
    return b.total_bintang - a.total_bintang;
  });
  
  return {
    ok: true,
    stats: {
      total_siswa_aktif: Object.keys(siswaMap).length,
      total_soal_selesai: totalSoal,
      rata_rata_bintang: totalSoal > 0 ? (totalBintang / totalSoal).toFixed(2) : 0,
      total_pelanggaran: totalPelanggaran
    },
    rekap_siswa: rekapSiswa,
    log_aktivitas: logAktivitas.reverse()
  };
}
